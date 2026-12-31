#!/usr/bin/env node
// ============================================================================
// WIKI-SYNC: GitHub-Wiki mit den aktuellen docs/Readmes synchronisieren
// ----------------------------------------------------------------------------
// Regel (2026-08-21): Das GitHub-Wiki ist ein SPIEGEL der Readmes —
// bei JEDEM Live-Push muss das Wiki mit den aktuellen Readme-Inhalten
// synchronisiert werden. Dieses Skript:
//   1. Kopiert jede docs/Readme-*.md in das Wiki-Repo (Namens-Mapping:
//      "Readme X.md" → "X.md", Leerzeichen→-, & → -&-)
//   1b. Kopiert die englische Doku docs/en/*.md als Wiki-Seiten "EN-<Titel>.md"
//      (Links werden auf Wiki-Ziele umgeschrieben, Bilder auf raw.githubusercontent)
//   2. Löscht verwaiste Wiki-Seiten (z. B. die alte MCP.md nach dem Merge)
//   3. Pusht die Änderungen ins Wiki-Repo
//
// Aufruf:   node scripts/sync-wiki.mjs          (Sync + Push)
//           node scripts/sync-wiki.mjs --dry    (nur anzeigen, nichts ändern)
// ============================================================================
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";

const REPO = process.cwd();
const DOCS_DIR = path.join(REPO, "docs");
const WIKI_URL = "https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM.wiki.git";
const WIKI_DIR = path.join(os.tmpdir(), "louis-wiki-sync");
const DRY = process.argv.includes("--dry");

// Namens-Mapping: docs/Readme X.md → Wiki X.md (GitHub-Wiki-Konvention)
function toWikiName(docFile) {
  let name = docFile.replace(/^Readme /, "").replace(/\.md$/, "");
  name = name.replace(/, /g, "-");      // "Sicherheit, Transparenz" → "Sicherheit-Transparenz"
  name = name.replace(/ & /g, "-&-");   // "Datenbank & Datenmodell" → "Datenbank-&-Datenmodell"
  name = name.replace(/ /g, "-");       // "Council Engine" → "Council-Engine"
  return name + ".md";
}

// Alt-Seiten, die durch eine Readme ersetzt wurden und deshalb gelöscht werden dürfen.
const DEPRECATED_PAGES = ["MCP.md"];

// Manuelle Wiki-Seiten, die NIE gelöscht werden — auch wenn sie nicht aus einer Readme stammen.
const PROTECTED_PAGES = new Set([
  "Home.md",
  "_Sidebar.md",
  "Home",
  "README.md",
  "intro.md",
  "Releases.md",
  "voice.md",
  "Security-Policy.md",
]);
const PROTECTED_PREFIXES = ["EN-"];

function isProtectedPage(file) {
  if (PROTECTED_PAGES.has(file)) return true;
  return PROTECTED_PREFIXES.some((prefix) => file.startsWith(prefix));
}

// --- Englische Doku (docs/en/*.md) → Wiki-Seiten EN-<Titel>.md ----------------
const EN_DIR = path.join(DOCS_DIR, "en");
const REPO_WEB = "https://github.com/ren-AI-ssanceDE/Louis-Smart-CRM";
const RAW_MAIN = "https://raw.githubusercontent.com/ren-AI-ssanceDE/Louis-Smart-CRM/main";
const EN_ACRONYMS = { mcp: "MCP", gdpr: "GDPR", ui: "UI", sdk: "SDK", stt: "STT", i18n: "i18n", ai: "AI", e: "E" };
const EN_SMALL = new Set(["and", "of", "the", "to", "for", "a", "an", "in", "on"]);

function enWikiName(slug) {
  const parts = slug.replace(/\.md$/, "").split("-");
  const out = parts.map((p, i) => {
    const l = p.toLowerCase();
    if (EN_ACRONYMS[l]) return EN_ACRONYMS[l];
    if (i > 0 && EN_SMALL.has(l)) return l;
    return p.charAt(0).toUpperCase() + p.slice(1);
  });
  return "EN-" + out.join("-") + ".md";
}

// Link-Ziele fuer die Wiki-Kopie umschreiben (Wiki-Seiten sind flach, Bilder brauchen absolute URLs)
function wikiTargetForEn(url, enFiles, deFiles) {
  if (/^(https?:|mailto:|#)/.test(url)) return null;
  const clean = url.split("#")[0];
  if (!clean) return null;
  let dec = clean;
  try { dec = decodeURIComponent(clean); } catch { /* keep raw */ }
  if (dec.startsWith("../assets/")) return `${RAW_MAIN}/docs/${dec.slice(3)}`;
  if (dec.startsWith("../")) {
    const base = dec.slice(3);
    if (base === "hermes-integration.md") return "hermes-integration";
    if (base === "README.md") return "Home";
    if (deFiles.has(base)) return toWikiName(base).replace(/\.md$/, "");
    return `${REPO_WEB}/blob/main/docs/${encodeURI(base)}`;
  }
  if (enFiles.has(dec)) return enWikiName(dec).replace(/\.md$/, "");
  return null;
}

function rewriteEnForWiki(text, enFiles, deFiles) {
  return text.replace(/\]\(([^)\s]+)\)/g, (m, url) => {
    const target = wikiTargetForEn(url, enFiles, deFiles);
    // Klammern im Ziel maskieren, sonst bricht die Markdown-Link-Klammer (z. B. Model-Context-Protocol-(MCP))
    return target ? `](${target.replace(/\(/g, "%28").replace(/\)/g, "%29")})` : m;
  });
}

function run(cmd, opts = {}) {
  console.log(`  $ ${cmd}`);
  if (DRY) return "";
  return execSync(cmd, { encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"], ...opts });
}

function main() {
  console.log(`📚 WIKI-SYNC (${DRY ? "DRY-RUN" : "Sync + Push"})`);
  console.log(`   Quelle: ${DOCS_DIR}`);
  console.log(`   Ziel:   ${WIKI_URL}\n`);

  // 1. Wiki klonen (frisch)
  if (!DRY) {
    fs.rmSync(WIKI_DIR, { recursive: true, force: true });
    run(`git clone --depth 1 ${WIKI_URL} "${WIKI_DIR}"`);
  } else {
    console.log("   (Dry-Run: kein Klon)");
  }

  // 2. Readmes kopieren
  const docFiles = fs.readdirSync(DOCS_DIR).filter((f) => f.endsWith(".md"));
  const synced = [];
  for (const docFile of docFiles) {
    if (docFile === "README.md" || docFile === "Releases.md" || docFile === "intro.md") {
      // REGEL (2026-08-22, Stefan): Die README/Home.md wird NICHT mehr vom Sync aktualisiert.
      // Die Readme gestaltet Stefan selbst; einzige erlaubte Änderung durch den Agent:
      // die Versionsnummer im Einleitungssatz. Home.md bleibt unangetastet.
      console.log(`   ⏭️  übersprungen (Readme-Pflege liegt bei Stefan): ${docFile}`);
      continue;
    }
    const wikiName = toWikiName(docFile);
    const src = path.join(DOCS_DIR, docFile);
    const dst = path.join(WIKI_DIR, wikiName);
    if (!DRY) {
      fs.copyFileSync(src, dst);
    }
    synced.push({ docFile, wikiName });
  }

  // 2b. Englische Readmes (docs/en/*.md) → Wiki-Seiten EN-<Titel>.md
  const enSynced = [];
  if (fs.existsSync(EN_DIR)) {
    const deFiles = new Set(
      docFiles.filter((f) => f !== "README.md" && f !== "Releases.md" && f !== "intro.md")
    );
    const enFiles = new Set(fs.readdirSync(EN_DIR).filter((f) => f.endsWith(".md")));
    for (const enFile of [...enFiles].sort()) {
      const wikiName = enWikiName(enFile);
      if (!DRY) {
        const text = rewriteEnForWiki(fs.readFileSync(path.join(EN_DIR, enFile), "utf-8"), enFiles, deFiles);
        fs.writeFileSync(path.join(WIKI_DIR, wikiName), text, "utf-8");
      }
      enSynced.push({ enFile, wikiName });
    }
  }

  // 3. Veraltete Wiki-Seiten löschen — NUR Seiten aus der expliziten Alt-Liste.
  //    Nie unbekannte/manuelle Seiten anfassen (EN-*, Security-Policy.md, Readme-Pflege).
  const wikiFiles = DRY ? [] : fs.readdirSync(WIKI_DIR).filter((f) => f.endsWith(".md"));
  const orphans = (DRY ? DEPRECATED_PAGES : wikiFiles).filter(
    (f) => DEPRECATED_PAGES.includes(f) && !isProtectedPage(f)
  );

  console.log(`\n📄 ${synced.length} Readmes → Wiki (${DRY ? "geplant" : "kopiert"}):`);
  for (const s of synced) {
    console.log(`   ✅ ${s.docFile} → ${s.wikiName}`);
  }
  if (enSynced.length > 0) {
    console.log(`\n🌐 ${enSynced.length} englische Readmes → Wiki (${DRY ? "geplant" : "kopiert"}):`);
    for (const s of enSynced) console.log(`   ✅ en/${s.enFile} → ${s.wikiName}`);
  }

  if (orphans.length > 0) {
    console.log(`\n🗑️  ${orphans.length} verwaiste Wiki-Seite(n) ${DRY ? "würden gelöscht" : "gelöscht"}:`);
    for (const o of orphans) {
      console.log(`   ❌ ${o}`);
      if (!DRY) fs.rmSync(path.join(WIKI_DIR, o), { force: true });
      // Sidebar-Bereinigung: verwaiste Links aus _Sidebar.md entfernen
      if (!DRY) {
        const sidebarPath = path.join(WIKI_DIR, "_Sidebar.md");
        if (fs.existsSync(sidebarPath)) {
          const sidebar = fs.readFileSync(sidebarPath, "utf-8");
          const base = o.replace(/\.md$/, "");
          // Link-Zeile: [Titel](base) oder [Titel](base) mit Sonderzeichen
          const linkPattern = new RegExp(`^\\* \\[[^\\]]*\\]\\(${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)[\\s\\S]*?$`, "m");
          const cleaned = sidebar.replace(linkPattern, "").replace(/\n{3,}/g, "\n\n");
          fs.writeFileSync(sidebarPath, cleaned, "utf-8");
          console.log(`   ♻️  _Sidebar.md: verwaisten Link '[${base}]' entfernt`);
        }
      }
    }
  } else {
    console.log("\n🗑️  Keine verwaisten Wiki-Seiten.");
  }

  // 3b. Sidebar: englischen Abschnitt pflegen (idempotent, ersetzt vorhandenen Abschnitt)
  if (!DRY && enSynced.length > 0) {
    const sidebarPath = path.join(WIKI_DIR, "_Sidebar.md");
    if (fs.existsSync(sidebarPath)) {
      let sidebar = fs.readFileSync(sidebarPath, "utf-8").replace(/\r\n/g, "\n");
      const marker = "\n## English\n";
      const cut = sidebar.indexOf(marker);
      if (cut >= 0) sidebar = sidebar.slice(0, cut);
      const ordered = [...enSynced].sort((a, b) =>
        a.wikiName === "EN-README.md" ? -1 : b.wikiName === "EN-README.md" ? 1 : a.wikiName.localeCompare(b.wikiName)
      );
      const lines = ordered.map((s) => {
        const page = s.wikiName.replace(/\.md$/, "");
        const label = page.replace(/^EN-/, "");
        return `* [${label}](${page})`;
      });
      sidebar = sidebar.replace(/\s+$/, "") + "\n" + marker + "\n" + lines.join("\n") + "\n";
      fs.writeFileSync(sidebarPath, sidebar, "utf-8");
      console.log(`\n🧭 _Sidebar.md: English-Abschnitt mit ${enSynced.length} Links geschrieben`);
    }
  }

  // 4. Commit + Push (nur bei echten Änderungen)
  if (DRY) {
    console.log("\n🏁 DRY-RUN beendet — nichts geändert, nichts gepusht.");
    return;
  }

  const status = run(`git -C "${WIKI_DIR}" status --porcelain`).trim();
  if (!status) {
    console.log("\n✅ Wiki ist bereits aktuell — keine Änderungen, kein Push.");
    return;
  }

  run(`git -C "${WIKI_DIR}" add -A`);
  run(`git -C "${WIKI_DIR}" commit -m "Wiki-Sync: Readmes aktualisiert (docs → Wiki)"`);
  run(`git -C "${WIKI_DIR}" push origin master`);
  console.log("\n✅ Wiki-Sync abgeschlossen + gepusht.");
}

try {
  main();
} catch (err) {
  console.error(`\n❌ Wiki-Sync fehlgeschlagen: ${err.message}`);
  process.exit(1);
}

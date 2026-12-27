import fs from "fs";
import path from "path";

// UI-Plugin-SDK — Plugin-Verzeichnis + Manifest-Erkennung.
// Plugin-Datei (Code):  <id>.tsx / .ts / .jsx / .js
// Manifest (Metadaten, optional): <id>.manifest.json
//
// Der Plugin-Code wird NIE direkt von hier ausgeführt — dieses Modul listet
// nur Dateien und validiert Metadaten. Daten-/Aktions-Zugriff läuft später
// ausschließlich über die MCP-Engine (Kernschutz).

// Der Einbauplatz "command" ist abgeschafft — das CRM hat keine
// Befehlspalette. Diese Liste ist die einzige Quelle der erlaubten Bereiche.
export const UI_PLUGIN_AREAS = ["page", "dashboardCard", "adminTab"] as const;
export type UiPluginArea = (typeof UI_PLUGIN_AREAS)[number];

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string | null;
  capabilities: string[];
  // genau eine Stelle je Plugin. `area` ist der geprueften Wert,
  // `areas` die Datenform der Spalte (immer 0 oder 1 Eintrag).
  area: UiPluginArea | null;
  areas: UiPluginArea[];
}

export interface PluginFileEntry {
  manifest: PluginManifest;
  file_name: string;
  source_path: string;
}

const CODE_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js"];

// Verzeichnis für Plugin-Dateien. Im Container: Volume-Mount via LOUIS_PLUGIN_DIR.
// Lokal (Dev/Fallback): ./plugins relativ zum Arbeitsverzeichnis.
export function getPluginDirectory(): string {
  if (process.env.LOUIS_PLUGIN_DIR && process.env.LOUIS_PLUGIN_DIR.trim() !== "") {
    return path.resolve(process.env.LOUIS_PLUGIN_DIR);
  }
  return path.resolve(process.cwd(), "plugins");
}

export type ManifestValidation =
  | { ok: true; manifest: PluginManifest }
  | { ok: false; error: string };

export function validateManifest(raw: unknown): ManifestValidation {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: "Manifest muss ein JSON-Objekt sein" };
  }
  const m = raw as Record<string, unknown>;

  if (typeof m.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(m.id)) {
    return { ok: false, error: "Feld 'id' fehlt oder ist ungültig (a-z, 0-9, Bindestrich, max. 80 Zeichen)" };
  }
  if (typeof m.name !== "string" || m.name.trim().length === 0) {
    return { ok: false, error: "Feld 'name' fehlt" };
  }

  const version = typeof m.version === "string" && m.version.trim() !== "" ? m.version.trim() : "1.0.0";
  const description = typeof m.description === "string" ? m.description : null;

  const capabilities = Array.isArray(m.capabilities)
    ? m.capabilities.filter((c): c is string => typeof c === "string")
    : [];

  // `area` hat Vorrang; die alte Form `areas` bleibt gueltig, solange sie
  // genau einen gueltigen Eintrag nennt. Mehr als ein Eintrag oder ein unbekannter Wert wird
  // mit Grund abgelehnt — nicht still gefiltert.
  const known = (v: unknown): v is UiPluginArea =>
    typeof v === "string" && (UI_PLUGIN_AREAS as readonly string[]).includes(v);

  let area: UiPluginArea | null = null;
  if (m.area !== undefined) {
    if (!known(m.area)) {
      return { ok: false, error: "Feld 'area' nennt einen unbekannten Bereich" };
    }
    area = m.area;
  } else if (m.areas !== undefined) {
    if (!Array.isArray(m.areas)) {
      return { ok: false, error: "Feld 'areas' muss eine Liste sein" };
    }
    if (m.areas.length > 1) {
      return { ok: false, error: "Feld 'areas' darf höchstens einen Bereich nennen" };
    }
    if (m.areas.length === 1) {
      if (!known(m.areas[0])) {
        return { ok: false, error: "Feld 'areas' nennt einen unbekannten Bereich" };
      }
      area = m.areas[0];
    }
  }

  return {
    ok: true,
    manifest: {
      id: m.id,
      name: m.name.trim(),
      version,
      description,
      capabilities,
      area,
      areas: area ? [area] : []
    }
  };
}

export interface ManifestWarning {
  file_name: string;
  plugin_id: string | null;
  message: string;
}

export interface PluginManifestScan {
  entries: PluginFileEntry[];
  warnings: ManifestWarning[];
}

function manifestIdGuess(raw: unknown, base: string): string {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const id = (raw as Record<string, unknown>).id;
    if (typeof id === "string" && id.length > 0) return id;
  }
  return base;
}

// Listet alle Plugin-Dateien im Plugin-Verzeichnis und liest deren Manifeste.
// Dateien ohne Sidecar-Manifest erhalten ein Default-Manifest (id/name = Dateibasis) und
// bleiben gueltig — der Bereich kommt dann aus register({ area }) im Code (E-12).
// Abgelehnte Manifeste werden mit Grund gemeldet, damit die Oberflaeche sie zeigen kann.
export async function listPluginManifests(): Promise<PluginManifestScan> {
  const dir = getPluginDirectory();
  let files: string[];
  try {
    files = fs.readdirSync(dir);
  } catch {
    return { entries: [], warnings: [] };
  }

  const entries: PluginFileEntry[] = [];
  const warnings: ManifestWarning[] = [];

  for (const entry of files) {
    const ext = path.extname(entry);
    if (!CODE_EXTENSIONS.includes(ext)) continue;

    const base = path.basename(entry, ext);
    const manifestPath = path.join(dir, `${base}.manifest.json`);

    let manifest: PluginManifest;
    if (fs.existsSync(manifestPath)) {
      let raw: unknown;
      try {
        raw = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      } catch {
        warnings.push({
          file_name: entry,
          plugin_id: base,
          message: "Beschreibungsdatei ist kein gültiges JSON"
        });
        continue;
      }
      const validation = validateManifest(raw);
      if (!validation.ok) {
        warnings.push({ file_name: entry, plugin_id: manifestIdGuess(raw, base), message: validation.error });
        continue;
      }
      manifest = validation.manifest;
    } else {
      manifest = {
        id: base,
        name: base,
        version: "0.0.0",
        description: null,
        capabilities: [],
        area: null,
        areas: []
      };
    }

    entries.push({ manifest, file_name: entry, source_path: path.join(dir, entry) });
  }

  return { entries, warnings };
}

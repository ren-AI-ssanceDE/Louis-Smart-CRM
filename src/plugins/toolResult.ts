// src/plugins/toolResult.ts
// UI-Plugin-SDK — normalisierter Rückgabe-Vertrag für ctx.callTool.
//
// ctx.callTool reicht die Server-Envelope von callPluginTool
// ({ success, result: { content }, error, execution_time_ms, server_name }) NICHT mehr
// roh an Plugin-Code. Diese reinen, browser-unabhängigen Helfer entpacken sie:
//
//   normalizeCallToolResult(envelope) -> content (wirft bei Fehler)
//   parseToolResult(content)          -> Text-String oder geparstes JSON
//
// Beide Funktionen sind frei von React-/Browser-API und direkt testbar.

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function tryParseJson(text: string): unknown {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return text;
    }
  }
  return text;
}

/**
 * Entpackt die Server-Envelope eines callPluginTool-Aufrufs.
 * Wirft einen generischen Fehler bei Erfolg:false/Fehler (Regel: UI generisch,
 * Details bleiben im Server-Log); liefert bei Erfolg result.content (oder result).
 */
export function normalizeCallToolResult(envelope: unknown): unknown {
  const record = asRecord(envelope);
  const success = record?.success === true;
  const error = record && typeof record.error === "string" ? record.error : null;
  if (!record || !success || error !== null) {
    throw new Error("Der Aufruf ist fehlgeschlagen.");
  }
  const result = record.result;
  const resultRecord = asRecord(result);
  if (resultRecord && Array.isArray(resultRecord.content)) {
    return resultRecord.content;
  }
  return result;
}

/**
 * Konvertiert ein MCP-content-Array ([{ type:"text", text }]) in einen nutzbaren Wert:
 * konkatenierter Text aller Text-Blöcke; ist er valides JSON, das geparste Objekt/Array.
 */
export function parseToolResult(content: unknown): unknown {
  if (!Array.isArray(content)) {
    return content;
  }
  const texts: string[] = [];
  for (const block of content) {
    const blockRecord = asRecord(block);
    if (blockRecord && blockRecord.type === "text" && typeof blockRecord.text === "string") {
      texts.push(blockRecord.text);
    }
  }
  if (texts.length === 0) {
    return undefined;
  }
  return tryParseJson(texts.join(""));
}

/**
 * Ergebnis der Klartext-Zerlegung: die erkannten Datensätze und der Text, der VOR dem ersten
 * Datensatz-Block stand (Vorspann wie „25 Nachrichten gefunden"). Der Vorspann wird bewusst kein
 * Datensatz, sonst entstünde aus jeder Kopfzeile ein Schein-Eintrag.
 */
export interface TextRecords {
  records: Record<string, string>[];
  remainder: string;
}

interface ParsedBlock {
  lines: string[];
  hasPair: boolean;
  record: Record<string, string>;
}

/**
 * Trennt eine Zeile am ERSTEN Doppelpunkt. Liegt keiner vor oder ist der Schlüssel leer, ist die
 * Zeile kein Schlüssel-Wert-Paar. Der Wert bleibt roh, damit Zeitstempel wie „10:30:00" unverändert
 * bleiben.
 */
function splitKeyValue(line: string): { key: string; value: string } | null {
  const separator = line.indexOf(":");
  if (separator <= 0) return null;
  const key = line.slice(0, separator).trim();
  if (!key) return null;
  return { key, value: line.slice(separator + 1).trim() };
}

function parseBlock(block: string): ParsedBlock {
  const lines = block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const fields: Record<string, string> = {};
  const textLines: string[] = [];
  let hasPair = false;
  for (const line of lines) {
    const pair = splitKeyValue(line);
    if (pair === null) {
      textLines.push(line);
      continue;
    }
    hasPair = true;
    // Erster Treffer gewinnt: eine doppelt gelieferte Kennung darf den Wert nicht überschreiben.
    if (!Object.prototype.hasOwnProperty.call(fields, pair.key)) {
      fields[pair.key] = pair.value;
    }
  }
  if (!hasPair) {
    return { lines, hasPair, record: { text: lines.join("\n") } };
  }
  if (textLines.length > 0) {
    fields.text = textLines.join("\n");
  }
  return { lines, hasPair, record: fields };
}

/**
 * Zerlegt eine Klartext-Antwort eines MCP-Werkzeugs deterministisch in Datensätze. Nicht-JSON-Tools
 * liefern ihre Einträge als `Key: Wert`-Blöcke, durch Leerzeile getrennt.
 *
 * Vertrag:
 * - Nur `string` wird zerlegt; alles andere (auch `undefined`, das `parseToolResult` ohne Text-Block
 *   liefert) ergibt `{ records: [], remainder: "" }` — JSON bleibt Sache von `parseToolResult`.
 * - `\r\n`/`\r` werden zu `\n` normalisiert, Zeilen getrimmt; Blöcke trennen an einer oder mehr
 *   Leerzeilen.
 * - Innerhalb eines Blocks trennt der erste Doppelpunkt Schlüssel und Wert; Zeilen ohne Doppelpunkt
 *   werden im Feld `text` gesammelt (Textkörper).
 * - Ein Block ohne einziges Paar ergibt `{ text: <Block> }`, sofern er nach dem ersten Datensatz-Block
 *   steht; steht er davor, ist er Vorspann und landet in `remainder`.
 * - Enthält die ganze Antwort kein einziges Paar, wird jeder Block ein Datensatz mit `text`.
 */
export function parseTextRecords(value: unknown): TextRecords {
  if (typeof value !== "string") {
    return { records: [], remainder: "" };
  }
  const normalized = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) {
    return { records: [], remainder: "" };
  }
  const blocks = normalized
    .split(/\n(?:[ \t]*\n)+/)
    .map(parseBlock)
    .filter((block) => block.lines.length > 0);
  if (blocks.length === 0) {
    return { records: [], remainder: "" };
  }
  const firstRecord = blocks.findIndex((block) => block.hasPair);
  if (firstRecord < 0) {
    return { records: blocks.map((block) => block.record), remainder: "" };
  }
  const records: Record<string, string>[] = [];
  for (let index = firstRecord; index < blocks.length; index += 1) {
    records.push(blocks[index].record);
  }
  const remainder = blocks
    .slice(0, firstRecord)
    .map((block) => block.lines.join("\n"))
    .join("\n\n")
    .trim();
  return { records, remainder };
}

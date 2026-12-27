import * as esbuild from "esbuild";

// UI-Plugin-SDK — serverseitiger Plugin-Compiler.
// Kompiliert eine Plugin-Datei (TS/TSX/JS/JSX) zu einem ESM-Modul, das der
// Client zur Laufzeit via Blob-URL importiert. JSX wird auf die automatische
// Runtime `louis-plugin-sdk/jsx-runtime` gemappt — der SDK (per Import-Map
// injiziert) liefert `jsx`/`jsxs`/`Fragment` auf Basis des Host-React.

function loaderForFileName(fileName: string): "tsx" | "ts" | "jsx" | "js" {
  if (fileName.endsWith(".tsx")) return "tsx";
  if (fileName.endsWith(".ts")) return "ts";
  if (fileName.endsWith(".jsx")) return "jsx";
  return "js";
}

export interface PluginCompileResult {
  code: string;
  error: string | null;
}

export async function compilePluginSource(source: string, fileName: string): Promise<PluginCompileResult> {
  try {
    const result = await esbuild.transform(source, {
      loader: loaderForFileName(fileName),
      jsx: "automatic",
      jsxImportSource: "louis-plugin-sdk",
      format: "esm",
      target: "es2020",
      sourcemap: "inline"
    });
    return { code: result.code, error: null };
  } catch (err) {
    return { code: "", error: err instanceof Error ? err.message : String(err) };
  }
}

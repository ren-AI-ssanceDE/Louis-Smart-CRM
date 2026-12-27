import React from "react";
import { toast } from "sonner";
import i18next from "i18next";
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "../server/router";
import { trpc } from "../lib/trpc";
import { PluginButton, PluginCard, PluginInput, PluginSelect, PluginBadge, PluginTextArea, PluginStack, PluginGrid, PluginTable, PluginTabs, PluginModal, PluginCheckbox, PluginLabel, PluginSpinner, PluginEmptyState, PluginPagination, PluginPortal } from "./components";
import { normalizeCallToolResult, parseTextRecords, parseToolResult } from "./toolResult";

// UI-Plugin-SDK — Client-Runtime.
// Injektion per Import-Map: die Plugin-Module (serverseitig mit esbuild kompiliert,
// `jsxImportSource: "louis-plugin-sdk"`) importieren `louis-plugin-sdk` bzw.
// `louis-plugin-sdk/jsx-runtime` — beide Specifier werden auf EINE Blob-URL gemappt,
// deren Modul JSX-Runtime + `register` + Komponenten-Katalog auf Basis des Host-React
// (`window.__LOUIS_REACT__`) bereitstellt.

// Der vierte Einbauplatz "command" ist abgeschafft — das CRM hat keine
// Befehlspalette. Die Liste ist die einzige Quelle fuer Typ, Pruefung und Filter.
export const PLUGIN_AREAS = ["page", "dashboardCard", "adminTab"] as const;
export type UiPluginArea = (typeof PLUGIN_AREAS)[number];
// Vertragsversion. Ein Plugin darf `apiVersion` nennen; fehlt das Feld,
// gilt Version 1. Eine unbekannte Version wird sichtbar abgelehnt (Fehlerflaeche).
export const SDK_VERSION = 1;

// Je Gattung EINE Liste — sie ist die Quelle fuer die Exportzeile des
// SDK-Blobs. Der Waechter-Test haelt Liste und erzeugten Text deckungsgleich; ein Blick nur auf
// das Window-Objekt wuerde die Hooks nicht erfassen (sie stehen in keinem Window-Objekt).
export const SDK_HOOK_EXPORTS = [
  "useState",
  "useEffect",
  "useLayoutEffect",
  "useCallback",
  "useMemo",
  "useRef",
  "useId",
  "useReducer",
  "useContext",
  "createContext",
  "Fragment"
] as const;

export const SDK_COMPONENT_EXPORTS = [
  "Button",
  "Card",
  "Input",
  "Select",
  "Badge",
  "TextArea",
  "Stack",
  "Grid",
  "Table",
  "Tabs",
  "Modal",
  "Checkbox",
  "Label",
  "Spinner",
  "EmptyState",
  "Pagination",
  "Portal"
] as const;

export const SDK_HELPER_EXPORTS = ["parseToolResult", "parseTextRecords"] as const;

export const SDK_COMPONENT_IMPLEMENTATIONS: Record<string, unknown> = {
  Button: PluginButton,
  Card: PluginCard,
  Input: PluginInput,
  Select: PluginSelect,
  Badge: PluginBadge,
  TextArea: PluginTextArea,
  Stack: PluginStack,
  Grid: PluginGrid,
  Table: PluginTable,
  Tabs: PluginTabs,
  Modal: PluginModal,
  Checkbox: PluginCheckbox,
  Label: PluginLabel,
  Spinner: PluginSpinner,
  EmptyState: PluginEmptyState,
  Pagination: PluginPagination,
  Portal: PluginPortal
};

export const SDK_HELPER_IMPLEMENTATIONS: Record<string, unknown> = {
  parseToolResult,
  parseTextRecords
};

// Der Text des SDK-Blobs wird aus den Listen erzeugt (keine zweite Wahrheit).
export function buildSdkSource(): string {
  const hookLines = SDK_HOOK_EXPORTS.map((name) => `export const ${name} = React.${name};`);
  const componentLines = SDK_COMPONENT_EXPORTS.map((name) => `export const ${name} = components.${name};`);
  const helperLines = SDK_HELPER_EXPORTS.map((name) => `export const ${name} = helpers.${name};`);
  return [
    "const React = window.__LOUIS_REACT__;",
    "function createElement(type, props, key) {",
    "  if (props != null && key != null) { return React.createElement(type, Object.assign({}, props, { key: key })); }",
    "  return React.createElement(type, props);",
    "}",
    "export function jsx(type, props, key) { return createElement(type, props, key); }",
    "export function jsxs(type, props, key) { return createElement(type, props, key); }",
    ...hookLines,
    "export function register(def) {",
    "  window.__LOUIS_REGISTER__(def);",
    "}",
    "const components = window.__LOUIS_COMPONENTS__;",
    ...componentLines,
    "const helpers = window.__LOUIS_HELPERS__;",
    ...helperLines
  ].join("\n");
}

// Parameter einer angesprungenen Flaeche. Ein Datensatz wird ueber seine
// Kennung geoeffnet; das Plugin bekommt sie unveraendert als ctx.host.params.
export type PluginNavParams = Record<string, string>;

export interface PluginContext {
  pluginId: string;
  // statische Daten aus register({ data }) — nicht aus der Beschreibungsdatei.
  data: Record<string, unknown>;
  host: {
    // navigate(ziel, params?) — z. B. navigate("invoices", { id }) oeffnet
    // die Rechnung, navigate("plugin:<id>", params) eine Plugin-Seite mit Parametern.
    navigate: (target: string, params?: PluginNavParams) => void;
    params: PluginNavParams;
    notify: (message: string) => void;
  };
  callTool: (server: string, tool: string, args?: Record<string, unknown>) => Promise<unknown>;
  tools: {
    // Werkzeugverzeichnis as above — nur Metadaten, keine Feld-Schemas.
    list: () => Promise<
      Array<{ server_name: string; tool_name: string; description: string; required_args: string[] }>
    >;
  };
  storage: {
    get: (key: string) => Promise<unknown>;
    set: (key: string, value: unknown) => Promise<void>;
    // Schluessel entfernen und alle Schluessel auflisten.
    remove: (key: string) => Promise<void>;
    list: () => Promise<string[]>;
  };
  i18n: {
    // aktive Sprache des CRM (z. B. "de"), damit ein Plugin sie zeigen kann.
    locale: string;
    t: (key: string, params?: Record<string, string>) => string;
  };
}

export interface PluginComponentProps {
  ctx: PluginContext;
}

export interface PluginDefinition {
  id: string;
  area: UiPluginArea;
  title?: string;
  component: React.ComponentType<PluginComponentProps>;
  // Vertragsversion, Standard 1 (SDK_VERSION).
  apiVersion?: number;
  data?: Record<string, unknown>;
  i18n?: Record<string, Record<string, string>>;
}

interface PluginRegistry {
  registered: PluginDefinition[];
  register(def: PluginDefinition): void;
  unregister(id: string): void;
}

// Entzug der Freigabe wirkt im laufenden Client. Die Flaeche wird aus
// der Registry entfernt und ihre Modul-Adresse freigegeben; ein zu diesem Zeitpunkt bereits
// laufender Aufruf kann nicht zurueckgenommen werden (Grenze steht in der Doku, Abschnitt 7).
export function releasePluginSurface(id: string, urls: Record<string, string>): void {
  window.__LOUIS_PLUGIN_REGISTRY__?.unregister(id);
  const url = urls[id];
  if (url) {
    URL.revokeObjectURL(url);
    delete urls[id];
  }
}

declare global {
  interface Window {
    __LOUIS_REACT__?: typeof React;
    __LOUIS_PLUGIN_REGISTRY__?: PluginRegistry;
    __LOUIS_REGISTER__?: (def: unknown) => void;
    __LOUIS_COMPONENTS__?: Record<string, unknown>;
    __LOUIS_HELPERS__?: Record<string, unknown>;
    __LOUIS_SDK_INJECTED__?: boolean;
  }
}

// Vanilla-tRPC-Client für die Plugin-Runtime (callTool/storage) — unabhängig von React Query.
let vanillaClient: ReturnType<typeof createTRPCProxyClient<AppRouter>> | null = null;
function getVanillaClient(): ReturnType<typeof createTRPCProxyClient<AppRouter>> {
  if (!vanillaClient) {
    vanillaClient = createTRPCProxyClient<AppRouter>({
      links: [httpBatchLink({ url: "/api/trpc" })]
    });
  }
  return vanillaClient;
}

// Fehler der Plugin-Runtime gehen an den Server — ohne Stack, gekuerzt
// serverseitig. Der Kanal darf nie selbst zum Fehler werden, deshalb ohne Rueckmeldung.
function describePluginError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "";
}

export function reportPluginFailure(pluginId: string, phase: "load" | "render", error: unknown): void {
  try {
    const message = describePluginError(error);
    void getVanillaClient()
      .reportPluginError.mutate({ plugin_id: pluginId, phase, message })
      .catch(() => undefined);
  } catch {
    // Der Fehlerkanal schweigt, wenn er selbst nicht erreichbar ist.
  }
}

// Laufzeit-Vertrag: ein Plugin MUSS eine auf Modulebene definierte Komponente
// registrieren. Die Pruefung liegt hier im Host, damit sie echt testbar ist; der
// SDK-Blob delegiert nur noch an diese Funktion (eine Quelle der Wahrheit).
export function assertPluginDefinition(def: unknown): void {
  if (typeof def !== "object" || def === null) {
    throw new Error("Plugin-Registrierung erwartet ein Objekt");
  }
  const candidate = def as Record<string, unknown>;
  if (typeof candidate.id !== "string" || candidate.id.length === 0) {
    throw new Error("Plugin-Registrierung erfordert eine 'id'");
  }
  const area = candidate.area;
  if (typeof area !== "string" || !(PLUGIN_AREAS as readonly string[]).includes(area)) {
    throw new Error("Plugin-Registrierung erfordert einen bekannten Bereich");
  }
  const apiVersion = candidate.apiVersion ?? SDK_VERSION;
  if (apiVersion !== SDK_VERSION) {
    throw new Error("Plugin-Vertragsversion wird nicht unterstuetzt");
  }
  if (typeof candidate.component !== "function") {
    throw new Error("Plugin-Registrierung erfordert eine 'component'");
  }
}

export function registerPlugin(def: unknown): void {
  assertPluginDefinition(def);
  const registry = window.__LOUIS_PLUGIN_REGISTRY__;
  if (!registry) {
    throw new Error("Plugin-Registry ist nicht initialisiert");
  }
  registry.register(def as PluginDefinition);
}

// Platzhalter fuer ein Plugin, dessen Code nicht geladen werden konnte: die
// Flaeche bleibt sichtbar und die Error-Boundary zeigt ihre generische Meldung,
// statt dass das Plugin lautlos verschwindet. Der Grund steht im Protokoll.
const BrokenPluginComponent: React.ComponentType<PluginComponentProps> = () => {
  throw new Error("Plugin-Komponente nicht verfuegbar");
};

function ensureSdkInjected(): void {
  if (window.__LOUIS_SDK_INJECTED__) return;
  window.__LOUIS_SDK_INJECTED__ = true;
  window.__LOUIS_REACT__ = React;
  window.__LOUIS_COMPONENTS__ = { ...SDK_COMPONENT_IMPLEMENTATIONS };
  window.__LOUIS_HELPERS__ = { ...SDK_HELPER_IMPLEMENTATIONS };
  window.__LOUIS_REGISTER__ = registerPlugin;

  const registry: PluginRegistry = {
    registered: [],
    register(def) {
      const idx = this.registered.findIndex((d) => d.id === def.id);
      if (idx >= 0) this.registered[idx] = def;
      else this.registered.push(def);
      window.dispatchEvent(new CustomEvent("louis-plugin-registered", { detail: def }));
    },
    unregister(id) {
      const before = this.registered.length;
      this.registered = this.registered.filter((d) => d.id !== id);
      if (this.registered.length !== before) {
        window.dispatchEvent(new CustomEvent("louis-plugin-registered", { detail: null }));
      }
    }
  };
  window.__LOUIS_PLUGIN_REGISTRY__ = registry;

  const sdkSource = buildSdkSource();

  const sdkUrl = URL.createObjectURL(new Blob([sdkSource], { type: "text/javascript" }));
  const importMap = {
    imports: {
      "louis-plugin-sdk": sdkUrl,
      "louis-plugin-sdk/jsx-runtime": sdkUrl
    }
  };
  const script = document.createElement("script");
  script.type = "importmap";
  script.textContent = JSON.stringify(importMap);
  document.head.appendChild(script);
}

interface PluginLoadFailure {
  title?: string;
  area: UiPluginArea;
}

export function useUiPlugins(): {
  definitions: PluginDefinition[];
  pages: PluginDefinition[];
  dashboardCards: PluginDefinition[];
  adminTabs: PluginDefinition[];
} {
  const [definitions, setDefinitions] = React.useState<PluginDefinition[]>([]);
  const [loadFailures, setLoadFailures] = React.useState<Record<string, PluginLoadFailure>>({});
  const utils = trpc.useUtils();
  const loadedMtimes = React.useRef<Record<string, number>>({});
  const blobUrls = React.useRef<Record<string, string>>({});
  const activeIds = React.useRef<Set<string>>(new Set());

  const { data: plugins } = trpc.listUiPlugins.useQuery(undefined, {
    refetchInterval: 5000
  });
  const { data: mtimes } = trpc.getPluginMtimes.useQuery(undefined, {
    refetchInterval: 3000
  });

  const loadCode = React.useCallback(
    async (plugin: { plugin_id: string; name: string; areas: UiPluginArea[] }) => {
      try {
        const res = await utils.getPluginCode.fetch({ plugin_id: plugin.plugin_id });
        const previous = blobUrls.current[plugin.plugin_id];
        if (previous) URL.revokeObjectURL(previous);
        const blob = new Blob([res.code], { type: "text/javascript" });
        const url = URL.createObjectURL(blob);
        blobUrls.current[plugin.plugin_id] = url;
        await import(/* @vite-ignore */ url);
        if (!activeIds.current.has(plugin.plugin_id)) {
          // Freigabe wurde waehrend des Ladens entzogen: keine Flaeche stehen lassen.
          releasePluginSurface(plugin.plugin_id, blobUrls.current);
          return;
        }
        setLoadFailures((prev) => {
          if (!(plugin.plugin_id in prev)) return prev;
          const next = { ...prev };
          delete next[plugin.plugin_id];
          return next;
        });
      } catch (err) {
        console.error("Plugin-Code konnte nicht geladen werden:", plugin.plugin_id, err);
        reportPluginFailure(plugin.plugin_id, "load", err);
        const area = plugin.areas[0];
        if (area) {
          setLoadFailures((prev) => ({
            ...prev,
            [plugin.plugin_id]: { title: plugin.name, area }
          }));
        }
      }
    },
    [utils]
  );

  React.useEffect(() => {
    ensureSdkInjected();
    setDefinitions([...(window.__LOUIS_PLUGIN_REGISTRY__?.registered ?? [])]);
    const onRegistered = () => {
      setDefinitions([...(window.__LOUIS_PLUGIN_REGISTRY__?.registered ?? [])]);
    };
    window.addEventListener("louis-plugin-registered", onRegistered);
    return () => window.removeEventListener("louis-plugin-registered", onRegistered);
  }, []);

  React.useEffect(() => {
    if (!plugins) return;
    activeIds.current = new Set(plugins.filter((p) => p.is_enabled === true).map((p) => p.plugin_id));
    for (const p of plugins) {
      if (!p.is_enabled) continue;
      const mtime = mtimes?.[p.file_name];
      if (mtime === undefined) continue;
      if (loadedMtimes.current[p.file_name] === mtime) continue;
      loadedMtimes.current[p.file_name] = mtime;
      void loadCode({ plugin_id: p.plugin_id, name: p.name, areas: p.areas });
    }
  }, [plugins, mtimes, loadCode]);

  // Flaechen nicht mehr aktiver Plugins verschwinden sofort, ohne
  // Neuladen — das Entfernen loest dieselbe Aktualisierung aus wie die Registrierung.
  React.useEffect(() => {
    if (!plugins) return;
    const active = activeIds.current;
    for (const def of [...(window.__LOUIS_PLUGIN_REGISTRY__?.registered ?? [])]) {
      if (!active.has(def.id)) releasePluginSurface(def.id, blobUrls.current);
    }
    setLoadFailures((prev) => {
      const keep = Object.entries(prev).filter(([id]) => active.has(id));
      return keep.length === Object.keys(prev).length ? prev : Object.fromEntries(keep);
    });
  }, [plugins]);

  // Ein Plugin, dessen Code nicht geladen werden konnte, bleibt als Platzhalter
  // in seiner Area sichtbar — die Flaeche zeigt die generische Meldung der
  // Error-Boundary, statt dass das Plugin lautlos aus der Oberflaeche faellt.
  const failedDefinitions = React.useMemo<PluginDefinition[]>(
    () =>
      Object.entries(loadFailures).map(([id, failure]) => ({
        id,
        area: failure.area,
        title: failure.title,
        component: BrokenPluginComponent
      })),
    [loadFailures]
  );

  const allDefinitions = React.useMemo(() => {
    const registered = new Set(definitions.map((d) => d.id));
    const missing = failedDefinitions.filter((d) => !registered.has(d.id));
    return missing.length === 0 ? definitions : [...definitions, ...missing];
  }, [definitions, failedDefinitions]);

  const pages = React.useMemo(() => allDefinitions.filter((d) => d.area === "page"), [allDefinitions]);
  const dashboardCards = React.useMemo(
    () => allDefinitions.filter((d) => d.area === "dashboardCard"),
    [allDefinitions]
  );
  const adminTabs = React.useMemo(() => allDefinitions.filter((d) => d.area === "adminTab"), [allDefinitions]);

  return { definitions: allDefinitions, pages, dashboardCards, adminTabs };
}

// Rueckfallkette Plugin-Bundle (aktive Sprache) -> deutsches Bundle ->
// Schluessel. Jeder fehlende Schluessel wird einmal gemeldet (Set im Modulscope). Es gibt
// bewusst KEINEN globalen Lookup — der koennte fremde Host-Schluessel treffen (E-7).
const gemeldeteFehlendeSchluessel = new Set<string>();
// Einmal-Meldung je Text: einfache Klammern werden nicht ersetzt und erscheinen woertlich.
const gemeldeteEinfacheKlammern = new Set<string>();

function aktiveSprache(): string {
  return i18next.language?.split("-")[0] ?? "de";
}

function pluginText(
  def: PluginDefinition,
  key: string,
  params?: Record<string, string>,
  sprache: string = aktiveSprache()
): string {
  const bundles = def.i18n ?? {};
  const text = bundles[sprache]?.[key] ?? bundles.de?.[key];
  if (text === undefined) {
    const marke = `${def.id}|${sprache}|${key}`;
    if (!gemeldeteFehlendeSchluessel.has(marke)) {
      gemeldeteFehlendeSchluessel.add(marke);
      console.warn(`[Plugin-Sprache] ${def.id}: Schluessel "${key}" fehlt (${sprache})`);
    }
    return key;
  }
  let out = text;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.split(`{{${k}}}`).join(v);
    }
    // Nach dem Ersetzen pruefen, ob ein Platzhalter in einfachen Klammern stehen geblieben ist
    // (z. B. "{time}" statt "{{time}}") — sonst erscheint er woertlich in der Oberflaeche.
    const ohneDoppelte = out.split("{{").join("").split("}}").join("");
    const einfach = /\{[A-Za-z_][A-Za-z0-9_]*\}/.exec(ohneDoppelte);
    if (einfach) {
      const marke = `${def.id}|${sprache}|${key}|${einfach[0]}`;
      if (!gemeldeteEinfacheKlammern.has(marke)) {
        gemeldeteEinfacheKlammern.add(marke);
        console.warn(
          `[Plugin-Sprache] ${def.id}: Text "${key}" enthaelt ${einfach[0]} in einfachen Klammern — ersetzt werden nur doppelte Klammern`
        );
      }
    }
  }
  return out;
}

export function buildPluginContext(
  def: PluginDefinition,
  navigate: (target: string, params?: PluginNavParams) => void,
  params: PluginNavParams = {}
): PluginContext {
  const client = getVanillaClient();
  const sprache = aktiveSprache();
  return {
    pluginId: def.id,
    data: def.data ?? {},
    host: {
      navigate,
      params,
      notify: (message: string) => toast(message)
    },
    tools: {
      list: async () => await client.listPluginTools.query()
    },
    callTool: async (server: string, tool: string, args?: Record<string, unknown>) => {
      const envelope = await client.callPluginTool.mutate({ plugin_id: def.id, server, tool, args: args ?? {} });
      return normalizeCallToolResult(envelope);
    },
    storage: {
      get: async (key: string) => {
        const r = await client.getPluginStorage.query({ plugin_id: def.id });
        return (r.storage as Record<string, unknown>)[key];
      },
      set: async (key: string, value: unknown) => {
        await client.setPluginStorage.mutate({ plugin_id: def.id, key, value });
      },
      remove: async (key: string) => {
        await client.removePluginStorage.mutate({ plugin_id: def.id, key });
      },
      list: async () => {
        const r = await client.getPluginStorage.query({ plugin_id: def.id });
        return Object.keys((r.storage as Record<string, unknown>) ?? {});
      }
    },
    i18n: {
      locale: sprache,
      t: (key: string, params?: Record<string, string>) => pluginText(def, key, params, sprache)
    }
  };
}

// Stabiler Host fuer alle Plugin-Flaechen: die Komponente kommt aus der Definition
// (auf Modulebene des Plugins definiert) und behaelt damit ihre Identitaet. Der
// Kontext wird pro Definition und Navigations-Callback zwischengespeichert, damit
// er nicht bei jedem Host-Render neu entsteht.
export function PluginMount({
  definition,
  navigate,
  params
}: {
  definition: PluginDefinition;
  navigate: (target: string, params?: PluginNavParams) => void;
  params?: PluginNavParams;
}): React.ReactNode {
  const ctx = React.useMemo(
    () => buildPluginContext(definition, navigate, params ?? {}),
    [definition, navigate, params]
  );
  return <definition.component ctx={ctx} />;
}

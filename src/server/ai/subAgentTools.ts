// ---------------------------------------------------------------------------
// Sub-Agent-Tool-Auflösung (required_tools aus delegate_subtask).
// Reine, leichtgewichtige Funktion OHNE schwere Importe (kein DB-/MCP-/LLM-Bezug)
// — dadurch isoliert testbar, ohne den agentRuntime-Modulgraphen zu ziehen.
//
// Semantik: Bei gesetzter Liste werden EXAKT diese Tools freigeschaltet
// (Katalog-Tools nach name, MCP-Tools nach normalized_tool_name); die als
// `alwaysExcluded` übergebene Menge (SUBAGENT_CORE_EXCLUDED) bleibt als harter
// Boden immer ausgeschlossen. Ohne Liste → null (der Aufrufer nutzt dann die
// Domänen-Logik).
// ---------------------------------------------------------------------------

export interface ResolvedSubAgentToolSet<T> {
  catalogTools: T[];
  mcpToolNames: Set<string>;
}

export function resolveSubAgentTools<T extends { name: string }>(
  requiredTools: string[] | undefined,
  catalog: T[],
  mcpToolNames: string[],
  alwaysExcluded: ReadonlySet<string>
): ResolvedSubAgentToolSet<T> | null {
  if (!requiredTools || requiredTools.length === 0) return null;
  const allowed = new Set(requiredTools);
  return {
    catalogTools: catalog.filter((t) => allowed.has(t.name) && !alwaysExcluded.has(t.name)),
    mcpToolNames: new Set(mcpToolNames.filter((n) => allowed.has(n)))
  };
}

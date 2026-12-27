import React from "react";
import { ChevronDown, ChevronUp, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";

// Das Werkzeugverzeichnis der Oberflaeche sichtbar machen.
// Gespeist aus `listPluginTools` (Servername, Werkzeugname, Beschreibung, Pflichtfelder — keine
// Feld-Schemas). Deklarierte Faehigkeiten (`mcp:<server>:<tool>`) werden am Eintrag markiert,
// damit man sieht, ob eine Zusage ueberhaupt auf ein freigegebenes Werkzeug zeigt.

export interface PluginToolEntry {
  server_name: string;
  tool_name: string;
  description: string;
  required_args: string[];
}

function istFaehigkeit(capabilities: string[], werkzeug: PluginToolEntry): boolean {
  return capabilities.includes(`mcp:${werkzeug.server_name}:${werkzeug.tool_name}`);
}

export function PluginToolDirectory({
  tools,
  capabilities
}: {
  tools: PluginToolEntry[];
  capabilities: string[];
}) {
  const { t } = useTranslation();
  const [offen, setOffen] = React.useState(false);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOffen((v) => !v)}
        aria-expanded={offen}
        className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
      >
        <Wrench size={13} />
        {t('admin:plugins.tools.title', {
          count: tools.length,
          defaultValue: 'Verfügbare Werkzeuge ({{count}})'
        })}
        {offen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {offen && (
        <div className="rounded-lg border border-white/5 bg-primary-dark/40 divide-y divide-white/5">
          <p className="px-3 py-2 text-[11px] text-slate-500">
            {t('admin:plugins.tools.hint', {
              defaultValue: 'Diese Werkzeuge darf eine Fläche aufrufen — Servername · Werkzeugname.'
            })}
          </p>
          {tools.length === 0 && (
            <p className="px-3 py-2 text-xs text-slate-500">
              {t('admin:plugins.tools.empty', {
                defaultValue: 'Kein Werkzeug ist für die Oberfläche freigegeben.'
              })}
            </p>
          )}
          <div className="max-h-64 overflow-y-auto">
            {tools.map((werkzeug) => (
              <div
                key={`${werkzeug.server_name}|${werkzeug.tool_name}`}
                className="px-3 py-2 text-xs flex flex-wrap items-center gap-2"
              >
                <span className="text-slate-500">{werkzeug.server_name}</span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-slate-200">{werkzeug.tool_name}</span>
                {werkzeug.required_args.length > 0 && (
                  <span className="text-[10px] text-slate-500">
                    {t('admin:plugins.tools.required', { defaultValue: 'Pflicht' })}:{' '}
                    <span className="font-mono">{werkzeug.required_args.join(', ')}</span>
                  </span>
                )}
                {istFaehigkeit(capabilities, werkzeug) && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent-blue/10 text-accent-blue">
                    {t('admin:plugins.tools.capability', { defaultValue: 'Fähigkeit' })}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import React from "react";
import { createPortal } from "react-dom";
import i18next from "i18next";

// Die Bausteine des SDK sprechen die Sprache des CRM (dieselbe Quelle wie die App).
function sdkText(key: string, defaultValue: string): string {
  // Vor der Sprachinitialisierung (oder bei fehlendem Schluessel) gilt der mitgegebene Text —
  // ein leerer Beschriftungstext waere schlimmer als ein vorbelegter.
  const text = i18next.t(`common:${key}`, { defaultValue });
  return typeof text === "string" && text.length > 0 ? text : defaultValue;
}

// UI-Plugin-SDK — kuratierter Komponenten-Katalog.
// Accent-stylte Basis-Komponenten, die der SDK den Plugins als Oberfläche
// exportiert (analog Komponenten-Export). Bewusst minimal + wiederverwendbar
// (Design-Regel: etablierte App-Muster statt neuer Komponenten).

type Variant = "primary" | "secondary" | "danger";

const BUTTON_VARIANTS: Record<Variant, string> = {
  primary: "bg-accent-orange text-white hover:opacity-90",
  secondary: "bg-primary-light border border-white/10 text-white hover:bg-primary-light/80",
  danger: "bg-red-500/20 border border-red-500/30 text-red-200 hover:bg-red-500/30"
};

export function PluginButton({ children, onClick, variant = "primary", disabled }: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: Variant;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-lg font-bold text-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]}`}
    >
      {children}
    </button>
  );
}

export function PluginCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="bg-primary-light border border-white/5 rounded-xl p-6">
      {title && (
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">{title}</h3>
      )}
      {children}
    </div>
  );
}

export function PluginInput({ value, onChange, placeholder }: {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-accent-orange"
    />
  );
}

export function PluginSelect({ value, onChange, options }: {
  value?: string;
  onChange?: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-orange"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function PluginBadge({ children, tone = "blue" }: {
  children: React.ReactNode;
  tone?: "blue" | "orange" | "green" | "slate";
}) {
  const TONES: Record<string, string> = {
    blue: "bg-accent-blue/10 text-accent-blue",
    orange: "bg-accent-orange/10 text-accent-orange",
    green: "bg-emerald-500/20 text-emerald-300",
    slate: "bg-slate-500/20 text-slate-400"
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function PluginTextArea({ value, onChange, placeholder, rows = 4 }: {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      rows={rows}
      onChange={(e) => onChange?.(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-accent-orange resize-y"
    />
  );
}

export function PluginStack({ children, direction = "col", gap = 12 }: {
  children: React.ReactNode;
  direction?: "col" | "row";
  gap?: number;
}) {
  const isRow = direction === "row";
  return (
    <div className={`flex ${isRow ? "flex-row items-center" : "flex-col"}`} style={{ gap: `${gap}px` }}>
      {children}
    </div>
  );
}

export function PluginGrid({ children, columns = 2, gap = 12 }: {
  children: React.ReactNode;
  columns?: number;
  gap?: number;
}) {
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: `${gap}px` }}>
      {children}
    </div>
  );
}

export function PluginTable({ columns, rows, emptyText }: {
  columns: Array<{ key: string; label: string; render?: (row: Record<string, unknown>) => React.ReactNode }>;
  rows: Array<Record<string, unknown>>;
  emptyText?: string;
}) {
  if (!rows.length) {
    return <PluginEmptyState text={emptyText} />;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/10 text-left">
            {columns.map((c) => (
              <th key={c.key} className="py-2 pr-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-white/5">
              {columns.map((c) => (
                <td key={c.key} className="py-2 pr-4 text-white align-top">
                  {c.render ? c.render(row) : String(row[c.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PluginTabs({ tabs, value, onChange }: {
  tabs: Array<{ value: string; label: string }>;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-white/10 pb-2 mb-3">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            onClick={() => onChange?.(tab.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
              active
                ? "bg-accent-orange text-white"
                : "bg-primary-light border border-white/10 text-slate-300 hover:bg-primary-light/80"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

// Formular- und Zustandsbausteine.
// Muster wie im CRM (Accent-Farbe, Etiketten über dem Feld), nicht neu erfunden.
export function PluginCheckbox({ checked, onChange, disabled, children }: {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-200 select-none cursor-pointer">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        className="h-4 w-4 rounded border border-white/20 bg-primary-dark accent-accent-orange cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      />
      {children}
    </label>
  );
}

export function PluginLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-bold text-slate-400 mb-1">
      {children}
    </label>
  );
}

export function PluginSpinner({ label, size = 16 }: { label?: string; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-400">
      <span
        role="status"
        aria-label={label ?? sdkText("sdk_loading", "Lädt")}
        className="rounded-full border-2 border-white/20 border-t-accent-orange animate-spin"
        style={{ width: size, height: size }}
      />
      {label && <span>{label}</span>}
    </span>
  );
}

export function PluginEmptyState({ text, children }: { text?: string; children?: React.ReactNode }) {
  return (
    <div className="text-sm text-slate-500 py-4">
      {children ?? text ?? sdkText("sdk_empty", "Keine Einträge.")}
    </div>
  );
}

// Blaettern wie in den Listen des CRM: Zurueck, Zaehler, Weiter.
export function PluginPagination({ page, totalPages, onChange }: {
  page: number;
  totalPages: number;
  onChange?: (page: number) => void;
}) {
  const gesamt = Math.max(1, totalPages);
  const aktuell = Math.min(Math.max(1, page), gesamt);
  const knopf =
    "p-2 text-slate-400 hover:text-white bg-primary-light border border-white/5 disabled:opacity-30 disabled:hover:text-slate-400 rounded-lg cursor-pointer transition-all active:scale-95";
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-3">
      <div className="text-xs text-slate-500 font-bold uppercase tracking-wider">
        Seite {aktuell} von {gesamt}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={sdkText("sdk_previous", "Zurück")}
          onClick={() => onChange?.(Math.max(1, aktuell - 1))}
          disabled={aktuell === 1}
          className={knopf}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <span className="text-xs text-slate-300 font-mono font-bold bg-primary-dark/80 px-3 py-1.5 rounded-lg border border-white/5 min-w-[56px] text-center">
          {aktuell} / {gesamt}
        </span>
        <button
          type="button"
          aria-label={sdkText("sdk_next", "Weiter")}
          onClick={() => onChange?.(Math.min(gesamt, aktuell + 1))}
          disabled={aktuell === gesamt}
          className={knopf}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  );
}

// rendert ausserhalb des Plugin-Teilbaums (z. B. Vollbild-Overlays).
export function PluginPortal({ children }: { children: React.ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}

export function PluginModal({ open, title, onClose, children }: {
  open?: boolean;
  title?: string;
  onClose?: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-primary-dark border border-white/10 rounded-xl w-full max-w-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          {title && <h3 className="text-base font-black text-white">{title}</h3>}
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl leading-none cursor-pointer">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

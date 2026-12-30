import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Puzzle, RefreshCw, FileCode2, Wand2, X, Trash2, Pencil, AlertTriangle } from 'lucide-react';
import { trpc } from '../../lib/trpc';
import { UiPlugin, UiPluginListItem } from '../../types';
import { Dialog } from '../ui/Dialog';
import { PluginToolDirectory } from './PluginToolDirectory';

// „Settings → Plugins"-UI.
// Liste + Opt-in-Aktivierung + Capability-Anzeige + Consent (voller Code-Vertrauen, keine Sandbox).

export function PluginsTab() {
  const { t } = useTranslation();
  const utils = trpc.useUtils();
  const { data: plugins = [], isLoading } = trpc.listUiPlugins.useQuery(undefined, {
    refetchInterval: 5000
  });

  const [discoverWarnings, setDiscoverWarnings] = useState<
    Array<{ file_name: string; plugin_id: string | null; message: string }>
  >([]);
  const discover = trpc.discoverPlugins.useMutation({
    onSuccess: (data) => {
      setDiscoverWarnings(data.warnings ?? []);
      utils.listUiPlugins.invalidate();
    }
  });
  const setEnabled = trpc.setPluginEnabled.useMutation({
    onSuccess: () => utils.listUiPlugins.invalidate()
  });

  // Grenze fuer den Plugin-Speicher — eine Einstellung, kein Festwert.
  const { data: storageLimit } = trpc.getPluginStorageLimit.useQuery();
  // Werkzeugverzeichnis der Oberflaeche — eine Abfrage, die alle Eintraege teilen.
  const { data: verfuegbareWerkzeuge } = trpc.listPluginTools.useQuery();
  const [limitValue, setLimitValue] = useState<string>("");
  // Zwei Schalter: CRM-Werkzeuge fuer Erweiterungen (kommen aus der KI-Konfiguration).
  const { data: crmTools } = trpc.getPluginCrmTools.useQuery();
  const setCrmTools = trpc.setPluginCrmTools.useMutation({
    onSuccess: () => {
      utils.getPluginCrmTools.invalidate();
      // Das Werkzeugverzeichnis haengt an denselben Schaltern — mitziehen.
      utils.listPluginTools.invalidate();
    }
  });
  const setLimit = trpc.setPluginStorageLimit.useMutation({
    onSuccess: () => utils.getPluginStorageLimit.invalidate()
  });
  useEffect(() => {
    const current = storageLimit?.limit_bytes;
    setLimitValue(typeof current === "number" && current > 0 ? String(current) : "");
  }, [storageLimit?.limit_bytes]);

  const saveLimit = () => {
    const raw = limitValue.trim();
    setLimit.mutate({ limit_bytes: raw === "" ? null : Number(raw) });
  };

  const [consentDraft, setConsentDraft] = useState<Record<string, boolean>>({});

  const consentFor = (plugin: UiPluginListItem): boolean =>
    consentDraft[plugin.plugin_id] ?? plugin.consent_granted === true;

  const setConsentFor = (pluginId: string, value: boolean) => {
    setConsentDraft((prev) => ({ ...prev, [pluginId]: value }));
  };

  // Die Oberflaeche sendet den tatsaechlichen Haken-Wert; die
  // Sperre des Knopfes bleibt davon unberuehrt, der Server prueft ihn zusaetzlich.
  const enable = (plugin: UiPluginListItem) => {
    setEnabled.mutate({ plugin_id: plugin.plugin_id, is_enabled: true, consent_granted: consentFor(plugin) });
  };
  const disable = (plugin: UiPluginListItem) => {
    setEnabled.mutate({ plugin_id: plugin.plugin_id, is_enabled: false, consent_granted: false });
  };

  const generate = trpc.generatePlugin.useMutation({
    onSuccess: (data) => {
      setGeneratedSource(data.source);
      utils.listUiPlugins.invalidate();
    },
    onError: (err) => {
      // Kennwert not_feasible = keine passende Datenquelle; eigene Warnung.
      if (err.message === "not_feasible") setBuilderNotFeasible(true);
      else setBuilderError(true);
    }
  });

  const [builderPrompt, setBuilderPrompt] = useState("");
  const [builderArea, setBuilderArea] = useState<"page" | "dashboardCard" | "adminTab">("page");
  const [generatedSource, setGeneratedSource] = useState<string | null>(null);
  const [builderError, setBuilderError] = useState(false);
  const [builderNotFeasible, setBuilderNotFeasible] = useState(false);

  const submitGenerate = () => {
    if (!builderPrompt.trim()) return;
    setBuilderError(false);
    setBuilderNotFeasible(false);
    generate.mutate({ prompt: builderPrompt.trim(), area: builderArea });
  };

  // --- Editor (manuell + Agent) ---
  const [editingPluginId, setEditingPluginId] = useState<string | null>(null);
  const [editorSource, setEditorSource] = useState("");
  const [editorName, setEditorName] = useState("");
  const [editorVersion, setEditorVersion] = useState("");
  const [editorDescription, setEditorDescription] = useState("");
  const [editorArea, setEditorArea] = useState<"page" | "dashboardCard" | "adminTab">("page");
  const [compileError, setCompileError] = useState<string | null>(null);
  const [agentPrompt, setAgentPrompt] = useState("");
  const [agentSuccess, setAgentSuccess] = useState(false);

  const saveSource = trpc.savePluginSource.useMutation({
    onSuccess: () => {
      utils.listUiPlugins.invalidate();
      setEditingPluginId(null);
    },
    onError: (err) => setCompileError(err.message)
  });
  const editAgent = trpc.editPlugin.useMutation({
    onSuccess: (data) => {
      setEditorSource(data.source);
      setEditorName(data.plugin.name);
      setEditorVersion(data.plugin.version);
      setEditorDescription(data.plugin.description ?? "");
      setEditorArea((data.plugin.areas?.[0] as "page" | "dashboardCard" | "adminTab") ?? "page");
      setCompileError(null);
      setAgentSuccess(true);
    },
    onError: (err) =>
      setCompileError(
        err.message === "not_feasible"
          ? t('admin:plugins.builder.not_feasible', { defaultValue: 'Für diese Beschreibung ist keine passende Datenquelle verfügbar. Es wurde nichts gespeichert.' })
          : err.message
      )
  });

  const openEditor = async (plugin: UiPluginListItem) => {
    setEditingPluginId(plugin.plugin_id);
    setCompileError(null);
    setAgentPrompt("");
    setAgentSuccess(false);
    setEditorName(plugin.name);
    setEditorVersion(plugin.version);
    setEditorDescription(plugin.description ?? "");
    setEditorArea((plugin.areas?.[0] as "page" | "dashboardCard" | "adminTab") ?? "page");
    setEditorSource("");
    try {
      const data = await utils.getPluginSource.fetch({ plugin_id: plugin.plugin_id });
      setEditorSource(data.source);
      setEditorName(data.manifest.name);
      setEditorVersion(data.manifest.version);
      setEditorDescription(data.manifest.description ?? "");
      setEditorArea((data.manifest.areas?.[0] as "page" | "dashboardCard" | "adminTab") ?? "page");
    } catch {
      // Quelle konnte nicht geladen werden — Metadaten aus der Liste bleiben bestehen.
    }
  };
  const closeEditor = () => {
    setEditingPluginId(null);
    setCompileError(null);
    setAgentPrompt("");
    setAgentSuccess(false);
  };
  const submitSave = () => {
    if (!editingPluginId || !editorSource.trim()) return;
    setCompileError(null);
    saveSource.mutate({
      plugin_id: editingPluginId,
      source: editorSource,
      name: editorName,
      version: editorVersion,
      description: editorDescription,
      area: editorArea
    });
  };
  const submitAgentEdit = () => {
    if (!editingPluginId || !agentPrompt.trim()) return;
    setCompileError(null);
    setAgentSuccess(false);
    editAgent.mutate({ plugin_id: editingPluginId, prompt: agentPrompt.trim() });
  };

  // --- Deinstallation (Löschen) ---
  const [deleteTarget, setDeleteTarget] = useState<UiPluginListItem | null>(null);
  const [deleteError, setDeleteError] = useState(false);
  const deleteMutation = trpc.deletePlugin.useMutation({
    onSuccess: () => {
      utils.listUiPlugins.invalidate();
      setDeleteTarget(null);
      setDeleteError(false);
    },
    onError: () => setDeleteError(true)
  });

  return (
    <div className="space-y-6 font-sans">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-accent-orange/10 rounded-xl border border-accent-orange/20">
            <Puzzle size={20} className="text-accent-orange" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white font-display uppercase tracking-wider">
              {t('admin:plugins.title', { defaultValue: 'UI-Plugins' })}
            </h3>
            <p className="text-xs text-slate-500">
              {t('admin:plugins.subtitle', { defaultValue: 'Eigene UI-Plugins entdecken, aktivieren und freigeben.' })}
            </p>
          </div>
        </div>
        <button
          onClick={() => discover.mutate()}
          disabled={discover.isPending}
          className="px-4 py-2 rounded-lg font-bold text-sm bg-accent-orange text-white hover:opacity-90 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw size={16} className={discover.isPending ? 'animate-spin' : ''} />
          {discover.isPending
            ? t('admin:plugins.discovering', { defaultValue: 'Suche läuft …' })
            : t('admin:plugins.discover', { defaultValue: 'Plugins suchen' })}
        </button>
      </div>

      <div className="bg-primary-light border border-white/5 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Wand2 size={16} className="text-accent-orange" />
          <span className="font-black text-white text-sm uppercase tracking-wider">
            {t('admin:plugins.builder.title', { defaultValue: 'Plugin-Builder' })}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          {t('admin:plugins.builder.subtitle', { defaultValue: 'Beschreibe ein Plugin in natürlicher Sprache — die Dateien werden automatisch erstellt.' })}
        </p>
        <textarea
          value={builderPrompt}
          onChange={(e) => setBuilderPrompt(e.target.value)}
          placeholder={t('admin:plugins.builder.prompt_placeholder', { defaultValue: 'z. B. „Erstelle mir eine neue Seite, die meine verbundenen Daten anzeigt.“' })}
          rows={3}
          className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-accent-orange resize-y"
        />
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={builderArea}
            onChange={(e) => setBuilderArea(e.target.value as "page" | "dashboardCard" | "adminTab")}
            className="bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-orange"
          >
            <option value="page">{t('admin:plugins.builder.area_page', { defaultValue: 'Eigene Seite' })}</option>
            <option value="dashboardCard">{t('admin:plugins.builder.area_dashboard', { defaultValue: 'Dashboard-Kachel' })}</option>
            <option value="adminTab">{t('admin:plugins.builder.area_admin', { defaultValue: 'Admin-Tab' })}</option>
          </select>
          <button
            onClick={submitGenerate}
            disabled={generate.isPending || !builderPrompt.trim()}
            className="px-4 py-2 rounded-lg font-bold text-sm bg-accent-orange text-white hover:opacity-90 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Wand2 size={16} className={generate.isPending ? 'animate-spin' : ''} />
            {generate.isPending
              ? t('admin:plugins.builder.generating', { defaultValue: 'Generierung läuft …' })
              : t('admin:plugins.builder.generate', { defaultValue: 'Plugin generieren' })}
          </button>
        </div>
        {builderError && (
          <div className="text-xs text-red-300">
            {t('admin:plugins.builder.error', { defaultValue: 'Plugin konnte nicht generiert werden.' })}
          </div>
        )}
        {builderNotFeasible && (
          <div className="text-xs text-amber-300">
            {t('admin:plugins.builder.not_feasible', { defaultValue: 'Für diese Beschreibung ist keine passende Datenquelle verfügbar. Es wurde nichts gespeichert.' })}
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl border border-white/10 bg-white/5 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs font-bold text-slate-400 mb-1">
            {t('admin:plugins.storage_limit.label', { defaultValue: 'Speichergrenze je Plugin (Bytes)' })}
          </label>
          <input
            type="number"
            min={1}
            value={limitValue}
            onChange={(e) => setLimitValue(e.target.value)}
            placeholder={t('admin:plugins.storage_limit.placeholder', { defaultValue: 'leer = unbegrenzt' })}
            className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200"
          />
        </div>
        <button
          onClick={saveLimit}
          disabled={setLimit.isPending || (limitValue.trim() !== "" && !(Number(limitValue) > 0))}
          className="px-4 py-2 rounded-lg text-xs font-bold bg-accent-orange text-white hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {t('admin:plugins.storage_limit.save', { defaultValue: 'Grenze speichern' })}
        </button>
        {setLimit.isError && (
          <span className="text-xs text-slate-400">
            {t('admin:plugins.storage_limit.failed', { defaultValue: 'Grenze konnte nicht gespeichert werden.' })}
          </span>
        )}
        {setLimit.data && setLimit.data.ok === false && (
          <span className="text-xs text-slate-400">
            {t('admin:plugins.storage_limit.unavailable', { defaultValue: 'Keine Konfiguration vorhanden.' })}
          </span>
        )}
      </div>

      <div className="p-4 rounded-xl border border-white/10 bg-white/5 space-y-3">
        <div className="text-xs font-bold text-slate-300">
          {t('admin:plugins.crm_tools.title', { defaultValue: 'CRM-Werkzeuge für Erweiterungen' })}
        </div>
        <p className="text-[11px] text-slate-500">
          {t('admin:plugins.crm_tools.hint', { defaultValue: 'Gilt für Firmen, Kontakte, Rechnungen, Angebote, Kanban, Vault, Notizen und Vorlagen. Jede Erweiterung braucht zusätzlich Aktivierung und Zustimmung.' })}
        </p>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={crmTools?.read !== false}
            disabled={setCrmTools.isPending || !crmTools}
            onChange={(e) => setCrmTools.mutate({ read: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-accent-orange"
          />
          <span className="text-xs text-slate-300">
            {t('admin:plugins.crm_tools.read', { defaultValue: 'CRM-Daten lesen erlauben' })}
          </span>
        </label>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={crmTools?.write === true}
            disabled={setCrmTools.isPending || !crmTools}
            onChange={(e) => setCrmTools.mutate({ write: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-accent-orange"
          />
          <span className="text-xs text-slate-300">
            {t('admin:plugins.crm_tools.write', { defaultValue: 'CRM-Daten ändern erlauben' })}
          </span>
        </label>
        {setCrmTools.isError && (
          <p className="text-xs text-slate-400">
            {t('admin:plugins.crm_tools.failed', { defaultValue: 'Einstellung konnte nicht gespeichert werden.' })}
          </p>
        )}
      </div>

      {discoverWarnings.length > 0 && (
        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 space-y-1">
          <div className="text-xs font-black uppercase tracking-wider text-red-300">
            {t('admin:plugins.warnings.title', { defaultValue: 'Abgelehnte Dateien' })}
          </div>
          {discoverWarnings.map((warning) => (
            <div key={`${warning.file_name}-${warning.message}`} className="text-xs text-slate-300">
              <span className="font-mono text-slate-400">{warning.file_name}</span> — {warning.message}
            </div>
          ))}
        </div>
      )}

      {!isLoading && plugins.length === 0 && (
        <div className="p-8 rounded-xl border border-white/5 bg-primary-light/30 text-slate-400 text-sm">
          {t('admin:plugins.empty', { defaultValue: 'Keine Plugins gefunden. Lege Plugin-Dateien im Plugin-Verzeichnis ab und klicke auf „Plugins suchen“.' })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {plugins.map((plugin) => {
          const consented = consentFor(plugin);
          const enabled = plugin.is_enabled === true;
          return (
            <div key={plugin.plugin_id} className="bg-primary-light border border-white/5 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-white text-base">{plugin.name}</span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {t('admin:plugins.version', { defaultValue: 'Version' })} {plugin.version}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-500/20 text-slate-400'}`}>
                      {enabled ? t('admin:plugins.enabled', { defaultValue: 'Aktiviert' }) : t('admin:plugins.disabled', { defaultValue: 'Deaktiviert' })}
                    </span>
                  </div>
                  {plugin.description && <p className="text-sm text-slate-400 mt-1">{plugin.description}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-orange w-4 h-4 cursor-pointer"
                      checked={consented}
                      onChange={(e) => setConsentFor(plugin.plugin_id, e.target.checked)}
                    />
                    <span className="text-xs text-slate-400">{t('admin:plugins.consent_label', { defaultValue: 'Ich bin einverstanden, dass dieses Plugin mit vollem Code-Zugriff (ohne Sandbox) läuft.' })}</span>
                  </label>
                  {enabled ? (
                    <button onClick={() => disable(plugin)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/20 border border-red-500/30 text-red-200 hover:bg-red-500/30 transition-all">
                      {t('admin:plugins.deactivate', { defaultValue: 'Deaktivieren' })}
                    </button>
                  ) : (
                    <button
                      onClick={() => enable(plugin)}
                      disabled={!consented}
                      title={!consented ? t('admin:plugins.consent_hint', { defaultValue: 'Aktivierte Plugins laufen mit vollem Vertrauen. Aktiviere nur Plugins aus vertrauenswürdiger Quelle.' }) : undefined}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-accent-orange text-white hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {t('admin:plugins.activate', { defaultValue: 'Aktivieren' })}
                    </button>
                  )}
                  <button
                    onClick={() => openEditor(plugin)}
                    title={t('admin:plugins.editor.edit', { defaultValue: 'Bearbeiten' })}
                    className="p-1.5 rounded-lg border border-white/5 text-slate-400 hover:text-accent-blue hover:border-accent-blue/40 transition-all"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => { setDeleteError(false); setDeleteTarget(plugin); }}
                    title={t('admin:plugins.delete.button', { defaultValue: 'Löschen' })}
                    className="p-1.5 rounded-lg border border-white/5 text-slate-400 hover:text-red-400 hover:border-red-400/30 transition-all"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-2 text-xs text-slate-500">
                <FileCode2 size={14} className="shrink-0 mt-0.5" />
                <div>
                  <span className="font-mono">{plugin.file_name}</span>
                  {plugin.source_path && <div className="text-slate-600">{t('admin:plugins.source', { defaultValue: 'Quelle' })}: {plugin.source_path}</div>}
                </div>
              </div>

              {plugin.last_error_at_utc && (
                <div className="flex items-start gap-2 text-xs text-red-300/80">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">
                      {t('admin:plugins.last_error', { defaultValue: 'Letzter Fehler' })}
                    </span>
                    <span className="text-slate-500"> · {new Date(plugin.last_error_at_utc).toLocaleString()}</span>
                    {plugin.last_error_message && (
                      <div className="text-slate-400 break-words">{plugin.last_error_message}</div>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-white/5">
                <PluginToolDirectory
                  tools={verfuegbareWerkzeuge ?? []}
                  capabilities={plugin.capabilities}
                />
              </div>

              {(plugin.capabilities.length > 0 || plugin.areas.length > 0) && (
                <div className="flex flex-wrap gap-2 text-[10px]">
                  {plugin.capabilities.map((c) => (
                    <span key={c} className="px-2 py-0.5 rounded-full bg-accent-blue/10 text-accent-blue font-bold">{c}</span>
                  ))}
                  {plugin.areas.map((a) => (
                    <span key={a} className="px-2 py-0.5 rounded-full bg-accent-orange/10 text-accent-orange font-bold">{a}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {generatedSource !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-primary-dark border border-white/10 rounded-xl w-full max-w-3xl p-6 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">
                {t('admin:plugins.builder.view_source', { defaultValue: 'Quelle ansehen' })}
              </h3>
              <button
                onClick={() => setGeneratedSource(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <pre className="flex-1 overflow-auto bg-black/30 border border-white/10 rounded-lg p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap">
              {generatedSource}
            </pre>
          </div>
        </div>
      )}

      <Dialog
        isOpen={!!editingPluginId}
        onClose={closeEditor}
        title={t('admin:plugins.editor.title', { defaultValue: 'Plugin bearbeiten' })}
        size="4xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                {t('admin:plugins.editor.name_label', { defaultValue: 'Name' })}
              </label>
              <input
                value={editorName}
                onChange={(e) => setEditorName(e.target.value)}
                className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-orange"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                {t('admin:plugins.editor.version_label', { defaultValue: 'Version' })}
              </label>
              <input
                value={editorVersion}
                onChange={(e) => setEditorVersion(e.target.value)}
                className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-orange"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                {t('admin:plugins.editor.description_label', { defaultValue: 'Beschreibung' })}
              </label>
              <input
                value={editorDescription}
                onChange={(e) => setEditorDescription(e.target.value)}
                className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-orange"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                {t('admin:plugins.editor.area_label', { defaultValue: 'Bereich' })}
              </label>
              <select
                value={editorArea}
                onChange={(e) => setEditorArea(e.target.value as "page" | "dashboardCard" | "adminTab")}
                className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent-orange"
              >
                <option value="page">{t('admin:plugins.builder.area_page', { defaultValue: 'Eigene Seite' })}</option>
                <option value="dashboardCard">{t('admin:plugins.builder.area_dashboard', { defaultValue: 'Dashboard-Kachel' })}</option>
                <option value="adminTab">{t('admin:plugins.builder.area_admin', { defaultValue: 'Admin-Tab' })}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
              {t('admin:plugins.editor.source_label', { defaultValue: 'Quellcode (TSX)' })}
            </label>
            <textarea
              value={editorSource}
              onChange={(e) => setEditorSource(e.target.value)}
              spellCheck={false}
              rows={16}
              className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 font-mono text-xs text-slate-200 focus:outline-none focus:border-accent-orange resize-y"
            />
          </div>

          {compileError && (
            <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 break-words">
              <span className="font-bold">{t('admin:plugins.editor.compile_error', { defaultValue: 'Compile-Fehler' })}: </span>
              {compileError}
            </div>
          )}

          <div className="text-xs text-slate-500">
            {t('admin:plugins.editor.consent_reset_hint', { defaultValue: 'Nach dem Speichern wird das Plugin deaktiviert und muss erneut freigeben und aktiviert werden.' })}
          </div>

          <div className="border-t border-white/10 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <Wand2 size={14} className="text-accent-orange" />
              <span className="font-black text-white text-xs uppercase tracking-wider">
                {t('admin:plugins.editor.agent.title', { defaultValue: 'Mit Agent bearbeiten' })}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {t('admin:plugins.editor.agent.subtitle', { defaultValue: 'Beschreibe die gewünschte Änderung in natürlicher Sprache.' })}
            </p>
            {agentSuccess && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                {t('admin:plugins.editor.agent.success', { defaultValue: 'Änderungen wurden übernommen.' })}
              </div>
            )}
            <textarea
              value={agentPrompt}
              onChange={(e) => setAgentPrompt(e.target.value)}
              placeholder={t('admin:plugins.editor.agent.prompt_placeholder', { defaultValue: 'z. B. „Füge eine zweite Spalte hinzu, die den Status anzeigt.“' })}
              rows={2}
              className="w-full bg-primary-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-accent-orange resize-y"
            />
            <button
              onClick={submitAgentEdit}
              disabled={editAgent.isPending || !agentPrompt.trim()}
              className="px-4 py-2 rounded-lg font-bold text-sm bg-accent-orange text-white hover:opacity-90 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Wand2 size={14} className={editAgent.isPending ? 'animate-spin' : ''} />
              {editAgent.isPending
                ? t('admin:plugins.editor.agent.running', { defaultValue: 'Änderung läuft …' })
                : t('admin:plugins.editor.agent.run', { defaultValue: 'Mit Agent ändern' })}
            </button>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              onClick={closeEditor}
              className="px-4 py-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition-all"
            >
              {t('common:cancel', { defaultValue: 'Abbrechen' })}
            </button>
            <button
              onClick={submitSave}
              disabled={saveSource.isPending || !editorSource.trim()}
              className="px-4 py-2 rounded-lg font-bold text-sm bg-accent-orange text-white hover:opacity-90 transition-all disabled:opacity-50"
            >
              {saveSource.isPending
                ? t('admin:plugins.editor.saving', { defaultValue: 'Speichert …' })
                : t('admin:plugins.editor.save', { defaultValue: 'Speichern' })}
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t('admin:plugins.delete.title', { defaultValue: '⚠️ Plugin endgültig löschen?' })}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            {t('admin:plugins.delete.desc', { defaultValue: 'Die Plugin-Dateien und der Registry-Eintrag werden vollständig entfernt. Das kann nicht rückgängig gemacht werden.' })}
          </p>
          {deleteTarget && (
            <div className="text-xs text-slate-400 font-mono">
              {deleteTarget.name} · {deleteTarget.plugin_id}
            </div>
          )}
          {deleteError && (
            <div className="text-xs text-red-300">
              {t('admin:plugins.delete.error', { defaultValue: 'Plugin konnte nicht gelöscht werden.' })}
            </div>
          )}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition-all"
            >
              {t('common:cancel', { defaultValue: 'Abbrechen' })}
            </button>
            <button
              onClick={() => deleteTarget && deleteMutation.mutate({ plugin_id: deleteTarget.plugin_id })}
              disabled={deleteMutation.isPending}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-red-500/20 border border-red-500/30 text-red-200 hover:bg-red-500/30 transition-all disabled:opacity-50"
            >
              {deleteMutation.isPending
                ? t('admin:plugins.delete.deleting', { defaultValue: 'Löscht …' })
                : t('common:confirm_delete_btn', { defaultValue: 'Unwiderruflich Löschen' })}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

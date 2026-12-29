import React, { useState } from 'react';
import { isSecretEnvKey } from '../../lib/secretKeys.js';

// Gesetzte Geheimnisse werden nie im Klartext ins Formular gegeben: das Feld zeigt eine Maske,
// beim Speichern wird der gespeicherte Wert unverändert übernommen.
const MASKED_SECRET_VALUE = '••••••••';

function maskSecretEnvValues(env: Record<string, string>): Record<string, string> {
  const masked: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    masked[key] = isSecretEnvKey(key) && value.length > 0 ? MASKED_SECRET_VALUE : value;
  }
  return masked;
}

function restoreMaskedSecretEnvValues(
  masked: Record<string, string>,
  stored: Record<string, string> | null
): Record<string, string> {
  if (!stored) return masked;
  const restored: Record<string, string> = {};
  for (const [key, value] of Object.entries(masked)) {
    if (isSecretEnvKey(key) && value === MASKED_SECRET_VALUE && typeof stored[key] === 'string') {
      restored[key] = stored[key];
    } else {
      restored[key] = value;
    }
  }
  return restored;
}
import {
  Server,
  Plus,
  RefreshCw,
  Activity,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Crown,
  ShieldAlert,
  Terminal,
  Globe,
  Wrench,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Shield,
  Layers,
  ChevronRight,
  Sliders,
  Calendar,
  Mail,
  Github,
  Database,
  Search,
  MessageSquare,
  Store,
  Download,
  ExternalLink,
  Key,
  Check,
  Zap,
  Sparkles
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { trpc } from '../../lib/trpc';
// C.7/C.4 (Plan 2026-08-19): Chatprofile-Verwaltung + Genehmigungs-Queue
import { McpChatProfilesPanel } from './McpChatProfilesPanel';
import { McpApprovalsPanel } from './McpApprovalsPanel';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { McpTransportType, McpAuthType, McpPresetDefinition } from '../../types';
import { mapMcpErrorToField } from '../../lib/mcpFieldErrors';

export const McpClientSettingsTab: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);

  // Tab view
  const [activeTab, setActiveTab] = useState<'marketplace' | 'servers' | 'chatprofiles' | 'approvals'>('marketplace');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Data queries
  const { data: servers, refetch: refetchServers, isLoading: isServersLoading } = trpc.listServers.useQuery();
  const { data: discoveredTools, refetch: refetchTools } = trpc.listDiscoveredTools.useQuery();
  const { data: presetsCatalog, isLoading: isPresetsLoading } = trpc.getPresetsCatalog.useQuery();

  // Check URL query params for OAuth success callback
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('oauth') === 'success') {
      setActiveTab('servers');
      toast.success(t('admin:mcp_client.toast_oauth_connected'));
      refetchServers();
      refetchTools();
      const newUrl = window.location.pathname + '?tab=admin&subtab=mcp';
      window.history.replaceState({}, '', newUrl);
    } else if (params.get('subtab') === 'mcp') {
      setActiveTab('servers');
    }
  }, [refetchServers, refetchTools]);

  // Mutations
 // onSuccess-Refetch — nach dem Anlegen muss die Server-Liste sofort aktualisieren
  // und der "Aktive Server"-Tab aktiv werden (vorher blieb die Karte unsichtbar bis zum Reload)
  const createServerMutation = trpc.createServer.useMutation({
    onSuccess: () => {
      refetchServers();
      refetchTools();
      setActiveTab('servers');
    }
  });
  const updateServerMutation = trpc.updateServer.useMutation();
  const deleteServerMutation = trpc.deleteServer.useMutation();
  const pingServerMutation = trpc.pingServer.useMutation();
  const discoverToolsMutation = trpc.discoverTools.useMutation();
  const toggleToolMutation = trpc.toggleToolState.useMutation();
  const installPresetMutation = trpc.installPreset.useMutation();
  const initiateOAuthMutation = trpc.initiateOAuth.useMutation();

  // State for manual server modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingServerId, setEditingServerId] = useState<string | null>(null);
  const [selectedServerForTools, setSelectedServerForTools] = useState<string | null>(null);
  const [serverToDelete, setServerToDelete] = useState<{ id_uuid: string; server_name: string } | null>(null);

  // Form state for manual server
  const [serverName, setServerName] = useState('');
  const [description, setDescription] = useState('');
  const [transportType, setTransportType] = useState<McpTransportType>('http');
  const [endpointOrCommand, setEndpointOrCommand] = useState('');
  const [commandArgs, setCommandArgs] = useState('');
  const [envVars, setEnvVars] = useState('');
  // Rohwerte des geladenen Servers (nur für die Masken-Rückführung beim Speichern).
  const [storedEnvVars, setStoredEnvVars] = useState<Record<string, string> | null>(null);
  const [headers, setHeaders] = useState('');
  const [authType, setAuthType] = useState<McpAuthType>('none');
  const [authToken, setAuthToken] = useState('');
  const [isActive, setIsActive] = useState(true);
  // C.3: Timeout-/Session-Lifecycle-Konfiguration (Sekunden; leer = Default/kein Limit)
  const [idleTimeoutS, setIdleTimeoutS] = useState('');
  const [maxLifetimeS, setMaxLifetimeS] = useState('');
  const [connectTimeoutS, setConnectTimeoutS] = useState('');
  const [maxCallsS, setMaxCallsS] = useState('');
  // S30: OAuth-/Provisionierungs-Felder (datengetrieben statt hartkodiert).
  const [oauthScopes, setOauthScopes] = useState('');
  const [oauthClientId, setOauthClientId] = useState('');
  const [oauthClientSecret, setOauthClientSecret] = useState('');
  const [tokenEnvMap, setTokenEnvMap] = useState('');
  const [credentialFiles, setCredentialFiles] = useState('');
  const [homeMode, setHomeMode] = useState('');
  const [workingDir, setWorkingDir] = useState('');
  const [stdioEnv, setStdioEnv] = useState('');
  const [mcpProtocolVersion, setMcpProtocolVersion] = useState('');
  const [refreshSkewS, setRefreshSkewS] = useState('');
  // S30: Feldbezogene Fehler (genau ein Feld markiert; sonst generisch).
  const [fieldError, setFieldError] = useState<Record<string, string>>({});

  // State for preset installation modal
  const [selectedPreset, setSelectedPreset] = useState<McpPresetDefinition | null>(null);
  const [presetFieldValues, setPresetFieldValues] = useState<Record<string, string>>({});
  const [presetDisplayName, setPresetDisplayName] = useState('');
  const [installedOAuthServerId, setInstalledOAuthServerId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingServerId(null);
    setServerName('');
    setDescription('');
    setTransportType('http');
    setEndpointOrCommand('');
    setCommandArgs('');
    setEnvVars('');
    setHeaders('');
    setAuthType('none');
    setAuthToken('');
    setIsActive(true);
    setIdleTimeoutS('');
    setMaxLifetimeS('');
    setConnectTimeoutS('');
    setMaxCallsS('');
    setOauthScopes('');
    setOauthClientId('');
    setOauthClientSecret('');
    setTokenEnvMap('');
    setCredentialFiles('');
    setHomeMode('');
    setWorkingDir('');
    setStdioEnv('');
    setMcpProtocolVersion('');
    setRefreshSkewS('');
    setStoredEnvVars(null);
    setFieldError({});
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (srv: any) => {
    setEditingServerId(srv.id_uuid);
    setServerName(srv.server_name || '');
    setDescription(srv.description || '');
    setTransportType(srv.transport_type || 'http');
    setEndpointOrCommand(srv.endpoint_or_command || '');
    setCommandArgs(Array.isArray(srv.command_args) ? srv.command_args.join(' ') : '');
    const serverEnvVars: Record<string, string> = srv.env_vars && typeof srv.env_vars === 'object' ? srv.env_vars : {};
    setStoredEnvVars(serverEnvVars);
    setEnvVars(Object.keys(serverEnvVars).length ? JSON.stringify(maskSecretEnvValues(serverEnvVars), null, 2) : '');
    setHeaders(srv.headers ? JSON.stringify(srv.headers, null, 2) : '');
    setAuthType(srv.auth_type || 'none');
    setAuthToken(srv.auth_token_encrypted || '');
    setIsActive(srv.is_active ?? true);
    setIdleTimeoutS(srv.idle_timeout_s != null ? String(srv.idle_timeout_s) : '');
    setMaxLifetimeS(srv.max_lifetime_s != null ? String(srv.max_lifetime_s) : '');
    setConnectTimeoutS(srv.connect_timeout_s != null ? String(srv.connect_timeout_s) : '');
    setMaxCallsS(srv.max_calls_s != null ? String(srv.max_calls_s) : '');
    setOauthScopes(Array.isArray(srv.oauth_scopes) ? srv.oauth_scopes.join(' ') : (srv.oauth_scopes || ''));
    setOauthClientId(srv.oauth_client_id || '');
    setOauthClientSecret('');
    setTokenEnvMap(srv.token_env_map ? JSON.stringify(srv.token_env_map, null, 2) : '');
    setCredentialFiles(srv.credential_files ? JSON.stringify(srv.credential_files, null, 2) : '');
    setHomeMode(srv.home_mode || '');
    setWorkingDir(srv.working_dir || '');
    setStdioEnv(srv.stdio_env ? JSON.stringify(srv.stdio_env, null, 2) : '');
    setMcpProtocolVersion(srv.mcp_protocol_version || '');
    setRefreshSkewS(srv.refresh_skew_s != null ? String(srv.refresh_skew_s) : '');
    setFieldError({});
    setIsModalOpen(true);
  };

  // S30: fehlerhafte Felder rot markieren (genau ein Feld; sonst neutrale Border).
  const fieldCls = (key: string) =>
    `w-full px-3 py-2 bg-black/40 border rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono ${fieldError[key] ? 'border-red-500' : 'border-white/10'}`;

  const handleSaveServer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError({});
    if (!serverName.trim() || !endpointOrCommand.trim()) {
      toast.error(t('admin:mcp_client.toast_name_endpoint_required'));
      return;
    }

    const parseJson = (text: string, label: string): Record<string, string> | null => {
      if (!text.trim()) return {};
      try {
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(parsed)) {
          out[k] = typeof v === 'string' ? v : String(v);
        }
        return out;
      } catch {
        toast.error(t('admin:mcp_client.json_parse_error', { label }));
        return null;
      }
    };

    const parsedEnvRaw = parseJson(envVars, t('admin:mcp_client.label_env_vars'));
    if (parsedEnvRaw === null) return;
    const parsedEnv = restoreMaskedSecretEnvValues(parsedEnvRaw, storedEnvVars);
    const parsedHeaders = parseJson(headers, t('admin:mcp_client.label_headers'));
    if (parsedHeaders === null) return;
    const parsedTokenEnv = parseJson(tokenEnvMap, t('admin:mcp_client.label_token_injection'));
    if (parsedTokenEnv === null) return;
    const parsedStdioEnv = parseJson(stdioEnv, t('admin:mcp_client.label_base_env'));
    if (parsedStdioEnv === null) return;
    let parsedCredFiles: unknown = null;
    if (credentialFiles.trim()) {
      try {
        parsedCredFiles = JSON.parse(credentialFiles);
      } catch {
        toast.error(t('admin:mcp_credential_files_json_error', { defaultValue: 'Credential-Dateien müssen valides JSON sein.' }));
        return;
      }
    }

    const argsArray = commandArgs.trim() ? commandArgs.split(' ').filter(Boolean) : [];
    const scopesArray = oauthScopes.trim() ? oauthScopes.split(/[\s,]+/).filter(Boolean) : [];

    try {
      const payload = {
        server_name: serverName.trim(),
        description: description.trim() || undefined,
        transport_type: transportType,
        endpoint_or_command: endpointOrCommand.trim(),
        command_args: argsArray,
        env_vars: parsedEnv,
        headers: parsedHeaders,
        auth_type: authType,
        auth_token_encrypted: authToken.trim() || undefined,
        is_active: isActive,
        idle_timeout_s: idleTimeoutS.trim() ? parseInt(idleTimeoutS, 10) : null,
        max_lifetime_s: maxLifetimeS.trim() ? parseInt(maxLifetimeS, 10) : null,
        connect_timeout_s: connectTimeoutS.trim() ? parseInt(connectTimeoutS, 10) : null,
        max_calls_s: maxCallsS.trim() ? parseInt(maxCallsS, 10) : null,
        oauth_scopes: scopesArray.length ? scopesArray : null,
        oauth_client_id: oauthClientId.trim() || null,
        oauth_client_secret_encrypted: oauthClientSecret.trim() || undefined,
        token_env_map: Object.keys(parsedTokenEnv).length ? parsedTokenEnv : null,
        credential_files: Array.isArray(parsedCredFiles) ? parsedCredFiles : null,
        home_mode: homeMode.trim() || null,
        working_dir: workingDir.trim() || null,
        stdio_env: Object.keys(parsedStdioEnv).length ? parsedStdioEnv : null,
        mcp_protocol_version: mcpProtocolVersion.trim() || null,
        refresh_skew_s: refreshSkewS.trim() ? parseInt(refreshSkewS, 10) : null
      };

      if (editingServerId) {
        await updateServerMutation.mutateAsync({ id_uuid: editingServerId, data: payload });
        toast.success(t('admin:mcp_client.toast_updated'));
      } else {
        await createServerMutation.mutateAsync(payload);
        toast.success(t('admin:mcp_client.toast_created'));
      }

      setIsModalOpen(false);
      resetForm();
      refetchServers();
      refetchTools();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const field = mapMcpErrorToField(msg);
      if (field) {
        setFieldError({ [field]: msg });
      }
      toast.error(field ? t('admin:mcp_field_error_hint', { defaultValue: 'Bitte das markierte Feld prüfen.' }) : t('admin:mcp_client.toast_save_error', { msg }));
    }
  };

  const handleConfirmDeleteServer = async () => {
    if (!serverToDelete) return;
    try {
      await deleteServerMutation.mutateAsync({ id_uuid: serverToDelete.id_uuid });
      toast.success(t('admin:mcp_client.toast_removed'));
      if (selectedServerForTools === serverToDelete.id_uuid) setSelectedServerForTools(null);
      setServerToDelete(null);
      refetchServers();
      refetchTools();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_delete_error', { msg }));
    }
  };

  const handlePingServer = async (idUuid: string) => {
    try {
      const res = await pingServerMutation.mutateAsync({ server_id_uuid: idUuid });
      if (res.healthy) {
        toast.success(t('admin:mcp_client.toast_reachable', { ms: res.latencyMs }));
      } else {
        toast.error(t('admin:mcp_client.toast_offline', { msg: res.errorMessage || t('admin:mcp_client.no_response') }));
      }
      refetchServers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_ping_failed', { msg }));
    }
  };

  const handleDiscoverTools = async (idUuid: string) => {
    try {
      const tools = await discoverToolsMutation.mutateAsync({ server_id_uuid: idUuid });
      toast.success(t('admin:mcp_client.toast_tools_discovered', { count: tools.length }));
      setSelectedServerForTools(idUuid);
      refetchTools();
      refetchServers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_discovery_error', { msg }));
    }
  };

  const handleToggleTool = async (idUuid: string, currentLouis: boolean, currentUi: boolean, target: 'louis' | 'ui') => {
    try {
      await toggleToolMutation.mutateAsync({
        id_uuid: idUuid,
        is_enabled_for_louis: target === 'louis' ? !currentLouis : undefined,
        is_enabled_for_ui: target === 'ui' ? !currentUi : undefined
      });
      toast.success(t('admin:mcp_client.toast_tool_status'));
      refetchTools();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_toggle_error', { msg }));
    }
  };

  // Preset modal handlers
  const handleOpenPresetModal = (preset: McpPresetDefinition) => {
    setSelectedPreset(preset);
    setPresetDisplayName(preset.name);
    const initialFields: Record<string, string> = {};
    preset.fields.forEach((f) => {
      initialFields[f.key] = f.defaultValue || '';
    });
    setPresetFieldValues(initialFields);
    setInstalledOAuthServerId(null);
  };

  const handleInstallPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPreset) return;

    for (const f of selectedPreset.fields) {
      if (f.required && !presetFieldValues[f.key]?.trim()) {
        toast.error(t('admin:mcp_client.toast_fill_field', { label: f.label }));
        return;
      }
    }

    try {
      const res = await installPresetMutation.mutateAsync({
        presetId: selectedPreset.id,
        displayName: presetDisplayName.trim() || selectedPreset.name,
        fieldValues: presetFieldValues,
        autoConnect: true
      });

      toast.success(t('admin:mcp_client.toast_preset_installed', { name: selectedPreset.name }));
      refetchServers();
      refetchTools();

      if (selectedPreset.authType === 'oauth2') {
        setInstalledOAuthServerId(res.serverId);
      } else {
        setSelectedPreset(null);
        setActiveTab('servers');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_install_error', { msg }));
    }
  };

  const handleTriggerOAuth = async () => {
    if (!selectedPreset || !installedOAuthServerId) return;
    try {
      const redirectUri = `${window.location.origin}/api/mcp/oauth/callback`;
      const res = await initiateOAuthMutation.mutateAsync({
        serverId: installedOAuthServerId,
        redirectUri
      });
      window.location.href = res.authUrl;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_oauth_failed', { msg }));
    }
  };

  const handleTriggerOAuthForServer = async (srv: any) => {
    try {
      const redirectUri = `${window.location.origin}/api/mcp/oauth/callback`;
      const res = await initiateOAuthMutation.mutateAsync({
        serverId: srv.id_uuid,
        redirectUri
      });
      window.location.href = res.authUrl;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t('admin:mcp_client.toast_oauth_failed', { msg }));
    }
  };

  const getHealthBadge = (status?: string) => {
    switch (status) {
      case 'healthy':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
            <CheckCircle2 size={12} /> Healthy
          </span>
        );
      case 'degraded':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-mono font-bold">
            <AlertCircle size={12} /> Degraded
          </span>
        );
      case 'offline':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-mono font-bold">
            <XCircle size={12} /> Offline
          </span>
        );
      case 'reconnect_required':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-[10px] font-mono font-bold">
            <RefreshCw size={12} /> {t('admin:mcp_status_reconnect_required', { defaultValue: 'Erneut verbinden' })}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-500/10 border border-slate-500/20 text-slate-400 text-[10px] font-mono font-bold">
            <Clock size={12} /> Unbekannt
          </span>
        );
    }
  };

  const renderPresetIcon = (iconName: string) => {
    switch (iconName) {
      case 'Calendar': return <Calendar size={20} className="text-accent-orange" />;
      case 'Mail': return <Mail size={20} className="text-blue-400" />;
      case 'Github': return <Github size={20} className="text-purple-400" />;
      case 'Database': return <Database size={20} className="text-emerald-400" />;
      case 'Globe': return <Globe size={20} className="text-amber-400" />;
      case 'MessageSquare': return <MessageSquare size={20} className="text-pink-400" />;
      default: return <Server size={20} className="text-accent-orange" />;
    }
  };

  const filteredPresets = presetsCatalog?.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  }) || [];

  const filteredTools = selectedServerForTools
    ? discoveredTools?.filter((t) => t.server_id_uuid === selectedServerForTools)
    : discoveredTools;

  return (
    <div className="space-y-8">
      {/* Top Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/5">
        <div>
          <h3 className="text-2xl font-black text-white uppercase tracking-tight font-display flex items-center gap-3">
            <Server className="text-accent-orange" size={28} />
            MCP Client &amp; Marketplace Hub
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            {t('admin:mcp_client.hub_desc')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-1 bg-black/40 border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('marketplace')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'marketplace'
                  ? 'bg-accent-orange text-white shadow-md shadow-accent-orange/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Store size={14} /> {t('admin:mcp_client.tab_marketplace')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('servers')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'servers'
                  ? 'bg-accent-orange text-white shadow-md shadow-accent-orange/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Server size={14} /> {t('admin:mcp_client.tab_servers', { count: servers?.length || 0 })}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chatprofiles')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'chatprofiles'
                  ? 'bg-accent-orange text-white shadow-md shadow-accent-orange/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Crown size={14} /> {t('admin:mcp_tab_chatprofiles', { defaultValue: 'Chatprofile' })}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('approvals')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'approvals'
                  ? 'bg-accent-orange text-white shadow-md shadow-accent-orange/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldAlert size={14} /> {t('admin:mcp_tab_approvals', { defaultValue: 'Freigaben' })}
            </button>
          </div>

 {/* relative z-10 — ein <select> überlagerte den Button und fing Pointer-Events ab */}
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="relative z-10 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
            title={t('admin:mcp_client.btn_manual_tooltip')}
          >
            <Plus size={14} /> {t('admin:mcp_client.btn_manual')}
          </button>
        </div>
      </div>

      {/* MARKETPLACE TAB */}
      {activeTab === 'marketplace' && (
        <div className="space-y-6">
          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: t('admin:mcp_client.cat_all'), icon: Sparkles },
              { id: 'google', label: 'Google Workspace', icon: Mail },
              { id: 'developer', label: 'Developer Tools', icon: Github },
              { id: 'database', label: 'Databases', icon: Database },
              { id: 'search', label: 'Search & Web', icon: Globe },
              { id: 'communication', label: 'Communication', icon: MessageSquare }
            ].map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                    isSelected
                      ? 'bg-accent-orange/10 border-accent-orange/40 text-accent-orange'
                      : 'bg-black/30 border-white/5 text-slate-400 hover:text-white hover:border-white/10'
                  }`}
                >
                  <Icon size={14} /> {cat.label}
                </button>
              );
            })}
          </div>

          {/* Marketplace Grid */}
          {isPresetsLoading ? (
            <div className="p-12 text-center text-xs text-slate-500 font-mono">
              {t('admin:mcp_client.loading_catalog')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPresets.map((preset) => {
                const isAlreadyInstalled = servers?.some((s) => {
                  if (s.env_vars?.__preset_id === preset.id) return true;
                  if (s.server_name.toLowerCase() === preset.name.toLowerCase()) return true;
                  if (s.server_name.toLowerCase() === `${preset.name.toLowerCase()} (preset)`) return true;
                  const specificPkg = preset.args?.find((a) => a.startsWith('@') || a.startsWith('mcp-server') || a.includes('/server-'));
                  if (specificPkg && s.command_args?.some((arg) => arg.toLowerCase() === specificPkg.toLowerCase())) return true;
                  return false;
                });

                return (
                  <div
                    key={preset.id}
                    className="p-5 rounded-2xl bg-primary-dark/60 border border-white/5 hover:border-white/15 transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 group-hover:scale-105 transition-transform">
                          {renderPresetIcon(preset.icon)}
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/10 text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold">
                          {preset.category}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-black text-white font-display tracking-wide uppercase">
                          {preset.name}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed line-clamp-3">
                          {preset.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
                        <Terminal size={12} /> {preset.transportType.toUpperCase()}
                        {preset.authType === 'oauth2' && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold ml-1">
                            OAuth 2.0
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenPresetModal(preset)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold font-display uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                          isAlreadyInstalled
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                            : 'bg-accent-orange hover:bg-accent-orange/90 text-white shadow-lg shadow-accent-orange/20'
                        }`}
                      >
                        {isAlreadyInstalled ? (
                          <>
                            <Check size={14} /> {t('admin:mcp_client.connected')}
                          </>
                        ) : (
                          <>
                            <Download size={14} /> {t('admin:mcp_client.connect')}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ACTIVE SERVERS TAB */}
      {activeTab === 'servers' && (
        <div className="space-y-8">
          {/* External Servers Grid */}
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest font-display flex items-center justify-between">
              <span>{t('admin:mcp_client.servers_title', { count: servers?.length || 0 })}</span>
              <button
                type="button"
                onClick={() => refetchServers()}
                className="p-1 text-slate-400 hover:text-white transition-colors"
                title={t('admin:mcp_client.refresh_tooltip')}
              >
                <RefreshCw size={14} className={isServersLoading ? 'animate-spin' : ''} />
              </button>
            </h4>

            {isServersLoading ? (
              <div className="p-8 text-center text-xs text-slate-500 font-mono">{t('admin:mcp_client.loading_servers')}</div>
            ) : !servers || servers.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/20 border border-white/5 text-center space-y-3">
                <Server size={32} className="mx-auto text-slate-600" />
                <p className="text-xs text-slate-400 font-medium">
                  {t('admin:mcp_client.no_servers')}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('marketplace')}
                  className="px-4 py-2 rounded-xl bg-accent-orange text-white text-xs font-bold font-display uppercase tracking-wider inline-flex items-center gap-2"
                >
                  <Store size={14} /> {t('admin:mcp_client.to_marketplace')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {servers.map((srv) => {
                  const serverTools = discoveredTools?.filter((t) => t.server_id_uuid === srv.id_uuid) || [];
                  return (
                    <div
                      key={srv.id_uuid}
                      className={`p-5 rounded-2xl bg-primary-dark/60 border transition-all space-y-4 ${
                        selectedServerForTools === srv.id_uuid
                          ? 'border-accent-orange/50 shadow-lg shadow-accent-orange/5'
                          : 'border-white/5 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-white font-display uppercase tracking-wider">
                              {srv.server_name}
                            </span>
                            {getHealthBadge(srv.health_status)}
                          </div>
                          {srv.description && (
                            <p className="text-xs text-slate-400 line-clamp-2">{srv.description}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(srv)}
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-all"
                            title={t('admin:mcp_client.edit_tooltip')}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setServerToDelete({ id_uuid: srv.id_uuid!, server_name: srv.server_name })}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                            title={t('admin:mcp_client.remove_tooltip')}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-black/40 border border-white/5 font-mono text-[11px] space-y-1 text-slate-300">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 uppercase tracking-wider text-[9px] font-bold">{t('admin:mcp_client.transport_label')}</span>
                          <span className="text-accent-orange font-bold">{srv.transport_type.toUpperCase()}</span>
                        </div>
                        <div className="flex items-center justify-between truncate">
                          <span className="text-slate-500 uppercase tracking-wider text-[9px] font-bold">{t('admin:mcp_client.endpoint_label')}</span>
                          <span className="truncate text-slate-300 ml-2" title={srv.endpoint_or_command}>
                            {srv.endpoint_or_command}
                          </span>
                        </div>
                        {srv.last_ping_at && !isNaN(new Date(srv.last_ping_at).getTime()) && (
                          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-white/5">
                            <span>{t('admin:mcp_client.last_ping_label')}</span>
                            <span>{new Date(srv.last_ping_at).toLocaleTimeString()}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePingServer(srv.id_uuid!)}
                            disabled={pingServerMutation.isPending}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all flex items-center gap-1.5"
                          >
                            <Activity size={12} /> Ping
                          </button>

                          {srv.auth_type === 'oauth2' && (
                            <button
                              type="button"
                              onClick={() => handleTriggerOAuthForServer(srv)}
                              disabled={initiateOAuthMutation.isPending}
                              className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold transition-all flex items-center gap-1.5"
                              title={t('admin:mcp_client.oauth_reconnect_tooltip')}
                            >
                              <Shield size={12} /> {t('admin:mcp_client.oauth_authorize')}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDiscoverTools(srv.id_uuid!)}
                          disabled={discoverToolsMutation.isPending}
                          className="px-3 py-1.5 rounded-xl bg-accent-orange/10 hover:bg-accent-orange/20 border border-accent-orange/30 text-accent-orange text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                          <Wrench size={12} /> {t('admin:mcp_client.discover_tools_btn', { count: serverTools.length })}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Discovered Tools List */}
          <div className="space-y-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest font-display flex items-center gap-2">
                <Wrench size={16} className="text-accent-orange" />
                <span>{t('admin:mcp_client.discovered_tools_title', { count: filteredTools?.length || 0 })}</span>
              </h4>

              {selectedServerForTools && (
                <button
                  type="button"
                  onClick={() => setSelectedServerForTools(null)}
                  className="text-xs text-accent-orange hover:underline font-mono"
                >
                  {t('admin:mcp_client.show_all_tools')}
                </button>
              )}
            </div>

            {!filteredTools || filteredTools.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/20 border border-white/5 text-center text-xs text-slate-500 font-mono">
                {t('admin:mcp_client.no_tools')}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTools.map((tool) => (
                  <div
                    key={tool.id_uuid}
                    className="p-4 rounded-xl bg-primary-dark/40 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-accent-orange">
                          {tool.normalized_tool_name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          ({tool.original_tool_name})
                        </span>
                      </div>
                      {tool.description && (
                        <p className="text-xs text-slate-400">{tool.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400 font-display uppercase tracking-wider">Louis AI:</span>
                        <button
                          type="button"
                          onClick={() => handleToggleTool(tool.id_uuid!, tool.is_enabled_for_louis, tool.is_enabled_for_ui, 'louis')}
                          className={`p-1 rounded-md transition-colors ${
                            tool.is_enabled_for_louis ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                          title={t('admin:mcp_client.louis_toggle_tooltip')}
                        >
                          {tool.is_enabled_for_louis ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400 font-display uppercase tracking-wider">UI Button:</span>
                        <button
                          type="button"
                          onClick={() => handleToggleTool(tool.id_uuid!, tool.is_enabled_for_louis, tool.is_enabled_for_ui, 'ui')}
                          className={`p-1 rounded-md transition-colors ${
                            tool.is_enabled_for_ui ? 'text-emerald-400' : 'text-slate-600'
                          }`}
                          title={t('admin:mcp_client.ui_toggle_tooltip')}
                        >
                          {tool.is_enabled_for_ui ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRESET INSTALLATION MODAL */}
      <AnimatePresence>
        {selectedPreset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-primary-dark border border-white/10 rounded-2xl p-6 space-y-6 shadow-2xl relative"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    {renderPresetIcon(selectedPreset.icon)}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white uppercase tracking-wider font-display">
                      {t('admin:mcp_client.preset_bind_title', { name: selectedPreset.name })}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{selectedPreset.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPreset(null);
                    setInstalledOAuthServerId(null);
                  }}
                  className="text-slate-400 hover:text-white p-1"
                >
                  ✕
                </button>
              </div>

              {installedOAuthServerId ? (
                <div className="space-y-4 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
                  <Shield size={32} className="mx-auto text-blue-400" />
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white">{t('admin:mcp_client.oauth_required_title')}</h4>
                    <p className="text-xs text-slate-300">
                      {t('admin:mcp_client.oauth_required_desc')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleTriggerOAuth}
                    disabled={initiateOAuthMutation.isPending}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black uppercase tracking-wider font-display transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30"
                  >
                    {initiateOAuthMutation.isPending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ExternalLink size={16} />
                    )}
                    {t('admin:mcp_client.oauth_login_btn', { name: selectedPreset.name })}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInstallPreset} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.display_name_label')}
                    </label>
                    <input
                      type="text"
                      required
                      value={presetDisplayName}
                      onChange={(e) => setPresetDisplayName(e.target.value)}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange"
                    />
                  </div>

                  {selectedPreset.fields.map((field) => (
                    <div key={field.key} className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display flex items-center justify-between">
                        <span>{field.label} {field.required && '*'}</span>
                      </label>
                      <input
                        type={field.type === 'password' ? 'password' : 'text'}
                        required={field.required}
                        value={presetFieldValues[field.key] || ''}
                        onChange={(e) => setPresetFieldValues({ ...presetFieldValues, [field.key]: e.target.value })}
                        placeholder={field.placeholder || t('admin:mcp_client.field_placeholder', { label: field.label })}
                        className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono"
                      />
                      {field.description && (
                        <p className="text-[10px] text-slate-500">{field.description}</p>
                      )}
                    </div>
                  ))}

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={installPresetMutation.isPending}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-accent-orange hover:bg-accent-orange/90 text-white text-xs font-black uppercase tracking-wider font-display transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent-orange/20"
                    >
                      {installPresetMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                      {t('admin:mcp_client.install_connect_btn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPreset(null)}
                      className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all"
                    >
                      {t('admin:mcp_client.cancel')}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANUAL CREATE/EDIT SERVER MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl bg-primary-dark border border-white/10 rounded-2xl p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/5">
                <h3 className="text-lg font-black text-white uppercase tracking-wider font-display flex items-center gap-2">
                  <Server className="text-accent-orange" size={20} />
                  {editingServerId ? t('admin:mcp_client.edit_title') : t('admin:mcp_client.create_title')}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveServer} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.server_name_label')}
                    </label>
                    <input
                      type="text"
                      required
                      value={serverName}
                      onChange={(e) => setServerName(e.target.value)}
                      placeholder="z. B. Google Calendar MCP, Postgres DB MCP"
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.transport_type_label')}
                    </label>
                    <select
                      value={transportType}
                      onChange={(e) => setTransportType(e.target.value as McpTransportType)}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-accent-orange font-mono"
                    >
                      <option value="http">HTTP (Streamable JSON-RPC 2.0)</option>
                      <option value="sse">SSE (Server-Sent Events)</option>
                      <option value="stdio">Stdio (Local Process / CLI)</option>
                      <option value="streamable_http">{t('admin:mcp_transport_streamable_http', { defaultValue: 'Streamable HTTP (Session-basiert)' })}</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                    {transportType === 'stdio' ? t('admin:mcp_client.command_label') : t('admin:mcp_client.endpoint_url_label')}
                  </label>
                  <input
                    type="text"
                    required
                    value={endpointOrCommand}
                    onChange={(e) => setEndpointOrCommand(e.target.value)}
                    placeholder={
                      transportType === 'stdio'
                        ? 'z. B. npx, python, /usr/local/bin/mcp-server'
                        : 'z. B. https://mcp.calendar.example.com/sse'
                    }
                    className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono"
                  />
                </div>

                {transportType === 'stdio' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.command_args_label')}
                    </label>
                    <input
                      type="text"
                      value={commandArgs}
                      onChange={(e) => setCommandArgs(e.target.value)}
                      placeholder="z. B. -y @modelcontextprotocol/server-postgres postgresql://..."
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                    {t('admin:mcp_client.description_label')}
                                      </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('admin:mcp_client.description_placeholder')}
                    className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.auth_label')}
                    </label>
                    <select
                      value={authType}
                      onChange={(e) => setAuthType(e.target.value as McpAuthType)}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-accent-orange font-mono"
                    >
                      <option value="none">{t('admin:mcp_client.auth_none')}</option>
                      <option value="bearer">Bearer Token</option>
                      <option value="api_key">API Key (X-API-Key Header)</option>
                      <option value="basic">Basic Auth</option>
                      <option value="oauth2">{t('admin:mcp_auth_oauth2', { defaultValue: 'OAuth 2.0 (Autorisierung)' })}</option>
                    </select>
                  </div>

                  {authType !== 'none' && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                        {t('admin:mcp_client.token_label')}
                      </label>
                      <input
                        type="password"
                        value={authToken}
                        onChange={(e) => setAuthToken(e.target.value)}
                        placeholder={t('admin:mcp_client.token_placeholder')}
                        className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.headers_label')}
                    </label>
                    <textarea
                      rows={3}
                      value={headers}
                      onChange={(e) => setHeaders(e.target.value)}
                      placeholder='{\n  "X-Custom-Header": "value"\n}'
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display">
                      {t('admin:mcp_client.env_label')}
                    </label>
                    <textarea
                      rows={3}
                      value={envVars}
                      onChange={(e) => setEnvVars(e.target.value)}
                      placeholder='{\n  "API_KEY": "xyz"\n}'
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono"
                    />
                    <p className="text-[10px] text-slate-500">
                      {t('admin:mcp_env_secret_hint', { defaultValue: 'Gespeicherte Geheimnisse erscheinen als Maske. Wert ersetzen = neuer Wert, Maske stehen lassen = unverändert.' })}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl bg-black/20 border border-white/5 p-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block">
                    {t('admin:mcp_timeout_section', { defaultValue: 'Timeout & Session-Lifecycle (Sekunden, leer = Default)' })}
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_timeout_connect', { defaultValue: 'Connect-Timeout' })}</label>
                      <input type="number" min="1" value={connectTimeoutS} onChange={(e) => setConnectTimeoutS(e.target.value)} placeholder="45" className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_timeout_idle', { defaultValue: 'Idle-Timeout' })}</label>
                      <input type="number" min="1" value={idleTimeoutS} onChange={(e) => setIdleTimeoutS(e.target.value)} placeholder="1800" className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_timeout_lifetime', { defaultValue: 'Max-Lifetime' })}</label>
                      <input type="number" min="1" value={maxLifetimeS} onChange={(e) => setMaxLifetimeS(e.target.value)} placeholder="3600" className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_timeout_max_calls', { defaultValue: 'Max-Calls' })}</label>
                      <input type="number" min="1" value={maxCallsS} onChange={(e) => setMaxCallsS(e.target.value)} placeholder="—" className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-slate-600 focus:outline-none focus:border-accent-orange font-mono" />
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">{t('admin:mcp_timeout_max_calls_hint', { defaultValue: 'Max-Calls: Session nach N Aufrufen neu starten (behebt Hänger bei manchen Paketen, z. B. Google Kalender = 5). Leer = kein Call-basiertes Recycle.' })}</p>
                </div>

                <div className="space-y-2 rounded-xl bg-black/20 border border-white/5 p-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block">
                    {t('admin:mcp_provisioning_section', { defaultValue: 'OAuth & Provisionierung' })}
                  </label>

                  {authType === 'oauth2' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_oauth_scopes', { defaultValue: 'OAuth Scopes (Leerzeichen-/Komma-getrennt)' })}</label>
                        <input type="text" value={oauthScopes} onChange={(e) => setOauthScopes(e.target.value)} placeholder="scope1 scope2" className={fieldCls('oauth_scopes')} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_oauth_client_id', { defaultValue: 'OAuth Client-ID' })}</label>
                        <input type="text" value={oauthClientId} onChange={(e) => setOauthClientId(e.target.value)} placeholder="Client-ID" className={fieldCls('oauth_client_id')} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_oauth_client_secret', { defaultValue: 'OAuth Client-Secret' })}</label>
                        <input type="password" value={oauthClientSecret} onChange={(e) => setOauthClientSecret(e.target.value)} placeholder="Client-Secret" className={fieldCls('oauth_client_secret')} />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_token_env_map', { defaultValue: 'Token-Injektion (JSON: access_token/refresh_token → Env-Name)' })}</label>
                      <textarea rows={2} value={tokenEnvMap} onChange={(e) => setTokenEnvMap(e.target.value)} placeholder='{\n  "access_token": "TOKEN_ENV",\n  "refresh_token": "REFRESH_ENV"\n}' className={fieldCls('token_env_map')} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_stdio_env', { defaultValue: 'Basis-Umgebung (JSON)' })}</label>
                      <textarea rows={2} value={stdioEnv} onChange={(e) => setStdioEnv(e.target.value)} placeholder='{\n  "npm_config_cache": "/tmp/.npm"\n}' className={fieldCls('stdio_env')} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_credential_files', { defaultValue: 'Credential-Dateien (JSON-Array: path, content_type, env)' })}</label>
                    <textarea rows={2} value={credentialFiles} onChange={(e) => setCredentialFiles(e.target.value)} placeholder='[\n  { "path": "token.json", "content_type": "oauth_token", "env": "TOKEN_PATH" }\n]' className={fieldCls('credential_files')} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_home_mode', { defaultValue: 'Home-Modus' })}</label>
                      <input type="text" value={homeMode} onChange={(e) => setHomeMode(e.target.value)} placeholder="config_dir / leer" className={fieldCls('home_mode')} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_working_dir', { defaultValue: 'Arbeitsverzeichnis' })}</label>
                      <input type="text" value={workingDir} onChange={(e) => setWorkingDir(e.target.value)} placeholder="leer = Default" className={fieldCls('working_dir')} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_protocol_version', { defaultValue: 'Protokollversion' })}</label>
                      <input type="text" value={mcpProtocolVersion} onChange={(e) => setMcpProtocolVersion(e.target.value)} placeholder="leer = SDK-Default" className={fieldCls('mcp_protocol_version')} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider font-display">{t('admin:mcp_refresh_skew', { defaultValue: 'Refresh-Vorlauf (Sekunden)' })}</label>
                    <input type="number" min="1" value={refreshSkewS} onChange={(e) => setRefreshSkewS(e.target.value)} placeholder="30" className={fieldCls('refresh_skew_s')} />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={createServerMutation.isPending || updateServerMutation.isPending}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-accent-orange hover:bg-accent-orange/90 text-white text-xs font-black uppercase tracking-wider font-display transition-all flex items-center justify-center gap-2 shadow-lg shadow-accent-orange/20"
                  >
                    {(createServerMutation.isPending || updateServerMutation.isPending) && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    {t('admin:mcp_client.save_connect_btn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all"
                  >
                    {t('admin:mcp_client.cancel')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE SERVER CONFIRMATION MODAL */}
      <AnimatePresence>
        {serverToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-primary-dark border border-white/10 p-6 rounded-2xl shadow-2xl relative space-y-4"
            >
              <div className="flex items-center gap-3 text-rose-500">
                <div className="p-2.5 bg-rose-500/10 rounded-xl">
                  <AlertCircle size={20} />
                </div>
                <div>
                  <h4 className="text-base font-black text-white uppercase tracking-wider font-display">
                    {t('admin:mcp_client.delete_title')}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">
                    {t('admin:mcp_client.delete_subtitle')}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-black/40 p-3 rounded-lg border border-white/5">
                {t('admin:mcp_client.delete_confirm_before')} <strong className="text-white font-mono">{serverToDelete.server_name}</strong> {t('admin:mcp_client.delete_confirm_after')}
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setServerToDelete(null)}
                  disabled={deleteServerMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  {t('admin:mcp_client.cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteServer}
                  disabled={deleteServerMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {deleteServerMutation.isPending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Trash2 size={14} />
                  )}
                  {deleteServerMutation.isPending ? t('admin:mcp_client.deleting') : t('admin:mcp_client.delete_final')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* C.7 (Plan 2026-08-19): Chatprofile-Verwaltung (Admin-Systemebene) */}
      {activeTab === 'chatprofiles' && (
        <McpChatProfilesPanel />
      )}

      {/* C.4 (Plan 2026-08-19): Genehmigungs-Queue (untrusted Write-Tools) */}
      {activeTab === 'approvals' && (
        <McpApprovalsPanel />
      )}
    </div>
  );
};

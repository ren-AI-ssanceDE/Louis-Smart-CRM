import React from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { reportPluginFailure } from "./sdk";

// Error-Boundary für UI-Plugin-Render.
// Eine fehlerhafte Plugin-Komponente darf NICHT die ganze App crashen.
// Klassen-Komponente (getDerivedStateFromError/componentDidCatch) ist für
// Error-Boundaries zwingend; deshalb sauber typisiert (React.Component<Props, State>).

interface PluginErrorBoundaryProps {
  children: React.ReactNode;
  // Kennung des Plugins, damit der Fehler beim Eintrag ankommt.
  pluginId?: string;
}

interface PluginErrorBoundaryState {
  hasError: boolean;
}

class PluginErrorBoundaryInner extends React.Component<
  { children: React.ReactNode; t: TFunction; pluginId?: string },
  PluginErrorBoundaryState
> {
  state: PluginErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PluginErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo): void {
    // Nur serverseitig/neutral loggen — die UI zeigt eine generische Meldung.
    console.error("Plugin-Render-Fehler:", error, errorInfo);
    if (this.props.pluginId) reportPluginFailure(this.props.pluginId, "render", error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="bg-primary-dark border border-white/10 rounded-xl p-6 text-slate-400 text-sm">
          {this.props.t("plugin_render_error", {
            defaultValue: "Diese Erweiterung konnte nicht geladen werden."
          })}
        </div>
      );
    }
    return this.props.children;
  }
}

export function PluginErrorBoundary(props: PluginErrorBoundaryProps): React.ReactNode {
  const { t } = useTranslation("common");
  return (
    <PluginErrorBoundaryInner t={t} pluginId={props.pluginId}>
      {props.children}
    </PluginErrorBoundaryInner>
  );
}

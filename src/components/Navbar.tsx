import React, { useState } from "react";
import { 
  Activity, 
  ShieldAlert, 
  Cpu, 
  DollarSign, 
  GitBranch, 
  BellRing, 
  Code, 
  RefreshCw, 
  Zap, 
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Settings,
  FileText,
  Key,
  Radio,
  SlidersHorizontal
} from "lucide-react";
import { formatDuration } from "../lib/utils";
import type { DeepHealthResponse, SystemIncident } from "../types";
import { AppearanceControl, AppearanceSettingsPanel } from "./AppearanceControl";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  health: DeepHealthResponse | null;
  activeIncidents: SystemIncident[];
  isRefreshing: boolean;
  onRefreshAll: () => void;
  onOpenSimModal: () => void;
  onOpenCodeModal: () => void;
  onOpenReportsModal: () => void;
  onOpenSecretsModal: () => void;
  onOpenSloModal: () => void;
  onToggleStream: () => void;
  isStreamOpen: boolean;
  autoRefresh: boolean;
  setAutoRefresh: (val: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  health,
  activeIncidents,
  isRefreshing,
  onRefreshAll,
  onOpenSimModal,
  onOpenCodeModal,
  onOpenReportsModal,
  onOpenSecretsModal,
  onOpenSloModal,
  onToggleStream,
  isStreamOpen,
  autoRefresh,
  setAutoRefresh,
}) => {
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const hasActiveIncidents = activeIncidents.some((i) => i.status !== "resolved");

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 z-40 shadow-xs">
      {/* Top Banner if incident is active */}
      {hasActiveIncidents && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 px-4 py-2 text-xs text-amber-900 dark:text-amber-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-semibold">Active Incident Monitoring:</span>
            <span>{activeIncidents[0]?.title}</span>
          </div>
          <span className="text-xs bg-amber-200/60 dark:bg-amber-900/80 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider font-bold">
            {activeIncidents[0]?.status}
          </span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Platform Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-sm shrink-0">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>OpsFlow</span>
                  <span className="text-slate-400 dark:text-slate-500 font-normal">| Platform Health</span>
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900">
                  COMPANY DASHBOARD
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden md:block">
                Infrastructure Uptime, Real HTTP Probes, LLM Spend & Sentry Alerting
              </p>
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Live Health Status Pill */}
            <div className="hidden xl:flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-full border border-emerald-100 dark:border-emerald-900/50 text-xs font-semibold shadow-xs">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                {health?.status === "ok" ? "All Systems Operational" : "System Degraded"}
              </div>

              <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400 text-xs font-mono">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                  API: {health ? `${Math.round(health.checks[2]?.latencyMs || 38)}ms` : "42ms"}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                  DB: {health ? `${Math.round(health.checks[0]?.latencyMs || 8)}ms` : "12ms"}
                </span>
              </div>
            </div>

            {/* Appearance Mode Segmented Control */}
            <div className="flex items-center">
              <AppearanceControl compact />
            </div>

            {/* Reports Modal button */}
            <button
              onClick={onOpenReportsModal}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700"
              title="Export Telemetry & Audit Reports (CSV/PDF)"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden lg:inline">Reports</span>
            </button>

            {/* SLO Rule Builder */}
            <button
              onClick={onOpenSloModal}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700"
              title="Custom SLO/SLA Alert Builder"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden lg:inline">SLO Rules</span>
            </button>

            {/* Secrets Manager */}
            <button
              onClick={onOpenSecretsModal}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700"
              title="API Key & Secret Rotation Simulator"
            >
              <Key className="w-3.5 h-3.5 text-purple-500" />
              <span className="hidden lg:inline">Secrets</span>
            </button>

            {/* Live Stream Toggle */}
            <button
              onClick={onToggleStream}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                isStreamOpen
                  ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
              }`}
              title="Toggle Live Telemetry Log Stream Ticker"
            >
              <Radio className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
              <span className="hidden sm:inline">Live Stream</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={onRefreshAll}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700"
              title="Ping all endpoints & refresh telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-indigo-600" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Code Snippets Button */}
            <button
              onClick={onOpenCodeModal}
              className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700"
              title="View Architecture Specs & Code Snippets"
            >
              <Code className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Config Code</span>
            </button>

            {/* Settings Dialog trigger */}
            <button
              onClick={() => setIsAppearanceOpen(true)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Display & Theme Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 border-t border-slate-100 dark:border-slate-800/80 scrollbar-none">
          <button
            onClick={() => setActiveTab("health")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === "health"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Health & Uptime (60s)</span>
          </button>

          <button
            onClick={() => setActiveTab("llm")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === "llm"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <DollarSign className={`w-4 h-4 ${activeTab === "llm" ? "text-white" : "text-emerald-600"}`} />
            <span>LLM Spend & Token Gateway</span>
          </button>

          <button
            onClick={() => setActiveTab("errors")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === "errors"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <ShieldAlert className={`w-4 h-4 ${activeTab === "errors" ? "text-white" : "text-rose-500"}`} />
            <span>Error Tracking (Sentry)</span>
          </button>

          <button
            onClick={() => setActiveTab("alerts")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === "alerts"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <BellRing className={`w-4 h-4 ${activeTab === "alerts" ? "text-white" : "text-amber-500"}`} />
            <span>Webhooks & Alert Routing</span>
          </button>

          <button
            onClick={() => setActiveTab("cicd")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              activeTab === "cicd"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <GitBranch className={`w-4 h-4 ${activeTab === "cicd" ? "text-white" : "text-indigo-500"}`} />
            <span>CI/CD Pipelines</span>
          </button>
        </nav>
      </div>

      <AppearanceSettingsPanel
        isOpen={isAppearanceOpen}
        onClose={() => setIsAppearanceOpen(false)}
      />
    </header>
  );
};


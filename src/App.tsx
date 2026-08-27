import React, { useState, useEffect, useCallback } from "react";
import { Navbar } from "./components/Navbar";
import { HealthChecksTab } from "./components/HealthChecksTab";
import { LLMSpendTab } from "./components/LLMSpendTab";
import { ErrorTrackingTab } from "./components/ErrorTrackingTab";
import { AlertsWebhooksTab } from "./components/AlertsWebhooksTab";
import { CiCdPipelineTab } from "./components/CiCdPipelineTab";
import { DevOpsSimModal } from "./components/DevOpsSimModal";
import { CodeSnippetsModal } from "./components/CodeSnippetsModal";
import { AddMonitorModal } from "./components/AddMonitorModal";
import { ReportsModal } from "./components/ReportsModal";
import { SecretsManagerModal } from "./components/SecretsManagerModal";
import { SloAlertBuilderModal } from "./components/SloAlertBuilderModal";
import { LiveLogStream } from "./components/LiveLogStream";
import { useTheme } from "./context/ThemeContext";
import { LocalStore } from "./lib/storage";
import type { 
  DeepHealthResponse, 
  EndpointMonitor, 
  UserUsageLog, 
  ErrorEvent, 
  AlertWebhook, 
  AlertRule, 
  CiCdRun, 
  SystemIncident,
  LogStreamEvent
} from "./types";

export default function App() {
  const { resolvedTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<string>("health");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);

  // Core Data Stores
  const [health, setHealth] = useState<DeepHealthResponse | null>(null);
  const [monitors, setMonitors] = useState<EndpointMonitor[]>([]);
  const [llmStats, setLlmStats] = useState<any>(null);
  const [usageLogs, setUsageLogs] = useState<UserUsageLog[]>([]);
  const [errors, setErrors] = useState<ErrorEvent[]>([]);
  const [webhooks, setWebhooks] = useState<AlertWebhook[]>([]);
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [incidents, setIncidents] = useState<SystemIncident[]>([]);
  const [cicdRuns, setCicdRuns] = useState<CiCdRun[]>([]);

  // Live Stream Events
  const [streamEvents, setStreamEvents] = useState<LogStreamEvent[]>(() => {
    const saved = LocalStore.getEventLogs();
    if (saved.length > 0) return saved;
    return [
      {
        id: "evt_init_1",
        timestamp: Date.now() - 32000,
        type: "worker",
        source: "UptimeDaemon",
        message: "Internal health sweep cycle completed with 0 errors.",
        latencyMs: 14,
        level: "success",
      },
      {
        id: "evt_init_2",
        timestamp: Date.now() - 15000,
        type: "llm_call",
        source: "HeliconeProxy",
        message: "Routed POST /v1/chat/completions to Anthropic Claude 3.5 Sonnet (200 OK)",
        latencyMs: 342,
        level: "info",
      },
      {
        id: "evt_init_3",
        timestamp: Date.now() - 4000,
        type: "alert",
        source: "AlertDispatcher",
        message: "Webhook heartbeat sent to Discord & Slack on-call channels.",
        level: "success",
      },
    ];
  });
  const [isStreamOpen, setIsStreamOpen] = useState<boolean>(false);

  // Modals
  const [isSimModalOpen, setIsSimModalOpen] = useState<boolean>(false);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState<boolean>(false);
  const [isAddMonitorOpen, setIsAddMonitorOpen] = useState<boolean>(false);
  const [isReportsModalOpen, setIsReportsModalOpen] = useState<boolean>(false);
  const [isSecretsModalOpen, setIsSecretsModalOpen] = useState<boolean>(false);
  const [isSloModalOpen, setIsSloModalOpen] = useState<boolean>(false);

  // Pinging state
  const [isPinging, setIsPinging] = useState<boolean>(false);

  const appendStreamLog = useCallback((message: string, level: "success" | "warn" | "error" | "info" = "info", source = "LiveEngine", type: LogStreamEvent["type"] = "ping") => {
    const evt: LogStreamEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      timestamp: Date.now(),
      type,
      source,
      message,
      level,
    };
    setStreamEvents((prev) => [evt, ...prev.slice(0, 99)]);
    LocalStore.appendEventLog(evt);
  }, []);

  // Fetch all state
  const fetchAllData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [
        healthRes,
        monitorsRes,
        llmStatsRes,
        usageLogsRes,
        errorsRes,
        webhooksRes,
        cicdRes,
      ] = await Promise.all([
        fetch("/api/health").then((r) => r.json()).catch(() => null),
        fetch("/api/monitors").then((r) => r.json()).catch(() => ({ monitors: [] })),
        fetch("/api/llm/stats").then((r) => r.json()).catch(() => null),
        fetch("/api/llm/usage-logs?limit=50").then((r) => r.json()).catch(() => ({ logs: [] })),
        fetch("/api/errors").then((r) => r.json()).catch(() => ({ errors: [] })),
        fetch("/api/webhooks").then((r) => r.json()).catch(() => ({ webhooks: [], rules: [], incidents: [] })),
        fetch("/api/cicd/runs").then((r) => r.json()).catch(() => ({ runs: [] })),
      ]);

      if (healthRes) setHealth(healthRes);

      // Merge backend monitors with custom local monitors
      let combinedMonitors = monitorsRes.monitors || [];
      const localCustom = LocalStore.getCustomMonitors();
      for (const loc of localCustom) {
        if (!combinedMonitors.some((m: EndpointMonitor) => m.id === loc.id || m.url === loc.url)) {
          combinedMonitors.push(loc);
        }
      }
      setMonitors(combinedMonitors);

      if (llmStatsRes) setLlmStats(llmStatsRes);
      if (usageLogsRes.logs) setUsageLogs(usageLogsRes.logs);
      if (errorsRes.errors) setErrors(errorsRes.errors);
      if (webhooksRes.webhooks) setWebhooks(webhooksRes.webhooks);
      if (webhooksRes.rules) setRules(webhooksRes.rules);
      if (webhooksRes.incidents) setIncidents(webhooksRes.incidents);
      if (cicdRes.runs) setCicdRuns(cicdRes.runs);
    } catch (err) {
      console.error("Failed to load observability telemetry:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // On initial mount
  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Automated 60-second polling interval
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchAllData();
      appendStreamLog("60s automated telemetry sweep finished.", "info", "UptimeDaemon", "worker");
    }, 60000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchAllData, appendStreamLog]);

  // Ping All Monitors action
  const handlePingAll = async () => {
    setIsPinging(true);
    try {
      const res = await fetch("/api/monitors/ping-all", { method: "POST" });
      const data = await res.json();
      if (data.monitors) {
        // preserve any custom local monitors
        const localCustom = LocalStore.getCustomMonitors();
        const merged = [...data.monitors];
        for (const loc of localCustom) {
          if (!merged.some((m) => m.id === loc.id)) {
            merged.push(loc);
          }
        }
        setMonitors(merged);
      }
      const healthRes = await fetch("/api/health").then((r) => r.json());
      setHealth(healthRes);
      appendStreamLog(`Probed ${monitors.length} targets successfully.`, "success", "ProbeEngine", "ping");
    } catch (err) {
      console.error("Failed to ping all monitors:", err);
    } finally {
      setIsPinging(false);
    }
  };

  const handleMonitorAdded = (newMon: EndpointMonitor) => {
    setMonitors((prev) => {
      const exists = prev.some((m) => m.id === newMon.id || m.url === newMon.url);
      if (exists) return prev;
      return [newMon, ...prev];
    });
    appendStreamLog(`Registered target: ${newMon.name} (${newMon.url})`, "success", "MonitorManager", "ping");
  };

  const handleDeleteMonitor = async (id: string) => {
    try {
      await fetch(`/api/monitors/${id}`, { method: "DELETE" }).catch(() => null);
    } catch {}
    LocalStore.removeCustomMonitor(id);
    setMonitors((prev) => prev.filter((m) => m.id !== id));
    appendStreamLog(`Removed monitor target [ID: ${id}]`, "warn", "MonitorManager", "ping");
  };

  return (
    <div className={`min-h-screen ${resolvedTheme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-[#F8FAFC] text-slate-900'} flex flex-col font-sans antialiased`}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        health={health}
        activeIncidents={incidents}
        isRefreshing={isRefreshing}
        onRefreshAll={fetchAllData}
        onOpenSimModal={() => setIsSimModalOpen(true)}
        onOpenCodeModal={() => setIsCodeModalOpen(true)}
        onOpenReportsModal={() => setIsReportsModalOpen(true)}
        onOpenSecretsModal={() => setIsSecretsModalOpen(true)}
        onOpenSloModal={() => setIsSloModalOpen(true)}
        onToggleStream={() => setIsStreamOpen(!isStreamOpen)}
        isStreamOpen={isStreamOpen}
        autoRefresh={autoRefresh}
        setAutoRefresh={setAutoRefresh}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Live Stream Ticker Window if toggled */}
        {isStreamOpen && (
          <LiveLogStream
            events={streamEvents}
            onClear={() => {
              LocalStore.clearEventLogs();
              setStreamEvents([]);
            }}
          />
        )}

        {activeTab === "health" && (
          <HealthChecksTab
            health={health}
            monitors={monitors}
            incidents={incidents}
            onPingAll={handlePingAll}
            onOpenAddMonitor={() => setIsAddMonitorOpen(true)}
            onMonitorAdded={handleMonitorAdded}
            onDeleteMonitor={handleDeleteMonitor}
            onLogEvent={(msg, lvl) => appendStreamLog(msg, lvl, "TargetProbe", "ping")}
            isPinging={isPinging}
          />
        )}

        {activeTab === "llm" && (
          <LLMSpendTab
            stats={llmStats}
            usageLogs={usageLogs}
            onRefresh={fetchAllData}
          />
        )}

        {activeTab === "errors" && (
          <ErrorTrackingTab
            errors={errors}
            onRefresh={fetchAllData}
          />
        )}

        {activeTab === "alerts" && (
          <AlertsWebhooksTab
            webhooks={webhooks}
            rules={rules}
            onRefresh={fetchAllData}
          />
        )}

        {activeTab === "cicd" && (
          <CiCdPipelineTab
            runs={cicdRuns}
            onRefresh={fetchAllData}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-4 bg-white dark:bg-slate-950 text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-600 dark:text-slate-400 font-medium">
              OpsFlow Company Dashboard • Local Persistence & Real-Time HTTP Probes
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>Helicone Gateway</span>
            <span>•</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>Redis Rate Limiter</span>
            <span>•</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>Sentry Alerts</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <DevOpsSimModal
        isOpen={isSimModalOpen}
        onClose={() => setIsSimModalOpen(false)}
        onRefreshAll={fetchAllData}
      />

      <CodeSnippetsModal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
      />

      <AddMonitorModal
        isOpen={isAddMonitorOpen}
        onClose={() => setIsAddMonitorOpen(false)}
        onRefresh={fetchAllData}
      />

      <ReportsModal
        isOpen={isReportsModalOpen}
        onClose={() => setIsReportsModalOpen(false)}
        health={health}
        monitors={monitors}
        userSummaries={llmStats?.userSummaries || []}
        usageLogs={usageLogs}
        errors={errors}
        incidents={incidents}
      />

      <SecretsManagerModal
        isOpen={isSecretsModalOpen}
        onClose={() => setIsSecretsModalOpen(false)}
        onLogEvent={(msg, lvl) => appendStreamLog(msg, lvl, "SecretsManager", "alert")}
      />

      <SloAlertBuilderModal
        isOpen={isSloModalOpen}
        onClose={() => setIsSloModalOpen(false)}
        webhooks={webhooks}
        onRulesUpdated={() => {
          appendStreamLog("SLO & Error Budget rules updated in local store.", "info", "SloEngine", "alert");
        }}
      />
    </div>
  );
}

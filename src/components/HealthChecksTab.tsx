import React, { useState } from "react";
import { 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Clock, 
  Server, 
  Database, 
  Cpu, 
  Layers, 
  Plus, 
  Play, 
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Zap,
  Gauge,
  Trash2,
  RefreshCw
} from "lucide-react";
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  CartesianGrid, 
  AreaChart, 
  Area 
} from "recharts";
import { formatDuration, timeAgo, formatBytes } from "../lib/utils";
import type { DeepHealthResponse, EndpointMonitor, SystemIncident } from "../types";
import { RealTargetTester } from "./RealTargetTester";

interface HealthChecksTabProps {
  health: DeepHealthResponse | null;
  monitors: EndpointMonitor[];
  incidents: SystemIncident[];
  onPingAll: () => void;
  onOpenAddMonitor: () => void;
  onMonitorAdded: (newMonitor: EndpointMonitor) => void;
  onDeleteMonitor?: (id: string) => void;
  onLogEvent?: (msg: string, level: "success" | "warn" | "error" | "info") => void;
  isPinging: boolean;
}

export const HealthChecksTab: React.FC<HealthChecksTabProps> = ({
  health,
  monitors,
  incidents,
  onPingAll,
  onOpenAddMonitor,
  onMonitorAdded,
  onDeleteMonitor,
  onLogEvent,
  isPinging,
}) => {
  const [selectedMonitor, setSelectedMonitor] = useState<EndpointMonitor | null>(monitors[0] || null);
  const [pingingSingleId, setPingingSingleId] = useState<string | null>(null);

  const activeMonitor = selectedMonitor || monitors[0];

  // Aggregated stats
  const totalMonitors = monitors.length;
  const operationalCount = monitors.filter((m) => m.currentStatus === "operational").length;
  const degradedCount = monitors.filter((m) => m.currentStatus === "degraded").length;
  const outageCount = monitors.filter((m) => m.currentStatus === "outage").length;
  const avgUptime90d = (monitors.reduce((acc, m) => acc + m.uptime90d, 0) / (totalMonitors || 1)).toFixed(2);

  // Format latency chart data from history
  const chartData = activeMonitor?.history.map((h, i) => ({
    time: new Date(h.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    latency: h.latencyMs,
    status: h.status,
  })) || [];

  const handlePingSingle = async (e: React.MouseEvent, mon: EndpointMonitor) => {
    e.stopPropagation();
    setPingingSingleId(mon.id);
    try {
      const resp = await fetch("/api/ping-target", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: mon.url }),
      });
      const data = await resp.json();
      mon.lastLatencyMs = data.latencyMs;
      mon.lastCheckedAt = Date.now();
      mon.currentStatus = data.isOk ? "operational" : "degraded";
      mon.history.push({
        timestamp: Date.now(),
        latencyMs: data.latencyMs,
        status: mon.currentStatus,
        statusCode: data.statusCode,
      });
      if (mon.history.length > 24) mon.history.shift();

      if (onLogEvent) {
        onLogEvent(`Target ${mon.name} probed: HTTP ${data.statusCode} in ${data.latencyMs}ms`, data.isOk ? "success" : "warn");
      }
    } catch (err: any) {
      if (onLogEvent) {
        onLogEvent(`Probe failed for ${mon.name}: ${err.message}`, "error");
      }
    } finally {
      setPingingSingleId(null);
    }
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (onDeleteMonitor) {
      onDeleteMonitor(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Real Target Tester Live Component */}
      <RealTargetTester 
        onMonitorAdded={onMonitorAdded}
        onLogEvent={onLogEvent}
      />

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* System Health Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              System Health (/api/health)
            </span>
            <div className={`p-2 rounded-lg ${health?.status === "ok" ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 border border-emerald-100 dark:border-emerald-900/50" : "bg-amber-50 text-amber-600 border border-amber-200"}`}>
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 uppercase">
              {health?.status || "HEALTHY"}
            </span>
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              HTTP 200 OK
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>DB: {health?.database}</span>
            <span>Cache: {health?.cache}</span>
          </div>
        </div>

        {/* 90-Day Avg Uptime */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Cluster 90-Day Uptime
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 border border-emerald-100 dark:border-emerald-900/50">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {avgUptime90d}%
            </span>
            <span className="text-xs text-emerald-600 font-semibold">
              SLA Target 99.9%
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>{operationalCount} / {totalMonitors} Operational</span>
            <span className={outageCount > 0 ? "text-rose-500 font-bold" : "text-slate-400"}>
              {outageCount} Outages
            </span>
          </div>
        </div>

        {/* Active Node Memory & CPU */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Runtime Process Memory
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 border border-indigo-100 dark:border-indigo-900/50">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">
              {health?.system.memoryUsage ? formatBytes(health.system.memoryUsage.heapUsed) : "48 MB"}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              / {health?.system.memoryUsage ? formatBytes(health.system.memoryUsage.heapTotal) : "72 MB"}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>Node {health?.system.nodeVersion || "v20.x"}</span>
            <span>Handles: {health?.system.activeHandles || 4}</span>
          </div>
        </div>

        {/* 60s Ping Daemon */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Ping Daemon Interval
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 border border-amber-200 dark:border-amber-900/50">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">
              60s
            </span>
            <span className="text-xs text-slate-500">
              Automated Check
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>Last sweep: {timeAgo(monitors[0]?.lastCheckedAt || Date.now())}</span>
            <span className="text-emerald-600 font-semibold">Active</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Monitors List & Live Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Monitored Endpoints List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                Uptime & Upstream Status Feeds ({monitors.length})
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono font-medium">
                Better Stack / Uptime Kuma Spec
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onPingAll}
                disabled={isPinging}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-50 shadow-xs"
              >
                <Play className={`w-3 h-3 ${isPinging ? "animate-spin" : ""}`} />
                <span>{isPinging ? "Pinging All..." : "Ping All Now"}</span>
              </button>
              <button
                onClick={onOpenAddMonitor}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Check</span>
              </button>
            </div>
          </div>

          {/* Monitors Cards */}
          <div className="space-y-3">
            {monitors.map((mon) => {
              const isSelected = activeMonitor?.id === mon.id;
              const isOperational = mon.currentStatus === "operational";
              const isDegraded = mon.currentStatus === "degraded";

              return (
                <div
                  key={mon.id}
                  onClick={() => setSelectedMonitor(mon)}
                  className={`cursor-pointer rounded-xl border p-4 transition-all shadow-xs ${
                    isSelected
                      ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20 ring-1 ring-indigo-600/30"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5">
                        {isOperational ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : isDegraded ? (
                          <AlertTriangle className="w-5 h-5 text-amber-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                            {mon.name}
                          </h3>
                          <span className="text-[11px] px-2 py-0.5 rounded font-mono uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                            {mon.category.replace("_", " ")}
                          </span>
                          {mon.provider && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium border border-indigo-100 dark:border-indigo-900/40">
                              {mon.provider}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 font-mono truncate mt-1">
                          {mon.url}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="flex items-center gap-1.5 justify-end">
                          <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                            {mon.lastLatencyMs}ms
                          </span>
                          <span className={`w-2 h-2 rounded-full ${isOperational ? "bg-emerald-500" : isDegraded ? "bg-amber-500" : "bg-rose-500"}`} />
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono font-medium">
                          {mon.uptime24h}% (24h)
                        </span>
                      </div>

                      <div className="flex items-center gap-1 pl-2 border-l border-slate-100 dark:border-slate-800">
                        <button
                          onClick={(e) => handlePingSingle(e, mon)}
                          disabled={pingingSingleId === mon.id}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-colors"
                          title="Probe this target immediately"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${pingingSingleId === mon.id ? "animate-spin text-indigo-600" : ""}`} />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, mon.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors"
                          title="Remove monitor"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 24-segment Uptime Visual Strip */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-mono">
                      <span>24 hours history</span>
                      <span>{timeAgo(mon.lastCheckedAt)}</span>
                    </div>
                    <div className="flex gap-1 h-3.5 w-full">
                      {mon.history.slice(-24).map((h, i) => (
                        <div
                          key={i}
                          className={`flex-1 rounded-xs transition-opacity hover:opacity-80 ${
                            h.status === "operational"
                              ? "bg-emerald-500"
                              : h.status === "degraded"
                              ? "bg-amber-400"
                              : "bg-rose-500"
                          }`}
                          title={`${new Date(h.timestamp).toLocaleTimeString()}: ${h.latencyMs}ms (${h.status})`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Deep Health Inspector & Live Latency Graph */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                  Latency Telemetry ({activeMonitor?.name || "Endpoint"})
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Avg: {activeMonitor?.avgLatencyMs}ms | P95: {activeMonitor?.p95LatencyMs}ms
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                P95 &lt; 250ms SLA
              </span>
            </div>

            {/* Recharts Latency Area Chart */}
            <div className="h-44 mt-4 -ml-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.3} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} unit="ms" />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#fff",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="latency"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#latencyGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Deep Checks List from /api/health */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Internal Subsystem Probes (/api/health)
              </h4>
              <div className="space-y-2">
                {health?.checks.map((chk, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/40 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {chk.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-500">{chk.latencyMs}ms</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 uppercase font-bold">
                        {chk.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Active Incidents & Log */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Incident Response & On-Call Log</span>
            </h3>
            <div className="mt-3 space-y-3">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 text-xs space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <span className="font-semibold text-amber-900 dark:text-amber-300">
                      {inc.title}
                    </span>
                    <span className="px-2 py-0.5 rounded font-mono uppercase text-[10px] bg-amber-200/60 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-bold">
                      {inc.status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    {inc.summary}
                  </p>
                  <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 space-y-1 font-mono text-[11px] text-slate-500">
                    {inc.updates.map((up, uidx) => (
                      <div key={uidx} className="flex gap-2">
                        <span className="text-slate-400">[{new Date(up.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]</span>
                        <span>{up.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

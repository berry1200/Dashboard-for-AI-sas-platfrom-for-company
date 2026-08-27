import React, { useState } from "react";
import { 
  Download, 
  FileText, 
  Table, 
  Printer, 
  CheckCircle2, 
  Calendar, 
  X, 
  TrendingUp, 
  DollarSign, 
  ShieldAlert, 
  Layers 
} from "lucide-react";
import type { DeepHealthResponse, EndpointMonitor, ErrorEvent, SystemIncident, UserSpendSummary, UserUsageLog } from "../types";

interface ReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  health: DeepHealthResponse | null;
  monitors: EndpointMonitor[];
  userSummaries: UserSpendSummary[];
  usageLogs: UserUsageLog[];
  errors: ErrorEvent[];
  incidents: SystemIncident[];
}

export const ReportsModal: React.FC<ReportsModalProps> = ({
  isOpen,
  onClose,
  health,
  monitors,
  userSummaries,
  usageLogs,
  errors,
  incidents,
}) => {
  const [reportRange, setReportRange] = useState<"24h" | "7d" | "30d">("24h");
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  // Helper to trigger browser CSV download
  const downloadCsv = (filename: string, csvContent: string) => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloadSuccess(filename);
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  // 1. Export Uptime Telemetry CSV
  const handleExportUptimeCsv = () => {
    const headers = ["Monitor Name", "URL", "Category", "Current Status", "Last Latency (ms)", "Avg Latency (ms)", "P95 Latency (ms)", "24h Uptime (%)", "90d Uptime (%)", "Consecutive Failures"];
    const rows = monitors.map((m) => [
      `"${m.name}"`,
      `"${m.url}"`,
      m.category,
      m.currentStatus,
      m.lastLatencyMs,
      m.avgLatencyMs,
      m.p95LatencyMs,
      `${m.uptime24h}%`,
      `${m.uptime90d}%`,
      m.consecutiveFailures,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadCsv(`opsflow_uptime_telemetry_${reportRange}_${Date.now()}.csv`, csv);
  };

  // 2. Export LLM Spend & Token Gateway CSV
  const handleExportLlmCsv = () => {
    const headers = ["Request ID", "Timestamp", "User Email", "Tier", "Model", "Provider", "Prompt Tokens", "Completion Tokens", "Total Tokens", "Cost (GBP)", "Cost (USD)", "Latency (ms)", "Cache Hit", "Status"];
    const rows = usageLogs.map((l) => [
      l.requestId || l.id,
      new Date(l.createdAt).toISOString(),
      `"${l.userEmail}"`,
      l.tier,
      l.modelName,
      `"${l.provider}"`,
      l.promptTokens,
      l.completionTokens,
      l.totalTokens,
      l.estimatedCostGbp.toFixed(6),
      l.estimatedCostUsd.toFixed(6),
      l.latencyMs,
      l.cacheHit ? "YES" : "NO",
      l.status,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadCsv(`opsflow_llm_spend_audit_${reportRange}_${Date.now()}.csv`, csv);
  };

  // 3. Export Errors & Incidents CSV
  const handleExportIncidentsCsv = () => {
    const headers = ["Error ID", "Title", "Level", "Culprit / Stack Line", "Occurrences", "Status", "First Seen", "Last Seen"];
    const rows = errors.map((e) => [
      e.id,
      `"${e.title.replace(/"/g, '""')}"`,
      e.level,
      `"${e.culprit}"`,
      e.occurrences,
      e.status,
      new Date(e.firstSeen).toISOString(),
      new Date(e.lastSeen).toISOString(),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadCsv(`opsflow_incidents_errors_${reportRange}_${Date.now()}.csv`, csv);
  };

  // 4. Print / PDF Executive Summary
  const handlePrintSummary = () => {
    window.print();
  };

  const totalTokens = usageLogs.reduce((s, l) => s + l.totalTokens, 0);
  const totalCostGbp = usageLogs.reduce((s, l) => s + l.estimatedCostGbp, 0);
  const totalCostUsd = usageLogs.reduce((s, l) => s + l.estimatedCostUsd, 0);
  const avgUptime = monitors.length > 0 ? (monitors.reduce((s, m) => s + m.uptime24h, 0) / monitors.length).toFixed(2) : "100.0";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Export Telemetry & Audit Reports
              </h3>
              <p className="text-xs text-slate-500">
                Generate CSV exports and printable audit summaries for compliance, SLA reviews, and finance.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Range Selector */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <span>Audit Reporting Window:</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium">
            {(["24h", "7d", "30d"] as const).map((range) => (
              <button
                key={range}
                onClick={() => setReportRange(range)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  reportRange === range
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-xs border border-slate-200 dark:border-slate-700"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                }`}
              >
                {range === "24h" ? "Last 24 Hours" : range === "7d" ? "Past 7 Days" : "Past 30 Days"}
              </button>
            ))}
          </div>
        </div>

        {/* Metric Summary Snapshot */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Fleet Uptime Avg</span>
            <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {avgUptime}%
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">LLM Spend ({reportRange})</span>
            <span className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5 block">
              £{totalCostGbp.toFixed(2)} <span className="text-xs text-slate-400 font-normal">(${totalCostUsd.toFixed(2)})</span>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Ingested Tokens</span>
            <span className="text-base font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5 block">
              {totalTokens.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Export Cards */}
        <div className="space-y-3">
          {/* Card 1: Uptime Telemetry */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Infrastructure & Endpoint Uptime Telemetry
                </h4>
                <p className="text-[11px] text-slate-500">
                  Includes 24h & 90d SLA calculations, P95/Avg latencies, and failure counts for {monitors.length} targets.
                </p>
              </div>
            </div>
            <button
              onClick={handleExportUptimeCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-indigo-500" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Card 2: LLM Spend */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  LLM Gateway Spend & Token Usage Audit
                </h4>
                <p className="text-[11px] text-slate-500">
                  Full ledger of {usageLogs.length} requests with prompt/completion tokens, cache hit statuses, and user tiers.
                </p>
              </div>
            </div>
            <button
              onClick={handleExportLlmCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-indigo-500" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Card 3: Sentry Incidents */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-colors">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Sentry Exceptions & Incident Root Cause Log
                </h4>
                <p className="text-[11px] text-slate-500">
                  Detailed error list, occurrences count, resolution states, and culprit stack traces.
                </p>
              </div>
            </div>
            <button
              onClick={handleExportIncidentsCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-indigo-500" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Success Alert */}
        {downloadSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Successfully downloaded: <code className="font-mono font-bold">{downloadSuccess}</code></span>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={handlePrintSummary}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            <Printer className="w-4 h-4 text-indigo-500" />
            <span>Print Executive PDF View</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

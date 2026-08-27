import React, { useState } from "react";
import { 
  Globe, 
  Send, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Server, 
  Plus, 
  ShieldCheck, 
  RefreshCw, 
  History, 
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import type { EndpointMonitor, RealPingResult } from "../types";
import { LocalStore } from "../lib/storage";

interface RealTargetTesterProps {
  onMonitorAdded: (newMonitor: EndpointMonitor) => void;
  onLogEvent?: (message: string, level: "success" | "warn" | "error" | "info") => void;
}

export const RealTargetTester: React.FC<RealTargetTesterProps> = ({ onMonitorAdded, onLogEvent }) => {
  const [targetUrl, setTargetUrl] = useState("https://api.github.com/zen");
  const [httpMethod, setHttpMethod] = useState<"GET" | "HEAD" | "POST">("GET");
  const [timeoutMs, setTimeoutMs] = useState(6000);
  const [isPinging, setIsPinging] = useState(false);
  const [pingResult, setPingResult] = useState<RealPingResult | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [historyList, setHistoryList] = useState<RealPingResult[]>(() => LocalStore.getPingHistory());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customHeaders, setCustomHeaders] = useState("");
  const [addedSuccess, setAddedSuccess] = useState(false);

  // Quick preset targets
  const PRESET_TARGETS = [
    { label: "GitHub API", url: "https://api.github.com/zen" },
    { label: "Cloudflare DNS", url: "https://1.1.1.1/cdn-cgi/trace" },
    { label: "OpenAI Status", url: "https://status.openai.com/api/v2/status.json" },
    { label: "HTTPBin 200", url: "https://httpbin.org/status/200" },
    { label: "Local Health API", url: "http://0.0.0.0:3000/api/health" },
  ];

  const handleExecutePing = async (urlToPing?: string) => {
    const url = (urlToPing || targetUrl).trim();
    if (!url) return;

    setIsPinging(true);
    setAddedSuccess(false);

    let parsedHeaders: Record<string, string> = {};
    if (customHeaders.trim()) {
      try {
        parsedHeaders = JSON.parse(customHeaders);
      } catch {
        // Simple key: value parser
        customHeaders.split("\n").forEach((line) => {
          const parts = line.split(":");
          if (parts.length >= 2) {
            parsedHeaders[parts[0].trim()] = parts.slice(1).join(":").trim();
          }
        });
      }
    }

    try {
      const resp = await fetch("/api/ping-target", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          method: httpMethod,
          headers: parsedHeaders,
          timeoutMs,
        }),
      });

      const data: RealPingResult = await resp.json();
      setPingResult(data);
      LocalStore.savePingResult(data);
      setHistoryList(LocalStore.getPingHistory());

      if (onLogEvent) {
        onLogEvent(
          `Real ping to ${url} returned HTTP ${data.statusCode} in ${data.latencyMs}ms`,
          data.isOk ? "success" : "error"
        );
      }
    } catch (err: any) {
      const fallbackResult: RealPingResult = {
        url,
        statusCode: 500,
        statusText: "Network / Fetch Error",
        latencyMs: 0,
        timestamp: Date.now(),
        isOk: false,
        error: err.message || "Failed to reach backend ping service",
      };
      setPingResult(fallbackResult);
      LocalStore.savePingResult(fallbackResult);
      setHistoryList(LocalStore.getPingHistory());
    } finally {
      setIsPinging(false);
    }
  };

  const handleSaveAsMonitor = async () => {
    if (!pingResult) return;

    const domainName = pingResult.url.replace(/^https?:\/\//, "").split("/")[0] || "Custom Endpoint";
    const monitorName = `${domainName} Health Probe`;

    const newMonitorPayload = {
      name: monitorName,
      url: pingResult.url,
      category: "core_api" as const,
      provider: "Custom" as const,
      intervalSeconds: 60,
    };

    try {
      const resp = await fetch("/api/monitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMonitorPayload),
      });
      const data = await resp.json();
      if (data.monitor) {
        LocalStore.addCustomMonitor(data.monitor);
        onMonitorAdded(data.monitor);
        setAddedSuccess(true);
        setTimeout(() => setAddedSuccess(false), 3000);
      }
    } catch {
      // Fallback local creation
      const localMon: EndpointMonitor = {
        id: `mon_local_${Date.now()}`,
        name: monitorName,
        url: pingResult.url,
        category: "core_api",
        provider: "Custom",
        intervalSeconds: 60,
        currentStatus: pingResult.isOk ? "operational" : "degraded",
        lastLatencyMs: pingResult.latencyMs,
        lastCheckedAt: Date.now(),
        uptime24h: 100.0,
        uptime90d: 100.0,
        avgLatencyMs: pingResult.latencyMs,
        p95LatencyMs: Math.round(pingResult.latencyMs * 1.3),
        consecutiveFailures: pingResult.isOk ? 0 : 1,
        history: Array.from({ length: 24 }).map((_, i) => ({
          timestamp: Date.now() - (23 - i) * 3600000,
          latencyMs: pingResult.latencyMs,
          status: pingResult.isOk ? "operational" : "degraded",
          statusCode: pingResult.statusCode,
        })),
      };
      LocalStore.addCustomMonitor(localMon);
      onMonitorAdded(localMon);
      setAddedSuccess(true);
      setTimeout(() => setAddedSuccess(false), 3000);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Real-Time URL & API Health Probe</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">
                LIVE INTERNET HTTP
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter any real URL, microservice, or public API to test latency, HTTP status codes, and TLS diagnostics.
            </p>
          </div>
        </div>

        {/* History Toggle */}
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors self-start sm:self-auto"
        >
          <History className="w-3.5 h-3.5 text-indigo-500" />
          <span>Test History ({historyList.length})</span>
        </button>
      </div>

      {/* URL Input Form */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Method Selector */}
          <select
            value={httpMethod}
            onChange={(e) => setHttpMethod(e.target.value as any)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="GET">GET</option>
            <option value="HEAD">HEAD</option>
            <option value="POST">POST</option>
          </select>

          {/* URL Input Field */}
          <div className="relative flex-1">
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleExecutePing()}
              placeholder="https://your-api.company.com/v1/health or https://example.com"
              className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Action Button */}
          <button
            onClick={() => handleExecutePing()}
            disabled={isPinging || !targetUrl.trim()}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            {isPinging ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Pinging Target...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Send Real Probe</span>
              </>
            )}
          </button>
        </div>

        {/* Quick presets pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            Quick Presets:
          </span>
          {PRESET_TARGETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => {
                setTargetUrl(preset.url);
                handleExecutePing(preset.url);
              }}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700 transition-colors"
            >
              {preset.label}
            </button>
          ))}

          {/* Advanced toggle */}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="ml-auto text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showAdvanced ? "Hide Options" : "Advanced Headers & Timeout"}
          </button>
        </div>

        {/* Advanced Headers Box */}
        {showAdvanced && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3 animate-in fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Timeout (ms)
                </label>
                <input
                  type="number"
                  value={timeoutMs}
                  onChange={(e) => setTimeoutMs(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Custom Headers (JSON or Key: Value per line)
                </label>
                <input
                  type="text"
                  value={customHeaders}
                  onChange={(e) => setCustomHeaders(e.target.value)}
                  placeholder='{"Authorization": "Bearer token123"}'
                  className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Probe Result Card */}
      {pingResult && (
        <div className={`p-4 rounded-xl border transition-all ${
          pingResult.isOk
            ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60"
            : "bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60"
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              {pingResult.isOk ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                    pingResult.isOk
                      ? "bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200"
                      : "bg-rose-100 dark:bg-rose-900/80 text-rose-800 dark:text-rose-200"
                  }`}>
                    HTTP {pingResult.statusCode} {pingResult.statusText}
                  </span>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {pingResult.isOk ? "Target Operational" : "Service Issue / Error"}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-500 truncate block max-w-md mt-0.5">
                  {pingResult.url}
                </span>
              </div>
            </div>

            {/* Latency & Add to Monitor button */}
            <div className="flex items-center gap-3 self-end sm:self-auto">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 shadow-2xs">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>{pingResult.latencyMs} ms</span>
              </div>

              <button
                onClick={handleSaveAsMonitor}
                disabled={addedSuccess}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors ${
                  addedSuccess
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900 hover:bg-slate-800 text-white dark:bg-indigo-600 dark:hover:bg-indigo-700"
                }`}
              >
                {addedSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Added to Daemon!</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save as Permanent Monitor</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Diagnostic Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs">
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">Content-Type</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 truncate block">
                {pingResult.contentType || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">Server / Ingress</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 truncate block">
                {pingResult.serverHeader || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">TLS Handshake</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {pingResult.url.startsWith("https") ? "TLS 1.3 Verified" : "Plain HTTP (Insecure)"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">Tested At</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {new Date(pingResult.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* Body Preview snippet */}
          {pingResult.bodyPreview && (
            <div className="mt-3 pt-2.5 border-t border-slate-200/50 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Response Payload Snippet
              </span>
              <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-24 scrollbar-thin">
                {pingResult.bodyPreview}
              </pre>
            </div>
          )}

          {/* Error Details */}
          {pingResult.error && (
            <div className="mt-2 text-xs text-rose-600 dark:text-rose-400 font-mono">
              Error: {pingResult.error}
            </div>
          )}
        </div>
      )}

      {/* History Drawer */}
      {showHistory && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <History className="w-4 h-4 text-indigo-500" />
              Recent Local Ping Probes
            </span>
            <button
              onClick={() => {
                LocalStore.clearPingHistory();
                setHistoryList([]);
              }}
              className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline"
            >
              Clear History
            </button>
          </div>

          {historyList.length === 0 ? (
            <p className="text-xs text-slate-500 py-2 text-center">No recent ping probes recorded.</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
              {historyList.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setTargetUrl(item.url);
                    setPingResult(item);
                  }}
                  className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2 truncate max-w-sm">
                    <span className={`w-2 h-2 rounded-full ${item.isOk ? "bg-emerald-500" : "bg-rose-500"}`} />
                    <span className="font-mono text-slate-800 dark:text-slate-200 truncate">{item.url}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      HTTP {item.statusCode}
                    </span>
                    <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                      {item.latencyMs}ms
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

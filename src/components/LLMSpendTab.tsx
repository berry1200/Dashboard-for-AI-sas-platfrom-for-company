import React, { useState } from "react";
import { 
  DollarSign, 
  Cpu, 
  ShieldAlert, 
  Zap, 
  Send, 
  Lock, 
  Unlock, 
  Search, 
  Filter, 
  Download, 
  Sliders, 
  CheckCircle2, 
  AlertOctagon, 
  Clock, 
  Layers, 
  HelpCircle,
  Sparkles,
  ArrowRight,
  Database
} from "lucide-react";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  CartesianGrid, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { formatGBP, formatUSD, formatNumber, formatDuration, timeAgo } from "../lib/utils";
import type { UserUsageLog, UserSpendSummary } from "../types";

interface LLMSpendTabProps {
  stats: {
    totalTokens24h: number;
    totalSpendGbp24h: number;
    totalSpendUsd24h: number;
    hourlySpendGbp: number;
    totalCalls24h: number;
    cacheHitRate: number;
    throttledCount24h: number;
    userSummaries: UserSpendSummary[];
    tierLimits: Record<string, any>;
  } | null;
  usageLogs: UserUsageLog[];
  onRefresh: () => void;
}

export const LLMSpendTab: React.FC<LLMSpendTabProps> = ({ stats, usageLogs, onRefresh }) => {
  // Test proxy playground state
  const [selectedUser, setSelectedUser] = useState<string>("usr_core_alpha");
  const [selectedModel, setSelectedModel] = useState<string>("gpt-4o");
  const [testPrompt, setTestPrompt] = useState<string>(
    "Provide an analysis of caching strategies for LLM token usage and latency mitigation."
  );
  const [forceCacheHit, setForceCacheHit] = useState<boolean>(false);
  const [isExecutingProxy, setIsExecutingProxy] = useState<boolean>(false);
  const [proxyResult, setProxyResult] = useState<any>(null);
  const [proxyError, setProxyError] = useState<any>(null);

  // Filter state for usage logs table
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [filterModel, setFilterModel] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Execute Helicone-monitored proxy request
  const handleExecuteProxyTest = async () => {
    setIsExecutingProxy(true);
    setProxyResult(null);
    setProxyError(null);

    try {
      const res = await fetch("/api/llm/proxy-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUser,
          modelName: selectedModel,
          prompt: testPrompt,
          forceCacheHit,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProxyError(data);
      } else {
        setProxyResult(data);
      }
      onRefresh();
    } catch (err: any) {
      setProxyError({ error: "Network Error", message: err.message });
    } finally {
      setIsExecutingProxy(false);
    }
  };

  // Toggle manual unthrottle override
  const handleToggleOverride = async (userId: string, currentOverride: boolean) => {
    try {
      await fetch("/api/llm/users/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, manualOverride: !currentOverride }),
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  // Filter logs
  const filteredLogs = usageLogs.filter((log) => {
    const matchesSearch =
      log.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.requestId?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesModel = filterModel === "all" || log.modelName === filterModel;
    const matchesStatus = filterStatus === "all" || log.status === filterStatus;
    return matchesSearch && matchesModel && matchesStatus;
  });

  // Data for model token breakdown chart
  const modelUsageMap: Record<string, number> = {};
  usageLogs.forEach((l) => {
    modelUsageMap[l.modelName] = (modelUsageMap[l.modelName] || 0) + l.totalTokens;
  });
  const modelChartData = Object.entries(modelUsageMap).map(([name, tokens]) => ({
    name,
    tokens,
  }));

  const COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ec4899"];

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 24h Spend GBP Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total LLM Spend (24h)
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 border border-emerald-100 dark:border-emerald-900/50">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">
              {formatGBP(stats?.totalSpendGbp24h || 0)}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              ({formatUSD(stats?.totalSpendUsd24h || 0)})
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>Hourly: {formatGBP(stats?.hourlySpendGbp || 0)}/hr</span>
            <span className="text-emerald-600 font-semibold">Helicone Monitored</span>
          </div>
        </div>

        {/* 24h Token Volume */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              24h Token Volume
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 border border-indigo-100 dark:border-indigo-900/50">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">
              {formatNumber(stats?.totalTokens24h || 0)}
            </span>
            <span className="text-xs text-slate-500">tokens</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>Calls: {stats?.totalCalls24h || 0}</span>
            <span>Avg: {formatNumber(Math.round((stats?.totalTokens24h || 0) / (stats?.totalCalls24h || 1)))} tok/call</span>
          </div>
        </div>

        {/* Semantic Cache Hit Rate */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Helicone Cache Hit Rate
            </span>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 border border-amber-200 dark:border-amber-900/50">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono">
              {stats?.cacheHitRate || 0}%
            </span>
            <span className="text-xs text-emerald-600 font-semibold">
              Zero-Cost Repeat Queries
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>Latency saved: ~850ms</span>
            <span className="text-emerald-600 font-semibold">Active</span>
          </div>
        </div>

        {/* Active Throttled Users (Guardrails) */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Hourly 429 Throttles
            </span>
            <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 border border-rose-200 dark:border-rose-900/50">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 font-mono">
              {stats?.throttledCount24h || 0}
            </span>
            <span className="text-xs text-slate-500">blocked requests</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 font-mono border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
            <span>Redis token counter</span>
            <span className="text-slate-600 dark:text-slate-300 font-semibold">Tier Guardrails</span>
          </div>
        </div>
      </div>

      {/* Per-User Tier Limits & Spend Guardrails Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              User Spend Quotas & Real-Time Redis Guardrails
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated Redis counters reject requests exceeding hourly tier limits with HTTP 429.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
              Free: £2/hr | Pro: £12/hr | Enterprise: £65/hr
            </span>
          </div>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-mono">
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">USER / PRINCIPAL</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">TIER</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">HOURLY SPEND</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">BUDGET USAGE</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">TODAY SPEND</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">GUARDRAIL STATUS</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px] text-right">DEV OVERRIDE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
              {stats?.userSummaries.map((u) => {
                const isOver = u.hourlySpendGbp >= u.hourlyLimitGbp;

                return (
                  <tr key={u.userId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3">
                      <div className="font-sans font-semibold text-slate-900 dark:text-slate-100">
                        {u.userEmail}
                      </div>
                      <div className="text-[11px] text-slate-500">{u.userId}</div>
                    </td>
                    <td className="py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                          u.tier === "enterprise"
                            ? "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900"
                            : u.tier === "pro"
                            ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {u.tier}
                      </span>
                    </td>
                    <td className="py-3 font-bold text-slate-900 dark:text-slate-100">
                      {formatGBP(u.hourlySpendGbp)}
                      <span className="text-slate-400 text-[11px] font-normal"> / {formatGBP(u.hourlyLimitGbp)}</span>
                    </td>
                    <td className="py-3">
                      <div className="w-36 space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span>{u.spendPercent}%</span>
                          <span className="font-semibold">{u.spendPercent >= 90 ? "CRITICAL" : "OK"}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              u.spendPercent >= 95
                                ? "bg-rose-500"
                                : u.spendPercent >= 75
                                ? "bg-amber-500"
                                : "bg-indigo-600"
                            }`}
                            style={{ width: `${Math.min(100, u.spendPercent)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">
                      {formatGBP(u.todaySpendGbp)}
                    </td>
                    <td className="py-3">
                      {u.isThrottled ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-900">
                          <AlertOctagon className="w-3 h-3" />
                          THROTTLED (429)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-900">
                          <CheckCircle2 className="w-3 h-3" />
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleToggleOverride(u.userId, Boolean((u as any).manualOverride))}
                        className={`px-3 py-1 rounded-lg text-xs font-sans font-semibold transition-colors ${
                          (u as any).manualOverride
                            ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 hover:bg-amber-200"
                            : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {(u as any).manualOverride ? "Override Active" : "Unthrottle / Override"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Gateway Interactive Proxy Simulator & Telemetry Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Proxy Test Form */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                Helicone / AI Gateway Proxy Simulator
              </h3>
            </div>
            <span className="text-[11px] font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 font-medium">
              oai.helicone.ai/v1
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target User (for spend allocation & Redis rate check):
              </label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              >
                {stats?.userSummaries.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.userEmail} ({u.tier.toUpperCase()} - Spent: {formatGBP(u.hourlySpendGbp)} / Limit: {formatGBP(u.hourlyLimitGbp)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Model Provider:
                </label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none font-mono"
                >
                  <option value="gpt-4o">OpenAI: gpt-4o</option>
                  <option value="claude-3-5-sonnet">Anthropic: claude-3-5-sonnet</option>
                  <option value="gemini-1.5-pro">Google AI: gemini-1.5-pro</option>
                  <option value="llama-3.3-70b">Groq: llama-3.3-70b</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer pb-2 text-slate-700 dark:text-slate-300 font-medium">
                  <input
                    type="checkbox"
                    checked={forceCacheHit}
                    onChange={(e) => setForceCacheHit(e.target.checked)}
                    className="rounded border-slate-400 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Simulate Semantic Cache Hit</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Prompt Body:
              </label>
              <textarea
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
              />
            </div>

            <button
              onClick={handleExecuteProxyTest}
              disabled={isExecutingProxy}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xs transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isExecutingProxy ? "Proxying via Gateway..." : "Execute Monitored Request"}</span>
            </button>
          </div>
        </div>

        {/* Right: Proxy Headers & Execution Diagnostics */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              Gateway Headers & Throttling Inspector
            </h3>
            <span className="text-xs text-slate-500 font-mono">
              Live Redis Counter Feedback
            </span>
          </div>

          {proxyError ? (
            <div className="p-4 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs space-y-2">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold">
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span>HTTP 429 Too Many Requests: Spend Limit Exceeded</span>
              </div>
              <p className="text-rose-900 dark:text-rose-200 font-mono">
                {proxyError.message}
              </p>
              <div className="pt-2 border-t border-rose-200 dark:border-rose-900/40 font-mono text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                <div>Tier: {proxyError.tier}</div>
                <div>Current Hourly Spend: {formatGBP(proxyError.hourlySpendGbp || 0)}</div>
                <div>Hourly Limit: {formatGBP(proxyError.hourlyLimitGbp || 0)}</div>
              </div>
            </div>
          ) : proxyResult ? (
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                    Completion Successful (HTTP 200)
                  </span>
                  <span className="font-mono text-slate-500">
                    {proxyResult.usage.latencyMs}ms
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] pt-1">
                  <div>
                    <span className="text-slate-500">Prompt Tok:</span>{" "}
                    <span className="font-bold">{proxyResult.usage.promptTokens}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Comp Tok:</span>{" "}
                    <span className="font-bold">{proxyResult.usage.completionTokens}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Cost:</span>{" "}
                    <span className="font-bold text-emerald-600">{formatGBP(proxyResult.usage.estimatedCostGbp)}</span>
                  </div>
                </div>
              </div>

              {/* Injected Helicone Headers Box */}
              <div>
                <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1 font-mono">
                  Proxied Helicone Headers (Helicone-Auth & User):
                </h4>
                <pre className="p-3 rounded-lg bg-slate-950 text-slate-300 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
{JSON.stringify(proxyResult.proxyHeaders, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <Layers className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-xs">
                Select a user and execute a monitored prompt to inspect real-time Helicone headers, token calculation, and Redis hourly spend evaluation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detailed User Usage Logs Table with Search & Filtering */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              User Usage Logs Database (PostgreSQL user_usage_logs)
            </h3>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Showing {filteredLogs.length} recent completion records
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search user or req ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none w-48 font-mono"
              />
            </div>

            <select
              value={filterModel}
              onChange={(e) => setFilterModel(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono"
            >
              <option value="all">All Models</option>
              <option value="gpt-4o">gpt-4o</option>
              <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
              <option value="gemini-1.5-pro">gemini-1.5-pro</option>
              <option value="llama-3.3-70b">llama-3.3-70b</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-mono"
            >
              <option value="all">All Statuses</option>
              <option value="success">Success</option>
              <option value="throttled_429">Throttled (429)</option>
              <option value="failed_5xx">Failed (5xx)</option>
            </select>
          </div>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-mono">
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">TIMESTAMP</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">USER</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">MODEL</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">TOKENS (PROMPT / COMP)</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">COST (GBP)</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">LATENCY</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px]">CACHE</th>
                <th className="pb-2 font-bold uppercase tracking-wider text-[11px] text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-slate-700 dark:text-slate-300">
              {filteredLogs.slice(0, 15).map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 text-slate-500">
                    {timeAgo(log.createdAt)}
                  </td>
                  <td className="py-2.5 font-sans">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {log.userEmail.split("@")[0]}
                    </span>
                    <span className="text-slate-400 text-[11px]">@{log.userEmail.split("@")[1]}</span>
                  </td>
                  <td className="py-2.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-[11px]">
                      {log.modelName}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span>{formatNumber(log.totalTokens)}</span>
                    <span className="text-slate-400 text-[11px]"> ({log.promptTokens} / {log.completionTokens})</span>
                  </td>
                  <td className="py-2.5 font-bold text-slate-900 dark:text-slate-100">
                    {formatGBP(log.estimatedCostGbp)}
                  </td>
                  <td className="py-2.5">{log.latencyMs}ms</td>
                  <td className="py-2.5">
                    {log.cacheHit ? (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                        HIT
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px]">MISS</span>
                    )}
                  </td>
                  <td className="py-2.5 text-right">
                    {log.status === "success" ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">200 OK</span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">429 THROTTLED</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from "react";
import { 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  User, 
  Tag, 
  Code, 
  AlertTriangle, 
  ChevronRight, 
  CornerDownRight, 
  RotateCcw, 
  Send,
  Plus
} from "lucide-react";
import { timeAgo } from "../lib/utils";
import type { ErrorEvent } from "../types";

interface ErrorTrackingTabProps {
  errors: ErrorEvent[];
  onRefresh: () => void;
}

export const ErrorTrackingTab: React.FC<ErrorTrackingTabProps> = ({ errors, onRefresh }) => {
  const [selectedError, setSelectedError] = useState<ErrorEvent | null>(errors[0] || null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [showSimulateModal, setShowSimulateModal] = useState<boolean>(false);
  const [simTitle, setSimTitle] = useState<string>("OpenAI 504 Gateway Timeout on gpt-4o completion");
  const [simProvider, setSimProvider] = useState<string>("openai");

  const activeError = selectedError || errors[0];

  const handleUpdateStatus = async (id: string, newStatus: "resolved" | "unresolved" | "ignored") => {
    setIsUpdating(true);
    try {
      await fetch(`/api/errors/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCreateSimulatedError = async () => {
    try {
      await fetch("/api/errors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: simTitle,
          message: `Provider ${simProvider} threw uncaught exception during runtime inference pipeline.`,
          level: "error",
          culprit: `src/services/llmGateway.ts:line ${Math.floor(Math.random() * 50) + 40}`,
          tags: {
            provider: simProvider,
            model: simProvider === "openai" ? "gpt-4o" : "claude-3-5-sonnet",
            env: "production",
            release: "v2.14.0",
          },
        }),
      });
      setShowSimulateModal(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sentry Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-500" />
            <span>Sentry Runtime Exceptions & Provider Failure Tracing</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Captures uncaught server errors, upstream LLM 5xx outages, and routes high-severity events to Discord & Slack webhooks.
          </p>
        </div>
        <button
          onClick={() => setShowSimulateModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Trigger Sample Exception</span>
        </button>
      </div>

      {/* Main Grid: Error List & Sentry Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Error Inbox List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-mono px-1 font-semibold">
            <span>UNRESOLVED ISSUES ({errors.filter((e) => e.status === "unresolved").length})</span>
            <span>OCCURRENCES</span>
          </div>

          <div className="space-y-2">
            {errors.map((err) => {
              const isSelected = activeError?.id === err.id;
              const isResolved = err.status === "resolved";

              return (
                <div
                  key={err.id}
                  onClick={() => setSelectedError(err)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                  } ${isResolved ? "opacity-60" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            err.level === "fatal" || err.level === "error"
                              ? "bg-rose-500"
                              : "bg-amber-500"
                          }`}
                        />
                        <h4 className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                          {err.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        {err.culprit}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="px-2 py-0.5 rounded font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                        {err.occurrences}x
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>Last: {timeAgo(err.lastSeen)}</span>
                    <span className="capitalize font-semibold">{err.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Error Event Detail (Sentry Style) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
          {activeError ? (
            <>
              {/* Top Banner & Triage Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold font-mono bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                      {activeError.level}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      Event ID: {activeError.id}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-1">
                    {activeError.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {activeError.status === "unresolved" ? (
                    <button
                      onClick={() => handleUpdateStatus(activeError.id, "resolved")}
                      disabled={isUpdating}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateStatus(activeError.id, "unresolved")}
                      disabled={isUpdating}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Re-open Issue</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tags Section */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Sentry Tags & Context:</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(activeError.tags || {}).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                    >
                      <span className="text-slate-400">{k}:</span> <span className="font-semibold">{String(v)}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Stack Trace Box */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Stack Trace:</span>
                </h4>
                <pre className="p-3.5 rounded-lg bg-slate-950 text-rose-300 dark:text-rose-400 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
                  {activeError.stackTrace || activeError.message}
                </pre>
              </div>

              {/* Sentry Breadcrumbs Timeline */}
              {activeError.breadcrumbs && activeError.breadcrumbs.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Pre-Crash Breadcrumbs (Timeline):</span>
                  </h4>
                  <div className="space-y-2">
                    {activeError.breadcrumbs.map((b, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 text-xs font-mono"
                      >
                        <span className="text-slate-400 text-[10px]">
                          {timeAgo(b.timestamp)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-200 dark:bg-slate-700 uppercase font-bold text-slate-700 dark:text-slate-300">
                          {b.category}
                        </span>
                        <span className="text-slate-700 dark:text-slate-300 truncate">
                          {b.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center text-slate-400">
              <ShieldAlert className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Select an exception to inspect stack traces & tags.</p>
            </div>
          )}
        </div>
      </div>

      {/* Trigger Sample Exception Modal */}
      {showSimulateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Inject Test Exception into Sentry Queue
            </h3>
            <p className="text-xs text-slate-500">
              Simulate an unhandled AI provider failure to verify error triage and webhook routing.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Exception Title:
                </label>
                <input
                  type="text"
                  value={simTitle}
                  onChange={(e) => setSimTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target AI Provider:
                </label>
                <select
                  value={simProvider}
                  onChange={(e) => setSimProvider(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="openai">OpenAI (GPT-4o)</option>
                  <option value="anthropic">Anthropic (Claude 3.5 Sonnet)</option>
                  <option value="google">Google AI (Gemini 1.5 Pro)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSimulateModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSimulatedError}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs"
              >
                Dispatch Exception
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

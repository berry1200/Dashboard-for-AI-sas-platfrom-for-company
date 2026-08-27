import React, { useState } from "react";
import { 
  GitBranch, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Play, 
  Server, 
  ChevronRight, 
  RotateCcw, 
  Terminal, 
  ShieldCheck, 
  ExternalLink,
  Layers,
  Cpu
} from "lucide-react";
import { timeAgo, formatDuration } from "../lib/utils";
import type { CiCdRun } from "../types";

interface CiCdPipelineTabProps {
  runs: CiCdRun[];
  onRefresh: () => void;
}

export const CiCdPipelineTab: React.FC<CiCdPipelineTabProps> = ({ runs, onRefresh }) => {
  const [selectedRun, setSelectedRun] = useState<CiCdRun | null>(runs[0] || null);
  const [isTriggering, setIsTriggering] = useState<boolean>(false);
  const [showTriggerModal, setShowTriggerModal] = useState<boolean>(false);
  const [targetBranch, setTargetBranch] = useState<string>("main");
  const [deployTarget, setDeployTarget] = useState<string>("Vercel Production");
  const [commitMsg, setCommitMsg] = useState<string>("perf: optimize deep health check latency & redis connection pool");

  const activeRun = selectedRun || runs[0];

  const handleTriggerDeploy = async () => {
    setIsTriggering(true);
    try {
      await fetch("/api/cicd/trigger-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch: targetBranch,
          deployTarget,
          commitMessage: commitMsg,
        }),
      });
      setShowTriggerModal(false);
      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setIsTriggering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Deploy Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-indigo-500" />
            <span>GitHub Actions CI/CD Telemetry & Deployment Pipelines</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated verification: Runs ESLint, TypeScript compilation (tsc --noEmit), Unit/Integration tests, and deploys passing builds.
          </p>
        </div>
        <button
          onClick={() => setShowTriggerModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Trigger Workflow Run</span>
        </button>
      </div>

      {/* Grid: Workflow Runs List & Pipeline Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Runs List */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono px-1">
            Recent Workflow Runs ({runs.length})
          </h3>

          <div className="space-y-2">
            {runs.map((run) => {
              const isSelected = activeRun?.id === run.id;
              const isPassed = run.status === "success";

              return (
                <div
                  key={run.id}
                  onClick={() => setSelectedRun(run)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {isPassed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                        )}
                        <h4 className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                          {run.commitMessage}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                        <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 font-semibold">
                          {run.branch}
                        </span>
                        <span>commit #{run.commitHash}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 text-[11px] font-mono text-slate-500">
                      <span>{run.durationSeconds}s</span>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{run.author}</span>
                    <span>{timeAgo(run.startedAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Pipeline Stages & Build Logs */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-5">
          {activeRun ? (
            <>
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-bold font-mono border ${
                        activeRun.status === "success"
                          ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
                          : "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900"
                      }`}
                    >
                      {activeRun.status}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      Workflow ID: {activeRun.id}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-1">
                    {activeRun.commitMessage}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    Target: {activeRun.deployTarget || "Production"} ({activeRun.branch} @ {activeRun.commitHash})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                    Duration: {activeRun.durationSeconds}s
                  </span>
                </div>
              </div>

              {/* Stage Stepper Visualizer */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
                  GitHub Actions Pipeline Stages (.github/workflows/deploy.yml)
                </h4>

                <div className="space-y-2">
                  {activeRun.stages.map((stage, idx) => {
                    const isPassed = stage.status === "passed";
                    const isFailed = stage.status === "failed";

                    return (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-lg border text-xs space-y-2 ${
                          isPassed
                            ? "border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20"
                            : isFailed
                            ? "border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {isPassed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ) : isFailed ? (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                            ) : (
                              <Clock className="w-4 h-4 text-slate-400" />
                            )}
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {stage.name}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500">
                            {formatDuration(stage.durationMs)}
                          </span>
                        </div>

                        {/* Embedded Build / Test Logs */}
                        {stage.logs && stage.logs.length > 0 && (
                          <pre className="p-3 rounded-lg bg-slate-950 text-slate-300 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
                            {stage.logs.join("\n")}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-400">
              <GitBranch className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Select a workflow run to inspect pipeline stages.</p>
            </div>
          )}
        </div>
      </div>

      {/* Trigger Workflow Modal */}
      {showTriggerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Trigger GitHub Actions Deployment
            </h3>
            <p className="text-xs text-slate-500">
              Dispatches automated verification tests and deploys to cluster.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Branch:
                </label>
                <select
                  value={targetBranch}
                  onChange={(e) => setTargetBranch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                >
                  <option value="main">main (Production)</option>
                  <option value="staging">staging</option>
                  <option value="feat/rate-limit-cache">feat/rate-limit-cache</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deployment Infrastructure Target:
                </label>
                <select
                  value={deployTarget}
                  onChange={(e) => setDeployTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                >
                  <option value="Vercel Production">Vercel Edge Network</option>
                  <option value="Fly.io API Cluster">Fly.io Global Nodes</option>
                  <option value="AWS ECS">AWS ECS Fargate Cluster</option>
                  <option value="Cloud Run">Google Cloud Run</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Commit Summary:
                </label>
                <input
                  type="text"
                  value={commitMsg}
                  onChange={(e) => setCommitMsg(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowTriggerModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleTriggerDeploy}
                disabled={isTriggering}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
              >
                {isTriggering ? "Running Pipeline..." : "Dispatch Workflow"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

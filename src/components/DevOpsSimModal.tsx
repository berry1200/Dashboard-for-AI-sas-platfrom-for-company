import React, { useState } from "react";
import { Zap, ShieldAlert, AlertOctagon, Layers, X, Play } from "lucide-react";

interface DevOpsSimModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshAll: () => void;
}

export const DevOpsSimModal: React.FC<DevOpsSimModalProps> = ({
  isOpen,
  onClose,
  onRefreshAll,
}) => {
  const [selectedScenario, setSelectedScenario] = useState<string>("rate_limit_spike");
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simResult, setSimResult] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    setSimResult(null);
    try {
      const res = await fetch("/api/simulate-traffic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: selectedScenario }),
      });
      const data = await res.json();
      setSimResult(data.message);
      onRefreshAll();
    } catch (err: any) {
      setSimResult(`Failed to run scenario: ${err.message}`);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              DevOps Scenario & Traffic Simulator
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-500 leading-relaxed">
          Inject synthetic real-world workloads, token bursts, or fault scenarios to verify guardrails, Redis hourly rate limits (HTTP 429), and webhook alerts.
        </p>

        {/* Scenarios Options */}
        <div className="space-y-2.5 text-xs">
          <label
            onClick={() => setSelectedScenario("rate_limit_spike")}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
              selectedScenario === "rate_limit_spike"
                ? "border-rose-500 bg-rose-50/40 dark:bg-rose-950/20 shadow-xs"
                : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            }`}
          >
            <AlertOctagon className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">
                User Hourly Spend Exceeded (HTTP 429 Throttle)
              </h4>
              <p className="text-zinc-500 text-[11px] mt-0.5">
                Simulates Free Tier user exceeding the £2.00/hr budget limit. Triggers Redis rate limiter and locks user.
              </p>
            </div>
          </label>

          <label
            onClick={() => setSelectedScenario("upstream_503_outage")}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
              selectedScenario === "upstream_503_outage"
                ? "border-amber-500 bg-amber-50/40 dark:bg-amber-950/20 shadow-xs"
                : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">
                Upstream Provider Outage (503 Service Unavailable)
              </h4>
              <p className="text-zinc-500 text-[11px] mt-0.5">
                Injects OpenAI 503 gateway timeouts to trigger Sentry exception capture and high-priority webhook alert.
              </p>
            </div>
          </label>

          <label
            onClick={() => setSelectedScenario("normal_batch")}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
              selectedScenario === "normal_batch"
                ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-xs"
                : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">
                Normal Traffic Batch (Mixed Token Inferences)
              </h4>
              <p className="text-zinc-500 text-[11px] mt-0.5">
                Generates 8 realistic completion queries across GPT-4o, Claude 3.5, and Gemini with Helicone semantic cache hits.
              </p>
            </div>
          </label>
        </div>

        {simResult && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-mono text-emerald-800 dark:text-emerald-300">
            {simResult}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Close
          </button>
          <button
            onClick={handleRunSimulation}
            disabled={isSimulating}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold shadow-xs disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${isSimulating ? "animate-spin" : ""}`} />
            <span>{isSimulating ? "Injecting Load..." : "Run Scenario"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

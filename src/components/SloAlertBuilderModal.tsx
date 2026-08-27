import React, { useState } from "react";
import { 
  Sliders, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  X, 
  Bell, 
  ToggleLeft, 
  ToggleRight,
  Gauge,
  Sparkles
} from "lucide-react";
import type { AlertWebhook, SloAlertRule } from "../types";
import { LocalStore } from "../lib/storage";

interface SloAlertBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  webhooks: AlertWebhook[];
  onRulesUpdated?: () => void;
}

export const SloAlertBuilderModal: React.FC<SloAlertBuilderModalProps> = ({
  isOpen,
  onClose,
  webhooks,
  onRulesUpdated,
}) => {
  const [rules, setRules] = useState<SloAlertRule[]>(() => LocalStore.getSloRules());
  const [isCreating, setIsCreating] = useState(false);

  // Form state
  const [ruleName, setRuleName] = useState("");
  const [metric, setMetric] = useState<SloAlertRule["metric"]>("latency_p95");
  const [operator, setOperator] = useState<SloAlertRule["operator"]>(">");
  const [thresholdValue, setThresholdValue] = useState<number>(250);
  const [severity, setSeverity] = useState<SloAlertRule["severity"]>("warning");
  const [targetWebhookId, setTargetWebhookId] = useState(webhooks[0]?.id || "wh_slack_alerts");

  if (!isOpen) return null;

  const getMetricUnit = (m: SloAlertRule["metric"]): SloAlertRule["unit"] => {
    switch (m) {
      case "latency_p95": return "ms";
      case "uptime_sla": return "%";
      case "llm_hourly_burn": return "GBP/hr";
      case "status_code_5xx":
      case "consecutive_failures": return "count";
    }
  };

  const handleSaveNewRule = () => {
    if (!ruleName.trim()) return;

    const newRule: SloAlertRule = {
      id: `slo_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: ruleName.trim(),
      metric,
      operator,
      thresholdValue,
      unit: getMetricUnit(metric),
      severity,
      targetWebhookId,
      enabled: true,
      createdLocally: true,
      lastEvaluatedAt: Date.now(),
    };

    LocalStore.addSloRule(newRule);
    const updated = LocalStore.getSloRules();
    setRules(updated);
    setIsCreating(false);
    setRuleName("");
    if (onRulesUpdated) onRulesUpdated();
  };

  const handleToggle = (id: string) => {
    LocalStore.toggleSloRule(id);
    setRules(LocalStore.getSloRules());
    if (onRulesUpdated) onRulesUpdated();
  };

  const handleDelete = (id: string) => {
    LocalStore.deleteSloRule(id);
    setRules(LocalStore.getSloRules());
    if (onRulesUpdated) onRulesUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Custom SLO / SLA Alert Builder
              </h3>
              <p className="text-xs text-slate-500">
                Define automated thresholds for response times, budget burnout rates, and error rate budgets.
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

        {/* Existing Rules List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-indigo-500" />
              Active Alert Rules ({rules.length})
            </h4>
            {!isCreating && (
              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Rule</span>
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
            {rules.map((r) => (
              <div
                key={r.id}
                className={`p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                  r.enabled
                    ? "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80"
                    : "bg-slate-100/50 dark:bg-slate-900/40 border-slate-200/50 dark:border-slate-800 opacity-60"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      r.severity === "critical" ? "bg-rose-500" : r.severity === "warning" ? "bg-amber-500" : "bg-blue-500"
                    }`} />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{r.name}</span>
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      {r.severity}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    Condition: <span className="text-slate-800 dark:text-slate-200">{r.metric} {r.operator} {r.thresholdValue} {r.unit}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggle(r.id)}
                    className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    title={r.enabled ? "Disable rule" : "Enable rule"}
                  >
                    {r.enabled ? (
                      <ToggleRight className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-slate-400" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    title="Delete rule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Create Rule Form */}
        {isCreating && (
          <div className="p-4 rounded-xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/60 space-y-4 animate-in fade-in">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Configure New Threshold Rule
            </h4>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Rule Name / Summary
                </label>
                <input
                  type="text"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="e.g. Alert when P95 Latency > 350ms"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Telemetry Metric
                  </label>
                  <select
                    value={metric}
                    onChange={(e) => setMetric(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="latency_p95">P95 Latency</option>
                    <option value="uptime_sla">Uptime SLA (%)</option>
                    <option value="llm_hourly_burn">LLM Hourly Spend</option>
                    <option value="consecutive_failures">Consecutive Failures</option>
                    <option value="status_code_5xx">5xx Spike Count</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Operator
                  </label>
                  <select
                    value={operator}
                    onChange={(e) => setOperator(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                  >
                    <option value=">">&gt; (Greater than)</option>
                    <option value=">=">&gt;= (Greater or equal)</option>
                    <option value="<">&lt; (Less than)</option>
                    <option value="<=">&lt;= (Less or equal)</option>
                    <option value="==">== (Equal to)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Threshold ({getMetricUnit(metric)})
                  </label>
                  <input
                    type="number"
                    value={thresholdValue}
                    onChange={(e) => setThresholdValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Severity Level
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                    <option value="info">Info</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Target Webhook Dispatcher
                  </label>
                  <select
                    value={targetWebhookId}
                    onChange={(e) => setTargetWebhookId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {webhooks.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.channel.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCreating(false)}
                className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNewRule}
                disabled={!ruleName.trim()}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
              >
                Save Rule
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

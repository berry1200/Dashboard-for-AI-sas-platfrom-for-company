import React, { useState } from "react";
import { 
  BellRing, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  Sliders, 
  ExternalLink,
  MessageSquare,
  ShieldAlert,
  Clock
} from "lucide-react";
import { timeAgo } from "../lib/utils";
import type { AlertWebhook, AlertRule } from "../types";

interface AlertsWebhooksTabProps {
  webhooks: AlertWebhook[];
  rules: AlertRule[];
  onRefresh: () => void;
}

export const AlertsWebhooksTab: React.FC<AlertsWebhooksTabProps> = ({
  webhooks,
  rules,
  onRefresh,
}) => {
  const [selectedWebhook, setSelectedWebhook] = useState<string>(webhooks[0]?.id || "");
  const [testEventType, setTestEventType] = useState<string>("system_outage");
  const [testMessage, setTestMessage] = useState<string>(
    "[ALERT] OpenAI 503 Spike & P95 latency > 2,400ms detected on Helicone Gateway Proxy."
  );
  const [isSending, setIsSending] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<any>(null);

  // New Webhook Modal
  const [showAddWebhook, setShowAddWebhook] = useState<boolean>(false);
  const [newWhName, setNewWhName] = useState<string>("");
  const [newWhChannel, setNewWhChannel] = useState<"slack" | "discord" | "telegram" | "betterstack">("slack");
  const [newWhUrl, setNewWhUrl] = useState<string>("");

  const handleSendTestAlert = async () => {
    setIsSending(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/webhooks/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhookId: selectedWebhook,
          eventType: testEventType,
          customMessage: testMessage,
        }),
      });
      const data = await res.json();
      setTestResult(data);
      onRefresh();
    } catch (err: any) {
      setTestResult({ success: false, statusMessage: err.message });
    } finally {
      setIsSending(false);
    }
  };

  const handleAddWebhook = async () => {
    if (!newWhName || !newWhUrl) return;
    try {
      await fetch("/api/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newWhName,
          channel: newWhChannel,
          url: newWhUrl,
        }),
      });
      setShowAddWebhook(false);
      setNewWhName("");
      setNewWhUrl("");
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-500" />
            <span>Alert Routing & Incident Webhook Dispatcher</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Routes Sentry errors, hourly spend tier throttles, and Better Stack uptime notifications to Telegram, Discord, and Slack.
          </p>
        </div>
        <button
          onClick={() => setShowAddWebhook(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Webhook</span>
        </button>
      </div>

      {/* Grid: Webhooks List & Test Sender */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Configured Webhooks */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">
            Configured Notification Endpoints ({webhooks.length})
          </h3>

          <div className="space-y-3">
            {webhooks.map((wh) => (
              <div
                key={wh.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-2 rounded-lg border ${
                        wh.channel === "discord"
                          ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50"
                          : wh.channel === "slack"
                          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50"
                          : wh.channel === "telegram"
                          ? "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-900/50"
                          : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50"
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {wh.name}
                      </h4>
                      <span className="text-[11px] font-mono uppercase text-slate-400 font-semibold">
                        {wh.channel} Webhook
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold font-mono border border-emerald-200 dark:border-emerald-900">
                    CONNECTED
                  </span>
                </div>

                <p className="text-xs text-slate-500 font-mono truncate bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                  {wh.url}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-500 font-mono pt-1">
                  <span>Delivered: {wh.successCount} alerts</span>
                  <span>Last fired: {wh.lastTriggeredAt ? timeAgo(wh.lastTriggeredAt) : "never"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Live Test Alert Dispatcher */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
              Test Webhook Dispatcher
            </h3>
            <span className="text-xs font-mono text-slate-400">Instant POST</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Target Webhook:
              </label>
              <select
                value={selectedWebhook}
                onChange={(e) => setSelectedWebhook(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              >
                {webhooks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.channel.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alert Event Category:
              </label>
              <select
                value={testEventType}
                onChange={(e) => setTestEventType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              >
                <option value="system_outage">system_outage (5xx Spike)</option>
                <option value="llm_spend_limit">llm_spend_limit (Hourly Guardrail 429)</option>
                <option value="latency_spike">latency_spike (P95 &gt; 2000ms)</option>
                <option value="ci_cd_failure">ci_cd_failure (Deploy Pipeline Broken)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alert Message Body:
              </label>
              <textarea
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-xs"
              />
            </div>

            <button
              onClick={handleSendTestAlert}
              disabled={isSending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-xs transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSending ? "Dispatching Webhook..." : "Send Test Webhook Alert"}</span>
            </button>
          </div>

          {testResult && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-2 font-mono">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Payload Dispatched</span>
                </span>
                <span className="text-slate-500 text-[11px]">{testResult.statusMessage}</span>
              </div>
              <pre className="p-2 rounded bg-slate-950 text-slate-300 text-[10px] overflow-x-auto border border-slate-805">
{JSON.stringify(testResult.payload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Alert Rules Engine Section */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
          Automated Alert Trigger Rules
        </h3>
        <div className="space-y-2.5">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-xs gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      rule.severity === "critical" ? "bg-rose-500" : "bg-amber-500"
                    }`}
                  />
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                    {rule.name}
                  </h4>
                </div>
                <p className="text-slate-500 font-mono text-[11px] pl-4">
                  Condition: {rule.condition}
                </p>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-auto font-mono text-[11px] text-slate-400">
                <span>Last triggered: {rule.lastFiredAt ? timeAgo(rule.lastFiredAt) : "never"}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-900">
                  ENABLED
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Webhook Modal */}
      {showAddWebhook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Configure New Webhook Endpoint
            </h3>
            <p className="text-xs text-slate-500">
              Enter incoming webhook URL for Slack, Discord, Telegram bot, or Better Stack.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Channel Platform:
                </label>
                <select
                  value={newWhChannel}
                  onChange={(e: any) => setNewWhChannel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="slack">Slack Incoming Webhook</option>
                  <option value="discord">Discord Webhook</option>
                  <option value="telegram">Telegram Bot Webhook</option>
                  <option value="betterstack">Better Stack Heartbeat</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Endpoint Label:
                </label>
                <input
                  type="text"
                  placeholder="e.g. #ops-incidents-channel"
                  value={newWhName}
                  onChange={(e) => setNewWhName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Webhook URL:
                </label>
                <input
                  type="url"
                  placeholder="https://hooks.slack.com/services/..."
                  value={newWhUrl}
                  onChange={(e) => setNewWhUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAddWebhook(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleAddWebhook}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
              >
                Save Webhook
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

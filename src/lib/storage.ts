import type { ApiKeySecret, EndpointMonitor, LogStreamEvent, RealPingResult, SloAlertRule } from "../types";

const STORAGE_KEYS = {
  CUSTOM_MONITORS: "opsflow_custom_monitors",
  SLO_RULES: "opsflow_slo_rules",
  API_KEYS: "opsflow_api_keys",
  PING_HISTORY: "opsflow_ping_history",
  EVENT_LOGS: "opsflow_event_logs",
};

// Seed initial API keys
const DEFAULT_API_KEYS: ApiKeySecret[] = [
  {
    id: "key_openai_prod",
    name: "OpenAI GPT-4o Production Gateway Key",
    service: "OpenAI",
    envVarName: "OPENAI_API_KEY",
    maskedValue: "sk-proj-**********************************88f1",
    environment: "production",
    createdAt: Date.now() - 45 * 86400000,
    expiresAt: Date.now() + 15 * 86400000, // 15 days remaining
    lastRotatedAt: Date.now() - 45 * 86400000,
    status: "expiring_soon",
    autoRotate: false,
  },
  {
    id: "key_anthropic_prod",
    name: "Anthropic Claude 3.5 Sonnet Live Key",
    service: "Anthropic",
    envVarName: "ANTHROPIC_API_KEY",
    maskedValue: "sk-ant-api03-*****************************421a",
    environment: "production",
    createdAt: Date.now() - 10 * 86400000,
    expiresAt: Date.now() + 80 * 86400000,
    lastRotatedAt: Date.now() - 10 * 86400000,
    status: "active",
    autoRotate: true,
  },
  {
    id: "key_gemini_prod",
    name: "Google Gemini Flash & Pro Enterprise Key",
    service: "Google Gemini",
    envVarName: "GEMINI_API_KEY",
    maskedValue: "AIzaSy*********************************194a",
    environment: "production",
    createdAt: Date.now() - 25 * 86400000,
    expiresAt: Date.now() + 65 * 86400000,
    lastRotatedAt: Date.now() - 25 * 86400000,
    status: "active",
    autoRotate: true,
  },
  {
    id: "key_betterstack_hb",
    name: "Better Stack Uptime Heartbeat Token",
    service: "BetterStack",
    envVarName: "BETTERSTACK_TOKEN",
    maskedValue: "hb_live_****************************9941",
    environment: "production",
    createdAt: Date.now() - 90 * 86400000,
    expiresAt: Date.now() - 2 * 86400000, // Expired
    lastRotatedAt: Date.now() - 90 * 86400000,
    status: "expired",
    autoRotate: false,
  },
  {
    id: "key_sentry_dsn",
    name: "Sentry Error Tracking Ingestion DSN",
    service: "Sentry DSN",
    envVarName: "SENTRY_DSN",
    maskedValue: "https://o450****@sentry.io/4508821",
    environment: "production",
    createdAt: Date.now() - 60 * 86400000,
    expiresAt: Date.now() + 120 * 86400000,
    lastRotatedAt: Date.now() - 60 * 86400000,
    status: "active",
    autoRotate: false,
  },
];

// Seed initial SLO rules
const DEFAULT_SLO_RULES: SloAlertRule[] = [
  {
    id: "slo_p95_latency",
    name: "SLO Alert: Core API Latency P95 > 200ms",
    metric: "latency_p95",
    operator: ">",
    thresholdValue: 200,
    unit: "ms",
    severity: "warning",
    targetWebhookId: "wh_slack_alerts",
    enabled: true,
    createdLocally: true,
    lastEvaluatedAt: Date.now() - 60000,
  },
  {
    id: "slo_llm_burn",
    name: "Guardrail: Hourly LLM Spend Burnout > £15.00/hr",
    metric: "llm_hourly_burn",
    operator: ">=",
    thresholdValue: 15,
    unit: "GBP/hr",
    severity: "critical",
    targetWebhookId: "wh_slack_alerts",
    enabled: true,
    createdLocally: true,
    lastEvaluatedAt: Date.now() - 60000,
  },
  {
    id: "slo_5xx_rate",
    name: "Error Budget: Consecutive 5xx Failures >= 3",
    metric: "consecutive_failures",
    operator: ">=",
    thresholdValue: 3,
    unit: "count",
    severity: "critical",
    targetWebhookId: "wh_discord_oncall",
    enabled: true,
    createdLocally: true,
    lastEvaluatedAt: Date.now() - 60000,
  },
];

export const LocalStore = {
  // Custom user monitors (stored locally)
  getCustomMonitors(): EndpointMonitor[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CUSTOM_MONITORS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },
  saveCustomMonitors(monitors: EndpointMonitor[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_MONITORS, JSON.stringify(monitors));
    } catch (e) {
      console.error("Failed to save monitors to localStorage", e);
    }
  },
  addCustomMonitor(monitor: EndpointMonitor) {
    const list = this.getCustomMonitors();
    list.unshift(monitor);
    this.saveCustomMonitors(list);
  },
  removeCustomMonitor(id: string) {
    const list = this.getCustomMonitors().filter((m) => m.id !== id);
    this.saveCustomMonitors(list);
  },

  // Manual Ping Tests History
  getPingHistory(): RealPingResult[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PING_HISTORY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },
  savePingResult(result: RealPingResult) {
    try {
      const history = this.getPingHistory();
      history.unshift(result);
      if (history.length > 50) history.pop();
      localStorage.setItem(STORAGE_KEYS.PING_HISTORY, JSON.stringify(history));
    } catch (e) {
      console.error("Failed to save ping history", e);
    }
  },
  clearPingHistory() {
    localStorage.removeItem(STORAGE_KEYS.PING_HISTORY);
  },

  // SLO / SLA Rules
  getSloRules(): SloAlertRule[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SLO_RULES);
      return data ? JSON.parse(data) : DEFAULT_SLO_RULES;
    } catch {
      return DEFAULT_SLO_RULES;
    }
  },
  saveSloRules(rules: SloAlertRule[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.SLO_RULES, JSON.stringify(rules));
    } catch (e) {
      console.error("Failed to save SLO rules", e);
    }
  },
  addSloRule(rule: SloAlertRule) {
    const list = this.getSloRules();
    list.unshift(rule);
    this.saveSloRules(list);
  },
  deleteSloRule(id: string) {
    const list = this.getSloRules().filter((r) => r.id !== id);
    this.saveSloRules(list);
  },
  toggleSloRule(id: string) {
    const list = this.getSloRules().map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    this.saveSloRules(list);
  },

  // API Keys & Secrets
  getApiKeys(): ApiKeySecret[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.API_KEYS);
      return data ? JSON.parse(data) : DEFAULT_API_KEYS;
    } catch {
      return DEFAULT_API_KEYS;
    }
  },
  saveApiKeys(keys: ApiKeySecret[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.API_KEYS, JSON.stringify(keys));
    } catch (e) {
      console.error("Failed to save API keys", e);
    }
  },
  rotateApiKey(id: string): ApiKeySecret | null {
    const keys = this.getApiKeys();
    const target = keys.find((k) => k.id === id);
    if (!target) return null;

    const newMasked = `${target.maskedValue.slice(0, 7)}...${Math.random().toString(36).substring(2, 6)}`;
    target.maskedValue = newMasked;
    target.lastRotatedAt = Date.now();
    target.expiresAt = Date.now() + 90 * 86400000; // 90 days fresh
    target.status = "active";
    this.saveApiKeys(keys);
    return target;
  },
  addApiKey(newKey: ApiKeySecret) {
    const list = this.getApiKeys();
    list.unshift(newKey);
    this.saveApiKeys(list);
  },
  deleteApiKey(id: string) {
    const list = this.getApiKeys().filter((k) => k.id !== id);
    this.saveApiKeys(list);
  },

  // Event Log Stream
  getEventLogs(): LogStreamEvent[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EVENT_LOGS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },
  appendEventLog(event: LogStreamEvent) {
    try {
      const logs = this.getEventLogs();
      logs.unshift(event);
      if (logs.length > 100) logs.pop();
      localStorage.setItem(STORAGE_KEYS.EVENT_LOGS, JSON.stringify(logs));
    } catch (e) {
      console.error("Failed to save event log", e);
    }
  },
  clearEventLogs() {
    localStorage.removeItem(STORAGE_KEYS.EVENT_LOGS);
  },
};

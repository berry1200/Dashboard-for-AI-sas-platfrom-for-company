export type ServiceStatus = "operational" | "degraded" | "outage" | "maintenance" | "unknown";

export interface DeepHealthResponse {
  uptime: number;
  timestamp: number;
  database: "connected" | "degraded" | "error" | "unknown";
  cache: "connected" | "degraded" | "error" | "unknown";
  status: "ok" | "degraded" | "down";
  system: {
    nodeVersion: string;
    memoryUsage: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
      external: number;
    };
    cpuUsage: number;
    activeHandles: number;
    environment: string;
  };
  checks: {
    name: string;
    status: "pass" | "warn" | "fail";
    latencyMs: number;
    details?: string;
  }[];
}

export interface EndpointMonitor {
  id: string;
  name: string;
  url: string;
  category: "core_api" | "database" | "upstream_llm" | "auth" | "storage";
  provider?: "OpenAI" | "Anthropic" | "Google Gemini" | "Groq" | "Custom";
  intervalSeconds: number;
  currentStatus: ServiceStatus;
  lastLatencyMs: number;
  lastCheckedAt: number;
  uptime24h: number;
  uptime90d: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  history: {
    timestamp: number;
    latencyMs: number;
    status: ServiceStatus;
    statusCode: number;
  }[];
  consecutiveFailures: number;
}

export interface UserUsageLog {
  id: string;
  userId: string;
  userEmail: string;
  tier: "free" | "pro" | "enterprise";
  modelName: string;
  provider: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostGbp: number;
  estimatedCostUsd: number;
  latencyMs: number;
  cacheHit: boolean;
  status: "success" | "throttled_429" | "failed_5xx";
  createdAt: number;
  ipAddress?: string;
  requestId?: string;
}

export interface UserSpendSummary {
  userId: string;
  userEmail: string;
  tier: "free" | "pro" | "enterprise";
  hourlySpendGbp: number;
  hourlyLimitGbp: number;
  isThrottled: boolean;
  spendPercent: number;
  todaySpendGbp: number;
  totalCallsToday: number;
  totalTokensToday: number;
  lastActiveAt: number;
}

export interface ErrorEvent {
  id: string;
  title: string;
  message: string;
  level: "fatal" | "error" | "warning" | "info";
  culprit: string;
  stackTrace?: string;
  occurrences: number;
  firstSeen: number;
  lastSeen: number;
  status: "unresolved" | "resolved" | "ignored";
  assignedTo?: string;
  tags: {
    provider?: string;
    model?: string;
    userId?: string;
    endpoint?: string;
    statusCode?: number;
    env?: string;
    release?: string;
  };
  breadcrumbs: {
    timestamp: number;
    category: string;
    message: string;
    level?: string;
  }[];
}

export interface AlertWebhook {
  id: string;
  name: string;
  channel: "discord" | "slack" | "telegram" | "betterstack" | "custom";
  url: string;
  enabled: boolean;
  events: ("system_outage" | "llm_spend_limit" | "api_5xx_spike" | "latency_spike" | "ci_cd_failure")[];
  lastTriggeredAt?: number;
  successCount: number;
  failureCount: number;
}

export interface AlertRule {
  id: string;
  name: string;
  condition: string;
  severity: "critical" | "warning" | "info";
  targetWebhookIds: string[];
  enabled: boolean;
  lastFiredAt?: number;
}

export interface CiCdRun {
  id: string;
  workflowName: string;
  branch: string;
  commitHash: string;
  commitMessage: string;
  author: string;
  status: "success" | "failure" | "in_progress" | "queued";
  startedAt: number;
  durationSeconds: number;
  stages: {
    name: string;
    status: "passed" | "failed" | "running" | "skipped";
    durationMs: number;
    logs?: string[];
  }[];
  deployTarget?: "Vercel Production" | "Fly.io API Cluster" | "AWS ECS" | "Cloud Run";
  deployUrl?: string;
}

export interface SystemIncident {
  id: string;
  title: string;
  severity: "critical" | "major" | "minor";
  status: "investigating" | "identified" | "monitoring" | "resolved";
  startedAt: number;
  resolvedAt?: number;
  affectedServices: string[];
  summary: string;
  updates: {
    timestamp: number;
    status: string;
    message: string;
    author: string;
  }[];
}

export interface RealPingResult {
  url: string;
  statusCode: number;
  statusText: string;
  latencyMs: number;
  timestamp: number;
  isOk: boolean;
  contentType?: string;
  serverHeader?: string;
  contentLength?: string;
  dnsLookupMs?: number;
  bodyPreview?: string;
  error?: string;
}

export interface SloAlertRule {
  id: string;
  name: string;
  targetMonitorId?: string; // or 'all'
  metric: "latency_p95" | "status_code_5xx" | "uptime_sla" | "llm_hourly_burn" | "consecutive_failures";
  operator: ">" | "<" | ">=" | "<=" | "==";
  thresholdValue: number;
  unit: "ms" | "%" | "count" | "GBP/hr";
  severity: "critical" | "warning" | "info";
  targetWebhookId: string;
  enabled: boolean;
  createdLocally: boolean;
  lastEvaluatedAt?: number;
  lastTriggeredAt?: number;
}

export interface ApiKeySecret {
  id: string;
  name: string;
  service: "OpenAI" | "Anthropic" | "Google Gemini" | "BetterStack" | "Sentry DSN" | "PostgreSQL" | "Redis" | "Custom API";
  envVarName: string;
  maskedValue: string;
  fullValue?: string;
  environment: "production" | "staging" | "development";
  createdAt: number;
  expiresAt: number; // timestamp
  lastRotatedAt: number;
  status: "active" | "expiring_soon" | "expired";
  autoRotate: boolean;
}

export interface LogStreamEvent {
  id: string;
  timestamp: number;
  type: "ping" | "llm_call" | "alert" | "error" | "worker";
  source: string;
  message: string;
  latencyMs?: number;
  statusCode?: number;
  level: "success" | "warn" | "error" | "info";
  details?: Record<string, any>;
}

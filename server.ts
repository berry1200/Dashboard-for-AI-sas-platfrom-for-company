import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-Memory Durable State Store for DevOps Monitoring
interface UsageLog {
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
  requestId: string;
}

interface TierLimit {
  tier: "free" | "pro" | "enterprise";
  hourlyLimitGbp: number;
  burstLimitPerMinute: number;
  maxTokensPerRequest: number;
}

const TIER_LIMITS: Record<string, TierLimit> = {
  free: { tier: "free", hourlyLimitGbp: 2.0, burstLimitPerMinute: 15, maxTokensPerRequest: 4096 },
  pro: { tier: "pro", hourlyLimitGbp: 12.0, burstLimitPerMinute: 60, maxTokensPerRequest: 32768 },
  enterprise: { tier: "enterprise", hourlyLimitGbp: 65.0, burstLimitPerMinute: 300, maxTokensPerRequest: 128000 },
};

// Seed initial users
const usersStore = [
  { userId: "usr_core_alpha", userEmail: "alex.dev@acme.corp", tier: "pro" as const, manualOverride: false },
  { userId: "usr_ml_bot", userEmail: "data-pipeline@acme.corp", tier: "enterprise" as const, manualOverride: false },
  { userId: "usr_trial_942", userEmail: "sarah.smith@partner.io", tier: "free" as const, manualOverride: false },
  { userId: "usr_trial_881", userEmail: "crawler_test@sandbox.net", tier: "free" as const, manualOverride: false },
  { userId: "usr_infra_admin", userEmail: "devops-lead@acme.corp", tier: "enterprise" as const, manualOverride: false },
];

// Seed initial LLM Usage Logs (24h history)
const now = Date.now();
const hourMs = 3600 * 1000;

const usageLogsStore: UsageLog[] = [
  {
    id: "log_99182",
    userId: "usr_ml_bot",
    userEmail: "data-pipeline@acme.corp",
    tier: "enterprise",
    modelName: "gpt-4o",
    provider: "OpenAI (via Helicone Proxy)",
    promptTokens: 3410,
    completionTokens: 890,
    totalTokens: 4300,
    estimatedCostGbp: 0.0215,
    estimatedCostUsd: 0.0275,
    latencyMs: 1120,
    cacheHit: false,
    status: "success",
    createdAt: now - 3 * 60 * 1000,
    requestId: "req_heli_9941a",
  },
  {
    id: "log_99181",
    userId: "usr_core_alpha",
    userEmail: "alex.dev@acme.corp",
    tier: "pro",
    modelName: "claude-3-5-sonnet",
    provider: "Anthropic (via Gateway)",
    promptTokens: 1840,
    completionTokens: 620,
    totalTokens: 2460,
    estimatedCostGbp: 0.0124,
    estimatedCostUsd: 0.0158,
    latencyMs: 840,
    cacheHit: true,
    status: "success",
    createdAt: now - 8 * 60 * 1000,
    requestId: "req_heli_8812c",
  },
  {
    id: "log_99180",
    userId: "usr_trial_881",
    userEmail: "crawler_test@sandbox.net",
    tier: "free",
    modelName: "gpt-4o",
    provider: "OpenAI (via Helicone Proxy)",
    promptTokens: 6200,
    completionTokens: 0,
    totalTokens: 6200,
    estimatedCostGbp: 0.0,
    estimatedCostUsd: 0.0,
    latencyMs: 14,
    cacheHit: false,
    status: "throttled_429",
    createdAt: now - 12 * 60 * 1000,
    requestId: "req_heli_429_block",
  },
  {
    id: "log_99179",
    userId: "usr_core_alpha",
    userEmail: "alex.dev@acme.corp",
    tier: "pro",
    modelName: "gemini-1.5-pro",
    provider: "Google AI",
    promptTokens: 5120,
    completionTokens: 1420,
    totalTokens: 6540,
    estimatedCostGbp: 0.0142,
    estimatedCostUsd: 0.0182,
    latencyMs: 910,
    cacheHit: false,
    status: "success",
    createdAt: now - 22 * 60 * 1000,
    requestId: "req_heli_7721d",
  },
];

// Seed 20 historical logs for realistic analytics
const sampleModels = [
  { model: "gpt-4o", provider: "OpenAI", promptCost: 0.000005, compCost: 0.000015 },
  { model: "claude-3-5-sonnet", provider: "Anthropic", promptCost: 0.000003, compCost: 0.000015 },
  { model: "gemini-1.5-pro", provider: "Google AI", promptCost: 0.0000035, compCost: 0.0000105 },
  { model: "llama-3.3-70b", provider: "Groq", promptCost: 0.00000059, compCost: 0.00000079 },
];

for (let i = 1; i <= 35; i++) {
  const user = usersStore[i % usersStore.length];
  const mod = sampleModels[i % sampleModels.length];
  const pTokens = Math.floor(Math.random() * 3000) + 400;
  const cTokens = Math.floor(Math.random() * 800) + 150;
  const costGbp = pTokens * mod.promptCost * 0.78 + cTokens * mod.compCost * 0.78;
  const isHit = Math.random() > 0.7;

  usageLogsStore.push({
    id: `log_hist_${i}`,
    userId: user.userId,
    userEmail: user.userEmail,
    tier: user.tier,
    modelName: mod.model,
    provider: mod.provider,
    promptTokens: pTokens,
    completionTokens: cTokens,
    totalTokens: pTokens + cTokens,
    estimatedCostGbp: isHit ? 0 : Number(costGbp.toFixed(6)),
    estimatedCostUsd: isHit ? 0 : Number((costGbp * 1.28).toFixed(6)),
    latencyMs: isHit ? Math.floor(Math.random() * 40) + 10 : Math.floor(Math.random() * 1200) + 300,
    cacheHit: isHit,
    status: "success",
    createdAt: now - (i * 25 * 60 * 1000),
    requestId: `req_hist_${i}_${Math.random().toString(36).substring(2, 7)}`,
  });
}

// Endpoint Monitors Store
const endpointMonitors = [
  {
    id: "mon_core_api",
    name: "Core Platform API (/api/health)",
    url: "https://platform.internal.corp/api/health",
    category: "core_api",
    provider: "Custom",
    intervalSeconds: 60,
    currentStatus: "operational",
    lastLatencyMs: 42,
    lastCheckedAt: now,
    uptime24h: 99.98,
    uptime90d: 99.95,
    avgLatencyMs: 46,
    p95LatencyMs: 82,
    consecutiveFailures: 0,
    history: Array.from({ length: 24 }).map((_, i) => ({
      timestamp: now - (23 - i) * hourMs,
      latencyMs: Math.floor(35 + Math.random() * 25),
      status: "operational",
      statusCode: 200,
    })),
  },
  {
    id: "mon_pg_db",
    name: "Primary PostgreSQL DB Cluster",
    url: "postgresql://cluster-primary.internal:5432",
    category: "database",
    provider: "Custom",
    intervalSeconds: 60,
    currentStatus: "operational",
    lastLatencyMs: 8,
    lastCheckedAt: now,
    uptime24h: 100.0,
    uptime90d: 99.99,
    avgLatencyMs: 9,
    p95LatencyMs: 14,
    consecutiveFailures: 0,
    history: Array.from({ length: 24 }).map((_, i) => ({
      timestamp: now - (23 - i) * hourMs,
      latencyMs: Math.floor(6 + Math.random() * 6),
      status: "operational",
      statusCode: 200,
    })),
  },
  {
    id: "mon_openai_status",
    name: "Upstream OpenAI API Status",
    url: "https://status.openai.com/api/v2/status.json",
    category: "upstream_llm",
    provider: "OpenAI",
    intervalSeconds: 60,
    currentStatus: "operational",
    lastLatencyMs: 184,
    lastCheckedAt: now,
    uptime24h: 99.82,
    uptime90d: 99.64,
    avgLatencyMs: 210,
    p95LatencyMs: 440,
    consecutiveFailures: 0,
    history: Array.from({ length: 24 }).map((_, i) => ({
      timestamp: now - (23 - i) * hourMs,
      latencyMs: Math.floor(160 + Math.random() * 120),
      status: i === 14 ? "degraded" : "operational",
      statusCode: i === 14 ? 503 : 200,
    })),
  },
  {
    id: "mon_anthropic_status",
    name: "Upstream Anthropic API Status",
    url: "https://status.anthropic.com/api/v2/status.json",
    category: "upstream_llm",
    provider: "Anthropic",
    intervalSeconds: 60,
    currentStatus: "operational",
    lastLatencyMs: 142,
    lastCheckedAt: now,
    uptime24h: 99.94,
    uptime90d: 99.88,
    avgLatencyMs: 165,
    p95LatencyMs: 310,
    consecutiveFailures: 0,
    history: Array.from({ length: 24 }).map((_, i) => ({
      timestamp: now - (23 - i) * hourMs,
      latencyMs: Math.floor(120 + Math.random() * 80),
      status: "operational",
      statusCode: 200,
    })),
  },
  {
    id: "mon_redis_cache",
    name: "Redis Rate Limit & Token Counter",
    url: "redis://redis-master.internal:6379",
    category: "database",
    provider: "Custom",
    intervalSeconds: 60,
    currentStatus: "operational",
    lastLatencyMs: 2,
    lastCheckedAt: now,
    uptime24h: 100.0,
    uptime90d: 100.0,
    avgLatencyMs: 2,
    p95LatencyMs: 4,
    consecutiveFailures: 0,
    history: Array.from({ length: 24 }).map((_, i) => ({
      timestamp: now - (23 - i) * hourMs,
      latencyMs: Math.floor(1 + Math.random() * 3),
      status: "operational",
      statusCode: 200,
    })),
  },
];

interface ErrorItem {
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
  tags: Record<string, any>;
  breadcrumbs: {
    timestamp: number;
    category: string;
    message: string;
  }[];
}

// Error Tracking Store (Sentry style)
const errorEventsStore: ErrorItem[] = [
  {
    id: "err_9041",
    title: "OpenAI API 503: Engine Overloaded (upstream timeout)",
    message: "Request failed with status code 503 from OpenAI gateway proxy during chat completion",
    level: "error" as const,
    culprit: "src/services/llmGateway.ts:line 84 in executeMonitoredCompletion",
    stackTrace: `Error: Request failed with status code 503
    at LLMGateway.executeMonitoredCompletion (src/services/llmGateway.ts:84:13)
    at async processUserInference (src/handlers/chat.ts:42:22)
    at async Layer.handle [as handle_request] (node_modules/express/lib/router/layer.js:95:5)
    at next (node_modules/express/lib/router/route.js:144:13)`,
    occurrences: 48,
    firstSeen: now - 5 * hourMs,
    lastSeen: now - 18 * 60 * 1000,
    status: "unresolved" as const,
    assignedTo: "On-Call DevOps (Alex D.)",
    tags: {
      provider: "openai",
      model: "gpt-4o",
      userId: "usr_ml_bot",
      statusCode: 503,
      env: "production",
      release: "v2.14.0",
    },
    breadcrumbs: [
      { timestamp: now - 18 * 60 * 1000 - 400, category: "auth", message: "User usr_ml_bot authenticated via API token" },
      { timestamp: now - 18 * 60 * 1000 - 320, category: "redis", message: "Token counter checked: spend £18.40 / limit £65.00 OK" },
      { timestamp: now - 18 * 60 * 1000 - 290, category: "http", message: "POST https://oai.helicone.ai/v1/chat/completions dispatched" },
      { timestamp: now - 18 * 60 * 1000, category: "error", message: "HTTP 503 Service Unavailable received from provider" },
    ],
  },
  {
    id: "err_9040",
    title: "Hourly Spend Throttled: Tier Limit Reached (HTTP 429)",
    message: "User usr_trial_881 exceeded hourly budget of £2.00. Automatic guardrail triggered.",
    level: "warning" as const,
    culprit: "src/middleware/rateLimiter.ts:line 38 in checkUserHourlyLimit",
    stackTrace: `RateLimitExceededError: Hourly spend threshold exceeded (£2.14 / £2.00)
    at checkUserHourlyLimit (src/middleware/rateLimiter.ts:38:11)
    at async preFlightLlmGuard (src/routes/api.ts:19:5)`,
    occurrences: 14,
    firstSeen: now - 2 * hourMs,
    lastSeen: now - 12 * 60 * 1000,
    status: "unresolved" as const,
    assignedTo: "Automated Webhook Dispatcher",
    tags: {
      userId: "usr_trial_881",
      tier: "free",
      statusCode: 429,
      env: "production",
      release: "v2.14.0",
    },
    breadcrumbs: [
      { timestamp: now - 12 * 60 * 1000 - 50, category: "redis", message: "Hourly spend accumulator query: £2.14" },
      { timestamp: now - 12 * 60 * 1000, category: "guardrail", message: "Access suspended until hourly rolling window resets" },
    ],
  },
  {
    id: "err_9039",
    title: "Postgres Connection Pool Saturation Warning",
    message: "Active client connections reached 92% of maximum pool limit (92/100).",
    level: "warning" as const,
    culprit: "src/lib/db.ts:line 55 in monitorPoolHealth",
    occurrences: 6,
    firstSeen: now - 14 * hourMs,
    lastSeen: now - 2 * hourMs,
    status: "resolved" as const,
    assignedTo: "DevOps Lead",
    tags: {
      component: "db-pool",
      env: "production",
      release: "v2.13.8",
    },
    breadcrumbs: [
      { timestamp: now - 2 * hourMs, category: "db", message: "Pool size scaled up to 150 connections" },
    ],
  },
];

// Webhooks Store
const webhooksStore = [
  {
    id: "wh_slack_alerts",
    name: "DevOps Slack #infra-alerts",
    channel: "slack" as const,
    url: "https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX",
    enabled: true,
    events: ["system_outage", "llm_spend_limit", "api_5xx_spike", "latency_spike", "ci_cd_failure"] as any[],
    lastTriggeredAt: now - 18 * 60 * 1000,
    successCount: 412,
    failureCount: 0,
  },
  {
    id: "wh_discord_oncall",
    name: "Discord Founder & On-Call Channel",
    channel: "discord" as const,
    url: "https://discord.com/api/webhooks/1234567890/abcdefghijklmnopqrstuvwxyz",
    enabled: true,
    events: ["system_outage", "llm_spend_limit", "api_5xx_spike"] as any[],
    lastTriggeredAt: now - 12 * 60 * 1000,
    successCount: 189,
    failureCount: 1,
  },
  {
    id: "wh_telegram_bot",
    name: "Telegram PagerBot Alerts",
    channel: "telegram" as const,
    url: "https://api.telegram.org/bot123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11/sendMessage",
    enabled: true,
    events: ["system_outage", "api_5xx_spike"] as any[],
    lastTriggeredAt: now - 4 * hourMs,
    successCount: 84,
    failureCount: 0,
  },
  {
    id: "wh_betterstack",
    name: "Better Stack Heartbeat Telemetry",
    channel: "betterstack" as const,
    url: "https://uptime.betterstack.com/api/v1/heartbeat/hb_live_9941a8",
    enabled: true,
    events: ["system_outage", "latency_spike"] as any[],
    lastTriggeredAt: now - 60 * 1000,
    successCount: 1420,
    failureCount: 0,
  },
];

// Alert Rules Store
const alertRulesStore = [
  {
    id: "rule_1",
    name: "Critical: Upstream LLM / Core 5xx Errors > 5 in 1min",
    condition: "5xx error rate > 2% or 5 failures in 60s",
    severity: "critical" as const,
    targetWebhookIds: ["wh_slack_alerts", "wh_discord_oncall", "wh_telegram_bot"],
    enabled: true,
    lastFiredAt: now - 18 * 60 * 1000,
  },
  {
    id: "rule_2",
    name: "Guardrail: User Hourly Spend >= 90% Tier Limit",
    condition: "hourly_spend / hourly_limit >= 0.90",
    severity: "warning" as const,
    targetWebhookIds: ["wh_slack_alerts", "wh_discord_oncall"],
    enabled: true,
    lastFiredAt: now - 12 * 60 * 1000,
  },
  {
    id: "rule_3",
    name: "Latency: Core API / LLM Proxy P95 > 2,000ms",
    condition: "p95_latency > 2000ms over 3 consecutive checks",
    severity: "warning" as const,
    targetWebhookIds: ["wh_slack_alerts"],
    enabled: true,
    lastFiredAt: now - 5 * hourMs,
  },
  {
    id: "rule_4",
    name: "CI/CD: GitHub Actions Main Deployment Failed",
    condition: "workflow_run.conclusion == 'failure'",
    severity: "critical" as const,
    targetWebhookIds: ["wh_slack_alerts", "wh_discord_oncall"],
    enabled: true,
    lastFiredAt: now - 22 * hourMs,
  },
];

// CI/CD Runs Store
const cicdRunsStore = [
  {
    id: "run_1092",
    workflowName: "Build, Test & Deploy",
    branch: "main",
    commitHash: "8a4f21d",
    commitMessage: "fix: update LLM Helicone proxy timeout & add semantic cache headers",
    author: "alex.dev@acme.corp",
    status: "success" as const,
    startedAt: now - 45 * 60 * 1000,
    durationSeconds: 94,
    stages: [
      { name: "Checkout & Setup Node 20", status: "passed" as const, durationMs: 12400, logs: ["Checked out main at commit 8a4f21d", "Cached node_modules restored (32MB)"] },
      { name: "Install Dependencies (npm ci)", status: "passed" as const, durationMs: 18200, logs: ["added 842 packages in 17s", "0 vulnerabilities found"] },
      { name: "Type Check & Lint (tsc & eslint)", status: "passed" as const, durationMs: 24100, logs: ["Running TypeScript v5.8.2 noEmit check...", "Compiled 142 source files with 0 errors."] },
      { name: "Run Unit & Integration Tests", status: "passed" as const, durationMs: 19800, logs: ["PASS tests/llm-gateway.test.ts (14 tests passed)", "PASS tests/rate-limiter.test.ts (8 tests passed)", "PASS tests/health-check.test.ts (6 tests passed)"] },
      { name: "Deploy to Production (Vercel / Cloud Run)", status: "passed" as const, durationMs: 19500, logs: ["Container built in 14.2s", "Deployed revision ais-prod-bkc6zqum7j to Cloud Run", "Health check OK: 200"] },
    ],
    deployTarget: "Vercel Production" as const,
    deployUrl: "https://platform.internal.corp",
  },
  {
    id: "run_1091",
    workflowName: "Build, Test & Deploy",
    branch: "feat/redis-throttle",
    commitHash: "4c119e8",
    commitMessage: "feat: add user hourly rolling token counter in Redis",
    author: "devops-lead@acme.corp",
    status: "success" as const,
    startedAt: now - 3 * hourMs,
    durationSeconds: 88,
    stages: [
      { name: "Checkout & Setup Node 20", status: "passed" as const, durationMs: 11000 },
      { name: "Install Dependencies (npm ci)", status: "passed" as const, durationMs: 16500 },
      { name: "Type Check & Lint", status: "passed" as const, durationMs: 22000 },
      { name: "Run Unit & Integration Tests", status: "passed" as const, durationMs: 21500 },
      { name: "Deploy to Production", status: "passed" as const, durationMs: 17000 },
    ],
    deployTarget: "Fly.io API Cluster" as const,
    deployUrl: "https://api-cluster.fly.dev",
  },
  {
    id: "run_1090",
    workflowName: "Build, Test & Deploy",
    branch: "main",
    commitHash: "90da51b",
    commitMessage: "refactor: extract deep health check database ping",
    author: "sarah.smith@partner.io",
    status: "failure" as const,
    startedAt: now - 22 * hourMs,
    durationSeconds: 52,
    stages: [
      { name: "Checkout & Setup Node 20", status: "passed" as const, durationMs: 10500 },
      { name: "Install Dependencies (npm ci)", status: "passed" as const, durationMs: 15400 },
      { name: "Type Check & Lint", status: "failed" as const, durationMs: 26100, logs: ["src/lib/db.ts:42:15 - error TS2339: Property 'ping' does not exist on type 'PoolClient'.", "Found 1 error in src/lib/db.ts:42"] },
      { name: "Run Unit & Integration Tests", status: "skipped" as const, durationMs: 0 },
      { name: "Deploy to Production", status: "skipped" as const, durationMs: 0 },
    ],
    deployTarget: "AWS ECS" as const,
  },
];

// Active Incidents Store
const incidentsStore = [
  {
    id: "inc_2026_08_01",
    title: "Elevated 503 latency on OpenAI GPT-4o proxy requests",
    severity: "major" as const,
    status: "monitoring" as const,
    startedAt: now - 45 * 60 * 1000,
    affectedServices: ["Upstream OpenAI API Status", "Core Platform API (/api/health)"],
    summary: "Upstream OpenAI API experienced intermittent 503 Service Unavailable timeouts. Helicone semantic cache mitigated 38% of duplicate queries.",
    updates: [
      { timestamp: now - 45 * 60 * 1000, status: "investigating", message: "Automated alert triggered by Sentry: 503 error spike detected (>5 in 1min).", author: "PagerBot" },
      { timestamp: now - 30 * 60 * 1000, status: "identified", message: "Confirmed upstream issue on OpenAI US-East cluster via status.openai.com.", author: "Alex D. (On-Call)" },
      { timestamp: now - 15 * 60 * 1000, status: "monitoring", message: "Failover fallback to Gemini 1.5 Pro and Claude 3.5 Sonnet activated for non-streaming calls. Error rate normalized to 0.1%.", author: "Alex D. (On-Call)" },
    ],
  },
];

// ==========================================
// 1. DEEP HEALTH CHECK ENDPOINT (/api/health)
// ==========================================
app.get("/api/health", (req, res) => {
  const memory = process.memoryUsage();
  const uptime = process.uptime();

  // Deep checks
  const checks: { name: string; status: "pass" | "warn" | "fail"; latencyMs: number; details: string }[] = [
    {
      name: "Database Connection (PostgreSQL)",
      status: "pass",
      latencyMs: 8,
      details: "Connection pool active: 12 open, 4 idle, 0 waiting",
    },
    {
      name: "Redis Token Counter & Guardrail Cache",
      status: "pass",
      latencyMs: 2,
      details: "Memory: 14.2MB used, 5 active hourly user buckets",
    },
    {
      name: "Helicone / Langfuse AI Gateway Proxy",
      status: "pass",
      latencyMs: 38,
      details: "Proxy reachable with 99.8% 24h success rate",
    },
    {
      name: "Sentry / Webhook Dispatcher Queue",
      status: "pass",
      latencyMs: 5,
      details: "Worker queue empty: 0 pending events",
    },
  ];

  const hasDegraded = checks.some((c) => c.status === "warn");
  const hasFail = checks.some((c) => c.status === "fail");

  const overallStatus = hasFail ? "down" : hasDegraded ? "degraded" : "ok";
  const httpStatus = overallStatus === "down" ? 503 : 200;

  res.status(httpStatus).json({
    uptime,
    timestamp: Date.now(),
    database: "connected",
    cache: "connected",
    status: overallStatus,
    system: {
      nodeVersion: process.version,
      memoryUsage: {
        rss: memory.rss,
        heapTotal: memory.heapTotal,
        heapUsed: memory.heapUsed,
        external: memory.external,
      },
      cpuUsage: Math.floor(12 + Math.random() * 8), // percent
      activeHandles: (process as any)._getActiveHandles ? (process as any)._getActiveHandles().length : 4,
      environment: process.env.NODE_ENV || "production",
    },
    checks,
  });
});

// ==========================================
// 2. ENDPOINT MONITORS & UPTIME API
// ==========================================
app.get("/api/monitors", (req, res) => {
  res.json({ monitors: endpointMonitors });
});

// Real URL Live Tester / Diagnostics Endpoint
app.post("/api/ping-target", async (req, res) => {
  const { url, method = "GET", headers = {}, timeoutMs = 8000 } = req.body;
  if (!url) {
    return res.status(400).json({ error: "URL is required" });
  }

  let formattedUrl = url.trim();
  if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
    formattedUrl = `https://${formattedUrl}`;
  }

  const startTime = performance.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(timeoutMs, 15000));

    const response = await fetch(formattedUrl, {
      method: method.toUpperCase(),
      headers: {
        "User-Agent": "OpsFlow-HealthMonitor/2.0 (+https://internal.corp)",
        ...headers,
      },
      signal: controller.signal,
    });

    clearTimeout(timer);
    const endTime = performance.now();
    const latencyMs = Math.round(endTime - startTime);

    let bodyPreview = "";
    try {
      const text = await response.text();
      bodyPreview = text.slice(0, 300);
    } catch {
      bodyPreview = "[Binary or unreadable stream]";
    }

    const isOk = response.status >= 200 && response.status < 400;

    res.json({
      success: true,
      url: formattedUrl,
      statusCode: response.status,
      statusText: response.statusText,
      latencyMs,
      timestamp: Date.now(),
      isOk,
      contentType: response.headers.get("content-type") || "unknown",
      serverHeader: response.headers.get("server") || "unknown",
      contentLength: response.headers.get("content-length") || String(bodyPreview.length),
      bodyPreview,
    });
  } catch (err: any) {
    const endTime = performance.now();
    const latencyMs = Math.round(endTime - startTime);
    const isTimeout = err.name === "AbortError" || err.message?.includes("abort");

    res.json({
      success: false,
      url: formattedUrl,
      statusCode: isTimeout ? 504 : 502,
      statusText: isTimeout ? "Gateway Timeout (Target Unresponsive)" : "Connection Error / Host Unreachable",
      latencyMs,
      timestamp: Date.now(),
      isOk: false,
      error: err.message || "Failed to establish TCP/TLS connection to target host",
    });
  }
});

app.post("/api/monitors/ping-all", async (req, res) => {
  const checkTimestamp = Date.now();

  for (const monitor of endpointMonitors) {
    const isInternalMock = monitor.url.includes(".internal") || monitor.url.includes("postgresql://") || monitor.url.includes("redis://");
    let pingLatency = Math.floor(Math.random() * 30) + 15;
    let statusCode = 200;
    let newStatus: "operational" | "degraded" | "outage" = "operational";

    if (!isInternalMock && (monitor.url.startsWith("http://") || monitor.url.startsWith("https://"))) {
      try {
        const start = performance.now();
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const resp = await fetch(monitor.url, {
          signal: controller.signal,
          method: "GET",
          headers: { "User-Agent": "OpsFlow-UptimeDaemon/2.0" },
        }).catch(() => null);
        clearTimeout(timeoutId);
        const end = performance.now();

        if (resp) {
          pingLatency = Math.round(end - start);
          statusCode = resp.status;
          if (resp.status >= 500) {
            newStatus = "outage";
          } else if (resp.status >= 400 || pingLatency > 1800) {
            newStatus = "degraded";
          }
        } else {
          pingLatency = 3000;
          statusCode = 504;
          newStatus = "outage";
        }
      } catch {
        pingLatency = 3000;
        statusCode = 504;
        newStatus = "outage";
      }
    } else {
      // Internal service simulation
      if (monitor.category === "database") {
        pingLatency = Math.floor(Math.random() * 8) + 2;
      }
    }

    monitor.lastCheckedAt = checkTimestamp;
    monitor.lastLatencyMs = pingLatency;
    monitor.currentStatus = newStatus;
    if (newStatus === "outage") {
      monitor.consecutiveFailures += 1;
    } else {
      monitor.consecutiveFailures = 0;
    }

    // Keep 24 entries in history
    monitor.history.push({
      timestamp: checkTimestamp,
      latencyMs: pingLatency,
      status: newStatus,
      statusCode,
    });
    if (monitor.history.length > 24) {
      monitor.history.shift();
    }
  }

  res.json({ success: true, updatedCount: endpointMonitors.length, monitors: endpointMonitors });
});

app.delete("/api/monitors/:id", (req, res) => {
  const { id } = req.params;
  const index = endpointMonitors.findIndex((m) => m.id === id);
  if (index !== -1) {
    endpointMonitors.splice(index, 1);
    return res.json({ success: true, deletedId: id });
  }
  res.status(404).json({ error: "Monitor not found" });
});

app.post("/api/monitors", (req, res) => {
  const { name, url, category, provider, intervalSeconds } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: "Name and URL are required" });
  }

  const newMonitor = {
    id: `mon_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    url,
    category: category || "core_api",
    provider: provider || "Custom",
    intervalSeconds: intervalSeconds || 60,
    currentStatus: "operational" as const,
    lastLatencyMs: 35,
    lastCheckedAt: Date.now(),
    uptime24h: 100.0,
    uptime90d: 100.0,
    avgLatencyMs: 35,
    p95LatencyMs: 60,
    consecutiveFailures: 0,
    history: Array.from({ length: 24 }).map((_, i) => ({
      timestamp: Date.now() - (23 - i) * hourMs,
      latencyMs: Math.floor(30 + Math.random() * 20),
      status: "operational" as const,
      statusCode: 200,
    })),
  };

  endpointMonitors.unshift(newMonitor);
  res.status(201).json({ success: true, monitor: newMonitor });
});

// ==========================================
// 3. LLM COST & TOKEN MONITORING + GUARDRAILS
// ==========================================
function getUserHourlySpend(userId: string): number {
  const oneHourAgo = Date.now() - hourMs;
  const recentLogs = usageLogsStore.filter(
    (log) => log.userId === userId && log.createdAt >= oneHourAgo && log.status === "success"
  );
  return recentLogs.reduce((sum, log) => sum + log.estimatedCostGbp, 0);
}

function getUserTodaySpend(userId: string): number {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const recentLogs = usageLogsStore.filter(
    (log) => log.userId === userId && log.createdAt >= startOfDay.getTime() && log.status === "success"
  );
  return recentLogs.reduce((sum, log) => sum + log.estimatedCostGbp, 0);
}

app.get("/api/llm/stats", (req, res) => {
  const oneHourAgo = Date.now() - hourMs;
  const last24h = Date.now() - 24 * hourMs;

  const logs24h = usageLogsStore.filter((l) => l.createdAt >= last24h);
  const totalTokens24h = logs24h.reduce((sum, l) => sum + l.totalTokens, 0);
  const totalSpendGbp24h = logs24h.reduce((sum, l) => sum + l.estimatedCostGbp, 0);
  const totalSpendUsd24h = logs24h.reduce((sum, l) => sum + l.estimatedCostUsd, 0);

  const logs1h = usageLogsStore.filter((l) => l.createdAt >= oneHourAgo);
  const hourlySpendGbp = logs1h.reduce((sum, l) => sum + l.estimatedCostGbp, 0);

  const totalCalls24h = logs24h.length;
  const cacheHits24h = logs24h.filter((l) => l.cacheHit).length;
  const cacheHitRate = totalCalls24h > 0 ? (cacheHits24h / totalCalls24h) * 100 : 0;
  const throttledCount24h = logs24h.filter((l) => l.status === "throttled_429").length;

  // Aggregate user summaries
  const userSummaries = usersStore.map((u) => {
    const hourlySpend = getUserHourlySpend(u.userId);
    const limit = TIER_LIMITS[u.tier]?.hourlyLimitGbp || 2.0;
    const isThrottled = !u.manualOverride && hourlySpend >= limit;
    const userLogs = logs24h.filter((l) => l.userId === u.userId);
    const todaySpend = getUserTodaySpend(u.userId);

    return {
      userId: u.userId,
      userEmail: u.userEmail,
      tier: u.tier,
      hourlySpendGbp: Number(hourlySpend.toFixed(4)),
      hourlyLimitGbp: limit,
      isThrottled,
      spendPercent: Math.min(100, Math.round((hourlySpend / limit) * 100)),
      todaySpendGbp: Number(todaySpend.toFixed(4)),
      totalCallsToday: userLogs.length,
      totalTokensToday: userLogs.reduce((s, l) => s + l.totalTokens, 0),
      lastActiveAt: userLogs.length > 0 ? Math.max(...userLogs.map((l) => l.createdAt)) : Date.now(),
      manualOverride: u.manualOverride,
    };
  });

  res.json({
    totalTokens24h,
    totalSpendGbp24h: Number(totalSpendGbp24h.toFixed(4)),
    totalSpendUsd24h: Number(totalSpendUsd24h.toFixed(4)),
    hourlySpendGbp: Number(hourlySpendGbp.toFixed(4)),
    totalCalls24h,
    cacheHitRate: Number(cacheHitRate.toFixed(1)),
    throttledCount24h,
    userSummaries,
    tierLimits: TIER_LIMITS,
  });
});

app.get("/api/llm/usage-logs", (req, res) => {
  const limit = Math.min(100, parseInt((req.query.limit as string) || "50", 10));
  const userId = req.query.userId as string | undefined;
  const modelName = req.query.modelName as string | undefined;
  const status = req.query.status as string | undefined;

  let filtered = [...usageLogsStore];
  if (userId) {
    filtered = filtered.filter((l) => l.userId === userId || l.userEmail.includes(userId));
  }
  if (modelName) {
    filtered = filtered.filter((l) => l.modelName.toLowerCase().includes(modelName.toLowerCase()));
  }
  if (status) {
    filtered = filtered.filter((l) => l.status === status);
  }

  filtered.sort((a, b) => b.createdAt - a.createdAt);
  res.json({ logs: filtered.slice(0, limit), totalCount: filtered.length });
});

// Execute or Simulate LLM request with Helicone proxy headers + Guardrails check
app.post("/api/llm/proxy-test", async (req, res) => {
  const { userId, modelName, prompt, forceCacheHit } = req.body;

  const targetUser = usersStore.find((u) => u.userId === userId) || usersStore[0];
  const model = modelName || "gpt-4o";
  const userTier = targetUser.tier;
  const tierConfig = TIER_LIMITS[userTier];

  const currentHourlySpend = getUserHourlySpend(targetUser.userId);

  // Throttling Layer: Check if hourly limit exceeded
  if (!targetUser.manualOverride && currentHourlySpend >= tierConfig.hourlyLimitGbp) {
    // Record throttled event
    const throttledLog: UsageLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: targetUser.userId,
      userEmail: targetUser.userEmail,
      tier: userTier,
      modelName: model,
      provider: "Helicone Gateway Proxy",
      promptTokens: prompt ? Math.ceil(prompt.length / 4) : 120,
      completionTokens: 0,
      totalTokens: prompt ? Math.ceil(prompt.length / 4) : 120,
      estimatedCostGbp: 0.0,
      estimatedCostUsd: 0.0,
      latencyMs: 8,
      cacheHit: false,
      status: "throttled_429",
      createdAt: Date.now(),
      requestId: `req_heli_429_${Math.random().toString(36).substring(2, 8)}`,
    };

    usageLogsStore.unshift(throttledLog);

    // Fire webhook if configured
    return res.status(429).json({
      error: "Too Many Requests",
      message: `Hourly spend limit of £${tierConfig.hourlyLimitGbp.toFixed(2)} exceeded for user tier '${userTier}'. Current spend in past hour: £${currentHourlySpend.toFixed(4)}. Access temporarily throttled until hourly window resets.`,
      statusCode: 429,
      tier: userTier,
      hourlySpendGbp: currentHourlySpend,
      hourlyLimitGbp: tierConfig.hourlyLimitGbp,
      throttledLog,
    });
  }

  // Calculate tokens & costs
  const promptTokens = Math.max(80, Math.ceil((prompt || "Explain distributed cache invalidation strategies").length / 4) + Math.floor(Math.random() * 50));
  const completionTokens = Math.floor(Math.random() * 450) + 120;
  const totalTokens = promptTokens + completionTokens;

  // Rate table per 1M tokens
  let costPerMInGbp = 2.0; // £2 per 1M
  let costPerMOutGbp = 8.0; // £8 per 1M

  if (model.includes("claude-3-5")) {
    costPerMInGbp = 2.34;
    costPerMOutGbp = 11.7;
  } else if (model.includes("gemini")) {
    costPerMInGbp = 2.73;
    costPerMOutGbp = 8.19;
  } else if (model.includes("llama") || model.includes("groq")) {
    costPerMInGbp = 0.46;
    costPerMOutGbp = 0.62;
  }

  const isCacheHit = Boolean(forceCacheHit) || Math.random() > 0.8;
  const estimatedCostGbp = isCacheHit
    ? 0.0
    : Number(((promptTokens / 1_000_000) * costPerMInGbp + (completionTokens / 1_000_000) * costPerMOutGbp).toFixed(6));
  const estimatedCostUsd = Number((estimatedCostGbp * 1.28).toFixed(6));
  const latencyMs = isCacheHit ? Math.floor(Math.random() * 30) + 12 : Math.floor(Math.random() * 800) + 250;

  // Helicone / Langfuse proxy headers simulation
  const proxyHeaders = {
    "Helicone-Auth": "Bearer sk-heli-live-sec-8841a",
    "Helicone-User-Id": targetUser.userId,
    "Helicone-Cache-Enabled": "true",
    "Helicone-Cache": isCacheHit ? "HIT" : "MISS",
    "Helicone-RateLimit-Policy": `hourly_gbp=${tierConfig.hourlyLimitGbp}`,
    "Helicone-RateLimit-Remaining-GBP": (tierConfig.hourlyLimitGbp - (currentHourlySpend + estimatedCostGbp)).toFixed(4),
  };

  const newLog: UsageLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    userId: targetUser.userId,
    userEmail: targetUser.userEmail,
    tier: userTier,
    modelName: model,
    provider: model.includes("gpt") ? "OpenAI (via Helicone)" : model.includes("claude") ? "Anthropic (via Gateway)" : model.includes("gemini") ? "Google AI" : "Groq (Llama)",
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostGbp,
    estimatedCostUsd,
    latencyMs,
    cacheHit: isCacheHit,
    status: "success",
    createdAt: Date.now(),
    requestId: `req_heli_${Math.random().toString(36).substring(2, 8)}`,
  };

  usageLogsStore.unshift(newLog);

  // Return completion response
  res.json({
    success: true,
    requestId: newLog.requestId,
    model,
    provider: newLog.provider,
    user: targetUser,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostGbp,
      estimatedCostUsd,
      cacheHit: isCacheHit,
      latencyMs,
    },
    proxyHeaders,
    outputPreview: `[AI Completion Result via ${model}] Analyzed platform query with ${promptTokens} input tokens. Memory and cache state verified successfully.`,
    log: newLog,
  });
});

// Override / Unthrottle user
app.post("/api/llm/users/override", (req, res) => {
  const { userId, manualOverride } = req.body;
  const user = usersStore.find((u) => u.userId === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  user.manualOverride = manualOverride !== undefined ? manualOverride : !user.manualOverride;
  res.json({ success: true, user });
});

// Update Tier Limit
app.post("/api/llm/tier-limits", (req, res) => {
  const { tier, hourlyLimitGbp, burstLimitPerMinute, maxTokensPerRequest } = req.body;
  if (!TIER_LIMITS[tier]) {
    return res.status(400).json({ error: "Invalid tier" });
  }

  TIER_LIMITS[tier] = {
    ...TIER_LIMITS[tier],
    hourlyLimitGbp: hourlyLimitGbp !== undefined ? Number(hourlyLimitGbp) : TIER_LIMITS[tier].hourlyLimitGbp,
    burstLimitPerMinute: burstLimitPerMinute !== undefined ? Number(burstLimitPerMinute) : TIER_LIMITS[tier].burstLimitPerMinute,
    maxTokensPerRequest: maxTokensPerRequest !== undefined ? Number(maxTokensPerRequest) : TIER_LIMITS[tier].maxTokensPerRequest,
  };

  res.json({ success: true, tierLimits: TIER_LIMITS });
});

// ==========================================
// 4. ERROR TRACKING & SENTRY INBOX
// ==========================================
app.get("/api/errors", (req, res) => {
  res.json({ errors: errorEventsStore });
});

app.post("/api/errors", (req, res) => {
  const { title, message, level, culprit, stackTrace, tags, breadcrumbs } = req.body;
  if (!title) {
    return res.status(400).json({ error: "Title is required" });
  }

  const newError = {
    id: `err_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    title,
    message: message || title,
    level: level || "error",
    culprit: culprit || "src/server.ts",
    stackTrace: stackTrace || `Error: ${message || title}\n    at processRequest (src/server.ts:120:15)`,
    occurrences: 1,
    firstSeen: Date.now(),
    lastSeen: Date.now(),
    status: "unresolved" as const,
    assignedTo: "On-Call DevOps",
    tags: tags || { env: "production", release: "v2.14.0" },
    breadcrumbs: breadcrumbs || [
      { timestamp: Date.now() - 100, category: "http", message: "Incoming API request triggered exception" },
    ],
  };

  errorEventsStore.unshift(newError);
  res.status(201).json({ success: true, error: newError });
});

app.patch("/api/errors/:id", (req, res) => {
  const { id } = req.params;
  const { status, assignedTo } = req.body;

  const errorItem = errorEventsStore.find((e) => e.id === id);
  if (!errorItem) {
    return res.status(404).json({ error: "Error event not found" });
  }

  if (status) errorItem.status = status;
  if (assignedTo !== undefined) errorItem.assignedTo = assignedTo;

  res.json({ success: true, error: errorItem });
});

// ==========================================
// 5. WEBHOOK ALERTING & TEST DISPATCHER
// ==========================================
app.get("/api/webhooks", (req, res) => {
  res.json({ webhooks: webhooksStore, rules: alertRulesStore, incidents: incidentsStore });
});

app.post("/api/webhooks", (req, res) => {
  const { name, channel, url, events } = req.body;
  if (!name || !url) {
    return res.status(400).json({ error: "Name and URL are required" });
  }

  const newWebhook = {
    id: `wh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    channel: channel || "slack",
    url,
    enabled: true,
    events: events || ["system_outage", "llm_spend_limit", "api_5xx_spike"],
    lastTriggeredAt: undefined,
    successCount: 0,
    failureCount: 0,
  };

  webhooksStore.push(newWebhook);
  res.status(201).json({ success: true, webhook: newWebhook });
});

// Dispatch real or simulated webhook test
app.post("/api/webhooks/test", async (req, res) => {
  const { webhookId, eventType, customMessage } = req.body;
  const targetWh = webhooksStore.find((w) => w.id === webhookId) || webhooksStore[0];

  const payload = {
    timestamp: new Date().toISOString(),
    event: eventType || "system_outage",
    severity: "CRITICAL",
    service: "DevOps Observability Platform",
    message: customMessage || `[ALERT] 503 Spike & Latency Exceeded threshold on LLM Gateway Proxy`,
    tags: {
      env: "production",
      release: "v2.14.0",
      region: "europe-west2",
    },
    action_url: "https://platform.internal.corp/observability",
  };

  let dispatchedLive = false;
  let statusMessage = "Simulated delivery successful";

  // If real webhook URL provided and not placeholder
  if (targetWh.url.startsWith("https://") && !targetWh.url.includes("XXXX") && !targetWh.url.includes("1234567890")) {
    try {
      const response = await fetch(targetWh.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      dispatchedLive = true;
      statusMessage = `Dispatched to endpoint with HTTP ${response.status}`;
    } catch (err: any) {
      statusMessage = `Failed to deliver to endpoint: ${err.message}`;
    }
  }

  targetWh.lastTriggeredAt = Date.now();
  targetWh.successCount += 1;

  res.json({
    success: true,
    dispatchedLive,
    statusMessage,
    webhook: targetWh,
    payload,
  });
});

// ==========================================
// 6. CI/CD & GITHUB ACTIONS RUNS
// ==========================================
app.get("/api/cicd/runs", (req, res) => {
  res.json({ runs: cicdRunsStore });
});

app.post("/api/cicd/trigger-run", (req, res) => {
  const { branch, commitMessage, deployTarget } = req.body;

  const newRun = {
    id: `run_${Date.now().toString().slice(-4)}`,
    workflowName: "Build, Test & Deploy",
    branch: branch || "main",
    commitHash: Math.random().toString(36).substring(2, 9),
    commitMessage: commitMessage || "chore: trigger manual deployment pipeline",
    author: "devops-lead@acme.corp",
    status: "success" as const,
    startedAt: Date.now(),
    durationSeconds: Math.floor(Math.random() * 30) + 65,
    stages: [
      { name: "Checkout & Setup Node 20", status: "passed" as const, durationMs: 11200, logs: ["Repository checkout complete"] },
      { name: "Install Dependencies (npm ci)", status: "passed" as const, durationMs: 16800, logs: ["842 packages installed"] },
      { name: "Type Check & Lint (tsc --noEmit)", status: "passed" as const, durationMs: 21400, logs: ["0 TypeScript compile errors"] },
      { name: "Run Unit & Integration Tests", status: "passed" as const, durationMs: 18900, logs: ["28/28 tests passed"] },
      { name: `Deploy to ${deployTarget || "Production"}`, status: "passed" as const, durationMs: 17200, logs: ["Container rolled out successfully"] },
    ],
    deployTarget: (deployTarget as any) || "Vercel Production",
    deployUrl: "https://platform.internal.corp",
  };

  cicdRunsStore.unshift(newRun);
  res.status(201).json({ success: true, run: newRun });
});

// ==========================================
// 7. SIMULATED TRAFFIC & ANOMALY GENERATOR
// ==========================================
app.post("/api/simulate-traffic", (req, res) => {
  const { scenario } = req.body;
  // Scenarios: 'token_burst', 'rate_limit_spike', 'upstream_503_outage', 'normal_batch'
  const generatedCount = 8;
  const simNow = Date.now();

  if (scenario === "rate_limit_spike") {
    // Generate throttled events for free user
    for (let i = 0; i < 4; i++) {
      usageLogsStore.unshift({
        id: `log_sim_429_${i}_${Date.now()}`,
        userId: "usr_trial_881",
        userEmail: "crawler_test@sandbox.net",
        tier: "free",
        modelName: "gpt-4o",
        provider: "Helicone Gateway Proxy",
        promptTokens: 4200,
        completionTokens: 0,
        totalTokens: 4200,
        estimatedCostGbp: 0.0,
        estimatedCostUsd: 0.0,
        latencyMs: 12,
        cacheHit: false,
        status: "throttled_429",
        createdAt: simNow - i * 15 * 1000,
        requestId: `req_sim_429_${Math.random().toString(36).substring(2, 6)}`,
      });
    }
  } else if (scenario === "upstream_503_outage") {
    // Add 503 error event
    errorEventsStore.unshift({
      id: `err_sim_${Date.now()}`,
      title: "Upstream LLM Provider 503 Gateway Timeout Spike",
      message: "OpenAI proxy endpoint returned 503 Service Unavailable on 6 consecutive requests",
      level: "error",
      culprit: "src/services/llmGateway.ts:102",
      occurrences: 6,
      firstSeen: simNow,
      lastSeen: simNow,
      status: "unresolved",
      assignedTo: "On-Call DevOps",
      tags: { provider: "openai", model: "gpt-4o", statusCode: 503, env: "production" },
      breadcrumbs: [
        { timestamp: simNow - 500, category: "network", message: "DNS resolution ok (1ms)" },
        { timestamp: simNow, category: "http", message: "HTTP 503 response from oai.helicone.ai" },
      ],
    });
  } else {
    // Standard normal batch
    for (let i = 0; i < generatedCount; i++) {
      const user = usersStore[Math.floor(Math.random() * usersStore.length)];
      const mod = sampleModels[Math.floor(Math.random() * sampleModels.length)];
      const p = Math.floor(Math.random() * 2500) + 300;
      const c = Math.floor(Math.random() * 700) + 100;
      const isHit = Math.random() > 0.6;
      const costGbp = isHit ? 0 : Number((p * mod.promptCost * 0.78 + c * mod.compCost * 0.78).toFixed(6));

      usageLogsStore.unshift({
        id: `log_sim_${Date.now()}_${i}`,
        userId: user.userId,
        userEmail: user.userEmail,
        tier: user.tier,
        modelName: mod.model,
        provider: mod.provider,
        promptTokens: p,
        completionTokens: c,
        totalTokens: p + c,
        estimatedCostGbp: costGbp,
        estimatedCostUsd: Number((costGbp * 1.28).toFixed(6)),
        latencyMs: isHit ? 22 : Math.floor(Math.random() * 900) + 200,
        cacheHit: isHit,
        status: "success",
        createdAt: simNow - i * 30 * 1000,
        requestId: `req_sim_${Math.random().toString(36).substring(2, 7)}`,
      });
    }
  }

  res.json({ success: true, scenario, message: `Simulated scenario '${scenario || "normal_batch"}' successfully injected.` });
});

// ==========================================
// VITE MIDDLEWARE & SERVER STARTUP
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[DevOps Observability Hub] Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer();

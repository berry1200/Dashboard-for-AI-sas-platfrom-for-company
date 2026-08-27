import React, { useState } from "react";
import { Code, Copy, Check, X, FileText, Server, ShieldCheck, Database, GitBranch } from "lucide-react";

interface CodeSnippetsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CodeSnippetsModal: React.FC<CodeSnippetsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("helicone");

  if (!isOpen) return null;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const snippets: Record<
    string,
    { title: string; filename: string; language: string; icon: any; code: string }
  > = {
    helicone: {
      title: "1. Helicone / AI Gateway Client & Redis Guardrail",
      filename: "src/services/llmGateway.ts",
      language: "typescript",
      icon: Server,
      code: `import OpenAI from "openai";
import { Redis } from "ioredis";

const redis = new Redis(process.env.REDIS_URL!);

// 1. Monitored Client Routed Through Helicone Proxy
export function getMonitoredOpenAI(userId: string) {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: "https://oai.helicone.ai/v1", // Proxies call and logs tokens automatically
    defaultHeaders: {
      "Helicone-Auth": \`Bearer \${process.env.HELICONE_API_KEY}\`,
      "Helicone-User-Id": userId, // Associates spend to specific DB user
      "Helicone-Cache-Enabled": "true", // Free semantic caching for repeat queries
    },
  });
}

// 2. Real-Time Throttling Guardrail Middleware
export async function verifyUserHourlySpend(userId: string, hourlyLimitGbp: number) {
  const key = \`spend:hourly:\${userId}\`;
  const currentSpend = parseFloat((await redis.get(key)) || "0");

  if (currentSpend >= hourlyLimitGbp) {
    const err: any = new Error("Hourly spend threshold exceeded. Access temporarily throttled.");
    err.statusCode = 429;
    throw err;
  }
}`,
    },
    schema: {
      title: "2. Database Schema (PostgreSQL / Supabase)",
      filename: "migrations/001_create_user_usage_logs.sql",
      language: "sql",
      icon: Database,
      code: `-- Dedicated usage table for token tracking & cost auditing
CREATE TABLE user_usage_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    model_name VARCHAR(64) NOT NULL,
    prompt_tokens INT NOT NULL,
    completion_tokens INT NOT NULL,
    estimated_cost_gbp NUMERIC(10, 6) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for high-throughput hourly rolling window aggregation queries
CREATE INDEX idx_user_hourly_spend ON user_usage_logs (user_id, created_at);`,
    },
    sentry: {
      title: "3. Sentry Error Tracking & Webhook Routing",
      filename: "src/lib/observability.ts",
      language: "typescript",
      icon: ShieldCheck,
      code: `import * as Sentry from "@sentry/nextjs";

export async function captureProviderFailure(error: any, user: { id: string }, model: string) {
  // Capture exception to Sentry with high-granularity context tags
  Sentry.captureException(error, {
    tags: {
      provider: "openai",
      model: model || "gpt-4o",
      userId: user.id,
      environment: process.env.NODE_ENV,
    },
    extra: {
      status: error.status || 500,
      message: error.message,
    },
  });

  // If 5xx or provider outage, dispatch immediately to Discord/Slack webhook
  if (error.status >= 500) {
    await fetch(process.env.DEV_ALERT_WEBHOOK_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: \`🚨 **[HIGH SEVERITY ALERT]** Upstream Provider Failure (HTTP \${error.status})\`,
        embeds: [{
          title: "LLM Completion Crash",
          description: error.message,
          color: 15158332,
          fields: [
            { name: "Model", value: model, inline: true },
            { name: "User ID", value: user.id, inline: true }
          ]
        }]
      })
    });
  }

  throw new Error("AI engine temporarily unavailable. Please try again.");
}`,
    },
    github_actions: {
      title: "4. Automated CI/CD Pipeline (GitHub Actions)",
      filename: ".github/workflows/deploy.yml",
      language: "yaml",
      icon: GitBranch,
      code: `name: Build, Test & Lint

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Type Check & Lint
        run: |
          npm run lint
          npx tsc --noEmit

      - name: Run Unit / Integration Tests
        run: npm test --if-present
        env:
          OPENAI_API_KEY: \${{ secrets.TEST_OPENAI_API_KEY }}`,
    },
    health_endpoint: {
      title: "5. Deep Health Check Endpoint (/api/health)",
      filename: "src/pages/api/health.ts",
      language: "typescript",
      icon: Server,
      code: `import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { redis } from "@/lib/redis";

export async function GET() {
  const healthCheck = {
    uptime: process.uptime(),
    timestamp: Date.now(),
    database: "unknown",
    cache: "unknown",
    status: "ok",
  };

  try {
    // 1. Deep DB query check
    await db.query("SELECT 1");
    healthCheck.database = "connected";

    // 2. Redis Guardrail Cache Ping
    await redis.ping();
    healthCheck.cache = "connected";

    return NextResponse.json(healthCheck, { status: 200 });
  } catch (err: any) {
    healthCheck.database = "error";
    healthCheck.status = "degraded";
    return NextResponse.json(healthCheck, { status: 503 });
  }
}`,
    },
  };

  const activeSnippet = snippets[activeCategory] || snippets.helicone;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              DevOps Technical Specifications & Config Code
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {Object.entries(snippets).map(([key, item]) => (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                activeCategory === key
                  ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-xs"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              }`}
            >
              {item.title.split(". ")[1] || item.title}
            </button>
          ))}
        </div>

        {/* Code Content Area */}
        <div className="flex-1 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-300">
              {activeSnippet.filename}
            </span>
            <button
              onClick={() => copyToClipboard(activeSnippet.code, activeCategory)}
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 transition-colors"
            >
              {copiedKey === activeCategory ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-200 font-mono text-xs overflow-x-auto leading-relaxed border border-zinc-800">
            {activeSnippet.code}
          </pre>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};

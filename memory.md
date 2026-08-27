# OpsFlow | Architecture & Project Memory (`memory.md`)

This document captures the complete design decisions, data models, state flows, component inventory, and future extension points for the OpsFlow application.

---

## 1. Project Context & Purpose

OpsFlow is a unified single-pane-of-glass DevOps and Observability platform. It combines monitoring specifications from:
- **Better Stack / Uptime Kuma**: Uptime telemetry, response codes, heartbeat history, P95 metrics.
- **Helicone**: LLM Gateway token spend, cost breakdown, caching, hourly budget tiering, and rate limit unthrottling.
- **Sentry**: Exception tracking, stack traces, breadcrumb logs, contextual tags, and resolution states.
- **Alert Dispatcher**: Webhook routing across Slack, Discord, Telegram, and email.
- **GitHub Actions**: Real-time CI/CD deployment pipeline visualizers.

---

## 2. Tech Stack & Directory Structure

```
├── server.ts                    # Express backend serving APIs and Vite dev middleware
├── index.html                   # HTML entry point with metadata and fonts
├── package.json                 # Dependency definitions & scripts (tsx / esbuild)
├── vite.config.ts               # Vite configuration with Tailwind CSS plugin
├── metadata.json                # AI Studio application metadata
├── src/
│   ├── main.tsx                 # React DOM mount point with ThemeProvider wrapper
│   ├── App.tsx                  # Root dashboard controller, state management, modal router
│   ├── index.css                # Tailwind CSS imports and utility styling
│   ├── types.ts                 # TypeScript data contracts & interfaces
│   ├── lib/
│   │   ├── utils.ts             # Formatting helpers (currency, bytes, time, dates)
│   │   └── storage.ts           # LocalStore engine for browser persistence
│   ├── context/
│   │   └── ThemeContext.tsx     # Light / Dark / System theme management
│   └── components/
│       ├── Navbar.tsx                   # Main navigation header with action buttons
│       ├── HealthChecksTab.tsx          # Uptime dashboard & endpoint monitor inspector
│       ├── RealTargetTester.tsx         # Live HTTP probe executor for real URLs
│       ├── LlmGatewayTab.tsx            # Helicone token spend ledger & tier unthrottling
│       ├── ErrorTrackingTab.tsx         # Sentry-style error triage & breadcrumb viewer
│       ├── AlertsTab.tsx                # Multi-channel webhook configuration & testing
│       ├── CiCdTab.tsx                  # GitHub Actions pipeline workflow status
│       ├── LiveLogStream.tsx            # Real-time event ingestion ticker
│       ├── ReportsModal.tsx             # CSV exporter & printable PDF audit summary
│       ├── SecretsManagerModal.tsx      # API key tracker & zero-downtime rotation simulator
│       ├── SloAlertBuilderModal.tsx     # SLO/SLA threshold & error budget builder
│       ├── DevOpsSimModal.tsx           # Traffic generator & 429 rate limit simulator
│       ├── CodeSnippetsModal.tsx        # Implementation guides & integration code
│       └── AddMonitorModal.tsx          # New endpoint registration dialog
```

---

## 3. Key Data Models (`src/types.ts`)

- **`EndpointMonitor`**: Represents a monitored service target (URL, HTTP method, expected status, 24h uptime percentage, latency history, SSL status).
- **`LlmUsageLog` & `LlmUserSummary`**: Represents individual LLM transactions and user-level hourly spend caps (£2/hr, £12/hr, £65/hr).
- **`SentryErrorEvent`**: Represents runtime exceptions with stack traces, breadcrumb lists, provider/model tags, and resolution status.
- **`AlertWebhook` & `AlertRule`**: Defines routing destinations (Slack, Discord, Telegram) and trigger criteria (error spikes, latency degradation).
- **`CiCdRun`**: Represents GitHub Actions workflows with stages (`Checkout`, `Install`, `Lint`, `Deploy`), commit metadata, and execution durations.
- **`LogStreamEvent`**: Events emitted during automated sweeps, manual probes, LLM calls, and alerts.

---

## 4. State Management & Persistence (`src/lib/storage.ts`)

The application uses an hybrid storage model:
1. **Server-side Mock & Real Probing**:
   - `/api/health`: Provides live Node.js process stats, simulated database pools, and Redis memory metrics.
   - `/api/ping-target`: Executes real outbound `fetch` requests with response code and latency calculations.
2. **Client-side LocalStore Persistence**:
   - Custom endpoint monitors added by the user are stored in `localStorage` under `opsflow_custom_monitors`.
   - Event stream history is preserved under `opsflow_event_logs`.
   - Active secrets and simulated keys are stored under `opsflow_secrets`.
   - User-defined SLO rules are preserved under `opsflow_slo_rules`.

---

## 5. Endpoints & API Reference (`server.ts`)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | `GET` | Returns system uptime, process memory, and database status. |
| `/api/ping-target` | `POST` | Probes any live URL, returning status code, latency, headers, and body snippet. |
| `/api/monitors` | `GET` | Retrieves default and registered endpoint monitors. |
| `/api/monitors/ping-all` | `POST` | Triggers a sweep across all default monitors. |
| `/api/llm/stats` | `GET` | Aggregates token volume, total spend, cache hit rates, and user tier summaries. |
| `/api/llm/unthrottle` | `POST` | Resets a user's hourly spend ceiling to recover from 429 rate limiting. |
| `/api/sentry/errors` | `GET` | Returns active and resolved runtime error traces. |
| `/api/sentry/errors/:id/resolve` | `POST` | Toggles the resolution state of an exception. |
| `/api/webhooks/test` | `POST` | Sends a test alert payload to simulated or configured webhooks. |
| `/api/cicd/runs` | `GET` | Returns latest GitHub Actions deployment pipeline executions. |

---

## 6. Future Extension Points

1. **Authentication & Role-Based Access Control (RBAC)**:
   - Add JWT-based session management for Admin, DevOps Engineer, and Viewer roles.
2. **Database Migration**:
   - Replace in-memory mock datasets in `server.ts` with PostgreSQL via Drizzle ORM or Prisma.
3. **Automated Incident Escalation**:
   - Add PagerDuty or Twilio voice/SMS webhook dispatchers for Critical severity alerts.
4. **Agent-Based Ingestion**:
   - Create a lightweight npm client package (`@opsflow/sdk`) allowing microservices to report exceptions and LLM spend directly to the OpsFlow instance.

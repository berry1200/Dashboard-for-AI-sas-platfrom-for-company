# OpsFlow | Enterprise Observability & DevOps Platform

OpsFlow is a unified, full-stack observability and monitoring platform designed for modern engineering teams. It brings together **Better Stack / Uptime Kuma–grade health checks**, **Helicone-compatible LLM Gateway Spend tracking**, **Sentry runtime error tracing**, **Multi-channel alert routing (Slack, Discord, Telegram, Webhooks)**, and **GitHub Actions CI/CD pipeline telemetry** into a single dashboard.

---

## Key Features

1. **System Health & Uptime Daemon (Better Stack / Uptime Kuma Spec)**
   - Live HTTP/API probing engine (`/api/ping-target`) with status code verification, latency telemetry, and SSL/TLS diagnostics.
   - Automated 60-second background polling cycle.
   - 90-day SLA calculations, historical 24-hour heartbeat bars, and P95 vs. Average latency graphs.
   - One-click addition of permanent custom monitors saved to browser local storage.

2. **LLM Gateway Spend & Token Ledger (Helicone Spec)**
   - Real-time token volume, prompt/completion breakdown, and cache hit rate tracking.
   - Rolling hourly Redis rate-limiting guardrails (HTTP 429 prevention).
   - User tier management (Free: £2/hr, Pro: £12/hr, Enterprise: £65/hr) with developer override controls.

3. **Runtime Error Tracking & Failure Tracing (Sentry Spec)**
   - Categorized exception inbox with occurrence counters, stack trace inspectors, and pre-crash breadcrumbs.
   - Contextual tagging (`provider`, `model`, `release`, `environment`).
   - Incident triage workflows (Unresolved vs. Resolved states).

4. **Webhooks & Alert Routing Engine**
   - Outbound dispatching to Slack, Discord, Telegram, and generic endpoints.
   - Live payload dispatcher with JSON delivery logs.
   - Configurable trigger conditions (5xx spikes, DB saturation, spend burnout).

5. **CI/CD Pipeline Telemetry (GitHub Actions Spec)**
   - Visual multi-stage deployment pipelines (`Checkout`, `Install`, `Lint`, `TypeCheck`, `Deploy`).
   - Step execution duration timers, commit hashes, branch indicators, and run logs.

6. **DevOps Tooling & Security Suite**
   - **Audit Reporting & Export**: Download CSVs for Uptime Telemetry, LLM Spend, and Incident logs, or print executive PDF summaries.
   - **API Key & Secret Rotation Simulator**: Track credential expiration and execute zero-downtime key rotation workflows.
   - **Custom SLO/SLA Rule Builder**: Define thresholds for P95 latency, error budgets, and LLM burnout rates.
   - **Live Ingestion Log Stream**: Real-time event ticker with source filtering and pause/resume capabilities.
   - **Theme Engine**: Support for System adaptive, Stripe/GitHub Clean Light mode, and Obsidian Dark mode.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    OpsFlow Frontend UI                      │
│      (React 18 + Vite + Tailwind CSS + Lucide + Recharts)   │
└──────────────────────────────┬──────────────────────────────┘
                               │
            HTTP API & Telemetry Fetch (/api/*)
                               │
┌──────────────────────────────▼─────────────────────────────┐
│                  Express Full-Stack Server                  │
│                     (Node.js / TypeScript)                  │
├─────────────────────────────────────────────────────────────┤
│  • /api/health           -> Core DB, Cache & Process Stats  │
│  • /api/ping-target      -> Real-time HTTP Target Prober    │
│  • /api/monitors         -> Endpoint Monitor Registry       │
│  • /api/llm/stats        -> Helicone Token Spend Aggregator │
│  • /api/sentry/errors    -> Runtime Exception Tracing Engine│
│  • /api/webhooks/test    -> Webhook Dispatcher Simulator    │
│  • /api/cicd/runs        -> GitHub Actions Pipeline Tracker │
└──────────────────────────────┬──────────────────────────────┘
                               │
       ┌───────────────────────┴───────────────────────┐
       ▼                                               ▼
┌──────────────┐                               ┌──────────────┐
│ LocalStorage │                               │ Real Targets │
│ Persistence  │                               │ (Public URLs,│
│ (Keys, Logs, │                               │ APIs, Micro- │
│ SLO Rules)   │                               │  services)   │
└──────────────┘                               └──────────────┘
```

---

## Installation & Local Setup

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd opsflow-dashboard
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   The application will start at `http://localhost:3000`.

4. **Production Build**:
   ```bash
   npm run build
   npm start
   ```

---

## How to Use

1. **Testing Real URLs & Services**:
   - Navigate to the **Health & Uptime (60s)** tab.
   - Use the **Real-Time URL & API Health Probe** bar to enter any live endpoint (e.g. `https://api.github.com/zen` or your own API).
   - Click **Send Real Probe** to inspect response time, HTTP status, TLS validation, and payload.
   - Click **Save as Permanent Monitor** to add the target to the automated 60-second polling daemon.

2. **Managing LLM Spend & Rate Limits**:
   - Open the **LLM Spend & Token Gateway** tab.
   - Monitor aggregate 24-hour spend across OpenAI, Anthropic, and Google Gemini.
   - If a developer or service account hits an hourly 429 rate limit, click **Unthrottle / Override** to grant emergency compute capacity.

3. **Simulating Incidents & Alerts**:
   - Use the **Simulate Load / 429** modal in the navigation bar to test failover behavior.
   - Go to **Webhooks & Alert Routing** to test alert deliveries to your Slack or Discord webhooks.

4. **Exporting Data & Audit Reports**:
   - Click the **Reports** button in the top navigation bar.
   - Select your reporting window (24h, 7d, 30d) and download CSVs or generate printable PDF executive summaries.

---

## Future Roadmap & Modifications

- **Persistent Cloud Database Adapter**: Add an optional switch between browser `localStorage` and a remote PostgreSQL (Cloud SQL / Neon / Supabase) backend.
- **Direct Sentry / OpenTelemetry Ingestion**: Enable an HTTP ingestion webhook listener (`/api/v1/sentry/envelope`) to accept raw SDK payloads directly from remote microservices.
- **Automated PagerDuty / Opsgenie Incident Escalation**: Integrate round-robin on-call schedules with SMS/call escalation hooks.
- **Distributed Agent Probing**: Deploy multi-region ping workers (US-East, EU-Central, AP-Southeast) for global DNS/latency triangulation.

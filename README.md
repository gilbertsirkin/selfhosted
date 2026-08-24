# Wolvcapital AI

Wolvcapital AI is a **self-hosted customer-support platform** for `wolvcapital.com`. It contains an embeddable visitor widget, a real-time operator inbox, AI-assisted support with human handoff, crawler-based knowledge ingestion, and visitor page context.

The application runs as a standard Node.js service with a MySQL-compatible database. It uses direct server-to-provider calls for Groq and Gemini; no managed application runtime, hosted authentication service, or proprietary storage service is required.

## Run locally

Use Node.js 22+ and a MySQL-compatible database.

```bash
cp .env.example .env
# Edit .env with DATABASE_URL, OPERATOR_ACCESS_TOKEN, and your AI provider keys.
pnpm install
pnpm drizzle-kit migrate
pnpm dev
```

For a production build:

```bash
pnpm build
pnpm start
```

## Operator access

Set `OPERATOR_ACCESS_TOKEN` to a long random value. The landing page asks an operator for that token and stores it only in the current browser. Requests then authenticate with the `x-wolvcapital-operator-token` header. For a larger team, replace this bootstrap mechanism with your own SSO or identity provider.

## AI and knowledge retrieval

Set `GEMINI_API_KEY` to enable `gemini-embedding-001` embeddings. The Knowledge section accepts a public seed URL and crawls a bounded number of same-origin HTML pages, strips non-readable markup, chunks extracted text, and stores embedding vectors in the database. The crawler rejects local and private-network targets, cross-site URLs, non-HTML assets, and capped crawl depth to avoid unsafe retrievals.

Set `GROQ_API_KEY` when you want the Groq adapter for fast chat completions. The provider selection remains configurable in the operator settings.

## Widget installation

Open **Install widget** in the operator console and copy the generated JavaScript snippet. It creates an iframe with mobile-safe maximum width and height, relays client-side navigation events to the widget, and adapts to the configured launcher side and brand color.

## Privacy and visitor context

The operator inbox records visitor page visits in real time. Full IP and IP-derived country/region diagnostics are disabled until the visitor accepts the widget’s diagnostic notice. Configure your own privacy policy and retention period before enabling this option for production use.

## Operations

An optional generic webhook can receive support alerts through `SUPPORT_ALERT_WEBHOOK_URL`. To evaluate conversations waiting longer than your configured SLA, schedule an authenticated request to `POST /api/support/evaluate-waiting` using `SUPPORT_CRON_SECRET`.

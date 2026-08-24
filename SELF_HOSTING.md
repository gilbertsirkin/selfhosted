# Wolvcapital AI — Self-Hosting Guide

## Deployment intent

Wolvcapital AI is designed as a portable Node.js application. Its visitor widget uses an iframe loader, its support state is stored in a MySQL-compatible relational database, and its live-update channel is based on server-sent events. The application does not require a browser-side cloud SDK or a cloud-specific widget runtime.

| Runtime component | Self-hosted requirement | Purpose |
| --- | --- | --- |
| Node.js | Node.js 22 or a compatible modern Node runtime | Serves the React application, tRPC API, widget route, and real-time event stream. |
| Database | MySQL-compatible database | Stores visitors, transcripts, operators, assignments, knowledge chunks, settings, tags, and audit events. |
| AI provider | Groq, Gemini, or both | Generates AI support replies; Gemini additionally creates knowledge embeddings. |
| Scheduler | Any standard cron or scheduled HTTP runner | Optionally checks conversations that have exceeded the configured response expectation. |

## Initial setup

Install dependencies with `pnpm install`. Copy the checked-in `CONFIGURATION_TEMPLATE.md` values into a local `.env` file (which is intentionally ignored and never included in the archive), then add production secrets. Run `pnpm drizzle-kit migrate` to apply the schema, build with `pnpm build`, and launch the resulting Node process using `pnpm start`. The included database migration creates only support-platform tables and relationship constraints; it does not require sample visitor data.

Configure these environment variables in the target host. Keep values in server-side secret storage and never expose provider credentials in the website installation snippet.

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | MySQL-compatible database connection string. |
| `GROQ_API_KEY` | Recommended | Enables fast Groq chat completions through the provider adapter. |
| `GEMINI_API_KEY` | Recommended | Enables Gemini chat completions and knowledge embeddings. |
| `OPERATOR_ACCESS_TOKEN` | Yes for portable login | A long random value for the built-in self-hosted operator-access path. |
| `SUPPORT_ALERT_WEBHOOK_URL` | Optional | A generic webhook endpoint for visitor-arrival, assignment, escalation, and urgency alerts. |
| `SUPPORT_CRON_SECRET` | Optional | A long random value protecting the overdue-waiting alert endpoint. |

## Operator access

The portable runtime uses its built-in operator-token access path; it does not require an external cloud login service. A self-hosted administrator enters the `OPERATOR_ACCESS_TOKEN` on the landing page, after which the browser sends it in the `x-wolvcapital-operator-token` request header. The server compares the received and configured values with a timing-safe comparison, then provisions a local operator identity if needed. Keep the token in a password manager, rotate it when access changes, and replace this bootstrap path with your own SSO or identity provider when a multi-user authentication system is ready.

## Widget installation

Open **Install widget** in the operator workspace and copy the displayed loader snippet. The snippet creates a fixed iframe that points to `/embed` on your support-app hostname. Use your externally reachable Wolvcapital AI hostname in the script. Each visitor receives a browser-local identifier so that the widget can recover the appropriate transcript on return.

## Real-time and alerts

The supplied live-update hub is appropriate for a single Node process and supports updates in the widget and operator workspace without browser refreshes. For horizontal scaling, keep the database as the source of truth and replace the in-memory event fan-out with a shared broker such as Redis, NATS, or another event layer chosen for your hosting environment.

The system emits webhook alerts for visitor arrival, human handoff, urgent priority, and assignment when `SUPPORT_ALERT_WEBHOOK_URL` is set. To enforce response expectations, configure any normal host scheduler to make an authenticated request to:

```bash
curl -X POST "https://your-support-host.example/api/support/evaluate-waiting" \
  -H "Authorization: Bearer $SUPPORT_CRON_SECRET"
```

Run this check at the interval appropriate for your support SLA. It records a waiting alert only once for each waiting period, avoiding repeated notifications for the same unresolved handoff.

WOLVCAPITAL AI — ALL FIXES, ONE DROP-IN PACKAGE
================================================

Copy each file over the matching path in your repo root
(/root/termux-home/selfhosted). Same names, same folders — just overwrite.

  vitest.config.ts                        -> replace existing file
  vitest.setup.ts                         -> new file
  server/support.ts                       -> replace existing file
  server/routers.ts                       -> replace existing file
  server/alerting.ts                      -> replace existing file
  client/src/components/SupportWidget.tsx -> replace existing file
  client/src/pages/Home.tsx               -> replace existing file

Quick copy command (run from wherever you extract this zip, adjust
destination path if yours differs):

  cp vitest.config.ts vitest.setup.ts /root/termux-home/selfhosted/
  cp server/support.ts server/routers.ts server/alerting.ts /root/termux-home/selfhosted/server/
  cp client/src/components/SupportWidget.tsx /root/termux-home/selfhosted/client/src/components/
  cp client/src/pages/Home.tsx /root/termux-home/selfhosted/client/src/pages/

--------------------------------------------------------------------------
WHAT EACH FILE FIXES
--------------------------------------------------------------------------

vitest.config.ts + vitest.setup.ts
  Tests now load your real .env (so GEMINI_API_KEY/GROQ_API_KEY match what
  the actual app uses, not stale shell exports) and force IPv4 DNS
  resolution so tests don't hang on flaky IPv6 routing.

server/support.ts
  1. Fixed the AI repeating "I'm bringing in a specialist" every message.
  2. New lead-conversion behavior: AI escalates once (KYC/deposit/withdrawal/
     sensitive topics or direct human requests) but keeps actively helping,
     reassuring, and asking follow-up questions until a real human agent
     sends an actual message — it never just goes silent on the visitor.

server/routers.ts
  1. Removed the third-party IP geolocation call (ipwho.is) — no visitor
     data is ever sent to an outside service anymore. Country/region now
     only come from your own CDN's request headers (Cloudflare/Vercel).
  2. Removed the consent requirement on the diagnostics endpoint, since
     it's now pure first-party server-log data.
  3. Added a lighter "still waiting" alert for engaged-but-unassigned
     conversations, separate from the main escalation alert.

server/alerting.ts
  Real Slack + Telegram support (previously just a generic webhook that
  would silently fail against both). Set any combination of:
    SUPPORT_ALERT_SLACK_WEBHOOK_URL
    SUPPORT_ALERT_TELEGRAM_BOT_TOKEN + SUPPORT_ALERT_TELEGRAM_CHAT_ID
    SUPPORT_ALERT_WEBHOOK_URL   (generic fallback, unchanged behavior)
  All configured channels fire together.

client/src/components/SupportWidget.tsx
  Removed the visitor-facing IP/consent checkbox entirely. Diagnostics
  (IP, country, region) now log automatically the instant the widget
  mounts — which, since your embed script injects the iframe immediately
  on page load, means tracking starts as soon as the visitor lands on the
  page, not when they open/click into the chat.

client/src/pages/Home.tsx
  Updated the operator dashboard wording to match — no longer implies the
  visitor "consented," since it's just first-party log data now.

--------------------------------------------------------------------------
ONE THING YOU STILL NEED TO DO
--------------------------------------------------------------------------
Add your notification credentials to .env, e.g.:

  SUPPORT_ALERT_SLACK_WEBHOOK_URL=https://hooks.slack.com/services/xxx/xxx/xxx
  SUPPORT_ALERT_TELEGRAM_BOT_TOKEN=123456:ABC-your-bot-token
  SUPPORT_ALERT_TELEGRAM_CHAT_ID=-1001234567890

Then run: pnpm test   (should be 8/8 files, 22/22 tests green)

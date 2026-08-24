# Wolvcapital AI repair notes

## Repeated-response repair

The prior server behavior could return the same human-handoff text whenever a provider request failed, and it trusted an identical model reply even when the visitor had asked a different question. The repair adds a server-side repeat guard, provider-compatible model selection, and contextual fallbacks.

| Situation | Repaired behavior |
| --- | --- |
| The model repeats the immediately prior AI response | The server replaces it with a topic-specific reply based on the visitor’s new message. |
| Groq or Gemini is temporarily unavailable | The visitor receives a safe, actionable reply instead of the same generic handoff sentence. |
| An ordinary question reaches a temporarily unavailable provider | The visitor receives a normal welcome or available knowledge-base answer; a specialist is not notified solely because the provider failed. |
| A provider is changed but the stored model belongs to the other provider | The server selects a compatible default model instead of sending an incompatible completion request. |
| Withdrawal, deposit, KYC, or account-security question | The reply requests only non-sensitive troubleshooting details and never asks for codes, passwords, bank details, or identity documents. |
| A specialist is already notified | AI continues the conversation with new context rather than issuing another “I’m bringing in a specialist” response. |

## After extracting in Termux

Keep your valid `.env` file outside the archive, then restart the running service so the repaired server code is loaded:

```bash
cd ~/termux-home/selfhosted
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm start
```

If a development server is already running, stop it first and start it again. Do not share or commit your `.env` file.

## Validation status

This repaired source passed TypeScript checking, 26 automated tests, and a production build in the repair environment. The production build retains Vite’s existing non-blocking bundle-size warning.

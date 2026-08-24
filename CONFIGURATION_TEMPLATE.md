# Self-Hosted Configuration Template

Copy these names into the environment-variable settings of your chosen host or into a local `.env` file that is **not committed**.

```dotenv
# Required database and local operator access
DATABASE_URL=mysql://user:password@127.0.0.1:3306/wolvcapital_ai
OPERATOR_ACCESS_TOKEN=generate-a-long-random-token

# Configure Gemini for website knowledge embeddings; Groq is optional for chat completion.
GEMINI_API_KEY=
GROQ_API_KEY=

# Optional alerts and scheduled waiting-SLA evaluation
SUPPORT_ALERT_WEBHOOK_URL=
SUPPORT_CRON_SECRET=

# Runtime
PORT=3000
NODE_ENV=production
```

> Keep the actual local `.env` file out of source control. No variable above requires a managed application runtime; all provider calls are made directly by the server.

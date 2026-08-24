export type SupportAlert = {
  title: string;
  content: string;
  severity: "info" | "high" | "urgent";
  audience: "owner" | "agent";
};

const SEVERITY_EMOJI: Record<SupportAlert["severity"], string> = {
  info: "🔵",
  high: "🟠",
  urgent: "🔴",
};

async function sendSlackAlert(alert: SupportAlert) {
  const webhookUrl = process.env.SUPPORT_ALERT_SLACK_WEBHOOK_URL;
  if (!webhookUrl) return null;
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Slack incoming webhooks require a top-level "text" field — the
      // previous generic payload had no "text" key, so Slack silently
      // rejected every alert with a 400.
      body: JSON.stringify({
        text: `${SEVERITY_EMOJI[alert.severity]} *${alert.title}*\n${alert.content}`,
      }),
    });
    return { channel: "slack" as const, delivered: response.ok, reason: response.ok ? undefined : `Slack webhook returned ${response.status}` };
  } catch {
    return { channel: "slack" as const, delivered: false, reason: "Slack webhook delivery failed" };
  }
}

async function sendTelegramAlert(alert: SupportAlert) {
  const botToken = process.env.SUPPORT_ALERT_TELEGRAM_BOT_TOKEN;
  const chatId = process.env.SUPPORT_ALERT_TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return null;
  try {
    // Telegram has no generic "webhook URL" you can just point things at —
    // you must call the Bot API's sendMessage endpoint directly with your
    // bot token and the target chat_id.
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: `${SEVERITY_EMOJI[alert.severity]} *${alert.title}*\n${alert.content}`,
        parse_mode: "Markdown",
      }),
    });
    return { channel: "telegram" as const, delivered: response.ok, reason: response.ok ? undefined : `Telegram API returned ${response.status}` };
  } catch {
    return { channel: "telegram" as const, delivered: false, reason: "Telegram delivery failed" };
  }
}

async function sendGenericWebhookAlert(alert: SupportAlert) {
  const webhookUrl = process.env.SUPPORT_ALERT_WEBHOOK_URL;
  if (!webhookUrl) return null;
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...alert, source: "Wolvcapital AI", occurredAt: new Date().toISOString() }),
    });
    return { channel: "webhook" as const, delivered: response.ok, reason: response.ok ? undefined : `Webhook returned ${response.status}` };
  } catch {
    return { channel: "webhook" as const, delivered: false, reason: "Webhook delivery failed" };
  }
}

/**
 * Fires the alert to every configured channel at once. Set any combination
 * of these env vars — all that are present will fire:
 *   SUPPORT_ALERT_SLACK_WEBHOOK_URL      (Slack "Incoming Webhooks" URL)
 *   SUPPORT_ALERT_TELEGRAM_BOT_TOKEN     (from @BotFather)
 *   SUPPORT_ALERT_TELEGRAM_CHAT_ID       (the chat/group/channel to post to)
 *   SUPPORT_ALERT_WEBHOOK_URL            (any other custom endpoint)
 * If none are set, this is a no-op — same as before.
 */
export async function emitSupportAlert(alert: SupportAlert) {
  const results = (await Promise.all([
    sendSlackAlert(alert),
    sendTelegramAlert(alert),
    sendGenericWebhookAlert(alert),
  ])).filter(Boolean) as { channel: "slack" | "telegram" | "webhook"; delivered: boolean; reason?: string }[];

  if (results.length === 0) return { delivered: false, reason: "No alert channel configured (set SUPPORT_ALERT_SLACK_WEBHOOK_URL, SUPPORT_ALERT_TELEGRAM_BOT_TOKEN + SUPPORT_ALERT_TELEGRAM_CHAT_ID, or SUPPORT_ALERT_WEBHOOK_URL)" } as const;

  return {
    delivered: results.some(result => result.delivered),
    results,
  } as const;
}

export type SupportAlert = {
  title: string;
  content: string;
  severity: "info" | "high" | "urgent";
  audience: "owner" | "agent";
};

/**
 * Portable alert adapter. Any self-hosted deployment may point this at Slack,
 * Teams, a custom notification service, or an internal workflow endpoint.
 */
export async function emitSupportAlert(alert: SupportAlert) {
  const webhookUrl = process.env.SUPPORT_ALERT_WEBHOOK_URL;
  if (!webhookUrl) return { delivered: false, reason: "No alert webhook configured" } as const;
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...alert, source: "Wolvcapital AI", occurredAt: new Date().toISOString() }),
    });
    return { delivered: response.ok, reason: response.ok ? undefined : `Webhook returned ${response.status}` } as const;
  } catch {
    return { delivered: false, reason: "Webhook delivery failed" } as const;
  }
}

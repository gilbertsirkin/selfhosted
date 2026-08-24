# Wolvcapital AI continued-engagement escalation patch

This focused patch fixes the terminal handoff behavior shown in the supplied mobile screenshots. It changes only three existing files:

| File | Change |
| --- | --- |
| `server/support.ts` | Adds default triggers for withdrawal, deposit, KYC, fraud, account compromise, and other configured sensitive cases; keeps the AI actively helpful after escalation, alerts an operator, safeguards sensitive data, and asks one relevant follow-up question. |
| `server/routers.ts` | Sends the high-priority operator alert when the widget-message flow hands a case to a human. |
| `server/support.policy.test.ts` | Adds unit and integration-style coverage for continued engagement, handoff-state persistence, and the operator-alert path. |

Apply this patch from the root of the same source archive that was delivered earlier:

```bash
git apply wolvcapital-ai-continued-engagement.patch
pnpm check
pnpm test
```

The patch preserves escalation and operator notifications. It changes the visitor-facing behavior from a repetitive, terminal specialist message to continued AI support. For example, a withdrawal visitor is told that a specialist is alerted, reminded not to disclose credentials, and asked whether the withdrawal is pending, declined, or completed. The AI does not promise an outcome, approve KYC, or ask for sensitive account information.

If your source tree has already been edited and `git apply` cannot match its context, apply the same changes manually to the two named files using the patch as the authoritative reference.

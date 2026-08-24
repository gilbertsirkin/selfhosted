# Wolvcapital AI Verification Notes

## Direct-human-request flow

The standalone `/embed` widget loaded successfully on the preview server with its Wolvcapital AI welcome treatment, mobile-safe composer, and browser-persisted visitor identity. A direct human-agent request was entered to validate the configured immediate-handoff path. The final send action and resulting waiting-state rendering remain under active verification.

The direct-human request was accepted by the widget and entered its processing state, but the response did not complete within the immediate browser verification window. The handoff request is being investigated before delivery.

After the request completed, reloading the widget preserved the complete visitor transcript, showed the AI’s human-handoff message, and switched the composer into its specialist-follow-up state. The public route also rendered the intended Wolvcapital AI landing experience correctly when no operator session was available. A lifecycle adjustment removed duplicate widget-open and event-stream setup during rendering.

## Typing and read-receipt enhancement

The updated standalone widget loaded with its preserved transcript and optional offline contact capture. Visitor composer input now emits a debounced typing signal; operator and visitor clients consume the same real-time support stream. Read receipts are persisted at conversation level so the latest supported messages can display a calm, non-intrusive “Seen” confirmation.

The enhanced visitor widget explicitly displayed **“Seen by specialist”** beneath the visitor’s prior message after the operator-side read timestamp was recorded. The visitor and public landing routes both rendered successfully during the verification pass. The authenticated preview view also retained the operator-side conversation workspace and route controls after the enhancement.

The browser-specific operator check reached the project’s sign-in screen, which requires the account holder’s existing login session. The authenticated project preview remained available for layout verification; the server-side real-time signal contract and receipt schema are covered by the expanded automated suite.

The final browser check confirmed that the visitor-side read receipt remained available and that the public operator entry point continued to render correctly. A direct browser operator session was not retained after the external sign-in flow closed, so authenticated operator interaction verification remains represented by the working preview, real-time contract tests, and successful type/test checks.

## Full diagnostic visitor context

The visitor widget displayed an explicit full-diagnostic consent notice before collecting sensitive context. Selecting consent removed the notice and invoked the consent-gated diagnostic workflow. The operator preview displays a diagnostic context panel and a live page-trail panel, with an explicit non-consent state until visitor permission is recorded.

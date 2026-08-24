# Wolvcapital AI — Architecture Research Notes

## Product-pattern findings

An embeddable live-chat product can expose a unique site or property identifier through a small JavaScript loader that a customer places before their website’s closing `</body>` tag. The loader should be configured per site and account for restrictive Content Security Policies. Wolvcapital AI will use this general pattern with an original loader API and widget design rather than adopting any competitor code, assets, or interface conventions.

## Provider-adapter findings

Groq documents an OpenAI-compatible API base URL at `https://api.groq.com/openai/v1`, making a lightweight server-side provider adapter feasible. Its docs also identify compatibility constraints, so the platform will keep requests conservative and normalize provider capabilities behind a stable provider interface. The design will keep secrets on the server and expose provider selection/configuration through application settings rather than browser code.

Gemini also documents an OpenAI-compatible endpoint at `https://generativelanguage.googleapis.com/v1beta/openai/`. The same application-level message contract can therefore be expressed through provider adapters while retaining distinct configuration for model names and API keys. The UI will frame Groq and Gemini as independently configured providers instead of binding support conversations to one vendor.

## Knowledge-retrieval findings

Gemini documents text and multimodal embedding workflows that support retrieval use cases, including explicit query and document formatting for question-answering retrieval. Wolvcapital AI will model knowledge sources, chunk records, provider/model metadata, and embedding status so support policies can retrieve context for a conversation without coupling the product to a single vector database. The first release will make the retrieval pipeline configuration-ready and expose guidance management directly in settings.

## Sources

- https://help.tawk.to/article/adding-a-widget-to-your-website
- https://console.groq.com/docs/openai
- https://ai.google.dev/gemini-api/docs/openai
- https://ai.google.dev/gemini-api/docs/embeddings

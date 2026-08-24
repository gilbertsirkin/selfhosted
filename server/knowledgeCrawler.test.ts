import { describe, expect, it } from "vitest";
import { chunkKnowledgeContent, crawlKnowledgeWebsite, extractReadablePage, KNOWLEDGE_CRAWL_COMPLETE_EVENT, validateCrawlUrl } from "./support";
import { publishSupportUpdate, subscribeToSupportUpdates } from "./supportEvents";

describe("knowledge crawler extraction", () => {
  it("extracts a meaningful title and readable page content while excluding scripts and styles", () => {
    const page = extractReadablePage(`
      <html><head><title>Account verification &amp; security</title><style>.hidden { display:none }</style></head>
      <body><script>window.tracker = true</script><main><h1>Account verification</h1><p>Use a secure identity check to protect your account.</p></main></body></html>
    `, "Fallback");

    expect(page.title).toBe("Account verification & security");
    expect(page.content).toContain("Use a secure identity check");
    expect(page.content).not.toContain("window.tracker");
    expect(page.content).not.toContain("display:none");
  });

  it("breaks extracted content into bounded retrieval chunks", () => {
    const chunks = chunkKnowledgeContent("Alpha beta gamma delta epsilon zeta eta theta", 14);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every(chunk => chunk.length <= 14)).toBe(true);
  });

  it("accepts public web targets and rejects private-network crawl targets", async () => {
    await expect(validateCrawlUrl("https://198.51.100.25/help")).resolves.toMatchObject({ hostname: "198.51.100.25" });
    await expect(validateCrawlUrl("http://127.0.0.1/admin")).rejects.toThrow("Private network URLs");
  });

  it("publishes the crawl-complete update event to connected operator clients", () => {
    const writes: string[] = [];
    const callbacks: Record<string, () => void> = {};
    const response = {
      status: () => response,
      setHeader: () => response,
      flushHeaders: () => undefined,
      write: (message: string) => writes.push(message),
      on: (event: string, callback: () => void) => { callbacks[event] = callback; },
    };
    subscribeToSupportUpdates(response as never);
    publishSupportUpdate(KNOWLEDGE_CRAWL_COMPLETE_EVENT);
    expect(writes.some(message => message.includes(KNOWLEDGE_CRAWL_COMPLETE_EVENT))).toBe(true);
    callbacks.close?.();
  });

  it("persists a crawled source, creates chunks, completes status, and emits the completion update", async () => {
    const sources: Array<any> = [];
    const chunks: Array<any> = [];
    const updates: Array<any> = [];
    const sourceInserts: Array<any> = [];
    const db = {
      select: () => ({ from: () => ({ where: () => ({ limit: async () => sources.slice(0, 1) }), orderBy: async () => sources }) }),
      insert: (table: unknown) => ({ values: async (value: any) => {
        if (table) {
          if (value.sourceId) chunks.push(value);
          else { sourceInserts.push(value); sources.push({ id: sources.length + 1, ...value, status: value.status ?? "draft" }); }
        }
      } }),
      update: () => ({ set: (value: any) => ({ where: async () => { updates.push(value); if (sources[0]) Object.assign(sources[0], value); } }) }),
      delete: () => ({ where: async () => { chunks.splice(0); } }),
    };
    const writes: string[] = [];
    const callbacks: Record<string, () => void> = {};
    const response = { status: () => response, setHeader: () => response, flushHeaders: () => undefined, write: (message: string) => writes.push(message), on: (event: string, callback: () => void) => { callbacks[event] = callback; } };
    subscribeToSupportUpdates(response as never);
    const previousKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "";
    try {
      await crawlKnowledgeWebsite("https://198.51.100.25", 1, {
        db,
        fetchImpl: async () => ({ ok: true, status: 200, headers: { get: () => "text/html" }, text: async () => "<title>Help</title><main>Wolvcapital account support answers for identity verification and secure assistance.</main>" }) as never,
      });
    } finally {
      process.env.GEMINI_API_KEY = previousKey;
      callbacks.close?.();
    }
    expect(sources[0]).toMatchObject({ title: "Help", crawlStatus: "ready", status: "ready" });
    expect(chunks).toHaveLength(1);
    expect(sourceInserts[0]).toMatchObject({ crawlStatus: "crawling" });
    expect(updates.map(update => ({ status: update.status, crawlStatus: update.crawlStatus }))).toEqual([
      { status: "indexing", crawlStatus: undefined },
      { status: "ready", crawlStatus: undefined },
      { status: undefined, crawlStatus: "ready" },
    ]);
    expect(writes.some(message => message.includes(KNOWLEDGE_CRAWL_COMPLETE_EVENT))).toBe(true);
  });
});

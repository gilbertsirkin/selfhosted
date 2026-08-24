import { describe, expect, it } from "vitest";
import { recordWidgetNavigation, saveWidgetDiagnostics } from "./support";
import { publishSupportUpdate, subscribeToSupportUpdates } from "./supportEvents";

describe("visitor diagnostic and navigation persistence", () => {
  it("persists full diagnostic consent, stores page history, and emits context updates", async () => {
    const updates: Array<any> = [];
    const inserts: Array<any> = [];
    const db = {
      update: () => ({ set: (value: any) => ({ where: async () => updates.push(value) }) }),
      insert: () => ({ values: async (value: any) => inserts.push(value) }),
    };
    const writes: string[] = [];
    const callbacks: Record<string, () => void> = {};
    const response = { status: () => response, setHeader: () => response, flushHeaders: () => undefined, write: (message: string) => writes.push(message), on: (event: string, callback: () => void) => { callbacks[event] = callback; } };
    subscribeToSupportUpdates(response as never);
    const record = { visitor: { id: 7 }, conversation: { id: 9 } };

    await saveWidgetDiagnostics("conversation_test", "visitor_test", { ipAddress: "198.51.100.33", countryCode: "US", countryName: "United States", regionName: "California" }, { db, record });
    await recordWidgetNavigation("conversation_test", "visitor_test", { pageUrl: "https://wolvcapital.com/security", pageTitle: "Security", navigationType: "navigate" }, { db, record });
    callbacks.close?.();

    expect(updates).toEqual(expect.arrayContaining([
      expect.objectContaining({ ipAddress: "198.51.100.33", countryCode: "US", diagnosticConsentAt: expect.any(Date) }),
      expect.objectContaining({ currentPage: "https://wolvcapital.com/security" }),
      { sourcePage: "https://wolvcapital.com/security" },
    ]));
    expect(inserts).toEqual(expect.arrayContaining([
      expect.objectContaining({ eventType: "diagnostic_consent", conversationId: 9 }),
      expect.objectContaining({ pageUrl: "https://wolvcapital.com/security", pageTitle: "Security", navigationType: "navigate" }),
    ]));
    expect(writes.some(message => message.includes("visitor-diagnostics-updated"))).toBe(true);
    expect(writes.some(message => message.includes("visitor-navigation"))).toBe(true);
  });
});

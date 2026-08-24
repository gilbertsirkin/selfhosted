import { describe, expect, it } from "vitest";
import { supportPageViews, supportVisitors } from "../drizzle/schema";

describe("full diagnostic visitor context schema", () => {
  it("stores consented full-IP and IP-derived location fields on the visitor record", () => {
    expect(supportVisitors.ipAddress).toBeDefined();
    expect(supportVisitors.countryCode).toBeDefined();
    expect(supportVisitors.countryName).toBeDefined();
    expect(supportVisitors.regionName).toBeDefined();
    expect(supportVisitors.diagnosticConsentAt).toBeDefined();
  });

  it("persists page navigation events against the visitor and conversation", () => {
    expect(supportPageViews.conversationId).toBeDefined();
    expect(supportPageViews.visitorId).toBeDefined();
    expect(supportPageViews.pageUrl).toBeDefined();
    expect(supportPageViews.navigationType).toBeDefined();
  });
});

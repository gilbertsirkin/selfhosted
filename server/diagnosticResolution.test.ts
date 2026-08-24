import { afterEach, describe, expect, it, vi } from "vitest";
import { getClientDiagnostics } from "./routers";

describe("visitor diagnostic resolution", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses deployment geo headers without exposing lookup behavior to the visitor", async () => {
    const result = await getClientDiagnostics({
      headers: { "x-forwarded-for": "198.51.100.22", "cf-ipcountry": "US", "cf-region": "California" },
    });

    expect(result).toMatchObject({ ipAddress: "198.51.100.22", countryCode: "US", countryName: "United States", regionName: "California" });
  });

  it("falls back to consented GeoIP resolution when no host country header exists", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ success: true, country_code: "GB", country: "United Kingdom", region: "England" }) })));
    const result = await getClientDiagnostics({ headers: { "x-forwarded-for": "198.51.100.23" } });

    expect(result).toMatchObject({ ipAddress: "198.51.100.23", countryCode: "GB", countryName: "United Kingdom", regionName: "England" });
  });
});

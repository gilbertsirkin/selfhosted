import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

describe("portable operator access", () => {
  it("accepts the configured operator token through the lightweight access endpoint", async () => {
    const token = process.env.OPERATOR_ACCESS_TOKEN;
    expect(token, "OPERATOR_ACCESS_TOKEN must be configured").toBeTruthy();
    const ctx = {
      user: null,
      req: { headers: { "x-wolvcapital-operator-token": token } },
      res: {},
    } as unknown as TrpcContext;
    const caller = appRouter.createCaller(ctx);

    await expect(caller.access.verify()).resolves.toEqual({ success: true, mode: "portable-token" });
  });
});

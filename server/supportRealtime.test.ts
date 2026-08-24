import { describe, expect, it } from "vitest";
import { supportConversations } from "../drizzle/schema";
import { createConversationSignal } from "./supportEvents";

describe("support real-time conversation signals", () => {
  it("creates scoped typing events that identify the actor and active state", () => {
    expect(JSON.parse(createConversationSignal("conv_123", "typing", "visitor", true))).toEqual({
      type: "typing",
      publicId: "conv_123",
      actor: "visitor",
      active: true,
    });
  });

  it("creates read events without an active typing flag", () => {
    expect(JSON.parse(createConversationSignal("conv_123", "read", "operator"))).toEqual({
      type: "read",
      publicId: "conv_123",
      actor: "operator",
    });
  });

  it("declares visitor and operator receipt timestamps in the persisted conversation schema", () => {
    expect(supportConversations.visitorLastReadAt).toBeDefined();
    expect(supportConversations.operatorLastReadAt).toBeDefined();
  });
});

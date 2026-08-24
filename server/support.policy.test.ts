import { describe, expect, it } from "vitest";
import { determineHandoffState, evaluateEscalationPolicy } from "./support";

describe("Wolvcapital AI escalation policy", () => {
  it("honors a direct request for a human when direct handoff is enabled", () => {
    const result = evaluateEscalationPolicy({
      message: "Please connect me with a human agent.",
      escalationKeywords: "security, legal",
      directHumanHandoff: true,
      attempts: 0,
      maxAttempts: 3,
    });

    expect(result).toBe("Visitor requested a human agent.");
  });

  it("escalates configured safety-sensitive triggers", () => {
    const result = evaluateEscalationPolicy({
      message: "I need help with account security.",
      escalationKeywords: "security, legal",
      directHumanHandoff: true,
      attempts: 0,
      maxAttempts: 3,
    });

    expect(result).toBe("Configured escalation trigger detected.");
  });

  it("escalates after the configured maximum number of resolution attempts", () => {
    const result = evaluateEscalationPolicy({
      message: "Can you clarify the next step?",
      escalationKeywords: "security, legal",
      directHumanHandoff: true,
      attempts: 3,
      maxAttempts: 3,
    });

    expect(result).toBe("Maximum AI resolution attempts reached.");
  });

  it("continues the AI resolution attempt when no rule applies", () => {
    const result = evaluateEscalationPolicy({
      message: "How do I update my contact details?",
      escalationKeywords: "security, legal",
      directHumanHandoff: true,
      attempts: 1,
      maxAttempts: 3,
    });

    expect(result).toBeNull();
  });

  it("routes a handoff to an available agent when one is present", () => {
    expect(determineHandoffState(42)).toMatchObject({
      status: "assigned",
      ownership: "agent",
      assignedUserId: 42,
      waitingSinceAt: null,
    });
  });

  it("keeps a handoff in the waiting queue when no agent is available", () => {
    const handoff = determineHandoffState();

    expect(handoff.status).toBe("waiting");
    expect(handoff.ownership).toBe("agent");
    expect(handoff.assignedUserId).toBeNull();
    expect(handoff.waitingSinceAt).toBeInstanceOf(Date);
  });
});

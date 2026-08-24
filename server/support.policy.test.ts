import { describe, expect, it } from "vitest";
import { avoidRepeatedAssistantReply, buildContextAwareFallbackReply, buildOrdinaryQuestionFallback, determineHandoffState, evaluateEscalationPolicy, resolveCompletionModel } from "./support";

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

  it("replaces an identical AI reply with a contextual response to the visitor's new question", () => {
    const prior = [{ authorType: "ai", body: "A specialist is reviewing this. Please wait." }];
    const reply = avoidRepeatedAssistantReply("A specialist is reviewing this. Please wait.", prior, "My withdrawal has been pending since yesterday.", true);

    expect(reply).not.toBe(prior[0].body);
    expect(reply).toContain("pending, declined, or completed");
    expect(reply).toContain("already reviewing");
  });

  it("gives distinct safe fallback guidance for deposit, KYC, and account-security questions", () => {
    expect(buildContextAwareFallbackReply("My deposit is missing.", { providerUnavailable: true })).toContain("payment method");
    expect(buildContextAwareFallbackReply("My KYC verification failed.", { providerUnavailable: true })).toContain("verification status or error");
    expect(buildContextAwareFallbackReply("My account was hacked.", { providerUnavailable: true })).toContain("official account-security controls");
  });

  it("keeps ordinary questions out of the specialist fallback when live completion is unavailable", () => {
    expect(buildOrdinaryQuestionFallback("hello", [])).toContain("welcome to Wolvcapital");
    expect(buildOrdinaryQuestionFallback("What is Wolvcapital?", [{ title: "About Wolvcapital", content: "Wolvcapital provides a digital platform for its customers." }])).toContain("About Wolvcapital");
  });

  it("uses a provider-compatible completion model after a provider change", () => {
    expect(resolveCompletionModel("groq", "gemini-2.5-flash")).toBe("llama-3.3-70b-versatile");
    expect(resolveCompletionModel("gemini", "llama-3.3-70b-versatile")).toBe("gemini-2.5-flash");
    expect(resolveCompletionModel("gemini", "gemini-2.5-flash")).toBe("gemini-2.5-flash");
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

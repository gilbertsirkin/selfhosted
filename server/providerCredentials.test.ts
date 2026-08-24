import { describe, expect, it } from "vitest";

const groqKey = process.env.GROQ_API_KEY;
const geminiKey = process.env.GEMINI_API_KEY;

describe("AI provider credentials", () => {
  it("accepts the configured Groq key for model discovery", async () => {
    expect(groqKey, "GROQ_API_KEY must be configured").toBeTruthy();

    const response = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${groqKey}` },
    });

    expect(response.status, await response.text()).toBe(200);
  }, 20_000);

  it("accepts the configured Gemini key for model discovery", async () => {
    expect(geminiKey, "GEMINI_API_KEY must be configured").toBeTruthy();

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey ?? "")}`,
    );

    expect(response.status, await response.text()).toBe(200);
  }, 20_000);
});

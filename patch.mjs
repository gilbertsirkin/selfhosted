import fs from 'fs';
const file = 'server/support.ts';
let code = fs.readFileSync(file, 'utf8');

// 1. Update handoff signature
code = code.replace(
  'async function handoffConversation(conversationId: number, reason: string, summary: string) {',
  'async function handoffConversation(conversationId: number, reason: string, summary: string, customReply?: string) {'
);

// 2. Allow custom replies instead of hardcoded strings
code = code.replace(
  /const message = handoff\.assignedUserId[\s\S]*?repeat yourself\.";/,
  `const message = customReply || (handoff.assignedUserId ? "I’ve connected a Wolvcapital specialist and shared the full context so far. You will not need to repeat yourself." : "I’m bringing in a Wolvcapital specialist with the context so far. You will not need to repeat yourself.");`
);

// 3. Remove the early manual escalation trigger
code = code.replace(
  /if\s*\(\s*escalationReason\s*\)\s*\{\s*const reason = escalationReason;[\s\S]*?reply:\s*visibleReply\s*\};\s*\}/,
  `const forcedEscalation = escalationReason;`
);

// 4. Update the prompt to force the AI to stall and keep engaging
code = code.replace(
  /"Attempt a clear, helpful resolution before escalation[\s\S]*?keep summary concise for an agent\.",/,
  `"Attempt a clear, helpful resolution. If the query is sensitive (withdrawal, deposit, KYC) or asks for a human, you MUST set shouldEscalate to true.",\n    "CRITICAL: If you escalate, DO NOT give up. In your \`reply\`, let them know a specialist is being notified, but smartly continue asking troubleshooting questions to make them feel safe and keep them engaged while they wait.",\n    "Return valid JSON with reply, shouldEscalate, escalationReason, and summary.",`
);

// 5. Update the LLM decision block to trigger handoff but use the AI's reply
code = code.replace(
  /if\s*\(\s*decision\.shouldEscalate\s*\)\s*\{[\s\S]*?reply:\s*visibleReply\s*\};\s*\}/,
  `const finalShouldEscalate = decision.shouldEscalate || !!forcedEscalation;\n    const finalReason = forcedEscalation || decision.escalationReason;\n\n    if (finalShouldEscalate) {\n      const visibleReply = await handoffConversation(record.conversation.id, finalReason, decision.summary, decision.reply);\n      return { state: "handoff" as const, reply: visibleReply };\n    }`
);

fs.writeFileSync(file, code);
console.log("File server/support.ts successfully updated!");

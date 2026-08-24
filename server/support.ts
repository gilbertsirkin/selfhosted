import { and, asc, desc, eq, inArray, like } from "drizzle-orm";
import { nanoid } from "nanoid";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  supportAgents,
  supportCannedReplies,
  supportConversationTags,
  supportConversations,
  supportEvents,
  supportKnowledgeChunks,
  supportKnowledgeSources,
  supportMessages,
  supportPageViews,
  supportSettings,
  supportTags,
  supportVisitors,
  users,
} from "../drizzle/schema";
import { getDb } from "./db";
import { emitSupportAlert } from "./alerting";
import { publishConversationSignal, publishSupportUpdate } from "./supportEvents";

const defaults = {
  businessName: "Wolvcapital",
  websiteUrl: "https://wolvcapital.com",
  welcomeTitle: "Welcome to Wolvcapital AI",
  welcomeBody: "I’m the Wolvcapital AI assistant. I’ll work to resolve your question and bring in a specialist whenever that is the right next step.",
  offlineMessage: "Our live team is currently away. Leave your message and contact details and we will continue the conversation as soon as possible.",
  brandColor: "#23d9be",
  widgetPosition: "right" as const,
  aiEnabled: true,
  preferredProvider: "groq" as const,
  preferredModel: "llama-3.3-70b-versatile",
  businessGuidance: "Represent Wolvcapital professionally. Be precise, calm, transparent about uncertainty, and never invent account, market, legal, or financial information. Ask a focused follow-up question when more detail is required.",
  escalationKeywords: "human, agent, representative, urgent, complaint, account security, legal, financial advice",
  directHumanHandoff: true,
  maxResolutionAttempts: 3,
  responseExpectationMinutes: 5,
  alertOnVisitorArrival: true,
};

type Provider = "groq" | "gemini";
export const KNOWLEDGE_CRAWL_COMPLETE_EVENT = "knowledge-crawl-complete";

type SupportSettingsUpdate = {
  businessName?: string;
  websiteUrl?: string;
  welcomeTitle?: string;
  welcomeBody?: string;
  offlineMessage?: string;
  brandColor?: string;
  widgetPosition?: "left" | "right";
  aiEnabled?: boolean;
  preferredProvider?: Provider;
  preferredModel?: string;
  businessGuidance?: string;
  escalationKeywords?: string;
  directHumanHandoff?: boolean;
  maxResolutionAttempts?: number;
  responseExpectationMinutes?: number;
  alertOnVisitorArrival?: boolean;
};

export type AssistantDecision = {
  reply: string;
  shouldEscalate: boolean;
  escalationReason: string;
  summary: string;
};

export function determineHandoffState(availableAgentUserId?: number) {
  return availableAgentUserId
    ? { status: "assigned" as const, ownership: "agent" as const, assignedUserId: availableAgentUserId, waitingSinceAt: null }
    : { status: "waiting" as const, ownership: "agent" as const, assignedUserId: null, waitingSinceAt: new Date() };
}

function requiredDb<T>(db: T | null): T {
  if (!db) throw new Error("The support database is unavailable.");
  return db;
}

function uniqueWords(value: string) {
  return Array.from(new Set(value.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []));
}

export function evaluateEscalationPolicy(input: {
  message: string;
  escalationKeywords: string;
  directHumanHandoff: boolean;
  attempts: number;
  maxAttempts: number;
}) {
  const directHumanRequest = /\b(human|agent|representative|real person|someone)\b/i.test(input.message);
  if (input.directHumanHandoff && directHumanRequest) return "Visitor requested a human agent.";
  const configuredTrigger = uniqueWords(input.escalationKeywords).some(word => input.message.toLowerCase().includes(word));
  if (configuredTrigger) return "Configured escalation trigger detected.";
  if (input.attempts >= input.maxAttempts) return "Maximum AI resolution attempts reached.";
  return null;
}

function normalizeReply(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function buildContextAwareFallbackReply(visitorMessage: string, options: { alreadyEscalated?: boolean; providerUnavailable?: boolean } = {}) {
  const normalized = visitorMessage.toLowerCase();
  const handoff = options.alreadyEscalated
    ? "A Wolvcapital specialist is already reviewing the earlier context, and I’ll keep working with you here while they join."
    : "I’ve alerted a Wolvcapital specialist so this can be reviewed safely, and I’ll keep helping you here while they join.";
  const providerNote = options.providerUnavailable
    ? "I’m unable to complete the automated lookup right now, so I will not guess or promise an outcome."
    : "";
  const privacy = "Please do not share passwords, PINs, one-time codes, full card or bank details, or identity-document images in this chat.";

  if (/\b(withdraw|withdrawal|cash\s*out)\b/.test(normalized)) {
    return `${handoff} ${providerNote} ${privacy} Is the withdrawal showing as pending, declined, or completed, and roughly when was it submitted?`;
  }
  if (/\b(deposit|funding|funds?\s+(?:missing|not\s+(?:showing|received)))\b/.test(normalized)) {
    return `${handoff} ${providerNote} ${privacy} Is the deposit pending, failed, or completed on the sending side, and what payment method and approximate time were used?`;
  }
  if (/\b(kyc|verif(?:y|ication)|identity\s*(?:check|document))\b/.test(normalized)) {
    return `${handoff} ${providerNote} ${privacy} I cannot approve documents in chat, but I can help narrow this down: what exact verification status or error is displayed?`;
  }
  if (/\b(security|hack(?:ed)?|fraud|unauthori[sz]ed|account\s*(?:access|locked))\b/.test(normalized)) {
    return `${handoff} ${providerNote} ${privacy} If you think the account may be compromised, use the official account-security controls and tell me the exact message or status you see.`;
  }
  const excerpt = visitorMessage.replace(/\s+/g, " ").trim().slice(0, 180);
  return `${handoff} ${providerNote} ${privacy} I want to move this forward: for “${excerpt}”, what outcome are you trying to achieve and what exact message or status do you see?`;
}

export function buildOrdinaryQuestionFallback(visitorMessage: string, knowledge: Array<{ title: string; content: string }>) {
  const normalized = visitorMessage.toLowerCase().trim();
  if (/^(hi|hello|hey|good\s+(?:morning|afternoon|evening))\b/.test(normalized)) {
    return "Hello—welcome to Wolvcapital. I can help you understand the platform, find information from our website, or guide you to the right support path. What would you like to know?";
  }
  if (knowledge.length) {
    const best = knowledge[0];
    const excerpt = best.content.replace(/\s+/g, " ").trim().slice(0, 520);
    return `Here is what I found in Wolvcapital’s ${best.title}: ${excerpt}${best.content.length > excerpt.length ? "…" : ""} If you tell me which part you need, I can narrow it down further.`;
  }
  return "I’m having trouble reaching the live AI service at the moment, but I’m still here. Please try again shortly, or tell me which Wolvcapital topic you need help with and I’ll use the available support information.";
}

export function avoidRepeatedAssistantReply(reply: string, messages: Array<{ authorType: string; body: string }>, visitorMessage: string, alreadyEscalated: boolean) {
  const previousAssistant = [...messages].reverse().find(message => message.authorType === "ai")?.body;
  return previousAssistant && normalizeReply(previousAssistant) === normalizeReply(reply)
    ? buildContextAwareFallbackReply(visitorMessage, { alreadyEscalated })
    : reply;
}

function cosineSimilarity(left: number[], right: number[]) {
  if (left.length !== right.length || left.length === 0) return 0;
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }
  return dot / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude) || 1);
}

function parseDecision(content: string): AssistantDecision {
  const normalized = content.replace(/```json|```/g, "").trim();
  const start = normalized.indexOf("{");
  const end = normalized.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(normalized.slice(start, end + 1)) as Partial<AssistantDecision>;
      if (parsed.reply) {
        return {
          reply: String(parsed.reply),
          shouldEscalate: Boolean(parsed.shouldEscalate),
          escalationReason: String(parsed.escalationReason ?? ""),
          summary: String(parsed.summary ?? parsed.reply),
        };
      }
    } catch {
      // A plaintext reply remains more helpful than failing the conversation.
    }
  }
  return {
    reply: content.trim(),
    shouldEscalate: false,
    escalationReason: "",
    summary: content.trim().slice(0, 420),
  };
}

async function requestEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
      }),
    },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { embedding?: { values?: number[] } };
  return data.embedding?.values ?? null;
}

function decodeHtml(value: string) {
  return value.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&#39;/gi, "'");
}

export function extractReadablePage(html: string, fallbackTitle: string) {
  const title = decodeHtml(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || fallbackTitle);
  const content = decodeHtml(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<noscript[\s\S]*?<\/noscript>/gi, " ").replace(/<svg[\s\S]*?<\/svg>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  return { title: title.slice(0, 240), content: content.slice(0, 100_000) };
}

export function chunkKnowledgeContent(content: string, maxLength = 850) {
  return content.match(new RegExp(`.{1,${maxLength}}(?:\\s|$)`, "g")) ?? [content];
}

function isPrivateIp(address: string) {
  return address === "::1" || address.startsWith("127.") || address.startsWith("10.") || address.startsWith("192.168.") || /^172\.(1[6-9]|2\d|3[0-1])\./.test(address) || address.startsWith("fc") || address.startsWith("fd");
}

export async function validateCrawlUrl(rawUrl: string) {
  const url = new URL(rawUrl);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Error("Only public HTTP(S) URLs can be crawled.");
  if (url.hostname === "localhost" || url.hostname.endsWith(".local")) throw new Error("Local network URLs cannot be crawled.");
  if (isIP(url.hostname) && isPrivateIp(url.hostname)) throw new Error("Private network URLs cannot be crawled.");
  if (!isIP(url.hostname)) {
    const addresses = await lookup(url.hostname, { all: true });
    if (!addresses.length || addresses.some(entry => isPrivateIp(entry.address))) throw new Error("The crawl URL must resolve to a public address.");
  }
  url.hash = "";
  return url;
}

function discoverSameOriginLinks(html: string, base: URL) {
  const links = new Set<string>();
  const pattern = /href=["']([^"'#?]+[^"']*)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    try {
      const url = new URL(match[1]!, base);
      if (url.origin === base.origin && /^https?:$/.test(url.protocol) && !/\.(?:png|jpe?g|gif|svg|webp|pdf|zip|mp4)$/i.test(url.pathname)) {
        url.hash = "";
        links.add(url.toString());
      }
    } catch { /* Skip malformed URLs. */ }
  }
  return Array.from(links);
}

export function resolveCompletionModel(provider: Provider, configuredModel: string) {
  if (provider === "groq") return configuredModel.startsWith("gemini-") ? "llama-3.3-70b-versatile" : configuredModel;
  return configuredModel.startsWith("gemini-") ? configuredModel : "gemini-2.5-flash";
}

export async function requestCompletion(provider: Provider, model: string, messages: Array<{ role: string; content: string }>) {
  const baseUrl = provider === "groq"
    ? "https://api.groq.com/openai/v1/chat/completions"
    : "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  const apiKey = provider === "groq" ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error(`${provider} is not configured.`);

  const response = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model: resolveCompletionModel(provider, model), messages, temperature: 0.5, max_completion_tokens: 700 }),
  });

  if (!response.ok) {
    const details = (await response.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 500);
    throw new Error(`${provider} request failed with ${response.status}${details ? `: ${details}` : "."}`);
  }
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${provider} returned an empty response.`);
  return content;
}

export async function getSupportSettings() {
  const db = requiredDb(await getDb());
  const existing = await db.select().from(supportSettings).limit(1);
  if (existing[0]) return existing[0];
  await db.insert(supportSettings).values(defaults);
  return (await db.select().from(supportSettings).limit(1))[0]!;
}

export async function getOrCreatePortableOperator() {
  const db = requiredDb(await getDb());
  const portableOpenId = "wolvcapital-portable-operator";
  const existing = await db.select().from(users).where(eq(users.openId, portableOpenId)).limit(1);
  if (existing[0]) return existing[0];
  await db.insert(users).values({ openId: portableOpenId, name: "Wolvcapital Operator", loginMethod: "portable-token", role: "admin" });
  return (await db.select().from(users).where(eq(users.openId, portableOpenId)).limit(1))[0]!;
}

export async function updateSupportSettings(values: SupportSettingsUpdate) {
  const db = requiredDb(await getDb());
  const current = await getSupportSettings();
  await db.update(supportSettings).set(values).where(eq(supportSettings.id, current.id));
  return getSupportSettings();
}

export async function createWidgetConversation(input: {
  visitorKey: string;
  pageUrl?: string;
  referrer?: string;
  locale?: string;
  name?: string;
  email?: string;
}) {
  const db = requiredDb(await getDb());
  const existingVisitor = await db.select().from(supportVisitors).where(eq(supportVisitors.externalId, input.visitorKey)).limit(1);
  const now = new Date();
  let visitor = existingVisitor[0];
  if (!visitor) {
    await db.insert(supportVisitors).values({
      externalId: input.visitorKey,
      name: input.name || null,
      email: input.email || null,
      currentPage: input.pageUrl || null,
      referrer: input.referrer || null,
      locale: input.locale || null,
    });
    visitor = (await db.select().from(supportVisitors).where(eq(supportVisitors.externalId, input.visitorKey)).limit(1))[0]!;
  } else {
    await db.update(supportVisitors).set({
      name: input.name || visitor.name,
      email: input.email || visitor.email,
      currentPage: input.pageUrl || visitor.currentPage,
      referrer: input.referrer || visitor.referrer,
      locale: input.locale || visitor.locale,
      lastSeenAt: now,
    }).where(eq(supportVisitors.id, visitor.id));
  }

  const recent = await db.select().from(supportConversations)
    .where(and(eq(supportConversations.visitorId, visitor.id), eq(supportConversations.status, "open")))
    .orderBy(desc(supportConversations.updatedAt)).limit(1);
  if (recent[0]) return { conversation: recent[0], created: false };

  const publicId = nanoid(16);
  await db.insert(supportConversations).values({
    publicId,
    visitorId: visitor.id,
    sourcePage: input.pageUrl || null,
    lastMessagePreview: "Conversation opened from widget",
  });
  const conversation = (await db.select().from(supportConversations).where(eq(supportConversations.publicId, publicId)).limit(1))[0]!;
  if (input.pageUrl) await db.insert(supportPageViews).values({ conversationId: conversation.id, visitorId: visitor.id, pageUrl: input.pageUrl, navigationType: "open" });
  await db.insert(supportEvents).values({ conversationId: conversation.id, eventType: "visitor_arrived", detail: "A visitor opened the support widget." });
  return { conversation, created: true };
}

export async function getWidgetConversation(publicId: string, visitorKey: string) {
  const db = requiredDb(await getDb());
  const rows = await db.select({ conversation: supportConversations, visitor: supportVisitors })
    .from(supportConversations)
    .innerJoin(supportVisitors, eq(supportConversations.visitorId, supportVisitors.id))
    .where(eq(supportConversations.publicId, publicId)).limit(1);
  const result = rows[0];
  if (!result || result.visitor.externalId !== visitorKey) return null;
  const messages = await db.select().from(supportMessages)
    .where(and(eq(supportMessages.conversationId, result.conversation.id), eq(supportMessages.isInternal, false)))
    .orderBy(asc(supportMessages.createdAt));
  return { ...result, messages };
}

export async function updateWidgetVisitor(publicId: string, visitorKey: string, input: { name?: string; email?: string }) {
  const db = requiredDb(await getDb());
  const record = await getWidgetConversation(publicId, visitorKey);
  if (!record) throw new Error("Conversation was not found.");
  await db.update(supportVisitors).set({ name: input.name || record.visitor.name, email: input.email || record.visitor.email, lastSeenAt: new Date() }).where(eq(supportVisitors.id, record.visitor.id));
  publishSupportUpdate("visitor-contact-updated");
  return getWidgetConversation(publicId, visitorKey);
}

export async function persistVisitorDiagnostics(db: any, record: { visitor: { id: number }; conversation: { id: number } }, diagnostics: { ipAddress?: string; countryCode?: string; countryName?: string; regionName?: string }) {
  await db.update(supportVisitors).set({ ...diagnostics, diagnosticConsentAt: new Date(), lastSeenAt: new Date() }).where(eq(supportVisitors.id, record.visitor.id));
  await db.insert(supportEvents).values({ conversationId: record.conversation.id, eventType: "diagnostic_consent", detail: "Visitor consented to diagnostic IP and location context." });
  publishSupportUpdate("visitor-diagnostics-updated");
}

export async function saveWidgetDiagnostics(publicId: string, visitorKey: string, diagnostics: { ipAddress?: string; countryCode?: string; countryName?: string; regionName?: string }, dependencies?: { db?: any; record?: any }) {
  const db = dependencies?.db ?? requiredDb(await getDb());
  const record = dependencies?.record ?? await getWidgetConversation(publicId, visitorKey);
  if (!record) throw new Error("Conversation was not found.");
  await persistVisitorDiagnostics(db, record, diagnostics);
  return dependencies?.record ?? getWidgetConversation(publicId, visitorKey);
}

export async function persistVisitorNavigation(db: any, record: { visitor: { id: number }; conversation: { id: number } }, input: { pageUrl: string; pageTitle?: string; navigationType?: "open" | "navigate" | "return" }) {
  await db.update(supportVisitors).set({ currentPage: input.pageUrl, lastSeenAt: new Date() }).where(eq(supportVisitors.id, record.visitor.id));
  await db.insert(supportPageViews).values({ conversationId: record.conversation.id, visitorId: record.visitor.id, pageUrl: input.pageUrl, pageTitle: input.pageTitle || null, navigationType: input.navigationType ?? "navigate" });
  await db.update(supportConversations).set({ sourcePage: input.pageUrl }).where(eq(supportConversations.id, record.conversation.id));
  publishSupportUpdate("visitor-navigation");
}

export async function recordWidgetNavigation(publicId: string, visitorKey: string, input: { pageUrl: string; pageTitle?: string; navigationType?: "open" | "navigate" | "return" }, dependencies?: { db?: any; record?: any }) {
  const db = dependencies?.db ?? requiredDb(await getDb());
  const record = dependencies?.record ?? await getWidgetConversation(publicId, visitorKey);
  if (!record) throw new Error("Conversation was not found.");
  await persistVisitorNavigation(db, record, input);
  return { success: true };
}

export async function setWidgetTyping(publicId: string, visitorKey: string, active: boolean) {
  const record = await getWidgetConversation(publicId, visitorKey);
  if (!record) throw new Error("Conversation was not found.");
  publishConversationSignal(publicId, "typing", "visitor", active);
  return { success: true };
}

export async function markWidgetRead(publicId: string, visitorKey: string) {
  const db = requiredDb(await getDb());
  const record = await getWidgetConversation(publicId, visitorKey);
  if (!record) throw new Error("Conversation was not found.");
  await db.update(supportConversations).set({ visitorLastReadAt: new Date() }).where(eq(supportConversations.id, record.conversation.id));
  publishConversationSignal(publicId, "read", "visitor");
  return { success: true };
}

export async function listSupportConversations(search?: string) {
  const db = requiredDb(await getDb());
  const rows = await db.select({ conversation: supportConversations, visitor: supportVisitors, assignedName: users.name })
    .from(supportConversations)
    .innerJoin(supportVisitors, eq(supportConversations.visitorId, supportVisitors.id))
    .leftJoin(users, eq(supportConversations.assignedUserId, users.id))
    .orderBy(desc(supportConversations.lastMessageAt)).limit(100);
  if (!search?.trim()) return rows;
  const needle = search.toLowerCase();
  return rows.filter(({ conversation, visitor }) => [conversation.subject, conversation.lastMessagePreview, visitor.name, visitor.email, visitor.currentPage]
    .filter(Boolean).join(" ").toLowerCase().includes(needle));
}

export async function getOperatorConversation(publicId: string) {
  const db = requiredDb(await getDb());
  const rows = await db.select({ conversation: supportConversations, visitor: supportVisitors, assignedName: users.name })
    .from(supportConversations)
    .innerJoin(supportVisitors, eq(supportConversations.visitorId, supportVisitors.id))
    .leftJoin(users, eq(supportConversations.assignedUserId, users.id))
    .where(eq(supportConversations.publicId, publicId)).limit(1);
  const result = rows[0];
  if (!result) return null;
  const messages = await db.select().from(supportMessages).where(eq(supportMessages.conversationId, result.conversation.id)).orderBy(asc(supportMessages.createdAt));
  const links = await db.select().from(supportConversationTags).where(eq(supportConversationTags.conversationId, result.conversation.id));
  const tags = links.length ? await db.select().from(supportTags).where(inArray(supportTags.id, links.map(link => link.tagId))) : [];
  const pageViews = await db.select().from(supportPageViews).where(eq(supportPageViews.conversationId, result.conversation.id)).orderBy(desc(supportPageViews.visitedAt)).limit(50);
  return { ...result, messages, tags, pageViews };
}

export async function setOperatorTyping(publicId: string, active: boolean) {
  const record = await getOperatorConversation(publicId);
  if (!record) throw new Error("Conversation was not found.");
  publishConversationSignal(publicId, "typing", "operator", active);
  return { success: true };
}

export async function markOperatorRead(publicId: string) {
  const db = requiredDb(await getDb());
  const record = await getOperatorConversation(publicId);
  if (!record) throw new Error("Conversation was not found.");
  await db.update(supportConversations).set({ operatorLastReadAt: new Date() }).where(eq(supportConversations.id, record.conversation.id));
  publishConversationSignal(publicId, "read", "operator");
  return { success: true };
}

async function retrieveKnowledge(question: string) {
  const db = requiredDb(await getDb());
  const chunks = await db.select({ chunk: supportKnowledgeChunks, source: supportKnowledgeSources })
    .from(supportKnowledgeChunks)
    .innerJoin(supportKnowledgeSources, eq(supportKnowledgeChunks.sourceId, supportKnowledgeSources.id))
    .where(eq(supportKnowledgeSources.status, "ready"));
  if (!chunks.length) return [];
  const queryEmbedding = await requestEmbedding(`task: question answering | query: ${question}`);
  if (queryEmbedding) {
    return chunks
      .map(({ chunk, source }) => ({ content: chunk.content, title: source.title, score: Array.isArray(chunk.embedding) ? cosineSimilarity(queryEmbedding, chunk.embedding as number[]) : 0 }))
      .filter(item => item.score > 0)
      .sort((left, right) => right.score - left.score).slice(0, 4);
  }
  const words = uniqueWords(question);
  return chunks
    .map(({ chunk, source }) => ({ content: chunk.content, title: source.title, score: words.reduce((score, word) => score + (chunk.content.toLowerCase().includes(word) ? 1 : 0), 0) }))
    .filter(item => item.score > 0).sort((left, right) => right.score - left.score).slice(0, 4);
}

async function handoffConversation(conversationId: number, reason: string, summary: string, customReply?: string) {
  const db = requiredDb(await getDb());
  const availableAgents = await db.select({ userId: supportAgents.userId })
    .from(supportAgents)
    .where(and(eq(supportAgents.availability, "online"), eq(supportAgents.acceptingChats, true)))
    .limit(1);
  const handoff = determineHandoffState(availableAgents[0]?.userId);
  const message = customReply || (handoff.assignedUserId ? "I’ve connected a Wolvcapital specialist and shared the full context so far. You will not need to repeat yourself." : "I’m bringing in a Wolvcapital specialist with the context so far. You will not need to repeat yourself.");
  await db.insert(supportMessages).values({ conversationId, authorType: "ai", body: message });
  await db.update(supportConversations).set({
    ...handoff,
    escalationReason: reason || "AI escalation rule triggered.",
    handoffSummary: summary,
    lastMessagePreview: message,
    lastMessageAt: new Date(),
  }).where(eq(supportConversations.id, conversationId));
  await db.insert(supportEvents).values({ conversationId, eventType: handoff.assignedUserId ? "routed" : "escalated", detail: handoff.assignedUserId ? "AI routed the conversation to an available agent." : reason || "AI requested human support.", isHighPriority: true });
  publishSupportUpdate("conversation-escalated");
  return message;
}

export async function sendWidgetMessage(input: { publicId: string; visitorKey: string; body: string }) {
  const db = requiredDb(await getDb());
  const record = await getWidgetConversation(input.publicId, input.visitorKey);
  if (!record) throw new Error("Conversation was not found.");
  const now = new Date();
  await db.insert(supportMessages).values({ conversationId: record.conversation.id, authorType: "visitor", body: input.body });
  await db.update(supportConversations).set({
    subject: record.conversation.subject === "New support conversation" ? input.body.slice(0, 80) : record.conversation.subject,
    lastMessagePreview: input.body.slice(0, 280),
    lastMessageAt: now,
  }).where(eq(supportConversations.id, record.conversation.id));

  const settings = await getSupportSettings();

  // "alreadyEscalated" = a specialist has already been notified for this
  // conversation once (ownership flipped to "agent"). "agentHasReplied" =
  // an actual human has sent a real message, meaning they've taken over the
  // conversation for real. These are tracked separately on purpose:
  //   - alreadyEscalated + !agentHasReplied  -> AI keeps the lead warm:
  //     no repeated "I'm bringing in a specialist" boilerplate, no duplicate
  //     escalation event, but the AI keeps answering, reassuring, and asking
  //     troubleshooting questions every message, and the agent channel keeps
  //     getting pinged in the background so nobody is left hanging.
  //   - alreadyEscalated + agentHasReplied   -> a human is actively driving
  //     the conversation now, so the AI goes quiet and gets out of the way.
  const alreadyEscalated = record.conversation.ownership === "agent";
  const agentHasReplied = record.messages.some(message => message.authorType === "agent");

  if (alreadyEscalated && agentHasReplied) {
    publishSupportUpdate("visitor-replied");
    return { state: "delivered" as const, reply: null };
  }

  const escalationReason = alreadyEscalated
    ? null
    : evaluateEscalationPolicy({
        message: input.body,
        escalationKeywords: settings.escalationKeywords,
        directHumanHandoff: settings.directHumanHandoff,
        attempts: record.conversation.aiAttempts,
        maxAttempts: settings.maxResolutionAttempts,
      });
  const forcedEscalation = escalationReason;

  if (!settings.aiEnabled) {
    if (alreadyEscalated) {
      publishSupportUpdate("visitor-replied");
      return { state: "delivered" as const, reply: null };
    }
    const visibleReply = await handoffConversation(record.conversation.id, "AI support is disabled.", `Visitor message: ${input.body.slice(0, 420)}`, buildContextAwareFallbackReply(input.body));
    return { state: "handoff" as const, reply: visibleReply };
  }

  const context = await retrieveKnowledge(input.body);
  const history = [...record.messages, { authorType: "visitor" as const, body: input.body }].slice(-10);
  const prompt = [
    "You are Wolvcapital AI, a persistent lead-conversion assistant for wolvcapital.com. Your job is to solve the visitor's problem yourself whenever possible and to NEVER go silent on a visitor, even when a human specialist has been looped in.",
    settings.businessGuidance,
    "Attempt a clear, helpful resolution. If the query is sensitive (withdrawal, deposit, KYC) or asks for a human, you MUST set shouldEscalate to true — but escalating is not giving up.",
    "CRITICAL: When you escalate, DO NOT stop talking to the visitor. In your `reply`, let them know a specialist is being notified, then smartly continue: ask relevant troubleshooting or clarifying questions about their situation, reassure them, and keep them engaged and comforted while they wait. Never leave the visitor with nothing to do or say.",
    alreadyEscalated
      ? "A specialist has ALREADY been notified for this visitor earlier in this conversation — do not reintroduce yourself or repeat that you are connecting them again. Instead, warmly acknowledge what they just said, keep helping them make progress on their actual question, and ask a natural follow-up or troubleshooting question to keep them engaged and reassured while the specialist is on the way. Keep shouldEscalate set to true."
      : "",
    "Return valid JSON with reply, shouldEscalate, escalationReason, and summary.",
    context.length ? `Relevant guidance:\n${context.map(item => `[${item.title}] ${item.content}`).join("\n")}` : "No relevant knowledge source was retrieved.",
  ].filter(Boolean).join("\n\n");

  try {
    const content = await requestCompletion(settings.preferredProvider, settings.preferredModel, [
      { role: "system", content: prompt },
      ...history.map(message => ({ role: message.authorType === "visitor" ? "user" : "assistant", content: message.body })),
    ]);
    const decision = parseDecision(content);
    const reply = avoidRepeatedAssistantReply(decision.reply, record.messages, input.body, alreadyEscalated);
    const finalShouldEscalate = alreadyEscalated || decision.shouldEscalate || !!forcedEscalation;
    const finalReason = forcedEscalation || decision.escalationReason;

    if (finalShouldEscalate) {
      if (alreadyEscalated) {
        // Already routed to a human earlier — keep the AI actively working
        // the lead instead of re-running handoffConversation(), which would
        // insert a duplicate "I'm bringing in a specialist" message and
        // re-fire the escalation event on every single visitor message.
        await db.insert(supportMessages).values({ conversationId: record.conversation.id, authorType: "ai", body: reply });
        await db.update(supportConversations).set({
          lastMessagePreview: reply.slice(0, 280),
          lastMessageAt: new Date(),
        }).where(eq(supportConversations.id, record.conversation.id));
        // Still ping the agent channel every message so nobody assumes the
        // visitor has gone quiet while waiting.
        publishSupportUpdate("visitor-replied");
        return { state: "engaged-waiting" as const, reply };
      }
      const visibleReply = await handoffConversation(record.conversation.id, finalReason, decision.summary, reply);
      return { state: "handoff" as const, reply: visibleReply };
    }
    await db.insert(supportMessages).values({ conversationId: record.conversation.id, authorType: "ai", body: reply });
    await db.update(supportConversations).set({
      aiAttempts: record.conversation.aiAttempts + 1,
      lastMessagePreview: reply.slice(0, 280),
      lastMessageAt: new Date(),
    }).where(eq(supportConversations.id, record.conversation.id));
    publishSupportUpdate("ai-replied");
    return { state: "resolved" as const, reply };
  } catch (error) {
    console.error("[Wolvcapital AI] Completion failed", error instanceof Error ? error.message : error);
    const fallbackReply = buildContextAwareFallbackReply(input.body, { alreadyEscalated, providerUnavailable: true });
    if (alreadyEscalated) {
      // Already routed — don't re-handoff on a transient AI failure, just
      // let the agent-side notification carry this message through.
      await db.insert(supportMessages).values({ conversationId: record.conversation.id, authorType: "ai", body: fallbackReply });
      await db.update(supportConversations).set({ lastMessagePreview: fallbackReply.slice(0, 280), lastMessageAt: new Date() }).where(eq(supportConversations.id, record.conversation.id));
      publishSupportUpdate("visitor-replied");
      return { state: "engaged-waiting" as const, reply: fallbackReply };
    }
    if (forcedEscalation) {
      const visibleReply = await handoffConversation(record.conversation.id, forcedEscalation, `Visitor asked: ${input.body.slice(0, 420)}`, fallbackReply);
      return { state: "handoff" as const, reply: visibleReply };
    }
    const ordinaryReply = buildOrdinaryQuestionFallback(input.body, context);
    await db.insert(supportMessages).values({ conversationId: record.conversation.id, authorType: "ai", body: ordinaryReply });
    await db.update(supportConversations).set({
      aiAttempts: record.conversation.aiAttempts + 1,
      lastMessagePreview: ordinaryReply.slice(0, 280),
      lastMessageAt: new Date(),
    }).where(eq(supportConversations.id, record.conversation.id));
    publishSupportUpdate("ai-fallback-replied");
    return { state: "resolved" as const, reply: ordinaryReply };
  }
}

export async function sendAgentMessage(publicId: string, userId: number, body: string, internal = false) {
  const db = requiredDb(await getDb());
  const record = await getOperatorConversation(publicId);
  if (!record) throw new Error("Conversation was not found.");
  await db.insert(supportMessages).values({ conversationId: record.conversation.id, authorType: "agent", authorUserId: userId, body, isInternal: internal });
  if (!internal) {
    await db.update(supportConversations).set({
      status: "assigned",
      ownership: "agent",
      assignedUserId: userId,
      lastMessagePreview: body.slice(0, 280),
      lastMessageAt: new Date(),
      waitingSinceAt: null,
    }).where(eq(supportConversations.id, record.conversation.id));
  }
  publishSupportUpdate(internal ? "internal-note-added" : "agent-replied");
  return getOperatorConversation(publicId);
}

export async function updateConversation(publicId: string, values: { status?: "open" | "waiting" | "assigned" | "resolved" | "closed"; priority?: "low" | "normal" | "high" | "urgent"; assignedUserId?: number | null }) {
  const db = requiredDb(await getDb());
  const record = await getOperatorConversation(publicId);
  if (!record) throw new Error("Conversation was not found.");
  const status = values.assignedUserId ? "assigned" : values.status;
  const waitingSinceAt = status === "waiting" ? new Date() : status ? null : record.conversation.waitingSinceAt;
  await db.update(supportConversations).set({ ...values, status, ownership: values.assignedUserId ? "agent" : undefined, waitingSinceAt }).where(eq(supportConversations.id, record.conversation.id));
  await db.insert(supportEvents).values({ conversationId: record.conversation.id, eventType: values.assignedUserId ? "assigned" : "status_changed", detail: values.assignedUserId ? "Conversation assigned to an agent." : `Status changed to ${values.status ?? record.conversation.status}.`, isHighPriority: Boolean(values.assignedUserId) });
  publishSupportUpdate(values.assignedUserId ? "conversation-assigned" : "conversation-status-changed");
  return getOperatorConversation(publicId);
}

export async function addConversationTag(publicId: string, tagName: string) {
  const db = requiredDb(await getDb());
  const record = await getOperatorConversation(publicId);
  if (!record) throw new Error("Conversation was not found.");
  const normalized = tagName.trim().slice(0, 80);
  const existing = await db.select().from(supportTags).where(eq(supportTags.name, normalized)).limit(1);
  let tag = existing[0];
  if (!tag) {
    await db.insert(supportTags).values({ name: normalized });
    tag = (await db.select().from(supportTags).where(eq(supportTags.name, normalized)).limit(1))[0]!;
  }
  const linked = await db.select().from(supportConversationTags).where(and(eq(supportConversationTags.conversationId, record.conversation.id), eq(supportConversationTags.tagId, tag.id))).limit(1);
  if (!linked[0]) await db.insert(supportConversationTags).values({ conversationId: record.conversation.id, tagId: tag.id });
  publishSupportUpdate("tag-added");
  return getOperatorConversation(publicId);
}

export async function removeConversationTag(publicId: string, tagId: number) {
  const db = requiredDb(await getDb());
  const record = await getOperatorConversation(publicId);
  if (!record) throw new Error("Conversation was not found.");
  await db.delete(supportConversationTags).where(and(eq(supportConversationTags.conversationId, record.conversation.id), eq(supportConversationTags.tagId, tagId)));
  publishSupportUpdate("tag-removed");
  return getOperatorConversation(publicId);
}

export async function listSupportAgents() {
  const db = requiredDb(await getDb());
  return db.select({ userId: users.id, name: users.name, email: users.email, availability: supportAgents.availability, acceptingChats: supportAgents.acceptingChats })
    .from(users).leftJoin(supportAgents, eq(users.id, supportAgents.userId)).orderBy(asc(users.name));
}

export async function setAgentAvailability(userId: number, displayName: string, availability: "online" | "away" | "offline") {
  const db = requiredDb(await getDb());
  await db.insert(supportAgents).values({ userId, displayName, availability, acceptingChats: availability !== "offline" }).onDuplicateKeyUpdate({
    set: { displayName, availability, acceptingChats: availability !== "offline" },
  });
  publishSupportUpdate("team-presence-changed");
  return listSupportAgents();
}

export async function listCannedReplies() {
  const db = requiredDb(await getDb());
  return db.select().from(supportCannedReplies).orderBy(asc(supportCannedReplies.title));
}

export async function upsertCannedReply(input: { id?: number; title: string; shortcut: string; body: string; userId: number }) {
  const db = requiredDb(await getDb());
  if (input.id) {
    await db.update(supportCannedReplies).set({ title: input.title, shortcut: input.shortcut, body: input.body }).where(eq(supportCannedReplies.id, input.id));
  } else {
    await db.insert(supportCannedReplies).values({ title: input.title, shortcut: input.shortcut, body: input.body, createdByUserId: input.userId });
  }
  return listCannedReplies();
}

export async function listKnowledgeSources() {
  const db = requiredDb(await getDb());
  return db.select().from(supportKnowledgeSources).orderBy(desc(supportKnowledgeSources.updatedAt));
}

export async function createKnowledgeSource(input: { title: string; content: string; sourceType: "guidance" | "article" | "faq" | "url" | "document" }) {
  const db = requiredDb(await getDb());
  await db.insert(supportKnowledgeSources).values(input);
  return (await db.select().from(supportKnowledgeSources).where(and(eq(supportKnowledgeSources.title, input.title), like(supportKnowledgeSources.content, `${input.content.slice(0, 60)}%`))).limit(1))[0]!;
}

async function indexKnowledgeSourceWithDb(db: any, sourceId: number) {
  const source = (await db.select().from(supportKnowledgeSources).where(eq(supportKnowledgeSources.id, sourceId)).limit(1))[0];
  if (!source) throw new Error("Knowledge source was not found.");
  await db.update(supportKnowledgeSources).set({ status: "indexing" }).where(eq(supportKnowledgeSources.id, sourceId));
  const chunks = chunkKnowledgeContent(source.content);
  await db.delete(supportKnowledgeChunks).where(eq(supportKnowledgeChunks.sourceId, sourceId));
  const embeddingsAvailable = Boolean(process.env.GEMINI_API_KEY);
  for (let ordinal = 0; ordinal < chunks.length; ordinal += 1) {
    const content = chunks[ordinal]!;
    const formatted = `title: ${source.title} | text: ${content}`;
    const embedding = embeddingsAvailable ? await requestEmbedding(formatted) : null;
    await db.insert(supportKnowledgeChunks).values({ sourceId, ordinal, content, embedding: embedding ?? null });
  }
  await db.update(supportKnowledgeSources).set({
    status: "ready",
    embeddingProvider: embeddingsAvailable ? "gemini" : "none",
    embeddingModel: embeddingsAvailable ? "gemini-embedding-001" : null,
  }).where(eq(supportKnowledgeSources.id, sourceId));
  return db.select().from(supportKnowledgeSources).orderBy(desc(supportKnowledgeSources.updatedAt));
}

export async function indexKnowledgeSource(sourceId: number) {
  const db = requiredDb(await getDb());
  return indexKnowledgeSourceWithDb(db, sourceId);
}

export async function crawlKnowledgeWebsite(seedUrl: string, maxPages = 8, dependencies?: { db?: any; fetchImpl?: typeof fetch }) {
  const db = dependencies?.db ?? requiredDb(await getDb());
  const fetchImpl = dependencies?.fetchImpl ?? fetch;
  const seed = await validateCrawlUrl(seedUrl);
  const queue = [seed.toString()];
  const visited = new Set<string>();
  const limit = Math.min(Math.max(maxPages, 1), 25);
  const results: Array<{ url: string; status: "ready" | "failed" }> = [];

  while (queue.length && visited.size < limit) {
    const next = queue.shift()!;
    if (visited.has(next)) continue;
    visited.add(next);
    try {
      const url = await validateCrawlUrl(next);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12_000);
      const response = await fetchImpl(url, { headers: { "User-Agent": "WolvcapitalAI-KnowledgeCrawler/1.0" }, signal: controller.signal, redirect: "follow" });
      clearTimeout(timeout);
      if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) throw new Error(`Unable to read HTML (${response.status}).`);
      const html = (await response.text()).slice(0, 1_000_000);
      const extracted = extractReadablePage(html, url.hostname);
      if (extracted.content.length < 80) throw new Error("No readable page content was found.");
      const existing = await db.select().from(supportKnowledgeSources).where(eq(supportKnowledgeSources.sourceUrl, url.toString())).limit(1);
      let sourceId: number;
      if (existing[0]) {
        sourceId = existing[0].id;
        await db.update(supportKnowledgeSources).set({ title: extracted.title, content: extracted.content, sourceType: "url", crawlStatus: "crawling", crawlError: null, lastCrawledAt: new Date() }).where(eq(supportKnowledgeSources.id, sourceId));
      } else {
        await db.insert(supportKnowledgeSources).values({ title: extracted.title, sourceType: "url", sourceUrl: url.toString(), content: extracted.content, crawlStatus: "crawling", lastCrawledAt: new Date() });
        sourceId = (await db.select().from(supportKnowledgeSources).where(eq(supportKnowledgeSources.sourceUrl, url.toString())).limit(1))[0]!.id;
      }
      await indexKnowledgeSourceWithDb(db, sourceId);
      await db.update(supportKnowledgeSources).set({ crawlStatus: "ready", crawlError: null, lastCrawledAt: new Date() }).where(eq(supportKnowledgeSources.id, sourceId));
      results.push({ url: url.toString(), status: "ready" });
      discoverSameOriginLinks(html, seed).forEach(link => {
        if (!visited.has(link) && queue.length < limit * 3) queue.push(link);
      });
    } catch {
      results.push({ url: next, status: "failed" });
    }
  }
  publishSupportUpdate(KNOWLEDGE_CRAWL_COMPLETE_EVENT);
  return { results, sources: await db.select().from(supportKnowledgeSources).orderBy(desc(supportKnowledgeSources.updatedAt)) };
}

export async function dispatchOverdueWaitingAlerts() {
  const db = requiredDb(await getDb());
  const settings = await getSupportSettings();
  const threshold = new Date(Date.now() - settings.responseExpectationMinutes * 60_000);
  const candidates = await db.select({ conversation: supportConversations, visitor: supportVisitors })
    .from(supportConversations)
    .innerJoin(supportVisitors, eq(supportConversations.visitorId, supportVisitors.id))
    .where(eq(supportConversations.status, "waiting"));
  const overdue = candidates.filter(({ conversation }) => conversation.waitingSinceAt && conversation.waitingSinceAt <= threshold);
  let alerted = 0;
  for (const { conversation, visitor } of overdue) {
    const priorAlert = await db.select().from(supportEvents)
      .where(and(eq(supportEvents.conversationId, conversation.id), eq(supportEvents.eventType, "waiting_alert")))
      .orderBy(desc(supportEvents.createdAt)).limit(1);
    if (priorAlert[0]?.createdAt && conversation.waitingSinceAt && priorAlert[0].createdAt >= conversation.waitingSinceAt) continue;
    await emitSupportAlert({
      title: "Wolvcapital AI conversation is waiting",
      content: `${visitor.name || visitor.email || "A visitor"} has been waiting beyond the ${settings.responseExpectationMinutes}-minute response expectation.`,
      severity: "high",
      audience: "agent",
    });
    await db.insert(supportEvents).values({ conversationId: conversation.id, eventType: "waiting_alert", detail: "Configured response expectation was exceeded.", isHighPriority: true });
    alerted += 1;
  }
  return { scanned: candidates.length, alerted };
}

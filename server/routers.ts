import { z } from "zod";
import { emitSupportAlert } from "./alerting";
import { operatorProcedure, publicProcedure, router } from "./_core/trpc";
import {
  addConversationTag,
  crawlKnowledgeWebsite,
  createWidgetConversation,
  getOperatorConversation,
  getOrCreatePortableOperator,
  getSupportSettings,
  getWidgetConversation,
  indexKnowledgeSource,
  listCannedReplies,
  listKnowledgeSources,
  listSupportAgents,
  listSupportConversations,
  markOperatorRead,
  markWidgetRead,
  recordWidgetNavigation,
  removeConversationTag,
  saveWidgetDiagnostics,
  sendAgentMessage,
  sendWidgetMessage,
  setAgentAvailability,
  setOperatorTyping,
  setWidgetTyping,
  updateConversation,
  updateSupportSettings,
  updateWidgetVisitor,
  upsertCannedReply,
} from "./support";

const publicConversationInput = z.object({ publicId: z.string().min(8), visitorKey: z.string().min(8) });
const statusSchema = z.enum(["open", "waiting", "assigned", "resolved", "closed"]);
const prioritySchema = z.enum(["low", "normal", "high", "urgent"]);

export async function getClientDiagnostics(req: { headers: Record<string, string | string[] | undefined>; socket?: { remoteAddress?: string } }) {
  const forwarded = req.headers["x-forwarded-for"];
  const ipAddress = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() || req.socket?.remoteAddress;
  const countryCode = (Array.isArray(req.headers["cf-ipcountry"]) ? req.headers["cf-ipcountry"][0] : req.headers["cf-ipcountry"]) || (Array.isArray(req.headers["x-vercel-ip-country"]) ? req.headers["x-vercel-ip-country"][0] : req.headers["x-vercel-ip-country"]);
  const regionName = (Array.isArray(req.headers["x-vercel-ip-country-region"]) ? req.headers["x-vercel-ip-country-region"][0] : req.headers["x-vercel-ip-country-region"]) || (Array.isArray(req.headers["cf-region"]) ? req.headers["cf-region"][0] : req.headers["cf-region"]);
  // Intentionally no third-party geolocation lookup here. Country/region are
  // only ever read from headers your own CDN/edge (Cloudflare, Vercel)
  // already attaches to the request — nothing about the visitor's IP is
  // ever sent to an outside service. If those headers aren't present, the
  // IP is simply stored on its own with no country resolved.
  let countryName: string | undefined;
  try { if (countryCode && countryCode !== "XX") countryName = new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode); } catch {}
  return { ipAddress, countryCode: countryCode === "XX" ? undefined : countryCode, countryName, regionName };
}

async function resolveOperatorUser(user: { id: number; name: string | null } | null) {
  return user ?? getOrCreatePortableOperator();
}

export const appRouter = router({
  widget: router({
    settings: publicProcedure.query(async () => {
      const settings = await getSupportSettings();
      return {
        businessName: settings.businessName,
        welcomeTitle: settings.welcomeTitle,
        welcomeBody: settings.welcomeBody,
        offlineMessage: settings.offlineMessage,
        brandColor: settings.brandColor,
        widgetPosition: settings.widgetPosition,
      };
    }),
    open: publicProcedure.input(z.object({
      visitorKey: z.string().min(8),
      pageUrl: z.string().max(1000).optional(),
      referrer: z.string().max(1000).optional(),
      locale: z.string().max(32).optional(),
      name: z.string().max(160).optional(),
      email: z.string().email().max(320).optional(),
    })).mutation(async ({ input }) => {
      const result = await createWidgetConversation(input);
      const settings = await getSupportSettings();
      if (result.created && settings.alertOnVisitorArrival) {
        await emitSupportAlert({ title: "Visitor opened Wolvcapital AI", content: `A new visitor opened support from ${input.pageUrl ?? "an unknown page"}.`, severity: "info", audience: "owner" });
      }
      return result.conversation;
    }),
    conversation: publicProcedure.input(publicConversationInput).query(({ input }) => getWidgetConversation(input.publicId, input.visitorKey)),
    identify: publicProcedure.input(publicConversationInput.extend({ name: z.string().min(1).max(160).optional(), email: z.string().email().max(320).optional() })).mutation(({ input }) => updateWidgetVisitor(input.publicId, input.visitorKey, input)),
    // No consent gate: this only ever records first-party data (the
    // visitor's IP as seen by this server, plus country/region already
    // provided by your own CDN/edge headers). Nothing is sent to a third
    // party, so this is treated the same as ordinary server access logging.
    diagnostics: publicProcedure.input(publicConversationInput).mutation(async ({ ctx, input }) => saveWidgetDiagnostics(input.publicId, input.visitorKey, await getClientDiagnostics(ctx.req))),
    navigation: publicProcedure.input(publicConversationInput.extend({ pageUrl: z.string().url().max(1000), pageTitle: z.string().max(300).optional(), navigationType: z.enum(["open", "navigate", "return"]).optional() })).mutation(({ input }) => recordWidgetNavigation(input.publicId, input.visitorKey, input)),
    typing: publicProcedure.input(publicConversationInput.extend({ active: z.boolean() })).mutation(({ input }) => setWidgetTyping(input.publicId, input.visitorKey, input.active)),
    read: publicProcedure.input(publicConversationInput).mutation(({ input }) => markWidgetRead(input.publicId, input.visitorKey)),
    send: publicProcedure.input(publicConversationInput.extend({ body: z.string().trim().min(1).max(6000) })).mutation(async ({ input }) => {
      const result = await sendWidgetMessage(input);
      if (result.state === "handoff") {
        await emitSupportAlert({ title: "Wolvcapital AI needs a human agent", content: "A visitor conversation was escalated and is now waiting for human support.", severity: "high", audience: "agent" });
      }
      if (result.state === "engaged-waiting") {
        // The visitor is still waiting on a specialist and just sent another
        // message. The AI is keeping them engaged, but agents still get a
        // persistent nudge every time so nobody assumes the queue is idle.
        await emitSupportAlert({ title: "Visitor still waiting for a specialist", content: "A visitor is engaged with Wolvcapital AI while waiting for human support — jump in when you can.", severity: "info", audience: "agent" });
      }
      return result;
    }),
  }),
  operator: router({
    list: operatorProcedure.input(z.object({ search: z.string().max(120).optional() })).query(({ input }) => listSupportConversations(input.search)),
    conversation: operatorProcedure.input(z.object({ publicId: z.string().min(8) })).query(({ input }) => getOperatorConversation(input.publicId)),
    send: operatorProcedure.input(z.object({ publicId: z.string().min(8), body: z.string().trim().min(1).max(6000), internal: z.boolean().optional() })).mutation(async ({ ctx, input }) => {
      const user = await resolveOperatorUser(ctx.user);
      return sendAgentMessage(input.publicId, user.id, input.body, input.internal);
    }),
    typing: operatorProcedure.input(z.object({ publicId: z.string().min(8), active: z.boolean() })).mutation(({ input }) => setOperatorTyping(input.publicId, input.active)),
    read: operatorProcedure.input(z.object({ publicId: z.string().min(8) })).mutation(({ input }) => markOperatorRead(input.publicId)),
    update: operatorProcedure.input(z.object({
      publicId: z.string().min(8),
      status: statusSchema.optional(),
      priority: prioritySchema.optional(),
      assignedUserId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ input }) => {
      const result = await updateConversation(input.publicId, input);
      if (input.assignedUserId || input.priority === "urgent") {
        await emitSupportAlert({ title: "Wolvcapital AI conversation updated", content: input.assignedUserId ? "A conversation was assigned to an agent." : "A conversation was marked urgent.", severity: input.priority === "urgent" ? "urgent" : "high", audience: input.assignedUserId ? "agent" : "owner" });
      }
      return result;
    }),
    addTag: operatorProcedure.input(z.object({ publicId: z.string().min(8), name: z.string().trim().min(1).max(80) })).mutation(({ input }) => addConversationTag(input.publicId, input.name)),
    removeTag: operatorProcedure.input(z.object({ publicId: z.string().min(8), tagId: z.number().int().positive() })).mutation(({ input }) => removeConversationTag(input.publicId, input.tagId)),
  }),
  team: router({
    list: operatorProcedure.query(() => listSupportAgents()),
    setAvailability: operatorProcedure.input(z.object({ availability: z.enum(["online", "away", "offline"]) })).mutation(async ({ ctx, input }) => {
      const user = await resolveOperatorUser(ctx.user);
      return setAgentAvailability(user.id, user.name || "Wolvcapital operator", input.availability);
    }),
  }),
  settings: router({
    get: operatorProcedure.query(() => getSupportSettings()),
    update: operatorProcedure.input(z.object({
      businessName: z.string().min(2).max(120).optional(),
      websiteUrl: z.string().url().max(500).optional(),
      welcomeTitle: z.string().min(2).max(160).optional(),
      welcomeBody: z.string().min(2).max(4000).optional(),
      offlineMessage: z.string().min(2).max(4000).optional(),
      brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      widgetPosition: z.enum(["left", "right"]).optional(),
      aiEnabled: z.boolean().optional(),
      preferredProvider: z.enum(["groq", "gemini"]).optional(),
      preferredModel: z.string().min(2).max(120).optional(),
      businessGuidance: z.string().min(10).max(10000).optional(),
      escalationKeywords: z.string().max(2000).optional(),
      directHumanHandoff: z.boolean().optional(),
      maxResolutionAttempts: z.number().int().min(1).max(8).optional(),
      responseExpectationMinutes: z.number().int().min(1).max(240).optional(),
      alertOnVisitorArrival: z.boolean().optional(),
    })).mutation(({ input }) => updateSupportSettings(input)),
  }),
  knowledge: router({
    list: operatorProcedure.query(() => listKnowledgeSources()),
    index: operatorProcedure.input(z.object({ sourceId: z.number().int().positive() })).mutation(({ input }) => indexKnowledgeSource(input.sourceId)),
    crawl: operatorProcedure.input(z.object({ url: z.string().url().max(1000), maxPages: z.number().int().min(1).max(25).default(8) })).mutation(({ input }) => crawlKnowledgeWebsite(input.url, input.maxPages)),
  }),
  cannedReplies: router({
    list: operatorProcedure.query(() => listCannedReplies()),
    upsert: operatorProcedure.input(z.object({ id: z.number().int().positive().optional(), title: z.string().min(2).max(120), shortcut: z.string().min(2).max(64), body: z.string().min(2).max(6000) })).mutation(async ({ ctx, input }) => {
      const user = await resolveOperatorUser(ctx.user);
      return upsertCannedReply({ ...input, userId: user.id });
    }),
  }),
  access: router({
    verify: operatorProcedure.query(({ ctx }) => ({ success: true, mode: ctx.user ? "session" : "portable-token" })),
  }),
});

export type AppRouter = typeof appRouter;

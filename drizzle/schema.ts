import { boolean, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const conversationStatuses = ["open", "waiting", "assigned", "resolved", "closed"] as const;
export const conversationPriorities = ["low", "normal", "high", "urgent"] as const;
export const messageAuthors = ["visitor", "ai", "agent", "system"] as const;
export const availabilityStates = ["online", "away", "offline"] as const;
export const knowledgeStates = ["draft", "ready", "indexing", "error"] as const;

export const supportSettings = mysqlTable("supportSettings", {
  id: int("id").autoincrement().primaryKey(),
  businessName: varchar("businessName", { length: 120 }).notNull().default("Wolvcapital"),
  websiteUrl: varchar("websiteUrl", { length: 500 }).notNull().default("https://wolvcapital.com"),
  welcomeTitle: varchar("welcomeTitle", { length: 160 }).notNull().default("Welcome to Wolvcapital AI"),
  welcomeBody: text("welcomeBody").notNull(),
  offlineMessage: text("offlineMessage").notNull(),
  brandColor: varchar("brandColor", { length: 16 }).notNull().default("#23d9be"),
  widgetPosition: mysqlEnum("widgetPosition", ["left", "right"]).notNull().default("right"),
  aiEnabled: boolean("aiEnabled").notNull().default(true),
  preferredProvider: mysqlEnum("preferredProvider", ["groq", "gemini"]).notNull().default("groq"),
  preferredModel: varchar("preferredModel", { length: 120 }).notNull().default("llama-3.3-70b-versatile"),
  businessGuidance: text("businessGuidance").notNull(),
  escalationKeywords: text("escalationKeywords").notNull(),
  directHumanHandoff: boolean("directHumanHandoff").notNull().default(true),
  maxResolutionAttempts: int("maxResolutionAttempts").notNull().default(3),
  responseExpectationMinutes: int("responseExpectationMinutes").notNull().default(5),
  alertOnVisitorArrival: boolean("alertOnVisitorArrival").notNull().default(true),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const supportAgents = mysqlTable("supportAgents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id),
  displayName: varchar("displayName", { length: 120 }).notNull(),
  availability: mysqlEnum("availability", availabilityStates).notNull().default("offline"),
  acceptingChats: boolean("acceptingChats").notNull().default(true),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const supportVisitors = mysqlTable("supportVisitors", {
  id: int("id").autoincrement().primaryKey(),
  externalId: varchar("externalId", { length: 96 }).notNull().unique(),
  name: varchar("name", { length: 160 }),
  email: varchar("email", { length: 320 }),
  firstSeenAt: timestamp("firstSeenAt").defaultNow().notNull(),
  lastSeenAt: timestamp("lastSeenAt").defaultNow().onUpdateNow().notNull(),
  currentPage: varchar("currentPage", { length: 1000 }),
  referrer: varchar("referrer", { length: 1000 }),
  locale: varchar("locale", { length: 32 }),
  ipAddress: varchar("ipAddress", { length: 64 }),
  countryCode: varchar("countryCode", { length: 8 }),
  countryName: varchar("countryName", { length: 120 }),
  regionName: varchar("regionName", { length: 160 }),
  diagnosticConsentAt: timestamp("diagnosticConsentAt"),
});

export const supportPageViews = mysqlTable("supportPageViews", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").notNull().references(() => supportConversations.id),
  visitorId: int("visitorId").notNull().references(() => supportVisitors.id),
  pageUrl: varchar("pageUrl", { length: 1000 }).notNull(),
  pageTitle: varchar("pageTitle", { length: 300 }),
  navigationType: mysqlEnum("navigationType", ["open", "navigate", "return"]).notNull().default("navigate"),
  visitedAt: timestamp("visitedAt").defaultNow().notNull(),
});

export const supportConversations = mysqlTable("supportConversations", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 32 }).notNull().unique(),
  visitorId: int("visitorId").notNull().references(() => supportVisitors.id),
  subject: varchar("subject", { length: 240 }).notNull().default("New support conversation"),
  status: mysqlEnum("status", conversationStatuses).notNull().default("open"),
  priority: mysqlEnum("priority", conversationPriorities).notNull().default("normal"),
  ownership: mysqlEnum("ownership", ["ai", "agent"]).notNull().default("ai"),
  assignedUserId: int("assignedUserId").references(() => users.id),
  sourcePage: varchar("sourcePage", { length: 1000 }),
  lastMessagePreview: varchar("lastMessagePreview", { length: 280 }),
  aiAttempts: int("aiAttempts").notNull().default(0),
  escalationReason: varchar("escalationReason", { length: 500 }),
  handoffSummary: text("handoffSummary"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastMessageAt: timestamp("lastMessageAt").defaultNow().notNull(),
  waitingSinceAt: timestamp("waitingSinceAt"),
  visitorLastReadAt: timestamp("visitorLastReadAt"),
  operatorLastReadAt: timestamp("operatorLastReadAt"),
});

export const supportMessages = mysqlTable("supportMessages", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").notNull().references(() => supportConversations.id),
  authorType: mysqlEnum("authorType", messageAuthors).notNull(),
  authorUserId: int("authorUserId").references(() => users.id),
  body: text("body").notNull(),
  isInternal: boolean("isInternal").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const supportTags = mysqlTable("supportTags", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  color: varchar("color", { length: 16 }).notNull().default("#8b5cf6"),
});

export const supportConversationTags = mysqlTable("supportConversationTags", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").notNull().references(() => supportConversations.id),
  tagId: int("tagId").notNull().references(() => supportTags.id),
});

export const supportCannedReplies = mysqlTable("supportCannedReplies", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 120 }).notNull(),
  shortcut: varchar("shortcut", { length: 64 }).notNull().unique(),
  body: text("body").notNull(),
  createdByUserId: int("createdByUserId").references(() => users.id),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const supportKnowledgeSources = mysqlTable("supportKnowledgeSources", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 240 }).notNull(),
  sourceType: mysqlEnum("sourceType", ["guidance", "article", "faq", "url", "document"]).notNull().default("article"),
  sourceUrl: varchar("sourceUrl", { length: 1000 }),
  content: text("content").notNull(),
  status: mysqlEnum("status", knowledgeStates).notNull().default("draft"),
  crawlStatus: mysqlEnum("crawlStatus", ["idle", "crawling", "ready", "failed"]).notNull().default("idle"),
  crawlError: text("crawlError"),
  lastCrawledAt: timestamp("lastCrawledAt"),
  embeddingProvider: mysqlEnum("embeddingProvider", ["gemini", "none"]).notNull().default("none"),
  embeddingModel: varchar("embeddingModel", { length: 120 }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const supportKnowledgeChunks = mysqlTable("supportKnowledgeChunks", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: int("sourceId").notNull().references(() => supportKnowledgeSources.id),
  ordinal: int("ordinal").notNull(),
  content: text("content").notNull(),
  embedding: json("embedding"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const supportEvents = mysqlTable("supportEvents", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").references(() => supportConversations.id),
  eventType: varchar("eventType", { length: 80 }).notNull(),
  detail: varchar("detail", { length: 500 }).notNull(),
  isHighPriority: boolean("isHighPriority").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SupportConversation = typeof supportConversations.$inferSelect;
export type SupportMessage = typeof supportMessages.$inferSelect;

CREATE TABLE `supportAgents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`displayName` varchar(120) NOT NULL,
	`availability` enum('online','away','offline') NOT NULL DEFAULT 'offline',
	`acceptingChats` boolean NOT NULL DEFAULT true,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `supportAgents_id` PRIMARY KEY(`id`),
	CONSTRAINT `supportAgents_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `supportCannedReplies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(120) NOT NULL,
	`shortcut` varchar(64) NOT NULL,
	`body` text NOT NULL,
	`createdByUserId` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `supportCannedReplies_id` PRIMARY KEY(`id`),
	CONSTRAINT `supportCannedReplies_shortcut_unique` UNIQUE(`shortcut`)
);
--> statement-breakpoint
CREATE TABLE `supportConversationTags` (
	`id` int AUTO_INCREMENT NOT NULL,
	`conversationId` int NOT NULL,
	`tagId` int NOT NULL,
	CONSTRAINT `supportConversationTags_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supportConversations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicId` varchar(32) NOT NULL,
	`visitorId` int NOT NULL,
	`subject` varchar(240) NOT NULL DEFAULT 'New support conversation',
	`status` enum('open','waiting','assigned','resolved','closed') NOT NULL DEFAULT 'open',
	`priority` enum('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
	`ownership` enum('ai','agent') NOT NULL DEFAULT 'ai',
	`assignedUserId` int,
	`sourcePage` varchar(1000),
	`lastMessagePreview` varchar(280),
	`aiAttempts` int NOT NULL DEFAULT 0,
	`escalationReason` varchar(500),
	`handoffSummary` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastMessageAt` timestamp NOT NULL DEFAULT (now()),
	`waitingSinceAt` timestamp,
	CONSTRAINT `supportConversations_id` PRIMARY KEY(`id`),
	CONSTRAINT `supportConversations_publicId_unique` UNIQUE(`publicId`)
);
--> statement-breakpoint
CREATE TABLE `supportEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`conversationId` int,
	`eventType` varchar(80) NOT NULL,
	`detail` varchar(500) NOT NULL,
	`isHighPriority` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `supportEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supportKnowledgeChunks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` int NOT NULL,
	`ordinal` int NOT NULL,
	`content` text NOT NULL,
	`embedding` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `supportKnowledgeChunks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supportKnowledgeSources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(240) NOT NULL,
	`sourceType` enum('guidance','article','faq','url','document') NOT NULL DEFAULT 'article',
	`content` text NOT NULL,
	`status` enum('draft','ready','indexing','error') NOT NULL DEFAULT 'draft',
	`embeddingProvider` enum('gemini','none') NOT NULL DEFAULT 'none',
	`embeddingModel` varchar(120),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `supportKnowledgeSources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supportMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`conversationId` int NOT NULL,
	`authorType` enum('visitor','ai','agent','system') NOT NULL,
	`authorUserId` int,
	`body` text NOT NULL,
	`isInternal` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `supportMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supportSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`businessName` varchar(120) NOT NULL DEFAULT 'Wolvcapital',
	`websiteUrl` varchar(500) NOT NULL DEFAULT 'https://wolvcapital.com',
	`welcomeTitle` varchar(160) NOT NULL DEFAULT 'Welcome to Wolvcapital AI',
	`welcomeBody` text NOT NULL,
	`offlineMessage` text NOT NULL,
	`brandColor` varchar(16) NOT NULL DEFAULT '#23d9be',
	`widgetPosition` enum('left','right') NOT NULL DEFAULT 'right',
	`aiEnabled` boolean NOT NULL DEFAULT true,
	`preferredProvider` enum('groq','gemini') NOT NULL DEFAULT 'groq',
	`preferredModel` varchar(120) NOT NULL DEFAULT 'llama-3.3-70b-versatile',
	`businessGuidance` text NOT NULL,
	`escalationKeywords` text NOT NULL,
	`directHumanHandoff` boolean NOT NULL DEFAULT true,
	`maxResolutionAttempts` int NOT NULL DEFAULT 3,
	`responseExpectationMinutes` int NOT NULL DEFAULT 5,
	`alertOnVisitorArrival` boolean NOT NULL DEFAULT true,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `supportSettings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supportTags` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(80) NOT NULL,
	`color` varchar(16) NOT NULL DEFAULT '#8b5cf6',
	CONSTRAINT `supportTags_id` PRIMARY KEY(`id`),
	CONSTRAINT `supportTags_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `supportVisitors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(96) NOT NULL,
	`name` varchar(160),
	`email` varchar(320),
	`firstSeenAt` timestamp NOT NULL DEFAULT (now()),
	`lastSeenAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`currentPage` varchar(1000),
	`referrer` varchar(1000),
	`locale` varchar(32),
	CONSTRAINT `supportVisitors_id` PRIMARY KEY(`id`),
	CONSTRAINT `supportVisitors_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
ALTER TABLE `supportAgents` ADD CONSTRAINT `supportAgents_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportCannedReplies` ADD CONSTRAINT `supportCannedReplies_createdByUserId_users_id_fk` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportConversationTags` ADD CONSTRAINT `sc_tags_conv_fk` FOREIGN KEY (`conversationId`) REFERENCES `supportConversations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportConversationTags` ADD CONSTRAINT `supportConversationTags_tagId_supportTags_id_fk` FOREIGN KEY (`tagId`) REFERENCES `supportTags`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportConversations` ADD CONSTRAINT `supportConversations_visitorId_supportVisitors_id_fk` FOREIGN KEY (`visitorId`) REFERENCES `supportVisitors`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportConversations` ADD CONSTRAINT `supportConversations_assignedUserId_users_id_fk` FOREIGN KEY (`assignedUserId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportEvents` ADD CONSTRAINT `supportEvents_conversationId_supportConversations_id_fk` FOREIGN KEY (`conversationId`) REFERENCES `supportConversations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportKnowledgeChunks` ADD CONSTRAINT `supportKnowledgeChunks_sourceId_supportKnowledgeSources_id_fk` FOREIGN KEY (`sourceId`) REFERENCES `supportKnowledgeSources`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportMessages` ADD CONSTRAINT `supportMessages_conversationId_supportConversations_id_fk` FOREIGN KEY (`conversationId`) REFERENCES `supportConversations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportMessages` ADD CONSTRAINT `supportMessages_authorUserId_users_id_fk` FOREIGN KEY (`authorUserId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;

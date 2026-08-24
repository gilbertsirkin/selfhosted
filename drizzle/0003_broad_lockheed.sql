CREATE TABLE `supportPageViews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`conversationId` int NOT NULL,
	`visitorId` int NOT NULL,
	`pageUrl` varchar(1000) NOT NULL,
	`pageTitle` varchar(300),
	`navigationType` enum('open','navigate','return') NOT NULL DEFAULT 'navigate',
	`visitedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `supportPageViews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `supportVisitors` ADD `ipAddress` varchar(64);--> statement-breakpoint
ALTER TABLE `supportVisitors` ADD `countryCode` varchar(8);--> statement-breakpoint
ALTER TABLE `supportVisitors` ADD `countryName` varchar(120);--> statement-breakpoint
ALTER TABLE `supportVisitors` ADD `regionName` varchar(160);--> statement-breakpoint
ALTER TABLE `supportVisitors` ADD `diagnosticConsentAt` timestamp;--> statement-breakpoint
ALTER TABLE `supportPageViews` ADD CONSTRAINT `supportPageViews_conversationId_supportConversations_id_fk` FOREIGN KEY (`conversationId`) REFERENCES `supportConversations`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supportPageViews` ADD CONSTRAINT `supportPageViews_visitorId_supportVisitors_id_fk` FOREIGN KEY (`visitorId`) REFERENCES `supportVisitors`(`id`) ON DELETE no action ON UPDATE no action;
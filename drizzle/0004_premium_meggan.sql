ALTER TABLE `supportKnowledgeSources` ADD `sourceUrl` varchar(1000);--> statement-breakpoint
ALTER TABLE `supportKnowledgeSources` ADD `crawlStatus` enum('idle','crawling','ready','failed') DEFAULT 'idle' NOT NULL;--> statement-breakpoint
ALTER TABLE `supportKnowledgeSources` ADD `crawlError` text;--> statement-breakpoint
ALTER TABLE `supportKnowledgeSources` ADD `lastCrawledAt` timestamp;
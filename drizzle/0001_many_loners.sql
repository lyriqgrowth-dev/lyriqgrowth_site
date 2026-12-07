CREATE TABLE `growth_quote_assignments` (
	`quote_id` text PRIMARY KEY NOT NULL,
	`specialist_id` text NOT NULL,
	`assigned_at` text NOT NULL,
	FOREIGN KEY (`quote_id`) REFERENCES `growth_quotes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `growth_quote_assignments_specialist_idx` ON `growth_quote_assignments` (`specialist_id`,`assigned_at`);--> statement-breakpoint
CREATE TABLE `growth_quote_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`quote_id` text NOT NULL,
	`author_id` text NOT NULL,
	`author_role` text NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`quote_id`) REFERENCES `growth_quotes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `growth_quote_messages_quote_created_idx` ON `growth_quote_messages` (`quote_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `growth_quote_messages_author_created_idx` ON `growth_quote_messages` (`author_id`,`created_at`);
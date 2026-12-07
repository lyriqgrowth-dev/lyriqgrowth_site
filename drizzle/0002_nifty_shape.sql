CREATE TABLE `growth_quote_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`quote_id` text NOT NULL,
	`specialist_id` text NOT NULL,
	`title` text NOT NULL,
	`file_name` text NOT NULL,
	`object_key` text NOT NULL,
	`mime_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`status` text DEFAULT 'review' NOT NULL,
	`created_at` text NOT NULL,
	`reviewed_at` text,
	FOREIGN KEY (`quote_id`) REFERENCES `growth_quotes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `growth_quote_deliveries_quote_idx` ON `growth_quote_deliveries` (`quote_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `growth_quote_deliveries_object_key_idx` ON `growth_quote_deliveries` (`object_key`);
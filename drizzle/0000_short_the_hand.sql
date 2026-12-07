CREATE TABLE `growth_quote_items` (
	`id` text PRIMARY KEY NOT NULL,
	`quote_id` text NOT NULL,
	`service_code` text NOT NULL,
	`service_name` text NOT NULL,
	`billing_unit` text NOT NULL,
	`unit_price_cents` integer,
	`quantity` integer NOT NULL,
	`total_cents` integer,
	FOREIGN KEY (`quote_id`) REFERENCES `growth_quotes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `growth_quote_items_unique_idx` ON `growth_quote_items` (`quote_id`,`service_code`);--> statement-breakpoint
CREATE TABLE `growth_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`contact_name` text NOT NULL,
	`contact_email` text NOT NULL,
	`company` text,
	`phone` text,
	`segment` text,
	`objectives` text NOT NULL,
	`description` text NOT NULL,
	`functionality` text,
	`visual_references` text,
	`deadline` text,
	`budget_cents` integer,
	`maintenance` integer DEFAULT false NOT NULL,
	`hosting` integer DEFAULT false NOT NULL,
	`special_conditions` text,
	`status` text DEFAULT 'new' NOT NULL,
	`one_time_cents` integer DEFAULT 0 NOT NULL,
	`monthly_cents` integer DEFAULT 0 NOT NULL,
	`has_consultation` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `growth_quotes_user_created_idx` ON `growth_quotes` (`user_id`,`created_at`);
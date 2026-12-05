CREATE TABLE "client_drafts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"persona_key" text NOT NULL,
	"title" text DEFAULT '',
	"content" text DEFAULT '',
	"content_type" varchar(20) DEFAULT 'article',
	"status" varchar(20) DEFAULT 'not-started',
	"priority" varchar(10),
	"brief" text DEFAULT '',
	"archived" boolean DEFAULT false NOT NULL,
	"created_at_ms" bigint NOT NULL,
	"updated_at_ms" bigint NOT NULL,
	"synced_at" timestamp DEFAULT now() NOT NULL
);

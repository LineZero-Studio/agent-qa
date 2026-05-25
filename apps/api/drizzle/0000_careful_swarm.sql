CREATE TYPE "public"."note_kind" AS ENUM('pinned', 'page');--> statement-breakpoint
CREATE TYPE "public"."note_status" AS ENUM('open', 'attempted', 'needs_review', 'verified', 'wont_fix', 'stale');--> statement-breakpoint
CREATE TABLE "agent_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"status" "note_status",
	"body" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "changed_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agent_update_id" uuid,
	"note_id" uuid NOT NULL,
	"path" text NOT NULL,
	"line" integer,
	"summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token" text NOT NULL,
	"label" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collections_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"collection_id" uuid NOT NULL,
	"kind" "note_kind" NOT NULL,
	"status" "note_status" DEFAULT 'open' NOT NULL,
	"body" text NOT NULL,
	"page_url" text NOT NULL,
	"page_title" text,
	"anchor_json" jsonb,
	"context_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_updates" ADD CONSTRAINT "agent_updates_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "changed_files" ADD CONSTRAINT "changed_files_agent_update_id_agent_updates_id_fk" FOREIGN KEY ("agent_update_id") REFERENCES "public"."agent_updates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "changed_files" ADD CONSTRAINT "changed_files_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notes_collection_id_idx" ON "notes" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "notes_collection_page_url_idx" ON "notes" USING btree ("collection_id","page_url");--> statement-breakpoint
CREATE INDEX "notes_collection_status_idx" ON "notes" USING btree ("collection_id","status");
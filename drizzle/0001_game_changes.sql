CREATE TABLE "game_changes" (
	"id" text PRIMARY KEY NOT NULL,
	"game" text NOT NULL,
	"kind" text NOT NULL,
	"picks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"details" text NOT NULL,
	"device_id" text NOT NULL,
	"emailed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "game_changes_created_idx" ON "game_changes" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "game_changes_device_idx" ON "game_changes" USING btree ("device_id","created_at");
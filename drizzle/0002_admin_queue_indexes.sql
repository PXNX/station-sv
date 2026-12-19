-- Admin queue, insights and session lookups filter/join on these columns and
-- had no supporting indexes. Idempotent so it can be applied to an existing DB.
CREATE INDEX IF NOT EXISTS "pending_edits_status_created_idx" ON "pending_edits" USING btree ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pending_edits_user_id_idx" ON "pending_edits" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pending_edits_station_eva_idx" ON "pending_edits" USING btree ("station_eva");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pending_edits_reviewed_idx" ON "pending_edits" USING btree ("reviewed_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" USING btree ("user_id");

CREATE TABLE IF NOT EXISTS "bookmarks" (
	"id" text PRIMARY KEY NOT NULL,
	"user_did" text NOT NULL,
	"link_id" text NOT NULL,
	"note" text,
	"priority" text DEFAULT 'normal',
	"source" text,
	"at_uri" text NOT NULL,
	"cid" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "collection_items" (
	"collection_id" text NOT NULL,
	"link_id" text NOT NULL,
	"position" integer NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "collections" (
	"id" text PRIMARY KEY NOT NULL,
	"user_did" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"visibility" text DEFAULT 'public',
	"cover_image_url" text,
	"ai_generated" boolean DEFAULT false,
	"at_uri" text NOT NULL,
	"cid" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "links" (
	"id" text PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"description" text,
	"author" text,
	"site_name" text,
	"platform" text,
	"image_url" text,
	"published_at" timestamp,
	"word_count" integer,
	"reading_time_minutes" integer,
	"tags" jsonb,
	"at_uri" text,
	"cid" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "links_url_unique" UNIQUE("url")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "oauth_states" (
	"state" text PRIMARY KEY NOT NULL,
	"code_verifier" text NOT NULL,
	"dpop_key_private" text NOT NULL,
	"dpop_key_public_jwk" jsonb NOT NULL,
	"handle" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "recommendations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_did" text NOT NULL,
	"link_id" text NOT NULL,
	"commentary" text,
	"rating" integer,
	"topics" jsonb,
	"at_uri" text NOT NULL,
	"cid" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "session_keys" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"did" text PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"display_name" text,
	"avatar" text,
	"description" text,
	"access_token" text,
	"refresh_token" text,
	"session_expires_at" timestamp,
	"dpop_key_private" text,
	"dpop_key_public_jwk" jsonb,
	"session_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_did_users_did_fk" FOREIGN KEY ("user_did") REFERENCES "public"."users"("did") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_link_id_links_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."links"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "collection_items" ADD CONSTRAINT "collection_items_link_id_links_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."links"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "collections" ADD CONSTRAINT "collections_user_did_users_did_fk" FOREIGN KEY ("user_did") REFERENCES "public"."users"("did") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_user_did_users_did_fk" FOREIGN KEY ("user_did") REFERENCES "public"."users"("did") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_link_id_links_id_fk" FOREIGN KEY ("link_id") REFERENCES "public"."links"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bookmarks_user_idx" ON "bookmarks" USING btree ("user_did");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bookmarks_link_idx" ON "bookmarks" USING btree ("link_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bookmarks_priority_idx" ON "bookmarks" USING btree ("priority");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "collection_items_collection_idx" ON "collection_items" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "collection_items_link_idx" ON "collection_items" USING btree ("link_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "collections_user_idx" ON "collections" USING btree ("user_did");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "collections_visibility_idx" ON "collections" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "links_url_idx" ON "links" USING btree ("url");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "links_platform_idx" ON "links" USING btree ("platform");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "oauth_states_expires_at_idx" ON "oauth_states" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recommendations_user_idx" ON "recommendations" USING btree ("user_did");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recommendations_link_idx" ON "recommendations" USING btree ("link_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recommendations_created_at_idx" ON "recommendations" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_handle_idx" ON "users" USING btree ("handle");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_session_id_idx" ON "users" USING btree ("session_id");
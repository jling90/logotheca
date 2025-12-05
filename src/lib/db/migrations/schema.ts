import {
	pgTable,
	index,
	text,
	jsonb,
	timestamp,
	foreignKey,
	unique,
	integer,
	boolean,
} from "drizzle-orm/pg-core";

export const oauthStates = pgTable(
	"oauth_states",
	{
		state: text("state").primaryKey().notNull(),
		codeVerifier: text("code_verifier").notNull(),
		dpopKeyPrivate: text("dpop_key_private").notNull(),
		dpopKeyPublicJwk: jsonb("dpop_key_public_jwk").notNull(),
		handle: text("handle"),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		expiresAt: timestamp("expires_at", { mode: "string" }).notNull(),
	},
	(table) => {
		return {
			expiresAtIdx: index("oauth_states_expires_at_idx").using(
				"btree",
				table.expiresAt.asc().nullsLast(),
			),
		};
	},
);

export const sessionKeys = pgTable("session_keys", {
	id: text("id").primaryKey().notNull(),
	key: text("key").notNull(),
	createdAt: timestamp("created_at", { mode: "string" }).defaultNow().notNull(),
});

export const users = pgTable(
	"users",
	{
		did: text("did").primaryKey().notNull(),
		handle: text("handle").notNull(),
		displayName: text("display_name"),
		avatar: text("avatar"),
		description: text("description"),
		accessToken: text("access_token"),
		refreshToken: text("refresh_token"),
		sessionExpiresAt: timestamp("session_expires_at", { mode: "string" }),
		dpopKeyPrivate: text("dpop_key_private"),
		dpopKeyPublicJwk: jsonb("dpop_key_public_jwk"),
		sessionId: text("session_id"),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => {
		return {
			handleIdx: index("users_handle_idx").using(
				"btree",
				table.handle.asc().nullsLast(),
			),
			sessionIdIdx: index("users_session_id_idx").using(
				"btree",
				table.sessionId.asc().nullsLast(),
			),
		};
	},
);

export const bookmarks = pgTable(
	"bookmarks",
	{
		id: text("id").primaryKey().notNull(),
		userDid: text("user_did").notNull(),
		linkId: text("link_id").notNull(),
		note: text("note"),
		priority: text("priority").default("normal"),
		source: text("source"),
		atUri: text("at_uri").notNull(),
		cid: text("cid").notNull(),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => {
		return {
			linkIdx: index("bookmarks_link_idx").using(
				"btree",
				table.linkId.asc().nullsLast(),
			),
			priorityIdx: index("bookmarks_priority_idx").using(
				"btree",
				table.priority.asc().nullsLast(),
			),
			userIdx: index("bookmarks_user_idx").using(
				"btree",
				table.userDid.asc().nullsLast(),
			),
			bookmarksUserDidUsersDidFk: foreignKey({
				columns: [table.userDid],
				foreignColumns: [users.did],
				name: "bookmarks_user_did_users_did_fk",
			}).onDelete("cascade"),
			bookmarksLinkIdLinksIdFk: foreignKey({
				columns: [table.linkId],
				foreignColumns: [links.id],
				name: "bookmarks_link_id_links_id_fk",
			}).onDelete("cascade"),
		};
	},
);

export const links = pgTable(
	"links",
	{
		id: text("id").primaryKey().notNull(),
		url: text("url").notNull(),
		title: text("title"),
		description: text("description"),
		author: text("author"),
		siteName: text("site_name"),
		platform: text("platform"),
		imageUrl: text("image_url"),
		publishedAt: timestamp("published_at", { mode: "string" }),
		wordCount: integer("word_count"),
		readingTimeMinutes: integer("reading_time_minutes"),
		tags: jsonb("tags"),
		atUri: text("at_uri"),
		cid: text("cid"),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => {
		return {
			platformIdx: index("links_platform_idx").using(
				"btree",
				table.platform.asc().nullsLast(),
			),
			urlIdx: index("links_url_idx").using(
				"btree",
				table.url.asc().nullsLast(),
			),
			linksUrlUnique: unique("links_url_unique").on(table.url),
		};
	},
);

export const collections = pgTable(
	"collections",
	{
		id: text("id").primaryKey().notNull(),
		userDid: text("user_did").notNull(),
		name: text("name").notNull(),
		description: text("description"),
		visibility: text("visibility").default("public"),
		coverImageUrl: text("cover_image_url"),
		aiGenerated: boolean("ai_generated").default(false),
		atUri: text("at_uri").notNull(),
		cid: text("cid").notNull(),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => {
		return {
			userIdx: index("collections_user_idx").using(
				"btree",
				table.userDid.asc().nullsLast(),
			),
			visibilityIdx: index("collections_visibility_idx").using(
				"btree",
				table.visibility.asc().nullsLast(),
			),
			collectionsUserDidUsersDidFk: foreignKey({
				columns: [table.userDid],
				foreignColumns: [users.did],
				name: "collections_user_did_users_did_fk",
			}).onDelete("cascade"),
		};
	},
);

export const collectionItems = pgTable(
	"collection_items",
	{
		collectionId: text("collection_id").notNull(),
		linkId: text("link_id").notNull(),
		position: integer("position").notNull(),
		addedAt: timestamp("added_at", { mode: "string" }).defaultNow().notNull(),
	},
	(table) => {
		return {
			collectionIdx: index("collection_items_collection_idx").using(
				"btree",
				table.collectionId.asc().nullsLast(),
			),
			linkIdx: index("collection_items_link_idx").using(
				"btree",
				table.linkId.asc().nullsLast(),
			),
			collectionItemsCollectionIdCollectionsIdFk: foreignKey({
				columns: [table.collectionId],
				foreignColumns: [collections.id],
				name: "collection_items_collection_id_collections_id_fk",
			}).onDelete("cascade"),
			collectionItemsLinkIdLinksIdFk: foreignKey({
				columns: [table.linkId],
				foreignColumns: [links.id],
				name: "collection_items_link_id_links_id_fk",
			}).onDelete("cascade"),
		};
	},
);

export const recommendations = pgTable(
	"recommendations",
	{
		id: text("id").primaryKey().notNull(),
		userDid: text("user_did").notNull(),
		linkId: text("link_id").notNull(),
		commentary: text("commentary"),
		rating: integer("rating"),
		topics: jsonb("topics"),
		atUri: text("at_uri").notNull(),
		cid: text("cid").notNull(),
		createdAt: timestamp("created_at", { mode: "string" })
			.defaultNow()
			.notNull(),
	},
	(table) => {
		return {
			createdAtIdx: index("recommendations_created_at_idx").using(
				"btree",
				table.createdAt.asc().nullsLast(),
			),
			linkIdx: index("recommendations_link_idx").using(
				"btree",
				table.linkId.asc().nullsLast(),
			),
			userIdx: index("recommendations_user_idx").using(
				"btree",
				table.userDid.asc().nullsLast(),
			),
			recommendationsUserDidUsersDidFk: foreignKey({
				columns: [table.userDid],
				foreignColumns: [users.did],
				name: "recommendations_user_did_users_did_fk",
			}).onDelete("cascade"),
			recommendationsLinkIdLinksIdFk: foreignKey({
				columns: [table.linkId],
				foreignColumns: [links.id],
				name: "recommendations_link_id_links_id_fk",
			}).onDelete("cascade"),
		};
	},
);

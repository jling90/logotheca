import { pgTable, text, timestamp, integer, jsonb, boolean, index } from 'drizzle-orm/pg-core';

/**
 * Users table - Cache for AT Protocol user data
 * The source of truth is the user's PDS, this is just a cache for performance
 */
export const users = pgTable(
  'users',
  {
    did: text('did').primaryKey(),
    handle: text('handle').notNull(),
    displayName: text('display_name'),
    avatar: text('avatar'),
    description: text('description'),

    // Session/auth data
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    sessionExpiresAt: timestamp('session_expires_at'),

    // DPoP key storage (encrypted)
    dpopKeyPrivate: text('dpop_key_private'),
    dpopKeyPublicJwk: jsonb('dpop_key_public_jwk').$type<JsonWebKey>(),
    sessionId: text('session_id'),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    handleIdx: index('users_handle_idx').on(table.handle),
    sessionIdIdx: index('users_session_id_idx').on(table.sessionId),
  })
);

/**
 * Links table - Cache for link metadata
 * The source of truth is the Logotheca PDS, this is just a cache for performance
 */
export const links = pgTable(
  'links',
  {
    id: text('id').primaryKey(), // URL hash or AT URI
    url: text('url').notNull().unique(),

    // Metadata
    title: text('title'),
    description: text('description'),
    author: text('author'),
    siteName: text('site_name'),
    platform: text('platform'),
    imageUrl: text('image_url'),

    // Content metrics
    publishedAt: timestamp('published_at'),
    wordCount: integer('word_count'),
    readingTimeMinutes: integer('reading_time_minutes'),

    // Tags stored as JSON array
    tags: jsonb('tags').$type<string[]>(),

    // AT Protocol reference
    atUri: text('at_uri'),
    cid: text('cid'),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    urlIdx: index('links_url_idx').on(table.url),
    platformIdx: index('links_platform_idx').on(table.platform),
  })
);

/**
 * Recommendations table - Cache for user recommendations
 * The source of truth is the user's PDS, this is just a cache for performance
 */
export const recommendations = pgTable(
  'recommendations',
  {
    id: text('id').primaryKey(), // TID or record key
    userDid: text('user_did')
      .notNull()
      .references(() => users.did, { onDelete: 'cascade' }),
    linkId: text('link_id')
      .notNull()
      .references(() => links.id, { onDelete: 'cascade' }),

    // User's commentary and metadata
    commentary: text('commentary'),
    rating: integer('rating'), // 1-5
    topics: jsonb('topics').$type<string[]>(),

    // AT Protocol reference
    atUri: text('at_uri').notNull(),
    cid: text('cid').notNull(),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index('recommendations_user_idx').on(table.userDid),
    linkIdx: index('recommendations_link_idx').on(table.linkId),
    createdAtIdx: index('recommendations_created_at_idx').on(table.createdAt),
  })
);

/**
 * Bookmarks table - Cache for user reading list
 * The source of truth is the user's PDS, this is just a cache for performance
 */
export const bookmarks = pgTable(
  'bookmarks',
  {
    id: text('id').primaryKey(),
    userDid: text('user_did')
      .notNull()
      .references(() => users.did, { onDelete: 'cascade' }),
    linkId: text('link_id')
      .notNull()
      .references(() => links.id, { onDelete: 'cascade' }),

    // Bookmark metadata
    note: text('note'),
    priority: text('priority').default('normal'), // high, normal, low
    source: text('source'), // manual, suggested, imported

    // AT Protocol reference
    atUri: text('at_uri').notNull(),
    cid: text('cid').notNull(),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index('bookmarks_user_idx').on(table.userDid),
    linkIdx: index('bookmarks_link_idx').on(table.linkId),
    priorityIdx: index('bookmarks_priority_idx').on(table.priority),
  })
);

/**
 * Collections table - Cache for user collections
 * The source of truth is the user's PDS, this is just a cache for performance
 */
export const collections = pgTable(
  'collections',
  {
    id: text('id').primaryKey(),
    userDid: text('user_did')
      .notNull()
      .references(() => users.did, { onDelete: 'cascade' }),

    // Collection metadata
    name: text('name').notNull(),
    description: text('description'),
    visibility: text('visibility').default('public'), // public, unlisted, private
    coverImageUrl: text('cover_image_url'),
    aiGenerated: boolean('ai_generated').default(false),

    // AT Protocol reference
    atUri: text('at_uri').notNull(),
    cid: text('cid').notNull(),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index('collections_user_idx').on(table.userDid),
    visibilityIdx: index('collections_visibility_idx').on(table.visibility),
  })
);

/**
 * Collection items - Links in collections
 * This is a many-to-many join table
 */
export const collectionItems = pgTable(
  'collection_items',
  {
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    linkId: text('link_id')
      .notNull()
      .references(() => links.id, { onDelete: 'cascade' }),

    // Position in collection for ordering
    position: integer('position').notNull(),

    // When this link was added to the collection
    addedAt: timestamp('added_at').defaultNow().notNull(),
  },
  (table) => ({
    collectionIdx: index('collection_items_collection_idx').on(table.collectionId),
    linkIdx: index('collection_items_link_idx').on(table.linkId),
  })
);

/**
 * OAuth states table - Temporary storage for OAuth flow state
 * States expire after 15 minutes and are deleted after successful token exchange
 */
export const oauthStates = pgTable(
  'oauth_states',
  {
    state: text('state').primaryKey(),
    codeVerifier: text('code_verifier').notNull(),
    dpopKeyPrivate: text('dpop_key_private').notNull(),
    dpopKeyPublicJwk: jsonb('dpop_key_public_jwk').$type<JsonWebKey>().notNull(),
    handle: text('handle'), // Optional: user's handle if provided
    createdAt: timestamp('created_at').defaultNow().notNull(),
    expiresAt: timestamp('expires_at').notNull(),
  },
  (table) => ({
    expiresAtIdx: index('oauth_states_expires_at_idx').on(table.expiresAt),
  })
);

/**
 * Session encryption keys table - Master keys for encrypting session data
 */
export const sessionKeys = pgTable('session_keys', {
  id: text('id').primaryKey(),
  key: text('key').notNull(), // base64-encoded encryption key
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Type exports for use in the application
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type OAuthState = typeof oauthStates.$inferSelect;
export type NewOAuthState = typeof oauthStates.$inferInsert;

export type SessionKey = typeof sessionKeys.$inferSelect;
export type NewSessionKey = typeof sessionKeys.$inferInsert;

export type Link = typeof links.$inferSelect;
export type NewLink = typeof links.$inferInsert;

export type Recommendation = typeof recommendations.$inferSelect;
export type NewRecommendation = typeof recommendations.$inferInsert;

export type Bookmark = typeof bookmarks.$inferSelect;
export type NewBookmark = typeof bookmarks.$inferInsert;

export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;

export type CollectionItem = typeof collectionItems.$inferSelect;
export type NewCollectionItem = typeof collectionItems.$inferInsert;

/**
 * Zod schemas mirroring AT Protocol Lexicon definitions
 * These provide runtime validation for all Logotheca records
 */

import { z } from 'zod';

// ============================================================================
// Shared References (pub.logotheca.defs)
// ============================================================================

export const linkRefSchema = z.object({
  uri: z.string().startsWith('at://'),
  cid: z.string(),
});

export const collectionRefSchema = z.object({
  uri: z.string().startsWith('at://'),
  cid: z.string(),
});

export const platformSchema = z.enum([
  'substack',
  'medium',
  'wordpress',
  'ghost',
  'beehiiv',
  'buttondown',
  'revue',
  'twitter',
  'threads',
  'reddit',
  'hackernews',
  'personal',
  'other',
]);

export const readingStatusSchema = z.enum(['read', 'reading', 'to-read', 'abandoned']);

// ============================================================================
// Link Metadata (pub.logotheca.link.metadata)
// ============================================================================

export const linkMetadataSchema = z.object({
  url: z.string().url().max(2048),
  title: z.string().max(500).optional(),
  description: z.string().max(1000).optional(),
  author: z.string().max(200).optional(),
  siteName: z.string().max(200).optional(),
  platform: platformSchema.optional(),
  imageUrl: z.string().url().optional(), // Resolved blob URL (not the blob itself)
  publishedAt: z.string().datetime().optional(),
  wordCount: z.number().int().min(0).optional(),
  readingTimeMinutes: z.number().int().min(0).optional(),
  tags: z.array(z.string().max(100)).max(20).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

// ============================================================================
// Link Recommendation (pub.logotheca.link.recommendation)
// ============================================================================

export const recommendationSchema = z.object({
  link: linkRefSchema,
  url: z.string().url().max(2048),
  commentary: z.string().max(2000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  collections: z.array(collectionRefSchema).max(10).optional(),
  topics: z.array(z.string().max(100)).max(10).optional(),
  createdAt: z.string().datetime(),
});

// ============================================================================
// Link Bookmark (pub.logotheca.link.bookmark)
// ============================================================================

export const bookmarkSchema = z.object({
  link: linkRefSchema,
  url: z.string().url().max(2048),
  note: z.string().max(500).optional(),
  priority: z.enum(['high', 'normal', 'low']).default('normal'),
  source: z.enum(['manual', 'suggested', 'imported']).optional(),
  createdAt: z.string().datetime(),
});

// ============================================================================
// Collection (pub.logotheca.collection)
// ============================================================================

export const collectionSchema = z.object({
  name: z.string().max(100),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
  coverImageUrl: z.string().url().optional(), // Resolved blob URL
  aiGenerated: z.boolean().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime().optional(),
});

// ============================================================================
// Input Schemas (for API endpoints and forms)
// ============================================================================

/**
 * Schema for creating a new link (enrichment request)
 */
export const createLinkInputSchema = z.object({
  url: z.string().url().max(2048),
});

/**
 * Schema for creating a recommendation
 */
export const createRecommendationInputSchema = z.object({
  url: z.string().url().max(2048),
  commentary: z.string().max(2000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  topics: z.array(z.string().max(100)).max(10).optional(),
});

/**
 * Schema for creating a bookmark
 */
export const createBookmarkInputSchema = z.object({
  url: z.string().url().max(2048),
  note: z.string().max(500).optional(),
  priority: z.enum(['high', 'normal', 'low']).default('normal'),
});

/**
 * Schema for creating a collection
 */
export const createCollectionInputSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'unlisted', 'private']).default('public'),
});

/**
 * Schema for updating a collection
 */
export const updateCollectionInputSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'unlisted', 'private']).optional(),
});

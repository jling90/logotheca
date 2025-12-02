/**
 * TypeScript types inferred from Zod schemas
 * These provide type safety throughout the application
 */

import type {
  linkRefSchema,
  collectionRefSchema,
  platformSchema,
  readingStatusSchema,
  linkMetadataSchema,
  recommendationSchema,
  bookmarkSchema,
  collectionSchema,
  createLinkInputSchema,
  createRecommendationInputSchema,
  createBookmarkInputSchema,
  createCollectionInputSchema,
  updateCollectionInputSchema,
} from './schemas';
import type { z } from 'zod';


// ============================================================================
// Shared References
// ============================================================================

export type LinkRef = z.infer<typeof linkRefSchema>;
export type CollectionRef = z.infer<typeof collectionRefSchema>;
export type Platform = z.infer<typeof platformSchema>;
export type ReadingStatus = z.infer<typeof readingStatusSchema>;

// ============================================================================
// Record Types
// ============================================================================

export type LinkMetadata = z.infer<typeof linkMetadataSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
export type Bookmark = z.infer<typeof bookmarkSchema>;
export type Collection = z.infer<typeof collectionSchema>;

// ============================================================================
// Input Types
// ============================================================================

export type CreateLinkInput = z.infer<typeof createLinkInputSchema>;
export type CreateRecommendationInput = z.infer<typeof createRecommendationInputSchema>;
export type CreateBookmarkInput = z.infer<typeof createBookmarkInputSchema>;
export type CreateCollectionInput = z.infer<typeof createCollectionInputSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionInputSchema>;

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Full link with metadata and user's recommendation
 */
export type LinkWithRecommendation = {
  metadata: LinkMetadata;
  recommendation: Recommendation;
};

/**
 * Full link with metadata and user's bookmark
 */
export type LinkWithBookmark = {
  metadata: LinkMetadata;
  bookmark: Bookmark;
};

/**
 * Collection with its links
 */
export type CollectionWithLinks = {
  collection: Collection;
  links: LinkMetadata[];
};

/**
 * User profile data
 */
export type UserProfile = {
  did: string;
  handle: string;
  displayName?: string;
  avatar?: string;
  description?: string;
};

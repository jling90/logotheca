/**
 * NSID (Namespaced Identifier) constants for AT Protocol records
 */

export const NSIDS = {
  DEFS: 'pub.logotheca.defs',
  LINK_METADATA: 'pub.logotheca.link.metadata',
  LINK_RECOMMENDATION: 'pub.logotheca.link.recommendation',
  LINK_BOOKMARK: 'pub.logotheca.link.bookmark',
  COLLECTION: 'pub.logotheca.collection',
} as const;

export type NSID = (typeof NSIDS)[keyof typeof NSIDS];

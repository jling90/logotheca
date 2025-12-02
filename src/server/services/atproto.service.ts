/**
 * AT Protocol service
 * Business logic for AT Protocol operations
 */


import { createAgent, createAuthenticatedAgent } from '@/lib/atproto/client';
import {
  createLinkMetadata,
  createRecommendation,
  createBookmark,
  createCollection,
  listUserRecommendations,
  listUserBookmarks,
  listUserCollections,
} from '@/lib/atproto/pds';

import type {
  LinkMetadata,
  Recommendation,
  Bookmark,
  Collection,
} from '@/lib/lexicon/types';
import type { BskyAgent } from '@atproto/api';

/**
 * AT Protocol Service
 * Handles all interactions with AT Protocol PDSes
 */
export class ATProtoService {
  private agent: BskyAgent;

  constructor(session?: { accessJwt: string; refreshJwt: string; did: string; handle: string }) {
    if (session) {
      this.agent = createAuthenticatedAgent(session);
    } else {
      this.agent = createAgent();
    }
  }

  /**
   * Create link metadata in Logotheca PDS
   */
  async createLinkMetadata(metadata: LinkMetadata) {
    return createLinkMetadata(this.agent, metadata);
  }

  /**
   * Create user recommendation
   */
  async createRecommendation(userDid: string, recommendation: Recommendation) {
    return createRecommendation(this.agent, userDid, recommendation);
  }

  /**
   * Create user bookmark
   */
  async createBookmark(userDid: string, bookmark: Bookmark) {
    return createBookmark(this.agent, userDid, bookmark);
  }

  /**
   * Create user collection
   */
  async createCollection(userDid: string, collection: Collection) {
    return createCollection(this.agent, userDid, collection);
  }

  /**
   * List user recommendations
   */
  async listUserRecommendations(userDid: string, limit = 50) {
    return listUserRecommendations(this.agent, userDid, limit);
  }

  /**
   * List user bookmarks
   */
  async listUserBookmarks(userDid: string, limit = 50) {
    return listUserBookmarks(this.agent, userDid, limit);
  }

  /**
   * List user collections
   */
  async listUserCollections(userDid: string, limit = 50) {
    return listUserCollections(this.agent, userDid, limit);
  }

  // TODO: Add more methods:
  // - Update records
  // - Delete records
  // - Batch operations
  // - Search and filtering
}

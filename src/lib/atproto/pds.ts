/**
 * PDS (Personal Data Server) operations
 * Functions for reading and writing AT Protocol records
 */


import { NSIDS } from '../lexicon/nsids';

import type {
  LinkMetadata,
  Recommendation,
  Bookmark,
  Collection,
} from '../lexicon/types';
import type { BskyAgent } from '@atproto/api';

/**
 * Read a record from a PDS
 */
export async function readRecord<T>(
  agent: BskyAgent,
  repo: string,
  collection: string,
  rkey: string
): Promise<{ uri: string; cid: string; value: T } | null> {
  try {
    const response = await agent.com.atproto.repo.getRecord({
      repo,
      collection,
      rkey,
    });

    return {
      uri: response.data.uri,
      cid: response.data.cid || '',
      value: response.data.value as T,
    };
  } catch (error) {
    console.error('Failed to read record:', error);
    return null;
  }
}

/**
 * List records from a collection
 */
export async function listRecords<T>(
  agent: BskyAgent,
  repo: string,
  collection: string,
  limit = 50
): Promise<Array<{ uri: string; cid: string; value: T }>> {
  try {
    const response = await agent.com.atproto.repo.listRecords({
      repo,
      collection,
      limit,
    });

    return response.data.records.map((record) => ({
      uri: record.uri,
      cid: record.cid,
      value: record.value as T,
    }));
  } catch (error) {
    console.error('Failed to list records:', error);
    return [];
  }
}

/**
 * Create a record in a PDS
 */
export async function createRecord<T>(
  agent: BskyAgent,
  repo: string,
  collection: string,
  record: T
): Promise<{ uri: string; cid: string } | null> {
  try {
    const response = await agent.com.atproto.repo.createRecord({
      repo,
      collection,
      record: {
        $type: collection,
        ...record,
      } as Record<string, unknown>,
    });

    return {
      uri: response.data.uri,
      cid: response.data.cid,
    };
  } catch (error) {
    console.error('Failed to create record:', error);
    return null;
  }
}

/**
 * Update a record in a PDS
 */
export async function updateRecord<T>(
  agent: BskyAgent,
  repo: string,
  collection: string,
  rkey: string,
  record: T
): Promise<{ uri: string; cid: string } | null> {
  try {
    const response = await agent.com.atproto.repo.putRecord({
      repo,
      collection,
      rkey,
      record: {
        $type: collection,
        ...record,
      } as Record<string, unknown>,
    });

    return {
      uri: response.data.uri,
      cid: response.data.cid,
    };
  } catch (error) {
    console.error('Failed to update record:', error);
    return null;
  }
}

/**
 * Delete a record from a PDS
 */
export async function deleteRecord(
  agent: BskyAgent,
  repo: string,
  collection: string,
  rkey: string
): Promise<boolean> {
  try {
    await agent.com.atproto.repo.deleteRecord({
      repo,
      collection,
      rkey,
    });
    return true;
  } catch (error) {
    console.error('Failed to delete record:', error);
    return false;
  }
}

// ============================================================================
// Logotheca-specific helpers
// ============================================================================

/**
 * Create a link metadata record (in Logotheca PDS)
 */
export async function createLinkMetadata(
  agent: BskyAgent,
  metadata: LinkMetadata
): Promise<{ uri: string; cid: string } | null> {
  const logothecaDid = process.env['LOGOTHECA_SERVICE_DID'] || '';
  return createRecord(agent, logothecaDid, NSIDS.LINK_METADATA, metadata);
}

/**
 * Create a recommendation record (in user's PDS)
 */
export async function createRecommendation(
  agent: BskyAgent,
  userDid: string,
  recommendation: Recommendation
): Promise<{ uri: string; cid: string } | null> {
  return createRecord(agent, userDid, NSIDS.LINK_RECOMMENDATION, recommendation);
}

/**
 * Create a bookmark record (in user's PDS)
 */
export async function createBookmark(
  agent: BskyAgent,
  userDid: string,
  bookmark: Bookmark
): Promise<{ uri: string; cid: string } | null> {
  return createRecord(agent, userDid, NSIDS.LINK_BOOKMARK, bookmark);
}

/**
 * Create a collection record (in user's PDS)
 */
export async function createCollection(
  agent: BskyAgent,
  userDid: string,
  collection: Collection
): Promise<{ uri: string; cid: string } | null> {
  return createRecord(agent, userDid, NSIDS.COLLECTION, collection);
}

/**
 * List user's recommendations
 */
export async function listUserRecommendations(
  agent: BskyAgent,
  userDid: string,
  limit = 50
): Promise<Array<{ uri: string; cid: string; value: Recommendation }>> {
  return listRecords<Recommendation>(agent, userDid, NSIDS.LINK_RECOMMENDATION, limit);
}

/**
 * List user's bookmarks
 */
export async function listUserBookmarks(
  agent: BskyAgent,
  userDid: string,
  limit = 50
): Promise<Array<{ uri: string; cid: string; value: Bookmark }>> {
  return listRecords<Bookmark>(agent, userDid, NSIDS.LINK_BOOKMARK, limit);
}

/**
 * List user's collections
 */
export async function listUserCollections(
  agent: BskyAgent,
  userDid: string,
  limit = 50
): Promise<Array<{ uri: string; cid: string; value: Collection }>> {
  return listRecords<Collection>(agent, userDid, NSIDS.COLLECTION, limit);
}

// TODO: Implement additional PDS operations:
// - Batch operations
// - Cursor-based pagination
// - Record validation before write
// - Optimistic updates with rollback

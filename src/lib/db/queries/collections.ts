import { eq, and } from 'drizzle-orm';

import { db } from '../client';
import { collections, collectionItems, type Collection, type NewCollection } from '../schema';

/**
 * Get a collection by ID
 */
export async function getCollectionById(id: string): Promise<Collection | undefined> {
  const result = await db.select().from(collections).where(eq(collections.id, id)).limit(1);
  return result[0];
}

/**
 * Get collections by user DID
 */
export async function getCollectionsByUser(userDid: string): Promise<Collection[]> {
  return db.select().from(collections).where(eq(collections.userDid, userDid));
}

/**
 * Get public collections by user DID
 */
export async function getPublicCollectionsByUser(userDid: string): Promise<Collection[]> {
  return db
    .select()
    .from(collections)
    .where(and(eq(collections.userDid, userDid), eq(collections.visibility, 'public')));
}

/**
 * Create a new collection
 */
export async function createCollection(data: NewCollection): Promise<Collection> {
  const result = await db.insert(collections).values(data).returning();
  return result[0]!;
}

/**
 * Update a collection
 */
export async function updateCollection(
  id: string,
  data: Partial<NewCollection>
): Promise<Collection | undefined> {
  const result = await db
    .update(collections)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(collections.id, id))
    .returning();
  return result[0];
}

/**
 * Delete a collection
 */
export async function deleteCollection(id: string): Promise<void> {
  await db.delete(collections).where(eq(collections.id, id));
}

/**
 * Add a link to a collection
 */
export async function addLinkToCollection(
  collectionId: string,
  linkId: string,
  position: number
): Promise<void> {
  await db.insert(collectionItems).values({
    collectionId,
    linkId,
    position,
  });
}

/**
 * Remove a link from a collection
 */
export async function removeLinkFromCollection(
  collectionId: string,
  linkId: string
): Promise<void> {
  await db
    .delete(collectionItems)
    .where(
      and(eq(collectionItems.collectionId, collectionId), eq(collectionItems.linkId, linkId))
    );
}

// TODO: Add more query functions as needed:
// - Get links in a collection with pagination
// - Reorder links in a collection
// - Get collection statistics
// - Search collections

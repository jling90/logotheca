import { eq } from 'drizzle-orm';

import { db } from '../client';
import { links, type Link, type NewLink } from '../schema';

/**
 * Get a link by URL
 */
export async function getLinkByUrl(url: string): Promise<Link | undefined> {
  const result = await db.select().from(links).where(eq(links.url, url)).limit(1);
  return result[0];
}

/**
 * Get a link by ID
 */
export async function getLinkById(id: string): Promise<Link | undefined> {
  const result = await db.select().from(links).where(eq(links.id, id)).limit(1);
  return result[0];
}

/**
 * Create a new link
 */
export async function createLink(data: NewLink): Promise<Link> {
  const result = await db.insert(links).values(data).returning();
  return result[0]!;
}

/**
 * Update a link
 */
export async function updateLink(id: string, data: Partial<NewLink>): Promise<Link | undefined> {
  const result = await db
    .update(links)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(links.id, id))
    .returning();
  return result[0];
}

/**
 * Delete a link
 */
export async function deleteLink(id: string): Promise<void> {
  await db.delete(links).where(eq(links.id, id));
}

// TODO: Add more query functions as needed:
// - List links with pagination
// - Search links by title/description
// - Get links by platform
// - Get popular links

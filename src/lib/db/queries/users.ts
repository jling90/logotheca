import { eq } from 'drizzle-orm';

import { db } from '../client';
import { users, type User, type NewUser } from '../schema';

/**
 * Get a user by DID
 */
export async function getUserByDid(did: string): Promise<User | undefined> {
  const result = await db.select().from(users).where(eq(users.did, did)).limit(1);
  return result[0];
}

/**
 * Get a user by handle
 */
export async function getUserByHandle(handle: string): Promise<User | undefined> {
  const result = await db.select().from(users).where(eq(users.handle, handle)).limit(1);
  return result[0];
}

/**
 * Create a new user
 */
export async function createUser(data: NewUser): Promise<User> {
  const result = await db.insert(users).values(data).returning();
  return result[0]!;
}

/**
 * Update a user
 */
export async function updateUser(did: string, data: Partial<NewUser>): Promise<User | undefined> {
  const result = await db
    .update(users)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(users.did, did))
    .returning();
  return result[0];
}

/**
 * Delete a user
 */
export async function deleteUser(did: string): Promise<void> {
  await db.delete(users).where(eq(users.did, did));
}

/**
 * Upsert a user (create or update)
 */
export async function upsertUser(data: NewUser): Promise<User> {
  const existing = await getUserByDid(data.did);
  if (existing) {
    return (await updateUser(data.did, data))!;
  }
  return createUser(data);
}

// TODO: Add more query functions as needed:
// - List users with pagination
// - Search users by handle/name
// - Get user statistics

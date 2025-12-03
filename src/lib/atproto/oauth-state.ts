/**
 * OAuth State Management
 *
 * Handles temporary storage of OAuth state during the authorization flow.
 * State includes PKCE code verifier and DPoP key pair for security.
 *
 * State lifecycle:
 * 1. Create state before redirecting to OAuth provider
 * 2. Retrieve state when handling callback
 * 3. Delete state after successful token exchange
 *
 * States expire after 15 minutes to prevent replay attacks.
 */

import { eq, lt } from 'drizzle-orm';

import { db } from '@/lib/db/client';
import { oauthStates } from '@/lib/db/schema';

import {
  generateCodeVerifier,
  generateDPoPKeyPair,
  exportPublicKeyJWK,
  exportPrivateKey,
  importPrivateKey,
  base64UrlEncode,
  base64UrlDecode,
} from './crypto';

/**
 * Creates a new OAuth state and stores it in the database.
 *
 * @param handle - Optional AT Protocol handle (e.g., "alice.bsky.social")
 * @returns State string, code verifier, and DPoP key pair
 */
export async function createOAuthState(handle?: string): Promise<{
  state: string;
  codeVerifier: string;
  dpopKeyPair: { private: CryptoKey; publicJWK: JsonWebKey };
}> {
  // Generate unique state identifier
  const state = crypto.randomUUID();

  // Generate PKCE code verifier
  const codeVerifier = generateCodeVerifier();

  // Generate DPoP key pair
  const keyPair = await generateDPoPKeyPair();
  const publicJWK = await exportPublicKeyJWK(keyPair.publicKey);
  const privateKeyData = await exportPrivateKey(keyPair.privateKey);

  // Convert private key to base64url for storage
  const dpopKeyPrivate = base64UrlEncode(privateKeyData);

  // Set expiration to 15 minutes from now
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  // Store in database
  await db.insert(oauthStates).values({
    state,
    codeVerifier,
    dpopKeyPrivate,
    dpopKeyPublicJwk: publicJWK,
    handle: handle ?? null,
    expiresAt,
  });

  return {
    state,
    codeVerifier,
    dpopKeyPair: {
      private: keyPair.privateKey,
      publicJWK,
    },
  };
}

/**
 * Retrieves OAuth state from the database.
 *
 * @param state - State string from OAuth callback
 * @returns State data including code verifier and DPoP keys, or null if not found/expired
 */
export async function getOAuthState(state: string): Promise<{
  codeVerifier: string;
  dpopKeyPrivate: CryptoKey;
  dpopKeyPublicJWK: JsonWebKey;
  handle?: string;
} | null> {
  // Query database
  const results = await db
    .select()
    .from(oauthStates)
    .where(eq(oauthStates.state, state))
    .limit(1);

  const record = results[0];

  // Check if state exists
  if (!record) {
    return null;
  }

  // Check if state has expired
  const now = new Date();
  if (record.expiresAt < now) {
    return null;
  }

  // Import DPoP private key
  const privateKeyData = base64UrlDecode(record.dpopKeyPrivate);
  const dpopKeyPrivate = await importPrivateKey(privateKeyData);

  return {
    codeVerifier: record.codeVerifier,
    dpopKeyPrivate,
    dpopKeyPublicJWK: record.dpopKeyPublicJwk,
    handle: record.handle ?? undefined,
  };
}

/**
 * Deletes OAuth state from the database.
 *
 * Called after successful token exchange or when cleaning up expired states.
 *
 * @param state - State string to delete
 */
export async function deleteOAuthState(state: string): Promise<void> {
  await db.delete(oauthStates).where(eq(oauthStates.state, state));
}

/**
 * Cleans up expired OAuth states from the database.
 *
 * Should be called periodically (e.g., via cron job) to prevent table bloat.
 */
export async function cleanupExpiredStates(): Promise<void> {
  const now = new Date();
  await db.delete(oauthStates).where(lt(oauthStates.expiresAt, now));
}

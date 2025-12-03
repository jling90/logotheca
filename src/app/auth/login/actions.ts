/**
 * Server actions for OAuth login flow
 *
 * These actions run on the server and can safely access database and
 * server-side OAuth functions without exposing them to the client bundle.
 */

'use server';

import { generateAuthUrl } from '@/lib/atproto/auth';

/**
 * Initiate OAuth flow
 *
 * Generates an OAuth authorization URL with PKCE challenge and DPoP keys.
 * State is stored server-side in the database for security.
 *
 * @param handle - Optional AT Protocol handle (e.g., "alice.bsky.social")
 * @returns Authorization URL to redirect to
 */
export async function initiateOAuthFlow(
  handle?: string
): Promise<{ url: string }> {
  const { url } = await generateAuthUrl(handle);
  return { url };
}

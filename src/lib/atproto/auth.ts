/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * AT Protocol OAuth 2.0 authentication helpers
 * Implements DPoP (Demonstrating Proof-of-Possession) tokens
 */

import type { BskyAgent } from '@atproto/api';

/**
 * OAuth configuration
 */
export const OAUTH_CONFIG = {
  clientId: process.env['ATPROTO_CLIENT_ID'] || process.env['NEXT_PUBLIC_ATPROTO_CLIENT_ID'] || '',
  redirectUri: `${process.env['NEXT_PUBLIC_APP_URL'] || 'http://localhost:3000'}/auth/callback`,
  scope: 'atproto',
};

/**
 * Generate OAuth authorization URL
 * TODO: Implement full OAuth 2.0 PKCE flow with DPoP
 */
export function generateAuthUrl(state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: OAUTH_CONFIG.clientId,
    redirect_uri: OAUTH_CONFIG.redirectUri,
    scope: OAUTH_CONFIG.scope,
    state,
  });

  // TODO: Add PKCE parameters (code_challenge, code_challenge_method)
  // TODO: Generate and store DPoP key pair

  return `https://bsky.social/oauth/authorize?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 * TODO: Implement token exchange with DPoP
 */
export async function exchangeCodeForTokens(code: string): Promise<{
  accessJwt: string;
  refreshJwt: string;
  did: string;
  handle: string;
}> {
  // TODO: Implement OAuth token exchange
  // TODO: Include DPoP proof in request
  // TODO: Store tokens securely

  throw new Error('OAuth token exchange not yet implemented');
}

/**
 * Refresh access token
 * TODO: Implement token refresh with DPoP
 */
export async function refreshAccessToken(refreshToken: string): Promise<{
  accessJwt: string;
  refreshJwt: string;
}> {
  // TODO: Implement token refresh
  // TODO: Include DPoP proof in request

  throw new Error('Token refresh not yet implemented');
}

/**
 * Validate session and refresh if needed
 */
export async function validateSession(agent: BskyAgent): Promise<boolean> {
  try {
    // TODO: Check if session is valid
    // TODO: Refresh if expired
    return !!agent.session;
  } catch {
    return false;
  }
}

// TODO: Implement:
// - PKCE (Proof Key for Code Exchange) generation
// - DPoP key pair generation and management
// - DPoP proof generation
// - Secure token storage (HTTP-only cookies)
// - Session management

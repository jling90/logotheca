/**
 * AT Protocol OAuth 2.0 authentication
 *
 * Implements secure OAuth flow with:
 * - PKCE (Proof Key for Code Exchange) for authorization code protection
 * - DPoP (Demonstrating Proof-of-Possession) for token binding
 *
 * Flow:
 * 1. Generate authorization URL with PKCE challenge
 * 2. User authorizes on AT Protocol provider
 * 3. Exchange authorization code for tokens with DPoP proof
 * 4. Refresh tokens as needed with DPoP proof
 */

import { z } from 'zod';

import { generateCodeChallenge, createDPoPProof } from './crypto';
import { createOAuthState, getOAuthState, deleteOAuthState } from './oauth-state';

/**
 * OAuth configuration
 *
 * Uses getter function to ensure environment variables are read at runtime,
 * not at module load time. This is critical for Next.js server-side code
 * where .env files are loaded after module initialization.
 */
function getOAuthConfig() {
  const clientId = process.env['ATPROTO_CLIENT_ID'] || process.env['NEXT_PUBLIC_ATPROTO_CLIENT_ID'] || '';

  return {
    clientId,
    redirectUri: `${process.env['NEXT_PUBLIC_APP_URL'] || 'http://127.0.0.1:3000'}/auth/callback`,
    scope: 'atproto',
  };
}

// Export for backward compatibility and testing
export const OAUTH_CONFIG = getOAuthConfig();

/**
 * AT Protocol OAuth endpoints
 */
const TOKEN_ENDPOINT = 'https://bsky.social/oauth/token';
const AUTHORIZATION_ENDPOINT = 'https://bsky.social/oauth/authorize';

/**
 * Zod schema for successful OAuth token response
 */
const oauthTokenResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.string(),
  expires_in: z.number(),
  sub: z.string(), // DID
});

/**
 * Zod schema for OAuth error response
 */
const oauthErrorResponseSchema = z.object({
  error: z.string(),
  error_description: z.string().optional(),
});

/**
 * Generate OAuth authorization URL with PKCE
 *
 * Creates a new OAuth state with:
 * - Random state parameter (UUID)
 * - PKCE code verifier (stored server-side)
 * - DPoP key pair (stored server-side)
 *
 * @param handle - Optional AT Protocol handle (e.g., "alice.bsky.social")
 * @returns Authorization URL and state parameter
 */
export async function generateAuthUrl(handle?: string): Promise<{
  url: string;
  state: string;
}> {
  // Create OAuth state (generates and stores PKCE verifier + DPoP keys)
  const { state, codeVerifier } = await createOAuthState(handle);

  // Generate PKCE code challenge from verifier
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  // Get OAuth config at runtime to ensure env vars are loaded
  const config = getOAuthConfig();

  // Build authorization URL with all OAuth parameters
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scope,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256', // SHA-256
  });

  return {
    url: `${AUTHORIZATION_ENDPOINT}?${params.toString()}`,
    state,
  };
}

/**
 * Exchange authorization code for tokens
 *
 * Validates state, retrieves PKCE verifier and DPoP keys, then exchanges
 * the authorization code for access and refresh tokens.
 *
 * @param code - Authorization code from OAuth callback
 * @param state - State parameter from OAuth callback
 * @returns Tokens, user info, and DPoP keys for session storage
 * @throws Error if state is invalid/expired or token exchange fails
 */
export async function exchangeCodeForTokens(
  code: string,
  state: string
): Promise<{
  accessJwt: string;
  refreshJwt: string;
  did: string;
  handle: string;
  expiresIn: number;
  dpopKeyPrivate: CryptoKey;
  dpopKeyPublicJWK: JsonWebKey;
}> {
  // Retrieve OAuth state (includes PKCE verifier and DPoP keys)
  const oauthState = await getOAuthState(state);
  if (!oauthState) {
    throw new Error('Invalid or expired state');
  }

  // Create DPoP proof for token endpoint
  const dpopProof = await createDPoPProof({
    privateKey: oauthState.dpopKeyPrivate,
    publicKeyJWK: oauthState.dpopKeyPublicJWK,
    htm: 'POST',
    htu: TOKEN_ENDPOINT,
  });

  // Get OAuth config at runtime
  const config = getOAuthConfig();

  // Exchange authorization code for tokens
  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      DPoP: dpopProof,
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
      client_id: config.clientId,
      code_verifier: oauthState.codeVerifier,
    }),
  });

  // Parse response
  const rawData: unknown = await response.json();

  // Handle error responses
  if (!response.ok) {
    const errorData = oauthErrorResponseSchema.parse(rawData);
    throw new Error(
      errorData.error || `Token exchange failed: ${response.status}`
    );
  }

  // Validate successful token response
  const data = oauthTokenResponseSchema.parse(rawData);

  // Extract handle from OAuth state or DID
  // Format: did:plc:abc123 -> use stored handle or fallback to did
  const handle = oauthState.handle || data.sub;

  // Clean up state after successful exchange
  await deleteOAuthState(state);

  // Return tokens with DPoP keys and handle for session storage
  return {
    accessJwt: data.access_token,
    refreshJwt: data.refresh_token,
    did: data.sub,
    handle,
    expiresIn: data.expires_in,
    dpopKeyPrivate: oauthState.dpopKeyPrivate,
    dpopKeyPublicJWK: oauthState.dpopKeyPublicJWK,
  };
}

/**
 * Refresh access token using refresh token
 *
 * Generates a new DPoP proof and exchanges the refresh token for
 * a new access token and refresh token pair.
 *
 * @param refreshJwt - Current refresh token
 * @param dpopKeyPrivate - DPoP private key from session
 * @param dpopKeyPublicJWK - DPoP public key JWK from session
 * @returns New token pair
 * @throws Error if refresh fails
 */
export async function refreshAccessToken(
  refreshJwt: string,
  dpopKeyPrivate: CryptoKey,
  dpopKeyPublicJWK: JsonWebKey
): Promise<{
  accessJwt: string;
  refreshJwt: string;
  expiresIn: number;
}> {
  // Attempt token refresh (may need to retry with nonce)
  return await attemptTokenRefresh(
    refreshJwt,
    dpopKeyPrivate,
    dpopKeyPublicJWK
  );
}

/**
 * Internal helper to attempt token refresh with optional nonce retry
 *
 * Some OAuth servers require a nonce in the DPoP proof. If the first
 * request fails with a nonce challenge, retry with the provided nonce.
 *
 * @param refreshJwt - Refresh token
 * @param dpopKeyPrivate - DPoP private key
 * @param dpopKeyPublicJWK - DPoP public key JWK
 * @param nonce - Optional nonce from previous request
 * @returns New token pair
 */
async function attemptTokenRefresh(
  refreshJwt: string,
  dpopKeyPrivate: CryptoKey,
  dpopKeyPublicJWK: JsonWebKey,
  nonce?: string
): Promise<{
  accessJwt: string;
  refreshJwt: string;
  expiresIn: number;
}> {
  // Create DPoP proof for token endpoint
  const dpopProof = await createDPoPProof({
    privateKey: dpopKeyPrivate,
    publicKeyJWK: dpopKeyPublicJWK,
    htm: 'POST',
    htu: TOKEN_ENDPOINT,
    nonce,
  });

  // Get OAuth config at runtime
  const config = getOAuthConfig();

  // Send refresh token request
  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      DPoP: dpopProof,
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshJwt,
      client_id: config.clientId,
    }),
  });

  // Parse response
  const rawData: unknown = await response.json();

  // Handle nonce challenge or errors
  if (!response.ok) {
    const dpopNonce = response.headers.get('DPoP-Nonce');
    const errorData = oauthErrorResponseSchema.parse(rawData);

    // If server requires nonce, retry with nonce
    if (errorData.error === 'use_dpop_nonce' && dpopNonce && !nonce) {
      return attemptTokenRefresh(
        refreshJwt,
        dpopKeyPrivate,
        dpopKeyPublicJWK,
        dpopNonce
      );
    }

    throw new Error(
      errorData.error || `Token refresh failed: ${response.status}`
    );
  }

  // Validate successful token response
  const data = oauthTokenResponseSchema.parse(rawData);

  return {
    accessJwt: data.access_token,
    refreshJwt: data.refresh_token,
    expiresIn: data.expires_in,
  };
}

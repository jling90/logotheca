import { describe, it, expect, afterEach, vi } from 'vitest';

import {
  generateAuthUrl,
  exchangeCodeForTokens,
  refreshAccessToken,
} from '@/lib/atproto/auth';
import { getOAuthState } from '@/lib/atproto/oauth-state';
import { db } from '@/lib/db/client';
import { oauthStates } from '@/lib/db/schema';

// Mock fetch for OAuth server interactions
const mockFetch = vi.fn();
global.fetch = mockFetch as unknown as typeof fetch;

// Set environment variables for tests
process.env['ATPROTO_CLIENT_ID'] = 'https://test.example.com/client-metadata.json';
process.env['NEXT_PUBLIC_APP_URL'] = 'http://localhost:3000';

describe('OAuth Flow', () => {
  // Clean up after each test
  afterEach(async () => {
    await db.delete(oauthStates);
    vi.clearAllMocks();
  });

  describe('generateAuthUrl', () => {
    it('should return authorization URL and state', async () => {
      const result = await generateAuthUrl();

      expect(result).toHaveProperty('url');
      expect(result).toHaveProperty('state');
      expect(result.url).toContain('https://bsky.social/oauth/authorize');
      expect(result.state).toBeTruthy();
    });

    it('should generate valid UUID for state', async () => {
      const result = await generateAuthUrl();

      // UUID v4 format
      expect(result.state).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });

    it('should include all required OAuth parameters', async () => {
      const result = await generateAuthUrl();
      const url = new URL(result.url);

      expect(url.searchParams.get('response_type')).toBe('code');
      expect(url.searchParams.get('client_id')).toBeDefined();
      expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:3000/auth/callback');
      expect(url.searchParams.get('scope')).toBe('atproto');
      expect(url.searchParams.get('state')).toBe(result.state);
    });

    it('should include PKCE code_challenge parameter', async () => {
      const result = await generateAuthUrl();
      const url = new URL(result.url);

      const codeChallenge = url.searchParams.get('code_challenge');
      expect(codeChallenge).toBeTruthy();
      expect(codeChallenge).toHaveLength(43); // Base64url SHA-256 hash
    });

    it('should use S256 code_challenge_method', async () => {
      const result = await generateAuthUrl();
      const url = new URL(result.url);

      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    });

    it('should store state in database with code verifier', async () => {
      const result = await generateAuthUrl();

      const storedState = await getOAuthState(result.state);
      expect(storedState).not.toBeNull();
      if (!storedState) throw new Error('State should exist');

      expect(storedState.codeVerifier).toHaveLength(128);
      expect(storedState.dpopKeyPrivate).toBeTruthy();
      expect(storedState.dpopKeyPublicJWK).toBeTruthy();
    });

    it('should store optional handle if provided', async () => {
      const handle = 'alice.bsky.social';
      const result = await generateAuthUrl(handle);

      const storedState = await getOAuthState(result.state);
      expect(storedState).not.toBeNull();
      if (!storedState) throw new Error('State should exist');

      expect(storedState.handle).toBe(handle);
    });

    it('should generate different states for concurrent calls', async () => {
      const [result1, result2, result3] = await Promise.all([
        generateAuthUrl(),
        generateAuthUrl(),
        generateAuthUrl(),
      ]);

      expect(result1.state).not.toBe(result2.state);
      expect(result2.state).not.toBe(result3.state);
      expect(result1.state).not.toBe(result3.state);
    });

    it('should generate different code challenges for different states', async () => {
      const result1 = await generateAuthUrl();
      const result2 = await generateAuthUrl();

      const url1 = new URL(result1.url);
      const url2 = new URL(result2.url);

      const challenge1 = url1.searchParams.get('code_challenge');
      const challenge2 = url2.searchParams.get('code_challenge');

      expect(challenge1).not.toBe(challenge2);
    });
  });

  describe('exchangeCodeForTokens', () => {
    it('should exchange valid code and state for tokens', async () => {
      // Setup: Generate auth URL to create state
      const { state } = await generateAuthUrl('test.bsky.social');

      // Mock successful token response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'mock_access_token',
          refresh_token: 'mock_refresh_token',
          token_type: 'DPoP',
          expires_in: 3600,
          sub: 'did:plc:test123',
        }),
      } as Response);

      const result = await exchangeCodeForTokens('mock_code', state);

      expect(result.accessJwt).toBe('mock_access_token');
      expect(result.refreshJwt).toBe('mock_refresh_token');
      expect(result.did).toBe('did:plc:test123');
      expect(result.expiresIn).toBe(3600);
    });

    it('should include DPoP proof in token request headers', async () => {
      const { state } = await generateAuthUrl();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'token',
          refresh_token: 'refresh',
          token_type: 'DPoP',
          expires_in: 3600,
          sub: 'did:plc:test',
        })),
      } as Response);

      await exchangeCodeForTokens('code', state);

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            DPoP: expect.any(String),
          }),
        })
      );
    });

    it('should send POST request with correct body parameters', async () => {
      const { state } = await generateAuthUrl();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'token',
          refresh_token: 'refresh',
          token_type: 'DPoP',
          expires_in: 3600,
          sub: 'did:plc:test',
        })),
      } as Response);

      await exchangeCodeForTokens('auth_code', state);

      const fetchCall = mockFetch.mock.calls[0];
      if (!fetchCall) throw new Error('fetch should have been called');

      const [_url, options] = fetchCall;
      expect(options?.method).toBe('POST');
      expect(options?.headers).toMatchObject({
        'Content-Type': 'application/x-www-form-urlencoded',
      });

      const body = options?.body?.toString();
      expect(body).toContain('grant_type=authorization_code');
      expect(body).toContain('code=auth_code');
      expect(body).toContain('code_verifier=');
    });

    it('should throw error for invalid state', async () => {
      await expect(
        exchangeCodeForTokens('code', 'invalid-state')
      ).rejects.toThrow('Invalid or expired state');
    });

    it('should throw error for expired state', async () => {
      const { state } = await generateAuthUrl();

      // Manually expire the state
      await db
        .update(oauthStates)
        .set({ expiresAt: new Date(Date.now() - 1000) });

      await expect(exchangeCodeForTokens('code', state)).rejects.toThrow(
        'Invalid or expired state'
      );
    });

    it('should delete state after successful token exchange', async () => {
      const { state } = await generateAuthUrl();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'token',
          refresh_token: 'refresh',
          token_type: 'DPoP',
          expires_in: 3600,
          sub: 'did:plc:test',
        })),
      } as Response);

      await exchangeCodeForTokens('code', state);

      // State should be deleted
      const storedState = await getOAuthState(state);
      expect(storedState).toBeNull();
    });

    it('should return DPoP keys for session storage', async () => {
      const { state } = await generateAuthUrl();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'token',
          refresh_token: 'refresh',
          token_type: 'DPoP',
          expires_in: 3600,
          sub: 'did:plc:test',
        })),
      } as Response);

      const result = await exchangeCodeForTokens('code', state);

      expect(result.dpopKeyPrivate).toBeTruthy();
      expect(result.dpopKeyPublicJWK).toBeTruthy();
      expect(result.dpopKeyPublicJWK).toHaveProperty('kty', 'EC');
      expect(result.dpopKeyPublicJWK).toHaveProperty('crv', 'P-256');
    });

    it('should handle OAuth error responses', async () => {
      const { state } = await generateAuthUrl();

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve({
          error: 'invalid_grant',
          error_description: 'Authorization code is invalid',
        })),
      } as Response);

      await expect(exchangeCodeForTokens('bad_code', state)).rejects.toThrow(
        'invalid_grant'
      );
    });

    it('should handle network errors', async () => {
      const { state } = await generateAuthUrl();

      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(exchangeCodeForTokens('code', state)).rejects.toThrow(
        'Network error'
      );
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh tokens with valid refresh token', async () => {
      // Mock DPoP key pair
      const mockKeyPair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify']
      );

      const mockPublicJWK = await crypto.subtle.exportKey(
        'jwk',
        mockKeyPair.publicKey
      );

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'new_access_token',
          refresh_token: 'new_refresh_token',
          token_type: 'DPoP',
          expires_in: 3600,
        })),
      } as Response);

      const result = await refreshAccessToken(
        'old_refresh_token',
        mockKeyPair.privateKey,
        mockPublicJWK
      );

      expect(result.accessJwt).toBe('new_access_token');
      expect(result.refreshJwt).toBe('new_refresh_token');
      expect(result.expiresIn).toBe(3600);
    });

    it('should include DPoP proof in refresh request', async () => {
      const mockKeyPair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify']
      );

      const mockPublicJWK = await crypto.subtle.exportKey(
        'jwk',
        mockKeyPair.publicKey
      );

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'new_token',
          refresh_token: 'new_refresh',
          token_type: 'DPoP',
          expires_in: 3600,
        })),
      } as Response);

      await refreshAccessToken(
        'refresh_token',
        mockKeyPair.privateKey,
        mockPublicJWK
      );

      expect(fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            DPoP: expect.any(String),
          }),
        })
      );
    });

    it('should send POST request with refresh_token grant type', async () => {
      const mockKeyPair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify']
      );

      const mockPublicJWK = await crypto.subtle.exportKey(
        'jwk',
        mockKeyPair.publicKey
      );

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'new_token',
          refresh_token: 'new_refresh',
          token_type: 'DPoP',
          expires_in: 3600,
        })),
      } as Response);

      await refreshAccessToken(
        'old_refresh',
        mockKeyPair.privateKey,
        mockPublicJWK
      );

      const fetchCall = mockFetch.mock.calls[0];
      if (!fetchCall) throw new Error('fetch should have been called');

      const [_url, options] = fetchCall;
      const body = options?.body?.toString();

      expect(body).toContain('grant_type=refresh_token');
      expect(body).toContain('refresh_token=old_refresh');
    });

    it('should handle invalid refresh token', async () => {
      const mockKeyPair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify']
      );

      const mockPublicJWK = await crypto.subtle.exportKey(
        'jwk',
        mockKeyPair.publicKey
      );

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers(),
        json: () => Promise.resolve({
          error: 'invalid_grant',
          error_description: 'Refresh token is invalid or expired',
        })),
      } as Response);

      await expect(
        refreshAccessToken('invalid_token', mockKeyPair.privateKey, mockPublicJWK)
      ).rejects.toThrow('invalid_grant');
    });

    it('should handle DPoP nonce challenges', async () => {
      const mockKeyPair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        true,
        ['sign', 'verify']
      );

      const mockPublicJWK = await crypto.subtle.exportKey(
        'jwk',
        mockKeyPair.publicKey
      );

      // First request fails with nonce requirement
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: new Headers({
          'DPoP-Nonce': 'server-provided-nonce',
        }),
        json: () => Promise.resolve({
          error: 'use_dpop_nonce',
        })),
      } as Response);

      // Second request succeeds with nonce
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          access_token: 'new_token',
          refresh_token: 'new_refresh',
          token_type: 'DPoP',
          expires_in: 3600,
        })),
      } as Response);

      const result = await refreshAccessToken(
        'refresh_token',
        mockKeyPair.privateKey,
        mockPublicJWK
      );

      expect(result.accessJwt).toBe('new_token');
      expect(fetch).toHaveBeenCalledTimes(2);
    });
  });
});

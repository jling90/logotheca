import { eq } from 'drizzle-orm';
import { describe, it, expect, afterEach } from 'vitest';

import {
  createOAuthState,
  getOAuthState,
  deleteOAuthState,
} from '@/lib/atproto/oauth-state';
import { db } from '@/lib/db/client';
import { oauthStates } from '@/lib/db/schema';

describe('OAuth State Management', () => {
  // Clean up test data after each test
  afterEach(async () => {
    await db.delete(oauthStates);
  });

  describe('createOAuthState', () => {
    it('should create a new OAuth state with valid UUID', async () => {
      const result = await createOAuthState();

      expect(result.state).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      );
    });

    it('should generate a 128-character code verifier', async () => {
      const result = await createOAuthState();

      expect(result.codeVerifier).toHaveLength(128);
      expect(result.codeVerifier).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it('should generate DPoP key pair', async () => {
      const result = await createOAuthState();

      expect(result.dpopKeyPair).toHaveProperty('private');
      expect(result.dpopKeyPair).toHaveProperty('publicJWK');

      // Verify public JWK structure
      expect(result.dpopKeyPair.publicJWK).toHaveProperty('kty', 'EC');
      expect(result.dpopKeyPair.publicJWK).toHaveProperty('crv', 'P-256');
      expect(result.dpopKeyPair.publicJWK).toHaveProperty('x');
      expect(result.dpopKeyPair.publicJWK).toHaveProperty('y');
    });

    it('should store state in database with 15-minute expiration', async () => {
      const result = await createOAuthState();

      // Query database
      const stored = await db
        .select()
        .from(oauthStates)
        .where(eq(oauthStates.state, result.state))
        .limit(1);

      expect(stored).toHaveLength(1);
      const state = stored[0];
      if (!state) throw new Error('State not found');

      expect(state.state).toBe(result.state);
      expect(state.codeVerifier).toBe(result.codeVerifier);

      // Check expiration is approximately 15 minutes from now
      const now = new Date();
      const expiresAt = new Date(state.expiresAt);
      const diffMinutes = (expiresAt.getTime() - now.getTime()) / 1000 / 60;

      expect(diffMinutes).toBeGreaterThan(14);
      expect(diffMinutes).toBeLessThan(16);
    });

    it('should store optional handle if provided', async () => {
      const handle = 'alice.bsky.social';
      const result = await createOAuthState(handle);

      const stored = await db
        .select()
        .from(oauthStates)
        .where(eq(oauthStates.state, result.state))
        .limit(1);

      const state = stored[0];
      if (!state) throw new Error('State not found');

      expect(state.handle).toBe(handle);
    });

    it('should generate different states for concurrent calls', async () => {
      const [result1, result2, result3] = await Promise.all([
        createOAuthState(),
        createOAuthState(),
        createOAuthState(),
      ]);

      expect(result1.state).not.toBe(result2.state);
      expect(result2.state).not.toBe(result3.state);
      expect(result1.state).not.toBe(result3.state);

      expect(result1.codeVerifier).not.toBe(result2.codeVerifier);
      expect(result2.codeVerifier).not.toBe(result3.codeVerifier);
    });
  });

  describe('getOAuthState', () => {
    it('should retrieve existing state', async () => {
      const created = await createOAuthState();

      const retrieved = await getOAuthState(created.state);

      expect(retrieved).not.toBeNull();
      if (!retrieved) throw new Error('State should exist');

      expect(retrieved.codeVerifier).toBe(created.codeVerifier);
      expect(retrieved.dpopKeyPublicJWK).toEqual(created.dpopKeyPair.publicJWK);
    });

    it('should return null for non-existent state', async () => {
      const result = await getOAuthState('non-existent-state');

      expect(result).toBeNull();
    });

    it('should return null for expired state', async () => {
      // Create a state that's already expired
      const created = await createOAuthState();

      // Manually update the expiration to the past
      await db
        .update(oauthStates)
        .set({ expiresAt: new Date(Date.now() - 1000) }) // 1 second ago
        .where(eq(oauthStates.state, created.state));

      const retrieved = await getOAuthState(created.state);

      expect(retrieved).toBeNull();
    });

    it('should correctly import DPoP private key', async () => {
      const created = await createOAuthState();

      const retrieved = await getOAuthState(created.state);
      if (!retrieved) throw new Error('State should exist');

      // Verify the private key can be used for signing
      const testData = new TextEncoder().encode('test data');
      const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        retrieved.dpopKeyPrivate,
        testData
      );

      expect(signature.byteLength).toBeGreaterThan(0);
    });

    it('should retrieve optional handle if stored', async () => {
      const handle = 'bob.bsky.social';
      const created = await createOAuthState(handle);

      const retrieved = await getOAuthState(created.state);
      if (!retrieved) throw new Error('State should exist');

      expect(retrieved.handle).toBe(handle);
    });
  });

  describe('deleteOAuthState', () => {
    it('should delete existing state', async () => {
      const created = await createOAuthState();

      await deleteOAuthState(created.state);

      // Verify it's deleted
      const stored = await db
        .select()
        .from(oauthStates)
        .where(eq(oauthStates.state, created.state))
        .limit(1);

      expect(stored).toHaveLength(0);
    });

    it('should not throw error when deleting non-existent state', async () => {
      // Should resolve successfully without throwing
      await expect(deleteOAuthState('non-existent-state')).resolves.toBeUndefined();
    });

    it('should make state unretrievable after deletion', async () => {
      const created = await createOAuthState();

      await deleteOAuthState(created.state);

      const retrieved = await getOAuthState(created.state);
      expect(retrieved).toBeNull();
    });
  });

  describe('State Lifecycle', () => {
    it('should support create -> retrieve -> delete flow', async () => {
      // Create
      const created = await createOAuthState('test.bsky.social');
      expect(created.state).toBeTruthy();

      // Retrieve
      const retrieved = await getOAuthState(created.state);
      expect(retrieved).not.toBeNull();
      if (!retrieved) throw new Error('State should exist');
      expect(retrieved.codeVerifier).toBe(created.codeVerifier);
      expect(retrieved.handle).toBe('test.bsky.social');

      // Delete
      await deleteOAuthState(created.state);

      // Verify deleted
      const afterDelete = await getOAuthState(created.state);
      expect(afterDelete).toBeNull();
    });
  });
});

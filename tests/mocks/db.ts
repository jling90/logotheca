/**
 * Mock database for unit tests
 *
 * Provides an in-memory implementation of database operations
 * to allow fast unit testing without requiring PostgreSQL.
 */

import { vi } from 'vitest';

import type { OAuthState } from '@/lib/db/schema';

// In-memory storage for OAuth states
const oauthStatesStore = new Map<string, OAuthState>();

/**
 * Mock implementation of Drizzle ORM query builder
 */
export const createMockDb = () => {
  const mockDb = {
    insert: vi.fn((_table) => ({
      values: vi.fn((data: OAuthState) => {
        oauthStatesStore.set(data.state, data);
        return Promise.resolve([data]);
      }),
    })),

    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(() => {
            // Return array of results based on where clause
            // This is simplified - in real implementation would filter by state
            return Promise.resolve(Array.from(oauthStatesStore.values()));
          }),
        })),
      })),
    })),

    update: vi.fn(() => ({
      set: vi.fn(() => ({
        where: vi.fn(() => {
          // Update operation
          return Promise.resolve({});
        }),
      })),
    })),

    delete: vi.fn(() => ({
      where: vi.fn(() => {
        // Delete operation
        return Promise.resolve({});
      }),
    })),
  };

  return {
    db: mockDb,
    store: oauthStatesStore,
  };
};

/**
 * Clear all data from mock database
 */
export const clearMockDb = () => {
  oauthStatesStore.clear();
};

/**
 * Get state from mock database
 */
export const getMockState = (state: string): OAuthState | undefined => {
  return oauthStatesStore.get(state);
};

/**
 * Set state in mock database
 */
export const setMockState = (state: string, data: OAuthState) => {
  oauthStatesStore.set(state, data);
};

/**
 * Delete state from mock database
 */
export const deleteMockState = (state: string) => {
  oauthStatesStore.delete(state);
};

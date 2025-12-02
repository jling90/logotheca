/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Profile router
 * Handles user profile operations
 */

import { z } from 'zod';

import { router, protectedProcedure, publicProcedure } from '../trpc';

export const profileRouter = router({
  /**
   * Get current user's profile
   * TODO: Implement profile retrieval
   */
  get: protectedProcedure.query(async ({ ctx }) => {
    // TODO: Fetch user profile from cache or PDS
    // TODO: Return profile data
    throw new Error('Profile retrieval not yet implemented');
  }),

  /**
   * Get public profile by handle
   * TODO: Implement public profile retrieval
   */
  getByHandle: publicProcedure.input(z.object({ handle: z.string() })).query(async ({ input }) => {
    // TODO: Fetch user profile from cache or PDS
    // TODO: Return public profile data
    throw new Error('Public profile retrieval not yet implemented');
  }),

  /**
   * Update profile
   * TODO: Implement profile update
   */
  update: protectedProcedure
    .input(
      z.object({
        displayName: z.string().optional(),
        description: z.string().optional(),
        avatar: z.string().url().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Update profile in PDS
      // TODO: Update cache
      // TODO: Return updated profile
      throw new Error('Profile update not yet implemented');
    }),

  /**
   * Get profile statistics
   * TODO: Implement profile stats
   */
  getStats: publicProcedure
    .input(z.object({ did: z.string() }))
    .query(async ({ input }) => {
      // TODO: Calculate stats (total recommendations, collections, etc.)
      // TODO: Return stats
      throw new Error('Profile stats not yet implemented');
    }),
});

/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * AI router
 * Handles AI-powered features (collection generation, suggestions)
 */

import { z } from 'zod';

import { router, protectedProcedure } from '../trpc';

export const aiRouter = router({
  /**
   * Generate collections from user's recommendations
   * TODO: Implement AI collection generation
   */
  generateCollections: protectedProcedure
    .input(
      z.object({
        count: z.number().min(1).max(10).default(3),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Fetch user's recommendations
      // TODO: Use AI to cluster and generate collection names
      // TODO: Create collection records in user's PDS
      // TODO: Return generated collections
      throw new Error('AI collection generation not yet implemented');
    }),

  /**
   * Get reading suggestions
   * TODO: Implement AI reading suggestions
   */
  suggest: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(20).default(5),
      })
    )
    .query(async ({ input, ctx }) => {
      // TODO: Analyze user's reading history
      // TODO: Use AI to generate suggestions
      // TODO: Return suggested links
      throw new Error('AI suggestions not yet implemented');
    }),

  /**
   * Generate collection name from links
   * TODO: Implement AI collection naming
   */
  nameCollection: protectedProcedure
    .input(
      z.object({
        linkIds: z.array(z.string()).min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Fetch link metadata
      // TODO: Use AI to generate collection name and description
      // TODO: Return generated name and description
      throw new Error('AI collection naming not yet implemented');
    }),
});

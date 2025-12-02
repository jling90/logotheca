/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Collections router
 * Handles collection CRUD operations
 */

import { z } from 'zod';

import {
  createCollectionInputSchema,
  updateCollectionInputSchema,
} from '@/lib/lexicon/schemas';

import { router, protectedProcedure, publicProcedure } from '../trpc';

export const collectionsRouter = router({
  /**
   * Create a new collection
   * TODO: Implement collection creation
   */
  create: protectedProcedure.input(createCollectionInputSchema).mutation(async ({ input, ctx }) => {
    // TODO: Create collection record in user's PDS
    // TODO: Cache in PostgreSQL
    // TODO: Return collection
    throw new Error('Collection creation not yet implemented');
  }),

  /**
   * Update a collection
   * TODO: Implement collection update
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        data: updateCollectionInputSchema,
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Update collection record in user's PDS
      // TODO: Update cache in PostgreSQL
      // TODO: Return updated collection
      throw new Error('Collection update not yet implemented');
    }),

  /**
   * Delete a collection
   * TODO: Implement collection deletion
   */
  delete: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ input, ctx }) => {
    // TODO: Delete collection record from user's PDS
    // TODO: Remove from cache
    // TODO: Return success
    throw new Error('Collection deletion not yet implemented');
  }),

  /**
   * Get user's collections
   * TODO: Implement collection listing
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    // TODO: Fetch from cache or PDS
    // TODO: Return collections
    throw new Error('Collection listing not yet implemented');
  }),

  /**
   * Get a single collection (public)
   * TODO: Implement single collection retrieval
   */
  get: publicProcedure
    .input(
      z.object({
        userDid: z.string(),
        collectionId: z.string(),
      })
    )
    .query(async ({ input }) => {
      // TODO: Fetch from cache or PDS
      // TODO: Check visibility
      // TODO: Return collection with links
      throw new Error('Collection retrieval not yet implemented');
    }),

  /**
   * Add a link to a collection
   * TODO: Implement adding link to collection
   */
  addLink: protectedProcedure
    .input(
      z.object({
        collectionId: z.string(),
        linkId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Update collection in PDS
      // TODO: Update cache
      // TODO: Return success
      throw new Error('Adding link to collection not yet implemented');
    }),

  /**
   * Remove a link from a collection
   * TODO: Implement removing link from collection
   */
  removeLink: protectedProcedure
    .input(
      z.object({
        collectionId: z.string(),
        linkId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Update collection in PDS
      // TODO: Update cache
      // TODO: Return success
      throw new Error('Removing link from collection not yet implemented');
    }),
});

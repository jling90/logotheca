/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Reading list router
 * Handles user's to-read list (bookmarks)
 */

import { z } from 'zod';

import { createBookmarkInputSchema } from '@/lib/lexicon/schemas';

import { router, protectedProcedure } from '../trpc';

export const readingListRouter = router({
  /**
   * Add a link to reading list
   * TODO: Implement bookmark creation
   */
  add: protectedProcedure.input(createBookmarkInputSchema).mutation(async ({ input, ctx }) => {
    // TODO: Create bookmark record in user's PDS
    // TODO: Cache in PostgreSQL
    // TODO: Return success
    throw new Error('Bookmark creation not yet implemented');
  }),

  /**
   * Remove a link from reading list
   * TODO: Implement bookmark deletion
   */
  remove: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ input, ctx }) => {
    // TODO: Delete bookmark record from user's PDS
    // TODO: Remove from cache
    // TODO: Return success
    throw new Error('Bookmark deletion not yet implemented');
  }),

  /**
   * List reading list items
   * TODO: Implement bookmark listing
   */
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        priority: z.enum(['high', 'normal', 'low']).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      // TODO: Fetch from cache or PDS
      // TODO: Filter by priority if specified
      // TODO: Return paginated results
      throw new Error('Bookmark listing not yet implemented');
    }),

  /**
   * Update bookmark note/priority
   * TODO: Implement bookmark update
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        note: z.string().max(500).optional(),
        priority: z.enum(['high', 'normal', 'low']).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // TODO: Update bookmark in PDS
      // TODO: Update cache
      // TODO: Return updated bookmark
      throw new Error('Bookmark update not yet implemented');
    }),
});

/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Authentication router
 * Handles user login, logout, and session management
 */

import { z } from 'zod';

import { router, publicProcedure, protectedProcedure } from '../trpc';

export const authRouter = router({
  /**
   * Get current session
   */
  getSession: publicProcedure.query(({ ctx }) => {
    return {
      user: ctx.user,
    };
  }),

  /**
   * Login (OAuth flow initiation)
   * TODO: Implement OAuth 2.0 login flow
   */
  login: publicProcedure.mutation(async () => {
    // TODO: Generate OAuth state
    // TODO: Return authorization URL
    throw new Error('Login not yet implemented');
  }),

  /**
   * Logout
   * TODO: Implement session clearing
   */
  logout: protectedProcedure.mutation(async ({ ctx }) => {
    // TODO: Clear session cookies
    // TODO: Invalidate tokens
    return { success: true };
  }),

  /**
   * Handle OAuth callback
   * TODO: Implement OAuth token exchange
   */
  callback: publicProcedure
    .input(
      z.object({
        code: z.string(),
        state: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      // TODO: Validate state
      // TODO: Exchange code for tokens
      // TODO: Create session
      throw new Error('OAuth callback not yet implemented');
    }),
});

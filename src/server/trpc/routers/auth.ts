/**
 * Authentication router
 * Handles user login, logout, and session management
 */

import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { generateAuthUrl, exchangeCodeForTokens } from '@/lib/atproto/auth';
import { storeSessionInCookies, clearSessionFromCookies } from '@/lib/atproto/session';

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
   * Generates OAuth authorization URL for AT Protocol login
   */
  login: publicProcedure
    .input(
      z
        .object({
          handle: z.string().optional(),
        })
        .optional()
    )
    .mutation(async ({ input }) => {
      // Generate OAuth authorization URL with PKCE
      const { url, state } = await generateAuthUrl(input?.handle);

      return {
        authUrl: url,
        state, // Returned for client-side tracking (not security-sensitive)
      };
    }),

  /**
   * Logout
   * Clears user session
   */
  logout: protectedProcedure.mutation(async () => {
    // Clear session cookies
    await clearSessionFromCookies();

    return { success: true };
  }),

  /**
   * Handle OAuth callback
   * Exchanges authorization code for tokens and creates session
   */
  callback: publicProcedure
    .input(
      z.object({
        code: z.string(),
        state: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        // Exchange code for tokens (validates state internally)
        const tokenResponse = await exchangeCodeForTokens(input.code, input.state);

        // Calculate session expiration (token expires_in is in seconds)
        const expiresAt = new Date(Date.now() + tokenResponse.expiresIn * 1000).toISOString();

        // Create session object
        const session = {
          accessJwt: tokenResponse.accessJwt,
          refreshJwt: tokenResponse.refreshJwt,
          did: tokenResponse.did,
          handle: tokenResponse.handle,
          expiresAt,
        };

        // Store encrypted session in cookies
        await storeSessionInCookies(session);

        return {
          success: true,
          user: {
            did: tokenResponse.did,
            handle: tokenResponse.handle,
          },
        };
      } catch (error) {
        // Log error for debugging
        console.error('OAuth callback error:', error);

        // Return user-friendly error
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message:
            error instanceof Error
              ? error.message
              : 'Failed to complete authentication. Please try again.',
        });
      }
    }),
});

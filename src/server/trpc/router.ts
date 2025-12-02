/**
 * Root tRPC router
 * Combines all sub-routers into the main API router
 */

import { aiRouter } from './routers/ai';
import { authRouter } from './routers/auth';
import { collectionsRouter } from './routers/collections';
import { linksRouter } from './routers/links';
import { profileRouter } from './routers/profile';
import { readingListRouter } from './routers/reading-list';
import { router } from './trpc';

/**
 * Main API router
 */
export const appRouter = router({
  auth: authRouter,
  links: linksRouter,
  collections: collectionsRouter,
  profile: profileRouter,
  readingList: readingListRouter,
  ai: aiRouter,
});

/**
 * Type definition for the app router
 * This is used by tRPC clients for type inference
 */
export type AppRouter = typeof appRouter;

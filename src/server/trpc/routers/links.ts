/**
 * Links router
 * Handles link enrichment and CRUD operations
 */

import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { createLinkInputSchema, createRecommendationInputSchema } from '@/lib/lexicon/schemas';
import { createLinkMetadata } from '@/lib/atproto/pds';
import { getServiceAgent, isServiceAccountConfigured } from '@/lib/atproto/service-account';
import { hashUrl } from '@/lib/utils/url';
import { CacheService } from '@/server/services/cache.service';
import { EnrichmentService } from '@/server/services/enrichment.service';

import { router, protectedProcedure } from '../trpc';

export const linksRouter = router({
  /**
   * Enrich a link (fetch metadata)
   */
  enrich: protectedProcedure.input(createLinkInputSchema).mutation(async ({ input }) => {
    try {
      const enrichmentService = new EnrichmentService();
      const cacheService = new CacheService();

      // 1. Enrich the URL with metadata
      const metadata = await enrichmentService.enrichUrl(input.url);

      // 2. Generate ID for the link
      const linkId = hashUrl(metadata.url);

      // 3. Create link metadata in Logotheca PDS (if service account configured)
      let atUri = `at://logotheca/pub.logotheca.link.metadata/${linkId}`;
      let cid = 'placeholder-cid';

      if (isServiceAccountConfigured()) {
        try {
          const serviceAgent = await getServiceAgent();
          const result = await createLinkMetadata(serviceAgent, metadata);

          if (result) {
            atUri = result.uri;
            cid = result.cid;
          } else {
            console.warn('Failed to create link metadata in PDS, using placeholder');
          }
        } catch (error) {
          console.error('Error creating link metadata in PDS:', error);
          // Continue with placeholder - graceful degradation
        }
      } else {
        console.warn(
          'Service account not configured. Link metadata will only be cached locally. ' +
            'Set LOGOTHECA_SERVICE_DID, LOGOTHECA_SERVICE_HANDLE, and LOGOTHECA_SERVICE_APP_PASSWORD to enable PDS storage.'
        );
      }

      // 4. Cache in PostgreSQL
      await cacheService.cacheLinkMetadata(linkId, metadata, atUri, cid);

      // 5. Return enriched metadata
      return {
        id: linkId,
        metadata,
        atUri,
        cid,
      };
    } catch (error) {
      console.error('Failed to enrich link:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to enrich link',
      });
    }
  }),

  /**
   * Create a recommendation
   * TODO: Implement recommendation creation
   */
  create: protectedProcedure
    .input(createRecommendationInputSchema)
    .mutation(async () => {
      // TODO: Enrich link if not already enriched
      // TODO: Create recommendation record in user's PDS
      // TODO: Cache in PostgreSQL
      // TODO: Return success
      throw new Error('Recommendation creation not yet implemented');
    }),

  /**
   * Get user's recommendations
   * TODO: Implement recommendation listing
   */
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        cursor: z.string().optional(),
      })
    )
    .query(async () => {
      // TODO: Fetch from cache or PDS
      // TODO: Return paginated results
      throw new Error('Recommendation listing not yet implemented');
    }),

  /**
   * Get a single link with metadata
   * TODO: Implement single link retrieval
   */
  get: protectedProcedure.input(z.object({ url: z.string().url() })).query(async () => {
    // TODO: Fetch from cache or PDS
    // TODO: Return link metadata
    throw new Error('Link retrieval not yet implemented');
  }),
});

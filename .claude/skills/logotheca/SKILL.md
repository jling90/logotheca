---
name: logotheca
description: "Development skill for Logotheca, an AT Protocol-native reading recommendation app. Use this skill when working on any Logotheca codebase tasks including: implementing features, writing tests, debugging issues, creating components, working with AT Protocol/Lexicon schemas, tRPC routers, or any code in the logotheca repository."
---

# Logotheca Development Skill

## Project Overview

Logotheca is a reading recommendation app built on AT Protocol. Users share links to articles and curate collections. Data is stored in user-owned PDSes, not our database.

**Key principle**: User data sovereignty via AT Protocol.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14+ (App Router) |
| Language | TypeScript (strict mode) |
| API | tRPC |
| Validation | Zod |
| Database | PostgreSQL + Drizzle ORM |
| UI | Tailwind CSS + Radix UI |
| Testing | Vitest + Playwright |
| Protocol | AT Protocol (@atproto/api) |

## Development Workflow

**Always follow test-first approach:**

1. Define Zod schema for data shape
2. Write failing tests
3. Implement to pass tests
4. Run `npm run check` before committing

## Project Structure

```
src/
├── app/           # Next.js pages (App Router)
├── components/    # React components
├── lib/           # Shared utilities
│   ├── lexicon/   # Zod schemas matching AT Protocol Lexicons
│   ├── atproto/   # AT Protocol client wrapper
│   ├── db/        # Drizzle schema and queries
│   └── enrichment/# Link metadata scraping
├── server/        # Server-side code
│   ├── trpc/      # tRPC routers
│   └── services/  # Business logic
└── hooks/         # React hooks

tests/
├── unit/          # Vitest tests
├── integration/   # API integration tests
└── e2e/           # Playwright browser tests
```

## Lexicon Namespace

All AT Protocol records use `pub.logotheca.*` namespace:

| NSID | Owner | Purpose |
|------|-------|---------|
| `pub.logotheca.link.metadata` | Logotheca PDS | Canonical link metadata |
| `pub.logotheca.link.recommendation` | User PDS | User's read/recommended links |
| `pub.logotheca.link.bookmark` | User PDS | User's reading list (to-read) |
| `pub.logotheca.collection` | User PDS | Curated link collections |

## Code Patterns

### tRPC Router

```typescript
// src/server/trpc/routers/links.ts
import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';

export const linksRouter = router({
  create: protectedProcedure
    .input(z.object({
      url: z.string().url(),
      commentary: z.string().max(2000).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // 1. Enrich link metadata
      // 2. Write to user's PDS
      // 3. Cache in Postgres
      return { success: true };
    }),
});
```

### Zod Schema (Lexicon Mirror)

```typescript
// src/lib/lexicon/schemas.ts
import { z } from 'zod';

export const recommendationSchema = z.object({
  link: z.object({
    uri: z.string().startsWith('at://'),
    cid: z.string(),
  }),
  url: z.string().url().max(2048),
  commentary: z.string().max(2000).optional(),
  createdAt: z.string().datetime(),
});
```

### React Component

```tsx
// src/components/link/link-card.tsx
'use client';

import { Card, CardContent } from '@/components/ui/card';
import type { LinkMetadata } from '@/lib/lexicon/types';

interface LinkCardProps {
  link: LinkMetadata;
  onSelect?: () => void;
}

export function LinkCard({ link, onSelect }: LinkCardProps) {
  return (
    <Card onClick={onSelect} data-testid="link-card">
      <CardContent>
        <h3 className="font-semibold">{link.title}</h3>
        <p className="text-muted-foreground">{link.description}</p>
      </CardContent>
    </Card>
  );
}
```

### Unit Test

```typescript
// tests/unit/lib/lexicon/schemas.test.ts
import { describe, it, expect } from 'vitest';
import { recommendationSchema } from '@/lib/lexicon/schemas';

describe('recommendationSchema', () => {
  it('validates valid recommendation', () => {
    const valid = {
      link: { uri: 'at://did:plc:abc/pub.logotheca.link.metadata/123', cid: 'bafyabc' },
      url: 'https://example.com/article',
      createdAt: new Date().toISOString(),
    };
    expect(() => recommendationSchema.parse(valid)).not.toThrow();
  });

  it('rejects invalid URL', () => {
    const invalid = {
      link: { uri: 'at://...', cid: 'bafyabc' },
      url: 'not-a-url',
      createdAt: new Date().toISOString(),
    };
    expect(() => recommendationSchema.parse(invalid)).toThrow();
  });
});
```

### E2E Test

```typescript
// tests/e2e/links.spec.ts
import { test, expect } from '@playwright/test';

test('user can add a link', async ({ page }) => {
  await page.goto('/profile');
  
  const input = page.getByPlaceholder('Paste a link...');
  await input.fill('https://example.com/article');
  await input.press('Enter');
  
  await expect(page.getByTestId('link-preview')).toBeVisible();
  await page.getByRole('button', { name: 'Add to Read' }).click();
  
  await expect(page.getByTestId('link-list')).toContainText('Example Article');
});
```

## Validation Commands

Run these to validate changes:

```bash
npm run typecheck  # TypeScript compilation
npm run lint       # ESLint
npm run test       # Vitest unit tests
npm run test:e2e   # Playwright E2E tests
npm run check      # All of the above
```

## Common Tasks

### Adding a new tRPC endpoint

1. Define input/output Zod schemas
2. Write tests in `tests/unit/server/routers/`
3. Add procedure to appropriate router
4. Export from `src/server/trpc/router.ts`

### Adding a new Lexicon record type

1. Add JSON schema to `lexicons/` directory
2. Create Zod schema in `src/lib/lexicon/schemas.ts`
3. Export type from `src/lib/lexicon/types.ts`
4. Write schema validation tests

### Creating a new component

1. Create component in `src/components/<category>/`
2. Add `data-testid` for E2E testing
3. Write unit tests if complex logic
4. Add to Playwright tests for user flows

## Key Documentation

- `docs/ARCHITECTURE.md` — System design and C4 diagrams
- `docs/LEXICON_SCHEMAS.md` — AT Protocol record definitions
- `docs/TECHNICAL_DECISIONS.md` — ADRs for key choices
- `docs/PROJECT_STRUCTURE.md` — Directory layout
- `docs/FEEDBACK_LOOPS.md` — Testing strategy

## Constraints & Guidelines

1. **Type safety first** — Use strict TypeScript, no `any`
2. **Zod for all external data** — API inputs, JSON parsing, AT Protocol records
3. **Test before implement** — Write tests first
4. **No direct PDS writes without validation** — Always validate against Zod schema
5. **Minimal UI components** — Use Radix primitives, avoid over-abstraction
6. **Cache aggressively** — Postgres is cache, PDS is source of truth

## Error Handling

```typescript
// Use typed errors
import { TRPCError } from '@trpc/server';

throw new TRPCError({
  code: 'NOT_FOUND',
  message: 'Link not found',
});

// Zod parse with safe mode
const result = schema.safeParse(data);
if (!result.success) {
  throw new TRPCError({
    code: 'BAD_REQUEST',
    message: result.error.message,
  });
}
```

## AT Protocol Patterns

### Reading from user PDS

```typescript
import { Agent } from '@atproto/api';

const agent = new Agent(session);
const { data } = await agent.com.atproto.repo.listRecords({
  repo: ctx.user.did,
  collection: 'pub.logotheca.link.recommendation',
  limit: 50,
});
```

### Writing to user PDS

```typescript
await agent.com.atproto.repo.createRecord({
  repo: ctx.user.did,
  collection: 'pub.logotheca.link.recommendation',
  record: {
    $type: 'pub.logotheca.link.recommendation',
    link: { uri: linkUri, cid: linkCid },
    url: input.url,
    createdAt: new Date().toISOString(),
  },
});
```

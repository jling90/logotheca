# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Communication
Be concise. Sacrifice politeness for concision.

## Code Quality Standards

**CRITICAL**: Never use `eslint-disable` or `@ts-ignore` without exhausting proper fixes first.

See `.claude/skills/lint-guard/SKILL.md` for comprehensive guidance on:
- ✅ Proper solutions (Zod schemas, type guards, architectural fixes)
- ❌ Lazy workarounds (suppressing ESLint/TypeScript errors)
- 📋 Checklist before using any suppression comments

**Key principle**: ESLint and TypeScript catch real bugs. Fix the root cause, don't silence the warning.

**Common pattern**: Unknown data from APIs/JSON? Define a Zod schema and validate.

```typescript
// ❌ WRONG: Suppressing the warning
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
const data = await response.json();

// ✅ RIGHT: Validate with Zod
const schema = z.object({ field: z.string() });
const data = schema.parse(await response.json());
```

## Implementation Plan

**IMPORTANT**: Check `docs/PLAN.md` for current implementation status and priorities.

`docs/PLAN.md` is a living document that tracks:
- ✅ Completed phases with links to commits
- 🔄 Current phase in progress
- ⏳ Upcoming phases with dependencies
- Implementation order and effort estimates
- Success criteria for each sprint

Before starting new work:
1. Read `docs/PLAN.md` to understand current status
2. Check dependencies - don't implement features out of order
3. Update `docs/PLAN.md` when completing phases
4. Mark blockers immediately if discovered

Current focus: **Phase 2 (Link Enrichment)** - CRITICAL BLOCKER for most features

## Project Overview

Logotheca is an AT Protocol-native reading recommendation app where users share and curate links to articles. User data lives in user-owned Personal Data Servers (PDSes), while link metadata is stored in a Logotheca-operated PDS. PostgreSQL serves as a cache/index for performance.

**Core principle**: User data sovereignty via AT Protocol. The database is a cache, not the source of truth.

## Development Commands

```bash
# Development
bun run dev              # Start Next.js dev server (http://localhost:3000)
bun install              # Install dependencies

# Quality checks
bun run lint             # Run ESLint
bun run lint:fix         # Auto-fix lint issues
bun run typecheck        # TypeScript type checking
bun run check            # Run all checks (lint + typecheck + test)

# Testing
bun test                 # Run unit tests (Vitest)
bun test -- --watch      # Run tests in watch mode
bun test -- --ui         # Open Vitest UI
bun run test:e2e         # Run E2E tests (Playwright)
bun run test:e2e:ui      # Open Playwright UI

# Database
bun run db:push          # Push schema changes (development)
bun run db:generate      # Generate migration files
bun run db:migrate       # Run migrations
bun run db:studio        # Open Drizzle Studio

# Production
bun run build            # Build for production
bun start                # Start production server
```

### Running Individual Tests

```bash
# Run specific test file
bun test tests/unit/lib/atproto/auth.test.ts

# Run specific E2E test
bun run test:e2e tests/e2e/auth/login.spec.ts

# Run tests matching pattern
bun test -- auth
```

### Database Setup for Tests

E2E tests require a test database. Set `DATABASE_URL` environment variable:

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/logotheca_test bun run test:e2e
```

## Architecture

### Data Flow Philosophy

**Two-tier data model:**
1. **Source of truth**: AT Protocol PDSes (user data in user's PDS, link metadata in Logotheca PDS)
2. **Performance cache**: PostgreSQL (indexed for fast queries)

When reading data: Try cache first, fall back to PDS if missing.
When writing data: Write to PDS, then update cache.

### Key Components

**tRPC Routers** (`src/server/trpc/routers/`)
- Type-safe API layer using tRPC
- All routers export procedures accessible via `appRouter`
- Use `protectedProcedure` for authenticated endpoints
- Input validation with Zod schemas

**AT Protocol Client** (`src/lib/atproto/`)
- `client.ts`: BskyAgent wrapper for creating authenticated/unauthenticated agents
- `auth.ts`: OAuth 2.0 + DPoP flow (PKCE code verifier, DPoP proof generation)
- `session.ts`: Cookie-based session management with encrypted tokens
- OAuth state stored in database temporarily (15 min expiry)

**Database Schema** (`src/lib/db/schema.ts`)
- All tables include `atUri` and `cid` fields to track PDS records
- Foreign keys cascade deletes to maintain consistency
- Indexes on common query patterns (user lookups, date sorting)
- Uses Drizzle ORM with PostgreSQL

**Lexicon Schemas** (`src/lib/lexicon/`)
- Zod schemas mirror AT Protocol Lexicon definitions
- Used for runtime validation in tRPC procedures
- Type exports provide TypeScript types across codebase

### Authentication Flow

1. User initiates login → `generateAuthUrl()` creates OAuth state
2. State stored in DB with: PKCE code verifier, DPoP keypair, expiry (15 min)
3. User redirects to PDS OAuth endpoint
4. Callback receives code → `exchangeCodeForTokens()` exchanges with DPoP proof
5. Tokens stored in encrypted HTTP-only cookies via `createSession()`
6. DPoP keys persisted for token refresh
7. OAuth state deleted after successful exchange

**Important**: Always use 127.0.0.1 (not localhost) for OAuth redirect URIs per RFC 8252.

### tRPC Context

Context created per-request in `src/server/trpc/context.ts`:
- Extracts session from cookies
- Provides `user` object (did, handle, tokens) to all procedures
- Use `protectedProcedure` to enforce authentication

## Test-First Development

Logotheca follows a strict test-first approach optimized for AI-assisted development:

1. **Define Zod schema** for data shape (contracts first)
2. **Write test cases** covering success and failure paths
3. **Implement** to pass tests
4. **Verify** with `bun run check` before committing

### Testing Strategy

**Unit tests** (`tests/unit/`): Fast, isolated logic tests
- Test pure functions, schemas, utilities
- Mock external dependencies (fetch, database)
- Use Vitest with jsdom environment

**E2E tests** (`tests/e2e/`): Browser-based user flows
- Test critical user journeys (OAuth login, link creation)
- Use Playwright with Chromium
- Requires test database

**Example test pattern:**
```typescript
describe('featureName', () => {
  it('handles success case', async () => { /* ... */ });
  it('validates input', async () => { /* ... */ });
  it('rejects unauthorized access', async () => { /* ... */ });
  it('handles errors gracefully', async () => { /* ... */ });
});
```

### Type Safety as Validation

TypeScript strict mode catches errors at compile time:
- `bun run typecheck` must pass before merge
- tRPC provides end-to-end type inference (no codegen needed)
- Zod schemas provide runtime validation

## Project Structure

```
src/
├── app/                    # Next.js App Router (pages, layouts, API routes)
├── components/             # React components (ui/, link/, collection/, profile/)
├── lib/                    # Shared utilities (future packages)
│   ├── lexicon/            # Zod schemas for AT Protocol records
│   ├── atproto/            # AT Protocol client, auth, session
│   ├── db/                 # Drizzle schema, queries, client
│   ├── enrichment/         # Link metadata scraping
│   └── utils/              # General utilities
├── server/                 # Server-side code
│   ├── trpc/               # tRPC router, context, procedures
│   └── services/           # Business logic services
└── hooks/                  # React hooks (use-auth, use-links, etc.)

tests/
├── unit/                   # Vitest unit tests
├── e2e/                    # Playwright E2E tests
└── setup/                  # Test configuration
```

### Import Aliases

Configured in `tsconfig.json`:
```typescript
import { Button } from '@/components/ui/button';
import { linkMetadataSchema } from '@/lib/lexicon/schemas';
import { createAgent } from '@/lib/atproto/client';
```

## AT Protocol Patterns

### Lexicon NSIDs

Custom schemas under `pub.logotheca.*` namespace:
- `pub.logotheca.link.metadata` - Link metadata (Logotheca PDS)
- `pub.logotheca.link.recommendation` - User recommendations (User PDS)
- `pub.logotheca.link.bookmark` - Reading list items (User PDS)
- `pub.logotheca.collection` - Curated collections (User PDS)

### Record References

Links use strong references with URI + CID:
```typescript
{
  link: {
    uri: 'at://did:plc:logotheca/pub.logotheca.link.metadata/3k2y4x...',
    cid: 'bafyrei...'
  }
}
```

### Writing Records

```typescript
// Create authenticated agent
const agent = createAuthenticatedAgent({
  accessJwt: session.accessJwt,
  refreshJwt: session.refreshJwt,
  did: session.did,
  handle: session.handle
});

// Write record to PDS
const record = await agent.com.atproto.repo.createRecord({
  repo: session.did,
  collection: 'pub.logotheca.link.recommendation',
  record: {
    link: { uri: linkUri, cid: linkCid },
    url: 'https://example.com/article',
    commentary: 'Great read!',
    createdAt: new Date().toISOString(),
  }
});

// Cache in PostgreSQL
await db.insert(recommendations).values({ /* ... */ });
```

## Common Development Patterns

### Adding a New tRPC Procedure

1. Define Zod input schema
2. Write tests in `tests/unit/server/routers/`
3. Implement procedure in `src/server/trpc/routers/`
4. Use in frontend via `trpc.routerName.procedureName.useQuery()` or `.useMutation()`

### Adding a New Database Table

1. Define schema in `src/lib/db/schema.ts` using Drizzle
2. Run `bun run db:generate` to create migration
3. Apply with `bun run db:push` (dev) or `bun run db:migrate` (prod)
4. Add corresponding queries in `src/lib/db/queries/`

### Handling OAuth Flow Changes

OAuth implementation is in `src/lib/atproto/`:
- Modify `auth.ts` for protocol changes
- Update `session.ts` for cookie/encryption changes
- Tests in `tests/unit/lib/atproto/auth.test.ts` must pass
- E2E test in `tests/e2e/auth/login.spec.ts` validates full flow

## Important Constraints

### Security
- Never expose access tokens or refresh tokens to client
- DPoP private keys stored encrypted in database
- Session cookies are HTTP-only, secure, and encrypted
- All PDS writes are cryptographically signed
- Validate all inputs with Zod before processing

### AT Protocol
- Record keys use TIDs (timestamp identifiers) for proper ordering
- All writes include `createdAt` timestamp in ISO 8601 format
- CIDs must be preserved when referencing records
- Respect PDS rate limits (not yet implemented)

### Performance
- PostgreSQL is a cache - eventual consistency is acceptable
- Aggressive caching recommended for read-heavy operations
- Background jobs should not run in Vercel serverless (use separate service)

## Debugging

### View tRPC Router Types
```bash
bun run typecheck --listFilesOnly | grep router
```

### Check Database Schema
```bash
bun run db:studio  # Opens Drizzle Studio at http://localhost:4983
```

### Inspect OAuth Flow
Enable logging in `src/lib/atproto/auth.ts` and check:
- OAuth state creation/retrieval
- DPoP proof generation
- Token exchange responses

### Test Failures
```bash
# Run failing test in UI mode for debugging
bun test -- --ui

# Run E2E test with trace on failure
bun run test:e2e:ui
```

## Environment Variables

Required for development:
```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/logotheca

# AT Protocol - PDS Configuration
ATPROTO_PDS_URL=https://bsky.social

# AT Protocol - Service Account (for writing link metadata to Logotheca PDS)
# Optional: If not set, link metadata is cached locally only
# Create app password at: https://bsky.app/settings/app-passwords
LOGOTHECA_SERVICE_DID=did:plc:xxxxx
LOGOTHECA_SERVICE_HANDLE=logotheca.pub
LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx

# AT Protocol (OAuth)
ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Copy `.env.example` to `.env.local` and configure.

### Service Account Setup

To enable PDS storage for link metadata:

1. **Create a Bluesky account** for the bot (e.g., `logotheca.pub`)
2. **Generate an app password:**
   - Go to Settings → App Passwords
   - Create new app password (name: "Logotheca Service")
   - Copy the generated password (format: `xxxx-xxxx-xxxx-xxxx`)
3. **Get your DID:**
   - Visit `https://bsky.social/xrpc/com.atproto.identity.resolveHandle?handle=logotheca.pub`
   - Copy the `did` value
4. **Set environment variables:**
   ```bash
   LOGOTHECA_SERVICE_DID=did:plc:xxxxx
   LOGOTHECA_SERVICE_HANDLE=logotheca.pub
   LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
   ```

**Note**: App passwords are revocable and provide limited access (safer than main password). If not configured, the app works in local-only mode with metadata cached in PostgreSQL.

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript (strict mode)
- **API**: tRPC v11
- **Database**: PostgreSQL + Drizzle ORM
- **Styling**: Tailwind CSS + Radix UI
- **Protocol**: AT Protocol (@atproto/api)
- **Testing**: Vitest (unit) + Playwright (E2E)
- **Runtime**: Bun (development), Node 20+ (production)

## Additional Documentation

See `docs/` for detailed documentation:
- `ARCHITECTURE.md` - System architecture and data flow diagrams
- `TECHNICAL_DECISIONS.md` - Architecture Decision Records (ADRs)
- `FEEDBACK_LOOPS.md` - Testing strategy and validation layers
- `LEXICON_SCHEMAS.md` - AT Protocol schema definitions
- `PROJECT_STRUCTURE.md` - Detailed directory layout

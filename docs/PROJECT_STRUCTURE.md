# Project Structure

## Directory Layout

```
logotheca/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Lint, typecheck, test on PR
│       └── deploy.yml             # Vercel deployment (optional, Vercel auto-deploys)
│
├── .claude/
│   └── skills/
│       └── logotheca/
│           └── SKILL.md           # Claude skill for this project
│
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── (auth)/                # Auth-required routes (grouped)
│   │   │   ├── profile/
│   │   │   │   └── page.tsx       # User's own profile
│   │   │   ├── collections/
│   │   │   │   ├── page.tsx       # List collections
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx   # Create collection
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx   # View/edit collection
│   │   │   └── reading-list/
│   │   │       └── page.tsx       # User's to-read list
│   │   │
│   │   ├── (public)/              # Public routes (grouped)
│   │   │   └── [handle]/          # Public profile: /@alice.bsky.social
│   │   │       ├── page.tsx       # Profile overview
│   │   │       └── collections/
│   │   │           └── [slug]/
│   │   │               └── page.tsx
│   │   │
│   │   ├── api/
│   │   │   └── trpc/
│   │   │       └── [trpc]/
│   │   │           └── route.ts   # tRPC HTTP handler
│   │   │
│   │   ├── auth/
│   │   │   ├── callback/
│   │   │   │   └── route.ts       # OAuth callback
│   │   │   └── login/
│   │   │       └── page.tsx       # Login page
│   │   │
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Landing page
│   │   └── globals.css            # Global styles
│   │
│   ├── components/
│   │   ├── ui/                    # Base UI components (Radix + Tailwind)
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   │
│   │   ├── link/                  # Link-related components
│   │   │   ├── link-card.tsx      # Preview card for a link
│   │   │   ├── link-input.tsx     # URL paste input
│   │   │   ├── link-list.tsx      # List of links
│   │   │   └── link-preview.tsx   # Rich preview with metadata
│   │   │
│   │   ├── collection/            # Collection components
│   │   │   ├── collection-card.tsx
│   │   │   ├── collection-grid.tsx
│   │   │   └── collection-editor.tsx
│   │   │
│   │   ├── profile/               # Profile components
│   │   │   ├── profile-header.tsx
│   │   │   ├── profile-stats.tsx
│   │   │   └── profile-tabs.tsx
│   │   │
│   │   ├── layout/                # Layout components
│   │   │   ├── header.tsx
│   │   │   ├── footer.tsx
│   │   │   ├── sidebar.tsx
│   │   │   └── nav.tsx
│   │   │
│   │   └── providers/             # React context providers
│   │       ├── trpc-provider.tsx
│   │       ├── auth-provider.tsx
│   │       └── theme-provider.tsx
│   │
│   ├── lib/                       # Shared utilities (future packages)
│   │   ├── lexicon/               # AT Protocol schemas
│   │   │   ├── schemas.ts         # Zod schemas
│   │   │   ├── types.ts           # TypeScript types
│   │   │   └── nsids.ts           # NSID constants
│   │   │
│   │   ├── atproto/               # AT Protocol client
│   │   │   ├── client.ts          # Agent wrapper
│   │   │   ├── auth.ts            # OAuth helpers
│   │   │   ├── pds.ts             # PDS operations (read/write records)
│   │   │   └── session.ts         # Session management
│   │   │
│   │   ├── db/                    # Database layer
│   │   │   ├── schema.ts          # Drizzle schema
│   │   │   ├── client.ts          # Drizzle client
│   │   │   ├── migrations/        # SQL migrations
│   │   │   └── queries/           # Reusable queries
│   │   │       ├── links.ts
│   │   │       ├── users.ts
│   │   │       └── collections.ts
│   │   │
│   │   ├── enrichment/            # Link enrichment
│   │   │   ├── scraper.ts         # OpenGraph scraper
│   │   │   ├── platforms/         # Platform-specific extractors
│   │   │   │   ├── substack.ts
│   │   │   │   ├── medium.ts
│   │   │   │   └── generic.ts
│   │   │   └── types.ts
│   │   │
│   │   ├── ai/                    # AI features
│   │   │   ├── collections.ts     # Collection generation
│   │   │   └── suggestions.ts     # Reading suggestions
│   │   │
│   │   └── utils/                 # General utilities
│   │       ├── url.ts             # URL parsing, hashing
│   │       ├── date.ts            # Date formatting
│   │       └── errors.ts          # Error types
│   │
│   ├── server/                    # Server-side code
│   │   ├── trpc/
│   │   │   ├── router.ts          # Root router
│   │   │   ├── context.ts         # tRPC context
│   │   │   ├── trpc.ts            # tRPC instance
│   │   │   └── routers/           # Route modules
│   │   │       ├── auth.ts
│   │   │       ├── links.ts
│   │   │       ├── collections.ts
│   │   │       ├── profile.ts
│   │   │       ├── reading-list.ts
│   │   │       └── ai.ts
│   │   │
│   │   └── services/              # Business logic services
│   │       ├── atproto.service.ts
│   │       ├── enrichment.service.ts
│   │       ├── ai.service.ts
│   │       └── cache.service.ts
│   │
│   ├── hooks/                     # React hooks
│   │   ├── use-auth.ts
│   │   ├── use-links.ts
│   │   └── use-collections.ts
│   │
│   └── styles/                    # Additional styles
│       └── components.css         # Component-specific styles (if needed)
│
├── tests/
│   ├── unit/                      # Vitest unit tests
│   │   ├── lib/
│   │   │   ├── lexicon/
│   │   │   │   └── schemas.test.ts
│   │   │   ├── enrichment/
│   │   │   │   └── scraper.test.ts
│   │   │   └── utils/
│   │   │       └── url.test.ts
│   │   │
│   │   └── server/
│   │       └── routers/
│   │           ├── links.test.ts
│   │           └── collections.test.ts
│   │
│   ├── integration/               # Integration tests
│   │   └── trpc/
│   │       └── api.test.ts
│   │
│   ├── e2e/                       # Playwright E2E tests
│   │   ├── auth.spec.ts
│   │   ├── links.spec.ts
│   │   ├── collections.spec.ts
│   │   └── profile.spec.ts
│   │
│   ├── fixtures/                  # Test fixtures
│   │   ├── links.ts
│   │   ├── users.ts
│   │   └── collections.ts
│   │
│   └── setup/                     # Test setup
│       ├── vitest.setup.ts
│       └── playwright.setup.ts
│
├── public/                        # Static assets
│   ├── favicon.ico
│   └── og-image.png
│
├── scripts/                       # Development scripts
│   ├── seed-db.ts                 # Seed database with test data
│   └── generate-lexicons.ts       # Generate lexicon JSON files
│
├── lexicons/                      # AT Protocol lexicon definitions
│   ├── pub.logotheca.defs.json
│   ├── pub.logotheca.link.metadata.json
│   ├── pub.logotheca.link.recommendation.json
│   ├── pub.logotheca.link.bookmark.json
│   └── pub.logotheca.collection.json
│
├── docs/                          # Documentation
│   ├── ARCHITECTURE.md
│   ├── LEXICON_SCHEMAS.md
│   ├── TECHNICAL_DECISIONS.md
│   ├── PROJECT_STRUCTURE.md       # This file
│   ├── FEEDBACK_LOOPS.md
│   └── research/                  # Research notes
│       ├── atproto-auth.md
│       └── platform-apis.md
│
├── .env.example                   # Environment variables template
├── .env.local                     # Local environment (gitignored)
├── .eslintrc.json                 # ESLint config
├── .prettierrc                    # Prettier config
├── drizzle.config.ts              # Drizzle ORM config
├── next.config.js                 # Next.js config
├── package.json
├── playwright.config.ts           # Playwright config
├── postcss.config.js              # PostCSS config
├── tailwind.config.ts             # Tailwind config
├── tsconfig.json                  # TypeScript config
├── vitest.config.ts               # Vitest config
└── README.md
```

---

## Key Directories Explained

### `src/app/`
Next.js App Router pages. Uses route groups:
- `(auth)/` — Routes requiring authentication
- `(public)/` — Public-facing routes (e.g., profile pages)

### `src/lib/`
Shared utilities, organized as potential future packages:
- `lexicon/` — Zod schemas matching AT Protocol Lexicon definitions
- `atproto/` — AT Protocol client wrapper and auth helpers
- `db/` — Drizzle schema and database queries
- `enrichment/` — Link metadata extraction
- `ai/` — AI-powered features (collection generation)

### `src/server/`
Server-side code (runs in Node.js):
- `trpc/` — tRPC router definitions
- `services/` — Business logic, decoupled from HTTP

### `tests/`
Test files organized by type:
- `unit/` — Fast, isolated unit tests (Vitest)
- `integration/` — API integration tests
- `e2e/` — End-to-end browser tests (Playwright)

### `lexicons/`
JSON Lexicon schema files for AT Protocol. Published to Logotheca PDS.

### `.claude/skills/`
Claude Skills for AI-assisted development context.

---

## Environment Variables

```bash
# .env.example

# Database
DATABASE_URL=postgres://...

# AT Protocol - PDS Configuration
ATPROTO_PDS_URL=https://bsky.social

# AT Protocol - Service Account (for writing link metadata)
LOGOTHECA_SERVICE_DID=did:plc:xxxxx
LOGOTHECA_SERVICE_HANDLE=logotheca.pub
LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx

# OAuth
ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json

# AI (for collection generation)
ANTHROPIC_API_KEY=sk-ant-...

# App
NEXT_PUBLIC_APP_URL=https://logotheca.pub
```

---

## NPM Scripts

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --ext .ts,.tsx",
    "lint:fix": "eslint . --ext .ts,.tsx --fix",
    "typecheck": "tsc --noEmit",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:seed": "tsx scripts/seed-db.ts",
    "check": "npm run lint && npm run typecheck && npm run test"
  }
}
```

---

## Import Aliases

Configure in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/components/*": ["./src/components/*"],
      "@/lib/*": ["./src/lib/*"],
      "@/server/*": ["./src/server/*"],
      "@/hooks/*": ["./src/hooks/*"]
    }
  }
}
```

Usage:
```typescript
import { Button } from '@/components/ui/button';
import { linkMetadataSchema } from '@/lib/lexicon/schemas';
import { trpc } from '@/lib/trpc/client';
```

---

## File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| React components | PascalCase | `LinkCard.tsx` |
| Utilities/hooks | kebab-case | `use-auth.ts` |
| Types/schemas | kebab-case | `schemas.ts` |
| Test files | `*.test.ts` / `*.spec.ts` | `links.test.ts` |
| Route files | lowercase | `page.tsx`, `route.ts` |
| Config files | lowercase | `tailwind.config.ts` |

---

## Code Organization Principles

1. **Colocation**: Keep related code together (component + test + styles)
2. **Explicit imports**: Prefer explicit over barrel exports for tree-shaking
3. **Server/client boundary**: Clear separation via `'use client'` directive
4. **Single responsibility**: One concern per file/module
5. **Progressive disclosure**: Start in one file, extract when complex

# Technical Decisions

Architecture Decision Records (ADRs) for Logotheca.

---

## ADR-001: AT Protocol for User Data Storage

### Status
Accepted

### Context
We need to decide where user data (reading recommendations, collections, bookmarks) should be stored. Options:
1. Traditional database (PostgreSQL)
2. AT Protocol PDSes (user-owned)
3. Hybrid approach

### Decision
Store all user-generated content in AT Protocol PDSes. Use PostgreSQL only as a cache/index.

### Rationale
- **User ownership**: Users retain control of their data
- **Portability**: Users can move between apps in the Atmosphere
- **Interoperability**: Other apps can consume Logotheca data
- **Network effects**: Contributes to and benefits from AT Protocol ecosystem
- **Alignment**: Matches the product vision articulated in "Open Social"

### Consequences
- **Positive**: True data ownership, ecosystem participation
- **Negative**: More complex architecture, eventual consistency, learning curve
- **Mitigation**: Cache aggressively in Postgres for fast reads

---

## ADR-002: Logotheca-Operated PDS for Link Metadata

### Status
Accepted

### Context
Link metadata (title, preview image, description) needs to be stored somewhere. Options:
1. In the recommending user's PDS (first user "mints" it)
2. In a Logotheca-operated PDS
3. In a traditional database (not on AT Protocol)

### Decision
Operate a Logotheca PDS to store canonical link metadata records.

### Rationale
- **Single source of truth**: One record per URL, deduplicated
- **AT Protocol native**: Other Atmosphere apps can reference our link data
- **Ecosystem contribution**: Link metadata becomes a public good
- **Operational learning**: Forces us to understand PDS operations
- **Clean references**: User recommendations reference stable URIs

### Consequences
- **Positive**: Data interoperability, clean architecture
- **Negative**: Must operate PDS infrastructure
- **Mitigation**: Use managed PDS hosting initially; can self-host later

### Alternatives Considered
- **First user's PDS**: Race conditions, deletion risk, complex resolution
- **Traditional DB**: Breaks atproto purity, data not portable

---

## ADR-003: tRPC for API Layer

### Status
Accepted

### Context
Need an API framework that provides type safety between frontend and backend. Options:
1. REST with OpenAPI codegen
2. GraphQL
3. tRPC

### Decision
Use tRPC for all API endpoints.

### Rationale
- **End-to-end type safety**: Types flow from backend to frontend automatically
- **No codegen**: Unlike OpenAPI/GraphQL, no build step for types
- **Zod integration**: Native validation schema support
- **Next.js integration**: First-class support via `@trpc/next`
- **Simplicity**: Less boilerplate than GraphQL
- **Developer experience**: Excellent autocomplete, refactoring support

### Consequences
- **Positive**: Type safety, fast iteration, fewer bugs
- **Negative**: Less standardized than REST/GraphQL, tRPC-specific knowledge
- **Mitigation**: Team learns tRPC patterns; can expose REST if needed later

---

## ADR-004: PostgreSQL with Drizzle ORM

### Status
Accepted

### Context
Need a database for caching PDS data and storing operational data. Need an ORM/query builder.

### Decision
Use PostgreSQL with Drizzle ORM.

### Rationale
**PostgreSQL**:
- Robust, battle-tested relational database
- Excellent JSON support for flexible schemas
- Managed options (Vercel Postgres, Neon) fit MVP budget
- Familiar to most developers

**Drizzle**:
- Type-safe queries without heavy abstraction
- Lightweight compared to Prisma
- SQL-like syntax (less magic)
- Good migration tooling
- Fast cold starts (important for serverless)

### Consequences
- **Positive**: Type safety, good DX, performant
- **Negative**: Drizzle less mature than Prisma ecosystem
- **Mitigation**: Drizzle is production-ready; fallback to raw SQL if needed

---

## ADR-005: Vercel for Hosting

### Status
Accepted

### Context
Need a hosting platform for the Next.js application.

### Decision
Deploy on Vercel.

### Rationale
- **Next.js native**: Best-in-class Next.js support
- **Serverless**: No server management
- **Edge functions**: Global low-latency for static/cached content
- **Managed Postgres**: Vercel Postgres or Neon integration
- **Preview deployments**: Automatic PR previews
- **Simplicity**: Fastest path to production for MVP

### Consequences
- **Positive**: Fast deployment, minimal ops, great DX
- **Negative**: Vendor lock-in, serverless limitations (cold starts, timeouts)
- **Mitigation**: Architecture is portable; can migrate to Fly.io/Railway if needed

### Limitations to Address
- **Long-running processes**: Firehose indexer will need separate hosting (Phase 2)
- **Cron jobs**: Use Vercel Cron or external scheduler

---

## ADR-006: Radix UI + Tailwind CSS

### Status
Accepted

### Context
Need a UI component strategy that balances customization with accessibility.

### Decision
Use Radix UI primitives styled with Tailwind CSS.

### Rationale
- **Accessibility built-in**: Radix handles ARIA, keyboard nav, focus management
- **Unstyled primitives**: Full control over visual design
- **Tailwind integration**: Utility classes for rapid styling
- **Composition**: Build custom components from primitives
- **No CSS-in-JS runtime**: Better performance than styled-components

### Consequences
- **Positive**: Accessible by default, flexible styling, good performance
- **Negative**: More work than pre-styled libraries (Chakra, MUI)
- **Mitigation**: Start with shadcn/ui patterns as reference

---

## ADR-007: Vitest + Playwright for Testing

### Status
Accepted

### Context
Need testing frameworks that support our AI-assisted development workflow.

### Decision
Use Vitest for unit/integration tests and Playwright for E2E tests.

### Rationale
**Vitest**:
- Fast (Vite-based, native ESM)
- Jest-compatible API (familiar)
- First-class TypeScript support
- Works well with tRPC testing

**Playwright**:
- Cross-browser testing
- Excellent async handling
- Visual comparison capabilities
- Good debugging tools
- Component testing mode

### Consequences
- **Positive**: Fast feedback loops, reliable E2E
- **Negative**: Two test runners to maintain
- **Mitigation**: Clear separation: Vitest for logic, Playwright for UI

---

## ADR-008: Test-First Development with AI Assistance

### Status
Accepted

### Context
This is an AI-assisted development project. Need feedback loops for validation.

### Decision
Adopt test-first approach with emphasis on:
1. Type checking as first validation layer
2. Zod schemas for runtime validation
3. Unit tests for business logic
4. E2E tests for user flows
5. CI gates before merge

### Rationale
- **AI feedback**: Tests provide immediate feedback on generated code
- **Contract enforcement**: Types and schemas define expected behavior
- **Regression prevention**: Tests catch unintended changes
- **Documentation**: Tests serve as executable specifications
- **Confidence**: Green CI = safe to ship

### Implementation
```
Feature Development Flow:
1. Define types/schemas (Zod)
2. Write test cases (Vitest/Playwright)
3. Implement feature
4. Verify tests pass
5. AI can self-correct based on failures
```

### Consequences
- **Positive**: Higher quality, faster iteration, AI self-improvement
- **Negative**: More upfront work per feature
- **Mitigation**: Invest in test infrastructure early; pays dividends

---

## ADR-009: Monorepo Structure (Future-Proofing)

### Status
Accepted

### Context
Need to decide on repository structure as the project grows.

### Decision
Start with a single Next.js project, structured for potential monorepo extraction.

### Rationale
- **MVP simplicity**: One repo, one deploy, minimal config
- **Clear boundaries**: Organize code in packages-like folders
- **Future extraction**: Can move to Turborepo/pnpm workspaces when needed
- **Shared code ready**: `lib/` folder for reusable code

### Structure
```
logotheca/
├── src/
│   ├── app/           # Next.js App Router
│   ├── components/    # React components
│   ├── lib/           # Shared utilities (future package)
│   │   ├── lexicon/   # Zod schemas, AT Protocol types
│   │   ├── atproto/   # AT Protocol client wrapper
│   │   └── db/        # Drizzle schema, queries
│   ├── server/        # tRPC routers
│   └── styles/        # Global styles
├── tests/
│   ├── unit/          # Vitest tests
│   └── e2e/           # Playwright tests
└── ...
```

### Consequences
- **Positive**: Simple start, clear path to scale
- **Negative**: Not a "true" monorepo yet
- **Mitigation**: Folder structure mirrors eventual package boundaries

---

## Decision Log

| ID | Decision | Date | Status |
|----|----------|------|--------|
| ADR-001 | AT Protocol for user data | 2024-XX-XX | Accepted |
| ADR-002 | Logotheca PDS for link metadata | 2024-XX-XX | Accepted |
| ADR-003 | tRPC for API layer | 2024-XX-XX | Accepted |
| ADR-004 | PostgreSQL + Drizzle | 2024-XX-XX | Accepted |
| ADR-005 | Vercel hosting | 2024-XX-XX | Accepted |
| ADR-006 | Radix UI + Tailwind | 2024-XX-XX | Accepted |
| ADR-007 | Vitest + Playwright | 2024-XX-XX | Accepted |
| ADR-008 | Test-first with AI | 2024-XX-XX | Accepted |
| ADR-009 | Monorepo-ready structure | 2024-XX-XX | Accepted |

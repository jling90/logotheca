# Logotheca Architecture

## Overview

Logotheca is an AT Protocol-native reading recommendation app. Users share links to articles, blog posts, and written content. The content they curate lives in their personal data repositories (PDSes), not in Logotheca's database.

### Core Principles

1. **User data sovereignty** — Reading lists, collections, and recommendations are owned by users via AT Protocol
2. **Interoperability** — Other Atmosphere apps can consume and display Logotheca data
3. **Progressive enhancement** — Start with manual link pasting, evolve to platform integrations

---

## C4 Model

### Level 1: System Context

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              ATMOSPHERE                                      │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐                   │
│  │   Bluesky    │    │   Tangled    │    │   Leaflet    │  (other apps)    │
│  └──────────────┘    └──────────────┘    └──────────────┘                   │
│         │                   │                   │                            │
│         └───────────────────┴───────────────────┘                            │
│                             │                                                │
│                    ┌────────▼────────┐                                       │
│                    │  AT Protocol    │                                       │
│                    │  (shared data)  │                                       │
│                    └────────▲────────┘                                       │
│                             │                                                │
│  ┌──────────────────────────┼──────────────────────────┐                    │
│  │                          │                          │                    │
│  │    ┌─────────────────────▼─────────────────────┐    │                    │
│  │    │              LOGOTHECA                     │    │                    │
│  │    │                                           │    │                    │
│  │    │  • Reading recommendations                │    │                    │
│  │    │  • Curated collections                    │    │                    │
│  │    │  • Reading lists (to-read)                │    │                    │
│  │    │  • Link metadata enrichment               │    │                    │
│  │    │                                           │    │                    │
│  │    └───────────────────────────────────────────┘    │                    │
│  │                                                     │                    │
│  └─────────────────────────────────────────────────────┘                    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘

External Actors:
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│    User      │     │  Content     │     │  Third-party │
│  (Reader)    │     │  Sources     │     │  PDS hosts   │
└──────────────┘     │  (blogs,     │     │  (bsky.social│
                     │  substack,   │     │  self-hosted)│
                     │  etc.)       │     └──────────────┘
                     └──────────────┘
```

### Level 2: Container Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            LOGOTHECA SYSTEM                                  │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                         FRONTEND (Next.js)                           │    │
│  │                                                                      │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │    │
│  │  │   Profile    │  │  Collection  │  │   Reading    │               │    │
│  │  │    Pages     │  │   Browser    │  │    List      │               │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘               │    │
│  │                                                                      │    │
│  │  ┌──────────────┐  ┌──────────────┐                                 │    │
│  │  │  Link Input  │  │  AI Assist   │                                 │    │
│  │  │  + Preview   │  │  (Collections)│                                 │    │
│  │  └──────────────┘  └──────────────┘                                 │    │
│  │                                                                      │    │
│  └──────────────────────────────────────────────────────────────────────┘    │
│                              │                                               │
│                              │ tRPC                                          │
│                              ▼                                               │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                      API LAYER (Next.js API Routes)                  │    │
│  │                                                                      │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │    │
│  │  │    tRPC      │  │  AT Protocol │  │    Link      │               │    │
│  │  │   Router     │  │    Client    │  │  Enrichment  │               │    │
│  │  └──────────────┘  └──────────────┘  └──────────────┘               │    │
│  │                                                                      │    │
│  └──────────────────────────────────────────────────────────────────────┘    │
│         │                      │                      │                      │
│         │                      │                      │                      │
│         ▼                      ▼                      ▼                      │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐               │
│  │  PostgreSQL  │      │  User's PDS  │      │  Logotheca   │               │
│  │   (Cache/    │      │  (User data) │      │     PDS      │               │
│  │    Index)    │      │              │      │  (Link meta) │               │
│  └──────────────┘      └──────────────┘      └──────────────┘               │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Level 3: Component Diagram (API Layer)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API LAYER                                       │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                          tRPC Router                                 │    │
│  │                                                                      │    │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐    │    │
│  │  │   auth.*   │  │  links.*   │  │collections │  │  reading   │    │    │
│  │  │            │  │            │  │    .*      │  │   List.*   │    │    │
│  │  │ • login    │  │ • create   │  │ • create   │  │ • add      │    │    │
│  │  │ • logout   │  │ • get      │  │ • update   │  │ • remove   │    │    │
│  │  │ • session  │  │ • list     │  │ • delete   │  │ • list     │    │    │
│  │  │            │  │ • enrich   │  │ • addLink  │  │ • suggest  │    │    │
│  │  └────────────┘  └────────────┘  └────────────┘  └────────────┘    │    │
│  │                                                                      │    │
│  │  ┌────────────┐  ┌────────────┐                                     │    │
│  │  │ profile.*  │  │    ai.*    │                                     │    │
│  │  │            │  │            │                                     │    │
│  │  │ • get      │  │ • generate │                                     │    │
│  │  │ • update   │  │   Collect- │                                     │    │
│  │  │            │  │   ions     │                                     │    │
│  │  └────────────┘  └────────────┘                                     │    │
│  │                                                                      │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                          SERVICES                                    │    │
│  │                                                                      │    │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐      │    │
│  │  │  ATProtoService │  │ EnrichmentSvc   │  │  AIService      │      │    │
│  │  │                 │  │                 │  │                 │      │    │
│  │  │ • auth (OAuth)  │  │ • scrapeOG      │  │ • cluster       │      │    │
│  │  │ • readRecord    │  │ • extractMeta   │  │ • generateNames │      │    │
│  │  │ • writeRecord   │  │ • resolvePlatform│ │ • suggest       │      │    │
│  │  │ • listRecords   │  │                 │  │                 │      │    │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────┘      │    │
│  │                                                                      │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### Adding a Link (User Action)

```
User                  Frontend              API                 User PDS        Logotheca PDS
  │                      │                   │                     │                  │
  │  1. Paste URL        │                   │                     │                  │
  │─────────────────────>│                   │                     │                  │
  │                      │  2. links.enrich  │                     │                  │
  │                      │──────────────────>│                     │                  │
  │                      │                   │  3. Scrape/Fetch    │                  │
  │                      │                   │────────────────────────────────────────>
  │                      │                   │                     │                  │
  │                      │                   │  4. Check if link   │                  │
  │                      │                   │     metadata exists │                  │
  │                      │                   │─────────────────────────────────────────>
  │                      │                   │                     │                  │
  │                      │                   │  5. Create/Get link │                  │
  │                      │                   │     metadata record │                  │
  │                      │                   │<─────────────────────────────────────────
  │                      │                   │                     │                  │
  │                      │  6. Return preview│                     │                  │
  │                      │<──────────────────│                     │                  │
  │  7. Show preview     │                   │                     │                  │
  │<─────────────────────│                   │                     │                  │
  │                      │                   │                     │                  │
  │  8. Confirm "Read"   │                   │                     │                  │
  │─────────────────────>│                   │                     │                  │
  │                      │  9. links.create  │                     │                  │
  │                      │──────────────────>│                     │                  │
  │                      │                   │  10. Write          │                  │
  │                      │                   │      recommendation │                  │
  │                      │                   │      record         │                  │
  │                      │                   │────────────────────>│                  │
  │                      │                   │                     │                  │
  │                      │                   │  11. Cache in       │                  │
  │                      │                   │      Postgres       │                  │
  │                      │                   │─────────┐           │                  │
  │                      │                   │         │           │                  │
  │                      │                   │<────────┘           │                  │
  │                      │                   │                     │                  │
  │                      │  12. Success      │                     │                  │
  │                      │<──────────────────│                     │                  │
  │  13. Update UI       │                   │                     │                  │
  │<─────────────────────│                   │                     │                  │
```

---

## Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| **Frontend** | Next.js 14+ (App Router) | SSR, API routes, Vercel-native |
| **Language** | TypeScript | Type safety, DX |
| **Styling** | Tailwind CSS + Radix UI | Utility-first + accessible primitives |
| **API** | tRPC | End-to-end type safety, no codegen |
| **Validation** | Zod | Runtime validation, tRPC integration |
| **Database** | PostgreSQL (Vercel Postgres / Neon) | Relational, robust, managed |
| **ORM** | Drizzle | Type-safe, lightweight, good DX |
| **Auth** | AT Protocol OAuth 2.0 + DPoP | Native atproto identity |
| **PDS Client** | @atproto/api | Official SDK |
| **Testing** | Vitest + Playwright | Fast unit tests + E2E |
| **CI/CD** | GitHub Actions | Standard, Vercel integration |

---

## Key Architectural Decisions

See [TECHNICAL_DECISIONS.md](./TECHNICAL_DECISIONS.md) for detailed ADRs.

### Summary

1. **AT Protocol for user data** — Recommendations, collections, reading lists stored in user PDSes
2. **Logotheca PDS for shared link metadata** — Deduplicated, canonical source for enriched link data
3. **PostgreSQL as cache/index** — Fast queries without hitting PDSes; eventual consistency acceptable
4. **tRPC for API** — Type safety from DB to UI; Zod schemas shared
5. **Vercel deployment** — Simplicity for MVP; can migrate if needed

---

## Security Considerations

### Authentication

- AT Protocol OAuth 2.0 with DPoP (proof-of-possession tokens)
- Session tokens stored in HTTP-only cookies
- PKCE flow for public clients

### Data Access

- Users can only write to their own PDS
- Logotheca PDS is controlled by us (link metadata only)
- All PDS writes are cryptographically signed

### Input Validation

- Zod schemas validate all API inputs
- URL validation before enrichment
- Sanitize scraped content before storage

---

## Scalability Path (Post-MVP)

1. **Firehose indexer** — Listen to network for Logotheca records, enable discovery
2. **Feed generation** — Algorithmic feeds based on topics, follows
3. **CDN for link previews** — Cache images, reduce origin load
4. **Read replicas** — Scale Postgres reads
5. **Edge caching** — Vercel Edge for profile pages

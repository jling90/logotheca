# Logotheca

An AT Protocol-native reading recommendation app where users share and curate links to articles and written content.

## Overview

Logotheca allows users to:
- Share links to articles they've read and recommend
- Organize links into curated collections
- Maintain a personal reading list (to-read)
- Discover content through a decentralized network

All user data is stored in user-owned Personal Data Servers (PDSes) via the AT Protocol, ensuring true data sovereignty and portability.

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript (strict mode)
- **API**: tRPC
- **Validation**: Zod
- **Database**: PostgreSQL + Drizzle ORM
- **Styling**: Tailwind CSS + Radix UI
- **Protocol**: AT Protocol (@atproto/api)
- **Testing**: Vitest + Playwright
- **Package Manager**: Bun

## Quick Start

### Prerequisites

- Node.js 20+
- Bun 1.0+
- PostgreSQL 14+

### Installation

```bash
# Install dependencies
bun install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your configuration

# Run database migrations
bun run db:push

# Seed database (optional)
bun run db:seed
```

### Development

```bash
# Start development server
bun run dev

# Run linting
bun run lint

# Run type checking
bun run typecheck

# Run tests
bun run test

# Run end-to-end tests
bun run test:e2e

# Run all checks
bun run check
```

Visit `http://localhost:3000` to see the app.

## Project Structure

See [docs/PROJECT_STRUCTURE.md](./docs/PROJECT_STRUCTURE.md) for detailed structure.

Key directories:
- `src/app/` - Next.js App Router pages
- `src/components/` - React components
- `src/lib/` - Shared utilities and business logic
  - `lexicon/` - AT Protocol Lexicon schemas (Zod)
  - `atproto/` - AT Protocol client wrapper
  - `db/` - Database schema and queries
  - `enrichment/` - Link metadata extraction
- `src/server/` - Server-side code
  - `trpc/` - tRPC routers
  - `services/` - Business logic services
- `tests/` - Test files
- `lexicons/` - AT Protocol Lexicon JSON definitions

## Architecture

Logotheca follows a **data sovereignty** model:
- User data (recommendations, collections, bookmarks) → User's PDS
- Link metadata → Logotheca PDS (shared, deduplicated)
- Cache → PostgreSQL (for performance)

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for details.

## Development Workflow

This project follows a **test-first approach**:

1. Define Zod schema for data shape
2. Write failing tests
3. Implement to pass tests
4. Run `bun run check` before committing

See [docs/FEEDBACK_LOOPS.md](./docs/FEEDBACK_LOOPS.md) for testing strategy.

## AT Protocol Lexicons

Custom lexicons under the `pub.logotheca.*` namespace:
- `pub.logotheca.link.metadata` - Link metadata
- `pub.logotheca.link.recommendation` - User recommendations
- `pub.logotheca.link.bookmark` - Reading list items
- `pub.logotheca.collection` - Curated collections

See [docs/LEXICON_SCHEMAS.md](./docs/LEXICON_SCHEMAS.md) for schemas.

## Database

PostgreSQL is used as a cache/index. The source of truth is always the AT Protocol PDSes.

```bash
# Generate migration
bun run db:generate

# Run migration
bun run db:migrate

# Push schema to database (development)
bun run db:push

# Open Drizzle Studio
bun run db:studio
```

## Deployment

Configured for Vercel deployment:

```bash
# Build for production
bun run build

# Start production server
bun start
```

See [docs/TECHNICAL_DECISIONS.md](./docs/TECHNICAL_DECISIONS.md) for deployment decisions.

## Contributing

This is currently a personal project, but contributions are welcome!

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `bun run check` to ensure all tests pass
5. Submit a pull request

## License

MIT

## Links

- [AT Protocol](https://atproto.com/)
- [Bluesky](https://bsky.app/)
- [Documentation](./docs/)

# Implementation Plan: Logotheca Features

**Living Document** - Updated as features are implemented

Last Updated: 2025-12-03

---

## Project Status

### ✅ Completed Phases

**Phase 1: Authentication & Session Foundation** ✓ (Completed 2025-12-03)
- Session management with AES-GCM encryption
- OAuth 2.0 flow with PKCE and DPoP
- Route protection middleware
- All auth unit tests passing

**Phase 2: Link Enrichment** ✓ (Completed 2025-12-03)
- EnrichmentService with URL normalization, metadata scraping
- Platform detection (Substack, Medium, Twitter, etc.)
- Reading time calculation (200 wpm)
- links.enrich tRPC procedure
- Cache-first strategy for metadata
- 35 unit tests covering all enrichment features

---

## 🎯 Priority Phases (Sprint 1-2)

### **PHASE 3: Core Link Operations** (NEXT)

**Goal**: Enable link metadata extraction - blocks most features

**Estimated effort**: 1-2 days

**Tasks:**
1. **Implement EnrichmentService** (`src/server/services/enrichment.service.ts`)
   - `enrichUrl()` method:
     - Normalize URL (remove tracking params, ensure HTTPS)
     - Check cache for existing metadata
     - Use existing scraper (`src/lib/enrichment/scraper.ts`)
     - Calculate reading time (word count / 200 wpm)
     - Detect platform (Medium, Substack, generic)
     - Return enriched metadata

2. **Implement links.enrich procedure** (`src/server/trpc/routers/links.ts`)
   - Call EnrichmentService.enrichUrl()
   - Create/update link metadata in Logotheca PDS via ATProtoService
   - Cache in PostgreSQL via CacheService
   - Return enriched metadata

**Files to modify:**
- `src/server/services/enrichment.service.ts`
- `src/server/trpc/routers/links.ts` (enrich procedure)

**Test Requirements:**
- Unit tests for URL normalization
- Unit tests for reading time calculation
- Integration test for full enrichment flow
- Mock scraper responses

**Blockers**: None - all dependencies ready

---

### **PHASE 3: Core Link Operations**

**Goal**: Enable users to create and view recommendations

**Estimated effort**: 1-2 days

**Dependencies**: Phase 2 (link enrichment)

**Tasks:**
1. **Implement links.create** (`src/server/trpc/routers/links.ts`)
   - Enrich link if not already enriched (call links.enrich internally)
   - Create recommendation record in user's PDS via ATProtoService
   - Cache in PostgreSQL via CacheService
   - Return success with AT URI

2. **Implement links.list** (`src/server/trpc/routers/links.ts`)
   - Fetch from PostgreSQL cache (fast path)
   - Add pagination support (cursor-based)
   - Return recommendations with metadata

3. **Implement links.get** (`src/server/trpc/routers/links.ts`)
   - Fetch single link from cache or PDS
   - Return full metadata

**Files to modify:**
- `src/server/trpc/routers/links.ts` (create, list, get procedures)

**Test Requirements:**
- Integration tests for create/list/get flow
- Test pagination logic
- Test cache hit/miss scenarios

---

### **PHASE 7: Frontend Foundation**

**Goal**: Set up React infrastructure for consuming APIs

**Estimated effort**: 2-3 days

**Dependencies**: Phase 1 complete (auth working)

**Tasks:**
1. **Set up tRPC React client** (`src/lib/trpc/client.ts` - create)
   - Configure `@trpc/react-query`
   - Create tRPC hooks (useQuery, useMutation)
   - Set up QueryClient provider in root layout

2. **Create auth context** (`src/components/providers/auth-provider.tsx`)
   - Use `auth.getSession` to get current user
   - Provide `useAuth()` hook for components
   - Handle loading/error states

3. **Create reusable UI components** (`src/components/ui/`)
   - Button variants (primary, accent, ghost)
   - Form inputs (text, textarea, select)
   - Card/list containers
   - Modal/dialog
   - Loading skeletons
   - Use Radix UI + Tailwind (already configured)

4. **Create layout components** (`src/components/layout/`)
   - Header with navigation and user menu
   - Sidebar (optional)
   - Footer

**Files to create:**
- `src/lib/trpc/client.ts`
- `src/components/providers/auth-provider.tsx`
- `src/components/ui/*.tsx` (button, input, card, dialog, spinner)
- `src/components/layout/*.tsx` (header, footer)

**Test Requirements:**
- tRPC client setup tests
- Auth context tests
- Component snapshot tests

---

### **PHASE 8: Core Feature Pages**

**Goal**: Build functional UI for main features (links focus)

**Estimated effort**: 4-5 days

**Dependencies**: Phases 2, 3, 7 (backend + frontend foundation)

**Tasks:**
1. **Recommendations page** (`src/app/(auth)/recommendations/page.tsx` - create)
   - List user recommendations with metadata
   - Add new recommendation form
   - Link preview cards
   - Pagination

2. **Profile page enhancements** (`src/app/(auth)/profile/page.tsx`)
   - Display user recommendations
   - Show statistics (# of recommendations)
   - Edit profile form

3. **Create link/recommendation components** (`src/components/link/` - create)
   - `LinkCard` - Display recommendation with metadata
   - `LinkPreview` - Show enriched link preview
   - `LinkInput` - URL input with auto-enrichment
   - `AddLinkForm` - Form for adding new recommendations

**Files to modify/create:**
- `src/app/(auth)/recommendations/page.tsx` (create)
- `src/app/(auth)/profile/page.tsx`
- `src/components/link/*.tsx` (multiple files)

**Test Requirements:**
- E2E tests for adding recommendations
- E2E tests for viewing recommendations list
- Component tests for LinkCard and LinkPreview

---

## 📋 Future Phases (Sprint 3+)

### **PHASE 4: Collections Management**

**Goal**: Enable users to organize recommendations into collections

**Estimated effort**: 2-3 days

**Status**: Deferred until Sprint 3

**Tasks:**
- Implement collections CRUD in tRPC router
- Implement collection-link operations (add/remove)
- Build collections UI pages
- Add collection cards and list views

**Files to modify:**
- `src/server/trpc/routers/collections.ts` (all procedures)
- `src/app/(auth)/collections/page.tsx`
- `src/components/collection/*.tsx`

---

### **PHASE 5: Reading List (Bookmarks)**

**Goal**: Enable to-read list functionality

**Estimated effort**: 1-2 days

**Status**: Deferred until Sprint 3

**Tasks:**
- Implement reading list CRUD operations
- Add priority filtering
- Build reading list UI
- Add bookmark actions to link cards

**Files to modify:**
- `src/server/trpc/routers/reading-list.ts` (all procedures)
- `src/app/(auth)/reading-list/page.tsx`

---

### **PHASE 6: Profile Management**

**Goal**: Enable profile viewing and editing

**Estimated effort**: 1-2 days

**Status**: Deferred until Sprint 3

**Tasks:**
- Implement profile operations (get, update, stats)
- Build public profile pages
- Add profile editing UI
- Display user statistics

**Files to modify:**
- `src/server/trpc/routers/profile.ts` (all procedures)
- `src/app/(public)/[handle]/page.tsx`

---

### **PHASE 9: AI Features**

**Goal**: Enable AI-powered features

**Estimated effort**: 3-4 days

**Status**: Enhancement - implement after core features

**Tasks:**
- Set up Claude API integration
- Implement AIService (collection naming, clustering, suggestions)
- Add AI router procedures
- Build UI for AI features

**Files to modify:**
- `src/server/services/ai.service.ts`
- `src/server/trpc/routers/ai.ts`
- Various UI components

---

### **PHASE 10: Polish & Performance**

**Goal**: Production-ready improvements

**Status**: Ongoing - iterate throughout

**Tasks:**
- Implement cache invalidation and PDS sync
- Add ATProtoService extensions (update, delete, batch)
- Complete platform extractors (Medium, Substack)
- Add advanced UI features (search, infinite scroll, keyboard shortcuts)
- Performance optimization

---

## Implementation Strategy

### Execution Order:

**✅ Sprint 1: Backend Foundation** (4-7 days)
- ✅ Phase 1: Authentication & session management (COMPLETE)
- 🔄 Phase 2: Link enrichment service (NEXT)
- ⏳ Phase 3: Core link operations

**Sprint 2: Frontend Foundation** (5-8 days)
- Phase 7: tRPC client setup, auth context, UI components
- Phase 8: Core feature pages (links/recommendations focus)

**Sprint 3+: Additional Features** (defer until Sprints 1-2 complete)
- Phase 4: Collections
- Phase 5: Reading list
- Phase 6: Profiles
- Phase 9: AI features
- Phase 10: Polish (ongoing)

### Current Sprint Progress:

**Sprint 1**: 67% complete (Phase 1 ✓ | Phase 2 ✓ | Phase 3 → )

---

## Critical Files Reference

### Authentication (Phase 1 - COMPLETE):
- ✅ `src/lib/atproto/session.ts`
- ✅ `src/server/trpc/routers/auth.ts`
- ✅ `src/app/auth/callback/route.ts`
- ✅ `src/middleware.ts`

### Link Enrichment (Phase 2 - COMPLETE):
- ✅ `src/server/services/enrichment.service.ts` - Implemented
- ✅ `src/lib/enrichment/scraper.ts` - Already implemented
- ✅ `src/server/trpc/routers/links.ts` - Enrich procedure implemented
- ✅ `tests/unit/server/services/enrichment.service.test.ts` - 35 tests

### Core Features (Phase 3 - PENDING):
- `src/server/trpc/routers/links.ts` - Needs create/list/get
- `src/server/trpc/routers/collections.ts` - Deferred
- `src/server/trpc/routers/reading-list.ts` - Deferred
- `src/server/trpc/routers/profile.ts` - Deferred

### Services:
- `src/server/services/atproto.service.ts` - Create/read ready
- `src/server/services/enrichment.service.ts` - Needs implementation
- `src/server/services/cache.service.ts` - Partial (invalidate pending)
- `src/server/services/ai.service.ts` - Deferred

### Database:
- ✅ `src/lib/db/schema.ts` - Complete
- `src/lib/db/queries/*.ts` - Partial implementation

---

## Success Criteria

### Sprint 1 Complete (Backend Foundation):
- [x] Users can log in via OAuth
- [x] Sessions persist across requests
- [x] Protected routes enforce authentication
- [x] URLs can be enriched with metadata
- [x] Metadata cached in PostgreSQL (PDS integration deferred)
- [ ] Users can create recommendations
- [ ] Users can view their recommendations

### Sprint 2 Complete (Frontend Foundation):
- [ ] tRPC client configured and working
- [ ] Auth context provides user session
- [ ] UI component library built
- [ ] Users can add recommendations via UI
- [ ] Users can view recommendations list
- [ ] Link previews display enriched metadata

### MVP Complete (All Priority Phases):
- [ ] End-to-end recommendation workflow (add → view → share)
- [ ] Profile pages show user recommendations
- [ ] Performance is acceptable (< 2s page loads)
- [ ] E2E tests cover critical paths
- [ ] No critical bugs or security issues

---

## Notes

- **Living Document**: Update this file as phases complete and priorities change
- **Blockers**: Document any blockers immediately in relevant phase
- **Decisions**: Log architectural decisions in `TECHNICAL_DECISIONS.md`
- **Testing**: All features must have tests before marking phase complete

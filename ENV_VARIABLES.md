# Environment Variables Reference

Complete list of environment variables used in Logotheca.

## Required Variables

### Database

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/logotheca
```

PostgreSQL connection string for Drizzle ORM.

---

### AT Protocol - PDS Configuration

```bash
ATPROTO_PDS_URL=https://bsky.social
```

The PDS (Personal Data Server) URL to connect to. Default: `https://bsky.social`

---

### AT Protocol - OAuth (User Authentication)

```bash
# OAuth Client Configuration
ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json

# Application URL (for OAuth redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Development:**
- `ATPROTO_CLIENT_ID`: Server-side OAuth client ID
- `NEXT_PUBLIC_ATPROTO_CLIENT_ID`: Client-side OAuth client ID (must be public)
- `NEXT_PUBLIC_APP_URL`: Your app's base URL (used for OAuth callbacks)

**Production:**
```bash
NEXT_PUBLIC_APP_URL=https://logotheca.pub
ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
```

---

## Optional Variables

### AT Protocol - Service Account (Link Metadata Storage)

```bash
LOGOTHECA_SERVICE_DID=did:plc:vj22nkj34hfwapxnj73trtfx
LOGOTHECA_SERVICE_HANDLE=logotheca.xyz
LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

**Purpose:** Service account for writing link metadata to the Logotheca PDS.

**When required:**
- You want link metadata stored in AT Protocol PDS (recommended)
- Production deployments

**When optional:**
- Local development (metadata cached in PostgreSQL only)
- Testing without PDS integration

**Setup:**
1. Create service account at https://bsky.app/signup
2. Generate app password in Settings → App Passwords
3. Get DID: `curl "https://bsky.social/xrpc/com.atproto.identity.resolveHandle?handle=YOUR_HANDLE"`
4. Add variables to `.env.local`

See [docs/SERVICE_ACCOUNT_SETUP.md](docs/SERVICE_ACCOUNT_SETUP.md) for detailed setup guide.

---

### AI Features (Optional)

```bash
ANTHROPIC_API_KEY=sk-ant-api03-...
```

**Purpose:** Claude API for AI-powered features (collection naming, clustering, suggestions).

**When required:**
- Using AI features (Phase 9)
- Not required for core functionality

---

## Environment Files

### Development (`.env.local`)

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/logotheca

# AT Protocol - PDS
ATPROTO_PDS_URL=https://bsky.social

# AT Protocol - Service Account (optional for dev)
LOGOTHECA_SERVICE_DID=did:plc:vj22nkj34hfwapxnj73trtfx
LOGOTHECA_SERVICE_HANDLE=logotheca.xyz
LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx

# OAuth (use localhost)
ATPROTO_CLIENT_ID=http://localhost:3000/oauth/client-metadata.json
NEXT_PUBLIC_ATPROTO_CLIENT_ID=http://localhost:3000/oauth/client-metadata.json
NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI (optional)
ANTHROPIC_API_KEY=sk-ant-api03-...
```

### Production (Vercel/Docker)

```bash
# Database (use managed PostgreSQL)
DATABASE_URL=postgresql://user:password@host:5432/logotheca_prod

# AT Protocol - PDS
ATPROTO_PDS_URL=https://bsky.social

# AT Protocol - Service Account (REQUIRED in production)
LOGOTHECA_SERVICE_DID=did:plc:production_did
LOGOTHECA_SERVICE_HANDLE=logotheca.xyz
LOGOTHECA_SERVICE_APP_PASSWORD=prod-xxxx-xxxx-xxxx-xxxx

# OAuth (use production domain)
ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_ATPROTO_CLIENT_ID=https://logotheca.pub/oauth/client-metadata.json
NEXT_PUBLIC_APP_URL=https://logotheca.pub

# AI
ANTHROPIC_API_KEY=sk-ant-api03-production_key
```

---

## Variable Naming Convention

### Prefix Meanings

- `ATPROTO_*` - AT Protocol core configuration
- `LOGOTHECA_*` - Logotheca-specific configuration
- `NEXT_PUBLIC_*` - Client-side accessible (included in browser bundle)

### Why Different Prefixes?

**Old pattern (deprecated):**
```bash
ATPROTO_SERVICE_DID=...    # ❌ Ambiguous
ATPROTO_HANDLE=...         # ❌ Which account?
```

**New pattern (current):**
```bash
LOGOTHECA_SERVICE_DID=...     # ✅ Clear: Logotheca service account
LOGOTHECA_SERVICE_HANDLE=...  # ✅ Clear: Service account handle
```

**Migration:** All code now uses `LOGOTHECA_SERVICE_*` variables. Old `ATPROTO_SERVICE_DID` reference removed as of 2025-12-04.

---

## Verification

### Check Required Variables

```bash
# In your project directory
bun run dev
```

**If service account is configured:**
```
✅ Service account authenticated: logotheca.xyz
```

**If service account is NOT configured:**
```
⚠️  Service account not configured. Link metadata will only be cached locally.
    Set LOGOTHECA_SERVICE_DID, LOGOTHECA_SERVICE_HANDLE, and LOGOTHECA_SERVICE_APP_PASSWORD to enable PDS storage.
```

### Test Service Account

```typescript
import { isServiceAccountConfigured } from '@/lib/atproto/service-account';

console.log('Service account configured:', isServiceAccountConfigured());
```

---

## Security Best Practices

### Never Commit Secrets

Ensure `.gitignore` includes:
```
.env.local
.env*.local
.env.production
```

### Use Secrets Management in Production

**Vercel:**
```bash
vercel env add LOGOTHECA_SERVICE_DID
vercel env add LOGOTHECA_SERVICE_HANDLE
vercel env add LOGOTHECA_SERVICE_APP_PASSWORD
```

**Docker:**
```yaml
environment:
  - LOGOTHECA_SERVICE_DID=${LOGOTHECA_SERVICE_DID}
  - LOGOTHECA_SERVICE_HANDLE=${LOGOTHECA_SERVICE_HANDLE}
  - LOGOTHECA_SERVICE_APP_PASSWORD=${LOGOTHECA_SERVICE_APP_PASSWORD}
```

**AWS:**
- Use AWS Secrets Manager
- Reference via environment variables

### Rotate Credentials Regularly

- App passwords: Every 90 days
- Separate credentials per environment (dev/staging/prod)
- Revoke compromised passwords immediately

---

## Troubleshooting

### "Missing service account configuration" error

**Check:**
```bash
# In terminal
echo $LOGOTHECA_SERVICE_DID
echo $LOGOTHECA_SERVICE_HANDLE
echo $LOGOTHECA_SERVICE_APP_PASSWORD
```

**If empty:**
1. Verify `.env.local` exists
2. Check variable names match exactly
3. Restart dev server after adding variables

### "Service account authentication failed"

**Check:**
1. App password is correct (no typos)
2. Handle matches the account
3. DID matches the handle
4. Account isn't suspended

### Variables not loading

**Next.js only loads variables that:**
1. Are in `.env.local` or `.env`
2. Are prefixed with `NEXT_PUBLIC_` (for client-side)
3. Are loaded before server starts

**Restart required:**
- After changing `.env.local`
- After adding new variables
- Use `bun run dev` to restart

---

## Reference Files

- `.env.example` - Template with all variables
- `docs/SERVICE_ACCOUNT_SETUP.md` - Service account setup guide
- `scripts/create-service-account.md` - Account creation guide
- `CLAUDE.md` - Development documentation

---

## Migration Notes

### From Old Variable Names (Pre-2025-12-04)

**If you have old variables:**
```bash
# OLD (deprecated)
ATPROTO_SERVICE_DID=...
ATPROTO_HANDLE=...
```

**Update to:**
```bash
# NEW (current)
LOGOTHECA_SERVICE_DID=...
LOGOTHECA_SERVICE_HANDLE=...
LOGOTHECA_SERVICE_APP_PASSWORD=...
```

The code now exclusively uses `LOGOTHECA_SERVICE_*` variables.

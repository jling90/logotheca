# Service Account Setup Guide

This guide explains how to set up a service account for Logotheca to write link metadata to the AT Protocol PDS.

## Overview

Logotheca uses a **service account** (bot account) to write canonical link metadata to a PDS. This metadata is shared across all users who recommend the same link, avoiding duplication.

**Authentication method**: App Password (AT Protocol standard for bots/services)

---

## Step-by-Step Setup

### 1. Create a Bluesky Account

Create a dedicated account for the Logotheca service:

1. Go to [bsky.app/signup](https://bsky.app/signup)
2. Choose a handle (e.g., `logotheca.pub` or `bot.logotheca.pub`)
3. Complete registration
4. **Important**: Save the handle and main password securely

### 2. Generate an App Password

App passwords are revocable credentials with limited access (safer than main password):

1. Log in to the service account at [bsky.app](https://bsky.app)
2. Go to **Settings** → **Privacy and Security** → **App Passwords**
3. Click **Add App Password**
4. Name it (e.g., "Logotheca Service")
5. **Copy the generated password** (format: `xxxx-xxxx-xxxx-xxxx`)
   - You won't be able to see it again!
   - Store it securely (password manager, secrets vault)

### 3. Get the Account DID

The DID (Decentralized Identifier) is needed to identify your service account:

**Method 1: API Query**
```bash
curl "https://bsky.social/xrpc/com.atproto.identity.resolveHandle?handle=logotheca.pub"
```

Response:
```json
{
  "did": "did:plc:abc123xyz456..."
}
```

**Method 2: Bluesky Web UI**
1. Visit your profile at `https://bsky.app/profile/logotheca.pub`
2. The DID appears in the URL or profile metadata

### 4. Configure Environment Variables

Add to your `.env.local`:

```bash
# AT Protocol - Service Account
LOGOTHECA_SERVICE_DID=did:plc:abc123xyz456...
LOGOTHECA_SERVICE_HANDLE=logotheca.pub
LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

**Security notes:**
- Never commit these to version control
- Use secrets management in production (Vercel Secrets, AWS Secrets Manager, etc.)
- App passwords can be revoked and regenerated if compromised

### 5. Verify Configuration

Start your development server:

```bash
bun run dev
```

Test the link enrichment endpoint. If configured correctly, you'll see:
```
Service account authenticated: logotheca.pub
```

If not configured, you'll see:
```
Service account not configured. Link metadata will only be cached locally.
```

---

## Testing the Integration

### Manual Test

Use the tRPC client to enrich a link:

```typescript
const result = await trpc.links.enrich.mutate({
  url: 'https://example.com/article'
});

console.log(result.atUri);  // Should be real AT URI if PDS write succeeded
console.log(result.cid);    // Should be real CID, not "placeholder-cid"
```

### Check PDS Records

Verify the link metadata was written to the PDS:

```bash
# Replace with your service account DID
curl "https://bsky.social/xrpc/com.atproto.repo.listRecords?repo=did:plc:abc123&collection=pub.logotheca.link.metadata"
```

---

## Troubleshooting

### "Missing service account configuration" error

**Cause**: Environment variables not set or incorrect

**Solution**:
1. Verify `.env.local` exists and contains all three variables
2. Restart dev server after adding variables
3. Check for typos in variable names

### "Service account authentication failed" error

**Cause**: Invalid app password or account credentials

**Solution**:
1. Verify app password is correct (try generating a new one)
2. Ensure handle is correct (matches the account)
3. Check DID matches the handle
4. Verify account isn't suspended

### Links using placeholder URIs

**Cause**: PDS write failed but app continues (graceful degradation)

**Solution**:
1. Check console for error messages
2. Verify service account has write permissions
3. Check network connectivity to PDS
4. Review PDS rate limits (if hitting limits)

### Session expires frequently

**Cause**: AT Protocol sessions typically last ~2 hours

**Solution**: The service account module automatically handles session refresh. If issues persist:
1. Check system clock is accurate
2. Verify PDS isn't rejecting refresh tokens
3. Review console logs for refresh errors

---

## Production Deployment

### Secrets Management

**Vercel**:
```bash
vercel env add LOGOTHECA_SERVICE_DID
vercel env add LOGOTHECA_SERVICE_HANDLE
vercel env add LOGOTHECA_SERVICE_APP_PASSWORD
```

**Docker**:
```yaml
environment:
  - LOGOTHECA_SERVICE_DID=${LOGOTHECA_SERVICE_DID}
  - LOGOTHECA_SERVICE_HANDLE=${LOGOTHECA_SERVICE_HANDLE}
  - LOGOTHECA_SERVICE_APP_PASSWORD=${LOGOTHECA_SERVICE_APP_PASSWORD}
```

**AWS Lambda**:
- Store in AWS Secrets Manager
- Reference via environment variables

### Monitoring

Monitor service account health:

```typescript
import { isServiceAccountConfigured } from '@/lib/atproto/service-account';

if (!isServiceAccountConfigured()) {
  console.warn('Service account not configured - PDS writes disabled');
}
```

Set up alerts for:
- Authentication failures
- PDS write errors
- Session refresh failures

### Rate Limiting

AT Protocol PDSes have rate limits. Monitor:
- Requests per minute
- Write operations per hour
- Session creation frequency

Consider implementing:
- Request queuing
- Exponential backoff on errors
- Caching to reduce PDS writes

---

## Security Best Practices

1. **Rotate app passwords regularly** (every 90 days recommended)
2. **Use different app passwords** for dev/staging/production
3. **Monitor account activity** for suspicious writes
4. **Revoke compromised passwords immediately**
5. **Never log app passwords** (even in debug mode)
6. **Use secrets management** (not plain env files in production)

---

## Alternative: Self-Hosted PDS

For advanced users, you can run your own PDS:

**Pros**:
- Full control over data
- No rate limits
- Direct database access

**Cons**:
- Infrastructure complexity
- Operational burden
- Higher costs

See [AT Protocol PDS documentation](https://docs.bsky.app/) for self-hosting guide.

---

## References

- [AT Protocol App Passwords](https://docs.bsky.app/docs/api/com-atproto-server-create-app-password)
- [BskyAgent Authentication](https://github.com/bluesky-social/atproto/blob/main/packages/api/README.md)
- [Logotheca Architecture Decisions](./TECHNICAL_DECISIONS.md#adr-002-logotheca-operated-pds-for-link-metadata)

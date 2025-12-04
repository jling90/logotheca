# Creating Logotheca Service Account

## Method 1: Manual Setup (Recommended for First Time)

### 1. Create Account via Bluesky Web

1. **Go to**: https://bsky.app/signup
2. **Handle**: Enter your desired handle
   - If you own `logotheca.pub`: Use `logotheca.pub` or `bot.logotheca.pub`
   - Otherwise: Use `logotheca-bot.bsky.social` (free subdomain)
3. **Email**: Use an email you control (needed for recovery)
4. **Password**: Generate strong password (save securely!)
5. **Complete signup**

### 2. Configure Profile

1. Log in as the service account
2. Go to Settings → Edit Profile
3. Set:
   - Display name: "Logotheca Bot"
   - Bio: "Official Logotheca service account for link metadata storage"
   - Avatar: Optional Logotheca logo
4. Save

### 3. Generate App Password

1. Go to **Settings** → **Privacy and Security** → **App Passwords**
2. Click **Add App Password**
3. Name: "Logotheca Production Service"
4. **Copy the password immediately** (format: `xxxx-xxxx-xxxx-xxxx`)
5. Save it securely (you won't see it again)

### 4. Get Your DID

**Method A: Using curl**
```bash
# Replace with your actual handle
curl "https://bsky.social/xrpc/com.atproto.identity.resolveHandle?handle=logotheca.pub"
```

Response:
```json
{
  "did": "did:plc:abc123xyz456..."
}
```

**Method B: From Profile URL**
1. Visit your profile: `https://bsky.app/profile/logotheca.pub`
2. The DID is in the page source or network requests

### 5. Configure Environment

Add to `.env.local`:
```bash
# AT Protocol - Service Account
LOGOTHECA_SERVICE_DID=did:plc:abc123xyz456...
LOGOTHECA_SERVICE_HANDLE=logotheca.pub
LOGOTHECA_SERVICE_APP_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

### 6. Test Configuration

```bash
# Start dev server
bun run dev

# In another terminal, test link enrichment
curl -X POST http://localhost:3000/api/trpc/links.enrich \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/article"}'
```

Look for console output:
```
✅ Service account authenticated: logotheca.pub
```

---

## Method 2: Automated Account Creation (Advanced)

Use the AT Protocol API to create the account programmatically:

### Prerequisites

```bash
bun install @atproto/api
```

### Create Account Script

Create `scripts/create-bot-account.ts`:

```typescript
import { BskyAgent } from '@atproto/api';

async function createServiceAccount() {
  const agent = new BskyAgent({ service: 'https://bsky.social' });

  // Step 1: Create account
  const handle = 'logotheca-bot.bsky.social'; // Free subdomain
  const password = generateSecurePassword(); // Implement secure generation
  const email = 'your-email@example.com';

  try {
    const response = await agent.createAccount({
      handle,
      email,
      password,
    });

    console.log('✅ Account created!');
    console.log('DID:', response.data.did);
    console.log('Handle:', response.data.handle);
    console.log('Password:', password); // SAVE THIS SECURELY!

    // Step 2: Update profile
    await agent.upsertProfile({
      displayName: 'Logotheca Bot',
      description: 'Official Logotheca service account for link metadata storage',
    });

    console.log('✅ Profile updated');

    // Step 3: Create app password
    const appPassword = await agent.com.atproto.server.createAppPassword({
      name: 'Logotheca Production Service',
    });

    console.log('✅ App password created:', appPassword.data.password);
    console.log('\n📋 Add to .env.local:');
    console.log(`LOGOTHECA_SERVICE_DID=${response.data.did}`);
    console.log(`LOGOTHECA_SERVICE_HANDLE=${response.data.handle}`);
    console.log(`LOGOTHECA_SERVICE_APP_PASSWORD=${appPassword.data.password}`);

  } catch (error) {
    console.error('❌ Failed to create account:', error);
  }
}

function generateSecurePassword(): string {
  // Use crypto.randomBytes or password generator
  const length = 32;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

createServiceAccount();
```

Run:
```bash
bun run scripts/create-bot-account.ts
```

---

## Using Custom Domain (logotheca.pub)

If you own `logotheca.pub` and want to use it as the handle:

### Option 1: DNS Verification (Recommended)

1. **Add DNS TXT record:**
   ```
   Name: _atproto.logotheca.pub
   Type: TXT
   Value: did=did:plc:abc123xyz456...
   ```

2. **Verify in Bluesky:**
   - Settings → Change Handle
   - Enter `logotheca.pub`
   - Bluesky verifies DNS automatically

### Option 2: HTTPS Verification

1. **Host file at:**
   ```
   https://logotheca.pub/.well-known/atproto-did
   ```

2. **File content:**
   ```
   did:plc:abc123xyz456...
   ```

3. **Update handle in Bluesky settings**

---

## Security Checklist

- [ ] Account created with strong password
- [ ] Email verified
- [ ] App password generated (not using main password)
- [ ] Credentials stored in password manager
- [ ] `.env.local` added to `.gitignore`
- [ ] 2FA enabled on email account (recovery protection)
- [ ] Service account profile clearly marked as bot
- [ ] Main password never used in production code

---

## Troubleshooting

### "Handle already taken"
Try variations:
- `logotheca-bot.bsky.social`
- `logotheca-service.bsky.social`
- `link-bot.logotheca.pub` (if you own domain)

### "Invalid handle format"
- Handles must be lowercase
- Use hyphens (not underscores)
- Max 253 characters
- Valid domains only

### "Email already in use"
- Use a different email
- Or use email aliases (e.g., `youremail+logotheca@gmail.com`)

### Can't generate app password
- Make sure you're logged in as the service account
- App passwords require verified email
- Check account isn't restricted

---

## Production Deployment

### Vercel
```bash
vercel env add LOGOTHECA_SERVICE_DID
vercel env add LOGOTHECA_SERVICE_HANDLE
vercel env add LOGOTHECA_SERVICE_APP_PASSWORD
```

### Docker
```yaml
environment:
  - LOGOTHECA_SERVICE_DID=${LOGOTHECA_SERVICE_DID}
  - LOGOTHECA_SERVICE_HANDLE=${LOGOTHECA_SERVICE_HANDLE}
  - LOGOTHECA_SERVICE_APP_PASSWORD=${LOGOTHECA_SERVICE_APP_PASSWORD}
```

### Security Notes for Production

1. **Use secrets management:**
   - Vercel Environment Variables
   - AWS Secrets Manager
   - HashiCorp Vault
   - Azure Key Vault

2. **Separate accounts per environment:**
   - Dev: `logotheca-dev.bsky.social`
   - Staging: `logotheca-staging.bsky.social`
   - Production: `logotheca.pub`

3. **Rotate app passwords quarterly**

4. **Monitor for unauthorized access**

---

## Next Steps

After setup:

1. ✅ Test link enrichment locally
2. ✅ Verify PDS records are created
3. ✅ Deploy to staging
4. ✅ Deploy to production
5. ✅ Set up monitoring/alerts

See [SERVICE_ACCOUNT_SETUP.md](../docs/SERVICE_ACCOUNT_SETUP.md) for detailed testing guide.

# NextAuth JWT Session Error - Troubleshooting Guide

## Error: "decryption operation failed"

This error occurs when NextAuth cannot decrypt existing JWT tokens in your cookies.

## Root Causes

1. **Missing NEXTAUTH_SECRET** - Environment variable not set
2. **Changed NEXTAUTH_SECRET** - Secret was changed but old cookies exist
3. **Short NEXTAUTH_SECRET** - Secret is less than 32 characters
4. **Wrong environment** - Secret not loaded in the current environment

## Quick Fix

### Step 1: Check Your .env File

Ensure your `.env` file exists and contains:

```env
NEXTAUTH_SECRET="your-secret-here-at-least-32-characters-long"
ADMIN_EMAIL="your-admin@email.com"
ADMIN_PASSWORD="your-secure-password"
```

### Step 2: Generate a New Secret (if needed)

Run one of these commands to generate a secure secret:

**Option 1: Using the provided script**
```bash
node generate-secret.js
```

**Option 2: Using Node.js**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Option 3: Using OpenSSL**
```bash
openssl rand -base64 32
```

### Step 3: Update Your .env File

Copy the generated secret and add it to your `.env` file:

```env
NEXTAUTH_SECRET="the-generated-secret-from-step-2"
```

### Step 4: Clear Browser Cookies

**IMPORTANT:** After changing `NEXTAUTH_SECRET`, you must:

1. **Clear all cookies** for localhost in your browser
2. **OR** Use incognito/private browsing mode
3. **OR** Manually delete the `next-auth.session-token` cookie

**How to clear cookies in Chrome:**
1. Press F12 to open DevTools
2. Go to Application tab → Cookies → http://localhost:3000
3. Delete the `next-auth.session-token` cookie
4. Refresh the page

### Step 5: Restart Your Development Server

```bash
npm run dev
```

## Validation

The code now includes validation that will throw a helpful error if:
- `NEXTAUTH_SECRET` is not set
- `NEXTAUTH_SECRET` is less than 32 characters

These errors will appear immediately when starting the server, making it easier to diagnose the issue.

## Common Mistakes

1. **Forgetting to restart the dev server** after changing `.env`
2. **Not clearing cookies** after changing `NEXTAUTH_SECRET`
3. **Using a secret that's too short** (must be ≥32 characters)
4. **Wrong .env file** (using `.env.local` when code reads from `.env`)

## Production Deployment

For production, ensure:
1. `NEXTAUTH_SECRET` is set in your hosting platform's environment variables
2. `NEXTAUTH_URL` is set to your production URL
3. Never commit `.env` files to version control

## Still Having Issues?

If the error persists:
1. Delete the `.next` folder and rebuild: `rm -rf .next && npm run dev`
2. Check if multiple `.env` files exist (`.env`, `.env.local`, etc.) - Next.js loads them in a specific order
3. Verify the secret is actually being loaded: `console.log(process.env.NEXTAUTH_SECRET?.length)` in `auth.ts`

# RetailOS Auth Worker

This Worker is the trusted boundary between the public PWA and Supabase Auth Admin APIs.

## Local checks

From the repository root:

```bash
npm run test:auth-worker
```

## DEV setup

1. Create the DEV Worker from this directory using Wrangler. The connected personal Cloudflare account has workers.dev subdomain `banjk124`; the intended DEV endpoint is `https://retailos-auth-dev.banjk124.workers.dev` once deployment is completed.
2. Configure the Worker secrets. The public Supabase URL and publishable key are already known for DEV; the server secret key and identity/bootstrap secrets still need secure injection. Never place secrets in `.env`, `VITE_*` variables, GitHub source, or the PWA build:
   - `SUPABASE_URL`: DEV Supabase project URL
   - `SUPABASE_PUBLISHABLE_KEY`: DEV publishable key
   - `SUPABASE_SECRET_KEY`: DEV server-only secret API key (`sb_secret_...` preferred; legacy `service_role` JWT supported)
   - `AUTH_IDENTITY_HMAC_SECRET`: random secret with at least 32 characters
   - `AUTH_BOOTSTRAP_SECRET`: one-time bootstrap secret
3. Keep `ALLOWED_ORIGINS` restricted to the exact DEV PWA origin(s).
4. Keep both Cloudflare Rate Limiting bindings enabled. The IP limit is 120 requests/minute and the account limit is 6 requests/minute per Cloudflare location. These are approximate edge limits, not a globally strict counter.
5. Disable public email/password sign-up in Supabase Auth settings. Admin-created users remain supported.
6. Deploy the Worker, verify `GET /health`, then call the one-time `POST /auth/bootstrap` endpoint with `X-RetailOS-Bootstrap` and the first Owner's employee profile.
7. Remove `AUTH_BOOTSTRAP_SECRET` from the Worker after Owner bootstrap succeeds.
8. Keep the first Owner code/profile sourced from the authoritative employee directory; do not reuse a test identity or import the client-side mock directory without reconciling duplicate codes.

Example secret setup (run from this directory; values are prompted and should not be committed):

```bash
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
npx wrangler secret put SUPABASE_SECRET_KEY
npx wrangler secret put AUTH_IDENTITY_HMAC_SECRET
npx wrangler secret put AUTH_BOOTSTRAP_SECRET
```

## Routes

- `POST /auth/login` — employee code + password; returns Supabase session and own profile.
- `GET /auth/me` — verifies the current Supabase access token and returns the caller's current employee profile.
- `POST /auth/bootstrap` — one-time Owner creation, protected by the bootstrap secret.
- `POST /auth/change-password` — requires the current temporary/current password, revokes existing sessions, updates the password and forces a fresh sign-in.
- `GET /admin/accounts` — list accounts for Owner/Admin.
- `POST /admin/accounts` — provision account and return one-time temporary password.
- `POST /admin/accounts/:userId/reset-password` — issue a new temporary password.
- `POST /admin/accounts/:userId/suspend` — suspend account, rotate the credential epoch and ban the Auth user.
- `POST /admin/accounts/:userId/activate` — reactivate a non-Owner account, lift its Auth ban and rotate the credential epoch so old sessions cannot regain access.

The Worker does not expose an endpoint to enumerate employee codes or reveal synthetic Auth identifiers. Login failures use a generic response.

## Environment separation

This `wrangler.toml` is DEV-only. PROD must use a different Worker, a different Supabase project, different secrets, a production-specific origin allowlist and a separately reviewed deployment workflow. Do not copy the personal DEV secrets into the departmental production environment.

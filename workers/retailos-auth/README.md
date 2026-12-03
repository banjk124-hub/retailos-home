# RetailOS Auth Worker

This Worker is the trusted boundary between the public PWA and Supabase Auth Admin APIs.

## Local checks

From the repository root:

```bash
npm run test:auth-worker
```

## DEV setup

1. Create the DEV Worker from this directory using Wrangler. The connected personal Cloudflare account has workers.dev subdomain `go-retailos` (rechecked against the connected Cloudflare account on 2026-12-03); the intended DEV endpoint is `https://retailos-auth-dev.go-retailos.workers.dev` once deployment is completed.
2. Public DEV variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are already defined in `wrangler.toml`. Inject only the server-only secrets below. Never place these secrets in `.env`, `VITE_*` variables, GitHub source, or the PWA build:
   - `SUPABASE_SECRET_KEY`: DEV server-only secret API key (`sb_secret_...` preferred; legacy `service_role` JWT supported)
   - `AUTH_IDENTITY_HMAC_SECRET`: cryptographically random secret with at least 32 characters
   - `AUTH_BOOTSTRAP_SECRET`: one-time cryptographically random bootstrap secret
3. Keep `ALLOWED_ORIGINS` restricted to the exact DEV PWA origin(s).
4. Keep both Cloudflare Rate Limiting bindings enabled. The IP limit is 120 requests/minute and the account limit is 6 requests/minute per Cloudflare location. These are approximate edge limits, not a globally strict counter.
5. Disable public email/password sign-up in Supabase Auth settings. Admin-created users remain supported.
6. Deploy the Worker, verify `GET /health`, then call the one-time `POST /auth/bootstrap` endpoint with `X-RetailOS-Bootstrap` and the first Owner's employee profile.
7. Remove `AUTH_BOOTSTRAP_SECRET` from the Worker after Owner bootstrap succeeds.
8. Bootstrap the single owner-confirmed first DEV identity: **Trương Dương**, employee code **20286233**, department `fmcg`, role `owner`. The project owner has confirmed this is the only current account; no authoritative employee directory exists yet, so do not block the initial Owner bootstrap on directory lookup or import the client-side mock directory. The Auth user has not yet been created. Future employee accounts will be provisioned by the Owner through RetailOS account administration (or a controlled Supabase administrative workflow that creates both Auth and employee profile records).

Example secret setup (run from this directory; values are prompted and should not be committed):

```bash
openssl rand -hex 32
npx wrangler secret put SUPABASE_SECRET_KEY
npx wrangler secret put AUTH_IDENTITY_HMAC_SECRET
openssl rand -hex 32
npx wrangler secret put AUTH_BOOTSTRAP_SECRET
```

Generate each random value locally and paste it only into the Wrangler prompt. Do not commit or send these values in chat. The GitHub deployment workflow additionally needs the repository/environment secret `CLOUDFLARE_API_TOKEN` with Workers Scripts edit permission; the DEV account ID is `6a02370ec3f6cbba5cfce71f6eddcb55`.

## Routes

- `POST /auth/login` — employee code + password; returns Supabase session and own profile.
- `GET /auth/me` — verifies the current Supabase access token and returns the caller's current employee profile.
- `POST /auth/bootstrap` — one-time Owner creation, protected by the bootstrap secret.
- `POST /auth/change-password` — requires the current temporary/current password, revokes existing sessions, updates the password and forces a fresh sign-in.
- `GET /admin/accounts` — list accounts for Owner/Admin.
- `POST /admin/accounts` — Owner may provision Admin, Manager and Staff; Admin may provision Manager and Staff. Reject `owner` role on this route; Owner creation is bootstrap-only. Returns a one-time temporary password.
- `POST /admin/accounts/:userId/reset-password` — issue a new temporary password.
- `POST /admin/accounts/:userId/suspend` — suspend account, rotate the credential epoch and ban the Auth user.
- `POST /admin/accounts/:userId/activate` — reactivate a non-Owner account, lift its Auth ban and rotate the credential epoch so old sessions cannot regain access.

The Worker does not expose an endpoint to enumerate employee codes or reveal synthetic Auth identifiers. Login failures use a generic response.

## Environment separation

This `wrangler.toml` is DEV-only. PROD must use a different Worker, a different Supabase project, different secrets, a production-specific origin allowlist and a separately reviewed deployment workflow. Do not copy the personal DEV secrets into the departmental production environment.

## Role authority

| Caller | May provision | May manage |
|---|---|---|
| Owner | Admin, Manager, Staff | Admin, Manager, Staff |
| Admin | Manager, Staff | Manager, Staff |
| Manager | None | None |
| Staff | None | None |

Owner is a singleton bootstrap role. The one-time bootstrap endpoint creates the first Owner; normal account provisioning must never create another Owner. Admin cannot create, reset, suspend, activate or otherwise mutate Owner. These checks are enforced in Worker routes after JWT verification and profile lookup, not only by the PWA interface. Regression tests cover Owner → Admin provisioning and Admin denial for privileged role grants and Owner mutations.
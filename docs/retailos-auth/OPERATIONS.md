# AUTH Operations — DEV

## Environment

| Item | DEV |
|---|---|
| Worker | `retailos-auth-dev` |
| URL | `https://retailos-auth-dev.go-retailos.workers.dev` |
| Supabase project | `vaqljqzriyhcdudpfupk` |
| Wrangler config | `workers/retailos-auth/wrangler.toml` |
| Deployment workflow | `.github/workflows/deploy-auth-worker-dev.yml` |
| GitHub Environment | `retailos-auth-dev` |

This is personal DEV only. Production requires separate Worker, Supabase project, secrets, origin allowlist and reviewed release workflow.

## Configuration and secrets

Non-secret runtime variables are in `wrangler.toml`: Supabase URL, publishable key, allowed origins and rate-limit bindings.

GitHub Environment `retailos-auth-dev` contains deployment credentials and Worker secrets:
- `CLOUDFLARE_API_TOKEN` — GitHub Actions deploy credential only; scoped to DEV Workers Scripts Edit.
- `SUPABASE_SECRET_KEY`
- `AUTH_IDENTITY_HMAC_SECRET` (minimum 32 characters; stable across deployments)

Never put secret values in source, `.env`, `VITE_*`, logs, PR text or documentation. `AUTH_BOOTSTRAP_SECRET` was a one-time DEV bootstrap secret and must remain absent after Owner creation.

## Rate limits

- `LOGIN_IP_RATE_LIMIT`: 120 requests / 60 seconds / IP.
- `LOGIN_ACCOUNT_RATE_LIMIT`: 6 requests / 60 seconds / employee code.

Both bindings are required by `/ready`. Login/password change fail closed when required rate-limit bindings are unavailable.

## Readiness and deployment

- `GET /health`: Worker liveness.
- `GET /ready`: required variables, HMAC secret length and rate-limit binding checks; does not return secret values.
- Workflow deploys on pushes to `main` or the explicitly configured remediation branch `fix/auth-hardening-readiness` when `workers/retailos-auth/**` or the workflow changes; it also supports manual dispatch.
- Workflow validates secrets, deploys via Wrangler and retries `/ready` until success or timeout.
- PR #357 merge triggered DEV Auth Worker deployment #25; deploy job and readiness passed.

Successful Worker deployment does not prove migration application or end-to-end login. Check independently.

## Current evidence

- Auth Worker DEV deployment #25: success; `/ready` passed.
- Supabase DEV migration `20261214080000_employee_first_password_session_check`: applied.
- Live DEV RPC definitions/grants: verified 2026-12-14.
- Real employee first-login/password-change journey: not yet exercised after deployment.
- Production: untouched.

## Safe operations

Never rerun Owner bootstrap or copy DEV secrets into Production. Do not deploy Worker code that calls a new RPC before the database migration is applied. Review automatic deploy triggers before merge: a code merge can deploy the DEV Worker without a separate manual action. Keep Worker deploy, database apply and runtime evidence separate.

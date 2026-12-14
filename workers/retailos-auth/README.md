# RetailOS Auth Worker

> **Canonical AUTH specification:** Read [docs/retailos-auth/README.md](../../docs/retailos-auth/README.md) for domain architecture, security, API, lifecycle, current status and acceptance. This file is limited to Worker-local setup and operational reference.

This Worker is the trusted boundary between the public PWA and Supabase Auth Admin APIs.

## Local checks

From the repository root:

```bash
npm run test:auth-worker
```

## DEV setup

### 1. Configure the three persistent GitHub Environment secrets

Open the DEV repository `Settings → Environments → retailos-auth-dev`. Create these **Environment secrets** (not repository variables):

- `CLOUDFLARE_API_TOKEN`: Cloudflare API token scoped to the DEV account with Workers Scripts Edit permission.
- `SUPABASE_SECRET_KEY`: the DEV project's server-only Secret API key (`sb_secret_...`). Obtain it from the Supabase project API Keys page. Do not use the publishable/anon key.
- `AUTH_IDENTITY_HMAC_SECRET`: a unique random value of at least 32 characters. Generate it locally in Windows PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[BitConverter]::ToString($bytes).Replace("-", "").ToLowerInvariant()
$rng.Dispose()
```

Copy the generated output directly into the GitHub Environment secret. Keep the HMAC value stable across deployments; changing it changes the derived internal Auth identity for every employee code.

The deployment workflow validates all three secrets, uploads the two Worker secrets, deploys the Worker and checks `GET /ready`. Missing secrets or required bindings fail the deployment readiness gate.

### 2. Disable public signup in Supabase

In the DEV Supabase project, turn off public email/password sign-up (Allow new users / Enable signups). Auth users must be created only through the trusted Worker Admin API. Do not disable the Admin API or email/password sign-in itself.

### 3. Deploy and verify

Push a change to `workers/retailos-auth/**` on `main` (or the explicitly configured remediation branch), or run the `Deploy RetailOS Auth Worker (DEV)` workflow manually. Expected endpoint:

`https://retailos-auth-dev.go-retailos.workers.dev`

The workflow must finish with a successful health check before proceeding.

### 4. One-time Owner bootstrap (historical setup only)

The DEV Owner bootstrap has already been completed exactly once. **Do not run this procedure again in DEV and never recreate or reset the existing Owner identity through bootstrap.** The following steps are retained only as setup documentation for a newly provisioned, isolated environment.

Only after the Worker health check passes in that new environment:

1. Generate a second independent random value using the PowerShell command above. Do not reuse the HMAC value.
2. In Cloudflare Dashboard → Workers & Pages → `retailos-auth-dev` → Settings → Variables and Secrets, add a **Secret** named `AUTH_BOOTSTRAP_SECRET` with that value, then deploy the setting.
3. Send one POST request to `/auth/bootstrap` with header `X-RetailOS-Bootstrap: <one-time-secret>` and JSON body:

```json
{
  "employeeCode": "20286233",
  "displayName": "Trương Dương",
  "departmentId": "fmcg"
}
```

The Worker fixes the role to `owner`; the request cannot choose a role. A successful response is HTTP 201 and returns the generated temporary password once. Store it securely and use it for the first sign-in, then complete the mandatory password change.

For a Windows PowerShell client, use this local command after adding the temporary Worker secret. It prompts for the bootstrap secret without echoing it:

```powershell
$secure = Read-Host "One-time bootstrap secret" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $bootstrapSecret = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $headers = @{ "X-RetailOS-Bootstrap" = $bootstrapSecret }
  $body = @{
    employeeCode = "20286233"
    displayName = "Trương Dương"
    departmentId = "fmcg"
  } | ConvertTo-Json
  $result = Invoke-RestMethod -Method Post -Uri "https://retailos-auth-dev.go-retailos.workers.dev/auth/bootstrap" -Headers $headers -ContentType "application/json" -Body $body
  $result
} finally {
  if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  $bootstrapSecret = $null
  $secure.Dispose()
}
```

Keep the PowerShell output private: it contains the one-time temporary Owner password.

4. Immediately remove `AUTH_BOOTSTRAP_SECRET` from the Worker in Cloudflare Dashboard and deploy the change. Confirm a second bootstrap attempt is rejected and that the Owner profile exists exactly once.

Never send any secret or temporary password in ChatGPT, commit it to source, put it in `VITE_*`, or store it in a plaintext project file.

### 5. Acceptance checks

- `GET /health` returns `200`.
- Owner can sign in using employee code and temporary password, then must change password.
- `/auth/me` returns the Owner profile.
- Only Owner can create, update, transfer, promote, suspend, reactivate, reset or delete employee accounts. Organizational positions never grant system administration authority.
- All non-Owner employees cannot access account administration.
- Suspended profiles are rejected by Worker profile checks; reset-password marks the account for a mandatory password change and rotates `credential_updated_at`. Verify session revocation behavior separately before claiming global session invalidation.
- Supabase Auth user, `employee_accounts` row and audit row are consistent.
- Bootstrap secret is absent after the first Owner is created.

DEV already contains the single provisioned Owner identity and its employee profile/audit record. Preserve this identity; do not rerun bootstrap. Legacy employee accounts, if present in another environment, must be reviewed before applying the authority migration.

## Routes

- `POST /auth/login` — employee code + password; returns Supabase session and own profile.
- `GET /auth/me` — verifies the current Supabase access token and returns the caller's current employee profile.
- `POST /auth/bootstrap` — one-time Owner creation, protected by the bootstrap secret.
- `POST /auth/change-password` — requires the current temporary/current password, revokes existing sessions, updates the password and forces a fresh sign-in.
- `GET /admin/accounts/revision` — Owner-only account-directory revision check.
- `GET /admin/accounts` — list accounts for Owner.
- `POST /admin/accounts/batch` — Owner-only batch create/update/suspend/activate (1–50 rows).
- `POST /admin/accounts` — Owner provisions ordinary employee accounts with a position (`sm`, `dsm`, `tl`, `hs`, `staff`) and, for Staff only, a required employment type (`full_time` or `part_time`). Owner creation is bootstrap-only. Returns a one-time temporary password.
- `PATCH /admin/accounts/:userId` — update display name, department, organizational position and Staff employment type; Owner only.
- `DELETE /admin/accounts/:userId` — permanently delete a non-Owner Supabase Auth identity and its cascading employee profile; audit details retain an identity snapshot.
- `POST /admin/accounts/:userId/reset-password` — issue a new temporary password.
- `POST /admin/accounts/:userId/suspend` — suspend account, rotate the credential epoch and ban the Auth user.
- `POST /admin/accounts/:userId/activate` — reactivate a non-Owner account, lift its Auth ban and rotate the credential epoch so old sessions cannot regain access.

The Worker does not expose an endpoint to enumerate employee codes or reveal synthetic Auth identifiers. Login failures use a generic response.

## Environment separation

This `wrangler.toml` is DEV-only. PROD must use a different Worker, a different Supabase project, different secrets, a production-specific origin allowlist and a separately reviewed deployment workflow. Do not copy the personal DEV secrets into the departmental production environment.

## System authority and employee positions

System authority is separate from the organizational hierarchy. Only the singleton `owner` role can administer RetailOS accounts. Every other account has system role `employee`; position codes are `sm`, `dsm`, `tl`, `hs`, or `staff`. Staff must be classified as `full_time` or `part_time` when created or updated. Existing legacy Staff profiles may remain null until Owner explicitly classifies them; editing such a profile requires that selection. The `pg` department represents vendor promoters / brand representatives.

Legacy `admin` and `manager` profiles are migrated to ordinary `employee` authority and default to Staff position pending Owner review. They do not retain system administration rights. Owner is protected from ordinary account lifecycle operations and can only be created through the one-time bootstrap path.

Asymmetric Supabase JWTs are verified locally against the project's JWKS endpoint. The Worker accepts ES256 and RS256, validates issuer, authenticated audience, authenticated Postgres role, subject, issued-at, expiry and not-before claims, refreshes unknown key IDs once, and bounds its JWKS cache to 10 minutes. Legacy HS256 tokens continue to use the Supabase Auth user endpoint; no shared JWT secret is stored in the Worker. Profile cache is isolate-local and limited to 5 seconds; Owner mutation routes bypass it and invalidate the local entry.


## Password policy and multi-device behavior

The intended policy is 8–128 characters, requiring lowercase, uppercase, digit and a special character; the new password must differ from the current/temporary password. **Current source mismatch:** Worker `isValidEmployeePassword()` accepts symbols from `!@$%*_-`, while `LoginExperience.tsx` accepts the broader set `!@#$%^&*()_+=-`. Some values accepted by the UI may be rejected by Worker. Supabase DEV Auth strength configuration has not been re-verified against one canonical symbol set. Track as AUTH-FINDING-001 in `docs/retailos-auth/IMPLEMENTATION_STATUS.md`; do not treat the policies as aligned until fixed and tested. The 20-character cryptographically random temporary-password generator is unchanged.

Normal PWA logout explicitly uses `scope: local` and signs out only the current device. Password change uses `scope=global`; account reset/suspension/activation rotate `credential_updated_at`, which invalidates older sessions at protected boundaries. RetailOS supports independent sessions across devices and has no device inventory/list/revoke UI or separate device registry.

**Live-session enforcement:** `/auth/me` and Owner account-management routes use strict service-role-only RPC `public.retailos_is_session_live(user_id, session_id)`. Only `POST /auth/change-password` uses `public.retailos_is_password_change_session_live`, added by migration `20261214080000_employee_first_password_session_check.sql`; it preserves user/session, active-account and credential-epoch checks while allowing mandatory password change. Both RPCs are applied in DEV and grants were verified 2026-12-14. See `docs/retailos-auth/SESSION_SECURITY.md` and `DATABASE_SECURITY.md` for the canonical contract.

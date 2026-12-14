# AUTH Cross-Domain Integration Map

AUTH is a shared platform domain. Multiple product/platform workstreams may consume its contracts simultaneously. Changes must identify consumers before implementation.

## Consumer matrix

| Consumer | Contract | Ownership | Coordinate when |
|---|---|---|---|
| PWA Login / Identity | `/auth/login`, `/auth/me`, `/auth/change-password`, Supabase session | AUTH owns identity/session; Login owns presentation | API, profile, password policy or session changes |
| App / Shell / Journey | `EmployeeSession`, authenticated handoff and logout | App owns session journey; Journey owns authenticated Page navigation | Employee fields, handoff, logout or restore changes |
| Home / Account Management | Owner account API, revision and cache | AUTH Worker enforces authority; Home owns UI | Account API, role, profile or revision changes |
| RetailOS Data Worker | `AUTH_SERVICE` service binding calling `/auth/me` | AUTH verifies session; Data Worker gates its routes | `/auth/me`, status, binding or JWT semantics change |
| Supabase operational data | `private.retailos_can_access_operational_data()`, credential epoch | DB RLS owns data authorization; AUTH owns identity/session state | Employee schema, epoch, forced-change flag, grants or RLS change |
| Stocktake / Import / features | Shared `EmployeeSession` presentation contract | Feature owns business behavior; AUTH does not grant module permissions | Shared identity fields or legacy compatibility fields change |
| PWA Runtime | Auth session and app startup/restore boundary | AUTH owns session validation; PWA owns update/offline continuity | Startup, refresh or logout timing changes |
| Experience Design (Login) | Employee identity/profile contract and login outcomes | AUTH owns identity/session; ED owns workflow, composition, interaction and motion | Login flow or visual behavior changes without changing identity semantics |
| Desktop / Mobile / Tablet | Shared employee identity, potentially distinct UX | AUTH identity is shared; ED/platform shell owns presentation | Platform-specific login UX changes |

## Source paths

- PWA: `src/features/auth/`, `src/App.tsx`, `src/shared/domain/employee.ts`, `src/shared/domain/department.ts`, `src/shared/config/departments.ts`.
- EmployeeSession consumers: `src/platform/journey/journeyPageRegistry.tsx`, `src/platform/shell/AuthenticatedAppShell.tsx`, `src/features/home/HomeScreen.tsx`, Stocktake `StocktakeModule.tsx`/`StocktakePresentation.tsx`, and Stocktake Import `StocktakeImportModule.tsx`.
- Legacy local employee directory consumers: Stocktake and Stocktake Import; this is not the server identity or authorization source.
- Auth Worker: `workers/retailos-auth/`.
- Data Worker: `workers/retailos-data/index.js`, `workers/retailos-data/wrangler.toml`.
- Database: `supabase/migrations/*employee*`, `supabase/migrations/*auth_session*`.
- Account UI: `src/features/home/components/AccountManagementView.tsx`.

## Contract-change handoff

Before changing a shared AUTH contract, publish the changed contract and reason, source/migrations affected, consumers and compatibility, required tests, deployment order, rollback behavior, exact branch/head/base/PR and next action.

## Parallel work rules

- Login presentation may proceed alongside Data Worker or feature work if it does not alter shared AUTH contracts.
- Data Worker consumes `/auth/me`; do not duplicate JWT verification.
- Features may consume `EmployeeSession` but must not reinterpret `role`, position or local storage as server authorization.
- If two workstreams need the same contract/file, assign one contract owner and serialize the change; the other workstream consumes the agreed version.
- Use shared [WORKSTREAM_COORDINATION.md](../ai-context/WORKSTREAM_COORDINATION.md) for branch isolation, dependencies and handoff.

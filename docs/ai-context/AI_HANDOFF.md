# Current handoff — RetailOS platform

**Repository:** `banjk124-hub/retailos-home`  
**Default branch:** `main`  
**Current maintenance branch:** `rebuild/hamper-clean-slate`  
**Last verified base commit:** `ef1410e10f5cfcdfded558e140a21fed33e8ff16`

## Platform boundaries

- RetailOS is a React, TypeScript and Vite PWA.
- Snapshot delivery, Shared Local Cache, local derived data and employee-facing workflows have separate ownership boundaries.
- Background snapshot transfer and local reconciliation must not block ordinary navigation or require employee-managed synchronization.
- Supabase authentication/session infrastructure is distinct from feature business data. Verify the live project and schema before any database action.
- Cloudflare distribution/runtime and GitHub source/CI are separate from Supabase persistence. Do not infer a Production deployment from a successful Preview or CI run.

## Execution rules

- Work on an isolated branch and open a reviewable PR; do not commit directly to `main`.
- Preserve shared platform contracts unless a source audit demonstrates a concrete dependency and a tested replacement.
- Keep historical migrations immutable. A destructive DEV-only operation must have a fail-closed guard and must never be treated as a Production migration.
- Report exact commit, test run and environment when claiming verification.
- A green build or CI does not replace business, cross-device, accessibility or physical-device acceptance.

## Design and data standards

- Apply the canonical Experience Design workflow to every new or materially changed employee experience.
- Apply PCR-01 when data-backed content, cache validity, background processing or continuity is involved.
- Keep experience choreography and data truth as distinct responsibilities; neither is a substitute for the other.
- Consult the canonical standards in `docs/experience-design/` and `docs/ai-context/PCR_01_PROGRESSIVE_CONTENT_REVEAL.md`.

## Handoff discipline

Before continuing a workstream, verify the active branch, current PR head, exact-head CI, connected environment and any open review threads. Treat dated status notes as historical until checked against the live repository and connected services.

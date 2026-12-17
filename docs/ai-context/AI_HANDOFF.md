# Current handoff — RetailOS platform

**Repository:** `banjk124-hub/retailos-home`  
**Default branch:** `main`  
**Last verified application/runtime commit on main:** `c7b05b92b1b944b2f8bcd9250ed75ae97d74bacb`  
**Post-merge RetailOS CI:** run `49984636048` — SUCCESS on this exact commit.

## Platform boundaries

- RetailOS is a React, TypeScript and Vite PWA.
- Snapshot delivery, Shared Local Cache, local derived data and employee-facing workflows have separate ownership boundaries.
- Background snapshot transfer and local reconciliation must not block ordinary navigation or require employee-managed synchronization.
- Supabase authentication/session infrastructure is distinct from feature business data. Verify the live project and schema before any database action.
- Cloudflare distribution/runtime and GitHub source/CI are separate from Supabase persistence. Do not infer a Production deployment from a successful Preview or CI run.

## Latest verified environment state

- Cloudflare Pages Preview check succeeded for commit `c7b05b9`: https://129227fd.retailos-home-eah.pages.dev
- Supabase Preview check succeeded against DEV project `vaqljqzriyhcdudpfupk`.
- The DEV reset migration is recorded as `20261217052549`; the associated legacy schema objects and retained Realtime messages were verified absent.
- The separate Production Supabase project was not modified. Its last observed status was `INACTIVE`.
- The Cloudflare URL above is a Preview URL, not a Production promotion.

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

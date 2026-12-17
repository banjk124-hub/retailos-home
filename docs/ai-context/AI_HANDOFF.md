# Current handoff — RetailOS platform

**Repository:** `banjk124-hub/retailos-home`  
**Default branch:** `main`  
**Last verified application/runtime commit on main:** `efc4058eccb909e7d14da81422db65f526c292b7` (PR #379 merge)  
**Post-merge RetailOS CI:** [run #4201 / `50023878977`](https://github.com/banjk124-hub/retailos-home/actions/runs/50023878977) — SUCCESS on this exact commit.

## Platform boundaries

- RetailOS is a React, TypeScript and Vite PWA.
- Snapshot delivery, Shared Local Cache, local derived data and employee-facing workflows have separate ownership boundaries.
- Background snapshot transfer and local reconciliation must not block ordinary navigation or require employee-managed synchronization.
- Supabase authentication/session infrastructure is distinct from feature business data. Verify the live project and schema before any database action.
- Cloudflare distribution/runtime and GitHub source/CI are separate from Supabase persistence. Do not infer a Production deployment from a successful Preview or CI run.

## Latest verified environment state

- The previously recorded Cloudflare Pages Preview https://129227fd.retailos-home-eah.pages.dev belongs to the earlier c7b05b9 commit; no new Preview/deployment claim is made for PR #375.
- Supabase Preview check succeeded against DEV project `vaqljqzriyhcdudpfupk`.
- The DEV reset migration is recorded as `20261217052549`; the associated legacy schema objects and retained Realtime messages were verified absent.
- The separate Production Supabase project was not modified. Its last observed status was `INACTIVE`.
- The Cloudflare URL above is a Preview URL, not a Production promotion.

## Current feature handoff — Hamper Kit rebuild

- HMP-VS-00 landing/workspace is **closed for its defined scope**. PR #377, #378 and #379 are merged; final main commit is `efc4058eccb909e7d14da81422db65f526c292b7`.
- Exact post-merge CI #4201 / run `50023878977` passed. Its preflight included the dedicated HMP-VS-00 workspace/Shell dock/experience-boundary contract; TypeScript/production builds, Cloudflare Auth/Data Worker tests, responsive/runtime Playwright suite (6 tests) and Data Platform IndexedDB/recovery suite (10 tests) also passed.
- Owner visual acceptance is recorded. Physical iOS/Android, Tablet, screen-reader and full WCAG acceptance remain RD-06/platform follow-up; do not infer these from CI.
- Canonical Hamper context: `docs/seasonal/hamper/README.md`; current delivery status: `IMPLEMENTATION_STATUS.md`; next delivery order: `ROADMAP.md`; VS-00 contract: `view-specs/VS-00-HAMPER-KIT-WORKSPACE.md`.
- Owner-confirmed model remains three peer Spotlights (ready-made supplied kits, display pick, customer order); Picked List contains committed Display and Customer records only. VS-00 does not implement any of these workflows or data stores.
- Next workstream: **HMP-VS-01A — Display non-monetary discovery/composition foundation**. Start with a source/consumer audit of Seasonal normalized product identity/provenance/freshness/LKG and Shared Cache lifecycle, then author the slice ED + PCR-01 specification before code.
- RD-04 boundaries remain: no price-dependent totals/commit without validated applied-price/promotion/rounding; no Customer PII persistence without field/privacy/retention approval; no Supabase writes without trusted site scope and server-side feature authorization. Ready-made feed remains deferred to VS-03.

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

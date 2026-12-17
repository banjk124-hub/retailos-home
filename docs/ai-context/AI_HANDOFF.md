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

- The previously recorded Cloudflare Pages Preview https://129227fd.retailos-home-eah.pages.dev belongs to the earlier c7b05b9 commit; no new Preview/deployment claim is made for PR #375.
- Supabase Preview check succeeded against DEV project `vaqljqzriyhcdudpfupk`.
- The DEV reset migration is recorded as `20261217052549`; the associated legacy schema objects and retained Realtime messages were verified absent.
- The separate Production Supabase project was not modified. Its last observed status was `INACTIVE`.
- The Cloudflare URL above is a Preview URL, not a Production promotion.

## Current feature handoff — Hamper Kit rebuild

- Current main contains only the static Hamper Kit entry Spotlight from PR #375; no inner workflow or feature data implementation exists.
- The former Hamper source and DEV business schema were retired by PR #371. Do not restore the old Draft Library, old stores, old RPCs or historical migrations as a target.
- Canonical Hamper context: docs/seasonal/hamper/README.md; business rules: BUSINESS_MODEL.md; ED: docs/experience-design/features/hamper-kit/FEATURE-EXPERIENCE.md; PCR-01 data architecture: PCR01_DATA_ARCHITECTURE.md; roadmap/status: ROADMAP.md / IMPLEMENTATION_STATUS.md.
- Owner-confirmed model: three peer Spotlights (ready-made supplied kits, display pick, customer order); picked list below contains committed Display and Customer records only. Each capability has a separate cache; picked-list replica is separate.
- No user-managed Draft entity. Before confirmation, retain transient local Working State; after authoritative commit, cache and propagate the real committed Hamper.
- Active documentation PR: #376 — https://github.com/banjk124-hub/retailos-home/pull/376. Branch docs/hamper-rebuild-architecture-roadmap; base main d5851db6043f1f8f7528fda0532413ecf3bbf945. Always query the live PR head and exact-head CI before merge; do not rely on a cached SHA in this handoff.
- HMP-RD-04 decision authority: `docs/seasonal/hamper/HMP-RD-04-ARCHITECTURE-GATE.md`. Architecture is closed for VS-00 and safe non-monetary Display discovery. Price-dependent commit, Customer PII persistence and Supabase writes remain blocked pending explicit source/business/security decisions. Ready-made feed is deferred to VS-03; committed edit/archive management is deferred. No runtime implementation, schema, migration, Realtime or Production action was included in the architecture documentation PR.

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

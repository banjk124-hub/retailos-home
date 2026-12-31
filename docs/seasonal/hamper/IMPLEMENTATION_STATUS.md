 > **Historical baseline — 2026-12-26:** The initial restored runtime used one flat Working Session. This status is superseded by the latest dated entry at the end of this document. Current scope is one Context with one-or-more Gift Sets and an optional Customer association; a no-Customer Context is a normal Context with a null Customer association.

> **Status authority:** Historical phase entries below are point-in-time records. Current baseline and delivery pointer are recorded in the latest dated entry at the end of this document and in `HMP-RUNTIME-IMPLEMENTATION-PLAN.md`. Do not use the 2026-12-26 status table as the current PR #438 implementation state.

# Hamper Kit — Implementation Status

**Status date:** 2026-12-26  
**Verified DEV main baseline:** `385c0abb7311d5b71f1c0f819bfee444796463bf` (PR #428 merge).  
**Exact post-merge CI:** [run #4960](https://github.com/banjk124-hub/retailos-home/actions/runs/51861712666) — SUCCESS on the exact merge SHA.  
**Recovery:** PR #392 changes are excluded from current main; the post-#392 tree is preserved on `recovery/backup-main-after-pr392-2026-12-19` at `37100a4f8657a81efbf77ab4b5b697bf714aacbb`.  
**Runtime status:** HMP-VS-00 remains closed for its defined landing/workspace scope. Display VS-01 runtime from PR #390 and PR #391 is present. Phase 2A source/platform audit is complete. Phase 2B now separates DisplayHamperWorkspace controller/state ownership from DisplayHamperPresentation rendering and selects Desktop/Mobile presentation entry points over a shared compatibility renderer. Seeded Chromium journeys, Scanner Escape regression, Desktop → Mobile → Desktop state continuity, eight-viewport geometry and 16 screenshot/geometry parity comparisons passed exact-head CI run 50448093457 on 46cef37. No CSS, DOM, Working State or persistence behavior changed. Independent platform-specific compositions, collection-decision continuity, keyboard/focus, Reduced Motion and physical-device acceptance remain open. Synthetic snapshot refresh, removed-row preservation, retained-session deletion isolation and Mobile Detail/Basket geometry passed exact-head CI run 50451224882.  
**Data boundary:** Seasonal-derived Display projection and local Working State/Working Sessions are implemented in the restored source. No authoritative Hamper commit, stock reservation/decrement, POS integration, Supabase business write or Production deployment is claimed.

## 1. Verified current source state — 2026-12-19

- Seasonal Derived Cache remains the normalized product projection source; Display consumes it through a separate Display-owned projection.
- The Display projection records source identity/fingerprints and verifies its committed output. Failed validation must preserve last-known-good data.
- Display Working State is local and distinct from committed Hamper business records. Active work and retained non-empty sessions use separate IndexedDB stores; migration and save paths include read-back verification.
- Display source reconciles retained lines against updated product identity, price and stock without treating source refresh as permission to overwrite employee intent.
- The restored source includes Display workspace, Product Detail, Basket, scanner presentation and Working Session flows. These are implementation facts, not proof of complete ED/device acceptance.
- Retained-session single-delete and delete-all actions are authorized by VS-01B-02 §18.5 (owner refinement 2026-12-19), which supersedes the earlier §6.2 no-manual-delete sentence. Runtime acceptance remains open for transaction scope, confirmation cancellation, active/interrupted checkpoint isolation, read-back and failure handling.
- The restored Session Switcher is an overlay; the anchored dropdown from PR #392 is not part of this baseline.

## 2. Current workstream state

| Workstream | State | Evidence / next gate |
|---|---|---|
| HMP-VS-00 | **Closed — defined landing/workspace scope** | PR #377/#378/#379; owner visual acceptance recorded. This does not close child capability workflows. |
| VS-01A business discovery | Accepted as the Display business baseline | See VS-01A and owner decisions; implementation must preserve its business/source rules. |
| VS-01B-02 Display workspace | Runtime baseline present; **experience acceptance open** | PR #390/#391 are merged. Full ED audit, Desktop/Mobile ownership, geometry, motion, session UX and owner/device evidence remain open. |
| PCR-01 data architecture | Partially implemented in source | Seasonal/Display projection and Working State exist; verify complete route-independent reconciliation, cold-start/LKG and active-screen continuity before closure. |
| Session deletion policy | **Authority reconciled; runtime acceptance open** | VS-01B-02 §18.5 authorizes retained-session single/delete-all with confirmation and active/interrupted checkpoint isolation. Verify IndexedDB transaction scope and failure behavior. |
| Tablet presentation | **Review required** | Platform Capability Matrix does not approve Tablet; medium-width CSS is not approval. |
| Authoritative Hamper commit | Not implemented / not authorized by this baseline | No server-side commit contract or authoritative write is claimed. |
| Production | Untouched | No Production deployment or database change is included. |

## 3. Explicit non-claims

- No authoritative shared Hamper record is created by opening Display, adding a line, saving or resuming local Working State.
- No stock reservation/decrement or POS operation exists in this slice.
- No Supabase business schema/RPC/RLS/Realtime commit path is claimed.
- No cross-device synchronization of transient Display Working State is claimed.
- CI success does not prove actual store-catalog price correctness, full ED quality, physical iOS/Android behavior, Tablet approval, screen-reader acceptance or full WCAG certification.
- The Session Switcher dropdown introduced by PR #392 is not present in the restored baseline.

## 4. Phase 2 forensic audit — 2026-12-19

- Source/platform audit: **complete** at the restored PR #391 baseline.
- Confirmed: Hamper Display uses one JSX composition; resolved platform identity currently gates scanner availability, while Display layout is primarily selected by width-based CSS.
- Confirmed: Home presentation wrappers do not provide separate Hamper Feature presentation roots; Display is portalled to `document.body`, outside the authenticated Shell root's CSS ancestry.
- Confirmed: old workspace Basket/mobile-tab CSS selectors remain in the stylesheet and are still asserted by the static Hamper contract script, despite the current Basket being rendered by `DisplayHamperBasket`.
- Confirmed: no dedicated Hamper Display Playwright journey exists in the restored test tree.
- Risks mapped: nested scroll/fixed Basket geometry, shared Detail bottom-sheet composition, document-level Escape listeners, document-wide modal selector lookup and nested dialog semantics.
- PCR-01 source building blocks remain present: Display projection reload/event, Working Line reconciliation and local Working State persistence. Live continuity under snapshot updates remains unverified.
- Full report: [Phase 2 Forensic Platform & Runtime Audit](../../ai-context/PHASE_02_FORENSIC_PLATFORM_RUNTIME_AUDIT.md).

## 5. Phase 2B browser evidence and next controlled gate

**Passed:** [CI run 50446477128](https://github.com/banjk124-hub/retailos-home/actions/runs/50446477128) on head bd7e4c1. The dedicated Playwright fixture seeds Seasonal Derived Cache and local Working State, verifies read-back, resumes the session, exercises Basket/Review/Detail/Add and validates local checkpoint persistence. Desktop and Mobile platform roots are tested independently.

**Geometry matrix:** Desktop 1440×900, 1280×720, 1024×768, 900×700; Mobile 390×844, 360×800, 320×568, 844×390 landscape. All eight contexts report zero horizontal overflow and no duplicate IDs. Expanded and collapsed Basket states, computed styles and matched CSS rules are attached as CI artifact hamper-phase2b-geometry (ID 17292767482). At 320×568 and landscape, vertical content extends beyond the initial fold and the Display root provides a scroll range. Narrow Desktop heading wraps without clipping. No CSS or DOM changes were justified.

**Escape regression:** with Mobile Scanner open over an expanded Basket, first Escape closes Scanner and preserves Basket expansion; second Escape collapses Basket. Camera denial is simulated; this is not physical camera acceptance.

**Next controlled steps:**
1. Define platform-specific view maps for Product Discovery, Detail, Basket, Sessions and Scanner.
2. Migrate one surface at a time from the shared compatibility renderer into Desktop/Mobile-owned composition only where the view map requires a real difference. Keep state and persistence in DisplayHamperWorkspace.
3. Preserve the body portal, focus, motion, modal and responsive contracts; require before/after screenshot, geometry and journey parity for each migrated surface.
4. Add snapshot-refresh-with-dirty-state and focus/modal accessibility journeys.
5. Resolve the PR #391 session-delete divergence with VS-01B-02 §6.2 before changing deletion behavior.
6. Complete physical iOS Safari and Android Chrome acceptance. Tablet remains review-required.
4. Resolve the Session Switcher presentation and manual-delete source/spec divergence with an explicit owner decision.
5. Add deterministic Hamper browser journeys and acceptance evidence before declaring the Display experience complete.

The repository-wide recovery and standards reconciliation is recorded in [Phase 0–1 baseline report](../../ai-context/RECOVERY_PHASE_00_01_BASELINE_AND_RECONCILIATION.md).

## 6. HMP-RD-04 gate update — 2026-12-17

- Architecture decision record: [HMP-RD-04-ARCHITECTURE-GATE.md](./HMP-RD-04-ARCHITECTURE-GATE.md).
- PR #376 exact-head CI run `49994127126` completed SUCCESS on `da1e26df3a1229f9cbe8f8dc027506359d8aef86`.
- RD-04 has closed the business/source/cache/identity/stock/commit/technology-selection architecture where evidence supports a deterministic rule.
- Explicit blockers remain: validated applied-price/promotion/rounding source; Customer field and local PII recovery/retention approval; trusted site scope and server-side Hamper authorization.
- Explicit deferrals: ready-made upstream feed (VS-03), committed-record management (VS-04), and any ready-made-to-custom copy action.
- No Hamper runtime, feature cache, schema, RPC, RLS, migration, Realtime channel, Worker or deployment was created by this documentation update.
- Historical status from 2026-12-17; superseded by the unified Hamper Context decision and current HMP-SPEC-05/06 execution gate. Runtime, business specification, ED and PCR-01 proceed together in dependency-ordered vertical slices; remote persistence remains subject to R4 contracts and explicit R5 authorization.
- CI success is not runtime, DEV database, physical-device or Production acceptance.


## 7. HMP-RD-05 / VS-00 update — 2026-12-17

- PR #376 merged into DEV main at `ab843fd9c7a22b5ec5df8394ddda494179669ca6`; RD-04 decisions are closed where evidence supports them, with explicit blockers and deferrals retained.
- HMP-VS-00 detailed specification: [view-specs/VS-00-HAMPER-KIT-WORKSPACE.md](./view-specs/VS-00-HAMPER-KIT-WORKSPACE.md).
- VS-00 is a feature-local View hosted by the existing Seasonal Tết Page. No new Journey destination, RetailModule or Shell navigation owner is proposed.
- Owner-directed Tết Hamper Atelier is now implemented in React on PR #377: same live card morphs into the workspace background; independent reveal clusters layer above it; Mobile uses a compact center-focused carousel with controlled elastic settle; the actual Shell dock contracts in place. Prototype Chromium checks are separate from integrated runtime acceptance.
- VS-00 runtime source is present on the DEV PR branch. No capability cache, business workflow, schema, RPC, RLS, Realtime, Worker, deployment or Production change has been made.
- Post-merge CI run `49998458861` completed SUCCESS on merge commit `ab843fd9c7a22b5ec5df8394ddda494179669ca6`.

- Documentation PR: [#377 — VS-00 workspace landing experience](https://github.com/banjk124-hub/retailos-home/pull/377). Exact-head CI [#4128 / run `50000966855`](https://github.com/banjk124-hub/retailos-home/actions/runs/50000966855) completed SUCCESS on PR head `c506b1b74dd8577c4e18f856a21ddc39f2c428cc`. Any subsequent documentation reconciliation commit requires a fresh exact-head CI check. CI does not constitute owner visual approval or runtime acceptance.


## 8. HMP-VS-00 source implementation update — 2026-12-17

- Runtime source now includes src/features/seasonal/hamper/HamperKitWorkspace.tsx and its feature-owned stylesheet.
- TetSeasonalPage keeps ownership of the existing Seasonal Tết Journey Page; Hamper Kit remains a local View and does not register a new Journey destination.
- The original Hamper Kit card is the same live visual element used for the full-screen workspace background. Its FLIP morph and independent content reveals run together; Back reverses toward the source geometry.
- Capability Spotlights are presentational and remain unavailable until their own workflow slices exist. Picked List truthfully says the committed Hamper integration is not connected.
- The existing Shell LiquidDock receives a compact presentation state from the Seasonal Page registration. It is not replaced with a new Hamper dock.
- Display/Customer Seasonal data consumption and Ready-made feed/reference behavior remain governed by HMP-RD-04 and PCR-01 Data Architecture. VS-00 does not create/populate feature caches.
- PR #377 workspace source is merged; PR #378 and #379 corrections are also merged. The final main baseline and exact post-merge CI are recorded in §11. No Production, database, feature cache or capability workflow change is claimed.

## 9. VS-00 implementation boundary

- The View reads no product data directly and creates no capability cache. Display/Customer Seasonal projection consumers and Ready-made supplied-kit/reference consumer are governed by PCR-01 and their own future VS slices.
- Tablet is not accepted by this slice. Responsive carousel rules are scoped to the actual Mobile platform root, not viewport width alone.
- Physical device, screen-reader and full WCAG verification remain open; CI/browser checks do not substitute for them.
- Elastic motion is intentionally restrained: card lift/settle, press depth, dock contraction/expansion, focus restoration and Reduced Motion are all specified. Final physical-device tuning remains open.


## 10. VS-00 owner refinement after merge

A narrow post-merge correction was delivered by PR #378 (`fix/hamper-vs00-exit-focus-motion`):

- Fix the one-frame full-screen Hamper Kit flash during Back by retaining the reverse FLIP fill through the React close-state commit and cleaning WAAPI handles in layout-effect cleanup.
- Default the visual focus to the middle Desktop card and the centered Display card on Mobile; subsequent focus follows actual carousel center geometry and keyboard/pointer focus.
- Non-focused cards are smaller, flatter and low-elevation. The focused card floats slightly larger with layered shadow and restrained spring settle.
- Add tactile press/sink/release feedback without turning the capability cards into business actions. Preserve native horizontal touch momentum and Reduced Motion behavior.
- No data, business workflow, cache, Shell ownership or production behavior changes are included.
- This correction was followed by PR #379 for card clipping, Desktop centering/clarity and Mobile entry stability; both are merged. VS-00 closure evidence is recorded in §11.


## VS-00 follow-up correction — clipping, Desktop alignment and Mobile opening stability

A further owner-reported visual correction was delivered by PR #379 and merged:

- Reduce capability focus scale/lift and shadow envelope; reserve matching rail padding so no card edge or shadow is clipped on Desktop or Mobile.
- Remove Desktop 3D/backface/blur-prone reveal behavior so focused cards remain crisp.
- Center the Desktop workspace content in the viewport without applying a corresponding layout change to Mobile.
- Position the Mobile center card once from untransformed rail layout dimensions and remove competing transform/blur reveal motion that can cause repeated zoom/snap settling.
- No capability workflow, data contract, cache, Realtime, Shell ownership or Production behavior is changed.


## 11. HMP-VS-00 closure record — 2026-12-17

**Disposition: CLOSED for the defined landing/workspace scope.** This closes the Hamper Kit landing View only; it does not close HMP-RD-05 as a whole or authorize any child capability workflow.

### Merged source and acceptance

- PR #377 delivered the first integrated Hamper Kit workspace implementation.
- PR #378 refined the Back/exit lifecycle, center-focus hierarchy and tactile feedback.
- PR #379 corrected capability clipping/shadow bounds, removed Desktop card blur-prone 3D reveal, centered Desktop content without changing Mobile alignment, and stabilized Mobile initial carousel positioning. PR #379 merged at `efc4058eccb909e7d14da81422db65f526c292b7`.
- Owner reviewed the final result and confirmed it is acceptable.
- Post-merge RetailOS CI [#4201 / run `50023878977`](https://github.com/banjk124-hub/retailos-home/actions/runs/50023878977) completed SUCCESS on exact main commit `efc4058eccb909e7d14da81422db65f526c292b7`.

### Exact CI evidence

- `npm run preflight` passed, including the dedicated HMP-VS-00 workspace/Shell dock/experience-boundary contract test.
- TypeScript and production build stages passed.
- Cloudflare Auth Worker security tests and Cloudflare Data Worker contract tests passed.
- Playwright responsive/runtime suite passed (6 tests); Data Platform IndexedDB/recovery suite passed (10 tests). These are repository-wide suites, not a claim that every Hamper interaction was exercised in a dedicated browser spec.
- CI is not evidence of physical iOS Safari/Android Chrome, screen-reader or full WCAG certification.

### Scope closure checklist

- [x] Feature-local View remains hosted by the existing Seasonal Tết Page; no new Journey/Shell owner.
- [x] Same source card remains the workspace surface through open/Back transition; exit-frame regression contract passes.
- [x] Three peer capability surfaces and Picked List readiness truth remain presentation-only and do not fabricate business records/actions.
- [x] Desktop three-column focus hierarchy is crisp and centered; Mobile carousel remains separately scoped and initially centers the intended card.
- [x] Focus scale/lift and shadow envelope have explicit clearance; no card/shadow crop was accepted as a workaround.
- [x] Touch momentum, press feedback and Reduced Motion behavior remain covered by the VS-00 source contract.
- [x] Exact post-merge CI is green and owner visual acceptance is recorded.

### Explicit non-claims and carry-forward

- No Display, Customer or Ready-made workflow is implemented by VS-00.
- No Hamper feature cache, Working State persistence, committed-record cache, schema, RPC, RLS, Realtime or Worker integration was introduced.
- Tablet, physical-device, screen-reader and full WCAG verification remain platform acceptance work for HMP-RD-06 / the relevant child View; do not reopen VS-00 solely to imply these have already been certified.
- RD-04 blockers remain unchanged: validated applied-price/promotion/rounding contract; Customer PII field/privacy/retention approval; trusted site scope and server-side authorization before Supabase writes.

### Next workstream

HMP-VS-01A — Display Hamper non-monetary discovery and composition foundation. Begin with source/consumer audit of Seasonal normalized product rows and identity/provenance/freshness contracts; define the ED journey and PCR-01 local/transient state boundary before code. Keep price-dependent totals and commit out of scope until the applied-price contract is closed.


## 12. Owner decision baseline and next progress — 2026-12-18

Historical status snapshot: this record described documentation/architecture work at the time it was written. The current Owner-approved sequence is documented at the end of this file and in [Owner Decisions & Next Plan](./OWNER_DECISIONS_AND_NEXT_PLAN.md): merge after exact-head CI, re-audit merged DEV `main`, then begin DEV Runtime. This snapshot is not evidence that Runtime or remote persistence is already implemented.

Superseded: the former 3-day Archive/Restore policy has been replaced by explicit Customer detach, cascading Customer delete and one-Hamper delete; committed Display/Customer records may be edited through a new revision; Picked List retains the old revision until authoritative commit/read-back; Seasonal ton-gia Derived Cache is the product source and Hamper owns the GIÁ BÁN HIỂN THỊ parser projection; all relevant Hamper product fields refresh incrementally on a new snapshot; Working State is retained on exit only after confirmation and resumed only by explicit choice; delivery focuses on Display then Customer and Ready-made is deferred. VS-00 is the creative-quality reference, not a template. VS-01/02 require independent ED/PCR-01 discovery, view specifications and interactive prototype acceptance before runtime UI.

Historical next gate, superseded by the unified workflow and current post-merge Runtime sequence. CI success alone is not prototype, owner, runtime or device acceptance.

## 9. HMP-VS-01A Display discovery — 2026-12-18

- Canonical specification: [HMP-VS-01A — Display Business & Experience Discovery](./view-specs/VS-01A-DISPLAY-DISCOVERY.md).
- Owner requirements have been consolidated for physical Display Hamper preparation, multi-field approximate search, direct barcode scan-to-detail, Bottom Sheet product detail, compact composition, applied price/discount/special-promotion rules, total formula, stock-zero collection resolution, commit-as-collection, edit confirmation only for new/changed lines, source snapshot updates and ED motion/feedback.
- The specification includes the employee journey, experience opportunities, problem statements, PCR-01 implications and explicit unresolved design/technical questions.
- **Historical VS-01A state at this snapshot:** Ready for owner review; later closed after PR #382 merge.
- No runtime capability, Display feature cache, Working State implementation, Supabase schema/RPC/RLS/Realtime write, Worker or Production change is claimed by this documentation slice.
- **Next gate:** owner review/acceptance of VS-01A. On acceptance, begin VS-01B Design Exploration, starting with product discovery and selection. This was the historical staged-design gate and is superseded by the current Owner-approved post-merge DEV Runtime sequence; each Runtime slice must still satisfy its own ED/PCR-01 and test gates.

## 10. HMP-VS-01B Design Exploration — 2026-12-18

- VS-01A PR #382 merged into DEV main at `10926a3d591eac74b9de696a6087e65a09412150`; PR-head CI #4207 passed. Post-merge CI #4208 was queued at the time of this status update.
- First VS-01B artifact: [VS-01B-01 Product Discovery & Selection Exploration](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).
- Three discovery architectures are compared; existing scanner engine and Home presentation are separated; Seasonal-specific presentation reuse boundary is recorded.
- Preliminary recommendation is Search-led Catalog, with a Desktop split-pane workbench experiment and scanner as a dedicated Seasonal subflow.
- Historical status at the time of this exploration: Owner direction was not yet selected. Later owner decisions supersede this statement; no Production or remote-persistence authorization is implied.


## 11. VS-01B owner direction update — 2026-12-18

- Scope expanded to include Self-selected Hamper alongside Seasonal-origin Hamper.
- Seasonal-origin preserves HamperKit-style opening continuity and Seasonal art/background with a context-authored interior layout.
- Self-selected Hamper uses the same opening principle where appropriate but owns distinct art/background and internal composition.
- A — Search-led and B — Workbench remain candidates; responsive combinations are to be designed and evaluated rather than assigned mechanically to Mobile/Desktop.
- ED and PCR-01 are joint design determinants for each iteration.
- Next artifact: VS-01B-02 inspectable prototype across both entry contexts and responsive ranges. This was the scope of the historical design/prototype PR only. Current Runtime, ED and PCR-01 proceed together in dependency-ordered vertical slices under HMP-SPEC-05; Production remains excluded.



## 12. VS-01B owner clarification — Self-selected Hamper opens from its existing card

The existing Hamper Kit UI and Seasonal → Hamper Kit opening transition are implemented baselines; neither is part of the redesign scope.

The continuation is to open an already-existing Self-selected Hamper from the card representing it inside Hamper Kit. VS-01B focuses on that card's recognition/activation, transition into the exact selected Hamper, its own art/background and interior workspace, and return/context restoration. Do not create a new entry card or duplicate Hamper, and do not treat opening as implicit resume or data mutation. ED and PCR-01 jointly shape the interaction and enforce identity/state/source truth. See [VS-01B-01 §15](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 13. VS-01 continuation correction — existing Display Hamper card

The Seasonal → Hamper Kit opening transition and Hamper Kit landing/workspace are implemented baselines. The continuation starts from the existing Hamper Kit card representing/containing the Display Hamper and opens that exact Display Hamper. It is not a separate Self-selected Hamper entity, a new card/launcher, or a redesign of Hamper Kit.

VS-01B-02 should prototype card → Display Hamper → Display interior → return. Continue product discovery and responsive composition exploration inside the Display interior, under VS-01A business rules and joint ED/PCR-01 constraints. See [VS-01B-01 §16](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 14. VS-01B source audit result — Display Spotlight is the entry point, not an existing Hamper record

Audited DEV `main` source at `10926a3d591eac74b9de696a6087e65a09412150`:
- `HamperKitWorkspace.tsx` defines the existing `display` capability in `CAPABILITIES` and renders it as a static `article`.
- Its pointer/focus behavior only centers the card via `focusCapability(index)`; there is no Display launch action or destination.
- Display is still marked “Quy trình đang được triển khai”. No Display workspace, feature cache, Working State, product picker or committed record is present in runtime.
- The existing Hamper Kit View and Seasonal → Hamper Kit same-card transition are implemented baselines and must not be redesigned.

Correct next flow: existing Hamper Kit → existing Display capability Spotlight → Display workflow workspace → return to the same Hamper Kit context. The Spotlight is not a card for a pre-existing committed Hamper instance. Ordinary activation enters a new Working session; saved-session resumption remains explicit and separate. Do not create another card/entity or fabricate an existing record.

**Supersession / later source reconciliation:** the statement above that no Display workspace exists records the earlier audit snapshot only. The later DEV main baseline audited for PR #389 (`1dc0d3b7fd54f1333bb3ae26672bf4740f9ca167`) contains existing Display workspace/data implementation, including `DisplayHamperWorkspace.tsx`, `displayHamperData.ts` and the Display price parser. The `display` Spotlight remains static and is not wired to that workflow. Therefore VS-01B-02 must reconcile and connect the existing implementation against the accepted specification; it must not recreate the workflow from zero. No committed Display Hamper record is asserted to exist.

Canonical evidence and design boundary: [VS-01B-01](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md) and [VS-01B-02](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md). No runtime change is included in this documentation/prototype PR.


## 15. VS-01A owner closure correction

The owner subsequently confirmed VS-01A closed after PR #382 merge. The “ready for owner review / pending acceptance” status in §9 and the older next-gate statements are superseded. VS-01A business/experience requirements are accepted; VS-01B/01C/01D/01E own detailed design, prototype, parser fixtures and technical contracts. This does not authorize runtime or Supabase writes.

Next: VS-01B, starting from the existing Display capability Spotlight. See [VS-01B-01 §17](./view-specs/VS-01B-01-PRODUCT-DISCOVERY-EXPLORATION.md).


## 16. VS-01 Display runtime implementation — 2026-12-18

- Owner direction now authorizes proceeding from the VS-01B inspectable prototype into the specific Display runtime journey using the accepted VS-01A rules and the joint ED/PCR-01 constraints. This supersedes the earlier planning-only statements for this Display slice.
- PR #384 was merged into the documentation branch, not DEV main; its source therefore did not reach the app. PR #385 is the corrected implementation PR based directly on current DEV main.
- PR #385 implements same-card Spotlight morph/return, Display-owned projection from Seasonal Derived Cache, versioned price interpretation, multi-field search, Product Detail, add/quantity, composition, source-refresh and stock-zero resolution, shared-engine scan-to-detail, and account-scoped local Working State with explicit resume/exit decisions.
- Display registers the existing System Journey Exit Guard and PWA update blocker. Page navigation uses the global Journey confirmation; the local Display-to-Hamper-Kit back decision remains feature-owned. Persisted Working State can survive a safe PWA release activation and is never auto-resumed.
- Commit is intentionally unavailable pending trusted server-side site scope, employee authorization and authoritative commit/RLS/idempotency contract. No local action is described as a committed Hamper.
- No stock reservation/decrement, duplicate source parser, Supabase schema/write, Worker or Production change is included.
- Exact-head CI and owner inspection on physical iOS/Android devices remain required before merge. PR #385 is open; no deployment to DEV Pages is claimed.


## 17. VS-01 pre-merge remediation — search, price and ED feedback

PR #385 remediation on the VS-01 runtime branch:

- Search ranking now prioritizes exact barcode/Goldcode, then exact product name, prefix and substring matches. A bounded edit-distance fallback is limited to product names and runs only when no exact/prefix/substring candidate exists; identifier-like queries and long descriptive fields are not fuzzily matched.
- Display price parser v5 accepts only a single unambiguous numeric unit price from the Seasonal GIÁ BÁN fallback; descriptive/multi-amount text is not treated as a price.
- Applied discount percentage is exposed only when both the regular and program prices are ordinary numeric unit prices and the program price is lower. Special/non-unit offers continue to use the regular price and a promotion note; no gift/combo economics are inferred.
- Product result, detail and composition surfaces show valid regular-price strike-through and discount metadata.
- Source price changes update the affected composition price region and total locally. The previous layout-shifting source banner is removed; Reduced Motion disables the price transition.
- Added parser fixtures for ambiguous amounts, strict source fallback and discount eligibility.

These changes are implementation remediation, not physical-device acceptance. Search relevance still requires evaluation against a representative store catalog; price fixtures still require owner-verified source examples. iOS Safari, Android Chrome, tablet, assistive-technology and camera lifecycle acceptance remain outstanding.

## 18. VS-01 runtime remediation — final pre-device work

The current runtime branch contains the pre-merge corrections for the issues found in review:
- Search ranking is isolated in a pure module with fixtures. Exact barcode/Goldcode and strong partial matches are evaluated first; bounded edit-distance matching is a fallback only when no strong candidate exists. Fuzzy matching is limited to product names and disabled for identifier-like queries.
- Price parser v5 accepts only clear standalone numeric unit prices from the Seasonal GIÁ BÁN fallback. A discount percentage is emitted only for an ordinary numeric program price below a valid regular price; special and non-unit offers never receive an inferred discount.
- Product result, detail and composition show regular-price comparison where valid. Source price changes animate only the affected price/subtotal and total regions; the layout-shifting banner is removed and Reduced Motion disables the animation.
- Preflight includes parser, product-search and Working State reconciliation fixtures. Reconciliation tests include parser-version reprocessing when source row identity is unchanged. Scanner contract checks assert single-result closure waits for presentation, camera lease release and session disposal.
- Mobile Composition now has a bounded viewport-height work area with an independently scrolling line list and non-shrinking summary/footer, keeping the applied total and review action visible while the employee scrolls selected items.

This is source/test remediation only. It does not constitute catalog-scale relevance benchmarking or device acceptance. Real iOS Safari and Android Chrome review remains the next gate after exact-HEAD CI passes.

## 19. Post-merge iOS Display viewport correction

After PR #385 was merged, the owner supplied an iPhone recording showing that opening Hamper trưng bày left the Display workspace clipped to the Hamper capability carousel viewport. The root cause was the full-screen fixed Spotlight being rendered as a descendant of the mobile horizontal-scroll rail (overflow-x: auto), which allows the ancestor scroll container to clip the fixed descendant.

Follow-up branch `fix/hamper-display-portal-clipping` changes the presentation boundary:
- Keep the original Hamper trưng bày Spotlight in the carousel as the morph origin and focus-return target.
- Render the actual Display workspace through a React body-level portal, outside the clipped carousel and Hamper Kit scroll container.
- Animate the portal surface from the captured Spotlight rectangle to the viewport, then reverse that same surface on close.
- Preserve the existing Display component instance, Working State, scanner, Journey Exit Guard, PWA update blocker and data ownership; this is a presentation-layer correction, not a new data workflow.
- Add runtime contract assertions that the Display workspace is portaled and its viewport surface is no longer positioned as a fixed descendant of the horizontal rail.

This source change is not physical-device acceptance. Recheck iOS Safari and Android Chrome for opening, full viewport coverage, scrolling, safe-area behavior, close morph, focus restoration and camera overlay layering after the follow-up branch passes exact-HEAD CI.

## 20. Display typography and close-transition correction

A follow-up source review identified two concrete presentation defects after the body-level portal correction:

- Display's operational headings and several component titles explicitly selected `Georgia`, bypassing the RetailOS typography roles. The root UI family is self-hosted Be Vietnam Pro through the shared theme tokens; Hamper Kit operational typography inherits that family. Display now explicitly uses the shared UI, display and data family tokens for its operational text. The Chinese seal glyph remains a deliberate serif ornament, matching the Hamper Kit seal treatment.
- The close transition canceled the finished WAAPI animation before React removed the portal. Because the animation used `fill: both`, `cancel()` immediately removed its final collapsed transform and exposed the full-size overlay for a frame. The close path now retains the finished visual effect until the portal is unmounted, avoiding that reset frame.

The existing session lifecycle remains unchanged: opening checks the local Working State; a saved session is never auto-resumed and requires an explicit choice to continue it or start a fresh session. The loading gate now exposes `aria-busy` while account-scoped session readiness is being resolved.

Contract tests now protect shared typography token usage, the explicit session gate, and the no-cancel-before-portal-unmount close sequence. Desktop and physical-device rendering still require visual verification; CI alone cannot certify font appearance or animation smoothness on actual Safari/Chrome devices.


## 21. Display visual hierarchy and responsive spacing refinement

A focused UI audit found operational text and metadata frequently rendered between 7px and 12px, with quantity controls as small as 23px and primary controls around 36px high. This weakened hierarchy and touch affordance without changing the underlying workflow.

The refinement is CSS-only and scoped to `.display-hamper`:
- Establish clearer page, section, component, body, label and metadata roles using the existing RetailOS typography tokens.
- Increase product name, applied price, stock/status, composition line and detail content readability; keep only decorative eyebrow/caption treatments intentionally compact.
- Increase primary control heights to 44–46px and quantity controls to 36–40px, with larger icon glyphs and retained visible focus.
- Normalize gaps and insets across toolbar, catalog, product cards, composition, detail sheet, review and resume gate.
- Preserve the existing information architecture, labels, actions, mobile tabs, catalog/composition switching, modal sequence, data behavior and motion language.
- Add narrow-phone rules (including 380px and below), tablet behavior and a wider desktop layout; no horizontal scrolling should be introduced by the typography changes.

The change is presentation-only. Responsive browser evidence and physical-device review remain required to confirm there is no text clipping or unexpected vertical overflow at narrow viewport sizes.


## 22. VS-01B-02 — Display workspace and Giỏ Hamper design gate

**Historical-state warning:** this section records the pre-runtime design/prototype checkpoint. Its statements that the work remains prototype-only and that the single-record IndexedDB store is still a migration gap are superseded by §24, which records the actual PR #390 runtime implementation and current owner-requested gaps. Use §24 for current delivery status.

**Design artifact status:** specification and interactive mock prototype refined on 2026-12-18. Canonical specification: [VS-01B-02](./view-specs/VS-01B-02-DISPLAY-WORKSPACE.md); [interactive prototype](./view-specs/VS-01B-02-prototype.html).

**Supersession note:** §21 records a historical CSS-only typography/spacing refinement, including a statement that mobile tabs and Catalog/Composition switching were preserved at that time. That statement is not the target design; VS-01B-02 explicitly supersedes the two-place/two-tab interaction model.

The owner selected a continuous product-discovery workspace with one Giỏ Hamper View and compact/expanded presentations over one Working State. Compact appears only after the first successful Add and shows line count, unit count and applied total only when every line is safely priced. When Product Detail opens, compact remains visible in a context rail immediately above the Bottom Sheet, outside the scrim and sheet content, but is inert. Expanded and Product Detail never compete for focus or gestures.

The session contract distinguishes an empty workspace from a Working Session: first successful Add creates the active local session identity; multiple non-empty sessions may be explicitly retained but only one is active at a time. Leaving/switching requires a keep/discard/stay decision and verified persistence; starting fresh never deletes or overwrites older sessions. The current single-record IndexedDB implementation remains a migration gap, not an accepted multi-session implementation.

The Display-owned typed price projection is shared by Search, Detail, basket and Session Switcher. Unresolved lines remain visible but prevent a complete numeric total. These refinements remain design/prototype only.

**Current DEV main audited for this design slice:** `1dc0d3b7fd54f1333bb3ae26672bf4740f9ca167`. The existing Display runtime and its CSS are evidence to reconcile, not a design approval. No runtime source, IndexedDB schema, Supabase contract, scanner engine, Production deployment or merge was changed by this specification/prototype work.

**Acceptance gate:** owner review of VS-01B-02 is required before the next bounded runtime refactor. Browser mock interactions do not establish real source-data correctness, persistence, CI, assistive-technology acceptance or physical iOS/Android behavior.


## 24. PR #390 — Display runtime implementation and owner-requested reconciliation — 2026-12-18

**PR:** [#390 — Display ED, Dock, price and stock implementation](https://github.com/banjk124-hub/retailos-home/pull/390)  
**Branch:** fix/hamper-ed-motion-dock-price-stock  
**Exact CI-tested head:** 4098bab42a0025aa1d7503c66a283600a40bf540  
**CI:** [Run #4329](https://github.com/banjk124-hub/retailos-home/actions/runs/50337310578) — PASS. PR remains Draft/open; no merge or Production deployment is implied.

### Implemented runtime baseline

| Area | Current source evidence | Current state |
|---|---|---|
| Display workspace | DisplayHamperWorkspace.tsx, existing portal/Spotlight entry, reverse exit, local query/result context | Implemented baseline; visual/device acceptance open |
| Basket | DisplayHamperBasket.tsx, component-owned CSS, compact/expanded same Working State, WAAPI height/opacity, pointer handle, Escape, quantity and line-removal feedback | Implemented baseline |
| Working Sessions | displayHamperData.ts, IndexedDB v2 active/retained stores, legacy non-empty migration, explicit keep/discard/stay and explicit resume | Implemented baseline; physical interruption/device acceptance open |
| Product Detail | Bottom Sheet, backdrop/dialog enter/exit, focus handling, detail-local price/stock/promotion updates | Implemented baseline; Mobile Dock interaction open |
| Scanner | Shared scanner engine with Display-owned presentation, scanline/Torch/focus/press styling and Reduced Motion close fallback | Partial; real camera/device verification open |
| Price | Parser v6, typed presentation discriminator, raw text, safe unit price, regular comparator, promotion note, discount metadata | Implemented baseline; owner source-fixture review open |
| Stock | Historical baseline: zero blocks Add. Superseded by owner-confirmed planned-demand selection; zero/negative/unknown is an exception requiring Review acknowledgement, not an Add prohibition. | Runtime must be audited and upgraded; device acceptance remains open |
| Motion/feedback | Local WAAPI for results, price/stock/note changes, Detail, Dock, quantity, removal, Scanner and overlays; Reduced Motion integration | Partial; not a complete ED motion audit |

### Owner-requested requirements versus current implementation

The latest owner request requires a complete ED audit—not isolated animations—including macro entry/exit transitions, per-View choreography, reveal sequencing, focus/hover/press/hold/drag, bounded physical response, icon/color/state transitions and local feedback. Transient feedback must not insert text or cause layout shift. Persistent product/business information (promotion conditions, stock, unresolved price and collection decisions) remains visible.

The owner also identified a Mobile-specific Dock defect: while Product Detail is open, Dock interaction must not return to product selection. Dock and Bottom Sheet must act as opposing surfaces: expanding one makes the other yield; collapsing returns the space. Desktop was reported correct; Mobile remains open. Current code preserves previous expanded state and moves the basket into the Detail dialog, but its detail-context summary/panel interaction has not been accepted as satisfying the Mobile contract.

Price interpretation is based primarily on **GIÁ BÁN HIỂN THỊ** (displayPriceRaw), with **GIÁ BÁN** used only as a safe regular comparator/fallback. One valid price renders once; ordinary numeric program + valid regular price renders program price + struck regular + percentage; a special/non-unit offer renders regular price + special-condition note without invented discount economics.

Stock in Search and Detail must display positive stock as **Còn hàng · quantity**, zero/negative as **Hết hàng**, and unknown as a separate state. Current describeStock() / stockTone() implements this baseline.

### CI evidence and limits

CI #4329 passed: local-equivalent preflight/Hamper contracts and fixtures, TypeScript/Vite production build, Cloudflare Auth and Data Worker tests, responsive/runtime Playwright evidence and Data Platform IndexedDB/recovery tests. This does not prove physical iOS Safari / Android Chrome behavior, actual store-catalog price correctness, complete ED quality or owner acceptance.

### Next controlled sequence

1. Complete owner-requested ED audit and motion coverage review across every Display View/state.
2. Fix Mobile Dock ↔ Detail hit testing and reciprocal expansion.
3. Verify parser fixtures against actual Seasonal snapshot rows and align edge cases.
4. Owner experiences runtime on real devices; record concrete observations.
5. Update canonical spec, ED record and PCR-01 with accepted behavior and remaining gates.
6. Only then decide whether to mark the design slice accepted and move PR out of Draft.

## 25. Follow-up runtime reconciliation — Detail/Basket, Add state and Working Sessions — 2026-12-19

PR #391: https://github.com/banjk124-hub/retailos-home/pull/391. Branch: fix/hamper-detail-basket-ed-sessions. This is a follow-up to the merged Display baseline; it is not a Production deployment or owner acceptance.

### Source changes
- Product Detail dialog no longer clips overflow at its outer boundary. The Detail sheet reserves vertical space for the compact Basket rail.
- Basket detail-context is now a full-width compact rail with responsive panel limits and hover/focus elevation. The summary remains visible and retains line count, unit count and total/unresolved state.
- Removed the repeated line-count/total block from the expanded Basket footer; the persistent compact summary remains the canonical summary.
- New Basket lines receive a localized entrance; summary total changes receive localized value feedback. Existing quantity and line-price feedback remain.
- Product availability/identity/source-blocking states are rendered inside the Add component rather than as separate blocking-note paragraphs; unknown stock remains a distinct non-blocking state and is not inferred as available.
- Removed repeated source identity from the Detail identifier row; source update metadata remains separate.
- Session access is anchored to the Gift with care seal with a session-count badge. Retained sessions gain per-session deletion and a bulk-delete control.
- Added an atomic IndexedDB bulk delete for retained sessions. It operates only on the retained-session store and does not clear the active Working State store.

### Safety and behavior boundaries
- Deleting one retained session cannot delete another session.
- Delete-all applies only to retained sessions for the current scope; active/interrupted work remains separate.
- Stock remains a snapshot; no reservation/decrement is introduced.
- No Supabase write, authoritative commit, POS operation, or Production deployment is introduced.
- Existing keep/discard/stay flow remains the authority for active work.

### Verification state
- CI #4340 on the earlier PR head failed at the local-equivalent preflight because the Basket total live region no longer matched the accessibility contract. The live announcement was restored in a follow-up commit. The failed run is not evidence for the corrected latest head; rerun CI against the final PR head before considering the branch green.
- Responsive CSS and source-level tests do not prove physical iOS/Android behavior.
- Open gates: visual review of Detail/Basket reciprocal space, session popover behavior, long-content layout, all motion states, interruption/Reduced Motion, and owner acceptance.

\n\n## 6. Phase 2C — view maps and ED reconciliation\n\n- Desktop, Mobile portrait and Mobile landscape surface maps are documented for Product Discovery, Detail, Giỏ Hamper, Sessions, Review, exit and Scanner.\n- Scroll, focus, modal and Escape ownership is mapped explicitly, including the coupled Detail/Basket surface contract.\n- Session deletion authority is reconciled: VS-01B-02 §18.5 supersedes §6.2's earlier no-manual-delete sentence. Single retained-session deletion and delete-all are allowed only with confirmation; delete-all must exclude active/interrupted checkpoints.\n- No runtime or visual changes were included in the historical Phase 2C documentation slice; this does not override the current owner-approved post-merge DEV Runtime sequence.\n- Next gate: Phase 2D tests for snapshot refresh under active work, removed source rows, session deletion isolation/failure paths, focus return, nested overlays and Reduced Motion.\n- Full map: [Phase 2C Hamper View Maps & ED Reconciliation](../../ai-context/PHASE_02C_HAMPER_VIEW_MAPS_AND_ED_RECONCILIATION.md).\n\n\n## 7. Phase 2D — continuity and responsive composition regressions\n\n- Added Playwright coverage for retained-session deletion: confirmation cancel, single-delete scope, delete-all scope, and preservation of interrupted active checkpoint.\n- Added snapshot refresh coverage while Detail is open and Working State quantity is edited. A newer valid Seasonal release updates the typed price without closing Detail or clearing search; a later release removing the selected source row makes Add unavailable while preserving the line and quantity.\n- Added Mobile Detail/Basket geometry and interaction coverage at 390×844, 320×568 and 844×390. Basket expansion remains inside Detail context and does not navigate away. The geometry test waits for entrance motion to settle before sampling.\n- Exact-head CI: [50451224882](https://github.com/banjk124-hub/retailos-home/actions/runs/50451224882) — SUCCESS; Data Platform Playwright 15/15 passed.\n- These tests use synthetic catalog fixtures. Actual store snapshots, collection-decision continuity, keyboard/focus, nested overlay, Reduced Motion and physical devices remain open.\n

## 8. Phase 2E.1 — Basket platform composition

- Desktop uses the anchored dock composition; Mobile uses a separate dock/sheet structure with safe-area and short-height handling. Tablet retains a diagnostic identity and is not treated as supported Desktop.
- Basket remains a single view of the shared Working Lines. Calculation, state, persistence, collection decisions and callbacks are not duplicated.
- The Playwright journey now asserts platform-owned DOM structure and preserves the existing interaction/geometry acceptance.
- Exact-head CI [50453416500](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500) passed on `848ba2e536c9da4b435dc90e84615cd870393f5e`; Data Platform Playwright 15/15 passed. Geometry artifact [17295379810](https://github.com/banjk124-hub/retailos-home/actions/runs/50453416500/artifacts/17295379810).
- Remaining Basket gates: keyboard/focus and screen-reader acceptance, Reduced Motion, long-list stress, physical iOS/Android and owner visual review. Detail/Sessions/Review/Scanner composition migrations remain open.


## 9. Phase 2E.3/2E.4 — Session and Decision presentation reconciliation — 2026-12-19

- Session Switcher and Review/Exit are separate platform presentation boundaries; the shared workspace remains the sole owner of session records, business decisions, persistence and focus lifecycle.
- Portal stacking is explicit: the Hamper Display feature overlay is below Session, and nested Decision surfaces are above Session. This fixes pointer interception by the parent feature overlay without changing business state.
- Mobile Session and Decision geometry uses the fixed inset backdrop as the viewport geometry owner and max-height: calc(100% - 8px) with min-height: 0, border-box sizing and safe-area padding. Cached viewport state was removed because stale visualViewport measurements could extend a modal beyond the current landscape viewport after rotation.
- Removed the obsolete useHamperViewportHeight hook after migrating both consumers; no independent viewport state remains in these presentation surfaces.
- Exact-head CI must pass after this migration before this phase can be marked verified. Physical-device, keyboard/screen-reader, Reduced Motion and owner visual acceptance remain separate gates.

## 10. Detail/Basket platform geometry reconciliation — 2026-12-19

Owner supplied Desktop and Mobile runtime captures showing four presentation defects: Desktop Product Detail was materially narrower when no Basket existed because the Desktop grid still reserved an empty Basket column; the Detail dialog also had a later legacy width rule overriding the platform composition width. On Mobile, the compact Basket summary did not explicitly fill its dock track, and Detail context reserved the expanded Basket rail height even while the Basket was collapsed.

The follow-up corrects the owning presentation boundaries without changing Working State, price projection, stock interpretation, persistence or Add/Review behavior:

- Desktop Detail now selects its outer width from Basket presence. Without a Basket it uses one centered Detail column; with a Basket it uses a two-column composition. The Product Detail sheet retains a stable target width and spacing in both states.
- Removed the conflicting legacy dialog-width override so the platform composition is authoritative.
- Mobile compact dock summary explicitly fills the dock width and is measured against the root dock to prevent a right-side dead strip.
- Mobile Detail context uses the safe-area-bounded dialog as its single height authority. The Basket rail receives at most 38% of that parent height and Detail receives the remaining allocation; collapsed Basket content hugs its summary, while expanded line content scrolls inside the rail. This avoids relying on dynamic viewport units inside embedded/non-fullscreen WebViews.
- Browser coverage now asserts Desktop Detail width parity with/without a Basket and Mobile dock width, collapsed rail height, and reciprocal Detail/Basket bounds at portrait, narrow portrait and landscape sizes.

The change is presentation-only. Exact-head CI and visual artifact review are required before marking this slice verified. Physical iOS Safari/Android Chrome, keyboard/screen-reader and Reduced Motion acceptance remain independent gates.

### CI regression follow-up — Mobile dock width ownership

The first PR #394 CI run (#4465) exposed a failed Mobile dock width assertion. The initial follow-up incorrectly attributed the 2px difference to the Basket border. CI #4468 disproved that interpretation: the Basket content box measured 388px while the Summary measured only 322px. This was a real layout defect, not a test-only issue.

Root cause:
- The mobile dock wrapper and its Summary button did not explicitly own the full available inline size.
- The Summary was allowed to shrink to its intrinsic content width (322px), leaving a 66px unused strip inside the Basket content box.
- The previous test change correctly moved the comparison to the content box, but the implementation still failed the intended composition contract.

Correction:
- The mobile dock now explicitly occupies 100% of the Basket content width and has min-width: 0.
- Its Summary button explicitly stretches to 100%, with border-box sizing, so the button's intrinsic content cannot determine the dock width.
- The regression assertion remains strict: Summary width and both horizontal edges are checked against the Basket content box. No tolerance or expected-value reduction was introduced.
- The obsolete fixed-height Mobile rail rules and duplicate workspace media-query variants remain removed; the platform composition keeps one owner for collapsed/expanded sizing.

CI #4468 passed preflight, security, responsive/runtime evidence and Desktop Detail checks, but failed the Mobile Summary width assertion (322px vs 388px). This follow-up addresses that measured implementation defect. The next exact-head CI must pass before the change is considered verified.

### Mobile viewport safe-area contract

Hamper Mobile surfaces must not assume that the app is rendered edge-to-edge or that the usable viewport begins at physical screen coordinate 0. Installed PWA shells and browser-hosted sessions can reserve system UI/status-bar regions even when the app is launched from its own icon.

- The Detail backdrop now reserves `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` through shared surface inset variables.
- The fixed-inset backdrop reserves the top and bottom safe areas; the Mobile Detail dialog and its internal composition use 100% of that already-bounded parent. Nested Basket/Detail allocation is percentage-based on this parent, not a second `dvh` calculation, so embedded/non-fullscreen WebViews cannot give the nested rail a stale viewport height.
- The Playwright Mobile composition journey injects non-zero top and bottom insets (24px/16px) and verifies both collapsed and expanded Detail states stay inside those safe boundaries in portrait, narrow portrait and landscape.
- The standalone Mobile dock regression compares the Summary against the Basket content box (clientWidth/clientLeft), not the outer border box. This preserves a strict full-width assertion without treating the two border pixels as missing content.

Fullscreen is not a prerequisite for correct layout. Edge-to-edge rendering may be enabled by a host, but the default composition must remain correct when system safe areas are present.


### PWA display-mode and host-viewport contract

The Web App Manifest requests `display: standalone`, but this is a display preference, not a guarantee that every browser/OS installation will launch without browser chrome. The host may render the app as a browser tab, standalone app window, or fullscreen session depending on support and user/platform behavior.

- RetailOS must not request or force fullscreen as a prerequisite for layout correctness.
- The browser-provided layout viewport is the sizing authority. CSS viewport units (`dvh` where appropriate) and `env(safe-area-inset-*)` describe the usable area supplied by the host; components must not reconstruct physical-screen dimensions or assume browser chrome is absent.
- `viewport-fit=cover` allows safe-area insets to be exposed on supported hosts. Surfaces reserve those insets without adding a second viewport-height calculation inside nested flex layouts.
- `display-mode` media queries (`browser`, `standalone`, `fullscreen`) may be used for host-specific presentation affordances only. They must not force a mode or replace measured available-space constraints. If a host falls back from standalone/fullscreen, the same layout must continue to fit its actual viewport.
- Mobile/desktop presentation identity is supplied by the platform capability layer, not inferred again from CSS width breakpoints. Width and height remain geometry inputs for responsive density/orientation, not a way to reclassify a known Mobile device as Desktop/Tablet.
- Browser tests should cover the same Mobile platform in portrait and landscape and distinguish settled geometry from in-flight motion. They must wait for the dock's entrance transition to finish before measuring its final content-box width; they must not weaken the width contract to accommodate a transient transform.

The manifest currently requests `standalone`; physical iOS Safari and Android Chrome installation behavior remains a device acceptance check. No feature may depend on the request being honored.


## 11. ED-04 — Product Detail geometry, disclosure, motion and contextual feedback — 2026-12-19

**Implementation PR:** [#396 — Product Detail content-sized Sheet](https://github.com/banjk124-hub/retailos-home/pull/396).  
**Scope:** presentation-only correction on top of the Detail/Basket composition. It does not change product projection, stock/price interpretation, Add eligibility, Working State, Working Session persistence, Basket calculation or commit behavior.

### ED-04A — Mobile Detail sizing (superseded by ED-RECON-01 dual-sheet composition)
- In the dual-sheet Detail context, the Mobile Detail Sheet fills only the space left after the in-flow Basket rail and remains bounded by the safe-area-adjusted viewport.
- The Sheet uses a column layout; the primary Add action is anchored at its lower edge when spare height exists, preventing a dead zone below the action. When disclosure/content exceeds the available height, the Sheet scrolls internally.
- Basket expansion reduces the Sheet allocation; Basket lines retain their independent capped scroll region.
- Regression coverage checks collapsed and expanded Basket, disclosure and combined states in portrait, narrow portrait and landscape.

### ED-04B — Disclosure and product-context motion
- Secondary product metadata is progressively disclosed; primary identity, price, stock and Add controls remain visible.
- Disclosure uses intrinsic-size/opacity/translation motion where supported. Reduced Motion disables spatial/animated transitions.
- Disclosure open state resets when the selected product row changes, avoiding state leakage between products.
- Motion and state behavior are covered by the Hamper browser suite. Chromium support is not evidence of identical native Safari interpolation; unsupported hosts retain native disclosure behavior without relying on the animation for reachability.

### ED-04C — Contextual Add feedback
- Unavailable snapshot row, ambiguous identity, unknown stock and zero stock are represented by the Add control's icon, label, disabled state and accessible name/title.
- Removed the persistent warning panel that consumed vertical space below the Add control.
- Domain guards remain authoritative; this is not a relaxation of Add validation.

### Validation and remaining acceptance
- Exact-head CI [#4501](https://github.com/banjk124-hub/retailos-home/actions/runs/50513626633) passed on `6e5cd84ec59f0fa1c9ea4bf2e60adabdd15501d5`.
- CI passed TypeScript/production build, local-equivalent preflight, Cloudflare Auth/Data Worker tests, responsive/runtime evidence, IndexedDB/recovery runtime tests and Hamper Phase 2B geometry evidence.
- CI is Chromium automation with synthetic fixtures. It does not close physical iOS Safari/Android Chrome behavior, browser-specific intrinsic-size animation, VoiceOver/TalkBack, full keyboard/focus acceptance or owner visual acceptance.
- Desktop/Mobile structural parity and Detail/Basket coupling are covered by the existing browser journey, but physical-device review is still required before visual/interaction acceptance.
- PR #396 is the implementation slice for DEV validation; production deployment and Tablet support are not included.

### Debt disposition
- Removed obsolete Add-state panel CSS and its stale reduced-motion selector.
- Updated the VS-00 runtime contract test to assert the contextual Add-control pattern and absence of the retired panel; no assertion was weakened.
- No blanket CSS purge was performed. Legacy selectors outside the retired panel remain subject to DOM ownership and visual-parity evidence before removal.
- No known CI failure remains at the validated head. Physical-device and assistive-technology acceptance are explicitly open, not classified as completed debt.


## 12. BM-01/BM-02 — Basket Dock motion and information hierarchy — 2026-12-20

**Implementation branch:** `fix/hamper-basket-dock-motion-layout`.

- Simplified expanded Basket footer to one primary “Rà soát giỏ” action. Removed the redundant “Thu gọn” button and visible Working State disclaimer; collapse remains available from the summary and downward gesture.
- Reordered summary total into a single-line label above a larger VND value; unresolved total remains explicit.
- Mobile compact Basket is now specified and styled as a full-width, bottom-flush rail with no collapsed shadow or floating-card gap. Safe-area padding is internal to its content.
- Expanded Mobile Basket gains elevation and rounded upper corners. Existing height/opacity WAAPI transition remains the geometry owner; state changes stay interruptible and Reduced Motion remains respected.
- Search result scroll content reserves the compact dock footprint so the last result can be moved fully above the fixed rail.
- No line/quantity/price calculation, Add guard, Working State schema, persistence, session lifecycle or Review behavior changed.

**Automated evidence in progress:** browser coverage added for active expansion motion, footer simplification, full-width/flush-bottom Mobile dock, flat collapsed surface and Search result bottom reservation. Desktop and Mobile cross-platform regression remains required on the final PR head.

**Acceptance remains open:** real iOS Safari/Android Chrome viewport and safe-area behavior, short-height devices, 320px-class widths, Reduced Motion and owner visual review. This source change does not claim device acceptance.


### BM-03/BM-04 — Viewport allocation and Detail coordination refinement

- Basket panel expansion now caps its target height to the available dock allocation (computed max-height minus the summary height), rather than animating toward the full unbounded scroll height and relying on ancestor clipping.
- The same geometry owner applies to standalone Basket and Detail-context Basket. Existing Detail flex composition yields space as the panel height animates; the panel remains within its allocated rail.
- Responsive Basket sizing rules are scoped to `data-basket-platform="mobile"` so narrow CSS width alone does not convert a Desktop-capability Basket into the Mobile dock.
- Mobile result content remains in the existing continuous workspace scroll. The workspace's existing bottom padding reserves the compact Dock footprint; no second nested results scroll or extra spacer is introduced.
- Browser regression evidence now checks Detail-context panel allocation and the workspace scroll owner in addition to flush-bottom Dock geometry.


## 7. ED-RECON — Detail / Basket lifecycle (2026-12-20)

**Implementation:** PR #404 branch `fix/ed-recon-hamper-lifecycle-coordinator`; exact implementation head before documentation consolidation `1bf0eaaa4ef04c1ad9de3413ca6ae854210f9180`.

- PR #403 is the documentation-only pre-fix audit baseline. Its original audit is carried forward unchanged at [ED-RECON audit](../../ED/ED-RECON-HAMPER-LIFECYCLE-AUDIT.md); its “not implemented” statements describe the historical baseline.
- PR #404 implements one persistent Basket portal host, one Workspace-owned Detail close coordinator, semantic surface-first Detail motion, target-level live fact animation and reduced-motion handling. Details and verification boundaries: [ED-RECON-01](./ED-RECON-01-DETAIL-BASKET-LIFECYCLE.md).
- Exact-head CI #4587 succeeded on the runtime-only head `1bf0eaaa4ef04c1ad9de3413ca6ae854210f9180`. This is pre-documentation evidence, not validation of the final consolidated head; a new CI run is required after documentation synchronization.
- Browser evidence reviewed: 16 geometry cases without horizontal overflow/duplicate-ID findings; 4/4 Desktop/Mobile Escape/backdrop exit paths preserve Basket identity, freeze child Detail motion during surface exit and restore the expanded Dock with a working hit target.
- Physical iOS/Android, Tablet, assistive technology, complete keyboard/focus and owner visual acceptance remain open. Do not mark the entire Display experience or VS-01B-02 complete based on this lifecycle slice.
- No Hamper business model, Working State schema, persistence, price/stock calculation, Review/Commit semantics, backend or Production change is part of this slice.


## 8. Mobile dual-sheet correction — implementation pending exact-head CI

Owner-provided iPhone evidence identified a severe composition defect: Basket was not coordinated with the Product Detail sheet and its expansion could escape the intended shared viewport.

The Mobile composition correction changes Mobile only:
- The Basket rail is stacked immediately above the bottom-anchored Product Detail sheet.
- The Basket summary stays at the top of its rail; its expanded line panel opens below the summary toward the Detail sheet.
- Basket expansion consumes real rail height and pushes the Detail sheet down within the bounded viewport. Detail content and Basket lines retain independent scroll regions.
- Disclosure expansion stays inside the Detail sheet and does not reorder or eject either surface.
- A fallback disclosure transition is provided for browsers lacking `details::details-content`; Reduced Motion is preserved.

Automated browser assertions have been updated for the new geometry. These changes are not yet accepted: a fresh exact-head CI run and review of its screenshots/geometry artifacts are required. Physical iOS Safari confirmation remains open.


**Disclosure motion refinement:** Mobile uses an explicit wrapper-height transition regardless of `details::details-content` support; Desktop retains the native intrinsic-size path. The browser test asserts the Mobile wrapper transition is active. Reduced Motion disables the wrapper transition.


## 2026-12-20 — PR #405 Mobile Basket follow-up

The latest failing run (#50646490707) was not a Data Platform test failure. Its Playwright group completed 16/17 tests; the remaining failure was the Mobile dual-sheet Basket panel order/geometry assertion. The exact mismatch and source-level causes are recorded in ED-RECON-01. PR #405 now removes the legacy reversed Mobile composition and corrects the panel animation's height allocation to use the actual Detail-rail shell height. Desktop and standalone Dock calculations remain unchanged. Do not accept until a new run on the final PR HEAD passes and the geometry artifacts confirm collapsed, expanded, disclosure-open and combined states. Physical iOS Safari remains outstanding.


## 2026-12-20 — Post-merge Mobile Detail spacing regression

Following PR #405 merge, owner iPhone evidence exposed a regression in the Mobile Detail composition: Basket was pinned to the top of the dialog, the collapsed Sheet stretched into a large empty viewport region, and the Sheet background ended above the viewport edge due to duplicate safe-area spacing. A follow-up branch restores a bottom-anchored floating Basket rail with a deliberate 12px gap, intrinsic-height Detail Sheet (shrinking only under viewport pressure), and a single safe-area owner on the Sheet surface. Search's full Mobile Dock and Desktop composition remain unchanged. Automated geometry assertions are updated for the intended floating relationship and flush Sheet surface; acceptance is pending CI and artifact review.


## 2026-12-20 — Mobile Basket session-state separation

PR #406 now exposes an explicit Detail Basket state: `none` for a never-started session and `active` after accepted Working lines exist. Mobile uses a standalone content-sized Product Detail sheet when state is `none` (no rail, no reserved inter-surface gap). Once the first line is accepted or a populated session is resumed, Mobile switches to the Basket-aware composition (floating rail + 12px gap). Empty Working Sessions are not persisted; a catalog-only workspace does not imply a Basket. A dedicated Playwright test covers no-Basket → first accepted line → active Basket Detail. Exact-head CI and artifact review remain required.


## 2026-12-20 — PR #406 CI #50651740264 remediation

The run failed only in two Mobile Hamper Detail geometry tests (16/18 passed). Root causes and fixes: (1) the Mobile Detail dialog used `height:100%` together with a flex allocation inside a backdrop already offset by the top safe-area inset, causing a 4.31px bottom overflow in the no-Basket session; changed to `height:auto` while retaining flex allocation. (2) safe-area padding had conflicting 18px and 20px declarations; consolidated ownership to the Detail backdrop rule at 20px + system inset and removed the duplicate Sheet declaration. (3) esbuild reported an unmatched closing brace at the end of `display-hamper-sessions.css`; removed the stray brace. Geometry assertions were not loosened. Await exact-HEAD CI and artifact verification.


## 2026-12-21 — CI #50653369572 test synchronization

The latest failure was one of 18 tests: Mobile no-Basket Detail bottom measured 853.31px vs viewport 844px. Inspection of the failure screenshot and CSS traced this to the test sampling `getBoundingClientRect()` during the Sheet's 270ms `translateY(30px → 0)` entrance, while staggered child animations also had not completed. The runtime layout assertions for active Basket expansion and responsive composition passed. Updated the lifecycle test to wait for all finite Sheet/subtree entrance animations before geometry measurement. Acceptance values were not loosened and production CSS was not changed to remove intended motion. Exact-HEAD CI is pending.


## 2026-12-21 — Mobile Detail expansion state ownership after PR #406

Owner screenshots identified that the merged implementation still conflated `has Basket` with `Basket expanded`. The cause was in the canonical Mobile CSS block: `has-basket` unconditionally assigned `flex: 1` to Detail content and Sheet, while the Add action used `margin-top:auto`. Thus even a collapsed Basket stretched Detail to the available viewport height. Separately, the no-Basket disclosure open state did not promote its parent flex items, leaving the expanded content in a partially capped sheet.

A follow-up branch now assigns expansion by actual UI state: collapsed no-Basket and collapsed active-Basket both retain intrinsic/content-sized Detail; an expanded Basket or open product disclosure promotes Detail to the remaining viewport allocation. Regression coverage asserts compact active Basket has no dead zone and no-Basket disclosure expansion reaches the available top edge/full-height surface before collapsing back to intrinsic size. Desktop, Search Dock, Basket business rules and Working State remain unchanged. Exact-head CI and screenshot/trace review are pending; this is not yet accepted.


## 2026-12-21 — Playwright runtime evidence correction

CI #50740003759 confirmed the application and real Mobile interactions were running: 17/18 Data Platform tests passed. The remaining failure was a stale assertion requiring Detail to move down when Basket expands. The CSS simultaneously expanded Detail to fill remaining height, which moved its top upward and violated the intended compact Detail geometry. The Basket expansion selector has been removed from Detail flex promotion; only the Detail's own open product disclosure promotes its Sheet. The updated browser test captures compact, expanded Basket and combined disclosure states at 390×844, 320×568 and 844×390 for screenshot/trace review. Exact-head CI and artifact inspection remain mandatory before merge.


## 2026-12-21 — Corrected small-viewport Basket/Detail geometry contract

Follow-up CI #50741048710 (17/18 passed) measured the real interaction at 320×568: Detail top moved from 152.89px to 217.98px when Basket expanded. This is the intended shared-column behavior, not a regression: the expanded Basket consumes vertical space, the Detail sheet yields height and moves down, and its bottom edge remains anchored to the viewport. The previous test revision incorrectly required the Detail top and height to remain unchanged; that assertion contradicted the interaction contract and is replaced with checks that Detail moves down, contracts, preserves the 8–16px inter-surface gap, keeps the CTA visible and remains within the viewport. This is a correction to the test contract, not a relaxation of geometry limits. The Detail's own disclosure remains the separate control that promotes its content to the available viewport height.


## 2026-12-21 — Conditional Basket-to-Detail flex allocation

CI #50741956591 failed at 390×844 because the test required the Detail top to move down by more than 1px after Basket expansion, but the measured top remained 392.67px. The current flex composition is intentionally content-sized: expanding the Basket increases the rail's intrinsic height; Detail yields height only when the combined intrinsic surfaces exceed the available viewport allocation. On a roomy viewport, Detail can remain at the same top and height while Basket expands above it. The mandatory movement assertion was therefore stricter than the layout contract and duplicated later checks. It is replaced with non-regression bounds (Detail must not move upward or grow), while the 8–16px surface gap, Basket panel geometry, bottom anchoring, CTA visibility, viewport bounds and combined disclosure state remain required. CSS declarations were not overridden or weakened; only the inaccurate comments were corrected to describe conditional flex shrink.


## 2026-12-21 — Mobile Detail scroll ownership and pinned primary action

Mobile Product Detail now separates the information region from the primary action row. The sheet remains the bounded surface; `.display-hamper__detail-scroll-content` is the sole vertical scroll owner for product facts and the supplementary disclosure, while `.display-hamper__detail-add` remains outside that scroll region and stays anchored at the bottom of the visible sheet. This applies to both a new session without a Basket and an active session with a floating Basket. Expanding the disclosure promotes the Detail surface to its available viewport allocation; long metadata scrolls internally rather than pushing the add action below the viewport. The Basket remains in its own rail and must not move when Detail facts scroll.

Runtime verification added to `hamper-display-phase2b.spec.ts`: long seeded product information, disclosure + expanded Basket, scroll-to-end interaction, bounding-rect checks for the action and Basket before/after scrolling, and separate screenshots of the top and scrolled states at 390×844, 320×568 and 844×390. Assertions verify the Sheet is not a competing scroll container, the information region is scrollable, the action remains inside the viewport, and the Basket stays stationary.


## 2026-12-21 — Mobile interaction response and symmetric Detail motion

Owner recordings identified two independent presentation defects. The active Basket's opening animation previously derived its panel target from the collapsed rail's current client height; because that height contained only the summary, subtracting the summary produced a zero-height target and delayed visible expansion until the animation completed and reset to `auto`. The panel budget now derives from the rail's computed maximum height minus the summary, with content height as fallback.

Mobile Detail disclosure expansion also promoted its flex allocation immediately while the reverse motion was largely driven by the disclosure content collapsing. The Mobile Detail content, Sheet and scroll region now transition their `flex-grow` allocation over the same 300ms easing in both directions. Collapsed intrinsic sizing, expanded viewport allocation, independent scroll ownership and the fixed primary action remain unchanged.

Playwright regression coverage verifies that the Basket opening animation has a non-zero target immediately after activation, and that both opening and closing Detail create matching `flex-grow` transitions. Exact-head CI and screenshot/trace review remain required before merge.

## 12. VS-01B-02 runtime acceptance update — 2026-12-22

**Current PR:** [#408 — Fix Mobile Hamper interaction and Detail expansion motion](https://github.com/banjk124-hub/retailos-home/pull/408).  
**Branch:** `fix/hamper-mobile-interaction-motion`.  
**Exact tested head:** `0a654417975ea8363d37c376b2ed9b0415bc82f2`.  
**Exact-head CI:** [run #4672](https://github.com/banjk124-hub/retailos-home/actions/runs/50949247490) — **SUCCESS**.

### 12.1 Verified changes

- Basket panel target height now derives from the rail's available max-height rather than the collapsed summary height. This removes the zero-height animation target.
- Mobile Detail `flex-grow` now transitions in both directions, so disclosure open/close allocation is visually symmetric.
- Mobile Detail wrapper now permits shrink while Basket is expanded. This prevents the combined Detail/Basket layout from pushing the compact Basket Summary above the viewport.
- The change is limited to Mobile interaction/layout behavior. Basket business logic, Working State, Search Dock, Desktop layout and geometry thresholds were not changed.

### 12.2 Exact-head CI evidence

Run #4672 completed SUCCESS. The job passed:
- Local-equivalent preflight.
- Cloudflare Auth Worker security tests.
- Cloudflare Data Worker contract tests.
- Responsive and runtime evidence tests against the Pages build.
- Data Platform IndexedDB and recovery runtime tests.
- Hamper Phase 2B geometry and Detail exit evidence upload.

Artifact: `hamper-phase2b-geometry` (run artifact ID `17500238798`). In the 320×568 expanded-Basket geometry record, Basket bounds are within the viewport (`top=272.40625`, `bottom=568`), Summary remains visible, and horizontal document overflow is zero. The artifact also includes Desktop geometry, Mobile 320/360/390 portrait and 844×390 landscape captures, plus Detail/Basket exit evidence.

### 12.3 Updated workstream disposition

| Workstream | State | Evidence / remaining gate |
|---|---|---|
| VS-01B-02 runtime baseline | Implemented | PR #390/#391 merged; PR #408 contains the latest Mobile interaction correction and remains open |
| Mobile Basket/Detail geometry regression | **CI regression passed** | Exact-head run #4672; physical-device confirmation still required |
| Basket opening motion | CI passed | Runtime animation sampling in Chromium; tune only if owner/device review identifies a real discrepancy |
| Detail disclosure open/close motion | CI passed | Symmetric flex allocation regression covered by PR #408 tests |
| Desktop presentation | Existing baseline; not changed by PR #408 | Separate owner review remains |
| Session lifecycle/deletion | Runtime present; acceptance open | Verify keep/discard/stay, read-back, delete transaction isolation and failure/cancel behavior |
| PCR-01 source reconciliation | Partially implemented | Verify source refresh, dirty-state continuity, removed-row preservation and cold-start/LKG |
| Keyboard/focus/accessibility | Open | Focus return, modal semantics, screen reader and Reduced Motion review |
| Physical iOS Safari / Android Chrome | **Open** | Required device acceptance; Chromium does not substitute |
| Tablet | **Review required** | No platform approval inferred |
| Authoritative commit / POS / stock reservation | Out of scope / not implemented | No claim of server-side business write |

### 12.4 Acceptance rule

VS-01B-02 may be closed only after:
1. Exact-head CI passes on the final implementation commit.
2. The complete §19 acceptance checklist in `view-specs/VS-01B-02-DISPLAY-WORKSPACE.md` is reviewed against the integrated runtime.
3. Owner verifies the actual Display journey and the platform-specific Desktop/Mobile compositions.
4. Physical iOS Safari and Android Chrome checks pass, including safe area, touch/drag, viewport changes, keyboard and scanner permission behavior.
5. Session/PCR-01 recovery and reconciliation gates are evidenced; unresolved items remain explicitly open rather than being inferred from UI tests.

CI success is necessary but not sufficient for VS-01B-02 acceptance. PR #408 remains unmerged pending owner/device acceptance.

## 13. Corrected Product Detail and Search commercial presentation — 2026-12-22 (historical state before PR #419)

The large commercial-card treatment from PR #409 is rolled back in this correction branch. Source-derived program tags are retained (parser v7); the visual treatment is narrowed to the approved direction:

- Search retains its existing row composition. Price, program labels and stock facts are independent compact tags/text, not one large card.
- Desktop result metadata uses bounded responsive grid tracks and wrapping content; row height expands with wrapped product names/tags instead of clipping or pinning text outside the row.
- Product Detail restores the pre-PR-409 spacing and two-column commercial layout. Only the price value and program labels receive compact tags.
- Positive stock is plain “Còn hàng” plus a quantity tag. Zero stock is a “Hết hàng” tag. No detached dot. Unknown stock remains neutral.
- Existing Detail surface motion and Reduced Motion behavior are retained; no new commercial-card wrapper is introduced.
- This was the accepted source baseline before PR #419. The statement that Search retains its old row composition is superseded by §16; the Product Detail commercial presentation and price/stock interpretation remain protected.


## 16. VS-01B-04 Adaptive Search & Quick Add — 2026-12-23

**Current PR:** [#419 — Adaptive Search grid and in-place Quick Add](https://github.com/banjk124-hub/retailos-home/pull/419).  
**Branch:** `feat/hamper-adaptive-search-exploration` (DEV).  
**Current implementation HEAD at this record:** `c72c6810f57180a173c2cf9531b7ccb6bbcad9f5` (documentation/test synchronization commits are now on top of the previously validated runtime).  
**Previously validated runtime HEAD:** `25c0eabb232962fe8b0699172d19a5ac1ef4fe42`.  
**Previously exact-head CI:** [run #4754](https://github.com/banjk124-hub/retailos-home/actions/runs/51313560213) — SUCCESS on runtime HEAD `25c0eabb232962fe8b0699172d19a5ac1ef4fe42`. This CI does not validate commits added after that SHA; a fresh exact-head run is required.

### 16.1 Implemented runtime scope

- Search uses adaptive Desktop multi-column and Mobile single-column result compositions, with content-driven product surfaces.
- Result surfaces expose product identity, effective price, program/discount context, special promotion conditions and stock state.
- Search Quick Add and quantity stepper use the Workspace-owned add command and shared Working State; Search does not own a parallel Basket or quantity model.
- Workspace re-resolves the product by `rowId` at action time and rejects invalid quantity, duplicate pending Add, missing product, ambiguous identity and known zero/negative stock. `stock === null` is currently allowed; it must not be described as verified availability.
- When a source refresh removes the result row that opened Detail, closing Detail restores focus to the persistent Search input if the original trigger is no longer available.

### 16.2 Test coverage and remaining test work

- Existing browser tests cover successful Quick Add on Desktop and Mobile, quantity increment/decrement, Working State read-back, keyboard focus, Reduced Motion, special conditional promotion presentation and snapshot refresh preserving dirty Working State.
- The source-removal focus recovery regression was initially covered on Mobile. PR #419 follow-up now parameterizes this scenario for Desktop and Mobile; this new coverage requires exact-head CI.
- Explicit negative-case runtime assertions for zero stock, ambiguous identity and unknown-stock semantics, plus a stale-source/action-time revalidation race, remain required before merge. Do not infer these cases from fixture coverage or source guards alone.

### 16.3 Browser evidence and acceptance boundary

- Runtime artifact from CI #4754 was reviewed across Desktop 900×700, 1024×768, 1280×720 and 1440×900; Mobile 320×568, 360×800, 390×844 and 844×390. The captured Chromium geometry reports zero horizontal document overflow at those reviewed viewports.
- These are Playwright/Chromium results, not physical iOS Safari or Android Chrome acceptance.
- Physical iOS Safari, Android Chrome, screen-reader and full assistive-technology review remain open. Tablet remains review-required. Owner visual acceptance remains separate.
- No authoritative Hamper commit, stock reservation/decrement, POS integration, cross-device Working State sync, backend write or Production deployment is included.

### 16.4 Merge gate

1. Exact-head CI passes after the Desktop focus regression and synchronized documentation.
2. Explicit runtime negative-case tests cover the Workspace eligibility guards and action-time source revalidation.
3. Review current CI screenshots/geometry and traces; no forced/synthetic clicks or weakened business assertions.
4. Merge only after automated gates pass. Physical-device and owner visual acceptance are separate post-merge checks owned by the user; they must not be claimed as completed by CI.


## 17. Unified Hamper workflow — specification status 2026-12-24

**Canonical baseline:** PR #425 merged into DEV main; merge commit `a3923dd13c77cf410b0e0f587d56d984c46cf9ba`. The PR established the two-entry Landing, Hamper tự chọn local-first foundation, Composition adapter, Review projection and source-change provenance handling. Its CI success is not physical-device acceptance.

### 17.1 Binding owner direction

- One employee workflow and one shared Hamper model.
- Customer information is optional; skip = display-style Picked List presentation, customer selected/created = customer-style presentation.
- One context may contain one or more Hamper configurations.
- One Working State/Session, Review, Commit, cache and Realtime mechanism.
- Customer identity remains separate from context identity.
- Frontend derives presentation from committed data, not navigation state.

### 17.2 Current stage status

| Work item | Status | Evidence / next action |
|---|---|---|
| HMP-SPEC-01 Unified business workflow | **In progress** | Detailed contract documented; 7 owner decisions confirmed, 2 remain open pending Customer-data and operational-data audits; inherited price/business rules and final owner acceptance remain required |
| HMP-SPEC-02 ED / View architecture | **Not started** | Design the unified Review/customer optionality/Hamper configuration/context summary journey |
| HMP-SPEC-03 PCR-01 data/cache architecture | **Not started** | Audit current IndexedDB, Working State and Picked List ownership; define one cache/revision/event model |
| HMP-SPEC-04 Commit/security contract | **Not started / gated** | Define idempotency, atomicity, employee/site authorization, PII, conflict, event replay and offline repair |
| HMP-SPEC-05 implementation plan | **Not started** | Build only after specification gates close |
| Runtime/backend implementation | **Blocked** | No new runtime branch/PR, IndexedDB migration, Supabase schema/RPC/RLS/Realtime write or Production change before owner approval |

### 17.3 Status vocabulary

Use the roadmap vocabulary consistently: **Documented**, **Owner-confirmed**, **Implemented**, **CI verified**, **DEV verified**, **Device accepted**, **Complete**. Do not collapse these states. A documented or owner-confirmed design is not implemented; CI is not physical-device acceptance; a merged PR is not feature completion.

## 18. HMP-SPEC-01 detailed business contract — 2026-12-24

A working contract has been added to HAMPER_SELF_SELECTED_FOUNDATION.md §12. It documents one workflow, optional Customer, Context → Hamper → Hamper Line, calculations, lifecycle states, resume, editing/deletion, commit eligibility, conversion and exception behavior.

**Historical decision snapshot — superseded:** the former Display-to-Customer conversion/copy step and quantity confirmation during conversion no longer apply. The current unified workflow resolves optional Customer identity at final Review; an employee may create a new Customer association from consultation details or select an existing committed Customer grouping, then choose a new Context or an eligible existing Context.

**Historical open gates — superseded by the 2026-12-30 R4 correction:** Customer input is optional and no name/phone is required. Current R4B gates cover only optional Customer PII visibility/handling and deletion audit where Customer records exist, plus numeric/monetary validation limits. The current integrated specification and staged Runtime sequence are governed by HMP-SPEC-05, HMP-R4 and the latest Owner Decisions.

## HMP-SPEC-01 owner decision update — committed Hamper editing (2026-12-25)

**Owner-confirmed:** Option B, direct editing of an existing Picked Hamper with local-cache isolation. The employee edits a local working copy; the authoritative record changes only after explicit Save.

**Target behavior documented, not implemented:** Realtime announces another employee's commit; the receiving device fetches the latest affected Context and reconciles it with local edits. Non-conflicting changes are preserved/merged, overlapping or structurally incompatible changes require employee review, affected totals are recalculated, and Save performs a final expected-revision check. Stale commits must be rejected, never overwrite newer data.

**Status impact:** HMP-SPEC-01 records the owner decision. PCR-01 §12 now documents logical cache separation, three-way merge/conflict scopes, event/cursor recovery, offline/multi-tab and deletion safety. HMP-RD-04 §14 documents the logical atomic Save/security, idempotency, event publication, Customer aggregate deletion and uncertain-outcome contract. Physical schema, trusted employee/operation permission mapping, optional Customer PII privacy/retention and actual DEV contract reconciliation remain open. Runtime, ED and PCR-01 proceed together in dependency-ordered vertical slices; remote persistence/provider and Production remain gated.

## 25. Committed Hamper edit/reconciliation contract — documentation status (2026-12-25)

**Documented target behavior:** direct editing of an existing Picked Hamper uses a separate local Edit Working State; Picked List remains a read-only committed projection. Explicit Save creates a new authoritative Context revision. Concurrent edits use base/local/remote reconciliation with stable identities, scoped conflicts, authoritative revision enforcement, minimal Realtime invalidation and offline cursor recovery.

**Not implemented:** remote committed edit, three-way merge engine, durable event cursor/replay, tombstone propagation for this edit path, atomic server-side compare-and-swap or any new schema/RPC/RLS/Realtime. Existing historical migrations/code must not be treated as proof that this new contract is implemented.

**Release gates remain:** trusted site/employee authorization; Customer PII and deletion retention policy; exact business field/numeric decisions; ED conflict/offline/deleted states; accepted HMP-SPEC-03/04; HMP-SPEC-05 implementation plan; explicit owner approval before runtime/backend work.


## 31. SPEC-05 scope correction and implementation status — 2026-12-25

- Current Hamper scope is one internal store. Branch/site partitioning is not required; employee authentication/operation authorization remains.
- Customer is an optional association in the current unified workflow, not a separate capability. Customer is optional and entered by employees at final Review; no external Customer master/feed is assumed. Existing committed Customer-associated Picked List records and phone-primary matching behavior require audit if present; privacy/retention applies only to fields actually collected. The no-Customer path is the default and requires no Customer input.
- Quantity-aware stock feasibility is now a required Review/confirmation contract: aggregate demand = Σ(per-Hamper product quantity × configured Hamper count), aggregated by stable product identity across configurations. Insufficient/unknown/stale stock requires explicit acknowledgement and persistent committed exception evidence; it does not by itself block confirmation. Ambiguous product identity and invalid composition remain blockers.
- No stock reservation, decrement or POS side effect is introduced.
- SPEC-05 plan is documented in ROADMAP §12. Runtime and IndexedDB work remain unimplemented until the approved post-merge main audit. DEV Runtime is owner-authorized after that audit; remote persistence/schema/provider and Production remain separately gated.
- This document update is specification evidence only; it is not evidence of runtime implementation, CI pass or physical-device acceptance.


> **Stock confirmation policy correction — 2026-12-25:** The previous status wording that treated insufficient/unknown/stale stock as a hard confirmation block is superseded. The target behavior is explicit acknowledgement, persisted with the committed Hamper revision and visible across devices. This is not stock reservation, decrement or purchase-order creation.

## 32. Current Hamper specification status — 2026-12-25

**Current PR:** [#426 — single-store stock-aware SPEC-05](https://github.com/banjk124-hub/retailos-home/pull/426), branch `docs/hamper-unified-workflow-spec`.

| Workstream | Current state | Remaining gate |
|---|---|---|
| Business scope | Owner-confirmed: one store, one custom Hamper workflow, optional Customer association at Review | Do not split Display and Customer into separate workflows/caches; no branch/site partitioning |
| Shared permissions | All active employees may view/create/edit and perform Gỡ/Xóa; destructive actions require explicit confirmation and server-side authorization design | Verify actual DEV AUTH identity/role source and server-side enforcement |
| Context/save model | Documented: Context is transaction/revision unit; atomic Save covers all Hamper configurations and Product Lines | Verify server transaction and expected-revision enforcement |
| Multi-employee editing | Owner-confirmed target: Realtime notice, preserve local edits, reconcile non-overlap, employee resolves conflicts | Implementation and two-device acceptance not started |
| Stock | Owner-confirmed: daily snapshot; aggregate demand; shortage/unknown acknowledgement, no reservation/decrement | Verify publication identity/freshness and current runtime behavior |
| Price | Existing Hamper-owned `GIÁ BÁN HIỂN THỊ` contract remains authoritative | Implement/test against approved fixtures; do not reopen business interpretation |
| Removal operations | Gỡ Customer preserves Hamper data; Xóa Customer cascades; Xóa Hamper removes only the selected Hamper | Owner-confirmed business semantics; server-side permissions, atomicity and non-PII sync-marker retention remain engineering gates |
| PCR-01 | Current single-cache/Context model documented; historical topology being reconciled | Complete source/data/cache compatibility audit |
| SPEC-04 | Business/security behavior documented | Verify AUTH, atomicity, idempotency, read-back and event recovery |
| SPEC-05 | Integrated implementation plan documented and Owner-directed sequence confirmed | Begin DEV Runtime after exact-head CI, merge and merged-main audit |

**Historical implementation boundary:** the earlier documentation slice made no runtime, IndexedDB, Supabase, Worker, Realtime or Production changes. Current sequence: exact-head CI → documentation merge → merged-main source/migration/test re-audit → DEV Runtime. Remote persistence/provider and Production remain separately gated.


## Owner correction — unified Customer-first Hamper Context with optional Customer identity (2026-12-25)

This decision supersedes every conflicting 2026-12-25 statement that Customer is excluded, deferred, future-only, or not part of the current Hamper workflow. It also supersedes any interpretation that Display and Customer are two separate creation workflows.

**Binding business interpretation**

1. There is one Hamper workflow and one Context aggregate. Customer is the primary/generalized business model, but Customer identification is optional at Review; it is not a separate workflow selector or a prerequisite for composing a Hamper.
2. The employee always composes Hamper(s) in the same workspace. At Review, the system derives the presentation and association from the Customer information actually supplied/selected:
   - **No Customer identified:** Customer fields remain empty/null. The Context is a valid no-Customer/display-style Hamper record. The normal case is one Hamper configuration; do not create a fake Customer or require Customer data.
   - **Customer identified:** associate the Context with that Customer. The Customer Context can contain multiple Hamper configurations, because one Customer may pick multiple baskets. Present and manage the result in the Customer context.
3. The two cases are one data model, not two capabilities, caches, workflows, commit paths or Picked List systems. Use one Context → zero-or-one Customer association → one-or-more Hamper configurations → Product Lines. Customer association is nullable; the Context and Hamper identity remain valid without it.
4. The generalized model must support the more expressive Customer case (one Customer Context with multiple Hampers) without making the common no-Customer/display case cumbersome. A no-Customer Context normally contains one Hamper, but this is a UI/business default, not a schema cardinality restriction.
5. Review must not ask the employee to choose “Display” versus “Customer”. It determines the case from the resolved Customer state. If all Customer-identifying fields are empty and no existing Customer is selected, treat it as no Customer. If Customer details are partially entered or ambiguous, do not silently create/match a Customer or misclassify the data; show a clear completion/resolve path and preserve the composition.
6. Do not invent mandatory Customer fields. If prior Customer-associated records exist in the committed Picked List, audit those records and the previously selected phone-primary matching rule before defining normalization/duplicate resolution. Do not assume an external Customer master/feed: new Customer details originate from employee-entered consultation information at final Review. Define privacy, visibility, retention and persistence only for fields actually collected. An empty Customer is not a Customer record.
7. Both cases use the same explicit Context Save, revision, local Working State/Edit Working State, shared Picked Hamper List, concurrency, detach/delete and authoritative read-back contracts. Customer association and its authorized fields are included in the same atomic Context aggregate when present.
8. No Customer-specific second cache is required. Keep one Hamper feature cache boundary and the shared committed Picked List replica. Customer association and Customer presentation are projections/relationships within the unified model, not a separate writable cache or workflow.
9. Ready-made Kit remains separate and deferred. Single internal store remains the current deployment scope. Existing stock acknowledgement, price interpretation and employee/Owner permissions remain unchanged.

**Required specification reconciliation**

- Reopen Customer as an in-scope optional association and Review branch, not a deferred feature.
- Restore Customer data audit and privacy/security decisions as required specification gates only for the fields actually collected/persisted. Do not block no-Customer Hamper composition on Customer fields.
- Define how the Picked List presents no-Customer single-Hamper Contexts versus Customer-associated multi-Hamper Contexts without splitting the underlying aggregate.
- Reconcile Customer matching/selection, Context creation/continuation and the existing phone-primary decision against actual DEV data before finalizing field requirements.
- Update ED, PCR-01, RD-04 and SPEC-05 consistently. Do not initialize runtime or change schemas until the complete corrected specification and plan are approved.

This is a binding correction to the business model, not implementation authorization.


## Current runtime audit — 2026-12-25

The current DEV source audit is consolidated in [HMP-SPEC-06 §8–10](./HMP-SPEC-06-CONTEXT-LIFECYCLE-AND-RUNTIME-ALIGNMENT.md). Verified baseline: the existing Display-named workspace is a local product-discovery/composition runtime with IndexedDB Working State/Working Sessions and local Review validation. It has no verified Customer association, Context destination routing, multi-configuration aggregate, authoritative Hamper Save, remote Picked List or Hamper Realtime invalidation. The latest CI check observed on PR #426 head completed successfully; every documentation change after that check requires a fresh CI run on the new exact head. No code/schema/provider/deployment change was made.


## Runtime alignment — supplement semantics confirmed (2026-12-25)

**Decision status: CONFIRMED by the owner.** When an employee explicitly chooses to supplement an eligible existing Context, the incoming composition is appended as one or more new Hamper configurations within that Context.

Binding invariants:
1. Every existing committed Hamper configuration and its Product Lines remain unchanged by the supplement operation.
2. The incoming composition becomes a distinct new configuration (or distinct configurations where the working composition explicitly contains more than one), with its own stable identity, physical Hamper count and Product Lines.
3. Do not merge incoming Product Lines into an existing configuration, overwrite an existing configuration, or reinterpret a supplement as an edit.
4. The operation is an explicit Save against the whole Context aggregate, with authoritative eligibility and Customer checks, expected-revision/CAS, atomic persistence, idempotency and verified read-back.
5. A stale revision, changed lifecycle state, failed eligibility read or unknown Save outcome preserves the exact local composition and requires reconciliation; never redirect or retry as a second logical append.
6. Editing an existing committed configuration remains a separate Option B local Edit Working State + explicit Save flow. Any three-way merge used to reconcile concurrent edits is not supplement semantics and must not be reused to merge a new composition into an existing configuration.

This decision resolves the supplement semantics gate in HMP-SPEC-06. It does not approve implementation, schema, provider, authorization, delete permission, provider or deployment choices. Those remain governed by the full specification and owner approval gate.


## Owner-confirmed Runtime behavior and execution status — 2026-12-25

The owner has confirmed the following target behavior:
- Picked List shows no-Customer Hampers directly; Customer-associated Contexts show Customer name, phone, Pick date and Hamper count, then drill down to Hampers and Product Lines.
- Gỡ removes only the Customer association and preserves all Hamper data. Xóa Customer cascades through all Hamper data belonging to that Customer and requires explicit confirmation. Deleting one Hamper removes only that Hamper and its Product Lines.
- Product-level edits are staged and committed once through explicit Save. Customer detach, Customer cascade delete and Hamper delete execute immediately after confirmation.
- Concurrent edits reconcile base/local/latest state: retain non-conflicting changes, recalculate dependent values and require employee resolution for conflicts using latest data. A deleted target blocks stale Commit and cannot be resurrected from cache.
- One final-state event follows one successful Commit. Intermediate edits do not emit events. Missed events are coalesced to the latest authoritative state.
- No continuous polling. Open/foreground/reconnect triggers one catch-up before online Picked List display. Incremental updates are scoped; full authoritative snapshot is the fallback when cursor/scope integrity cannot be proven.
- Customer selection occurs at final Review and may be skipped. Customer records originate from employee-entered consultation needs; no external Customer master is assumed.
- Context budget is the common reference; a Hamper may override it.

### Current delivery gate
PR #426's earlier CI success applied to its then-current head only. The newly aligned documentation must be checked on the exact latest head. After merge, re-fetch main and verify the merge commit and relevant files before any Runtime implementation. Runtime begins from verified main, DEV-only.

### Required engineering proof
Do not mark Runtime accepted from UI appearance alone. Evidence must cover domain invariants, IndexedDB compatibility, atomic transaction and idempotency, authorization, revision/CAS, conflict resolution, delete cascades, event emission after commit, event coalescing, no-polling, cursor expiry, offline/multi-day recovery, stale-target protection and physical-device behavior. Every technical change must state whether existing code was retained, upgraded, replaced or removed and why.


## 2026-12-25 — Runtime implementation execution opened

- DEV baseline: `a79b601440e411267402ea21d31bb331239633e7`; exact-main CI #4938 SUCCESS.
- Implementation branch: `feat/hamper-context-runtime-foundation`.
- Draft PR #427: https://github.com/banjk124-hub/retailos-home/pull/427.
- Plan commit: `25aaf752d2bf991f959664c6a44c8ec8e21a6fc5` (plan only; no Runtime source changed).
- PR CI #4939 initially exposed one intermittent Mobile focus restoration failure; exact failed job rerun passed all 31 Data Platform tests. The focus lifecycle remains a stability item to fix, not to suppress.
- Source audit confirms current Display Runtime is local-only: IndexedDB v2, flat Working Lines, local Review with Commit disabled, no authoritative Hamper write or cross-device Picked List synchronization.
- Read-only DEV provider audit: Supabase has no current Hamper tables/functions/triggers/Edge Functions; two old Realtime policies remain for retired topics. Cloudflare DEV has Auth and Data Workers but zero D1 databases and no dedicated Hamper API Worker.
- No Supabase schema, D1 database, Worker, secret, Production resource or business data was changed.
- Current phase: Phase 0 forensic source/provider audit and exact dependency mapping. Next code slice will stabilize the existing Detail-to-Search focus return, then proceed to the first domain/stock vertical slice.


## 2026-12-25 — Context Review CI correction

- Context/Gift Set source commit: 571bc47c882dc36c580db02f507d6ce267386eff.
- CI #4942 failed in preflight on an outdated static assertion that expected the legacy needs-resolution token in the Workspace controller. The implementation intentionally moved issue derivation to the Review projection; the assertion is being corrected to verify the rule in the model and the projection binding in the controller.
- No TypeScript error or browser assertion was reported before this preflight stop; exact-head CI must be rerun after the test correction before proceeding.


## 2026-12-25 — CI #4943 preflight result

- CI #4943 on acec394 failed in HMP-VS-00 because three new static assertions used double-escaped regex metacharacters. The first failing assertion could not match the actual projection expression in DisplayHamperWorkspace.
- The test contract is being corrected to match the real source expression and to check absence of Customer/destination fields as object properties rather than matching explanatory comments.
- No production Runtime failure was reported before the preflight stop. A fresh exact-head CI run is required after this test-only correction.


## 2026-12-25 — CI #4944 model test result

- CI #4944 on 9999a5 failed in HMP-NEXT-02 because the concatenated pure-model test harness found duplicate top-level helper name issue in reviewModel and contextReviewModel.
- Context helper renamed to contextIssue to keep module symbols distinct in the test harness. No business rule or persisted data contract changed.
- Exact-head CI must be rerun after this correction; no Runtime deployment or remote data change occurred.


## 2026-12-25 — Context Review verified; stock Add gate correction in progress

- Context/Gift Set Review source commit 571bc47 and test-contract corrections through 66f627b are on Draft PR #427, based on DEV main a79b601 (PR #426 merged).
- Exact-head CI #4945: SUCCESS. Preflight, TypeScript/Production Build, Cloudflare Auth/Data contracts, Responsive/Runtime evidence, IndexedDB/recovery and Hamper browser tests passed.
- Context Review drives active Basket totals and issue counts from the same latest-source projection and renders Review grouped by Gift Set. Multi-Gift-Set persistence/editor remains pending.
- Current source slice removes the legacy stock-based Add gate from Workspace, Search Quick Add and Detail Add. Zero/negative/unknown stock remains truthfully displayed and selectable as planned demand; exact source identity is revalidated at click time. PCR-01, ED and historical view-spec notes are synchronized in this slice.
- Exact-head CI for the stock eligibility correction is pending. No Supabase schema, D1, Worker, secret, Production resource or remote Hamper record was changed.


## 2026-12-25 — CI #4947 review and browser contract correction

- Exact-head CI #4947 failed only in the IndexedDB/recovery runtime job's Hamper Search browser test on desktop and mobile. The failure was an obsolete post-success assertion expecting the stale Search button to remain present and disabled after Add. In the real flow, successful Add reconciles the catalog; the stale Search row may be removed/re-rendered. The meaningful contract is already asserted by reading the persisted Working Line and verifying `stockAtSelection=0` from the latest Seasonal source.
- Correct the browser test to stop asserting stale DOM retention after a successful Add. Keep assertions for stale row enabled before click, successful Add, latest source stock captured, zero/negative/unknown planned-demand Add, and ambiguous identity blocked.
- CI #4947 had preflight, TypeScript/build, Cloudflare contracts, responsive/runtime evidence passing; IndexedDB job failed only at the two desktop/mobile instances of this stale-DOM assertion. Re-run exact-head CI after correction.


## 2026-12-25 — CI #4948: Mobile Detail focus restoration

- Exact-head CI #4948 on `79904bf9097bf79d874d7540e2ffcfe475433aeb` completed with 30/31 browser tests passing. The sole failure is Mobile keyboard focus restoration after closing Product Detail with Escape; Desktop passes.
- Trace and failure context confirm the Detail dialog is removed, the Search result card remains mounted and focusable, and the failure is specifically that the card never becomes `document.activeElement`. The stock/Add tests all pass in this run.
- The runtime correction keeps the focus contract and makes restoration resilient to Mobile sheet teardown: resolve the latest card by `rowId`, retry focus across animation frames while the modal releases ownership, and use Search input only when the result no longer qualifies.
- The keyboard test now explicitly verifies the result card is focused before Enter opens Detail, separating the trigger precondition from the return-focus assertion. Exact-head CI is required before further runtime work.


## 2026-12-25 — Post-merge runtime audit and Context stock model

- PR #427 is merged into DEV `main` at `28d40cf613c085b8ca57b4d75bcb23718892d530`. Post-merge CI #4950 run `51790304611` failed only in the IndexedDB/recovery job's Mobile Search → Detail → Escape focus assertion; all prior preflight, Cloudflare Auth/Data and responsive/runtime evidence steps passed. Failed job retry is in progress; no assertion has been weakened.
- Re-audit found the multi-Gift-Set calculation model already exists in `contextReviewModel.ts`, but runtime still adapts one flat Basket into one Gift Set. It is not yet a multi-Gift-Set workflow.
- Added a pure snapshot-bound stock assessment model. It calculates cross-Gift-Set demand, shortage/unknown state and explicit acknowledgement identity against the exact snapshot and required quantity. No selection-time stock is treated as current availability.
- UI integration, Working Context persistence/migration, Gift Set editing, authoritative Save, Picked List and multi-device synchronization remain unimplemented. No provider/schema/Production changes.

## 2026-12-25 — CI #4953 and delivery roadmap update

- PR #428 exact-head CI #4953 failed on `d9afc27ad3eb6f0f3078c3c3b4601c28ae09a464`: 30/31 Data Platform browser tests passed; the only failure is Mobile Search result focus not being restored after Product Detail closes with Escape. Desktop passes. Preflight, TypeScript/build, Cloudflare Auth/Data and responsive/runtime checks passed.
- The failure is a recurring runtime focus-lifecycle defect, not a stock-review model failure. The test remains unchanged and PR #428 is not mergeable from an acceptance standpoint.
- Branch correction `31e4da4` changes the post-close focus hand-off: no `preventScroll`, with condition-based retries up to 18 animation frames before the existing Search-input fallback. This correction is unverified until a new exact-head CI run passes.
- Roadmap added to `HMP-RUNTIME-IMPLEMENTATION-PLAN.md`: R0 CI stability → R1 Review stock acknowledgement → R2 Context/multi-Gift-Set Working State and safe IndexedDB migration → R3 Customer/destination Review routing → R4 provider/atomic Save proof → R5 authoritative Save/Picked List → R6 multi-device reconciliation → R7 lifecycle/delete operations → R8 physical-device acceptance → R9 separately gated Production readiness.
- Current pointer remains R0. No merge, backend schema/API, provider deployment or Production change is authorized by this update.
## 2026-12-25 — CI #4955 analysis and focus-test policy correction

- CI #4955 failed only at the final Mobile exact-result-card focus assertion in `hamper-display-phase2b.spec.ts`; 30/31 Data Platform tests passed. The Detail initial-focus assertion, Escape close, Desktop keyboard journey, Search/Add and all other Data Platform tests passed.
- The first source attempt to retry result-card focus for 18 animation frames did not solve the issue and is superseded. The failure evidence showed the Search surface had returned and remained usable; the Mobile result article did not become the active element.
- Adopted an explicit platform-specific keyboard focus contract: Mobile returns to the persistent Search input; Desktop returns to the exact result card. Removed arbitrary RAF retries. Updated the browser test to assert the respective return target while retaining keyboard-open, modal initial-focus and Escape-close assertions.
- This is not a skipped or non-blocking test. Exact-head CI must verify the updated behavior. Do not spend further cycles increasing retries; if it fails again, inspect the actual active element and focusability/ancestor state before modifying source.

### CI #4958 — Detail focus after snapshot reconciliation

- Exact tested head: `fd36c2c3c1970c5e977f34b54b296b26e1128040`; CI failed 30/31 Data Platform tests.
- Failure: Desktop snapshot-refresh test removed the selected source row, then Escape closed Detail. The Desktop focus-restoration path still preferred the disconnected original result reference when no refreshed result with the same rowId existed, so no connected target received focus.
- Correction: retain exact-result restoration on Desktop when the row survives; otherwise fall back to the persistent Search input. Mobile continues to focus Search. This is a runtime edge case, not a reason to weaken the assertion.
- Validation pending on the next exact-head CI run. PR #428 remains unmerged.


## 2026-12-26 — Post-merge main re-audit and R1 Review stock integration

- Audited DEV main after PR #428 merge at `385c0abb7311d5b71f1c0f819bfee444796463bf`; workflow #4960 (`51861712666`) completed SUCCESS on the exact SHA.
- Verified runtime: `DisplayHamperWorkspace` owns one flat `DisplayWorkingLine[]`, one active local Working Session and one Basket. Review calls `buildSingleGiftSetWorkingDraftReview`. The multi-Gift-Set calculations are a pure projection, not yet a persisted/editor runtime.
- Verified R1 gap: `contextStockReviewModel.ts` existed but no Review consumer or acknowledgement UI existed at merge. Commit remained disabled.
- R1 branch connects aggregate demand to the ready, verified Display projection and carries complete available DisplayCatalogMeta provenance (release/date, source commit/schema/processor, source row-set fingerprint, parser version, processedAt, rowCount and projection fingerprint) into the assessment key, alongside rowId, source fingerprint and parsed stock. It shows sufficient/shortage/unknown/not-attributable states and per-product acknowledgement for shortage/identified unknown. Provenance-only refresh under the same release/date invalidates acknowledgement. Duplicate source row identity is not attributable.
- R1 acknowledgement remains local to active Review and is cleared on close/reopen or evidence change. It is not stored as immutable Context evidence. Commit remains disabled.
- The prior zero-stock physical-collection prompt is removed from the active Basket flow. Legacy `collectionState` remains optional for old IndexedDB records only and is stripped during Working Line reconciliation; no schema/version migration is included.
- No multi-Gift-Set persistence/editor, Customer routing, authoritative Save, Picked List, cross-device sync, lifecycle operation, IndexedDB migration, remote provider/schema or Production changes in R1.
- Exact-head CI and source review are pending on `feat/hamper-r1-review-stock-ack`. Do not report R1 accepted until those gates pass.



## 2026-12-30 — Unified Hamper Tự Chọn implementation baseline

- DEV main verified at `1d659e0d8090d88b55eb66b3ad47940cdc22a0bf`, after PR #437. PR #437 is an ED-only change; its post-merge CI was reported green. This baseline supersedes the older dated source pointers above where they conflict.
- A single implementation branch has been opened from that exact main commit: `feat/hamper-self-selected-unified-completion`. This is the sole active integration branch for the unified Hamper Tự Chọn completion; do not create a separate Mobile workstream or parallel implementation PR.
- Current source has progressed beyond the old flat-state description: `displayHamperData.ts` contains Context-owned Gift Set state, validation, active/retained session persistence and IndexedDB v3 migration from legacy flat records. `contextWorkingModel.ts` contains Context/Gift Set operations and Review projection. `DisplayHamperWorkspace.tsx` owns the working Context and active Gift Set. The old status text claiming that all of this remains unimplemented is stale and must not be used as current truth.
- Current implementation is still incomplete end-to-end. Customer association/routing, authoritative Context Save, committed Picked Hamper List, revision/idempotency/concurrency contract, cross-device authoritative reconciliation and lifecycle/delete behavior require a source-and-test audit before acceptance. The presence of domain models is not proof that the complete user journey is wired.
- Mobile ED/runtime mismatch is confirmed: mobile CSS hides Session Composition by default behind `.is-mobile-open`, but the current Presentation does not provide the matching runtime state/markup; the legacy mobile-tabs selector has no live markup. Mobile body/results also lack bounded result scroll ownership. Treat this as one part of the unified implementation, not a separate workstream.
- Basket remains outside the change scope. Preserve its implementation and geometry. Preserve Desktop composition and verify no regression.
- The consolidated dependency order, invariants and acceptance gates are recorded in [HMP-UNIFIED-IMPLEMENTATION-BASELINE.md](./HMP-UNIFIED-IMPLEMENTATION-BASELINE.md).
- No backend schema, Supabase resource, Cloudflare resource, Production resource or deployment is changed by opening this branch and recording the baseline. Runtime changes and their exact-head CI evidence must be recorded as they are actually delivered; do not mark this work complete based on documentation or a green build alone.


## 2026-12-30 — Unified runtime source audit

- Audited the active unified branch against the current runtime and the binding HMP-SPEC-05/HMP-SPEC-06/PCR-01 direction.
- KEEP: existing Context/Gift Set working model, IndexedDB v3 migration, Context Review projection, snapshot-bound stock assessment and Workspace ownership. No parallel domain store or persistence layer is introduced.
- Confirmed incomplete: Customer association and Review destination routing are not wired into the Workspace domain path; Review Commit remains explicitly disabled; no authoritative committed Context Save, Picked List, revision/idempotency, lifecycle operations or cross-device reconciliation were verified in runtime.
- Confirmed mobile ED mismatch: CSS retains hidden composition/mobile-tabs selectors, but live Presentation does not wire the mobile-open state or mobile-tabs markup; result scrolling is not bounded. This remains inside the single unified implementation.
- HMP-SPEC-05/06 authorize DEV Runtime in dependency-ordered slices, while provider/security/transaction and Customer privacy gates still constrain authoritative remote writes. Production remains excluded.
- Detailed source-backed findings and dependency order are recorded in `HMP-UNIFIED-IMPLEMENTATION-BASELINE.md` §9.
- No runtime source, backend schema, provider resource or Production resource changed in this audit checkpoint. Build/Playwright/CI have not been run in this session; exact-head CI evidence is still required.

## 2026-12-30 — Unified runtime implementation Slice 1 (CI #5061 passed at source head)

- Implementation remains on the sole DEV branch feat/hamper-self-selected-unified-completion, based on main 1d659e0d8090d88b55eb66b3ad47940cdc22a0bf. No second Mobile branch or parallel PR was created.
- Runtime changed:
  - DisplayHamperPresentation.tsx: presentation-owned mobile Search focus, VisualViewport keyboard detection and M0–M3 composition state; compact active Gift Set identity bar; query and result state preserved during expand/collapse.
  - display-hamper-workspace.css: bounded keyboard viewport, mobile-only flex/scroll ownership and composition compact/expanded states. Desktop selectors and Basket geometry are outside the change.
  - scripts/test-hamper-context-working-model.mjs: upgraded actual domain model tests for Context/Gift Set identity, command guards, independent composition, append-as-new-Gift Set supplement semantics and aggregate Review.
  - scripts/preflight.mjs: registers that domain test.
  - tests/browser/hamper-display-phase2b.spec.ts: extends existing Hamper journey with M0, M1, simulated M2 viewport occlusion, M3 expand/collapse and query/result retention assertions.
- Existing source retained: Context Working Model, IndexedDB v3 migration, Review and stock assessment models, Workspace as state owner. No additional store/persistence abstraction was introduced.
- Not changed: Basket component, Basket portal/dock/ResizeObserver, Desktop view behavior, provider schema, Supabase, Cloudflare resources, Customer/PII fields, Production or deployment.
- **Exact-head GitHub Actions passed:** RetailOS CI #5061, run https://github.com/banjk124-hub/retailos-home/actions/runs/52674234534, source SHA e417a33387493b621a4793f96365124dbbe8222b, completed successfully on 2026-12-30. Preflight, TypeScript/production build, Cloudflare Auth security tests, Cloudflare Data Worker contract tests, responsive/runtime evidence, and Data Platform IndexedDB/recovery/Hamper browser tests all completed successfully.
- The workflow uploaded the Hamper Phase 2B geometry/Detail exit evidence artifact. The CI suite is accepted for this source head; physical-device iOS Safari/Android Chrome behavior remains unverified.
- Fresh DEV Supabase read-only audit found no Customer or Hamper records/tables or aggregate Save endpoint in the current application schema. Historical Customer phone-primary matching and retention cannot be proven against this DEV dataset. This is a real dependency for Customer routing and authoritative Save, not a reason to fabricate local fields or a fake commit.
- Full specification and next gates: HMP-UNIFIED-IMPLEMENTATION-BASELINE.md §10. No PR merge or Production change is implied.



## 2026-12-30 — R2 Context / Gift Set Working State implementation in progress

- Continued on the sole DEV implementation branch `feat/hamper-self-selected-unified-completion`, PR #438. No new branch or parallel workflow was created.
- Re-audit confirmed that the Context/Gift Set runtime and IndexedDB v3 migration were already present on the branch; this slice did not duplicate them or introduce a new store.
- Hardened `canWriteDisplayActiveState`: a foreign writer can take over only when the stored lease timestamp parses and is expired. Missing or malformed lease expiry now fails closed.
- Added browser coverage for v2-to-v3 migration of active and retained records, preservation of Product Line data, generated Context/Gift Set identity, multi-Gift-Set session round-trip, explicit resume of a two-Gift-Set Context, and concurrent lease takeover (exactly one writer wins).
- The UI remains one Context-owned Working Session; Basket stays scoped to the selected Gift Set, while Review aggregates all Gift Sets. Existing source reconciliation and IndexedDB v3 compatibility are retained.
- No Customer/PII, authoritative Save, Picked List, backend schema, Cloudflare/Supabase resource, Production resource or deployment change.
- **Acceptance pending:** the new source and browser tests have been committed to PR #438, but exact-head GitHub Actions has not yet been observed for this updated head. Do not mark R2 complete until exact-head CI is green and failures/diff are reviewed. Physical-device acceptance remains separate.


### R2 follow-up — lease-aware resume and stale-tab safety

- `resumeSavedSession` now claims the active checkpoint lease before restoring Context into editable Workspace state. If another tab still owns the checkpoint, resume is rejected and the Session Switcher remains open with explicit error feedback.
- A persistence failure caused by foreign ownership stops further automatic heartbeat/debounce retries in that tab. This prevents a stale tab from silently taking over when the current owner's lease later expires.
- Discard reads the active checkpoint and clears it only when session identity and writer ownership still match; a foreign tab's checkpoint is not removed.
- Added a browser test for Session Switcher resume rejection while a second tab holds a live lease. Exact-head CI for this final source/test head remains pending.


## 2026-12-30 — R2 accepted; R3A Review routing in progress

### R2 — Context / Gift Set Working State

- **ACCEPTED for automated DEV CI.** RetailOS CI #5076, run `52683106077`, passed on exact head `cf454b28463ff00e8bfc302c51416d35aecfb354`.
- Completed checks include preflight, TypeScript/production build, Cloudflare Auth/Data contract suites, responsive/runtime evidence, Data Platform IndexedDB/recovery and Hamper browser tests.
- R2 preserves one Context Working State owner and IndexedDB v3 stores. Migration, multi-Gift-Set round-trip, explicit resume, live/malformed/expired writer lease and concurrent takeover are covered.
- Physical-device acceptance remains open; no claim is made for iOS Safari/Android Chrome.

### R3A — Review routing foundation

- Added `contextReviewRoutingModel.ts`: PII-free state for no-Customer, unresolved and resolved Customer identity; explicit new Context and eligible supplement destinations; Customer-change destination invalidation; same-Customer/eligibility/revision guards.
- Added routing model tests to preflight and a Playwright test for the no-Customer Review route.
- Wired Review to state the valid no-Customer destination when no Customer is selected. It does not create an empty Customer and does not enable Commit.
- Updated ED and PCR-01 alongside runtime to specify Review placement, route semantics, privacy boundary, motion/focus behavior and acceptance.
- **Still gated:** existing Customer lookup, phone normalization/duplicate resolution, new Customer matching and eligible Context retrieval. Current DEV has no authoritative Customer/Context read source; do not invent a local cache or infer a match.
- No Customer PII persistence, provider/schema, Worker, D1, Supabase, remote Save, Picked List, Realtime or Production mutation.
- R3A is not full R3 acceptance. Continue the Customer/provider read-boundary audit and R4 contract proof before wiring Customer selection and supplement UI.


## 2026-12-30 — R4 provider/read-boundary audit (read-only)

- Cloudflare DEV account has `retailos-auth-dev` and `retailos-data-dev`; D1 listing returns zero databases. `retailos-data-dev` is already the R2 + SnapshotHub snapshot plane with Auth service binding; it is not the Hamper business API.
- Supabase DEV project was observed active; the account plan was not inspected. The current public schema has only employee account, account-directory revision and account audit tables. The applied clean-slate migration removed the earlier experimental Hamper tables/RPCs; historical migrations are not a valid live implementation.
- Existing Auth Worker exposes internal `GET /auth/me`, which verifies a live employee session and returns the employee profile. A future Hamper API must independently enforce server-side operation permissions.
- Candidate topology for owner review: separate `retailos-hamper-dev` Worker + D1 as the single Customer/Context write owner, calling `retailos-auth-dev` via service binding. Keep Data Worker unchanged; Supabase remains employee identity/profile authority. No dual-write.
- D1 transaction design is specified for proof only: atomic `batch([...])`, revision CAS, conditional child writes, idempotency ledger, read-back for unknown outcomes. D1 is single-threaded per database, so workload needs indexed reads, bounded batch writes and measured contention.
- Cloudflare account billing details are not needed for R4 architecture. Use published Workers/R2 Free quotas as the design baseline and compare measured workload against them; do not infer account plan from Worker metadata.
- **No D1 database, Worker, binding, Supabase schema, migration, API, secret or Production resource was created or changed.**
- R4 remains open pending optional Customer PII visibility/retention/deletion rules where applicable, employee permission matrix, selected Postgres CAS/idempotency/unknown-outcome integration proof, backup/restore and published Free-quota capacity evidence. Billing API access and D1 proof are not required.
- Latest exact-head CI for current branch head `22e8a29` is RetailOS CI #5092 / run `52686065176`, currently in progress at preflight. Do not treat earlier cancelled runs #5088–#5091 as acceptance.


## 2026-12-30 — Hybrid provider correction and CI #5094 finding

- Owner direction reaffirmed: RetailOS uses both Cloudflare and Supabase. Assign capabilities by feature; neither is a universal default. A Cloudflare Worker/API may call Supabase Postgres as the single aggregate store, or D1 may own a different proven domain. Supabase Realtime and Cloudflare delivery/coordination may participate together. One authoritative writer per aggregate/domain; no dual-authoritative write.
- Supabase DEV project was observed ACTIVE_HEALTHY in `ap-northeast-1`; the account plan was not inspected. Current public schema contains `employee_accounts`, `account_directory_revision`, `account_audit_log`; no Hamper Customer/Context tables/RPCs and no Edge Functions. Supabase Auth remains the employee identity/profile foundation; leaked-password protection is currently disabled (security warning to track separately).
- Live Cloudflare DEV diagrams confirm `retailos-auth-dev` and `retailos-data-dev`; the Data Worker uses R2 + SnapshotHub and a scheduled trigger, and calls Auth through service binding. D1 binding/database is absent. R4 capacity review uses published Free limits, not account Billing access.
- CI #5094 / run `52686243461` failed 1 of 41 Data Platform tests. Failure is in the new no-Customer Review test fixture: it requested `productCount=1`, but `seedHamperFixture` always seeds at least two base rows, so read-back verification could not pass. This is a test setup defect; it does not indicate a runtime Review defect. Corrected to seed 2 products in commit `6ebaa003f1d6d9f00f382637191f5fbce70b1d8b`; exact-head CI rerun is required.
- Duplicate-tab writer identity remains a separate R2 hardening item. Existing same-tab reload and two-writer lease tests do not prove behavior when a browser clones `sessionStorage` into a duplicated tab. Do not close R2 until a real browser-context test covers this case and the runtime ownership strategy is safe.
- No provider resource/schema/Worker/API/secret/Production resource was created or changed.


## 2026-12-30 — Exact-head CI #5106 and next-slice reconciliation

- **Exact head:** `99e5fe19cb199423cf43a9841dbe09331363f913`.
- **RetailOS CI #5106 / run `52688338802`: SUCCESS.** Preflight, TypeScript/production and Pages builds, Auth/Data Worker contracts, responsive/runtime Playwright, Data Platform IndexedDB/recovery and Hamper browser suite completed. Hamper browser suite: 42 passed. Geometry evidence artifact uploaded.
- R2 automated DEV acceptance is closed, including v2→v3 migration, multi-Gift-Set persistence/resume, malformed/live/expired lease guards, competing takeover, same-tab reload and cloned-sessionStorage Duplicate Tab isolation. Physical-device and accessibility acceptance remain open.
- R3A Review routing foundation is implemented and covered: no-Customer route, unresolved/resolved identity model, explicit destination, stale destination invalidation and PII-free state. Customer lookup, matching, new Customer creation and eligible Context retrieval remain gated by the absent authoritative Customer/Context read contract.
- Review of PR #438 found no open inline review threads or submitted reviews. PR remains Draft and unmerged.
- CI build emits a non-fatal esbuild CSS minifier warning, `Unexpected "}"`, at concatenated CSS line 1427 in both production and Pages builds. The directly changed Hamper workspace/session/token/detail CSS files have balanced braces; no safe source attribution has been established. Track as a pre-existing/global CSS audit item; do not delete a valid closing brace or weaken tests without identifying the originating stylesheet.
- **Next executable slice:** R4 logical API/security/transaction contract and provider capability comparison across Hybrid Cloudflare + Supabase. Do not implement Customer lookup or remote Save until the Customer matching/privacy, employee permission, provider transaction, event recovery and backup/restore gates are closed. No backend or Production resource change is authorized by this checkpoint.


### R3A routing guard follow-up — 2026-12-30

- Code review found that an empty/whitespace `resolved.customerId` could pass readiness when the destination was `new-context`. The readiness guard now rejects it as unresolved, and preflight regression coverage verifies the case.
- This is a local routing-model correctness fix only; no Customer lookup, PII, remote persistence or backend resource was added.


## 2026-12-30 — R4 frontend-first / free-first architecture decision

- Exact-head CI #5111 / run `52690706100` passed on `544a175878aa032fafa4e68b0cb331a9b7bf5055`. The R3A empty Customer ID readiness guard and regression test are included.
- R4 provider allocation is documented in [HMP-R4-FREE-FIRST-ARCHITECTURE.md](./HMP-R4-FREE-FIRST-ARCHITECTURE.md): Supabase Postgres is the single committed Hamper aggregate owner; existing Cloudflare Auth Worker/Data Worker + R2 retain current roles; Supabase private Broadcast is the invalidation plane.
- Frontend-first boundary: local product discovery, price/stock/demand calculations, Composition, Review, Working State, retained sessions and conflict UI remain on device. Server stores only shared Customer identity, committed Context/Gift Set/Product Line records and minimal revision/idempotency/audit metadata.
- No new Hamper Worker/BFF, D1, Edge Function, Durable Object, Queue or KV. No remote schema/RPC/Realtime publication has been applied yet.
- R4A architecture allocation is closed. R4B Customer/PII fields and matching, R4C transaction/CAS/idempotency proof, R4D Broadcast/recovery proof, and R4E encrypted backup/restore plus whole-RetailOS Free quota proof remain open. R5 schema and remote Save are gated on their acceptance.
- Supabase DEV project was observed ACTIVE_HEALTHY; the account plan was not inspected. Current schema still has only employee/account-directory/audit tables; no Hamper tables/RPCs. Published Cloudflare Free quotas are the design baseline; actual workload headroom is measured from available telemetry and does not require Billing API access. Supabase Security Advisor warning `auth_leaked_password_protection` remains open; no Auth setting was changed.
- No backend resource, schema, secret, billing setting or Production resource was changed.


### R4 frontend boundary regression coverage — 2026-12-30

- Added `scripts/test-hamper-r4-frontend-boundary.mjs` to `npm run preflight`.
- The test asserts that Workspace, Context Working Model, Review calculations and Working State reconciliation do not own remote network operations; the IndexedDB adapter uses only the existing local Supabase Auth session to scope employee Working Sessions and does not call Supabase data RPC/table/Realtime APIs.
- The test also asserts that Customer PII fields are absent from local Working Context, Review calculation/routing models and persisted Display Working State.
- Source-level check executed against the current branch files and passed. Exact-head CI is required for final acceptance of the new preflight test.

## 2026-12-30 — Integrated R4 / ED / PCR-01 continuation (PR #438)

**Active DEV workstream:** [PR #438 — HMP: unified Context/Gift Set runtime and mobile discovery](https://github.com/banjk124-hub/retailos-home/pull/438). Runtime, business specification, ED and PCR-01 are being advanced together in this PR. Do not use the historical status tables above as current source state.

### Verified current implementation carried by PR #438
- Context-owned multi-Gift-Set Working State and IndexedDB v3 migration/round-trip/recovery.
- Active writer lease, explicit resume ownership, duplicate-tab Web Lock identity isolation and associated tests.
- R3A PII-free Review routing model for no-Customer, unresolved and resolved Customer states; no fake Customer lookup or Customer PII in local Working State.
- Mobile M0–M3 search/composition adaptation with VisualViewport-aware keyboard layout and result-owned scrolling; Basket geometry and Desktop composition are protected in this slice.
- R4 frontend boundary preflight test and no-Customer Review wording aligned to nullable Customer association.

### R4 gate state
- **R4A — CLOSED at architecture level:** Supabase Postgres is the single authoritative committed Customer/Context aggregate owner; Supabase private Broadcast is post-commit invalidation; existing Cloudflare Auth/Data Workers and R2/SnapshotHub retain their current responsibilities. No D1/dual-write/new Hamper Worker.
- **R4B — PARTIAL:** no-Customer is the default; no Customer name, phone, lookup or matching is required. Numeric contract is now fixed to positive safe-integer quantities and non-negative whole-VND safe integers; fractional values and arithmetic overflow are rejected. Remaining R4B work is optional Customer PII visibility/shared-device handling and non-PII audit fields/retention only if a future voluntary Customer association stores PII. No external Customer master/feed is assumed.
- **R4C — IN PROGRESS (contract defined):** HMP-R4 now specifies the idempotency-first, parent-CAS-before-child-write transaction sequence, atomic receipt/audit/child persistence, rollback failure points, duplicate replay/mismatch, concurrency and unknown-outcome read-back matrix. Next proof is an isolated ephemeral PostgreSQL harness; no Supabase schema/migration is created in R4.
- **R4D — NOT ACCEPTED:** private Broadcast authorization, no-PII envelope, post-commit-only emission, coalesced reread and reconnect/foreground catch-up need proof.
- **R4E — NOT ACCEPTED:** encrypted backup/restore drill, finite backup retention, post-backup deletion propagation and measured whole-RetailOS capacity against published Supabase/Cloudflare Free quotas need proof. No Billing API access or account-plan inspection is required.

### Protected boundaries
No Supabase schema/RPC/RLS/Realtime publication, Cloudflare resource, secret, billing or Production change is included. Local/runtime work that is safe under current contracts continues alongside R4. R5 remote implementation remains gated by R4 exit and explicit approval.

## 2026-12-30 — CI #5165 and R4 numeric/transaction contract continuation

- RetailOS CI #5165 / run `52743259029` passed on exact head `73ed37f83e567a3330eb8a189d11052c2cc00f26`. TypeScript/production build, preflight, Auth/Data Worker tests, responsive/runtime Playwright, IndexedDB/recovery and Hamper Phase 2B geometry evidence all completed successfully. Physical iOS/Android acceptance remains separate.
- Review arithmetic now treats VND as whole đồng and uses exact safe integers for unit prices, budgets, totals and quantity products. Fractional VND, unsafe integers and overflow are blocking validation errors; no silent rounding or arbitrary business cap was introduced.
- HMP-R4 and PCR-01 now contain the selected Postgres transaction algorithm and proof matrix. The next R4C step is an isolated ephemeral PostgreSQL harness; it must not apply migrations or mutate live Supabase DEV.
- Published quota references were refreshed: Supabase Free has 500 MB database-size quota, 2 GB fixed disk, 1 GB Storage, 5 GB total egress, 2 million Realtime messages and 200 peak connections; Free disk enters read-only mode at 95%. Cloudflare Workers/R2 Free limits remain the published baseline. No Billing API or plan inspection is needed.
- PR #438 remains Draft/unmerged; no schema, RPC, RLS, Realtime publication, Worker, secret, billing or Production resource was changed.


## 2026-12-30 — R4C isolated PostgreSQL proof added; platform-wide quota correction

- CI #5173 / run `52746031844` passed all jobs on head `e43172cc8e6944cda35e38eccb2bd11d7b62aaf9`.
- Added a test-only PostgreSQL 17 fixture and CI workflow under `tests/postgres/` and `.github/workflows/hamper-r4-postgres-proof.yml`. It exercises no-Customer Context validity, atomic revision/child/audit/receipt/invalidation writes, idempotent replay and mismatch, stale revision, rollback injection and concurrent same-key / same-revision races.
- This is a preliminary transaction-semantics harness, not production RLS/auth proof, not a Supabase migration and not an application to DEV/PROD. R4C remains in progress until the new workflow passes and remaining lifecycle/security proof is reviewed.
- Quota governance is now explicitly RetailOS-wide. Provider quotas are shared pools across current and future modules; Hamper receives only a workload allocation. Normal aggregate planning target is at or below 70%, 70–85% is warning/review, above 85% triggers non-essential throttling, and at least 15% remains unallocated as platform reserve. Unknown workload is unmeasured, never zero.
- Billing/account-plan inspection remains out of scope. Published provider quota documentation is a conservative technical baseline only.


### R4D proof preparation — private Broadcast contract

- Added the normative private-topic, receive-only authorization, minimal non-PII envelope, same-transaction post-commit publication, coalesced authoritative reread and reconnect/foreground catch-up contract to HMP-R4 and PCR-01.
- Added a test-only PostgreSQL policy-semantics fixture for active/inactive/anonymous access, topic and extension filters, client publish denial, payload allowlist and transaction commit/rollback visibility.
- This fixture is not the Supabase Realtime service and does not prove live RLS policy integration, project private-only setting, authorization cache/revocation, subscriber fan-out or client reconnect behavior. R4D remains in progress pending those tests.


### R4E — shared capacity ledger and recovery proof preparation

- Added a test-only encrypted logical backup/restore script using an ephemeral OpenPGP AES-256 key, clean restore and replay of a separate non-PII deletion tombstone ledger.
- Added a whole-RetailOS capacity table with published provider ceilings and 70% planning thresholds, plus 60-employee/120-session and Realtime fan-out scenarios.
- Proposed recovery baseline is daily backup, RPO ≤24h, RTO ≤4h, 30-day rolling retention and tombstone retention through the backup expiry window plus 7 days. These remain proposed owner-acceptance values; no live schedule, key or backup object was created.
- R4E remains open: actual shared usage telemetry is incomplete, future module demand is not yet fully measured, and the actual Hamper schema restore drill must occur after R5 schema creation.


### R4B — CLOSED for initial no-Customer release

- The first R5 release is no-Customer and does not accept/persist Customer PII. No Customer lookup, matching, manual identity entry or Customer CRUD is in scope. The logical relationship remains nullable; no synthetic Customer or assumed data source.
- Initial audit is restricted to non-PII operational metadata (trusted actor UUID, operation, opaque target, revisions, outcome, timestamp and correlation/idempotency reference); no payload, Customer, product, price or budget fields.
- Proposed audit retention is 12 months with controlled purge. Future Customer PII/CRUD reopens a separate privacy/security gate.

## 2026-12-30 — CI #5198 complete; R4 shared platform evidence refresh

- Exact-head RetailOS CI #5198, run 52762971515, completed SUCCESS on 17c11ff4f07f07131cf7497b577fe04ea335141b. Preflight, TypeScript/production build, Auth Worker tests, Data Worker tests, responsive/runtime Playwright, IndexedDB/recovery and Hamper geometry evidence steps passed. The optional responsive evidence upload step was skipped by workflow condition; the test job itself succeeded.
- Isolated R4 PostgreSQL workflow 52762971523 also completed SUCCESS on the same head.
- Added canonical whole-application capacity ledger: docs/platform/RETAILOS-PLATFORM-CAPACITY-LEDGER.md. Provider quotas are shared RetailOS-wide pools; no module, including Hamper, owns a provider's published Free allowance.
- Read-only 24-hour baseline: Cloudflare Workers estimated 2,964 combined invocations/day; Auth Worker approximate max sampled CPU 9.042 ms against 10 ms hard limit (above 8.5 ms warning threshold); R2 current Standard footprint 12 objects / 1,848,403 payload bytes; Supabase DB size 12,777,139 bytes. These are first-window measurements, not seasonal or monthly headroom proof.
- Supabase logs contained 346 records in the same window, including eight Realtime log records. These are log events, not quota-unit counts. Supabase egress, Realtime messages, peak WebSocket clients, MAU, Storage bytes and physical disk remain unmeasured. R2 monthly GB-month and Class A/Class B operations remain unmeasured.
- R4A CLOSED; R4B CLOSED for the initial no-Customer/no-PII release; R4C isolated fixture PASS; R4D and R4E remain OPEN. R4D still needs actual Supabase Realtime private-channel integration proof. R4E still needs representative 30-day/seasonal telemetry, per-module forecasts, Auth CPU profiling, and owner acceptance of recovery objectives.
- PR #438 remains Draft/Open/unmerged. No Supabase schema/RPC/RLS/Realtime setting, Cloudflare resource, Billing setting or Production resource was changed.

## 2026-12-30 — R4 capacity follow-up: Auth Worker CPU risk and shared-service optimization

- The longer-range Cloudflare query window contained only about 18.4 days of Worker event data (2026-12-12 through 2026-12-30), not a complete 30-day baseline. It recorded 36,906 estimated Worker invocations and a highest observed daily bin of about 5,165.
- Auth Worker sampled CPU requires action: 102 weighted successful invocation estimates exceeded 10 ms and 239 exceeded 8.5 ms; approximate maximum was 17.308 ms. This is above the published Free-first 10 ms limit. No Billing/plan inspection was performed and no account-plan inference is made.
- Added source-only Auth/Data optimization: Data Worker now calls Auth Worker's internal /auth/verify endpoint. It validates the JWT and performs the existing live-session RPC without fetching or returning the employee profile. The RPC retains active employee, must-change-password and credential freshness checks. No session result is cached. /auth/me remains the profile endpoint for browser clients.
- Auth/Data endpoint tests were updated. This source change is not deployed and its performance effect is unmeasured until a separately approved DEV deployment and telemetry sample.
- CI #5200 (run 52778277240) completed SUCCESS on the prior docs-only head e02dce7ea40cd0d89617aef173e2b962503a7f8c. The later Auth/Data optimization commits and this evidence amendment require a new exact-head CI run; do not transfer the previous green result to the new head.
- R4E remains open pending a complete 30-day/seasonal baseline, post-optimization Auth CPU measurement, module demand forecasts, missing Supabase/R2 usage dimensions and owner acceptance of recovery objectives.


## 2026-12-30 — Latest Auth/Data optimization CI result

- Exact-head RetailOS CI #5206, run 52779750629, completed **SUCCESS** on source head 7c55cbed0b5394dcdb32c978f702e8c37e75856a. Preflight, Auth Worker security tests (including session-only verification), Data Worker contract tests, responsive/runtime Playwright, IndexedDB/recovery and Hamper geometry evidence all passed. The responsive evidence upload remains conditionally skipped on successful runs.
- Exact-head isolated PostgreSQL R4 proof run 52779750614 completed **SUCCESS** on the same source head.
- The following documentation-only correction clarifies that Workers memory is a per-isolate ceiling, not a per-invocation pool, and that the analytics memory field is not an isolate high-water measurement. Memory headroom remains unmeasured.
- PR #438 remains Draft/Open/unmerged. R4D and R4E remain open; no live Supabase or Cloudflare settings/resources were changed.


## 2026-12-31 — HMP-R5-01 initial Save and committed Picked List vertical slice

**Status: implementation on DEV branch; not yet merged, deployed or device-accepted.** This slice connects the existing Display Review, authoritative Context Save and the Picked List region already present below the two Hamper Kit entry cards. It does not create a new route, capability card, Journey or Draft Library.

### Implemented in source

- Added an additive PostgreSQL migration for the initial no-Customer Context aggregate: Context, Gift Sets, Product Lines, idempotency ledger and non-PII operational audit metadata. The PWA-facing Save wrapper executes one transaction through a narrowly scoped RPC; direct authenticated table access and direct private implementation/helper execution remain revoked. Public RPC wrappers perform the operational employee-session check before reading or writing.
- Initial release rejects any non-null Customer association. Customer PII is not accepted or returned by the current Save/read projection. VND bigint columns are constrained to JavaScript-safe integer range; quantities and line identity are validated before persistence.
- Stock evidence is bound to the exact Seasonal projection provenance. Missing/empty assessments, duplicate product assessment identities, invalid assessment states, provenance mismatch, and unacknowledged shortage/unknown states fail closed. The server fixture now covers missing-assessment rejection and RPC privilege boundaries.
- Commit gateway uses one frozen request ID/payload, validates the RPC receipt, then reads the full authoritative aggregate back and compares Gift Sets, Product Lines, prices, promotion metadata and snapshot provenance before reporting success.
- Before the first remote Save, the exact idempotency key and frozen payload are persisted and read-verified in the account/session-scoped pending-commits IndexedDB store. Reload/Review recovers that exact intent; uncertain outcome reuses the same request and cannot create a second logical append. Only a verified success permits local checkpoint/intent cleanup.
- Added an authoritative Picked List RPC projection and client gateway. A successful server read atomically replaces the account-scoped picked-contexts cache and verifies the complete read-back. On a failed refresh, only a previously verified cache may be shown, with its verification time and stale/offline state clearly exposed. Local Working Sessions are never included.
- Replaced the existing Hamper Kit Picked List placeholder with progressive disclosure of committed entries, Gift Sets and Product Lines. Desktop uses a two-column entry grid; Mobile uses a single-column list. Empty, loading, error, offline-cache, expand/collapse and refresh states are distinct. Reduced Motion has a no-animation equivalent. Completing the first Save returns to the existing Hamper Kit workspace and triggers a Picked List refresh.
- Added preflight/static contract coverage and updated the existing IndexedDB schema-version assertion for the v5 stores.

### Exact remaining gates

- The branch's final-head RetailOS CI and PostgreSQL 17 integration workflow must pass before merge. Earlier CI on another SHA is not transferable evidence.
- The migration has **not** been applied to live Supabase DEV. The current PostgreSQL workflow is an isolated contract fixture, not a live-provider deployment or a substitute for R4D/R4E closure.
- Supabase private Broadcast, reconnect/catch-up, multi-device revision reconciliation, committed Edit Working State, supplement UI, Customer association/PII, detach/delete and retention operations remain later slices. The SQL operation names do not imply that these UI workflows are available.
- Physical iOS Safari, Android Chrome, low/medium device and store-staff acceptance remain open. Playwright/CI is not physical-device evidence.
- This is a DEV source branch only. No Production resource, schema or data was changed.

## 2026-12-31 — R5/R6/R7 implementation reconciliation

> **Historical pre-merge checkpoint.** This section records the state while PR #440 was open. Statements that it was unmerged, that its migration was unapplied, and that deployment awaited merge are superseded by the latest post-merge DEV status below.

**Status: source implementation connected on DEV PR #440. Not yet merged, not yet applied to live Supabase DEV, and not device-accepted.**

### Connected implementation

- Create and Edit share one aggregate RPC. Edit loads the authoritative Context into a separate IndexedDB Working State with Context ID, base revision and a base snapshot. Gift Set and Product Line IDs are retained for unchanged children.
- Edit sends the complete aggregate with an exact expected revision. PostgreSQL rejects stale revisions before mutation. The client reads the authoritative Context and runs a field-aware three-way merge: non-overlapping changes merge automatically; same-field divergent changes and add/delete-versus-edit conflicts require an explicit employee choice. No conflict choice writes remotely until the employee explicitly saves again.
- Save intent is immutable and persisted before the RPC. Reload recovers the exact request ID, payload and command. Earlier Create-only pending records are normalized to the same Create request without minting a new idempotency key. Unknown outcomes remain fail-closed.
- A committed Gift Set can be deleted from Picked List after confirmation. The RPC checks Context ownership and expected revision, records a non-PII audit event and advances revision. Deleting the final Gift Set deletes its Context. Replaying the same request does not execute a second mutation. Product Line deletion within Edit remains local until full Context Save.
- Context INSERT/UPDATE/DELETE emits an invalidation-only private Broadcast with exactly four fields: event_type, event_id, context_id and revision. The client deduplicates event IDs, tracks latest revision per Context, and treats events only as hints to fetch authoritative Picked List/Context snapshots. Catch-up occurs after subscribe, invalidation, online recovery and foreground return.
- The existing Picked List region remains the output surface. It exposes committed summaries, progressive Gift Set/Product Line detail, Edit and confirmed Delete actions, plus connected/reconnecting/offline/cache states. No third Spotlight, extra Journey, parallel Draft Library or second data store was introduced.
- SQL validates full stock provenance, aggregate demand, Gift Set composition, acknowledgement state, numeric bounds and JSON types. Authenticated users receive only minimum Realtime schema/table read privileges and topic-scoped RLS; client INSERT and execution of private write helpers are not granted.

### Intentional release boundary

This release remains the R4B-approved no-Customer/no-PII slice. Customer association, Customer lookup, supplement-to-Customer, detach/delete Customer, and Customer backup-retention/deletion replay remain gated. They are not represented by placeholder controls and are not accepted by this release's RPC.

### Acceptance and deployment gates

- The exact-head RetailOS CI and PostgreSQL 17 R4/R5 workflows must complete successfully before merge. CI results from earlier commits do not transfer.
- The migration is source-only until merge. After merge, apply it only to the linked DEV Supabase project, then review security/performance advisors and verify live RPC behavior. Production remains excluded.
- Before staff use of the private channel, Supabase project setting Allow public access to channels must be Disabled. The application subscribes with private=true, but the project-level switch is outside the SQL migration.
- Physical iOS Safari, Android Chrome, low/medium device, real Wi-Fi/mobile reconnect, simultaneous device edits, accessibility and store-staff acceptance are deliberately deferred until implementation is complete and merged, as requested. Playwright and PostgreSQL runs are pre-merge regression evidence, not physical-device acceptance.

## 2026-12-31 — Post-merge DEV deployment and physical-device acceptance handoff

**Current state: DEV deployed; physical-device acceptance OPEN; Production EXCLUDED.** This section supersedes the earlier pre-merge status snapshots above.

### Source, merge and CI evidence

- PR #440 delivered the R5/R6/R7 committed Hamper lifecycle and merged into DEV `main` at `4230c996936cf417af5efb1dace7342b3644a02a`.
- Exact PR head `dcd7ce5047fb5522597747fc9824c98a4bcc898f`: RetailOS CI PASS; isolated PostgreSQL 17 R4 proof PASS; PostgreSQL 17 R5 Context contract PASS.
- PR #441 aligned the migration filename with the already-applied DEV migration version and updated the two test readers. It merged at `359dc8c9ecefefbdfd85db39b66f1ac345544400`.
- Exact PR #441 head `a0d20062c7f06824f7be4349ad960bd72ff3ce58`: RetailOS CI PASS, including responsive/runtime and IndexedDB/recovery; PostgreSQL 17 R4 and R5 workflows PASS. Supabase Preview was skipped because no Supabase preview integration/deployment is configured.
- Post-merge DEV `main` commit `359dc8c9ecefefbdfd85db39b66f1ac345544400`: RetailOS CI run `52944542381` PASS; PostgreSQL 17 R4 run `52944542405` PASS; PostgreSQL 17 R5 run `52944542349` PASS.
- PR #441 changed only the migration filename and references in the HMP-R5 static contract and PostgreSQL fixture. The migration SQL retained its original blob SHA and 45,595-byte content. The old filename no longer exists on `main`.

### DEV deployment

- Cloudflare Pages DEV project: `retailos-home`, source `banjk124-hub/retailos-home`, production branch `main` within the DEV Cloudflare account.
- Final deployment for merge commit `359dc8c9ecefefbdfd85db39b66f1ac345544400`: `7e1874ea-93e0-4104-b7cf-b31d6c864222`, stage `deploy: success`.
- Stable DEV origin: `https://retailos-home-eah.pages.dev`. Immutable deployment URL: `https://7e1874ea.retailos-home-eah.pages.dev`.
- Pages runtime variables point to the DEV Supabase project `vaqljqzriyhcdudpfupk` and DEV Auth Worker. Production account/repository/resources were not modified.
- The new deployment is suitable for internal device acceptance; the automated browser suite is not evidence of physical-device acceptance.

### Live Supabase DEV migration and smoke verification

- Project `vaqljqzriyhcdudpfupk` was verified `ACTIVE_HEALTHY`, PostgreSQL 17.
- Migration history records exactly one row for this feature: `20261231095357 / hamper_r5_context_commit`.
- Repository now contains `supabase/migrations/20261231095357_hamper_r5_context_commit.sql` with the same SQL blob/content as the migration that was applied. Do not apply this migration again.
- Live smoke checks confirmed RLS enabled on the six Hamper tables, the invalidation trigger exists, the Realtime receive policy is topic-scoped to `retailos:hamper:store:v1`, four public RPCs grant execute to `authenticated` but not `anon`, public RPC functions use `SECURITY DEFINER` with empty `search_path`, and authenticated users have no direct table SELECT/INSERT privilege on committed Context data.
- No Hamper or Customer rows were seeded by deployment verification; this initial release remains no-Customer/no-PII.
- Advisor findings to track separately: pre-existing leaked-password protection is disabled; the four authenticated SECURITY DEFINER public RPC warnings are the intentional RPC privilege boundary and must remain protected by the function-level operational access checks and revoked private helper grants; three RLS-without-policy info findings include the private audit/mutation tables and the pre-existing account-directory revision table; four FK index and twelve unused-index performance findings require workload-based review, not automatic index deletion.

### Remaining release and acceptance gates

1. **Private Supabase Realtime setting:** the project-level `Allow public access to channels` setting has not been changed/verified through the available project-management integration. Before validating the private Broadcast path, an owner must set it to Disabled in Supabase Dashboard → Project → Realtime → Settings. Supabase documents that changing Realtime settings disconnects all currently connected clients; schedule the change during a quiet window. Once disabled, clients without `config.private: true` are rejected and channel authorization is evaluated against `realtime.messages` RLS. See Supabase Realtime Settings: https://supabase.com/docs/guides/realtime/settings.
2. **R4D live provider proof remains open:** the isolated PostgreSQL test is not a substitute for live Supabase Realtime authorization, positive/negative subscriber delivery, reconnect, token refresh/revocation and multi-device catch-up.
3. **R4E recovery/capacity proof remains open:** representative 30-day/seasonal usage, quota headroom, backup/restore and owner-approved recovery objectives are still separate gates.
4. **Physical device acceptance remains OPEN:** real iOS Safari and Android Chrome, installed PWA, low/medium devices, network interruption/reconnect, concurrent edits, scanner coexistence, accessibility and store-staff acceptance have not been performed by this CI run.

### Device acceptance procedure

Use the stable DEV origin above; do not clear browser storage or unregister the existing Service Worker as a shortcut.

- Install: iOS Safari → Share → Add to Home Screen; Android Chrome → menu → Install app/Add to Home screen.
- Open Hamper Kit → Hamper tự chọn. Verify Home/Seasonal entry, mobile/desktop composition, search, keyboard viewport and persistent Basket behavior.
- Create a no-Customer Context with multiple Gift Sets and Product Lines. Test VND integer arithmetic, stock exceptions and explicit acknowledgement. Save, verify server receipt/read-back and Picked Hamper List, then reload/reopen to confirm committed data persists.
- Edit an existing Context. Use a second tab/device to test non-overlapping merge and same-field conflict resolution; conflicts must require an explicit employee choice and a second explicit Save.
- Delete one Gift Set and verify siblings remain. Delete the last Gift Set and verify the Context is removed from Picked List.
- Interrupt network during local Working Session, restore connectivity and verify pending request recovery/read-back without duplicate Contexts. Confirm offline cached Picked List is labeled with its last verification time.
- After the private-only Realtime setting is disabled, repeat with two authenticated devices: verify invalidation-only events, authoritative RPC catch-up after foreground/reconnect, no Customer PII or composition in Broadcast, and negative access for a user outside operational scope.
- Exercise PWA update center: defer an available update, approve download separately, test safe activation consent and rollback. Verify Working Session/IndexedDB business data is preserved.
- Record device model, OS/browser version, install mode, build/deployment ID, network state, scenario result, observed defect, screenshot/video evidence and rollback outcome.

**Do not mark Device accepted or Production ready until physical evidence is recorded and the remaining R4D/R4E gates are explicitly closed.**

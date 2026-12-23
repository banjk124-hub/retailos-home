# VS-01 Closure — Runtime-backed technical record

**Status:** CLOSED for the VS-01 scope delivered on DEV `main` at `77c7c0f0ff534b5f4af6c304c5cc93ac0feeae1a` (2026-12-23).  
**Scope:** Hamper Display experience foundation and Design Exploration follow-through represented by the current runtime: Product Discovery, Quick Add, Product Detail, Basket composition, platform-specific layout/scroll ownership, focus return and browser regression evidence.  
**This record is based on current source and merged PRs, not on older VS documentation.** Earlier ED/VS records remain historical where they conflict with this runtime record.

## 1. Closure baseline

- Repository: `banjk124-hub/retailos-home`, DEV `main`.
- Baseline: `77c7c0f0ff534b5f4af6c304c5cc93ac0feeae1a`, merge PR #423.
- Exact-head GitHub Actions push run: [RetailOS CI #4793 / run 51351027404](https://github.com/banjk124-hub/retailos-home/actions/runs/51351027404) — **SUCCESS**.
- This establishes CI success for this exact commit. It does not establish physical iOS/Android device acceptance.

## 2. Runtime contract now present

### Product Discovery and Quick Add

- Search result cards are the primary product-inspection trigger; the nested Detail control and inline quantity stepper were removed from the result card.
- Quick Add is a separate action on the card and stops propagation so it does not open Detail.
- Quick Add is disabled when the product cannot be added, while an add is in progress, or when that product is already in the Basket.
- Add-time validation reads the latest authoritative product row by identity rather than forcing a full catalog reconciliation before every add.
- If validation rejects a stale/unavailable/ambiguous product, background catalog reconciliation is allowed and the Search projection can refresh.
- Quantity changes remain owned by the Basket; Product Detail retains its own quantity control for the add action.
- Desktop and Mobile have separate Search result presentation components/styles while retaining the shared product/business state.

### Product Detail and Basket lifecycle

- Workspace remains the business-state owner for product lines, quantities, validation and Working State.
- One persistent Basket React instance is moved between Dock and Detail portal outlets; the handoff does not create a second Basket state owner.
- Detail close returns focus to the invoking Search Card by stable product identity, with Search input fallback if the row no longer exists.
- Desktop Basket has a bounded shell with three vertical ownership regions: summary, independently scrollable product lines, and a persistent Review footer.
- In Search, the collapsed Desktop Basket is a compact, content-sized, visually flat summary. It does not reserve a full-height panel or contribute hidden panel height.
- Explicit expansion promotes the same Basket into a raised surface that occupies the available workspace track. A paint gutter is reserved so its elevation/shadow is not clipped.
- Desktop Detail-context Basket uses the same bounded panel/scroll/footer principle.
- Mobile remains a separate composition; Desktop CSS rules are not treated as its layout contract.

### Layout and scroll ownership

- Search results own their bounded scrolling region.
- Desktop workspace allows the sibling Basket elevation to paint beyond its grid track while the result list remains bounded inside the catalog region.
- Basket line content scrolls independently; summary and Review footer remain visible.
- The recent Desktop adjustments reduce non-task vertical spacing to give Product Discovery more useful space, especially on shorter viewports.
- The Search/Basket compact-to-expanded transition changes presentation of one Basket state; it does not create a second data object or store.

## 3. Change lineage

| PR | Runtime outcome |
|---|---|
| #420 | Search card-first inspection, explicit Quick Add, action-time authoritative product lookup, stale rejection/reconciliation and Search interaction/scroll ownership |
| #421 | Desktop Basket bounded composition; line-list scrolling; persistent Review footer; interaction reachability after scrolling; Detail-context Basket alignment |
| #422 | Restored compact, flat, content-sized collapsed Search Basket; only explicit expansion creates the raised full workspace surface |
| #423 | Unclipped Desktop Basket elevation, reserved paint gutter and more useful Search vertical allocation |

Relevant source:
- `src/features/seasonal/hamper/DisplayHamperWorkspace.tsx`
- `src/features/seasonal/hamper/DisplayHamperPresentation.tsx`
- `src/features/seasonal/hamper/DisplayHamperSearchPresentation.tsx`
- `src/features/seasonal/hamper/displayHamperData.ts`
- `src/features/seasonal/data/seasonalCatalogCache.ts`
- `src/features/seasonal/hamper/display-hamper-basket.css`
- `src/features/seasonal/hamper/display-hamper-workspace.css`
- `tests/browser/hamper-display-phase2b.spec.ts`

## 4. Regression evidence

The Phase 2B browser suite includes coverage for:
- Search card opens Detail; Quick Add does not open Detail.
- Product add validation and stale product rejection/reconciliation.
- Detail close focus restoration to the invoking Search Card.
- Desktop Basket collapsed geometry and explicit expansion styling.
- Desktop Basket line-list overflow, wheel scrolling, access to the final line, quantity increase/decrease, removal and Review reachability.
- Detail-context Basket composition and interaction.
- Desktop Search result row geometry and no-overlap checks.
- Workspace/Basket paint boundaries and reserved elevation gutters.

CI uses Chromium with platform emulation and deterministic seeded fixtures. It is useful regression evidence for the tested journeys, but it is not physical-device evidence.

## 5. Closure boundary

**Closed:** the VS-01 runtime/design slice represented by the merged implementation above, including its source-level ownership contracts and current automated browser regressions.

**Not implied by this closure:**
- Physical iPhone Safari/PWA and Android Chrome/PWA acceptance.
- Full Tablet design/interaction sign-off.
- Comprehensive VoiceOver/TalkBack, keyboard and assistive-technology acceptance.
- Visual approval across all devices, viewport sizes and real data volumes.
- New Customer Hamper/order workflows, commit/realtime architecture or other broader Hamper business specification.

These are separate acceptance/workstream items; they must not be used to reopen the closed VS-01 scope without a reproducible defect or an explicit new requirement.

## 6. Documentation authority

This file is the current runtime-backed VS-01 closure record. Older VS-01/VS-01B/ED notes are retained as historical design provenance. Where their implementation status, Search/Basket interaction or platform geometry descriptions differ from this record and current source, this record plus current `main` source and exact-head CI evidence take precedence. This does not override application-wide ED or PCR-01 authority for unrelated concerns.

# HMP-VS-01B — Design Exploration 01: Product Discovery & Selection

**Status:** Initial exploration completed; no direction approved.  
**Parent gate:** HMP-VS-01A closed by PR #382.  
**Capability:** Hamper trưng bày (Display).  
**Exploration slice:** Enter Display → manual product discovery → result recognition → Product Detail Bottom Sheet → quantity → Add to Hamper → return to exact discovery context. Scanner is explored as a parallel high-intent entry into the same Product Detail, not as a separate business workflow.  
**No runtime implementation:** This document is an experience exploration artifact. It does not authorize UI code, dependencies, cache/schema changes or scanner-engine changes.

## 1. Exploration objective

Discover a strong product-discovery experience for a staff member assembling a physical Display Hamper from a large flat product catalog.

The experience must serve two different intents without confusing them:
- **I know something about the product:** type any fragment of information and identify the best candidate among approximate matches.
- **I have the physical product:** scan its barcode and reach the matching Product Detail directly.

The design must reduce the time between knowing/seeing a product and safely adding the correct item, while preserving the ability to inspect full information and return to the exact prior search context.

This exploration is deliberately limited to the first journey slice. It does not decide the final basket layout, full Display workspace, commit/review or all states across the feature.

## 2. Fixed business and platform contracts

These are not concept variables:
- Product source is Seasonal Derived Cache from `ton-gia`; no alternate source or ETL re-audit.
- Catalog is a flat list; no invented category/department taxonomy.
- Search accepts product name, barcode, Goldcode and other available source-derived recognition details; relevance-ranked approximate matches are required.
- Scanner uses the existing scanner engine and resolves a successful barcode directly to Product Detail.
- Product Detail is a Bottom Sheet and contains useful full product information, quantity and Add to Hamper.
- Search result content is contextual; Bottom Sheet content is more complete and hierarchical.
- Search results enter/update/retract smoothly; adding a product has localized “enter basket” feedback.
- Preserve query, result position, scroll and focus when returning from detail.
- Product image fields are not guaranteed to be packshots or populated.
- Stock zero blocks new selection; price and stock semantics remain governed by VS-01A.
- No fake data, no new scanner engine, no command-palette actions and no forced bulk-add workflow.
- ED motion does not wait for cache readiness. PCR-01 background work stays silent and never overwrites Working State.

## 3. Current-system audit — verified source findings

### 3.1 Existing scanner

The repository currently contains:
- `src/features/scanner/hooks/useScannerEngine.ts`: React bridge to the platform scanner session and camera lifecycle.
- `src/platform/scanner/universalScannerSession.ts` (referenced by the hook): platform session/decoder boundary.
- `src/features/scanner/components/BarcodeScanner.tsx`: Home-specific full-screen scanner presentation.
- `src/features/scanner/barcode-scanner-presentation.css`: Home-specific geometry and visual treatment.
- `src/shared/services/cameraSession` and scanner contracts: camera lease and lifecycle ownership.

The Home `BarcodeScanner` is not the Seasonal presentation to reuse unchanged. It is a Home-owned full-screen quick lookup surface with its own title, header, motion origin and close choreography. The scanner engine is the reusable asset; the Seasonal experience should own a dedicated presentation/adapter that consumes the existing engine and camera lease/lifecycle contracts.

**Provisional keep/tune boundary:**
- Keep the scanner engine, decoder/session, camera lease, symbology configuration, lifecycle/recovery and scanner feedback.
- Do not fork or rewrite the engine.
- Do not embed Home's `BarcodeScanner` as the Seasonal UI merely because it already exists.
- Design a Seasonal scanner shell/geometry around the existing engine hook. Before implementation, trace exact camera lease acquisition and lifecycle integration to ensure permission request occurs in the initiating gesture and close waits for the engine's terminal lifecycle.
- No source changes in this exploration.

### 3.2 Seasonal catalog

The existing Seasonal Derived Cache is a row-preserving local projection of `ton-gia`, retaining all 11 source columns and source/release/processor metadata. It reconciles changed rows and emits an invalidation event after a valid derived-cache commit.

This exploration assumes the Display feature will consume the committed Seasonal projection, then own a smaller search-optimized projection/index if measurements justify it. The design must not force a duplicate full catalog or full-catalog rendering. Search algorithm, index and cache schema remain technical decisions for VS-01E/implementation planning, not UI assumptions.

### 3.3 Existing Hamper runtime

VS-00 is implemented as the Hamper Kit workspace foundation. The Display product-discovery workflow, Display feature cache, Working State and Seasonal-specific scanner presentation do not yet exist. VS-00's Tết Hamper Atelier is a quality reference, not a layout template.

## 4. Design principles extracted from research

The inspected references suggest several useful principles, not ready-made UI prescriptions:

1. **Search results should be visibly connected to the input.** A result region that appears detached or changes the entire page makes query/result causality harder to follow.
2. **Relevance is more important than showing many suggestions.** Prioritize the best candidates and expose enough distinguishing attributes; do not flood the employee with a long undifferentiated list.
3. **Search and command palette are different tools.** A command palette launches actions; this task filters and identifies products. Do not add Cmd/Ctrl-K command-palette behavior by analogy.
4. **Compact and rich results serve different contexts.** Dense operational lookup favors clear text/metadata; rich media should appear only when reliable imagery materially helps identification.
5. **Progressive disclosure should follow decision depth.** Search result = recognize; Bottom Sheet = verify and decide; basket = operate on selected items.
6. **Mobile keyboard and result viewport compete for space.** The search experience must be designed with the on-screen keyboard visible, not just in a full-height static phone frame.
7. **Keyboard and assistive technology are part of search behavior.** Focus must remain coherent while results update; highlighted option and actual DOM focus should not be confused.
8. **Motion should preserve the result region's spatial stability.** Animate result entry/retraction and local state changes without shifting the search anchor or jumping scroll.

Sources and inspection limits are listed in §10.

## 5. Three materially different experience directions

The following are three distinct architecture/composition hypotheses, not cosmetic skins. All preserve the fixed contracts in §2.

### Direction A — Search-led Catalog

**Mental model:** “Find an item, inspect it, add it, continue searching.”

**Composition**
- Search is the dominant persistent control at the top of the Display discovery surface.
- Manual results appear directly below the field in a connected, smoothly updated result region.
- Results use a compact recognition row: product name first, then only the most useful distinguishing details for the current query.
- Product Detail rises as a Bottom Sheet over the current catalog context.
- On close/add, the sheet returns to the exact query, result position, scroll and focus.
- Scanner is a sibling action adjacent to the search field, visually distinct but not competing with the primary typing affordance.

**Interaction sequence**
1. Focus search.
2. Type any product clue.
3. Results update in place; top candidates are visually prioritized.
4. Select a candidate.
5. Bottom Sheet presents full useful product context, quantity and Add.
6. Add produces a localized product-to-basket motion; sheet may settle to a clear post-add state or dismiss according to prototype testing.
7. Employee continues from the preserved result context.

**Desktop**
- Broad central catalog column with a readable result width.
- Search stays anchored; result list can use the available vertical canvas.
- Basket may remain a compact persistent summary elsewhere in the workspace, but its final architecture is outside this exploration.

**Mobile**
- Search field remains immediately reachable above the result list.
- The on-screen keyboard must not bury the first useful result or the scanner affordance.
- Bottom Sheet uses a deliberate partial/expanded state only if it improves the product decision; avoid assuming a fixed height before content testing.

**Strengths**
- Lowest conceptual complexity.
- Strong match to repeated “search → inspect → add → search again”.
- Clear separation between recognition and detailed decision.
- Easiest to validate first and likely the safest baseline.

**Risks**
- If the employee needs to compare several candidates, a simple row may not provide enough context.
- If the employee repeatedly opens/closes detail, the result list can become a navigation bottleneck unless return continuity is excellent.
- A scanner button can become visually secondary if poorly placed.

**Best fit:** frequent item lookup where one product is identified at a time and query continuity is valuable.

### Direction B — Persistent Discovery Workbench

**Mental model:** “Search and compose side by side; every selection remains visible in the work context.”

**Composition**
- Desktop uses two coordinated regions: discovery on one side, current composition summary on the other.
- Search and result list remain visible while the selected basket updates.
- Product Detail remains a Bottom Sheet/overlay above the workbench, not a separate page.
- Scanner opens from the discovery region and returns to the same workbench.
- The workbench's composition summary is not designed in full here; only its role as persistent context is explored.

**Interaction sequence**
1. Search or scan from the discovery region.
2. Inspect the candidate in Bottom Sheet.
3. Add to Hamper.
4. The composition summary acknowledges the new line without replacing the discovery list.
5. Employee continues searching without navigating away from the current work context.

**Desktop**
- True split-pane workspace, with independent scroll ownership for catalog and composition.
- Resizable proportions are a research candidate only; avoid adding resizing complexity unless staff tasks justify it.
- The active search and basket are simultaneously visible, reducing context switching.

**Mobile**
- Do not squeeze two desktop columns into narrow side-by-side panes.
- Use one primary surface at a time with a persistent compact basket/total affordance, or a controlled switch between Discover and Basket. This choice requires prototype evidence.
- Bottom Sheet must account for keyboard, safe areas and compact basket affordance so layers do not compete.

**Strengths**
- Strong continuity between discovery and composition.
- Immediate visibility of what has already been selected.
- Potentially efficient when assembling many items and adjusting duplicates/quantities while searching.

**Risks**
- Desktop split can become crowded at common laptop widths.
- Mobile can accumulate too many competing layers: keyboard, search results, Bottom Sheet and basket summary.
- Requires clear scroll/focus ownership and more complex responsive behavior.
- The visible basket may distract from identifying the next product.

**Best fit:** long composition sessions with frequent cross-checking between the catalog and selected items.

### Direction C — Intent-first Scan & Search Dock

**Mental model:** “Start with how I know the product: type a clue or scan the physical item.”

**Composition**
- The arrival surface presents two explicit discovery intents: **Tìm theo thông tin** and **Quét mã vạch**.
- The manual-search state expands into a full-width result canvas; the scanner opens a dedicated Seasonal camera surface.
- Both routes converge on the same Product Detail Bottom Sheet and Add behavior.
- The initial chooser is not a command palette and does not introduce a third discovery mode or category tree.
- The design can use an expressive Seasonal scanner geometry as a distinct experience signature.

**Interaction sequence**
1. Employee chooses typing or scanning based on available product information.
2. Manual search enters the result canvas, or scanner opens immediately.
3. Scan success resolves directly to Product Detail; no intermediate list.
4. Both paths converge on the same detail/add contract.
5. Return restores the correct originating context.

**Desktop**
- The two intents can be presented as a compact control pair while the result canvas remains central.
- Camera presentation may use a focused camera panel rather than copying the Home full-screen geometry; camera lifecycle still remains engine-owned.

**Mobile**
- The intent chooser can make scan access highly discoverable, but costs an extra tap for employees who already know they need to type.
- Scanner can use a dedicated full-screen camera composition with Seasonal framing and safe-area-aware controls.
- Returning from camera must restore the exact manual search context.

**Strengths**
- Makes the two discovery modes explicit and easy to learn.
- Gives Seasonal scanner presentation its own visual identity.
- Directly supports barcode-first operations without conflating scanner with text search.

**Risks**
- Adds a choice step even when the employee's intent is already obvious.
- May overemphasize scanner if scan volume is lower than manual lookup.
- A dedicated arrival chooser may waste space and interrupt the rapid repeated search/add loop.

**Best fit:** mixed workflows where scan and manual search are both frequent and staff benefit from an explicit mode distinction.

## 6. Comparative assessment

| Evaluation dimension | A — Search-led Catalog | B — Persistent Workbench | C — Intent-first Dock |
|---|---|---|---|
| Repeated search/add speed | Strong | Strong if basket context helps | Medium; mode choice adds a step |
| Candidate recognition | Strong with contextual rows | Strong; can allocate more width | Strong in expanded canvas |
| Multi-candidate comparison | Medium | Strongest potential | Medium |
| Basket awareness during discovery | Depends on compact summary | Always visible on Desktop | Depends on compact summary |
| Mobile layer complexity | Lowest | Highest | Medium |
| Desktop workspace efficiency | Good | Potentially best | Good |
| Scan discoverability | Must be deliberately placed | Contextual in discovery pane | Highest |
| Return-context continuity | Essential | Essential | Essential across mode transitions |
| Implementation/maintenance cost | Lowest | Highest | Medium |
| Main failure mode | Search/detail round-trip friction | Crowded split/layer stack | Unnecessary mode-selection friction |

### Preliminary recommendation — not an owner decision

Use **Direction A as the baseline to prototype first**, while borrowing only one measurable benefit from B: a persistent compact basket/total indication that does not compete with search. Keep C's dedicated Seasonal scanner visual language as an independent subflow, not as a mandatory mode-selection screen.

Reason:
- A is the clearest path for the high-frequency search → identify → add loop.
- B's always-visible composition has value, but its full split-pane model risks overloading Mobile and should be tested as a Desktop variant rather than accepted globally.
- C improves scan identity but adds a decision step before every manual lookup; direct scan access can be exposed without making it a mandatory gateway.

This is a hypothesis to test, not a locked layout or approved direction.

## 7. Search result and interaction hypotheses

### 7.1 Result anatomy

The first prototype should compare two information densities:
- **Compact recognition row:** name + one/two query-relevant differentiators (e.g. barcode/Goldcode or size/variant if present in source data) + stock/price cue only when useful to the current selection decision.
- **Rich recognition row:** name + multiple metadata fields + a restrained visual/image slot only when a trustworthy image exists.

Do not use an image placeholder as a required card element. The sample source does not guarantee product packshots. Do not show every one of the 11 source columns in the result row.

### 7.2 Query matching model

UI exploration assumes a ranked candidate list, but does not prescribe final algorithm. VS-01E must determine:
- normalized exact match precedence for barcode/Goldcode;
- token/prefix/substring and typo-tolerant matching for names and source text;
- multi-field query composition and candidate score explanation;
- ranking tie-breaks and duplicate/ambiguous source identity handling;
- maximum visible candidate count and whether progressive loading is needed;
- performance at 7k and 30k rows.

Do not claim semantic search or fuzzy quality until tested against representative real queries and ground-truth expected results.

### 7.3 Smoothness contract

- Keep the search input's geometry stable while results change.
- Animate the result region's height/opacity/position with bounded movement; do not animate each row in a way that causes list instability.
- Clearing search retracts the result region; it must not flash an empty state before collapse.
- Preserve scroll anchor when results reorder; avoid yanking the employee to the top on each keystroke.
- Debounce computation/network work only where necessary; input echo remains immediate.
- Respect Reduced Motion with immediate state changes or subtle opacity-only treatment.
- Announce meaningful result-count/state changes to assistive technology without reading every result on each keystroke.

## 8. Product Detail and scanner convergence

### 8.1 Bottom Sheet

Both manual result selection and scan success open the same Product Detail model and Bottom Sheet contract. The source of entry may be retained as navigation context, but must not create two inconsistent detail implementations.

The sheet should support:
- clear product identity at the top;
- grouped useful details, including multiline `THÔNG TIN` when relevant;
- truthful image/no-image treatment;
- applied price, regular-price strike-through/discount only when valid, or special-offer note;
- stock state and the implications for new selection;
- quantity selection;
- explicit Add to Hamper;
- clear close/back and return-context behavior.

The exact information grouping, visual anatomy, sheet snap points and gesture model are open until a prototype demonstrates them.

### 8.2 Scanner

The Seasonal scanner is a new presentation, not a new scanner engine:
- Existing engine/session and camera lease remain the technical authority.
- Seasonal owns framing geometry, visual art direction, instruction hierarchy, torch/close affordance presentation and entry/exit choreography.
- Successful single scan resolves to the matching Product Detail. The scanner closes according to the existing engine's camera-release/disposal lifecycle; do not unmount the camera merely because a visual exit animation ended.
- Unknown barcode, duplicate mapping, camera denial, camera unavailable, no decode, interrupted foreground/background and close-in-progress states need explicit recovery.
- If a scan maps to more than one product identity, do not silently select one. The safe resolution surface is still to be designed against real identity evidence.
- The engine remains isolated from feature-specific business price/stock logic.

## 9. Prototype experiment plan

Do not prototype every surface at once. Start with the decision that most changes the overall experience: how employees discover and recognize products.

### Experiment 1 — Search loop

Compare A's search-led result canvas with B's split discovery workbench using the same realistic fixture set:
- exact barcode;
- exact Goldcode;
- full product name;
- partial name;
- misspelling;
- partial multi-word clue;
- ambiguous near-duplicate products;
- query that matches more than one field;
- no match;
- stock-zero candidate.

Measure:
- time to identify the intended product;
- wrong-candidate selection rate;
- number of keystrokes/requeries;
- result comprehension without opening detail;
- preservation of query/scroll/focus after detail return;
- visual stability while results update.

### Experiment 2 — Detail/add loop

Use the selected search direction and test:
- open detail from result;
- inspect price and multiline info;
- change quantity;
- add;
- observe basket feedback;
- return to exact search context;
- add a second product without restarting the workflow.

Measure task completion time, misreads, repeated navigation and interaction interruption.

### Experiment 3 — Scan convergence

Test the same product through scan and manual search:
- scanner entry from the discovery surface;
- camera permission and preview;
- scan success directly into the same Bottom Sheet;
- close/back behavior and exact return context;
- unknown barcode and camera failure;
- camera release before feature navigation completes.

Measure scan-to-detail time, camera startup reliability, false/multiple decode handling, focus restoration and transition stability.

### Representative test contexts

- Desktop laptop viewport with pointer and keyboard.
- Mobile portrait with keyboard open.
- Mobile portrait with camera permission granted/denied.
- Narrow viewport with long Vietnamese product names and multiline product info.
- Reduced Motion.
- Low/mid-tier Android and iOS Safari physical devices before runtime acceptance.

## 10. Research references and provenance

Only the listed pages were inspected in this exploration; no third-party component source was copied, installed or adopted.

| Source | What was inspected | Extracted principle | Limitation |
|---|---|---|---|
| [Visa Product Design — Search](https://design.visa.com/patterns/search/) | Official search/autosuggest guidance | Keep search persistent where it is central; prioritize relevant, concise autosuggest and test responsiveness | General enterprise guidance, not a retail employee workflow |
| [Shopify Polaris — Pickers](https://polaris.shopify.com/patterns/pickers) | Picker pattern guidance | Scale filtering/sorting progressively with collection size; avoid adding controls when unnecessary | Picker task differs from repeated add-to-hamper workflow |
| [Shopify Polaris — Autocomplete](https://polaris.shopify.com/components/autocomplete) | Component behavior and states | Combobox/listbox semantics, selectable suggestions and loading/empty/lazy states | Component reference, not a visual direction to clone |
| [Ontario Design System — Autocomplete](https://designsystem.ontario.ca/components/detail/autocomplete.html) | Usage and suggestion behavior | Suggestions respond to valid input; no-match should not trap the user | Public-service content context differs from retail catalog |
| [Tchibo Design System — Search](https://design-system.tchibo.com/content/components/DsSearch/guidelines) | Compact versus rich result guidance | Choose result density according to available viewport and recognition need | Exact catalog/image assumptions may not fit Seasonal source |
| [21st.dev — Search Modal](https://preview.21st.dev/@efferd/components/search-modal) | Public preview/description only | Search overlay, keyboard shortcut and categorized results are possible patterns | Preview does not prove implementation quality; command-palette behavior is not suitable as the default product-search model; no source retrieved |
| [21st.dev — Search/command palette discussion](https://news.21st.dev/blog/react-command-palette-components) | Public article | Distinguishes command palette (launch actions) from search field (filter content) | Editorial source, not normative interaction standard |
| [W3C WAI — Provide Search](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o2p06-search/) | Cognitive accessibility pattern | Autocomplete, grouping when appropriate, previous searches and spelling support can aid discovery | Supplemental guidance, not a WCAG conformance criterion |
| [Baymard — Mobile Search Autocomplete](https://baymard.com/mcommerce-usability/benchmark/mobile-page-types/search-autocomplete) | Public overview page only | Mobile keyboard can consume a large portion of the viewport; autocomplete can mislead if candidate logic is poor | Full benchmark findings are gated; no claim is made about inaccessible material |

**Rights/access:** 21st.dev's public preview was inspected only. No preview image, metadata bundle or source code was copied. No component license is approved. Before any source retrieval or adaptation, verify the exact item license and current 21st.dev terms. The repository's Design Intelligence Source Catalog remains the authority for access and reuse constraints.

## 11. Recommendation and decisions required

The strongest initial path is **A — Search-led Catalog**, with a controlled experiment against B's split-pane Desktop variant. Scanner gets its own Seasonal presentation while converging into the same Product Detail.

The owner review should focus on the consequential choice:
- Is the employee's primary operating rhythm a rapid repeated search/detail/add loop (A), or do they need to keep the composition visible beside discovery for most of the task (B)?
- C is not recommended as the default entry because it adds a mode choice; scan can remain a direct action beside search.

No need to choose final color, typography, component library or motion engine at this point. Those decisions belong after the interaction direction proves itself.

## 12. VS-01B progress and next slice

| Work item | Status |
|---|---|
| VS-01A closure baseline | Merged; PR #382 |
| Existing scanner/source audit | Completed at source level for engine hook and Home presentation; full camera lease call-site trace remains before implementation |
| Seasonal source/cache audit | Existing Seasonal projection inspected; Display consumer not implemented |
| External design research | Initial targeted research completed; no source code/assets adopted |
| Materially different directions | A/B/C documented |
| Preliminary recommendation | A baseline; test B desktop workbench; C scanner intent retained as a subflow |
| Search result anatomy prototype | Not started |
| Bottom Sheet anatomy prototype | Not started |
| Seasonal scanner visual prototype | Not started |
| Owner direction selection | Pending |

**Next action:** review A vs B with the actual staff operating rhythm. Once the direction is selected, create a focused inspectable prototype for Search Results → Bottom Sheet → Add, then test the scan convergence. Do not move to full composition or runtime code until the discovery interaction has been evaluated.

## 13. Scanner source-trace refinement

A deeper source search confirmed the existing scanner handoff pattern:
- Home acquires `requestCameraLease(DEFAULT_SCANNER_CAMERA_REQUEST)` directly in the initiating user gesture, then mounts the Home scanner with that one-shot lease.
- Stocktake follows the same camera-lease-in-gesture pattern and owns a separate `StocktakeScanner` presentation.
- `useScannerEngine` accepts `cameraLeaseRequest`, mode/cooldown and a lifecycle observer; it bridges React presentation to `UniversalScannerSession` and platform scanner contracts.
- The Home scanner's close lifecycle waits for presentation completion plus camera-lease release and session disposal before its owner unmounts it. This ordering is a protected camera-lifecycle concern, not a visual detail.

**Seasonal implementation implication:** create a feature-owned Seasonal scanner presentation that uses the existing `useScannerEngine`/camera-lease/session boundary, starts the lease synchronously from the user's scan action, and keeps the camera mounted until the engine's terminal lifecycle is satisfied. Do not import Home's `BarcodeScanner` as the Seasonal surface; do not clone the decoder/session or weaken the close gate. Reuse lifecycle contracts and design a new Seasonal visual geometry.

The exact scanner support policy by platform, audio unlock requirements, camera request defaults, and close/disposal callbacks must be traced again at VS-01D/01F implementation planning. This document does not yet authorize any scanner source change.


## 14. Owner direction update — Hybrid Experience and Self-selected Hamper

**Owner direction received:** do not lock the entire Display experience to A or B. Explore a hybrid experience and let the actual task, content density and viewport determine the composition. The previous §11 recommendation of A as the single baseline is superseded by this section. A remains a strong search interaction candidate; B remains a workbench candidate, but neither is globally preselected.

### 14.1 Two Hamper entry contexts are now in scope

Explore both entry contexts as first-class experience paths:

1. **Seasonal-origin Hamper:** retain the existing HamperKit-style opening relationship from Seasonal. Preserve the Seasonal art direction, background/visual continuity and seasonal character as the user enters the Hamper workspace. The interior composition should feel authored for that Seasonal context rather than becoming a generic catalog screen.
2. **Self-selected Hamper:** include the ability to open/work on a Hamper assembled through self-selection. Use the same recognizable HamperKit opening/entry principle where appropriate, but do not inherit the Seasonal background, art treatment or interior layout by default. This path needs its own considered visual identity and an interior arrangement optimized for product discovery, selection and composition.

These are distinct experience contexts, not permission to create separate business engines or duplicate the Hamper domain model. Reuse shared business operations and state contracts where they are genuinely the same; allow presentation, art direction, information hierarchy and spatial composition to differ where the job and context require it. Do not assume the self-selected path is a stripped-down Seasonal page.

### 14.2 Responsive composition is an evaluated design decision

The final design may combine A and B differently across Desktop, Tablet and Mobile. Do not hard-code “A = Mobile, B = Desktop” as a decision before testing. Evaluate the actual available viewport, input method, keyboard presence, task frequency, content density, basket awareness and independent scroll needs.

Candidate combinations to explore include:
- Search-led result canvas with a compact persistent basket summary.
- Desktop split workbench only where the viewport provides enough useful width without compressing product recognition.
- Mobile single-primary-surface with a compact basket/total affordance or deliberate transition to composition.
- Context-sensitive composition differences between Seasonal-origin and Self-selected Hamper while retaining consistent core interaction grammar.

The design should select the simplest composition that preserves the required context and task efficiency at each responsive range. Breakpoints and layout switches must be justified by observed behavior, not device labels alone.

### 14.3 Preserve visual authorship; do not flatten the two contexts

- Seasonal-origin must preserve the Seasonal art/visual language and continuity that make the HamperKit entry meaningful.
- Self-selected must receive its own coherent art direction, background treatment and internal layout; it may share visual primitives but must not be forced into Seasonal's visual metaphor.
- Shared interaction components must not erase the distinct identity of each entry context.
- Explore the visual direction as part of the experience, not as a final skin applied after layout decisions.

### 14.4 ED and PCR-01 jointly determine the solution

ED determines the job, journey, entry/exit continuity, information architecture, view composition, art direction, responsive behavior, interaction grammar, motion, focus/accessibility and meaningful states for both paths.

PCR-01 is designed alongside ED and constrains the experience where source truth, freshness, cache ownership, incremental/background processing, Working State, explicit resume, commit/revision, reconciliation, offline recovery and archive lifecycle affect what the user can safely see or do. Background work remains silent and must not overwrite Working State. The visual design must not imply capabilities or data freshness that the underlying contracts cannot guarantee.

Neither ED nor PCR-01 is a late-stage checklist. Their constraints and opportunities must shape each exploration and prototype iteration. Where a design alternative conflicts with a fixed business/data contract, revise the design rather than weakening the contract.

### 14.5 Updated prototype and evaluation scope

VS-01B-02 must now compare discovery interaction patterns in both entry contexts, not just a generic catalog. At minimum, evaluate:
- Seasonal-origin entry preserving Seasonal visual continuity.
- Self-selected Hamper entry with its own art/background and interior layout.
- Search-led and workbench combinations across realistic Desktop/Tablet/Mobile viewports.
- Search → result recognition → Product Detail → Add → return to exact context.
- Basket awareness without stealing priority from discovery.
- Scanner as a direct parallel action converging on the same Product Detail, with the existing scanner engine and camera lifecycle protected.

Evaluate task completion time, candidate recognition errors, repeated-add efficiency, context restoration, responsive usability, visual coherence, motion/focus stability and PCR-01 correctness. Do not choose a single global A/B direction based on static screenshots alone.

**Current authorization:** design exploration and inspectable prototypes only. No runtime UI, dependency, scanner-engine, cache/schema, Worker, database or Production changes are authorized by this direction update.



## 15. Owner clarification — existing Hamper Kit UI and Self-selected Hamper card entry

This section supersedes any interpretation in §14 or earlier text that treats the Seasonal → Hamper Kit opening transition or the Hamper Kit landing/workspace UI as a new design problem.

### 15.1 Existing experience is the baseline, not an exploration target

- The Hamper Kit UI/workspace already exists.
- The Seasonal → Hamper Kit opening behavior and its visual transition already exist. Preserve them; do not redesign, re-prototype or re-specify that transition in VS-01B.
- The existing Hamper Kit card/workspace art and its established visual language are source-of-truth references. Do not replace the existing entry mechanic with a new generic modal, route or launcher.

### 15.2 Actual continuation: open an existing Self-selected Hamper from its card

The new experience slice starts inside the existing Hamper Kit: the employee selects the card that already represents/contains an existing Self-selected Hamper, and the system opens that specific Hamper.

Explore and specify only the missing connection:
1. How the existing Self-selected Hamper card communicates identity, status and the fact that it can be opened.
2. The selection/activation affordance and transition from that card into the selected Hamper.
3. How the opened Hamper establishes its own visual environment, background/art direction and internal workspace composition.
4. How the employee returns to the Hamper Kit and restores the correct card/context.
5. How the selected Hamper identity and its existing Working/committed state are preserved; opening must not create a duplicate Hamper, reset its content, silently resume a Working State against the explicit-resume rule, or mutate data merely by viewing it.

The exact source surface/card placement must be confirmed against the current implementation before finalizing the prototype. Do not assume a new card, new landing page or new business entity.

### 15.3 Preserve context identity without duplicating the opening system

- Seasonal-origin Hamper continues to use the existing Seasonal → Hamper Kit opening experience. That is an implemented baseline, not a VS-01B deliverable.
- Self-selected Hamper is opened from its existing Hamper Kit card. It may use a related transition grammar where it improves continuity, but it is not a second copy of the Seasonal entry flow.
- Once opened, Self-selected Hamper owns its own art direction, background and internal layout. Shared interaction primitives and business/state contracts may be reused; the Seasonal art treatment must not be imposed on it.
- Do not conflate opening an existing Hamper with creating a new Hamper or entering a fresh selection session.

### 15.4 Revised VS-01B-02 prototype boundary

The prototype should start from the real, existing Hamper Kit UI and demonstrate the card → selected Self-selected Hamper opening → interior workspace → return path. It should reuse the already implemented Seasonal opening only as a visual/interaction reference, not rebuild it. Product discovery patterns (Search-led / Workbench combinations), Product Detail, add-to-Hamper and scan convergence are explored only as the relevant interior task requires; they are not permission to redesign the Hamper Kit landing UI.

ED determines card recognition, affordance, transition continuity, distinct art direction, workspace hierarchy, responsive composition, motion, focus and return context. PCR-01 jointly constrains identity, source truth, Working State versus committed state, explicit resume, cache freshness, background reconciliation and no-mutation-on-open behavior. The prototype must show truthful states and must not imply that opening itself commits or resumes data.

**Authorization remains design/prototype only.** No runtime changes are authorized by this clarification.


## 16. Owner correction — open the existing Display Hamper from its Hamper Kit card

This section supersedes any conflicting interpretation in §§14–15 and in earlier cross-document summaries. The owner clarified the exact continuation point:

### 16.1 Implemented baseline — do not redesign

- The Seasonal → Hamper Kit opening transition already exists.
- The Hamper Kit landing/workspace UI already exists, including the card surface that represents/contains the Display Hamper.
- Neither the Seasonal entry transition nor the Hamper Kit landing/workspace is a new design deliverable. Preserve the current implementation and visual language as the starting point.

### 16.2 Actual missing connection

The experience work starts **inside the existing Hamper Kit**. The employee activates the existing card that already represents/contains the Display Hamper and opens that Display Hamper. This is the card → existing Display Hamper → Display workspace journey.

Do not reinterpret this as a request to open a separate “Self-selected Hamper” entity, create a new card/launcher, redesign the Hamper Kit, or rebuild Seasonal → Hamper Kit. Use the exact existing card and target record found in the current implementation; verify their identity and placement before prototyping rather than inventing a replacement.

The design scope is the missing continuation: card activation/affordance where the current UI does not yet complete the journey, transition from that card into the selected Display Hamper, the Display interior workspace, and the return path to the same Hamper Kit context/card.

### 16.3 Display interior and state integrity

- The opened destination is the Display Hamper workflow defined by VS-01A: product discovery, scan-to-detail, Product Detail, add/quantity, composition, price/stock/collection handling and explicit commit.
- Preserve the existing Hamper Kit/Seasonal visual language as continuity, but author the Display interior for its actual task. Do not assume the interior must copy the Hamper Kit landing layout or Seasonal page composition.
- Opening must target the exact existing Display Hamper represented by the card. It must not create a duplicate, clear existing content, silently commit, or silently resume a Working State. Explicit-resume and Working/committed contracts remain binding.
- Back/return must restore the correct Hamper Kit context and card/focus/scroll state where applicable.

### 16.4 Continue the VS-01 sequence from this entry point

VS-01B-02 must begin from the existing Hamper Kit and demonstrate the actual card → Display Hamper → Display interior → return journey. Within the Display interior, continue the previously defined VS-01B exploration: Search-led and Workbench interaction patterns, responsive combinations based on real Desktop/Tablet/Mobile constraints, Product Detail, Add, scanner convergence and basket awareness. These remain alternatives to evaluate, not a preselected layout or permission to redesign the existing Hamper Kit.

ED and PCR-01 jointly shape every iteration. ED governs recognition, journey, hierarchy, visual authorship, responsive composition, interaction, motion, focus/accessibility and return continuity. PCR-01 constrains exact Hamper identity, source truth/freshness, cache/background ownership, Working State, explicit resume, commit/revision, reconciliation, recovery and no-mutation-on-open. Neither is a late-stage audit.

**Authorization remains design/prototype only.** No runtime implementation, dependency, scanner-engine, cache/schema, database, Worker or Production change is authorized by this clarification.


## 17. Implementation audit — actual Display card and current runtime boundary

**Supersession:** This verified source audit supersedes §§15–16 wherever they describe the card as opening an already-created Display Hamper record or a separate Self-selected Hamper entity. The existing card is the Display capability Spotlight; the actual target is the Display workflow workspace.

**Audit baseline:** DEV `main` at `10926a3d591eac74b9de696a6087e65a09412150` (post VS-01A merge). Source files inspected: `HamperKitWorkspace.tsx`, `HamperKitWorkspace.css`, `TetSeasonalPage.tsx`, `tetSeasonalWorkspaces.css` and `test-hamper-vs00-runtime-contract.mjs`. This section records observed implementation, not inferred product intent.

### 17.1 What the existing card actually is

- The relevant card is the existing **Hamper trưng bày / Display capability Spotlight** inside the Hamper Kit workspace, represented by the `CAPABILITIES` entry with `id: 'display'`.
- It is currently rendered as an `<article>` with title, description, status and icon. It is not a button or link and has no navigation/launch callback.
- Its current click/focus handlers only call `focusCapability(index)` to center the card in the Mobile rail. They do not open Display.
- Its status is the static presentation text “Quy trình đang được triển khai”. No Display destination, View, feature cache, Working State, product catalog, builder or committed Hamper record is connected.
- The Hamper Kit UI itself is hosted in `TetSeasonalPage` as a feature-local View. It is not a separate Journey destination. The existing Seasonal → Hamper Kit entry and same-card FLIP transition are already implemented and remain out of redesign scope.

### 17.2 Correct interpretation of the requested continuation

The user-designated “card chứa Hamper trưng bày” is the existing Display capability Spotlight, not a card for an already-created committed Hamper instance. The next transition is therefore:

`Seasonal Tết → Hamper Kit (existing) → existing Display Spotlight → Display Hamper workflow workspace → return to Hamper Kit`

Do not invent an existing Display Hamper record, a list of previously created Hampers, a second card, or a separate Self-selected Hamper entity. Opening the Display Spotlight enters the Display capability. Under the VS-01A lifecycle, ordinary entry starts a new Working session; resumption of a saved session is a separate explicit choice and must not happen implicitly on open. A committed Hamper is a distinct later state/output, not the initial target of this card.

### 17.3 Required design/implementation seam

VS-01B-02 must begin with the real Hamper Kit UI and demonstrate the existing Display Spotlight becoming an actionable capability entry. Design the card activation, transition from the card into a Display-authored workspace, and return/focus/scroll restoration to the same card and Hamper Kit View. The Seasonal → Hamper Kit transition and Hamper Kit landing composition must remain unchanged.

The Display interior then continues the already-approved VS-01A journey: multi-field product discovery, scanner-to-detail, Product Detail, Add/quantity, composition, applied price/stock/collection states and explicit commit. VS-01B explores the interaction/layout alternatives inside that interior; it must not treat the whole Hamper Kit landing page as a redesign canvas.

### 17.4 ED and PCR-01 constraints at this seam

- **ED:** preserve the established Hamper Kit art and motion language as the transition origin; give the Display workspace its own task-specific visual composition; provide a clear visual handoff and a deliberate return path; adapt composition to actual Desktop/Tablet/Mobile input and viewport constraints.
- **PCR-01:** opening is navigation and must not create a committed entity, commit, mutate the source projection, or silently restore Working State. The workspace must distinguish a fresh Working session from an explicitly resumed one. Product source truth, snapshot freshness, local cache ownership, background reconciliation, recovery and commit/revision boundaries remain those defined by VS-01A/PCR-01.
- Reuse existing shell/Journey ownership and shared scanner engine contracts; do not create a second navigation owner or scanner engine.

### 17.5 Explicit implementation audit disposition

| Element | Verified state | Consequence |
|---|---|---|
| Seasonal → Hamper Kit | Implemented; existing same-card FLIP entry/exit | Preserve; not redesigned |
| Hamper Kit workspace | Implemented; feature-local View | Preserve as prototype starting point |
| Display Spotlight | Static `article`; focus/scroll only | Needs a real capability activation contract |
| Display workspace | Absent | Design/prototype as the next View |
| Product discovery/detail/composition | Absent from runtime | Continue from VS-01A requirements inside Display |
| Working State / Display cache / committed record integration | Absent from runtime | PCR-01 and later technical slices; do not fake in prototype |

The existing HMP-VS-00 contract test explicitly protects the three peer capability cards as presentation-only and checks that no Supabase/IndexedDB/fetch path leaks into this shell. That is correct for VS-00 and must be evolved deliberately with VS-01; do not weaken the old contract merely to make the card clickable without adding the new Display-specific behavior and tests.

**No runtime code was changed by this audit.** VS-01B-02 remains the next design/prototype deliverable; runtime authorization remains gated by prototype, ED and PCR-01 acceptance.


## 18. Owner authorization — Display runtime implementation and pre-merge remediation

**Decision:** On 2026-12-18 the owner authorized the specific existing Display Spotlight → Display workspace runtime implementation, using the accepted VS-01A business rules and the joint ED/PCR-01 constraints. This supersedes the planning-only authorization statements in earlier VS-01B exploration sections for this bounded Display runtime slice.

**Implementation vehicle:** [PR #385](https://github.com/banjk124-hub/retailos-home/pull/385), based on DEV `main`. The Seasonal → Hamper Kit entry and existing Hamper Kit landing are preserved.

**Pre-merge remediation recorded on the runtime branch:**
- Multi-field search now prioritizes exact identifiers and uses bounded fuzzy matching only on descriptive text; identifier queries are not fuzzily matched.
- Price parser v5 uses strict standalone numeric parsing for the Seasonal GIÁ BÁN fallback, preserves raw text, and exposes a discount only for a valid ordinary numeric program/regular comparison.
- Special and non-unit promotions continue to use the safe regular unit price and a promotion note; no gift/combo economics are inferred.
- Price changes update the affected line, subtotal and total locally. The layout-shifting source banner is removed; Reduced Motion disables the price animation.
- Parser and search fixtures are part of preflight validation.

**Still not authorized / not claimed:** authoritative commit, Supabase schema/RPC/RLS/Realtime writes, stock reservation/decrement, Production changes, or physical-device acceptance. The latter remains a required separate gate after exact-head CI and source review.

## 19. Search ranking implementation constraint

The runtime implementation refines the exploration requirement into a bounded two-pass strategy: exact/prefix/substring matching runs first across identifiers and descriptive fields; fuzzy matching is attempted only if that pass returns no candidate. Fuzzy matching is limited to product-name tokens, with a bounded edit distance, and is disabled for identifier-like queries. This protects barcode/Goldcode precision and avoids fuzzy-scanning long multiline product information on every keystroke.

This is an implementation constraint, not proof of production-catalog relevance. The representative catalog must still be used to assess false positives, missed candidates and response time during the physical-device acceptance phase.


## 20. VS-01B-02 — consolidated Display workspace direction

The next design artifact is [HMP-VS-01B-02 — Display Workspace & Giỏ Hamper](./VS-01B-02-DISPLAY-WORKSPACE.md), accompanied by an [interactive prototype](./VS-01B-02-prototype.html).

This specification supersedes the earlier open exploration of Catalog/Composition switching and resolves the basket as one View with compact and expanded presentation states. Product discovery remains continuous; Giỏ Hamper appears after the first successful add, and Product Detail retains exclusive Bottom Sheet priority. The Session Switcher is a separate explicit recovery control. The owner clarification and complete interaction contract are recorded in VS-01B-02 and Owner Decisions §18.

VS-01B-01 remains the research/exploration record and its alternatives are historical evidence, not a competing final layout. VS-01B-02 is proposed for owner review; no further runtime refactor or persistence migration is authorized merely by the prototype.

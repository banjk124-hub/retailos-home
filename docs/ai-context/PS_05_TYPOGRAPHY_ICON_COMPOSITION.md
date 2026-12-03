# PS-05 — Typography & Icon Composition

**Status:** Source-grounded audit and proposed composition contract; documentation-only. No visual direction, type-scale change, icon replacement or runtime migration is approved by this record.  
**Date:** 2026-12-03  
**Repository:** `banjk124-hub/retailos-home`  
**Source baseline:** PS-04 branch head `cbc4721c50815ab176f90664dd363f82fb5bfd23`, based on main `15310f876529ec1462b811e2acf5c89f4e5a5929`.  
**Validation:** PS-04 exact-head RetailOS CI #2534 / run `46998156725` completed successfully. This is inherited baseline evidence, not PS-05 CI.  
**Related authority:** DS-01 Typography & Brand; DS-02 Semantic Color System; DS-03B residual color audit; PS-01 whole-app audit; PS-02 geometry; PS-03 surface/depth/effects; PS-04 navigation/dock; COMPONENT_AND_PATTERN_GOVERNANCE; PLATFORM_CAPABILITY_MATRIX.

## 1. Purpose and decision boundary

PS-05 examines how typography and iconography work together to communicate hierarchy, action, identity, state and data across RetailOS. It translates the existing semantic foundations into a contextual composition contract without prescribing one visual style or forcing every page into the same density.

This phase does not:
- Select a new typeface, add a font family/weight or change the owner-selected Be Vietnam Pro anchor.
- Define a universal fixed type scale, heading template, icon size or icon container.
- Replace direct Lucide imports indiscriminately with the shared wrapper.
- Introduce a new icon library, registry layer, typography provider or global component API.
- Change business data, number formatting, navigation, layout, color, surfaces, motion, responsive breakpoints or feature behavior.
- Claim browser visual, screen-reader, physical-device, offline or payload acceptance that has not been performed.

The DS-01 semantic roles remain the shared language. PS-05 addresses their optical composition and the meaning/placement of icons in actual task contexts. Feature-specific expression remains valid where it preserves shared semantics and accessibility.

## 2. Evidence method and limitations

### 2.1 Inspected at the recorded source baseline

- `src/main.tsx`: self-hosted Be Vietnam Pro imports and global stylesheet order.
- `src/styles/theme.css`: family, size, weight, line-height, tracking and tabular-numeral roles.
- `src/shared/icons/Icon.tsx`, `icon.types.ts`, `icon.presets.ts`, `icon.registry.ts` and `src/shared/components/MotionIcon.tsx`.
- Home icon registry, Login, Home, Shell Library and representative Stocktake scanner consumers through repository code search.
- `TypographySpecimen.tsx`, Settings entry and DS-01 specimen contract through source search and the DS-01 document.
- DS-01 owner decisions, DS-03B residual audit findings and PS-01–PS-04 contracts.

### 2.2 Not performed

- Full AST inventory of every heading, text role, Lucide import and inline SVG across all TSX files.
- Full selector-to-consumer graph or computed-style capture for all typography/icon states.
- Browser screenshots or side-by-side rendered comparisons across Desktop/Mobile/Tablet.
- Screen-reader/keyboard audit of every icon-only control.
- Measured Vietnamese line-wrap, truncation, glyph rendering or small-size legibility on physical iOS/Android devices.
- Font payload profiling or cold/warm offline verification beyond the existing DS-01 CI contract.
- A quantitative comparison of alternative icon families, weights or technical typefaces.

Findings below are separated into confirmed source facts, assessments and review candidates. Search excerpts are not represented as an exhaustive repository inventory.

## 3. Existing foundations — verified

### 3.1 Typography

DS-01 establishes:
- Be Vietnam Pro as the owner-selected primary brand/UI typeface, not a one-font-only rule.
- Separate semantic family roles for Brand/Display, UI/Reading, Data/Numeric, Technical/Identifier and optional Campaign/Editorial. Roles may share a physical family.
- Semantic hierarchy for Display, Page title, Section title, Component title, Body, Description, Label, Helper, Metadata, Status, Metric/KPI, Table and Technical identifier.
- Contextual treatment for operational UI versus brand-facing communication, and for dense versus comfortable data presentation.
- Tabular numerals for aligned numeric data and a separate monospace role for identifiers where it proves useful.
- Self-hosted Be Vietnam Pro 5.3.0 static WOFF2 weights 400/500/600/700/800/900 with Latin and Vietnamese subsets. No remote font runtime is required.

The root `src/main.tsx` imports the six selected weights for Latin and Vietnamese subsets. `theme.css` defines family and semantic roles, including responsive display/page-title sizes, role-specific line heights and `--font-variant-data: tabular-nums`.

**Boundary:** DS-01 has already selected the font and implemented its token foundation. PS-05 must not reopen that decision without new evidence or owner direction.

### 3.2 Icon architecture

Confirmed source facts:
- `RetailIcon` is typed as `LucideIcon`; the existing icon system is Lucide-based.
- `Icon` accepts a typed icon, semantic preset or numeric size, stroke width, optional accessible label and class name.
- Preset sizes are xs 12px, sm 14px, md 18px, lg 20px, xl 24px, 2xl 28px and display 32px; default stroke width is 2.
- The shared wrapper sets decorative icons to `aria-hidden`; when a label is supplied it exposes an image role and accessible name.
- `MotionIcon` composes the shared glyph wrapper with existing motion behavior.
- A department icon registry exists, and Home has its own module/library icon registries.
- Direct Lucide imports also remain in feature and Shell components, including Login, Settings, Shell Library, Home and Stocktake scanner paths.

**Assessment:** The repository has reusable icon primitives and meaningful domain registries, but the presence of a wrapper does not prove that every icon should pass through it. Local direct imports may be appropriate for one-off controls and feature-owned compositions. The missing contract is primarily semantic consistency—what an icon means, whether it is decorative or interactive, how it pairs with text, and how it scales in context—not a blanket import-style rule.

## 4. Source-grounded findings

### PS05-F01 — Semantic type roles exist; actual hierarchy still depends on composition

Page, section and component titles have separate tokens, as do body, description, label, metadata, metric, table and code. A token's existence does not guarantee that each consumer uses the right role or that adjacent roles have sufficient optical distinction.

**Implication:** Review the hierarchy at the rendered page/workspace level. A card title should not compete with the page title; metadata should not masquerade as helper text; status should remain distinguishable from descriptive copy.

### PS05-F02 — Vietnamese content is a first-class typography test, not a generic Latin specimen

RetailOS copy includes Vietnamese diacritics, long product names, uppercase abbreviations, mixed-language terms, currency, decimal/group separators and operational codes. Wrapping and line-height can change materially with diacritic stacks and real data strings.

**Implication:** All typography evaluation must use real Vietnamese retail content. Placeholder English-only samples are insufficient.

### PS05-F03 — Operational numbers require alignment and semantic separation

DS-01 already defines tabular numerals and data/metric/table roles. KPI values, stock quantities, prices, cost, percentages, dates and deltas do not all have the same information priority.

**Implication:** Keep value, unit/currency, label, comparison and freshness/source metadata as distinguishable parts. Preserve exact business formatting and identifier strings; typography must not normalize or mutate data.

### PS05-F04 — Identifier typography must be evaluated by recognition and copy fidelity

The current code-family token is a system monospace stack. DS-01 leaves IBM Plex Mono and JetBrains Mono as unselected candidates.

**Implication:** Do not add a secondary font based on taste alone. Compare actual SKU, barcode and ID strings for ambiguous glyphs (I/l/1, O/0, 5/S, 8/B), Vietnamese fallback behavior, width, copy/paste fidelity, asset cost and offline behavior before any selection.

### PS05-F05 — Icon size presets are a low-level scale, not a semantic usage contract

The 12–32px presets provide sizing primitives. They do not define the right optical size for a 44px control, a navigation destination, an inline status, a module identity tile or a camera reticle.

**Implication:** Evaluate icon size relative to its container, adjacent type, hit target and visual weight. Do not equate glyph size with interactive target size.

### PS05-F06 — Shared wrapper and direct Lucide use coexist

The shared wrapper centralizes size/stroke defaults and accessible naming, while multiple components import Lucide glyphs directly. Some compositions also use MotionIcon.

**Implication:** Build a usage/ownership matrix before deciding whether any adoption improvement is worthwhile. A direct Lucide glyph inside an already-labelled button can be correctly decorative; wrapping every glyph may add indirection without improving output.

### PS05-F07 — Icon meaning spans multiple domains

At least these semantic categories appear in source: navigation/destination, action/control, department/module identity, status/feedback, data/metric, scanner/camera/optical affordance, disclosure/wayfinding and decorative/brand expression.

**Implication:** Do not reuse one glyph solely because its shape looks similar. Distinguish action from status, department identity from operational result, and decorative brand marks from functional icons. Pair icon-only actions with accessible names on the interactive control.

### PS05-F08 — Motion is an orthogonal concern to icon semantics

MotionIcon and existing motion primitives can animate icon state. Motion does not establish the meaning of an icon and must not obscure state or delay acknowledgement.

**Implication:** Animate only meaningful state transitions or direct feedback. Preserve reduced-motion behavior and avoid continuous motion for static decoration or ordinary status.

### PS05-F09 — The current Typography Specimen is useful but has a known scope gap

DS-01 records a development-only specimen with Desktop/Mobile widths, Comfortable/Compact density, hierarchy, KPI/numeric, product description, identifier, helper/status and dense stock/price examples. DS-03B separately records that `typography-specimen.css` retains a local neutral/red/status palette from before DS-02.

**Implication:** The specimen remains a useful typography test surface, but its local color treatment is not a canonical color reference. Any future specimen maintenance should coordinate with DS-03 ownership; PS-05 does not silently absorb a color migration or change the accepted specimen status.

### PS05-F10 — Icon and text composition must follow task context

The same icon/text pairing cannot be assumed across:
- Navigation: stable destination meaning and selected state.
- Dense data rows: compact glyphs only when they improve scanning.
- Scanner: optical contrast and camera-control clarity take priority over decorative style.
- Module Library: identity icons may support recognition but should not compete with module names/status.
- Login and Settings: iconography is supportive; the action label remains explicit where ambiguity would impair task completion.

**Implication:** A shared semantic vocabulary can coexist with different geometry, density and emphasis by platform/workspace.

## 5. Proposed typography composition contract

These are evaluation rules for later prototype work, not a universal visual preset.

### 5.1 Hierarchy and reading order

1. Preserve semantic order: page/workspace orientation → section/group → component/item → supporting description/metadata.
2. Use size, weight, line-height, spacing, alignment and position together; do not rely on color or weight alone.
3. Ensure adjacent hierarchy levels differ enough to be recognized at a glance, but avoid oversized headings in dense operational workspaces.
4. Keep labels visibly associated with controls; helper/error/status text must remain adjacent to the element it explains.
5. Separate numeric value from unit, comparison, timestamp and source when their meanings differ.
6. Avoid all-caps as the only hierarchy mechanism. Use tracking/casing only where short labels remain legible in Vietnamese.
7. Long product/module names must wrap or truncate according to task priority; never hide a required identifier or operational exception without an accessible alternative.

### 5.2 Contextual type behavior

| Context | Primary concern | Evaluation focus |
|---|---|---|
| Brand / display | Recognition and expression | Distinctive hierarchy, Vietnamese glyph integrity, restrained use |
| Navigation / Shell | Fast destination recognition | Compact labels, stable selected state, legibility at narrow widths |
| Operational workspace | Speed and correctness | Scanability, compactness, predictable labels and status |
| KPI / data summary | Comparison and priority | Tabular figures, value/unit hierarchy, positive/negative/caution semantics |
| Table / dense list | Repeated scanning | Stable numeric alignment, row rhythm, header/cell contrast, truncation |
| Form / validation | Accurate input | Label association, helper/error proximity, focus visibility, keyboard viewport |
| Identifier / barcode | Exact recognition | Character distinction, monospace comparison only when beneficial, copy fidelity |
| Campaign / editorial | Communication and seasonal expression | Optional separate voice; retain RetailOS brand anchor |

### 5.3 Responsive and density behavior

- Preserve role semantics across platforms; adjust optical size, line wrapping and spacing rather than collapsing all roles into one scale.
- Test mobile widths at 360/375/390px, tablet contexts and desktop widths; include short-height and keyboard-open states.
- Comfortable and Compact are content-density modes, not alternate semantic hierarchies. Compact mode must not make labels, status or controls illegible.
- Avoid fixed-height text containers where Vietnamese wrapping can clip content.
- Truncation must be deliberate, reversible where needed (expand/detail/copy), and never silently remove business-critical values.

## 6. Proposed icon composition contract

### 6.1 Semantic roles

| Role | Typical use | Composition principle |
|---|---|---|
| Navigation | Home, Library, Settings, feature destination | Pair with stable label where space allows; selected state must not rely on glyph color alone |
| Action | Search, add, export, close, scan | Action meaning belongs to the control; icon supplements a clear label or accessible name |
| Status | Success, warning, error, pending, offline | Pair with explicit text for consequential states; never communicate status by color/glyph alone |
| Domain identity | Department, module, category | Consistent mapping from the existing registry; do not conflate identity color with status |
| Data / metric | Trend, quantity, price, comparison | Use only when it clarifies data meaning; values and labels remain primary |
| Wayfinding / disclosure | Chevron, back, expand, external | Direction and interaction state must match actual behavior |
| Optical / camera | Torch, camera, focus, scan frame | Preserve scanner contrast, focus, control lifecycle and touch affordance |
| Brand / decorative | Brand mark, illustration accent | May be expressive; mark as decorative unless it conveys a named identity |

### 6.2 Accessibility and interaction

- Decorative glyphs are hidden from assistive technology; the parent control owns the accessible name.
- Icon-only buttons require a concise accessible name on the button, not merely a visible tooltip or a label on an unrelated SVG.
- If an icon and visible text form one control, avoid duplicate announcements from the glyph.
- Do not use `role="img"` on a decorative glyph. Reserve image semantics for a meaningful standalone icon with a label.
- Preserve focus indicator, hit target, disabled/busy/selected state and keyboard activation at the control level.
- For status, pair shape/icon with text and appropriate live-region behavior where the owning workflow requires it; PS-05 does not invent a global live-region manager.

### 6.3 Optical consistency

- Compare stroke weight and visual mass at rendered size, not just nominal pixel dimensions.
- Align icon optical center with the text's cap-height/x-height and line box; mathematical center alignment may not look optically centered.
- Keep icon-to-label spacing consistent within a component family, but allow distinct spacing for navigation, inline status, chips and dense tables.
- Do not put every icon in a colored container. Containers are justified by grouping, domain identity, touch affordance or contrast—not decoration alone.
- Do not animate static icons by default. Motion must represent state or direct interaction and respect reduced motion.

## 7. Review matrix — candidate surfaces

| Surface | Typography review | Icon review | Priority |
|---|---|---|---|
| Home / Hero / section headers | Brand/display vs page/section hierarchy; Vietnamese wrapping | Brand/decorative vs navigation/action | High |
| Home Module Library | Group title, module name, description, count/status hierarchy | Department/module identity registry and disclosure | High |
| Desktop rail / Mobile dock / Feature shortcuts | Label legibility, selected/compact states | Destination semantics, icon-only accessibility and optical alignment | High |
| Login / LoginDock | Display vs credential task hierarchy; keyboard-open fit | Help/security/action semantics; accessible control naming | High |
| Settings / Typography Specimen | Group labels, descriptions, status and dense preference rows | Direct Lucide usage, decorative vs functional semantics | Medium |
| Stocktake / Stocktake scanner | Quantity, barcode, row labels and error/status hierarchy | Scanner controls, torch, close, feedback and optical states | High |
| Stocktake Import | Dense tables, file metadata, row errors, quantities and export states | Row actions, validation, file/status and recovery icons | High |
| Inventory / Price & Cost | KPI, price/cost, stock, delta, freshness and table alignment | Data semantics, status vs department identity | High |
| Notifications / Update Center | Priority, status, timestamp and source | Status, disclosure, action and decorative alert identity | Medium |

This matrix identifies review candidates, not a claim that every listed surface was exhaustively inspected at runtime.

## 8. Bounded follow-up slices

1. **PS05-A — Consumer inventory:** AST-backed inventory of semantic type-token consumers, headings, direct Lucide imports, Icon/MotionIcon consumers and icon-only controls. Produce a file/role matrix; do not mass-edit.
2. **PS05-B — Representative content specimen:** use real Vietnamese retail strings and the existing development-only Typography Specimen; compare roles, wrapping, tabular values and identifiers at fixed viewport/content pairs. Coordinate the known palette gap with DS-03.
3. **PS05-C — Icon semantics/accessibility:** inspect representative Shell, Home, Login, Scanner and data-workspace controls; verify parent accessible names, decorative hiding, hit target and state semantics.
4. **PS05-D — Cross-platform optical review:** compare Mobile/Desktop and required Tablet contexts, including compact density, short viewport and keyboard-open states.
5. **PS05-E — Evidence and decision review:** record concrete issues, options and trade-offs; obtain owner approval for any creative direction or source migration.
6. **PS07 — Prototype & Runtime Evaluation:** use materially different compositions where the evidence suggests a meaningful choice; evaluate in actual runtime before PS08 controlled migration.

No follow-up slice authorizes new font packages, icon libraries, global wrappers or broad consumer rewrites by itself.

## 9. Acceptance matrix

| Gate | Evidence required | Current status |
|---|---|---|
| Existing DS-01 roles and font foundation correctly represented | Source and DS-01 contract | Pass at source/document level |
| Shared icon API and actual ownership boundaries mapped | Source review | Partial; targeted files inspected, exhaustive consumer inventory not run |
| Vietnamese hierarchy/wrapping | Fixed-content specimen and rendered screenshots | Not run in PS-05 |
| Numeric alignment and identifier distinction | Real values and rendered table/identifier comparisons | Not run in PS-05 |
| Icon accessible names/decorative hiding | Keyboard + screen-reader checks on representative controls | Not run in PS-05 |
| Desktop/Mobile/Tablet optical behavior | Browser viewport screenshots/computed styles | Not run in PS-05 |
| Font payload/offline/device behavior | Build assets, cold/warm offline and physical-device evidence | DS-01 CI evidence exists; manual checks remain unverified |
| Creative direction / source migration | Explicit owner approval after prototype review | Not approved |

## 10. Protected boundaries and handoff

- DS-01 owns the selected typeface, font loading and semantic typography foundation.
- DS-02/DS-03 own semantic color, color migration and appearance activation gates.
- PS-02 owns geometry, container and density grammar; PS-03 owns surface/depth/effects; PS-04 owns navigation/dock/persistent-action composition.
- Feature owners retain workflow semantics, business data, persistence and task-specific controls.
- Shared icon primitives are implementation resources, not mandatory wrappers for every glyph.
- No source, CSS, token, test, dependency, runtime, business logic or deployment change is included in PS-05.

**Next:** review PS-05 findings and consumer inventory scope, then proceed to PS-06 Page & Workflow Presentation. PS-07 prototype/runtime evaluation and PS-08 controlled migration remain later gates; do not skip them by treating this document as approval.

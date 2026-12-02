# DS-01 — RetailOS Typography System & Brand Foundation

**Status:** Implemented and merged in PR #265 at `2a77ae95aae42caed39cde2c6463fad05b23f160`. Exact-head RetailOS CI #2455 / run `46825076976` passed. Owner accepts the development-only Typography Specimen without manual inspection. Manual offline cold/warm and physical-device visual evidence remain separate and are not claimed complete.  
**Repository:** banjk124-hub/retailos-home  
**Base:** main at 110632ce1f7e0bef6a01d4ad4a5339726542a514 (PR #264 merge).  
**Merged to main:** PR #265, merge commit `2a77ae95aae42caed39cde2c6463fad05b23f160`.  
**Scope:** Shared typography architecture, Brand integration, self-hosted Be Vietnam Pro webfont package, license/provenance, numeric typography consumers and staged font evaluation.

## 1. Owner-confirmed direction

Be Vietnam Pro is the selected primary brand/UI typeface standard for RetailOS.

This does **not** mean one font face, one weight or one visual treatment is used everywhere. RetailOS requires a role-based typography system: different typeface families may be used for brand/display, operational UI, reading, metrics/data, technical identifiers and campaign/editorial expression where each has a real purpose.

The Design System standardizes semantic meaning and typographic behavior, not identical composition. Feature pages, cards, tables, navigation and campaign workspaces may express those roles differently while retaining shared semantics.

## 2. Typography architecture

Typography is governed across five layers:

1. **Typeface families** — which family serves brand/display, UI/reading, data and technical identifiers.
2. **Semantic hierarchy** — what the text means in the information architecture.
3. **Optical treatment** — size, weight, line-height, tracking, casing, alignment and numeral features.
4. **Context** — internal operational UI versus external/brand-facing communication; page-level versus component-level; dense versus comfortable data presentation.
5. **Responsive behavior** — preserve hierarchy and legibility across mobile, tablet and desktop; adapt size/line breaks/density without collapsing roles into one generic scale.

### 2.1 Typeface family roles

| Family role | Intended use | Current direction |
|---|---|---|
| Brand / Display | RetailOS wordmark, high-level brand statements, page hero/display moments | **Be Vietnam Pro** — owner-selected primary family |
| UI / Reading | Navigation, page/section/component titles, body copy, descriptions, labels, helper text and status | Be Vietnam Pro as the primary UI family |
| Data / Numeric | KPI values, quantities, prices, percentages, dates and aligned table figures | Start with Be Vietnam Pro plus tabular numerals; test a dedicated data face only if it improves real tables |
| Technical / Identifier | SKU, barcode, codes, IDs and fixed-width technical strings | Distinct monospace role; compare IBM Plex Mono and JetBrains Mono before selecting/bundling |
| Campaign / Editorial | Seasonal campaigns, outward-facing promotional/editorial moments where a distinct expressive voice adds value | Optional secondary display family; deliberately not selected yet |

A family role is not a promise that each role must always use a different font file. Roles may share a family when that produces the best outcome. The system must allow separation where the content's reading task requires it.

### 2.2 Semantic hierarchy

| Semantic role | Examples | Primary control dimensions |
|---|---|---|
| Display | Brand statement, campaign headline | Large scale, distinctive weight, tight leading/tracking |
| Page title | Page/workspace title | Clear orientation, strong hierarchy, responsive scale |
| Section title | Inventory summary, price changes | Medium emphasis, compact leading |
| Component title | Card, panel, table group title | Local hierarchy; must not compete with page title |
| Body | Instructions, explanatory copy | Comfortable reading size and line-height |
| Description | Product description, module summary | Lower emphasis, wrapping and truncation rules |
| Label | Field label, filter, control caption | Compact, medium weight; clear association with control |
| Helper | Input hint, explanatory note | Smaller but readable; never rely on color alone |
| Metadata | Updated time, source, owner, secondary context | Quiet visual priority, stable spacing |
| Status | Ready, warning, failed, pending | Status semantics plus text/icon; not color-only |
| Metric / KPI | Total stock, sales, variance | Numeric prominence, tabular figures, unit/caption separation |
| Table header / cell | Column names, quantities, prices | Alignment, density, scanability, tabular figures |
| Technical identifier | Barcode, SKU, import key | Monospaced candidate, preserve exact characters and copyability |

### 2.3 Context and composition

- **Outside / brand-facing:** brand and campaign roles may use stronger display scale, more expressive weight and controlled editorial contrast.
- **Inside / operational:** hierarchy prioritizes rapid scanning, task clarity, compact density and consistent status/data semantics.
- **Page / section / component:** each level has its own semantic role; a component title must not automatically inherit page-title styling.
- **Text / number / identifier:** prose, numeric values and identifiers have different reading patterns. A KPI is not styled like a barcode; a price is not styled like descriptive copy.
- **Dense / comfortable:** density changes spacing and sometimes scale within guardrails, not the meaning or identity of a role.
- **Platform:** mobile/desktop may adjust sizes and wrapping, but shared role semantics remain stable.

## 3. Be Vietnam Pro evidence and implementation implications

The upstream project describes Be Vietnam Pro as a refined Vietnamese typeface with adaptive diacritic forms and readability improvements. Fontsource documents Vietnamese language coverage, nine static weights (100–900), normal/italic styles and SIL OFL-1.1. The weights are separate font files; do not treat the family as a single variable-font payload.

Research:
- [Be Vietnam Pro upstream project](https://github.com/bettergui/BeVietnamPro)
- [Google Fonts metadata](https://github.com/google/fonts/blob/main/ofl/bevietnampro/METADATA.pb)
- [Fontsource family, weights and license](https://fontsource.org/fonts/be-vietnam-pro/about)
- [Fontsource usage and subsets](https://fontsource.org/fonts/be-vietnam-pro/use)

### 3.1 Loading strategy

- Self-host versioned WOFF2 files; do not depend on a remote font service at runtime. Implemented: pin @fontsource/be-vietnam-pro at 5.3.0 and import only static weights 400, 500, 600, 700, 800 and 900; Fontsource supplies subset-aware WOFF2 @font-face rules.
- Inspect the actual generated package/subsets and include only required Vietnamese/Latin glyph subsets.
- The merged implementation uses the six static weights 400/500/600/700/800/900, justified by audited existing consumers and protected by the exact-head build contract. Do not add further weights without measured need.
- Include italic only where a real content role uses it.
- Preserve the OFL license and record upstream version, source and checksum.
- Retain system fallback and explicit font-display behavior; preload only a critical face if measurements justify it.
- Verify cold offline start, warm cache, failed font fetch and layout shift. Public/build assets are included in release-manifest.json; Vite-generated WOFF2 assets are part of the versioned asset cache managed by the existing Service Worker.
- The application imports the pinned Fontsource static weight styles through src/main.tsx. Vite bundles the WOFF2 subsets as same-origin assets; no runtime Google Fonts request is required. font-display: swap and the existing Inter/system fallback preserve first paint and degraded operation if font loading fails.

## 4. Data and numeric typography

Do not collapse all numbers into a single special font role:

- **KPI / hero metrics:** Be Vietnam Pro may use larger size/weight and tabular figures; separate units and labels from the value.
- **Prices and quantities:** use tabular figures and stable alignment; keep currency/unit styling subordinate to the value.
- **Dense tables:** optimize scanability, decimal/quantity alignment, row height and truncation behavior.
- **SKU / barcode / identifiers:** use a monospace candidate only where fixed-width character distinction helps; preserve exact string content and avoid changing data formatting.
- **Dates, percentages and counters:** share tabular numeral behavior where alignment or comparison benefits.

The existing \`--font-variant-data: tabular-nums\` token remains the shared numeric feature role. Browser/font support and the actual selected Be Vietnam Pro files must be verified in the specimen.

## 5. Implemented and merged in PR #265

### DS01-01 — Canonical root ownership

- Root font-family and regular weight resolve through shared tokens.
- Be Vietnam Pro is the first family in the brand/UI token stack; Inter and system families remain fallback.
- Be Vietnam Pro is self-hosted as same-origin WOFF2 assets. Exact-head CI #2455 passed the generated asset, release-manifest and Service Worker staging contract. Manual cold/warm offline and device rendering remain separate unverified checks.

### DS01-02 — Role-based family and semantic type tokens

- Added distinct family roles for brand, display, UI, reading, data, code and campaign.
- Added semantic size/weight/line-height roles for display, page title, section title, component title, body, description, label, metadata, status, metric, table and code.
- Initial family mapping intentionally shares Be Vietnam Pro across brand/UI/reading/data roles, while technical identifiers have a separate monospace stack. A dedicated data or campaign family remains an evidence-led extension, not an arbitrary extra download.
- Brand lockup now consumes the brand family and semantic weight/caption roles while preserving its existing wordmark tracking and caption weight.

### DS01-03 — Numeric consumer migration

- 22 tabular-number declarations across eight existing stylesheets now consume \`--font-variant-data\`.
- Existing formatting, data, layout and calculations are unchanged.

### DS01-04 — Regression contract

The existing design-foundation contract test now checks:
- Root font-family and weight use canonical tokens.
- Be Vietnam Pro is the canonical brand typeface token.
- UI and code family roles remain distinct.
- Page, section, component, description, label, metadata, metric, table and code semantic roles remain explicit.
- Brand lockup consumes the brand family role.
- Eight numeric consumers use the shared tabular-number role.

## 6. Open evaluations — do not silently decide

1. **Technical face:** compare IBM Plex Mono and JetBrains Mono on SKU, barcode, numeric IDs, punctuation and copy/paste behavior. Select only if it improves recognition without harming Vietnamese labels or payload.
2. **Data face:** test whether Be Vietnam Pro's tabular figures are sufficient. A separate data family is optional, not mandatory.
3. **Campaign/editorial face:** explore only when a real external/seasonal communication use case exists. It must complement, not displace, the RetailOS brand anchor.
4. **Optical tuning:** inspect actual page titles, section titles, card titles, descriptions, controls, status messages, KPI tiles and dense stock/price tables.
5. **Responsive/density modes:** test 360/375/390px mobile, tablet and desktop; measure wrapping, truncation and row-height changes.

## 7. Typography Specimen — implemented

A development-only specimen is available from Settings → Design System → Typography Specimen. It is intentionally excluded from production settings. It currently provides Desktop/Mobile reference widths, Comfortable/Compact density, role hierarchy, KPI/numeric samples, product descriptions, technical identifiers, form helper/status copy and a dense stock/price table. It uses realistic Vietnamese retail content, including long product names and seasonal references.

The specimen validates hierarchy, wrapping, density and responsive composition; it does **not** yet certify actual Be Vietnam Pro rendering because local WOFF2 assets have not been bundled. The technical identifier currently uses the system monospace stack; IBM Plex Mono and JetBrains Mono remain unselected.

Use the same content and viewport for each family/role comparison:

- Vietnamese diacritics: “Điều chỉnh tồn kho — Đường, Sữa, Trứng, Khuyến mãi, Trung thu”.
- Operational copy: “Tồn khả dụng”, “Giá bán”, “Giá vốn”, “Số lượng thực tế”, “Chênh lệch”, “Không tìm thấy mã hàng”.
- Long mixed-language product descriptions and uppercase abbreviations.
- Numeric strings: “0 1 8 9”, “1.234.567”, “-12,50”, “₫ 125.000”, percentages, dates and barcodes.
- A KPI surface, page/section/component title hierarchy, form control, helper/status message, module description and dense stock/price table.

Evaluate Vietnamese mark positioning, glyph distinction (I/l/1, O/0, 5/S, 8/B), numeric alignment, small-size readability, wrapping, truncation, line-height, contrast, payload, cache/offline behavior and cross-platform rendering.

## 8. Protected boundaries

- No change to palette, brand mark geometry, navigation, layout, motion, surfaces, responsive breakpoints or business logic.
- No changes to auth/session, Scanner runtime, Stocktake/Import persistence, calculations, PWA update lifecycle or deployment.
- No remote font runtime dependency.
- No arbitrary additional family is approved merely to make the font stack look diverse.

## 9. Validation and completion gates

| Check | Result |
|---|---|
| Owner-selected Be Vietnam Pro direction | Confirmed in current conversation |
| Role-based typography tokens | Implemented and merged; exact-head CI #2455 passed |
| Root family/weight and brand token adoption | Implemented and merged; exact-head CI #2455 passed |
| 22 numeric declarations migrated across eight stylesheets | Implemented and merged; exact-head CI #2455 passed |
| Regression contract extended | Implemented and merged; exact-head CI #2455 passed |
| Be Vietnam Pro source/weights/license research | Pass — upstream and distribution metadata reviewed |
| Self-hosted WOFF2 integration (400/500/600/700/800/900; Latin + Vietnamese) | Implemented; exact-head CI #2455 passed |
| Generated WOFF2/release manifest/Service Worker contract | Implemented in test-design-foundation-build.mjs and wired into preflight; exact-head CI #2455 passed |
| OFL license notice in source and deployed public assets | Implemented; byte-identical copy contract added |
| Local WOFF2 subset/weight payload | Not measured |
| Same-screen role/family specimen | Owner accepts the development-only specimen without manual inspection; no independent visual review claimed |
| Secondary monospace selection | Open |
| Offline cold start and fallback | Not run |
| Playwright responsive/runtime CI | Passed in exact-head CI #2455; manual screenshot review not performed |
| Physical iOS/Android PWA | Not run |

DS-01 implementation and exact-head CI completion are complete: PR #265 is merged and CI #2455 passed, including the generated-font asset/build contract. Per owner direction, the Typography Specimen is accepted without manual inspection. Manual offline cold/warm behavior and physical-device rendering remain unverified evidence, but they do not block the DS-01 implementation closeout. A separate monospace face remains optional; keep the system monospace role unless a real SKU/barcode comparison demonstrates a measurable improvement.

## 10. Self-hosted font integration — DS01-06

- Package: @fontsource/be-vietnam-pro@5.3.0 (pinned in package.json and package-lock.json).
- Typeface source: https://github.com/bettergui/BeVietnamPro, upstream source commit 804e62d81abbbcdcce5686069c69b41b8c245192 as recorded in Google Fonts metadata.
- Package distribution: https://www.npmjs.com/package/@fontsource/be-vietnam-pro, version 5.3.0, SIL OFL-1.1.
- Weights loaded: 400 Regular, 500 Medium, 600 SemiBold, 700 Bold, 800 ExtraBold and 900 Black. Weight 900 is retained because the existing UI uses explicit 900-weight micro-label/badge treatments; those consumers now resolve through the canonical --font-weight-black token in theme.css. These are static weights, not a variable font.
- Subsets: explicitly import only Latin and Vietnamese subsets for each selected weight. Latin Extended is omitted to avoid bundling unnecessary subset files into the PWA's staged release assets; reintroduce it only if a verified product/content requirement needs its glyph coverage.
- Runtime: CSS imports are bundled by Vite; WOFF2 files become same-origin assets and are included in the generated release manifest. The existing Service Worker stages/caches those assets with the application release. No Google Fonts CDN is used at runtime.
- Loading: Fontsource face declarations use swap behavior; the existing Inter/system fallback remains in the canonical token stack. No font preload is added until first-render measurements show a measurable benefit.
- License: complete SIL OFL-1.1 text is retained at docs/licenses/BeVietnamPro-OFL.txt and mirrored byte-for-byte at public/licenses/BeVietnamPro-OFL.txt so the notice is included in the deployed PWA release assets.
- Validation contract: scripts/test-design-foundation-contract.mjs verifies the pinned package, six intended weights across Latin and Vietnamese subsets, exclusion of Latin Extended, license attribution, absence of remote font runtime URLs and preflight wiring. scripts/test-design-foundation-build.mjs verifies all 12 WOFF2 assets, their release-manifest entries, Service Worker staging, swap loading and the deployed OFL notice.

### Remaining acceptance evidence

1. **Exact-head CI:** passed on PR #265 head via RetailOS CI #2455, including npm install, preflight, TypeScript/production build, design-foundation contract and Playwright responsive/runtime evidence.
2. **Generated assets:** CI #2455 passed the build contract for WOFF2 subset outputs, release-manifest entries, Service Worker staging, swap loading and deployed OFL notice. Detailed payload-size profiling was not performed.
3. **Offline behavior:** cold offline first launch, warm offline reload and failed-font fallback were not manually exercised.
4. **Physical-device rendering:** iOS Safari/PWA and Android Chrome/PWA were not manually reviewed; owner accepted the Typography Specimen without manual inspection.
5. Reassess the six-weight payload after bundle measurements; remove any weight only if source usage proves it is unnecessary. Do not select a secondary monospace face without a rendered comparison.

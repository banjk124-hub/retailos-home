# DS-01 — Typography & Brand Foundation

**Status:** Shared typography ownership and tabular-number consumer migration implemented on this branch; candidate font research completed; rendered comparison and owner font selection remain open.  
**Repository:** banjk124-hub/retailos-home  
**Base:** main at 110632ce1f7e0bef6a01d4ad4a5339726542a514 (PR #264 merge).  
**Branch:** feat/ds-01-typography-foundation  
**Scope:** Shared typography foundation, existing Brand typography integration, numeric typography consumers and font candidate evaluation. No new font asset or runtime dependency is introduced.

## 1. Objective and decision boundary

Establish one app-wide typography authority without forcing every feature into the same composition. Typography must support Vietnamese operational copy, dense stock/price tables, numeric alignment, product names, navigation labels, status text and brand lockup.

DS-01 does not approve a global aesthetic, palette, universal heading/card layout or a specific font. A font candidate may be recommended for prototype testing, but only the owner can approve its adoption.

## 2. Source findings at the base commit

- src/styles/theme.css already owns --font-family-ui, --font-family-data, semantic font sizes, weights, line heights and --font-variant-data.
- src/styles/base.css independently declared a root Inter/system family and a literal regular weight, while theme.css set the body family/size/line-height through semantic tokens.
- src/shared/brand/brand.css already uses --font-family-ui, --font-weight-heavy, --font-size-xl and the heading token for the Brand wordmark. No second brand font family is justified by current evidence.
- The --font-family-data role currently aliases the UI family. No consumer of var(--font-family-data) was found in the current source search.
- --font-variant-data existed but was not consumed. Eight stylesheets declared tabular numerals independently: Scanner Preferences, PWA Update Prompt, Home UX, Desktop/Tablet Shell Navigation, LiquidDock, Shell Module Library and Stocktake Import.
- No local font file or @font-face declaration is present in the current runtime asset/source inventory. The existing Inter stack is therefore a fallback declaration, not proof that Inter is consistently installed on every device.

## 3. Implemented in this branch

### DS01-01 — One canonical root font-family/weight owner

- base.css now resolves root font-family through --font-family-ui and root font-weight through --font-weight-regular.
- The fallback retains the existing Inter/system family values.
- theme.css remains the sole canonical semantic typography token owner; the body and Brand wordmark continue to consume the same UI role.
- This is a value-preserving ownership migration, not a font-family or visual redesign.

### DS01-02 — Shared numeric typography token adoption

- Eight existing tabular-number consumer stylesheets now use font-variant-numeric: var(--font-variant-data, tabular-nums).
- The token is the shared owner for tabular figures. Its fallback preserves the previous behavior if the semantic token is unavailable.
- No numeric content, formatting, calculations, locale, table layout or data source changed.
- The existing --font-family-data remains an explicit extension point but aliases the UI family until a distinct data face demonstrates measurable benefit.

### DS01-03 — Regression contract

The existing design-foundation contract test now asserts:
- Root font-family and regular weight consume canonical tokens.
- UI/data family roles remain explicit.
- All eight tabular-number consumers use the shared data typography token and do not reintroduce raw declarations.

## 4. Font candidate evaluation

This is a research-level evaluation. It is not a rendered visual comparison, benchmark or adoption decision.

| Candidate | Evidence-supported strengths | Risks / work still required | Disposition |
|---|---|---|---|
| Current Inter/system stack | Current declared baseline; Inter is designed for screen/UI use and provides a broad weight/optical-size range in current releases. | No bundled font asset; actual appearance may differ by OS/browser fallback. Vietnamese-specific diacritic refinement has not been compared against operational copy. | Keep as baseline comparator, not as a guaranteed installed font. |
| Be Vietnam Pro | Fontsource documents refined Vietnamese letterforms/diacritics, 419-language coverage, nine static weights and SIL OFL-1.1. Package metadata exposes Latin, Latin Extended and Vietnamese subsets. | Static weights can mean multiple files; actual chosen WOFF2 subset bytes, glyph coverage for RetailOS data, visual density, line wrapping, font-display swap and offline first-load are not measured. | **Leading candidate for a rendered specimen**, not selected or shipped. |
| IBM Plex Sans | IBM documents extended-Latin support including Vietnamese and publishes the family under the SIL Open Font License. Its more technical character may suit operational/data-heavy contexts. | Vietnamese diacritic rendering, density, weight behavior and exact local WOFF2 payload still need specimen testing. | Secondary comparison candidate. |

### Research sources

- Be Vietnam Pro family, glyph intent, coverage, weights and license: [Fontsource family details](https://fontsource.org/fonts/be-vietnam-pro/about).
- Be Vietnam Pro self-hosting/subset/package guidance: [Fontsource usage](https://fontsource.org/fonts/be-vietnam-pro/use) and [npm package metadata](https://www.npmjs.com/package/@fontsource/be-vietnam-pro).
- IBM Plex family and extended-Latin Vietnamese coverage: [IBM Plex repository](https://github.com/IBM/plex) and [IBM Design Language](https://www.ibm.com/design/language/typography/typeface/).
- Inter feature overview: [Inter font reference](https://interfont.org/). Treat its feature/size statements as vendor documentation, not independent benchmark evidence.

### Candidate scorecard still required

Do not decide from language coverage or brand popularity alone. Render the same specimen using the current fallback, Be Vietnam Pro and IBM Plex Sans, with fixed viewport, font-size, line-height and weight settings.

Required strings and data:
- Vietnamese diacritics/stacked marks: “Điều chỉnh tồn kho — Đường, Sữa, Trứng, Khuyến mãi, Trung thu”.
- Operational labels: “Tồn khả dụng”, “Giá bán”, “Giá vốn”, “Số lượng thực tế”, “Chênh lệch”, “Không tìm thấy mã hàng”.
- Long product descriptions with uppercase abbreviations, punctuation and mixed Vietnamese/English.
- Numeric runs: “0 1 8 9”, “1.234.567”, “-12,50”, “₫ 125.000”, percentages, dates and barcodes.
- Dense table rows at 12–14px, body copy at 14–16px, headings and brand wordmark at their current semantic sizes.

Evaluate:
1. Diacritic placement, collision/clipping and shaping for Vietnamese.
2. Readability at small sizes and low-density phone displays.
3. Distinguishability of similar glyphs (I/l/1, O/0, 5/S, 8/B).
4. Numeric alignment, tabular figures, currency and decimal separators.
5. Width, wrapping, truncation and row-height impact on real Home/Stocktake/Import content.
6. Weight distinction at 400/500/600/700; avoid downloading unused weights.
7. WOFF2 payload for only the required subsets/weights, transfer/cache behavior and first-render layout shift.
8. Offline cold start, warm cache, failed font fetch and fallback rendering.
9. License notice retention and reproducible asset provenance.
10. Android Chrome, iOS Safari/PWA and Desktop browser rendering.

## 5. Recommended adoption shape if Be Vietnam Pro is approved later

- Prefer self-hosted, versioned WOFF2 assets; no remote runtime font service.
- Include only the Vietnamese/Latin subsets and weights proven necessary. Verify the actual package output rather than assuming the full family download size is the shipped payload.
- Retain a stable system fallback and explicit font-display behavior.
- Preload only the critical regular face if network/paint measurements justify it; do not preload every weight.
- Preserve the license file and record source/version/checksum.
- Keep --font-family-data aliased to UI initially. Split it into a separate numeric family only if table readability/alignment testing demonstrates a real benefit.
- Do not modify font sizes/line-height globally as a side effect of font adoption. Review wrapping and vertical rhythm per consumer.

## 6. Protected boundaries

- No font package, remote font URL, font binary, build dependency or CSS framework added.
- No change to color palette, BrandMark geometry, Brand colors, motion, surface, background, navigation, page composition or responsive breakpoints.
- No changes to auth/session, module IDs, data, calculations, Scanner runtime, Stocktake/Import persistence, PWA update lifecycle or deployment.
- Existing font fallback remains available if any future local font fails to load.

## 7. Validation record

| Check | Result |
|---|---|
| Current-main source baseline verified | Pass — PR #264 merge 110632ce1f7e0bef6a01d4ad4a5339726542a514 |
| Root family and weight canonicalized | Implemented; exact-head build/CI pending |
| Eight numeric typography consumers migrated | Implemented; exact-head contract/build pending |
| Design-foundation regression assertions added | Implemented; execution pending |
| Font metadata/license research | Pass — official/project/font-distribution sources reviewed |
| Same-screen rendered font specimen | Not run |
| WOFF2 subset byte comparison | Not run |
| Local preflight / TypeScript / production build | Not run in this session |
| Playwright screenshots / browser visual review | Not run |
| Physical iOS / Android PWA, offline cold start | Not run |
| Owner font selection/approval | Open |

## 8. DS-01 completion gates

DS-01 is not fully closed until:
1. The exact-head CI passes and the source diff is reviewed.
2. A same-screen font specimen is rendered and compared on real operational strings.
3. The chosen candidate's WOFF2 subset payload, license, fallback and offline behavior are verified.
4. The owner explicitly approves the font and its scope.
5. Only then may a separate bounded implementation slice add the local font asset and migrate the global family token.

No specific font is approved by this report.

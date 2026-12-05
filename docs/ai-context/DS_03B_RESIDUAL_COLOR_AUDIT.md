# DS-03B — Residual Color Source Audit

**Status:** Source audit complete at the recorded baseline. No source changes are included in this phase.  
**Repository:** `banjk124-hub/retailos-home`  
**Audited baseline:** `main` at `681ae80a5ec8740f8a969e10f67eacb5099b6b56` (DS-02 PR #266 merge, 2026-12-02)  
**Scope:** Residual color literals and semantic-token coverage across CSS/SCSS and TSX; source ownership, import/cascade context, intentional visual treatments, semantic gaps and migration priorities.  
**Related records:** `DS_02_SEMANTIC_COLOR_SYSTEM.md`, `AUDIT_03_CSS_DESIGN_FOUNDATION.md`, `AUDIT_03B_CSS_CASCADE_OWNERSHIP.md`, `CSS_01_CSS_OWNERSHIP_MIGRATION.md`.

> This is a color-semantics audit, not a second CSS ownership/consolidation audit. Existing AUDIT-03 records already map stylesheet ownership and cascade risk. DS-03B adds the color-role and migration disposition layer.

## 1. Executive result

The DS-02 semantic foundation is present, and several feature surfaces already consume it. However, the source tree still contains multiple generations of color values and a meaningful amount of local styling that is not yet mapped to the selected Light/Dark/Hybrid roles.

The remaining work is **not** one homogeneous “replace every HEX” task:

- Some values are legacy brand, text, surface, focus or status values that should converge on semantic roles.
- Some are intentional dark camera/viewfinder surfaces, spotlight overlays, gradients, shadows, glows, and Brand illustration treatments. They need contextual review, not automatic token replacement.
- Some are CSS fallback values behind already-defined semantic variables. They are dormant in the normal application import path but remain inconsistent and can reappear when a token is unavailable.
- Some are domain identity colors (department/module group) and must remain distinct from operational status and numeric data meaning.
- Some stylesheets are development-only references or structural presentation wrappers, not production color consumers.

**Conclusion:** DS-03B confirms that DS-03C should be a bounded, owner-aware migration. Do not start global HEX replacement, stylesheet consolidation, or Dark runtime activation from this audit alone.

## 2. Audit method and evidence boundary

### 2.1 Files and baseline

The recursive Git tree at `681ae80` contains:

- **41 CSS/SCSS stylesheets**, totaling **411,992 bytes**.
- **58 TSX files**.
- The largest CSS sources are:
  - `src/styles/mobile-tuning.css` — 76,291 bytes.
  - `src/features/stocktake-import/components/stocktake-import.css` — 65,296 bytes.
  - `src/styles/theme.css` — 23,743 bytes.
  - `src/styles/login-experience.css` — 21,566 bytes.
  - `src/styles/home-ux.css` — 21,528 bytes.
  - `src/styles/home.css` — 19,283 bytes.

The six largest files account for approximately 55% of tracked CSS source bytes. This is a concentration signal only; file size does not establish color debt, runtime cost or unused selectors.

### 2.2 Static scan

- Inspected all 41 stylesheet files for color-bearing declarations, CSS custom properties, literal HEX/RGB/HSL values, gradients, alpha colors, focus colors and fallback values.
- Inspected all 58 TSX files for direct color literals and inline-style patterns. No direct HEX/RGB/HSL color literals were detected in the TSX source scan. This does **not** prove there are no runtime-generated styles, token strings, SVG fills, canvas drawing colors, data-driven styles or colors in non-TSX assets.
- Traced the global stylesheet import order in `src/main.tsx`, the ordered Home stylesheet imports in `HomeScreen.tsx`, and selected feature-owned import sites.
- Reused existing AUDIT-03 findings for selector overlap, stylesheet ownership and cascade risk instead of repeating their full scope.

### 2.3 Limits

This is a source-level audit. It does not include browser CSSOM/computed-style capture, exhaustive state/viewport screenshots, contrast calculations for every translucent composite, physical iOS/Android inspection, or proof that any selector is unused. Static source evidence cannot determine every winning declaration across media queries, dynamic classes, portals, runtime state and device-specific rendering.

## 3. Global foundation findings

### DS03B-F01 — The token authority is sound, but `theme.css` still mixes token definitions and component presentation

**Evidence:** `src/styles/theme.css` contains the Light and Dark semantic token sets, compatibility aliases, focus/elevation roles, and Home/department presentation selectors (notably the component rules from approximately lines 403–488).

**Risk:** Token authority and component presentation remain coupled in one file. Adding more feature selectors here would turn the canonical token owner into a global component stylesheet and increase cascade ambiguity.

**Disposition:**
- Keep `theme.css` as the single semantic token authority.
- Do not move more component selectors into it.
- A separate, bounded ownership task may relocate existing component selectors only after import/cascade and computed-style evidence.
- Preserve compatibility aliases until all consumers are traced and parity is demonstrated.

### DS03B-F02 — Legacy root values remain in `base.css` and are only partly superseded

**Evidence:** `src/styles/base.css` still declares legacy root foreground/background values (`#20283b`, `#f4f6fa`), legacy `--ink` / `--blue` variables, blue focus styling and a blue selection pair. `theme.css` is imported later and defines a second selection pair and focus contract.

**Risk:** Some declarations are likely superseded by later theme rules, while root background and legacy custom properties may remain available to consumers. Source order alone does not prove the computed result for every page.

**Disposition:** Trace each remaining consumer and capture computed styles before changing or deleting the old values. Selection highlight and global root canvas should receive explicit semantic roles if they remain part of the intended system.

### DS03B-F03 — The global override layer is the largest color/cascade risk

**Evidence:** `src/styles/mobile-tuning.css` is globally imported from `main.tsx`, is 76,291 bytes, and includes broad selectors and later Home, overlay, notification, navigation and visual-atmosphere rules. It contains many translucent whites, pink/red gradients and shadows, in addition to responsive and interaction rules.

**Risk:** A local color change can be overridden by a later rule or unintentionally affect more than one feature. The file name does not represent its actual ownership.

**Disposition:**
- Do not bulk-replace colors or move/delete this stylesheet.
- Map color-bearing selector groups to their real consumers.
- Keep structural, touch, safe-area, reduced-motion, power-conserve and performance behavior outside the color migration unless a separate verified requirement demands a change.
- Use computed-style evidence for the high-impact selector groups.

### DS03B-F04 — Home retains a legacy palette beneath a newer semantic presentation layer

**Evidence:**
- `HomeScreen.tsx` imports `home.css` → `home-ux.css` → `home-engine.css` → `home-redesign.css`.
- `home.css` still contains a dense blue/indigo, green, amber, rose and neutral palette.
- `home-engine.css` uses semantic roles for the main canvas and Spotlight but retains contextual dark Spotlight gradients, highlights and shadow colors.
- `home-ux.css` uses semantic notification and spotlight text roles alongside translucent overlay treatments.
- `home-redesign.css` uses semantic surfaces and roles while retaining decorative red/blue gradients, alpha highlights and shadows.
- `theme.css` also contains Home-specific selectors, so the Home color story is distributed across the token file and four feature stylesheets.

**Risk:** Replacing all values in `home.css` would be unsafe. Some declarations are superseded by later Home styles, some still provide visible component states, and some are intentionally decorative.

**Disposition:** Build a selector/property-level Home color map before migration. Distinguish component semantics (text, surfaces, focus, status, data) from decorative art (Spotlight atmosphere, orbs, glows, grid, highlights and shadows). Do not assume that a source literal is unused because a later stylesheet exists.

## 4. Feature and shared-component findings

### DS03B-F05 — Scanner Preferences is a concentrated legacy palette

**Evidence:** `src/styles/scanner-preferences.css` uses local values for card borders/surfaces, icon tint, text hierarchy, toggle off/on states, unavailable feedback, volume accent, focus ring, beep preview and symbology groups. It contains approximately 22 distinct literal color values in a compact stylesheet.

**Risk:** Scanner Preferences does not yet share the selected semantic palette consistently. The green symbology switch represents an enabled control state, not a general operation-success message; the unavailable state is not a brand accent.

**Disposition:** Migrate by role: preference surface/text/border, control on/off, brand accent, unavailable/warning feedback, focus and preview. Keep control state semantics distinct from scanner decode/result status. Do not change Scanner settings behavior or scanner engine code.

### DS03B-F06 — Camera/viewfinder colors are intentionally inverse and must not be normalized to ordinary page surfaces

**Evidence:**
- `barcode-scanner-presentation.css` uses a dark radial preview, dark translucent control surfaces, white reticle/labels and a distinct error treatment.
- `stocktake-scanner-presentation.css` contains a similar dark preview/reticle system, plus separate scanner surface and instruction colors.
- `scanner-shared-controls.css` uses translucent dark controls and a light inverse state.

**Risk:** The camera image needs a stable dark presentation context for visibility. Applying ordinary Light page tokens to the preview, reticle mask or camera controls could reduce contrast and make scanning feedback harder to read. The two feature-owned scanners also have overlapping visual roles but distinct ownership.

**Disposition:**
- Preserve the dark viewfinder, reticle, masking and camera-control contrast as an intentional inverse context.
- Map foreground, border, inverse surface and error/status pairs to explicit contextual roles where appropriate.
- Validate text/reticle/control contrast against the actual camera image and overlay composition, not against the page canvas.
- Do not merge the two scanner stylesheets or touch camera/runtime lifecycle in DS-03C.

### DS03B-F07 — Stocktake core is already strongly semantic; scanner presentation remains the exception

**Evidence:** `src/features/stocktake/components/stocktake.css` primarily consumes canonical text, surface, border, brand, status, focus, overlay and Spotlight tokens. `stocktake-scanner-presentation.css` remains locally styled for the camera context.

**Disposition:** Treat Stocktake core as a low-priority verification/edge-case pass, not a broad rewrite. Keep the camera presentation on the inverse-context path described above.

### DS03B-F08 — Stocktake Import is partially migrated, with residual local semantic and decorative colors

**Evidence:** `stocktake-import.css` (65,296 bytes) already contains extensive `--color-*` token usage for text, surfaces, borders, brand, status and Spotlight. Remaining literals include:
- Blue information/icon and inline feedback values.
- Green save/notice treatments.
- Amber warning/unsaved alpha surfaces.
- Hardcoded status borders for ready/warning/invalid/dirty states.
- Row hover/error tints and input focus shadow.
- Blue-tinted file/zone gradients, panel highlights and shadows.
- Several later override rules with `!important` that use local blue values.

**Risk:** This stylesheet is not “unmigrated”; it is a mixed state. A global replacement would discard intentional gradients and could conflate info, success, warning, error and source-format identity.

**Disposition:**
- Preserve the existing feature ownership and cohesive stylesheet.
- Map remaining literal values to semantic roles property-by-property.
- Identify whether blue means informational status, file/source identity, selection or decoration before choosing a token.
- Use existing data roles only when their meaning matches; do not substitute category identity for operational status.
- Keep alpha/shadow/gradient values local when they are purely decorative and validated in context.

### DS03B-F09 — Journey loading and exit-confirmation surfaces retain a separate legacy palette

**Evidence:**
- `ActivePageHost.css` includes a light pink page-loading backdrop, local text colors, spinner color and fallback values for shared text/surface/elevation tokens.
- `JourneyExitConfirmation.css` contains hardcoded backdrop, panel, text, danger action, hover and focus colors.

**Risk:** These are system-owned surfaces that can appear over multiple feature contexts. They should not inherit a feature-specific palette. Their local hardcoded values also mean they are not yet guaranteed to follow the Dark token contract if runtime activation is later approved.

**Disposition:** Map panel/text/border/elevation/backdrop/focus/danger roles to shared system semantics. Keep loading/exit orchestration and transition behavior untouched. Validate backdrop compositing and focus against the rendered dialog.

### DS03B-F10 — Desktop and Tablet Shell navigation still use a parallel local red/neutral set

**Evidence:** `DesktopShellNavigation.css` and `TabletShellNavigation.css` contain matching local neutral text, pale red active/hover surfaces, red action colors, badge fills, separators and focus rings. `DesktopShellModuleLibrary.css` and `ShellModuleLibrary.css` already use module-group semantic tokens.

**Risk:** Navigation identity and interaction colors can drift from the canonical Brand/Surface/Focus roles. However, Desktop and Tablet presentation are intentionally separate platform owners.

**Disposition:** Migrate the shared semantic meaning to canonical tokens while retaining the separate Desktop and Tablet composition/stylesheets. Do not combine platform presentation to reduce repeated values.

### DS03B-F11 — Shared Brand and Surface primitives retain stale fallback literals

**Evidence:**
- `brand.css` falls back to older primary/deep/ink/muted values when canonical Brand variables are unavailable; it also has a distinct dark-surface override and decorative mark shadows.
- `surface.css` consistently prefers semantic variables but retains older fallback values for text, surfaces, borders, focus and danger.

**Risk:** In the standard application import path these fallbacks are generally dormant because `theme.css` supplies the variables. They can reappear in isolated embedding, tests, Storybook-like contexts or if a token is removed/renamed. The fallback values do not all match the selected palette.

**Disposition:** Align or deliberately retain each fallback only after confirming its supported standalone-use contract. Preserve Brand-specific dark overrides and decorative shadows where they are part of the logo/mark treatment. Do not remove fallbacks merely because the main application currently defines the variables.

### DS03B-F12 — Navigation dock and native-experience treatments are mostly visual materials, not missing semantic roles

**Evidence:** `LiquidDock.css` and `native-experience.css` contain many translucent whites, red gradients, alpha borders, highlights and shadows. They are concentrated in distinctive surfaces, active states and visual atmosphere.

**Risk:** These values are not interchangeable with ordinary page surface or text tokens. Some are material/brand composition; others are interactive state or focus and should be semantic.

**Disposition:** Split each rule into:
1. semantic interaction state (text, active/selected, focus, disabled, badge/status), which should use canonical roles; and
2. visual material (gradient stops, glints, alpha borders, decorative shadows), which may remain local after contextual validation.

Do not replace the entire treatment with a flat token or redesign the component during DS-03C.

### DS03B-F13 — Development-only Typography Specimen still shows the pre-DS-02 palette

**Evidence:** `typography-specimen.css` contains a local neutral/red/status palette. `TypographySpecimen.tsx` imports it, and `SettingsHub.tsx` gates its entry behind `import.meta.env.DEV`; the existing contract test explicitly preserves the development-only behavior.

**Risk:** The specimen can become a misleading reference if it continues to demonstrate old values after the shared palette has changed. It is not a production feature surface.

**Disposition:** Decide whether the specimen is intended to demonstrate the current DS-02 semantic palette. If yes, update its presentation in a separate bounded task while preserving its development-only gate and sample content. Do not treat it as a production migration blocker.

### DS03B-F14 — Login, PWA and Settings are comparatively well aligned

**Evidence:**
- `login-experience.css` retains a small set of local visual/brand treatments; `login-compact-landscape.css` has no direct color literals in the scan.
- `pwa-update-prompt.css` primarily consumes semantic tokens, with a small residual shadow tint.
- `settings-dialog.css` and `settings-hub.css` use semantic roles for the shared shell/content.
- Shell module-library styles already use category/module-group tokens.

**Disposition:** Keep these as verification/edge-case passes. Avoid reopening completed presentation work unless a specific consumer or rendered-state defect is found.

## 5. Semantic token gaps to consider in DS-03C

The current foundation has strong coverage for Brand, text, surfaces, borders, warning/danger status pairs, data roles, category/module identity, Spotlight and overlay backdrop. The audit identified these potential gaps from actual residual consumers:

| Potential role gap | Why it appears | Handling |
|---|---|---|
| Success status surface/border | Import success/ready and scanner enabled/available states use local green tints | Define only if the consumers share the same operational meaning; do not reuse a department Fresh green just because it looks similar |
| Info status surface/border | Import file/source/inline info treatments use several blue values | First classify information vs source identity vs selection vs decoration |
| Neutral status surface/border | Loading/neutral feedback and system overlays use local alpha neutrals | Add a pair only where a real status component needs it |
| Selection surface/foreground | Global selection colors remain hardcoded in base/theme | Define a pair if the selection treatment is part of the accepted product-wide contract |
| Contextual inverse/focus pairs | Scanner viewfinder and system dialogs have local focus/reticle treatments | Preserve context-specific contrast; do not assume page focus token is always correct over camera/video or dark overlays |

These are **candidate gaps**, not automatic authorization to expand the token namespace. DS-03C should show the real consumer set and foreground/surface pairs before introducing new variables.

## 6. Full stylesheet inventory and disposition

All 41 tracked stylesheets were included in the source scan.

| Owner / group | Stylesheets | Audit disposition |
|---|---|---|
| Global foundation | `base.css`, `theme.css`, `responsive.css`, `mobile-tuning.css`, `adaptive-appearance.css`, `native-experience.css`, `performance.css`, `interactions.css` | Mixed semantic and legacy. Highest priority is property/selector ownership and cascade proof; preserve responsive, motion and power-mode contracts |
| Home | `home.css`, `home-ux.css`, `home-engine.css`, `home-redesign.css` | Mixed legacy and semantic; preserve import order and separate decorative Spotlight composition from component semantics |
| Home presentation wrappers | `DesktopHomePresentation.css`, `MobileHomePresentation.css`, `TabletHomeCompatibilityPresentation.css` | Structural/near-empty wrappers; no meaningful residual color layer detected |
| Shell | `AuthenticatedShellPresentationRoot.css`, `DesktopShellModuleLibrary.css`, `FeatureMobileShortcuts.css`, `ShellModuleLibrary.css` | Mostly tokenized/structural; keep platform-specific ownership |
| Navigation | `DesktopShellNavigation.css`, `MobileShellNavigation.css`, `TabletShellNavigation.css`, `LiquidDock.css` | Desktop/Tablet local red/neutral set; dock contains intentional brand/material effects; Mobile stylesheet has no meaningful local palette in the scan |
| Journey | `ActivePageHost.css`, `JourneyExitConfirmation.css` | System-owned surfaces with residual legacy colors/fallbacks; migrate as shared system roles |
| Scanner | `barcode-scanner-presentation.css`, `scanner-shared-controls.css`, `scanner-preferences.css` | Preferences require semantic migration; camera/viewfinder stays inverse-context and requires contextual QA |
| Stocktake | `stocktake.css`, `stocktake-scanner-presentation.css` | Core workspace largely semantic; camera surface retains intentional dark local palette |
| Stocktake Import | `stocktake-import.css` | Partially migrated; map remaining info/success/warning/error and decorative values |
| Login | `login-experience.css`, `login-compact-landscape.css` | Mostly semantic/brand treatment; targeted edge-case review |
| Settings | `settings-dialog.css`, `settings-hub.css` | Semantic-token consumers; low migration priority |
| PWA | `pwa-update-prompt.css` | Mostly semantic; small shadow residue |
| Shared primitives | `brand.css`, `surface.css`, `motion.css` | Brand/Surface fallback alignment; Motion has no material residual color layer |
| Development reference | `typography-specimen.css` | Development-only specimen; update only if it is intended to demonstrate current DS-02 values |

## 7. Recommended DS-03C execution sequence

1. **DS-03C1 — Shared fallback and system surfaces:** `base.css`, Brand/Surface fallbacks, Journey loading/exit confirmation, global selection/focus. Capture current computed styles before modifying any fallback or duplicate rule.
2. **DS-03C2 — Scanner and Stocktake:** Scanner Preferences and semantic feedback first; preserve camera/viewfinder inverse surfaces and validate overlays separately. Stocktake core needs only an edge-case pass.
3. **DS-03C3 — Stocktake Import:** migrate remaining semantic info/success/warning/error and status-border roles; retain decorative gradients/shadows after classification.
4. **DS-03C4 — Shell navigation and shared dock:** unify semantic action/active/focus/badge roles while preserving Desktop/Tablet/Mobile ownership and distinct composition.
5. **DS-03C5 — Home residual palette:** build a selector/property consumer map across the four ordered Home stylesheets, `theme.css` Home selectors and relevant `mobile-tuning.css` groups. Migrate only verified active semantic consumers; retain intentional Spotlight/ambient artwork.
6. **DS-03C6 — Token gap decision and validation:** add only justified status/selection/inverse pairs; validate contrast and representative computed styles for Light and Hybrid. Use a controlled test fixture for Dark token evaluation without enabling user-facing Dark runtime.

Each slice should be independently reviewable and preserve existing feature ownership, business behavior, navigation, scanner runtime, reduced-motion, power-conserve, offline and responsive contracts.

## 8. Protected boundaries and explicit non-goals

- No source code, CSS, token values, runtime appearance behavior, business logic, dependencies, tests or deployment configuration were changed in DS-03B.
- Do not globally replace HEX/RGB values.
- Do not treat every literal as a semantic-token defect.
- Do not delete or consolidate CSS based on size, naming, duplicate-looking values or a static scan.
- Do not merge Desktop/Tablet/Mobile presentation stylesheets.
- Do not recolor camera preview/reticle surfaces as ordinary page surfaces.
- Do not conflate department/module identity, data polarity and operational status.
- Do not enable Dark runtime until feature migration, Settings ownership and runtime preference/persistence are separately reviewed.
- Do not claim browser visual, alpha-compositing or physical-device acceptance from source inspection.

## 9. Validation and handoff

**Source validation completed:**
- Recursive tree and exact source baseline verified.
- 41 CSS/SCSS files scanned.
- 58 TSX files scanned for direct literal colors and inline-style patterns.
- Global and Home import order traced.
- High-impact feature/shared stylesheet owners and selected line-level examples inspected.
- Existing AUDIT-03 cascade/ownership findings reviewed to avoid duplicating or contradicting prior work.

**Not performed at the DS-03B audit stage (the implementation validation is recorded in section 10):**
- Build/test execution at the time of the source-only audit.
- Full-site browser CSSOM/computed-style capture.
- Exhaustive foreground/background and alpha-compositing contrast matrix.
- Physical iOS/Android device QA.
- Dark runtime activation or production promotion.

**DS-03B decision:** The source inventory was complete enough to begin bounded DS-03C execution. The sequence and implementation outcome are recorded in section 10.

**Documentation continuity:** DS-03A PR #267 subsequently merged into `main` at merge commit `7811af5dc24263dc9f33643a1f8b8878c591988e` on 2026-12-02. The DS-03B audit baseline remains the historical DS-02 merge commit `681ae80a5ec8740f8a969e10f67eacb5099b6b56`; DS-03C is implemented in this follow-up PR without editing the six DS-03A documentation files.


## 10. DS-03C implementation record — follow-up in PR #268

**Implementation status:** C1–C6 source migration and contract coverage are complete in this PR. This section supersedes the DS-03B planning-only handoff above; it does not change the historical scope of the original DS-03B audit.

**Execution context**
- Repository: `banjk124-hub/retailos-home`
- Branch: `audit/ds-03b-residual-color-audit`
- PR: #268
- Audited source baseline: DS-02 merge commit `681ae80a5ec8740f8a969e10f67eacb5099b6b56`
- DS-03A documentation PR #267 is now merged to `main` (merge commit recorded above).

### 10.1 Completed implementation slices

| Slice | Result |
|---|---|
| C1 — Shared/system surfaces | Aligned base selection/focus behavior, Brand and Surface fallbacks, Journey loading/error/exit surfaces with canonical semantic roles. |
| C2 — Scanner Preferences | Migrated preference surfaces, labels, focus and enabled symbology state. Added a distinct `--color-control-enabled` role; camera preview, reticle and scanner runtime were not changed. |
| C3 — Stocktake Import | Migrated information, success, warning, danger, selection and focus colors to semantic roles while preserving workflow states and decorative materials. |
| C4 — Shell Navigation | Aligned Desktop, Tablet and LiquidDock active/hover/focus/navigation states without merging platform-owned stylesheets or flattening Dock materials. |
| C5 — Home | Migrated Home canvas, navigation, metrics, activity, filters, search, module identities, notification states, Calendar modal, Library modal and Spotlight nested notice surfaces. |
| C6 — Token gaps and validation | Added only roles with real consumers and extended contract tests for Light/Dark definitions and contrast. |

### 10.2 Token-gap decisions

Added or completed the following semantic roles in both Light and Dark token sets:
- `--color-status-success-surface` / `--color-status-success-border`
- `--color-status-info-surface` / `--color-status-info-border`
- `--color-selection-surface` / `--color-selection-foreground`
- `--color-control-enabled` — deliberately separate from success feedback
- `--color-module-group-cyan` / `--color-module-group-cyan-tint` — preserves the active `tone: cyan` module identity rather than collapsing it into blue
- Existing `--color-on-surface-spotlight` is reused for keyboard focus on the dark Spotlight surface; no redundant inverse-focus token was added.

No separate neutral-status surface pair was added: current neutral states are adequately represented by existing neutral surface and text roles. Camera reticles remain local inverse overlays because they are optical scanner affordances, not ordinary page focus states.

### 10.3 Residual values intentionally retained

- Camera/viewfinder inverse surfaces, reticles and overlays remain unchanged.
- Spotlight, Dock and modal translucent materials, alpha borders, shadows, gradients and glows remain where they represent material/decorative treatment rather than semantic state.
- The remaining direct color values in legacy `hero-*` rules in `home.css` were checked against the current Home feature TS/TSX sources and have no current markup references. They were retained rather than deleted as part of a color migration.
- No global literal replacement, stylesheet consolidation, component ownership change or feature behavior change was performed.

### 10.4 Contract and runtime validation

Updated:
- `scripts/test-design-foundation-contract.mjs` — canonical fallback checks; Light/Dark token presence; success/info/selection/module-cyan contrast; enabled-control contrast against the actual Light/Dark canvas; Home, Spotlight, Journey and Scanner semantic-consumer assertions.
- `scripts/test-scanner-symbology-settings.mjs` — verifies the enabled switch consumes the dedicated control-enabled token rather than asserting a literal green.

**Latest successful CI:** run #2527, `46916168045`, on commit `7fa14c7dc1aa95af8408fc2526ab352b7def5db5`.
- Local-equivalent preflight: Pass.
- TypeScript and production build: Pass.
- PR-base bundle build and comparison: Pass.
- Playwright responsive/runtime evidence: **27/27 passed**.
- Runtime and bundle evidence artifacts uploaded successfully.

**Bundle impact versus PR base**
- Entrypoint gzip: +112 bytes (+0.1%).
- Total emitted raw bytes: +13,723 bytes (+0.6%).
- Total emitted gzip bytes: -361 bytes (effectively flat).
- Both baseline and current manifests were available for comparison.

The latest mobile and desktop Home runtime captures were reviewed. This exposed and corrected the Spotlight notice panel's low-contrast white-on-light treatment; the nested notice panel, toggle, empty state and warning indicator now use their appropriate semantic roles.

### 10.5 Remaining acceptance boundary

- Physical iOS/Android device QA and a full-site computed-style/alpha-compositing matrix remain separate acceptance work; the CI browser suite is not a substitute for physical-device review.
- Dark token definitions are present and contract-tested, but Dark runtime remains inactive. Do not activate it as part of this PR.
- No production promotion, merge or Ready-state transition was performed. PR #268 remains the review boundary for this work.


## 11. DS-03D — Scanner inverse-context semantic color follow-up

**Scope:** Home Barcode Scanner, Stocktake Scanner and their narrowly shared torch control.

**Migration:**
- Scanner header/controls and neutral camera messages now consume the existing inverse foreground and border roles.
- Camera error feedback now uses the existing inverse danger foreground/surface pair.
- Stocktake scanner's light configuration surface, heading and instruction text now consume canonical surface/text/elevation roles.
- Shared torch-control active state now uses semantic raised-surface and primary-text roles.

**Intentionally retained:**
- Dark viewfinder radial gradients and camera fallback backgrounds.
- Reticle mask, scan-line accent/glow and translucent control materials.
- Scanner preview/video sizing, visibility, transition and reduced-motion rules.

**Protected boundary:** No scanner engine, camera lease/session, focus recovery, decode, torch capability, stocktake workflow, persistence or navigation behavior changed. No new token namespace or stylesheet ownership was introduced.

**Validation added:** `scripts/test-scanner-presentation.mjs` asserts semantic color consumers while preserving preview-readiness, feature stylesheet ownership and inverse optical treatment. Browser visual/compositing and physical-device QA remain required before claiming full visual acceptance.


## 12. DS-03E — Feature color migration and semantic consistency closeout

**Source baseline:** main at 6e3e2999e888928db21f63a60f43d5150eb02bfe (DS-03D PR #289 merge, 2026-12-05).  
**Implementation branch:** feat/ds-03e-feature-color-migration.  
**Scope:** Close the remaining bounded semantic-color defects found in the current feature/shared stylesheet review. This is not a global literal purge or CSS ownership refactor.

### 12.1 Source audit

- Enumerated all **42 tracked CSS/SCSS stylesheets** from the recursive repository tree and inspected their color-bearing declarations.
- Cross-checked affected feature owners and the existing Design Foundation contract test.
- Confirmed that most residual values belong to deliberate materials, inverse contexts, brand art, optical scanner geometry, gradients, glows, shadows or CSS fallbacks. They are not automatically semantic-token defects.
- The targeted implementation addresses semantic foreground/surface/status declarations, not decorative material values.

### 12.2 Implemented migrations

| Area | Change |
|---|---|
| Account Management | Replaced undefined --color-feedback-* references with existing success/danger status foreground/surface pairs |
| Account Management controls | Replaced unresolved generic surface variables and legacy aliases with canonical panel/input/subtle/border/text roles |
| Typography Specimen | Replaced its independent legacy palette with current DS-02 canvas, panel, spotlight, text, status and data roles |
| Adaptive Appearance | Replaced partial/unavailable notification gradients and local status borders with existing warning/danger semantic pairs; inverse Spotlight borders now derive from inverse foreground roles |
| Home Barcode Scanner | Migrated remaining inverse-context heading, close-control and retry-control foreground/border treatment to the existing Spotlight foreground role while retaining translucent material composition |

### 12.3 Deliberately retained

- Camera viewfinder fallback gradients/backgrounds, preview surfaces, reticle/mask and scan-line accent/glow remain local optical treatments.
- Translucent camera controls retain their alpha/material behavior; only semantic foreground/border inputs are tokenized.
- Brand illustration/mark highlights, Home Spotlight atmosphere, Dock materials, shadows and decorative gradients remain contextual visual treatments.
- No new token namespace or token value was added.
- No CSS file ownership, stylesheet import order, feature layout, business logic, scanner lifecycle, decoder, camera session, navigation, PWA, persistence, reduced-motion or power-mode behavior changed.
- Dark runtime remains inactive.

### 12.4 Regression coverage

Extended scripts/test-design-foundation-contract.mjs to protect:
- Account Management status pairs and canonical field/control surfaces.
- Absence of unresolved --color-feedback-* and legacy semantic aliases in the migrated Account Management stylesheet.
- Typography Specimen consumption of the canonical semantic palette and absence of a parallel local palette.
- Adaptive partial/unavailable status pair consumption and inverse-context foreground-derived borders.
- Home Scanner inverse foreground migration and preservation of its local optical viewfinder treatment.

### 12.5 Acceptance boundary

Source-level migration and contract coverage are included in this phase. CI must pass on the exact PR head. Browser CSSOM/computed-style and alpha-compositing review, physical iOS/Android QA and any later Dark runtime activation remain separate gates. No Production promotion is included.

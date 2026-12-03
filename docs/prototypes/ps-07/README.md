# PS-07 Interactive Presentation Prototype

This is an isolated, dependency-free HTML prototype. It is not imported by the RetailOS PWA and does not change production application code.

## Open locally

From the repository root:

```bash
python3 -m http.server 4173
```

Then open:

`http://localhost:4173/docs/prototypes/ps-07/`

Alternatively, open `index.html` directly in a modern browser.

## Included explorations

- A — Quiet Operational Canvas
- B — Contextual Retail Workspace (current working direction)
- C — Editorial Retail Workspace
- D — Command Surface

Use the Variant selector to compare the same content under different composition treatments. Use the Desktop / Mobile control to constrain the prototype viewport to a 430px-wide frame; resize the browser for other breakpoints.

## Interactive areas

- Home and Module Library navigation.
- Module search filtering.
- Stocktake Import zone selection, editable quantity fixtures, dirty indicator and save feedback.
- Login employee-code validation and simulated identity handoff.
- Settings / Update Center modal and safe-state copy.
- Reduced-motion preference follows the browser setting.

## Fixture and safety boundary

All names, quantities, counts and update states in this prototype are presentation fixtures. No real employee authentication, file parsing, workbook import, IndexedDB persistence, export, barcode camera, PWA update download or activation is connected. Buttons that would mutate business data explicitly report demo-only behavior.

The prototype must not be treated as a working RetailOS build or as acceptance of any production source migration.

## Contract check

Run the source-level prototype contract checks from the repository root:

```bash
node scripts/test-ps-07-prototype.mjs
```

## Browser checks\n\nRun the isolated Chromium interaction suite from the repository root:\n\n```bash\nnpx playwright test --config=playwright.ps07.config.ts\n```\n\nThe existing RetailOS CI workflow runs these checks on pull requests.\n\n## Verification status

Source artifact authored in PS-07 PR #275. Automated Chromium verification passed in CI run #2581 on commit `8c5eeecf533abd3f0aadd966e684b699a814d4c7` (6/6 interaction/evidence tests). CI #2573 captured the production RetailOS rendered baseline; CI #2581 captured four Home variants at matched Desktop/Mobile viewports, Contextual Library/Import/Login states, a 100-row Import fixture and computed-style/layout JSON. These are Chromium captures, not physical-device QA. Representative-user task observation, actual mobile keyboard behavior, screen-reader evaluation and performance profiling remain separate acceptance activities.

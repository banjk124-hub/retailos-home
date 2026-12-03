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

Source artifact authored in PS-07 PR #275. It has not yet been opened in a browser or exercised by Playwright / physical-device QA in the current execution environment. Record browser/version, viewport, theme, reduced-motion state, screenshots, task observations and regressions before treating PS-07 evaluation as accepted.

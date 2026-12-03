# PS-07 Contextual RetailOS — source implementation record

The original isolated HTML prototype remains in this folder as a **design comparison and historical reference only**. It is not the implementation target and does not need to be deployed for owner review. Current review and acceptance are performed against the actual RetailOS application source on PR #275.

## Reference prototype

- A — Quiet Operational Canvas
- B — Contextual Retail Workspace
- C — Editorial Retail Workspace
- D — Command Surface

The prototype uses fixture data and has no real employee authentication, file parsing, workbook import, IndexedDB persistence, export, barcode camera, PWA update download or activation.

## Current source implementation

The owner approved Contextual RetailOS with a restrained cinematic retail character, DS-02 semantic palette, DS-01 Be Vietnam Pro typography, refined icon/component feedback and Apple-level interaction continuity without copying Apple's visual language or using Liquid Glass as a mandatory material.

The first source slice on PR #275:
- Removes redundant authenticated-shell ambient orbs and the decorative full-viewport PageGlassDock.
- Gives the authenticated scene one scoped background owner, using DS-02 semantic roles.
- Refines the shared Mobile Dock active indicator, primary action surface and label legibility.
- Adds runtime evidence assertions for the authenticated presentation boundary.

No authentication/session, data, Journey, feature, scanner, import/export or PWA release behavior is intentionally changed.

## Verification

The repository's CI runs production preflight, TypeScript/production builds, browser regression tests, source contracts and the isolated prototype comparison suite. The prototype remains useful as a reference; it is not proof of production acceptance.

Current source implementation and its verification limits are documented in `docs/ai-context/PS_07_RUNTIME_PROTOTYPE_EVALUATION.md`. Automated Chromium verification is useful for regression and layout evidence, but does not replace physical-device, representative-user, assistive-technology or runtime-performance evaluation.

## Open locally (reference only)

From the repository root:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173/docs/prototypes/ps-07/`.

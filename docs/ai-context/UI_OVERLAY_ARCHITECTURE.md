# RetailOS UI overlay and viewport architecture

**Status:** Implemented on PR #102 branch `fix/ux-cross-platform-core-audit`; automated checks are recorded in the PR. Physical-device acceptance remains pending.

## Scope and ownership

This document is the source of truth for modal/overlay lifecycle, page scroll locking and viewport-safe overlay layout. Feature modules own their content and close behavior; the shared layer owns only cross-overlay scroll-lock coordination. It does not own scanner camera lifecycle, module business state or feature presentation.

| Surface | Owner | Modal behavior | Background scroll lock |
|---|---|---|---|
| Home barcode camera | `HomeScreen` + `BarcodeScanner` | Full-screen camera surface | Home owns lock while `isBarcodeScannerOpen` |
| Barcode lookup result | `HomeScreen` | Dialog | Home owns lock while result exists |
| Calendar | `HomeScreen` | Dialog with exit state | Home owns lock until close transition completes |
| Notification detail | `HomeScreen` | Dialog with exit state | Home owns lock until detail is removed |
| Module library | `HomeScreen` + `MotionSheet` | Sheet/dialog | Home owns lock until exit animation completes |
| Settings | `SettingsHub` | Dialog | Home + SettingsHub acquire coordinated locks |
| Scanner settings | `ScannerSettingsPanel` | Dialog | Home + panel acquire coordinated locks |
| Stocktake | `StocktakeModule` | Full-screen on mobile, centered panel on desktop | Module acquires lock |
| Stocktake Import | `StocktakeImportModule` | Full-screen on mobile, workspace panel on desktop | Module acquires lock |
| Notification popover | `HomeScreen` | Non-modal anchored popover | No page lock by design |

## Shared scroll-lock contract

- `src/shared/services/bodyScrollLock.js` is the single lock manager.
- `acquireBodyScrollLock(document)` increments a per-document reference count and captures the original inline `body.style.overflow` on the first acquisition.
- Each acquisition returns an idempotent release callback.
- The original inline overflow value is restored only when the final owner releases.
- Separate documents have independent state.
- `src/shared/hooks/useBodyScrollLock.ts` binds acquisition/release to React effect lifecycle.
- Do not add independent `previousOverflow` snapshot/restore logic to a new overlay. Use the shared hook or explicitly document why the surface is non-modal.

## Layout and responsive contract

- Modal backdrops use fixed viewport positioning and account for all applicable safe-area edges.
- Height constraints use dynamic viewport units (`dvh`) with safe-area deductions where content must fit above browser chrome.
- A backdrop that may contain an oversized panel must itself remain scrollable; modal content must have a bounded height and an intentional internal scroll region.
- Scrollable inner regions use `overscroll-behavior: contain`; use `-webkit-overflow-scrolling: touch` for iOS scroll containers where appropriate.
- Do not use a mobile-only fixed height without checking short landscape viewports and browser chrome changes.
- Preserve per-feature visual ownership and CSS chunk boundaries. The owning lazy component imports its required stylesheet.

## Current implementation files

- Lock service: `src/shared/services/bodyScrollLock.js`
- Type declaration: `src/shared/services/bodyScrollLock.d.ts`
- React hook: `src/shared/hooks/useBodyScrollLock.ts`
- Home owner/state: `src/features/home/HomeScreen.tsx`
- Shared Settings and Scanner dialog shell: `src/styles/settings-dialog.css`
- Settings Hub presentation: `src/styles/settings-hub.css`
- Scanner Preferences presentation: `src/styles/scanner-preferences.css`
- Home BarcodeScanner presentation: `src/features/scanner/barcode-scanner-presentation.css`
- Stocktake Scanner presentation: `src/features/stocktake/components/stocktake-scanner-presentation.css`
- Shared torch control: `src/features/scanner/scanner-shared-controls.css`
- Home overlay styles: `src/styles/mobile-tuning.css`, `src/styles/home-ux.css`
- Stocktake styles: `src/features/stocktake/components/stocktake.css`
- Stocktake Import styles: `src/features/stocktake-import/components/stocktake-import.css`

## Accessibility and known boundaries

- Dialogs retain semantic `role="dialog"`, `aria-modal="true"` and a valid accessible label.
- Close actions must be keyboard reachable; Escape closes the active dialog where implemented.
- Focus moves to a close/action control on open in the Home, Settings, Scanner Settings and QA flows.
- A reusable global focus-trap/overlay-stack manager is not implemented. The JRN-06B exit dialog has a local two-action focus trap; this does not establish a generic nested-overlay manager or complete WCAG modal conformance.
- The shared body lock coordinates inline body overflow; it does not replace physical iOS Safari scroll testing. Verify touch scroll containment and page position restoration on real devices.
- Nested confirmation/review surfaces are owned by their parent feature overlay and must not independently unlock the page when dismissed.

## Regression tests

Run `npm run preflight`. Relevant source-level tests:

- `scripts/test-body-scroll-lock.mjs`: reference counting, out-of-order release, idempotence, restoration and independent documents.
- `scripts/test-overlay-layout-contract.mjs`: safe-area, dynamic viewport, backdrop scrolling, long content and Home scanner lock wiring.

Automated source-contract tests do not prove browser rendering or device touch behavior. The device matrix lives in `UI_OVERLAY_ACCEPTANCE.md`.


## JRN-06B — System-owned Page-exit confirmation

JRN-06B implements one System-owned Page-exit confirmation surface while retaining this document's existing body-scroll-lock and feature-overlay ownership rules.

- Runtime surface: `src/platform/journey/JourneyExitConfirmation.tsx`, mounted by `ActivePageHost` and portaled to `document.body`.
- Controller: `JourneyController` publishes the pending confirmation and holds the original navigation command, target stack, source Page identity and transaction ID. Confirm resumes that same transaction after the dialog exit animation; Stay cancels it without changing the source Page.
- Semantics: `role="alertdialog"`, `aria-modal="true"`, labelled title/message, initial focus, local two-button focus trap, Escape/backdrop → Stay, focus restoration on Stay, and reduced-motion handling.
- Scroll lock: uses the existing `useBodyScrollLock` / reference-counted `bodyScrollLock` service. No second lock manager or generic Overlay stack manager was introduced.
- Feature integration: Stocktake and Stocktake Import still own dirty-state evaluation but return the first-class Guard outcome `status: 'confirm'`; their native Page-exit `window.confirm()` prompts are removed. Feature workflow confirmations remain local.
- App integration: Logout is routed through `requestExternalExit`; App still owns authentication/session cleanup and Login/Identity are not added to the authenticated Journey stack.
- Presentation: fixed dark translucent backdrop and a prominent dialog. Backdrop blur/Glass is intentionally absent; JRN-06C Motion Blur is a separate phase.

See [JRN_06B_IMPLEMENTATION.md](./JRN_06B_IMPLEMENTATION.md) for exact behavior and CI evidence. Physical iOS Safari and Android Chrome scroll/focus acceptance remains unverified.


## Shell navigation suppression for full-screen Page overlays

- `ShellNavigationProvider` tracks active full-screen overlays by Journey Page instance ID; `PersistentShellNavigation` renders no navigation surface while any registered Page overlay is active.
- Page features report only their own presentation state through `useShellNavigationOverlay(active)` in `shellNavigationContext.tsx`. The hook releases ownership when the overlay closes or its Page unmounts; Page registration cleanup is also defensive.
- Home binds the signal to `isBarcodeScannerOpen`; this remains active until the Home scanner close lifecycle calls its existing `onClose` callback.
- Stocktake binds the signal to `scannerOpen && screen === 'scan'`; the existing scanner exit gate still determines when close is complete and when the camera lease/session is released.
- This is a Shell presentation visibility contract only. It does not change Journey stack/guards, scanner runtime, camera lease ownership, body-scroll locking or overlay z-index.
- Regression source contracts live in `scripts/test-shell-navigation-contract.mjs`. Physical device/browser camera testing remains required.

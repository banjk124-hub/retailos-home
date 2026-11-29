# JRN-06B — Unified Exit Confirmation Implementation

**Status:** Complete; merged to `main`  
**PR:** #237 — [feat(jrn): implement JRN-06B unified exit confirmation](https://github.com/banjk124-hub/retailos-home/pull/237)  
**Merge commit:** `8ee8d4962e6d66ce1deaabfc87d9a03b09d6b71c`  
**Implementation head:** `ea9bee2aace46affb4cec2d23b6b4c403d3cfc51`  
**Exact-head CI:** run `46224153811` — PASS; Preflight, production build, bundle comparison and Playwright 24/24.  
**Physical-device status:** iOS Safari and Android Chrome acceptance remains unverified. Post-merge Pages deployment is not independently verified here.

## 1. Outcome

JRN-06B implements the System-owned Page-exit confirmation seam identified by JRN-06A. It reuses the JRN-05C Journey transaction, Page-instance Exit Guard registry, ActivePageHost and shared reference-counted body-scroll-lock service.

Ownership remains explicit:

- Page/Feature owns dirty-state detection, workflow data, persistence, business rules and feature-specific confirmations.
- System owns the exit decision orchestration, pending navigation transaction, shared confirmation presentation and continuation.
- App retains authentication, employee session and actual Logout/session cleanup.

## 2. Guard contract

The Exit Guard result is now a three-way contract:

| Result | Meaning | Controller behavior |
|---|---|---|
| `allow` | Safe to leave without asking | Starts the original transition immediately; no confirmation surface or preliminary loading snapshot |
| `confirm` | User must explicitly decide whether to abandon pending work | Retains the original command and opens the System-owned confirmation |
| `block` | Exit is unsafe or disallowed | Remains on the source Page; `resolution` is `wait` or `stay` |

`confirm` is a first-class outcome. It is no longer represented as `block` with a `confirm` resolution.

### Confirm / Stay transaction behavior

While the dialog is open, JourneyController retains:

- Original navigation command and target stack
- Source destination and mounted Page instance identity
- Original transaction ID
- Guard registration identity used for the decision

Confirm closes the dialog first, validates the source/Guard identity, and resumes the same transaction ID. It does not dispatch a second navigation request. Stay cancels the pending request and leaves the source Page and its in-progress state intact. Stale or invalid confirmation callbacks fail closed.

Repeated navigation and external-exit requests are serialized while a confirmation or transition is pending.

## 3. System-owned confirmation surface

Runtime files:

- `src/platform/journey/JourneyExitConfirmation.tsx`
- `src/platform/journey/JourneyExitConfirmation.css`
- `src/platform/journey/ActivePageHost.tsx`
- `src/platform/journey/journeyController.ts`
- `src/platform/journey/journey.types.ts`

The dialog is mounted by ActivePageHost and portaled to `document.body`.

Accessibility and lifecycle behavior:

- `role="alertdialog"`, `aria-modal="true"`, labelled title and message
- Initial focus on Stay; local focus trap between Stay and Confirm
- Escape and backdrop click resolve as Stay
- Focus restoration occurs on Stay; Confirm does not restore focus to a Page that is leaving
- Existing reference-counted `useBodyScrollLock` service is reused
- Exit animation completes before controller continuation; reduced-motion behavior is supported

The backdrop is a fixed dark translucent layer. Backdrop blur/Glass is intentionally absent. This is a single System exit dialog, not a generic Overlay stack/focus-trap manager.

## 4. Feature and App integration

### Stocktake

`src/features/stocktake/components/StocktakeModule.tsx` retains ownership of its dirty-input evaluation and now returns `status: 'confirm'` with Stocktake-specific copy. The native Page-exit `window.confirm()` path is removed.

### Stocktake Import

`src/features/stocktake-import/components/StocktakeImportModule.tsx` retains dirty-edit and unpersisted-result evaluation and returns the same first-class confirmation outcome. Its native Page-exit prompt is removed.

### Preserved feature behavior

Workflow-specific confirmations remain feature-owned, including zone replacement, clear data, pending import conflict review, new session, history operations, row deletion and export. PWA update blockers remain a separate safety channel. Persistence, camera/resource lifecycle and operation wait/re-evaluation remain with their existing owners.

### App-owned Logout

ActivePageHost routes the Logout callback through `JourneyController.requestExternalExit`. The active Page Guard can request confirmation before the App callback runs. App still performs actual auth/session/logout work; Login and Identity are not added to the authenticated Journey destination stack.

## 5. Regression coverage

Runtime/source tests updated:

- `scripts/test-jrn-03a-controller-runtime.mjs`: confirm/stay, same transaction ID, no stack commit before confirmation, duplicate navigation rejection, immediate ALLOW path, external-exit confirmation/immediate path, duplicate external exit and existing WAIT/BLOCK/abort/host lifecycle behavior.
- `scripts/test-jrn-03b-stocktake-page.mjs`: shared dialog integration and removal of only the native Page-exit prompt; workflow confirmations remain.
- `scripts/test-jrn-03c-stocktake-import-page.mjs`: same integration contract for Import.
- `scripts/test-journey-contract.mjs`: first-class confirm outcome and block wait/stay contract.
- Browser tests `tests/browser/stocktake-presentation.spec.ts` and `tests/browser/stocktake-import-presentation.spec.ts`: exercise Stay and Confirm through the shared alertdialog and verify source data/state preservation or exit.
- Full responsive/runtime browser suite: 24 passed.

### CI failure audit and correction

Initial CI run `46223544203` failed only in the browser runtime step after Preflight, production build and bundle comparison passed. The two failing Stocktake browser tests still listened for native `window.confirm()`; the runtime correctly displayed the new System-owned `alertdialog`, which intercepted pointer events to the Page controls. The tests were updated to interact with the shared dialog's actual Stay/Confirm actions. The Mobile Shortcuts test was flaky on the first run but passed on the corrected exact-head run; it was not suppressed or excluded.

Corrected exact-head CI run `46224153811` completed successfully:
- Preflight: PASS
- Production build: PASS
- Bundle comparison: PASS
- Playwright: 24/24 PASS
- Job conclusion: SUCCESS

## 6. Explicit non-scope and remaining gates

- JRN-06C Page Motion Blur and broader source/destination choreography are not part of JRN-06B.
- No generic Overlay stack manager, second body-scroll-lock service, router, backend, global dirty-state store, Page Snapshot/Restore or keep-alive cache was added.
- Physical iOS Safari and Android Chrome focus, safe-area, scroll-lock and touch acceptance remains outstanding.
- Post-merge GitHub Pages deployment has not been independently verified in this closeout.

**Next:** JRN-06C — Journey Direction & Motion.

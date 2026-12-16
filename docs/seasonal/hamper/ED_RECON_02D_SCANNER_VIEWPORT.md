# Hamper ED-RECON-02D — Scanner viewport isolation

## Decision

Hamper's scanner presentation is rendered through a React portal directly under `document.body`. The scanner remains owned by the Hamper feature and continues to use the existing shared `BarcodeScanner` presentation component and `useScannerEngine` runtime contract.

## Problem addressed

The scanner was mounted inside the active Journey Page subtree. That subtree participates in Page-level compositing and clipping (`backface-visibility`, viewport overflow clipping, and transition transforms). A fixed-position descendant can consequently be constrained by an ancestor containing block or clipping context on WebKit, producing a camera surface smaller than the visible viewport.

## Scope boundary

- Changed only Hamper's mounting/presentation boundary and its Hamper browser regression test.
- No changes to scanner engine, UniversalScannerSession, camera lease ownership, decoder, scanner recovery, shared scanner CSS, Stocktake, Home scanner entry points, or other feature integrations.
- Body scroll lock and Shell overlay ownership remain feature-level behavior.

## Regression coverage

The Hamper authenticated-Shell browser test verifies:
- scanner root is a direct child of `document.body`;
- the presentation remains `position: fixed`;
- rendered width and height match the browser VisualViewport within one CSS pixel;
- Escape closes the scanner and releases Shell suppression and body scroll lock.

## Verification boundary

The browser test validates DOM ownership and viewport geometry in the CI browser. It does not replace a physical iPhone Safari camera test; final device acceptance still requires opening Hamper on iOS Safari and confirming the live preview fills the viewport in portrait and landscape.

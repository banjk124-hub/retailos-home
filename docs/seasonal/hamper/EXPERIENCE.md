# Hamper & Product Workspace — Experience Contract

## Owner-confirmed target journey

`Product Explorer → optional Temporary Working Basket → convert/save as Operational Hamper or Customer Consultation Hamper`

Product discovery must not require creating a Hamper first. Explorer should support search, filters, product detail and barcode lookup. Temporary basket is device-local only; conversion preserves selected rows, quantities and entered information.

Operational/Display Hamper is a saved display/preparation list, not stock reservation. Customer Consultation Hamper is a saved proposal; customer details are optional and one consultation may contain multiple sets. Temporary Working Basket is local-only, not Cloud-persisted and not cross-device synchronized.

Current source has Tết saved-Hamper Library/Builder and employee-scoped local draft. Full Product Explorer-first journey, consultation grouping and standalone Temporary Working Basket remain future scope.

## ED and PCR-01

ED owns Page/Tab/View/Overlay architecture, navigation, component states, interaction feedback, triggers, motion choreography, platform composition and engine strategy.

PCR-01 governs the data clock: background processing remains silent; last-known-good remains usable under policy; only valid committed Feature outputs replace data-backed content; Working State is preserved. Navigation/interaction transitions do not wait for data processing, and product content must not appear ready before its required output is valid.

## Creative and implementation freedom

Shared tokens/components, CSS, WAAPI, Motion, GSAP, SVG, Canvas, WebGL and native browser capabilities are options, not a mandatory stack or reuse quota. Seasonal may reuse, extend, combine technologies or create feature-local components/composition/motion mechanisms when justified. Shared promotion is a separate decision after reuse is demonstrated. Do not force one visual grammar or engine across Seasonal. Define one writer/handoff per animated property and verify support, lifecycle, cancellation, reduced motion, performance and fallback.

Desktop, Mobile and Tablet are distinct contexts. HMP-12 separately verifies Dock geometry, safe-area/visual viewport, keyboard, sheets, scroll end-space and no obscured actionable content on iOS Safari/Android Chrome.

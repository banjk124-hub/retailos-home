# Seasonal Tết — Processing Status and Action Readiness Notes

**Status:** Source audit; no generic readiness engine or new runtime contract is proposed.
**Baseline inspected:** DEV `main` `06a81ae51d498cf66e0bae4f4a4d5f82dfb98507` (2026-12-14).
**Scope:** Existing Seasonal processor diagnostics and their relationship to the current Tết workflow. This document does not define readiness for every RetailOS Feature.

## 1. Source audit

- `seasonalProcessorDiagnostics.ts` persists `waiting`, `processing`, `ready`, `stale`, `degraded` and `error` states in IndexedDB.
- Home's `useHomeSharedDataStatus` reads Shared Cache, Seasonal metadata and processor status for Home indicators.
- The inspected Hamper workspace does not use `getSeasonalProcessorStatus()` as an explicit source-processing gate.
- Existing Hamper checks for catalog metadata, price/stock and conflicts are feature-specific checks, not proof of a complete readiness model.

## 2. What this evidence means

There is a visible integration gap between existing Seasonal processor diagnostics and the current Tết workspace. That gap should be evaluated against the actual actions in the current feature. It does not justify a shared app-wide readiness evaluator.

Do not assume that every screen must wait for all processing to finish. Navigation and interaction remain governed by ED. PCR-01 governs the validity and continuity of data-backed content. The Feature defines what its particular operation needs.

## 3. Bounded next step

After the owner re-describes the complete business flow, determine whether any current Seasonal Tết action needs to consume the existing processor diagnostics and what user-visible behavior is appropriate.

Until then:
- Keep the current diagnostics mechanism and existing cache lifecycle.
- Do not add a universal readiness schema, evaluator, registry or cross-feature gate.
- Do not block unrelated navigation or interactions merely because a processor is working or degraded.
- Do not infer new save/pick requirements from the old Hamper draft flow.
- Preserve last-known-good content according to the existing PCR-01 and Feature contracts.

## 4. Acceptance for any later change

A later change must identify the exact Seasonal Tết action, the data it actually requires, the existing status source, the consequence of unavailable/stale data, and the ED/PCR-01 experience response. Test the affected action and unaffected navigation separately.

Other Features own their own readiness semantics. Shared mechanisms may be reused where they genuinely fit, but reuse is not mandatory.

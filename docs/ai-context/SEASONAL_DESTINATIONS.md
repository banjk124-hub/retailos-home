# Seasonal Destinations — RetailOS

## Purpose

RetailOS Home exposes independent Seasonal workspaces as first-class destinations. The initial integration provides two launchers:

- Tết: `seasonal:tet`
- Trung Thu: `seasonal:mid-autumn`

These are not generic Retail Modules and must not be added to `RetailModuleId`, `moduleRegistry` or Module Library.

## Integration boundary

- Home owns only the two launcher entry points and captures the existing ephemeral `HomeReturnContext`.
- The Journey Controller owns navigation, destination identity, Page transition and exit orchestration.
- The Page Registry lazy-resolves each Seasonal Page independently.
- Each Seasonal Page owns its presentation and its own Shell navigation registration.
- Authentication, employee context, persistent Shell, navigation transport and app lifecycle remain shared.
- The existing PWA, offline/cache, snapshot, scanner and feature workflows are unchanged.

## Initial implementation boundary

The Tết and Trung Thu Pages intentionally contain only their independent page shell, themed visual identity and return-to-Home action. They do not contain invented business data, sample records, workflows, database schemas, realtime subscriptions or upload/ETL behavior.

The owner will provide the real data structures, operational logic and detailed UI/UX later. Those contracts will be added inside the corresponding Seasonal Page/feature boundary without forcing both seasonal workspaces into one business schema.

## Navigation

The Pages use the existing authenticated Journey stack:

- Home → Seasonal: `push`
- Seasonal → Home: `popToHome`
- Home section/search/scroll context is captured and restored using the existing `HomeReturnContext`.
- Seasonal destination keys are distinct from feature keys and from one another.

## Acceptance boundary

- Both Home launchers render and open the correct Page.
- Each Page has a distinct visual identity and its own navigation registration.
- Back-to-Home restores Home through the existing Journey lifecycle.
- Existing Module Library, Stocktake, Import, scanner, Shell, offline and PWA contracts remain unchanged.
- No Seasonal business workflow is considered implemented until its owner-defined data and operational behavior are added and tested.

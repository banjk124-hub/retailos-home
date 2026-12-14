# External Design & Experience Source Catalog

**Status:** Research candidates; no blanket adoption approved  
**Last reviewed:** 2026-12-14  
**Rule:** Verify current access, version, terms and source content before retrieval, adaptation or implementation.

This register identifies sources worth studying. It does not imply that every source is suitable, free, reusable or compatible with RetailOS.

## Component and interaction inspiration

| Source | Primary value to investigate | Access / technical notes | Rights and use gate | Initial status |
|---|---|---|---|---|
| [21st.dev](https://21st.dev/) | Broad component and interaction catalog; navigation, controls, layouts, motion, 3D and generated variants | Official MCP documentation describes catalog search, source retrieval/install, variant generation, design exploration and UI audit. Search can be used before committing to an implementation. MCP source retrieval requires a configured/authenticated client and is not assumed to be connected to this agent. | Marketplace content belongs to its authors/21st; terms restrict scraping/automatic collection, AI training without written permission, unauthorized redistribution and reuse of preview media/metadata. Inspect the individual component license; retain attribution where required. Do not bulk-copy. | **Explore first** |
| [ThreeUI](https://threeui.com/) | Three.js / Canvas / WebGL interfaces, procedural materials, shaders, 3D backgrounds and effects | Public pages may expose visual previews while source packages or renderer code are member-gated. A preview is not evidence that the underlying implementation is available. Assess WebGL2, DOM/CSS integration, GPU cost and mobile fallback. | No blanket permission inferred from a public preview. Verify the terms and license of each item before source retrieval or reuse. | **Explore selectively** |
| [React Bits](https://reactbits.dev/) | Animated and interactive React components; practical source patterns | Useful for examining component behavior and implementation trade-offs. Verify React/runtime compatibility and dependencies per component. | Repository license is MIT plus Commons Clause, not MIT-only. Review the current license and restrictions before reuse, redistribution or packaging. | **Explore selectively** |
| [Aceternity UI](https://ui.aceternity.com/) | Expressive interaction, motion, landing and visual effects | Treat each component as a candidate to inspect, simplify and benchmark; avoid adopting visual effects without a workflow purpose. | Verify the current per-project/component license and attribution terms before reuse. | **Candidate** |
| [Magic UI](https://magicui.design/) | Motion-oriented React components, backgrounds and effects | Evaluate component source, package weight, accessibility, reduced motion and runtime cost. | Verify current repository and item license before use; do not infer terms from third-party summaries. | **Candidate** |
| [Radix UI](https://www.radix-ui.com/primitives) | Accessible unstyled primitives, focus management, keyboard and ARIA behavior | More useful as behavior/accessibility infrastructure than as a visual direction. Assess only where an existing RetailOS primitive has a demonstrated gap. | Review current package license and version. | **Reference / selective** |
| [shadcn/ui](https://ui.shadcn.com/) and [registry](https://ui.shadcn.com/docs/registry) | Component composition, semantic tokens, registry distribution of components/hooks/utilities/templates | Registry format may inform future internal distribution of approved RetailOS patterns. It is not a reason to adopt the full stack or overwrite existing foundations. | Inspect each registry item and copied source license; review code before installation. | **Reference / selective** |

## Motion, graphics and platform guidance

| Source | Primary value to investigate | Access / technical notes | Rights and use gate | Initial status |
|---|---|---|---|---|
| [Motion for React](https://motion.dev/) | Declarative animation, layout transitions, gestures and reduced-motion behavior | Evaluate lifecycle, cancellation, bundle cost and coexistence with current engines. | Verify current package license and version at adoption. | **Technology candidate** |
| [React Three Fiber](https://r3f.docs.pmnd.rs/) | React renderer for Three.js; declarative 3D scenes and integration patterns | Version compatibility with React and Three.js must be checked. Avoid React state updates on every render frame; profile GPU/memory and provide non-WebGL fallback. | Verify current license and dependencies. | **Technology candidate** |
| [Three.js](https://threejs.org/) | WebGL/WebGPU rendering, geometry, material, shader and post-processing concepts | Useful for bespoke feature-local visuals; evaluate context loss, GPU memory, power, device support and teardown. | Verify current license and asset/shader provenance. | **Technology candidate** |
| [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) | Interaction clarity, hierarchy, feedback, motion and platform conventions | Principles and platform guidance; not a mandate to clone Apple UI or ignore Android/Desktop. | Respect applicable Apple content/asset terms; use as guidance and cite the relevant page. | **Reference** |
| [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Accessibility criteria: focus, contrast, target size, keyboard, motion alternatives | Use as a validation baseline alongside semantic HTML, assistive technology and platform testing. | Normative standard; quote/paraphrase accurately and cite criteria. | **Reference / validation** |

## Required source record

Before a source is used beyond casual inspiration, capture:

- Canonical URL and publisher/author.
- Source type: principle, showcase, component catalog, code repository, documentation, tutorial, asset or hosted tool.
- Date inspected and version/commit when available.
- What was actually inspected: live page, demo, source code, package, docs, issue discussion or preview only.
- Access state: public, account-required, paid, MCP/credential-required, unavailable or unknown.
- License/terms URL and item-level license state: verified, restricted, unclear or not applicable.
- What may be learned, adapted, copied or redistributed—and what may not.
- Relevant RetailOS use cases and known mismatch/risk.
- Next verification step and review trigger.

## Access and cost policy

- Prefer official documentation, public demos and source repositories.
- Search and compare before requesting paid access or consuming generation/install credits.
- Do not assume 21st.dev MCP is connected. Check the actual client/credential setup before claiming source retrieval or installation is available.
- Do not bypass account, paywall, access-control, rate-limit or license restrictions.
- Do not run bulk scraping, clone private packages or mirror third-party media.
- Do not install a dependency merely to make a reference easier to preview.

## Research baseline (2026-12-14)

- 21st.dev official MCP documentation describes search, component source retrieval, generation/variant exploration and audit capabilities. Its official Terms of Service impose restrictions on automated collection, AI training and redistribution; item-level licenses remain important.
- ThreeUI's public material demonstrates Three.js-enhanced web interfaces and procedural visual effects. Some public pages expose preview material while source/renderer access is member-gated; public preview does not grant source rights.
- React Bits' repository license includes MIT plus Commons Clause; it must not be described as MIT-only.
- Radix and shadcn registries are useful references for accessible primitives and controlled component distribution, not mandatory RetailOS dependencies.
- Apple HIG and WCAG 2.2 provide design/accessibility evaluation guidance; they do not replace RetailOS business discovery or device acceptance.

This baseline is a research snapshot, not a permanent legal opinion. Recheck official terms and versions at the point of use.

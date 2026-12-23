# VS-01B-03 — Surface Composition & Responsive Design Architecture

**Status:** IMPLEMENTED — VISUAL DEVICE ACCEPTANCE PENDING  
**Baseline:** post-PR #413 merge, `e84f719583490c3cda8892fa36c0b796334d269d`  
**Scope:** Display Product Discovery Search and Product Detail, Desktop and Mobile.  
**Non-goals:** business rules, parser, data projection, Working State, Basket logic, persistence, navigation and Tablet approval.

## 1. Objective

Create four intentionally different presentation compositions:

1. Desktop Search
2. Mobile Search
3. Desktop Product Detail
4. Mobile Product Detail

All four consume the same typed `DisplayProduct` projection and existing business decisions. They must not share one visual DOM tree rearranged only by breakpoints. Shared code is restricted to semantic formatting primitives; each surface owns hierarchy, grouping, layout, sizing, surface treatment and motion.

The objective is not to add cards. It is to reduce visual noise and make information hierarchy legible through typography, spacing, alignment, contrast and selective surface use.

## 2. Current-state diagnosis

The current compatibility renderer combines Search and Detail in `DisplayHamperExperienceView`. Search uses a fixed multi-column result row. Detail uses a shared content slot and relies mainly on outer sheet geometry for platform differences. The workspace stylesheet contains successive refinement/override layers.

Consequences:
- Search and Detail inherit the same composition assumptions despite different tasks.
- Desktop and Mobile mostly resize/reflow rather than owning distinct information architecture.
- Price, program and stock facts become a loose sequence of tags without a clear semantic group.
- Repeated borders, backgrounds and radii create nested-card noise.
- Fixed commercial widths can squeeze product identity or strand content.

Do not solve these causes with another CSS override block.

## 3. Information hierarchy

### Search
1. Product name — primary identification.
2. Effective selling price — primary commercial value.
3. Program marker(s) — secondary classification.
4. Stock state — operational availability.
5. Stock quantity — supporting numeric fact.
6. Goldcode/barcode/source — identity metadata.
7. Discount reference and promotion note — tertiary context.

### Detail
1. Product name.
2. Effective selling price and price context.
3. Stock state and quantity.
4. Program marker(s).
5. Product identifiers.
6. Supplementary source/product information.
7. Quantity selector and Add action.

Search is a fast identification surface. Detail is an inspection-and-decision surface. They must not be visually identical or share a commercial layout.

## 4. Four surface view maps

### 4.1 Desktop Search — horizontal editorial row

**Composition**
- One parent result surface; no nested commercial card.
- Flexible identity column: product name, then compact identifier/source line.
- Content-sized commercial region: price anchor; program/discount context; separate availability line.
- Chevron remains at the far edge and never consumes the commercial text flow.

**Behavior**
- Identity track uses `minmax(0, 1fr)`; all flexible children use `min-width:0`.
- Commercial width is content-sized with a max bound, never a rigid fixed width.
- At narrow Desktop, commercial facts may wrap into two deliberate rows rather than squeezing the name.
- Long names wrap and row height grows naturally.
- Long promotion notes remain tertiary and cannot displace price or stock.

**Visual language**
- Parent row is the only broad surface: warm neutral fill, restrained edge/shadow and one radius family.
- Price emphasis is typographic first. If backed by a surface, it is small, content-hugging and quieter than the parent.
- Program labels are text-first micro-annotations with a restrained accent; no individual card border and no button treatment.
- “Còn hàng” remains plain text. Quantity uses tabular numerals and, only if useful, a soft compact data accent.

### 4.2 Mobile Search — vertical identity + commercial footer

**Composition**
- Product name first and given the greatest width.
- Goldcode/barcode/source follows in lower-contrast metadata.
- Commercial facts form a compact footer below identity, not a right-side mini-dashboard.
- First line/group: price with adjacent program/discount context.
- Second line/group: stock state and quantity.
- Chevron is aligned to the parent edge, outside the commercial text flow.

**Behavior**
- Never force all commercial facts into one line at 320px.
- Never shrink product-name typography to preserve a one-line tag cluster.
- Whole row remains the touch target; internal facts are not controls.
- No fixed row height or absolutely positioned metadata. Height follows content.

**Visual language**
- Parent row is the only broad surface.
- Price uses clear typographic emphasis, not a heavy outlined pill.
- Program label is a quiet inline accent.
- Stock state remains readable plain text; quantity is a compact number accent only if it improves scanning.
- Prefer whitespace and grouping to borders.

### 4.3 Desktop Product Detail — price-weighted two-column inspection

**Composition**
- Header: context kicker, title and close action.
- Identifier strip: Goldcode and Barcode in low-emphasis metadata.
- One commercial region with two semantic columns, not two cards:
  - Price: label, prominent effective price, reference/discount line, program context.
  - Availability: label, plain stock state, compact quantity when positive.
- Supplementary information disclosure below.
- Quantity and Add in a stable action footer.

**Behavior**
- Keep Desktop dialog proportions and two-column concept, but use explicit grid areas.
- Price column receives greater visual weight; columns need not be equal.
- Program labels wrap within the price column without shifting availability.
- Content scrolls within Detail; primary actions remain reachable.

**Visual language**
- Detail sheet is the primary surface.
- Commercial region is a semantic group, separated by spacing, a subtle divider or tonal shift; do not enclose each column.
- Price may receive a small inset treatment around the value only.
- Program labels read as editorial annotations, not buttons.
- Positive stock is plain text; quantity compact. Zero stock gets one concise status treatment; unknown is neutral.

### 4.4 Mobile Product Detail — vertical decision sheet

**Composition**
- Sheet header: handle, close action, context kicker and title.
- Identifiers in a compact two-field row; stack only when narrow or content requires.
- Price is the first commercial block and dominant value.
- Program and discount context stay attached to price, never orphaned on another line.
- Availability follows as a separate block: plain state and compact quantity when positive.
- Supplementary disclosure follows commercial facts.
- Quantity and Add remain in the action region.

**Behavior**
- Do not inherit Desktop's two-column grid.
- Single-column reading order with deliberate grouping.
- At 320px, identifiers and commercial context may wrap; no horizontal scroll.
- Detail content owns vertical scrolling; action footer respects safe-area.
- With Basket present, preserve existing Detail/Basket geometry, focus and scroll ownership.

**Visual language**
- Sheet is the dominant surface.
- Price uses typography and controlled tonal backing, not a large card.
- Program marker is a small contextual label attached to price.
- Availability is a clean text group; quantity is secondary and compact.
- Dividers separate meaningful sections only, not every field.

## 5. Surface system

| Level | Role | Treatment |
|---|---|---|
| L0 Canvas | Workspace | Existing seasonal canvas |
| L1 Primary container | Search row / Detail sheet | One clear boundary and radius family |
| L2 Semantic group | Commercial facts, identifiers, disclosure | Spacing/divider; not automatically a card |
| L3 Value emphasis | Price, quantity, program label | Content-sized and low visual weight |
| L4 Tertiary text | Reference price, source, helper note | Typography/tone only; no surface |

Rules:
- Never wrap the whole commercial region in a card.
- Do not apply identical border/background/radius to price, program and quantity.
- Do not create nested surfaces just to make an item stand out.
- A micro-surface must hug its content; no full-width quantity strips.
- Avoid shadows on program labels and numeric quantity.
- Spacing must express semantic grouping, not decorate every element.
- State must remain distinguishable without color alone.

## 6. Component architecture

### Presentation roots
- `DisplayHamperDesktopPresentation`
- `DisplayHamperMobilePresentation`

The workspace/controller remains the only owner of data, business decisions, state, persistence and callbacks. Roots compose platform-owned surfaces from typed props.

### Search
- `DisplaySearchDesktop`
- `DisplaySearchMobile`
- `DisplaySearchResultIdentity` only if markup/order are truly invariant
- `DisplaySearchCommercialDesktop`
- `DisplaySearchCommercialMobile`

Search components do not import Detail layout components.

### Detail
- `DisplayDetailDesktop`
- `DisplayDetailMobile`
- `DisplayDetailHeader` semantic data only; arrangement may differ by platform
- `DisplayDetailIdentifiersDesktop` / `DisplayDetailIdentifiersMobile`
- `DisplayDetailCommercialDesktop` / `DisplayDetailCommercialMobile`
- `DisplayDetailDisclosure`
- `DisplayDetailActions`

Desktop and Mobile commercial components are intentionally separate. Do not implement them as one two-column component with breakpoint overrides.

### Shared semantic primitives
- `DisplayMoneyValue`: formats an already-resolved amount.
- `DisplayProgramMarker`: source-derived program marker; surface owns its visual variant.
- `DisplayStockLabel`: semantic state text only.
- `DisplayStockQuantity`: numeric formatting only.

Shared primitives must not own parent layout, width, padding, surface, placement or motion sequence. No component may infer program type, price semantics, stock availability or discount from presentation text.

### CSS ownership
Create scoped files:
- `display-search-desktop.css`
- `display-search-mobile.css`
- `display-detail-desktop.css`
- `display-detail-mobile.css`
- `display-commercial-primitives.css`

Do not append another override block to `display-hamper-workspace.css`. Move rules by component ownership and delete superseded declarations only after screenshot/computed-style parity.

## 7. Motion ownership

- Search: row-level opacity + restrained vertical settle; stagger rows only. Price/program/stock enter with the row. Parent row owns hover/focus feedback.
- Desktop Detail: one composed dialog entrance; restrained grouped reveal for header, identifiers and commercial region. Disclosure animates its content allocation only. Footer stays stable.
- Mobile Detail: preserve established bottom-sheet lifecycle; inner content reveals by meaningful groups, not every tag. Disclosure remains reversible and Reduced Motion compliant.
- Basket/Detail coordinated motion remains owned by the existing composition controller.

Preserve Escape, focus, scroll lock, portal, safe-area and Basket geometry contracts.

## 8. Anti-patterns

Reject: shared Search/Detail DOM rearranged only by breakpoints; fixed commercial widths; large/nested commercial cards; outlined tags for every fact; stretched stock quantity; positive stock as badge/dot; button-like program labels; independent animation on every micro-label; CSS override stacking; business/parser changes for presentation.

## 9. Implementation sequence

A. Tokens and composition contract.  
B. Search Desktop.  
C. Search Mobile.  
D. Detail Desktop.  
E. Detail Mobile.  
F. Motion and CSS cleanup.

Each slice must be independently reviewable and reversible. Do not combine all surfaces into one visual rewrite.

## 10. Screenshot acceptance matrix

| ID | Surface | Viewport/state | Pass condition |
|---|---|---|---|
| SD-01 | Search Desktop | 1280×720 | Identity/commercial balance; no overflow |
| SD-02 | Search Desktop | 724px | Intentional metadata wrapping; title readable |
| SD-03 | Search Mobile | 390×844 | Identity first; commercial footer grouped |
| SD-04 | Search Mobile | 360×800 | No crowding/tag collision |
| SD-05 | Search Mobile | 320×568 | No horizontal scroll; content-driven height |
| SD-06 | Detail Desktop | 1280×720 | Price-weighted two-column hierarchy; stable action |
| SD-07 | Detail Desktop | 724px | No squeezed columns or orphaned program label |
| SD-08 | Detail Mobile | 390×844 | Vertical decision flow; balanced spacing |
| SD-09 | Detail Mobile | 360×800 | Identifiers/commercial facts wrap without clipping |
| SD-10 | Detail Mobile | 320×568 | Scroll and pinned action usable |
| SD-11 | Detail Mobile | 844×390 | Bounded sheet; content/actions accessible |
| SD-12 | Detail + Basket | 320×568 / 390×844 | Existing Basket/Detail geometry and focus unchanged |
| SD-13 | All | Reduced Motion | No nonessential motion or layout jump |
| SD-14 | All | Long content | Long names, notes and multiple markers never overflow |

## 11. Completion criteria

- Desktop and Mobile have separate presentation roots and surface compositions.
- Search and Detail have separate information architectures and components.
- Shared code is limited to semantic/data primitives, not layout.
- Surface usage is selective and content-sized.
- Typography, alignment and spacing are consistent within each surface.
- Every acceptance state has screenshot evidence.
- Existing data, Basket, persistence, focus, scroll and modal contracts remain intact.
- Owner explicitly accepts integrated runtime screenshots.

CI success alone is not visual acceptance.

## 12. Runtime refinement — price, program and stock hierarchy

This follow-up implements the three practical refinements requested after the VS-01B surface merge.

### Program marker attachment
- Search Desktop, Search Mobile, Detail Desktop and Detail Mobile use a price anchor as the visual owner of program labels.
- Program markers sit as a compact corner tab attached to the effective-price surface, only when source-derived program tags exist.
- The marker is not a sibling card or a separate commercial row. Discount reference remains a separate tertiary line.
- Program type and wording continue to come from `DisplayProduct.displayPrice.programTags`; no UI inference or parser change is permitted.

### Detail stock hierarchy
- Positive availability is a single inline group: smaller “Còn hàng” text followed by a larger tabular stock quantity.
- The quantity is the primary numeric cue; it must not wrap below the state label at 320px portrait.
- Zero stock remains a single “Hết hàng” state treatment. Unknown stock remains neutral and never fabricates a quantity.
- Search keeps its own compact availability line and does not inherit Detail's larger quantity scale.

### Spacing and surface economy
- Program tabs are content-sized and attached to the price edge; they do not create a full-width card.
- Commercial spacing is tightened without reducing touch targets or the primary Add action.
- Desktop and Mobile retain separate selectors and composition rules.
- No business logic, stock gating, parser, Basket lifecycle, persistence or motion lifecycle is changed.

### Acceptance additions
| ID | Surface | Required state | Pass condition |
|---|---|---|---|
| VS1B-P01 | Search Desktop/Mobile | Program tag present | Tag attaches to price upper-right edge; no detached badge row |
| VS1B-P02 | Detail Desktop/Mobile | Program tag present | Same price attachment rule, platform-appropriate scale |
| VS1B-P03 | Detail Mobile | Positive stock, 320px | “Còn hàng” and quantity remain on one line; quantity visually leads |
| VS1B-P04 | Detail Desktop | Positive stock | Inline stock state and quantity remain aligned |
| VS1B-P05 | All | No program tag | Price alignment remains unchanged; no empty marker space |
| VS1B-P06 | All | Zero/unknown stock | Correct status without invented quantity |
| VS1B-P07 | All | Long program labels / large quantity | No horizontal overflow or collision with price text |

These checks supplement, and do not replace, the full VS-01B screenshot acceptance matrix above.


## 13. Commercial refinement — balanced value hierarchy and special promotion surfaces

This refinement is presentation-only and covers Search and Detail on Desktop and Mobile. Existing product, stock, price parsing and promotion classification remain authoritative.

### 13.1 Price and stock balance
- Price and availability columns use content-aware proportions rather than equal-width assumptions; price retains stronger visual weight without forcing stock into a second line.
- Positive stock is one aligned inline unit: plain “Còn hàng” text plus a tabular quantity accent. Quantity receives stronger numeric emphasis; the state label is intentionally smaller.
- Quantity must remain one line at 320px. Under pressure, reduce state-label scale and gap before reducing quantity legibility.
- Zero stock remains a single compact “Hết hàng” treatment; unknown stock stays neutral and shows no fabricated quantity.

### 13.2 Ordinary discount comparison
- Effective/program price remains the primary amount.
- Regular/reference price is a struck-through secondary amount.
- Discount percentage is a compact semantic rate marker with restrained offer accent, not plain text floating after a separator.
- Keep reference amount and rate in one comparison group. They may wrap naturally but must not collide with the program marker or stock column.

### 13.3 Special conditional promotions
Special promotions are not ordinary discounts. Parser presentation special can represent conditions such as “Mua 2 tặng 1”, combo/bundle, member-only, purchase-with conditions or other conditional offers. The parser promotionNote is explanatory context, not a second price and not a calculated discount.

- Keep the source-derived program tag attached to the effective-price anchor.
- Do not render the special condition as a discount percentage or strike-through comparison unless the parser separately resolves a genuine discount.
- Render the condition as a compact contextual annotation: small “ĐIỀU KIỆN” label plus the original promotion note.
- Surface treatment is content-sized, low contrast and editorial (subtle tonal backing/left keyline); never a full-width promotional card, large banner, button or nested card.
- Search places the condition directly below price context within the commercial group; Detail places it beneath price within the price column, before supplementary product information.
- Long conditions wrap naturally and remain secondary to effective price, stock and primary action. No truncation that hides purchase conditions.
- No marketing copy is invented. Preserve the parser original condition text.

### 13.4 Acceptance additions
| ID | Surface | State | Pass condition |
|---|---|---|---|
| VS1B-C01 | Detail Mobile | Large stock quantity | State and quantity align on one line; quantity visually dominant |
| VS1B-C02 | Detail Desktop | Large stock quantity | Same semantic grouping with Desktop spacing and scale |
| VS1B-C03 | Search Desktop/Mobile | Ordinary discount | Reference amount and rate read as one comparison group |
| VS1B-C04 | Search Desktop/Mobile | Special conditional promotion | Condition visible below price, distinct from discount, no card/banner |
| VS1B-C05 | Detail Desktop/Mobile | Special conditional promotion | Condition stays in price column and does not disturb stock alignment |
| VS1B-C06 | All | Multiple program tags + long condition | No overlap, clipping or horizontal overflow |
| VS1B-C07 | All | Regular price / no promotion | No empty promotion region or reserved whitespace |
| VS1B-C08 | All | 320px Mobile | No horizontal scroll; stock quantity remains one line |

Visual acceptance requires screenshots for ordinary price, genuine discount and conditional special promotion. CI contract tests do not substitute for those screenshots.


## Detail commercial alignment — corrective acceptance

The Detail price and stock groups form one two-column information row. Their top labels must share the same horizontal baseline; column content height must never vertically center or offset the other column.

- Both columns align to the top of the commercial row (align-items: start).
- Price remains the primary value; reference price and discount rate are secondary metadata beneath it.
- Stock state and quantity form one compact inline value. The state label is subordinate; the quantity is numerically prominent. Neither may wrap independently at supported Mobile widths.
- The stock column must not be vertically centered against a taller price column when a discount/reference price is present.
- Desktop and Mobile preserve distinct density, spacing and type scales while retaining the same semantic hierarchy.
- Acceptance covers 320px and 390px Mobile widths and a 1440px Desktop viewport, with both discounted and regular-price products.
- Verify label top-edge delta ≤ 2 CSS px and stock state/quantity top-edge delta ≤ 2 CSS px after motion settles. No horizontal overflow or clipped price/program markers.


## 14. Post-merge runtime correction — Desktop containment and Search header

This correction addresses the first integrated Desktop acceptance screenshots after the VS-01B commercial presentation merge. It is a layout-only refinement; product data, promotion classification, stock semantics, Basket state and interaction lifecycle remain unchanged.

### 14.1 Desktop Search result containment
- The result row is a bounded surface. Its commercial column must use a shrinkable grid track (minmax(0, …)) rather than a hard minimum width that can force the row's contents beyond its edge.
- Identity retains the flexible share of the row. Commercial facts receive a responsive maximum share, not a fixed-width dashboard.
- Price/program context remains the first commercial group. Reference price and discount rate may wrap as one comparison group when the available width is constrained.
- Stock state and quantity remain grouped and legible. Long conditional promotion notes wrap within their commercial region and cannot widen the parent row.
- All grid children must be allowed to shrink (min-width: 0); containment must be achieved through layout, not by clipping meaningful text or hiding overflow.

### 14.2 Desktop Detail containment
- Desktop Detail keeps its distinct identity/commercial split, but the commercial side receives enough width for price and availability to coexist.
- The nested price/stock grid uses content-aware proportions and a reduced inter-column gap. Stock state and quantity remain one inline value.
- The Detail scroll region may scroll vertically only. No horizontal scrollbar is permitted at supported Desktop widths.
- Price, program markers, reference price, discount rate and stock quantity must remain inside the Detail content box. Long product names and identifiers may wrap; numeric price and stock values remain readable.
- Do not widen the dialog indiscriminately or reduce the established typography hierarchy to hide an allocation error.

### 14.3 Search introduction and vertical rhythm
- Remove the redundant sentence below “Chọn sản phẩm”; the search field already communicates the supported input types.
- Keep the eyebrow and page title as the single title group.
- Reduce the intro section's bottom spacing and the gap before the toolbar/body so the removed sentence does not leave a visual void.
- Desktop and Mobile retain separate spacing values. The Gift/session seal remains aligned with the title group and must not be vertically detached.

### 14.4 Runtime acceptance additions
| ID | Surface | Viewport/state | Pass condition |
|---|---|---|---|
| VS1B-D15 | Search Desktop | 1440×900 | Commercial content stays within each result surface; no internal horizontal overflow |
| VS1B-D16 | Search Desktop | 900px and 724px | Commercial track shrinks and comparison context wraps without card overflow |
| VS1B-D17 | Detail Desktop | 1440×900 | Detail content and commercial region remain within the sheet; vertical scrolling only |
| VS1B-D18 | Detail Desktop | 724px | Price and stock remain visible, aligned and contained without a horizontal scrollbar |
| VS1B-D19 | Search Mobile | 390×844 | Intro description absent; title, seal and toolbar spacing remain balanced |
| VS1B-D20 | Search Desktop | 1440×900 | Intro description absent; no empty vertical gap above the search toolbar |
| VS1B-D21 | All | Long name, program note and large quantity | Text wraps within its semantic region; no row/sheet expansion beyond its parent |
| VS1B-D22 | All | Existing Basket/Detail workflow | Basket DOM identity, focus, scroll ownership and modal geometry remain unchanged |

CI now includes explicit assertions for Desktop Search commercial containment, Desktop Detail horizontal scroll width and removal of the redundant intro description. Screenshot review remains required for visual acceptance.

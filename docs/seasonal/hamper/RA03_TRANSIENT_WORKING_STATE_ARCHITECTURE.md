# RA-03 — Hamper Transient Working State & PCR-01 Architecture Reassessment

**Status:** Architecture decision completed. RA-04 live DEV verification is recorded in [RA04_LIVE_DEV_SUPABASE_FORENSIC_AUDIT.md](./RA04_LIVE_DEV_SUPABASE_FORENSIC_AUDIT.md); first source implementation/cutover is recorded in [RA03_IMPLEMENTATION_CUTOVER.md](./RA03_IMPLEMENTATION_CUTOVER.md). Exact-head CI and authenticated/device acceptance remain separate gates.  
**Date:** 2026-12-17  
**Repository:** `banjk124-hub/retailos-home`  
**Working PR:** #370 — `docs/hamper-ra01-ra02-audit`  
**Source baseline inspected:** DEV `main` at the current RA-03 audit start.  
**Governing authority:** `HAMPER_PRODUCT_COMPLETION_CHARTER.md` and the owner-confirmed lifecycle correction recorded in RA-01.  
**Scope:** Replace the incorrect user-managed Draft business abstraction with transient local Working State / Working Session semantics while preserving valid PCR-01 persistence, commit, cache, recovery and reconciliation guarantees.  
**Non-scope of the architecture decision:** No IndexedDB schema change, Supabase migration/RPC/RLS, DEV data or Production mutation is authorized. Application source implementation is tracked in RA03_IMPLEMENTATION_CUTOVER.md as a separate, compatibility-preserving slice.

---

## 1. Executive decision

The employee is preparing a Hamper. Before explicit confirmation, there is no committed/shared business object. The device may retain recoverable transient working data so the employee can continue after navigation, app closure, browser restart or temporary interruption. Only a successful authoritative commit creates or revises a shared Hamper Collection.

**The current Draft business model is rejected. The persistence guarantees are not rejected.**

The current repository already contains valuable mechanisms:
- multiple owner-scoped local aggregate records;
- stable local IDs and nested Collection → Gift Set → Product Line data;
- local revision compare-and-swap (CAS);
- IndexedDB transactions and read-back verification;
- migration from the legacy employee-keyed flat Working State;
- quarantine/recovery for incompatible records;
- a durable commit intent with stable request ID and payload fingerprint;
- idempotent server mutation, expected remote revision, authoritative read-back and committed-cache reconciliation;
- app-scoped committed Collection synchronization using Realtime invalidation.

Those mechanisms must be preserved or strengthened. The incorrect part is the business/product framing around them: user-managed Draft objects, Draft Library CRUD, Draft rename/delete, and UI flows that ask employees to choose a Draft as the destination.

### Target outcome

Replace:

- Draft / Working Draft as a business object;
- Draft Library as a product destination;
- create / rename / delete Draft commands;
- active Draft as the employee-facing work concept;
- Draft CRUD as the organizing principle of the feature.

With:

- **Working State:** the uncommitted Hamper preparation data;
- **Working Session:** a technical local execution/recovery envelope, not a business entity;
- **Durable Checkpoint:** the last atomically persisted local revision;
- **Commit Intent:** a frozen, durable request envelope for an explicit commit;
- **Commit Receipt:** evidence of the server-confirmed result;
- **Committed Collection:** the only shared business object;
- **Replicated Cache / LKG:** device-local projections of authoritative committed data.

A technical session ID may exist in IndexedDB. It must not be presented as a Draft ID or create a new employee-managed business lifecycle.

---

## 2. Authority and supersession

This reassessment is a corrective authority over earlier Hamper documents where they conflict with the owner-confirmed lifecycle.

1. The Product Completion Charter and explicit owner-confirmed lifecycle rule take precedence.
2. This RA-03 document supersedes the earlier Draft-as-business-object wording in the Working State sections of `PCR01_DATA_ARCHITECTURE.md` and `RD04_PERSISTENCE_INTEGRATION.md`.
3. Existing RD-04 physical implementation is evidence of what is deployed in DEV, not proof that its user-facing Draft model remains the correct domain model.
4. The nested committed Collection schema, Gift Set/Product Line identity, commit RPC, revision guards, idempotency ledger, RLS and Realtime invalidation remain valid foundations unless RA-04 finds a live-schema mismatch.
5. No destructive migration or store deletion is authorized by this document.

Terms in older documents such as `draft_id`, `HamperDraftRecord`, `Draft Library` and `commitHamperWorkingDraft` describe current implementation lineage. They must not be copied into new business contracts without translation to the target model.

---

## 3. Domain vocabulary and ownership boundaries

| Concept | Meaning | Persistence | Shared/cloud state? | Employee-facing concept? |
|---|---|---|---|---|
| Working State | Uncommitted Collection/Gift Set/Product Line preparation data | In-memory + local durable checkpoint | No | Yes, as current work |
| Working Session | Technical envelope identifying owner, device-local work context, local revision and recovery metadata | IndexedDB | No | No separate business object |
| Durable Checkpoint | Last complete, validated local Working State revision | IndexedDB transaction | No | Feedback may say “Đã lưu trên thiết bị” |
| Commit Intent | Immutable request ID, expected revision, payload fingerprint and frozen payload/recovery metadata | Durable local transaction | Sent only as explicit commit request | Only while confirming/recovering a commit |
| Commit Receipt | Server-confirmed Collection ID/revision/request identity | Durable local receipt until finalization | Derived from authoritative server response | Confirmation outcome |
| Committed Collection | Confirmed shared Hamper aggregate | Supabase authoritative record | Yes | Yes |
| Replicated Cache | App-scoped device-local committed Collection index/detail | IndexedDB shared-cache | Projection only | Read-only Picked/committed journey |
| LKG | Last known good committed cache projection | Existing cache record | No; device-local | Not a business object |
| Catalog Feature Cache | Validated local projection of TỒN GIÁ | Existing Catalog store | No; derived from upstream Shared Cache | Catalog/Product Detail |

**Non-equivalence rules**
- Working Session is not Draft.
- A local checkpoint is not a commit.
- A successful IndexedDB transaction is not a business commit.
- A Commit Intent is not proof that the server committed.
- A Commit Receipt is not authoritative until its Collection identity/revision has been verified.
- Realtime is not a data authority and does not carry Working State.
- Replicated Cache contains committed data only; it must never become a mirror of transient work.

---

## 4. Current source findings — retain versus replace

### 4.1 Physical persistence

Inspected source:
- `hamperLocalStore.ts` — database `retailos-hamper-feature`, current IndexedDB version 5; stores include `working-state`, `working-drafts`, `active-working-drafts`, `working-draft-migrations`, `working-draft-quarantine`, `shared-cache` and `mutation-journal`.
- `hamperDraftStore.ts` — owner-scoped nested records, local revision checks, create/save/activate/delete/rename, migration status and quarantine recovery.
- `hamperCommitCoordinator.ts` — creates/persists commit intent, calls nested Collection RPC, reads authoritative Collection, commits shared cache, resolves intent and then attempts local record deletion.
- `useHamperCatalogDrafts.ts` — feature hook currently owns Draft list/active pointer and Draft CRUD commands.
- `HamperCatalogExperience.tsx` — active route currently renders Draft summaries, destination selection, Draft Library and Draft-specific messaging.
- `hamperRepository.ts` / `hamperCollectionSync.ts` — nested committed Collection repository and app-scoped authoritative reconciliation.

### 4.2 Keep the valid technical mechanisms

| Existing mechanism | Decision | Reason |
|---|---|---|
| IndexedDB local storage | Keep | Correct device-local persistence boundary |
| Nested Collection/Gift Set/Product Line aggregate | Keep | Correct domain composition |
| Stable line/set IDs | Keep | Required for identity and safe reconciliation |
| Owner scoping | Keep and strengthen | Prevents account leakage on shared devices |
| Per-record local revision CAS | Keep | Prevents stale-tab overwrite |
| Atomic transaction + read-back | Keep | Durable checkpoint guarantee |
| Legacy migration metadata | Keep until proven retired | Prevents loss of recoverable local work |
| Quarantine raw-record preservation | Keep, audit recovery path | Corrupt/incompatible work must not be silently discarded |
| Commit intent + idempotency | Keep, strengthen immutable payload guarantee | Protects against unknown network outcome |
| Expected remote revision | Keep | Prevents stale committed Collection overwrite |
| Authoritative read-back | Keep | Confirms current server truth |
| Committed Replicated Cache | Keep | Fast offline/read path |
| Realtime invalidation + reconciliation | Keep | Cross-device committed-state continuity |

### 4.3 Replace the business abstraction and user commands

| Current source concept | Target concept | Required change |
|---|---|---|
| `HamperDraftRecord` | `HamperWorkingSessionRecord` (logical target) | Internal technical envelope only; no employee-managed Draft identity |
| `draftId` | `workingSessionId` (logical target) | Opaque local key; may be compatibility-mapped during transition |
| `listHamperDraftLibrary` | `listRecoverableWorkingSessions` / recovery query | Return only sessions eligible for continuation/recovery |
| `createHamperWorkingDraft` | `beginWorkingSession` / first-command checkpoint | Begin local session on first meaningful work, not on browse |
| `renameHamperWorkingDraft` | Remove | A transient session is not a named business object |
| `deleteHamperWorkingDraft` | `discardWorkingSession` | Explicitly abandon uncommitted work; clear only after confirmation and no unresolved commit |
| `activateHamperWorkingDraft` | `resumeWorkingSession` | Resume a local task, not open a Draft object |
| `commitHamperWorkingDraft` | `commitWorkingSession` | Explicit commit of frozen Working State |
| Draft Library | Recovery/continuation entry | No independent library management or Draft CRUD |
| “Tạo bản nháp mới” | “Bắt đầu chuẩn bị Hamper” | Start a task; no Draft object is announced |
| “Thư viện bản nháp” | “Công việc chưa hoàn tất” / contextual recovery | Show only when there is recoverable local work |
| “Xóa bản nháp” | “Bỏ công việc chưa xác nhận” | Explicit destructive action with clear consequence |

The final Vietnamese surface wording belongs to ED; the domain contract above is fixed.

---

## 5. Target Working Session lifecycle

### 5.1 Session creation boundary

Browsing, search, scan-to-find, Product Detail inspection, filter changes and pending quantity changes do not create durable Working State.

A Working Session begins when the employee performs the first meaningful business mutation, for example:
- explicitly starts a new Hamper preparation task; or
- confirms the first product addition into a Collection/Gift Set; or
- makes another domain mutation that creates a real Collection working aggregate.

The Add flow must not persist a half-created Collection before the employee confirms the destination and required type/customer data. If the employee cancels before the first durable business mutation, no Working Session checkpoint is created.

The implementation should use one command boundary for this transition. Avoid a session record for every search/detail interaction.

### 5.2 Lifecycle state machine

| State | Meaning | Allowed next states | Recovery rule |
|---|---|---|---|
| `ephemeral` | In-memory pending intent only; no durable aggregate | `checkpointed`, `discarded` | Lost on reload; no business work was durably accepted yet |
| `checkpointed` | Valid Working State revision committed locally | `checkpointed`, `interrupted`, `commit-prepared`, `discarded` | Resume latest verified local revision |
| `interrupted` | App/route/browser ended while durable work exists | `resuming`, `discarded` | Offer contextual continuation after owner identity is verified |
| `resuming` | Revalidating owner, schema, local revision and catalog references | `checkpointed`, `needs-recovery`, `commit-pending` | Do not render unvalidated data as editable |
| `commit-prepared` | Frozen payload and durable Commit Intent written atomically | `commit-pending`, `needs-recovery` | Payload is immutable; no further edits |
| `commit-pending` | RPC submitted; result may be unknown | `committed-awaiting-finalization`, `checkpointed` only after definitive rejection, `needs-recovery` | Retry/reconcile with the same request ID and fingerprint |
| `committed-awaiting-finalization` | Server result confirmed; local committed cache/receipt finalization incomplete | `finalized`, `needs-recovery` | Never submit a new mutation; finish cache/receipt reconciliation |
| `finalized` | Authoritative Collection and local committed projection verified | terminal | Remove transient checkpoint only after recovery evidence is durable |
| `needs-recovery` | Schema, identity, revision or commit outcome cannot safely be resolved | `resuming`, `commit-pending`, manual support path | Preserve raw record and all receipts/intents |
| `discarded` | Employee explicitly abandons uncommitted work | terminal after durable cleanup | Never discard while commit outcome is unknown |

This is a technical state machine. It must not become a user-visible Draft status taxonomy or an additional business object.

### 5.3 Interruption and recovery

Recommended behavior:
1. On authenticated entry to Hamper, check whether the current employee has recoverable Working State on this device.
2. If none exists, enter Catalog-first normally.
3. If exactly one recoverable session exists, provide a contextual “Tiếp tục công việc trước” action without blocking Catalog access.
4. If multiple sessions exist, show a compact recovery/continuation selector with task summaries derived from their Collection contents; do not expose rename/delete/library management.
5. A session with unresolved Commit Intent enters commit reconciliation first. It must not be offered as ordinary editable work until the outcome is resolved.
6. A schema-invalid record is isolated without deleting its raw bytes; recovery/export is a technical recovery path, not normal Draft management.
7. Returning to an existing committed Collection for edit creates a local Working Session copy bound to the source Collection ID and base remote revision.

### 5.4 Multiple local sessions

**Architecture recommendation:** retain support for multiple independent local Working Sessions because replacing one unfinished aggregate with another creates avoidable data-loss risk. This is a device-local concurrency capability, not a Draft Library product feature.

- One session may be foreground-active per feature instance.
- Other sessions remain interrupted/checkpointed and can be resumed contextually.
- Every session has its own local revision and owner.
- Switching session does not mutate, rename or delete the other session.
- A lightweight selector is only a continuation mechanism.
- No cross-device Working Session synchronization.
- No server-side Working Session row or Realtime event.

This recommendation resolves the technical need without inventing a shared Draft business entity. The precise number of simultaneously recoverable sessions should be bounded by practical local storage and tested, not hard-coded as a business rule.

---

## 6. Persistence and durability contract

### 6.1 Atomic checkpoint

Every meaningful domain command follows:

1. Read the latest Working Session record and its local revision.
2. Validate the command against the current aggregate and owner.
3. Produce the next immutable Working State aggregate.
4. Increment local revision exactly once.
5. Persist the complete aggregate in one IndexedDB read-write transaction.
6. Read back and verify session identity, owner, schema and revision.
7. Publish the new durable revision to the in-memory feature model.
8. Only then show “Đã lưu trên thiết bị” or equivalent.

The current 150 ms autosave debounce is an optimization only. It is not evidence of durability. Text-entry coalescing may remain, but the UI must distinguish pending write from durable checkpoint.

### 6.2 Transaction and concurrency

- Keep compare-and-swap on `localRevision` per session.
- No last-write-wins for business aggregate changes.
- No automatic merging of Gift Set/Product Line changes from independent tabs.
- A stale tab receives a typed local revision conflict, reloads the latest session and offers a safe continuation/review path.
- Presentation context (selected set, scroll, search query) must not silently increment the business aggregate revision unless it is intentionally included in the checkpoint contract.
- Do not await unrelated network work inside an active IndexedDB transaction.
- Keep read/write/read-back within the same transaction wherever IndexedDB semantics permit.

### 6.3 Persistence start and local-only boundary

- No durable session on catalog browse or Product Detail open.
- First meaningful task mutation creates the session and first checkpoint.
- All subsequent Working State changes remain local.
- No Supabase write, Broadcast, Replay or cross-device event for local checkpoints.
- Catalog and committed Collection reads may use their existing independent cache/sync paths.
- A Working Session never becomes part of the app-scoped committed cache.

### 6.4 Retention and cleanup

Recommended safe defaults:
- No age-based TTL or silent cleanup until an explicit retention policy is approved.
- No delete-on-logout.
- Do not delete a session merely because the employee navigates away, closes the app or changes account.
- On explicit “Bỏ công việc chưa xác nhận”, require confirmation, verify owner/session identity and reject discard if a Commit Intent is unresolved.
- On successful commit, retain the session/receipt until the authoritative Collection and committed cache are verified locally.
- If committed cache write fails after server success, preserve Commit Intent/Receipt and retry local reconciliation; do not resubmit a new commit.
- Browser storage eviction is an environmental risk; local Working State is not cloud backup and must not be promised as such.
- Storage-pressure cleanup may only target terminal/finalized records or explicitly abandoned sessions, never an unresolved session.

Retention duration remains an operational policy to confirm, but safe behavior is preservation rather than automatic deletion.

---

## 7. Employee identity, shared devices and account switching

- Every Working Session is scoped to the authenticated `owner_user_id` and the local browser origin.
- The owner ID is a data-isolation key, not a substitute for Supabase authorization.
- On account switch, stop rendering the prior owner's Working State immediately and clear its in-memory selectors before activating the next owner.
- Do not delete the prior owner's IndexedDB sessions on logout or account switch.
- The next employee must not see prior employee task summaries, names, customer data, phone numbers or active-session pointer.
- Re-authentication as the original employee on the same browser/device may restore that employee's local session.
- Another device does not receive the Working Session.
- If a local write is in flight during account switch, the switch must wait for the transaction result or preserve the previous durable checkpoint and report the uncommitted command as not durable. Never transfer it to the next owner.
- On session expiry, local read/recovery is allowed only after the same employee identity is re-established; remote commit/reconciliation requires a valid authorized session.
- Customer name/phone are personal data: keep them local before commit, never broadcast them, and clear in-memory values on owner change.

The current owner-scoped Draft store is a useful starting point, but RA-03 requires tests that prove no cross-account data exposure through active pointers, quarantine lists, error messages, recovery prompts or cached React state.

---

## 8. Editing an already committed Collection

Editing a committed Collection is not the same as continuing a new preparation task.

Target path:
1. Employee opens a committed Collection from the committed-only Picked journey.
2. Detail is read-only by default.
3. Explicit Edit reads the latest authoritative Collection or a valid cache projection whose revision is verified.
4. Create a local Working Session copy containing the full nested aggregate and `baseCollectionId` + `baseRemoteRevision`.
5. Local edits never mutate Replicated Cache or server data.
6. Commit sends the complete frozen aggregate with the original expected remote revision.
7. If server revision has advanced or the Collection is archived elsewhere, preserve the local session and surface a conflict. No silent overwrite or automatic three-way merge.
8. Employee must explicitly choose a supported resolution after the conflict contract is designed: reload remote, continue/rebase selected work, or create a new Collection only if that business path is approved.

The source Collection identity and base revision are metadata of the local edit session, not proof that the session is a shared Draft.

---

## 9. Commit protocol — preserve and strengthen

### 9.1 Freeze boundary

At explicit employee confirmation:
- validate the complete Collection, Gift Sets, Product Lines, customer fields and quantities;
- calculate the final normalized payload using approved price/stock policies;
- freeze the payload and its fingerprint;
- persist a Commit Intent atomically with the session's frozen revision;
- prohibit further edits to that frozen revision until the commit outcome is resolved.

A new edit after a definitive rejection creates a new local revision and a new Commit Intent. An unknown outcome never gets a new request ID.

### 9.2 Commit Intent contents

Minimum durable fields:
- `request_id` stable UUID;
- `working_session_id`;
- frozen local revision;
- target Collection ID or create marker;
- expected remote revision;
- canonical payload fingerprint;
- immutable payload snapshot (or a deterministic, verifiable reference to an immutable frozen session revision);
- created/attempt timestamps and outcome state;
- optional server receipt once returned.

The current implementation stores `commitIntent` inside the Working Draft aggregate and locks editing while it exists. Keeping it nested may be acceptable if the same transaction atomically freezes the aggregate and intent. A separate physical object store is not required by RA-03; RA-04 must inspect the existing `mutation-journal` and current migration model before any storage redesign.

### 9.3 Outcome handling

| Outcome | Required behavior |
|---|---|
| Confirmed RPC success | Validate request/Collection/revision; fetch authoritative aggregate; atomically commit committed index/detail; persist receipt; finalize local session |
| Network timeout / connection loss / app closed | Outcome unknown; keep exact intent and frozen payload; retry/reconcile with same request ID and fingerprint |
| Definitive validation rejection | Keep Working State; release/resolve the rejected intent only after classifying the server error as definitive; show actionable validation |
| Revision conflict | Keep Working State and base revision; fetch latest authoritative Collection; no automatic overwrite |
| Permission/session failure | Keep Working State and intent state consistent; require re-authentication; do not expose internal RLS detail |
| Server success, local cache failure | Server commit remains authoritative; keep receipt/intent and retry local cache reconciliation; do not submit a new mutation |
| Server success, newer remote revision already exists | Reconcile current authoritative revision; preserve local session as superseded/conflicted until explicit resolution |

### 9.4 Current coordinator reassessment

The inspected `commitHamperWorkingDraft` already:
- loads the owner-scoped local aggregate;
- normalizes nested Collection/Gift Set/Product Line payload;
- fingerprints payload using SHA-256;
- persists a stable request ID and expected remote revision;
- retries with the same request ID when the stored intent matches;
- calls the nested Collection RPC;
- fetches the authoritative Collection;
- commits local shared detail/index;
- resolves the local intent;
- deletes the local record only after confirmed cache commit and matching revision.

Keep these guarantees. Required follow-up corrections:
1. Rename the domain API and user-facing result from Draft to Working Session; preserve a compatibility adapter during rollout.
2. Ensure the frozen payload is immutable and recoverable independently of mutable UI state. A fingerprint alone detects change but cannot reconstruct a lost payload if the aggregate was altered by a bug or migration.
3. Persist the server receipt before cleanup, or prove the existing intent + authoritative read can deterministically reconstruct it after restart.
4. Do not classify every PostgREST code as proof that the transaction did not commit without checking the specific error semantics. Only a known definitive rejection may release the intent.
5. Add restart/interruption tests at each boundary: before RPC, after server commit/before response, after response/before authoritative read, after read/before cache commit, after cache commit/before session finalization.
6. Do not delete a session if a later authoritative revision supersedes the commit response; preserve it for conflict resolution.

---

## 10. Committed cache, LKG and Realtime boundary

No architectural change is required to the principle already implemented by `hamperCollectionSync.ts`:

- App-scoped sync runs independently of whether the Hamper route is mounted.
- Realtime event carries Collection ID/revision/action/timestamp as an invalidation hint.
- Receiver fetches authoritative Collection or a bounded full snapshot.
- Revision guards prevent cache downgrade.
- Local committed cache updates only after authoritative validation.
- Reconciliation failure preserves the previous LKG.
- Working Session records are never mutated by remote invalidation.
- No event is emitted for local session create/edit/checkpoint/resume/discard.
- A successful explicit commit is the shared-state boundary.

The committed Picked list/detail must read only committed cache. Do not merge unfinished local sessions into the committed index.

---

## 11. Migration from the current Draft implementation

### 11.1 Current physical reality

The database is already at IndexedDB version 5. Current code contains:
- legacy employee-keyed `working-state`;
- owner-scoped `working-drafts`;
- owner-keyed `active-working-drafts`;
- `working-draft-migrations`;
- `working-draft-quarantine`;
- shared committed cache and mutation journal.

The v3→v4 and v4→v5 history has already run on devices. RA-03 must not pretend that the application can simply replay an earlier upgrade or delete these stores safely.

### 11.2 Compatibility strategy

**Phase A — semantic adapter, no data movement**
- Introduce domain-facing Working Session types/commands while reading existing persisted Draft records through an adapter.
- Map `draftId` to an opaque `workingSessionId` internally.
- Keep existing store/indexes, local revisions, migration status and quarantine data.
- Remove Draft-specific language/CRUD from active UI only after the replacement continuation/recovery experience is ready.
- Keep legacy exported APIs temporarily behind compatibility adapters for tests and old consumers.

**Phase B — transactional migration, only if needed**
- RA-04 must inspect live DEV migration history and current IndexedDB migration code before selecting a new database version.
- If renaming persisted keys/fields is necessary, migrate one record at a time in an upgrade transaction or a bounded resumable migration with explicit checkpoints.
- Preserve original raw records until new records pass schema, owner, aggregate, local-revision and commit-intent validation.
- Deterministic mapping must prevent duplicate sessions on restart.
- Preserve pending Commit Intent request ID, expected revision, fingerprint, frozen payload and receipt.
- Invalid records remain recoverable/quarantined; do not treat them as empty work.
- Never remove `working-state`, `working-drafts`, migration metadata or quarantine stores in the same release that introduces the new session path.

**Phase C — retirement**
- Remove compatibility APIs/stores only after all runtime, tests, scripts, migration and dynamic-import consumers are accounted for.
- Require exact-head CI, upgrade-from-v5 tests, rollback/recovery evidence and explicit review.
- No Production migration is included.

### 11.3 Migration acceptance matrix

| Case | Required result |
|---|---|
| Fresh install | No phantom Working Session; Catalog browse remains read-only |
| Existing valid nested Draft record | Same aggregate becomes recoverable Working State; no content loss |
| Existing legacy flat Working State | Preserved and mapped to a recoverable session; quantity mapping remains correct |
| Multiple employee records | Each owner remains isolated; no cross-account summary exposure |
| Pending Commit Intent | Same request ID/fingerprint/payload/receipt preserved; reconcile before editing |
| Quarantined malformed record | Raw bytes remain exportable/recoverable; no silent deletion |
| Reopen/retry migration | Idempotent; no duplicate sessions or lost records |
| Existing committed Collection edit | Base Collection ID/revision retained |
| Storage quota/write failure | Previous durable checkpoint remains; current command is reported as not durable |
| Stale second tab | CAS conflict; no last-write-wins |
| Account switch | Previous owner's session is hidden, not deleted or exposed |
| Cache failure after commit | Commit receipt retained; cache reconciliation retried without duplicate commit |

---

## 12. Business-policy decisions and recommended defaults

The owner-confirmed Draft correction is settled. The following are recommendations to make the architecture safe; any business rule not already confirmed remains labelled.

| Decision | RA-03 recommendation | Status |
|---|---|---|
| BIZ-01 persistence start | First meaningful business mutation or explicit task start; never on browse/detail | Recommended default |
| BIZ-02 interruption | Auto-preserve checkpoint; offer contextual resume on next authenticated entry; do not block Catalog | Recommended default |
| BIZ-03 retention | No TTL/delete-on-logout; explicit abandon; finalize after commit/cache receipt | Safe default; duration still open |
| BIZ-04 concurrent unfinished work | Support multiple local sessions internally; one foreground-active at a time; contextual continuation selector, no Draft Library | Recommended architecture |
| BIZ-05 shared device | Strict owner scoping; hide prior owner immediately; preserve local data for same owner re-authentication | Required invariant |
| BIZ-06 edit committed | Copy authoritative snapshot into local session with base revision; commit via CAS | Recommended architecture |
| BIZ-07 set adjustment | No discount UI/calculation until policy confirmed | Required hold |
| BIZ-08 price drift | Surface changed price in review; no silent mutation; exact acknowledgement policy remains open | Required hold |
| BIZ-09 stock | Calculate aggregate demand; do not reserve/decrement; block/warn policy remains open | Required hold |
| BIZ-10 duplicate line | Preserve source-row identity; no automatic merge across distinct source rows | Existing invariant |
| BIZ-11 empty set/Collection | Allow incomplete local work; enforce approved minimum only at commit | Recommended default |
| BIZ-12 planned/actual count | Keep separate; mismatch informational, not automatic commit failure | Owner-confirmed invariant |
| BIZ-13 archive | Keep committed-only archive path; history/restore policy remains open | Open |
| BIZ-14 customer lifecycle | Only confirmed name/phone/planned count/budget fields; do not invent quotation/order/delivery/payment | Scope guard |
| BIZ-15 output/handover | Discover store workflow before building print/export/picking | Open |
| BIZ-16 permissions | Keep App-boundary RLS as authority; frontend gating is not authorization | Required invariant |

---

## 13. ED consequences — not a cosmetic rename

The experience must communicate preparation, interruption and confirmation without exposing Draft management.

### 13.1 Journey

1. Enter Hamper → Catalog-first, read-only.
2. Browse/search/scan → inspect Product Detail.
3. Add intent → choose/create the Collection context and Gift Set destination.
4. First confirmed business mutation → begin local Working Session and checkpoint.
5. Compose Gift Sets and Product Lines; customer planning remains part of the same Collection context.
6. Review full Collection, set counts, price drift, stock signal and unresolved lines.
7. Explicit confirmation → Commit Intent → authoritative commit.
8. Confirmed outcome → committed Collection detail/receipt and committed-only Picked journey.
9. Exit before confirmation → preserve local work; later offer continuation, not Draft Library management.
10. Edit existing committed Collection → create a revision-bound local session copy.

### 13.2 Surface implications

- Catalog remains the discovery surface; do not overload it with a permanent Draft Library panel.
- The active workspace must make the current task/Collection clear without labelling it Draft.
- A recovery surface is contextual and appears only when recoverable local work exists.
- Multiple sessions use a compact continuation choice, not rename/sort/delete cards.
- “Bỏ công việc chưa xác nhận” is an explicit destructive action; it is not a generic delete Draft control.
- Review and Commit Confirmation must be separate from autosave status.
- Committed Picked list/detail contains only authoritative committed Collections.
- Desktop and mobile may compose different surfaces, but must preserve the same domain commands and data guarantees.
- Shell/Dock, overlay, focus, scroll lock and scanner ownership remain shared-platform contracts from RA-02B.

ED must still define surface, layout, visual language, typography, color, spacing, component contracts, motion physics, accessibility and device behavior before feature implementation. This RA-03 data model does not prescribe CSS-only implementation.

---

## 14. Required implementation workstreams after RA-03

| Workstream | Scope | Entry gate | Exit evidence |
|---|---|---|---|
| RA-03A | Domain vocabulary/types and command boundary | This architecture approved | No business Draft entity in domain/UI contracts; compatibility adapter tests |
| RA-03B | Session persistence/recovery adapter | RA-04 local schema/migration verification | Atomic checkpoint, CAS, owner isolation, restart/recovery matrix |
| RA-03C | Commit freeze/receipt/recovery hardening | RA-04 live schema/RPC verification | Immutable payload, same-request retry, crash-point tests |
| RA-03D | ED journey and surface redesign | Business decisions + ED reconciliation | Full preparation/recovery/review/commit journey accepted |
| RA-03E | Active route cutover | RA-03A–D complete | No Draft Library/CRUD in active route; authenticated Shell integration passes |
| RA-03F | Legacy retirement | Consumer/migration proof and exact-head CI | No unaccounted imports, data loss or compatibility regression |

Do not begin RA-03E by simply renaming visible strings or renaming files. The command, persistence, recovery, commit and ED contracts must move together.

---

## 15. RA-03 acceptance gates

### Architecture
- [x] Working State is transient uncommitted business data, not a Draft entity.
- [x] Working Session is a technical recovery envelope, not a user-managed business object.
- [x] Local durable checkpoint, Commit Intent, Commit Receipt, committed record, Replicated Cache and LKG are separate concepts.
- [x] Local sessions do not sync across devices or emit Realtime.
- [x] Explicit successful commit is the only shared-state boundary.
- [x] Multiple local sessions are supported as a technical safety capability, not a Draft Library.
- [x] Account isolation, no delete-on-logout and no silent TTL are defined.
- [x] Committed edit uses a local revision-bound copy and expected remote revision.
- [x] Migration is staged and non-destructive.

### Source reassessment
- [x] Current IndexedDB v5 stores and migration lineage inspected.
- [x] Existing Draft store APIs and owner/local-revision behavior inspected.
- [x] Existing commit coordinator and authoritative read/cache sequence inspected.
- [x] Active route and Draft-specific UI coupling inspected.
- [x] App-scoped Collection sync and committed cache boundary inspected.

### Not yet accepted / separate gates
- [ ] Live DEV schema/migration/RPC/RLS/triggers/publication verification — RA-04.
- [ ] Physical IndexedDB upgrade/recovery tests — implementation phase.
- [ ] Crash-point commit recovery tests — implementation phase.
- [ ] Real authenticated two-device and account-switch acceptance — later integration phase.
- [ ] Staff workflow observation and final ED approval — ED gate.
- [ ] Production inspection or mutation — explicitly not included.

**RA-03 conclusion:** Preserve the persistence and commit engineering already built. Replace the Draft product model with transient Working State and technical Working Session semantics. Do not delete, rename or migrate stores until RA-04 proves the live DEV schema and every current compatibility consumer.

## 16. Implementation trace and remaining acceptance

The first implementation slice is documented in [RA-03 Implementation Cutover](./RA03_IMPLEMENTATION_CUTOVER.md). It introduces the Working Session domain adapter over IndexedDB v5, the contextual recovery surface, immutable commit payload and receipt-first recovery, and the active Collection Review/commit journey. It retains legacy physical store names/fields, quarantined data, owner isolation, local CAS, legacy RPCs and committed-cache/realtime infrastructure.

RA-04 has closed the live DEV migration source/version discrepancy through installed function/trigger/ACL parity and has confirmed the internal account-directory singleton is not accessible to client roles. The original applied migration SQL bytes are not retained in the migration ledger; the audit does not claim byte-for-byte historical comparison. No database mutation or migration was performed.

Still required before claiming full product acceptance:
- exact-head RetailOS CI pass after this implementation slice;
- browser evidence for commit retry, receipt-before-readback, owner switch and recovery edge cases;
- disposable DEV authenticated transaction tests, not writes to the existing live data set;
- two-device/reconnect/Replay and account-switch verification;
- real iOS Safari/Android Chrome, accessibility, reduced-motion and staff-workflow acceptance;
- RA-03F compatibility consumer proof before deleting old physical stores, old hook/file exports or legacy RPCs.

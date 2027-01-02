import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const read = (path) => readFileSync(path, 'utf8');
const data = read('src/features/seasonal/hamper/displayHamperData.ts');
const gateway = read('src/features/seasonal/hamper/hamperPickedListGateway.ts');
const presentation = read('src/features/seasonal/hamper/HamperPickedList.tsx');
const workspace = read('src/features/seasonal/hamper/HamperKitWorkspace.tsx');
const displayWorkspace = read('src/features/seasonal/hamper/DisplayHamperWorkspace.tsx');
const reviewPresentation = read('src/features/seasonal/hamper/DisplayHamperPresentation.tsx');
const migration = read('supabase/migrations/20261231095357_hamper_r5_context_commit.sql');
const customerMigration = read('supabase/migrations/20261231180913_hamper_customer_review_lifecycle.sql');
const saveRuntimeMigration = read('supabase/migrations/20270101093554_hamper_save_single_rpc_and_diagnostics.sql');
const customerGateway = read('src/features/seasonal/hamper/hamperCustomerGateway.ts');
const customerPresentation = read('src/features/seasonal/hamper/HamperReviewCustomerSection.tsx');
const visual = read('src/features/seasonal/hamper/HamperPickedList.css');
const realtime = read('src/features/seasonal/hamper/hamperRealtime.ts');
const realtimePayload = read('src/features/seasonal/hamper/hamperRealtimePayload.ts');
const commitGateway = read('src/features/seasonal/hamper/hamperCommitGateway.ts');
const editAdapter = read('src/features/seasonal/hamper/hamperEditAdapter.ts');
const mergeModel = read('src/features/seasonal/hamper/contextThreeWayMerge.ts');
const reviewCss = read('src/features/seasonal/hamper/display-hamper-workspace.css');
const basket = read('src/features/seasonal/hamper/DisplayHamperBasket.tsx');
const detail = read('src/features/seasonal/hamper/DisplayHamperProductDetailContent.tsx');

assert.match(data, /const DATABASE_VERSION = 5/);
assert.match(data, /const PICKED_CONTEXT_STORE = 'picked-contexts'/);
assert.match(data, /const PENDING_COMMIT_STORE = 'pending-commits'/);
assert.match(data, /export async function replaceDisplayPickedContextCache/);
assert.match(data, /tx\.objectStore\(PICKED_CONTEXT_STORE\)\.index\('by-user'\)/);
assert.match(data, /Picked Hamper cache không khớp sau khi ghi/);
assert.match(data, /export async function saveDisplayPendingCommitIntent/);
assert.match(data, /Phiên này đã có yêu cầu Save chưa được giải quyết/);
assert.match(data, /otherSessionIntent = rows\.find/);
assert.match(data, /export async function readDisplayPendingCommitIntentForUser/);
assert.match(displayWorkspace, /readDisplayPendingCommitIntentForUser\(scopeId\)/);
assert.match(displayWorkspace, /Hãy kiểm tra kết quả lần lưu trước khi mở một giỏ khác/);

assert.match(gateway, /rpc\('get_hamper_picked_list'\)/);
assert.match(gateway, /rpc\('get_hamper_picked_context'/);
assert.match(gateway, /upsertDisplayPickedContextCache/);
assert.match(gateway, /removeDisplayPickedContextCache/);
assert.match(presentation, /applyContextInvalidation/);
assert.match(presentation, /fetchHamperPickedContext\(event\.contextId, event\.revision\)/);
const realtimePayloadModule = { exports: {} };
runInNewContext(ts.transpileModule(realtimePayload, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { module: realtimePayloadModule, exports: realtimePayloadModule.exports });
const parseRealtimePayload = realtimePayloadModule.exports.parseHamperContextInvalidation;
const parsedSupabaseEnvelope = parseRealtimePayload({ payload: {
  id: 'supabase-message-id',
  event_id: 'hamper-event-id',
  context_id: 'context-123',
  event_type: 'context.changed',
  revision: 7,
} });
assert.equal(JSON.stringify(parsedSupabaseEnvelope), JSON.stringify({
  eventId: 'hamper-event-id', contextId: 'context-123', revision: 7,
}), 'Supabase realtime.send auto-injected payload.id must not invalidate the Broadcast.');
const parsedLegacyEnvelope = parseRealtimePayload({ payload: {
  event_id: 'legacy-event-id',
  context_id: 'context-123',
  event_type: 'context.changed',
  revision: 8,
} });
assert.equal(parsedLegacyEnvelope?.revision, 8, 'Legacy four-field Broadcast envelopes remain readable.');
assert.equal(parseRealtimePayload({ payload: {
  id: 'supabase-message-id', event_id: 'hamper-event-id', context_id: 'context-123',
  event_type: 'context.changed', revision: 7, unexpected: true,
} }), null, 'Unexpected Broadcast fields remain rejected.');
assert.match(realtime, /stage: 'channel_subscribed'/);
assert.match(realtime, /stage: 'channel_reconnecting'/);
assert.match(gateway, /rpcMs: Math\.round\(rpcMs \* 10\) \/ 10/);
assert.match(presentation, /callbackToRenderMs/);
const closeDisplayStart = workspace.indexOf('const closeDisplay = useCallback');
const closeDisplayEnd = workspace.indexOf('const focusCapability', closeDisplayStart);
assert.ok(closeDisplayStart >= 0 && closeDisplayEnd > closeDisplayStart);
assert.doesNotMatch(workspace.slice(closeDisplayStart, closeDisplayEnd), /setPickedListRefreshToken/,
  'Closing Display must not trigger a redundant full Picked List network refresh.');
assert.match(saveRuntimeMigration, /create or replace function public\.get_hamper_picked_context/);
assert.match(gateway, /readDisplayPickedContextCache/);
assert.match(gateway, /replaceDisplayPickedContextCache/);
assert.match(gateway, /customerAssociation/);
assert.match(gateway, /customerId: _customerId/);
assert.match(gateway, /value: \{ \.\.\.entry, context: safeContext \}/);
assert.match(gateway, /context\.customerId !== undefined && context\.customerId !== null/);
assert.match(gateway, /customerAssociation !== \(context\.customerId === null \? 'none' : 'associated'\)/);
assert.match(gateway, /const \{ customerId: _customerId, \.\.\.safeContext \} = entry\.context/);
assert.match(customerPresentation, /Không bắt buộc/);
assert.match(customerPresentation, /Bạn vẫn có thể lưu đơn Hamper mà không cần gắn khách hàng/);
assert.match(customerPresentation, /Tên khách hàng/);
assert.match(customerPresentation, /Số điện thoại/);
assert.match(customerGateway, /rpc\('search_hamper_customers'/);
assert.match(customerGateway, /rpc\('get_hamper_customer'/);
assert.doesNotMatch(customerPresentation, /supplement-select|Bổ sung đơn hiện có|Bổ sung vào đơn/);
assert.match(customerPresentation, /destination: \{ kind: 'new-context' \}/);
assert.match(customerPresentation, /Đơn này được lưu riêng cho lần chuẩn bị hiện tại/);
assert.doesNotMatch(customerPresentation, /get_hamper_customer_contexts/);
assert.match(customerPresentation, /onChange\(\{ kind: 'new', customerName: '', customerPhone: '' \}\)/);
assert.doesNotMatch(customerPresentation, /getHamperCustomerContexts|review-context-list|setContexts/);
assert.match(displayWorkspace, /destination\?\.kind !== 'new-context'/);
assert.match(displayWorkspace, /customerId: reviewCustomerSelection\.kind === 'existing' \? reviewCustomerSelection\.customer\.id : null/);
assert.match(displayWorkspace, /frozen\.payload\.customerId !== reviewCustomerSelection\.customer\.id/);
assert.match(displayWorkspace, /Chưa xác định được lần lưu trước\. Hãy chọn lại đúng khách hàng để tiếp tục kiểm tra; không tạo thêm đơn/);
assert.match(commitGateway, /payload\.customerId \?\? null\) !== selectedCustomerId/);
assert.match(commitGateway, /SUPPLEMENT_DESTINATION_MISMATCH/);
assert.match(commitGateway, /const rejectedCodes = new Set\(\['22003'/);
assert.match(commitGateway, /context\?: HamperCommittedContext \| null/);
assert.match(commitGateway, /receipt\.context !== undefined/);
assert.match(commitGateway, /customerSelection\.kind === 'new' && receipt\.replayed/);
assert.match(commitGateway, /stage: 'rpc'/);
assert.match(commitGateway, /stage: 'complete'/);
assert.match(displayWorkspace, /error\.code === '57014'/);
assert.match(commitGateway, /'55P03'/);
assert.match(commitGateway, /'40P01'/);
assert.match(displayWorkspace, /error\.code === '55P03'/);
assert.match(displayWorkspace, /error\.code === '40P01'/);
assert.match(saveRuntimeMigration, /set_config\([\s\S]*?application_name/);
assert.match(saveRuntimeMigration, /retailos_hamper_save_start/);
assert.match(saveRuntimeMigration, /retailos_hamper_save_done/);
assert.match(saveRuntimeMigration, /raise warning/);
assert.match(saveRuntimeMigration, /retailos_hamper_save_stage_start/);
assert.match(saveRuntimeMigration, /retailos_hamper_save_stage_done/);
assert.match(saveRuntimeMigration, /v_receipt \|\| pg_catalog\.jsonb_build_object\('context', v_context\)/);
assert.match(saveRuntimeMigration, /return v_result \|\| pg_catalog\.jsonb_build_object\([\s\S]*?'context', private\.hamper_context_json/);
assert.match(displayWorkspace, /Keep the same idempotency key/);
assert.match(reviewPresentation, /context\?\.supplement/);
assert.match(reviewPresentation, /Bổ sung vào đơn/);
assert.match(reviewPresentation, /Bộ mới được thêm riêng/);
assert.match(displayWorkspace, /initialSupplementContextId/);
assert.match(displayWorkspace, /operation: 'supplement'/);
assert.match(displayWorkspace, /destination: \{ kind: 'supplement'/);
assert.match(displayWorkspace, /onRetrySupplementConflict/);
assert.match(workspace, /onSupplement=\{\(contextId\) => openDisplay\(undefined, contextId\)\}/);
assert.match(presentation, /Bổ sung bộ mới/);
assert.match(presentation, /Gỡ khách hàng/);
assert.match(presentation, /Xóa khách hàng/);
assert.match(reviewPresentation, /: 'Lưu Hamper'/);
assert.match(reviewPresentation, /Kiểm tra lần lưu trước/);
assert.match(customerGateway, /never in IndexedDB/);

assert.match(presentation, /onGetCustomerDeletePreview/);
assert.match(presentation, /const preview = await onGetCustomerDeletePreview\(entry\.customer\.id\)/);
assert.match(presentation, /onDetachCustomer\(customerAction\.entry\.contextId, customerAction\.entry\.revision\)/);
assert.match(presentation, /onDeleteCustomer\(customerAction\.preview\)/);
assert.match(presentation, /customerAction\.preview\.contextCount/);
assert.match(presentation, /customerAction\.preview\.giftSetCount/);
assert.match(presentation, /customerAction\.preview\.productLineCount/);
assert.match(presentation, /Gỡ khách hàng khỏi đơn này\?/);
assert.match(presentation, /Thao tác này xóa hồ sơ khách hàng và toàn bộ đơn Hamper liên quan/);
assert.match(presentation, /Bổ sung bộ mới/);
assert.match(presentation, /Xóa khách hàng và đơn/);

assert.match(gateway, /context\.giftSets\.length !== entry\.giftSetCount/);

assert.match(presentation, /Đang xem danh sách gần nhất/);
assert.match(presentation, /Chưa có đơn Hamper nào/);
assert.match(presentation, /aria-expanded=\{expanded\}/);
assert.match(presentation, /fetchHamperPickedList/);
assert.match(presentation, /readCachedHamperPickedList/);
assert.match(presentation, /load\(true\)/);
assert.doesNotMatch(presentation, /DisplayWorkingSession|working-active|working-sessions/);

assert.match(workspace, /import \{ HamperPickedList \}/);
assert.match(workspace, /<HamperPickedList[\s\S]*?refreshToken=\{pickedListRefreshToken\}[\s\S]*?onEdit=\{\(contextId\) => openDisplay\(contextId\)\}[\s\S]*?onDeleteGiftSet=\{deleteCommittedGiftSet\}[\s\S]*?onInvalidation=\{handleHamperInvalidation\}/);
assert.match(workspace, /setPickedListRefreshToken/);

assert.match(displayWorkspace, /readDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /saveDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /clearDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /normalizeFrozenHamperCommit/);
assert.match(displayWorkspace, /PENDING_COMMIT_FORMAT_UNSUPPORTED/);
assert.match(displayWorkspace, /customerAction: 'none' \| 'existing' \| 'new'/);
assert.match(displayWorkspace, /frozen\.customerAction !== reviewCustomerSelection\.kind/);
assert.match(displayWorkspace, /resolveHamperCommit\(/);
assert.match(displayWorkspace, /không tạo thêm đơn/i);
assert.match(reviewPresentation, /HamperReviewCustomerSection/);
assert.match(reviewPresentation, /onReviewCustomerSelectionChange/);
assert.match(commitGateway, /get_hamper_mutation_result/);
assert.match(commitGateway, /customerSelection\.kind === 'existing'/);
assert.match(commitGateway, /customerSelection\.kind === 'new'/);
assert.match(commitGateway, /matchesSupplementStockEvidence/);
assert.match(commitGateway, /operation !== 'supplement'[\s\S]*?sameNullableInteger\(context\.requestedHamperQuantity/);
assert.match(customerMigration, /v_merged_evidence[\s\S]*?v_context\.stock_evidence->'assessments'[\s\S]*?v_evidence->'assessments'/);
assert.match(customerMigration, /hamper_customers_phone_digits_idx/);
assert.match(customerMigration, /hamper_customers_name_prefix_idx/);
assert.match(displayWorkspace, /Đang kiểm tra lần lưu trước\. Chưa cần nhấn Lưu thêm lần nữa/);
assert.match(reviewPresentation, /commitState\.status !== 'unknown'/);

assert.match(migration, /jsonb_typeof\(v_evidence->'assessments'\) is distinct from 'array'/i);
assert.match(migration, /jsonb_array_length\(v_evidence->'assessments'\) < 1/i);
assert.match(migration, /'snapshotCommitId'/);
assert.match(migration, /'sourceRowSetFingerprint'/);
assert.match(migration, /STOCK_ASSESSMENT_STATE_DOES_NOT_MATCH_EVIDENCE/);
assert.match(migration, /assessment\.gift_set_ids is distinct from demand\.gift_set_ids/);
assert.match(migration, /grant usage on schema realtime to authenticated/i);
assert.match(migration, /UNSAFE_CONTEXT_BUDGET/);
assert.match(migration, /UNSAFE_GIFT_SET_NUMBER/);
assert.match(migration, /UNSAFE_DISCOUNT_PERCENTAGE/);
assert.match(migration, /revoke all on function private\.hamper_context_json\(uuid\)[\s\S]*?from public, anon, authenticated/i);
assert.doesNotMatch(migration, /grant execute on function private\.hamper_context_json\(uuid\)/i);
assert.match(migration, /create or replace function public\.get_hamper_context\(p_context_id uuid\)[\s\S]*?security definer/i);
assert.match(migration, /create or replace function public\.get_hamper_picked_list\(\)[\s\S]*?security definer/i);
assert.match(migration, /'context', private\.hamper_context_json\(c\.id\)/);
assert.doesNotMatch(migration, /'customerName'/);
assert.match(customerMigration, /'payload', p_payload - 'customer'/);
assert.match(customerMigration, /'customerDraftPresent', \(p_payload \? 'customer'\)/);
assert.match(customerMigration, /insert into public\.hamper_customers/);
assert.match(customerMigration, /'customerId', v_context\.customer_id/);
assert.match(customerMigration, /create or replace function public\.search_hamper_customers/);
assert.match(customerMigration, /create or replace function public\.get_hamper_customer/);
assert.match(customerMigration, /create or replace function public\.get_hamper_mutation_result/);
assert.match(customerMigration, /'customerAssociation', case when c\.customer_id is null then 'none' else 'associated' end/);
assert.match(customerMigration, /private\.hamper_context_json\(c\.id\) - 'customerId'/);
const pickedListProjection = customerMigration.slice(customerMigration.indexOf('create or replace function public.get_hamper_picked_list()'));
assert.match(pickedListProjection, /'customerName', customer\.customer_name/);
assert.match(pickedListProjection, /'customerPhone', customer\.customer_phone/);
assert.doesNotMatch(pickedListProjection, /'companyName'|'taxId'/);

assert.match(visual, /@media\(max-width:900px\)/);
assert.match(visual, /prefers-reduced-motion:reduce/);

assert.match(displayWorkspace, /initialEditContextId/);
assert.match(displayWorkspace, /toDisplayContextEditState/);
assert.match(displayWorkspace, /mergeCommittedContextThreeWay/);
assert.match(displayWorkspace, /applyContextMergeConflictChoice/);
assert.match(displayWorkspace, /contextInvalidations\[edit\.contextId\]/);
assert.match(displayWorkspace, /status: 'conflict'/);
assert.match(reviewPresentation, /Có thay đổi mới trên đơn này/);
assert.match(reviewPresentation, /Giữ nội dung đang sửa/);
assert.match(reviewPresentation, /Dùng nội dung mới nhất/);
assert.match(reviewPresentation, /Lưu cập nhật/);
assert.match(reviewPresentation, /onRetryEditConflict/);

assert.match(commitGateway, /p_operation: command\.operation/);
assert.match(commitGateway, /p_expected_revision: command\.expectedRevision/);
assert.match(commitGateway, /rpc\('delete_hamper_gift_set'/);
assert.match(commitGateway, /superseded: context\.revision > receipt\.revision/);
assert.match(editAdapter, /committedLineId: line\.id/);
assert.match(editAdapter, /baseRevision: committed\.revision/);
assert.match(mergeModel, /mergeCommittedContextThreeWay/);
assert.match(mergeModel, /applyContextMergeConflictChoice/);
assert.match(mergeModel, /localValue/);
assert.match(mergeModel, /remoteValue/);

assert.match(realtime, /realtime\.setAuth\(\)/);
assert.match(realtime, /config: \{ private: true \}/);
assert.match(realtime, /retailos:hamper:store:v1/);
assert.match(realtime, /context\.changed/);
assert.match(realtime, /seenEvents/);
assert.match(realtime, /latestRevisionByContext/);

assert.match(migration, /create or replace function private\.broadcast_hamper_context_invalidation/);
assert.match(migration, /after insert or update or delete on public\.hamper_contexts/i);
assert.match(migration, /realtime\.send\(/);
assert.match(migration, /'event_type', 'context\.changed'[\s\S]*?'event_id'[\s\S]*?'context_id'[\s\S]*?'revision'/);
assert.match(migration, /create policy hamper_receive_private_broadcast[\s\S]*?extension = 'broadcast'[\s\S]*?retailos:hamper:store:v1/);
assert.match(migration, /create or replace function public\.delete_hamper_gift_set/);
assert.match(reviewCss, /display-hamper__merge-review/);
assert.match(reviewCss, /display-hamper__merge-values/);
assert.match(reviewCss, /display-hamper__review-customer-form/);
assert.match(reviewCss, /grid-template-columns:minmax\(0,1\.08fr\)/);
assert.match(reviewCss, /display-hamper__decision--mobile\.display-hamper__review/);
assert.match(reviewCss, /safe-area-inset-bottom/);



assert.match(displayWorkspace, /latest\.customerId !== locallySelectedCustomerId/);
assert.match(displayWorkspace, /Khách hàng đã được gỡ khỏi đơn trên thiết bị khác/);
assert.match(displayWorkspace, /onBack\(committedContextId\)/);
assert.match(workspace, /focusPickedContextId/);
assert.match(workspace, /onFocusHandled=\{handlePickedFocusHandled\}/);
assert.match(workspace, /focusContextId=\{displayPhase === 'closed' \? focusPickedContextId : null\}/);
assert.match(presentation, /focusContextId = null, onFocusHandled/);
assert.match(presentation, /entry\.scrollIntoView\(\{ behavior: 'smooth', block: 'center' \}\)/);
assert.match(presentation, /data-context-id=\{entry\.contextId\}/);

// Exercise the actual three-way merge implementation for the concurrent-delete
// case: preserve A's edited row, expose a conflict, and honor an explicit remote
// choice without resurrecting the row.
const mergeSource = read('src/features/seasonal/hamper/contextThreeWayMerge.ts');
const mergeJavascript = ts.transpile(mergeSource, {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
});
const mergeRuntime = await import('data:text/javascript;base64,' + Buffer.from(mergeJavascript).toString('base64'));
const baseLine = {
  rowId: 'row-x', name: 'Sản phẩm X', goldcode: '000123', barcode: '8930000000000',
  quantity: 1, appliedUnitPrice: 10000, regularUnitPrice: 12000, discountPercentage: 17,
  rawDisplayPrice: '10000', promotionNote: null, pricePresentation: 'discount',
  committedLineId: 'line-x', sourceFingerprint: 'source-x', stockAtSelection: 8,
  sourceMissing: false, sourceChanged: false, collectionState: 'not-collected',
};
const baseSnapshot = {
  requestedHamperQuantity: 1, budgetPerHamper: 50000,
  giftSets: [{ id: 'set-x', name: 'Bộ X', physicalQuantity: 1, budgetOverridePerHamper: null, lines: [baseLine] }],
};
const localEdit = {
  id: 'context-x', requestedHamperQuantity: 1, budgetPerHamper: 50000,
  activeGiftSetId: 'set-x',
  giftSets: [{ ...baseSnapshot.giftSets[0], lines: [{ ...baseLine, quantity: 3 }] }],
  edit: { contextId: 'context-x', baseRevision: 1, base: baseSnapshot },
};
const remoteDelete = {
  id: 'context-x', requestedHamperQuantity: 1, budgetPerHamper: 50000,
  activeGiftSetId: 'set-x',
  giftSets: [{ ...baseSnapshot.giftSets[0], lines: [] }],
};
const deleteMerge = mergeRuntime.mergeCommittedContextThreeWay(baseSnapshot, localEdit, remoteDelete, 2);
assert.equal(deleteMerge.conflicts.length, 1, "A's changed row deleted by B must require an explicit resolution");
assert.equal(deleteMerge.context.giftSets[0].lines.length, 1, "A's local work stays visible while conflict is unresolved");
const useRemoteDelete = mergeRuntime.applyContextMergeConflictChoice(deleteMerge.context, deleteMerge.conflicts[0], 'remote');
assert.equal(useRemoteDelete.giftSets[0].lines.length, 0, "Choosing the latest server state must not resurrect B's deleted row");
const useLocalEdit = mergeRuntime.applyContextMergeConflictChoice(deleteMerge.context, deleteMerge.conflicts[0], 'local');
assert.equal(useLocalEdit.giftSets[0].lines[0].quantity, 3, "Choosing local explicitly preserves A's intended change for a later Save");
const remotePriceChange = {
  ...remoteDelete,
  giftSets: [{ ...baseSnapshot.giftSets[0], lines: [{ ...baseLine, appliedUnitPrice: 11000 }] }],
};
const disjointMerge = mergeRuntime.mergeCommittedContextThreeWay(baseSnapshot, localEdit, remotePriceChange, 2);
assert.equal(disjointMerge.conflicts.length, 0, 'Disjoint local quantity and remote price changes auto-merge');
assert.equal(disjointMerge.context.giftSets[0].lines[0].quantity, 3);
assert.equal(disjointMerge.context.giftSets[0].lines[0].appliedUnitPrice, 11000);

// Timeout recovery is a receipt lookup first, followed only by an identical
// frozen idempotent retry. An unresolved Commit may leave Review, but it freezes
// edits to avoid changing the local draft underneath that pending request.
const unknownSaveBranch = displayWorkspace.indexOf('const resolvingPendingCommit = commitState.status === \'unknown\'');
const unknownReceiptLookup = displayWorkspace.indexOf("resolveHamperCommit(pendingCommitRef.current.requestId)", unknownSaveBranch);
const retrySaveCall = displayWorkspace.indexOf("saveHamperContext(", unknownReceiptLookup);
assert.ok(unknownSaveBranch >= 0 && unknownReceiptLookup > unknownSaveBranch && retrySaveCall > unknownReceiptLookup,
  'Unknown Save must resolve the original receipt before retrying the same request ID');
assert.match(displayWorkspace, /const closeReview = \(\) => \{[\s\S]*?if \(commitState\.status === 'saving' \|\| commitState\.status === 'resolving' \|\| commitState\.status === 'success'\) return/);
assert.match(displayWorkspace, /commitLocked=\{\['saving', 'resolving', 'unknown', 'success'\]/);
assert.match(displayWorkspace, /const commitInFlightRef = useRef\(false\)/);
assert.match(displayWorkspace, /setCommitState\(\{ status: 'resolving', message: 'Đang xác minh giao dịch trước với máy chủ…'/);
assert.match(displayWorkspace, /commitState\.status !== 'unknown' && \(!workingContext \|\| !catalogSourceMeta\)/);
assert.match(displayWorkspace, /PENDING_COMMIT_CONTEXT_UNAVAILABLE/);
assert.match(basket, /locked\?: boolean/);
assert.match(basket, /disabled=\{locked\}/);
assert.match(detail, /interactionLocked\?: boolean/);
assert.match(reviewPresentation, /commitLocked: boolean/);
assert.match(reviewPresentation, /disabled=\{commitState\.status === 'saving' \|\| Boolean\(mergeReview\)\}/);
assert.match(reviewPresentation, /display-hamper__review-quantity-stepper/);
assert.match(reviewPresentation, /display-hamper__review-metrics/);
assert.match(reviewCss, /data-mobile-keyboard-open="true"\] \.display-hamper__composition \{[\s\S]*?position: static !important/);
assert.match(reviewCss, /display-hamper__review-metrics/);
assert.match(reviewCss, /display-hamper__review-quantity-stepper/);

console.log('HMP-R5/R6/R7 plus timeout recovery, review exit, quantity and mobile keyboard contracts passed.');

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const data = read('src/features/seasonal/hamper/displayHamperData.ts');
const gateway = read('src/features/seasonal/hamper/hamperPickedListGateway.ts');
const presentation = read('src/features/seasonal/hamper/HamperPickedList.tsx');
const workspace = read('src/features/seasonal/hamper/HamperKitWorkspace.tsx');
const displayWorkspace = read('src/features/seasonal/hamper/DisplayHamperWorkspace.tsx');
const reviewPresentation = read('src/features/seasonal/hamper/DisplayHamperPresentation.tsx');
const migration = read('supabase/migrations/20261231095357_hamper_r5_context_commit.sql');
const customerMigration = read('supabase/migrations/20261231160000_hamper_customer_review_lifecycle.sql');
const customerGateway = read('src/features/seasonal/hamper/hamperCustomerGateway.ts');
const customerPresentation = read('src/features/seasonal/hamper/HamperReviewCustomerSection.tsx');
const visual = read('src/features/seasonal/hamper/HamperPickedList.css');
const realtime = read('src/features/seasonal/hamper/hamperRealtime.ts');
const commitGateway = read('src/features/seasonal/hamper/hamperCommitGateway.ts');
const editAdapter = read('src/features/seasonal/hamper/hamperEditAdapter.ts');
const mergeModel = read('src/features/seasonal/hamper/contextThreeWayMerge.ts');
const reviewCss = read('src/features/seasonal/hamper/display-hamper-workspace.css');

assert.match(data, /const DATABASE_VERSION = 5/);
assert.match(data, /const PICKED_CONTEXT_STORE = 'picked-contexts'/);
assert.match(data, /const PENDING_COMMIT_STORE = 'pending-commits'/);
assert.match(data, /export async function replaceDisplayPickedContextCache/);
assert.match(data, /tx\.objectStore\(PICKED_CONTEXT_STORE\)\.index\('by-user'\)/);
assert.match(data, /Picked Hamper cache không khớp sau khi ghi/);
assert.match(data, /export async function saveDisplayPendingCommitIntent/);
assert.match(data, /Phiên này đã có yêu cầu Save chưa được giải quyết/);

assert.match(gateway, /rpc\('get_hamper_picked_list'\)/);
assert.match(gateway, /readDisplayPickedContextCache/);
assert.match(gateway, /replaceDisplayPickedContextCache/);
assert.match(gateway, /customerAssociation/);
assert.match(gateway, /customerId: _customerId/);
assert.match(gateway, /value: \{ \.\.\.entry, context: safeContext \}/);
assert.doesNotMatch(gateway, /context\.customerId !== null/);
assert.match(customerPresentation, /Không bắt buộc/);
assert.match(customerPresentation, /Hamper đơn/);
assert.match(customerPresentation, /Tên khách hàng/);
assert.match(customerPresentation, /Số điện thoại/);
assert.match(customerGateway, /rpc\('search_hamper_customers'/);
assert.match(customerGateway, /rpc\('get_hamper_customer'/);
assert.match(customerGateway, /never in IndexedDB/);
assert.match(gateway, /context\.giftSets\.length !== entry\.giftSetCount/);

assert.match(presentation, /bản đã xác minh lần cuối/);
assert.match(presentation, /Chưa có Hamper nào được xác nhận/);
assert.match(presentation, /aria-expanded=\{expanded\}/);
assert.match(presentation, /fetchHamperPickedList/);
assert.doesNotMatch(presentation, /DisplayWorkingSession|working-active|working-sessions/);

assert.match(workspace, /import \{ HamperPickedList \}/);
assert.match(workspace, /<HamperPickedList[\s\S]*?refreshToken=\{pickedListRefreshToken\}[\s\S]*?onEdit=\{\(contextId\) => openDisplay\(contextId\)\}[\s\S]*?onDeleteGiftSet=\{deleteCommittedGiftSet\}[\s\S]*?onInvalidation=\{handleHamperInvalidation\}/);
assert.match(workspace, /setPickedListRefreshToken\(\(current\) => current \+ 1\)/);

assert.match(displayWorkspace, /readDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /saveDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /clearDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /normalizeFrozenHamperCommit/);
assert.match(displayWorkspace, /PENDING_COMMIT_FORMAT_UNSUPPORTED/);
assert.match(displayWorkspace, /customerAction: 'none' \| 'existing' \| 'new'/);
assert.match(displayWorkspace, /frozen\.customerAction !== reviewCustomerSelection\.kind/);
assert.match(displayWorkspace, /resolveHamperCommit\(/);
assert.match(displayWorkspace, /Không tạo bản ghi mới/);
assert.match(reviewPresentation, /HamperReviewCustomerSection/);
assert.match(reviewPresentation, /onReviewCustomerSelectionChange/);
assert.match(commitGateway, /get_hamper_mutation_result/);
assert.match(commitGateway, /customerSelection\.kind === 'existing'/);
assert.match(commitGateway, /customerSelection\.kind === 'new'/);
assert.match(displayWorkspace, /kiểm tra lại bằng đúng yêu cầu cũ, không tạo bản ghi mới/);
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
assert.doesNotMatch(customerMigration.slice(customerMigration.indexOf('create or replace function public.get_hamper_picked_list()')), /'customerName'/);

assert.match(visual, /@media\(max-width:900px\)/);
assert.match(visual, /prefers-reduced-motion:reduce/);

assert.match(displayWorkspace, /initialEditContextId/);
assert.match(displayWorkspace, /toDisplayContextEditState/);
assert.match(displayWorkspace, /mergeCommittedContextThreeWay/);
assert.match(displayWorkspace, /applyContextMergeConflictChoice/);
assert.match(displayWorkspace, /contextInvalidations\[edit\.contextId\]/);
assert.match(displayWorkspace, /status: 'conflict'/);
assert.match(reviewPresentation, /Đối chiếu thay đổi trên các thiết bị/);
assert.match(reviewPresentation, /Giữ bản đang sửa/);
assert.match(reviewPresentation, /Dùng bản chung/);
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


console.log('HMP-R5/R6/R7 committed lifecycle, realtime, merge and Picked List contract tests passed.');

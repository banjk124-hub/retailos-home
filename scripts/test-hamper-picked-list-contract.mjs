import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const data = read('src/features/seasonal/hamper/displayHamperData.ts');
const gateway = read('src/features/seasonal/hamper/hamperPickedListGateway.ts');
const presentation = read('src/features/seasonal/hamper/HamperPickedList.tsx');
const workspace = read('src/features/seasonal/hamper/HamperKitWorkspace.tsx');
const displayWorkspace = read('src/features/seasonal/hamper/DisplayHamperWorkspace.tsx');
const reviewPresentation = read('src/features/seasonal/hamper/DisplayHamperPresentation.tsx');
const migration = read('supabase/migrations/20261231070000_hamper_r5_context_commit.sql');
const visual = read('src/features/seasonal/hamper/HamperPickedList.css');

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
assert.match(gateway, /customerId !== null/);
assert.match(gateway, /context\.giftSets\.length !== entry\.giftSetCount/);

assert.match(presentation, /bản đã xác minh lần cuối/);
assert.match(presentation, /Chưa có Hamper nào được xác nhận/);
assert.match(presentation, /aria-expanded=\{expanded\}/);
assert.match(presentation, /fetchHamperPickedList/);
assert.doesNotMatch(presentation, /DisplayWorkingSession|working-active|working-sessions/);

assert.match(workspace, /import \{ HamperPickedList \}/);
assert.match(workspace, /<HamperPickedList refreshToken=\{pickedListRefreshToken\} \/>/);
assert.match(workspace, /setPickedListRefreshToken\(\(current\) => current \+ 1\)/);

assert.match(displayWorkspace, /readDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /saveDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /clearDisplayPendingCommitIntent/);
assert.match(displayWorkspace, /kiểm tra lại bằng đúng yêu cầu cũ, không tạo bản ghi mới/);
assert.match(reviewPresentation, /commitState\.status !== 'unknown'/);

assert.match(migration, /jsonb_typeof\(v_evidence->'assessments'\) is distinct from 'array'/i);
assert.match(migration, /jsonb_array_length\(v_evidence->'assessments'\) < 1/i);
assert.match(migration, /revoke all on function private\.hamper_context_json\(uuid\)[\s\S]*?from public, anon, authenticated/i);
assert.doesNotMatch(migration, /grant execute on function private\.hamper_context_json\(uuid\)/i);
assert.match(migration, /create or replace function public\.get_hamper_context\(p_context_id uuid\)[\s\S]*?security definer/i);
assert.match(migration, /create or replace function public\.get_hamper_picked_list\(\)[\s\S]*?security definer/i);
assert.match(migration, /'context', private\.hamper_context_json\(c\.id\)/);
assert.doesNotMatch(migration, /'customerName'/);

assert.match(visual, /@media\(max-width:900px\)/);
assert.match(visual, /prefers-reduced-motion:reduce/);

console.log('HMP-R5 Picked List, verified cache, recovery and RPC boundary contract tests passed.');

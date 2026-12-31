import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const files = {
  workspace: read('src/features/seasonal/hamper/DisplayHamperWorkspace.tsx'),
  data: read('src/features/seasonal/hamper/displayHamperData.ts'),
  workingModel: read('src/features/seasonal/hamper/contextWorkingModel.ts'),
  reviewModel: read('src/features/seasonal/hamper/contextReviewModel.ts'),
  workingState: read('src/features/seasonal/hamper/displayWorkingState.ts'),
  routingModel: read('src/features/seasonal/hamper/contextReviewRoutingModel.ts'),
};

const directNetwork = /\bfetch\s*\(|supabaseClient\.(?:from|rpc|channel)\s*\(/i;
assert.doesNotMatch(files.workspace, directNetwork,
  'Hamper workspace UI must not own remote reads/writes or Realtime subscriptions.');
assert.doesNotMatch(files.workingModel, directNetwork,
  'Context Working Model must remain a pure local domain model.');
assert.doesNotMatch(files.reviewModel, directNetwork,
  'Context Review calculations must remain local and deterministic.');
assert.doesNotMatch(files.workingState, directNetwork,
  'Working State reconciliation must remain local and deterministic.');

// displayHamperData is the IndexedDB adapter. Its only Supabase dependency is
// the already-installed Auth session used to scope a local employee session.
assert.match(files.data, /supabaseClient\.auth\.getSession\s*\(/,
  'Local Working Session scope must derive from the existing Auth session.');
assert.doesNotMatch(files.data, /supabaseClient\.(?:from|rpc|channel)\s*\(|\bfetch\s*\(/i,
  'Hamper IndexedDB adapter must not become a remote business-data path.');

// Customer routing may carry opaque IDs/revisions only. Customer PII must not
// leak into local Working State, routing state or Review calculation models.
const piiField = /\b(?:customerName|customerPhone|phoneNumber|phone|email|address|mst|taxCode)\b/i;
assert.doesNotMatch(files.routingModel, piiField,
  'Review routing state must contain opaque Customer identity only, not Customer PII.');
assert.doesNotMatch(files.workingModel, piiField,
  'Local Working Context must not contain Customer PII.');
assert.doesNotMatch(files.reviewModel, piiField,
  'Review calculation projection must not contain Customer PII.');

const workingStateType = files.data.match(/export type DisplayWorkingState = \{([\s\S]*?)\n\};/);
assert.ok(workingStateType, 'DisplayWorkingState type must remain explicit.');
assert.doesNotMatch(workingStateType[1], piiField,
  'Persisted Display Working State must not contain Customer PII.');

console.log('HMP-R4 frontend-first boundary and local PII isolation passed.');

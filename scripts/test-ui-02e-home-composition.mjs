import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = read('../src/features/home/HomeScreen.tsx');
const push = read('../src/features/home/hooks/useHomePushNotifications.ts');
const updates = read('../src/features/home/hooks/useHomeUpdateNoticeCount.ts');
const homeStyles = read('../src/styles/home-engine.css');
const appHub = read('../src/platform/shell/ShellModuleLibrary.tsx');
const appHubStyles = read('../src/platform/shell/ShellModuleLibrary.css');

assert.match(home, /useHomePushNotifications\(\)/);
assert.match(home, /useHomeUpdateNoticeCount\(\)/);

// New Home composition owns the actual DOM; these are not legacy aliases.
assert.match(home, /className="home-command"/);
assert.match(home, /className="home-command__briefing"/);
assert.match(home, /className="home-command__date"/);
assert.match(home, /className="home-activity"/);
assert.doesNotMatch(home, /home-overview|home-spotlight|useHomeSpotlightViewport/);

// Snapshot information remains data-driven and actionable from the new layout.
assert.match(home, /priorityNotices\.map\(\(notice, index\)/);
assert.match(home, /snapshotNoticeStatusMessage/);
assert.match(home, /notice\.category/);
assert.match(home, /notice\.snapshotDate/);
assert.match(home, /openNotice\(notice, event\.currentTarget\)/);
assert.match(home, /onClick=\{toggleNotifications\}/);

// Home remains a dashboard; application discovery belongs to the persistent Shell Dock.
assert.match(home, /onClick=\{openCalendar\}/);
assert.match(home, /onSelect: handleNav/);
assert.match(home, /useShellNavigationRegistration\('home', shellNavigationConfig\)/);
assert.match(home, /id="home"/);
assert.match(home, /id="activity"/);
assert.doesNotMatch(home, /HomeModuleLibrarySection|selectedLibraryModules|app-library-modal/);

// Application Hub provides grouped navigation, global search, direct launch and staggered reveal.
assert.match(appHub, /Trung tâm ứng dụng/);
assert.match(appHub, /MODULE_LIBRARIES\.map/);
assert.match(appHub, /groupedModules\.map/);
assert.match(appHub, /Tìm ứng dụng, tính năng hoặc nhóm/);
assert.match(appHub, /controller\.dispatch/);
assert.match(appHubStyles, /app-hub-wave-in/);
assert.match(appHubStyles, /--reveal-index/);
assert.match(appHubStyles, /prefers-reduced-motion:reduce/);

// Side-effect ownership remains in hooks, not embedded in the Home presentation.
assert.doesNotMatch(home, /requestDeviceAccess|subscribeForPushNotifications|UPDATE_CENTER_CHANGED_EVENT|getPendingUpdateNoticeCount/);
assert.match(push, /requestDeviceAccess\('notifications'\)/);
assert.match(push, /subscribeForPushNotifications\(\)/);
assert.match(updates, /UPDATE_CENTER_CHANGED_EVENT/);
assert.match(updates, /removeEventListener\('storage'/);

console.log('UI-02E Home replacement composition and interaction ownership contract tests passed.');

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = read('../src/features/home/HomeScreen.tsx');
const push = read('../src/features/home/hooks/useHomePushNotifications.ts');
const updates = read('../src/features/home/hooks/useHomeUpdateNoticeCount.ts');
const homeStyles = read('../src/styles/home-engine.css');
const librarySection = read('../src/features/home/components/HomeModuleLibrarySection.tsx');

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

// Calendar, library, search and persistent shell navigation have explicit triggers.
assert.match(home, /onClick=\{openCalendar\}/);
assert.match(home, /onSearchChange=\{handleSearchChange\}/);
assert.match(home, /onOpen=\{openLibrary\}/);
assert.match(home, /onSelect: handleNav/);
assert.match(home, /useShellNavigationRegistration\('home', shellNavigationConfig\)/);
assert.match(home, /id="home"/);
assert.match(librarySection, /id="modules"/);
assert.match(home, /id="activity"/);
assert.match(home, /launchFeaturePage/);
assert.match(home, /journeyController\.dispatch/);

// The app launcher adapts tile density to the available width instead of forcing fixed group-card columns.
assert.match(homeStyles, /@media \(max-width: 700px\)[\s\S]*?\.library-engine__apps \{ grid-template-columns: repeat\(auto-fill,minmax\(82px,1fr\)\);/);
assert.match(homeStyles, /@media \(max-width: 380px\)[\s\S]*?\.library-engine__apps \{ grid-template-columns: repeat\(auto-fill,minmax\(76px,1fr\)\);/);

// Side-effect ownership remains in hooks, not embedded in the Home presentation.
assert.doesNotMatch(home, /requestDeviceAccess|subscribeForPushNotifications|UPDATE_CENTER_CHANGED_EVENT|getPendingUpdateNoticeCount/);
assert.match(push, /requestDeviceAccess\('notifications'\)/);
assert.match(push, /subscribeForPushNotifications\(\)/);
assert.match(updates, /UPDATE_CENTER_CHANGED_EVENT/);
assert.match(updates, /removeEventListener\('storage'/);

console.log('UI-02E Home replacement composition and interaction ownership contract tests passed.');

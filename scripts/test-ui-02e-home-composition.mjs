import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../src/features/home/HomeScreen.tsx', import.meta.url), 'utf8');
const push = readFileSync(new URL('../src/features/home/hooks/useHomePushNotifications.ts', import.meta.url), 'utf8');
const updates = readFileSync(new URL('../src/features/home/hooks/useHomeUpdateNoticeCount.ts', import.meta.url), 'utf8');
const homeStyles = readFileSync(new URL('../src/styles/home-redesign.css', import.meta.url), 'utf8');

assert.match(home, /useHomePushNotifications\(\)/);
assert.match(home, /useHomeUpdateNoticeCount\(\)/);
assert.match(home, /className="home-overview"/);
assert.match(home, /className="home-overview__notices"/);
assert.match(home, /priorityNotices\.map\(\(notice\)/);
assert.match(home, /snapshotNoticeStatusMessage/);
assert.match(home, /notice\.category/);
assert.match(home, /notice\.snapshotDate/);
assert.match(home, /className="home-overview__calendar"/);
assert.match(home, /<HomeModuleLibrarySection/);
assert.match(home, /className="home-activity"/);
assert.doesNotMatch(home, /home-spotlight|useHomeSpotlightViewport/);
assert.match(homeStyles, /@media \(max-width:420px\)[\s\S]*?\.library-engine \{ grid-template-columns:repeat\(2,minmax\(0,1fr\)\); \}/);
assert.match(homeStyles, /@media \(max-width:360px\)[\s\S]*?\.library-engine \{ grid-template-columns:minmax\(0,1fr\); \}/);
assert.doesNotMatch(home, /requestDeviceAccess|subscribeForPushNotifications|UPDATE_CENTER_CHANGED_EVENT|getPendingUpdateNoticeCount/);
assert.match(push, /requestDeviceAccess\('notifications'\)/);
assert.match(push, /subscribeForPushNotifications\(\)/);
assert.match(updates, /UPDATE_CENTER_CHANGED_EVENT/);
assert.match(updates, /removeEventListener\('storage'/);
assert.match(home, /openNotice\(notice, event\.currentTarget\)/);
assert.match(home, /onClick=\{openCalendar\}/);
assert.match(home, /onSearchChange=\{handleSearchChange\}/);
assert.match(home, /onOpen=\{openLibrary\}/);

console.log('UI-02E Home composition ownership contract tests passed.');

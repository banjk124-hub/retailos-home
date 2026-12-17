import assert from 'node:assert/strict';
import fs from 'node:fs';

const page = fs.readFileSync('src/features/seasonal/TetSeasonalPage.tsx', 'utf8');
const workspace = fs.readFileSync('src/features/seasonal/hamper/HamperKitWorkspace.tsx', 'utf8');
const workspaceCss = fs.readFileSync('src/features/seasonal/hamper/HamperKitWorkspace.css', 'utf8');
const dock = fs.readFileSync('src/shared/navigation/LiquidDock.tsx', 'utf8');
const dockCss = fs.readFileSync('src/shared/navigation/LiquidDock.css', 'utf8');

assert.match(page, /HamperKitWorkspace/);
assert.match(page, /useShellNavigationRegistration/);
assert.match(page, /compact:\s*isHamperWorkspaceOpen/);
assert.doesNotMatch(page, /kind:\s*'push'[\s\S]{0,180}hamper/i);

assert.match(workspace, /entryRef/);
assert.match(workspace, /placeholderRef/);
assert.match(workspace, /card\.animate\(/);
assert.match(workspace, /workspaceRef/);
assert.match(workspace, /data-hamper-reveal/);
assert.match(workspace, /data-capability-card=\{item.id\}/);
assert.match(workspace, /exitRecipes/);
assert.match(workspace, /scrollRef/);
assert.match(workspace, /rail\.getBoundingClientRect\(\)/);
assert.match(workspace, /card\.getBoundingClientRect\(\)/);
assert.match(workspace, /setOpen\(false\)/);
assert.match(workspace, /useState\(1\)/);
assert.match(workspace, /data-capability-card=\"display\"/);
assert.match(workspace, /onFocus=\{\(\) => setActiveIndex\(index\)\}/);
assert.match(workspace, /onPointerDown=\{\(\) => setActiveIndex\(index\)\}/);
const closeBlock = workspace.slice(workspace.indexOf('const closeWorkspace'), workspace.indexOf('const updateActiveCard'));
assert.match(closeBlock, /await animation\.finished[\s\S]*setOpen\(false\)/);
assert.doesNotMatch(closeBlock, /      animation\.cancel\(\);/);
assert.match(workspace, /animation\.cancel\(\)/);
assert.match(workspace, /exitRecipes/);
assert.match(workspace, /capabilityAnimations/);
assert.match(workspace, /exitAnimationsRef/);
assert.match(workspace, /prefersReducedMotion/);
assert.equal((workspace.match(/id: '(?:ready-made|display|customer)'/g) ?? []).length, 3);
assert.doesNotMatch(workspace, /supabase|indexedDB|fetch\(/i);

assert.match(dock, /compact = false/);
assert.match(dock, /isCompactExpanded/);
assert.match(dock, /closeOnOutsidePointer/);
assert.match(dock, /closeOnEscape/);
assert.match(dock, /liquid-dock__compact-toggle/);
assert.match(dockCss, /\.liquid-dock\.is-compact/);
assert.match(dockCss, /prefers-reduced-motion:reduce/);
assert.match(workspaceCss, /scroll-snap-type:x mandatory/);
assert.match(workspaceCss, /hamper-kit-experience__origin\{position:absolute/);
assert.match(workspaceCss, /hamper-kit-experience\.is-open \.hamper-kit-experience__origin\{position:relative/);
assert.match(workspaceCss, /authenticated-shell-root--mobile \.hamper-capabilities__rail/);
assert.match(workspaceCss, /\.authenticated-shell-root--desktop/);
assert.match(workspaceCss, /\.hamper-capability:not/);
assert.match(workspaceCss, /\.hamper-capability\.is-centered/);
assert.match(workspaceCss, /\.hamper-capability:active/);
assert.match(workspaceCss, /\.hamper-capability:focus-visible/);
assert.match(workspaceCss, /cubic-bezier\(\.2,1\.28,\.32,1\)/);

console.log('HMP-VS-00 same-card exit lifecycle, center-focused capability depth, tactile focus/press feedback, independent reveals, Shell dock and business-boundary contracts passed.');

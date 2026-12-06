import assert from "node:assert/strict";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const theme = readFileSync("src/styles/theme.css", "utf8");
const mobile = readFileSync("src/styles/mobile-tuning.css", "utf8");
const homeRedesign = readFileSync("src/styles/home-redesign.css", "utf8");
const motion = readFileSync("src/shared/motion/motion.css", "utf8");
const loginStyles = readFileSync("src/styles/login-experience.css", "utf8");
const journeyStyles = readFileSync("src/styles/auth-journey.css", "utf8");
const backgroundRegistry = readFileSync("src/shared/config/backgrounds.ts", "utf8");
const homeEngineStyles = readFileSync("src/styles/home-engine.css", "utf8");
const homeStyles = readFileSync("src/styles/home.css", "utf8");
const scannerPreferenceStyles = readFileSync("src/styles/scanner-preferences.css", "utf8");
const journeyPageHostStyles = readFileSync("src/platform/journey/ActivePageHost.css", "utf8");
const journeyExitStyles = readFileSync("src/platform/journey/JourneyExitConfirmation.css", "utf8");
const homeUxStyles = readFileSync("src/styles/home-ux.css", "utf8");
const shellLibraryStyles = readFileSync("src/platform/shell/ShellModuleLibrary.css", "utf8");
const desktopShellLibraryStyles = readFileSync("src/platform/shell/DesktopShellModuleLibrary.css", "utf8");
const mobileShortcutStyles = readFileSync("src/platform/shell/FeatureMobileShortcuts.css", "utf8");
const brandStyles = readFileSync("src/shared/brand/brand.css", "utf8");
const nativeStyles = readFileSync("src/styles/native-experience.css", "utf8");
const adaptiveStyles = readFileSync("src/styles/adaptive-appearance.css", "utf8");
const stocktakeImportStyles = readFileSync("src/features/stocktake-import/components/stocktake-import.css", "utf8");
const accountManagementStyles = readFileSync("src/features/home/components/account-management.css", "utf8");
const homeScannerPresentationStyles = readFileSync("src/features/scanner/barcode-scanner-presentation.css", "utf8");

const requiredThemeTokens = [
  "--color-brand-primary", "--color-brand-subtle", "--color-text-primary", "--color-text-secondary",
  "--color-text-muted", "--color-surface-canvas", "--color-surface-panel",
  "--color-border-subtle", "--color-status-success", "--color-status-warning",
  "--color-status-danger", "--color-status-info", "--color-status-success-surface", "--color-status-success-border",
  "--color-status-info-surface", "--color-status-info-border", "--color-control-enabled",
  "--color-selection-surface", "--color-selection-foreground", "--font-family-ui",
  "--color-brand-ink", "--color-brand-muted",
  "--color-category-fmcg", "--color-category-fmcg-surface", "--color-category-fmcg-accent",
  "--color-category-fresh", "--color-category-fresh-surface", "--color-category-fresh-accent",
  "--color-category-softline", "--color-category-softline-surface", "--color-category-softline-accent",
  "--color-category-homeline", "--color-category-homeline-surface", "--color-category-homeline-accent",
  "--color-category-warehouse", "--color-category-warehouse-surface", "--color-category-warehouse-accent",
  "--color-module-group-blue", "--color-module-group-blue-tint", "--color-module-group-cyan", "--color-module-group-cyan-tint", "--color-module-group-amber", "--color-module-group-amber-tint",
  "--color-module-group-green", "--color-module-group-green-tint", "--color-module-group-rose", "--color-module-group-rose-tint",
  "--color-module-group-violet", "--color-module-group-violet-tint",
  "--font-size-body", "--font-size-heading", "--font-variant-data",
  "--space-inset-default", "--space-section", "--radius-control",
  "--radius-panel", "--elevation-1", "--elevation-4", "--focus-outline",
  "--layout-content-max", "--focus-outline-color", "--focus-outline-width",
  "--focus-outline-offset", "--focus-outline-shadow"
];

assert.ok(!theme.includes("\\n"), "Theme CSS must not contain escaped newline sequences");

for (const token of requiredThemeTokens) {
  assert.ok(theme.includes(token), `Missing canonical foundation token: ${token}`);
}

function tokenValue(name) {
  const match = theme.match(new RegExp(`^\\s*${name}:\\s*([^;]+);`, "m"));
  assert.ok(match, `Missing token declaration: ${name}`);
  const value = match[1].trim();
  if (value.startsWith("var(")) {
    const reference = value.slice(4).split(/[),]/, 1)[0].trim();
    return tokenValue(reference);
  }
  return value;
}

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  );
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrastRatio(foreground, background = "#ffffff") {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function compositeRgba(cssColor, background) {
  assert.ok(cssColor.startsWith("rgba(") && cssColor.endsWith(")"), `Expected an rgba() token, received: ${cssColor}`);
  const channels = cssColor.slice(5, -1).split(",").map((part) => Number(part.trim()));
  assert.equal(channels.length, 4, `Expected four rgba() channels, received: ${cssColor}`);
  const [red, green, blue, alpha] = channels;
  const foreground = [red, green, blue];
  const base = background.slice(1).match(/../g).map((part) => parseInt(part, 16));
  const result = foreground.map((channel, index) => Math.round(channel * alpha + base[index] * (1 - alpha)));
  return `#${result.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

const contrastTokens = [
  "--color-brand-primary", "--color-brand-strong", "--color-text-primary",
  "--color-text-secondary", "--color-text-muted", "--color-module-group-cyan", "--color-status-success",
  "--color-status-warning", "--color-status-danger", "--color-status-info",
  "--color-status-neutral"
];

for (const token of contrastTokens) {
  const value = tokenValue(token);
  assert.match(value, /^#[0-9a-f]{6}$/i, `${token} must resolve to a six-digit hex color`);
  assert.ok(
    contrastRatio(value) >= 4.5,
    `${token} fails 4.5:1 contrast on white: ${contrastRatio(value).toFixed(2)}:1`
  );
}

assert.ok(mobile.includes("--motion-standard: var(--motion-ease-standard)"));
assert.ok(mobile.includes("--motion-duration: var(--motion-duration-interaction)"));
assert.ok(motion.includes("@media (prefers-reduced-motion: reduce)"));
assert.ok(motion.includes(':root[data-power-mode="conserve"]'));
assert.ok(theme.includes("--color-warning: var(--color-status-warning)"));
assert.ok(theme.includes("--color-error: var(--color-status-danger)"));
assert.ok(theme.includes("--surface-card: var(--color-surface-panel)"));
assert.ok(theme.includes("color: var(--color-text-primary, var(--text-primary));"));
assert.ok(theme.includes("font-family: var(--font-family-ui, var(--font-family-sans));"));
assert.ok(theme.includes("font-size: var(--font-size-body, var(--font-size-md));"));
assert.ok(theme.includes("line-height: var(--line-height-normal, var(--line-height-body));"));
assert.ok(theme.includes("--brand-focus-ring: var(--focus-outline-color);"));
assert.ok(theme.includes("--focus-ring-width: var(--focus-outline-width);"));
assert.ok(theme.includes("--focus-ring-offset: var(--focus-outline-offset);"));
assert.ok(theme.includes("--focus-ring-shadow: var(--focus-outline-shadow);"));
assert.ok(theme.includes("outline: var(--focus-outline, var(--focus-ring-width) solid var(--brand-focus-ring));"));
assert.ok(theme.includes("outline-offset: var(--focus-outline-offset, var(--focus-ring-offset));"));
assert.ok(theme.includes("box-shadow: var(--focus-outline-shadow, var(--focus-ring-shadow));"));
assert.ok(loginStyles.includes("var(--color-text-primary, var(--text-primary))"));
assert.ok(loginStyles.includes("var(--color-text-secondary, var(--text-secondary))"));
assert.ok(loginStyles.includes("var(--color-text-muted, var(--color-text-secondary, var(--text-secondary)))"));
assert.ok(theme.includes("--text-muted: var(--color-text-tertiary);"), "Legacy text-muted alias must remain mapped to its historical tertiary role");
assert.ok(theme.includes("--color-text-tertiary: #918890;"), "Legacy tertiary role must preserve its historical value until all consumers are traced");
assert.ok(contrastRatio(tokenValue("--color-text-tertiary")) < 4.5, "Tertiary role must not be treated as normal-text AA muted text");
assert.ok(loginStyles.includes("var(--color-brand-primary)"), "Login must consume the canonical primary brand role");
assert.ok(loginStyles.includes("font-size: var(--font-size-label, 13px)"), "Login must consume the semantic label type scale");
assert.ok(loginStyles.includes("font-size: var(--font-size-caption, 12px)"), "Login must consume the semantic caption type scale");
assert.ok(loginStyles.includes("font-size: var(--font-size-body, 16px)"), "Login inputs must consume the semantic body type scale");
assert.ok(loginStyles.includes("font-size: var(--font-size-body-sm, 14px)"), "Login primary action must consume the semantic small-body type scale");
assert.ok(!loginStyles.includes("#d92736"), "Login must not hardcode the canonical primary brand color");
assert.ok(nativeStyles.includes("var(--color-border-subtle, var(--border-soft))"));
assert.ok(nativeStyles.includes("var(--color-surface-raised, var(--surface-raised))"));
assert.ok(nativeStyles.includes("var(--color-text-secondary, var(--text-secondary))"));
assert.ok(adaptiveStyles.includes("var(--color-border-subtle, var(--border-soft))"));
assert.ok(adaptiveStyles.includes("var(--color-surface-subtle, var(--surface-muted))"));
assert.ok(adaptiveStyles.includes("var(--color-text-secondary, var(--text-secondary))"));
assert.ok(stocktakeImportStyles.includes("var(--color-text-primary)"));
assert.ok(stocktakeImportStyles.includes("var(--color-text-secondary)"));
assert.ok(theme.includes(".eyebrow { color: var(--color-brand-primary); }"));
assert.ok(theme.includes(".side-nav-item.active { color: var(--color-brand-strong);"));
const homeTheme = theme.slice(theme.indexOf("/* Home: restrained red/white system"));
assert.ok(homeTheme.includes("var(--color-brand-subtle)"), "Home surfaces must consume the semantic brand-subtle role");
assert.ok(homeTheme.includes("var(--color-brand-primary)"), "Home accents must consume the semantic brand-primary role");
assert.ok(!homeTheme.includes("#fff0f1"), "Home consumers must not hardcode the canonical brand-subtle color");
assert.ok(!/#d92736(?![0-9a-f])/i.test(homeTheme), "Home consumers must not hardcode the canonical brand-primary color");
assert.ok(homeRedesign.includes("--ro-red-soft: var(--color-brand-subtle, #fcebed);"), "Home redesign soft-red alias must delegate to the canonical brand-subtle role");
assert.ok(mobile.includes("var(--color-brand-subtle, #FCEBED)"), "Mobile soft-red surfaces must use the canonical brand-subtle fallback");
assert.ok(nativeStyles.includes("var(--color-status-success, var(--color-success))"));
assert.ok(nativeStyles.includes("var(--color-status-danger, var(--color-error))"));
assert.ok(adaptiveStyles.includes("var(--color-status-warning-text, #8c5a13)"));
assert.ok(adaptiveStyles.includes("var(--color-status-danger, var(--color-error))"));

 // Brand, department and module identities are distinct from operational status.
assert.ok(brandStyles.includes("var(--color-brand-ink, #1F2937)"));
assert.ok(brandStyles.includes("var(--color-brand-muted, #5B6675)"));
for (const name of ["fmcg", "fresh", "softline", "homeline", "warehouse"]) {
  const foreground = tokenValue(`--color-category-${name}`);
  const surface = tokenValue(`--color-category-${name}-surface`);
  assert.match(foreground, /^#[0-9a-f]{6}$/i);
  assert.match(surface, /^#[0-9a-f]{6}$/i);
  assert.ok(contrastRatio(foreground, surface) >= 3, `Category ${name} icon contrast must reach 3:1 on its own surface`);
  assert.ok(!theme.includes(`--color-category-${name}: var(--color-status-`), `Category ${name} must not alias an operational status role`);
}
for (const tone of ["blue", "amber", "green", "rose", "violet"]) {
  const accent = tokenValue(`--color-module-group-${tone}`);
  assert.match(accent, /^#[0-9a-f]{6}$/i);
  assert.ok(contrastRatio(accent, "#ffffff") >= 3, `Module group ${tone} icon accent must reach 3:1 on white`);
  assert.ok(homeEngineStyles.includes(`var(--color-module-group-${tone}-tint)`));
  assert.ok(homeEngineStyles.includes(`var(--color-module-group-${tone})`));
  assert.ok(!theme.includes(`--color-module-group-${tone}: var(--color-status-`), `Module group ${tone} must not alias status semantics`);
}
assert.ok(theme.includes(".dept-icon-fresh { color:var(--color-category-fresh)!important; background:var(--color-category-fresh-surface)!important; }"));
assert.ok(theme.includes(".dept-wave-fresh { color:var(--color-category-fresh-accent);"));
assert.ok(homeEngineStyles.includes("outline: var(--focus-outline); outline-offset: var(--focus-outline-offset);"));
assert.ok(homeRedesign.includes("outline: var(--focus-outline);"));
for (const adjacentSurface of ["#ffffff", "#fffafa", "#f6eff0"]) {
  const composite = compositeRgba(tokenValue("--focus-outline-color"), adjacentSurface);
  assert.ok(contrastRatio(composite, adjacentSurface) >= 3, `Canonical focus outline must reach 3:1 against ${adjacentSurface}`);
}

// Paired status roles: preserve the existing warning/danger notice colors while
// validating the foreground against both supported light base surfaces.
for (const [name, surfaceToken, foregroundToken] of [
  ["warning", "--color-status-warning-surface", "--color-status-warning-text"],
  ["danger", "--color-status-danger-surface", "--color-status-danger"]
]) {
  const surface = tokenValue(surfaceToken);
  const foreground = tokenValue(foregroundToken);
  assert.ok(surface.startsWith("rgba("), `${surfaceToken} must remain an explicit alpha surface token`);
  for (const baseSurface of ["#ffffff", "#fffafa"]) {
    const composite = compositeRgba(surface, baseSurface);
    const ratio = contrastRatio(foreground, composite);
    assert.ok(ratio >= 4.5, `Status ${name} foreground fails 4.5:1 on ${baseSurface}: ${ratio.toFixed(2)}:1`);
  }
}
assert.ok(theme.includes("--color-status-warning-border: rgba(140,90,19,.26);"));
assert.ok(theme.includes("--color-status-danger-border: rgba(166,31,45,.24);"));
assert.ok(adaptiveStyles.includes("var(--color-status-warning-border, rgba(140,90,19,.26))"));
assert.ok(adaptiveStyles.includes("var(--color-status-warning-surface, rgba(255,242,216,.9))"));
assert.ok(adaptiveStyles.includes("var(--color-status-warning-text, #8c5a13)"));
assert.ok(adaptiveStyles.includes("var(--color-status-danger-border, rgba(166,31,45,.24))"));
assert.ok(adaptiveStyles.includes("var(--color-status-danger-surface, rgba(252,235,237,.92))"));




const semanticSurface = readFileSync("src/shared/components/surface/surface.css", "utf8");
assert.ok(semanticSurface.includes(".surface--panel"));
assert.ok(semanticSurface.includes(".surface--floating"));
assert.ok(semanticSurface.includes("var(--color-brand-primary"), "Brand surface must consume the canonical brand token");
assert.ok(semanticSurface.includes("var(--color-surface-inverse"), "Inverse surface must consume the canonical inverse token");
assert.ok(theme.includes("--color-surface-inverse: #202D39;"), "Theme must define the inverse surface token");
assert.ok(theme.includes("--color-border-inverse: #3A4A59;"), "Theme must define the inverse border token");
assert.ok(semanticSurface.includes("var(--elevation-brand"), "Brand surface must consume the semantic brand elevation token");
assert.ok(!semanticSurface.includes("backdrop-filter"));

function collectSourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? collectSourceFiles(path)
      : [path];
  });
}

const sourceFiles = collectSourceFiles("src").filter((path) =>
  [".css", ".ts", ".tsx"].includes(extname(path))
);

// Full-source inventory: token declarations/consumers, raw color literals,
// CSS selector occurrences and Unicode pictographs. This is diagnostic output,
// not an automatic ban: comments, tests and user-facing examples need review.
const inventoryFiles = sourceFiles.slice().sort();
const tokenDeclarations = new Map();
const tokenConsumers = new Map();
const rawColors = new Map();
const selectors = new Map();
const pictographs = [];
for (const path of inventoryFiles) {
  const source = readFileSync(path, "utf8");
  for (const match of source.matchAll(/(--[a-z][a-z0-9-]+)\s*:\s*([^;{}]+);/gi)) {
    const key = match[1];
    if (!tokenDeclarations.has(key)) tokenDeclarations.set(key, []);
    tokenDeclarations.get(key).push(path);
  }
  for (const match of source.matchAll(/var\(\s*(--[a-z][a-z0-9-]+)/gi)) {
    const key = match[1];
    if (!tokenConsumers.has(key)) tokenConsumers.set(key, []);
    tokenConsumers.get(key).push(path);
  }
  for (const match of source.matchAll(/#[0-9a-f]{3,8}\b/gi)) {
    const key = match[0].toLowerCase();
    if (!rawColors.has(key)) rawColors.set(key, []);
    rawColors.get(key).push(path);
  }
  if (extname(path) === ".css") {
    for (const match of source.matchAll(/([^{}]+)\{/g)) {
      const selector = match[1].trim().replace(/\s+/g, " ");
      if (!selector || selector.startsWith("@")) continue;
      if (!selectors.has(selector)) selectors.set(selector, []);
      selectors.get(selector).push(path);
    }
  }
  for (const match of source.matchAll(/\p{Extended_Pictographic}/gu)) {
    const line = source.slice(0, match.index).split("\n").length;
    pictographs.push({
      path,
      line,
      codePoint: "U+" + match[0].codePointAt(0).toString(16).toUpperCase(),
    });
  }
}
const declarationWithoutConsumer = [...tokenDeclarations.keys()]
  .filter((token) => !tokenConsumers.has(token)).sort();
const consumerWithoutLocalDeclaration = [...tokenConsumers.keys()]
  .filter((token) => !tokenDeclarations.has(token)).sort();
const asOccurrenceIndex = (index) => Object.fromEntries(
  [...index.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, paths]) => [
    key,
    { occurrenceCount: paths.length, files: [...new Set(paths)].sort() },
  ])
);
const selectorIndex = asOccurrenceIndex(selectors);
const repeatedSelectors = Object.entries(selectorIndex)
  .filter(([, value]) => value.occurrenceCount > 1)
  .sort((a, b) => b[1].occurrenceCount - a[1].occurrenceCount);
const selectorsAcrossFiles = Object.entries(selectorIndex)
  .filter(([, value]) => value.files.length > 1)
  .sort((a, b) => b[1].files.length - a[1].files.length);
const inventoryReport = {
  generatedFor: "DS-03A Foundation source inventory",
  sourceFileCount: inventoryFiles.length,
  cssFileCount: inventoryFiles.filter((path) => extname(path) === ".css").length,
  uniqueTokenDeclarations: tokenDeclarations.size,
  uniqueTokenConsumers: tokenConsumers.size,
  uniqueRawColorLiterals: rawColors.size,
  uniqueCssSelectors: selectors.size,
  repeatedSelectorCount: repeatedSelectors.length,
  selectorsAcrossMultipleFilesCount: selectorsAcrossFiles.length,
  tokenDeclarations: asOccurrenceIndex(tokenDeclarations),
  tokenConsumers: asOccurrenceIndex(tokenConsumers),
  rawColorLiterals: asOccurrenceIndex(rawColors),
  selectors: selectorIndex,
  repeatedSelectors,
  selectorsAcrossMultipleFiles: selectorsAcrossFiles,
  declarationWithoutConsumer,
  consumerWithoutLocalDeclaration,
  pictographs,
};
// Keep audit evidence outside Playwright's outputDir (test-results), which
// Playwright may clean before browser execution.
mkdirSync("audit-evidence", { recursive: true });
writeFileSync("audit-evidence/ds-03a-source-inventory.json", JSON.stringify(inventoryReport, null, 2) + "\n");
console.log("[DS-03A INVENTORY SUMMARY] " + JSON.stringify({
  sourceFileCount: inventoryReport.sourceFileCount,
  cssFileCount: inventoryReport.cssFileCount,
  uniqueTokenDeclarations: inventoryReport.uniqueTokenDeclarations,
  uniqueTokenConsumers: inventoryReport.uniqueTokenConsumers,
  uniqueRawColorLiterals: inventoryReport.uniqueRawColorLiterals,
  uniqueCssSelectors: inventoryReport.uniqueCssSelectors,
  repeatedSelectorCount: inventoryReport.repeatedSelectorCount,
  selectorsAcrossMultipleFilesCount: inventoryReport.selectorsAcrossMultipleFilesCount,
  pictographCount: inventoryReport.pictographs.length,
  report: "audit-evidence/ds-03a-source-inventory.json",
}, null, 2));

// Retired Glass Material APIs/tokens remain forbidden. Blur itself is a
// compositing technique, not a material system: allow it only at explicitly
// approved, purpose-built surfaces with a bounded visual role.
const obsoleteMaterialPatterns = [
  new RegExp("--" + "(?:brand-)?" + "glass-"),
  new RegExp("\\bGlassSurface\\b"),
  new RegExp("\\bGlassMaterial\\b")
];
for (const path of sourceFiles) {
  const source = readFileSync(path, "utf8");
  for (const pattern of obsoleteMaterialPatterns) {
    assert.ok(!pattern.test(source), `Obsolete glass material contract remains in ${path}: ${pattern}`);
  }
  assert.ok(!/backdrop-filter\s*:/i.test(source), `Home and shared UI must not rely on backdrop blur: ${path}`);
}
assert.equal(
  [...sourceFiles].reduce((count, path) => count + [...readFileSync(path, "utf8").matchAll(/(?:-webkit-)?backdrop-filter\s*:/g)].length, 0),
  0,
  "The interface uses solid semantic surfaces rather than a backdrop-blur material layer"
);
assert.ok(semanticSurface.includes(".surface--interactive:focus-within"), "Focus treatment must be limited to interactive surfaces");
assert.ok(semanticSurface.includes('[data-surface-state="error"]'), "Semantic surface must support explicit error state");


const semanticSurfaceComponent = readFileSync("src/shared/components/surface/Surface.tsx", "utf8");
const surfaceVariants = ["panel", "control", "raised", "floating", "inverse", "brand"];
assert.match(semanticSurfaceComponent, /export type SurfaceVariant = 'panel' \| 'control' \| 'raised' \| 'floating' \| 'inverse' \| 'brand'/);
assert.match(semanticSurfaceComponent, /variant = 'panel'/, "Surface must have a stable panel default");
assert.match(semanticSurfaceComponent, /const Component = as \?\? 'div'/, "Surface must preserve native element semantics by default");
assert.match(semanticSurfaceComponent, /\.\.\.props/, "Surface must forward native element props and handlers");
for (const variant of surfaceVariants) {
  assert.ok(semanticSurface.includes(`.surface--${variant}`), `Missing semantic Surface variant selector: ${variant}`);
}
assert.ok(semanticSurface.includes(".surface--interactive:hover"), "Interactive surfaces must expose hover feedback");
assert.ok(semanticSurface.includes(".surface--interactive:active"), "Interactive surfaces must expose active feedback");
assert.ok(semanticSurface.includes(".surface--interactive:focus-within"), "Interactive surfaces must expose keyboard focus feedback");
assert.ok(semanticSurface.includes(".surface[data-surface-state=\"error\"]"), "Surface must expose the explicit data-surface-state error contract");
assert.ok(semanticSurface.includes(".surface:disabled"), "Native disabled controls must receive disabled treatment");
assert.ok(semanticSurface.includes(".surface[aria-disabled=\"true\"]"), "ARIA-disabled controls must receive disabled treatment");
assert.ok(semanticSurface.includes("@media (prefers-reduced-motion: reduce)"), "Surface transitions must respect reduced motion");
assert.ok(!/backdrop-filter\s*:/i.test(semanticSurface), "Surface must not depend on backdrop filtering");
assert.ok(!/var\(--(?:brand-)?glass-/i.test(semanticSurface), "Surface must not depend on retired Glass tokens");
assert.ok(!/\.glass-[\\w-]+/i.test(semanticSurface), "Surface must not depend on retired Glass class names");
assert.ok(!sourceFiles.some((path) => path.includes("/components/glass/")), "Retired Glass component directory must not remain in source");

const baseStyles = readFileSync("src/styles/base.css", "utf8");
const packageManifest = JSON.parse(readFileSync("package.json", "utf8"));
const packageLock = JSON.parse(readFileSync("package-lock.json", "utf8"));
const mainEntry = readFileSync("src/main.tsx", "utf8");
const preflight = readFileSync("scripts/preflight.mjs", "utf8");
const beVietnamLicense = readFileSync("docs/licenses/BeVietnamPro-OFL.txt", "utf8");
const shippedBeVietnamLicense = readFileSync("public/licenses/BeVietnamPro-OFL.txt", "utf8");
assert.equal(packageManifest.dependencies["@fontsource/be-vietnam-pro"], "5.3.0", "Be Vietnam Pro package must be pinned");
assert.equal(packageLock.packages["node_modules/@fontsource/be-vietnam-pro"]?.version, "5.3.0", "Font package lock must match the pinned version");
for (const weight of [400, 500, 600, 700, 800, 900]) {
  assert.ok(mainEntry.includes("@fontsource/be-vietnam-pro/latin-" + weight + ".css"), "Missing Latin Be Vietnam Pro weight " + weight);
  assert.ok(mainEntry.includes("@fontsource/be-vietnam-pro/vietnamese-" + weight + ".css"), "Missing Vietnamese Be Vietnam Pro weight " + weight);
}
assert.ok(!mainEntry.includes("latin-ext-"), "Do not bundle unused Latin Extended subsets in the Vietnamese-first RetailOS UI");
assert.ok(beVietnamLicense.includes("SIL OPEN FONT LICENSE Version 1.1"), "Be Vietnam Pro OFL license must be retained");
assert.ok(beVietnamLicense.includes("Copyright 2021 The Be Vietnam Pro Project Authors"), "Font copyright attribution must be retained");
assert.equal(shippedBeVietnamLicense, beVietnamLicense, "The exact OFL notice must ship with the PWA public assets");
assert.ok(!mainEntry.includes("fonts.googleapis.com") && !mainEntry.includes("fonts.gstatic.com"), "Font runtime must not depend on Google-hosted assets");
assert.ok(preflight.includes("scripts/test-design-foundation-build.mjs"), "Preflight must verify generated font assets and PWA release caching");
assert.match(baseStyles, /font-family:\s*var\(--font-family-ui,/);
assert.match(baseStyles, /font-weight:\s*var\(--font-weight-regular,/);
assert.ok(theme.includes("--font-family-data: var(--font-family-ui);"));
assert.ok(theme.includes("--font-variant-data: tabular-nums"));
assert.ok(theme.includes("--font-family-brand: \"Be Vietnam Pro\""), "Be Vietnam Pro must be the canonical brand typeface");
assert.ok(theme.includes("--font-family-ui: var(--font-family-brand);"), "UI typography must resolve through the brand typeface role");
assert.ok(theme.includes("--font-family-code: ui-monospace"), "Technical identifiers must retain a distinct monospaced family role");
assert.ok(theme.includes("--font-weight-black: 900"), "The black emphasis weight must be a canonical typography token");
assert.ok(readFileSync("src/shared/navigation/LiquidDock.css", "utf8").includes("var(--font-weight-black, 900)"));
assert.ok(readFileSync("src/styles/settings-hub.css", "utf8").includes("var(--font-weight-black,900)"));
assert.ok(theme.includes("--font-size-page-title:") && theme.includes("--font-size-section-title:") && theme.includes("--font-size-component-title:"), "Page, section and component title roles must remain distinct");
assert.ok(theme.includes("--font-size-description:") && theme.includes("--font-size-label:") && theme.includes("--font-size-meta:"), "Description, label and metadata roles must remain distinct");
assert.ok(theme.includes("--font-size-metric:") && theme.includes("--font-size-table:") && theme.includes("--font-size-code:"), "Metric, table and code roles must remain distinct");
const brandTypographyStyles = readFileSync("src/shared/brand/brand.css", "utf8");
assert.ok(brandTypographyStyles.includes("var(--font-family-brand)"), "Brand lockup must consume the brand typeface role");
const numericTypographyConsumers = ["src/styles/scanner-preferences.css", "src/shared/pwa/pwa-update-prompt.css", "src/styles/home-ux.css", "src/shared/navigation/TabletShellNavigation.css", "src/shared/navigation/DesktopShellNavigation.css", "src/shared/navigation/LiquidDock.css", "src/platform/shell/ShellModuleLibrary.css", "src/features/stocktake-import/components/stocktake-import.css"];
for (const path of numericTypographyConsumers) {
  const source = readFileSync(path, "utf8");
  assert.ok(source.includes("font-variant-numeric: var(--font-variant-data, tabular-nums)"), `Numeric typography in ${path} must consume the shared data role`);
  assert.ok(!/font-variant-numeric\s*:\s*tabular-nums\s*;/.test(source), `Raw tabular numeral declaration remains in ${path}`);
}

const typographySpecimen = readFileSync("src/features/home/components/TypographySpecimen.tsx", "utf8");
const typographySpecimenStyles = readFileSync("src/styles/typography-specimen.css", "utf8");
const settingsHub = readFileSync("src/features/home/components/SettingsHub.tsx", "utf8");
assert.ok(typographySpecimen.includes("Typography Specimen"), "DS-01 must provide an in-app typography specimen");
assert.ok(typographySpecimen.includes("comfortable") && typographySpecimen.includes("compact"), "Typography specimen must expose density comparisons");
assert.ok(typographySpecimen.includes("desktop") && typographySpecimen.includes("mobile"), "Typography specimen must expose responsive reference widths");
assert.ok(typographySpecimen.includes("8938505970012") && typographySpecimen.includes("Trung thu"), "Typography specimen must use representative Vietnamese retail data");
assert.ok(typographySpecimenStyles.includes("@media(max-width:700px)"), "Typography specimen must adapt to mobile widths");
assert.ok(settingsHub.includes("import.meta.env.DEV &&"), "Typography specimen entry must remain development-only");




// DS-02 selected palette contract: light, dark and hybrid surfaces.
// This validates explicit foreground/background pairs, not isolated color tokens.
const darkBlockMatch = theme.match(/:root\[data-theme="dark"\]\s*\{([\s\S]*?)\}/);
assert.ok(darkBlockMatch, "A complete dark semantic token block must exist");
const darkBlock = darkBlockMatch[1];
function darkTokenValue(name) {
  const match = darkBlock.match(new RegExp("^\\s*" + name + ":\\s*([^;]+);", "m"));
  assert.ok(match, "Missing dark semantic token: " + name);
  return match[1].trim();
}
const lightPairs = [
  ["--color-text-primary", "--color-surface-canvas"],
  ["--color-text-secondary", "--color-surface-canvas"],
  ["--color-brand-primary", "--color-brand-subtle"],
  ["--color-status-success", "--color-data-positive-surface"],
  ["--color-status-warning-text", "--color-data-caution-surface"],
  ["--color-status-danger", "--color-data-negative-surface"],
  ["--color-status-info", "--color-data-info-surface"],
  ["--color-data-comparison", "--color-data-comparison-surface"]
];
for (const [foregroundToken, surfaceToken] of lightPairs) {
  const ratio = contrastRatio(tokenValue(foregroundToken), tokenValue(surfaceToken));
  assert.ok(ratio >= 4.5, foregroundToken + " must reach 4.5:1 on " + surfaceToken + ": " + ratio.toFixed(2));
}
const darkPairs = [
  ["--color-text-primary", "--color-surface-canvas"],
  ["--color-text-secondary", "--color-surface-canvas"],
  ["--color-text-muted", "--color-surface-panel"],
  ["--color-brand-primary", "--color-brand-subtle"],
  ["--color-status-success", "--color-data-positive-surface"],
  ["--color-status-warning-text", "--color-data-caution-surface"],
  ["--color-status-danger", "--color-data-negative-surface"],
  ["--color-status-info", "--color-data-info-surface"],
  ["--color-data-comparison", "--color-data-comparison-surface"]
];
for (const [foregroundToken, surfaceToken] of darkPairs) {
  const ratio = contrastRatio(darkTokenValue(foregroundToken), darkTokenValue(surfaceToken));
  assert.ok(ratio >= 4.5, "Dark " + foregroundToken + " must reach 4.5:1 on " + surfaceToken + ": " + ratio.toFixed(2));
}
for (const token of [
  "--color-on-surface-spotlight",
  "--color-on-surface-spotlight-secondary",
  "--color-on-surface-spotlight-muted",
  "--color-spotlight-data-positive",
  "--color-spotlight-data-negative",
  "--color-spotlight-data-caution",
  "--color-spotlight-data-info",
  "--color-spotlight-data-comparison"
]) {
  const value = tokenValue(token);
  assert.match(value, /^#[0-9a-f]{6}$/i, token + " must be an explicit spotlight foreground");
  assert.ok(contrastRatio(value, tokenValue("--color-surface-spotlight")) >= 4.5,
    token + " must reach 4.5:1 on the hybrid spotlight surface");
}
assert.ok(theme.includes("--color-surface-spotlight: #202D39;"));
assert.ok(theme.includes("--color-on-surface-spotlight: #F3F6F8;"));
assert.ok(theme.includes(":root[data-theme=\"dark\"]"));
assert.ok(theme.includes("color-scheme: dark;"));
assert.ok(theme.includes("--color-brand-muted: #5B6675;"));
assert.ok(contrastRatio(tokenValue("--color-brand-muted"), "#F6F5F2") >= 4.5,
  "Brand muted caption must reach normal-text AA on the light canvas");

// DS-03C status/selection pairs are explicit semantic roles in both palettes.
for (const [name, surfaceToken, foregroundToken] of [
  ["success", "--color-status-success-surface", "--color-status-success"],
  ["info", "--color-status-info-surface", "--color-status-info"]
]) {
  const lightSurface = tokenValue(surfaceToken);
  assert.match(lightSurface, /^#[0-9a-f]{6}$/i, name + " light status surface must be opaque and explicit");
  assert.ok(contrastRatio(tokenValue(foregroundToken), lightSurface) >= 4.5,
    name + " light status foreground must reach 4.5:1 on its paired surface");
  const darkSurface = darkTokenValue(surfaceToken);
  assert.ok(darkSurface.startsWith("rgba("), name + " dark status surface must retain its composited alpha surface");
  const composite = compositeRgba(darkSurface, darkTokenValue("--color-surface-panel"));
  assert.ok(contrastRatio(darkTokenValue(foregroundToken), composite) >= 4.5,
    name + " dark status foreground must reach 4.5:1 on its paired surface");
}
assert.ok(contrastRatio(tokenValue("--color-selection-foreground"), tokenValue("--color-selection-surface")) >= 4.5,
  "Light selection foreground must reach 4.5:1 on its paired surface");
assert.ok(contrastRatio(darkTokenValue("--color-selection-foreground"), darkTokenValue("--color-selection-surface")) >= 4.5,
  "Dark selection foreground must reach 4.5:1 on its paired surface");
assert.ok(contrastRatio(tokenValue("--color-module-group-cyan"), tokenValue("--color-module-group-cyan-tint")) >= 4.5,
  "Light cyan module identity must reach 4.5:1 on its tint");
assert.ok(contrastRatio(darkTokenValue("--color-module-group-cyan"), darkTokenValue("--color-module-group-cyan-tint")) >= 4.5,
  "Dark cyan module identity must reach 4.5:1 on its tint");
assert.ok(contrastRatio(tokenValue("--color-control-enabled"), tokenValue("--color-surface-canvas")) >= 3,
  "Enabled-control accent must reach 3:1 against the light canvas");
assert.ok(contrastRatio(darkTokenValue("--color-control-enabled"), darkTokenValue("--color-surface-canvas")) >= 3,
  "Enabled-control accent must reach 3:1 against the dark canvas surface");
assert.ok(theme.includes("--color-status-warning-on-inverse: #F2CB83;"), "The shared warning inverse token must remain available to non-Home surfaces");
assert.ok(theme.includes("--color-status-danger-on-inverse: #FF9AA3;"), "The shared danger inverse token must remain available to non-Home surfaces");




// Home is the first bounded feature migration to the selected Light/Hybrid palette.
assert.ok(homeEngineStyles.includes("--retail-bg: var(--color-surface-canvas);"));
assert.ok(homeEngineStyles.includes("--retail-ink: var(--color-text-primary);"));
assert.ok(homeStyles.includes("var(--color-surface-canvas)"), "Home canvas must consume the canonical surface role");
assert.ok(homeStyles.includes("color:var(--color-text-primary)"), "Home typography must consume canonical text roles");
assert.ok(homeStyles.includes("var(--color-module-group-blue)"), "Home module identity must use module-group tokens");
assert.ok(homeStyles.includes("var(--color-module-group-cyan)"), "Cyan modules must retain a distinct module-group identity");
assert.ok(homeStyles.includes("var(--color-status-success)"), "Home operational status must use status tokens");
assert.ok(homeEngineStyles.includes(".app-shell .home-command"), "The replacement operational command surface must own Home presentation");
assert.ok(homeEngineStyles.includes(".app-shell .home-command__briefing"), "The replacement operational briefing must own snapshot presentation");
assert.ok(homeEngineStyles.includes(".app-shell .home-command__date"), "The replacement date action must retain calendar access");
assert.ok(homeEngineStyles.includes(".app-shell .home-activity"), "The replacement Activity empty state must be styled by the Home layout owner");
assert.ok(mobile.includes("var(--color-overlay-backdrop)"), "Home modal backdrops must consume the shared overlay role");
assert.ok(mobile.includes("var(--color-status-success-surface)"), "Home notifications must use paired success surfaces");
assert.ok(scannerPreferenceStyles.includes("var(--color-control-enabled"), "Scanner symbology enabled state must remain distinct from success feedback");
assert.ok(journeyPageHostStyles.includes("var(--color-surface-canvas"), "Journey loading surfaces must consume shared surface roles");
assert.ok(journeyExitStyles.includes("var(--color-status-danger,"), "Journey exit confirmation must consume the danger role");
assert.ok(homeEngineStyles.includes(".app-shell .library-engine__group"), "The active registry-backed Library Engine must retain its grouped-card presentation");
assert.ok(homeEngineStyles.includes("--retail-surface: var(--color-surface-panel);"), "The active Library Engine must retain its semantic panel surface token");
assert.ok(homeRedesign.includes("--ro-red: var(--color-brand-primary);"));
assert.ok(homeRedesign.includes("background: var(--color-surface-panel);"));
assert.ok(homeRedesign.includes("background: var(--color-surface-input);"));


// Home Slice 2: active Home module access, modal availability and overlays use semantic roles.
assert.ok(theme.includes("--color-overlay-backdrop: rgba(18,26,35,.48);"));
assert.ok(homeUxStyles.includes("color: var(--color-text-muted);"));
assert.ok(homeUxStyles.includes("background: var(--color-surface-panel);"));
assert.ok(homeUxStyles.includes("color: var(--color-text-secondary);"));
assert.ok(homeRedesign.includes("background: var(--color-overlay-backdrop);"));
assert.ok(homeRedesign.includes("background: var(--color-surface-raised);"));
assert.ok(homeRedesign.includes("color: var(--color-status-warning-text);"));
assert.ok(homeRedesign.includes("background: var(--color-status-warning-surface);"));
assert.ok(homeEngineStyles.includes("color: var(--color-brand-strong);"), "Home command actions must use the semantic strong brand role");
assert.ok(homeEngineStyles.includes("var(--color-brand-primary)"));


// Home Slice 3: the current registry-backed Library Engine owns group, count and module metadata.
assert.ok(homeEngineStyles.includes(".app-shell .library-engine__group"));
assert.ok(homeEngineStyles.includes(".app-shell .library-engine__preview span"));
assert.ok(homeEngineStyles.includes(".app-shell .library-engine__module-count"));
assert.ok(homeEngineStyles.includes("outline: var(--focus-outline);"));


// Home barcode lookup result flow uses explicit Brand, status, overlay and data surface roles.
assert.ok(homeUxStyles.includes("background: var(--color-overlay-backdrop);"));
assert.ok(homeUxStyles.includes("box-shadow: var(--elevation-4);"));
assert.ok(homeRedesign.includes("background: var(--color-surface-raised);"));
assert.ok(homeUxStyles.includes("color: var(--color-status-success);"));
assert.ok(homeUxStyles.includes("background: var(--color-data-positive-surface);"));
assert.ok(homeUxStyles.includes("color: var(--color-text-primary);"));
assert.ok(homeUxStyles.includes("color: var(--color-text-muted);"));
assert.ok(homeUxStyles.includes("background: var(--color-surface-panel);"));
assert.ok(homeUxStyles.includes("background: linear-gradient(110deg, var(--color-brand-primary), var(--color-brand-strong));"));




// Home interaction/notification surfaces and module fallback identities remain theme-aware.
assert.ok(homeEngineStyles.includes("var(--color-brand-subtle)"), "Library icon surfaces must use the semantic brand role");
assert.ok(homeUxStyles.includes("border-color: var(--focus-color);"));
assert.ok(homeEngineStyles.includes(".app-shell .home-command__clear-state"), "Home empty and unavailable data states must have an explicit presentation");
assert.ok(homeRedesign.includes("background: var(--color-surface-raised);"));
assert.ok(homeRedesign.includes("color: var(--color-text-primary);"));


// Shell / Module Library migration: preserve independent Desktop/Mobile composition, share semantic color roles.
for (const source of [shellLibraryStyles, desktopShellLibraryStyles]) {
  assert.ok(source.includes("var(--color-surface-raised)"));
  assert.ok(source.includes("var(--color-text-primary)"));
  assert.ok(source.includes("var(--color-border-subtle)"));
  assert.ok(source.includes("var(--focus-outline)"));
  assert.ok(source.includes("var(--color-status-warning-text)"));
  assert.ok(source.includes("var(--color-status-success)"));
  assert.ok(source.includes("var(--color-status-info)"));
}
assert.ok(shellLibraryStyles.includes("var(--color-overlay-backdrop)"));
assert.ok(shellLibraryStyles.includes("var(--color-module-group-blue)"));
assert.ok(desktopShellLibraryStyles.includes("var(--color-module-group-violet)"));
assert.ok(mobileShortcutStyles.includes("var(--color-surface-raised)"));
assert.ok(mobileShortcutStyles.includes("var(--color-status-warning-text)"));
assert.ok(mobileShortcutStyles.includes("var(--focus-outline)"));


// Responsive Shell group selection and module identity stay bound to category tokens.
assert.ok(shellLibraryStyles.includes("border-color:var(--library-accent,var(--color-brand-strong))"));
assert.ok(shellLibraryStyles.includes("background:var(--module-tint,var(--color-surface-subtle))"));
assert.ok(shellLibraryStyles.includes("border-bottom:1px solid var(--color-border-subtle)"));

assert.ok(mobileShortcutStyles.includes(".feature-mobile-shortcut--library { color:var(--color-data-info); }"));
assert.ok(shellLibraryStyles.includes(".shell-module-library__module:disabled .shell-module-library__module-copy em.is-ready"));


// Login and post-auth identity surfaces use the selected semantic palette.
assert.ok(loginStyles.includes("--login-text: var(--color-text-primary, var(--text-primary));"));
assert.ok(loginStyles.includes("--login-muted: var(--color-text-secondary, var(--text-secondary));"));
assert.ok(loginStyles.includes("var(--color-status-danger-surface)"));
assert.ok(loginStyles.includes("var(--color-data-positive-surface)"));
assert.ok(loginStyles.includes("var(--color-status-success)"));
assert.ok(loginStyles.includes("var(--color-brand-subtle)"));
assert.ok(loginStyles.includes("var(--color-surface-subtle)"));
assert.ok(backgroundRegistry.includes("accent: 'var(--color-brand-primary)'"));
assert.ok(journeyStyles.includes("var(--color-surface-spotlight)"));
assert.ok(journeyStyles.includes("var(--color-on-surface-spotlight)"));

assert.ok(loginStyles.includes("color: var(--color-text-primary, var(--text-primary));"));
assert.ok(!loginStyles.includes("color: var(--color-on-surface-spotlight);"),
  "Login utility help must use the standard panel text role after removing the inverse floating surface");
assert.ok(journeyStyles.includes("var(--color-surface-spotlight) 72%"));


// Settings Hub and shared Settings modal surfaces use canonical Light/Dark semantic roles.
const settingsDialogStyles = readFileSync("src/styles/settings-dialog.css", "utf8");
const settingsHubStyles = readFileSync("src/styles/settings-hub.css", "utf8");
const updatePromptStyles = readFileSync("src/shared/pwa/pwa-update-prompt.css", "utf8");
const stocktakeStyles = readFileSync("src/features/stocktake/components/stocktake.css", "utf8");

assert.ok(settingsDialogStyles.includes("var(--color-overlay-backdrop)"));
assert.ok(settingsDialogStyles.includes("var(--color-surface-raised)"));
assert.ok(settingsDialogStyles.includes("var(--color-text-primary)"));
assert.ok(settingsDialogStyles.includes("var(--focus-outline)"));
assert.ok(settingsHubStyles.includes("var(--color-surface-panel)"));
assert.ok(settingsHubStyles.includes("var(--color-text-secondary)"));
assert.ok(settingsHubStyles.includes("var(--color-data-info-surface)"));
assert.ok(settingsHubStyles.includes("var(--color-status-info)"));


// PWA Update Center is part of the Settings experience and shares semantic status/surface roles.
assert.ok(updatePromptStyles.includes("var(--color-surface-raised)"));
assert.ok(updatePromptStyles.includes("var(--color-text-primary)"));
assert.ok(updatePromptStyles.includes("var(--color-status-warning-surface)"));
assert.ok(updatePromptStyles.includes("var(--color-status-danger)"));
assert.ok(updatePromptStyles.includes("var(--color-status-success)"));
assert.ok(updatePromptStyles.includes("var(--color-brand-primary)"));

assert.ok(updatePromptStyles.includes("update-center-blocked") && updatePromptStyles.includes("var(--color-status-warning-text)"));
assert.ok(updatePromptStyles.includes(".update-center-version strong { color:var(--color-brand-strong);"));
assert.ok(updatePromptStyles.includes("background:var(--color-data-info-surface); color:var(--color-data-info);"));

assert.ok(updatePromptStyles.includes(".pwa-update-prompt__error { margin: 0; color: var(--color-status-danger);"));




// Stocktake workspace and confirmation surfaces use semantic content, Brand and danger roles.
assert.ok(stocktakeStyles.includes("var(--color-surface-panel)"));
assert.ok(stocktakeStyles.includes("var(--color-text-primary)"));
assert.ok(stocktakeStyles.includes("var(--color-brand-primary)"));
assert.ok(stocktakeStyles.includes("var(--color-status-danger-surface)"));
assert.ok(stocktakeStyles.includes("var(--color-status-danger)"));
assert.ok(stocktakeStyles.includes("var(--color-surface-spotlight)"));
assert.ok(stocktakeStyles.includes("var(--color-overlay-backdrop)"));
assert.ok(stocktakeStyles.includes("var(--focus-outline-shadow)"));

 
// Stocktake Import uses semantic surface, metric, status and output-preview roles.
assert.ok(stocktakeImportStyles.includes("var(--color-overlay-backdrop)"));
assert.ok(stocktakeImportStyles.includes("var(--color-surface-raised)"));
assert.ok(stocktakeImportStyles.includes("var(--color-text-primary)"));
assert.ok(stocktakeImportStyles.includes("var(--color-data-info)"));
assert.ok(stocktakeImportStyles.includes("var(--color-data-positive)"));
assert.ok(stocktakeImportStyles.includes("var(--color-data-caution)"));
assert.ok(stocktakeImportStyles.includes("var(--color-status-warning-surface)"));
assert.ok(stocktakeImportStyles.includes("var(--color-status-danger-surface)"));
assert.ok(stocktakeImportStyles.includes("var(--color-data-comparison-surface)"));
assert.ok(stocktakeImportStyles.includes("var(--color-surface-spotlight)"));
assert.ok(stocktakeImportStyles.includes("var(--color-on-surface-spotlight)"));
assert.ok(stocktakeImportStyles.includes("var(--focus-outline-shadow)"));


// Stocktake Import metric values intentionally use five distinct semantic accents.
assert.ok(stocktakeImportStyles.includes("border-left:3px solid var(--color-data-caution)"));
assert.ok(stocktakeImportStyles.includes("border-left:3px solid var(--color-data-comparison)"));




// DS-03E feature color migration: account management, adaptive notices,
// Typography Specimen and the remaining Home Scanner inverse foregrounds.
assert.ok(accountManagementStyles.includes("background: var(--color-status-danger-surface); color: var(--color-status-danger);"));
assert.ok(accountManagementStyles.includes("background: var(--color-status-success-surface); color: var(--color-status-success);"));
assert.ok(accountManagementStyles.includes("background: var(--color-surface-panel);"));
assert.ok(accountManagementStyles.includes("background: var(--color-surface-input);"));
assert.ok(accountManagementStyles.includes("var(--color-text-secondary)"));
assert.ok(accountManagementStyles.includes("var(--color-border-subtle)"));
assert.doesNotMatch(accountManagementStyles, /--color-feedback-|#fff1f0|#eef8f0|--surface-subtle|--border-subtle|--text-strong|var\(--color-surface\)/,
  "Account Management must not retain undefined or legacy semantic color aliases");

assert.ok(typographySpecimenStyles.includes("var(--color-surface-canvas)"));
assert.ok(typographySpecimenStyles.includes("var(--color-surface-spotlight)"));
assert.ok(typographySpecimenStyles.includes("var(--color-on-surface-spotlight)"));
assert.ok(typographySpecimenStyles.includes("var(--color-status-success-surface)"));
assert.ok(typographySpecimenStyles.includes("var(--color-data-negative)"));
assert.doesNotMatch(typographySpecimenStyles, /#[0-9a-f]{3,8}\b|rgba?\(/i,
  "Typography Specimen must demonstrate the canonical semantic palette, not a parallel local palette");

assert.ok(adaptiveStyles.includes("border-color: var(--color-status-warning-border);"));
assert.ok(adaptiveStyles.includes("background: var(--color-status-warning-surface);"));
assert.ok(adaptiveStyles.includes("border-color: var(--color-status-danger-border);"));
assert.ok(adaptiveStyles.includes("background: var(--color-status-danger-surface);"));
assert.ok(adaptiveStyles.includes("color: var(--color-status-warning-text);"), "Active notification warning states must retain readable semantic foreground");
assert.ok(adaptiveStyles.includes("color: var(--color-status-danger);"), "Active notification unavailable states must retain readable semantic foreground");
assert.doesNotMatch(adaptiveStyles, /linear-gradient\(145deg,rgba\(255,241,224|linear-gradient\(145deg,rgba\(255,235,237/);

assert.ok(homeScannerPresentationStyles.includes("color: var(--color-on-surface-spotlight);"));
assert.ok(homeScannerPresentationStyles.includes("color-mix(in srgb, var(--color-on-surface-spotlight) 25%, transparent)"));
assert.ok(homeScannerPresentationStyles.includes("color-mix(in srgb, var(--color-on-surface-spotlight) 12%, transparent)"));
assert.ok(homeScannerPresentationStyles.includes("radial-gradient(ellipse at 50% 42%, #403039"),
  "The inverse optical viewfinder gradient remains feature-owned and intentionally local");

console.log("Design foundation contract passed: semantic tokens, Light/Dark/Hybrid foreground-surface pairs, Brand, status, data, category, shared surfaces and accessibility contracts.");

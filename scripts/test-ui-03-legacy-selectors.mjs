import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const retiredClasses = [
  "sidebar",
  "hero-card",
  "metrics-grid",
  "module-card",
  "module-grid",
  "login-screen",
  "login-showcase",
  "activity-row",
  "attention-item",
  "home-spotlight",
  "metric-card", "metric-top", "metric-label", "metric-icon", "metric-value", "metric-unit", "metric-foot", "metric-note", "metric-trend",
  "module-toolbar", "module-title-row", "module-card-bottom",
  "activity-icon", "activity-copy", "activity-status", "activity-empty", "activity-empty-icon",
  "app-library-pages", "app-library-page-controls", "app-library-page-count", "app-library-page-dots", "app-library-page-arrows",
  "app-library-track", "app-library-card", "app-library-count", "app-library-description", "app-library-card-title", "app-library-card-footer", "app-library-card-top",
];

const retiredClassPrefixes = ["spotlight-", "hero-", "welcome-", "app-library-page-", "app-library-card-"];
const retiredKeyframes = ["spotlight-pulse", "spotlight-orbit", "spotlight-float", "spotlight-notification-in", "welcome-mark-drift", "app-library-card-in"];

const sourceExtensions = new Set([".ts", ".tsx", ".js", ".jsx", ".html"]);
const sourceFiles = [];

function collectFiles(directory, extensions, output) {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      collectFiles(path, extensions, output);
    } else if (extensions.has(extname(path))) {
      output.push(path);
    }
  }
}

collectFiles("src", sourceExtensions, sourceFiles);

const homeScreen = readFileSync("src/features/home/HomeScreen.tsx", "utf8");
const homeRedesign = readFileSync("src/styles/home-redesign.css", "utf8");
const homeEngine = readFileSync("src/styles/home-engine.css", "utf8");
const homeSpotlightHook = "src/features/home/hooks/useHomeSpotlightViewport.ts";
assert.equal(existsSync(homeSpotlightHook), false, "The orphaned Spotlight viewport hook must remain retired");
assert.equal(homeScreen.includes("useHomeSpotlightViewport"), false, "Home must not import the retired Spotlight viewport hook");
assert.equal(
  homeScreen.includes("home-architecture.css"),
  false,
  "HomeScreen must not import the retired architecture stylesheet",
);
assert.equal(
  existsSync("src/styles/home-architecture.css"),
  false,
  "The consolidated Home architecture stylesheet must remain retired",
);
assert.match(
  homeEngine,
  /\.app-shell \.library-engine \{/,
  "The replacement Home layout must own the module-library grid",
);
assert.match(
  homeRedesign,
  /\.app-shell \.module-availability/,
  "A unique architecture-owned selector must remain after consolidation",
);
assert.match(
  homeEngine,
  /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.library-engine__app[\s\S]*?\.library-engine__categories button \{ transition: none; \}/,
  "The replacement Home app launcher and category controls must share reduced-motion treatment",
);

for (const className of retiredClasses) {
  const token = new RegExp(
    `(^|[^A-Za-z0-9_-])${className}(?=$|[^A-Za-z0-9_-])`,
  );
  const sourceConsumers = sourceFiles.filter((path) => token.test(readFileSync(path, "utf8")));
  assert.deepEqual(
    sourceConsumers,
    [],
    `Retired class "${className}" has a source consumer: ${sourceConsumers.join(", ")}`,
  );
}

for (const prefix of retiredClassPrefixes) {
  const token = new RegExp(`(^|[^A-Za-z0-9_-])${prefix}[A-Za-z0-9_-]+(?=$|[^A-Za-z0-9_-])`);
  const sourceConsumers = sourceFiles.filter((path) => token.test(readFileSync(path, "utf8")));
  assert.deepEqual(sourceConsumers, [], `Retired class prefix "${prefix}" has a source consumer: ${sourceConsumers.join(", ")}`);
}

const cssFiles = [];
collectFiles("src", new Set([".css"]), cssFiles);

for (const path of cssFiles) {
  const css = readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const className of retiredClasses) {
    const selectorToken = new RegExp(`\\.${className}(?![A-Za-z0-9_-])`);
    assert.equal(
      selectorToken.test(css),
      false,
      `Retired selector ".${className}" remains in ${path}`,
    );
  }
}

for (const path of cssFiles) {
  const css = readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const prefix of retiredClassPrefixes) {
    const selectorToken = new RegExp("\\." + prefix + "[A-Za-z0-9_-]+(?![A-Za-z0-9_-])");
    assert.equal(selectorToken.test(css), false, "Retired selector prefix ." + prefix + " remains in " + path);
  }
  for (const keyframe of retiredKeyframes) {
    assert.equal(css.includes("@keyframes " + keyframe), false, "Retired keyframe " + keyframe + " remains in " + path);
    const animationReference = new RegExp("\\banimation(?:-name)?\\s*:[^;{}]*\\b" + keyframe + "\\b");
    assert.equal(animationReference.test(css), false, "Retired keyframe " + keyframe + " is still referenced in " + path);
  }
}

console.log(
  `PS-08D legacy selector retirement passed: ${retiredClasses.length} classes have no source consumers or CSS selectors.`,
);

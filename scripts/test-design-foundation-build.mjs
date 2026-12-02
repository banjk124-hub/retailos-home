import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";
const releaseManifest = JSON.parse(readFileSync(join(dist, "release-manifest.json"), "utf8"));
const serviceWorker = readFileSync(join(dist, "sw.js"), "utf8");
const resources = releaseManifest.resources ?? [];
const fonts = resources.filter((resource) => resource.path.toLowerCase().endsWith(".woff2"));
const expectedWeights = [400, 500, 600, 700, 800, 900];
const expectedSubsets = ["latin", "vietnamese"];

assert.equal(fonts.length, expectedWeights.length * expectedSubsets.length,
  "The PWA build must emit exactly the selected Latin and Vietnamese WOFF2 subset files");

for (const subset of expectedSubsets) {
  for (const weight of expectedWeights) {
    assert.ok(
      fonts.some((font) => {
        const path = font.path.toLowerCase();
        return path.includes(subset) && path.includes(String(weight));
      }),
      "Missing emitted WOFF2 asset for " + subset + " weight " + weight
    );
  }
}

assert.ok(
  resources.some((resource) => resource.path === "licenses/BeVietnamPro-OFL.txt"),
  "The deployed release manifest must include the Be Vietnam Pro OFL notice"
);

for (const font of fonts) {
  assert.ok(serviceWorker.includes(JSON.stringify(font.path)),
    "Service Worker asset manifest must stage/cache " + font.path);
}

const cssFiles = readdirSync(join(dist, "assets")).filter((file) => file.endsWith(".css"));
const css = cssFiles.map((file) => readFileSync(join(dist, "assets", file), "utf8")).join("\n");
assert.match(css, /font-display:\\s*swap/, "Self-hosted font faces must use swap loading");
assert.match(css, /Be Vietnam Pro/, "Production CSS must declare the Be Vietnam Pro family");

const totalBytes = fonts.reduce((sum, font) => sum + (font.size ?? 0), 0);
console.log("DS-01 PWA font contract passed: " + fonts.length + " WOFF2 assets, " + totalBytes + " bytes, both subsets and six weights; license and Service Worker asset manifest verified.");

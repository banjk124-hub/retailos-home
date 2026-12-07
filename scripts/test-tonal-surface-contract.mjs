import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const surface = readFileSync("src/shared/components/surface/surface.css", "utf8");

const base = surface.match(/\.surface \{([\s\S]*?)\n\}/)?.[1] ?? "";
assert.ok(base, "The shared Surface base rule must exist");
assert.match(base, /border:\s*0;/, "Base surfaces must not require a border");
assert.match(base, /box-shadow:\s*none;/, "Base surfaces must not require elevation");
assert.match(base, /background:\s*var\(--color-surface-panel/, "Base surfaces must use the semantic panel role");
assert.doesNotMatch(base, /border:\s*1px|box-shadow:\s*var\(--elevation/, "Border and elevation must be opt-in treatments");

assert.match(surface, /\.surface--control \{[\s\S]*?border:\s*1px solid var\(--color-border-subtle/, "Controls retain an explicit boundary where affordance requires it");
assert.match(surface, /\.surface--raised \{[\s\S]*?box-shadow:\s*var\(--elevation-1/, "Raised surfaces use restrained elevation");
assert.match(surface, /\.surface--floating \{[\s\S]*?box-shadow:\s*var\(--elevation-3/, "Floating surfaces reserve stronger elevation for overlays");
assert.match(surface, /\.surface--interactive:hover[\s\S]*?background:\s*color-mix/, "Interactive surfaces communicate hover through tonal change");
assert.doesNotMatch(surface, /\.surface--interactive:hover[\s\S]*?border-color:/, "Hover must not depend on an outline color change");
assert.match(surface, /\.surface--interactive:focus-within[\s\S]*?outline:\s*var\(--focus-outline/, "Keyboard focus remains visibly indicated");
assert.match(surface, /prefers-reduced-motion:\s*reduce[\s\S]*?\.surface \{ transition:\s*none;/, "Reduced-motion preference is respected");

console.log("Tonal Surface contract passed.");

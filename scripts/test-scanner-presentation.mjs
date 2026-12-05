import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

const sessionSource = await read('../src/platform/scanner/universalScannerSession.ts');
assert.doesNotMatch(sessionSource, /videoPresentationLayout|waitForVideoPresentationLayout/,
  'platform session must not import or invoke a DOM presentation-layout gate');
assert.doesNotMatch(sessionSource, /getBoundingClientRect|parentElement|clientWidth|clientHeight|offsetWidth|offsetHeight/,
  'platform session must not inspect module DOM geometry');

const attachAt = sessionSource.indexOf('this.video.srcObject = stream');
const playAt = sessionSource.indexOf('await this.video.play()', attachAt);
const frameReadyAt = sessionSource.indexOf('await waitForVideoFrameReady(this.video)', playAt);
const previewReadyAt = sessionSource.indexOf('this.options.onPreviewReady?.()', frameReadyAt);
const decoderAt = sessionSource.indexOf('await this.createDecoder(generation)', previewReadyAt);
const decoderMethodAt = sessionSource.indexOf('private async createDecoder(generation');
const factoryCreateAt = sessionSource.indexOf('await this.decoderFactory.create()', decoderMethodAt);
const decoderFactorySource = await read('../src/platform/scanner/decoders/decoderFactory.ts');
assert.ok(attachAt >= 0 && playAt > attachAt && frameReadyAt > playAt
  && previewReadyAt > frameReadyAt && decoderAt > previewReadyAt
  && decoderMethodAt > decoderAt && factoryCreateAt > decoderMethodAt,
'startup must attach/play the stream, publish a usable preview, then create and initialize the decoder through its factory');
assert.match(decoderFactorySource, /await import\('\.\/zxingWasmDecoder'\)/,
  'the production factory must preserve deferred loading of the ZXing-C++ WASM decoder chunk');
assert.match(decoderFactorySource, /new ZXingWasmDecoderAdapter\(\)/,
  'the deferred production decoder chunk must instantiate the WASM adapter');
assert.doesNotMatch(decoderFactorySource, /zxingDecoder|ZXingDecoderAdapter/,
  'the production factory must not retain a legacy JS selection path');
assert.doesNotMatch(sessionSource, /zxingDecoder/,
  'the platform session must not depend on the concrete decoder implementation');

assert.match(sessionSource, /video\.readyState >= HTMLMediaElement\.HAVE_CURRENT_DATA/,
  'technical frame readiness must continue requiring decoded media data');
assert.match(sessionSource, /video\.videoWidth > 0\s*&&\s*video\.videoHeight > 0/,
  'technical frame readiness must continue requiring intrinsic decoded frame dimensions');

// The feature modules retain their own DOM and preview-reveal contracts.
const homeSource = await read('../src/features/scanner/components/BarcodeScanner.tsx');
assert.match(homeSource, /barcode-scanner-view \$\{scanner\.isPreviewReady \? 'has-preview'/,
  'Home must retain its own preview-ready class');
assert.match(homeSource, /<video key=\{scanner\.videoSurfaceKey\} ref=\{scanner\.videoRef\}/,
  'Home must retain its feature-owned video element');

const stocktakeSource = await read('../src/features/stocktake/components/StocktakeScanner.tsx');
assert.match(stocktakeSource, /stocktake-scanner-preview \$\{scanner\.isPreviewReady \? 'has-preview'/,
  'Stocktake must retain its own preview-ready class');
assert.match(stocktakeSource, /<video key=\{scanner\.videoSurfaceKey\} ref=\{scanner\.videoRef\}/,
  'Stocktake must retain its feature-owned video element');

const homePresentationCss = await read('../src/features/scanner/barcode-scanner-presentation.css');
const stocktakePresentationCss = await read('../src/features/stocktake/components/stocktake-scanner-presentation.css');
const sharedControlsCss = await read('../src/features/scanner/scanner-shared-controls.css');
assert.match(homePresentationCss, /\.barcode-scanner\.scanner-home-transition \.barcode-scanner-view:not\(\.has-preview\) video \{ visibility: hidden; \}/,
  'Home must continue hiding the native video until its module receives preview readiness');
assert.match(homePresentationCss, /\.barcode-scanner\.scanner-home-transition \.barcode-scanner-view\.has-preview video \{ visibility: visible; \}/,
  'Home must reveal the native video through its own presentation CSS');
assert.match(stocktakePresentationCss, /\.stocktake-scanner-preview:not\(\.has-preview\) video \{ visibility: hidden; \}/,
  'Stocktake must continue hiding the native video until its module receives preview readiness');
assert.match(stocktakePresentationCss, /\.stocktake-scanner-preview\.has-preview video \{ visibility: visible; \}/,
  'Stocktake must reveal the native video through its own presentation CSS');


assert.match(homeSource, /barcode-scanner-presentation\.css/);
assert.match(homeSource, /scanner-shared-controls\.css/);
assert.doesNotMatch(homeSource, /scanner-transition\.css|stocktake-scanner-presentation\.css/);
assert.match(stocktakeSource, /stocktake-scanner-presentation\.css/);
assert.match(stocktakeSource, /scanner-shared-controls\.css/);
assert.doesNotMatch(stocktakeSource, /scanner-transition\.css|barcode-scanner-presentation\.css/);
assert.doesNotMatch(homePresentationCss, /stocktake-scanner-/,
  'Home presentation stylesheet must not own Stocktake selectors');
assert.doesNotMatch(stocktakePresentationCss, /barcode-scanner\./,
  'Stocktake presentation stylesheet must not own Home scanner selectors');
assert.match(sharedControlsCss, /\.scanner-torch-toggle/,
  'both scanner experiences share only the torch-control presentation');
assert.doesNotMatch(sharedControlsCss, /\.barcode-scanner|\.stocktake-scanner/,
  'shared controls must not absorb either feature surface');

console.log('Scanner presentation ownership tests passed.');


// Scanner colors use semantic foreground/status/surface pairs while preserving
// the intentionally inverse optical viewfinder and its local reticle/material effects.
assert.ok(homePresentationCss.includes('var(--color-on-surface-spotlight)'));
assert.ok(homePresentationCss.includes('var(--color-on-surface-spotlight-secondary)'));
assert.ok(homePresentationCss.includes('var(--color-status-danger-on-inverse)'));
assert.ok(homePresentationCss.includes('var(--color-status-danger-surface-inverse)'));
assert.ok(homePresentationCss.includes('radial-gradient(ellipse at 50% 42%'));
assert.ok(stocktakePresentationCss.includes('var(--color-surface-panel)'));
assert.ok(stocktakePresentationCss.includes('var(--color-text-primary)'));
assert.ok(stocktakePresentationCss.includes('var(--color-text-secondary)'));
assert.ok(stocktakePresentationCss.includes('var(--color-on-surface-spotlight)'));
assert.ok(stocktakePresentationCss.includes('var(--color-status-danger-on-inverse)'));
assert.ok(stocktakePresentationCss.includes('radial-gradient(ellipse at 50% 42%'));
assert.ok(stocktakePresentationCss.includes('stocktake-scanner-reticle'));
assert.ok(sharedControlsCss.includes('var(--color-border-inverse)'));
assert.ok(sharedControlsCss.includes('var(--color-on-surface-spotlight)'));
assert.ok(sharedControlsCss.includes('var(--color-surface-raised)'));
assert.ok(sharedControlsCss.includes('var(--color-text-primary)'));

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST_NATIVE_CSS_PATH = path.join(ROOT_DIR, 'prism-dlc', 'borealis-styles-host-native.css');

const readHostNativeCss = () => fs.readFileSync(HOST_NATIVE_CSS_PATH, 'utf8');

test('#25: browser-hole passthrough keeps floating overlays opaque while preserving container holes', () => {
  const css = readHostNativeCss();
  const sharedHoleLine = css
    .split('\n')
    .find((line) => line.startsWith('&>body:is([data-has-drawer-browser-hole="true"],[data-has-browser-hole="true"]){'));
  assert.ok(sharedHoleLine, 'missing shared browser-hole passthrough rule');

  // Layout containers on the browser-hole path must stay transparent and disable spb transitions
  for (const required of [
    '[data-main-content-body]',
    '[data-side-panel-body]',
    '.browser-hole-ancestor',
    '{background:0 0!important}',
    '[data-bh-spb]{transition:none!important}',
  ]) {
    assert.ok(
      sharedHoleLine.includes(required),
      `shared browser-hole rule must keep ${required}`,
    );
  }

  // Floating popovers, selection pills, overview panels, and desktop drawers must NOT be stripped transparent
  for (const forbidden of [
    '.agy-overlay',
    '.surface-glass',
    '[data-ag-cs-overview-shell="1"]',
    '.animate-overview-panel',
    '.aux-drawer-popup',
    '.aux-drawer-backdrop',
  ]) {
    assert.equal(
      sharedHoleLine.includes(forbidden),
      false,
      `shared browser-hole rule must not force ${forbidden} transparent`,
    );
  }

  // Drawer-hosted browser holes still keep drawer container/backdrop passthrough
  assert.ok(
    css.includes('&>body[data-has-drawer-browser-hole="true"]{.aux-drawer-popup,.aux-drawer-backdrop{background:0 0!important}}'),
    'drawer browser-hole mode must retain transparent passthrough for .aux-drawer-popup and .aux-drawer-backdrop',
  );

  // Floating overlay base and popup rules still provide opaque ceramic backgrounds
  assert.ok(
    css.includes('.agy-overlay,.surface-glass,'),
    'base host-native rule must still style .agy-overlay and .surface-glass',
  );
  assert.ok(
    css.includes(':is(.agy-overlay,.surface-glass):not([data-testid="model-selector-panel"],[data-ag-ext-plugin="1"])'),
    'popup host-native rule must still apply ceramic background to .agy-overlay and .surface-glass',
  );
});

test('#25: borealis-styles-host-native.css satisfies Borealis size, ASCII, :has(), and brace gates', () => {
  const buf = fs.readFileSync(HOST_NATIVE_CSS_PATH);
  assert.ok(buf.length <= 40960, `borealis-styles-host-native.css exceeds 40,960 B (${buf.length} B)`);
  assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, 'UTF-8 BOM forbidden');

  const css = buf.toString('utf8');
  assert.equal(/\r\n/.test(css), false, 'CRLF forbidden');
  assert.equal(/[^\x00-\x7f]/.test(css), false, 'CSS must remain 100% pure ASCII');
  assert.equal(/:has\s*\(/.test(css), false, 'CSS must contain 0 :has() selectors');

  let curly = 0;
  let paren = 0;
  let bracket = 0;
  for (const ch of css) {
    if (ch === '{') curly += 1;
    else if (ch === '}') curly -= 1;
    else if (ch === '(') paren += 1;
    else if (ch === ')') paren -= 1;
    else if (ch === '[') bracket += 1;
    else if (ch === ']') bracket -= 1;
    assert.ok(curly >= 0 && paren >= 0 && bracket >= 0, 'unbalanced closing delimiter in CSS');
  }
  assert.equal(curly, 0, 'unbalanced curly braces in CSS');
  assert.equal(paren, 0, 'unbalanced parentheses in CSS');
  assert.equal(bracket, 0, 'unbalanced square brackets in CSS');
});

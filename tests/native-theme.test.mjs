import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_TOP_KEYS = new Set(['id', 'label', 'mode', 'seeds', 'syntax', 'wallpapers']);
const CORE_SEED_KEYS = ['background', 'foreground', 'primary', 'primaryForeground', 'codeForeground'];
const EXTRA_SEED_KEYS = [
  'sidebar', 'card', 'homeGlow', 'border', 'cardBorder', 'link',
  'success', 'warning', 'error', 'sidebarStrong', 'cardStrong', 'borderStrong', 'cardBorderStrong',
];
const SYNTAX_KEYS = [
  'comment', 'punctuation', 'property', 'deleted', 'inserted', 'tag',
  'constant', 'number', 'string', 'attrName', 'builtin', 'operator',
  'variable', 'attrValue', 'keyword', 'function', 'className', 'regex',
];
const RESERVED_BOTH = new Set(['Default', 'Catppuccin', 'Everforest', 'Gruvbox Material']);
const RESERVED_LIGHT = new Set(['Default Light', 'Legacy Light', 'One Light', 'Solarized Light']);
const RESERVED_DARK = new Set(['Default Dark', 'Legacy Dark', 'Dracula', 'Monokai', 'Nord', 'One Dark Pro', 'Solarized Dark', 'Tokyo Night', 'Vesper']);
const OPAQUE_HEX6_RE = /^#[0-9a-f]{6}$/i;
const HEX6_OR_8_RE = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;

function parseHexRgb(hex) {
  const s = String(hex).slice(1);
  return [
    parseInt(s.slice(0, 2), 16) / 255,
    parseInt(s.slice(2, 4), 16) / 255,
    parseInt(s.slice(4, 6), 16) / 255,
  ];
}

function relLuminance(hex) {
  const lin = parseHexRgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relLuminance(fgHex);
  const l2 = relLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function assertCleanUtf8Lf(buf, label) {
  assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${label}: BOM forbidden`);
  const txt = buf.toString('utf8');
  assert.equal(/\r\n/.test(txt), false, `${label}: CRLF forbidden`);
  return txt;
}

test('native themes match official Antigravity /theme schema and pass WCAG AA contrast', () => {
  const specs = [
    { file: 'themes/borealis-dark.json', id: 'borealis-dark', mode: 'dark', reserved: RESERVED_DARK },
    { file: 'themes/borealis-light.json', id: 'borealis-light', mode: 'light', reserved: RESERVED_LIGHT },
  ];
  for (const sp of specs) {
    const fp = path.join(ROOT_DIR, sp.file);
    assert.ok(fs.existsSync(fp), `missing ${sp.file}`);
    const buf = fs.readFileSync(fp);
    assert.ok(buf.length <= 64 * 1024, `${sp.file} exceeds 64 KiB`);
    const txt = assertCleanUtf8Lf(buf, sp.file);
    const data = JSON.parse(txt);

    for (const k of Object.keys(data)) {
      assert.ok(ALLOWED_TOP_KEYS.has(k), `${sp.file}: unexpected top-level key ${k}`);
    }
    assert.equal(data.id, sp.id);
    assert.equal(data.label, 'Borealis');
    assert.equal(data.mode, sp.mode);
    assert.equal(RESERVED_BOTH.has(data.label) || sp.reserved.has(data.label), false, `${sp.file}: reserved label`);

    for (const k of CORE_SEED_KEYS) {
      assert.match(String(data.seeds[k] || ''), OPAQUE_HEX6_RE, `${sp.file}: core seed ${k} must be opaque #rrggbb`);
    }
    for (const k of Object.keys(data.seeds)) {
      assert.ok(CORE_SEED_KEYS.includes(k) || EXTRA_SEED_KEYS.includes(k), `${sp.file}: unknown seed ${k}`);
      assert.match(String(data.seeds[k] || ''), HEX6_OR_8_RE, `${sp.file}: invalid seed color ${k}`);
    }
    for (const k of EXTRA_SEED_KEYS) {
      assert.ok(Object.hasOwn(data.seeds, k), `${sp.file}: missing extra seed ${k}`);
    }
    assert.deepEqual(Object.keys(data.syntax).sort(), [...SYNTAX_KEYS].sort(), `${sp.file}: syntax keys mismatch`);
    for (const k of SYNTAX_KEYS) {
      assert.match(String(data.syntax[k] || ''), OPAQUE_HEX6_RE, `${sp.file}: invalid syntax color ${k}`);
    }

    // Mathematical WCAG AA contrast assertions
    const { background, card, foreground, primary, primaryForeground, codeForeground, link, success, warning, error } = data.seeds;
    assert.ok(contrastRatio(foreground, background) >= 4.5, `${sp.file}: fg/bg < 4.5`);
    assert.ok(contrastRatio(foreground, card) >= 4.5, `${sp.file}: fg/card < 4.5`);
    assert.ok(contrastRatio(primaryForeground, primary) >= 4.5, `${sp.file}: primaryFg/primary < 4.5`);
    for (const [name, hex] of [
      ['codeForeground', codeForeground],
      ['link', link],
      ['success', success],
      ['warning', warning],
      ['error', error],
      ['syntax.comment', data.syntax.comment],
    ]) {
      assert.ok(contrastRatio(hex, background) >= 3.0, `${sp.file}: ${name}/bg < 3.0`);
      assert.ok(contrastRatio(hex, card) >= 3.0, `${sp.file}: ${name}/card < 3.0`);
    }
  }
});

test('native-theme SVG wallpapers are safe, compact (<15 KB total), and honor reduced motion', () => {
  const refs = new Set();
  for (const name of ['borealis-dark.json', 'borealis-light.json']) {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'themes', name), 'utf8'));
    for (const [surface, spec] of Object.entries(data.wallpapers || {})) {
      assert.ok(['home', 'chat', 'chatColumn'].includes(surface), `unexpected wallpaper surface ${surface}`);
      assert.ok(spec.src.startsWith('assets/native-theme/'), `unexpected src ${spec.src}`);
      assert.ok(spec.rendering === 'auto' || spec.rendering === 'pixelated');
      assert.ok(typeof spec.opacity === 'number' && spec.opacity > 0 && spec.opacity <= 1);
      refs.add(spec.src);
    }
  }
  assert.equal(refs.size, 4, 'expected 4 distinct SVG wallpapers');

  let totalBytes = 0;
  for (const rel of refs) {
    const fp = path.join(ROOT_DIR, ...rel.split('/'));
    assert.ok(fs.existsSync(fp), `missing wallpaper ${rel}`);
    const buf = fs.readFileSync(fp);
    totalBytes += buf.length;
    const svg = assertCleanUtf8Lf(buf, rel);
    assert.match(svg, /^<svg\s+[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${rel}: root svg xmlns missing`);
    const bodyWithoutXmlns = svg.replace(/\bxmlns(?::[a-z0-9_-]+)?="http:\/\/www\.w3\.org\/[^"]*"/gi, '');
    assert.equal(/<!DOCTYPE/i.test(svg), false, `${rel}: DTD forbidden`);
    assert.equal(/<script\b/i.test(svg), false, `${rel}: script forbidden`);
    assert.equal(/\bon[a-z]+\s*=/i.test(svg), false, `${rel}: inline handler forbidden`);
    assert.equal(/https?:\/\/|@import|(?:xlink:)?href\s*=\s*"(?:https?:|data:|\/\/)|url\(\s*['"]?(?:https?:|data:|\/\/)/i.test(bodyWithoutXmlns), false, `${rel}: external ref forbidden`);
    assert.equal(/prefers-reduced-motion\s*:\s*reduce/i.test(svg), true, `${rel}: missing prefers-reduced-motion`);
    assert.match(svg, /<\/svg>\s*$/, `${rel}: unclosed svg root`);
  }
  assert.ok(totalBytes < 15 * 1024, `total SVG size ${totalBytes} B must be < 15,360 B`);
});

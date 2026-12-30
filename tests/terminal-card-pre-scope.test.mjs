import assert from 'node:assert/strict';
import test from 'node:test';
import { candidate } from '../build/candidate.mjs';

const { files, plan } = candidate();

function assertCssHygiene(name, buf) {
  assert.ok(Buffer.isBuffer(buf), `${name} must be emitted as Buffer`);
  assert.ok(buf.length <= 40960, `${name} must stay <= 40,960 B (got ${buf.length} B)`);
  assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${name} must not have UTF-8 BOM`);
  const text = buf.toString('utf8');
  assert.equal(/\r/.test(text), false, `${name} must use LF line endings only`);
  assert.equal(/[^\x00-\x7f]/.test(text), false, `${name} must be 100% pure ASCII`);
  assert.equal(/:has\s*\(/.test(text), false, `${name} must contain 0 :has( selectors`);
  let depth = 0;
  for (const ch of text) {
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    assert.ok(depth >= 0, `${name} has stray closing brace`);
  }
  assert.equal(depth, 0, `${name} must have balanced braces`);
  return text;
}

function extractLineContaining(text, needle) {
  const line = text.split('\n').find((entry) => entry.includes(needle));
  assert.ok(line, `expected line containing ${needle}`);
  return line;
}

test('Issue #34: workspace pre > div code-block chrome is scoped to markdown code surfaces and excludes terminal-card output', () => {
  const wsTail = assertCssHygiene(
    'borealis-styles-workspace-continued.css',
    files.get('borealis-styles-workspace-continued.css'),
  );
  const preLine = extractLineContaining(wsTail, 'pre{background:0 0!important;margin:8px 0;');

  // Markdown code-block wrapper selector must require code-surface/border/bg-muted classes, never bare &>div.
  assert.match(
    preLine,
    /&>div:is\(\.md-code-surface,\.border,\.bg-muted\)\{background:var\(--4\)!important;border-radius:14px!important;overflow:hidden;/,
    'pre child wrapper background/radius/overflow must be scoped to markdown code surfaces',
  );
  assert.equal(
    /&,?&>div\{background:var\(--4\)/.test(preLine),
    false,
    'must not apply markdown code-block surface to bare pre > div',
  );
  assert.equal(
    preLine.includes('&>div>div:first-child:not(.ag-code-body)'),
    false,
    'must not apply code-block header bar to bare pre > div > div:first-child (e.g. terminal numLinesAbove)',
  );

  // Markdown code-block sticky header, copy button states, and fold controls stay preserved inside the scoped block.
  assert.ok(preLine.includes('&>[data-ag-cs-code-sticky="1"],&>div:first-child:not(.ag-code-body){'));
  assert.ok(preLine.includes('&[data-copied="true"],&.ag-br-copied{background:var(--v)!important;color:var(--x)!important}'));
  assert.ok(preLine.includes('button[data-ag-cs-code-fold-btn="1"]{height:26px;padding:0 12px!important;background:var(--b)!important;'));

  // Terminal-card <pre> resets background/radius/margin/overflow for both Prism+Borealis and standalone Borealis.
  const termPreLine = extractLineContaining(wsTail, '.group\\/terminal-card>pre{');
  assert.equal(
    termPreLine.trim(),
    '.group\\/terminal-card>pre{background:0 0!important;border-radius:0!important;margin:0!important;overflow:auto!important}',
  );
});

test('Issue #34: bleed-contain nested pre rule keeps generic stagger while zeroing right margin on terminal-card output', () => {
  const addons = assertCssHygiene(
    'borealis-styles-prism-addons.css',
    files.get('borealis-styles-prism-addons.css'),
  );
  const bleedLine = extractLineContaining(addons, '[data-bh-vp] .bleed-contain{');

  assert.ok(
    bleedLine.includes('.overflow-y-auto,pre{margin-right:12px!important;overscroll-behavior-y:auto}'),
    'generic nested .overflow-y-auto/pre stagger must remain unchanged',
  );
  assert.ok(
    bleedLine.includes('.group\\/terminal-card>pre{margin-right:0!important}'),
    'terminal-card output <pre> inside .bleed-contain .overflow-y-auto must zero margin-right',
  );
  assert.deepEqual(plan.blockers, [], 'candidate build must have 0 budget/hygiene blockers');
});

// Conservative line folding for authored controllers only. Never rewrite template,
// regex or comment lines. Preserve numbers, operator boundaries and ASI-sensitive
// newlines. Multi-line literals are outside this source format.
export function compact(source) {
  const lines = [];
  for (const original of source.split('\n')) {
    const line = original.trimStart();
    if (line.endsWith('\\') || (line.replaceAll("'`'", '').split('`').length % 2 === 0)) {
      throw new Error('Use single-line literals or keep this file outside the compact pass');
    }
    if (!line) continue;
    if (line.includes('/') || line.includes('`')) {
      lines.push(line + '\n');
      continue;
    }
    const body = line.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"| +/g,
      (token, index) => {
        if (token[0] !== ' ') return token;
        const prev = line[index - 1], next = line[index + token.length];
        if (!next) return '';
        if (/[^\x00-\x7f]/.test(prev + next)) return ' ';
        if (/[\w$]/.test(prev) && /[\w$]/.test(next)) return ' ';
        if (/[+\-!<>=&|*?%]/.test(prev) && /[+\-!<>=&|*?%]/.test(next)) return ' ';
        if (next === '.' && (prev === '?' || /\d/.test(prev))) return ' ';
        return '';
      });
    lines.push(body + (/[;{,]$/.test(body) ? '' : '\n'));
  }
  return lines.join('');
}

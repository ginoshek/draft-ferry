const refs = new Set(['$ref', '$recursiveRef', '$dynamicRef']);
export function external(v) {
  if (v === null || typeof v !== 'object') return false;
  return Object.entries(v).some(([key, x]) => {
    if (refs.has(key) && typeof x === 'string' && x && !x.startsWith('#')) return true;
    return external(x);
  });
}

function matches(op, n) {
  if (op === '=') return 7 === n;
  if (op === '<=') return 7 <= n;
  return 7 >= n;
}

export function draftSeven(rule) {
  if (rule == null) return true;
  let ok = false;
  for (const term of rule.split(',')) {
    const match = /^(<=|=)?([0-9]+)$/.exec(term.trim());
    if (!match) throw new TypeError('Unexpected compatibility rule');
    const n = Number(match[2]);
    ok = matches(match[1], n);
    if (7 <= n) break;
  }
  return ok;
}

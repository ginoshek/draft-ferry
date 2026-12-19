import {proposals} from './probes.mjs';
import {canonical} from './canonical.mjs';

export function followup(seed, variants, schema, firstIndex) {
  const first = variants[firstIndex];
  const seen = new Set([seed, ...variants.map(v => v.value)].map(canonical));
  const fresh = proposals(first.value, schema)
    .filter(v => !seen.has(canonical(v.value)))
    .slice(0, 6)
    .map(v => ({ value: v.value, label: 'then ' + v.label }));

  const other = variants.filter((v, i) => i !== firstIndex);

  return [...fresh, ...other].slice(0, 12);
}

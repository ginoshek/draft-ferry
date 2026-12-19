import { digest } from './files.mjs';
import { canonical } from './canonical.mjs';

export function opportunities(matrix) {
  const seen = new Set(matrix.cases.map(c => c.job.valueHash))
  const extra = []

  for (const c of matrix.cases) {
    for (const [i, v] of c.variants.entries()) {
      if (!v.value || typeof v.value !== 'object' || Object.keys(v.value).length === 0) {
        continue
      }

      const hash = digest(canonical(v.value))
      if (seen.has(hash)) {
        continue
      }

      seen.add(hash)
      const row = c.nearby[i]
      const changed = row.old !== c.row.old
      extra.push({ index: c.job.index, probe: i, valueHash: hash, changed })
    }
  }

  return extra.sort((a, b) => Number(b.changed) - Number(a.changed))
}

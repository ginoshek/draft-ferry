import { grade } from './coverage.mjs';

export function aggregate(task, entries) {
  const rows = entries.flatMap(entry => entry.rows);
  const reasons = new Set(task.verdict.reasons);
  for (const entry of entries) {
    for (const reason of entry.verdict.reasons) {
      reasons.add(reason);
    }
  }
  const verdict = grade(rows, [...reasons]);
  const planned = task.primary.length + task.extra.length;
  return {
    id: task.id,
    planned,
    completed: entries.length,
    omitted: task.omitted,
    verdict,
    preflight: task.verdict,
    screened: entries.length > 0 && entries.every(e => e.sound === true && e.choices.every(c => !c.fallback)),
    repairs: entries.map(e => e.patch).filter(a => a && !a.cached)
  };
}

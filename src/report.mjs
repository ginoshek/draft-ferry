import { grade } from './coverage.mjs';

// There is one repair idea per group. Any failed check matters, even on a cache hit.
function repairSummary(entries) {
  const checks = entries.map(e => e.patch).filter(Boolean);
  if (!checks.length) return [];
  const failures = ['invalid', 'unavailable', 'rejected', 'withheld'];
  const outcomes = new Set(checks.map(p => p.outcome));
  const allMatched = checks.every(p => p.outcome === 'matched');
  const problem = failures.find(state => outcomes.has(state));
  const outcome = allMatched ? 'matched' : (problem ?? 'invalid');
  return [{
    outcome,
    observations: checks.length,
    matches: checks.filter(p => p.outcome === 'matched').length
  }];
}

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
    repairs: repairSummary(entries)
  };
}

export function summarize(entries) {
  const schemas = new Set();
  const jobs = new Set();
  const decisions = { review: 0, sample: 0, hold: 0 };
  const blockers = new Map();
  let checks = 0, rescued = 0, drift = 0, contradictions = 0;
  let probes = 0, fallbacks = 0;
  for (const { key, id, verdict, rows, choices } of entries) {
    if (jobs.has(key)) throw new Error('Duplicate result');
    if (!Object.hasOwn(decisions, verdict.decision)) throw new Error('Invalid decision');
    jobs.add(key);
    schemas.add(id);
    checks += rows.length;
    rescued += verdict.calc.rescued;
    drift += verdict.calc.drift;
    contradictions += verdict.calc.contradictions;
    decisions[verdict.decision]++;
    probes += choices.length;
    fallbacks += choices.filter(c => c.fallback).length;
    for (const reason of verdict.reasons) {
      blockers.set(reason, (blockers.get(reason) ?? 0) + 1);
    }
  }
  return {
    schemas: schemas.size, jobs: jobs.size, checks, rescued, drift, contradictions,
    decisions, fallbacks, probes, blockers: [...blockers].sort((a,b) => b[1] - a[1])
  };
}

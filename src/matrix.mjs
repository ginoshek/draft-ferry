import { grade } from './coverage.mjs';
import { prepare } from './compare.mjs';
import { proposals } from './probes.mjs';

export function baseline(group) {
  const report = prepare(group.schema);
  const examples = new Map(group.examples.map(ex => [ex.index, ex]));
  const cases = group.rows.map(job => {
    const ex = examples.get(job.index);
    const row = report.evaluate(ex);
    const variants = proposals(ex.value, group.schema);
    const nearby = variants.map((v, i) => report.evaluate({ name: 'p' + i, value: v.value }));
    return { job, ex, row, variants, nearby };
  });
  const rows = cases.flatMap(c => [c.row, ...c.nearby]);
  const flags = [...report.risks];
  if (group.precisionRisk) flags.push('decimal precision');
  return { report, cases, rows, flags, verdict: grade(rows, flags) };
}

export function priority(g) {
  if (g.verdict.calc.drift) return 0;
  if (g.verdict.calc.contradictions) return 1;
  if (g.verdict.calc.candidateErrors) return 2;
  if (g.report.changes.length) return 3;
  if (g.flags.length) return 4;
  return 5;
}

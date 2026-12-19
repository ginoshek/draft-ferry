import { baseline, priority } from './matrix.mjs';
import { opportunities } from './deepen.mjs';
import { rank, planKey } from './filter.mjs';
import { digest, load, writeAtomic } from './files.mjs';
import { codeHash } from './revision.mjs';
import { assertIdentity } from './session.mjs';
import { join } from 'node:path';

function describe(group, ordinal, extend) {
  const matrix = baseline(group);
  const primary = group.rows.map(({index,valueHash}) => ({index,valueHash}));
  const extra = extend ? opportunities(matrix) : [];
  return {
    id: group.id, ordinal, priority: priority(matrix), count: primary.length,
    primary, extra, verdict: matrix.verdict,
    changes: matrix.report.changes.length,
    omitted: group.omitted.length,
    candidateHash: digest(matrix.report.candidate)
  };
}

export function schedule(root, groups, config) {
  const code = codeHash();
  const manifest = groups.map(g => [g.id,g.rows,g.omitted,g.precisionRisk]);
  const id = planKey(code, config, {
    manifest, extend: Boolean(config.extend), sonar: config.sonar ?? null, repair: Boolean(config.tirion)
  });
  const identity = assertIdentity(root, { id, code, model: config.model, indexHash: digest(manifest) });
  const file = join(root,'plan.json');
  let plan = load(file);
  if (!plan) {
    const tasks = rank(groups.map((g,i) => describe(g,i,config.extend)));
    plan = { id, hash: digest(tasks), tasks };
    writeAtomic(file,plan);
  }
  if (plan.id !== id || digest(plan.tasks) !== plan.hash) throw new Error('Planning data mismatch');
  const total = plan.tasks.reduce((n,t) => n + t.primary.length + t.extra.length, 0);
  return { identity, tasks: plan.tasks, total };
}

export function* worklist(tasks) {
  for (const phase of ['primary','extra']) {
    for (const task of tasks) {
      if (task[phase].length) yield { task, phase };
    }
  }
}

export function jobKey(id, group, valueHash) {
  return digest([id,group,valueHash]);
}

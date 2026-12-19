import { join } from 'node:path';
import { digest, writeAtomic } from './files.mjs';
import { codeHash } from './revision.mjs';
import { checkCloud } from './sonar.mjs';
import { ledger } from './ledger.mjs';
import { jobKey } from './schedule.mjs';
import { aggregate } from './report.mjs';
import { summarize } from './morning.mjs';
import { decide } from './delivery.mjs';
import { migrate } from './migrate.mjs';

function collected(root, identity, task) {
  const entries = [];
  for (const spec of [...task.primary, ...task.extra]) {
    const key = jobKey(identity.id,task.id,spec.valueHash);
    const entry = ledger(root,key).existing();
    if (entry === undefined) continue;
    if (entry.key !== key || entry.id !== task.id || digest(entry.spec) !== digest(spec)) {
      throw new Error('Inconsistent result identity');
    }
    entries.push(entry);
  }
  return entries;
}

function release(folder, task, schema, group, gate) {
  const decision = decide(gate,[group])[0];
  if (decision.action !== 'propose') return decision;
  if (!group.screened) return { id: group.id, action: 'withheld', reason: 'incomplete agent checks' };
  const { candidate } = migrate(schema);
  if (digest(candidate) !== task.candidateHash) throw new Error('Candidate changed');
  const file = 'outbox/' + digest(group.id) + '.json';
  writeAtomic(join(folder,file), { id: group.id, candidate, replace: false });
  return { ...decision, file };
}

function condition(before, after, identity) {
  if (!before.gate.pass) return before.gate;
  if (!after.gate.pass) return after.gate;
  if (codeHash() !== identity.code || before.facts.analysis.revision !== after.facts.analysis.revision) {
    return { pass: false, reason: 'Engine changed during inspection' };
  }
  return after.gate;
}

export async function finish({ result, groups, agenda, before },config) {
  const after = await checkCloud(config.sonar);
  writeAtomic(join(config.out,'gates',result.run + '-after.json'),after);
  const gate = condition(before,after,agenda.identity);
  const folder = join(config.out,'reports',result.run);
  const all = [];
  const groupsSeen = [];
  for (const task of agenda.tasks) {
    const entries = collected(config.out,agenda.identity,task);
    if (!entries.length) continue;
    const group = aggregate(task,entries);
    const schema = groups[task.ordinal].schema;
    const delivery = release(folder,task,schema,group,gate);
    groupsSeen.push({ ...group,delivery });
    all.push(...entries);
  }
  if (all.length < result.done) throw new Error('Incomplete report');
  const report = {
    ...result, gate, summary: summarize(all), totalGroups: groups.length,
    proposed: groupsSeen.filter(g => g.delivery.action === 'propose').length,
    groups: groupsSeen
  };
  writeAtomic(join(folder,'report.json'),report);
  return { ...result, gate, proposed: report.proposed, report: join(folder,'report.json') };
}

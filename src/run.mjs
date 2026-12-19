import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { event, writeAtomic } from './files.mjs';
import { acquire } from './lock.mjs';
import { plan } from './corpus.mjs';
import { schedule, worklist, jobKey } from './schedule.mjs';
import { ledger } from './ledger.mjs';
import { baseline } from './matrix.mjs';
import { checkCloud } from './sonar.mjs';
import { elapsed } from './session.mjs';
import { processJob } from './process.mjs';

async function tryOne(request) {
  const { db } = request;
  for (let n = 1; n <= 3; n++) {
    try {
      return await processJob(request);
    } catch (error) {
      db.emit({ kind: 'error', attempt: n, type: error.name });
      if (n === 3 || db.existing() !== undefined) throw error;
    }
  }
}

async function inspectGroup(ctx, task, phase) {
  const { config, progress, groups, agenda, gate } = ctx;
  const group = groups[task.ordinal];
  let matrix;
  for (const spec of task[phase]) {
    if (progress.count >= config.limit || elapsed(progress.start,performance.now()) >= config.budget) return false;
    const key = jobKey(agenda.identity.id,group.id,spec.valueHash);
    const db = ledger(config.out,key);
    if (db.existing()) {
      progress.skipped++;
    } else {
      matrix ??= baseline(group);
      db.emit({ kind: 'begin', phase, run: progress.run, ordinal: progress.count });
      await tryOne({ config, gate, group, matrix, spec, key, db });
      progress.fresh++;
    }
    progress.count++;
    if (progress.count % 25 === 0) ctx.note({ kind: 'progress', done: progress.count, phase });
  }
  return true;
}

async function run(config) {
  const runId = randomUUID();
  const note = fields => event(join(config.out,'sessions.jsonl'), { ...fields, run: runId });
  const groups = plan(config);
  const agenda = schedule(config.out,groups,config);
  const before = await checkCloud(config.sonar);
  writeAtomic(join(config.out, 'gates', runId + '-before.json'),before);
  const progress = { start: performance.now(), run: runId, fresh: 0, skipped: 0, count: 0 };
  const ctx = { config, progress, groups, agenda, gate: before.gate, note };
  note({ kind: 'start', agenda: agenda.identity.id, total: agenda.total, gate: before.gate });
  for (const { task, phase } of worklist(agenda.tasks)) {
    if (!await inspectGroup(ctx,task,phase)) break;
  }
  const result = {
    run: runId, done: progress.count, newResults: progress.fresh, reused: progress.skipped,
    pending: agenda.total - progress.count, milliseconds: elapsed(progress.start, performance.now())
  };
  note({ kind: 'end', ...result });
  return { result, groups, agenda, before };
}

export async function execute(config, finish) {
  const unlock = acquire(config.out);
  try {
    const info = await run(config);
    return finish ? await finish(info,config) : info.result;
  } finally {
    unlock();
  }
}

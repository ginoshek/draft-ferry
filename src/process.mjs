import { inspect } from './inspect.mjs';
import { localModel } from './provider.mjs';
import { adviser } from './adviser.mjs';
import { deepen } from './wave.mjs';
import { grade } from './coverage.mjs';
import { digest } from './files.mjs';
import { canonical } from './canonical.mjs';
import { followup } from './followup.mjs';

function retrieve(matrix, spec, schema) {
  const parent = matrix.cases.find(item => item.job.index === spec.index);
  if (spec.probe === undefined) return parent;
  return deepen(parent, spec, schema, matrix.report.evaluate);
}

function chosenValues(sample, choices, schema) {
  const [first,second] = choices.map(choice => Number(choice.probe.slice(1)));
  const next = followup(sample.ex.value, sample.variants, schema, first);
  return [sample.ex.value, sample.variants[first].value, next[second].value];
}

export function exceptional(row) {
  return row.old === null || row.candidate === null || row.old !== row.candidate ||
    (typeof row.expected === 'boolean' && row.old !== row.expected);
}

function evidence(sample, result, schema) {
  const values = chosenValues(sample,result.choices,schema);
  const hashes = values.map(v => digest(canonical(v)));
  const witnesses = [];
  result.rows.forEach((row,i) => {
    if (exceptional(row)) witnesses.push({ row, value: values[i], hash: hashes[i] });
  });
  return { hashes, witnesses };
}

export async function processJob(request) {
  const { config, gate, group, matrix, spec, key, db } = request;
  const { emit, checkpointPath } = db;
  const { id, schema } = group;
  const sample = retrieve(matrix,spec,schema);
  const model = localModel(config,emit);
  const advise = adviser({ root: config.out, id, binary: config.tirion, matrix, emit });
  const result = await inspect({
    model, gate, sample, advise, schema, checkpointPath, key, emit,
    changes: matrix.report.changes, flags: matrix.flags, evaluate: matrix.report.evaluate
  });
  const proof = evidence(sample,result,schema);
  if (proof.hashes[0] !== spec.valueHash) throw new Error('Evidence hash mismatch');
  const verdict = grade(result.rows,matrix.flags);
  return db.commit({ key, id, spec, ...result, ...proof, verdict });
}

import { join } from 'node:path';
import { recheck } from './compare.mjs';
import { options, without } from './edits.mjs';
import { digest, load, writeAtomic } from './files.mjs';
import { parseAdvice } from './hand.mjs';
import { requestRepair } from './dispatch.mjs';
import { instruction } from './suggest.mjs';

function drift(row) {
  return row.old !== null && row.candidate !== null && row.old !== row.candidate;
}

export function trial(matrix, advice, follow) {
  const candidate = without(matrix.report.candidate, advice.remove);
  const values = matrix.cases.flatMap(c => [c.ex.value, ...c.variants.map(v => v.value)]);
  const rows = [...matrix.rows, follow.row];
  const judgments = recheck(candidate, [...values, follow.value]);
  if (!judgments) return { outcome: 'invalid' };
  const after = rows.filter((r,i) => r.old !== judgments[i]).length;
  const before = rows.filter(drift).length;
  const regressions = rows.filter((r,i) => r.old === r.candidate && r.old !== judgments[i]).length;
  const outcome = after === 0 && before > 0 ? 'matched' : 'withheld';
  return { outcome, before, after, regressions, checks: rows.length, candidateHash: digest(candidate) };
}

function attempt(matrix, available, witness, follow, ask) {
  const prompt = instruction(available, { old: witness.old, candidate: witness.candidate });
  const raw = ask(prompt);
  const advice = parseAdvice(raw, available);
  const evidence = { requestHash: digest(prompt), responseHash: digest(raw ?? '') };
  if (!advice) return { ...evidence, outcome: raw ? 'rejected' : 'unavailable' };
  try {
    return { ...evidence, advice, ...trial(matrix, advice, follow) };
  } catch {
    return { ...evidence, outcome: 'invalid' };
  }
}

// An idea for the reviewer only. Neither an accepted answer nor a filesystem patch.
export function adviser({ root, id, binary, matrix, emit, ask = prompt => requestRepair(binary, prompt) }) {
  const file = join(root, 'advice', digest(id) + '.json');
  return follow => {
    const witness = matrix.rows.find(drift) ?? (drift(follow.row) ? follow.row : null);
    if (!binary || !witness) return null;
    const prior = load(file);
    if (prior) return { outcome: prior.outcome, cached: true };
    const available = options(matrix.report.candidate, matrix.flags);
    if (!available.length) return null;
    emit({ kind: 'tirion.start', options: available.length });
    const reply = attempt(matrix, available, witness, follow, ask);
    writeAtomic(file, reply);
    const { advice, ...proof } = reply;
    emit({ kind: 'tirion.finished', ...proof });
    return proof;
  };
}

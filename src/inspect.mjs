import { review } from './resume.mjs';
import { pick } from './choices.mjs';
import { followup } from './followup.mjs';
import { makeBrief } from './options.mjs';

const index = choice => Number(choice.probe.slice(1));
const ids = (entries, prefix) => entries.map((_, i) => prefix + i);

function handlers({ sample, schema, evaluate, gate, advise, emit }) {
  const { ex, variants, nearby } = sample;
  function next(raw) {
    const a = pick(raw, ids(variants, 'p'));
    const later = followup(ex.value, variants, schema, index(a));
    return { a, later };
  }
  function observe(raw) {
    const { a, later } = next(raw);
    const row = nearby[index(a)];
    const options = Object.fromEntries(later.map((v,i) => ['q' + i, v.label.slice(0,64)]));
    emit({ kind: 'probe', probe: a.probe, fallback: a.fallback, row });
    return { probe: a.probe, row, options };
  }
  function verify({ first, second }) {
    const { a, later } = next(first);
    const b = pick(second, ids(later,'q'));
    const chosen = later[index(b)];
    const row = evaluate({ name: b.probe, value: chosen.value });
    emit({ kind: 'probe', probe: b.probe, fallback: b.fallback, row });
    const follow = chosen.label.startsWith('then ');
    const patch = advise({ row, value: chosen.value });
    const sound = !a.fallback && !b.fallback && row.old !== null && row.old === row.candidate;
    const approved = gate.pass === true && sound;
    emit({ kind: 'screen', approved, gate: gate.pass, follow });
    return { a, b, row, follow, patch, sound, approved };
  }
  return { observe, verify };
}

export async function inspect(context) {
  const { model, sample, changes, flags, emit, checkpointPath } = context;
  const input = makeBrief(sample.row, sample.variants, changes, flags);
  input.job = context.key;
  const actions = handlers(context);
  const result = await review({ model, input, checkpointPath, emit, ...actions });
  const { a, b, row, follow, patch, sound, approved } = result.checked;
  if (a.probe !== result.observed.probe) throw new Error('Probe mismatch');
  return {
    choices: [a, b],
    rows: [sample.row, result.observed.row, row],
    restored: result.restored,
    checkpoint: result.sha256,
    follow, patch, sound, approved
  };
}

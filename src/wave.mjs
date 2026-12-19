import { proposals } from './probes.mjs';
import { digest } from './files.mjs';
import { canonical } from './canonical.mjs';

export function deepen(parent, descriptor, schema, evaluate) {
  const value = parent.variants[descriptor.probe].value;
  if (digest(canonical(value)) !== descriptor.valueHash) {
    throw Error('Mutation changed');
  }
  const ex = { name: 'boundary', value, expected: null };
  const row = evaluate(ex);
  const variants = proposals(value, schema);
  const nearby = variants.map((v, i) => evaluate({ name: 'p' + i, value: v.value }));
  return { ex, row, variants, nearby, job: descriptor };
}

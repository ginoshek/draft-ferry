import { canonical } from './canonical.mjs';
import { digest } from './files.mjs';

export function jobList(source, id, schema, examples) {
  const schemaHash = digest(canonical(schema));
  const jobs = [];
  const seen = new Map();

  for (const ex of examples) {
    if (typeof ex.expected !== 'boolean') {
      throw new TypeError('expected must be boolean');
    }

    const valueHash = digest(canonical(ex.value));

    if (seen.has(valueHash)) {
      const previous = seen.get(valueHash);
      if (previous !== ex.expected) {
        throw new TypeError('Duplicate value with conflicting expected results');
      }
      continue;
    }

    seen.set(valueHash, ex.expected);
    jobs.push({
      source,
      id,
      schemaHash,
      valueHash,
      expected: ex.expected,
      index: ex.index,
    });
  }

  return jobs;
}

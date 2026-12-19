import { parseInput } from './numbers.mjs';
import { jobList } from './plan.mjs';
import { storeGroups } from './store.mjs';
import { suiteGroups } from './suite.mjs';
import { readFileSync } from 'node:fs';

export function* corpus({ store, suite, sample }) {
  if (sample) {
    const {data:{schema,examples},rounded} = parseInput(readFileSync(sample,'utf8'));
    if (!examples.length) throw new Error('Missing examples');
    yield { source: 'file', id: 'example', schema, omitted: [], precisionRisk:rounded,
      examples: examples.map((ex, index) => ({ ...ex, index })) };
    return;
  }
  if (store) yield* storeGroups(store);
  if (suite) yield* suiteGroups(suite);
}

export function plan(sources) {
  const groups = [];
  for (const group of corpus(sources)) {
    const rows = jobList(group.source, group.id, group.schema, group.examples);
    if (!rows.length) continue;
    const id = group.source + '/' + group.id;
    groups.push({ ...group, id, rows });
  }
  if (!groups.length) throw new Error('No labeled examples');
  return groups;
}

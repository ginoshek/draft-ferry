import { parseInput } from './numbers.mjs';
import fs from 'node:fs';
import { join } from 'node:path';
import { external, draftSeven } from './select.mjs';

export function* suiteGroups(root) {
  const dir = join(root, 'validation', 'tests');
  const files = fs.readdirSync(dir).filter(name => name.endsWith('.json')).sort();

  for (const file of files) {
    const filePath = join(dir, file);
    const lstat = fs.lstatSync(filePath);
    if (!lstat.isFile()) continue;

    const {data,rounded} = parseInput(fs.readFileSync(filePath, 'utf8'));

    for (const [i, c] of data.tests.entries()) {
      if (!draftSeven(c.compatibility)) continue;
      if (c.tags?.length) continue;
      if (c.externalSchemas && Object.keys(c.externalSchemas).length) continue;
      if (external(c.schema)) continue;

      const examples = c.tests.map((t, index) => ({
        index,
        name: String(index),
        expected: t.valid,
        value: t.data
      }));

      yield {
        source: 'conformance',
        id: file + '#' + i,
        schema: c.schema,
        examples,
        omitted: [], precisionRisk:rounded
      };
    }
  }
}

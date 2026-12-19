import { parseInput } from './numbers.mjs';
import { readFileSync } from 'node:fs';
import { compare } from './compare.mjs';
import { grade } from './coverage.mjs';

function compareOne(file) {
  const {data:source,rounded} = parseInput(readFileSync(file, 'utf8'));
  const { schema, examples } = source;
  if (!Array.isArray(examples) || !examples.length) throw new Error('Supply labeled examples');
  const analysis = compare(schema, examples);
  if (rounded) analysis.risks.push('decimal precision');
  const verdict = grade(analysis.rows, analysis.risks);
  process.stdout.write(JSON.stringify({ ...verdict, ...analysis }, null, 2) + '\n');
}

const [mode, path] = process.argv.slice(2);
if (!mode || mode === 'example') {
  compareOne(new URL('../examples/coordinates.json', import.meta.url));
} else if (mode === 'compare' && path) {
  compareOne(path);
} else {
  process.stderr.write('Usage: node src/cli.mjs [example | compare <case.json>]\n');
  process.exitCode = 2;
}

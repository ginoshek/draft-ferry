import { plan } from './corpus.mjs';

const [store, suite] = process.argv.slice(2);
for (const group of plan({ store, suite })) {
  for (const row of group.rows) process.stdout.write(JSON.stringify(row) + '\n');
}

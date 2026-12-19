import { join } from 'node:path';
import { load, writeAtomic } from './files.mjs';

export function assertIdentity(root, identity) {
  const file = join(root, 'identity.json');
  const prior = load(file);
  if (prior === undefined) writeAtomic(file, identity);
  else if (prior.id !== identity.id) throw new Error('Corpus, model or engine changed');
  return load(file);
}

export function elapsed(start, now = Date.now()) {
  return Math.max(0, now - start);
}

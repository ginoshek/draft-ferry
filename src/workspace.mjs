import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../.ferry', import.meta.url));

export function workspace(label) {
  if (typeof label !== 'string') {
    throw new Error('Use a simple run name');
  }
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(label)) {
    throw new Error('Use a simple run name');
  }

  const id = createHash('sha256').update(label).digest('hex');
  const dir = join(root, id);

  const paths = [root, dir, join(dir, 'writer.sqlite')];
  for (const path of paths) {
    const stat = lstatSync(path,{ throwIfNoEntry:false });
    if (stat?.isSymbolicLink()) throw new Error('Symbolic link detected');
  }

  return dir;
}

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { digest } from './files.mjs';

export function codeHash() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const paths = readdirSync(join(root, 'src')).filter(x => x.endsWith('.mjs')).sort()
    .map(name => join('src', name));
  paths.push('package.json', 'package-lock.json');
  return digest(paths.map(path => [path, digest(readFileSync(join(root, path), 'utf8'))]));
}

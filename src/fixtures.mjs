import { parseInput } from './numbers.mjs';
import fs from 'node:fs';
import path from 'node:path';

const valid = id => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id);
const schemaDir = root => path.join(root, 'src', 'schemas', 'json');

function files(dir) {
  if (fs.lstatSync(dir).isSymbolicLink()) throw new Error('Symlink in input tree');
  return fs.readdirSync(dir, {withFileTypes:true})
    .filter(ent => ent.isFile() && ent.name.endsWith('.json'))
    .map(ent => ent.name).sort();
}

export function listSchemas(root) {
  const dir = schemaDir(root);
  return files(dir)
    .filter(name => fs.statSync(path.join(dir,name)).size <= 200_000)
    .map(name => name.slice(0,-5)).filter(valid);
}

export function readSchema(root, id) {
  if (!valid(id)) throw new RangeError('Invalid schema id');
  const file = path.join(schemaDir(root),id + '.json');
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.size > 200_000) throw new Error('Unsupported schema file');
  return parseInput(fs.readFileSync(file,'utf8'));
}

function readExamples(dir, folder, examples, omitted) {
  if (!fs.existsSync(dir)) return;
  for (const file of files(dir)) {
    const src = path.join(dir, file);
    const name = folder + '/' + file;
    const index = examples.length + omitted.length;
    if (fs.statSync(src).size > 120_000) {
      omitted.push(name);
      continue;
    }
    try {
      const {data:value,rounded} = parseInput(fs.readFileSync(src,'utf8'));
      examples.push({ name, value, index, rounded, expected: folder === 'test' });
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      omitted.push(name);
    }
  }
}

export function examplesFor(root, id) {
  if (!valid(id)) throw new RangeError('Invalid schema id');
  const examples = [], omitted = [];
  for (const folder of ['test','negative_test']) {
    readExamples(path.join(root, 'src', folder, id), folder, examples, omitted);
  }
  return {examples,omitted};
}

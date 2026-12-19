import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { digest, load, writeAtomic } from '../src/files.mjs';
import { ledger } from '../src/ledger.mjs';
import { acquire } from '../src/lock.mjs';
import { review } from '../src/resume.mjs';

const key = digest('test-input');
function createTestRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'ferry-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('reject an invalid key and leave the ledger empty', t => {
  const root = createTestRoot(t);
  assert.throws(() => ledger(root, '../escape'), /Invalid key/);
  assert.equal(ledger(root, key).existing(), undefined);
});

test('deduplicate commits and refuse a replacement', t => {
  const root = createTestRoot(t);
  const first = ledger(root, key);
  const result = { outcome: 'sample' };
  assert.deepEqual(first.commit(result), result);
  const second = ledger(root, key);
  assert.deepEqual(second.existing(), result);
  assert.deepEqual(second.commit(result), result);
  assert.throws(() => second.commit({ outcome: 'review' }), /different/);
});

test('tampered result file causes a hard stop', t => {
  const root = createTestRoot(t);
  const db = ledger(root, key);
  db.commit({ score: 0 });
  const file = join(root, 'results', key + '.json');
  const envelope = load(file);
  writeAtomic(file, { ...envelope, result: { score: 9 } });
  assert.throws(() => db.existing(), /integrity/);
  writeFileSync(file, '{');
  assert.throws(() => db.existing(), SyntaxError);
});

test('reject concurrent writers and allow a clean release', t => {
  const root = createTestRoot(t);
  const unlock = acquire(root);
  assert.throws(() => acquire(root), /workspace lock/);
  unlock();
  acquire(root)();
});

test('a completed workflow can be recovered before committing without a model', async t => {
  const db = ledger(createTestRoot(t), key);
  const input = { brief: 'point' };
  const nodes = { pick: { content: 'first' }, measure: { content: 'fact' }, review: { content: 'next' }, verify: { content: { approved: false } } };
  writeAtomic(db.checkpointPath, { phase: 'finished', state: { nodes, input } });
  const result = await review({ ...db, input });
  assert.equal(result.restored, true);
  assert.equal(result.observed, 'fact');
  await assert.rejects(review({ ...db, input: { brief: 'changed' } }), /input changed/);
});

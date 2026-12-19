import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basename } from 'node:path';
import { workspace } from '../src/workspace.mjs';
import { codeUnitOrder, significant } from '../src/order.mjs';

test('a run name yields one stable digest and cannot be a path', () => {
  const name = 'Example_7';
  const target = workspace(name);
  assert.match(basename(target),/^[0-9a-f]{64}$/);
  assert.equal(target,workspace(name));
  for (const invalid of ['',null,'.','..','...','../test','/absolute/path','my dir','C:\\path','a'.repeat(49)]) {
    assert.throws(() => workspace(invalid),/simple run name/);
  }
});

test('code units have a portable order and trailing zeros can be stripped in one pass', () => {
  assert.deepEqual(['9','20','B','a'].sort(codeUnitOrder),['20','9','B','a']);
  assert.equal(codeUnitOrder('a','a'),0);
  assert.equal(significant('10002000'),'10002');
  assert.equal(significant('1100'),'11');
});

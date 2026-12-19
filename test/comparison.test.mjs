import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { compare } from '../src/compare.mjs';
import { grade } from '../src/coverage.mjs';
import { migrate } from '../src/migrate.mjs';

test('the new validator rejects an old tuple schema even before examining the point', () => {
  const { schema, examples } = JSON.parse(readFileSync(new URL('../examples/coordinates.json', import.meta.url), 'utf8'));
  const run = compare(schema, examples);
  assert.equal(run.errors.length, 1);
  assert.match(run.errors[0], /^naive:/);
  assert.equal(grade(run.rows, run.risks).calc.rescued, 5);
  for (const row of run.rows) {
    assert.equal(row.old, row.expected);
    assert.equal(row.candidate, row.expected);
    assert.equal(row.naive, null);
  }
});

test('an assertion alongside a reference can change acceptance', () => {
  const schema = { definitions: {n: {type:'integer'}}, $ref:'#/definitions/n', minimum:4 };
  const run = compare(schema,[{name:'small',value:1,expected:true}]);
  const actual = grade(run.rows,run.risks);
  assert.equal(actual.decision,'hold');
  assert.equal(actual.calc.drift,1);
  assert.equal(run.rows[0].old,true);
  assert.equal(run.rows[0].candidate,false);
});

test('a broken or unsupported schema never looks ready for review', () => {
  assert.throws(() => migrate(null), TypeError);
  assert.throws(() => migrate({$schema:'http://json-schema.org/draft-04/schema#'}), RangeError);
  assert.ok(migrate({dependencies:null}).risks.length > 0);
  assert.deepEqual(grade([],[]).reasons, ['untested']);
  assert.throws(() => grade([{}],[]), TypeError);
});

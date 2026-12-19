import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decimal, parseInput } from '../src/numbers.mjs';

test('equivalent literals have a common representation', () => {
  for (const input of ['2.5000','25e-1','0.25e1']) assert.equal(decimal(input),decimal('2.5'));
  assert.equal(parseInput('[1.00,0.1,2e3,-0,1e-7]').rounded,false);
});

test('visible decimal rounding and underflow are flagged', () => {
  for (const input of ['{"maximum":9007199254740993}','1e-400','1.234567890123456789']) {
    assert.equal(parseInput(input).rounded,true);
  }
  assert.throws(() => parseInput('1e400'),RangeError);
});

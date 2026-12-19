import test from 'node:test';
import assert from 'node:assert/strict';
import { jobList } from '../src/plan.mjs';
import { canonical } from '../src/canonical.mjs';
import { external, draftSeven } from '../src/select.mjs';

test('jobList deduplicates equivalent jobs', () => {
  const examples = [
    { value: { x: 1, y: 2 }, index: 0, expected: false },
    { value: { y: 2, x: 1 }, index: 1, expected: false }
  ];
  const result = jobList('file', 'a', {}, examples);
  assert.equal(result.length, 1);
  assert.equal(result[0].index, 0);
  assert.equal(result[0].expected, false);
});

test('jobList throws on opposite labels', () => {
  const examples = [
    { value: { x: 1, y: 2 }, index: 0, expected: false },
    { value: { y: 2, x: 1 }, index: 1, expected: true }
  ];
  assert.throws(() => jobList('file', 'a', {}, examples));
});

test('canonical sorts integer keys lexically', () => {
  const input = { 10: 'a', 2: 'b', 1: 'c' };
  const result = canonical(input);
  assert.equal(result, '{"1":"c","10":"a","2":"b"}');
});

test('canonical rejects non-finite values', () => {
  for (const input of [NaN,Infinity,undefined]) assert.throws(() => canonical(input));
});

test('external returns true for allOf with $ref', () => {
  const schema = { allOf: [{ $ref: 'remote.json' }] };
  assert.equal(external(schema), true);
});

test('external returns false for internal $ref', () => {
  const schema = { $ref: '#/definitions/X' };
  assert.equal(external(schema), false);
});

test('draftSeven returns true for 6,<=2019', () => {
  assert.equal(draftSeven('6,<=2019'), true);
});

test('draftSeven returns true for =7', () => {
  assert.equal(draftSeven('=7'), true);
});

test('draftSeven returns false for 2019', () => {
  assert.equal(draftSeven('2019'), false);
});

test('draftSeven returns false for <=6', () => {
  assert.equal(draftSeven('<=6'), false);
});

test('draftSeven throws on invalid word', () => {
  assert.throws(() => draftSeven('invalid'));
});

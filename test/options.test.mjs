import test from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/compare.mjs';

const schema = {items: [true, {type:'number'}], contains: {const:'admin'}};

const examples = [
  { name: 'empty', value: [] },
  { name: 'reader', value: ['reader'] },
  { name: 'admin', value: ['admin'] },
  { name: 'mixed', value: ['reader', 4, 'guest'] },
  { name: 'admin_with_num', value: ['reader', 4, 'admin'] },
];

test('compare rejects empty array', () => {
  const result = compare(schema, examples);
  const oldValues = result.rows.map(r => r.old);
  const candidateValues = result.rows.map(r => r.candidate);
  assert.deepEqual(oldValues, [false, false, true, false, true]);
  assert.deepEqual(candidateValues, [false, false, true, false, true]);
});

test('compare rejects short arrays', () => {
  const shortExamples = [
    { name: 'short_1', value: ['reader'] },
    { name: 'short_2', value: ['reader', 4, 'guest'] },
  ];
  const result = compare(schema, shortExamples);
  const oldValues = result.rows.map(r => r.old);
  const candidateValues = result.rows.map(r => r.candidate);
  assert.deepEqual(oldValues, [false, false]);
  assert.deepEqual(candidateValues, [false, false]);
});

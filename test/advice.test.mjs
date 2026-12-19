import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAdvice } from '../src/hand.mjs';
import { without } from '../src/edits.mjs';

const original = {
  properties: {
    'foo/bar': { $ref: '#/definitions/N', maximum: 6 }
  }
};

const ptr = '/properties/foo~1bar/maximum';

// Test 1: without drops only that assertion, keeping ref and original
test('without drops only the specified assertion', () => {
  const result = without(original, [ptr]);
  assert.deepStrictEqual(result, {
    properties: {
      'foo/bar': { $ref: '#/definitions/N' }
    }
  });
});

// Test 2: cannot drop $ref itself or a missing path
test('cannot drop $ref itself', () => {
  assert.throws(() => without(original, ['/properties/foo~1bar/$ref']));
  assert.throws(() => without(original, ['/not-present/x']));
});

// Test 3: parseAdvice accepts valid remove action
test('parseAdvice accepts valid remove action', () => {
  const advice = JSON.stringify({ remove: [ptr], why: 'restore' });
  const result = parseAdvice(advice, [ptr]);
  assert.deepStrictEqual(result, {
    remove: [ptr],
    why: 'restore'
  });
});

// Test 4: parseAdvice returns null on invalid JSON
test('parseAdvice returns null on invalid JSON', () => {
  const result = parseAdvice('invalid json', [ptr]);
  assert.strictEqual(result, null);
});

// Test 5: parseAdvice returns null on unknown path
test('parseAdvice returns null on unknown path', () => {
  const result = parseAdvice(JSON.stringify({ remove: ['/unknown'] }), [ptr]);
  assert.strictEqual(result, null);
});

// Test 6: parseAdvice returns null on duplicate paths
test('parseAdvice returns null on duplicate paths', () => {
  const result = parseAdvice(JSON.stringify({ remove: [ptr, ptr] }), [ptr]);
  assert.strictEqual(result, null);
});

// Test 7: parseAdvice returns null on empty removal
test('parseAdvice returns null on empty removal', () => {
  const result = parseAdvice(JSON.stringify({ remove: [] }), [ptr]);
  assert.strictEqual(result, null);
});

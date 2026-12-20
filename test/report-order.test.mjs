import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate } from '../src/report.mjs';

test('a cached mismatch overrides an earlier match in either order', () => {
  const task = { id: 'bounds', verdict: { reasons: [] }, primary: [1, 2], extra: [], omitted: 0 };
  const entry = { rows: [], verdict: { reasons: [] }, sound: false, choices: [] };
  const first = { ...entry, patch: { outcome: 'matched' } };
  const second = { ...entry, patch: { outcome: 'withheld', cached: true } };

  const result1 = aggregate(task, [first, second]);
  const result2 = aggregate(task, [second, first]);

  assert.deepStrictEqual(result1.repairs.map(p => p.outcome), ['withheld']);
  assert.deepStrictEqual(result2.repairs.map(p => p.outcome), ['withheld']);
  assert.deepEqual(result1.repairs, result2.repairs);
  assert.deepEqual(result1.repairs, [{outcome:'withheld', observations:2, matches:1}]);
  assert.deepEqual(aggregate(task,[first,first]).repairs,[{outcome:'matched', observations:2, matches:2}]);
  assert.equal(aggregate(task,[first,{...entry,patch:{outcome:'unknown'}}]).repairs[0].outcome,'invalid');
  assert.deepEqual(aggregate(task,[entry]).repairs,[]);
});

import { migrate } from '../src/migrate.mjs';
import { compare } from '../src/compare.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

test('a named anchor survives a dialect change without editing the source', () => {
  const original = {
    definitions: { fee: { $id: '#fee', type: 'integer' } },
    $ref: '#fee'
  };
  const { candidate, rows } = compare(original, [{ value: 1 }, { value: '1' }]);
  assert.equal(candidate.definitions.fee.$anchor, 'fee');
  assert.equal(candidate.definitions.fee.$id, undefined);
  assert.equal(original.definitions.fee.$id, '#fee');
  assert.deepEqual(rows.map(r => r.candidate), [true,false]);
});

test('a redundant pointer identifier can be removed only at its own location', () => {
  const original = { properties: { x: { $id: '#/properties/x', type: 'boolean' } } };
  const result = migrate(original);
  assert.deepEqual(result.candidate.properties.x, { type: 'boolean' });
  assert.equal(result.changes.length, 1);
  assert.equal(result.risks.length, 0);
  original.properties.x.$id = '#/properties/missing';
  assert.match(migrate(original).risks[0], /unresolved/);
});

test('a tuple index points to the new prefix', () => {
  const original = { items: [{ type: 'integer' }, { $ref: '#/items/0' }] };
  const { candidate, rows } = compare(original, [{ value: [1,2] }, { value: [1,'2'] }]);
  assert.equal(candidate.prefixItems[1].$ref, '#/prefixItems/0');
  assert.deepEqual(rows.map(r => r.candidate), [true,false]);
});

test('a user field called items is not a tuple', () => {
  const original = { properties: { items: { type: 'number' }, copy: { $ref: '#/properties/items' } } };
  const result = migrate(original);
  assert.deepEqual(result.candidate.properties, original.properties);
  assert.equal(result.changes.length, 0);
  assert.equal(result.risks.length, 0);
});

test('rebase nested tuples, escaped keys and additional items in order', () => {
  const original = { properties: {
    'a/b': { items: [{ items: [true] }], additionalItems: { type: 'number' } },
    copy: { $ref: '#/properties/a~1b/items/0/items/0' },
    other: { $ref: '#/properties/a~1b/additionalItems' }
  } };
  const { candidate } = migrate(original);
  assert.equal(candidate.properties.copy.$ref, '#/properties/a~1b/prefixItems/0/prefixItems/0');
  assert.equal(candidate.properties.other.$ref, '#/properties/a~1b/items');
});

test('nested resource boundaries require manual review', () => {
  const source = { items: [true], definitions: {
    other: { $id: 'https://example.org/schema', $ref: '#/items/0' }
  } };
  const result = migrate(source);
  assert.equal(result.candidate.definitions.other.$ref, '#/items/0');
  assert.ok(result.risks.some(x => x.includes('nested resources')));
});

test('a compile failure remains unmeasured, even with multiple samples', () => {
  const bad = compare({ $ref: '#/definitions/missing' }, [{value:2},{value:3}]);
  assert.equal(bad.errors.length, 3);
  for (const row of bad.rows) assert.deepEqual([row.old, row.naive, row.candidate], [null,null,null]);
});

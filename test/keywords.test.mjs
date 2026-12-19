import assert from 'node:assert/strict';
import test from 'node:test';
import { convertAt } from '../src/keywords.mjs';
import { migrate, TARGET } from '../src/migrate.mjs';
import { grade } from '../src/coverage.mjs';

test('closed tuples preserve the false tail and the input', () => {
  const node = { items: [{type:'string'}], additionalItems: false };
  const original = structuredClone(node);
  assert.deepEqual(convertAt(node, '#', [], []), {prefixItems: [{type:'string'}], items:false});
  assert.deepEqual(node,original);
});

test('split dependencies retain boolean schemas and safe own keys', () => {
  const node = JSON.parse('{"dependencies":{"__proto__":["b"],"c":false,"d":{"type":"object"}}}');
  const migrated = convertAt(node, '#', [], []);
  assert.deepEqual(migrated.dependentRequired, JSON.parse('{"__proto__":["b"]}'));
  assert.deepEqual(migrated.dependentSchemas, { c: false, d: {type:'object'} });
  assert.equal(Object.hasOwn(migrated, 'dependencies'), false);
});

test('additionalItems has no effect on homogeneous lists', () => {
  const item = { type: 'string' };
  assert.deepEqual(convertAt({items:item,additionalItems:false}, '#', [], []), {items:item});
});

test('a target collision cannot silently discard constraints', () => {
  for (const node of [{items:[false],prefixItems:[true]}, {dependencies:{a:false}, dependentSchemas:{a:true}}]) {
    const risks = [];
    assert.deepEqual(convertAt(node, '#', [], risks),node);
    assert.equal(risks.length,1);
  }
});

test('change subschemas only, leaving literal data intact', () => {
  const data = {items:[false], additionalItems:false};
  const input = {properties:{'a/b~':data}, const:data, enum:[data], examples:[data], default:data};
  const {candidate, changes} = migrate(input);
  assert.deepEqual(candidate, {...input,$schema:TARGET,properties:{'a/b~':{prefixItems:[false],items:false}}});
  assert.ok(changes[0].includes('a~1b~0'));
  assert.deepEqual(input.properties['a/b~'],data);
});

test('preserve dependency schema walks under allOf', () => {
  const migrated = migrate({allOf:[{dependencies:{a:{items:[true]}}}]});
  assert.deepEqual(migrated.candidate.allOf,[{dependentSchemas:{a:{prefixItems:[true]}}}]);
  assert.deepEqual(migrate(false).candidate,false);
});

test('risks block promotion even when samples appear identical', () => {
  const {risks} = migrate({$ref:'#/definitions/n',minimum:4, definitions:{n:{type:'integer'}}});
  assert.ok(risks.some(x=>x.includes('siblings')));
  const row={old:true,naive:true,candidate:true,expected:true};
  const neg={old:false,naive:true,candidate:false,expected:false};
  assert.equal(grade([row,neg],risks).decision,'hold');
  assert.equal(grade([row,neg],[]).decision,'review');
  assert.equal(grade([row],[]).decision,'sample');
  assert.equal(grade([neg],[]).calc.rescued,1);
  assert.equal(grade([{old:null,naive:true,candidate:null,expected:null}],[]).calc.rescued,0);
});

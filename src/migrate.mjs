import { anchors } from './anchors.mjs';
import { registerMove, redirect } from './links.mjs';
import { convertAt } from './keywords.mjs';

export const TARGET = 'https://json-schema.org/draft/2020-12/schema';

const singles = new Set(['additionalProperties', 'propertyNames', 'contains', 'items', 'if', 'then', 'else', 'not']);
const arrays = new Set(['prefixItems', 'allOf', 'anyOf', 'oneOf']);
const dictionaries = new Set(['properties', 'patternProperties', 'definitions', '$defs', 'dependentSchemas']);
const annotations = new Set(['$schema', '$id', 'title', 'description', 'definitions', '$defs', '$ref', '$comment']);
const changed = new Set([
  'prefixItems', 'dependentSchemas', 'dependentRequired', 'unevaluatedProperties',
  'unevaluatedItems', 'minContains', 'maxContains', '$dynamicRef', '$dynamicAnchor', '$anchor'
]);

const escapeToken = s => s.replaceAll('~', '~0').replaceAll('/', '~1');

function noteRisks(node, path, risks) {
  if (path !== '#' && Object.hasOwn(node, '$schema')) risks.push(path + ' nested dialect');
  for (const key of Object.keys(node)) {
    if (changed.has(key)) risks.push(path + ' newly active ' + key);
  }
  if (typeof node.$ref !== 'string') return;
  if (Object.keys(node).some(key => !annotations.has(key))) risks.push(path + ' $ref siblings');
  if (/\/dependencies\//.test(node.$ref)) risks.push(path + ' dependency pointer');
}

function visitChildren(next, path, visit) {
  for (const [key, child] of Object.entries(next)) {
    const at = path + '/' + key;
    if (singles.has(key)) next[key] = visit(child, at);
    if (arrays.has(key) && Array.isArray(child)) {
      next[key] = child.map((item, i) => visit(item, at + '/' + i));
    }
    if (dictionaries.has(key) && child && typeof child === 'object') {
      const map = Object.entries(child).map(([k, value]) => [k, visit(value, at + '/' + escapeToken(k))]);
      next[key] = Object.fromEntries(map);
    }
  }
  return next;
}

export function migrate(schema) {
  if (typeof schema !== 'boolean' && (!schema || Array.isArray(schema) || typeof schema !== 'object')) {
    throw new TypeError('Expected a schema object or boolean');
  }
  if (schema?.$schema && !/^https?:\/\/json-schema\.org\/draft-07\/schema#?$/.test(schema.$schema)) {
    throw new RangeError('Only draft-07 source schemas are supported');
  }
  const moves = [], refs = [];
  let nestedResource = false;
  const changes = [];
  const risks = [];
  function visit(node, path) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return node;
    noteRisks(node, path, risks);
    registerMove(node, path, moves);
    const next = convertAt(node, path, changes, risks);
    if (path !== '#' && next.$id && !String(next.$id).startsWith('#')) nestedResource = true;
    anchors(next, path, changes, risks);
    if (typeof next.$ref === 'string' && next.$ref.startsWith('#/')) refs.push({ next, path });
    return visitChildren(next, path, visit);
  }
  const candidate = visit(structuredClone(schema), '#');
  if (candidate && typeof candidate === 'object') candidate.$schema = TARGET;
  for (const { next, path } of refs) {
    const target = redirect(next.$ref, moves);
    if (target === next.$ref) continue;
    if (nestedResource) {
      risks.push(path + ' pointer across nested resources');
      continue;
    }
    next.$ref = target;
    changes.push(path + ' tuple reference');
  }
  return { candidate, changes, risks };
}

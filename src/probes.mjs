import { codeUnitOrder } from './order.mjs';
import { canonical } from './canonical.mjs';

function arrayProbes(value, add) {
  if (value.length) {
    add('remove last item', value.slice(0,-1));
    add('replace first item with false', [false, ...value.slice(1)]);
    add('repeat last item', [...value, value.at(-1)]);
  }
  add('append null', [...value, null]);
  add('append text', [...value, 'x']);
  add('empty list', []);
}

function objectProbes(value, schema, add) {
  const required = Array.isArray(schema?.required) ? schema.required : [];
  const partners = Object.entries(schema?.dependencies ?? {})
    .filter(([key, deps]) => Object.hasOwn(value, key) && Array.isArray(deps))
    .flatMap(([, deps]) => deps);
  const keys = [...new Set([...partners, ...required, ...Object.keys(value).sort(codeUnitOrder)])]
    .filter(key => typeof key === 'string' && Object.hasOwn(value, key)).slice(0, 4);
  for (const key of keys) {
    const copy = { ...value };
    delete copy[key];
    const role = partners.includes(key) ? 'dependency' : 'field';
    add('remove ' + role + ' ' + key, copy);
    add('null field ' + key, { ...value, [key]: null });
  }
  let unknown = 'ferryExtra';
  while (Object.hasOwn(value, unknown)) unknown += '_';
  add('add unknown property', { ...value, [unknown]: 7 });
}

function scalarProbes(value, add) {
  if (typeof value === 'string') {
    add('empty string', '');
    add('drop last character', Array.from(value).slice(0, -1).join(''));
    add('append space', value + ' ');
  }
  if (typeof value === 'number') {
    add('one below', value - 1);
    add('one above', value + 1);
    add('half step', value + 0.5);
  }
  if (typeof value === 'boolean') add('negate', !value);
}

export function proposals(value, schema) {
  const result = [];
  const seen = new Set([canonical(value)]);
  function add(label, candidate) {
    if (result.length >= 12) return;
    const key = canonical(candidate);
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ label, value: candidate });
  }
  if (Array.isArray(value)) arrayProbes(value, add);
  else if (value && typeof value === 'object') objectProbes(value, schema, add);
  else scalarProbes(value, add);
  add('null', null);
  add('empty object', {});
  add('empty list', []);
  add('zero', 0);
  add('text', 'x');
  add('boolean', false);
  return result;
}

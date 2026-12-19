const tokens = s => s.split('/').map(k => k.replaceAll('~1','/').replaceAll('~0','~'));

function descend(node, keys) {
  for (const key of keys) {
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, key)) {
      throw new Error('Missing pointer target');
    }
    node = node[key];
  }
  return node;
}

const removable = new Set([
  'maximum','minimum','exclusiveMinimum','exclusiveMaximum','multipleOf',
  'maxLength','minLength','pattern','enum','const','type','maxItems','minItems',
  'uniqueItems','maxProperties','minProperties','required','additionalProperties',
  'properties','oneOf','allOf','anyOf','not','items','contains'
]);

export function options(candidate, risks) {
  const available = [];
  for (const reason of risks) {
    if (!reason.endsWith(' $ref siblings')) continue;
    const path = reason.slice(1, -' $ref siblings'.length);
    const node = path ? descend(candidate,tokens(path.slice(1))) : candidate;
    for (const key of Object.keys(node)) {
      if (removable.has(key)) available.push(path + '/' + key);
    }
  }
  return [...new Set(available)].slice(0,12);
}

export function without(candidate, pointers) {
  const next = structuredClone(candidate);
  for (const pointer of pointers) {
    if (!pointer.startsWith('/')) throw new Error('Invalid pointer');
    const keys = tokens(pointer.slice(1));
    const last = keys.pop();
    const node = descend(next,keys);
    if (!node || typeof node.$ref !== 'string' || !Object.hasOwn(node,last) || !removable.has(last)) {
      throw new Error('Not an eligible sibling');
    }
    delete node[last];
  }
  return next;
}

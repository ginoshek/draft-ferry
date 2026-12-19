export function registerMove(node, path, moves) {
  if (!Array.isArray(node.items) || Object.hasOwn(node, 'prefixItems')) return;
  const tail = Object.hasOwn(node, 'additionalItems');
  moves.push({ from: path + '/items', to: path + '/prefixItems' });
  if (tail) moves.push({ from: path + '/additionalItems', to: path + '/items' });
}

export function redirect(ref, moves) {
  let next = ref;
  for (const m of moves) {
    if (next === m.from || next.startsWith(m.from + '/')) next = m.to + next.slice(m.from.length);
  }
  return next;
}

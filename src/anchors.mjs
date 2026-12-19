export function anchors(next, path, changes, risks) {
  const id = next.$id;
  if (typeof id !== 'string') {
    return;
  }
  if (!/#./.test(id)) {
    return;
  }
  if (id.startsWith('#/') && id === path) {
    delete next.$id;
    changes.push(path + ' redundant fragment identifier');
    return;
  }
  if (/^#[A-Za-z_][A-Za-z0-9_.-]*$/.test(id) && !Object.hasOwn(next, '$anchor')) {
    next.$anchor = id.slice(1);
    delete next.$id;
    changes.push(path + ' named anchor');
    return;
  }
  risks.push(path + ' unresolved identifier fragment');
}

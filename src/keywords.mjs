export function convertAt(node, path, changes, risks) {
  const tuple = (obj, p, c, r) => {
    if (!Array.isArray(obj.items)) {
      if (Object.hasOwn(obj, "additionalItems")) delete obj.additionalItems;
      return;
    }
    if (Object.hasOwn(obj, "prefixItems")) {
      r.push(p + " prefix collision");
      return;
    }
    obj.prefixItems = obj.items;
    delete obj.items;
    if (Object.hasOwn(obj, "additionalItems")) {
      obj.items = obj.additionalItems;
      delete obj.additionalItems;
    }
    c.push(p + " tuple");
  };
  const deps = (obj, p, c, r) => {
    if (!Object.hasOwn(obj, "dependencies")) return;
    if (Object.hasOwn(obj, "dependentRequired") || Object.hasOwn(obj, "dependentSchemas")) {
      r.push(p + " dependency collision");
      return;
    }
    if (!obj.dependencies || typeof obj.dependencies !== 'object' || Array.isArray(obj.dependencies)) {
      r.push(p + ' malformed dependencies');
      return;
    }
    const rows = Object.entries(obj.dependencies);
    const needs = rows.filter(([, v]) => Array.isArray(v));
    const rules = rows.filter(([, v]) => !Array.isArray(v));
    if (needs.length) obj.dependentRequired = Object.fromEntries(needs);
    if (rules.length) obj.dependentSchemas = Object.fromEntries(rules);
    delete obj.dependencies;
    c.push(p + " dependencies");
  };
  const obj = { ...node };
  tuple(obj, path, changes, risks);
  deps(obj, path, changes, risks);
  return obj;
}

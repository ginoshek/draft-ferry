export function makeBrief(row, variants, changes, risks) {
  const obj = {
    baseline: {
      old: row.old,
      naive: row.naive,
      candidate: row.candidate,
      expected: row.expected
    },
    changes: changes.slice(0, 3).map(x => x.slice(0, 60)),
    risks: risks.slice(0, 3).map(x => x.slice(0, 60)),
    options: Object.fromEntries(variants.map((v, i) => ['p' + i, v.label.slice(0, 64)]))
  };
  return { brief: JSON.stringify(obj) };
}

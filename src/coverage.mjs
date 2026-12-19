export function grade(rows, risks) {
  const nullableBoolean = value => typeof value === 'boolean' || value === null;
  if (!rows.every(row => row && [row.old, row.candidate, row.naive, row.expected].every(nullableBoolean))) {
    throw new TypeError('Incomplete validator evidence');
  }
  const total = rows.length;
  const labeled = rows.filter(r => typeof r.expected === "boolean").length;
  const baselineErrors = rows.filter(r => r.old === null).length;
  const candidateErrors = rows.filter(r => r.candidate === null).length;
  const contradictions = rows.filter(r => r.old !== null && typeof r.expected === "boolean" && r.old !== r.expected).length;
  const drift = rows.filter(r => r.old !== null && r.candidate !== null && r.old !== r.candidate).length;
  const rescued = rows.filter(r => r.old !== null && r.old === r.candidate && r.naive !== r.old).length;
  const accepted = rows.filter(r => r.old === true).length;
  const rejected = rows.filter(r => r.old === false).length;

  const calc = {
    total,
    labeled,
    baselineErrors,
    candidateErrors,
    contradictions,
    drift,
    rescued,
    accepted,
    rejected
  };

  const blockers = ['baselineErrors', 'candidateErrors', 'contradictions', 'drift'];
  const reasons = [...new Set([...risks, ...blockers.filter(k => calc[k] > 0)])];
  if (!total) reasons.push('untested');
  if (reasons.length) return { decision: 'hold', reasons, calc };
  const covered = labeled > 0 && accepted > 0 && rejected > 0;
  return { decision: covered ? 'review' : 'sample', reasons, calc };
}

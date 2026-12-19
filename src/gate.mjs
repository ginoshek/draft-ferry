const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const block = reason => ({ pass: false, reason });

export function assessGate(facts, revision) {
  const { analysis, projectStatus } = facts ?? {};
  if (!sha(revision)) return block('Missing source revision');
  if (analysis?.revision !== revision) return block('No matching analysis');
  if (analysis.branch !== 'main') return block('Different branch');
  if (!analysis.key || !analysis.project) return block('Incomplete analysis');
  if (projectStatus?.status !== 'OK') return block('Quality gate is not green');
  if (projectStatus.ignoredConditions) return block('Uncomputed conditions');
  const conditions = projectStatus.conditions;
  if (!Array.isArray(conditions) || conditions.length === 0) return block('No reported gate conditions');
  if (conditions.some(c => !c?.metricKey || c.status !== 'OK')) return block('Unverified condition');
  return { pass: true, reason: 'Main passed for the requested revision' };
}

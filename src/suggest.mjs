export function instruction(available, facts) {
  return [
    'A draft-07 $ref ignored adjacent assertions. 2020-12 now applies them.',
    'Propose removing only adjacent assertions needed to restore the earlier decision.',
    'Observed validator decisions ' + JSON.stringify(facts),
    'Allowed JSON pointers ' + JSON.stringify(available),
    'Output only one compact JSON object. Key remove must be a nonempty array of exact allowed pointers. Key why must be one sentence. No prose or fences.'
  ].join('\n');
}

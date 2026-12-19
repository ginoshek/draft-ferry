export function decide(gate, groups) {
  const result = [];
  for (const group of groups) {
    const { id, planned, completed, omitted, verdict } = group;
    if (completed !== planned || planned < 1 || omitted !== 0) {
      result.push({ id, action: 'withheld', reason: 'pending evidence' });
    } else if (verdict.decision !== 'review') {
      result.push({ id, action: 'withheld', reason: verdict.decision });
    } else if (gate.pass !== true) {
      result.push({ id, action: 'withheld', reason: gate.reason });
    } else {
      result.push({ id, action: 'propose', reason: 'human review' });
    }
  }
  return result;
}

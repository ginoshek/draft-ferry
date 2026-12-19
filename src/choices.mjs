function parseChoice(raw) {
  if (typeof raw !== 'string' || raw.length > 4000) return null;
  const body = raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/```$/,'');
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export function pick(raw, allowed, excluded = []) {
  const options = allowed.filter(id => !excluded.includes(id));
  const response = parseChoice(raw);
  const probe = response?.probe;
  if (typeof probe !== 'string' || !options.includes(probe)) {
    return {probe: options[0] ?? null, reason: 'No valid unused choice', fallback: true};
  }
  const text = response.why ?? response.next;
  const reason = typeof text === 'string' ? text.trim().slice(0, 160) : '';
  return {probe,reason,fallback:false};
}

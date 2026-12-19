export function parseAdvice(raw, allowed) {
  try {
    const body = raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\x60\x60\x60$/,'');
    const data = JSON.parse(body);
    const list = data?.remove;
    if (!Array.isArray(list) || list.length < 1 || list.length > 12) return null;
    if (new Set(list).size !== list.length) return null;
    if (!list.every(p => typeof p === 'string' && allowed.includes(p))) return null;
    const why = typeof data.why === 'string' ? data.why.trim().slice(0,160) : '';
    return { remove: list, why };
  } catch {
    return null;
  }
}

import { parseArgs } from 'node:util';

const options = { extend: { type: 'boolean', default: false } };
for (const name of ['sample','store','suite','endpoint','model','out','tirion','sonar','minutes','limit']) {
  options[name] = { type: 'string' };
}

export function argumentsFor(args) {
  const { values: v } = parseArgs({ args, options });
  for (const f of ['out','endpoint','model']) {
    if (!v[f]) throw new Error('Missing required argument ' + f);
  }
  if (Boolean(v.sample) === Boolean(v.store || v.suite)) {
    throw new Error('Choose one sample or one or both collections');
  }
  const minutes = Number(v.minutes ?? 390);
  const limit = Number(v.limit ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) {
    throw new Error('Minutes must be positive and at most 1440');
  }
  if (!Number.isSafeInteger(limit) || limit <= 0) throw new Error('Invalid limit');
  return { ...v, limit, budget: minutes * 60000 };
}

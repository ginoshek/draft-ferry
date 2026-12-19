import { workspace } from './workspace.mjs';
import { isAbsolute } from 'node:path';
import { parseArgs } from 'node:util';

const options = { tirion: { type:'boolean', default:false }, extend: { type: 'boolean', default: false } };
for (const name of ['sample','store','suite','endpoint','model','run','sonar','minutes','limit']) {
  options[name] = { type: 'string' };
}

export function argumentsFor(args) {
  const { values: v } = parseArgs({ args, options });
  for (const f of ['run','endpoint','model']) {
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
  const tirion = v.tirion ? process.env.DRAFT_FERRY_TIRION : null;
  if (v.tirion && (!tirion || !isAbsolute(tirion))) throw new Error('Set DRAFT_FERRY_TIRION to an absolute CLI path');
  return { ...v, out:workspace(v.run), tirion, limit, budget: minutes * 60000 };
}

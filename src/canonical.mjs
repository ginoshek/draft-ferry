import { codeUnitOrder } from './order.mjs';

export function canonical(v) {
  if (typeof v === 'number' && !Number.isFinite(v)) {
    throw new TypeError('Invalid number');
  }
  if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
    return JSON.stringify(v);
  }
  if (Array.isArray(v)) {
    return '[' + v.map(canonical).join(',') + ']';
  }
  if (typeof v === 'object') {
    return '{' + Object.keys(v).sort(codeUnitOrder).map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  }
  throw new TypeError('Unsupported type');
}

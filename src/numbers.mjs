import { significant } from './order.mjs';

export function decimal(text) {
  const [base, e = '0'] = text.toLowerCase().split('e');
  const sign = base.startsWith('-') ? '-' : '';
  const [units, fraction = ''] = base.replace('-', '').split('.');
  const digits = (units + fraction).replace(/^0+/, '');
  if (!digits) return '0';
  const core = significant(digits);
  const power = Number(e) - fraction.length + (digits.length - core.length);
  return sign + core + 'e' + power;
}

export function parseInput(text) {
  let rounded = false;
  const data = JSON.parse(text.replace(/^\uFEFF/, ''), (key, value, ctx) => {
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new RangeError('Nonfinite input');
      if (decimal(ctx.source) !== decimal(JSON.stringify(value))) rounded = true;
    }
    return value;
  });
  return { data, rounded };
}

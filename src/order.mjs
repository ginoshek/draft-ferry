export function codeUnitOrder(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function significant(digits) {
  let end = digits.length;
  while (end > 0 && digits.charCodeAt(end - 1) === 48) end--;
  return digits.slice(0, end);
}

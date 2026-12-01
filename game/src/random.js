export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let n = Math.imul(state ^ state >>> 15, state | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
export function parseSeed(params) {
  const value = params.get('seed');
  return value !== null && /^-?\d+$/.test(value) ? Number(value) >>> 0 : 7;
}

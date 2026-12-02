// Decorative, deterministic price action. Never reads or writes market/account data.
export const STEPS = [
  0.72, 0.58, -0.36, 0.86, 0.48, -0.3, 1.14, -0.52, 0.68, 0.58,
];
const cycleGain = STEPS.reduce((sum, step) => sum + step, 0);
export function openAt(index: number) {
  const cycle = Math.floor(index / STEPS.length);
  const offset = ((index % STEPS.length) + STEPS.length) % STEPS.length;
  return (
    cycle * cycleGain +
    STEPS.slice(0, offset).reduce((sum, step) => sum + step, 0)
  );
}
export function candleAt(index: number, progress = 1) {
  const phase = ((index % STEPS.length) + STEPS.length) % STEPS.length;
  const open = openAt(index);
  const target = STEPS[phase];
  const p = Math.max(0, Math.min(1, progress));
  const close =
    open +
    target * p +
    Math.sin(p * Math.PI * 6) * Math.sin(p * Math.PI) * 0.13;
  return {
    open,
    close,
    high: Math.max(open, close) + 0.26 * p,
    low: Math.min(open, close) - 0.18 * p,
    bullish: close >= open,
    phase,
  };
}

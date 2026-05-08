export type MetricsInput = {
  correct: number;
  wrong: number;
  elapsedSec: number;
};

export function clampNonNegative(n: number) {
  return n < 0 ? 0 : n;
}

export function computeNTPM(input: MetricsInput) {
  const elapsed = input.elapsedSec > 0 ? input.elapsedSec : 0;
  if (elapsed === 0) return 0;

  const net = input.correct - input.wrong;
  return clampNonNegative((net / elapsed) * 60);
}

export function computeBPS(ntpm: number, gridSize: number) {
  const cells = Math.max(0, Math.floor(gridSize)) ** 2;
  if (cells <= 1) return 0;
  const bitsPerSelection = Math.log2(cells);
  return (clampNonNegative(ntpm) / 60) * bitsPerSelection;
}


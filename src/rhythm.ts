/** Polyrhythm math: where two pulse streams meet, and a printable grid of one or more cycles. */

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);

export interface Grid {
  /** Pulses before both voices attack together again. */
  cycle: number;
  top: string;
  bottom: string;
  together: string;
  /** Pulse numbers that start each cycle, from 0. */
  cycleStarts: number[];
}

/**
 * Lay out `steps` pulses of voice A every `a` pulses against voice B every `b`.
 * A `|` separates each full cycle so the shared downbeat is easy to see.
 */
export const grid = (a: number, b: number, steps: number): Grid => {
  for (const [name, n] of [["a", a], ["b", b], ["steps", steps]] as const) {
    if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a positive integer.`);
  }
  const cycle = lcm(a, b);
  const top: string[] = [];
  const bottom: string[] = [];
  const together: string[] = [];
  const cycleStarts: number[] = [];
  for (let t = 0; t < steps; t += 1) {
    if (t > 0 && t % cycle === 0) {
      top.push("|");
      bottom.push("|");
      together.push("|");
    }
    if (t % cycle === 0) cycleStarts.push(t);
    const hitA = t % a === 0;
    const hitB = t % b === 0;
    top.push(hitA ? "●" : "·");
    bottom.push(hitB ? "○" : "·");
    together.push(hitA && hitB ? "!" : " ");
  }
  return { cycle, top: top.join(""), bottom: bottom.join(""), together: together.join(""), cycleStarts };
};

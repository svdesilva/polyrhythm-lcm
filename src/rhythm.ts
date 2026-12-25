/** Polyrhythm math: where two pulse streams meet, and a printable grid of one or more cycles. */

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);

export interface Grid {
  /** Pulses before both voices attack together again. */
  cycle: number;
  top: string;
  bottom: string;
  together: string;
  /** The resultant: a mark wherever either voice attacks, the rhythm you hear from both hands. */
  resultant: string;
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
  const resultant: string[] = [];
  const cycleStarts: number[] = [];
  for (let t = 0; t < steps; t += 1) {
    if (t > 0 && t % cycle === 0) {
      top.push("|");
      bottom.push("|");
      together.push("|");
      resultant.push("|");
    }
    if (t % cycle === 0) cycleStarts.push(t);
    const hitA = t % a === 0;
    const hitB = t % b === 0;
    top.push(hitA ? "●" : "·");
    bottom.push(hitB ? "○" : "·");
    together.push(hitA && hitB ? "!" : " ");
    resultant.push(hitA || hitB ? "◆" : "·");
  }
  return {
    cycle,
    top: top.join(""),
    bottom: bottom.join(""),
    together: together.join(""),
    resultant: resultant.join(""),
    cycleStarts,
  };
};

/**
 * Schillinger's resultant rhythm: the durations, in pulses, between successive attacks of
 * either voice over one full cycle. 3 against 2 gives 2-1-1-2; 4 against 3 gives 3-1-2-2-1-3.
 * The durations always sum to lcm(a, b) and read the same backwards.
 */
export const resultant = (a: number, b: number): number[] => {
  for (const [name, n] of [["a", a], ["b", b]] as const) {
    if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a positive integer.`);
  }
  const cycle = lcm(a, b);
  const attacks: number[] = [];
  for (let t = 0; t < cycle; t += 1) if (t % a === 0 || t % b === 0) attacks.push(t);
  return attacks.map((t, i) => (attacks[i + 1] ?? cycle) - t);
};

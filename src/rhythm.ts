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

/** Least common multiple of any number of positive integers. */
export const lcmAll = (ns: number[]): number => ns.reduce((acc, n) => lcm(acc, n), 1);

/** Glyphs for up to four voices, in order. */
export const GLYPHS = ["●", "○", "◆", "◇"] as const;

export interface Layers {
  /** Pulses in one bar: the least common multiple of the beat counts. */
  cycle: number;
  /** Pulses between attacks, per voice (cycle / beats). */
  every: number[];
  /** One row per voice across every bar, `|` between bars. */
  rows: string[];
  /** `!` where every voice attacks together, `:` where at least two do, space otherwise. */
  together: string;
  /** Per voice, whether it attacks on each pulse of one bar. */
  hits: boolean[][];
}

/**
 * The musical reading of "a against b": `beats[i]` evenly spaced attacks for voice i in the
 * same bar. "3:4" is three notes in one voice against four in the other over a 12-pulse bar;
 * "3:4:5" adds a third voice over 60 pulses. Prints `cycles` bars.
 */
export const layers = (beats: number[], cycles = 2): Layers => {
  if (beats.length < 2 || beats.length > GLYPHS.length) throw new Error(`Give between 2 and ${GLYPHS.length} voices.`);
  for (const b of beats) {
    if (!Number.isInteger(b) || b <= 0) throw new Error("Beat counts must be positive integers.");
  }
  if (!Number.isInteger(cycles) || cycles <= 0) throw new Error("cycles must be a positive integer.");
  const cycle = lcmAll(beats);
  const every = beats.map((b) => cycle / b);
  const hits = every.map((e) => Array.from({ length: cycle }, (_, t) => t % e === 0));
  const rows = beats.map(() => [] as string[]);
  const together: string[] = [];
  for (let t = 0; t < cycles * cycle; t += 1) {
    if (t > 0 && t % cycle === 0) {
      rows.forEach((r) => r.push("|"));
      together.push("|");
    }
    const p = t % cycle;
    let count = 0;
    hits.forEach((h, v) => {
      rows[v]!.push(h[p] ? GLYPHS[v]! : "·");
      if (h[p]) count += 1;
    });
    together.push(count === beats.length ? "!" : count >= 2 ? ":" : " ");
  }
  return { cycle, every, rows: rows.map((r) => r.join("")), together: together.join(""), hits };
};

/** Parse "3:4" or "3:4:5" into beat counts. */
export const parseRatio = (raw: string): number[] => {
  if (!/^\d+(:\d+)+$/.test(raw.trim())) throw new Error(`Expected beat counts like 3:4 or 3:4:5, got "${raw}".`);
  return raw.trim().split(":").map(Number);
};

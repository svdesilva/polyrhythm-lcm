/**
 * Euclidean rhythms (Toussaint, 2005): k onsets spread as evenly as possible over n pulses,
 * using Bjorklund's algorithm. Many traditional rhythms fall out of it: E(3,8) is the Cuban
 * tresillo, E(5,8) the cinquillo, E(7,12) the West African bell pattern.
 */

/**
 * Bjorklund's algorithm: start with k one-pulse onset groups and n - k rest groups, then keep
 * appending the remainder groups onto the front groups (the same steps as Euclid's gcd) until
 * at most one remainder group is left. Returns n booleans, `true` for an onset; the pattern
 * always starts on an onset when k > 0.
 */
export const euclidean = (k: number, n: number): boolean[] => {
  if (!Number.isInteger(n) || n <= 0) throw new Error("n must be a positive integer.");
  if (!Number.isInteger(k) || k < 0 || k > n) throw new Error("k must be an integer from 0 to n.");
  if (k === 0) return new Array<boolean>(n).fill(false);
  let front: boolean[][] = Array.from({ length: k }, () => [true]);
  let rest: boolean[][] = Array.from({ length: n - k }, () => [false]);
  // Distribute at least once, so that E(3,4) is x.xx (not xxx.), then until one group remains.
  while (rest.length > 0) {
    const m = Math.min(front.length, rest.length);
    const merged = front.slice(0, m).map((g, i) => [...g, ...rest[i]!]);
    rest = front.length > m ? front.slice(m) : rest.slice(m);
    front = merged;
    if (rest.length <= 1) break;
  }
  return [...front, ...rest].flat();
};

/** Rotate a pattern left by `r` pulses, so the result starts at pulse r of the original. */
export const rotate = <T>(pattern: T[], r: number): T[] => {
  const n = pattern.length;
  if (n === 0) return [];
  if (!Number.isInteger(r)) throw new Error("rotation must be an integer.");
  const s = ((r % n) + n) % n;
  return [...pattern.slice(s), ...pattern.slice(0, s)];
};

/** Pulse numbers (from 0) that carry an onset. */
export const onsets = (pattern: boolean[]): number[] =>
  pattern.flatMap((hit, i) => (hit ? [i] : []));

/**
 * Inter-onset intervals, wrapping round the cycle: the "3-3-2" that names the tresillo.
 * Empty when there are no onsets; a single onset lasts the whole cycle.
 */
export const intervals = (pattern: boolean[]): number[] => {
  const at = onsets(pattern);
  return at.map((t, i) => (i + 1 < at.length ? at[i + 1]! : at[0]! + pattern.length) - t);
};

/** Print a pattern with `x` for onsets and `.` for rests, the notation used by Toussaint. */
export const show = (pattern: boolean[], hit = "x", rest = "."): string =>
  pattern.map((p) => (p ? hit : rest)).join("");

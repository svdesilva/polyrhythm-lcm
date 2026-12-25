/**
 * Rhythms as necklaces: a cyclic pattern heard from a different downbeat is the same
 * necklace (Toussaint), and one played backwards is the same bracelet. This module parses
 * patterns in three notations, finds a canonical rotation, and compares two rhythms.
 */

import { euclidean, intervals, onsets, rotate } from "./euclidean.js";

/**
 * Parse a rhythm from `x..x..x.` (onsets `x`, `X` or `●`; rests `.`, `-` or `·`),
 * from its durations `3-3-2`, or from `E(k,n)` / `E(k,n,rotation)`.
 */
export const parsePattern = (raw: string): boolean[] => {
  const s = raw.trim();
  const e = /^E\(\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(-?\d+)\s*)?\)$/i.exec(s);
  if (e) return rotate(euclidean(Number(e[1]), Number(e[2])), Number(e[3] ?? 0));
  if (/^\d+(-\d+)*$/.test(s)) {
    const gaps = s.split("-").map(Number);
    if (gaps.some((g) => g <= 0)) throw new Error(`Durations must be positive: ${s}`);
    return gaps.flatMap((g) => [true, ...new Array<boolean>(g - 1).fill(false)]);
  }
  if (/^[xX●.\-·]+$/.test(s)) return [...s].map((c) => "xX●".includes(c));
  throw new Error(`Cannot read a rhythm from "${raw}": use x..x..x., durations like 3-3-2, or E(3,8).`);
};

const compareLex = (a: number[], b: number[]): number => {
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return a.length - b.length;
};

/**
 * The rotation that starts on an onset and has the lexicographically smallest sequence of
 * durations (shortest gaps first): one representative per necklace. A pattern with no
 * onsets is its own canonical form.
 */
export const canonicalRotation = (pattern: boolean[]): number => {
  let best: number | undefined;
  let bestGaps: number[] | undefined;
  for (const start of onsets(pattern)) {
    const gaps = intervals(rotate(pattern, start));
    if (bestGaps === undefined || compareLex(gaps, bestGaps) < 0) {
      best = start;
      bestGaps = gaps;
    }
  }
  return best ?? 0;
};

export const canonical = (pattern: boolean[]): boolean[] => rotate(pattern, canonicalRotation(pattern));

/** The pulses r such that rotating `a` left by r gives `b`; empty when they are different necklaces. */
export const rotationsTo = (a: boolean[], b: boolean[]): number[] => {
  if (a.length !== b.length) return [];
  const key = b.join(",");
  return Array.from({ length: a.length }, (_, r) => r).filter((r) => rotate(a, r).join(",") === key);
};

/** The pattern played backwards, kept on the same grid. */
export const mirror = (pattern: boolean[]): boolean[] => [...pattern].reverse();

/** A rhythm that is a rotation of E(k, n) for its own k and n: "maximally even". */
export const isEuclidean = (pattern: boolean[]): boolean =>
  rotationsTo(euclidean(onsets(pattern).length, pattern.length), pattern).length > 0;

export type Relation = "identical" | "rotation" | "reflection" | "different";

export interface Comparison {
  relation: Relation;
  /** For rotations: the smallest left rotation of the first pattern that gives the second. */
  rotation?: number;
  /** For reflections: the smallest left rotation of the first pattern's mirror that gives the second. */
  mirrorRotation?: number;
  /** The rhythm is the same necklace as its own mirror (its durations read the same backwards). */
  symmetric: [boolean, boolean];
}

/** How two rhythms on grids of the same length relate as necklaces and bracelets. */
export const compare = (a: boolean[], b: boolean[]): Comparison => {
  if (a.length === 0 || b.length === 0) throw new Error("A rhythm needs at least one pulse.");
  const symmetric: [boolean, boolean] = [rotationsTo(a, mirror(a)).length > 0, rotationsTo(b, mirror(b)).length > 0];
  if (a.length !== b.length) return { relation: "different", symmetric };
  if (a.join(",") === b.join(",")) return { relation: "identical", rotation: 0, symmetric };
  const [rotation] = rotationsTo(a, b);
  if (rotation !== undefined) return { relation: "rotation", rotation, symmetric };
  const [mirrorRotation] = rotationsTo(mirror(a), b);
  if (mirrorRotation !== undefined) return { relation: "reflection", mirrorRotation, symmetric };
  return { relation: "different", symmetric };
};

import { test } from "node:test";
import assert from "node:assert/strict";
import { euclidean, intervals, onsets, rotate, show } from "../src/euclidean.js";
import { gcd } from "../src/rhythm.js";

const E = (k: number, n: number): string => show(euclidean(k, n));

test("matches the traditional rhythms in Toussaint's table", () => {
  // Godfried Toussaint, "The Euclidean Algorithm Generates Traditional Musical Rhythms" (2005).
  const table: [number, number, string][] = [
    [2, 3, "x.x"],
    [2, 5, "x.x.."],
    [3, 4, "x.xx"],
    [3, 5, "x.x.x"],
    [3, 7, "x.x.x.."],
    [3, 8, "x..x..x."], // tresillo
    [4, 7, "x.x.x.x"],
    [4, 9, "x.x.x.x.."],
    [4, 11, "x..x..x..x."],
    [5, 6, "x.xxxx"],
    [5, 7, "x.xx.xx"],
    [5, 8, "x.xx.xx."], // cinquillo
    [5, 9, "x.x.x.x.x"],
    [5, 11, "x.x.x.x.x.."],
    [5, 12, "x..x.x..x.x."],
    [5, 16, "x..x..x..x..x..."], // bossa nova necklace
    [7, 8, "x.xxxxxx"],
    [7, 12, "x.xx.x.xx.x."], // West African bell
    [7, 16, "x..x.x.x..x.x.x."],
    [9, 16, "x.xx.x.x.xx.x.x."],
    [11, 24, "x..x.x.x.x.x..x.x.x.x.x."],
    [13, 24, "x.xx.x.x.x.x.xx.x.x.x.x."],
  ];
  for (const [k, n, want] of table) assert.equal(E(k, n), want, `E(${k},${n})`);
});

test("the tresillo is 3-3-2", () => {
  assert.deepEqual(intervals(euclidean(3, 8)), [3, 3, 2]);
  assert.deepEqual(onsets(euclidean(3, 8)), [0, 3, 6]);
});

test("every pattern has n pulses, k onsets, and starts on an onset", () => {
  for (let n = 1; n <= 24; n++) {
    for (let k = 0; k <= n; k++) {
      const p = euclidean(k, n);
      assert.equal(p.length, n);
      assert.equal(onsets(p).length, k);
      if (k > 0) assert.equal(p[0], true, `E(${k},${n})`);
    }
  }
});

test("onsets are maximally even: gaps differ by at most one pulse", () => {
  for (let n = 1; n <= 24; n++) {
    for (let k = 1; k <= n; k++) {
      const gaps = intervals(euclidean(k, n));
      assert.equal(gaps.reduce((s, g) => s + g, 0), n);
      assert.ok(gaps.every((g) => g === Math.floor(n / k) || g === Math.ceil(n / k)), `E(${k},${n}) gave ${gaps}`);
    }
  }
});

test("when k and n share a factor d, the pattern repeats d times", () => {
  // E(6,8) is E(3,4) twice; E(4,12) is E(1,3) four times.
  assert.equal(E(6, 8), "x.xxx.xx");
  assert.equal(E(4, 12), "x..x..x..x..");
  for (let n = 2; n <= 24; n++) {
    for (let k = 1; k <= n; k++) {
      const d = gcd(k, n);
      const p = euclidean(k, n);
      // Periodic every n/d pulses, with the same gaps as the reduced rhythm (possibly rotated).
      assert.deepEqual(rotate(p, n / d), p, `E(${k},${n})`);
      const sorted = (xs: number[]): number[] => [...xs].sort((a, b) => a - b);
      const reduced = intervals(euclidean(k / d, n / d));
      assert.deepEqual(sorted(intervals(p)), sorted(Array.from({ length: d }, () => reduced).flat()), `E(${k},${n})`);
    }
  }
});

test("no onsets and all onsets", () => {
  assert.equal(E(0, 4), "....");
  assert.equal(E(4, 4), "xxxx");
  assert.deepEqual(intervals(euclidean(0, 4)), []);
  assert.deepEqual(intervals(euclidean(1, 4)), [4]);
});

test("rotation starts the cycle on a later pulse", () => {
  const tresillo = euclidean(3, 8);
  assert.equal(show(rotate(tresillo, 3)), "x..x.x..");
  assert.equal(show(rotate(tresillo, -1)), ".x..x..x");
  assert.equal(show(rotate(tresillo, 8)), show(tresillo));
  // Rotating never changes the multiset of gaps, only their order.
  for (let r = 0; r < 8; r++) {
    assert.deepEqual([...intervals(rotate(tresillo, r))].sort(), [2, 3, 3]);
  }
  assert.throws(() => rotate(tresillo, 1.5), /rotation/);
  // The bossa nova clave is E(5,16) started on its third onset.
  assert.equal(show(rotate(euclidean(5, 16), 6)), "x..x..x...x..x..");
  assert.deepEqual(intervals(rotate(euclidean(5, 16), 6)), [3, 3, 4, 3, 3]);
});

test("rejects impossible patterns", () => {
  assert.throws(() => euclidean(3, 0), /n must be/);
  assert.throws(() => euclidean(5, 4), /k must be/);
  assert.throws(() => euclidean(-1, 4), /k must be/);
  assert.throws(() => euclidean(1.5, 4), /k must be/);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { gcd, grid, layers, lcm, lcmAll, parseRatio, resultant } from "../src/rhythm.js";

test("gcd and lcm", () => {
  assert.equal(gcd(12, 18), 6);
  assert.equal(lcm(3, 4), 12);
  assert.equal(lcm(4, 6), 12);
  assert.equal(lcm(5, 5), 5);
});

test("3 against 4 meets every 12 pulses", () => {
  const g = grid(3, 4, 24);
  assert.equal(g.cycle, 12);
  assert.deepEqual(g.cycleStarts, [0, 12]);
  assert.equal(g.top, "●··●··●··●··|●··●··●··●··");
  assert.equal(g.bottom, "○···○···○···|○···○···○···");
  assert.equal(g.together, "!           |!           ");
  assert.equal(g.resultant, "◆··◆◆·◆·◆◆··|◆··◆◆·◆·◆◆··");
});

test("rows stay aligned when a cycle is cut short", () => {
  const g = grid(2, 3, 9);
  assert.equal(g.top.length, g.bottom.length);
  assert.equal(g.top.length, g.together.length);
  assert.equal(g.top.length, g.resultant.length);
  assert.deepEqual(g.cycleStarts, [0, 6]);
});

test("rejects zero, negatives and fractions", () => {
  assert.throws(() => grid(0, 4, 8), /a must be/);
  assert.throws(() => grid(3, -1, 8), /b must be/);
  assert.throws(() => grid(3, 4, 2.5), /steps must be/);
});

test("Schillinger's classic resultants", () => {
  assert.deepEqual(resultant(3, 2), [2, 1, 1, 2]);
  assert.deepEqual(resultant(4, 3), [3, 1, 2, 2, 1, 3]);
  assert.deepEqual(resultant(5, 3), [3, 2, 1, 3, 1, 2, 3]);
  assert.deepEqual(resultant(5, 4), [4, 1, 3, 2, 2, 3, 1, 4]);
  // Order of the voices does not matter.
  assert.deepEqual(resultant(2, 3), resultant(3, 2));
});

test("resultants fill the cycle, read the same backwards, and count both voices once", () => {
  for (let a = 1; a <= 12; a++) {
    for (let b = 1; b <= 12; b++) {
      const r = resultant(a, b);
      const cycle = lcm(a, b);
      assert.equal(r.reduce((s, d) => s + d, 0), cycle, `${a}:${b}`);
      assert.deepEqual([...r].reverse(), r, `${a}:${b}`);
      // Every attack of A and of B, with the shared downbeat counted once.
      assert.equal(r.length, cycle / a + cycle / b - 1, `${a}:${b}`);
    }
  }
});

test("3:4 puts three notes against four in a 12-pulse bar", () => {
  const l = layers([3, 4], 1);
  assert.equal(l.cycle, 12);
  assert.deepEqual(l.every, [4, 3]);
  assert.equal(l.rows[0], "●···●···●···");
  assert.equal(l.rows[1], "○··○··○··○··");
  assert.equal(l.together, "!           ");
});

test("three voices mark pulses where only some meet", () => {
  const l = layers([2, 3, 6], 2);
  assert.equal(l.cycle, 6);
  assert.equal(l.rows[2], "◆◆◆◆◆◆|◆◆◆◆◆◆");
  assert.equal(l.together, "! ::: |! ::: ");
  assert.equal(l.hits.length, 3);
  assert.equal(l.hits[0]!.filter(Boolean).length, 2);
});

test("layers agrees with grid when the reading is swapped", () => {
  // a notes per bar means an attack every cycle / a pulses.
  for (const [a, b] of [[3, 4], [2, 3], [5, 7], [4, 6]] as const) {
    const l = layers([a, b], 2);
    const g = grid(l.every[0]!, l.every[1]!, 2 * l.cycle);
    if (g.cycle === l.cycle) {
      assert.equal(l.rows[0], g.top);
      assert.equal(l.rows[1], g.bottom);
      assert.equal(l.together, g.together);
    }
  }
});

test("the resultant row marks exactly the pulses where either voice plays", () => {
  const g = grid(5, 3, 15);
  const marks = [...g.resultant].flatMap((c, i) => (c === "◆" ? [i] : []));
  assert.deepEqual(marks, [0, 3, 5, 6, 9, 10, 12]);
  let t = 0;
  assert.deepEqual(resultant(5, 3).map((d) => (t += d) - d), marks);
});

test("degenerate resultants", () => {
  assert.deepEqual(resultant(3, 3), [3]);
  assert.deepEqual(resultant(2, 4), [2, 2]);
  assert.deepEqual(resultant(1, 5), [1, 1, 1, 1, 1]);
  assert.throws(() => resultant(0, 3), /a must be/);
  assert.throws(() => resultant(3, 1.5), /b must be/);
});

test("layers and parseRatio validate input", () => {
  assert.deepEqual(parseRatio("3:4:5"), [3, 4, 5]);
  assert.throws(() => parseRatio("3-4"), /like 3:4/);
  assert.throws(() => layers([3]), /between 2 and 4/);
  assert.throws(() => layers([3, 0]), /positive integers/);
  assert.throws(() => layers([3, 4], 0), /cycles/);
  assert.equal(lcmAll([3, 4, 5]), 60);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { gcd, grid, layers, lcm, lcmAll, parseRatio, polyGrid, resultant } from "../src/rhythm.js";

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

test("the LCM of several periods", () => {
  assert.equal(lcmAll([3, 4, 5]), 60);
  assert.equal(lcmAll([2, 4, 8]), 8);
  assert.equal(lcmAll([6, 10, 15]), 30);
  assert.equal(lcmAll([7]), 7);
  assert.equal(lcmAll([]), 1);
});

test("three voices: 2:3:4 and 3:4:5", () => {
  assert.deepEqual(resultant(2, 3, 4), [2, 1, 1, 2, 2, 1, 1, 2]);
  const r = resultant(3, 4, 5);
  // Inclusion-exclusion over 60 pulses: 20 + 15 + 12 - 5 - 4 - 3 + 1 attacks.
  assert.equal(r.length, 36);
  assert.equal(r.reduce((s, d) => s + d, 0), 60);
  assert.deepEqual(r.slice(0, 8), [3, 1, 1, 1, 2, 1, 1, 2]);
  // Adding a voice that divides another changes nothing.
  assert.deepEqual(resultant(3, 4, 2), resultant(3, 4, 2, 4));
});

test("resultants of many voices still fill the cycle and read the same backwards", () => {
  const sets = [[3, 4, 5], [2, 3, 5], [4, 5, 6], [3, 5, 7], [2, 3, 4, 5], [5, 7, 11]];
  for (const voices of sets) {
    const r = resultant(...voices);
    assert.equal(r.reduce((s, d) => s + d, 0), lcmAll(voices), voices.join(":"));
    assert.deepEqual([...r].reverse(), r, voices.join(":"));
    // No attack is counted twice, however many voices land on it.
    const attacks = new Set<number>();
    for (const n of voices) for (let t = 0; t < lcmAll(voices); t += n) attacks.add(t);
    assert.equal(r.length, attacks.size, voices.join(":"));
  }
});

test("a three-voice grid marks each voice, the full coincidences and the partial ones", () => {
  const g = polyGrid([3, 4, 5], 60);
  assert.equal(g.cycle, 60);
  assert.deepEqual(g.cycleStarts, [0]);
  assert.equal(g.rows.length, 3);
  assert.equal(g.rows[0]!.slice(0, 12), "●··●··●··●··");
  assert.equal(g.rows[1]!.slice(0, 12), "○···○···○···");
  assert.equal(g.rows[2]!.slice(0, 10), "◐····◐····");
  const marks = (row: string, mark: string): number[] => [...row].flatMap((c, i) => (c === mark ? [i] : []));
  // All three voices only meet on the downbeat; pairs meet at the pairwise LCMs.
  assert.deepEqual(marks(g.together, "!"), [0]);
  assert.deepEqual(marks(g.together, "2"), [12, 15, 20, 24, 30, 36, 40, 45, 48]);
  assert.deepEqual(marks(g.together, "3"), []);
  assert.deepEqual(marks(g.resultant, "◆").length, 36);
  for (const row of [...g.rows, g.together, g.resultant]) assert.equal([...row].length, 60);
});

test("a four-voice grid counts triple coincidences too, and cycles still line up", () => {
  const g = polyGrid([2, 3, 4, 6], 24);
  assert.equal(g.cycle, 12);
  assert.deepEqual(g.cycleStarts, [0, 12]);
  // Pulse 6 is shared by the 2, 3 and 6 voices; pulses 4 and 8 by the 2 and 4 voices.
  assert.equal(g.together, "!   2 3 2   |!   2 3 2   ");
  assert.equal(g.rows[3], "◑·····◑·····|◑·····◑·····");
});

test("the two-voice grid is the two-voice case of the general one", () => {
  const two = grid(5, 3, 30);
  const many = polyGrid([5, 3], 30);
  assert.equal(two.top, many.rows[0]);
  assert.equal(two.bottom, many.rows[1]);
  assert.equal(two.together, many.together);
  assert.equal(two.resultant, many.resultant);
  assert.deepEqual(two.cycleStarts, many.cycleStarts);
});

test("voice counts and values are checked", () => {
  assert.throws(() => polyGrid([3], 6), /at least two voices/);
  assert.throws(() => resultant(3), /at least two voices/);
  assert.throws(() => polyGrid([2, 3, 4, 5, 6, 7, 8, 9, 10], 6), /At most 8 voices/);
  assert.throws(() => polyGrid([3, 4, 0], 6), /c must be/);
  assert.throws(() => resultant(3, 4, 2.5), /c must be/);
  assert.throws(() => polyGrid([3, 4, 5], 0), /steps must be/);
});

test("layers and parseRatio validate input", () => {
  assert.deepEqual(parseRatio("3:4:5"), [3, 4, 5]);
  assert.throws(() => parseRatio("3-4"), /like 3:4/);
  assert.throws(() => layers([3]), /between 2 and 4/);
  assert.throws(() => layers([3, 0]), /positive integers/);
  assert.throws(() => layers([3, 4], 0), /cycles/);
  assert.equal(lcmAll([3, 4, 5]), 60);
});

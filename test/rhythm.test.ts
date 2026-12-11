import { test } from "node:test";
import assert from "node:assert/strict";
import { gcd, grid, lcm } from "../src/rhythm.js";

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
});

test("rows stay aligned when a cycle is cut short", () => {
  const g = grid(2, 3, 9);
  assert.equal(g.top.length, g.bottom.length);
  assert.equal(g.top.length, g.together.length);
  assert.deepEqual(g.cycleStarts, [0, 6]);
});

test("rejects zero, negatives and fractions", () => {
  assert.throws(() => grid(0, 4, 8), /a must be/);
  assert.throws(() => grid(3, -1, 8), /b must be/);
  assert.throws(() => grid(3, 4, 2.5), /steps must be/);
});

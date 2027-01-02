// The browser module must print exactly what the TypeScript library (and so the CLI) prints.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as web from "../../site/rhythm.js";
import * as lib from "../../src/rhythm.ts";

const outcome = (fn) => {
  try {
    return { ok: fn() };
  } catch (e) {
    return { err: e.message };
  }
};

test("gcd, lcm and lcmAll agree", () => {
  for (let a = 1; a <= 16; a += 1) {
    for (let b = 1; b <= 16; b += 1) {
      assert.equal(web.gcd(a, b), lib.gcd(a, b));
      assert.equal(web.lcm(a, b), lib.lcm(a, b));
      assert.equal(web.lcmAll([a, b, 5]), lib.lcmAll([a, b, 5]));
    }
  }
});

test("grid agrees for every pair up to 12 and several lengths", () => {
  for (let a = 1; a <= 12; a += 1) {
    for (let b = 1; b <= 12; b += 1) {
      for (const steps of [1, 7, lib.lcm(a, b), 2 * lib.lcm(a, b) + 3]) {
        assert.deepEqual(web.grid(a, b, steps), lib.grid(a, b, steps), `${a} ${b} ${steps}`);
      }
    }
  }
});

test("layers agrees for two and three voices", () => {
  for (let a = 1; a <= 9; a += 1) {
    for (let b = 1; b <= 9; b += 1) {
      assert.deepEqual(web.layers([a, b]), lib.layers([a, b]));
      for (const c of [2, 5, 7]) assert.deepEqual(web.layers([a, b, c], 1), lib.layers([a, b, c], 1));
    }
  }
});

test("errors agree", () => {
  for (const args of [[0, 4, 8], [3, -1, 8], [3, 4, 2.5]]) {
    assert.deepEqual(outcome(() => web.grid(...args)), outcome(() => lib.grid(...args)));
  }
  for (const args of [[[3]], [[3, 0]], [[3, 4], 0], [[1, 2, 3, 4, 5]]]) {
    assert.deepEqual(outcome(() => web.layers(...args)), outcome(() => lib.layers(...args)));
  }
  for (const raw of ["3:4", " 3:4:5 ", "3-4", "3", ":4", "3:4:"]) {
    assert.deepEqual(outcome(() => web.parseRatio(raw)), outcome(() => lib.parseRatio(raw)));
  }
});

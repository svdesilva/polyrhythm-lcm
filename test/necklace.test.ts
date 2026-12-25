import { test } from "node:test";
import assert from "node:assert/strict";
import { canonical, canonicalRotation, compare, isEuclidean, mirror, parsePattern, rotationsTo } from "../src/necklace.js";
import { euclidean, intervals, rotate, show } from "../src/euclidean.js";

const p = parsePattern;

test("patterns parse from x/. strings, from durations and from E(k,n[,rotation])", () => {
  assert.equal(show(p("x..x..x.")), "x..x..x.");
  assert.equal(show(p("X--X--X-")), "x..x..x.");
  assert.equal(show(p("●··●··●·")), "x..x..x.");
  assert.equal(show(p("3-3-2")), "x..x..x.");
  assert.equal(show(p("1")), "x");
  assert.equal(show(p("E(3,8)")), "x..x..x.");
  assert.equal(show(p("E(5,16,6)")), show(rotate(euclidean(5, 16), 6)));
  assert.equal(show(p(" e( 3 , 8 , -1 ) ")), ".x..x..x");
  assert.throws(() => p("3-0-2"), /positive/);
  assert.throws(() => p("x..y"), /Cannot read/);
  assert.throws(() => p(""), /Cannot read/);
  assert.throws(() => p("E(9,8)"), /k must be/);
});

test("the canonical rotation starts on an onset with the shortest gaps first", () => {
  assert.equal(show(canonical(p("x..x..x."))), "x.x..x..");
  assert.equal(canonicalRotation(p("x..x..x.")), 6);
  assert.equal(show(canonical(p("3-3-4-3-3"))), "x..x..x..x..x...");
  assert.deepEqual(intervals(canonical(p("3-3-4-2-4"))), [2, 4, 3, 3, 4]);
  // Every rotation of a pattern has the same canonical form.
  const bossa = p("E(5,16,6)");
  for (let r = 0; r < 16; r += 1) assert.equal(show(canonical(rotate(bossa, r))), show(canonical(bossa)), `rotation ${r}`);
  assert.equal(show(canonical(p("...."))), "....");
  assert.equal(canonicalRotation(p("....")), 0);
});

test("rotationsTo finds every rotation carrying one pattern onto another", () => {
  assert.deepEqual(rotationsTo(p("x..x..x."), p("x.x..x..")), [6]);
  assert.deepEqual(rotationsTo(p("x.x.x.x."), p("x.x.x.x.")), [0, 2, 4, 6]);
  assert.deepEqual(rotationsTo(p("x.x.x.x."), p(".x.x.x.x")), [1, 3, 5, 7]);
  assert.deepEqual(rotationsTo(p("x..x..x."), p("x..x..x")), [], "different grid lengths");
  assert.deepEqual(rotationsTo(p("x..x..x."), p("x.x.x...")), []);
});

test("the bossa nova clave is E(5,16) heard from its seventh pulse, and the son clave is not Euclidean at all", () => {
  const c = compare(p("E(5,16)"), p("3-3-4-3-3"));
  assert.equal(c.relation, "rotation");
  assert.equal(c.rotation, 6);
  assert.ok(isEuclidean(p("3-3-4-3-3")));
  assert.ok(isEuclidean(p("x.xx.xx.")), "the cinquillo is E(5,8)");
  assert.ok(isEuclidean(p("x.xx.x.xx.x.")), "the bell pattern is E(7,12)");
  const son = p("3-3-4-2-4");
  assert.equal(isEuclidean(son), false);
  assert.equal(compare(son, p("E(5,16)")).relation, "different");
  assert.equal(compare(son, p("E(5,16,6)")).relation, "different");
});

test("the 2-3 son clave is the 3-2 clave rotated by half a cycle", () => {
  const threeTwo = p("x..x..x...x.x...");
  const twoThree = p("..x.x...x..x..x.");
  const c = compare(threeTwo, twoThree);
  assert.equal(c.relation, "rotation");
  assert.equal(c.rotation, 8);
  // And the clave reads the same backwards: its mirror is a rotation of itself.
  assert.deepEqual(c.symmetric, [true, true]);
  assert.ok(rotationsTo(threeTwo, mirror(threeTwo)).length > 0);
});

test("a chiral rhythm and its mirror are the same bracelet but different necklaces", () => {
  const a = p("1-2-4");
  const b = p("2-1-4");
  assert.equal(compare(a, b).relation, "reflection");
  assert.equal(compare(a, b).mirrorRotation, 3);
  assert.equal(compare(b, a).relation, "reflection");
  assert.deepEqual(compare(a, b).symmetric, [false, false]);
  assert.equal(show(mirror(a)), "...x.xx");
  // Reflecting twice gives the pattern back.
  assert.equal(show(mirror(mirror(a))), show(a));
});

test("identical patterns, different grids and empty input", () => {
  assert.deepEqual(compare(p("x..x..x."), p("3-3-2")), { relation: "identical", rotation: 0, symmetric: [true, true] });
  assert.equal(compare(p("x..x..x."), p("x..x..x")).relation, "different");
  assert.equal(compare(p("x..x..x."), p("x.x.x...")).relation, "different");
  assert.throws(() => compare([], [true]), /at least one pulse/);
});

test("every Euclidean rhythm is Euclidean under every rotation, and only maximally even patterns are", () => {
  for (const [k, n] of [[3, 8], [5, 8], [7, 12], [5, 16], [4, 9], [1, 5], [0, 4], [4, 4]] as const) {
    for (let r = 0; r < n; r += 1) assert.ok(isEuclidean(rotate(euclidean(k, n), r)), `E(${k},${n}) rotated ${r}`);
  }
  assert.equal(isEuclidean(p("xxx.....")), false);
  assert.equal(isEuclidean(p("x.x.x...")), false);
});

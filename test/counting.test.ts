import { test } from "node:test";
import assert from "node:assert/strict";
import { NAMED_SUBDIVISIONS, countingChart, countingRow, defaultBeats, spoken, subdivisionName, syllable } from "../src/counting.js";
import { euclidean, onsets, rotate } from "../src/euclidean.js";

/** The onsets of voice `period` over one LCM cycle of `pulses`. */
const every = (period: number, pulses: number): number[] => Array.from({ length: pulses / period }, (_, i) => i * period);

test("the Eastman syllables for duple, triple, quadruple, sextuple and octuple beats", () => {
  assert.deepEqual(countingRow(8, 4), ["1", "&", "2", "&", "3", "&", "4", "&"]);
  assert.deepEqual(countingRow(12, 4), ["1", "la", "li", "2", "la", "li", "3", "la", "li", "4", "la", "li"]);
  assert.deepEqual(countingRow(8, 2), ["1", "e", "&", "a", "2", "e", "&", "a"]);
  assert.deepEqual(countingRow(12, 2), ["1", "ta", "la", "ta", "li", "ta", "2", "ta", "la", "ta", "li", "ta"]);
  assert.deepEqual(countingRow(8, 1), ["1", "ta", "e", "ta", "&", "ta", "a", "ta"]);
  assert.deepEqual(countingRow(4, 4), ["1", "2", "3", "4"]);
  assert.deepEqual(NAMED_SUBDIVISIONS, [1, 2, 3, 4, 6, 8]);
});

test("subdivisions without standard syllables count their pulses as beat.pulse", () => {
  assert.deepEqual(countingRow(10, 2), ["1", "1.2", "1.3", "1.4", "1.5", "2", "2.2", "2.3", "2.4", "2.5"]);
  assert.equal(syllable(3, 0, 5), "3");
  assert.equal(syllable(3, 4, 5), "3.5");
  assert.equal(syllable(2, 1, 3), "la");
  assert.equal(subdivisionName(3), "triplets");
  assert.equal(subdivisionName(4), "sixteenths");
  assert.equal(subdivisionName(5), "quintuplets");
  assert.equal(subdivisionName(9), "9 pulses per beat");
});

test("3 against 4: the slow hand falls on 1, 2-la, 3-li; 2 against 3 on 1 and 2-&", () => {
  assert.deepEqual(spoken(every(3, 12), 12, 4), ["1", "2", "3", "4"]);
  assert.deepEqual(spoken(every(4, 12), 12, 4), ["1", "2 la", "3 li"]);
  assert.deepEqual(spoken(every(3, 6), 6, 3), ["1", "2 &"]);
  // 5 against 4 as sixteenths: the quintuplet hand lands on 1, 2-e, 3-&, 4-a.
  assert.deepEqual(spoken(every(5, 20), 20, 5), ["1", "2 e", "3 &", "4 a"]);
  // Counted the other way round, 4 against 5 over quintuplets.
  assert.deepEqual(spoken(every(4, 20), 20, 4), ["1", "1.5", "2.4", "3.3", "4.2"]);
});

test("Euclidean rhythms spoken: tresillo, cinquillo, bossa nova and the son clave", () => {
  assert.deepEqual(spoken(onsets(euclidean(3, 8)), 8, 4), ["1", "2 &", "4"]);
  assert.deepEqual(spoken(onsets(euclidean(5, 8)), 8, 4), ["1", "2", "2 &", "3 &", "4"]);
  assert.deepEqual(spoken(onsets(rotate(euclidean(5, 16), 6)), 16, 4), ["1", "1 a", "2 &", "3 &", "4 e"]);
  const sonClave = [0, 3, 6, 10, 12]; // 3-3-4-2-4
  assert.deepEqual(spoken(sonClave, 16, 4), ["1", "1 a", "2 &", "3 &", "4"]);
  // The West African bell pattern E(7,12), x.xx.x.xx.x., over triplets.
  assert.deepEqual(spoken(onsets(euclidean(7, 12)), 12, 4), ["1", "1 li", "2", "2 li", "3 la", "3 li", "4 la"]);
});

test("onsets outside the cycle wrap round", () => {
  assert.deepEqual(spoken([12, 13, -1], 12, 4), ["1", "1 la", "4 li"]);
  assert.deepEqual(spoken([], 12, 4), []);
});

test("the default beat: four if it divides the cycle, else three, else two, else every pulse", () => {
  assert.equal(defaultBeats(8), 4);
  assert.equal(defaultBeats(12), 4);
  assert.equal(defaultBeats(16), 4);
  assert.equal(defaultBeats(6), 3);
  assert.equal(defaultBeats(9), 3);
  assert.equal(defaultBeats(15), 3);
  assert.equal(defaultBeats(10), 2);
  assert.equal(defaultBeats(7), 7);
  assert.equal(defaultBeats(1), 1);
  assert.throws(() => defaultBeats(0));
});

test("beats must divide the cycle", () => {
  assert.throws(() => countingRow(12, 5), /do not divide/);
  assert.throws(() => countingRow(0, 1), /pulses/);
  assert.throws(() => countingRow(12, 0), /beats/);
  assert.throws(() => spoken([0], 12, 5), /do not divide/);
});

test("the practice chart lines up marks under the syllables and spells each voice out", () => {
  const lines = countingChart(
    [
      { name: "A", mark: "●", onsets: every(3, 12) },
      { name: "B", mark: "○", onsets: every(4, 12) },
    ],
    12,
    4,
  );
  assert.deepEqual(lines, [
    "Count : 1  la li 2  la li 3  la li 4  la li",
    "A     : ●  ·  ·  ●  ·  ·  ●  ·  ·  ●  ·  ·",
    "B     : ○  ·  ·  ·  ○  ·  ·  ·  ○  ·  ·  ·",
    "",
    "A plays on: 1, 2, 3, 4",
    "B plays on: 1, 2 la, 3 li",
  ]);
  // Every mark sits in the column of its syllable.
  const col = (line: string, pulse: number): string => line.slice(8).slice(pulse * 3, pulse * 3 + 2).trim();
  for (const p of every(4, 12)) assert.equal(col(lines[2]!, p), "○");
  assert.equal(col(lines[0]!, 4), "la");
});

test("a voice with no onsets plays on nothing; long names widen the labels", () => {
  const lines = countingChart([{ name: "Hat", mark: "x", onsets: [] }], 4, 4);
  assert.equal(lines[0], "Count : 1 2 3 4");
  assert.equal(lines[1], "Hat   : · · · ·");
  assert.equal(lines[3], "Hat plays on: nothing");
});

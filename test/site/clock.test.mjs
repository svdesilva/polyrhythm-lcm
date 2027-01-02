import { test } from "node:test";
import assert from "node:assert/strict";
import { PulseClock, barSeconds, coincidences, layers, scoreBars } from "../../site/rhythm.js";

const close = (a, b) => Math.abs(a - b) < 1e-9;

test("one bar of 3:4 at 60 bpm lasts four seconds, with 3 and 4 evenly spaced attacks", () => {
  const clock = new PulseClock({ beats: [3, 4], bpm: 60, start: 1 });
  assert.equal(barSeconds([3, 4], 60), 4);
  const events = clock.take(5 - 1e-9);
  assert.equal(events.length, 12);
  const times = (v) => events.filter((e) => e.voices.includes(v)).map((e) => e.time - 1);
  assert.ok(times(0).every((t, i) => close(t, (i * 4) / 3)), `voice A ${times(0)}`);
  assert.ok(times(1).every((t, i) => close(t, i)), `voice B ${times(1)}`);
  assert.deepEqual(events[0].voices, [0, 1]);
});

test("take is incremental and never repeats or skips a pulse", () => {
  const clock = new PulseClock({ beats: [2, 3], bpm: 120 });
  const all = [];
  for (let t = 0.025; t < 6; t += 0.025) all.push(...clock.take(t + 0.1));
  all.forEach((e, i) => {
    assert.equal(e.pulse, i % 6);
    if (i) assert.ok(e.time > all[i - 1].time);
  });
});

test("tempo changes apply from the next pulse", () => {
  const clock = new PulseClock({ beats: [3, 4], bpm: 60 });
  clock.take(0.5); // pulses at 0 and 1/3
  clock.setTempo(120);
  const [next, after] = clock.take(1);
  assert.ok(close(next.time, 2 / 3));
  assert.ok(close(after.time - next.time, 1 / 6));
});

test("coincidences and score length", () => {
  assert.deepEqual(coincidences(layers([3, 4]).hits), [{ pulse: 0, voices: 2 }]);
  assert.deepEqual(coincidences(layers([2, 4]).hits), [{ pulse: 0, voices: 2 }, { pulse: 2, voices: 2 }]);
  assert.deepEqual(coincidences(layers([2, 3, 4]).hits), [{ pulse: 0, voices: 3 }, { pulse: 6, voices: 2 }]);
  assert.equal(scoreBars(12), 2);
  assert.equal(scoreBars(60), 1);
  assert.equal(scoreBars(132), 0);
});

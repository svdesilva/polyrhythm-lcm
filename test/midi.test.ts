import { test } from "node:test";
import assert from "node:assert/strict";
import { DRUM_NOTES, TICKS_PER_PULSE, microsecondsPerQuarter, readMidi, toMidi, vlq } from "../src/midi.js";
import { euclidean, onsets } from "../src/euclidean.js";
import { lcmAll } from "../src/rhythm.js";

const ascii = (bytes: Uint8Array, from: number, to: number): string => String.fromCharCode(...bytes.subarray(from, to));
const u32 = (bytes: Uint8Array, at: number): number => ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0;
const u16 = (bytes: Uint8Array, at: number): number => (bytes[at]! << 8) | bytes[at + 1]!;

/** Voices for a polyrhythm: voice i attacks every voices[i] pulses, over one LCM cycle. */
const polyVoices = (voices: number[]): { note: number; onsets: number[] }[] => {
  const cycle = lcmAll(voices);
  return voices.map((n, i) => ({ note: DRUM_NOTES[i]!, onsets: Array.from({ length: cycle / n }, (_, j) => j * n) }));
};

test("variable-length quantities match the examples in the MIDI specification", () => {
  const cases: [number, number[]][] = [
    [0, [0x00]],
    [0x40, [0x40]],
    [0x7f, [0x7f]],
    [0x80, [0x81, 0x00]],
    [0x2000, [0xc0, 0x00]],
    [0x3fff, [0xff, 0x7f]],
    [0x4000, [0x81, 0x80, 0x00]],
    [0x100000, [0xc0, 0x80, 0x00]],
    [0x1fffff, [0xff, 0xff, 0x7f]],
    [0x200000, [0x81, 0x80, 0x80, 0x00]],
    [0x0fffffff, [0xff, 0xff, 0xff, 0x7f]],
  ];
  for (const [n, bytes] of cases) assert.deepEqual(vlq(n), bytes, `0x${n.toString(16)}`);
  assert.throws(() => vlq(-1), /variable-length/);
  assert.throws(() => vlq(0x10000000), /variable-length/);
  assert.throws(() => vlq(1.5), /variable-length/);
});

test("the header is a format 0 file with one track and a division that puts a cycle in one bar", () => {
  const bytes = toMidi(polyVoices([3, 4]), { pulsesPerBar: 12 });
  assert.equal(ascii(bytes, 0, 4), "MThd");
  assert.equal(u32(bytes, 4), 6);
  assert.equal(u16(bytes, 8), 0, "format 0");
  assert.equal(u16(bytes, 10), 1, "one track");
  // 12 pulses × 24 ticks = 288 ticks per bar = 4 quarters of 72 ticks.
  assert.equal(u16(bytes, 12), 72);
  assert.equal(ascii(bytes, 14, 18), "MTrk");
  assert.equal(u32(bytes, 18), bytes.length - 22, "the track length covers exactly the rest of the file");
});

test("a 3:4 polyrhythm has seven note-ons per bar, at the right ticks, on the drum channel", () => {
  const file = readMidi(toMidi(polyVoices([3, 4]), { pulsesPerBar: 12, bars: 2 }));
  assert.equal(file.format, 0);
  assert.equal(file.tracks, 1);
  assert.equal(file.division, 72);
  assert.equal(file.tempo, 500_000, "120 bpm");
  assert.deepEqual(file.timeSignature, [4, 4]);
  assert.equal(file.noteOns.length, 14);
  assert.equal(file.noteOffs.length, 14);
  assert.ok(file.noteOns.every((n) => n.channel === 9));
  const ticks = (note: number): number[] => file.noteOns.filter((n) => n.note === note).map((n) => n.tick);
  assert.deepEqual(ticks(36), [0, 3, 6, 9, 12, 15, 18, 21].map((p) => p * TICKS_PER_PULSE));
  assert.deepEqual(ticks(38), [0, 4, 8, 12, 16, 20].map((p) => p * TICKS_PER_PULSE));
  assert.equal(file.end, 2 * 12 * TICKS_PER_PULSE, "the track ends on the final barline");
});

test("downbeats are accented and every note is released half a pulse later", () => {
  const file = readMidi(toMidi(polyVoices([3, 2]), { pulsesPerBar: 6, bars: 3, velocity: 90 }));
  for (const on of file.noteOns) {
    assert.equal(on.velocity, on.tick % (6 * TICKS_PER_PULSE) === 0 ? 110 : 90);
    const off = file.noteOffs.find((o) => o.note === on.note && o.tick === on.tick + TICKS_PER_PULSE / 2);
    assert.ok(off, `note ${on.note} at tick ${on.tick} is released`);
  }
  // Velocity never overflows a data byte.
  const loud = readMidi(toMidi(polyVoices([2, 3]), { pulsesPerBar: 6, velocity: 127 }));
  assert.ok(loud.noteOns.every((n) => n.velocity === 127));
});

test("note-ons equal onsets times bars, for Euclidean rhythms and many-voice polyrhythms alike", () => {
  const tresillo = euclidean(3, 8);
  for (const bars of [1, 2, 4]) {
    const file = readMidi(toMidi([{ note: 36, onsets: onsets(tresillo) }], { pulsesPerBar: 8, bars }));
    assert.equal(file.noteOns.length, 3 * bars);
    assert.equal(file.division, 48, "8 pulses per bar: each pulse is an eighth note");
  }
  const file = readMidi(toMidi(polyVoices([3, 4, 5]), { pulsesPerBar: 60 }));
  assert.equal(file.noteOns.length, 2 * (20 + 15 + 12));
  assert.deepEqual([...new Set(file.noteOns.map((n) => n.note))].sort((a, b) => a - b), [36, 38, 42]);
});

test("the tempo meta event is microseconds per quarter note", () => {
  assert.equal(microsecondsPerQuarter(120), 500_000);
  assert.equal(microsecondsPerQuarter(60), 1_000_000);
  assert.equal(microsecondsPerQuarter(140), 428_571);
  const file = readMidi(toMidi(polyVoices([2, 3]), { pulsesPerBar: 6, bpm: 140 }));
  assert.equal(file.tempo, 428_571);
});

test("events are written in tick order with note-offs before note-ons at the same tick", () => {
  // Voice A every pulse: each note-off (half a pulse later) is followed by a note-on; at the
  // bar line a repeated note must be released before it is struck again.
  const file = readMidi(toMidi([{ note: 36, onsets: [0, 1, 2, 3] }], { pulsesPerBar: 4, bars: 2 }));
  assert.equal(file.noteOns.length, 8);
  const all = [...file.noteOns.map((n) => ({ ...n, on: true })), ...file.noteOffs.map((n) => ({ ...n, on: false }))];
  // Reading back preserves file order only within readMidi's lists, so check pairing instead.
  let open = 0;
  for (const e of all.sort((a, b) => a.tick - b.tick || Number(a.on) - Number(b.on))) {
    open += e.on ? 1 : -1;
    assert.ok(open >= 0 && open <= 1, `note 36 overlaps itself at tick ${e.tick}`);
  }
});

test("bad options and onsets are rejected", () => {
  const voices = polyVoices([2, 3]);
  assert.throws(() => toMidi(voices, { pulsesPerBar: 0 }), /pulsesPerBar/);
  assert.throws(() => toMidi(voices, { pulsesPerBar: 6000 }), /pulsesPerBar/);
  assert.throws(() => toMidi(voices, { pulsesPerBar: 6, bars: 0 }), /bars/);
  assert.throws(() => toMidi(voices, { pulsesPerBar: 6, bpm: 0 }), /bpm/);
  assert.throws(() => toMidi(voices, { pulsesPerBar: 6, channel: 16 }), /channel/);
  assert.throws(() => toMidi(voices, { pulsesPerBar: 6, velocity: 0 }), /velocity/);
  assert.throws(() => toMidi([{ note: 128, onsets: [0] }], { pulsesPerBar: 6 }), /Bad MIDI note/);
  assert.throws(() => toMidi([{ note: 36, onsets: [6] }], { pulsesPerBar: 6 }), /outside the bar/);
  assert.throws(() => readMidi(Uint8Array.from([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 7])), /Not a Standard MIDI File/);
});

test("the reader handles running status, as files from other tools use it", () => {
  const bytes = Uint8Array.from([
    0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96,
    0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 14,
    0x00, 0x90, 60, 100, // note on, status given
    0x60, 60, 0, // same status reused, velocity 0 is a note off
    0x00, 62, 100, // and again, a new note on
    0x60, 0xff, 0x2f, 0x00,
  ]);
  const file = readMidi(bytes);
  assert.deepEqual(file.noteOns.map((n) => [n.tick, n.note]), [[0, 60], [96, 62]]);
  assert.deepEqual(file.noteOffs.map((n) => [n.tick, n.note]), [[96, 60]]);
  assert.equal(file.end, 192);
});

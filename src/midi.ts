/**
 * A minimal Standard MIDI File writer (format 0, one track) so a polyrhythm or Euclidean
 * pattern can be dropped into a DAW. One cycle of pulses is one bar of 4/4: each pulse is
 * 24 ticks and the file's ticks-per-quarter is chosen so that pulsesPerBar × 24 ticks make
 * exactly four quarter notes. Voices go on the drum channel (10) as General MIDI kit notes.
 */

export const TICKS_PER_PULSE = 24;

/** General MIDI percussion notes for voices A, B, C...: kick, snare, closed hat, open hat, crash, ride, toms. */
export const DRUM_NOTES = [36, 38, 42, 46, 49, 51, 45, 50] as const;

export const DRUM_CHANNEL = 9; // channel 10, counted from 1

export interface MidiVoice {
  /** MIDI note number, 0..127. */
  note: number;
  /** The pulses (from 0, within one bar) on which the voice attacks. */
  onsets: number[];
}

export interface MidiOptions {
  /** Pulses in one bar, so one cycle of the rhythm is one bar of 4/4. */
  pulsesPerBar: number;
  /** How many bars to write; the pattern repeats each bar. Default 2. */
  bars?: number;
  /** Tempo in quarter notes per minute. Default 120. */
  bpm?: number;
  /** MIDI channel, 0..15. Default 9, the drum channel. */
  channel?: number;
  /** Velocity of ordinary notes (default 100); the first pulse of every bar is accented to 120. */
  velocity?: number;
}

/** A variable-length quantity: seven bits per byte, high bit set on all but the last. */
export const vlq = (n: number): number[] => {
  if (!Number.isInteger(n) || n < 0 || n > 0x0fffffff) throw new Error(`Cannot encode ${n} as a variable-length quantity.`);
  const bytes = [n & 0x7f];
  for (let rest = n >>> 7; rest > 0; rest >>>= 7) bytes.unshift((rest & 0x7f) | 0x80);
  return bytes;
};

const u32 = (n: number): number[] => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const u16 = (n: number): number[] => [(n >>> 8) & 0xff, n & 0xff];
const u24 = (n: number): number[] => [(n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];

interface Event {
  tick: number;
  /** Note-offs sort before note-ons at the same tick so a repeated note never overlaps itself. */
  order: 0 | 1;
  bytes: number[];
}

/** Microseconds per quarter note for a tempo, the unit of the MIDI tempo meta event. */
export const microsecondsPerQuarter = (bpm: number): number => Math.round(60_000_000 / bpm);

/** The bytes of a format 0 Standard MIDI File holding the voices. */
export const toMidi = (voices: MidiVoice[], options: MidiOptions): Uint8Array => {
  const { pulsesPerBar, bars = 2, bpm = 120, channel = DRUM_CHANNEL, velocity = 100 } = options;
  if (!Number.isInteger(pulsesPerBar) || pulsesPerBar < 1 || pulsesPerBar * 6 > 0x7fff) {
    throw new Error(`pulsesPerBar must be an integer from 1 to ${Math.floor(0x7fff / 6)}.`);
  }
  if (!Number.isInteger(bars) || bars < 1) throw new Error("bars must be a positive integer.");
  if (!Number.isFinite(bpm) || bpm <= 0) throw new Error("bpm must be a positive number.");
  if (!Number.isInteger(channel) || channel < 0 || channel > 15) throw new Error("channel must be an integer from 0 to 15.");
  if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) throw new Error("velocity must be an integer from 1 to 127.");
  for (const v of voices) {
    if (!Number.isInteger(v.note) || v.note < 0 || v.note > 127) throw new Error(`Bad MIDI note: ${v.note}`);
    for (const p of v.onsets) {
      if (!Number.isInteger(p) || p < 0 || p >= pulsesPerBar) throw new Error(`Onset ${p} is outside the bar of ${pulsesPerBar} pulses.`);
    }
  }
  // Four quarters per bar, 24 ticks per pulse: ticks per quarter = pulsesPerBar × 24 / 4.
  const division = pulsesPerBar * 6;
  const gate = TICKS_PER_PULSE / 2;
  const events: Event[] = [];
  for (let bar = 0; bar < bars; bar += 1) {
    for (const v of voices) {
      for (const p of v.onsets) {
        const tick = (bar * pulsesPerBar + p) * TICKS_PER_PULSE;
        const vel = p === 0 ? Math.min(127, velocity + 20) : velocity;
        events.push({ tick, order: 1, bytes: [0x90 | channel, v.note, vel] });
        events.push({ tick: tick + gate, order: 0, bytes: [0x80 | channel, v.note, 64] });
      }
    }
  }
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);
  const track: number[] = [
    ...vlq(0), 0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08, // time signature 4/4
    ...vlq(0), 0xff, 0x51, 0x03, ...u24(microsecondsPerQuarter(bpm)), // tempo
  ];
  let last = 0;
  for (const e of events) {
    track.push(...vlq(e.tick - last), ...e.bytes);
    last = e.tick;
  }
  // End of track on the final barline, so the clip loops cleanly.
  track.push(...vlq(bars * pulsesPerBar * TICKS_PER_PULSE - last), 0xff, 0x2f, 0x00);
  const header = [0x4d, 0x54, 0x68, 0x64, ...u32(6), ...u16(0), ...u16(1), ...u16(division)];
  return Uint8Array.from([...header, 0x4d, 0x54, 0x72, 0x6b, ...u32(track.length), ...track]);
};

export interface MidiNote {
  tick: number;
  channel: number;
  note: number;
  velocity: number;
}

export interface MidiFile {
  format: number;
  tracks: number;
  /** Ticks per quarter note. */
  division: number;
  /** Microseconds per quarter note from the first tempo event, if any. */
  tempo?: number;
  /** [numerator, denominator] from the first time signature event, if any. */
  timeSignature?: [number, number];
  noteOns: MidiNote[];
  noteOffs: MidiNote[];
  /** Tick of the end-of-track event. */
  end: number;
}

const readU32 = (b: Uint8Array, at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
const readU16 = (b: Uint8Array, at: number): number => (b[at]! << 8) | b[at + 1]!;
const tag = (b: Uint8Array, at: number): string => String.fromCharCode(...b.subarray(at, at + 4));

/**
 * Read a format 0 file back: enough of the standard (running status, meta and sysex
 * lengths) to check what `toMidi` wrote and to inspect simple files from elsewhere.
 */
export const readMidi = (bytes: Uint8Array): MidiFile => {
  if (tag(bytes, 0) !== "MThd" || readU32(bytes, 4) !== 6) throw new Error("Not a Standard MIDI File.");
  const file: MidiFile = {
    format: readU16(bytes, 8),
    tracks: readU16(bytes, 10),
    division: readU16(bytes, 12),
    noteOns: [],
    noteOffs: [],
    end: 0,
  };
  if (file.division & 0x8000) throw new Error("SMPTE time division is not supported.");
  if (tag(bytes, 14) !== "MTrk") throw new Error("Expected a track chunk after the header.");
  const length = readU32(bytes, 18);
  const stop = 22 + length;
  if (stop > bytes.length) throw new Error("Track length runs past the end of the file.");
  let at = 22;
  let tick = 0;
  let status = 0;
  const readVlq = (): number => {
    let n = 0;
    for (;;) {
      const byte = bytes[at]!;
      at += 1;
      n = (n << 7) | (byte & 0x7f);
      if ((byte & 0x80) === 0) return n;
    }
  };
  while (at < stop) {
    tick += readVlq();
    const byte = bytes[at]!;
    if (byte & 0x80) {
      status = byte;
      at += 1;
    } else if (status === 0) throw new Error("Data byte without a status byte.");
    if (status === 0xff) {
      const type = bytes[at]!;
      at += 1;
      const len = readVlq();
      if (type === 0x51 && file.tempo === undefined) file.tempo = (bytes[at]! << 16) | (bytes[at + 1]! << 8) | bytes[at + 2]!;
      if (type === 0x58 && file.timeSignature === undefined) file.timeSignature = [bytes[at]!, 1 << bytes[at + 1]!];
      if (type === 0x2f) file.end = tick;
      at += len;
      continue;
    }
    if (status === 0xf0 || status === 0xf7) {
      at += readVlq();
      continue;
    }
    const kind = status & 0xf0;
    const channel = status & 0x0f;
    const d1 = bytes[at]!;
    const twoBytes = kind !== 0xc0 && kind !== 0xd0;
    const d2 = twoBytes ? bytes[at + 1]! : 0;
    at += twoBytes ? 2 : 1;
    if (kind === 0x90 && d2 > 0) file.noteOns.push({ tick, channel, note: d1, velocity: d2 });
    else if (kind === 0x80 || kind === 0x90) file.noteOffs.push({ tick, channel, note: d1, velocity: d2 });
  }
  return file;
};

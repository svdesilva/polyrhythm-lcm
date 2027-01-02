/**
 * Counting syllables: how to say a rhythm out loud. One cycle is split into beats, each beat
 * into equal pulses, and every pulse gets the syllable a drummer would speak for it. The
 * syllables are the Eastman system's: "1 &" for duple, "1 e & a" for quadruple, "1 la li"
 * for triplets, "1 ta la ta li ta" for sextuplets and "1 ta e ta & ta a ta" for thirty-seconds.
 */

/** Syllables for one beat cut into n pulses; the first is always the beat number. */
const SYLLABLES: Record<number, string[]> = {
  1: ["1"],
  2: ["1", "&"],
  3: ["1", "la", "li"],
  4: ["1", "e", "&", "a"],
  6: ["1", "ta", "la", "ta", "li", "ta"],
  8: ["1", "ta", "e", "ta", "&", "ta", "a", "ta"],
};

/** Subdivisions with named syllables; any other subdivision counts its pulses by number. */
export const NAMED_SUBDIVISIONS = Object.keys(SYLLABLES).map(Number);

/** "triplets", "sixteenths"... for a subdivision, or a plain count. */
export const subdivisionName = (subdivision: number): string =>
  ({ 1: "beats only", 2: "eighths", 3: "triplets", 4: "sixteenths", 5: "quintuplets", 6: "sextuplets", 7: "septuplets", 8: "thirty-seconds" })[
    subdivision
  ] ?? `${subdivision} pulses per beat`;

const checkMeter = (pulses: number, beats: number): number => {
  if (!Number.isInteger(pulses) || pulses <= 0) throw new Error("pulses must be a positive integer.");
  if (!Number.isInteger(beats) || beats <= 0) throw new Error("beats must be a positive integer.");
  if (pulses % beats !== 0) throw new Error(`${beats} beats do not divide ${pulses} pulses evenly.`);
  return pulses / beats;
};

/**
 * The syllable spoken on pulse `pulseInBeat` (from 0) of beat `beat` (from 1), for a beat of
 * `subdivision` pulses: "2" on the beat, "la" or "&" off it, or "2.3" (beat 2, pulse 3) when
 * the subdivision has no standard syllables.
 */
export const syllable = (beat: number, pulseInBeat: number, subdivision: number): string => {
  if (pulseInBeat === 0) return String(beat);
  const named = SYLLABLES[subdivision];
  return named ? named[pulseInBeat]! : `${beat}.${pulseInBeat + 1}`;
};

/** The syllables for every pulse of one cycle: "1 e & a 2 e & a" for 8 pulses in 2 beats. */
export const countingRow = (pulses: number, beats: number): string[] => {
  const subdivision = checkMeter(pulses, beats);
  return Array.from({ length: pulses }, (_, t) => syllable(Math.floor(t / subdivision) + 1, t % subdivision, subdivision));
};

/**
 * Where to play a pattern, as spoken: onset pulses become "1", "2 la", "4 e". An onset on a
 * pulse with a numbered syllable reads "2.3". Onsets past the cycle wrap round.
 */
export const spoken = (onsets: number[], pulses: number, beats: number): string[] => {
  const subdivision = checkMeter(pulses, beats);
  return onsets.map((p) => {
    const t = ((p % pulses) + pulses) % pulses;
    const beat = Math.floor(t / subdivision) + 1;
    const s = syllable(beat, t % subdivision, subdivision);
    return t % subdivision === 0 || !SYLLABLES[subdivision] ? s : `${beat} ${s}`;
  });
};

/**
 * A sensible beat for a cycle when none is given: four beats if the cycle divides into four
 * (so 8, 12 and 16 pulses read as a bar of 4/4), else three, else two, else every pulse.
 */
export const defaultBeats = (pulses: number): number => {
  if (!Number.isInteger(pulses) || pulses <= 0) throw new Error("pulses must be a positive integer.");
  return [4, 3, 2].find((b) => pulses % b === 0) ?? pulses;
};

export interface CountedVoice {
  name: string;
  mark: string;
  /** Pulses, from 0 within the cycle, on which the voice plays. */
  onsets: number[];
}

/**
 * A practice chart: the counting row with each voice beneath it, marks under the syllables
 * they fall on, followed by each voice spelled out in words.
 */
export const countingChart = (voices: CountedVoice[], pulses: number, beats: number): string[] => {
  const row = countingRow(pulses, beats);
  const width = Math.max(...row.map((s) => s.length)) + 1;
  const cell = (s: string): string => s.padEnd(width, " ");
  const nameWidth = Math.max("Count".length, ...voices.map((v) => v.name.length));
  const label = (s: string): string => `${s.padEnd(nameWidth)} : `;
  const lines = [label("Count") + row.map(cell).join("").trimEnd()];
  for (const v of voices) {
    const hits = new Set(v.onsets.map((p) => ((p % pulses) + pulses) % pulses));
    lines.push(label(v.name.padEnd(nameWidth)) + row.map((_, t) => cell(hits.has(t) ? v.mark : "·")).join("").trimEnd());
  }
  lines.push("");
  for (const v of voices) lines.push(`${v.name} plays on: ${spoken(v.onsets, pulses, beats).join(", ") || "nothing"}`);
  return lines;
};

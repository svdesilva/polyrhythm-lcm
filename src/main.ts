import { writeFileSync } from "node:fs";
import { countingChart, defaultBeats, subdivisionName } from "./counting.js";
import { euclidean, intervals, onsets, rotate, show } from "./euclidean.js";
import { canonical, canonicalRotation, compare, isEuclidean, mirror, parsePattern } from "./necklace.js";
import { DRUM_NOTES, type MidiVoice, toMidi } from "./midi.js";
import { GLYPHS, VOICE_MARKS, layers, lcmAll, parseRatio, polyGrid, resultant } from "./rhythm.js";

const USAGE = [
  "Usage:",
  "  polyrhythm-lcm <a> <b> [steps]        voice A every a pulses against voice B every b pulses, two full cycles by default",
  "  polyrhythm-lcm pulses <a>:<b>:<c>... [steps]",
  "                                        three or more voices by pulse period, e.g. pulses 3:4:5",
  "  polyrhythm-lcm <a:b[:c]> [bars]       a notes against b (against c) in the same bar",
  "  polyrhythm-lcm euclid <k> <n> [rot]   k onsets spread evenly over n pulses, rotated left by rot",
  "  polyrhythm-lcm necklace <a> [<b>]     a rhythm's canonical rotation, and whether b is the same necklace",
  "                                        (patterns as x..x..x., durations 3-3-2, or E(3,8))",
  "",
  "Options (any command):",
  "  --midi <file.mid>   also write the pattern as a MIDI file, one cycle per bar of 4/4",
  "  --bpm <n>           tempo of the MIDI file (default 120)",
  "  --bars <n>          bars to write (default 2)",
  "  --beats <n>         beats per cycle for the counting chart (default: the fastest voice, or 4)",
].join("\n");

interface Options {
  midi?: string;
  bpm: number;
  bars: number;
  beats?: number;
}

/** Split `--midi file --bpm n --bars n` off the positional arguments. */
const parseOptions = (args: string[]): { positional: string[]; options: Options } => {
  const positional: string[] = [];
  const options: Options = { bpm: 120, bars: 2 };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    const value = args[i + 1];
    if (arg === "--midi" && value !== undefined) options.midi = value;
    else if (arg === "--bpm" && value !== undefined) options.bpm = Number(value);
    else if (arg === "--bars" && value !== undefined) options.bars = Number(value);
    else if (arg === "--beats" && value !== undefined) options.beats = Number(value);
    else if (arg.startsWith("--")) throw new Error(`Bad option: ${arg}\n${USAGE}`);
    else {
      positional.push(arg);
      continue;
    }
    i += 1;
  }
  if (!(options.bpm > 0) || !isPositiveInt(options.bars) || (options.beats !== undefined && !isPositiveInt(options.beats))) throw new Error(USAGE);
  return { positional, options };
};

/** Write the voices as a MIDI file and say what went in it. */
const exportMidi = (voices: MidiVoice[], pulsesPerBar: number, options: Options): void => {
  if (options.midi === undefined) return;
  const { bpm, bars } = options;
  writeFileSync(options.midi, toMidi(voices, { pulsesPerBar, bars, bpm }));
  const barSeconds = 240 / bpm;
  const onsetCount = voices.reduce((n, v) => n + v.onsets.length, 0) * bars;
  console.log("");
  console.log(
    `Wrote ${options.midi}: ${bars} bar${bars === 1 ? "" : "s"} of 4/4 at ${bpm} bpm, ${pulsesPerBar} pulses per bar ` +
      `(${(barSeconds / pulsesPerBar).toFixed(3)} s each, ${barSeconds.toFixed(2)} s per cycle), ${onsetCount} notes on the drum channel.`,
  );
};

const toInts = (raw: string[]): number[] => raw.map((x) => Number(x));

/** The counting chart for one cycle, with the beat chosen by `--beats` or a default. */
const countingLines = (voices: { name: string; mark: string; onsets: number[] }[], pulses: number, beats: number): string[] => {
  if (pulses % beats !== 0) throw new Error(`--beats ${beats} does not divide the cycle of ${pulses} pulses evenly.`);
  const subdivision = pulses / beats;
  return [
    "",
    `Counting one cycle as ${beats} beat${beats === 1 ? "" : "s"} of ${subdivision} pulse${subdivision === 1 ? "" : "s"} (${subdivisionName(subdivision)}):`,
    "",
    ...countingChart(voices, pulses, beats),
  ];
};

const isPositiveInt = (n: number): boolean => Number.isFinite(n) && n > 0 && Number.isInteger(n);

/** The voices and the optional step count from `a b [steps]` or `pulses a:b:c... [steps]`. */
const parseVoices = (args: string[]): { voices: number[]; steps: string | undefined } => {
  if (args[0] === "pulses") {
    if (args[1] === undefined || !args[1].includes(":")) throw new Error(USAGE);
    return { voices: toInts(args[1].split(":")), steps: args[2] };
  }
  const [a = 3, b = 4] = toInts(args.slice(0, 2));
  return { voices: [a, b], steps: args[2] };
};

const printGrid = (args: string[], options: Options): void => {
  const { voices, steps: rawSteps } = parseVoices(args);
  if (voices.length < 2 || voices.length > VOICE_MARKS.length || !voices.every(isPositiveInt)) throw new Error(`Positive integers only.\n${USAGE}`);
  // By default show two full cycles, so the repeat is visible.
  const steps = rawSteps === undefined ? 2 * lcmAll(voices) : Number(rawSteps);
  if (!isPositiveInt(steps)) throw new Error(`Positive integers only.\n${USAGE}`);
  const g = polyGrid(voices, steps);
  const names = voices.map((_, i) => String.fromCharCode(65 + i)); // A, B, C...
  const legend = [
    ...(voices.length === 2
      ? ["● top voice", "○ bottom voice", "! simultaneous attack"]
      : [...voices.map((_, i) => `${VOICE_MARKS[i]} voice ${names[i]}`), "! all voices", "2 two voices (3 three...)"]),
    `◆ resultant (${voices.length === 2 ? "either" : "any"} voice)`,
    "| new cycle",
  ];
  const lines = [
    `Polyrhythm ${voices.join(" against ")} (LCM cycle = ${g.cycle} pulses)`,
    "",
    legend.join("  ·  "),
    "",
    ...g.rows.map((row, i) => `${names[i]} : ${row}`),
    `! : ${g.together}`,
    `R : ${g.resultant}`,
    "",
    `Resultant rhythm (pulses between attacks, one cycle): ${resultant(...voices).join("-")}`,
    "",
    `Why LCM matters: all ${voices.length === 2 ? "" : voices.length + " "}voices attack together every lcm(${voices.join(", ")}) pulses — the mathematical 'bar length' of the pattern.`,
  ];
  const voiceOnsets = voices.map((n) => Array.from({ length: g.cycle / n }, (_, j) => j * n));
  // By default the fastest voice marks the beat and the others are spoken against it.
  const beats = options.beats ?? g.cycle / Math.min(...voices);
  lines.push(...countingLines(voices.map((_, i) => ({ name: names[i]!, mark: VOICE_MARKS[i]!, onsets: voiceOnsets[i]! })), g.cycle, beats));
  console.log(lines.join("\n"));
  exportMidi(
    voices.map((_, i) => ({ note: DRUM_NOTES[i]!, onsets: voiceOnsets[i]! })),
    g.cycle,
    options,
  );
};

/** `a:b[:c] [bars]`: a notes against b (against c) evenly spaced in the same bar. */
const printBeats = (args: string[], options: Options): void => {
  const counts = parseRatio(args[0] ?? "");
  const bars = Number(args[1] ?? "2");
  if (!isPositiveInt(bars)) throw new Error(`Bars must be a positive integer.\n${USAGE}`);
  const l = layers(counts, bars);
  const names = ["A", "B", "C", "D"];
  const legend = counts.map((n, i) => `${GLYPHS[i]} ${names[i]}: ${n} per bar, every ${l.every[i]} pulses`).join("  ·  ");
  const lines = [
    `Polyrhythm ${counts.join(" against ")} (bar = lcm = ${l.cycle} pulses)`,
    "",
    legend,
    counts.length > 2 ? "! all voices together  ·  : two or more together  ·  | new bar" : "! both together  ·  | new bar",
    "",
    ...l.rows.map((r, i) => `${names[i]} : ${r}`),
    `! : ${l.together}`,
  ];
  const voiceOnsets = l.hits.map((h) => h.flatMap((hit, p) => (hit ? [p] : [])));
  // By default the voice with the most notes per bar marks the beat and the others are spoken against it.
  const beats = options.beats ?? Math.max(...counts);
  lines.push(...countingLines(counts.map((_, i) => ({ name: names[i]!, mark: GLYPHS[i]!, onsets: voiceOnsets[i]! })), l.cycle, beats));
  console.log(lines.join("\n"));
  exportMidi(
    counts.map((_, i) => ({ note: DRUM_NOTES[i]!, onsets: voiceOnsets[i]! })),
    l.cycle,
    options,
  );
};

const printEuclid = (args: string[], options: Options): void => {
  const [k, n, r = 0] = toInts(args);
  if (k === undefined || n === undefined || !isPositiveInt(n) || !Number.isInteger(k) || k < 0 || k > n || !Number.isInteger(r)) {
    throw new Error(USAGE);
  }
  const pattern = rotate(euclidean(k, n), r);
  const label = r === 0 ? `E(${k},${n})` : `E(${k},${n}) rotated by ${r}`;
  const once = show(pattern, "●", "·");
  const lines = [
    `Euclidean rhythm ${label}: ${k} onsets spread as evenly as possible over ${n} pulses`,
    "",
    "● onset  ·  rest  ·  | new cycle",
    "",
    `E : ${once}|${once}`,
    "",
    `Onsets at pulses: ${onsets(pattern).join(", ") || "none"}`,
    `Durations between onsets: ${intervals(pattern).join("-") || "none"}`,
  ];
  lines.push(...countingLines([{ name: "E", mark: "●", onsets: onsets(pattern) }], n, options.beats ?? defaultBeats(n)));
  console.log(lines.join("\n"));
  exportMidi([{ note: DRUM_NOTES[0]!, onsets: onsets(pattern) }], n, options);
};

const describePattern = (name: string, p: boolean[]): string[] => [
  `${name} : ${show(p, "●", "·")}   durations ${intervals(p).join("-") || "none"}, ${onsets(p).length} onsets in ${p.length} pulses` +
    `${isEuclidean(p) ? `, Euclidean E(${onsets(p).length},${p.length})` : ""}`,
  `    canonical rotation ${show(canonical(p), "●", "·")} (start at pulse ${canonicalRotation(p)})`,
];

/** `necklace <a> [<b>]`: canonical forms, and how two rhythms relate under rotation and reflection. */
const printNecklace = (args: string[]): void => {
  if (args.length < 1 || args.length > 2) throw new Error(USAGE);
  const a = parsePattern(args[0]!);
  const lines = ["● onset  ·  rest", "", ...describePattern("A", a)];
  if (args.length === 1) {
    const c = compare(a, a);
    lines.push("", c.symmetric[0] ? "Reads the same backwards (its mirror is a rotation of itself)." : `Mirror image: ${show(mirror(a), "●", "·")}, a different necklace.`);
  } else {
    const b = parsePattern(args[1]!);
    lines.push(...describePattern("B", b), "");
    const c = compare(a, b);
    if (c.relation === "identical") lines.push("Identical patterns.");
    else if (c.relation === "rotation") lines.push(`Same necklace: B is A heard from pulse ${c.rotation} (rotated left by ${c.rotation}).`);
    else if (c.relation === "reflection") lines.push(`Same bracelet, different necklace: B is A played backwards (then rotated left by ${c.mirrorRotation}).`);
    else lines.push(a.length === b.length ? "Different necklaces: no rotation or reflection of A gives B." : `Different grids (${a.length} and ${b.length} pulses).`);
  }
  console.log(lines.join("\n"));
};

const main = (): void => {
  const { positional: args, options } = parseOptions(process.argv.slice(2));
  if (args[0] === "euclid") printEuclid(args.slice(1), options);
  else if (args[0] === "necklace") printNecklace(args.slice(1));
  else if (args[0] !== "pulses" && args[0]?.includes(":")) printBeats(args, options);
  else printGrid(args, options);
};

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}

import { euclidean, intervals, onsets, rotate, show } from "./euclidean.js";
import { GLYPHS, VOICE_MARKS, layers, lcmAll, parseRatio, polyGrid, resultant } from "./rhythm.js";

const USAGE = [
  "Usage:",
  "  polyrhythm-lcm <a> <b> [steps]        voice A every a pulses against voice B every b pulses, two full cycles by default",
  "  polyrhythm-lcm pulses <a>:<b>:<c>... [steps]",
  "                                        three or more voices by pulse period, e.g. pulses 3:4:5",
  "  polyrhythm-lcm <a:b[:c]> [bars]       a notes against b (against c) in the same bar",
  "  polyrhythm-lcm euclid <k> <n> [rot]   k onsets spread evenly over n pulses, rotated left by rot",
].join("\n");

const toInts = (raw: string[]): number[] => raw.map((x) => Number(x));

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

const printGrid = (args: string[]): void => {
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
  console.log(lines.join("\n"));
};

/** `a:b[:c] [bars]`: a notes against b (against c) evenly spaced in the same bar. */
const printBeats = (args: string[]): void => {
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
  console.log(lines.join("\n"));
};

const printEuclid = (args: string[]): void => {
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
  console.log(lines.join("\n"));
};

const main = (): void => {
  const args = process.argv.slice(2);
  if (args[0] === "euclid") printEuclid(args.slice(1));
  else if (args[0] !== "pulses" && args[0]?.includes(":")) printBeats(args);
  else printGrid(args);
};

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}

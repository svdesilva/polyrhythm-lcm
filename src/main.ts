import { euclidean, intervals, onsets, rotate, show } from "./euclidean.js";
import { VOICE_MARKS, lcmAll, polyGrid, resultant } from "./rhythm.js";

const USAGE = [
  "Usage:",
  "  polyrhythm-lcm <a> <b> [steps]        a against b, two full cycles by default",
  "  polyrhythm-lcm <a>:<b>:<c>... [steps] three or more voices, e.g. 3:4:5",
  "  polyrhythm-lcm euclid <k> <n> [rot]   k onsets spread evenly over n pulses, rotated left by rot",
].join("\n");

const toInts = (raw: string[]): number[] => raw.map((x) => Number(x));

const isPositiveInt = (n: number): boolean => Number.isFinite(n) && n > 0 && Number.isInteger(n);

/** The voices and the optional step count from `a b [steps]` or `a:b:c... [steps]`. */
const parseVoices = (args: string[]): { voices: number[]; steps: string | undefined } => {
  if (args[0]?.includes(":")) return { voices: toInts(args[0].split(":")), steps: args[1] };
  const [a = 3, b = 4] = toInts(args.slice(0, 2));
  return { voices: [a, b], steps: args[2] };
};

const printGrid = (args: string[]): void => {
  const { voices, steps: rawSteps } = parseVoices(args);
  if (voices.length < 2 || voices.length > VOICE_MARKS.length || !voices.every(isPositiveInt)) throw new Error(USAGE);
  // By default show two full cycles, so the repeat is visible.
  const steps = rawSteps === undefined ? 2 * lcmAll(voices) : Number(rawSteps);
  if (!isPositiveInt(steps)) throw new Error(USAGE);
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
  else printGrid(args);
};

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}

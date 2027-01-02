import { euclidean, intervals, onsets, rotate, show } from "./euclidean.js";
import { GLYPHS, grid, layers, lcm, parseRatio, resultant } from "./rhythm.js";

const USAGE = [
  "Usage:",
  "  polyrhythm-lcm <a> <b> [steps]        voice A every a pulses against voice B every b pulses, two full cycles by default",
  "  polyrhythm-lcm <a:b[:c]> [bars]       a notes against b (against c) in the same bar",
  "  polyrhythm-lcm euclid <k> <n> [rot]   k onsets spread evenly over n pulses, rotated left by rot",
].join("\n");

const toInts = (raw: string[]): number[] => raw.map((x) => Number(x));

const isPositiveInt = (n: number): boolean => Number.isFinite(n) && n > 0 && Number.isInteger(n);

const printGrid = (args: string[]): void => {
  const [a = 3, b = 4] = toInts(args.slice(0, 2));
  if (![a, b].every(isPositiveInt)) throw new Error(`Positive integers only.\n${USAGE}`);
  // By default show two full cycles, so the repeat is visible.
  const steps = args[2] === undefined ? 2 * lcm(a, b) : Number(args[2]);
  if (!isPositiveInt(steps)) throw new Error(`Positive integers only.\n${USAGE}`);
  const g = grid(a, b, steps);
  const lines = [
    `Polyrhythm ${a} against ${b} (LCM cycle = ${g.cycle} pulses)`,
    "",
    "● top voice  ·  ○ bottom voice  ·  ! simultaneous attack  ·  ◆ resultant (either voice)  ·  | new cycle",
    "",
    `A : ${g.top}`,
    `B : ${g.bottom}`,
    `! : ${g.together}`,
    `R : ${g.resultant}`,
    "",
    `Resultant rhythm (pulses between attacks, one cycle): ${resultant(a, b).join("-")}`,
    "",
    "Why LCM matters: simultaneous attacks occur every lcm(a,b) pulses — the mathematical 'bar length' of the pattern.",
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
  else if (args[0]?.includes(":")) printBeats(args);
  else printGrid(args);
};

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}

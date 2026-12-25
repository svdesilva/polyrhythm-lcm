import { euclidean, intervals, onsets, rotate, show } from "./euclidean.js";
import { grid, lcm, resultant } from "./rhythm.js";

const USAGE = [
  "Usage:",
  "  polyrhythm-lcm <a> <b> [steps]        a against b, two full cycles by default",
  "  polyrhythm-lcm euclid <k> <n> [rot]   k onsets spread evenly over n pulses, rotated left by rot",
].join("\n");

const toInts = (raw: string[]): number[] => raw.map((x) => Number(x));

const isPositiveInt = (n: number): boolean => Number.isFinite(n) && n > 0 && Number.isInteger(n);

const printGrid = (args: string[]): void => {
  const [a = 3, b = 4] = toInts(args.slice(0, 2));
  if (![a, b].every(isPositiveInt)) throw new Error(USAGE);
  // By default show two full cycles, so the repeat is visible.
  const steps = args[2] === undefined ? 2 * lcm(a, b) : Number(args[2]);
  if (!isPositiveInt(steps)) throw new Error(USAGE);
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

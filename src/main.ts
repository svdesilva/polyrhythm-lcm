import { GLYPHS, grid, layers, lcm, parseRatio } from "./rhythm.js";

const USAGE = [
  "Usage:",
  "  polyrhythm-lcm <a> <b> [steps]    voice A every a pulses against voice B every b pulses",
  "  polyrhythm-lcm <a:b[:c]> [bars]   a notes against b (against c) in the same bar",
].join("\n");

const positive = (n: number): boolean => Number.isFinite(n) && n > 0 && Number.isInteger(n);

const pulses = (): void => {
  const a = Number(process.argv[2] ?? "3");
  const b = Number(process.argv[3] ?? "4");
  // By default show two full cycles, so the repeat is visible.
  const steps = Number(process.argv[4] ?? String(2 * lcm(a, b)));
  if (![a, b, steps].every(positive)) throw new Error(`Positive integers only.\n${USAGE}`);
  const g = grid(a, b, steps);
  const lines = [
    `Polyrhythm ${a} against ${b} (LCM cycle = ${g.cycle} pulses)`,
    "",
    "● top voice  ·  ○ bottom voice  ·  ! simultaneous attack  ·  | new cycle",
    "",
    `A : ${g.top}`,
    `B : ${g.bottom}`,
    `! : ${g.together}`,
    "",
    "Why LCM matters: simultaneous attacks occur every lcm(a,b) pulses — the mathematical 'bar length' of the pattern.",
  ];
  console.log(lines.join("\n"));
};

const beats = (ratio: string): void => {
  const counts = parseRatio(ratio);
  const bars = Number(process.argv[3] ?? "2");
  if (!positive(bars)) throw new Error(`Bars must be a positive integer.\n${USAGE}`);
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

const arg = process.argv[2] ?? "";
if (arg.includes(":")) beats(arg);
else pulses();

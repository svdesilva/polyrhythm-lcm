import { grid, lcm } from "./rhythm.js";

type Args = { a: number; b: number; steps: number };

const parseArgs = (): Args => {
  const a = Number(process.argv[2] ?? "3");
  const b = Number(process.argv[3] ?? "4");
  // By default show two full cycles, so the repeat is visible.
  const steps = Number(process.argv[4] ?? String(2 * lcm(a, b)));
  if (![a, b, steps].every((n) => Number.isFinite(n) && n > 0 && Number.isInteger(n))) {
    throw new Error("Usage: polyrhythm-lcm <a> <b> [steps] — positive integers only.");
  }
  return { a, b, steps };
};

const main = (): void => {
  const { a, b, steps } = parseArgs();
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

main();

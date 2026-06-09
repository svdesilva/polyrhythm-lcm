const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);

const repeat = (s: string, n: number): string => Array.from({ length: n }, () => s).join("");

type Args = { a: number; b: number; steps: number };

const parseArgs = (): Args => {
  const a = Number(process.argv[2] ?? "3");
  const b = Number(process.argv[3] ?? "4");
  const steps = Number(process.argv[4] ?? "24");
  if (![a, b, steps].every((n) => Number.isFinite(n) && n > 0 && Number.isInteger(n))) {
    throw new Error("Usage: polyrhythm-lcm <a> <b> [steps] — positive integers only.");
  }
  return { a, b, steps };
};

const main = (): void => {
  const { a, b, steps } = parseArgs();
  const cycle = lcm(a, b);
  const rowTop: string[] = [];
  const rowBot: string[] = [];
  const accent: string[] = [];

  for (let t = 0; t < steps; t += 1) {
    const hitA = t % a === 0;
    const hitB = t % b === 0;
    rowTop.push(hitA ? "●" : "·");
    rowBot.push(hitB ? "○" : "·");
    accent.push(hitA && hitB ? "!" : " ");
  }

  const header = `Polyrhythm ${a} against ${b} (LCM cycle = ${cycle} pulses)`;
  const legend = "● top voice  ·  ○ bottom voice  ·  ! simultaneous attack";

  const lines = [
    header,
    "",
    legend,
    "",
    `t : ${repeat("1234567890", Math.ceil(steps / 10)).slice(0, steps)}`,
    `A : ${rowTop.join("")}`,
    `B : ${rowBot.join("")}`,
    `! : ${accent.join("")}`,
    "",
    "Why LCM matters: simultaneous attacks occur every lcm(a,b) pulses — the mathematical 'bar length' of the pattern.",
  ];

  console.log(lines.join("\n"));
};

main();

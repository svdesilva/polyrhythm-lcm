import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { frequency } from "../../site/tuning/tuning.js";
import { intervalVector, parseSet } from "../../site/harmony/pcset.js";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "../../site");
const pages = ["index.html", "tuning/index.html", "harmony/index.html"];

test("all three instruments are pages of one site, with the same tab bar", () => {
  for (const p of pages) {
    const html = readFileSync(join(site, p), "utf8");
    assert.match(html, /class="trio-tabs"/, p);
    assert.equal((html.match(/aria-current="page"/g) ?? []).length, 2, `${p}: current tab and footer entry`);
  }
});

test("every local file a page loads exists", () => {
  for (const p of pages) {
    const html = readFileSync(join(site, p), "utf8");
    const refs = [...html.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css))"/g)].map((m) => m[1]);
    assert.ok(refs.length >= 4, p);
    for (const r of refs) assert.ok(existsSync(join(site, dirname(p), r)), `${p} -> ${r}`);
  }
});

test("the tuning and harmony modules still compute", () => {
  assert.ok(Math.abs(frequency("equal", 9, 440) - 440) < 1e-9);
  assert.deepEqual(intervalVector(parseSet("0 4 7")), [0, 0, 1, 1, 1, 0]);
});

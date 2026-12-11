# Polyrhythm LCM

Classical rhythm games are often **polyrhythm games**: two periodic patterns share a timeline, and the ear waits for the **coincidences**.

The coincidence schedule is pure arithmetic: attacks align every **lcm(a, b)** pulses (for simple periodic grids). This CLI prints a tiny ASCII “score” for practicing **a against b** (defaults: 3 vs 4).

---

## Run

```bash
npm install
npm run start -- 3 4 24
```

Arguments: `<a> <b> [steps]`. Without `steps` it prints two full cycles, with `|` marking where each cycle starts again. Run `npm test` for the unit tests.

---

## Classical breadcrumbs (not exhaustive)

- **Hemiolia** — the feeling of 3 inside 2 (or 3:2 overlays) shows up all over Baroque dance rhythm.
- **Schumann’s manic tuplets** — not “classical classical,” but the same math: independent periodicities that refuse to line up politely.
- **Conducting nightmares** — lcm is why the downbeat returns when it returns.

---

## License

MIT.

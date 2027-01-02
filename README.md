# Polyrhythm LCM

**[Try it in your browser →](https://polyrhythm-lcm.netlify.app/)** A polyrhythm player: pick 3 against 4 (or add a third voice), watch the rings and lanes, see where the attacks coincide, and hear it with three synthesized percussion sounds. *(Suggested Netlify address; it may differ if the name was taken.)*

Classical rhythm games are often **polyrhythm games**: two periodic patterns share a timeline, and the ear waits for the **coincidences**.

The coincidence schedule is pure arithmetic: attacks align every **lcm(a, b)** pulses (for simple periodic grids). This CLI prints a tiny ASCII “score” for practicing **a against b** (defaults: 3 vs 4).

---

## Run

```bash
npm install
npm run start -- 3 4 24
```

Arguments: `<a> <b> [steps]`, `<a:b[:c]> [bars]`, `pulses <a>:<b>:<c>... [steps]` for three or more voices by pulse period, or `euclid <k> <n> [rotation]` (see below). Without `steps` it prints two full cycles, with `|` marking where each cycle starts again. Run `npm test` for the unit tests.

### Beats against beats

The musical reading of "3 against 4" is three evenly spaced notes against four in the same bar. Write it with colons, and add a third voice if you like:

```bash
npm run start -- 3:4        # two bars of 3 against 4 over a 12-pulse bar
npm run start -- 3:4:5 1    # one bar of three voices over lcm(3, 4, 5) = 60 pulses
```

```
Polyrhythm 3 against 4 (bar = lcm = 12 pulses)

● A: 3 per bar, every 4 pulses  ·  ○ B: 4 per bar, every 3 pulses
! both together  ·  | new bar

A : ●···●···●···|●···●···●···
B : ○··○··○··○··|○··○··○··○··
! : !           |!
```

With three or more voices, `:` marks pulses where some but not all voices meet.

---

## Resultant rhythm

Under the two voices the grid prints the **resultant**: a mark wherever either voice attacks, which is the single rhythm you actually hear (and the one to tap when learning the polyrhythm). Joseph Schillinger catalogued these; the durations between attacks always fill exactly one LCM cycle and read the same backwards.

```text
$ npm run start -- 3 4
Polyrhythm 3 against 4 (LCM cycle = 12 pulses)

● top voice  ·  ○ bottom voice  ·  ! simultaneous attack  ·  ◆ resultant (either voice)  ·  | new cycle

A : ●··●··●··●··|●··●··●··●··
B : ○···○···○···|○···○···○···
! : !           |!           
R : ◆··◆◆·◆·◆◆··|◆··◆◆·◆·◆◆··

Resultant rhythm (pulses between attacks, one cycle): 3-1-2-2-1-3
```

The classic one is 3 against 2: `2-1-1-2`, the "nice cup of tea" pattern pianists tap when learning triplets against duplets; 4 against 3 is `3-1-2-2-1-3` ("pass the golden butter").

---

## Three or more voices

The pulse-period grid takes three or more voices too: write the periods with colons after the word `pulses` (plain `3:4:5` is the beats-per-bar reading above, where 3:4:5 means three, four and five notes in one bar) and the grid grows a row per voice. The cycle is the LCM of all of them, the `!` row marks where every voice lands together and, with three or more voices, a digit where only some of them do: in 3:4:5 the pairs meet at 12, 15 and 20 pulses but all three only every 60.

```text
$ npm run start -- pulses 2:3:4
Polyrhythm 2 against 3 against 4 (LCM cycle = 12 pulses)

● voice A  ·  ○ voice B  ·  ◐ voice C  ·  ! all voices  ·  2 two voices (3 three...)  ·  ◆ resultant (any voice)  ·  | new cycle

A : ●·●·●·●·●·●·|●·●·●·●·●·●·
B : ○··○··○··○··|○··○··○··○··
C : ◐···◐···◐···|◐···◐···◐···
! : !   2 2 2   |!   2 2 2   
R : ◆·◆◆◆·◆·◆◆◆·|◆·◆◆◆·◆·◆◆◆·

Resultant rhythm (pulses between attacks, one cycle): 2-1-1-2-2-1-1-2
```

The resultant still fills exactly one cycle and reads the same backwards, however many voices there are; `pulses 3:4:5 60` is the one to try (36 attacks in 60 pulses, and a long way between downbeats). Up to eight voices; `polyGrid(voices, steps)`, `resultant(...voices)` and `lcmAll(voices)` are exported from `src/rhythm.ts`.

---

## Euclidean rhythms

`euclid <k> <n> [rotation]` spreads **k onsets as evenly as possible over n pulses** using Bjorklund's algorithm, the same remainder-passing steps as Euclid's gcd. Godfried Toussaint showed in 2005 that a surprising number of traditional rhythms are exactly these patterns: E(3,8) is the Cuban tresillo, E(5,8) the cinquillo, E(7,12) the West African bell, and E(5,16) started on its third onset is the bossa nova clave.

```bash
npm run start -- euclid 3 8
```

```text
Euclidean rhythm E(3,8): 3 onsets spread as evenly as possible over 8 pulses

● onset  ·  rest  ·  | new cycle

E : ●··●··●·|●··●··●·

Onsets at pulses: 0, 3, 6
Durations between onsets: 3-3-2
```

The optional rotation starts the cycle on a later pulse, which is how many related rhythms turn out to be the same necklace heard from a different downbeat: `euclid 5 16 6` prints the bossa nova clave, `●··●··●···●··●··` (3-3-4-3-3). The gaps between onsets only ever take two neighbouring values, `floor(n/k)` and `ceil(n/k)`, which is what "maximally even" means.

---

## Classical breadcrumbs (not exhaustive)

- **Hemiola** — the feeling of 3 inside 2 (or 3:2 overlays) shows up all over Baroque dance rhythm.
- **Schumann’s manic tuplets** — not “classical classical,” but the same math: independent periodicities that refuse to line up politely.
- **Conducting nightmares** — lcm is why the downbeat returns when it returns.

---

## Website

The player in [`site/`](site/) is plain HTML, CSS and JavaScript with no build step. [`site/rhythm.js`](site/rhythm.js) is a browser port of [`src/rhythm.ts`](src/rhythm.ts) plus the pulse clock that drives playback; `npm run test:site` checks the port prints exactly what the CLI prints and that the clock never drifts, skips or repeats a pulse.

```bash
npm run site        # serves site/ on http://localhost:8080
npm run test:site
```

Timing comes from a lookahead scheduler on the Web Audio clock (wake every 25 ms, book 120 ms ahead), not from `setInterval`. Sounds are synthesized, start only when you press play, and, where supported, use an *ambient* audio session so they mix with music you are already playing. Netlify deploys it from [`netlify.toml`](netlify.toml): publish directory `site`, no build command.

---

## License

MIT.

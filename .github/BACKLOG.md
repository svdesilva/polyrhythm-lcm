# Backlog

Bigger upgrades, roughly in order. Small fixes go straight to issues.

1. **Tap-along practice mode.** Tap one voice on the keyboard or screen while the player plays the other, and score how early or late each tap lands (median offset and spread, per voice), so practice has a number attached.
2. **Web MIDI in and out.** Send each voice to its own MIDI note (for a drum machine or DAW), and accept taps from a MIDI pad for practice mode, behind an explicit "Connect MIDI" button.
3. **Export.** Download a bar or a loop as a `.mid` file, and add `--midi out.mid` to the CLI, so patterns go straight into a DAW.
4. **Nested tuplets and subdivisions.** Patterns like 3 against 4 where each beat of voice B is itself split in 2, and rests inside a voice (Euclidean rhythms as a stretch).
5. **Tempo ramps.** Start slow and speed up by n bpm every few bars, a standard practice routine, scheduled sample-accurately.
6. **Repertoire gallery.** Short, public-domain excerpts (Chopin's Fantaisie-Impromptu, Brahms, Scriabin) shown as their polyrhythm with a note on how to practise each.
7. **Count-in and swing.** A one-bar count-in before playback, and optional swing on the pulse grid.

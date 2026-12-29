# Nok Ko Sai (นกเกาะสาย)

**Birds on a wire.** Learn music from zero, in Thai, with no instrument. Five power lines are a real staff, and every bird is a real note: the body is the notehead, the tail is the stem.

## Eight lessons, one for each note of the scale

1. High and low, by ear
2. Do, re, mi
3. Twinkle Twinkle and Ode to Joy
4. Rhythm, on an old satellite dish: beats become squares, lines and triangles
5. Short and long notes: hold the key until the note is full
6. Black keys and the opening of Für Elise
7. Chords: C, F, G and Am
8. Write your own tune and send it as a link

A helper is on by default: it labels every note with the key to press, sets the fingers on the khlui, trumpet, violin and guitar chords, slows the beat, and never blocks the way. Switch it off for a challenge, or skip any step.

A wrong key drops a bird and says which way to move. Play with the computer keyboard (`A` to `;`, black keys on the row above), a mouse, or a finger. `Enter` continues, `R` repeats, `Esc` goes home.

## Ten instruments, each played its own way

| Instrument | What you do |
|---|---|
| Drum kit | Water jar, paint bucket and pot lid as kick, snare and hi-hat |
| Ching | The Thai cymbals that keep time: open *ching*, closed *chap* |
| Guitar, ukulele | Place finger birds on the strings, then strum (or drag across them) |
| Violin | Choose a string and finger, then hold to bow |
| Khlui | Cover and open the eight holes, then hold to blow |
| Harmonica | Blow and draw, holes 4 to 7 |
| Trumpet | Three valves and three lip positions |
| Ranat ek | Octave strokes and rolls, tuned in seven equal steps |
| Kalimba | Left and right thumbs in turn |

Khlui fingering follows the [DLTV practice sheet](https://dltv.ac.th/utils/files/download/205428).

## Files

- `content.js` lessons, tunes and chords as short text (`e. d/ d2 | c4`)
- `instruments.js` the ten instruments: lessons, chord shapes, drum kits
- `pads.js` how each instrument is played
- `audio.js` every sound, synthesized with the Web Audio API
- `art.js` the street, the birds and the dish, as SVG
- `app.js` the lesson types, home page and input

No build step and no dependencies: open `index.html`. Progress stays in `localStorage`. A shared tune lives after `#tune=` in the URL as 16 digits. All melodies are in the public domain.

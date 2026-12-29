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

A wrong key drops a bird and says which way to move. Play with the computer keyboard (`A` to `;`, black keys on the row above), a mouse, or a finger. `Enter` continues, `R` repeats, `Esc` goes home.

## Files

- `content.js` lessons, tunes and chords as short text (`e. d/ d2 | c4`)
- `audio.js` every sound, synthesized with the Web Audio API
- `art.js` the street, the birds and the dish, as SVG
- `app.js` the lesson types, home page and input

No build step and no dependencies: open `index.html`. Progress stays in `localStorage`. A shared tune lives after `#tune=` in the URL as 16 digits. All melodies are in the public domain.

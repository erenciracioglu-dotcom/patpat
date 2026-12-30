# Commission: a drum sound library, synthesized purely in code

You are the sound designer for "Patpat", a live instrument: a webcam and mic detect a player hitting a sofa with sticks, and the app plays the drum. The sounds are heard over headphones, dry and close, hundreds of times per minute. They must sound like a real, expensive, well-mixed kit, not like Web Audio demo beeps. This is the part of the project that you own completely.

## Deliverable
One file in the current folder: `sesler.js`. Plain JavaScript, no dependencies, no network, no samples, runs in Node 20+ and in a browser.

    module.exports = { KITS, SOUNDS, render }
    // render(kit, sound, layer, rr, sampleRate) -> { L: Float32Array, R: Float32Array }

- KITS = ['akustik','metal','808']
- SOUNDS = ['kick','snare','hihat','openhat','tom1','tom2','ride','crash1','crash2','cowbell','clap']
- layer: 0 soft, 1 medium, 2 hard. rr: 0 or 1 (round robin). That is 3 x 11 x 3 x 2 = 198 renders.
- Deterministic: use your own seeded PRNG, never Math.random.
- Also guard for browsers: if `module` is undefined put the object on `globalThis.AstraSesler`.

Render offline, sample by sample. CPU time does not matter (up to about 2 s per render is fine), so use the good methods: modal synthesis with real inharmonic mode sets, oversampled saturation, FM or dense inharmonic partial banks for metal, filtered noise with time-varying filters, short synthetic early reflections.

## Hard technical rules
1. **Attack at sample 0.** The transient must reach at least 50 percent of its peak within 2 ms (kick: within 4 ms). No leading silence. This is a live instrument and latency is everything.
2. No DC offset (abs mean < 0.002), no NaN, no clipping. Peak of the hard layer of each sound between 0.80 and 0.95; medium about 0.5 to 0.65 and soft about 0.22 to 0.35 of full scale.
3. The tail ends in a smooth fade to exact zero. Lengths: kick 0.5 s (808 kick 1.4 s), snare 0.5, hihat 0.18, openhat 0.9, tom1 0.7, tom2 1.0, ride 2.2, crash1 2.6, crash2 3.0, cowbell 0.5, clap 0.45.
4. Loudness must be balanced across a kit: when all sounds of a layer are played in a groove, none jumps out. Cymbals sit a little below the shells.
5. Mono-compatible stereo: kick and snare body centered, width only from air, wires, cymbals and early reflections.

## Musical direction
Velocity layers are different performances, not the same file scaled: harder means brighter, more beater/stick click, more pitch drop, more wire response, longer bloom; softer means darker and rounder. Round robins differ subtly: mode amplitudes, strike point, noise seed, pitch within about 0.6 percent. They must never sound like a different drum.

**akustik** - warm studio kit, 22" kick with a felt beater, light early room.
- kick: fundamental settling near 52 Hz with a quick drop from about 120 Hz, second shell mode near 95 Hz, felt thud 2 to 3 kHz, no long boom.
- snare: 14 x 5.5" shell, head modes near 185 and 330 Hz with circular-membrane ratios, snare wires as noise driven by the head's envelope (wires rattle on slightly after the head), crack around 2 to 5 kHz, a touch of ring.
- tom1 near 135 Hz and tom2 near 85 Hz: singing tone with a pitch bend, membrane modes 1, 1.59, 2.14, 2.30, 2.65, 2.92, stick attack.
- hihat: tight closed "tss" with a real stick "tick"; openhat: washy, sizzling, same cymbal pair as the closed one.
- ride: clear stick ping on top of a dark, controlled wash. crash1 bright and fast, crash2 larger, darker, slower bloom.
- cowbell: two dominant partials plus body modes, dry. clap: several people, 3 to 4 staggered bursts, but the first one at sample 0.

**metal** - modern metal: tight, bright, aggressive, meant for fast double kick at 200 bpm.
- kick: very short, clicky beater at 3.5 to 6 kHz, solid 60 Hz thump, scooped 250 to 450 Hz, tail gone by about 180 ms so 16th notes stay separate.
- snare: tuned up near 220 Hz, big crack, parallel-compressed feel, short gated room. Toms: huge attack, deep, scooped, controlled decay.
- cymbals: brighter and cutting; ride with a strong bell component; crashes explosive.

**808** - analog drum machine character, faithful in method: bridged-T style kick with long sine decay and slight pitch drop, two-tone snare plus high-passed noise, six square-wave oscillators through bandpass and highpass for hats and cymbals, square-pair cowbell (540 and 800 Hz), multi-burst clap. Mild analog saturation.

## Work method
1. Write `sesler.js`.
2. Write `kontrol.js` that renders all 198 sounds and verifies every hard rule, printing for each: peak, time to 50 percent of peak, spectral centroid, RMS over the first 200 ms, T60-ish decay, DC. Also check that centroid rises from soft to hard, and that the kits differ clearly from each other.
3. Run it, look at the numbers critically as a mix engineer, and fix the weak ones. Do at least two improvement passes on snare, hihat, ride and the crashes: those are where synthesis usually fails (metallic buzz, periodic beating, white-noise "pssh"). Then stop.
4. Write `NOTLAR.md`: at most 15 lines, what each kit is made of and which sounds you are least happy with. Be honest.

Work only inside the current folder. Do not ask questions. Do not write WAV files or anything else.

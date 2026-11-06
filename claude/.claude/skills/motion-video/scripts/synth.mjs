#!/usr/bin/env node
// Music and sound effects synthesized in code: the fallback when there is no
// ElevenLabs key, and the source of UI sounds placed on the beat grid. Pure
// functions of time with seeded noise, so the same arguments give the same
// file. Writes 48 kHz stereo 16-bit WAV.
//
//   node synth.mjs music --bpm 120 --dur 20 --out audio/music.wav [--root 57] [--seed 1]
//   node synth.mjs sfx --cues data/cues.json --dur 20 --out audio/sfx.wav
//
// music: minor i–VI–III–VII progression on --root (MIDI note, 57 = A). Pads open,
// kick and bass enter after the intro, hats, claps and a plucked arpeggio after
// that, the last bar drops to pads and the tail fades out. Cut on its bars:
// one bar = 240 / bpm seconds, and beat 0 is at 0.000 s.
// cues.json: [{ "t": 2.0, "type": "whoosh", "len": 0.6, "gain": 0.8 }, ...]
// types: click, tick, pop, thump, whoosh. A whoosh peaks at t, so it lands on the cut.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const args = process.argv.slice(2);
const mode = args[0];
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const SR = 48000;
const DUR = Number(opt('dur', 20));
const N = Math.round(DUR * SR);
const L = new Float32Array(N), R = new Float32Array(N);
const KL = new Float32Array(N), KR = new Float32Array(N);   // kick bus, kept out of the sidechain duck
let seed = Number(opt('seed', 1)) * 7919 + 1;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Adds fn(t) (t = seconds since start, returns [l, r] or a number) into a bus.
function add(start, len, fn, [bl, br] = [L, R]) {
  const a = Math.max(0, Math.round(start * SR)), b = Math.min(N, Math.round((start + len) * SR));
  for (let i = a; i < b; i++) {
    const v = fn(i / SR - start);
    if (typeof v === 'number') { bl[i] += v; br[i] += v; } else { bl[i] += v[0]; br[i] += v[1]; }
  }
}
// Band-limited sawtooth (polyBLEP) and a 2-pole state-variable filter.
function saw(freq) {
  let ph = 0;
  const dt = freq / SR;
  return () => {
    ph += dt; if (ph >= 1) ph -= 1;
    let v = 2 * ph - 1;
    if (ph < dt) { const x = ph / dt; v -= x + x - x * x - 1; }
    else if (ph > 1 - dt) { const x = (ph - 1) / dt; v -= x * x + x + x + 1; }
    return v;
  };
}
function svf() {
  let lp = 0, bp = 0;
  return (x, cutoff, q = 0.7) => {
    const f = 2 * Math.sin(Math.PI * Math.min(cutoff, SR / 6) / SR);
    lp += f * bp; const hp = x - lp - bp / q; bp += f * hp;
    return { lp, bp, hp };
  };
}

function music() {
  const bpm = Number(opt('bpm', 120)), root = Number(opt('root', 57));
  const beat = 60 / bpm, bar = 4 * beat, bars = Math.ceil(DUR / bar);
  const intro = Math.min(2, Math.floor(bars / 4)), full = Math.min(4, Math.floor(bars / 2));
  const last = bars - 1;
  const CHORDS = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]];   // i VI III VII
  const kicks = [];

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar, chord = CHORDS[b % 4];
    // Pad: two detuned saws per chord tone, one per side, through a slowly opening low-pass.
    for (const iv of [...chord, chord[0] - 12]) {
      const sl = saw(hz(root + iv) * 1.0035), sr = saw(hz(root + iv) / 1.0035), fl = svf(), fr = svf();
      add(t0, bar + 0.6, (t) => {
        const env = Math.min(1, t / 0.35) * (t > bar ? Math.exp(-(t - bar) * 7) : 1);
        const cut = 700 + 500 * Math.sin((t0 + t) * 0.4) ** 2;
        return [fl(sl(), cut).lp * env * 0.07, fr(sr(), cut).lp * env * 0.07];
      });
    }
    if (b < intro || b === last) continue;
    for (let k = 0; k < 4; k++) {
      const tb = t0 + k * beat;
      kicks.push(tb);
      // Kick: pitch-dropping sine with a short click.
      let ph = 0;
      add(tb, 0.45, (t) => {
        ph += 2 * Math.PI * (45 + 110 * Math.exp(-t * 28)) / SR;
        return Math.sin(ph) * Math.exp(-t * 7) * 0.9 + noise() * Math.exp(-t * 300) * 0.15;
      }, [KL, KR]);
      // Bass on the off-beat eighth: saw + sub through a low-pass.
      const bs = saw(hz(root + chord[0] - 24)), bf = svf();
      add(tb + beat / 2, beat * 0.45, (t) => {
        const env = Math.min(1, t / 0.005) * Math.exp(-t * 5);
        return (bf(bs(), 380).lp * 0.5 + Math.sin(2 * Math.PI * hz(root + chord[0] - 24) * t) * 0.5) * env * 0.35;
      });
      if (b < full) continue;
      // Hats on the off-beats, claps on 2 and 4, a plucked arpeggio on sixteenths.
      const hf = svf();
      add(tb + beat / 2, 0.08, (t) => hf(noise(), 7000).hp * Math.exp(-t * 60) * 0.12);
      if (k % 2 === 1) {
        const cf = svf();
        add(tb, 0.3, (t) => {
          const burst = [0, 0.011, 0.022].reduce((s, o) => s + (t >= o ? Math.exp(-(t - o) * (o < 0.02 ? 300 : 18)) : 0), 0);
          return cf(noise(), 1500, 1.4).bp * burst * 0.22;
        });
      }
      for (let s = 0; s < 4; s++) {
        const note = root + 12 + chord[[0, 1, 2, 1][s]], f = hz(note), pan = s % 2 ? 0.3 : 0.7;
        add(tb + s * beat / 4, 0.3, (t) => {
          const v = (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * f * t)) * Math.exp(-t * 14) * 0.07;
          return [v * (1 - pan) * 2, v * pan * 2];
        });
      }
    }
  }
  // Sidechain: everything but the kick ducks briefly on each kick, so it breathes.
  let ki = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    while (ki + 1 < kicks.length && kicks[ki + 1] <= t) ki++;
    const d = kicks.length && t >= kicks[ki] ? 1 - 0.35 * Math.exp(-(t - kicks[ki]) * 9) : 1;
    L[i] = L[i] * d + KL[i]; R[i] = R[i] * d + KR[i];
  }
  master(1.5);
}

function sfx() {
  const cues = JSON.parse(readFileSync(opt('cues', 'data/cues.json'), 'utf8'));
  for (const c of cues) {
    const g = c.gain ?? 1, len = c.len ?? 0.6;
    if (c.type === 'click') add(c.t, 0.05, (t) => (noise() * Math.exp(-t * 900) * 0.6 + Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 120) * 0.4) * g);
    else if (c.type === 'tick') add(c.t, 0.03, (t) => Math.sin(2 * Math.PI * 2000 * t) * Math.exp(-t * 200) * 0.5 * g);
    else if (c.type === 'pop') {
      let ph = 0;
      add(c.t, 0.15, (t) => { ph += 2 * Math.PI * (300 + 700 * Math.exp(-t * 40)) / SR; return Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-t * 30) * 0.6 * g; });
    } else if (c.type === 'thump') {
      let ph = 0;
      add(c.t, 0.5, (t) => { ph += 2 * Math.PI * (45 + 90 * Math.exp(-t * 25)) / SR; return (Math.sin(ph) * Math.exp(-t * 9) + noise() * Math.exp(-t * 400) * 0.2) * 0.8 * g; });
    } else if (c.type === 'whoosh') {
      // Band-passed noise that sweeps up and pans left to right, peaking at c.t.
      const fl = svf(), fr = svf(), start = c.t - 0.75 * len;
      add(start, len, (t) => {
        const u = t / len, env = u < 0.75 ? (u / 0.75) ** 2 : (1 - (u - 0.75) / 0.25) ** 1.5;
        const cut = 300 + 3200 * env, n = noise();
        return [fl(n, cut, 1.2).bp * env * (1 - u * 0.6) * 0.5 * g, fr(n, cut, 1.2).bp * env * (0.4 + u * 0.6) * 0.5 * g];
      });
    } else console.error(`unknown cue type: ${c.type}`);
  }
  master(0);
}

// Soft clip, peak at -1 dBFS, short fade in and an optional fade out.
function master(fadeOut) {
  let peak = 0;
  for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * 1.2); R[i] = Math.tanh(R[i] * 1.2); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  const k = peak > 0 ? 0.89 / peak : 1;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const f = Math.min(1, t / 0.01) * (fadeOut > 0 ? Math.min(1, (DUR - t) / fadeOut) : 1);
    L[i] *= k * f; R[i] *= k * f;
  }
}

function writeWav(file) {
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, buf);
  console.log(`${file}: ${DUR} s`);
}

if (mode === 'music') music();
else if (mode === 'sfx') sfx();
else { console.error('usage: synth.mjs music|sfx [options]   (see the header of this file)'); process.exit(1); }
writeWav(opt('out', `audio/${mode}.wav`));

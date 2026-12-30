'use strict';

const assert = require('node:assert/strict');
const { KITS, SOUNDS, render } = require('./sesler.js');
const sr = Number(process.argv[2] || 48000);
const secs = { kick: .5, snare: .5, hihat: .18, openhat: .9, tom1: .7, tom2: 1, ride: 2.2, crash1: 2.6, crash2: 3, cowbell: .5, clap: .45 };
assert.deepEqual(KITS, ['akustik', 'metal', '808']);
assert.deepEqual(SOUNDS, Object.keys(secs));
const cymbals = ['hihat', 'openhat', 'ride', 'crash1', 'crash2'];
const shells = ['kick', 'snare', 'tom1', 'tom2'];
const db = x => 10 * Math.log10(Math.max(x, 1e-24));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const failures = [];
function check(ok, message) { if (!ok) failures.push(message); }

// 50% overlapped Hann STFT. Include a frame centered on sample zero so the
// attack counts. Keep time-integrated magnitudes and a separate power spectrum.
const N = 2 ** Math.round(Math.log2(sr * .043));
const cos = new Float64Array(N), sin = new Float64Array(N), reverse = new Uint32Array(N);
const re = new Float64Array(N), im = new Float64Array(N);
for (let j = 0; j < N; j++) {
  cos[j] = Math.cos(2 * Math.PI * j / N);
  sin[j] = Math.sin(2 * Math.PI * j / N);
  reverse[j] = (reverse[j >> 1] >> 1) | ((j & 1) * N / 2);
}
function spectrum(L, R) {
  const power = new Float64Array(N / 2);
  let mass = 0, moment = 0;
  for (let start = -N / 2; start < L.length; start += N / 2) {
    im.fill(0);
    for (let j = 0; j < N; j++) {
      const i = start + j;
      re[reverse[j]] = i < 0 || i >= L.length ? 0 : .25 * (L[i] + R[i]) * (1 - cos[j]);
    }
    for (let h = 1; h < N; h *= 2) {
      const step = N / (2 * h);
      for (let i = 0; i < N; i += 2 * h) {
        for (let j = i, k = 0; j < i + h; j++, k += step) {
          const b = j + h;
          const u = re[b] * cos[k] + im[b] * sin[k];
          const v = im[b] * cos[k] - re[b] * sin[k];
          re[b] = re[j] - u;
          im[b] = im[j] - v;
          re[j] += u;
          im[j] += v;
        }
      }
    }
    for (let j = 1; j < power.length; j++) {
      const e = re[j] ** 2 + im[j] ** 2;
      const magnitude = Math.sqrt(e);
      mass += magnitude;
      moment += j * magnitude;
      power[j] += e;
    }
  }
  let total = 0, weighted = 0, energyMoment = 0;
  const bands = new Float64Array(48);
  for (let j = 1; j < power.length; j++) {
    const f = sr * j / N, e = power[j];
    total += e;
    energyMoment += e * f;
    // Approximate headphone presence weighting, not a LUFS measurement.
    weighted += e * (1 + 1.1 * f * f / (f * f + 1800 ** 2)) / ((1 + (104 / f) ** 2) * (1 + (f / 9800) ** 2));
    bands[Math.max(0, Math.min(47, Math.floor(5 * Math.log2(f / 30))))] += e;
  }
  return { centroid: moment * sr / N / mass, energyHz: energyMoment / total,
    weight: weighted / total, bands: bands.map(x => x / total) };
}

function measure(kit, sound, layer, rr) {
  const id = `${kit}/${sound}/${layer}/${rr}`;
  const { L, R } = render(kit, sound, layer, rr, sr);
  const n = Math.round((sound === 'kick' && kit === '808' ? 1.4 : secs[sound]) * sr);
  assert(L instanceof Float32Array && R instanceof Float32Array && L.length === n && R.length === n, id);
  let peak = 0, left = 0, right = 0, mid = 0, side = 0, early = 0, late = 0, tail = 0;
  const block = Math.round(sr / 200), window = Math.min(n, Math.round(.2 * sr));
  const envelope = new Float64Array(Math.ceil(n / block));
  for (let i = 0; i < n; i++) {
    const a = L[i], b = R[i];
    peak = Math.max(peak, Math.abs(a), Math.abs(b));
    left += a;
    right += b;
    mid += (a + b) ** 2 * .25;
    side += (a - b) ** 2 * .25;
    const e = (a * a + b * b) * .5;
    envelope[Math.floor(i / block)] += e;
    if (i < window) early += e;
    if (i >= sr * .18) late = Math.max(late, Math.abs(a), Math.abs(b));
    if (i >= n - sr * .001) tail = Math.max(tail, Math.abs(a), Math.abs(b));
  }
  assert(Number.isFinite(peak) && peak > 0 && peak < 1, `${id}: NaN, infinite, silent or clipped`);
  const [lo, hi] = [[.22, .35], [.5, .65], [.8, .95]][layer];
  check(peak >= lo && peak <= hi, `${id}: peak ${peak}`);
  const dc = Math.max(Math.abs(left), Math.abs(right)) / n;
  check(dc < .002, `${id}: DC ${dc}`);
  check(L[n - 1] === 0 && R[n - 1] === 0 && tail < .0005 * peak, `${id}: abrupt ending`);
  check(Math.abs(L[0]) + Math.abs(R[0]) > 1e-7, `${id}: silent first sample`);
  const half = channel => channel.findIndex(x => Math.abs(x) >= .5 * peak);
  const l50 = half(L), r50 = half(R);
  const ms = 1000 * Math.max(l50, r50) / sr;
  check(Math.min(l50, r50) >= 0 && ms <= (sound === 'kick' ? 4 : 2), `${id}: attack ${ms.toFixed(3)} ms`);
  const width = db(side / mid);
  check(width < (['kick', 'snare'].includes(sound) ? -14 : -6), `${id}: side/mid ${width.toFixed(1)} dB`);
  if (kit === 'metal' && sound === 'kick') check(late < peak * .026, `${id}: kick rings beyond 180 ms`);
  const threshold = Math.max(...envelope) * 1e-6;
  const t60 = Math.round(1000 * Math.min(n, (1 + envelope.findLastIndex(e => e > threshold)) * block) / sr);
  const spec = spectrum(L, R);
  const rms = Math.sqrt(early / window);
  const level = db(rms * rms * spec.weight / peak ** 2);
  console.log(`${id.padEnd(20)} ${peak.toFixed(3)} ${ms.toFixed(3).padStart(6)} ${spec.centroid.toFixed(0).padStart(6)} ${spec.energyHz.toFixed(0).padStart(6)} ${rms.toFixed(4)} ${String(t60).padStart(5)} ${dc.toExponential(1).padStart(8)} ${width.toFixed(1).padStart(6)} ${level.toFixed(1).padStart(6)}`);
  return { ...spec, level, envelope: envelope.map(e => e / (mid + side)) };
}

// Hellinger distance of spectral and temporal energy distributions (0 = identical).
function distance(a, b) {
  let overlap = 0;
  for (let j = 0; j < Math.min(a.length, b.length); j++) overlap += Math.sqrt(a[j] * b[j]);
  return Math.sqrt(Math.max(0, 1 - overlap));
}
console.log(`${sr} Hz | RMS200 linear; T60 = last 5 ms block above -60 dB; S/M and weighted mix relative to peak in dB`);
console.log('kit/sound/layer/rr    peak  t50ms  ctrHz  pwrHz RMS200 T60ms   max|DC|   S/M    mix');
const data = {};
for (const kit of KITS) {
  const tracks = data[kit] = {};
  for (const sound of SOUNDS) {
    const hits = tracks[sound] = [];
    for (let layer = 0; layer < 3; layer++) {
      for (let rr = 0; rr < 2; rr++) hits.push(measure(kit, sound, layer, rr));
    }
    for (let rr = 0; rr < 2; rr++) {
      check(hits[4 + rr].centroid > hits[rr].centroid, `${kit}/${sound}/${rr}: soft to hard centroid falls`);
    }
  }
  for (let i = 0; i < 6; i++) {
    const levels = sounds => sounds.map(sound => tracks[sound][i].level);
    const body = mean(levels(shells)), air = mean(levels(cymbals));
    const spread = Math.max(...levels(SOUNDS)) - Math.min(...levels(SOUNDS));
    console.log(`${kit} ${i >> 1}/${i % 2} shells ${body.toFixed(1)} cymbals ${air.toFixed(1)} spread ${spread.toFixed(1)} dB`);
    check(air < body && body - air < 7 && spread < 10, `${kit}/${i >> 1}/${i % 2}: mix balance`);
  }
}
for (let i = 0; i < KITS.length; i++) {
  for (const other of KITS.slice(i + 1)) {
    const kit = KITS[i];
    const differences = SOUNDS.map(sound => mean(data[kit][sound].map((a, j) => {
      const b = data[other][sound][j];
      return Math.hypot(distance(a.bands, b.bands), distance(a.envelope, b.envelope));
    })));
    console.log(`${kit} vs ${other} [${SOUNDS.join(' ')}]: ${differences.map(d => d.toFixed(2)).join(' ')}`);
    check(mean(differences) > .2 && Math.min(...differences) > .07, `${kit}/${other}: insufficient kit separation`);
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log('198/198 OK');

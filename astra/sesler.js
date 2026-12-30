(() => {
  'use strict';

  const KITS = ['akustik', 'metal', '808'];
  const SOUNDS = ['kick', 'snare', 'hihat', 'openhat', 'tom1', 'tom2', 'ride', 'crash1', 'crash2', 'cowbell', 'clap'];
  const lengths = [.5, .5, .18, .9, .7, 1, 2.2, 2.6, 3, .5, .45];
  const tau = 2 * Math.PI;
  const { sin, cos, exp, sqrt, abs, min, max } = Math;

  function random(seed) {
    let x = seed | 0;
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 2147483648 - 1;
    };
  }

  // Topology-preserving state variable filter. The band output has unity peak gain.
  function filter(sr, hz, q, type = 'band') {
    let s1 = 0, s2 = 0, a, b, c;
    const k = 1 / q;
    function tune(f) {
      const g = Math.tan(Math.PI * min(.445, f / sr));
      a = 1 / (1 + g * (g + k));
      b = g * a;
      c = g * b;
    }
    tune(hz);
    function tick(x) {
      const d = x - s2;
      const bp = a * s1 + b * d;
      const lp = s2 + b * s1 + c * d;
      s1 = 2 * bp - s1;
      s2 = 2 * lp - s2;
      return type === 'band' ? k * bp : type === 'low' ? lp : x - k * bp - lp;
    }
    tick.tune = tune;
    return tick;
  }

  // Fixed-frequency damped mode. Decay times throughout are amplitude e-folding times.
  function mode(bus, sr, f, gain, decay, phase, pan = 0, side = null) {
    if (f > sr * .46) return;
    const w = tau * f / sr, r = exp(-1 / (sr * decay));
    const a = 2 * r * cos(w), b = r * r;
    let y = gain * cos(phase), z = gain * cos(phase - w) / r;
    const end = min(bus.length, Math.ceil(9 * sr * decay));
    for (let i = 0; i < end; i++) {
      bus[i] += y;
      if (side) side[i] += y * pan;
      const next = a * y - b * z;
      z = y;
      y = next;
    }
  }

  // Stick or beater: the contact patch excites several short, unequal resonances.
  function impact(d, hz, life, grain) {
    const { sr, hit, v, rng } = d;
    const f = hz * (.73 + .31 * v + .019 * rng());
    const wood = filter(sr, .54 * f, 1.8), edge = filter(sr, 1.44 * f, 1.25);
    for (const [ratio, gain, time] of [[.48, .38, 1.8], [1, .8, 1], [1.31, .48, .68], [1.93, .32 * v + .16, .47]]) {
      mode(hit, sr, f * ratio, gain, life * time, rng() * .45);
    }
    const end = min(hit.length, Math.ceil(sr * life * 15));
    const contact = max(2, sr * .34 / f);
    for (let i = 0; i < end; i++) {
      const x = rng();
      hit[i] += grain * (wood(x) + (.42 + v) * edge(x)) * exp(-i / (sr * life * 2.6));
      if (i < contact) hit[i] *= .045 + .955 * sin(.5 * Math.PI * i / contact);
    }
  }

  function shell(d) {
    const { name, sr, m, v, pitch, metal, analog, rng } = d;
    const kick = name === 'kick', snare = name === 'snare', high = name === 'tom1';
    let f, life, bend, fall, modes;
    if (kick) {
      f = analog ? 49 : metal ? 60 : 52;
      life = analog ? .295 : metal ? .039 : .081;
      bend = analog ? .16 + .25 * v : .79 + .64 * v;
      fall = analog ? .022 : metal ? .008 : .013;
      modes = analog ? [[1, 1, 1], [2, .065, .17]] :
        [[1, 1, 1], [1.83, .35, .64], [2.46, .19, .45], [3.16, .12, .37], [metal ? 9.2 : 5.21, .065, .21]];
      impact(d, analog ? 1410 : metal ? 4670 : 2580, analog ? .00052 : metal ? .0015 : .00105, metal ? 2.25 : 1.38);
    } else if (snare) {
      f = analog ? 180 : metal ? 220 : 185;
      life = analog ? .071 : metal ? .056 : .073;
      bend = .048 + .118 * v;
      fall = .012;
      modes = analog ? [[1, 1, 1], [1.84, .64, .67]] :
        [[1, 1, 1], [1.59, .24, .49], [1.784, .53, .82], [2.14, .26, .58], [2.30, .21, .43], [2.65, .18, .94], [2.92, .21, .44], [4.16, .13, .31], [5.71, .08, .3]];
      impact(d, analog ? 1950 : metal ? 4110 : 3210, .00145, 2.5);
    } else {
      f = high ? (metal ? 118 : analog ? 142 : 135) : (metal ? 76 : analog ? 91 : 85);
      life = (high ? .128 : .185) * (metal ? .69 : 1);
      bend = .087 + .23 * v;
      fall = .028;
      modes = analog ? [[1, 1, 1], [1.52, .14, .4], [2, .075, .19]] :
        [[1, 1, 1], [1.59, .42, .66], [2.14, .25, .47], [2.30, .19, .63], [2.65, .13, .36], [2.92, .14, .42], [4.03, .09, .28]];
      impact(d, analog ? 1360 : metal ? 3760 : 2460, .00125, 1.65);
    }
    life *= .85 + .2 * v;
    const stick = rng();
    for (const [ratio, level, sustain] of modes) {
      const freq = tau * f * pitch * ratio;
      const gain = level * (ratio === 1 ? 1 : (.65 + .44 * v) * (1 + .095 * stick * cos(ratio * 3) + .046 * rng()));
      const decay = life * sustain;
      const slide = bend * fall / sqrt(ratio);
      const phase = .12 + rng() * (ratio === 1 ? .05 : .52);
      const end = min(m.length, Math.ceil(9 * sr * decay));
      for (let i = 0; i < end; i++) {
        const t = i / sr;
        m[i] += gain * exp(-t / decay) * sin(phase + freq * (t + slide * (1 - exp(-t / fall))));
      }
    }
    if (snare) wires(d, life);
    else {
      const skin = filter(sr, kick ? (metal ? 1250 : 730) : 1050, .97);
      const slap = filter(sr, kick && metal ? 4800 : 2690, 1.7);
      for (let i = 0; i < sr * .11; i++) {
        const x = rng(), t = i / sr;
        m[i] += (analog ? .09 : .52) * (.5 + v) * (skin(x) * exp(-t / .014) + v * slap(x) * exp(-t / .006));
      }
    }
  }

  function wires(d, life) {
    const { m, s, sr, rng, v, metal, analog } = d;
    const hp = filter(sr, analog ? 1900 : 1120, .68, 'high');
    const lp = filter(sr, 10300, .77, 'low');
    const air = filter(sr, 7100, 1.1);
    if (analog) {
      // Independent noise VCA, not triggered by individual cycles of the head.
      for (let i = 0; i < m.length; i++) {
        const t = i / sr;
        if (!(i % 32)) lp.tune(3400 + (2700 + 6900 * v) * exp(-t / .09));
        const env = (1 - exp(-t / .00036)) * (.72 + .79 * v) * exp(-t / (life * 1.21));
        m[i] += env * lp(hp(rng()));
        s[i] += env * air(rng()) * .085;
      }
      return;
    }
    const crack = filter(sr, metal ? 4250 : 3240, 1.67);
    // Strands chatter in sympathy with the rectified head motion. The lower
    // head keeps driving them after the initial sharp contact has died away.
    const strands = [1843, 2571, 3827, 5361, 7943].map(f => filter(sr, f * (metal ? 1.13 : 1), 8.2));
    const follower = 1 - exp(-1 / (sr * .00145));
    const release = 1 - exp(-1 / (sr * .031));
    let drive = 0, detector = 0;
    for (let i = 0; i < m.length; i++) {
      const t = i / sr;
      if (!(i % 32)) lp.tune(3200 + (3300 + 6240 * v) * exp(-t / .067));
      drive += (abs(m[i]) - drive) * follower;
      const x = hp(rng());
      const onset = 1 - exp(-t / .00165);
      const decay = exp(-t / (life * 1.37));
      const env = onset * (.71 + .74 * v) * (.54 * decay + .92 * drive);
      const contact = x * (.46 + min(1, abs(m[i]))) + .42 * rng();
      let rattle = 0;
      for (const strand of strands) rattle += strand(contact);
      const snap = crack(x) * exp(-t / .013) * (metal ? 2.63 : 1.74);
      m[i] += env * lp((.36 + .38 * decay) * x + 1.04 * rattle + snap);
      s[i] += env * air(rng()) * .15;
      if (metal) {
        const power = m[i] * m[i];
        detector += (power - detector) * (power > detector ? follower : release);
        const parallel = .68 + .51 / sqrt(.12 + detector);
        m[i] *= parallel;
        s[i] *= parallel;
      }
    }
  }

  // Plate energy by octave region, from low flexural modes up to edge shimmer.
  // The two hat articulations excite the same pair, with different damping.
  const plates = {
    hihat:  [.11, .24, .58, 1, 1.12, .81],
    ride:   [.48, .76, 1, .71, .43, .24],
    crash1: [.26, .58, .84, 1, .81, .56],
    crash2: [.53, .84, 1, .89, .63, .36]
  };

  function plate(d) {
    const { sr, m, s, v, name, metal, pitch, rng } = d;
    const closed = name === 'hihat', hat = closed || name === 'openhat';
    const ride = name === 'ride', large = name === 'crash2';
    const profile = plates[hat ? 'hihat' : name];
    const shape = random(0x2ea781 ^ (hat ? 79 : ride ? 379 : large ? 593 : 1019) ^ (metal ? 0x71314 : 0));
    const life = (closed ? .027 : hat ? .151 : ride ? .373 : large ? .571 : .452) * (.81 + .22 * v);
    const bloom = (closed ? .00065 : hat ? .003 : ride ? .014 : large ? .029 : .015) * (metal ? .62 : 1) * (.78 + .38 * v);
    const bright = (metal ? 1.19 : 1) * (.71 + .34 * v);
    const bands = [370, 895, 1690, 3220, 5860, 9730, 15400];
    for (let j = 0; j < 6; j++) {
      const count = 24 + j * 12;
      const weight = profile[j] * bright ** ((j - 2) * .74) / sqrt(count);
      for (let k = 0; k < count; k++) {
        const f = bands[j] + (bands[j + 1] - bands[j]) * (k + .5 + .48 * shape()) / count;
        const decay = life * (1.15 - .085 * j) * (1 + .34 * shape());
        const gain = weight * (1 + .51 * shape()) * (1 + .16 * rng());
        const hz = f * (1 + (pitch - 1) * .33);
        mode(m, sr, hz, gain, decay, Math.PI * rng(), .46 * shape(), s);
        if (hat && k % 3 === 0) {
          // The heavier bottom plate is choked through the pedal on closed hits.
          mode(m, sr, hz * (1.077 + .024 * shape()), gain * (closed ? 1.22 : .71),
            decay * (closed ? .44 : .86), Math.PI * rng(), -.35 * shape(), s);
        }
      }
    }
    // Two dispersive paths: a moving edge changes phase much more rapidly
    // than the bell. Read backwards to keep the dry modal history intact.
    const swing = sr * (hat ? .00012 : ride ? .00023 : .00052) * (.6 + .5 * v);
    for (let i = m.length - 1; i >= 0; i--) {
      const t = i / sr;
      const motion = .54 + .29 * sin(81 * t) + .15 * sin(137 * t) + .09 * sin(231 * t);
      const lag = min(i, swing * motion * exp(-t / (life * .94)));
      const j = Math.floor(lag), a = lag - j;
      const x = i - j, y = max(0, x - 1);
      m[i] = .79 * m[i] + .61 * (m[x] * (1 - a) + m[y] * a);
      s[i] = .79 * s[i] + .61 * (s[x] * (1 - a) + s[y] * a);
    }
    const sheen = filter(sr, 8600, 1.05), wash = filter(sr, 3450, .96);
    const rim = filter(sr, hat ? 9740 : 5880, 2.73);
    const edgeLife = hat ? .019 : ride ? .036 : large ? .146 : .079;
    let bounce = 1, next = 0;
    const damping = exp(-1 / (sr * (closed ? .0015 : .0039)));
    for (let i = 0; i < m.length; i++) {
      const t = i / sr, onset = 1 - exp(-t / bloom), x = rng();
      if (i >= next) {
        bounce = .68 + .32 * rng();
        next += sr * (hat ? .0049 : .0077) * (1 + .59 * rng());
      }
      const contact = rim(rng()) * bounce * (hat ? 2.14 : ride ? .37 : 1.29);
      bounce *= damping;
      // High-frequency splash precedes the slower bloom of the bow.
      const edge = sheen(x) * bright * exp(-t / edgeLife);
      const spray = (1 - exp(-t / .0012)) * (hat ? 1.36 : ride ? .57 : metal ? 1.82 : 1.42);
      const hiss = wash(x) * (hat ? .78 : ride ? .41 : .67);
      m[i] = edge * spray + onset * (m[i] + (hiss + contact) * exp(-t / (life * .81)));
      s[i] *= onset;
    }
    impact(d, hat ? 6620 : ride ? 3980 : 5160, hat ? .00085 : .00145, hat ? 1.95 : 2.06);
    if (ride) {
      for (const [f, a, decay] of [[818, .44, .18], [1727, 1, .23], [2762, .73, .138], [3870, .61, .069], [5734, .42, .043]]) {
        const hz = f * (metal ? 1.19 : 1) * pitch;
        const strength = a * (metal ? .72 : .48) * (.8 + .24 * v);
        mode(m, sr, hz, strength, decay * .63, rng() * 2);
        mode(m, sr, hz * 1.038, strength * .58, decay * .42, rng() * 2);
      }
    }
  }

  // Six free-running dividers feeding the metallic noise bus, or the two cowbell taps.
  function machine(d) {
    const { sr, m, s, v, pitch, rng, name } = d;
    const bell = name === 'cowbell', closed = name === 'hihat', hat = closed || name === 'openhat';
    const ride = name === 'ride', large = name === 'crash2';
    const freqs = bell ? [540, 800] : [205.3, 304.4, 369.6, 522.7, 540, 800];
    const rate = 4 * sr;
    const phase = freqs.map(() => .5 + .5 * rng());
    const step = freqs.map(f => f * pitch / rate);
    const center = hat ? 8860 : ride ? 5190 : large ? 6140 : 7810;
    const bp = filter(rate, bell ? 720 : center, bell ? 1.28 : ride ? 3.1 : 2.4);
    const hp = filter(rate, bell ? 395 : hat ? 6550 : ride ? 2370 : 3420, .72, 'high');
    const lp = filter(rate, bell ? 1550 : 9700 + 4290 * v, .64, 'low');
    const fizz = filter(sr, 9430, 1.75);
    const life = (bell ? .092 : closed ? .024 : hat ? .152 : ride ? .37 : large ? .58 : .43) * (.82 + .22 * v);
    const delay = Math.round(.00037 * sr);
    const rise = bell ? .0006 : hat ? .0011 : ride ? .002 : large ? .017 : .008;
    for (let i = 0; i < m.length; i++) {
      const t = i / sr;
      if (!bell && !(i % 32)) {
        const sweep = exp(-t / (life * .48));
        bp.tune(center * (.91 + (.07 + .13 * v) * sweep));
        lp.tune(8300 + (1100 + 5400 * v) * sweep);
      }
      let sum = 0;
      for (let j = 0; j < 4; j++) {
        let x = 0;
        for (let k = 0; k < phase.length; k++) {
          phase[k] += step[k];
          if (phase[k] >= 1) phase[k]--;
          x += phase[k] < .5 ? -1 : 1;
        }
        sum += lp(hp(bp(x)));
      }
      const env = exp(-t / life) + (bell ? .74 : .46) * exp(-t / .022);
      const charge = 1 - exp(-t / rise);
      m[i] = sum * env * charge;
      if (!bell) {
        m[i] += fizz(sum) * (.16 + .65 * v) * charge * exp(-1.9 * t / life);
        s[i] = .12 * m[max(0, i - delay)];
      }
    }
    impact(d, bell ? 1630 : ride ? 4310 : 7340, .00085, 1.12);
  }

  function cowbell(d) {
    const { m, sr, pitch, rng, v, metal } = d;
    const f = pitch * (metal ? 1.085 : 1);
    for (const [hz, amp, decay] of [[552, 1, .09], [837, .84, .073], [1211, .24, .048], [1673, .34, .031], [2491, .24, .028], [3725, .19, .018]]) {
      mode(m, sr, f * hz, amp * (hz > 900 ? .48 + .72 * v : 1), decay * (.81 + .24 * v), rng());
    }
    impact(d, 2730, .0012, 1.14);
  }

  function clap(d) {
    const { sr, m, s, v, analog, metal, rng } = d;
    const spacing = analog ? .0107 : metal ? .0085 : .0119;
    for (let j = 0; j < 4; j++) {
      const start = Math.round(j * spacing * sr * (1 + (analog ? 0 : .07 * rng())));
      const palms = filter(sr, (analog ? 1030 : 1270 + 220 * rng()), 1.24);
      const edge = filter(sr, (metal ? 4850 : 3360) * (.74 + .36 * v), 1.15);
      const pan = analog ? 0 : .23 * rng();
      const decay = j === 3 ? .062 + .012 * v : .0043;
      for (let i = start; i < m.length; i++) {
        const x = rng(), t = (i - start) / sr;
        const y = (palms(x) + (.44 + .62 * v) * edge(x)) * exp(-t / decay) * (j === 3 ? .49 : 1);
        m[i] += y;
        s[i] += pan * y;
      }
    }
    impact(d, 2400, .0011, 1.64);
  }

  function room(d) {
    const { m, s, sr, metal, analog, name } = d;
    const gated = metal && name === 'snare';
    const amount = (analog ? .014 : gated ? .079 : metal ? .037 : .056) * (name === 'kick' ? .49 : 1);
    const hp = filter(sr, 325, .68, 'high'), lp = filter(sr, 6500, .61, 'low');
    const taps = [.0037, .0053, .0089, .0117, .0163, .0211, .0267, .0323];
    const delays = taps.map(t => Math.round(sr * t));
    const ring = new Float32Array(1 + delays[delays.length - 1]);
    for (let i = 0, p = 0; i < m.length; i++) {
      ring[p] = amount * lp(hp(m[i]));
      let left = 0, right = 0;
      for (let j = 0; j < delays.length; j += 2) {
        const a = p - delays[j], b = p - delays[j + 1];
        left += ring[a < 0 ? a + ring.length : a] * (1 - j * .09);
        right += ring[b < 0 ? b + ring.length : b] * (1 - j * .09);
      }
      const gate = gated ? min(1, max(0, (.109 - i / sr) / .032)) : 1;
      m[i] += (left + right) * gate;
      s[i] += (left - right) * gate;
      if (++p === ring.length) p = 0;
    }
  }

  // 2x cubic interpolation and half-band downsampling of just the nonlinear residual.
  function color(x, drive) {
    const a = x * drive;
    return x * (1 / sqrt(1 + a * a) - 1);
  }

  function finish(channel, sr, drive) {
    const n = channel.length, ramp = Math.round(max(sr * .026, n * .15));
    const pole = exp(-tau * 14 / sr);
    let dc = 0, prev = 0, half = 0, peak = 0;
    for (let i = 0; i < n; i++) {
      const x = channel[i], next = channel[i + 1] || 0;
      const mid = color((9 * (x + next) - prev - (channel[i + 2] || 0)) / 16, drive);
      let y = x + .5 * color(x, drive) + .25 * (half + mid);
      half = mid;
      prev = x;
      dc += (y - dc) * (1 - pole);
      y -= dc;
      if (i >= n - ramp) y *= .5 - .5 * cos(Math.PI * (n - 1 - i) / ramp);
      channel[i] = y;
      peak = max(peak, abs(y));
    }
    channel[n - 1] = 0;
    return peak;
  }

  // Short-window gain staging, before the parallel transient and stereo room returns.
  const levels = [.292, .163, .082, .088, .222, .26, .086, .082, .085, .158, .141];
  const metalLevels = [.292, .156, .077, .079, .222, .26, .076, .074, .076, .13, .136];
  const machineLevels = [.35, .168, .102, .11, .215, .26, .096, .103, .104, .145, .141];
  function mix(d, index, layer) {
    const { sr, m, s, hit, metal, analog, v, name } = d;
    const n = m.length;
    const window = min(n, Math.round(sr * .2));
    let energy = 0, strike = 0;
    for (let i = 0; i < window; i++) energy += m[i] * m[i];
    for (let i = 0; i < .00165 * sr; i++) strike = max(strike, abs(hit[i]));
    const level = (analog ? machineLevels : metal ? metalLevels : levels)[index];
    const body = level * sqrt(window / energy);
    const attack = (analog && name === 'kick' ? .51 + .24 * v : .8 + .34 * v) / strike;
    for (let i = 0; i < n; i++) {
      m[i] = m[i] * body + hit[i] * attack;
      s[i] *= body;
    }
    room(d);
    for (let i = 0; i < n; i++) {
      const mid = m[i];
      m[i] = mid + s[i];
      s[i] = mid - s[i];
    }
    const drive = (metal ? 1.18 : analog ? .68 : .85) * (.79 + .28 * v);
    const peak = max(finish(m, sr, drive), finish(s, sr, drive));
    const gain = [.302, .587, .895][layer] / peak;
    for (let i = 0; i < n; i++) {
      m[i] *= gain;
      s[i] *= gain;
    }
    return { L: m, R: s };
  }

  function render(kit, sound, layer, rr, sampleRate) {
    const k = KITS.indexOf(kit), index = SOUNDS.indexOf(sound);
    if (k < 0 || index < 0 || ![0, 1, 2].includes(layer) || ![0, 1].includes(rr) ||
        !Number.isFinite(sampleRate) || sampleRate < 8000) throw new RangeError('Invalid drum render parameters');
    const analog = k === 2;
    const n = Math.round(sampleRate * (analog && index === 0 ? 1.4 : lengths[index]));
    const rng = random(Math.imul(0x9e3779b1, 1 + k * 66 + index * 6 + layer * 2 + rr));
    const d = {
      sr: sampleRate, name: sound, metal: k === 1, analog, rng,
      pitch: 1 + (rr ? .0019 : -.0019) + .00065 * rng(), v: [.15, .58, 1][layer],
      m: new Float32Array(n), s: new Float32Array(n), hit: new Float32Array(n)
    };
    if (sound === 'clap') clap(d);
    else if (index < 2 || index === 4 || index === 5) shell(d);
    else if (analog) machine(d);
    else if (sound === 'cowbell') cowbell(d);
    else plate(d);
    return mix(d, index, layer);
  }

  const api = { KITS, SOUNDS, render };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.AstraSesler = api;
})();

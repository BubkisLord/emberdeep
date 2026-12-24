// music.js — the soundtrack: instruments made at boot, and a conductor that builds with the fight. The music itself lives in scores.js.
//
// HOW IT WORKS
//  · Instruments are synthesised once into small buffers (INS, DRM), then played back pitched. Nothing is downloaded.
//  · A score (scores.js) is a list of players. There is no standard band: a track has only the players it lists, and each has its own part, effects and place in the room.
//  · Every player says from which level it plays. Biomes have three: calm, fight, elite. Bosses have six rungs, two to a phase (watch, level); health picks the rung, and it never comes back down.
//  · Players join and leave, the volume stays: G.levels (scores.js) evens out every rung.
//  · Attacks do not change the arrangement. Heavy ones get one low note as they land (thud), always the same size.
//  · In the biomes a fight swells in, and the band calms down again once it has been quiet for a while.
//  · Everything here is local: it listens to messages every machine already gets, so online players hear the same thing.
'use strict';
{
  const SR = 32000;
  const TAU = Math.PI * 2;
  const min = Math.min;
  const max = Math.max;
  const floor = Math.floor;
  const round = Math.round;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (a, n) => ((a % n) + n) % n;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let ac = null;
  let outG = null;
  let cur = null;
  let want = null;
  let theme = null;
  let bossT = null;
  let bossE = null;
  let inten = 0;
  let off = 0;
  let singQ = -99;
  // ============================================================ DSP: tiny offline synthesis
  let sd = 1;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 1073741824 - 1;
  const buf = d => new Float32Array(Math.ceil(d * SR));
  const peak = (a, v = 0.9) => {
    let m = 1e-6;
    for (const x of a) m = max(m, Math.abs(x));
    for (let i = 0; i < a.length; i++) a[i] *= v / m;
    return a;
  };
  const rms = (a, v, s = 0) => {
    let e = 0;
    for (let i = s; i < a.length; i++) e += a[i] * a[i];
    e = Math.sqrt(e / (a.length - s)) || 1;
    for (let i = 0; i < a.length; i++) a[i] *= v / e;
    return a;
  };
  const mix = (d, ...L) => {
    const o = buf(d);
    for (const [a, g = 1, t = 0] of L) {
      const s = floor(t * SR);
      for (let i = 0; i < a.length && i + s < o.length; i++) o[i + s] += a[i] * g;
    }
    return o;
  };
  const fade = (a, s = 0.01) => {
    const n = min(a.length, floor(s * SR));
    for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n;
    return a;
  };
  /** decaying partials: P = [[ratio, amp, seconds to fall 60dB]] */
  const add = (f, d, P, at = 0.002) => {
    const o = buf(d);
    for (const [r, a, dc] of P) {
      const w = (TAU * f * r) / SR;
      if (w > 2.9) continue;
      const c = 2 * Math.cos(w);
      const k = Math.exp(-6.9 / (dc * SR));
      let y1 = 0;
      let y0 = Math.sin(w);
      let e = a;
      for (let i = 0; i < o.length; i++) {
        o[i] += y0 * e;
        const y = c * y0 - y1;
        y1 = y0;
        y0 = y;
        e *= k;
      }
    }
    const n = floor(at * SR);
    for (let i = 0; i < n; i++) o[i] *= i / n;
    return fade(o);
  };
  /** swept sine: f0 falls to f1 at rate k; fades 60dB over dc */
  const swp = (d, f0, f1, k, dc, dr) => {
    const o = buf(d);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      p += (TAU * (f1 + (f0 - f1) * Math.exp(-t * k))) / SR;
      let y = Math.sin(p) * Math.exp((-6.9 * t) / dc);
      o[i] = dr ? Math.tanh(y * dr) : y;
    }
    return fade(o);
  };
  /** noise between two corners, fading over dc; at = attack */
  const nzb = (d, dc, hp, lp, at = 0.001, q) => {
    const o = buf(d);
    const a = 1 - Math.exp((-TAU * lp) / SR);
    const b = 1 - Math.exp((-TAU * hp) / SR);
    let l = 0;
    let l2 = 0;
    let h = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / SR;
      l += (rnd() - l) * a;
      l2 += (l - l2) * a;
      h += (l2 - h) * b;
      o[i] = (l2 - h) * (t < at ? t / at : Math.exp((-6.9 * (t - at)) / dc));
      if (q) o[i] = round(o[i] * q) / q;
    }
    return fade(peak(o));
  };
  /** plucked string (Karplus-Strong). b brightness 0..1, dm seconds of ring, pk pluck position, dr drive */
  const pluck = (f, d, { b = 0.5, dm = 1.5, pk = 0.2, dr = 0 } = {}) => {
    const N = max(4, round(SR / f - 0.5));
    const L = new Float64Array(N);
    const o = buf(d);
    const g = Math.pow(0.001, 1 / (f * dm));
    let y = 0;
    let m = 0;
    for (let i = 0; i < N; i++) {
      y += (rnd() - y) * (0.15 + b * 0.85);
      L[i] = y;
      m += y / N;
    }
    for (let i = 0; i < N; i++) L[i] -= m;
    const M = L.slice();
    const pp = max(1, floor(N * pk));
    for (let i = 0; i < N; i++) L[i] = M[i] - M[(i + pp) % N];
    let j = 0;
    for (let i = 0; i < o.length; i++) {
      const k = j + 1 === N ? 0 : j + 1;
      const v = L[j];
      o[i] = v;
      L[j] = (v + L[k]) * 0.5 * g;
      j = k;
    }
    if (dr) {
      peak(o);
      for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * dr);
    }
    const r = fade(peak(o), 0.03);
    r.f0 = SR / (N + 0.5);
    return r;
  };
  /** a seamless 2 s loop with a shaped onset. sp(k, hz) = level of partial k; dt = detunes in half-hertz steps; vb vibrato [half-hertz, cents]; br onset brightening s; nz breath */
  const hold = (f, { sp, K = 24, dt = [0], vb, br = 0, nz = 0, dr = 0 }) => {
    const N = SR * 2;
    const w0 = round(f * 2) / 2;
    let o = new Float32Array(N);
    dt.forEach((q, v) => {
      const bs = w0 + q * 0.5 * max(1, round(f / 220));
      for (let k = 1; k <= K; k++) {
        const h = bs * k;
        if (h > 11000) break;
        const a = sp(k, h);
        if (!a) continue;
        const w = (TAU * h) / SR;
        const c = 2 * Math.cos(w);
        const p0 = k * k * 1.7 + v * 2.1;
        let y1 = Math.sin(p0 - w);
        let y0 = Math.sin(p0);
        for (let i = 0; i < N; i++) {
          o[i] += y0 * a;
          const y = c * y0 - y1;
          y1 = y0;
          y0 = y;
        }
      }
    });
    if (vb) {
      const D = ((Math.pow(2, vb[1] / 1200) - 1) * SR) / (TAU * vb[0] * 0.5);
      const q = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const x = mod(i + D * Math.sin((TAU * vb[0] * 0.5 * i) / SR), N);
        const j = x | 0;
        const u = x - j;
        q[i] = o[j] * (1 - u) + o[(j + 1) % N] * u;
      }
      o = q;
    }
    rms(o, 0.22);
    if (dr) {
      for (let i = 0; i < N; i++) o[i] = Math.tanh(o[i] * dr);
      rms(o, 0.22);
    }
    if (nz) {
      const n = new Float32Array(N);
      let l = 0;
      let h = 0;
      for (let i = 0; i < N * 2; i++) {
        l += ((i < N ? (n[i] = rnd()) : n[i - N]) - l) * 0.35;
        h += (l - h) * 0.05;
        if (i >= N) o[i - N] += (l - h) * nz;
      }
    }
    return ring(o, w0, br);
  };
  const ring = (o, w0, br = 0) => {
    const N = o.length;
    const A = floor(0.3 * SR);
    const r = new Float32Array(A + N);
    let l = 0;
    for (let i = 0; i < A + N; i++) {
      const x = o[i % N];
      if (br && i < A) {
        const k = min(1, i / SR / br);
        l += (x - l) * (0.03 + 0.5 * k * k);
        r[i] = l * (1 - k * k) + x * k * k;
      } else {
        r[i] = x;
      }
    }
    r.f0 = w0;
    r.loop = [A / SR, (A + N) / SR];
    return r;
  };
  const form = L => (k, h) => {
    let a = 0;
    for (const [c, w, g] of L) a += g * Math.exp(-(((h - c) / w) ** 2));
    return (a + 0.015) / Math.sqrt(k);
  };
  /** like hold, but the tone colour moves as it sounds: sp(k, hz, u) with u going round 0..1 every two seconds */
  const morph = (f, { sp, K = 24, dt = [0], nz = 0 }) => {
    const N = SR * 2;
    const w0 = round(f * 2) / 2;
    const o = new Float32Array(N);
    const B = 2000;
    dt.forEach((q, v) => {
      const bs = w0 + q * 0.5;
      for (let k = 1; k <= K; k++) {
        const h = bs * k;
        if (h > 11000) break;
        const a = Array.from({ length: 33 }, (_, j) => sp(k, h, (j % 32) / 32));
        const w = (TAU * h) / SR;
        const c = 2 * Math.cos(w);
        const p0 = k * k * 1.7 + v * 2.1;
        let y1 = Math.sin(p0 - w);
        let y0 = Math.sin(p0);
        for (let i = 0; i < N; i++) {
          const j = (i / B) | 0;
          const u = i / B - j;
          o[i] += y0 * (a[j] + (a[j + 1] - a[j]) * u);
          const y = c * y0 - y1;
          y1 = y0;
          y0 = y;
        }
      }
    });
    rms(o, 0.22);
    if (nz) {
      let l = 0;
      for (let i = 0; i < N; i++) {
        l += (rnd() - l) * 0.3;
        o[i] += l * nz * min(1, i / 400, (N - i) / 400);
      }
    }
    return ring(o, w0);
  };
  /** loudness that beats: hz in halves. q > 1 makes it a hard flutter */
  const am = (r, h, d, q = 1) => {
    for (let i = 0; i < r.length; i++) {
      r[i] *= 1 - d * Math.pow(0.5 + 0.5 * Math.sin((TAU * h * i) / SR), q);
    }
    return r;
  };
  const bent = (r, f) => {
    for (let i = 0; i < r.length; i++) r[i] = f(r[i], i / SR);
    return r;
  };
  const keepF = (r, a) => {
    r.f0 = a.f0;
    return r;
  };
  /** a shout: a few throats at once, falling from f0 to f1 */
  const yell = (d, f0, f1, F, dc) => {
    const o = buf(d);
    const S = form(F);
    for (const [q, t0] of [
      [1, 0],
      [1.06, 0.012],
      [0.94, 0.02],
    ]) {
      for (let k = 1; k < 18; k++) {
        let p = k;
        const a = S(k, ((f0 + f1) / 2) * q * k);
        if (a < 0.02) continue;
        for (let i = floor(t0 * SR); i < o.length; i++) {
          const t = i / SR - t0;
          p += (TAU * k * q * (f1 + (f0 - f1) * Math.exp(-t * 9))) / SR;
          o[i] += Math.sin(p) * a * min(1, t / 0.018) * Math.exp((-6.9 * max(0, t - 0.05)) / dc);
        }
      }
    }
    return fade(peak(o));
  };
  /** a scrape: noise chopped rate(t) times a second */
  const scrape = (d, hp, lp, rate, sharp, at = 0.02) => {
    const o = nzb(d, d * 2.5, hp, lp, at);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      p += rate(i / o.length) / SR;
      o[i] *= Math.pow(0.5 + 0.5 * Math.cos(TAU * p), sharp);
    }
    return fade(peak(o), 0.03);
  };
  // ============================================================ INSTRUMENTS  name: [gain, attack, release, gen(hz), damp?, reversed?]  — damp: a struck note is stopped at its written end · reversed: a note swells up to its written end
  const felt = f =>
    peak(
      mix(
        3,
        [
          add(
            f,
            3,
            [
              [1, 1, 2.8],
              [1.003, 0.6, 2.1],
              [2.003, 0.4, 1.3],
              [3.01, 0.1, 0.8],
              [4.02, 0.05, 0.4],
            ],
            0.006,
          ),
          1,
        ],
        [nzb(0.05, 0.05, 60, 500), 0.12],
      ),
    );
  const gam = f =>
    peak(
      add(f, 2.6, [
        [1, 1, 2.4],
        [1.012, 0.8, 2.2],
        [2.31, 0.25, 0.9],
        [2.76, 0.5, 1.1],
        [5.4, 0.3, 0.35],
        [8.6, 0.12, 0.12],
      ]),
    );
  const INS = {
    bones: [
      0.62,
      0,
      0.1,
      f =>
        peak(
          add(f, 0.5, [
            [1, 1, 0.34],
            [3.01, 0.5, 0.16],
            [6.1, 0.3, 0.07],
            [9.4, 0.15, 0.04],
          ]),
        ),
    ],
    marimba: [
      0.6,
      0,
      0.1,
      f =>
        peak(
          add(f, 0.9, [
            [1, 1, 0.8],
            [3.93, 0.28, 0.2],
            [9.2, 0.1, 0.06],
          ]),
        ),
    ],
    harpsi: [
      0.95,
      0,
      0.08,
      f => {
        const a = pluck(f, 1.4, { b: 0.9, dm: 1.6, pk: 0.16 });
        const b = pluck(f * 2, 1.4, { b: 1, dm: 0.8, pk: 0.12 });
        const r = peak(mix(1.4, [a, 1], [b, 0.35]));
        r.f0 = a.f0;
        return r;
      },
      1,
    ],
    harp: [0.62, 0, 0.3, f => pluck(f, 2.4, { b: 0.45, dm: 2.6, pk: 0.42 })],
    pizz: [0.7, 0, 0.05, f => pluck(f, 0.5, { b: 0.32, dm: 0.4, pk: 0.3 })],
    oud: [0.6, 0, 0.1, f => pluck(f, 1.1, { b: 0.75, dm: 0.9, pk: 0.14, dr: 1.4 })],
    banjo: [0.46, 0, 0.06, f => pluck(f, 0.6, { b: 1, dm: 0.5, pk: 0.06 })],
    guit: [0.58, 0, 0.15, f => pluck(f, 1.8, { b: 0.6, dm: 1.7, pk: 0.25 })],
    ubass: [
      0.95,
      0,
      0.06,
      f => {
        const a = pluck(f, 1.1, { b: 0.3, dm: 1.3, pk: 0.3 });
        const r = peak(mix(1.1, [a, 1], [add(a.f0, 1.1, [[1, 0.8, 0.8]]), 0.6]));
        r.f0 = a.f0;
        return r;
      },
      1,
    ],
    ebass: [
      0.7,
      0,
      0.04,
      f => {
        const a = pluck(f, 1.2, { b: 0.8, dm: 1.8, pk: 0.18, dr: 3 });
        return a;
      },
      1,
    ],
    box: [
      0.5,
      0,
      0.4,
      f =>
        peak(
          add(f, 1.7, [
            [1, 1, 1.5],
            [2.01, 0.12, 0.7],
            [4.05, 0.42, 0.5],
            [6.8, 0.2, 0.18],
            [10.2, 0.1, 0.07],
          ]),
        ),
    ],
    celes: [
      0.52,
      0,
      0.4,
      f =>
        peak(
          add(f, 1.8, [
            [1, 1, 1.7],
            [2, 0.28, 0.9],
            [4, 0.22, 0.35],
            [8.1, 0.06, 0.1],
          ]),
        ),
    ],
    kalim: [
      0.6,
      0,
      0.2,
      f =>
        peak(
          add(f, 1, [
            [1, 1, 0.9],
            [5.4, 0.22, 0.13],
            [2.0, 0.1, 0.4],
          ]),
        ),
    ],
    bell: [
      0.5,
      0,
      0.6,
      f =>
        peak(
          add(f, 3.4, [
            [0.5, 0.5, 3.4],
            [1, 0.9, 2.8],
            [1.19, 0.55, 2.2],
            [1.5, 0.3, 1.8],
            [2, 0.6, 1.5],
            [2.74, 0.3, 0.8],
            [3.76, 0.2, 0.5],
            [5.4, 0.12, 0.3],
          ]),
        ),
    ],
    chime: [
      0.4,
      0,
      0.6,
      f =>
        peak(
          add(f, 2.4, [
            [1, 1, 2.4],
            [2.76, 0.5, 1.2],
            [5.4, 0.25, 0.5],
            [8.9, 0.12, 0.2],
          ]),
        ),
    ],
    glass: [
      0.42,
      0.06,
      0.5,
      f => hold(f, { sp: k => [0, 1, 0.05, 0.16, 0, 0.05][k] || 0, K: 5, vb: [9, 6], dt: [0, 1] }),
    ],
    str: [0.62, 0.07, 0.16, f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 3200) ** 2), dt: [-2, 0, 3], vb: [11, 7] })],
    spic: [
      0.7,
      0.004,
      0.05,
      f => {
        const r = hold(f, { sp: (k, h) => 1 / k / (1 + (h / 4200) ** 2), dt: [-2, 0, 3], nz: 0.06 });
        for (let i = 0; i < r.length; i++) r[i] *= 0.35 + 1.2 * Math.exp((-i / SR) * 14);
        return r;
      },
    ],
    low: [0.7, 0.05, 0.12, f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 1500) ** 2), dt: [-1, 0, 2] })],
    viol: [
      0.5,
      0.035,
      0.1,
      f =>
        hold(f, {
          sp: (k, h) => ((1 / k) * (1 + 0.9 * Math.exp(-(((h - 2700) / 900) ** 2)))) / (1 + (h / 5000) ** 2),
          vb: [12, 16],
          nz: 0.02,
        }),
    ],
    horn: [
      0.62,
      0.03,
      0.12,
      f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 900) ** 2.4), dt: [0, 1], br: 0.09, vb: [10, 5] }),
    ],
    tuba: [0.95, 0.012, 0.05, f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 800) ** 2), br: 0.05 })],
    choir: [
      0.62,
      0.11,
      0.3,
      f =>
        hold(f, {
          sp: form([
            [650, 240, 1],
            [1100, 260, 0.5],
            [2700, 500, 0.16],
          ]),
          K: 30,
          dt: [-3, -1, 2, 4],
          vb: [10, 13],
          nz: 0.015,
        }),
    ],
    mchoir: [
      0.72,
      0.07,
      0.2,
      f =>
        hold(f, {
          sp: form([
            [420, 170, 1],
            [850, 220, 0.5],
            [2500, 400, 0.12],
          ]),
          K: 36,
          dt: [-2, 0, 1, 3],
          vb: [9, 9],
          nz: 0.02,
        }),
    ],
    organ: [
      0.5,
      0.01,
      0.06,
      f =>
        hold(f, {
          sp: k => [0, 1, 0.75, 0.5, 0.55, 0.08, 0.32, 0, 0.38, 0, 0.1, 0, 0.16, 0, 0, 0, 0.12][k] || 0,
          K: 16,
          dt: [0, 1],
        }),
    ],
    flute: [0.52, 0.03, 0.08, f => hold(f, { sp: k => [0, 1, 0.22, 0.1, 0.03][k] || 0, K: 4, vb: [10, 12], nz: 0.09 })],
    whist: [0.42, 0.02, 0.06, f => hold(f, { sp: k => [0, 1, 0.05][k] || 0, K: 2, vb: [11, 14], nz: 0.05 })],
    reed: [
      0.46,
      0.022,
      0.07,
      f =>
        hold(f, {
          sp: (k, h) => (k % 2 ? 1 : 0.45) / Math.pow(k, 0.7) / (1 + (h / 2600) ** 2),
          K: 20,
          vb: [11, 10],
          nz: 0.02,
        }),
    ],
    acc: [
      0.44,
      0.02,
      0.06,
      f => hold(f, { sp: (k, h) => (k % 2 ? 1 : 0.6) / Math.pow(k, 0.8) / (1 + (h / 3400) ** 2), dt: [-3, 0, 4] }),
    ],
    ther: [0.5, 0.07, 0.16, f => hold(f, { sp: k => [0, 1, 0.16, 0.05][k] || 0, K: 3, vb: [11, 28] })],
    saw: [0.42, 0.006, 0.06, f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 5200) ** 2), K: 40, dt: [-4, -1, 2, 5] })],
    dist: [0.5, 0.004, 0.05, f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 2600) ** 2), K: 30, dt: [0, 1], dr: 5 })],
    sq: [0.32, 0.003, 0.04, f => hold(f, { sp: k => Math.sin(Math.PI * k * 0.25) / k, K: 30 })],
    pls: [0.3, 0.003, 0.04, f => hold(f, { sp: k => Math.sin(Math.PI * k * 0.125) / k, K: 34 })],
    sub: [0.95, 0.012, 0.07, f => hold(f, { sp: k => [0, 1, 0.16, 0.05][k] || 0, K: 3 })],
    syn: [
      0.62,
      0.003,
      0.05,
      f => {
        const r = hold(f, { sp: (k, h) => 1 / k / (1 + (h / 2400) ** 2), K: 36, dt: [0, 1] });
        let l = 0;
        for (let i = 0; i < r.length; i++) {
          const k = 0.06 + 0.5 * Math.exp((-i / SR) * 11);
          l += (r[i] - l) * k;
          if (i < 0.3 * SR) r[i] = l;
        }
        return r;
      },
    ],
    felt: [0.7, 0, 0.25, felt, 1],
    refelt: [0.6, 0, 0.03, f => fade(felt(f).reverse(), 0.006), 0, 1],
    grand: [
      0.8,
      0,
      0.12,
      f =>
        peak(
          add(
            f,
            3,
            Array.from({ length: 14 }, (_, i) => [
              (i + 1) * (1 + i * i * 0.0004),
              Math.pow(i + 1, -0.8),
              3 / (1 + i * 0.3),
            ]),
            0.003,
          ),
        ),
      1,
    ],
    prep: [
      0.7,
      0,
      0.05,
      f =>
        peak(
          mix(
            0.7,
            [
              add(f, 0.7, [
                [1, 1, 0.4],
                [2.42, 0.7, 0.2],
                [3.87, 0.5, 0.3],
                [5.93, 0.5, 0.1],
                [8.2, 0.3, 0.05],
              ]),
              1,
            ],
            [scrape(0.22, 900, 6000, () => 95, 3, 0.001), 0.28],
          ),
        ),
    ],
    twang: [0.6, 0, 0.08, f => pluck(f, 1.6, { b: 1, dm: 1.7, pk: 0.07, dr: 1.2 })],
    sham: [
      0.6,
      0,
      0.05,
      f => {
        const a = pluck(f, 0.55, { b: 1, dm: 0.4, pk: 0.05, dr: 1.6 });
        return keepF(peak(mix(0.55, [a, 1], [nzb(0.03, 0.03, 500, 3500), 0.7])), a);
      },
    ],
    sitar: [
      0.55,
      0,
      0.2,
      f => {
        const a = pluck(f, 2.4, { b: 1, dm: 2.2, pk: 0.04 });
        const b = pluck(f, 2.4, { b: 1, dm: 2.4, pk: 0.03 });
        return keepF(
          peak(
            bent(
              a,
              (x, t) => x + 0.55 * Math.sin(5 * x) * min(1, t * 9) + 0.4 * (b[floor(t * SR)] || 0) * min(1, t * 3),
            ),
          ),
          a,
        );
      },
    ],
    chug: [
      0.5,
      0,
      0.03,
      f => {
        const a = pluck(f, 0.3, { b: 0.7, dm: 0.3, pk: 0.2 });
        const b = pluck(f * 1.5, 0.3, { b: 0.6, dm: 0.25, pk: 0.2 });
        const r = mix(0.3, [a, 1], [b, 0.7]);
        let l = 0;
        return keepF(peak(bent(r, x => (l += (Math.tanh(x * 9) - l) * 0.42))), a);
      },
      1,
    ],
    power: [
      0.5,
      0.003,
      0.05,
      f => {
        const w = round(f);
        let l = 0;
        const r = hold(w, { sp: (k, h) => (k % 2 ? 0 : 1 / k) + (k % 3 ? 0 : 0.8 / k) + (k % 4 ? 0 : 0.5 / k), K: 40 });
        bent(r, x => (l += (Math.tanh(x * 9) - l) * 0.4));
        r.f0 = w * 2;
        return r;
      },
    ],
    gam: [0.5, 0, 0.3, gam],
    regam: [0.5, 0, 0.03, f => fade(gam(f).reverse(), 0.006), 0, 1],
    toy: [
      0.6,
      0,
      0.1,
      f =>
        peak(
          add(f, 0.7, [
            [1, 1, 0.6],
            [2.92, 0.55, 0.3],
            [5.3, 0.35, 0.12],
            [7.1, 0.2, 0.05],
          ]),
        ),
    ],
    ping: [
      0.5,
      0,
      0.3,
      f =>
        peak(
          add(
            f,
            2.8,
            [
              [1, 1, 2.6],
              [1.004, 0.5, 2.8],
              [2, 0.06, 0.8],
            ],
            0.012,
          ),
        ),
    ],
    rhodes: [
      0.62,
      0,
      0.15,
      f =>
        am(
          peak(
            add(f, 2.2, [
              [1, 1, 2.1],
              [2, 0.16, 1.2],
              [3, 0.1, 0.6],
              [7.02, 0.22, 0.1],
              [13.9, 0.08, 0.04],
            ]),
          ),
          5,
          0.5,
        ),
      1,
    ],
    hamm: [0.5, 0.003, 0.03, f => hold(f, { sp: k => [0, 1, 0.8, 0.7, 0.1][k] || 0, K: 4, dt: [0, 1], dr: 1.6 }), 0],
    hurdy: [
      0.42,
      0.05,
      0.1,
      f =>
        am(
          hold(f, { sp: (k, h) => Math.pow(k, -0.6) / (1 + (h / 3600) ** 2), K: 40, dt: [0, 2], nz: 0.04 }),
          5.5,
          0.55,
          3,
        ),
    ],
    throat: [
      0.6,
      0.08,
      0.2,
      f =>
        morph(f, {
          K: 40,
          sp: (k, h, u) =>
            (k < 4 ? 0.5 / k : 0.05 / Math.sqrt(k)) +
            1.4 * Math.exp(-(((h - 900 - 450 * Math.sin(TAU * u) - 250 * Math.sin(TAU * 3 * u)) / 90) ** 2)),
          nz: 0.06,
        }),
    ],
    ney: [0.5, 0.05, 0.1, f => hold(f, { sp: k => [0, 1, 0.5, 0.12, 0.06][k] || 0, K: 4, vb: [10, 22], nz: 0.32 })],
    calli: [
      0.45,
      0.012,
      0.05,
      f =>
        am(
          hold(f, { sp: k => [0, 1, 0.42, 0.3, 0.12, 0.1][k] || 0, K: 5, dt: [-3, 0, 4], vb: [3, 26], nz: 0.14 }),
          6.5,
          0.3,
        ),
    ],
    sop: [
      0.55,
      0.06,
      0.2,
      f =>
        hold(f, {
          sp: form([
            [800, 260, 1],
            [1250, 260, 0.6],
            [3000, 500, 0.5],
          ]),
          K: 16,
          vb: [11, 24],
          nz: 0.02,
        }),
    ],
    hum: [
      0.8,
      0.14,
      0.3,
      f =>
        hold(f, {
          sp: (k, h) => Math.exp(-(((h - 240) / 260) ** 2)) / k + 0.02 / k,
          K: 10,
          dt: [-3, -1, 2, 4],
          vb: [8, 10],
          nz: 0.01,
        }),
    ],
    shant: [
      0.6,
      0.03,
      0.1,
      f =>
        hold(f, {
          sp: form([
            [560, 200, 1],
            [920, 200, 0.8],
            [2600, 500, 0.4],
          ]),
          K: 40,
          dt: [-6, -2, 1, 5],
          vb: [11, 14],
          nz: 0.06,
        }),
    ],
    cante: [
      0.55,
      0.03,
      0.1,
      f =>
        hold(f, {
          sp: form([
            [720, 150, 1],
            [1250, 200, 0.9],
            [2900, 450, 0.8],
          ]),
          K: 30,
          vb: [11, 34],
          nz: 0.08,
        }),
    ],
    msaw: [0.6, 0.1, 0.2, f => hold(f, { sp: k => [0, 1, 0.05][k] || 0, K: 2, vb: [12, 42], nz: 0.015 })],
    bees: [
      0.4,
      0.05,
      0.08,
      f =>
        am(
          hold(f, { sp: (k, h) => Math.pow(k, -0.5) / (1 + (h / 4000) ** 2), K: 30, dt: [-7, -2, 3, 8], nz: 0.1 }),
          27,
          0.7,
        ),
    ],
    harmo: [
      0.42,
      0.012,
      0.05,
      f =>
        am(hold(f, { sp: (k, h) => Math.pow(k, -0.35) / (1 + (h / 2900) ** 3), K: 24, dt: [0, 3], nz: 0.04 }), 5, 0.45),
    ],
    loco: [
      0.42,
      0.06,
      0.16,
      f => {
        const w = round(f * 2) / 2;
        const r = hold(w, { sp: k => 0, K: 1, nz: 0 });
        const N = r.length;
        r.fill(0);
        for (const [q, a] of [
          [1, 1],
          [1.2, 0.9],
          [1.5, 0.8],
          [1.8, 0.6],
          [2, 0.3],
        ]) {
          const u = (TAU * round(w * q * 2)) / 2 / SR;
          for (let i = 0; i < N; i++) r[i] += (Math.sin(u * i) + 0.3 * Math.sin(2 * u * i)) * a * 0.12;
        }
        let l = 0;
        for (let i = 0; i < N; i++) {
          l += (rnd() - l) * 0.3;
          r[i] += l * 0.16;
        }
        return r;
      },
    ],
    mute: [
      0.42,
      0.02,
      0.06,
      f =>
        hold(f, {
          sp: (k, h) => Math.exp(-(((h - 1700) / 700) ** 2)) + 0.22 * Math.exp(-(((h - 3400) / 500) ** 2)) + 0.1 / k,
          K: 24,
          vb: [10, 12],
          br: 0.06,
        }),
    ],
    trb: [
      0.55,
      0.035,
      0.08,
      f => hold(f, { sp: (k, h) => Math.pow(k, -0.7) / (1 + (h / 1500) ** 3), K: 30, dt: [0, 2], br: 0.12, dr: 1.6 }),
    ],
    brass: [
      0.55,
      0.018,
      0.09,
      f => hold(f, { sp: (k, h) => Math.pow(k, -0.45) / (1 + (h / 2500) ** 2.6), dt: [-2, 0, 3], br: 0.1 }),
    ],
    pipes: [
      0.36,
      0.004,
      0.02,
      f =>
        hold(f, {
          sp: (k, h) =>
            (0.25 + Math.exp(-(((h - 1500) / 800) ** 2)) + 0.5 * Math.exp(-(((h - 3200) / 700) ** 2))) /
            Math.pow(k, 0.2),
          K: 24,
          dt: [0, 1],
        }),
    ],
    drone: [
      0.5,
      0.3,
      0.4,
      f => hold(f, { sp: (k, h) => Math.pow(k, -0.8) / (1 + (h / 1600) ** 2), K: 30, dt: [-1, 0, 2] }),
    ],
    reese: [
      0.7,
      0.01,
      0.05,
      f => hold(f, { sp: (k, h) => 1 / k / (1 + (h / 700) ** 2), K: 30, dt: [-5, -2, 2, 6], dr: 1.5 }),
    ],
    braam: [
      0.7,
      0.12,
      0.5,
      f =>
        hold(f, { sp: (k, h) => Math.pow(k, -0.6) / (1 + (h / 1100) ** 2), K: 40, dt: [-3, 0, 1, 4], br: 0.28, dr: 3 }),
    ],
    whale: [0.6, 0.25, 0.5, f => hold(f, { sp: k => [0, 1, 0.4, 0.22, 0.05][k] || 0, K: 4, vb: [6, 60], nz: 0.05 })],
    dub: [0.9, 0.01, 0.05, f => hold(f, { sp: k => [0, 1, 0.55, 0.2, 0.1, 0.04][k] || 0, K: 5, dr: 1.4 })],
    tri: [0.6, 0.003, 0.03, f => bent(hold(f, { sp: k => (k % 2 ? 1 / (k * k) : 0), K: 11 }), x => round(x * 12) / 12)],
  };
  const DRM = {
    kick: [0.95, () => mix(0.34, [swp(0.34, 190, 46, 34, 0.34, 1.6), 1], [nzb(0.012, 0.01, 900, 7000), 0.3])],
    thud: [0.9, () => mix(0.4, [swp(0.4, 110, 48, 24, 0.42), 1], [nzb(0.04, 0.04, 100, 900), 0.4])],
    boom: [1.1, () => mix(2.2, [swp(2.2, 120, 34, 7, 2.6, 1.5), 1], [nzb(0.5, 0.5, 30, 420), 0.5])],
    snare: [0.5, () => mix(0.26, [nzb(0.26, 0.22, 900, 8500), 1], [swp(0.12, 260, 175, 40, 0.12), 0.7])],
    msnr: [0.42, () => mix(0.2, [nzb(0.2, 0.13, 1500, 9000), 1], [swp(0.08, 330, 230, 40, 0.08), 0.6])],
    rim: [
      0.34,
      () =>
        peak(
          add(1720, 0.06, [
            [1, 1, 0.04],
            [0.56, 0.8, 0.05],
          ]),
        ),
    ],
    clap: [
      0.42,
      () =>
        mix(
          0.22,
          [nzb(0.02, 0.02, 900, 4500), 0.8],
          [nzb(0.02, 0.02, 900, 4500), 0.8, 0.011],
          [nzb(0.2, 0.16, 900, 4500), 1, 0.022],
        ),
    ],
    hat: [0.2, () => nzb(0.06, 0.045, 6500, 15000)],
    ohat: [0.2, () => nzb(0.34, 0.32, 6000, 15000)],
    ride: [
      0.2,
      () =>
        mix(
          0.9,
          [nzb(0.9, 0.9, 7000, 15000), 0.5],
          [
            add(3150, 0.9, [
              [1, 0.5, 0.9],
              [1.48, 0.5, 0.8],
              [2.17, 0.4, 0.6],
            ]),
            0.5,
          ],
        ),
    ],
    crash: [0.42, () => mix(2.4, [nzb(2.4, 2.4, 3200, 14000), 1], [nzb(0.3, 0.3, 700, 6000), 0.5])],
    swell: [
      0.4,
      () => {
        const a = nzb(1.6, 3.2, 2600, 13000).reverse();
        return fade(a, 0.02);
      },
    ],
    riser: [
      0.36,
      () => {
        const o = buf(3);
        let l = 0;
        let h = 0;
        let p = 0;
        for (let i = 0; i < o.length; i++) {
          const k = i / o.length;
          const c = 0.02 + k * k * 0.6;
          l += (rnd() - l) * c;
          h += (l - h) * 0.02;
          p += (TAU * (70 * Math.pow(2, k * 3.2))) / SR;
          o[i] = ((l - h) * 0.9 + Math.sin(p) * 0.12) * k * k;
        }
        return fade(peak(o), 0.01);
      },
    ],
    tamb: [0.22, () => mix(0.2, [nzb(0.03, 0.03, 5000, 14000), 0.8], [nzb(0.17, 0.16, 7000, 15000), 1, 0.02])],
    shak: [0.16, () => nzb(0.08, 0.06, 5000, 12000, 0.02)],
    tom: [0.7, () => mix(0.4, [swp(0.4, 210, 118, 20, 0.4), 1], [nzb(0.02, 0.02, 500, 4000), 0.25])],
    toml: [0.8, () => mix(0.5, [swp(0.5, 140, 74, 18, 0.5), 1], [nzb(0.02, 0.02, 400, 3000), 0.25])],
    taiko: [1, () => mix(0.8, [swp(0.8, 120, 62, 26, 0.85, 1.5), 1], [nzb(0.06, 0.06, 200, 1800), 0.5])],
    bodh: [0.7, () => mix(0.3, [swp(0.3, 150, 88, 30, 0.3), 1], [nzb(0.03, 0.03, 300, 2400), 0.3])],
    dum: [0.75, () => mix(0.4, [swp(0.4, 150, 82, 30, 0.4), 1], [nzb(0.015, 0.015, 800, 4000), 0.2])],
    tek: [
      0.42,
      () =>
        mix(
          0.12,
          [
            add(980, 0.12, [
              [1, 1, 0.07],
              [1.6, 0.5, 0.05],
            ]),
            0.8,
          ],
          [nzb(0.03, 0.03, 2000, 9000), 0.5],
        ),
    ],
    timp: [
      0.95,
      () =>
        peak(
          add(
            65.4,
            1.4,
            [
              [1, 1, 1.4],
              [1.5, 0.55, 0.9],
              [1.98, 0.4, 0.7],
              [2.44, 0.25, 0.5],
            ],
            0.003,
          ),
        ),
    ],
    anvil: [
      0.34,
      () =>
        peak(
          add(1180, 1, [
            [1, 1, 0.9],
            [2.32, 0.8, 0.7],
            [3.71, 0.6, 0.5],
            [5.2, 0.4, 0.3],
            [0.5, 0.3, 0.1],
          ]),
        ),
    ],
    clank: [
      0.36,
      () =>
        peak(
          mix(
            0.3,
            [
              add(620, 0.3, [
                [1, 1, 0.22],
                [1.71, 0.8, 0.18],
                [2.9, 0.6, 0.12],
                [4.4, 0.4, 0.08],
              ]),
              1,
            ],
            [nzb(0.03, 0.03, 1500, 8000), 0.4],
          ),
        ),
    ],
    chain: [
      0.24,
      () =>
        mix(
          0.4,
          ...[0, 0.04, 0.07, 0.13, 0.18, 0.26].map((t, i) => [
            add(2300 + i * 370, 0.12, [
              [1, 1, 0.08],
              [1.52, 0.7, 0.06],
            ]),
            0.8 - i * 0.1,
            t,
          ]),
        ),
    ],
    gear: [0.26, () => mix(0.14, ...[0, 0.035, 0.07].map((t, i) => [nzb(0.03, 0.02, 1200, 5200), 1 - i * 0.25, t]))],
    tick: [
      0.5,
      () =>
        peak(
          add(2650, 0.06, [
            [1, 1, 0.035],
            [1.63, 0.5, 0.02],
            [0.4, 0.5, 0.02],
          ]),
        ),
    ],
    tock: [
      0.55,
      () =>
        peak(
          add(1760, 0.08, [
            [1, 1, 0.045],
            [1.63, 0.4, 0.02],
            [0.4, 0.6, 0.03],
          ]),
        ),
    ],
    wood: [
      0.5,
      () =>
        peak(
          add(860, 0.1, [
            [1, 1, 0.08],
            [2.5, 0.4, 0.03],
          ]),
        ),
    ],
    woodl: [
      0.55,
      () =>
        peak(
          add(520, 0.12, [
            [1, 1, 0.1],
            [2.5, 0.4, 0.04],
          ]),
        ),
    ],
    cast: [
      0.26,
      () =>
        mix(
          0.09,
          [
            add(2100, 0.05, [
              [1, 1, 0.03],
              [1.4, 0.7, 0.02],
            ]),
            1,
          ],
          [add(2300, 0.05, [[1, 1, 0.03]]), 0.7, 0.03],
        ),
    ],
    ratl: [
      0.36,
      () =>
        mix(
          0.24,
          ...[0, 0.03, 0.055, 0.1, 0.15].map((t, i) => [
            add(1300 + ((i * 733) % 900), 0.07, [
              [1, 1, 0.04],
              [2.7, 0.5, 0.02],
            ]),
            0.9 - i * 0.12,
            t,
          ]),
        ),
    ],
    drip: [0.4, () => mix(0.2, [swp(0.1, 700, 1500, 30, 0.12), 1], [swp(0.07, 1100, 2100, 30, 0.06), 0.4, 0.08])],
    bub: [0.4, () => swp(0.12, 260, 620, 24, 0.13)],
    steam: [0.24, () => nzb(0.5, 0.5, 3000, 9000, 0.05)],
    stomp: [0.8, () => mix(0.35, [swp(0.35, 95, 52, 20, 0.35), 1], [nzb(0.09, 0.09, 150, 1300), 0.7])],
    type: [
      0.3,
      () =>
        mix(
          0.08,
          [nzb(0.012, 0.01, 1500, 7000), 1],
          [add(1900, 0.04, [[1, 1, 0.02]]), 0.5, 0.008],
          [nzb(0.012, 0.01, 800, 4000), 0.5, 0.045],
        ),
    ],
    glit: [
      0.26,
      () => {
        const o = buf(0.1);
        let h = 0;
        for (let i = 0; i < o.length; i++) {
          if (i % 37 === 0) h = rnd();
          o[i] = h * (1 - i / o.length) * (i % 700 < 420 ? 1 : 0);
        }
        return o;
      },
    ],
    heart: [0.9, () => mix(0.6, [swp(0.2, 90, 44, 26, 0.2), 1], [swp(0.2, 80, 40, 26, 0.2), 0.7, 0.2])],
    gong: [
      0.6,
      () =>
        peak(
          add(
            98,
            3.6,
            [
              [1, 1, 3.6],
              [1.48, 0.7, 3],
              [2.13, 0.6, 2.6],
              [2.9, 0.5, 2],
              [4.16, 0.4, 1.3],
              [5.6, 0.3, 0.9],
              [7.7, 0.2, 0.5],
            ],
            0.03,
          ),
        ),
    ],
    clik: [0.3, () => mix(0.1, [nzb(0.01, 0.008, 2500, 9000), 1], [nzb(0.014, 0.01, 1500, 7000), 0.8, 0.055])],
    whip: [0.36, () => mix(0.2, [nzb(0.09, 0.5, 1500, 9000, 0.085), 0.5], [nzb(0.1, 0.08, 1200, 9000), 1, 0.09])],
    odaik: [
      1.1,
      () =>
        mix(
          1.6,
          [swp(1.6, 98, 44, 16, 1.7, 2), 0.8],
          [swp(0.45, 330, 150, 18, 0.42), 1],
          [nzb(0.1, 0.1, 300, 3200), 0.9],
        ),
    ],
    gran: [1, () => mix(1.3, [swp(1.3, 66, 37, 9, 1.4, 1.3), 1], [nzb(0.3, 0.3, 30, 300, 0.008), 0.5])],
    hey: [
      0.5,
      () =>
        yell(
          0.4,
          215,
          150,
          [
            [560, 160, 1],
            [1750, 300, 0.7],
            [2500, 400, 0.4],
          ],
          0.3,
        ),
    ],
    ho: [
      0.6,
      () =>
        yell(
          0.5,
          150,
          92,
          [
            [460, 150, 1],
            [820, 180, 0.7],
            [2500, 500, 0.12],
          ],
          0.42,
        ),
    ],
    shh: [0.3, () => nzb(0.7, 1, 2600, 9000, 0.09)],
    whisp: [
      0.3,
      () =>
        mix(
          0.3,
          [nzb(0.05, 0.05, 3500, 9000, 0.01), 1],
          [nzb(0.12, 0.13, 900, 2600, 0.03), 0.9, 0.07],
          [nzb(0.05, 0.05, 4500, 10000, 0.01), 0.8, 0.2],
        ),
    ],
    thund: [
      0.8,
      () => {
        const o = nzb(3.6, 4, 24, 230, 0.015);
        let a = 1;
        let b = 1;
        for (let i = 0; i < o.length; i++) {
          if (i % 2600 === 0) b = 0.35 + 0.65 * Math.abs(rnd());
          a += (b - a) * 0.0012;
          o[i] *= a;
        }
        return mix(3.6, [o, 1], [nzb(0.25, 0.2, 250, 6000), 0.5]);
      },
    ],
    tin: [
      0.3,
      () =>
        peak(
          add(2900, 0.09, [
            [1, 1, 0.06],
            [1.37, 0.8, 0.04],
            [2.6, 0.5, 0.02],
          ]),
        ),
    ],
    tinl: [
      0.3,
      () =>
        peak(
          add(1750, 0.16, [
            [1, 1, 0.12],
            [1.51, 0.8, 0.08],
            [2.3, 0.5, 0.04],
          ]),
        ),
    ],
    cajl: [0.85, () => mix(0.25, [swp(0.25, 135, 68, 26, 0.25), 1], [nzb(0.03, 0.03, 150, 1500), 0.5])],
    cajh: [0.5, () => mix(0.13, [nzb(0.13, 0.1, 1300, 7000), 1], [swp(0.08, 330, 210, 30, 0.08), 0.7])],
    palm: [0.4, () => mix(0.05, [nzb(0.03, 0.03, 1100, 4200), 1], [nzb(0.02, 0.02, 1500, 5000), 0.6, 0.009])],
    hoof: [
      0.5,
      () =>
        mix(
          0.12,
          [
            add(760, 0.08, [
              [1, 1, 0.05],
              [1.8, 0.4, 0.03],
            ]),
            1,
          ],
          [add(520, 0.08, [[1, 1, 0.06]]), 0.7, 0.035],
        ),
    ],
    brush: [0.24, () => nzb(0.24, 0.4, 2600, 9500, 0.1)],
    rubz: [0.3, () => scrape(0.55, 500, 3200, () => 15, 1, 0.04)],
    scrib: [0.3, () => scrape(0.3, 2600, 7500, u => 16 + u * 8, 1.4, 0.01)],
    inhale: [
      0.45,
      () => {
        const a = nzb(2, 3.4, 500, 4200).reverse();
        return fade(a, 0.12);
      },
    ],
    creak: [
      0.4,
      () => {
        const o = buf(1.1);
        let n = 0;
        let y = 0;
        let z = 0;
        for (let i = 0; i < o.length; i++) {
          const u = i / o.length;
          if (--n < 0) {
            n = SR / (22 + 60 * Math.sin(u * 3.1) + 8 * rnd());
            y += 1;
          }
          const f = (TAU * (310 + 130 * u)) / SR;
          const a = 1.985 * Math.cos(f);
          const v = a * y - 0.985 * z;
          z = y;
          y = v;
          o[i] = v * Math.sin(u * 3.14);
        }
        return fade(peak(o), 0.05);
      },
    ],
    croak: [
      0.5,
      () => {
        const o = buf(0.34);
        const f = (TAU * 370) / SR;
        const g = (TAU * 910) / SR;
        for (let i = 0; i < o.length; i++) {
          const u = (i % 900) / 900;
          const e = Math.exp(-u * 7);
          o[i] = (Math.sin(f * (i % 900)) + 0.5 * Math.sin(g * (i % 900))) * e * Math.sin((3.14 * i) / o.length);
        }
        return fade(peak(o));
      },
    ],
    na: [
      0.5,
      () =>
        peak(
          add(311, 0.3, [
            [1, 0.4, 0.1],
            [2, 1, 0.26],
            [3, 0.6, 0.18],
            [4.1, 0.3, 0.06],
          ]),
        ),
    ],
    tun: [
      0.5,
      () =>
        peak(
          add(311, 0.6, [
            [1, 1, 0.55],
            [2.02, 0.3, 0.2],
            [3, 0.1, 0.1],
          ]),
        ),
    ],
    ge: [
      0.85,
      () => {
        const o = buf(0.6);
        let p = 0;
        for (let i = 0; i < o.length; i++) {
          const t = i / SR;
          p += (TAU * (78 + 44 * min(1, t * 5))) / SR;
          o[i] = Math.sin(p) * Math.exp(-t * 7);
        }
        return fade(o);
      },
    ],
    jar: [
      0.7,
      () =>
        mix(
          0.4,
          [
            add(196, 0.4, [
              [1, 1, 0.3],
              [2.7, 0.5, 0.12],
              [4.4, 0.3, 0.05],
            ]),
            1,
          ],
          [nzb(0.02, 0.02, 400, 2500), 0.4],
        ),
    ],
    jarh: [
      0.55,
      () =>
        peak(
          add(415, 0.3, [
            [1, 1, 0.2],
            [2.6, 0.6, 0.08],
            [4.7, 0.3, 0.04],
          ]),
        ),
    ],
    gate: [
      0.55,
      () => {
        const o = mix(0.3, [nzb(0.24, 1.6, 250, 6500), 1], [swp(0.2, 240, 165, 30, 0.3), 0.8]);
        for (let i = floor(0.235 * SR); i < o.length; i++) o[i] *= 0.985 ** (i - 0.235 * SR);
        return o;
      },
    ],
    bk: [
      0.95,
      () =>
        bent(
          mix(0.3, [swp(0.3, 170, 52, 30, 0.22, 2.4), 1], [nzb(0.02, 0.02, 500, 6000), 0.5]),
          x => round(x * 20) / 20,
        ),
    ],
    bn: [
      0.6,
      () =>
        bent(
          mix(0.2, [nzb(0.2, 0.17, 700, 9000), 1], [swp(0.1, 330, 205, 34, 0.1), 0.9]),
          x => round(Math.tanh(x * 1.6) * 16) / 16,
        ),
    ],
    bh: [0.24, () => nzb(0.05, 0.05, 5000, 12000, 0.001, 9)],
    nk: [
      0.6,
      () => {
        const o = buf(0.16);
        let p = 0;
        for (let i = 0; i < o.length; i++) {
          p += (50 + 400 * Math.exp((-i / SR) * 34)) / SR;
          o[i] = (p % 1 < 0.5 ? 1 : -1) * (1 - i / o.length);
        }
        return o;
      },
    ],
    ns: [
      0.36,
      () => {
        const o = buf(0.13);
        let h = 0;
        for (let i = 0; i < o.length; i++) {
          if (i % 6 === 0) h = rnd() > 0 ? 1 : -1;
          o[i] = (h * round((1 - i / o.length) * 7)) / 7;
        }
        return o;
      },
    ],
    hamr: [
      0.6,
      () =>
        mix(
          0.45,
          [swp(0.2, 190, 80, 30, 0.2), 1],
          [
            add(2750, 0.4, [
              [1, 1, 0.3],
              [1.7, 0.5, 0.15],
            ]),
            0.22,
          ],
          [nzb(0.02, 0.02, 800, 6000), 0.6],
        ),
    ],
    sawz: [0.32, () => scrape(0.42, 1100, 5200, u => 38 + 30 * u, 2, 0.1)],
    crun: [
      0.45,
      () => {
        const o = nzb(0.3, 0.5, 900, 6500, 0.03);
        let a = 0;
        for (let i = 0; i < o.length; i++) {
          if (i % 90 === 0) a = Math.abs(rnd()) ** 2;
          o[i] *= a;
        }
        return fade(peak(o));
      },
    ],
    zap: [
      0.34,
      () => {
        const o = scrape(0.4, 1200, 14000, () => 100, 4, 0.002);
        return bent(o, (x, t) => x * Math.exp(-t * 8));
      },
    ],
    rope: [0.55, () => mix(0.3, [nzb(0.3, 0.24, 700, 5200), 0.8], [swp(0.25, 215, 165, 30, 0.22), 1])],
    pres: [
      0.7,
      () =>
        mix(
          0.8,
          [swp(0.4, 120, 44, 20, 0.4, 2), 1],
          [nzb(0.6, 0.7, 2500, 8000, 0.1), 0.35, 0.15],
          [
            add(410, 0.5, [
              [1, 1, 0.4],
              [1.7, 0.7, 0.3],
              [2.9, 0.5, 0.2],
            ]),
            0.3,
          ],
        ),
    ],
    grind: [0.4, () => scrape(0.9, 700, 6000, u => 24 - 10 * u, 3, 0.05)],
  };
  const ZONE = [36, 48, 60, 72, 84];
  let bufs = {};
  let loadQ = [];
  let loading = false;
  const render = (k, z) => {
    sd = 1 + (G.hash(k + z) % 99991);
    const d = z == null ? DRM[k][1]() : INS[k][3](hz(z));
    if (z == null) peak(d);
    return { d, f0: d.f0 || (z == null ? 0 : hz(z)), loop: d.loop };
  };
  const cache = {};
  const need = (k, z) => {
    const id = z == null ? k : k + z;
    let b = bufs[id];
    if (b) return b;
    const r = cache[id] || (cache[id] = render(k, z));
    const B = ac.createBuffer(1, r.d.length, SR);
    B.copyToChannel(r.d, 0);
    return (bufs[id] = { B, f0: r.f0, loop: r.loop });
  };
  let offline = false;
  /** a sound for playing right now. Making one takes long enough to freeze the picture, so a note whose sound is not made yet stays silent and asks for it; it is there the next time round */
  const made = (k, z) => {
    const id = z == null ? k : k + z;
    if (offline || bufs[id] || cache[id]) return need(k, z);
    if (!loadQ.some(q => q[0] === k && q[1] == z)) loadQ.unshift([k, z == null ? null : z]);
    load();
    return null;
  };
  const zone = m => {
    let b = ZONE[0];
    for (const z of ZONE) {
      if (Math.abs(z - m) < Math.abs(b - m) || (Math.abs(z - m) === Math.abs(b - m) && z > b)) b = z;
    }
    return b;
  };
  /** renders what a track will need a little at a time, before it is asked for */
  function warm(c, soon) {
    const L = [];
    for (const k in c.uses) {
      for (const z of c.uses[k]) {
        if (!cache[z ? k + z : k]) L.push([k, z || null]);
      }
    }
    loadQ = soon ? L.concat(loadQ) : loadQ.concat(L);
    load();
  }
  function load() {
    if (loading) return;
    loading = true;
    const go = () => {
      let q;
      do {
        q = loadQ.shift();
      } while (q && cache[q[1] == null ? q[0] : q[0] + q[1]]);
      if (!q) {
        loading = false;
        return;
      }
      try {
        cache[q[1] == null ? q[0] : q[0] + q[1]] = render(q[0], q[1]);
      } catch (e) {
        G.err('music.' + q[0], e);
      }
      setTimeout(go, 40);
    };
    setTimeout(go, 30);
  }
  // ============================================================ COMPILING A SCORE
  const SC = {
    minor: [0, 2, 3, 5, 7, 8, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    major: [0, 2, 4, 5, 7, 9, 11],
    mixo: [0, 2, 4, 5, 7, 9, 10],
    hijaz: [0, 1, 4, 5, 7, 8, 10],
    locrian: [0, 1, 3, 5, 6, 8, 10],
    gypsy: [0, 2, 3, 6, 7, 8, 11],
    todi: [0, 1, 3, 6, 7, 8, 11],
    octa: [0, 1, 3, 4, 6, 7, 9, 10],
    whole: [0, 2, 4, 6, 8, 10],
    penta: [0, 3, 5, 7, 10],
    hira: [0, 2, 3, 7, 8],
    insen: [0, 1, 5, 7, 10],
    pelog: [0, 1, 3, 7, 8],
    blues: [0, 3, 5, 6, 7, 10],
  };
  const LEN = { w: 16, h: 8, q: 4, e: 2, s: 1 };
  const tok = /^(-?\d+[#b]?(?:\+-?\d+[#b]?)*|r)([whqes])(\.?)$/;
  /** '0q. 2be 0+2+4h | …' → [{s step, l length, d degree, a accidental, x more notes at once [[d, a]…]}] */
  const parse = str => {
    const L = [];
    let s = 0;
    for (const w of str.split(/[\s|]+/)) {
      if (!w) continue;
      const m = tok.exec(w);
      if (!m) throw Error('music: bad note ' + w);
      const l = LEN[m[2]] * (m[3] ? 1.5 : 1);
      if (m[1] !== 'r') {
        const N = m[1].split('+').map(q => [parseInt(q, 10), q.endsWith('#') ? 1 : q.endsWith('b') ? -1 : 0]);
        L.push({ s, l, d: N[0][0], a: N[0][1], x: N.slice(1) });
      }
      s += l;
    }
    L.len = s;
    return L;
  };
  const SEC = ['A', 'B', 'C', 'X'];
  const PIT = c => {
    const { nb, th, fi } = c;
    return {
      x: 0,
      o: nb,
      f: fi,
      t: th,
      s: nb - 1,
      q: fi - nb,
      n: 1,
      b: -1,
      u: fi + 1,
      v: th + 1,
      0: 0,
      1: th,
      2: fi,
      3: nb,
      4: nb + th,
      5: nb + fi,
      6: nb * 2,
      7: nb * 2 + th,
    };
  };
  function compose(name) {
    const boss = name === 'boss';
    const B = G.scores;
    const id = boss ? (B[bossT] ? bossT : theme) : name;
    const T = B[id] || B[theme] || B.bonecrypt;
    const m = T.m || 16;
    const bp = [].concat(T.bpm);
    const c = {
      name: boss ? 'boss' : name,
      id,
      T,
      boss,
      m,
      bt: T.bt || 4,
      steps: m,
      root0: T.root,
      root: T.root,
      S: SC[T.sc],
      ph: 0,
      L: 0,
      up: 0,
      bp,
      bpm: bp[0],
      sec: {},
      i: 0,
      t: 0,
      E: boss ? 1 : 0,
      plan: [],
      fi_: 0,
      rep: {},
      rev: 0,
      log: [],
      uses: {},
      parts: [],
    };
    const near = n => c.S.reduce((b, s, i) => (Math.abs(s - n) < Math.abs(c.S[b] - n) ? i : b), 0);
    c.nb = c.S.length;
    c.th = near(3.4);
    c.fi = near(7);
    c.pit = PIT(c);
    c.st = 15 / c.bpm;
    c.R = G.rng('mus:' + id + ':' + (G.run ? G.run.seed + ':' + G.run.floorN : ''));
    const seen = {};
    const melody = s => {
      const L = parse(s);
      const at = [];
      for (const n of L) (at[n.s] = at[n.s] || []).push(n);
      at.len = L.len;
      at.L = L;
      return at;
    };
    for (const q of T.ps) {
      const n = (seen[q.b] = (seen[q.b] || 0) + 1);
      const P = {
        ...q,
        key: q.b + (n > 1 ? n : ''),
        lo: [].concat(q.at || 0)[0],
        hi: Array.isArray(q.at) ? q.at[1] : 9,
        T: {},
      };
      if (q.like != null) {
        const S = c.parts.find(x => x.key === q.like);
        P.T = S.T;
      }
      for (const k of SEC) {
        if (typeof q[k] === 'string') P.T[k] = melody(q[k]);
      }
      if (q.l) P.L = melody(q.l);
      P.tune = Object.keys(P.T).length > 0;
      c.parts.push(P);
    }
    for (const k of SEC) {
      const has = c.parts.filter(P => P.T[k]);
      if (!T.ch[k]) continue;
      const ch = T.ch[k].split(' ').map(Number);
      c.sec[k] = {
        ch,
        bars: has.length ? max(...has.map(P => round(P.T[k].len / m))) : (T.bars || {})[k] || ch.length,
      };
    }
    c.form = [].concat(T.form || ['AAB', 'ABAB', 'XB']);
    if (boss) {
      while (c.form.length < 3) c.form.push(c.form.length > 1 && c.sec.X ? 'XB' : c.form[0]);
    }
    // which samples it will touch
    const ups = boss ? T.up || [0] : [0];
    const use = (k, mi) => {
      const s = (c.uses[k] = c.uses[k] || new Set());
      if (DRM[k]) {
        s.add(0);
      } else {
        for (const u of ups) {
          let z = mi + u;
          while (z > 97) z -= 12;
          s.add(zone(z));
        }
      }
    };
    const all = Object.values(c.sec).flatMap(s => s.ch);
    for (const P of c.parts) {
      if (P.b === 'dr') {
        for (const [, K] of kits(P)) {
          for (const k in K) use(k);
        }
        continue;
      }
      const O = 12 * (P.o || 0);
      for (const L of [...Object.values(P.T), P.L]) {
        if (L) {
          for (const n of L.L) {
            for (const h of P.rel ? all : [0]) {
              for (const [d, a] of [[n.d, n.a], ...n.x]) {
                use(P.i, deg(c, h + d + (P.tp || 0), a) + O);
                if (P.gr) use(P.i, deg(c, h + d + P.gr) + O);
              }
            }
          }
        }
      }
      for (const p of [].concat(typeof P.p === 'object' ? Object.values(P.p) : P.p || [])) {
        for (const q of new Set(p.toLowerCase())) {
          if (c.pit[q] != null) {
            for (const h of P.ped ? [0] : all) {
              for (const k of P.k || [0]) use(P.i, deg(c, h + c.pit[q] + k) + O);
            }
          }
        }
      }
    }
    c.bi = T.th || (c.parts.find(P => P.b === 'bs') || {}).i || 'low';
    c.hs = T.hs || (c.parts.find(P => P.b === 'ld') || {}).i || 'low';
    const lead = T.end || 'box';
    if (boss) {
      for (let q = 24; q < 46; q += 4) use(c.bi, q);
      for (const d of [0, 2, 4, 7]) {
        for (const h of new Set(all)) use(c.hs, deg(c, h + d) + 12 * (T.ho || 0));
      }
      use(lead, 62);
      use(lead, 74);
      for (const k of ['boom', 'riser', 'gong', T.hd || 'thud']) use(k);
    }
    if (T.cr) use(T.cr);
    for (const q of T.fl || []) use(q);
    return c;
  }
  /** a drum part's kit, or one kit for each section */
  const kits = P => (P.kit ? [['', P.kit]] : SEC.filter(k => P[k]).map(k => [k, P[k]]));
  const kitAt = (P, k) => P.kit || P[k];
  const deg = (c, d, a = 0) => c.root + c.S[mod(d, c.nb)] + 12 * floor(d / c.nb) + a;
  /** the bar-by-bar plan. Sections are chosen as they are needed; a new phase of the fight tears up what is left and starts afresh */
  const barAt = (c, bar) => {
    while (c.plan.length <= bar) {
      const F = c.form[min(c.ph, c.form.length - 1)];
      const k = F[c.fi_++ % F.length];
      const S = c.sec[k] || c.sec.A;
      const rep = (c.rep[k] = (c.rep[k] || 0) + 1);
      const sd = c.R.i(1, 1e6);
      for (let b = 0; b < S.bars; b++) c.plan.push({ k, b, rep, sd, n: S.bars });
    }
    return c.plan[bar];
  };
  const chordAt = (c, bar) => {
    const p = barAt(c, max(0, bar));
    const S = c.sec[p.k] || c.sec.A;
    return S.ch[floor(((p.b % S.bars) / S.bars) * S.ch.length)];
  };
  /** drop everything planned from the next phrase on, and start the form again there */
  function jump(c) {
    const B = Math.ceil(c.i / (c.m * 4)) * 4;
    barAt(c, B);
    c.plan.length = B;
    c.fi_ = 0;
    c.i = B * c.m;
    c.rev++;
  }
  // ============================================================ PLAYING
  const ROLE = {
    dr: [0.9, 0, 0.12, 0],
    bs: [0.8, 0, 0.04, 0],
    pd: [0.5, 0, 0.5, 0],
    ar: [0.55, 0.32, 0.3, 0.25],
    ld: [0.8, -0.08, 0.3, 0.18],
    ct: [0.5, -0.4, 0.4, 0.1],
    fx: [1, 0, 0.3, 0],
    hi: [0.8, 0, 0.4, 0],
  }; // level, place, room, echo
  function build(c) {
    const g = v => {
      const n = ac.createGain();
      if (v != null) n.gain.value = v;
      return n;
    };
    const { T } = c;
    const R = SIZE[T.rv || 'hall'];
    const P = !!ac.createStereoPanner;
    const trim = (G.mixdown || {})[c.id] || {};
    const lfo = (hz, d, to, type) => {
      const o = ac.createOscillator();
      const a = g(d);
      o.type = type || 'sine';
      o.frequency.value = hz;
      o.connect(a);
      a.connect(to);
      o.start();
      c.osc.push(o);
    };
    c.osc = [];
    c.out = g();
    c.mx = g(even(c));
    c.lp = ac.createBiquadFilter();
    c.lp.type = 'lowpass';
    c.lp.frequency.value = shade(c);
    c.lp.Q.value = 0.4;
    c.mx.connect(c.lp);
    c.lp.connect(c.out);
    c.out.connect(outG);
    c.rv = ac.createConvolver();
    c.rv.buffer = room(R[0], R[1], R[2], T.rv === 'spring');
    const wet = g(R[3]);
    c.rv.connect(wet);
    wet.connect(c.mx);
    const E = T.ec || [3, 0.4, 2400];
    c.dl = ac.createDelay(2);
    c.dl.delayTime.value = min(1.9, c.st * E[0]);
    const fb = g(E[1]);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = E[2];
    c.dl.connect(lp);
    lp.connect(fb);
    fb.connect(c.dl);
    lp.connect(c.mx);
    lp.connect(c.rv);
    c.bus = {};
    for (const q of [...c.parts, { key: 'fx', b: 'fx' }, { key: 'hi', b: 'hi' }]) {
      const D = ROLE[q.b];
      const b = g(D[0] * (trim[q.key] || 1));
      const send = (v, to) => {
        if (v) {
          const s = g(v);
          o.connect(s);
          s.connect(to);
        }
      };
      let o = b;
      const then = n => {
        o.connect(n);
        o = n;
      };
      if (q.f) {
        const f = ac.createBiquadFilter();
        f.type = q.f[0];
        f.frequency.value = q.f[1];
        f.Q.value = q.f[2] || 0.7;
        if (q.f[3]) lfo(q.f[3], q.f[4], f.frequency);
        then(f);
      }
      if (q.tr) {
        const a = g(1 - q.tr[1] / 2);
        lfo(q.tr[0], q.tr[1] / 2, a.gain, q.tr[2]);
        then(a);
      }
      if (P && (q.pan != null ? q.pan : D[1])) {
        const n = ac.createStereoPanner();
        n.pan.value = q.pan != null ? q.pan : D[1];
        then(n);
      }
      o.connect('fxhi'.includes(q.b) ? c.lp : c.mx);
      send(q.wet != null ? q.wet : D[2], c.rv);
      send(q.ec != null ? q.ec : D[3], c.dl);
      c.bus[q.key] = b;
      b.v0 = b.gain.value;
    }
  }
  /** the last thing the band goes through: gently rounds off anything too loud, so a big hit is fat instead of broken */
  const soften = dst => {
    const g = ac.createGain();
    const w = ac.createWaveShaper();
    const n = 1025;
    const k = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = ((i / (n - 1)) * 2 - 1) * 3;
      const a = Math.abs(x);
      k[i] = Math.sign(x) * (a < 0.5 ? a : 0.5 + 0.48 * Math.tanh((a - 0.5) / 0.48));
    }
    w.curve = k;
    g.gain.value = 1 / 3;
    g.connect(w);
    w.connect(dst);
    return g;
  };
  const SIZE = {
    dry: [0.35, 3.2, 5000, 0.25],
    room: [0.9, 3, 4500, 0.5],
    hall: [1.8, 2.6, 4200, 0.6],
    cave: [2.4, 2.2, 2200, 0.75],
    vast: [3.2, 1.9, 5200, 0.8],
    nave: [3.6, 1.6, 3400, 0.9],
    tank: [1.3, 1.2, 1500, 0.8],
    plate: [1.4, 2, 9000, 0.6],
    spring: [1.5, 2, 5000, 0.75],
  };
  const IR = {};
  const room = (d, k, lp, sp) => {
    const F = ac.sampleRate;
    const id = d + '|' + lp + '|' + F;
    const n = floor(d * F);
    let L = IR[id];
    if (!L) {
      L = IR[id] = [0, 1].map(ch => {
        sd = 77 + ch * 1313 + n;
        const a = new Float32Array(n);
        let l = 0;
        let e = 0;
        if (sp) {
          for (let q = 0; q < 22; q++) {
            const s = floor((0.018 + q * (0.047 + ch * 0.004)) * F);
            const N = floor(0.075 * F);
            let p = 0;
            for (let i = 0; i < N && s + i < n; i++) {
              const u = i / N;
              p += (TAU * (180 + 4200 * u * u)) / F;
              a[s + i] += Math.sin(p) * Math.sin(3.14 * u) * Math.pow(0.84, q) * (q % 2 ? -1 : 1);
            }
          }
        }
        for (let i = 0; i < n; i++) {
          const t = i / n;
          l += (rnd() - l) * (1 - Math.exp((-TAU * lp * (1 - t * 0.7)) / F));
          a[i] = a[i] * (1 - t) + l * (sp ? 0.12 : 1) * Math.pow(1 - t, k * 1.6) * (i < 260 ? i / 260 : 1);
          e += a[i] * a[i];
        }
        e = Math.sqrt(e);
        for (let i = 0; i < n; i++) a[i] *= 1 / e;
        return a;
      });
    }
    const B = ac.createBuffer(2, n, F);
    L.forEach((a, ch) => B.copyToChannel(a, ch));
    return B;
  };
  /** one note. from: slide there from this pitch, taking gl seconds */
  function nt(c, bus, k, m, t, len, v, from, gl) {
    const I = INS[k];
    if (!I || !(v > 0)) return;
    while (m > 97) m -= 12;
    const b = made(k, zone(m));
    if (!b) return;
    const s = ac.createBufferSource();
    const g = ac.createGain();
    const a = I[1];
    const r = hz(m) / b.f0;
    v *= I[0];
    s.buffer = b.B;
    t = max(t, ac.currentTime + 0.001);
    s.playbackRate.value = r;
    if (from != null && from !== m) {
      s.playbackRate.setValueAtTime(r * Math.pow(2, (from - m) / 12), t);
      s.playbackRate.exponentialRampToValueAtTime(r, t + min(gl, len * 0.8));
    }
    let end;
    let at = 0;
    if (b.loop) {
      s.loop = true;
      s.loopStart = b.loop[0];
      s.loopEnd = b.loop[1];
      const A = min(a, len * 0.5);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + max(0.002, A));
      g.gain.setValueAtTime(v, t + max(A + 0.003, len));
      g.gain.setTargetAtTime(0, t + max(A + 0.004, len), I[2] * 0.4);
      end = t + len + I[2] * 2.4;
    } else if (I[5]) {
      at = max(0, b.B.duration - len * r);
      g.gain.setValueAtTime(v, t);
      end = t + len + 0.02;
    } else {
      g.gain.setValueAtTime(v, t);
      if (I[4]) {
        g.gain.setValueAtTime(v, t + len);
        g.gain.setTargetAtTime(0, t + len, I[2]);
        end = t + len + I[2] * 6;
      } else {
        end = t + 4;
      }
    }
    s.connect(g);
    g.connect(c.bus[bus]);
    s.start(t, at);
    s.stop(end);
    c.n = (c.n || 0) + 1;
  }
  function dr(c, k, t, v = 1, o = {}) {
    const D = DRM[k];
    if (!D || !(v > 0)) return;
    const b = made(k);
    if (!b) return;
    const s = ac.createBufferSource();
    const g = ac.createGain();
    s.buffer = b.B;
    if (o.rate) s.playbackRate.value = o.rate;
    g.gain.value = v * D[0];
    s.connect(g);
    g.connect(c.bus[o.bus || 'hi']);
    s.start(max(t, ac.currentTime), o.from || 0);
    c.n = (c.n || 0) + 1;
  }
  const HIT = { x: 0.85, X: 1.25, o: 0.42, '-': 0, '.': 0 };
  /** is this player on, at this level, in this section, this time round? */
  const plays = (c, P, L, p) =>
    L >= P.lo &&
    L <= P.hi &&
    (!P.in || P.in.includes(p.k)) &&
    (P.rp == null || p.rep % 2 === P.rp) &&
    !(c.solo && c.solo !== P.key);
  /** one sixteenth of the band */
  function step(c, i, t) {
    const { T, m, st } = c;
    const bar = floor(i / m);
    const s = i % m;
    const p = barAt(c, bar);
    const S = c.sec[p.k] || c.sec.A;
    const at = p.b * m + s;
    const tot = S.bars * m;
    const ch = S.ch[floor((at / tot) * S.ch.length)];
    const bd = c.bd;
    const beat = s % c.bt === 0;
    const L = c.boss ? c.L : c.E;
    const soft = singQ > G.time - 2.5 ? 0.45 : 1;
    c.lastCh = ch;
    if (c.over) return;
    const rolls = T.fl && L && p.b === S.bars - 1 && s >= m - c.bt * (T.fb || 1);
    if (bd) {
      const left = round((bd.at - t) / st);
      const u = 1 - cl((bd.to - G.time) / (bd.len || 1), 0, 1);
      if (T.fl && (left > 2 || bd.len < 0.9) && (left <= 8 || s % 2 === 0)) {
        dr(c, T.fl[0], t, 0.2 + 0.5 * u, { bus: 'hi' });
      }
    }
    for (const P of c.parts) {
      if (!plays(c, P, L, p) || ((c.vamp || bd) && 'ldbsdr'.includes(P.b))) continue;
      const pv = P.v == null ? 1 : P.v;
      const wait = P.hu ? P.hu * (((p.sd + at * 7919) % 97) / 97) : 0;
      const v =
        pv *
        (P.b === 'ld' ? soft : 1) *
        (P.ac ? +P.ac[at % P.ac.length] / 9 : 1) *
        (P.fd ? P.fd[0] + ((P.fd[1] - P.fd[0]) * at) / tot : 1);
      if (P.b === 'dr') {
        const K = kitAt(P, p.k);
        for (const k in K || {}) {
          const q = K[k];
          const h = HIT[q[(P.free ? i : at) % q.length]];
          if (h && !(rolls && P.roll)) dr(c, k, t + wait, h * v, { bus: P.key, rate: P.rt });
        }
        continue;
      }
      if (P.tune || P.L) {
        const M = P.L || P.T[p.k];
        if (!M) continue;
        let a = P.L
          ? mod((P.sec ? at : i) + (P.sh ? floor(bar / P.sh) : 0) - (P.dl || 0), M.len)
          : (at % M.len) - (P.dl || 0);
        if (a < 0) {
          if (P.cut) continue;
          a += M.len;
        }
        const N = M[a];
        if (N) {
          for (const n of N) {
            const b0 = P.rel ? ch : 0;
            const m0 = deg(c, b0 + n.d + (P.tp || 0), n.a) + 12 * (P.o || 0);
            const len = n.l * st * (P.len || 0.94);
            const from = P.bd
              ? m0 + P.bd
              : P.gl && P.was != null && t - P.wasT < 0.4 && Math.abs(P.was - m0) < 15
                ? P.was
                : null;
            let u = 0;
            if (P.pk && n.l > P.pk) {
              for (let z = 0; z < n.l; z += P.pk) {
                nt(c, P.key, P.i, m0, t + z * st, P.pk * st * 0.9, v * (z % 4 ? 0.8 : 1), z ? null : from, 0.08);
              }
              P.was = m0;
              P.wasT = t + len;
              continue;
            }
            if (P.gr && n.l > 2) {
              nt(c, P.key, P.i, deg(c, b0 + n.d + P.gr) + 12 * (P.o || 0), t, 0.04, v * 0.9);
              u = 0.045;
            }
            for (const [d, x] of [[n.d, n.a], ...n.x]) {
              nt(
                c,
                P.key,
                P.i,
                deg(c, b0 + d + (P.tp || 0), x) + 12 * (P.o || 0),
                t + wait + u,
                len,
                v,
                u ? null : from,
                P.gl || 0.12,
              );
              u += P.up || 0;
            }
            P.was = m0;
            P.wasT = t + len;
          }
        }
        continue;
      }
      if (P.p) {
        const q = typeof P.p === 'string' ? P.p : P.p[p.k];
        if (!q) continue;
        const j = P.free ? i : at;
        const h = q[j % q.length];
        const lc = h.toLowerCase();
        const d0 = c.pit[lc];
        if (d0 == null) continue;
        let l = 1;
        while (q[(j + l) % q.length] === '-' && l < q.length) l++;
        const len = (l > 1 ? l * 0.96 : P.len || 1.8) * st;
        const D = P.k || [0];
        const b0 = P.ped ? 0 : ch;
        const vv = v * (h !== lc ? 1.35 : beat ? 1 : 0.84);
        D.forEach((k, n) => {
          const mi = deg(c, b0 + d0 + k) + 12 * (P.o || 0);
          nt(
            c,
            P.key,
            P.i,
            mi,
            t + wait + (P.up ? (P.alt && floor(j / 2) % 2 ? D.length - 1 - n : n) * P.up : 0),
            len,
            vv,
            P.bd ? mi + P.bd : P.gl && P.was != null && !n ? P.was : null,
            P.gl || 0.12,
          );
          if (!n) P.was = mi;
        });
      }
    }
    if (rolls && !bd && !c.solo) {
      const F = T.fl;
      const w = c.bt * (T.fb || 1);
      const q = s - (m - w);
      dr(c, F[min(F.length - 1, floor((q / w) * F.length))], t, 0.4 + (0.3 * q) / w);
    }
    if (T.cr && !c.solo && !bd && s === 0 && p.b === 0 && L > (c.boss ? 1 : 0)) dr(c, T.cr, t, 0.4);
  }
  // ============================================================ HITS
  let hits = [];
  let anch = [];
  const lat = () => (ac ? min(0.12, ac.outputLatency || ac.baseLatency || 0) : 0);
  const lowest = c => {
    let m = deg(c, c.lastCh || 0);
    while (m > 43) m -= 12;
    while (m < 28) m += 12;
    return m;
  };
  /** the whole band on one beat: a boss walks in, or falls */
  const accent = (c, t) => {
    const { T } = c;
    const ch = c.lastCh || 0;
    dr(c, T.hd || 'thud', t, 1);
    nt(c, 'hi', c.bi, lowest(c), t, 0.7, 0.9);
    for (const d of [0, 2, 4, 7]) nt(c, 'hi', c.hs, deg(c, ch + d) + 12 * (T.ho || 0), t, 0.55, 0.38);
    dr(c, 'boom', t, 0.9);
    if (T.cr) dr(c, T.cr, t, 0.7);
    c.log.push(['hit', t, 3]);
  };
  /** a heavy attack lands: one low note in key, tucked under the music. Always the same size, and nothing else moves for it */
  const thud = (c, t) => {
    if (c.over) return;
    nt(c, 'hi', c.bi, lowest(c), t, 0.2, 0.4);
    dr(c, c.T.hd || 'thud', t, 0.35);
    c.log.push(['hit', t, 2]);
  };
  const hit = lead => {
    if (!ready() || (!cur.boss && !(inten > 1))) return;
    const g = G.time + lead;
    if (!hits.some(h => Math.abs(h.g - g) < 0.05)) hits.push({ g });
  };
  const ready = () => cur && !cur.over && live();
  const live = () => !!(cur && ac && ac.state === 'running' && G.settings.music > 0);
  /** the first downbeat of a boss fight, `lead` seconds from now */
  const drop = (c, lead) => {
    const g = G.time + lead;
    if (anch.length) return;
    hits.push({ g, all: 1 });
    anch.push({
      g,
      force: 1,
      fn() {
        c.vamp = false;
        c.bd = null;
        jump(c);
      },
    });
    if (lead > 0.5) {
      c.bd = { to: g, len: lead, at: g + off };
      dr(c, 'riser', ac.currentTime + 0.02, 0.7, { from: max(0, 3 - lead), bus: 'fx' });
    }
  };
  // ============================================================ THE CONDUCTOR'S LOOP
  let first = true;
  function sched(ahead) {
    if (!cur || !ac) return;
    const c = cur;
    const now = ac.currentTime;
    if (!ahead && (ac.state !== 'running' || !(G.settings.music > 0))) {
      c.t = max(c.t, now + 0.1);
      hits = [];
      anch = [];
      return;
    }
    {
      const o = now - G.time;
      off = Math.abs(o - off) > 0.05 ? o : off + (o - off) * 0.15;
    }
    const LA = lat();
    const H = ahead || 0.2;
    if (c.t < now - 0.3) c.t = now + 0.05;
    if (c.boss) watch(c);
    if (c.boss && !c.vamp && !c.over && bossE && c.T.wind) c.st = 15 / c.bpm / c.T.wind(bossE);
    if (c.T.wob && !c.vamp) {
      c.st = (15 / c.bpm) * (1 + c.T.wob[0] * Math.sin((TAU * c.i) / c.m / c.T.wob[1]));
    } // wob: the whole band speeds up and slows down, [how much, bars]
    for (const h of hits.slice()) {
      const t = h.g + off - LA;
      if (t > now + 0.13) continue;
      hits.splice(hits.indexOf(h), 1);
      if (t < now - 0.12) continue;
      if (!h.all && t - (c.hitT || 0) < 0.2) continue;
      c.hitT = t;
      (h.all ? accent : thud)(c, max(t, now + 0.002));
    }
    while (c.t < now + H) {
      let st = c.st;
      const A = anch[0];
      if (A) {
        const at = A.g + off - LA;
        const n = (at - c.t) / c.st;
        if (n < -1.5) {
          anch.shift();
          if (A.fn) A.fn();
          continue;
        }
        if (n < 0.5) {
          c.t = max(c.t - 0.02, at);
          anch.shift();
          if (A.fn) A.fn();
          continue;
        }
        const k = max(1, round(n));
        st = (at - c.t) / k;
        if (!A.force && (st / c.st < 0.94 || st / c.st > 1.06)) {
          anch.shift();
          st = c.st;
        }
      }
      if (c.i % c.m === 0) level(c);
      if (c.to) {
        c.bpm += (c.to - c.bpm) * 0.12;
        if (Math.abs(c.to - c.bpm) < 0.2) {
          c.bpm = c.to;
          c.to = 0;
        }
        c.st = 15 / c.bpm;
      }
      step(c, c.i, c.T.sw && c.i % 2 ? c.t + c.T.sw * st : c.t);
      c.seg = c.seg || [];
      c.seg.push([c.t, c.i, st]);
      if (c.seg.length > 48) c.seg.shift();
      c.i++;
      c.t += st;
    }
  }
  /** THE LADDER. A boss's health picks the rung: two to a phase, and only ever upwards. Players join (and some hand over) as the score says; rungs 2 and 4 are new phases, with their own tempo, key and sections. The volume stays put: G.levels (scores.js) turns the whole band by as much as the change of players needs. */
  const RUNG = [0.83, 0.66, 0.5, 0.33, 0.16];
  const even = c => {
    const V = (G.levels || {})[c.id];
    if (!V) return 1;
    if (!c.boss) return V[min(V.length - 1, c.T.full ? 0 : c.E)] || 1;
    const W = V[barAt(c, floor(c.i / c.m)).k] || V.A;
    return (W && (W[c.L] || W[c.L ^ 1])) || 1;
  };
  /** how muffled the band is: T.lp gives a corner for each level */
  const shade = c => {
    const F = c.T.lp;
    return F ? F[min(F.length - 1, c.boss ? c.L : c.E)] : 18000;
  };
  const ramp = (c, k, v, d, now) => {
    const g = c.bus[k].gain;
    const t = max(c.t, ac.currentTime);
    g.cancelScheduledValues(t);
    if (now != null) g.setValueAtTime(c.bus[k].v0 * now, t);
    g.setTargetAtTime(c.bus[k].v0 * v, t, d / 3);
  };
  function watch(c) {
    const e = bossE;
    if (!e || e.dead || c.over || c.vamp || !e.maxHp) return;
    const k = e.hp / e.maxHp;
    let L = 0;
    while (L < 5 && k <= RUNG[L]) L++;
    if (L > c.up) c.up = L;
  }
  /** called on every bar line */
  function level(c) {
    if (c.over) return;
    const set = d => {
      const lv = even(c);
      const f = shade(c);
      if (lv !== c.lv) c.mx.gain.setTargetAtTime((c.lv = lv), c.t, d);
      if (f !== c.sh) c.lp.frequency.setTargetAtTime((c.sh = f), c.t, max(0.2, d));
    };
    if (c.boss) {
      if (!c.vamp && c.up > c.L) {
        const ph = c.up >> 1;
        const np = ph > c.ph;
        c.L = c.up;
        if (np) {
          c.ph = ph;
          c.root = c.root0 + ((c.T.up || [])[ph] || 0);
          c.to = c.bp[min(ph, c.bp.length - 1)];
          jump(c);
          dr(c, c.T.cr || c.T.hd || 'thud', c.t, 0.5);
        }
        c.log.push(['rise', c.t, c.L]);
      }
      return set(0.08);
    }
    if (c.T.full) {
      c.E = c.T.full;
      return;
    }
    // biomes: a fight swells in over two bars, and the band only calms down after a good while without one, a layer at a time
    const w = inten;
    const bar = c.m * c.st;
    const hold = Math.ceil(14 / bar);
    const of = f => c.parts.filter(f).map(P => P.key);
    if (w > c.E) {
      const was = c.E;
      c.E = w;
      c.cool = 0;
      set(bar * 0.5);
      for (const k of of(P => P.lo > was && P.lo <= w)) ramp(c, k, 1, bar * 1.5, w > 1 ? 0.7 : 0.45);
    } else if (w < c.E) {
      c.cool = (c.cool || 0) + 1;
      const go = of(P => P.lo === c.E);
      if (c.cool === hold) {
        for (const k of go) ramp(c, k, 0.3, bar * 2);
      }
      if (c.cool >= hold + 2) {
        c.E--;
        c.cool = 0;
        set(bar * 0.4);
        for (const k of go) ramp(c, k, 1, bar * 6);
      }
    } else if (c.cool) {
      c.cool = 0;
      for (const P of c.parts) ramp(c, P.key, 1, bar);
    }
  }
  /** it is over: one chord, and six quiet notes */
  function finish(c) {
    c.log.push(['end', ac.currentTime]);
    hits = [];
    anch = [];
    c.bd = null;
    c.lp.frequency.setTargetAtTime(18000, ac.currentTime, 0.1);
    const t = ac.currentTime + 0.03;
    c.lastCh = 0;
    accent(c, t);
    c.over = true;
    const pad = (c.parts.find(P => P.b === 'pd') || {}).i || 'str';
    const M = SC.major;
    for (const d of [0, 4, 7]) {
      nt(c, 'hi', INS[pad][1] ? pad : 'low', c.root + (c.root < 48 ? 12 : 0) + M[d % 7] + (d > 6 ? 12 : 0), t, 3, 0.28);
    }
    dr(c, 'gong', t, 0.7);
    let u = t + 0.9;
    for (const [d, l] of [
      [7, 2],
      [4, 1],
      [5, 2],
      [2, 1],
      [3, 1],
      [4, 2.4],
    ]) {
      nt(c, 'hi', c.T.end || 'box', c.root + (c.root > 47 ? 12 : 24) + M[d % 7] + (d > 6 ? 12 : 0), u, l * 0.33, 0.6);
      u += l * 0.36;
    }
  }
  function play(name) {
    hits = [];
    anch = [];
    if (cur) {
      const o = cur;
      const t = ac.currentTime;
      o.dead = true;
      o.out.gain.cancelScheduledValues(t);
      o.out.gain.setTargetAtTime(0, t, o.over ? 0.7 : 0.22);
      setTimeout(
        () => {
          try {
            for (const q of o.osc) q.stop();
            o.out.disconnect();
            o.rv.disconnect();
            o.dl.disconnect();
          } catch (e) {}
        },
        o.over ? 5000 : 2600,
      );
      cur = null;
    }
    if (!name) return;
    const c = compose(name);
    build(c);
    warm(c, true);
    const t = ac.currentTime;
    c.out.gain.setValueAtTime(0, t);
    c.out.gain.linearRampToValueAtTime(c.boss ? 0.68 : 0.95, t + (c.boss ? 0.12 : 1.4));
    c.i = 0;
    c.t = t + (first ? 0.5 : 0.2);
    first = false;
    cur = c;
    if (c.boss) {
      c.vamp = true;
      drop(c, 1.15);
    }
  }
  // ============================================================ API
  /** theme id | 'menu' | 'tavern' | 'boss' | 'victory' | 'gameover' | null */
  G.music = name => {
    if (name === want) {
      if (name === 'boss' && cur && cur.vamp && ac && !anch.length) drop(cur, 0.6);
      return;
    }
    want = name;
    if (name && G.themes[name]) theme = name;
    if (ac) play(name);
  };
  G.musicIntensity = v => {
    inten = v;
  };
  const silent = {};
  const comp = () => {
    if (cur) return cur;
    const n = want && (G.scores[want] || want === 'boss') ? want : theme || 'bonecrypt';
    const k = n + '|' + (n === 'boss' ? bossT : '');
    return silent[k] || (silent[k] = compose(n));
  };
  G.clock = {
    live /** {beat: position in beats as heard, bpm, bar: beats per bar, live} */,
    get() {
      const c = comp();
      const on = live();
      if (!on) return { beat: G.time / c.st / 4, bpm: c.bpm, bar: c.m / 4, live: false, name: c.name };
      const t = ac.currentTime - (ac.outputLatency || 0);
      const L = c.seg || [];
      let q = L[0];
      for (let k = L.length - 1; k >= 0; k--) {
        if (L[k][0] <= t || !k) {
          q = L[k];
          break;
        }
      }
      return {
        beat: (q ? q[1] + min(1, (t - q[0]) / q[2]) : 0) / 4,
        bpm: c.bpm,
        bar: c.m / 4,
        live: true,
        name: c.name,
      };
    },
  };
  /** for audio.js (the Chorister sings along) */
  G.band = {
    now: () => (ac ? ac.currentTime : 0),
    comp,
    deg,
    mod,
    chordAt: (c, bar) => chordAt(c, bar),
    sungAt() {
      singQ = G.time;
    },
    attach(ctx, out) {
      ac = ctx;
      outG = soften(out);
      setInterval(() => {
        try {
          sched();
        } catch (e) {
          G.err('music', e);
          cur = null;
        }
      }, 50);
      if (want) play(want);
    },
    dbg: () => ({
      want,
      bossT,
      inten,
      id: cur && cur.id,
      i: cur && cur.i,
      E: cur && cur.E,
      L: cur && cur.L,
      ph: cur && cur.ph,
      vamp: cur && cur.vamp,
      log: cur && cur.log,
      sec: cur && barAt(cur, floor(cur.i / cur.m)).k,
      hits: hits.length,
      bpm: cur && cur.bpm,
    }),
    INS,
    DRM,
    SC,
    parse,
    kits,
    compose: n => {
      if (n.includes('_')) {
        const s = bossT;
        bossT = n;
        try {
          return compose('boss');
        } finally {
          bossT = s;
        }
      }
      return compose(n);
    },
  };
  /** a new floor opens on black: setting up its band takes long enough to hold that up on a slower machine, so the band waits until the room can be seen, and its bosses a little longer */
  G.on('floor', f => {
    inten = 0;
    bossT = bossE = null;
    const here = () => G.floor === f && G.state === 'play';
    const id = f.theme.id;
    if (!ac || !G.scores[id]) return G.music(id);
    setTimeout(() => {
      if (here() && !bossT) G.music(id);
    }, 750);
    (f.theme.bosses || []).forEach((b, i) =>
      setTimeout(
        () => {
          if (!here() || bossT || !G.scores[b]) return;
          bossT = b;
          try {
            warm(compose('boss'));
          } finally {
            bossT = null;
          }
        },
        2600 + i * 500,
      ),
    );
  });
  G.on('roomLock', r => {
    inten = r && (r.type === 'miniboss' || r.type === 'elite') ? 2 : 1;
  });
  G.on('roomClear', () => {
    inten = 0;
  });
  G.on('bossStart', e => {
    bossT = e.type;
    bossE = e;
    setTimeout(() => G.music('boss'), 0);
  });
  G.on('kill', k => {
    if (
      k.boss &&
      want === 'boss' &&
      !G.enemyList.some(e => e.id !== k.id && (G.enemies[e.type] || {}).boss && !e.dead)
    ) {
      inten = 0;
      const th = theme;
      const c = cur;
      if (live() && c) {
        finish(c);
        setTimeout(() => {
          if (want === 'boss' && cur === c) G.music(th);
        }, 4300);
      } else {
        G.music(th);
      }
    }
  });
  G.on('runEnd', w => G.music(w ? 'victory' : null));
  // ---------- listening in: which messages mean something is about to land
  const wrap = (k, f) => {
    const o = G.rpc[k];
    if (!o) return;
    const w = (...a) => {
      const r = o(...a);
      try {
        if (cur) f(...a);
      } catch (e) {
        G.err('music.' + k, e);
      }
      return r;
    };
    for (const q in o) w[q] = o[q];
    G.rpc[k] = w;
  };
  G.on('boot', () => {
    wrap('strike', s => {
      if (
        s.team === 'e' &&
        s.dmg !== 0 &&
        s.delay > 0.15 &&
        s.delay <= 6 &&
        (s.dmg > 1 || s.r >= 34 || s.w >= 26 || (s.len > 240 && s.shape === 'line'))
      ) {
        const w = s.dmg > 1 || s.delay >= 1 ? s.delay : s.delay / G.tempo();
        hit(w);
        const h = hits[hits.length - 1];
        if (h && !h.id && Math.abs(h.g - G.time - w) < 0.001) h.id = s.sid;
      }
    });
    wrap('unstrike', id => {
      hits = hits.filter(h => h.all || h.id !== id);
    });
    const clear = () => {
      hits = hits.filter(h => h.all);
    };
    for (const k of ['f1_unact', 'f3_end', 'f4calm']) wrap(k, clear);
    wrap('f2end', id => {
      if (!id) {
        clear();
        anch = anch.filter(a => a.force);
      }
    });
    // attacks that keep their own time. The clock's hands tick once every two beats, so nudging the first onto a step puts them all there
    wrap('f2act', a => {
      if (a.k === 'hands') {
        for (const t of a.T) hit(t);
        if (ready() && cur.boss && !anch.length) anch.push({ g: G.time + a.T[0] });
      } else if (a.k === 'erase') {
        hit(a.W);
      } else if (a.k === 'lob') hit(a.T);
    });
    wrap('f1_act', (k, id, b) => {
      if (k === 'tide' || k === 'cymbals' || k === 'log') hit((b.tw || 0) + (k === 'cymbals' ? 0.3 : 0));
    });
    wrap('f3_hz', (id, k, o) => {
      if (k === 'thrown' || k === 'paw') hit((o.arm || 0) + (k === 'thrown' ? o.T || 0 : 0));
    });
    wrap('f4set', (id, k, o) => {
      if (k === 'rose') {
        o.seq.forEach((_, i) => hit(o.wait - 0.3 + (i + 1) * o.beat));
      } else if (['eclipse', 'slam', 'snuff', 'cup', 'figure'].includes(k)) hit(o.wait);
    });
  });
  // ============================================================ OFFLINE: used by the tools
  /** render `sec` seconds. script(t, q) is called every 50 ms of music so a test can hurt the boss; q.force(rung, section) holds a boss, or q.hold(level, section) a biome, in one place; q.solo(key) lets one player be heard. Returns {L, R, rate, log, steps} */
  G.audioRender = async (name, sec = 8, o = {}) => {
    const sv = [ac, outG, cur, want, theme, bossT, bossE, inten, bufs, off, hits, anch, first];
    const rt = G.time;
    const set = G.settings.music;
    const oc = new OfflineAudioContext(2, SR * sec, SR);
    let fake = 0;
    offline = true;
    ac = new Proxy(oc, {
      get(t, k) {
        if (k === 'currentTime') return fake;
        if (k === 'state') return 'running';
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
    bufs = {};
    hits = [];
    anch = [];
    off = 0;
    G.time = 0;
    G.settings.music = 1;
    const mg = oc.createGain();
    mg.gain.value = 0.62;
    outG = soften(mg);
    const cp = oc.createDynamicsCompressor();
    cp.threshold.value = -14;
    cp.ratio.value = 5;
    mg.connect(cp);
    cp.connect(oc.destination);
    let c;
    const at = (k, L) => {
      if (k) c.form = [k, k, k];
      if (c.boss) {
        c.vamp = false;
        c.bd = null;
        anch = [];
        hits = [];
        c.L = c.up = L;
        c.ph = L >> 1;
        c.to = 0;
        c.bpm = c.bp[min(c.ph, c.bp.length - 1)];
        c.st = 15 / c.bpm;
        c.root = c.root0 + ((c.T.up || [])[c.ph] || 0);
      } else {
        c.E = inten = L;
        c.mx.gain.value = even(c);
      }
      c.plan.length = 0;
      c.i = 0;
      c.rep = {};
      jump(c);
    };
    try {
      if (G.scores[name] && !G.themes[name] && G.enemies[name]) {
        bossT = name;
        bossE = o.boss || null;
        name = 'boss';
      } else if (G.themes[name]) theme = name;
      inten = o.inten == null ? 1 : o.inten;
      play(name);
      c = cur;
      if (o.vamp) anch = [];
      for (fake = 0; fake < sec; fake += 0.05) {
        G.time = fake;
        if (o.script) {
          o.script(fake, {
            hit,
            drop,
            finish,
            c,
            force: (L, k) => at(k, L),
            hold: (L, k) => at(k, L),
            solo: k => {
              c.solo = k;
            },
            set: v => {
              inten = v;
            },
            rpc: G.rpc,
          });
        }
        sched();
      }
    } finally {
      [ac, outG, cur, want, theme, bossT, bossE, inten, bufs, off, hits, anch, first] = sv;
      offline = false;
      G.time = rt;
      G.settings.music = set;
    }
    const b = await oc.startRendering();
    return {
      L: b.getChannelData(0),
      R: b.getChannelData(1),
      rate: SR,
      log: c.log,
      bpm: c.bpm,
      root: c.root,
      notes: c.n,
      steps: c.i,
    };
  };
}

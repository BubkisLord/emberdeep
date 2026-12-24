// audio.js — save data + settings (loaded first of the UI files), synthesised SFX, generative chiptune music.
'use strict';
// ---------- persistent save ----------
{
  const KEY = 'emberdeep.save';
  const DEF = {
    embers: 0,
    hearth: {},
    codex: { relics: {}, enemies: {} },
    stats: { runs: 0, wins: 0, best: 0, kills: 0 },
    name: '',
    cls: '',
    diff: 1,
    seen: {},
    settings: {},
  };
  const SET = {
    music: 0.6,
    sfx: 0.8,
    shake: 1,
    hitbox: true,
    zoom: 1,
    swap: false,
    autoaim: true,
    autofire: false,
    touchSize: 1,
    minimap: true,
    talk: 'full',
    dev: false,
  };
  let s = {};
  try {
    s = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {}
  G.save = {
    ...DEF,
    ...s,
    codex: { ...DEF.codex, ...s.codex },
    stats: { ...DEF.stats, ...s.stats },
    seen: { ...s.seen },
    hearth: { ...s.hearth },
  };
  G.settings = G.save.settings = { ...SET, ...s.settings };
  G.settingsDefault = SET;
  let tm = 0;
  G.persist = () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(G.save));
      } catch (e) {}
    }, 250);
  };
}
{
  const SR = 22050;
  let ac = null;
  let master, sfxG, musG;
  const cache = {};
  const last = {};
  const cl = G.clamp;
  // ---------- sfx synthesis (rendered once to buffers, then just played) ----------
  // layer: w wave, f [freqs, evenly spaced glide], d dur, v vol, t start, a attack, p decay power, du duty, vib [hz,depth], arp [ratios over time], lp [from,to] lowpass, hp highpass, dr drive
  const osc = {
    sq: (ph, du) => (ph % 1 < du ? 1 : -1),
    tri: ph => 4 * Math.abs((ph % 1) - 0.5) - 1,
    saw: ph => 2 * (ph % 1) - 1,
    sin: ph => Math.sin(ph * 6.2832),
  };
  function synth(layers) {
    let D = 0;
    for (const l of layers) D = Math.max(D, (l.t || 0) + l.d);
    const N = Math.ceil(D * SR) + 64;
    const out = new Float32Array(N);
    for (const l of layers) {
      const { w = 'sq', f = [440], d, v = 0.5, t = 0, a = 0.002, p = 1.5, du = 0.5, vib, arp, lp, hp, dr } = l;
      const n = Math.floor(d * SR);
      const s0 = Math.floor(t * SR);
      let ph = 0;
      let nz = 0;
      let held = 0;
      let y = 0;
      let hy = 0;
      let hx = 0;
      for (let i = 0; i < n; i++) {
        const k = i / n;
        const q = k * (f.length - 1);
        const j = Math.min(f.length - 2, q | 0);
        let fr = f.length > 1 ? f[j] * Math.pow(f[j + 1] / f[j], q - j) : f[0];
        if (arp) fr *= arp[Math.min(arp.length - 1, (k * arp.length) | 0)];
        if (vib) fr *= 1 + Math.sin((i / SR) * vib[0] * 6.2832) * vib[1];
        let s;
        if (w === 'noise') {
          nz += (fr / SR) * 2;
          if (nz >= 1) {
            nz %= 1;
            held = Math.random() * 2 - 1;
          }
          s = held;
        } else {
          ph += fr / SR;
          s = osc[w](ph, du);
        }
        if (lp) {
          const c = lp[0] * Math.pow((lp[1] || lp[0]) / lp[0], k);
          const al = 1 - Math.exp((-6.2832 * c) / SR);
          y += (s - y) * al;
          s = y;
        }
        if (hp) {
          const al = Math.exp((-6.2832 * hp) / SR);
          hy = al * (hy + s - hx);
          hx = s;
          s = hy;
        }
        if (dr) s = Math.tanh(s * dr);
        out[s0 + i] += s * v * Math.min(1, i / SR / a) * Math.pow(1 - k, p);
      }
    }
    for (let i = 0; i < N; i++) out[i] = Math.round(cl(out[i], -1, 1) * 96) / 96; // gentle bit-crush
    return out;
  }
  const L = (w, f, d, v, o) => ({ w, f, d, v, ...o });
  const nz = (f, d, v, o) => L('noise', f, d, v, o);
  const bellL = (f, d, v, t = 0) => [
    L('sin', [f], d, v, { t, p: 2 }),
    L('sin', [f * 2.76], d * 0.6, v * 0.4, { t, p: 3 }),
    L('tri', [f * 2], d * 0.4, v * 0.3, { t, p: 3 }),
  ];
  const seq = (w, fs, st, d, v, o = {}) => fs.map((f, i) => L(w, [f], d, v, { t: i * st, ...o }));
  // name: [volume, throttle seconds, pitch jitter, () => layers]
  const X = {
    shoot: [0.32, 0.05, 0.07, () => [L('sq', [920, 380], 0.08, 0.5, { du: 0.25 }), nz([6000], 0.025, 0.3)]],
    eshoot: [0.3, 0.05, 0.06, () => [L('tri', [520, 230], 0.13, 0.8), L('sq', [260, 120], 0.1, 0.2, { du: 0.3 })]],
    eshoot2: [
      0.3,
      0.05,
      0.06,
      () => [L('sq', [340, 620, 280], 0.14, 0.4, { du: 0.2 }), L('tri', [170, 90], 0.12, 0.5)],
    ],
    eshootBig: [
      0.5,
      0.08,
      0.05,
      () => [
        L('saw', [220, 60], 0.32, 0.5, { lp: [1800, 300] }),
        L('sq', [110, 40], 0.3, 0.4),
        nz([2500, 500], 0.16, 0.4),
      ],
    ],
    hit: [0.34, 0.035, 0.12, () => [nz([5200, 1500], 0.055, 0.6), L('sq', [330, 140], 0.06, 0.45, { du: 0.4 })]],
    crit: [
      0.42,
      0.05,
      0.06,
      () => [
        nz([7000, 1800], 0.08, 0.6),
        L('sq', [660, 1320, 440], 0.13, 0.45, { du: 0.25 }),
        L('sq', [220, 90], 0.1, 0.4),
      ],
    ],
    clink: [
      0.32,
      0.06,
      0.06,
      () => [L('sin', [2450], 0.13, 0.5, { p: 3 }), L('sin', [3710], 0.08, 0.35, { p: 3 }), L('sq', [1240], 0.02, 0.3)],
    ],
    die: [
      0.42,
      0.04,
      0.12,
      () => [L('sq', [420, 70], 0.2, 0.45, { du: 0.35, arp: [1, 0.8, 1.1, 0.6, 0.9, 0.5] }), nz([3600, 500], 0.2, 0.5)],
    ],
    bossDie: [
      0.85,
      0.5,
      0,
      () => [
        L('saw', [180, 28], 1.5, 0.5, { lp: [1500, 120], vib: [9, 0.08] }),
        nz([4000, 200], 1.6, 0.6, { p: 1.2 }),
        L('sin', [90, 25], 1.4, 0.8),
        ...[0, 0.16, 0.34, 0.52, 0.75].map(t => nz([2200, 260], 0.28, 0.5, { t })),
        ...seq('sq', [523, 659, 784, 1047], 0.12, 0.35, 0.2, { t: undefined, du: 0.25 }).map((l, i) => ({
          ...l,
          t: 1 + i * 0.1,
        })),
      ],
    ],
    hurt: [
      0.62,
      0.1,
      0.03,
      () => [
        L('sq', [310, 90], 0.24, 0.5, { du: 0.5, dr: 2 }),
        nz([2600, 400], 0.16, 0.5),
        L('tri', [150, 50], 0.22, 0.6),
      ],
    ],
    down: [
      0.7,
      0.3,
      0,
      () => [...seq('sq', [440, 349, 294, 196], 0.15, 0.26, 0.32, { du: 0.25 }), L('tri', [120, 40], 0.9, 0.6)],
    ],
    revive: [
      0.6,
      0.3,
      0,
      () => [
        ...seq('sq', [262, 330, 392, 523, 659, 784], 0.06, 0.3, 0.25, { du: 0.25 }),
        ...bellL(1047, 0.8, 0.3, 0.36),
      ],
    ],
    dash: [
      0.36,
      0.08,
      0.06,
      () => [nz([1400, 7000, 2200], 0.17, 0.5, { a: 0.03, hp: 500 }), L('sin', [280, 620], 0.12, 0.25)],
    ],
    fall: [
      0.5,
      0.2,
      0,
      () => [L('tri', [780, 90], 0.5, 0.6, { vib: [14, 0.04] }), nz([900, 200], 0.14, 0.5, { t: 0.46 })],
    ],
    slash: [
      0.4,
      0.06,
      0.09,
      () => [nz([2600, 9000, 3200], 0.12, 0.55, { a: 0.02, hp: 1200 }), L('saw', [900, 260], 0.08, 0.16)],
    ],
    heavySlash: [
      0.52,
      0.08,
      0.06,
      () => [
        nz([900, 5200, 1100], 0.22, 0.65, { a: 0.04, hp: 250 }),
        L('saw', [300, 70], 0.2, 0.4, { lp: [1400, 300] }),
        L('sin', [110, 45], 0.2, 0.5),
      ],
    ],
    arrow: [0.34, 0.06, 0.08, () => [L('tri', [1500, 520], 0.08, 0.5), nz([8000, 3000], 0.1, 0.3, { hp: 2000 })]],
    fire: [
      0.32,
      0.07,
      0.1,
      () => [nz([1600, 3600, 900], 0.24, 0.55, { a: 0.03, lp: [3000, 700] }), L('saw', [160, 90], 0.16, 0.15)],
    ],
    fireball: [
      0.45,
      0.07,
      0.07,
      () => [nz([900, 4200, 700], 0.32, 0.6, { a: 0.02, lp: [3600, 500] }), L('sin', [340, 90], 0.26, 0.5)],
    ],
    explode: [
      0.7,
      0.06,
      0.08,
      () => [
        nz([3800, 260], 0.55, 0.8, { p: 2, dr: 1.8, lp: [5000, 400] }),
        L('sin', [150, 32], 0.42, 0.8),
        L('sq', [90, 30], 0.2, 0.25),
      ],
    ],
    ice: [
      0.36,
      0.06,
      0.06,
      () => [
        L('tri', [1900, 2600, 1500], 0.16, 0.4),
        L('sin', [3100, 2300], 0.22, 0.3, { p: 2.5 }),
        nz([9000], 0.08, 0.2, { hp: 4000 }),
      ],
    ],
    shatter: [
      0.48,
      0.08,
      0.07,
      () => [
        nz([9000, 3500], 0.22, 0.5, { hp: 2200, p: 2.2 }),
        ...[2100, 2800, 3500, 1700].map((f, i) => L('sin', [f, f * 0.92], 0.2, 0.25, { t: i * 0.025, p: 3 })),
      ],
    ],
    zap: [
      0.4,
      0.06,
      0.08,
      () => [L('sq', [1700, 240], 0.15, 0.45, { du: 0.12, vib: [70, 0.35] }), nz([7000, 2500], 0.1, 0.4, { hp: 1500 })],
    ],
    laser: [
      0.5,
      0.15,
      0.03,
      () => [
        L('saw', [240, 170], 0.6, 0.4, { vib: [38, 0.06], lp: [3200, 900] }),
        L('sq', [960, 640], 0.5, 0.16, { du: 0.2, vib: [26, 0.04] }),
        nz([6000, 2000], 0.3, 0.25),
      ],
    ],
    laserCharge: [
      0.38,
      0.2,
      0.02,
      () => [
        L('sq', [110, 880], 0.75, 0.3, { du: 0.25, a: 0.5, p: 0.4, vib: [18, 0.03] }),
        L('sin', [220, 1760], 0.75, 0.35, { a: 0.5, p: 0.4 }),
      ],
    ],
    summon: [
      0.45,
      0.15,
      0.04,
      () => [
        L('saw', [70, 210], 0.5, 0.35, { a: 0.15, lp: [500, 1800], vib: [7, 0.05] }),
        ...seq('tri', [196, 233, 294, 370], 0.08, 0.25, 0.3),
      ],
    ],
    teleport: [
      0.42,
      0.1,
      0.04,
      () => [
        L('sin', [300, 2200, 500], 0.26, 0.5, { vib: [30, 0.08] }),
        nz([2000, 9000], 0.2, 0.25, { a: 0.08, hp: 1500 }),
      ],
    ],
    poison: [
      0.36,
      0.1,
      0.08,
      () => [L('sin', [180, 420, 150, 360, 120], 0.34, 0.6, { vib: [22, 0.12] }), nz([900, 500], 0.24, 0.3)],
    ],
    chime: [0.42, 0.06, 0, () => [...bellL(1175, 0.8, 0.45), ...bellL(1760, 0.7, 0.3, 0.07)]],
    heal: [0.45, 0.15, 0, () => seq('tri', [523, 659, 784, 1047], 0.065, 0.3, 0.5)],
    shield: [
      0.42,
      0.12,
      0.03,
      () => [
        L('sin', [420, 840], 0.3, 0.5, { a: 0.03 }),
        L('tri', [630, 1260], 0.26, 0.3, { a: 0.03 }),
        L('sin', [2520], 0.3, 0.15, { p: 3 }),
      ],
    ],
    buff: [0.42, 0.15, 0, () => seq('sq', [392, 494, 587, 784], 0.05, 0.16, 0.3, { du: 0.25 })],
    coin: [
      0.34,
      0.04,
      0.03,
      () => [L('sq', [988], 0.05, 0.4, { du: 0.25, p: 0.5 }), L('sq', [1319], 0.2, 0.4, { du: 0.25, t: 0.05 })],
    ],
    key: [
      0.45,
      0.1,
      0,
      () => [...seq('sq', [1047, 1319, 1568], 0.07, 0.14, 0.3, { du: 0.2 }), ...bellL(2093, 0.5, 0.25, 0.2)],
    ],
    heart: [0.5, 0.1, 0, () => [...seq('tri', [440, 554, 659, 880], 0.07, 0.22, 0.55), L('sin', [110, 60], 0.16, 0.5)]],
    relic: [
      0.6,
      0.3,
      0,
      () => [
        ...seq('sq', [392, 523, 659, 784, 1047], 0.085, 0.34, 0.22, { du: 0.25 }),
        ...seq('tri', [196, 262, 330, 392, 523], 0.085, 0.4, 0.4),
        ...bellL(1568, 1.1, 0.3, 0.42),
      ],
    ],
    chest: [
      0.55,
      0.2,
      0.02,
      () => [
        nz([700, 300], 0.1, 0.6),
        L('sq', [140, 210], 0.16, 0.3, { t: 0.06, du: 0.3, vib: [40, 0.1] }),
        ...seq('sq', [523, 659, 784], 0.07, 0.22, 0.22, { du: 0.25 }).map((l, i) => ({ ...l, t: 0.22 + i * 0.07 })),
      ],
    ],
    door: [
      0.5,
      0.15,
      0.03,
      () => [
        nz([500, 1100, 300], 0.34, 0.6, { a: 0.04, lp: [1400, 500] }),
        L('sq', [70, 95, 55], 0.32, 0.3, { vib: [28, 0.12] }),
        nz([1500, 300], 0.08, 0.6, { t: 0.3 }),
      ],
    ],
    doorLock: [
      0.62,
      0.2,
      0,
      () => [
        L('sq', [130, 55], 0.16, 0.5),
        nz([2600, 400], 0.12, 0.6),
        L('sin', [1150], 0.2, 0.25, { p: 3, t: 0.02 }),
        nz([1800, 300], 0.14, 0.5, { t: 0.13 }),
        L('sq', [98, 44], 0.22, 0.5, { t: 0.13 }),
      ],
    ],
    unlock: [
      0.55,
      0.15,
      0,
      () => [
        L('sq', [1300], 0.02, 0.4),
        L('sq', [900], 0.03, 0.4, { t: 0.07 }),
        nz([2000, 700], 0.07, 0.5, { t: 0.12 }),
        ...seq('tri', [523, 784], 0.08, 0.24, 0.45).map((l, i) => ({ ...l, t: 0.17 + i * 0.09 })),
      ],
    ],
    crumble: [
      0.62,
      0.2,
      0.05,
      () => [
        nz([1500, 260], 0.75, 0.75, { p: 1.2, lp: [2400, 400] }),
        ...[0, 0.09, 0.2, 0.33].map(t => nz([900, 300], 0.12, 0.5, { t })),
        L('sin', [80, 34], 0.6, 0.6),
      ],
    ],
    secret: [
      0.62,
      0.4,
      0,
      () => [
        ...seq(
          'sq',
          [784, 740, 622, 440, 415, 659, 831, 1047].map(f => f * 1.0595),
          0.095,
          0.2,
          0.24,
          { du: 0.25 },
        ),
        ...seq('tri', [392, 370, 311, 220, 208, 330, 415, 523], 0.095, 0.2, 0.3),
      ],
    ],
    push: [
      0.42,
      0.15,
      0.06,
      () => [
        nz([420, 620, 340], 0.3, 0.7, { a: 0.04, p: 0.8, lp: [900, 600] }),
        L('saw', [60, 74, 56], 0.28, 0.25, { a: 0.03 }),
      ],
    ],
    click: [0.38, 0.04, 0.03, () => [L('sq', [1500, 800], 0.03, 0.5), nz([5000], 0.02, 0.3)]],
    plate: [
      0.48,
      0.08,
      0.02,
      () => [nz([900, 300], 0.07, 0.6), L('sq', [240, 180], 0.09, 0.4), L('tri', [480], 0.16, 0.35, { t: 0.05 })],
    ],
    solve: [
      0.62,
      0.3,
      0,
      () => [
        ...seq('sq', [523, 659, 784, 1047, 784, 1047, 1319], 0.08, 0.26, 0.24, { du: 0.25 }),
        ...seq('tri', [262, 330, 392, 523, 392, 523, 659], 0.08, 0.3, 0.36),
        ...bellL(2093, 1, 0.22, 0.55),
      ],
    ],
    wrong: [
      0.48,
      0.2,
      0,
      () => [L('sq', [185, 175], 0.16, 0.45, { du: 0.4 }), L('sq', [139, 123], 0.3, 0.45, { du: 0.4, t: 0.15 })],
    ],
    reset: [
      0.42,
      0.2,
      0,
      () => [
        L('tri', [880, 220], 0.26, 0.5),
        nz([3000, 900], 0.2, 0.25),
        L('sq', [330], 0.08, 0.25, { t: 0.24, du: 0.25 }),
      ],
    ],
    portal: [
      0.6,
      0.3,
      0,
      () => [
        L('sin', [110, 440, 220, 660], 1.1, 0.5, { a: 0.2, vib: [6, 0.06] }),
        L('saw', [55, 165], 1.1, 0.25, { a: 0.3, lp: [300, 2400] }),
        ...seq('tri', [523, 622, 784, 932, 1047], 0.13, 0.4, 0.22),
      ],
    ],
    bossRoar: [
      0.9,
      0.6,
      0.03,
      () => [
        L('saw', [130, 210, 70], 1.15, 0.65, { a: 0.06, dr: 3, vib: [23, 0.13], lp: [2200, 500] }),
        nz([1700, 2600, 500], 1.1, 0.55, { a: 0.08, p: 1 }),
        L('sin', [64, 40], 1.1, 0.6),
      ],
    ],
    stomp: [0.68, 0.08, 0.05, () => [L('sin', [130, 34], 0.28, 0.95), nz([1100, 200], 0.16, 0.6)]],
    gear: [
      0.36,
      0.12,
      0.05,
      () =>
        [0, 0.06, 0.12, 0.18]
          .map(t => L('sq', [380, 240], 0.035, 0.4, { t, du: 0.2 }))
          .concat(nz([2600, 1400], 0.22, 0.2)),
    ],
    steam: [0.36, 0.15, 0.05, () => [nz([9000, 5000], 0.5, 0.5, { a: 0.04, hp: 2600, p: 1.2 })]],
    splash: [
      0.42,
      0.1,
      0.08,
      () => [
        nz([1400, 4200, 900], 0.3, 0.55, { lp: [4200, 800] }),
        L('sin', [420, 900], 0.09, 0.3, { t: 0.07 }),
        L('sin', [600, 1200], 0.07, 0.22, { t: 0.15 }),
      ],
    ],
    page: [
      0.36,
      0.1,
      0.08,
      () => [nz([3200, 7200, 2600], 0.16, 0.45, { a: 0.05, hp: 1500 }), nz([5000], 0.05, 0.3, { t: 0.13 })],
    ],
    whisper: [
      0.34,
      0.3,
      0.06,
      () => [
        nz([5200, 3600, 6200], 0.7, 0.4, { a: 0.25, hp: 2400, vib: [7, 0.3] }),
        L('sin', [233, 220], 0.6, 0.15, { a: 0.2, vib: [5, 0.03] }),
      ],
    ],
    bell: [
      0.6,
      0.15,
      0,
      () => [...bellL(392, 1.8, 0.55), L('sin', [196], 1.9, 0.4, { p: 1.4 }), L('sin', [466], 1.2, 0.15, { p: 2 })],
    ],
    wind: [0.32, 0.4, 0.05, () => [nz([700, 1500, 500, 1100, 400], 1.3, 0.6, { a: 0.4, lp: [900, 700] })]],
    uiMove: [0.22, 0.03, 0, () => [L('sq', [520, 580], 0.035, 0.4, { du: 0.25 })]],
    uiOk: [
      0.36,
      0.05,
      0,
      () => [L('sq', [523], 0.05, 0.35, { du: 0.25 }), L('sq', [784], 0.13, 0.35, { du: 0.25, t: 0.05 })],
    ],
    uiBack: [
      0.32,
      0.05,
      0,
      () => [L('sq', [494], 0.05, 0.35, { du: 0.25 }), L('sq', [330], 0.12, 0.35, { du: 0.25, t: 0.05 })],
    ],
    buy: [
      0.48,
      0.1,
      0,
      () => [...seq('sq', [988, 1319, 988, 1568], 0.055, 0.1, 0.3, { du: 0.2 }), nz([6000], 0.05, 0.2)],
    ],
    deny: [
      0.42,
      0.12,
      0,
      () => [L('sq', [165], 0.09, 0.45, { du: 0.35 }), L('sq', [139], 0.18, 0.45, { du: 0.35, t: 0.11 })],
    ],
    levelTitle: [
      0.7,
      0.5,
      0,
      () => [
        L('sin', [73, 55], 1.9, 0.8),
        nz([700, 180], 0.8, 0.4),
        ...bellL(294, 1.9, 0.4, 0.06),
        ...bellL(440, 1.7, 0.25, 0.3),
        ...bellL(587, 1.6, 0.25, 0.55),
      ],
    ],
    perfect: [
      0.5,
      0.08,
      0.02,
      () => [
        L('sin', [2637], 0.42, 0.5, { p: 2.6 }),
        L('sin', [3951], 0.3, 0.32, { p: 3, t: 0.015 }),
        L('tri', [5274, 5400], 0.12, 0.2, { p: 3 }),
        nz([9000], 0.03, 0.25, { hp: 5000 }),
      ],
    ],
    graze: [0.13, 0.05, 0.1, () => [nz([7800, 5200], 0.03, 0.5, { hp: 3000 }), L('sin', [3300], 0.025, 0.3)]],
    slam: [
      0.5,
      0.02,
      0.05,
      () => [L('sin', [150, 46], 0.13, 0.9), nz([1900, 300], 0.07, 0.7), L('sq', [92, 60], 0.06, 0.3)],
    ],
    stamp: [
      0.46,
      0.04,
      0.02,
      () => [
        nz([2600, 500], 0.045, 0.7),
        L('sq', [260, 180], 0.07, 0.4, { du: 0.3 }),
        L('tri', [520, 500], 0.1, 0.35, { t: 0.015 }),
      ],
    ],
    tick: [0.2, 0.015, 0.02, () => [L('sq', [1180], 0.022, 0.5, { du: 0.25 }), L('sin', [2360], 0.03, 0.3)]],
    killblow: [
      0.85,
      0.3,
      0,
      () => [
        nz([3200, 160], 0.5, 0.8, { p: 1.6, dr: 2, lp: [5000, 300] }),
        L('sin', [120, 26], 0.9, 0.95),
        L('saw', [220, 40], 0.4, 0.4, { lp: [1400, 200] }),
        L('sin', [1760, 1700], 0.7, 0.1, { p: 1.2, t: 0.1 }),
      ],
    ],
    bloom: [
      0.55,
      0.3,
      0,
      () => [
        L('sin', [196, 392], 1.1, 0.4, { a: 0.2 }),
        ...seq('tri', [392, 494, 587, 784, 988, 1175], 0.07, 0.5, 0.22),
        nz([1200, 6000], 0.7, 0.15, { a: 0.3, hp: 800 }),
      ],
    ],
    beat: [0.42, 0.3, 0, () => [L('sin', [74, 44], 0.12, 0.95), L('sin', [68, 40], 0.13, 0.7, { t: 0.17 })]],
    ready: [
      0.24,
      0.06,
      0.02,
      () => [L('sq', [880], 0.03, 0.3, { du: 0.2 }), L('sin', [1760], 0.12, 0.4, { t: 0.025, p: 2.4 })],
    ],
    ultReady: [
      0.46,
      0.2,
      0,
      () => [...seq('sq', [587, 784, 1175], 0.05, 0.16, 0.26, { du: 0.25 }), ...bellL(1568, 0.7, 0.35, 0.14)],
    ],
    crack: [
      0.44,
      0.1,
      0.06,
      () => [
        nz([6200, 1600], 0.09, 0.7, { hp: 900 }),
        L('sq', [1400, 300], 0.05, 0.35, { du: 0.2 }),
        nz([4000, 1200], 0.06, 0.5, { t: 0.07, hp: 900 }),
      ],
    ],
    sweep: [
      0.3,
      0.3,
      0,
      () => [nz([700, 5200, 1600], 0.42, 0.5, { a: 0.12, hp: 500 }), ...seq('tri', [523, 784], 0.1, 0.3, 0.3)],
    ],
    stagger: [
      0.6,
      0.2,
      0,
      () => [
        L('sin', [200, 50], 0.25, 0.8),
        ...seq('sq', [784, 988, 1319], 0.05, 0.22, 0.25, { du: 0.25 }),
        nz([3000, 500], 0.15, 0.5),
      ],
    ],
    ribbon: [0.26, 0.08, 0.06, () => [nz([1800, 6400, 2400], 0.09, 0.6, { a: 0.015, hp: 900 })]],
    crumbs: [0.3, 0.1, 0.05, () => [nz([1600, 500], 0.2, 0.6, { p: 1.3 })]],
    speech: [
      0.26,
      0.035,
      0.05,
      () => [L('sq', [430, 400], 0.045, 0.4, { du: 0.3, p: 0.8 }), L('tri', [430, 400], 0.05, 0.5)],
    ],
    ember: [0.45, 0.05, 0, () => [L('tri', [392, 988], 0.2, 0.5), ...bellL(1319, 0.5, 0.25, 0.1)]],
  };
  [262, 294, 330, 392, 440, 523, 587, 659].forEach(
    (f, i) =>
      (X['note' + (i + 1)] = [0.55, 0.05, 0, () => [...bellL(f * 1.5, 0.9, 0.5), L('tri', [f * 1.5], 0.5, 0.3)]]),
  );
  const alias = { move: 'uiMove', ok: 'uiOk', back: 'uiBack' };
  function buf(n) {
    if (cache[n]) return cache[n];
    const d = synth(X[n][3]());
    const b = ac.createBuffer(1, d.length, SR);
    b.copyToChannel(d, 0);
    return (cache[n] = b);
  }
  G.sfxNames = Object.keys(X);
  G.audioTest = { synth, X };
  let voices = 0;
  G.sfx = (name, x, y, rate) => {
    if (name && name[0] === '~') return sing(name, x, y);
    name = alias[name] || name;
    const d = X[name];
    if (!d || !ac || ac.state !== 'running' || !(G.settings.sfx > 0)) return;
    const t = ac.currentTime;
    if (last[name] && t - last[name] < d[1]) return;
    if (voices > 26 && d[0] < 0.5) return;
    let v = d[0];
    let pan = 0;
    if (x != null && y != null && G.state !== 'menu') {
      const dx = x - G.cam.x;
      const dy = y - G.cam.y;
      const D = Math.hypot(dx, dy);
      const R = Math.max(G.view.w, G.view.h) * 0.5;
      v *= D < R ? 1 - (0.35 * D) / R : Math.max(0, 0.65 * (1 - (D - R) / 220));
      pan = cl(dx / 260, -0.75, 0.75);
      if (v < 0.02) return;
    }
    last[name] = t;
    const s = ac.createBufferSource();
    const g = ac.createGain();
    s.buffer = buf(name);
    s.playbackRate.value = (rate || 1) * (1 + (Math.random() * 2 - 1) * d[2]);
    g.gain.value = v;
    s.connect(g);
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      p.connect(sfxG);
    } else {
      g.connect(sfxG);
    }
    voices++;
    s.onended = () => {
      voices--;
      g.disconnect();
    };
    s.start();
  };
  // ---------- context ----------
  function boot() {
    if (ac) {
      if (ac.state === 'suspended' && !document.hidden) {
        ac.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      ac = null;
      return;
    }
    const cp = ac.createDynamicsCompressor();
    cp.threshold.value = -14;
    cp.ratio.value = 5;
    cp.connect(ac.destination);
    master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(cp);
    sfxG = ac.createGain();
    sfxG.connect(master);
    musG = ac.createGain();
    musG.connect(master);
    G.setVolumes();
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    G.band.attach(ac, musG);
    let q = [
      'uiOk',
      'uiMove',
      'uiBack',
      'shoot',
      'hit',
      'die',
      'dash',
      'hurt',
      'eshoot',
      'eshoot2',
      'crit',
      'coin',
      'slash',
      'doorLock',
      'explode',
      'levelTitle',
    ];
    const warm = () => {
      const n = q.shift();
      if (n) {
        buf(n);
        setTimeout(warm, 40);
      }
    };
    setTimeout(warm, 200);
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) {
    addEventListener(ev, boot, { capture: true, passive: true });
  }
  G.audioBoot = boot;
  G.setVolumes = () => {
    if (!ac) return;
    const t = ac.currentTime;
    sfxG.gain.setTargetAtTime(G.settings.sfx * G.settings.sfx * 0.95, t, 0.02);
    musG.gain.setTargetAtTime(G.settings.music * G.settings.music * 0.62 * (G.paused ? 0.4 : 1), t, 0.08);
  };
  document.addEventListener('visibilitychange', () => {
    if (ac) {
      if (document.hidden) {
        ac.suspend().catch(() => {});
      } else {
        ac.resume().catch(() => {});
      }
    }
  });
  // ---------- the band (music.js) keeps the key, the chords and the beat; everything below sings along with it ----------
  const { comp, deg, mod, chordAt, sungAt } = G.band;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  /** one 4-bar phrase, as scale degrees. Every 4th note is a goal (a chord tone); the three before it are the pickup that walks into it. bars: motif · motif moved · answer · cadence */
  const FILL = {
    walk: (a, b) => [1, 2, 3].map(i => a + Math.round(((b - a) * i) / 4)),
    arp: (a, b) => [a + 2, a + 4, b > a ? b - 2 : b + 2],
    turn: (a, b) => [a + 1, a, b + (b > a ? -1 : 1)],
    reach: (a, b) => [a + 1, a + 2, b + 1],
    lean: (a, b) => [a, b + 1, b - 1],
    fall: (a, b) => [b + 3, b + 2, b + 1],
  };
  const tunes = {};
  function phrase(c, sub, ph, every) {
    const seed = (G.run ? G.run.seed : '') + ':tune:' + c.id + c.root + c.rev;
    const key = [seed, sub, ph, every].join('|');
    if (tunes[key]) return tunes[key];
    if (Object.keys(tunes).length > 60) {
      for (const k in tunes) delete tunes[k];
    }
    const R0 = G.rng(seed);
    const bar = (c.steps / 4) * sub;
    const N = bar * 4;
    const NG = Math.ceil(N / every) + 1;
    const form = mod(ph, 4);
    const mot = () => ({
      g: Array.from({ length: 4 }, () => R0.pick([0, 2, 4, 2, 5])),
      f: Array.from({ length: 4 }, () => R0.pick(Object.keys(FILL))),
      up: R0.pick([1, 2, -1]),
    });
    const A = mot();
    const B = mot();
    const M = form === 2 ? B : A;
    const V = G.rng(seed + ph);
    const tones = b => {
      const h = chordAt(c, ph * 4 + b);
      const L = [];
      for (let o = -2; o <= 2; o++) {
        for (const q of [0, 2, 4]) L.push(h + q + o * c.nb);
      }
      return { h, L: L.filter(d => d >= -3 && d <= 8) };
    };
    const near = (L, d, not) =>
      L.filter(x => x !== not).reduce((b, x) => (Math.abs(x - d) < Math.abs(b - d) ? x : b), 99);
    const goals = [];
    for (let k = 0; k < NG; k++) {
      const b = Math.min(3, Math.floor((k * every) / bar));
      const j = Math.floor(((k * every) % bar) / every);
      const T = tones(b);
      const last = k >= NG - 2;
      let want = M.g[j % 4] + [0, M.up, 3, 1][b];
      if (b === 2) want = 6 - want + 1;
      if (last) want = mod(T.h + (form % 2 ? 0 : 2), c.nb);
      goals.push(near(T.L, G.clamp(want, -2, 7), goals[k - 1]));
    }
    const d = [];
    const out = [];
    for (let k = 0; k < NG - 1; k++) {
      const b = Math.min(3, Math.floor((k * every) / bar));
      const j = k % Math.max(1, Math.round(bar / every));
      const nm =
        b === 3
          ? 'walk'
          : (form === 1 || form === 3) && b === 1 && V.chance(0.5)
            ? V.pick(Object.keys(FILL))
            : M.f[(b === 2 ? 2 : 0) + (j % 2)];
      const F = FILL[nm](goals[k], goals[k + 1]);
      d.push(goals[k]);
      for (let i = 0; i < every - 1; i++) {
        let q = F[(i + 3 - (every - 1)) % 3] ?? goals[k];
        const pv = d[d.length - 1];
        q = pv + G.clamp(q - pv, -4, 4);
        if (q === pv) q += goals[k + 1] >= q ? 1 : -1;
        d.push(G.clamp(q, -4, 9));
      }
    }
    for (let i = 0; i < N; i++) out.push({ d: d[i], ch: chordAt(c, ph * 4 + Math.floor(i / bar)) });
    return (tunes[key] = out);
  }
  const oct = c => (c.root < 46 ? 24 : 12);
  const fold = m => {
    while (m > 81) m -= 12;
    return m;
  };
  /** the note at a slot of the grid (sub slots per beat). every: 4 = every 4th note is the heavy one. returns {heavy, sfx(rich 0..2)} */
  G.tune = (sub, slot, every = 4) => {
    const c = comp();
    const N = c.steps * sub;
    const L = phrase(c, sub, Math.floor(slot / N), every);
    const n = L[mod(slot, N)];
    const heavy = mod(slot, N) % every === 0;
    const m = d => fold(deg(c, d) + oct(c));
    return {
      heavy,
      midi: m(n.d),
      sfx: rich =>
        heavy
          ? '~c,' +
            [m(n.d), m(n.ch) - 12, m(n.ch + 2) - 12, m(n.ch + 4) - 12, ...(rich > 1 ? [m(n.ch + 6) - 12] : [])].join()
          : (mod(slot, 2) ? '~g,' : '~m,') + [m(n.d), ...(rich > 0 ? [m(n.d - 2)] : [])].join(),
    };
  };
  /** a sound in the key of the moment. kind: 'a' arpeggio, 's' glide up, 'h' tiny echo, 'x' sour cluster, 'e' full cadence */
  G.inKey = (kind, i = 0) => {
    const c = comp();
    const h = chordAt(c, Math.floor(G.clock.get().beat / (c.steps / 4)));
    const m = d => fold(deg(c, d) + oct(c));
    return (
      '~' +
      kind +
      ',' +
      {
        a: [h - c.nb, h, h + 2, h + 4],
        s: [h, h + 1, h + 2, h + 4],
        h: [m(h + [4, 2, 7, 4, 2][i % 5]) - 0],
        x: [-c.nb, 1 - c.nb, 3 - c.nb],
        e: [3, 5, 4, 6, 0, 2, 4, c.nb],
      }[kind]
        .map(d => (kind === 'h' ? d : m(d)))
        .join()
    );
  };
  let songG = null;
  let songV = 0;
  let hopT = [];
  function songBus() {
    songG = ac.createGain();
    songG.gain.value = 0.8;
    songG.connect(sfxG);
    const wet = ac.createGain();
    const lp = ac.createBiquadFilter();
    wet.gain.value = 0.3;
    lp.type = 'lowpass';
    lp.frequency.value = 1500;
    for (const [d, f] of [
      [0.083, 0.42],
      [0.127, 0.4],
      [0.191, 0.36],
    ]) {
      const dl = ac.createDelay(0.5);
      const fb = ac.createGain();
      dl.delayTime.value = d;
      fb.gain.value = f;
      songG.connect(dl);
      dl.connect(fb);
      fb.connect(dl);
      dl.connect(lp);
    }
    lp.connect(wet);
    wet.connect(sfxG);
  }
  /** a mellow voice: triangle with a breath of glass an octave up, low-passed. never more than 14 at once */
  function note(m, t, v, len, bend) {
    if (songV >= 14) return;
    const f = hz(m);
    const o = ac.createOscillator();
    const o2 = ac.createOscillator();
    const g2 = ac.createGain();
    const lp = ac.createBiquadFilter();
    const g = ac.createGain();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o2.frequency.setValueAtTime(f * 2.003, t);
    if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + len);
    g2.gain.setValueAtTime(0.22, t);
    g2.gain.exponentialRampToValueAtTime(0.01, t + len * 0.4);
    lp.type = 'lowpass';
    lp.Q.value = 0.3;
    lp.frequency.setValueAtTime(Math.min(2600, f * 3.2), t);
    lp.frequency.exponentialRampToValueAtTime(Math.min(1300, f * 1.6), t + len * 0.6);
    v *= Math.min(1, Math.pow(440 / f, 0.35));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0006, t + len);
    o.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    lp.connect(g);
    g.connect(songG);
    o.start(t);
    o2.start(t);
    o.stop(t + len + 0.02);
    o2.stop(t + len + 0.02);
    songV++;
    o.onended = () => {
      songV--;
      g.disconnect();
    };
  }
  /** '~kind,midi,midi…' (safe to send over the network as an ordinary sfx name). G.songQuiet = true while playing someone else's */
  function sing(name, x, y) {
    if (!ac || ac.state !== 'running' || !(G.settings.sfx > 0)) return;
    if (!songG) songBus();
    const k = name[1];
    const M = name
      .slice(3)
      .split(',')
      .map(Number)
      .filter(m => m > 24 && m < 96)
      .slice(0, 8);
    let v = G.songQuiet ? 0.38 : 1;
    if (!M.length) return;
    if (x != null) {
      const D = Math.hypot(x - G.cam.x, y - G.cam.y);
      v *= G.clamp(1.25 - D / 400, 0, 1);
      if (v < 0.05) return;
    }
    const now = ac.currentTime;
    if (k === 'h') {
      hopT = hopT.filter(t => now - t < 0.16);
      if (hopT.length > 1) return;
      hopT.push(now);
    } else if (!G.songQuiet) sungAt();
    const t = now;
    if (k === 'c') {
      M.forEach((m, i) => note(m, t + i * 0.006, (i ? 0.075 : 0.15) * v, i ? 1.25 : 1));
    } else if (k === 'm' || k === 'g') {
      M.forEach((m, i) => note(m, t, (k === 'm' ? 0.15 : 0.11) * (i ? 0.5 : 1) * v, k === 'm' ? 0.62 : 0.46));
    } else if (k === 'h') {
      note(M[0], now, 0.045 * v, 0.4);
    } else if (k === 's') {
      M.forEach((m, i) => note(m, now + i * 0.05, 0.05 * v, 0.4));
    } else if (k === 'x') {
      M.forEach(m => note(m, now, 0.13 * v, 0.8, 0.94));
    } else if (k === 'e') {
      M.forEach((m, i) =>
        note(m, now + (i < 2 ? 0 : i < 4 ? 0.16 : 0.34 + (i - 4) * 0.05), 0.1 * v, i < 4 ? 0.4 : 1.8),
      );
    } else {
      M.forEach((m, i) => note(m, now + i * 0.075, 0.1 * v, 1.2));
    }
  }
  {
    const os = G.rpc.sfx;
    G.rpc.sfx = (n, x, y) => {
      const s = typeof n === 'string' && n[0] === '~';
      if (s) G.songQuiet = true;
      os(n, x, y);
      if (s) G.songQuiet = false;
    };
  } // songs sent as rpc always come from another machine
  /** offline check of a stretch of melody: returns {data, notes} */
  G.songRender = async (names, dt = 0.3) => {
    const sv = [ac, sfxG, songG, songV];
    const o = new OfflineAudioContext(1, SR * (names.length * dt + 1.5), SR);
    ac = o;
    sfxG = o.createGain();
    sfxG.connect(o.destination);
    songBus();
    names.forEach((n, i) => {
      songV = 0;
      const k = n[1];
      const M = n.slice(3).split(',').map(Number);
      M.forEach((m, j) =>
        note(m, 0.05 + i * dt, k === 'c' ? (j ? 0.075 : 0.15) : 0.13 * (j ? 0.5 : 1), k === 'c' ? 1.2 : 0.6),
      );
    });
    const b = await o.startRendering();
    [ac, sfxG, songG, songV] = sv;
    return b.getChannelData(0);
  };
  G.audioDbg = () => ({ state: ac && ac.state, voices, ...G.band.dbg() });
}

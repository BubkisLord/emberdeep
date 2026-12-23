// audio.js — save data + settings (loaded first of the UI files), synthesised SFX, generative chiptune music.
'use strict';
// ---------- persistent save ----------
{
const KEY = 'emberdeep.save', DEF = { embers: 0, hearth: {}, codex: { relics: {}, enemies: {} }, stats: { runs: 0, wins: 0, best: 0, kills: 0 }, name: '', cls: '', diff: 1, seen: {}, settings: {} };
const SET = { music: .6, sfx: .8, shake: 1, hitbox: true, zoom: 1, swap: false, autoaim: true, autofire: false, touchSize: 1, minimap: true, talk: 'full' };
let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
G.save = { ...DEF, ...s, codex: { ...DEF.codex, ...s.codex }, stats: { ...DEF.stats, ...s.stats }, seen: { ...s.seen }, hearth: { ...s.hearth } };
G.settings = G.save.settings = { ...SET, ...s.settings }; G.settingsDefault = SET;
let tm = 0; G.persist = () => { clearTimeout(tm); tm = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch (e) { } }, 250); };
}
{
const SR = 22050; let ac = null, master, sfxG, musG, echo, echoIn, noiseBuf; const cache = {}, last = {}, cl = G.clamp;
// ---------- sfx synthesis (rendered once to buffers, then just played) ----------
// layer: w wave, f [freqs, evenly spaced glide], d dur, v vol, t start, a attack, p decay power, du duty, vib [hz,depth], arp [ratios over time], lp [from,to] lowpass, hp highpass, dr drive
const osc = { sq: (ph, du) => (ph % 1 < du ? 1 : -1), tri: ph => 4 * Math.abs(ph % 1 - .5) - 1, saw: ph => 2 * (ph % 1) - 1, sin: ph => Math.sin(ph * 6.2832) };
function synth(layers) {
  let D = 0; for (const l of layers) D = Math.max(D, (l.t || 0) + l.d); const N = Math.ceil(D * SR) + 64, out = new Float32Array(N);
  for (const l of layers) {
    const { w = 'sq', f = [440], d, v = .5, t = 0, a = .002, p = 1.5, du = .5, vib, arp, lp, hp, dr } = l, n = Math.floor(d * SR), s0 = Math.floor(t * SR); let ph = 0, nz = 0, held = 0, y = 0, hy = 0, hx = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n, q = k * (f.length - 1), j = Math.min(f.length - 2, q | 0); let fr = f.length > 1 ? f[j] * Math.pow(f[j + 1] / f[j], q - j) : f[0]; if (arp) fr *= arp[Math.min(arp.length - 1, k * arp.length | 0)]; if (vib) fr *= 1 + Math.sin(i / SR * vib[0] * 6.2832) * vib[1];
      let s; if (w === 'noise') { nz += fr / SR * 2; if (nz >= 1) { nz %= 1; held = Math.random() * 2 - 1; } s = held; } else { ph += fr / SR; s = osc[w](ph, du); }
      if (lp) { const c = lp[0] * Math.pow((lp[1] || lp[0]) / lp[0], k), al = 1 - Math.exp(-6.2832 * c / SR); y += (s - y) * al; s = y; } if (hp) { const al = Math.exp(-6.2832 * hp / SR); hy = al * (hy + s - hx); hx = s; s = hy; }
      if (dr) s = Math.tanh(s * dr); out[s0 + i] += s * v * Math.min(1, i / SR / a) * Math.pow(1 - k, p);
    }
  }
  for (let i = 0; i < N; i++) out[i] = Math.round(cl(out[i], -1, 1) * 96) / 96;   // gentle bit-crush
  return out;
}
const L = (w, f, d, v, o) => ({ w, f, d, v, ...o }), nz = (f, d, v, o) => L('noise', f, d, v, o), bellL = (f, d, v, t = 0) => [L('sin', [f], d, v, { t, p: 2 }), L('sin', [f * 2.76], d * .6, v * .4, { t, p: 3 }), L('tri', [f * 2], d * .4, v * .3, { t, p: 3 })];
const seq = (w, fs, st, d, v, o = {}) => fs.map((f, i) => L(w, [f], d, v, { t: i * st, ...o }));
// name: [volume, throttle seconds, pitch jitter, () => layers]
const X = {
  shoot: [.32, .05, .07, () => [L('sq', [920, 380], .08, .5, { du: .25 }), nz([6000], .025, .3)]],
  eshoot: [.3, .05, .06, () => [L('tri', [520, 230], .13, .8), L('sq', [260, 120], .1, .2, { du: .3 })]],
  eshoot2: [.3, .05, .06, () => [L('sq', [340, 620, 280], .14, .4, { du: .2 }), L('tri', [170, 90], .12, .5)]],
  eshootBig: [.5, .08, .05, () => [L('saw', [220, 60], .32, .5, { lp: [1800, 300] }), L('sq', [110, 40], .3, .4), nz([2500, 500], .16, .4)]],
  hit: [.34, .035, .12, () => [nz([5200, 1500], .055, .6), L('sq', [330, 140], .06, .45, { du: .4 })]],
  crit: [.42, .05, .06, () => [nz([7000, 1800], .08, .6), L('sq', [660, 1320, 440], .13, .45, { du: .25 }), L('sq', [220, 90], .1, .4)]],
  clink: [.32, .06, .06, () => [L('sin', [2450], .13, .5, { p: 3 }), L('sin', [3710], .08, .35, { p: 3 }), L('sq', [1240], .02, .3)]],
  die: [.42, .04, .12, () => [L('sq', [420, 70], .2, .45, { du: .35, arp: [1, .8, 1.1, .6, .9, .5] }), nz([3600, 500], .2, .5)]],
  bossDie: [.85, .5, 0, () => [L('saw', [180, 28], 1.5, .5, { lp: [1500, 120], vib: [9, .08] }), nz([4000, 200], 1.6, .6, { p: 1.2 }), L('sin', [90, 25], 1.4, .8), ...[0, .16, .34, .52, .75].map(t => nz([2200, 260], .28, .5, { t })), ...seq('sq', [523, 659, 784, 1047], .12, .35, .2, { t: undefined, du: .25 }).map((l, i) => ({ ...l, t: 1 + i * .1 }))]],
  hurt: [.62, .1, .03, () => [L('sq', [310, 90], .24, .5, { du: .5, dr: 2 }), nz([2600, 400], .16, .5), L('tri', [150, 50], .22, .6)]],
  down: [.7, .3, 0, () => [...seq('sq', [440, 349, 294, 196], .15, .26, .32, { du: .25 }), L('tri', [120, 40], .9, .6)]],
  revive: [.6, .3, 0, () => [...seq('sq', [262, 330, 392, 523, 659, 784], .06, .3, .25, { du: .25 }), ...bellL(1047, .8, .3, .36)]],
  dash: [.36, .08, .06, () => [nz([1400, 7000, 2200], .17, .5, { a: .03, hp: 500 }), L('sin', [280, 620], .12, .25)]],
  fall: [.5, .2, 0, () => [L('tri', [780, 90], .5, .6, { vib: [14, .04] }), nz([900, 200], .14, .5, { t: .46 })]],
  slash: [.4, .06, .09, () => [nz([2600, 9000, 3200], .12, .55, { a: .02, hp: 1200 }), L('saw', [900, 260], .08, .16)]],
  heavySlash: [.52, .08, .06, () => [nz([900, 5200, 1100], .22, .65, { a: .04, hp: 250 }), L('saw', [300, 70], .2, .4, { lp: [1400, 300] }), L('sin', [110, 45], .2, .5)]],
  arrow: [.34, .06, .08, () => [L('tri', [1500, 520], .08, .5), nz([8000, 3000], .1, .3, { hp: 2000 })]],
  fire: [.32, .07, .1, () => [nz([1600, 3600, 900], .24, .55, { a: .03, lp: [3000, 700] }), L('saw', [160, 90], .16, .15)]],
  fireball: [.45, .07, .07, () => [nz([900, 4200, 700], .32, .6, { a: .02, lp: [3600, 500] }), L('sin', [340, 90], .26, .5)]],
  explode: [.7, .06, .08, () => [nz([3800, 260], .55, .8, { p: 2, dr: 1.8, lp: [5000, 400] }), L('sin', [150, 32], .42, .8), L('sq', [90, 30], .2, .25)]],
  ice: [.36, .06, .06, () => [L('tri', [1900, 2600, 1500], .16, .4), L('sin', [3100, 2300], .22, .3, { p: 2.5 }), nz([9000], .08, .2, { hp: 4000 })]],
  shatter: [.48, .08, .07, () => [nz([9000, 3500], .22, .5, { hp: 2200, p: 2.2 }), ...[2100, 2800, 3500, 1700].map((f, i) => L('sin', [f, f * .92], .2, .25, { t: i * .025, p: 3 }))]],
  zap: [.4, .06, .08, () => [L('sq', [1700, 240], .15, .45, { du: .12, vib: [70, .35] }), nz([7000, 2500], .1, .4, { hp: 1500 })]],
  laser: [.5, .15, .03, () => [L('saw', [240, 170], .6, .4, { vib: [38, .06], lp: [3200, 900] }), L('sq', [960, 640], .5, .16, { du: .2, vib: [26, .04] }), nz([6000, 2000], .3, .25)]],
  laserCharge: [.38, .2, .02, () => [L('sq', [110, 880], .75, .3, { du: .25, a: .5, p: .4, vib: [18, .03] }), L('sin', [220, 1760], .75, .35, { a: .5, p: .4 })]],
  summon: [.45, .15, .04, () => [L('saw', [70, 210], .5, .35, { a: .15, lp: [500, 1800], vib: [7, .05] }), ...seq('tri', [196, 233, 294, 370], .08, .25, .3)]],
  teleport: [.42, .1, .04, () => [L('sin', [300, 2200, 500], .26, .5, { vib: [30, .08] }), nz([2000, 9000], .2, .25, { a: .08, hp: 1500 })]],
  poison: [.36, .1, .08, () => [L('sin', [180, 420, 150, 360, 120], .34, .6, { vib: [22, .12] }), nz([900, 500], .24, .3)]],
  chime: [.42, .06, 0, () => [...bellL(1175, .8, .45), ...bellL(1760, .7, .3, .07)]], heal: [.45, .15, 0, () => seq('tri', [523, 659, 784, 1047], .065, .3, .5)],
  shield: [.42, .12, .03, () => [L('sin', [420, 840], .3, .5, { a: .03 }), L('tri', [630, 1260], .26, .3, { a: .03 }), L('sin', [2520], .3, .15, { p: 3 })]], buff: [.42, .15, 0, () => seq('sq', [392, 494, 587, 784], .05, .16, .3, { du: .25 })],
  coin: [.34, .04, .03, () => [L('sq', [988], .05, .4, { du: .25, p: .5 }), L('sq', [1319], .2, .4, { du: .25, t: .05 })]], key: [.45, .1, 0, () => [...seq('sq', [1047, 1319, 1568], .07, .14, .3, { du: .2 }), ...bellL(2093, .5, .25, .2)]],
  heart: [.5, .1, 0, () => [...seq('tri', [440, 554, 659, 880], .07, .22, .55), L('sin', [110, 60], .16, .5)]],
  relic: [.6, .3, 0, () => [...seq('sq', [392, 523, 659, 784, 1047], .085, .34, .22, { du: .25 }), ...seq('tri', [196, 262, 330, 392, 523], .085, .4, .4), ...bellL(1568, 1.1, .3, .42)]],
  chest: [.55, .2, .02, () => [nz([700, 300], .1, .6), L('sq', [140, 210], .16, .3, { t: .06, du: .3, vib: [40, .1] }), ...seq('sq', [523, 659, 784], .07, .22, .22, { du: .25 }).map((l, i) => ({ ...l, t: .22 + i * .07 }))]],
  door: [.5, .15, .03, () => [nz([500, 1100, 300], .34, .6, { a: .04, lp: [1400, 500] }), L('sq', [70, 95, 55], .32, .3, { vib: [28, .12] }), nz([1500, 300], .08, .6, { t: .3 })]],
  doorLock: [.62, .2, 0, () => [L('sq', [130, 55], .16, .5), nz([2600, 400], .12, .6), L('sin', [1150], .2, .25, { p: 3, t: .02 }), nz([1800, 300], .14, .5, { t: .13 }), L('sq', [98, 44], .22, .5, { t: .13 })]],
  unlock: [.55, .15, 0, () => [L('sq', [1300], .02, .4), L('sq', [900], .03, .4, { t: .07 }), nz([2000, 700], .07, .5, { t: .12 }), ...seq('tri', [523, 784], .08, .24, .45).map((l, i) => ({ ...l, t: .17 + i * .09 }))]],
  crumble: [.62, .2, .05, () => [nz([1500, 260], .75, .75, { p: 1.2, lp: [2400, 400] }), ...[0, .09, .2, .33].map(t => nz([900, 300], .12, .5, { t })), L('sin', [80, 34], .6, .6)]],
  secret: [.62, .4, 0, () => [...seq('sq', [784, 740, 622, 440, 415, 659, 831, 1047].map(f => f * 1.0595), .095, .2, .24, { du: .25 }), ...seq('tri', [392, 370, 311, 220, 208, 330, 415, 523], .095, .2, .3)]],
  push: [.42, .15, .06, () => [nz([420, 620, 340], .3, .7, { a: .04, p: .8, lp: [900, 600] }), L('saw', [60, 74, 56], .28, .25, { a: .03 })]], click: [.38, .04, .03, () => [L('sq', [1500, 800], .03, .5), nz([5000], .02, .3)]],
  plate: [.48, .08, .02, () => [nz([900, 300], .07, .6), L('sq', [240, 180], .09, .4), L('tri', [480], .16, .35, { t: .05 })]],
  solve: [.62, .3, 0, () => [...seq('sq', [523, 659, 784, 1047, 784, 1047, 1319], .08, .26, .24, { du: .25 }), ...seq('tri', [262, 330, 392, 523, 392, 523, 659], .08, .3, .36), ...bellL(2093, 1, .22, .55)]],
  wrong: [.48, .2, 0, () => [L('sq', [185, 175], .16, .45, { du: .4 }), L('sq', [139, 123], .3, .45, { du: .4, t: .15 })]], reset: [.42, .2, 0, () => [L('tri', [880, 220], .26, .5), nz([3000, 900], .2, .25), L('sq', [330], .08, .25, { t: .24, du: .25 })]],
  portal: [.6, .3, 0, () => [L('sin', [110, 440, 220, 660], 1.1, .5, { a: .2, vib: [6, .06] }), L('saw', [55, 165], 1.1, .25, { a: .3, lp: [300, 2400] }), ...seq('tri', [523, 622, 784, 932, 1047], .13, .4, .22)]],
  bossRoar: [.9, .6, .03, () => [L('saw', [130, 210, 70], 1.15, .65, { a: .06, dr: 3, vib: [23, .13], lp: [2200, 500] }), nz([1700, 2600, 500], 1.1, .55, { a: .08, p: 1 }), L('sin', [64, 40], 1.1, .6)]],
  stomp: [.68, .08, .05, () => [L('sin', [130, 34], .28, .95), nz([1100, 200], .16, .6)]], gear: [.36, .12, .05, () => [0, .06, .12, .18].map(t => L('sq', [380, 240], .035, .4, { t, du: .2 })).concat(nz([2600, 1400], .22, .2))],
  steam: [.36, .15, .05, () => [nz([9000, 5000], .5, .5, { a: .04, hp: 2600, p: 1.2 })]], splash: [.42, .1, .08, () => [nz([1400, 4200, 900], .3, .55, { lp: [4200, 800] }), L('sin', [420, 900], .09, .3, { t: .07 }), L('sin', [600, 1200], .07, .22, { t: .15 })]],
  page: [.36, .1, .08, () => [nz([3200, 7200, 2600], .16, .45, { a: .05, hp: 1500 }), nz([5000], .05, .3, { t: .13 })]], whisper: [.34, .3, .06, () => [nz([5200, 3600, 6200], .7, .4, { a: .25, hp: 2400, vib: [7, .3] }), L('sin', [233, 220], .6, .15, { a: .2, vib: [5, .03] })]],
  bell: [.6, .15, 0, () => [...bellL(392, 1.8, .55), L('sin', [196], 1.9, .4, { p: 1.4 }), L('sin', [466], 1.2, .15, { p: 2 })]], wind: [.32, .4, .05, () => [nz([700, 1500, 500, 1100, 400], 1.3, .6, { a: .4, lp: [900, 700] })]],
  uiMove: [.22, .03, 0, () => [L('sq', [520, 580], .035, .4, { du: .25 })]], uiOk: [.36, .05, 0, () => [L('sq', [523], .05, .35, { du: .25 }), L('sq', [784], .13, .35, { du: .25, t: .05 })]], uiBack: [.32, .05, 0, () => [L('sq', [494], .05, .35, { du: .25 }), L('sq', [330], .12, .35, { du: .25, t: .05 })]],
  buy: [.48, .1, 0, () => [...seq('sq', [988, 1319, 988, 1568], .055, .1, .3, { du: .2 }), nz([6000], .05, .2)]], deny: [.42, .12, 0, () => [L('sq', [165], .09, .45, { du: .35 }), L('sq', [139], .18, .45, { du: .35, t: .11 })]],
  levelTitle: [.7, .5, 0, () => [L('sin', [73, 55], 1.9, .8), nz([700, 180], .8, .4), ...bellL(294, 1.9, .4, .06), ...bellL(440, 1.7, .25, .3), ...bellL(587, 1.6, .25, .55)]],
  perfect: [.5, .08, .02, () => [L('sin', [2637], .42, .5, { p: 2.6 }), L('sin', [3951], .3, .32, { p: 3, t: .015 }), L('tri', [5274, 5400], .12, .2, { p: 3 }), nz([9000], .03, .25, { hp: 5000 })]], graze: [.13, .05, .1, () => [nz([7800, 5200], .03, .5, { hp: 3000 }), L('sin', [3300], .025, .3)]],
  slam: [.5, .02, .05, () => [L('sin', [150, 46], .13, .9), nz([1900, 300], .07, .7), L('sq', [92, 60], .06, .3)]], stamp: [.46, .04, .02, () => [nz([2600, 500], .045, .7), L('sq', [260, 180], .07, .4, { du: .3 }), L('tri', [520, 500], .1, .35, { t: .015 })]], tick: [.2, .015, .02, () => [L('sq', [1180], .022, .5, { du: .25 }), L('sin', [2360], .03, .3)]],
  killblow: [.85, .3, 0, () => [nz([3200, 160], .5, .8, { p: 1.6, dr: 2, lp: [5000, 300] }), L('sin', [120, 26], .9, .95), L('saw', [220, 40], .4, .4, { lp: [1400, 200] }), L('sin', [1760, 1700], .7, .1, { p: 1.2, t: .1 })]], bloom: [.55, .3, 0, () => [L('sin', [196, 392], 1.1, .4, { a: .2 }), ...seq('tri', [392, 494, 587, 784, 988, 1175], .07, .5, .22), nz([1200, 6000], .7, .15, { a: .3, hp: 800 })]],
  beat: [.42, .3, 0, () => [L('sin', [74, 44], .12, .95), L('sin', [68, 40], .13, .7, { t: .17 })]], ready: [.24, .06, .02, () => [L('sq', [880], .03, .3, { du: .2 }), L('sin', [1760], .12, .4, { t: .025, p: 2.4 })]], ultReady: [.46, .2, 0, () => [...seq('sq', [587, 784, 1175], .05, .16, .26, { du: .25 }), ...bellL(1568, .7, .35, .14)]], crack: [.44, .1, .06, () => [nz([6200, 1600], .09, .7, { hp: 900 }), L('sq', [1400, 300], .05, .35, { du: .2 }), nz([4000, 1200], .06, .5, { t: .07, hp: 900 })]],
  sweep: [.3, .3, 0, () => [nz([700, 5200, 1600], .42, .5, { a: .12, hp: 500 }), ...seq('tri', [523, 784], .1, .3, .3)]], stagger: [.6, .2, 0, () => [L('sin', [200, 50], .25, .8), ...seq('sq', [784, 988, 1319], .05, .22, .25, { du: .25 }), nz([3000, 500], .15, .5)]], ribbon: [.26, .08, .06, () => [nz([1800, 6400, 2400], .09, .6, { a: .015, hp: 900 })]], crumbs: [.3, .1, .05, () => [nz([1600, 500], .2, .6, { p: 1.3 })]],
  speech: [.26, .035, .05, () => [L('sq', [430, 400], .045, .4, { du: .3, p: .8 }), L('tri', [430, 400], .05, .5)]],
  ember: [.45, .05, 0, () => [L('tri', [392, 988], .2, .5), ...bellL(1319, .5, .25, .1)]],
};
[262, 294, 330, 392, 440, 523, 587, 659].forEach((f, i) => X['note' + (i + 1)] = [.55, .05, 0, () => [...bellL(f * 1.5, .9, .5), L('tri', [f * 1.5], .5, .3)]]);
const alias = { move: 'uiMove', ok: 'uiOk', back: 'uiBack' };
function buf(n) { if (cache[n]) return cache[n]; const d = synth(X[n][3]()), b = ac.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return cache[n] = b; }
G.sfxNames = Object.keys(X); G.audioTest = { synth, X };
let voices = 0;
G.sfx = (name, x, y, rate) => {
  name = alias[name] || name; const d = X[name]; if (!d || !ac || ac.state !== 'running' || !(G.settings.sfx > 0)) return; const t = ac.currentTime; if (last[name] && t - last[name] < d[1]) return; if (voices > 26 && d[0] < .5) return;
  let v = d[0], pan = 0; if (x != null && y != null && G.state !== 'menu') { const dx = x - G.cam.x, dy = y - G.cam.y, D = Math.hypot(dx, dy), R = Math.max(G.view.w, G.view.h) * .5; v *= D < R ? 1 - .35 * D / R : Math.max(0, .65 * (1 - (D - R) / 220)); pan = cl(dx / 260, -.75, .75); if (v < .02) return; }
  last[name] = t; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf(name); s.playbackRate.value = (rate || 1) * (1 + (Math.random() * 2 - 1) * d[2]); g.gain.value = v; s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(sfxG); } else g.connect(sfxG); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start();
};
// ---------- context ----------
function boot() {
  if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => { }); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ac = new AC({ latencyHint: 'interactive' }); } catch (e) { ac = null; return; }
  const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(ac.destination); master = ac.createGain(); master.gain.value = .9; master.connect(cp); sfxG = ac.createGain(); sfxG.connect(master); musG = ac.createGain(); musG.connect(master);
  echoIn = ac.createGain(); echo = ac.createDelay(1.5); const fb = ac.createGain(), lp = ac.createBiquadFilter(); fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 2200; echoIn.connect(echo); echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(musG);
  noiseBuf = ac.createBuffer(1, SR, SR); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < SR; i++) nd[i] = Math.random() * 2 - 1;
  G.setVolumes(); if (ac.state === 'suspended') ac.resume().catch(() => { }); setInterval(sched, 60); if (want) play(want);
  let q = ['uiOk', 'uiMove', 'uiBack', 'shoot', 'hit', 'die', 'dash', 'hurt', 'eshoot', 'eshoot2', 'crit', 'coin', 'slash', 'doorLock', 'explode', 'levelTitle']; const warm = () => { const n = q.shift(); if (n) { buf(n); setTimeout(warm, 40); } }; setTimeout(warm, 200);
}
for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) addEventListener(ev, boot, { capture: true, passive: true }); G.audioBoot = boot;
G.setVolumes = () => { if (!ac) return; const t = ac.currentTime; sfxG.gain.setTargetAtTime(G.settings.sfx * G.settings.sfx * .95, t, .02); musG.gain.setTargetAtTime(G.settings.music * G.settings.music * .62 * (G.paused ? .4 : 1), t, .08); };
document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); } });
// ---------- music ----------
const SC = { minor: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], lydian: [0, 2, 4, 6, 7, 9, 11], major: [0, 2, 4, 5, 7, 9, 11], wholetone: [0, 2, 4, 6, 8, 10], pentatonic: [0, 3, 5, 7, 10], locrian: [0, 1, 3, 5, 6, 8, 10] };
// lead/arp/pad: [wave, volume, octave, length in steps]; bass: [wave, vol, pattern]; drums: kit; arp style; steps per bar; swing; echo send
const P = {
  bonecrypt: { lead: ['p25', .11, 1, 3], arp: ['pluck', .1, 1, 'sparse'], bass: ['tri', .3, 'x.....x...x.....'], pad: ['sin', .06], kit: 'bones', echo: .4, sw: .12, d: 'minor' },
  sewers: { lead: ['sin', .15, 1, 4], arp: ['drop', .13, 2, 'drip'], bass: ['sin', .4, 'x.......x..x....'], pad: ['tri', .05], kit: 'drip', echo: .6, sw: 0, d: 'dorian' },
  rootruin: { lead: ['tri', .2, 1, 3], arp: ['pluck', .1, 1, 'roll'], bass: ['tri', .3, 'x..x..x...x.x...'], pad: ['sin', .06], kit: 'tribal', echo: .25, sw: .18, d: 'dorian' },
  foundry: { lead: ['p50', .085, 0, 2], arp: ['p12', .055, 1, 'machine'], bass: ['saw', .15, 'x.xxx.x.x.xxx.xx'], pad: ['saw', .018], kit: 'mech', echo: .12, sw: 0, d: 'minor' },
  fungal: { lead: ['wob', .16, 1, 3], arp: ['drop', .11, 1, 'bubble'], bass: ['sin', .4, 'x..x....x.x.....'], pad: ['tri', .05], kit: 'soft', echo: .45, sw: .3, d: 'lydian' },
  library: { steps: 12, lead: ['box', .16, 2, 3], arp: ['box', .08, 1, 'waltz'], bass: ['tri', .26, 'x...........'], pad: ['sin', .07], kit: 'brush', echo: .35, sw: 0, d: 'harmonic' },
  frost: { lead: ['box', .13, 2, 5], arp: ['tri', .08, 2, 'fall'], bass: ['sin', .36, 'x...............'], pad: ['tri', .075], kit: 'ice', echo: .65, sw: 0, d: 'minor' },
  forge: { lead: ['saw', .075, 0, 2], arp: ['p25', .05, 1, 'up'], bass: ['saw', .16, 'x.x.x.xxx.x.x.xx'], pad: ['saw', .02], kit: 'taiko', echo: .15, sw: .06, d: 'phrygian' },
  sands: { lead: ['reed', .1, 1, 3], arp: ['pluck', .11, 0, 'gallop'], bass: ['tri', .28, 'x.....x.x.......'], pad: ['p12', .018], kit: 'darbuka', echo: .3, sw: .08, d: 'phrygian' },
  void: { lead: ['sin', .14, 2, 6], arp: ['wob', .07, 1, 'orbit'], bass: ['sin', .4, 'x.........x.....'], pad: ['saw', .026], kit: 'glitch', echo: .7, sw: 0, d: 'wholetone' },
  crimson: { lead: ['organ', .1, 1, 4], arp: ['organ', .045, 0, 'chant'], bass: ['organ', .17, 'x...x...x...x.x.'], pad: ['organ', .034], kit: 'march', echo: .5, sw: 0, d: 'harmonic' },
  crystal: { lead: ['p25', .085, 1, 2], arp: ['box', .1, 2, 'cascade'], bass: ['tri', .28, 'x..x..x.x..x..x.'], pad: ['sin', .07], kit: 'break', echo: .45, sw: .04, d: 'lydian' },
  menu: { lead: ['tri', .17, 1, 5], arp: ['pluck', .11, 1, 'ember'], bass: ['sin', .38, 'x.........x.....'], pad: ['tri', .07], kit: 'heart', echo: .55, sw: 0, d: 'minor', root: 45, scale: 'minor', bpm: 74, full: 1 },
  victory: { lead: ['p25', .1, 1, 3], arp: ['box', .1, 1, 'up'], bass: ['tri', .3, 'x...x...x...x...'], pad: ['sin', .08], kit: 'march', echo: .4, sw: 0, d: 'major', root: 48, scale: 'major', bpm: 104, full: 1 },
  gameover: { lead: ['box', .15, 1, 5], arp: ['sin', .07, 1, 'sparse'], bass: ['sin', .36, 'x...............'], pad: ['tri', .08], kit: 'none', echo: .6, sw: 0, d: 'minor', root: 45, scale: 'harmonic', bpm: 62, full: 1 },
};
const MOOD = { crypt: 'bonecrypt', drip: 'sewers', mech: 'foundry', cosmic: 'void', forest: 'rootruin', nature: 'rootruin', waltz: 'library', ice: 'frost', fire: 'forge', desert: 'sands', holy: 'crimson', cathedral: 'crimson', dream: 'crystal', fungus: 'fungal' };
// drum patterns: k kick, s snare, h hat, t tom, c clank/rim. Capital letters = explore-layer (always heard)
const KIT = {
  bones: { k: 'x.......x.x.....', s: '....x.......x..x', h: '..x...x...x...x.', C: '......x.......x.' }, drip: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.xxx.x.x.x.', C: '...x.........x..' }, tribal: { k: 'x..x..x.x..x..x.', t: '..x..x....x..x.x', s: '....x.......x...', T: 'x.....x...x.....' },
  mech: { k: 'x...x...x...x...', s: '....x.......x...', c: '..xx..x...xx..x.', h: 'xxxxxxxxxxxxxxxx', C: 'x...x...x...x.x.' }, soft: { k: 'x.....x..x......', s: '....x.......x...', h: '..x..x..x..x..x.', T: '......x.....x...' }, brush: { k: 'x.....x.....', s: '....x...x.x.', h: 'x.xxx.x.xxx.', H: '....x...x...' },
  ice: { k: 'x.......x.......', s: '........x.....x.', h: 'x..x..x..x..x.x.', C: '....x.........x.' }, taiko: { k: 'x..x..x.x..x..xx', t: 'x.xx.xx.x.xx.xxx', s: '....x..x....x...', T: 'x.......x..x....' }, darbuka: { k: 'x.....x.x.......', t: '...x.x....x.xx.x', c: '..x.....x..x..x.', T: 'x..x....x.......' },
  glitch: { k: 'x..x......x..x..', s: '....x..x.....x..', c: 'x.x...xx..x...xx', C: '.......x..x.....' }, march: { k: 'x.......x.......', s: 'x..xx.x.x..xx.xx', h: '....x.......x...', T: 'x.......x.......' }, break: { k: 'x.x.......xx....', s: '....x..x.x..x..x', h: 'x.x.x.x.x.x.x.x.', H: '..x...x...x...x.' },
  heart: { K: 'x..x............' }, none: {}, boss: { k: 'x.x...x.x.x..xx.', s: '....x.......x.xx', h: 'x.xxx.xxx.xxx.xx', t: '......x......x.x' },
};
const ARP = { sparse: '0...2.....1...3.', drip: '..0.....3..1....', roll: '0.2.1.2.0.3.1.2.', machine: '0010200100102030', bubble: '0..12..3..21..0.', waltz: '0.1.2.0.2.1.', fall: '3.2.1.0.3.2.1.0.', up: '0123012301230123', gallop: '0.011.022.011.02', orbit: '0..1..2..3..2..1', chant: '0.......1.......', cascade: '3210321043213210', ember: '0..1..2...3..2..', boss: '0120313201203132' };
const PROG = { minor: [[0, 5, 2, 6], [0, 3, 5, 4], [0, 6, 5, 4]], dorian: [[0, 3, 0, 6], [0, 2, 3, 6]], phrygian: [[0, 1, 0, 6], [0, 1, 2, 1]], harmonic: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 4, 5, 4]], lydian: [[0, 1, 0, 4], [0, 1, 5, 4]], major: [[0, 4, 5, 3], [0, 3, 1, 4]], wholetone: [[0, 2, 1, 3], [0, 1, 3, 2]] };
let cur = null, want = null, theme = null, inten = 0, waves = {};
function wave(n) { if (waves[n]) return waves[n]; const N = 24, re = new Float32Array(N), im = new Float32Array(N), du = { p12: .125, p25: .25, p50: .5, reed: .18 }[n]; if (n === 'organ') [1, .7, .45, .3, 0, .22, 0, .18].forEach((v, i) => im[i + 1] = v * .6); else if (n === 'box') { im[1] = 1; im[3] = .28; im[4] = .22; im[9] = .08; } else for (let k = 1; k < N; k++) { im[k] = 2 / (k * Math.PI) * Math.sin(Math.PI * k * du) * .9; } return waves[n] = ac.createPeriodicWave(re, im, { disableNormalization: true }); }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(out, w, m, t, len, v, send) {
  const o = ac.createOscillator(), g = ac.createGain(); if (['sin', 'tri', 'saw'].includes(w)) o.type = { sin: 'sine', tri: 'triangle', saw: 'sawtooth' }[w]; else if (w === 'pluck') o.type = 'triangle'; else if (w === 'drop' || w === 'wob') o.type = 'sine'; else o.setPeriodicWave(wave(w)); const f = hz(m); o.frequency.setValueAtTime(f, t);
  if (w === 'drop') { o.frequency.setValueAtTime(f * .7, t); o.frequency.exponentialRampToValueAtTime(f * 1.02, t + .06); len = Math.min(len, .22); } if (w === 'wob') { o.frequency.setValueCurveAtTime(Float32Array.from({ length: 16 }, (_, i) => f * (1 + Math.sin(i * 1.3) * .014)), t, len); } if (w === 'reed') { o.frequency.setValueAtTime(f * .955, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); }
  const pl = w === 'pluck' || w === 'box' || w === 'drop', at = pl ? .003 : .012; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); if (pl) g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(.18, len)); else { g.gain.setValueAtTime(v, t + at); g.gain.linearRampToValueAtTime(v * .55, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); }
  o.connect(g); g.connect(out); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(cur.send); } o.start(t); o.stop(t + Math.max(.2, len) + .03);
}
function drum(out, k, t, v, mech) {
  const g = ac.createGain(); g.connect(out); const env = (a, d) => { g.gain.setValueAtTime(a * v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); };
  if (k === 'k' || k === 't') { const o = ac.createOscillator(), a = k === 'k' ? 130 : 190, b = k === 'k' ? 42 : 85, d = k === 'k' ? .17 : .22; o.type = k === 'k' ? 'sine' : 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d * .7); env(k === 'k' ? .62 : .34, d); o.connect(g); o.start(t); o.stop(t + d + .02); return; }
  if (k === 'c') { const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(mech ? 1480 : 920, t); o.frequency.exponentialRampToValueAtTime(mech ? 1120 : 640, t + .04); env(.11, mech ? .09 : .045); o.connect(g); o.start(t); o.stop(t + .12); return; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = k === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = k === 'h' ? 7000 : 1900; f.Q.value = .6; env(k === 'h' ? .1 : .42, k === 'h' ? .035 : .13); s.connect(f); f.connect(g); s.start(t, Math.random() * .7); s.stop(t + .16);
}
function compose(name) {
  const boss = name === 'boss', bt = boss && theme, src = boss ? bt || 'bonecrypt' : name, T = G.themes[src], mu = T && T.music || {}; let id = P[src] ? src : MOOD[mu.mood] || Object.keys(P)[G.hash(src) % 12]; const base = P[id], sc = base.scale || mu.scale || base.d, S = SC[sc] || SC.minor;
  const p = boss ? { ...base, steps: 16, lead: [['sin', 'tri', 'box', 'wob'].includes(base.lead[0]) ? 'p25' : base.lead[0], .1, 1, 2], arp: ['p12', .05, 1, 'boss'], bass: ['saw', .17, 'xxx.xxx.xxx.xxxx'], pad: ['saw', .024], kit: 'boss', echo: .2, sw: 0, full: 1 } : base;
  const R = G.rng('mus:' + src + (boss ? 'b' : '')); let bpm = p.bpm || mu.bpm || 100; if (bpm < 50) bpm *= 2; if (boss) bpm = G.clamp(bpm * 1.3, 136, 168); let root = p.root || mu.root || 45; while (root > 52) root -= 12; while (root < 40) root += 12;
  const steps = p.steps || 16, pr = PROG[sc] || PROG.minor, A = R.pick(pr), B = R.pick(pr.filter(q => q !== A).concat(pr.length < 2 ? [A] : [])) || A, nb = S.length;
  // melody: 2-bar motifs over a chord-tone skeleton, arranged a a' b a''
  const motif = () => { const ev = []; let s = R.pick([0, 0, 2]), d = R.pick([0, 2, 4]); while (s < steps * 2 - 1) { const strong = s % 4 === 0; ev.push([s, d]); s += R.pick(boss ? [1, 2, 2, 3] : p.lead[3] > 3 ? [4, 6, 6, 8] : [2, 3, 3, 4, 6]); d += strong ? R.pick([-2, -1, 1, 2]) : R.pick([-1, 1, 1, -1, 2, -3]); d = G.clamp(d, -3, 8); } return ev; };
  const a = motif(), b = motif(), vary = m => { const c = m.map(e => e.slice()); for (let i = Math.max(0, c.length - 3); i < c.length; i++) c[i][1] += R.pick([-1, 0, 1, 2]); return c; };
  const mel = { A: [a, vary(a), b, vary(a)], B: [b, vary(b), vary(a), vary(b)] };
  return { name, p, S, nb, root, bpm, steps, A, B, mel, kit: KIT[p.kit], boss, st: 60 / bpm / 4, form: ['A', 'A', 'B', 'A'], mech: p.kit === 'mech' || p.kit === 'glitch' };
}
function play(name) {
  if (cur) { const o = cur; o.dead = true; o.out.gain.cancelScheduledValues(ac.currentTime); o.out.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(() => o.out.disconnect(), 2500); cur = null; } if (!name) return;
  const c = compose(name); c.out = ac.createGain(); c.out.gain.setValueAtTime(0, ac.currentTime); c.out.gain.linearRampToValueAtTime(1, ac.currentTime + (c.boss ? .1 : 1.2)); c.out.connect(musG); c.send = ac.createGain(); c.send.connect(echoIn); c.base = ac.createGain(); c.base.connect(c.out); c.cb = ac.createGain(); c.cb.gain.value = c.p.full ? 1 : 0; c.cb.connect(c.out); c.i = 0; c.t = ac.currentTime + .12; c.lv = 0; echo.delayTime.setTargetAtTime(Math.min(1.2, c.st * 3), ac.currentTime, .05); cur = c;
}
function deg(c, d) { return c.root + c.S[((d % c.nb) + c.nb) % c.nb] + 12 * Math.floor(d / c.nb); }
function sched() {
  if (!cur || !ac || ac.state !== 'running' || !(G.settings.music > 0)) { if (cur && ac) cur.t = Math.max(cur.t, ac.currentTime + .1); return; }
  const now = ac.currentTime, c = cur; if (c.t < now - .3) c.t = now + .05; const hot = c.p.full ? 1 : inten; if (!c.p.full) { c.cb.gain.setTargetAtTime(hot, now, hot ? .35 : 1.4); c.lv += (hot - c.lv) * (hot ? .2 : .04); }
  while (c.t < now + .24) { step(c, c.i, c.t + (c.i % 2 ? c.p.sw * c.st : 0), hot || c.lv > .05); c.i++; c.t += c.st; }
}
function step(c, i, t, combat) {
  const { p, steps, st } = c, bar = Math.floor(i / steps), s = i % steps, sec = c.form[(bar >> 3) % 4], ch = (sec === 'A' ? c.A : c.B)[(bar >> 1) % 4], b8 = bar % 8, B = c.base, K = c.cb;
  if (s === 0 && bar % 2 === 0) { for (const d of [0, 2, 4]) tone(B, p.pad[0], deg(c, ch + d) + 12, t, st * steps * 2 * .98, p.pad[1], .3); }
  const bp = p.bass[2]; if (bp[s % bp.length] === 'x') { const o = s % 8 === 6 || (b8 === 7 && s > steps - 5) ? 12 : 0; tone(B, p.bass[0], deg(c, ch) - 12 + o, t, st * (bp.length > 12 && p.bass[2].split('x').length > 7 ? 1.3 : 3), p.bass[1]); }
  const ap = ARP[p.arp[3]], q = ap[s % ap.length]; if (q !== '.' && (combat || p.arp[3] !== 'machine' || s % 2 === 0)) { const d = [0, 2, 4, 7, 9][+q]; tone(B, p.arp[0], deg(c, ch + d) + 12 * p.arp[2], t, st * 2.2, p.arp[1] * (s % 4 ? .75 : 1), p.echo); }
  for (const k in c.kit) { const up = k !== k.toLowerCase(); if (!up && !combat) continue; const pt = c.kit[k]; if (pt[s % pt.length] === 'x') drum(up ? B : K, k.toLowerCase(), t, (up ? .55 : 1) * (s % 4 ? .75 : 1), c.mech); } if (combat && b8 === 7 && s >= steps - 4) drum(K, s % 2 ? 's' : 't', t, .7);
  const rest = !combat && !p.full ? (bar >> 2) % 2 === 1 : sec === 'A' && (bar >> 3) % 8 === 0 && b8 < 4 && c.boss; if (!rest) { const m = c.mel[sec][(bar >> 1) % 4], ps = s + (bar % 2) * steps; for (let k = 0; k < m.length; k++) if (m[k][0] === ps) { const nx = k + 1 < m.length ? m[k + 1][0] : steps * 2; let d = m[k][1]; if (ps % 4 === 0 && c.nb > 6 && (d % 2 + 2) % 2) d--; tone(B, p.lead[0], deg(c, ch + d) + 12 * p.lead[2], t, st * Math.min(nx - ps, p.lead[3] * 1.6) * .95, p.lead[1] * (combat ? 1 : .72), p.echo); } }
}
/** theme id | 'menu' | 'boss' | 'victory' | 'gameover' | null */
G.music = name => { if (name === want) return; want = name; if (name && G.themes[name]) theme = name; if (ac) play(name); };
G.musicIntensity = v => { inten = v; };
G.on('floor', f => { inten = 0; G.music(f.theme.id); }); G.on('roomLock', () => { inten = 1; }); G.on('roomClear', () => { inten = 0; });
G.on('bossStart', () => setTimeout(() => { if (!(G.story && G.story.holding())) G.music('boss'); }, 0)); G.on('kill', k => { if (k.boss && want === 'boss' && !G.enemyList.some(e => e.id !== k.id && (G.enemies[e.type] || {}).boss && !e.dead)) { inten = 0; G.music(theme); } }); G.on('runEnd', w => G.music(w ? 'victory' : null));
G.audioDbg = () => ({ state: ac && ac.state, want, bar: cur && cur.i, inten, voices });
// offline check: render `sec` seconds of a track, returns Float32Array (used in tests)
G.audioRender = async (name, sec = 8, hot = 1) => { const sv = [ac, cur, waves, echoIn, echo, noiseBuf, musG, theme]; const o = new OfflineAudioContext(1, SR * sec, SR); ac = o; waves = {}; noiseBuf = o.createBuffer(1, SR, SR); noiseBuf.getChannelData(0).set(Float32Array.from({ length: SR }, () => Math.random() * 2 - 1)); musG = o.createGain(); musG.connect(o.destination); if (G.themes[name]) theme = name; const c = compose(name); c.out = musG; c.send = o.createGain(); c.send.gain.value = 0; c.send.connect(musG); c.base = musG; c.cb = musG; cur = c; let n = 0; for (let i = 0, t = .05; t < sec - .3; i++, t += c.st) { step(c, i, t, hot); n++; } const b = await o.startRendering();[ac, cur, waves, echoIn, echo, noiseBuf, musG, theme] = sv; return { data: b.getChannelData(0), bpm: c.bpm, root: c.root, steps: n }; };
}

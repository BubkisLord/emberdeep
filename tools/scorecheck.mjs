// node tools/scorecheck.mjs — every score parses, every section fills whole bars, every sound exists, tunes agree with their chords, no two tracks share an arrangement, and every measured table is complete.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const rd = f => fs.readFileSync(path.join(root, 'js', f), 'utf8');
const G = {
  on() {},
  rpc: {},
  themes: {},
  enemies: {},
  settings: {},
  hash: s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7),
  rng: () => ({
    f: Math.random,
    i: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: L => L[0],
    chance: () => false,
  }),
};
vm.runInNewContext(rd('scores.js') + '\n' + rd('music.js'), { G, console, setTimeout, setInterval() {} });
let bad = 0;
const say = (...a) => {
  bad++;
  console.log('BAD', ...a);
};
const INS = G.band.INS;
const DRM = G.band.DRM;
const sets = {};
const roles = {};
for (const k in G.scores) {
  const T = G.scores[k];
  const m = T.m || 16;
  const boss = k.includes('_');
  if (!T.n) say(k, 'no title');
  if (!G.band.SC[T.sc]) {
    say(k, 'scale', T.sc);
    continue;
  }
  if (m % 2) say(k, 'odd bar');
  let c;
  try {
    c = G.band.compose(k);
  } catch (e) {
    say(k, e.message);
    continue;
  }
  const pit = new Set(Object.keys(c.pit));
  const tones = [0, c.th, c.fi];
  if (boss && (!T.ch.X || c.form.length !== 3 || !c.form[2].includes('X'))) {
    say(k, 'the last phase needs an X');
  }
  for (const f of c.form) {
    for (const q of f) {
      if (!c.sec[q]) say(k, 'form names section', q);
    }
  }
  T.ps.forEach((P, i) => {
    const at = k + ' player ' + i + ' ' + (P.i || 'drums');
    const lo = [].concat(P.at || 0)[0];
    if (!['ld', 'ct', 'ar', 'pd', 'bs', 'dr'].includes(P.b)) say(at, 'role', P.b);
    if (lo > (boss ? 5 : 2)) say(at, 'never joins');
    if (P.b === 'dr') {
      const L = G.band.kits(P);
      if (!L.length) say(at, 'no kit');
      for (const [, K] of L) {
        for (const n in K) {
          if (!DRM[n]) say(at, n);
          if (/[^xXo.\-]/.test(K[n])) say(at, n, 'odd character');
          if (!P.free && K[n].length % m && m % K[n].length) say(at, n, 'length', K[n].length);
        }
      }
      return;
    }
    if (!INS[P.i]) return say(at, 'no such instrument');
    let n = 0;
    if (P.like != null) {
      n++;
      if (!c.parts[i] || !Object.keys(c.parts[i].T).length) say(at, 'like', P.like);
    }
    for (const q of 'ABCX') {
      if (typeof P[q] !== 'string') continue;
      n++;
      if (!c.sec[q]) {
        say(at, 'no chords for', q);
        continue;
      }
      const L = G.band.parse(P[q]);
      const bars = P[q].split('|');
      bars.forEach((b, j) => {
        const l = G.band.parse(b).len;
        if (l !== m) say(at, q, 'bar', j + 1, 'has', l, 'of', m, '·', b);
      });
      if (c.sec[q].bars % bars.length) say(at, q, bars.length, 'bars in a section of', c.sec[q].bars);
      const ch = c.sec[q].ch;
      if (P.b !== 'ld' || T.free || lo > 0) continue;
      let on = 0;
      let all = 0;
      for (const x of L) {
        if (x.s % m === 0) {
          all++;
          const h = ch[Math.floor((x.s / m / bars.length) * ch.length)];
          if (tones.includes((((x.d - h) % c.nb) + c.nb) % c.nb)) on++;
        }
      }
      if (all && on / all < 0.74) say(at, q, 'only', on, 'of', all, 'downbeats are chord notes');
    }
    if (P.l) {
      n++;
      G.band.parse(P.l);
    }
    for (const p of [].concat(typeof P.p === 'object' ? Object.values(P.p) : P.p || [])) {
      n++;
      if (!P.free && p.length % m && m % p.length) say(at, 'pattern length', p.length);
      for (const x of p.toLowerCase()) {
        if (!pit.has(x) && x !== '.' && x !== '-') say(at, 'pattern has', x);
      }
    }
    if (!n) say(at, 'plays nothing');
  });
  for (const q in c.sec) {
    if (c.sec[q].bars % c.sec[q].ch.length && c.sec[q].ch.length % c.sec[q].bars) {
      say(k, q, 'chords', c.sec[q].ch.length, 'bars', c.sec[q].bars);
    }
  }
  for (const n of [T.hd, T.cr, ...(T.fl || [])]) {
    if (n && !DRM[n]) say(k, 'drum', n);
  }
  for (const n of [T.hs, T.end, T.th]) {
    if (n && !INS[n]) say(k, 'instrument', n);
  }
  if (T.rv && !/^(dry|room|hall|cave|vast|nave|tank|plate|spring)$/.test(T.rv)) say(k, 'room', T.rv);
  const M = (G.mixdown || {})[k];
  const V = (G.levels || {})[k];
  if (!M || c.parts.some(P => !(M[P.key] > 0))) {
    say(k, 'mixdown is missing players: run tools/mixdown.mjs');
  }
  if (!V || (boss && [0, 1, 2, 3, 4, 5].some(L => [...new Set(c.form[L >> 1])].some(q => !(V[q] && V[q][L] > 0))))) {
    say(k, 'levels are incomplete: run tools/levels.mjs');
  }
  sets[k] = new Set(Object.keys(c.uses));
  roles[k] = T;
}
const ks = Object.keys(sets);
ks.forEach((a, i) =>
  ks.slice(i + 1).forEach(b => {
    const both = [...sets[a]].filter(x => sets[b].has(x) && !['boom', 'riser', 'gong', 'box'].includes(x)).length;
    const any = new Set([...sets[a], ...sets[b]]).size;
    if (both / any > 0.45) say(a, 'and', b, 'share', both, 'of', any, 'sounds');
  }),
);
const fp = new Map();
for (const k in G.scores) {
  for (const P of G.scores[k].ps) {
    for (const q of 'ABX') {
      if (typeof P[q] === 'string' && /\d/.test(P[q])) {
        const s = P[q];
        if (fp.has(s) && fp.get(s) !== k) say(k, 'same tune as', fp.get(s));
        fp.set(s, k);
      }
    }
  }
}
const cnt = {};
for (const k of ks) {
  for (const x of sets[k]) (cnt[x] = cnt[x] || []).push(k);
}
for (const n of [...Object.keys(INS), ...Object.keys(DRM)]) {
  if (!cnt[n]) console.log('unused sound:', n);
}
if (process.argv.includes('--own')) {
  for (const k of ks) {
    console.log(k.padEnd(22), [...sets[k]].filter(x => cnt[x].length === 1).join(' ') || '— nothing of its own');
  }
}
console.log(ks.length, 'scores,', bad ? bad + ' problems' : 'ALL OK');
process.exit(bad ? 1 : 0);

// core.js — namespace, math, RNG, registries, RPC routing, sprite API.
'use strict';
const G = (window.G = {
  TILE: 16,
  DT: 1 / 60,
  time: 0,
  frame: 0,
  state: 'menu',
  paused: false,
  view: { w: 480, h: 270, scale: 2 },
  cam: { x: 0, y: 0, shake: 0 },
  // registries (content modules fill these in)
  enemies: {},
  objTypes: {},
  classes: {},
  relics: {},
  themes: {},
  puzzles: {},
  roomTypes: {},
  affixes: {},
  bulletKinds: {},
  minionTypes: {},
  buffs: {},
  rpc: {},
  hooks: {},
  fxTypes: {},
  // helpers that the files of one group (a floor's biomes, the heroes, the interface…) share with each other
  kits: {},
  // live world (see world.js)
  players: [],
  enemyList: [],
  bullets: [],
  strikes: [],
  objs: [],
  minions: [],
  parts: [],
  floats: [],
  floor: null,
  run: null,
  net: null,
});
// ---------- math ----------
const TAU = Math.PI * 2;
G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
G.lerp = (a, b, t) => a + (b - a) * t;
G.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
G.ang = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
G.angDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
G.turn = (a, b, max) => {
  const d = G.angDiff(a, b);
  return a + G.clamp(d, -max, max);
};
G.r2 = v => Math.round(v * 100) / 100;
// ---------- seeded RNG ----------
G.hash = s => {
  s = String(s);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
G.rng = seed => {
  let a = (typeof seed === 'number' ? seed : G.hash(seed)) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = {
    f,
    range: (lo, hi) => lo + f() * (hi - lo),
    i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)), // inclusive
    chance: p => f() < p,
    pick: arr => arr[Math.floor(f() * arr.length)],
    shuffle: arr => {
      const b = arr.slice();
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
      }
      return b;
    },
    weighted: (arr, w = x => x.weight || 1) => {
      let s = 0;
      for (const x of arr) s += w(x);
      let r = f() * s;
      for (const x of arr) {
        r -= w(x);
        if (r <= 0) return x;
      }
      return arr[arr.length - 1];
    },
    fork: tag => G.rng(G.hash(tag) ^ Math.floor(f() * 4294967296)),
  };
  return R;
};
G.R = G.rng(Date.now() & 0xffffffff); // NON-deterministic rng: AI, fx, loot rolls (host/local only)
// ---------- simple event bus (local) ----------
const bus = {};
G.on = (ev, fn) => {
  (bus[ev] = bus[ev] || []).push(fn);
};
G.emit = (ev, ...a) => {
  for (const f of bus[ev] || []) {
    try {
      f(...a);
    } catch (e) {
      G.err(ev, e);
    }
  }
};
const seenErr = new Set();
G.errors = [];
G.err = (where, e) => {
  const k = where + ':' + (e && e.message);
  G.errors.push(k);
  if (G.errors.length > 200) G.errors.shift();
  if (!seenErr.has(k)) {
    seenErr.add(k);
    console.error('[' + where + ']', e);
  }
};
// ---------- RPC routing ----------
// G.rpc[type] = fn(...args). Args must be plain JSON, small.
//  cast   : run on EVERY machine (host-only code or a player's owner calls it)
//  toHost : run on the host only        toOwner: run on the machine that owns player p
G.isHost = () => !G.net || G.net.role !== 'guest';
G.online = () => !!(G.net && (G.net.role === 'guest' || G.net.role === 'host'));
const call = (t, a) => {
  const f = G.rpc[t];
  if (!f) return G.err('rpc', new Error('no rpc ' + t));
  try {
    f(...a);
  } catch (e) {
    G.err('rpc.' + t, e);
  }
};
G.recv = call; // net layer calls this for incoming messages
G.cast = (t, ...a) => {
  if (G.online()) G.net.broadcast(t, a);
  call(t, a);
};
G.toHost = (t, ...a) => {
  if (G.isHost()) {
    call(t, a);
  } else {
    G.net.sendHost(t, a);
  }
};
G.toOwner = (p, t, ...a) => {
  if (!p) return;
  if (p.local) {
    call(t, a);
  } else if (G.net) G.net.sendPeer(p.peer, t, a);
};
// text fallback; font.js overrides with a real pixel font. align: 'l'|'c'|'r'
G.text = (ctx, str, x, y, col = '#fff', align = 'l') => {
  ctx.font = '8px monospace';
  ctx.textAlign = { l: 'left', c: 'center', r: 'right' }[align];
  ctx.fillStyle = col;
  ctx.fillText(str, x, y + 7);
};
// audio fallback; audio.js overrides
G.sfx = (name, x, y) => {};
G.music = name => {};
G.castSfx = (n, x, y) => G.cast('sfx', n, x | 0, y | 0);
G.rpc.sfx = (n, x, y) => G.sfx(n, x, y);

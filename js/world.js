// world.js — simulation: tiles, players, enemies, bullets, strikes, objects, minions.
'use strict';
// ---------- tiles ----------
const T = (G.T = {
  VOID: 0,
  FLOOR: 1,
  WALL: 2,
  DOOR: 3,
  PIT: 4,
  HAZ: 5,
  CRACK: 6,
  ILLUS: 7,
  LOW: 8,
  SHUT: 9,
  SPEC: 10,
});
// DOOR open doorway; SHUT closed door; HAZ theme damage tile; SPEC theme special (ice, conveyor…; direction in floor.meta 0..3 = E,S,W,N)
const WALK = [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1];
const SHOT = [0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1]; // can walk / can shoot across
G.tile = (tx, ty) => {
  const f = G.floor;
  return !f || tx < 0 || ty < 0 || tx >= f.w || ty >= f.h ? 0 : f.tiles[ty * f.w + tx];
};
G.tileAt = (x, y) => G.tile(Math.floor(x / 16), Math.floor(y / 16));
G.walkable = t => !!WALK[t];
G.shootable = t => !!SHOT[t];
G.rpc.tile = (x, y, t, m) => {
  const f = G.floor;
  f.tiles[y * f.w + x] = t;
  if (m != null) f.meta[y * f.w + x] = m;
  G.emit('tile', x, y);
};
G.setTile = (x, y, t, m = null) => G.cast('tile', x, y, t, m); // host only
G.roomAt = (x, y) => {
  const f = G.floor;
  if (!f) return null;
  const tx = Math.floor(x / 16);
  const ty = Math.floor(y / 16);
  if (tx < 0 || ty < 0 || tx >= f.w || ty >= f.h) return null;
  const i = f.roomAt[ty * f.w + tx];
  return i < 0 ? null : f.rooms[i];
};
G.roomCenter = r => ({ x: (r.x + r.w / 2) * 16, y: (r.y + r.h / 2) * 16 });
G.inRoom = (r, x, y, m = 0) =>
  x >= r.x * 16 + m && y >= r.y * 16 + m && x <= (r.x + r.w) * 16 - m && y <= (r.y + r.h) * 16 - m;
/** random standable point inside a room, away from players by minD px */
G.freeSpot = (r, minD = 60, rad = 8) => {
  for (let i = 0; i < 80; i++) {
    const x = G.R.range(r.x * 16 + 14, (r.x + r.w) * 16 - 14);
    const y = G.R.range(r.y * 16 + 14, (r.y + r.h) * 16 - 14);
    if (blocked(x, y, rad, false)) continue;
    if (i < 60 && G.players.some(p => !p.dead && G.dist(p.x, p.y, x, y) < minD)) continue;
    return { x, y };
  }
  return G.roomCenter(r);
};
/** A locked room holds only who is inside it. G.heldIn(p) is the locked room p stands in, or null; everyone else may still walk in through its shut doors. */
const sealed = r =>
  !!r &&
  r.state === 'active' &&
  !!r.doors &&
  r.doors.some(d => G.doorTiles(d).some(([x, y]) => G.tile(x, y) === T.SHUT));
G.heldIn = p => {
  if (G.tileAt(p.x, p.y) === T.SHUT) return null;
  const r = G.roomAt(p.x, p.y);
  return sealed(r) ? r : null;
};
/** While a locked room's foes and set pieces run, G.alive() and G.locals() mean the players in there with them. */
let arena = null;
const within = (r, f) => {
  const was = arena;
  arena = sealed(r) ? r : null;
  try {
    return f();
  } finally {
    arena = was;
  }
};
let pass = false; // set while a player who is outside every locked room moves
function blocked(x, y, r, fly) {
  const x0 = Math.floor((x - r) / 16);
  const x1 = Math.floor((x + r) / 16);
  const y0 = Math.floor((y - r) / 16);
  const y1 = Math.floor((y + r) / 16);
  for (let j = y0; j <= y1; j++) {
    for (let i = x0; i <= x1; i++) {
      const t = G.tile(i, j);
      if (!(fly ? SHOT[t] || WALK[t] : WALK[t]) && !(pass && t === T.SHUT)) return true;
    }
  }
  for (const o of G.objs) {
    const d = G.objTypes[o.type];
    if (!d || !d.solid) continue;
    const reach = (d.r || 8) + r;
    if (Math.abs(o.x - x) >= reach || Math.abs(o.y - y) >= reach) continue;
    if (typeof d.solid !== 'function' || d.solid(o)) return true;
  }
  return false;
}
G.blocked = blocked;
/** move with sliding collision. fly=true crosses pits/low blocks. returns true if it hit something */
G.move = (e, dx, dy, r, fly) => {
  if (!G.players || !G.players.includes(e)) return move(e, dx, dy, r, fly);
  pass = !G.heldIn(e);
  try {
    return move(e, dx, dy, r, fly);
  } finally {
    pass = false;
  }
};
const step = (x, y) => {
  const t = G.tileAt(x, y);
  return WALK[t] || (pass && t === T.SHUT);
};
function move(e, dx, dy, r, fly) {
  let hit = false;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
  dx /= n;
  dy /= n;
  const stuck = blocked(e.x, e.y, r, fly);
  for (let i = 0; i < n; i++) {
    if (stuck || !blocked(e.x + dx, e.y, r, fly)) {
      if (!stuck || step(e.x + dx, e.y) || fly) e.x += dx;
    } else {
      hit = true;
    }
    if (stuck || !blocked(e.x, e.y + dy, r, fly)) {
      if (!stuck || step(e.x, e.y + dy) || fly) e.y += dy;
    } else {
      hit = true;
    }
  }
  return hit;
}
G.los = (ax, ay, bx, by) => {
  const n = Math.ceil(G.dist(ax, ay, bx, by) / 6);
  for (let i = 1; i < n; i++) {
    if (!SHOT[G.tileAt(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)]) return false;
  }
  return true;
};

// ---------- run flow ----------
G.FLOORS = 6;
/** cfg: {seed, diff:0|1|2, players:[{id,peer,slot,name,cls,meta?}]} — cast by host; every machine builds identical state. meta: that player's permanent-upgrade object */
G.startRun = cfg => G.cast('run', cfg);
G.rpc.run = cfg => {
  G.run = {
    seed: cfg.seed,
    diff: cfg.diff || 0,
    floorN: 0,
    loop: 0,
    keys: 1,
    kills: 0,
    time: 0,
    themes: [],
    usedPuzzles: [],
    embers: 0,
    over: false,
  };
  const me = G.net ? G.net.myPeer : 'local';
  G.players = cfg.players.map(c => G.makePlayer({ ...c, local: !G.online() || c.peer === me }));
  G.emit('runStart', G.run);
  if (G.isHost()) G.cast('floor', 1);
};
G.nextFloor = () => {
  if (G.isHost()) {
    let n = G.run.floorN + 1;
    if (n > G.FLOORS) {
      G.endRun(true);
      return;
    }
    G.cast('floor', n);
  }
};
G.rpc.floor = n => {
  const run = G.run;
  run.floorN = n;
  const pool = Object.values(G.themes)
    .filter(t => t.floor === n)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const rng = G.rng(run.seed + ':floor' + n + ':' + run.loop);
  const theme = G.themes[run.forceTheme] || rng.pick(pool.length ? pool : Object.values(G.themes));
  run.themes.push(theme.id);
  G.enemyList = [];
  G.bullets = [];
  G.strikes = [];
  G.objs = [];
  G.minions = [];
  G.parts = [];
  G.floats = [];
  G.coros = [];
  G.floor = G.generateFloor({ n, theme, rng, run }); // dungeon.js; MUST be deterministic from rng
  const c = G.roomCenter(G.floor.rooms[G.floor.start]);
  G.players.forEach((p, i) => {
    p.x = c.x + (i % 2 ? 14 : -14) * (G.players.length > 1 ? 1 : 0);
    p.y = c.y + (i > 1 ? 14 : 0) + 10;
    if (p.dead || p.downed) {
      p.dead = p.downed = false;
      if (p.local) p.hp = Math.ceil(p.maxHp / 2);
    }
    p.safeX = p.x;
    p.safeY = p.y;
    p.iframes = 1;
  });
  G.cam.x = c.x;
  G.cam.y = c.y;
  G.state = 'play';
  G.emit('floor', G.floor); // render bakes tiles; ui shows title card; music
  if (G.isHost() && G.populateFloor) G.populateFloor(G.floor); // dungeon.js: spawn objects (host)
};
G.endRun = win => {
  if (!G.run.over) G.cast('end', !!win);
};
G.rpc.end = win => {
  G.run.over = true;
  G.run.win = win;
  G.state = win ? 'victory' : 'gameover';
  G.emit('runEnd', win);
};
/** after a win: keep build, restart at floor 1 harder (host) */
G.rpc.loop = () => {
  G.run.loop++;
  G.run.over = false;
  G.run.win = false;
  if (G.isHost()) G.cast('floor', 1);
};
/** difficulty multipliers applied by core. Author all enemy numbers as if on floor 1, 1 player. */
G.scale = () => {
  const n = G.run.floorN + G.run.loop * G.FLOORS;
  const d = G.run.diff;
  return {
    hp:
      [1, 1.1, 1.65, 2.3, 3.5, 4.3, 5.1][Math.min(6, n)] *
      (1 + 0.8 * (G.players.length - 1)) *
      [0.8, 1, 1.3][d] *
      (1 + Math.max(0, n - 6) * 0.4),
    dmg: n >= 4 || d === 2 ? 2 : 1,
    shotSpeed: [0.92, 1.15, 1.28][d] * (1 + (n - 1) * 0.05),
  };
};

/** damage a player actually takes from an attack authored as n: deeper floors raise 1 to 2, but nothing (grabs, bites, slams) is ever scaled past 2 */
G.dmgOf = n => (n > 0 ? Math.max(n, Math.min(2, n * G.scale().dmg)) : n);

// ---------- players ----------
const BASE = {
  dmg: 1,
  rate: 1,
  speed: 78,
  maxHp: 10,
  crit: 0.05,
  critMul: 2,
  range: 1,
  shotSpeed: 1,
  cdr: 1,
  luck: 0,
  dashCd: 1.1,
  pierce: 0,
  bounce: 0,
  lifesteal: 0,
  armor: 0,
  ultGain: 1,
  magnet: 36,
  extraShots: 0,
  knock: 1,
  size: 1,
};
G.makePlayer = c => {
  const p = {
    id: c.id,
    peer: c.peer,
    slot: c.slot,
    name: c.name || 'P' + (c.slot + 1),
    cls: c.cls,
    local: c.local,
    meta: c.meta || {},
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 5,
    hitR: 2.5,
    aim: 0,
    face: 1,
    moving: false,
    hp: 1,
    maxHp: 1,
    shield: 0,
    downed: false,
    dead: false,
    revive: 0,
    iframes: 0,
    dashT: 0,
    dashCdT: 0,
    dashAng: 0,
    cd: { fire: 0, alt: 0, a1: 0, a2: 0 },
    charge: 0, // how far the second attack is wound up, 0..1
    ult: 0,
    relics: [],
    infuse: {},
    stats: { ...BASE },
    buffs: {},
    anim: 0,
    at: 0,
    flash: 0,
    casting: 0,
    phoenix: 1,
    input: { mx: 0, my: 0, aim: 0, fire: false, alt: false, a1: false, a2: false, ult: false, dash: false, use: false },
    prev: {},
    data: {},
    kills: 0,
    dealt: 0,
    gold: 0,
  };
  G.recalc(p);
  p.hp = p.maxHp;
  const d = G.classes[p.cls];
  if (p.local && d && d.init) d.init(p);
  return p;
};
/** recompute p.stats = base + class.stats + meta + relic.stats (add) + relic.mul (multiply) + active buffs */
/** Loadout. p.meta.load = {fire,a1,a2,ult: variantId}. A class may list class.variants = {a1:{variantId:{name,desc,icon,cd,aim?,use}}, fire:{id:{name,desc,icon,fire}}}. Always read abilities through G.kit(p, slot). */
G.kit = (p, slot) => {
  const d = G.classes[p.cls] || {};
  const L = p.meta && p.meta.load;
  const v = L && L[slot];
  const V = d.variants && d.variants[slot];
  return (v && V && V[v]) || (slot === 'fire' ? { ...(d.primary || {}), fire: d.fire && (q => d.fire(q)) } : d[slot]);
};
/** Perks: permanent upgrades and pacts bought between runs. p.meta.perks = {perkId: rank}. G.perks[id] = {name, stats?, mul?, any class/relic hook…}; stats scale with rank, mul applies once per rank; read rank with G.rank(p,id) */
G.perks = G.perks || {};
G.rank = (p, id) => (p.meta && p.meta.perks && p.meta.perks[id]) || 0;
const perksOf = p => {
  const o = p.meta && p.meta.perks;
  const L = [];
  if (o) {
    for (const id in o) {
      if (o[id] > 0 && G.perks[id]) L.push([G.perks[id], o[id]]);
    }
  }
  return L;
};
/** Relic levels: a second and third copy of a relic are its ★★ and ★★★ (r.stars = [{desc, stats?, mul?, hooks…}, {…}], see build.js). Every relic counts once, plus one extra layer per star. */
G.maxLv = id => {
  const r = G.relics[id];
  return r && r.stars ? 1 + r.stars.length : 1;
};
G.lvOf = (p, id) => {
  let n = 0;
  for (const q of p.relics) {
    if (q === id) n++;
  }
  return Math.min(n, G.maxLv(id));
};
G.layersOf = L => {
  const n = {};
  const out = [];
  for (const id of L) {
    const r = G.relics[id];
    if (!r) continue;
    const k = (n[id] = (n[id] || 0) + 1);
    if (k === 1) {
      out.push(r);
    } else if (r.stars && r.stars[k - 2]) out.push(r.stars[k - 2]);
  }
  return out;
};
G.recalc = p => {
  const s = { ...BASE, ...((G.classes[p.cls] || {}).stats || {}) };
  const add = o => {
    for (const k in o) s[k] = (s[k] || 0) + o[k];
  };
  const mul = o => {
    for (const k in o) s[k] = (s[k] || 0) * o[k];
  };
  add(p.meta.stats || {});
  for (const [k, n] of perksOf(p)) {
    if (k.stats) {
      for (const q in k.stats) s[q] = (s[q] || 0) + k.stats[q] * n;
    }
    if (k.mul) {
      for (let i = 0; i < n; i++) mul(k.mul);
    }
  }
  for (const r of (p.layers = G.layersOf(p.relics))) {
    if (r.stats) add(r.stats);
    if (r.mul) mul(r.mul);
  }
  for (const b in p.buffs) {
    const d = G.buffs[b];
    if (d) {
      if (d.stats) add(d.stats);
      if (d.mul) mul(d.mul);
    }
  }
  s.maxHp = Math.max(1, Math.round(s.maxHp));
  const old = p.maxHp;
  p.stats = s;
  p.maxHp = s.maxHp;
  if (p.maxHp > old && old > 1) p.hp += p.maxHp - old;
  p.hp = Math.min(p.hp, p.maxHp);
};
G.player = id => G.players.find(p => p.id === id);
G.alive = () => {
  const L = G.players.filter(p => !p.downed && !p.dead);
  if (!arena) return L;
  const I = L.filter(p => G.heldIn(p) === arena);
  return I.length ? I : L;
};
G.locals = () => G.players.filter(p => p.local && (!arena || G.heldIn(p) === arena));
/** run hook on all of a local player's relics + class: relic.onHit(p, ...args) etc. For 'onDamage' style hooks return value replaces first arg. */
G.hook = (p, name, val, ...rest) => {
  const c = G.classes[p.cls];
  const run = d => {
    if (d && d[name]) {
      try {
        const r = d[name](p, val, ...rest);
        if (r !== undefined) val = r;
      } catch (e) {
        G.err('hook.' + name, e);
      }
    }
  };
  run(c);
  for (const [k] of perksOf(p)) run(k);
  for (const r of p.layers || []) run(r);
  return val;
};
/** hurt a player. Routed to owner. src: string for death screen */
G.damagePlayer = (p, dmg, src = '', ang = 0) => {
  if (p.local) {
    hurt(p, dmg, src, ang);
  } else {
    G.toOwner(p, 'hurt', p.id, dmg, src, G.r2(ang));
  }
};
G.rpc.hurt = (id, d, s, a) => {
  const p = G.player(id);
  if (p && p.local) hurt(p, d, s, a);
};
function hurt(p, dmg, src, ang) {
  if (p.downed || p.dead || p.iframes > 0 || G.god || G.state !== 'play') return false;
  dmg = G.hook(p, 'onHurt', dmg, src);
  if (!(dmg > 0)) return false; // return 0 from onHurt to negate
  if (p.stats.armor > 0 && G.R.chance(p.stats.armor)) dmg = Math.max(0, dmg - 1);
  p.iframes = 0.7;
  p.flash = 0.15;
  if (dmg <= 0) {
    G.float(p.x, p.y - 14, 'BLOCK', '#9cf');
    return false;
  }
  if (p.shield > 0) {
    const s = Math.min(p.shield, dmg);
    p.shield -= s;
    dmg -= s;
  }
  p.hp -= dmg;
  if (dmg > 0) G.hook(p, 'onWound', dmg, src);
  G.shake(4);
  if (!G.online()) G.hitstop = Math.max(G.hitstop || 0, 3);
  // a beat of stillness so you see what hit you
  G.sfx('hurt', p.x, p.y);
  G.fx('hurt', p.x, p.y);
  p.ult = Math.min(100, p.ult + 4);
  G.emit('playerHurt', p, src);
  if (p.hp <= 0) {
    p.hp = 0;
    if (G.hook(p, 'onFatal', true) === false) {
      p.hp = Math.max(1, p.hp);
      return true;
    }
    if (G.players.length === 1 && p.phoenix > 0) {
      p.phoenix--;
      p.hp = Math.ceil(p.maxHp / 3);
      p.iframes = 2.5;
      G.clearBullets(p.x, p.y, 160);
      G.castFx('phoenix', p.x, p.y);
      G.castSfx('revive', p.x, p.y);
      G.emit('phoenix', p);
      return true;
    }
    p.lastSrc = src;
    G.cast('down', p.id, src);
  }
  return true;
}
G.rpc.down = (id, src) => {
  const p = G.player(id);
  if (!p) return;
  p.downed = true;
  p.revive = 0;
  p.lastSrc = src;
  G.fx('down', p.x, p.y);
  G.sfx('down', p.x, p.y);
  G.emit('down', p);
  if (G.isHost() && !G.alive().length) {
    setTimeout(() => {
      if (G.run && !G.run.over && !G.alive().length) G.endRun(false);
    }, 1600);
  }
};
G.rpc.revive = id => {
  const p = G.player(id);
  if (!p || !p.downed) return;
  p.downed = false;
  p.revive = 0;
  p.iframes = 2;
  if (p.local) p.hp = Math.max(2, Math.ceil(p.maxHp * 0.3));
  G.fx('revive', p.x, p.y);
  G.sfx('revive', p.x, p.y);
};
G.healPlayer = (p, n) => {
  if (p.local) {
    if (p.downed || p.dead) return;
    const b = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + n);
    if (p.hp > b) {
      G.float(p.x, p.y - 14, '+' + (p.hp - b), '#7f8');
      G.fx('heal', p.x, p.y);
    }
  } else {
    G.toOwner(p, 'heal', p.id, n);
  }
};
G.rpc.heal = (id, n) => {
  const p = G.player(id);
  if (p && p.local) G.healPlayer(p, n);
};
G.shieldPlayer = (p, n, max = 4) => {
  if (p.local) {
    p.shield = Math.max(p.shield, Math.min(max, p.shield + n));
  } else {
    G.toOwner(p, 'shield', p.id, n, max);
  }
};
G.rpc.shield = (id, n, m) => {
  const p = G.player(id);
  if (p && p.local) G.shieldPlayer(p, n, m);
};
/** buffs: G.buffs[id] = {name, stats?, mul?, color?, tick?(p,dt), end?(p), debuff?} */
G.buffPlayer = (p, id, dur) => {
  if (p.local) {
    const had = p.buffs[id] > 0;
    p.buffs[id] = Math.max(p.buffs[id] || 0, dur);
    if (!had) G.recalc(p);
  } else {
    G.toOwner(p, 'buff', p.id, id, dur);
  }
};
G.rpc.buff = (id, b, d) => {
  const p = G.player(id);
  if (p && p.local) G.buffPlayer(p, b, d);
};
G.giveRelic = (p, id) => G.cast('relic', p.id, id); // host (or owner) calls; every machine records it
G.rpc.relic = (pid, id) => {
  const p = G.player(pid);
  const r = G.relics[id];
  if (!p || !r) return;
  if (p.relics.filter(q => q === id).length >= G.maxLv(id)) {
    G.addGold(40, p);
    return;
  }
  p.relics.push(id);
  G.recalc(p);
  if (p.local && r.onGet) r.onGet(p);
  G.emit('relic', p, id);
}; // a copy past the last star is worth a little gold
/** every player has a purse of their own (p.gold); keys belong to the party. Host only. Without a player everybody gets n */
G.addGold = (n, p) => {
  if (G.isHost()) {
    for (const q of p ? [p] : G.players) G.cast('gold', n, q.id);
  }
};
G.rpc.gold = (n, pid) => {
  const p = G.player(pid);
  if (p) p.gold = Math.max(0, p.gold + n);
};
G.addKeys = n => {
  if (G.isHost()) G.cast('keys', n);
};
G.rpc.keys = n => {
  G.run.keys = Math.max(0, G.run.keys + n);
};

// ---------- skill rewards ----------
G.MOVE = 1.2; // global walk-speed factor: ~6 tiles/s, faster than most bullets, slower than a careless plan
/** was this dash started at the last moment? (a bullet about to land, or a strike about to go off underfoot) */
function closeCall(p) {
  for (const b of G.bullets) {
    if (b.team === 'e' && b.life > 0 && !(b.delay > 0)) {
      const dx = p.x - b.x;
      const dy = p.y - 3 - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 9 + b.r) return true;
      if (d < Math.max(20, b.s * 0.2) && Math.abs(G.angDiff(b.a, Math.atan2(dy, dx))) < 0.5) return true;
    }
  }
  for (const s of G.strikes) {
    if (s.team === 'e' && s.dmg && s.t < s.delay && s.delay - s.t < 0.24 && G.inStrike(s, p.x, p.y, p.hitR)) {
      return true;
    }
  }
  return false;
}
function perfect(p) {
  p.dashCdT *= 0.45;
  p.ult = Math.min(100, p.ult + 5);
  p.perfects = (p.perfects || 0) + 1;
  G.castFx('perfect', p.x, p.y);
  G.sfx('perfect', p.x, p.y);
  if (!G.online() && G.players.length === 1) G.hitstop = 4;
  G.hook(p, 'onPerfect');
  G.emit('perfect', p);
}
/** a bullet passed within a few px without hitting */
function graze(p, b) {
  b.gz = 1;
  p.ult = Math.min(100, p.ult + 0.5);
  p.grazes = (p.grazes || 0) + 1;
  G.fx('graze', (p.x + b.x) / 2, (p.y - 3 + b.y) / 2);
  G.emit('graze', p);
}
// ---------- ability targeting (local machine only) ----------
/** ability.aim = {shape:'circle'|'line'|'cone', r | len,w | len,arc, range (px, 0 = centred on self), snap (true: pulls to a foe near the cursor), need (true: must have a foe)} or fn(p)->that. No aim = casts at once.
 *  While p.tgt is set the overlay is drawn (render.js); on confirm, p.aimPt = {x,y,e} is what G.aimPoint returns, then use(p) runs. */
const SLOTS = ['a1', 'a2', 'ult'];
const ready = (p, k) => (k === 'ult' ? p.ult >= 100 : p.cd[k] <= 0);
const aimSpec = (G.aimSpec = (p, A) => (A && (typeof A.aim === 'function' ? A.aim(p) : A.aim)) || null);
const castMode = p => (G.bot ? 'quick' : (G.settings && G.settings.cast) || 'confirm'); // 'confirm' press then click/press again · 'release' hold and let go · 'quick' instant
function cast(p, k, A, pt) {
  const inf = G.infusionOf && G.infusionOf(p, k);
  const at = inf && G.castSpot(p, A, pt);
  p.aimPt = pt || null;
  let ok = false;
  try {
    ok = A.use(p) !== false;
  } catch (e) {
    G.err(p.cls + '.' + k, e);
  }
  p.aimPt = null;
  if (!ok) {
    G.sfx('deny');
    return false;
  }
  if (k === 'ult') {
    p.ult = 0;
  } else {
    p.cd[k] = A.cd * ((inf && inf.cd) || 1);
  }
  if (!A.minor) {
    G.hook(p, 'onAbility', k);
    G.castFx('abil', p.x, p.y - 6, { pid: p.id, u: k === 'ult' ? 1 : 0 });
  }
  if (inf && inf.cast) {
    try {
      inf.cast(p, k, at, k === 'ult' ? 2 : 1, A);
    } catch (e) {
      G.err('infuse.' + inf.id, e);
    }
  }
  return true;
}
// ---------- the second attack (local machine only) ----------
/** class.alt = {name, desc, cd, use(p)}: goes off while the button is held and p.cd.alt is up; use may set p.cd.alt itself, or return false if there is nothing to do.
 *  With `charge` (seconds to full) holding winds it up and letting go calls release(p, k), k = 0..1; everyone sees G.chargeOf(p).
 *  `begin(p)`: the winding starts. `timed`: letting go at the right moment is the point, so full is nothing to announce and `mark` shows the timing.
 *  `now(p)`: tells bots to press `again`. `again(p)`: a fresh press during the cooldown (returns nothing). `free`: does not wait for the first attack and does not hold it up. */
const setCharge = (p, k) => {
  p.charge = k;
  if (p.net) p.net.wind = k;
};
G.chargeOf = p => (p.local ? p.charge || 0 : G.clamp(+(p.net && p.net.wind) || 0, 0, 1));
/** would somebody sensible hold the second attack now, with a foe d away? For bots and the damage tool; class.alt.when(p, d) decides, enough(p, d) how far to wind it up */
G.wantAlt = (p, d) => {
  const A = G.classes[p.cls].alt;
  if (A.charge && p.charge > 0) return p.charge < (A.enough ? A.enough(p, d) : 1);
  return p.cd.alt <= 0 ? A.when(p, d) : !!(A.now && A.now(p));
};
const ALT_REST = 0.22; // seconds before the first attack goes on
function stepAlt(p, A, dt, fresh) {
  const held = p.input.alt && !p.tgt;
  const ready = p.cd.alt <= 0 && (A.free || p.cd.fire <= 0);
  if (A.charge) {
    if (p.tgt) {
      setCharge(p, 0);
    } else if (held && (p.charge > 0 || ready)) {
      const was = p.charge;
      if (!was && A.begin) A.begin(p);
      setCharge(p, Math.min(1, was + dt / A.charge));
      p.cd.fire = Math.max(p.cd.fire, 0.05);
      if (was < 1 && p.charge >= 1 && !A.timed) G.sfx('chime', p.x, p.y);
    } else if (p.charge > 0) {
      const k = p.charge;
      setCharge(p, 0);
      p.cd.alt = A.cd;
      p.cd.fire = Math.max(p.cd.fire, ALT_REST);
      A.release(p, k);
    }
    return;
  }
  if (!held) return;
  if (ready) {
    p.cd.alt = A.cd;
    if (A.use(p) === false) {
      p.cd.alt = 0.2;
    } else if (!A.free) p.cd.fire = Math.max(p.cd.fire, ALT_REST);
  } else if (fresh && A.again) A.again(p);
}
function stepTarget(p, dt, pressed) {
  const I = p.input;
  const T = p.tgt;
  const A = G.kit(p, T.slot);
  const S = aimSpec(p, A);
  T.t += dt;
  if (!S || T.t > 8 || pressed('dash') || pressed('cancel') || !ready(p, T.slot)) {
    p.tgt = null;
    return;
  }
  for (const k of SLOTS) {
    if (k !== T.slot && pressed(k) && ready(p, k)) {
      const B = G.kit(p, k);
      if (aimSpec(p, B)) {
        p.tgt = { slot: k, x: p.x, y: p.y, e: null, t: 0, held: true };
      } else {
        p.tgt = null;
        cast(p, k, B);
      }
      return;
    }
  }
  // where: mouse point, else stick direction and tilt, else best foe / straight ahead
  const R = S.range || 0;
  let x = p.x;
  let y = p.y;
  let e = null;
  const near = (qx, qy, m) => {
    let b = null;
    let bd = m;
    for (const n of G.enemyList) {
      if (n.dead || n.flags & 32 || n.spawnT > 0) continue;
      const d = G.dist(qx, qy, n.x, n.y) - n.r;
      if (d < bd && G.dist(p.x, p.y, n.x, n.y) <= R + n.r) {
        bd = d;
        b = n;
      }
    }
    return b;
  };
  if (R) {
    if (I.tx != null) {
      x = I.tx;
      y = I.ty;
    } else if (I.tilt > 0) {
      x = p.x + Math.cos(I.aim) * R * I.tilt;
      y = p.y + Math.sin(I.aim) * R * I.tilt;
    } else {
      const q = G.aimPoint
        ? G.aimPoint(p, R, R * 0.6, 1)
        : { x: p.x + Math.cos(p.aim) * R * 0.6, y: p.y + Math.sin(p.aim) * R * 0.6 };
      x = q.x;
      y = q.y;
      e = q.e || null;
    }
    if (S.snap || S.need) {
      e = near(x, y, S.need ? 60 : 20) || e;
      if (e) {
        x = e.x;
        y = e.y;
      }
    }
    const d = G.dist(p.x, p.y, x, y);
    if (d > R && !e) {
      x = p.x + ((x - p.x) / d) * R;
      y = p.y + ((y - p.y) / d) * R;
    }
    if (!e) {
      const n = Math.ceil(G.dist(p.x, p.y, x, y) / 6);
      for (let i = 1; i <= n; i++) {
        const X = p.x + ((x - p.x) * i) / n;
        const Y = p.y + ((y - p.y) * i) / n;
        if (!SHOT[G.tileAt(X, Y)]) {
          x = p.x + ((x - p.x) * (i - 1)) / n;
          y = p.y + ((y - p.y) * (i - 1)) / n;
          break;
        }
      }
    }
  }
  T.x = x;
  T.y = y;
  T.e = e;
  T.ok = !S.need || !!e;
  T.S = S;
  if (T.held && !I[T.slot]) {
    T.held = false;
    T.let = true;
  }
  const rel = T.let && castMode(p) === 'release';
  T.let = false;
  const clicked = pressed('trig');
  const go = rel || clicked || (!T.held && pressed(T.slot)) || I.touchUp;
  if (go) {
    if (!T.ok) {
      G.sfx('deny');
      if (rel) p.tgt = null;
      return;
    }
    p.tgt = null;
    // a click that placed it should not also shoot; anybody who was firing all along goes on
    if (clicked) p.noFire = true;
    cast(p, T.slot, A, { x, y, e });
  }
}
const footing = p => {
  const t = G.tileAt(p.x, p.y);
  return G.walkable(t) || t === T.SHUT;
}; // a shut door underfoot is one you are walking in through
function stepPlayer(p, dt) {
  p.at += dt;
  if (p.flash > 0) p.flash -= dt;
  if (!p.local) {
    return;
  } // net layer interpolates remote players
  const I = p.input;
  const d = G.classes[p.cls] || {};
  const held = G.heldIn(p);
  if (held !== p.held) {
    p.held = held;
    if (held && !p.downed && !p.dead) G.emit('sealIn', p, held);
  }
  if (p.iframes > 0) p.iframes -= dt;
  let rc = false;
  for (const b in p.buffs) {
    p.buffs[b] -= dt;
    const B = G.buffs[b];
    if (B && B.tick) B.tick(p, dt);
    if (p.buffs[b] <= 0) {
      delete p.buffs[b];
      rc = true;
      if (B && B.end) B.end(p);
    }
  }
  if (rc) G.recalc(p);
  if (p.downed || p.dead) {
    p.vx = p.vy = 0;
    p.tgt = null;
    setCharge(p, 0);
    p.moving = p.downed && Math.hypot(I.mx, I.my) > 0.15;
    if (p.moving && Math.abs(I.mx) > 0.1) p.face = I.mx > 0 ? 1 : -1;
    if (p.downed) {
      let sp = 18;
      G.move(p, I.mx * sp * dt, I.my * sp * dt, 4, false);
    }
    return;
  }
  const cds = p.cd;
  for (const k in cds) {
    if (cds[k] > 0) cds[k] -= dt * (k === 'fire' ? 1 : 1 / p.stats.cdr);
  }
  if (p.dashCdT > 0) p.dashCdT -= dt;
  p.aim = I.aim;
  p.face = Math.cos(p.aim) >= 0 ? 1 : -1;
  const pressed = k => I[k] && !p.prev[k];
  let ml = Math.hypot(I.mx, I.my);
  let mx = I.mx;
  let my = I.my;
  if (ml > 1) {
    mx /= ml;
    my /= ml;
  }
  p.moving = ml > 0.15;
  if (p.slide) {
    const S = p.slide;
    const k = Math.min(1, dt / S.t);
    p.x += (S.x - p.x) * k;
    p.y += (S.y - p.y) * k;
    p.moving = true;
    if ((S.t -= dt) <= 0) p.slide = null;
    Object.assign(p.prev, I);
    return;
  }
  // dash (dodge roll): i-frames, crosses pits
  if (p.dashT > 0) {
    p.dashT -= dt;
    const sp = 235 * (d.dashMul || 1);
    G.move(p, Math.cos(p.dashAng) * sp * dt, Math.sin(p.dashAng) * sp * dt, 4, true);
    if (p.dashT <= 0) {
      p.dashT = 0;
      if (!footing(p)) {
        p.x = p.safeX;
        p.y = p.safeY;
        hurtPit(p);
      }
      G.hook(p, 'onDashEnd');
    }
    if (G.frame % 3 === 0) G.fx('ghost', p.x, p.y, { p });
  } else {
    if (G.walkable(G.tileAt(p.x, p.y)) && G.tileAt(p.x, p.y) !== T.HAZ) {
      p.safeX = p.x;
      p.safeY = p.y;
    }
    if (pressed('dash')) {
      p.dashBuf = 0.16;
    } else if (p.dashBuf > 0) p.dashBuf -= dt; // buffered: a press just before the cooldown ends still counts
    if (p.dashBuf > 0 && p.dashCdT <= 0 && !p.rooted) {
      p.dashBuf = 0;
      p.dashAng = ml > 0.15 ? Math.atan2(my, mx) : p.aim;
      p.dashT = d.dashDur || 0.2;
      p.dashCdT = p.stats.dashCd;
      p.iframes = Math.max(p.iframes, p.dashT + 0.08);
      G.sfx('dash', p.x, p.y);
      if (closeCall(p)) perfect(p);
      G.hook(p, 'onDash');
      p.dashCdT = Math.max(p.dashCdT, p.iframes + 0.3);
    } // whatever the relics say, there is always a gap between dodges
    let sp =
      p.stats.speed *
      G.MOVE *
      (p.slowMul == null ? 1 : p.slowMul) *
      (p.casting > 0 ? 0.55 : 1) *
      (p.charge > 0 ? 0.6 : 1);
    if (p.rooted) sp = 0;
    // theme SPEC tiles may set p.slip (0..1 inertia) / push vx,vy via theme.onTile
    const tx = mx * sp;
    const ty = my * sp;
    const k = p.slip ? 1 - Math.pow(p.slip, dt * 60) : 1;
    p.vx += (tx - p.vx) * k;
    p.vy += (ty - p.vy) * k;
    p.slip = 0;
    p.slowMul = null;
    let ex = 0;
    let ey = 0;
    const th = G.floor.theme;
    const tl = G.tileAt(p.x, p.y);
    if (th.onTile && (tl === T.HAZ || tl === T.SPEC)) {
      const m = G.floor.meta[Math.floor(p.y / 16) * G.floor.w + Math.floor(p.x / 16)];
      const r = th.onTile(p, tl, m, dt);
      if (r) {
        ex = r.x || 0;
        ey = r.y || 0;
      }
    }
    if (p.kbx || p.kby) {
      ex += p.kbx;
      ey += p.kby;
      p.kbx *= 0.85;
      p.kby *= 0.85;
      if (Math.abs(p.kbx) + Math.abs(p.kby) < 4) p.kbx = p.kby = 0;
    }
    G.move(p, (p.vx + ex) * dt, (p.vy + ey) * dt, 4, false);
  }
  // never leave anyone wedged inside a pit, wall or freshly closed door (knockback, blinks, doors slamming)
  if (!p.dashT && !footing(p)) {
    p.offT = (p.offT || 0) + dt;
    if (p.offT > 0.12) {
      p.offT = 0;
      const pit = G.tileAt(p.x, p.y) === T.PIT;
      let q = p.safeX != null && G.walkable(G.tileAt(p.safeX, p.safeY)) ? { x: p.safeX, y: p.safeY } : null;
      for (let r = 8; r < 200 && !q; r += 8) {
        for (let a = 0; a < 12 && !q; a++) {
          const x = p.x + Math.cos(a * 0.5236) * r;
          const y = p.y + Math.sin(a * 0.5236) * r;
          if (!blocked(x, y, 4, false) && G.roomAt(x, y)) q = { x, y };
        }
      }
      if (q) {
        p.x = q.x;
        p.y = q.y;
        p.kbx = p.kby = 0;
        if (pit) hurtPit(p);
      }
    }
  } else {
    p.offT = 0;
  }
  if (p.casting > 0) p.casting -= dt;
  // class code. d.fire called every frame while held AND p.cd.fire<=0 ; abilities on press
  const safe = (n, f) => {
    try {
      f();
    } catch (e) {
      G.err(p.cls + '.' + n, e);
    }
  };
  if (!p.dashT) {
    const F = G.kit(p, 'fire');
    if (p.noFire && !I.fire) p.noFire = false;
    if (!p.tgt) {
      for (const k of SLOTS) {
        const A = pressed(k) && ready(p, k) && G.kit(p, k);
        if (!A) continue;
        if (aimSpec(p, A) && castMode(p) !== 'quick') {
          p.tgt = { slot: k, x: p.x, y: p.y, e: null, t: 0, held: true };
          G.sfx('uiMove');
        } else {
          cast(p, k, A);
        }
        break;
      }
    } else {
      stepTarget(p, dt, pressed);
    }
    if (d.alt) safe('alt', () => stepAlt(p, d.alt, dt, pressed('alt')));
    // auto-fire goes on while an ability is being placed: it cannot be mistaken for the click that places it
    if (I.fire && (!p.tgt || I.auto) && !p.noFire && p.cd.fire <= 0 && F && F.fire) safe('fire', () => F.fire(p));
  }
  if (d.update) safe('update', () => d.update(p, dt));
  for (const [k] of perksOf(p)) {
    if (k.update) safe('perk', () => k.update(p, dt));
  }
  for (const r of p.layers || []) {
    if (r.update) safe(r.id || 'relic', () => r.update(p, dt));
  }
  // interact: nearest usable object (prompt is drawn by ui from p.near)
  p.near = null;
  let bd = 24;
  for (const o of G.objs) {
    const t = G.objTypes[o.type];
    if (!t || !t.use) continue;
    const lab = typeof t.label === 'function' ? t.label(o, p) : t.label;
    if (lab === false || lab == null) continue;
    const D = G.dist(p.x, p.y, o.x, o.y) - (t.r || 8) + 4;
    if (D < bd) {
      bd = D;
      p.near = o;
      p.nearLabel = lab;
    }
  }
  if (pressed('use') && p.near) G.toHost('use', p.near.id, p.id);
  for (const q of G.players) {
    if (q !== p && q.downed && G.dist(p.x, p.y, q.x, q.y) < 22 && I.use) {
      q.reviveLocal = (q.reviveLocal || 0) + dt;
      if (q.reviveLocal > 2) {
        q.reviveLocal = 0;
        G.cast('revive', q.id);
      }
    } else if (q !== p && q.reviveLocal > 0 && G.frame % 2) {
      q.reviveLocal = Math.max(0, q.reviveLocal - dt * 0.5);
    }
  }
  Object.assign(p.prev, I);
}
function hurtPit(p) {
  const was = p.iframes;
  p.iframes = 0;
  G.damagePlayer(p, 1, 'a long fall');
  if (!p.iframes) p.iframes = was;
  G.sfx('fall', p.x, p.y);
}
/** call from abilities whose blink could land in a wall */
G.blinkTo = (p, ang, dist) => {
  let bx = p.x;
  let by = p.y;
  for (let d = 4; d <= dist; d += 4) {
    const x = p.x + Math.cos(ang) * d;
    const y = p.y + Math.sin(ang) * d;
    const t = G.tileAt(x, y);
    if (!SHOT[t]) break;
    if (!blocked(x, y, 4, false)) {
      bx = x;
      by = y;
    }
  }
  p.x = bx;
  p.y = by;
};

// ---------- enemies (simulated on HOST; guests get snapshots) ----------
let nextId = 1;
G.newId = () => nextId++;
G.F = { ELITE: 1, BURN: 2, SLOW: 4, STUN: 8, INVULN: 16, HIDDEN: 32, MARK: 64, POISON: 128 };
/** host only. o: {elite:[affixIds], hpMul, room, owner, data}. returns enemy */
G.spawnEnemy = (type, x, y, o = {}) => {
  const d = G.enemies[type];
  if (!d) {
    G.err('spawn', new Error('unknown enemy ' + type));
    return null;
  }
  const sc = G.scale();
  const e = {
    id: G.newId(),
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    r: d.r || 7,
    face: 1,
    anim: 0,
    at: 0,
    t: 0,
    aux: 0,
    aux2: 0,
    flags: 0,
    flash: 0,
    status: {},
    room: o.room || G.roomAt(x, y),
    kbx: 0,
    kby: 0,
    spawnT: d.boss ? 0 : 0.7,
    data: o.data || {},
    elite: o.elite || null,
    parent: o.owner || 0,
  };
  const boss = d.boss
    ? (1 / (1 + 0.8 * (G.players.length - 1))) *
      (1 + 1.05 * (G.players.length - 1)) *
      [1, 2.3, 3.3, 3.9, 3.7, 3.7, 3.8][Math.min(6, G.run.floorN)]
    : 1;
  e.maxHp = e.hp = Math.round(d.hp * sc.hp * boss * (o.hpMul || 1));
  e.speed = d.speed || 40;
  if (e.elite) {
    e.flags |= 1;
    for (const a of e.elite) {
      const A = G.affixes[a];
      if (A && A.init) A.init(e);
    }
  }
  if (d.init) d.init(e);
  if (d.brain) e.co = d.brain(e);
  e.wait = e.spawnT;
  G.enemyList.push(e);
  G.emit('spawn', e);
  return e;
};
G.enemy = id => G.enemyList.find(e => e.id === id);
G.setAnim = (e, a) => {
  if (e.anim !== a) {
    e.anim = a;
    e.at = 0;
  }
};
/** nearest enemies to a point (skips HIDDEN & spawning) */
G.nearEnemy = (x, y, max = 1e9, skip) => {
  let b = null;
  let bd = max;
  for (const e of G.enemyList) {
    if (e.flags & 32 || e.spawnT > 0 || e.dead || (skip && skip.has ? skip.has(e.id) : skip === e)) {
      continue;
    }
    const d = G.dist(x, y, e.x, e.y) - e.r;
    if (d < bd) {
      bd = d;
      b = e;
    }
  }
  return b;
};
G.enemiesIn = (x, y, r) =>
  G.enemyList.filter(e => !(e.flags & 32) && !e.dead && !(e.spawnT > 0) && G.dist(x, y, e.x, e.y) < r + e.r);
/** Deal damage to an enemy FROM a player. Call on the player's owner machine only.
 *  o: {p, kb, ang, status:{burn|poison|slow|stun|mark: seconds}, noHook, noCrit, ult:false, silent} returns dealt number */
G.damageEnemy = (e, dmg, o = {}) => {
  if (!e || e.dead || e.flags & 32) return 0;
  const p = o.p;
  if (p && !p.local) return 0;
  let crit = false;
  const base = dmg;
  const foe = e.hp;
  if (p) {
    dmg *= p.stats.dmg;
    if (!o.noCrit && G.R.chance(p.stats.crit)) {
      crit = true;
      dmg *= p.stats.critMul;
    }
    if (!o.noHook) dmg = G.hook(p, 'onHit', dmg, e, { ...o, crit }) ?? dmg;
  }
  if (e.flags & 64) dmg *= 1.25;
  if (dmg > base * 2.5 && base > 0 && (dmg < foe || G.enemies[e.type].boss)) {
    dmg = base * 2.5 * Math.pow(dmg / base / 2.5, 0.55);
  }
  // stacked multipliers past x2.5 give diminishing returns
  if (e.flags & 16) {
    if (!o.silent) {
      G.float(e.x, e.y - e.r - 6, 'IMMUNE', '#889');
      G.sfx('clink', e.x, e.y);
    }
    return 0;
  }
  const raw = dmg;
  if (p) dmg *= G.dev.mult();
  e.flash = 0.08;
  if (!o.silent) {
    G.float(
      e.x + G.R.range(-5, 5),
      e.y - e.r - 4,
      String(Math.max(1, Math.round(dmg))),
      crit ? '#ffd84a' : '#fff',
      crit,
      'e' + e.id,
    );
    G.sfx(crit ? 'crit' : 'hit', e.x, e.y);
  }
  if (p) {
    p.dealt += dmg;
    if (o.ult !== false) {
      p.ult = Math.min(
        100,
        p.ult + ((raw * 0.16 * p.stats.ultGain) / G.scale().hp) * (1 + 0.8 * (G.players.length - 1)),
      );
    }
    if (p.stats.lifesteal && G.R.chance(p.stats.lifesteal)) G.healPlayer(p, 1);
  }
  G.toHost(
    'dmg',
    e.id,
    G.r2(dmg),
    G.r2((o.kb || 0) * (p ? p.stats.knock : 1)),
    G.r2(o.ang || 0),
    o.status || 0,
    p ? p.id : 0,
  );
  return dmg;
};
G.rpc.dmg = (id, dmg, kb, ang, st, pid) => {
  const e = G.enemy(id);
  if (!e || e.dead || e.flags & 16) return;
  const d = G.enemies[e.type];
  if (e.elite) {
    for (const a of e.elite) {
      const A = G.affixes[a];
      if (A && A.onHurt) {
        const r = A.onHurt(e, dmg, pid, ang);
        if (r !== undefined) dmg = r;
      }
    }
  }
  if (d.onHurt) {
    const r = d.onHurt(e, dmg, pid, ang);
    if (r !== undefined) dmg = r;
  }
  e.hp -= dmg;
  e.flash = 0.08;
  e.lastPid = pid;
  if (st) {
    for (const k in st) G.addStatus(e, k, st[k]);
  }
  if (kb && !d.boss && !d.heavy) {
    e.kbx += Math.cos(ang) * kb;
    e.kby += Math.sin(ang) * kb;
  }
  if (e.hp <= 0) G.killEnemy(e, pid);
};
G.addStatus = (e, k, s) => {
  const d = G.enemies[e.type];
  if (d.immune && d.immune.includes(k)) return;
  if (k === 'stun') {
    if (e.flags & 16 || e.t < (e.stunOk || 0)) return;
    if (d.boss) {
      s *= 0.3;
    } else if (e.elite) s *= 0.6;
    s = Math.min(s, 2.5);
    e.stunOk = e.t + s + (d.boss ? 6 : e.elite ? 2.5 : d.heavy ? 1.2 : 0.4);
  } // no stun-locks: a short immunity follows every stun
  else if (d.boss && k === 'slow') s *= 0.3;
  e.status[k] = Math.max(e.status[k] || 0, s);
};
G.killEnemy = (e, pid = 0, silent = false) => {
  if (e.dead) return;
  e.dead = true;
  e.hp = 0;
  const d = G.enemies[e.type];
  if (!silent) {
    try {
      if (d.onDeath) {
        d.onDeath(e);
      }
      if (e.elite) {
        for (const a of e.elite) {
          const A = G.affixes[a];
          if (A && A.onDeath) A.onDeath(e);
        }
      }
    } catch (x) {
      G.err('onDeath', x);
    }
  }
  G.cast('edie', e.id, e.type, Math.round(e.x), Math.round(e.y), pid, e.flags, silent ? 1 : 0);
};
G.rpc.edie = (id, type, x, y, pid, flags, silent) => {
  const e = G.enemy(id);
  const d = G.enemies[type];
  if (e) {
    e.dead = true;
    if (!silent && G.corpse) {
      try {
        G.corpse(e);
      } catch (x) {
        G.err('corpse', x);
      }
    }
  }
  G.enemyList = G.enemyList.filter(q => q.id !== id);
  if (silent) return;
  G.run.kills++;
  G.fx(d.boss ? 'bossDie' : 'die', x, y, { color: d.color, r: d.r });
  G.sfx(d.boss ? 'bossDie' : 'die', x, y);
  if (d.boss) G.shake(14);
  const p = G.player(pid);
  if (p) {
    p.kills++;
    if (p.local) G.hook(p, 'onKill', { id, type, x, y, flags, boss: !!d.boss });
  }
  G.emit('kill', { id, type, x, y, pid, flags, boss: !!d.boss, e }); // dungeon.js drops loot & counts waves here (host)
};
// ---------- boss tempo ----------
/** During a boss fight everything on the enemy side (brains, telegraphs, set pieces, bullets) runs on one faster clock, so nothing drifts apart. Steepest on the early floors; the late ones are deadly already.
 *  The clock drops back to 1 while a really big blow (2 damage, or a second or more of warning) is on its way, and while a boss is staggered. Worked out alike on every machine. */
const TEMPO = [1.2, 1.45, 1.4, 1.28, 1.2];
let heldT = -9;
const FIERCE = {
  bonecrypt_ottoline: 1.7,
  sewers_toadking: 1.55,
  rootruin_oakenhart: 1.15,
  sewers_sluice: 1.1,
  foundry_nine: 1.35,
  fungal_boss: 1.3,
  frost_halloran: 1.3,
  forge_hound: 1.7,
  sands_ibbet: 1.2,
}; // a share of the speed-up: more for bosses that are gentler by nature
G.bossUp = () => G.enemyList.find(e => !e.dead && (G.enemies[e.type] || {}).boss);
/** elites get most of the same speed-up */
const eliteUp = () => G.enemyList.some(e => e.flags & 1 && !e.dead && !(e.spawnT > 0));
G.tempo = () => {
  const e = G.run && G.bossUp();
  if (!e && G.run && eliteUp()) {
    return 1 + (TEMPO[Math.min(4, G.run.floorN)] - 1) * [0.35, 0.6, 1][G.run.diff == null ? 1 : G.run.diff];
  }
  return e
    ? 1 +
        (TEMPO[Math.min(4, G.run.floorN)] - 1) *
          [0.5, 1, 1.4][G.run.diff == null ? 1 : G.run.diff] *
          (FIERCE[e.type] || 1)
    : 1;
};
const bigBlow = s => s.team === 'e' && s.dmg > 0 && s.t < s.delay && (s.dmg > 1 || s.delay >= 1);
const clock = k => (k === 1 || (G.time < heldT && heldT < G.time + 9) || G.strikes.some(bigBlow) ? 1 : k);
/** Bosses lead their target: while a boss thinks, players stand where they will be in a moment. How far ahead changes every second and a half (sometimes not at all), so neither strolling on nor stopping always works. */
const LEAD = [0.42, 0, 0.28, 0.5, 0.12, 0.36, 0, 0.46];
function drift(dt) {
  for (const p of G.players) {
    const vx = (p.x - (p.ox == null ? p.x : p.ox)) / dt;
    const vy = (p.y - (p.oy == null ? p.y : p.oy)) / dt;
    const v = Math.hypot(vx, vy);
    const k = v > 400 ? 0 : Math.min(1, 105 / (v || 1));
    p.ox = p.x;
    p.oy = p.y;
    p.lx = (p.lx || 0) * 0.85 + vx * k * 0.15;
    p.ly = (p.ly || 0) * 0.85 + vy * k * 0.15;
  }
}
function leading(e, fn) {
  const T = LEAD[(Math.floor(e.t / 1.5) + e.id) % LEAD.length] * [0.5, 1, 1.15][G.run.diff == null ? 1 : G.run.diff];
  const was = [];
  if (T) {
    for (const p of G.players) {
      if (p.dead || p.downed || p.rooted || p.dashT > 0 || Math.hypot(p.lx || 0, p.ly || 0) < 25) {
        continue;
      }
      let q = 0;
      for (let i = 1; i <= 4; i++) {
        if (G.blocked(p.x + (p.lx * T * i) / 4, p.y + (p.ly * T * i) / 4, 4, false)) break;
        q = i / 4;
      }
      const x = p.x;
      const y = p.y;
      p.x += p.lx * T * q;
      p.y += p.ly * T * q;
      was.push([p, x, y, p.x, p.y]);
    }
  }
  try {
    fn();
  } finally {
    for (const [p, x, y, X, Y] of was) {
      if (p.x === X) p.x = x;
      if (p.y === Y) p.y = y;
    }
  } // anything that really moved a player stands
}
function stepEnemy(e, rdt, k = 1) {
  const dt = rdt;
  e.at += dt * k;
  e.t += dt * k;
  if (e.flash > 0) e.flash -= dt;
  if (!G.isHost()) return;
  const d = G.enemies[e.type];
  const st = e.status;
  if (e.spawnT > 0) {
    e.spawnT -= dt;
    return;
  }
  let fl = e.flags & ~(2 | 4 | 8 | 64);
  if (st.burn > 0) {
    fl |= 2;
    dot(e, dt, 6, 'burn');
  }
  if (st.poison > 0) {
    fl |= 128;
    dot(e, dt, 4, 'poison');
  }
  if (st.slow > 0) fl |= 4;
  if (st.stun > 0) fl |= 8;
  if (st.mark > 0) fl |= 64;
  for (const k in st) {
    st[k] -= dt;
    if (st[k] <= 0) delete st[k];
  }
  if (!(st.poison > 0)) fl &= ~128;
  e.flags = fl;
  if (e.dead) return;
  e.sm = st.slow > 0 ? 0.5 : 1;
  if (e.kbx || e.kby) {
    G.move(e, e.kbx * dt, e.kby * dt, Math.min(e.r, 7), d.fly);
    e.kbx *= 0.86;
    e.kby *= 0.86;
    if (Math.abs(e.kbx) + Math.abs(e.kby) < 3) e.kbx = e.kby = 0;
  }
  if (st.stun > 0) return;
  const sdt = dt * e.sm * k;
  const mind = () => {
    if (d.think) d.think(e, sdt);
    if (e.elite) {
      for (const a of e.elite) {
        const A = G.affixes[a];
        if (A && A.think) A.think(e, sdt);
      }
    }
    stepCo(e, sdt);
  };
  try {
    within(e.room && e.room.doors ? e.room : G.roomAt(e.x, e.y), () => {
      if (d.boss || e.elite) {
        leading(e, mind);
      } else {
        mind();
      }
    });
  } catch (x) {
    G.err('think.' + e.type, x);
  }
  // soft separation
  if (!d.boss && !d.anchored) {
    for (const o of G.enemyList) {
      if (o !== e && !G.enemies[o.type].boss) {
        const dx = e.x - o.x;
        const dy = e.y - o.y;
        const D = Math.hypot(dx, dy);
        const m = (e.r + o.r) * 0.8;
        if (D < m && D > 0.01) G.move(e, (dx / D) * 20 * dt, (dy / D) * 20 * dt, Math.min(e.r, 7), d.fly);
      }
    }
  }
}
function dot(e, dt, dps, k) {
  e['_' + k] = (e['_' + k] || 0) + dt;
  if (e['_' + k] >= 0.5) {
    e['_' + k] -= 0.5;
    const by = G.player(e.lastPid);
    const v =
      dps * 0.5 * Math.sqrt(G.scale().hp) * (1 + (e.maxHp > 400 ? 0.5 : 0)) * (by && by.local ? G.dev.mult() : 1);
    G.cast('dotn', e.id, Math.round(v), k);
    e.hp -= v;
    if (e.hp <= 0) G.killEnemy(e, e.lastPid);
  }
}
G.rpc.dotn = (id, v, k) => {
  const e = G.enemy(id);
  if (e) {
    G.float(e.x, e.y - e.r - 4, String(v), k === 'burn' ? '#ff9a3c' : '#9be04a', false, 'd' + k + id);
  }
};
/** coroutine brains: function*(e){ yield seconds; yield 0 (=next frame); yield* sub(e); } */
function stepCo(e, dt) {
  if (!e.co) return;
  e.wait = (e.wait > 0 ? e.wait : 0) - dt;
  let g = 0;
  while (e.wait <= 0 && e.co && g++ < 8) {
    const r = e.co.next(dt);
    if (r.done) {
      const d = G.enemies[e.type];
      e.co = d.brain && d.brain.loop !== false ? d.brain(e) : null;
      e.wait = 0.05;
      break;
    }
    e.wait = r.value || 0;
    if (!r.value) break;
  }
}
/** free-standing host coroutine (room events, puzzles). returns handle with .stop() */
G.coros = [];
G.start = gen => {
  const c = {
    co: gen,
    wait: 0,
    room: arena,
    stop() {
      c.dead = true;
    },
  };
  G.coros.push(c);
  return c;
};
/** boss counter exploited (host): story.js unlocks that Stoker's last page */
G.stagger = e => G.cast('stagger', e.type);
G.rpc.stagger = t => {
  heldT = G.time + 3.2;
  G.emit('stagger', t);
};
/** swap a boss's brain (e.g. phase change) */
G.setBrain = (e, gen) => {
  e.co = gen;
  e.wait = 0;
};

// ---------- AI helpers (host) ----------
const flow = new Map();
G.ai = {
  /** best target: nearest alive player or taunting minion */
  target(e) {
    let b = null;
    let bd = 1e9;
    for (const p of G.players) {
      if (p.downed || p.dead || p.stealth) continue;
      const d = G.dist(e.x, e.y, p.x, p.y);
      if (d < bd) {
        bd = d;
        b = p;
      }
    }
    for (const m of G.minions) {
      const D = G.minionTypes[m.type];
      if (D && D.taunt) {
        const d = G.dist(e.x, e.y, m.x, m.y) * 0.5;
        if (d < bd) {
          bd = d;
          b = m;
        }
      }
    }
    return b;
  },
  aim(e, lead = 0) {
    const t = G.ai.target(e);
    if (!t) return G.R.range(0, TAU);
    const d = (G.dist(e.x, e.y, t.x, t.y) / 100) * lead;
    return G.ang(e.x, e.y, t.x + (t.vx || 0) * d, t.y + (t.vy || 0) * d);
  },
  dist(e) {
    const t = G.ai.target(e);
    return t ? G.dist(e.x, e.y, t.x, t.y) : 999;
  },
  go(e, ang, sp, dt) {
    const d = G.enemies[e.type];
    if (Math.abs(Math.cos(ang)) > 0.2) e.face = Math.cos(ang) > 0 ? 1 : -1;
    const hit = G.move(e, Math.cos(ang) * sp * dt, Math.sin(ang) * sp * dt, Math.min(e.r, 7), d.fly);
    if (e.room) clampRoom(e);
    return hit;
  },
  /** path towards target around obstacles */
  chase(e, dt, sp = e.speed) {
    const t = G.ai.target(e);
    if (!t) return;
    const d = G.enemies[e.type];
    let a = G.ang(e.x, e.y, t.x, t.y);
    if (!d.fly && !clear(e, t)) {
      const n = flowDir(e, t);
      if (n != null) a = n;
    }
    G.ai.go(e, a, sp, dt);
  },
  /** keep between min and max px from target, circling */
  strafe(e, dt, min, max, sp = e.speed) {
    const t = G.ai.target(e);
    if (!t) return;
    const D = G.dist(e.x, e.y, t.x, t.y);
    const a = G.ang(e.x, e.y, t.x, t.y);
    if (e.sdir == null) e.sdir = G.R.chance(0.5) ? 1 : -1;
    if (D > max) return G.ai.chase(e, dt, sp);
    const h = G.ai.go(e, D < min ? a + Math.PI + e.sdir * 0.5 : a + e.sdir * 1.5, sp, dt);
    if (h) e.sdir *= -1;
    e.face = Math.cos(a) > 0 ? 1 : -1;
  },
  wander(e, dt, sp = e.speed * 0.5) {
    if (!(e.wt > 0)) {
      e.wt = G.R.range(0.5, 1.6);
      e.wa = G.R.range(0, TAU);
    }
    e.wt -= dt;
    if (G.ai.go(e, e.wa, sp, dt)) e.wt = 0;
  },
};
function clampRoom(e) {
  const r = e.room;
  const m = Math.min(e.r, 10);
  if (!r.w) return;
  e.x = G.clamp(e.x, r.x * 16 + m, (r.x + r.w) * 16 - m);
  e.y = G.clamp(e.y, r.y * 16 + m, (r.y + r.h) * 16 - m);
}
G.clampRoom = clampRoom;
function clear(e, t) {
  const n = Math.ceil(G.dist(e.x, e.y, t.x, t.y) / 8);
  for (let i = 1; i < n; i++) {
    if (!WALK[G.tileAt(e.x + ((t.x - e.x) * i) / n, e.y + ((t.y - e.y) * i) / n)]) return false;
  }
  return true;
}
function flowDir(e, t) {
  const r = e.room;
  if (!r || !r.w) return null;
  const key = r.id + ':' + t.id;
  let f = flow.get(key);
  const tx = Math.floor(t.x / 16) - r.x;
  const ty = Math.floor(t.y / 16) - r.y;
  if (!f || G.time - f.at > 0.35) {
    const D = new Int16Array(r.w * r.h).fill(-1);
    f = { at: G.time, D };
    flow.set(key, f);
    if (tx >= 0 && ty >= 0 && tx < r.w && ty < r.h) {
      const q = [ty * r.w + tx];
      D[q[0]] = 0;
      for (let i = 0; i < q.length; i++) {
        const c = q[i];
        const cx = c % r.w;
        const cy = (c / r.w) | 0;
        for (const [ox, oy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + ox;
          const ny = cy + oy;
          if (nx < 0 || ny < 0 || nx >= r.w || ny >= r.h) continue;
          const k = ny * r.w + nx;
          if (D[k] >= 0) continue;
          const tl = G.tile(nx + r.x, ny + r.y);
          if (!WALK[tl] || tl === T.HAZ) continue;
          D[k] = D[c] + 1;
          q.push(k);
        }
      }
    }
    if (flow.size > 40) flow.clear();
  }
  const ex = Math.floor(e.x / 16) - r.x;
  const ey = Math.floor(e.y / 16) - r.y;
  let best = null;
  let bv = 1e9;
  for (const [ox, oy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const nx = ex + ox;
    const ny = ey + oy;
    if (nx < 0 || ny < 0 || nx >= r.w || ny >= r.h) continue;
    const v = f.D[ny * r.w + nx];
    if (v < 0) continue;
    if (ox && oy && (f.D[ey * r.w + nx] < 0 || f.D[ny * r.w + ex] < 0)) continue;
    if (v < bv) {
      bv = v;
      best = [nx, ny];
    }
  }
  return best ? G.ang(e.x, e.y, (best[0] + r.x + 0.5) * 16, (best[1] + r.y + 0.5) * 16) : null;
}

// ---------- bullets (every machine simulates; damage decided by owner side) ----------
/** G.bulletKinds[id] = {sprite, r (hit radius), spin?(rad/s), orient?(rotate to heading), trail?:color, light?:color, fps?} */
G.MAX_BULLETS = 1400;
/** Spec b: {k:kind, x,y, a:angle, s:speed, acc, min, max (speed clamp), w:turn rad/s, life(s, default 6), dmg(1 for enemy), r, delay (hover before moving),
 *  bounce, pierce, home (rad/s, seeks nearest foe), end:'ring6' (spawn n-ring on expiry/wall; enemy bullets), ghost (ignores walls), pid (player bullets), sx (draw scale), sine:[amp,freq], sfx, src} */
G.rpc.shot = (team, b) => {
  spawnB(team, b);
};
function spawnB(team, b) {
  if (G.bullets.length >= G.MAX_BULLETS) {
    if (team === 'p') {
      G.bullets.shift();
    } else {
      return null;
    }
  }
  const K = G.bulletKinds[b.k] || {};
  const o = {
    team,
    k: b.k,
    x: b.x,
    y: b.y,
    a: b.a,
    s: b.s,
    acc: b.acc || 0,
    min: b.min == null ? (b.acc < 0 ? 0 : -999) : b.min,
    max: b.max || 999,
    w: b.w || 0,
    life: b.life || 6,
    dmg: b.dmg == null ? 1 : b.dmg,
    r: b.r || K.r || 3,
    delay: b.delay || 0,
    bounce: b.bounce || 0,
    pierce: b.pierce || 0,
    home: b.home || 0,
    end: b.end || null,
    ghost: b.ghost || 0,
    pid: b.pid || 0,
    sx: b.sx || 0,
    sine: b.sine || null,
    src: b.src || '',
    t: 0,
    mine: false,
    hit: null,
    on: null,
    kb: b.kb || 0,
    status: b.status || null,
    hide: b.hide || 0,
  };
  if (team === 'p') {
    const p = G.player(b.pid);
    o.mine = !!(p && p.local);
    o.p = p;
  }
  if (b.sfx) G.sfx(b.sfx, b.x, b.y);
  G.bullets.push(o);
  return o;
}
const cln = b => {
  const o = {};
  for (const k in b) {
    const v = b[k];
    if (v === undefined || typeof v === 'function' || k === 'p') continue;
    o[k] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
  }
  return o;
};
/** ordinary foes never fire from beyond the edge of everyone's screen (bosses and arenas may) */
const unseen = b => {
  const r = G.roomAt(b.x, b.y);
  if (r && (r.type === 'boss' || r.type === 'miniboss' || r.type === 'puzzle')) return false;
  for (const p of G.players) {
    if (!p.dead && Math.abs(p.x - b.x) < 236 && Math.abs(p.y - b.y) < 140) return false;
  }
  return true;
};
/** ENEMY fire (host only). scales speed by difficulty. */
G.shoot = b => {
  if (unseen(b)) return;
  b = cln(b);
  b.s *= G.scale().shotSpeed;
  if (b.dmg == null) b.dmg = 1;
  G.cast('shot', 'e', b);
};
/** PLAYER fire (owner only): b.p = player required. cb: {hit(e,bullet), end(bullet)} local callbacks. returns bullet */
G.fire = (b, cb) => {
  const p = b.p;
  b.pid = p.id;
  if (b.pierce == null) b.pierce = 0;
  b.pierce += p.stats.pierce;
  b.bounce = (b.bounce || 0) + p.stats.bounce;
  b.s *= p.stats.shotSpeed;
  b.life = (b.life || 1.2) * p.stats.range;
  if (p.stats.size !== 1) {
    b.sx = (b.sx || 1) * p.stats.size;
    b.r = (b.r || (G.bulletKinds[b.k] || {}).r || 3) * p.stats.size;
  }
  const c = cln(b);
  if (G.online()) G.net.broadcast('shot', ['p', c]);
  const o = spawnB('p', c);
  if (o) o.on = cb || null;
  return o;
};
/** Patterns — ONE network message each, expanded identically everywhere. host only.
 *  G.pat('ring', {n, ...bullet})  ring of n, starting angle a ; optional gap:[centerAngle, halfWidth] leaves a safe gap
 *  G.pat('fan',  {n, arc, ...})   n bullets across arc centred on a
 *  G.pat('line', {n, s, s2, ...}) same angle, speeds from s to s2
 *  G.pat('wall', {n, sp, ...})    n bullets side by side (sp px spacing) perpendicular to a; gapI:[i0,i1] indexes left out
 *  G.pat('spiral',{n, arms, step, dt, ...}) n volleys, dt seconds apart, arms per volley, step radians between volleys (uses delay)
 *  G.pat('rand', {n, arc, s, s2, seed}) shotgun scatter */
G.pat = (name, b) => {
  if (unseen(b)) return;
  b = cln(b);
  b.s *= G.scale().shotSpeed;
  if (b.s2) b.s2 *= G.scale().shotSpeed;
  if (name === 'rand' && b.seed == null) b.seed = G.R.i(1, 1e6);
  G.cast('pat', name, b);
};
G.rpc.pat = (name, b) => {
  const { n = 8, arc = 1, s2, sp = 14, gap, gapI, arms = 1, step = 0.2, dt = 0.08, seed, sfx, ...B } = b;
  if (sfx) G.sfx(sfx, b.x, b.y);
  const add = o => spawnB('e', { ...B, ...o });
  if (name === 'ring') {
    for (let i = 0; i < n; i++) {
      const a = b.a + (i / n) * TAU;
      if (gap && Math.abs(G.angDiff(gap[0], a)) < gap[1]) continue;
      add({ a });
    }
  } else if (name === 'fan') {
    for (let i = 0; i < n; i++) add({ a: b.a + (n > 1 ? (i / (n - 1) - 0.5) * arc : 0) });
  } else if (name === 'line') {
    for (let i = 0; i < n; i++) add({ s: G.lerp(b.s, s2 || b.s * 2, n > 1 ? i / (n - 1) : 0) });
  } else if (name === 'wall') {
    for (let i = 0; i < n; i++) {
      if (gapI && i >= gapI[0] && i <= gapI[1]) continue;
      const o = (i - (n - 1) / 2) * sp;
      add({ x: b.x - Math.sin(b.a) * o, y: b.y + Math.cos(b.a) * o });
    }
  } else if (name === 'spiral') {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < arms; j++) add({ a: b.a + i * step + (j / arms) * TAU, delay: i * dt, hide: 1 });
    }
  } else if (name === 'rand') {
    const R = G.rng(seed);
    for (let i = 0; i < n; i++) add({ a: b.a + (R.f() - 0.5) * arc, s: G.lerp(b.s, s2 || b.s, R.f()) });
  }
};
/** wipe enemy bullets in radius, everywhere */
G.clearBullets = (x, y, r) => G.cast('clr', Math.round(x), Math.round(y), Math.round(r));
G.rpc.clr = (x, y, r) => {
  for (const b of G.bullets) {
    if (b.team === 'e' && G.dist(b.x, b.y, x, y) < r) {
      b.life = 0;
      b.end = null;
      if (G.R.chance(0.4)) G.fx('pop', b.x, b.y);
    }
  }
};
/** turn enemy bullets in a cone/circle into this player's bullets (owner call). returns count */
G.reflect = (p, x, y, r, ang, arc, dmg = 6) => {
  let n = 0;
  for (const b of G.bullets) {
    if (
      b.team === 'e' &&
      b.life > 0 &&
      G.dist(b.x, b.y, x, y) < r &&
      Math.abs(G.angDiff(ang, G.ang(x, y, b.x, b.y))) < arc / 2
    ) {
      n++;
      const kx = b.x;
      const ky = b.y;
      const k = b.k;
      if (n <= 14) {
        G.fire({
          p,
          k,
          x: kx,
          y: ky,
          a: b.a + Math.PI + G.R.range(-0.15, 0.15),
          s: Math.max(150, b.s * 1.4),
          life: 1.2,
          dmg,
        });
      }
      b.life = 0;
      b.end = null;
    }
  }
  if (n) G.cast('clrc', Math.round(x), Math.round(y), Math.round(r), G.r2(ang), G.r2(arc));
  return n;
};
G.rpc.clrc = (x, y, r, ang, arc) => {
  for (const b of G.bullets) {
    if (b.team === 'e' && G.dist(b.x, b.y, x, y) < r && Math.abs(G.angDiff(ang, G.ang(x, y, b.x, b.y))) < arc / 2) {
      b.life = 0;
      b.end = null;
    }
  }
};
function stepBullets(rdt, k = 1) {
  const L = G.bullets;
  const foes = G.enemyList;
  const locals = G.locals();
  const solids = G.objs.filter(o => {
    const d = G.objTypes[o.type];
    return d && (typeof d.blockShot === 'function' ? d.blockShot(o) : d.blockShot);
  });
  for (let i = 0; i < L.length; i++) {
    const b = L[i];
    const dt = b.team === 'e' ? rdt * k : rdt;
    if (b.life <= 0) continue;
    if (b.delay > 0) {
      b.delay -= dt;
      continue;
    }
    b.t += dt;
    b.life -= dt;
    if (b.acc) b.s = G.clamp(b.s + b.acc * dt, b.min, b.max);
    if (b.w) b.a += b.w * dt;
    if (b.home) {
      let t = null;
      if (b.team === 'e') {
        let bd = 1e9;
        for (const p of G.players) {
          if (!p.downed && !p.dead) {
            const d = G.dist(p.x, p.y, b.x, b.y);
            if (d < bd) {
              bd = d;
              t = p;
            }
          }
        }
      } else {
        t = G.nearEnemy(b.x, b.y, 140, b.hit);
      }
      if (t) b.a = G.turn(b.a, G.ang(b.x, b.y, t.x, t.y), b.home * dt);
    }
    let vx = Math.cos(b.a) * b.s;
    let vy = Math.sin(b.a) * b.s;
    if (b.sine) {
      const o = Math.cos(b.t * b.sine[1]) * b.sine[0] * b.sine[1];
      vx -= Math.sin(b.a) * o;
      vy += Math.cos(b.a) * o;
    }
    const nx = b.x + vx * dt;
    const ny = b.y + vy * dt;
    if (!b.ghost && !SHOT[G.tileAt(nx, ny)]) {
      const tx = Math.floor(nx / 16);
      const ty = Math.floor(ny / 16);
      if (b.mine && G.tile(tx, ty) === T.CRACK) G.toHost('crack', tx, ty, b.dmg);
      if (b.bounce > 0) {
        b.bounce--;
        const hx = !SHOT[G.tileAt(nx, b.y)];
        const hy = !SHOT[G.tileAt(b.x, ny)];
        if (hx || !hy) vx = -vx;
        if (hy || !hx) vy = -vy;
        b.a = Math.atan2(vy, vx);
        if (b.hit) b.hit.clear();
        continue;
      }
      endB(b, true);
      continue;
    }
    b.x = nx;
    b.y = ny;
    if (b.life <= 0) {
      endB(b, false);
      continue;
    }
    let gone = false;
    for (const o of solids) {
      const d = G.objTypes[o.type];
      if (Math.abs(o.x - b.x) < (d.r || 8) + b.r && Math.abs(o.y - b.y) < (d.r || 8) + b.r) {
        if (b.mine && d.onShot) G.toHost('objshot', o.id, b.dmg, G.r2(b.a), b.pid);
        gone = true;
        break;
      }
    }
    if (gone && !b.ghost) {
      endB(b, true);
      continue;
    }
    if (b.team === 'e') {
      for (const p of locals) {
        if (!p.downed && !p.dead && p.iframes <= 0) {
          if (!b.gz && Math.abs(p.x - b.x) < 11 && Math.abs(p.y - 3 - b.y) < 11 && b.t > 0.1) {
            const q = Math.hypot(p.x - b.x, p.y - 3 - b.y);
            if (q > b.r + p.hitR && q < b.r + p.hitR + 6) graze(p, b);
          }
          const dx = p.x - b.x;
          const dy = p.y - 3 - b.y;
          const R = b.r + p.hitR;
          if (dx * dx + dy * dy < R * R) {
            G.damagePlayer(p, G.dmgOf(b.dmg), b.src || 'a stray bullet', b.a);
            if (!b.pierce) {
              b.life = 0;
              b.end = null;
            }
            break;
          }
        }
      }
    } else {
      for (let j = 0; j < foes.length; j++) {
        const e = foes[j];
        if (e.dead || e.flags & 32 || e.spawnT > 0 || (b.hit && b.hit.has(e.id))) continue;
        const dx = e.x - b.x;
        const dy = e.y - b.y;
        const R = b.r + e.r;
        if (dx * dx + dy * dy < R * R) {
          if (b.mine) {
            G.damageEnemy(e, b.dmg, { p: b.p, kb: b.kb || 30, ang: b.a, status: b.status, bullet: b });
            if (b.on && b.on.hit) {
              try {
                b.on.hit(e, b);
              } catch (x) {
                G.err('bhit', x);
              }
            }
          } else {
            e.flash = 0.06;
          }
          G.fx('spark', b.x, b.y, { color: (G.bulletKinds[b.k] || {}).trail });
          if (b.pierce > 0) {
            b.pierce--;
            (b.hit = b.hit || new Set()).add(e.id);
          } else {
            b.life = 0;
            if (b.mine && b.on && b.on.end) b.on.end(b);
            break;
          }
        }
      }
    }
  }
  let w = 0;
  for (let i = 0; i < L.length; i++) {
    if (L[i].life > 0) L[w++] = L[i];
  }
  L.length = w;
}
function endB(b, wall) {
  b.life = 0;
  if (b.mine && b.on && b.on.end) {
    try {
      b.on.end(b);
    } catch (x) {
      G.err('bend', x);
    }
  }
  if (b.team === 'e' && b.end) {
    const n = +b.end.replace(/\D/g, '') || 6;
    const back = wall ? 4 : 0;
    for (let i = 0; i < n; i++) {
      spawnB('e', {
        k: b.k,
        x: b.x - Math.cos(b.a) * back,
        y: b.y - Math.sin(b.a) * back,
        a: b.a + (i / n) * TAU,
        s: Math.max(45, b.s * 0.6),
        life: 4,
        r: b.r * 0.8,
        dmg: b.dmg,
        src: b.src,
      });
    }
  } else if (wall) {
    G.fx(b.team === 'e' ? 'spark' : 'wallhit', b.x, b.y, { color: (G.bulletKinds[b.k] || {}).trail, a: b.a });
  }
}

// ---------- strikes: telegraphed areas, beams, lingering zones ----------
/** G.strike({team:'e'|'p'|'a', shape:'circle'|'ring'|'line'|'cone'|'rect', x,y, r (circle outer), r2 (ring inner), len,w,ang (line/cone/rect), arc (cone),
 *   delay (telegraph s), active (s, default .12), tick (0 = once per target; else re-hit interval), dmg, style:'blast'|'beam'|'fire'|'ice'|'poison'|'shock'|'holy'|'void'|'slash'|'none', color,
 *   status, kb, pid (team p/a), follow: entityId (enemy id, or 'p'+playerId), spin (rad/s for ang), heal (team a, half-hearts per tick), buff:[id,dur] (team a, or team e debuff), src, sfx, slowMul})
 *  team e: hurts players. team p: hurts enemies (call on owner). team a: helps players. */
G.strike = s => {
  s = cln(s);
  if (!s.sid) s.sid = G.newId() + (G.net ? '-' + G.net.myPeer : '');
  G.cast('strike', s);
  return s.sid;
};
G.rpc.strike = s => {
  s.t = 0;
  s.active = s.active || 0.12;
  s.delay = s.delay || 0;
  s.ang = s.ang || 0;
  s.done = {};
  s.style = s.style || 'blast';
  if (s.team !== 'e') {
    s.p = G.player(s.pid);
    s.mine = !!(s.p && s.p.local);
  }
  G.strikes.push(s);
};
G.stopStrike = sid => G.cast('unstrike', sid);
G.rpc.unstrike = sid => {
  G.strikes = G.strikes.filter(s => s.sid !== sid);
};
G.inStrike = (s, x, y, r) => {
  const dx = x - s.x;
  const dy = y - s.y;
  const d = Math.hypot(dx, dy);
  if (s.shape === 'ring') return d < s.r + r && d > s.r2 - r;
  if (s.shape === 'cone') {
    return (
      d < s.len + r &&
      (d < r || Math.abs(G.angDiff(s.ang, Math.atan2(dy, dx))) < s.arc / 2 + Math.asin(Math.min(1, r / d)))
    );
  }
  if (s.shape === 'line' || s.shape === 'rect') {
    const c = Math.cos(s.ang);
    const n = Math.sin(s.ang);
    const u = dx * c + dy * n;
    const v = -dx * n + dy * c;
    return s.shape === 'line'
      ? u > -r && u < s.len + r && Math.abs(v) < s.w / 2 + r
      : Math.abs(u) < s.len / 2 + r && Math.abs(v) < s.w / 2 + r;
  }
  return d < s.r + r;
};
function stepStrikes(rdt, k = 1) {
  for (const s of G.strikes) {
    const dt = s.team === 'e' ? rdt * k : rdt;
    s.t += dt;
    if (s.spin) s.ang += s.spin * dt;
    if (s.follow) {
      const f =
        typeof s.follow === 'string'
          ? G.player(isNaN(+s.follow.slice(1)) ? s.follow.slice(1) : +s.follow.slice(1)) || G.player(s.follow.slice(1))
          : G.enemy(s.follow);
      if (f) {
        s.x = f.x;
        s.y = f.y;
        if (s.followAim) s.ang = f.aim || 0;
      } else {
        s.t = 1e9;
      }
    }
    if (s.t < s.delay) continue;
    if (!s.fired) {
      s.fired = true;
      if (s.sfx) G.sfx(s.sfx, s.x, s.y);
      if (s.style === 'blast' && !s.quiet) {
        G.fx('blast', s.x, s.y, { r: s.r || 16, color: s.color });
        G.shake(2);
      }
    }
    if (s.t > s.delay + s.active) {
      s.dead = true;
      continue;
    }
    const ok = id => {
      const l = s.done[id];
      if (l === undefined || (s.tick && s.t - l >= s.tick)) {
        s.done[id] = s.t;
        return true;
      }
      return false;
    };
    if (s.team === 'p') {
      if (s.mine) {
        for (const e of G.enemyList) {
          if (!(e.flags & 32) && !(e.spawnT > 0) && !e.dead && G.inStrike(s, e.x, e.y, e.r) && ok(e.id)) {
            G.damageEnemy(e, s.dmg || 0, {
              p: s.p,
              kb: s.kb || 0,
              ang: s.shape === 'circle' ? G.ang(s.x, s.y, e.x, e.y) : s.ang,
              status: s.status,
              strike: true,
              ult: !s.isUlt,
            });
          }
        }
        if (!s.objs) {
          s.objs = true;
          G.hitObjs(s, s.dmg || 1, s.p);
        }
      }
    } else {
      const R = s.team === 'e' ? G.roomAt(s.x, s.y) : null;
      const shut = sealed(R);
      for (const p of G.players) {
        if (
          p.local &&
          !(shut && G.heldIn(p) !== R) &&
          !p.downed &&
          !p.dead &&
          G.inStrike(s, p.x, p.y, s.team === 'e' ? p.hitR : 5)
        ) {
          if (s.team === 'e') {
            if (s.slowMul) p.slowMul = s.slowMul;
            if (s.dmg && p.iframes <= 0 && ok(p.id)) {
              G.damagePlayer(p, s.env ? s.dmg : G.dmgOf(s.dmg), s.src || 'an explosion', s.ang);
              if (s.kb) {
                const a = G.ang(s.x, s.y, p.x, p.y);
                p.kbx = Math.cos(a) * s.kb;
                p.kby = Math.sin(a) * s.kb;
              }
            }
            if (s.buff) G.buffPlayer(p, s.buff[0], s.buff[1]);
          } else if (ok(p.id)) {
            if (s.heal) G.healPlayer(p, s.heal);
            if (s.buff) G.buffPlayer(p, s.buff[0], s.buff[1]);
          }
        }
      }
    }
  }
  G.strikes = G.strikes.filter(s => !s.dead);
}
/** melee/strike hits on shootable objects and cracked walls inside a strike shape (owner machine) */
G.hitObjs = (s, dmg, p) => {
  for (const o of G.objs) {
    const d = G.objTypes[o.type];
    if (d && d.onShot && G.inStrike(s, o.x, o.y, d.r || 8)) {
      G.toHost('objshot', o.id, dmg, G.r2(s.ang || 0), p ? p.id : 0);
    }
  }
  const R = Math.ceil(((s.r || s.len || 16) + 16) / 16);
  const cx = Math.floor(s.x / 16);
  const cy = Math.floor(s.y / 16);
  if (R < 14) {
    for (let j = -R; j <= R; j++) {
      for (let i = -R; i <= R; i++) {
        if (G.tile(cx + i, cy + j) === T.CRACK && G.inStrike(s, (cx + i + 0.5) * 16, (cy + j + 0.5) * 16, 8)) {
          G.toHost('crack', cx + i, cy + j, dmg);
        }
      }
    }
  }
};
const cracks = {};
G.on('floor', () => {
  for (const k in cracks) delete cracks[k];
});
G.rpc.crack = (x, y, dmg) => {
  if (G.tile(x, y) !== T.CRACK) return;
  const k = x + ',' + y;
  cracks[k] = (cracks[k] || 0) + 1;
  G.castFx('crumb', x * 16 + 8, y * 16 + 8);
  if (cracks[k] >= 3) {
    const go = (a, b) => {
      if (G.tile(a, b) !== T.CRACK) return;
      G.setTile(a, b, T.FLOOR);
      G.castFx('rubble', a * 16 + 8, b * 16 + 8);
      go(a + 1, b);
      go(a - 1, b);
      go(a, b + 1);
      go(a, b - 1);
    };
    go(x, y);
    G.castSfx('crumble', x * 16, y * 16);
    G.emit('secretOpen', x, y);
  }
};

// ---------- objects (host-owned; state replicated) ----------
/** G.objTypes[type] = {r, solid(bool|fn), blockShot(bool|fn), draw(ctx,o), light?, init(o), update(o,dt) HOST, tick(o,dt) every machine (visual), use(o,p) HOST, label (string|fn(o,p)->string|false), onShot(o,dmg,ang,pid) HOST, onTouch(o,p) HOST, flat (draw under actors), top} */
G.addObj = (type, x, y, s = {}, room = null) => {
  const id = G.newId();
  G.cast('obj+', id, type, G.r2(x), G.r2(y), s, room ? room.id : -1);
  return G.obj(id);
}; // host
G.rpc['obj+'] = (id, type, x, y, s, rid) => {
  if (G.obj(id)) return;
  const o = { id, type, x, y, dx: x, dy: y, s: { ...s }, t: 0, room: rid >= 0 ? G.floor.rooms[rid] : null };
  G.objs.push(o);
  const d = G.objTypes[type];
  if (d && d.init) d.init(o);
};
G.obj = id => G.objs.find(o => o.id === id);
/** merge into o.s; x/y keys move it (drawn position o.dx,o.dy tweens). host */
G.setObj = (o, patch) => G.cast('obj', o.id, patch);
G.rpc.obj = (id, patch) => {
  const o = G.obj(id);
  if (!o) return;
  const { x, y, ...s } = patch;
  if (x != null) o.x = x;
  if (y != null) o.y = y;
  Object.assign(o.s, s);
  const d = G.objTypes[o.type];
  if (d && d.onState) d.onState(o, patch);
};
G.delObj = o => {
  if (o) G.cast('obj-', o.id);
};
G.rpc['obj-'] = id => {
  G.objs = G.objs.filter(o => o.id !== id);
};
G.rpc.use = (id, pid) => {
  const o = G.obj(id);
  const p = G.player(pid);
  if (o && p) {
    const d = G.objTypes[o.type];
    if (d.use) d.use(o, p);
  }
};
G.rpc.objshot = (id, dmg, ang, pid) => {
  const o = G.obj(id);
  if (o) {
    const d = G.objTypes[o.type];
    if (d.onShot) d.onShot(o, dmg, ang, pid);
  }
};
function stepObjs(dt) {
  const host = G.isHost();
  for (const o of G.objs.slice()) {
    const d = G.objTypes[o.type];
    if (!d) continue;
    o.t += dt;
    const k = 1 - Math.pow(0.75, dt * 60);
    o.dx += (o.x - o.dx) * k;
    o.dy += (o.y - o.dy) * k;
    if (Math.abs(o.x - o.dx) < 0.3) o.dx = o.x;
    if (Math.abs(o.y - o.dy) < 0.3) o.dy = o.y;
    try {
      if (d.tick) d.tick(o, dt);
      if (host) {
        if (d.onTouch) {
          for (const p of G.players) {
            if (!p.downed && !p.dead && Math.abs(p.x - o.x) < (d.r || 8) + 5 && Math.abs(p.y - o.y) < (d.r || 8) + 5) {
              d.onTouch(o, p);
            }
          }
        }
        if (d.update) d.update(o, dt);
      }
    } catch (e) {
      G.err('obj.' + o.type, e);
    }
  }
}

// ---------- minions (turrets, pets, decoys; simulated by the summoning player's machine) ----------
/** G.minionTypes[type] = {update(m,p,dt) owner, draw(ctx,m), taunt, r, end(m,p)}. m: {id,type,pid,x,y,aim,life,t,data} */
G.addMinion = (p, type, x, y, life = 10, data = {}) => {
  const id = G.newId() + '.' + p.id;
  G.cast('min+', id, type, p.id, G.r2(x), G.r2(y), life, data);
  return G.minions.find(m => m.id === id);
};
G.rpc['min+'] = (id, type, pid, x, y, life, data) => {
  const p = G.player(pid);
  G.minions.push({ id, type, pid, x, y, aim: 0, life, t: 0, data, mine: !!(p && p.local) });
};
G.delMinion = m => G.cast('min-', m.id);
G.rpc['min-'] = id => {
  G.minions = G.minions.filter(m => m.id !== id);
};
function stepMinions(dt) {
  for (const m of G.minions.slice()) {
    m.t += dt;
    m.life -= dt;
    if (!m.mine) continue;
    const d = G.minionTypes[m.type];
    const p = G.player(m.pid);
    if (!d) continue;
    if (d.update) {
      try {
        d.update(m, p, dt);
      } catch (e) {
        G.err('minion.' + m.type, e);
      }
    }
    if (m.life <= 0) {
      if (d.end) d.end(m, p);
      G.delMinion(m);
    }
  }
}

// ---------- contact damage ----------
function stepTouch() {
  for (const p of G.players) {
    if (!p.local || p.downed || p.dead || p.iframes > 0) continue;
    for (const e of G.enemyList) {
      const d = G.enemies[e.type];
      const tv = typeof d.touch === 'function' ? d.touch(e) : d.touch;
      if (tv === 0 || e.flags & (32 | 8) || e.spawnT > 0 || (!d.boss && e.t < 1)) continue;
      if (G.dist(p.x, p.y, e.x, e.y) < e.r * 0.75 + p.hitR + 1) {
        const a = G.ang(e.x, e.y, p.x, p.y);
        if (hurt(p, G.dmgOf(tv || 1), d.name, a)) {
          p.kbx = Math.cos(a) * 140;
          p.kby = Math.sin(a) * 140;
        }
        break;
      }
    }
  }
}

// ---------- main step ----------
G.step = dt => {
  G.time += dt;
  G.frame++;
  if (!G.floor) return;
  if (G.state === 'play') G.run.time += dt;
  for (const p of G.players) stepPlayer(p, dt);
  const K = G.tempo();
  const k = clock(K);
  const edt = dt * k;
  if (G.isHost()) drift(dt);
  for (const e of G.enemyList.slice()) stepEnemy(e, dt, k);
  if (G.isHost()) {
    for (const c of G.coros) {
      if (c.dead) continue;
      c.wait -= edt;
      if (c.wait <= 0) {
        try {
          const r = c.room ? within(c.room, () => c.co.next(edt)) : c.co.next(edt);
          if (r.done) {
            c.dead = true;
          } else {
            c.wait = r.value || 0;
          }
        } catch (e) {
          c.dead = true;
          G.err('coro', e);
        }
      }
    }
    G.coros = G.coros.filter(c => !c.dead);
    if (G.updateRooms) {
      try {
        G.updateRooms(dt);
      } catch (e) {
        G.err('rooms', e);
      }
    }
  }
  if (G.floor.theme.update) {
    try {
      const e = G.bossUp();
      within(e && G.roomAt(e.x, e.y), () => G.floor.theme.update(edt));
    } catch (e) {
      G.err('theme', e);
    }
  } // every machine (visual ambience; gate gameplay with G.isHost())
  stepBullets(dt, K);
  stepStrikes(dt, k);
  stepObjs(edt);
  stepMinions(dt);
  stepTouch();
  G.stepFx(dt);
};

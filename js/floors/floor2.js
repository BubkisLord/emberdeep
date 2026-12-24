// floor2.js — "The Works": Clockwork Foundry, Fungal Hollow, Sunless Library.
// Brains run on the host; everything a draw() reads is replicated (anim, at, aux, aux2, hp, x, y).
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const HALF = PI / 2;
  const DARK = '#150c14';
  const NOOUT = { outline: false, ox: 0, oy: 0 };
  const hsh = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0; // same hash as render.js so glows sit on baked decor
  const isW = t => t === T.WALL || t === T.CRACK || t === T.ILLUS || t === T.VOID;
  // ---------- paint helpers. ramp = [dark, mid, light, highlight] ----------
  const ball = (px, cx, cy, rx, ry, r) => {
    px.ell(cx, cy, rx, ry, r[0]);
    px.ell(cx - 0.6, cy - 0.8, rx - 1, ry - 1, r[1]);
    if (rx > 2.5) px.ell(cx - rx * 0.28, cy - ry * 0.32, rx * 0.55, ry * 0.5, r[2]);
    if (r[3] && rx > 3) px(cx - rx * 0.5, cy - ry * 0.55, Math.max(1, rx * 0.25), 1, r[3]);
  };
  const box = (px, x, y, w, h, r) => {
    px(x, y, w, h, r[1]);
    px(x, y, w, 1, r[2]);
    px(x, y, 1, h, r[2]);
    px(x, y + h - 1, w, 1, r[0]);
    px(x + w - 1, y, 1, h, r[0]);
    if (r[3]) px(x, y, 1, 1, r[3]);
  };
  const gearShape = (px, cx, cy, R, teeth, rot, r, hole = R * 0.3) => {
    for (let i = 0; i < teeth; i++) {
      const a = rot + (i / teeth) * TAU;
      px.line(
        cx,
        cy,
        cx + Math.cos(a) * R,
        cy + Math.sin(a) * R,
        i / teeth < 0.5 ? r[0] : r[1],
        Math.max(2, (R * 0.32) | 0),
      );
    }
    ball(px, cx, cy, R * 0.8, R * 0.8, r);
    if (hole >= 1) px.disc(cx, cy, hole, DARK);
  };
  // ---------- brain helpers (host) ----------
  /** run fn(dt, elapsed) every frame for t seconds; fn may return true to stop early */
  function* during(t, fn) {
    for (let q = 0; q < t; ) {
      const d = (yield 0) || 0;
      q += d;
      if (fn && fn(d, q) === true) return true;
    }
    return false;
  }
  const room = e => {
    const r = e.room && e.room.w ? e.room : { x: Math.floor(e.x / 16) - 12, y: Math.floor(e.y / 16) - 7, w: 24, h: 14 };
    return {
      r,
      x0: r.x * 16,
      y0: r.y * 16,
      x1: (r.x + r.w) * 16,
      y1: (r.y + r.h) * 16,
      w: r.w * 16,
      h: r.h * 16,
      cx: (r.x + r.w / 2) * 16,
      cy: (r.y + r.h / 2) * 16,
    };
  };
  const inside = (e, x, y, m = 14) => {
    const A = room(e);
    return { x: G.clamp(x, A.x0 + m, A.x1 - m), y: G.clamp(y, A.y0 + m, A.y1 - m) };
  };
  const glide = (e, x, y, sp, dt) => {
    const d = G.dist(e.x, e.y, x, y);
    if (d < 2) return true;
    const k = Math.min(1, (sp * dt) / d);
    if (Math.abs(x - e.x) > 4) e.face = x > e.x ? 1 : -1;
    e.x += (x - e.x) * k;
    e.y += (y - e.y) * k;
    return d < 4;
  };
  const face = e => {
    const t = G.ai.target(e);
    if (t) e.face = t.x > e.x ? 1 : -1;
  };
  const adds = e => G.enemyList.filter(o => o.parent === e.id && !o.dead);
  const summon = (e, type, n, max, R = 50) => {
    for (let i = 0, k = adds(e).length; i < n && k < max; i++, k++) {
      const a = G.R.range(0, TAU);
      const p = inside(e, e.x + Math.cos(a) * R, e.y + Math.sin(a) * R, 20);
      if (G.blocked(p.x, p.y, 7, false)) continue;
      G.spawnEnemy(type, p.x, p.y, { room: e.room, owner: e.id });
      G.castFx('spawn', p.x, p.y, { color: G.enemies[type].color });
    }
  };
  /** boss strike: remembered, so it can be cancelled when the boss dies */
  const bs = (e, s) => {
    const id = G.strike({ team: 'e', dmg: 1, src: G.enemies[e.type].name, ...s });
    (e.data.sids = e.data.sids || []).push(id);
    if (e.data.sids.length > 60) e.data.sids.shift();
    return id;
  };
  /** temporary arena tiles: only ever replaces FLOOR, never near a player or object, always restored (even if the boss is removed silently) */
  const arena = e => {
    if (e.data.arena) return e.data.arena;
    const old = new Map();
    const f = G.floor;
    const A = (e.data.arena = {
      set(x, y, t, m = 0, margin = 26) {
        const k = x + ',' + y;
        const had = old.get(k);
        if (!had && G.tile(x, y) !== T.FLOOR) return false;
        const X = x * 16 + 8;
        const Y = y * 16 + 8;
        if (!G.walkable(t)) {
          if (G.players.some(p => !p.dead && Math.abs(p.x - X) < margin && Math.abs(p.y - Y) < margin)) {
            return false;
          }
          if (G.objs.some(o => Math.abs(o.x - X) < 17 && Math.abs(o.y - Y) < 17)) return false;
          if (Math.abs(e.x - X) < 26 && Math.abs(e.y - Y) < 26) return false;
        }
        if (!had) old.set(k, { x, y, m: f.meta[y * f.w + x] || 0 });
        G.setTile(x, y, t, m);
        return true;
      },
      has: (x, y) => old.has(x + ',' + y),
      tiles: () => [...old.values()],
      undo(q) {
        if (old.delete(q.x + ',' + q.y) && G.floor === f) G.setTile(q.x, q.y, T.FLOOR, q.m);
      },
      clear() {
        for (const q of [...old.values()]) A.undo(q);
      },
    });
    G.start(
      (function* () {
        while (!e.dead && G.floor === f && G.enemyList.includes(e)) {
          for (const q of A.tiles()) {
            if (
              !G.walkable(G.tile(q.x, q.y)) &&
              G.players.some(p => !p.dead && Math.abs(p.x - q.x * 16 - 8) < 11 && Math.abs(p.y - q.y * 16 - 8) < 11)
            ) {
              A.undo(q);
              G.castFx('crumb', q.x * 16 + 8, q.y * 16 + 8);
            }
          }
          yield 0.1;
        }
        A.clear();
      })(),
    );
    return A;
  };
  const bossOver = e => {
    G.cast('f2end', 0);
    for (const s of e.data.sids || []) G.stopStrike(s);
    if (e.data.arena) e.data.arena.clear();
    G.clearBullets(e.x, e.y, 700);
    for (const o of adds(e)) G.killEnemy(o);
  };
  /** pick attacks from a shuffled bag so nothing repeats back to back */
  const bag = (e, list) => {
    const d = e.data;
    if (!d.bag || !d.bag.length || d.bagN !== list.length) {
      d.bag = G.R.shuffle(list);
      d.bagN = list.length;
      if (d.bag[d.bag.length - 1] === d.last && d.bag.length > 1) d.bag.reverse();
    }
    return (d.last = d.bag.pop());
  };
  const inv = (e, on) => {
    if (on) {
      e.flags |= 16;
    } else {
      e.flags &= ~16;
    }
  };
  const D = (c, spr, f, x, y, o, m) => G.draw(c, spr, f, x, y, m ? { ...o, ...m } : o);
  // ---------- bullet kinds ----------
  const kind = (id, w, h, n, fn, o) => {
    G.paint('bk_' + id, w, h, n, fn, { outline: false });
    G.bulletKinds[id] = { sprite: 'bk_' + id, ...o };
  };
  // ---------- shared theme tools ----------
  /** tiles with glowing baked art near the camera, refreshed a few times a second. spec: {decor:{i:[r,col,dx,dy,alpha]}, face:{…}, haz:[…]} */
  const glowList = (id, spec) => {
    let list = [];
    let at = -1;
    let fl = null;
    return () => {
      if (fl === G.floor && Math.abs(G.time - at) < 0.25) return list;
      at = G.time;
      fl = G.floor;
      list = [];
      const f = G.floor;
      const th = f.theme;
      if (th.id !== id || !f.seen) return list;
      const X0 = Math.floor(G.cam.x / 16) - 22;
      const Y0 = Math.floor(G.cam.y / 16) - 13;
      const nf = G.sprites[th.tiles.wallFace].frames.length;
      for (let y = Y0; y < Y0 + 27; y++) {
        for (let x = X0; x < X0 + 45; x++) {
          const t = G.tile(x, y);
          if (!t || x < 0 || y < 0 || !f.seen[y * f.w + x]) continue;
          const h = hsh(x, y);
          let g = null;
          if (t === T.WALL) {
            if (!isW(G.tile(x, y + 1)) && spec.face) g = spec.face[h % 7 < 4 ? 0 : h % nf];
          } else if (t === T.FLOOR) {
            if (spec.decor && h % 100 < th.decorDensity) g = spec.decor[(h >>> 7) % th.decor.length];
          } else if (t === T.HAZ && (x + y) % 2 === 0) {
            g = spec.haz;
          } else if (t === T.SPEC) g = spec.spec;
          if (g) {
            list.push({
              x: x * 16 + 8 + (g[2] || 0),
              y: y * 16 + 8 + (g[3] || 0),
              r: g[0],
              col: g[1],
              a: g[4] || 0.3,
              h,
            });
          }
        }
      }
      return list;
    };
  };
  /** autotiled pool: 16 neighbour masks (N1 E2 S4 W8 = exposed) × nf frames */
  const pool = (name, nf, cols, extra) =>
    G.paint(
      name,
      16,
      16,
      16 * nf,
      (px, i) => {
        const m = i % 16;
        const f = (i / 16) | 0;
        const N = m & 1;
        const E = m & 2;
        const S = m & 4;
        const W = m & 8;
        const ins = (x, y) => {
          const w = v => 1.6 + Math.sin(v * 0.9 + 1) * 0.9;
          if (N && y < w(x)) return false;
          if (S && 15 - y < w(x + 5)) return false;
          if (W && x < w(y)) return false;
          if (E && 15 - x < w(y + 5)) return false;
          const c = (a, b, q, s) => a && b && q + s < 7;
          return !(c(N, W, x, y) || c(N, E, 15 - x, y) || c(S, W, x, 15 - y) || c(S, E, 15 - x, 15 - y));
        };
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            if (!ins(x, y)) continue;
            const out = (a, b) => a >= 0 && a < 16 && b >= 0 && b < 16 && !ins(a, b);
            const top = out(x, y - 1) || (N && y === 0);
            const rim = top || out(x - 1, y) || out(x + 1, y) || out(x, y + 1);
            px(x, y, 1, 1, top ? cols[3] : rim ? cols[2] : N && y < 6 ? cols[4] || cols[0] : cols[0]);
          }
        }
        extra(px, f, ins, m);
      },
      NOOUT,
    );
  const mask = (x, y, t) =>
    (G.tile(x, y - 1) !== t ? 1 : 0) |
    (G.tile(x + 1, y) !== t ? 2 : 0) |
    (G.tile(x, y + 1) !== t ? 4 : 0) |
    (G.tile(x - 1, y) !== t ? 8 : 0);
  const tileDraw = (c, name, i, x, y) => {
    const s = G.sprites[name];
    c.drawImage(s.frames[i % s.frames.length], x * 16, y * 16);
  };
  /** ambient screen-wrapped motes: calls fn(x, y, i, t) with world coords, no particle objects */
  const motes = (n, ox, oy, vx, vy, fn) => {
    const W = G.view.w + 60;
    const H = G.view.h + 60;
    const t = G.time;
    for (let i = 0; i < n; i++) {
      const k = 0.6 + ((i * 37) % 10) / 12;
      const X = (i * 173.3 + t * vx * k - ((ox * 1) % W)) % W;
      const Y = (i * 97.7 + t * vy * k - ((oy * 1) % H)) % H;
      fn(Math.round(ox - 30 + ((X + W * 2) % W)), Math.round(oy - 30 + ((Y + H * 2) % H)), i, t);
    }
  };
  /** breakable prop */
  const breakable = (id, o) => {
    G.objTypes[id] = {
      r: 7,
      solid: true,
      blockShot: true,
      init(q) {
        q.hp = o.hp || 2;
      },
      onShot(q) {
        if (q.gone) return;
        q.hp--;
        if (q.hp > 0) {
          G.setObj(q, { hit: (q.s.hit || 0) + 1 });
          G.castSfx('hit', q.x, q.y);
          return;
        }
        q.gone = true;
        G.delObj(q);
        G.castFx(id, q.x, q.y);
        G.castSfx(o.sfx || 'crumble', q.x, q.y);
        if (o.burst) o.burst(q);
        if (G.dropLoot && G.R.chance(o.loot == null ? 0.3 : o.loot)) {
          G.dropLoot(q.x, q.y, { gold: G.R.i(1, 3) });
        }
      },
      onState(q) {
        q.shakeT = 0.15;
      },
      tick(q, dt) {
        if (q.shakeT > 0) q.shakeT -= dt;
        if (o.tick) o.tick(q, dt);
      },
      draw(c, q) {
        o.draw(c, q, Math.round(q.dx + (q.shakeT > 0 ? Math.sin(G.time * 80) : 0)), Math.round(q.dy));
      },
      light: o.light,
    };
    G.fxTypes[id] = (x, y) => G.burst(x, y, 16, o.cols, 85, 0.6, { grav: 130 });
  };
  /** big sprites: a soft hit flash instead of a full white-out (sustained fire would strobe) */
  const soft = (c, spr, f, x, y, o, m = {}) => {
    G.draw(c, spr, f, x, y, { ...o, ...m, flash: false });
    if (o.flash) G.draw(c, spr, f, x, y, { ...o, ...m, alpha: 0.32 * (m.alpha == null ? 1 : m.alpha) });
  };
  /** floor emblem baked look for boss rooms */
  const rug = (c, spr, alpha) => {
    // cut into runs of plain floor so shelves, belts and pillars stay on top
    const r = G.floor.rooms.find(q => q.type === 'boss');
    if (!r || !r.seen) return;
    const im = G.sprites[spr].frames[0];
    const X = Math.round((r.x + r.w / 2) * 16 - im.width / 2);
    const Y = Math.round((r.y + r.h / 2) * 16 - im.height / 2);
    if (Math.abs(X + im.width / 2 - G.cam.x) > 460 || Math.abs(Y + im.height / 2 - G.cam.y) > 330) {
      return;
    }
    c.globalAlpha = alpha;
    for (let y = r.y; y < r.y + r.h; y++) {
      const y0 = Math.max(Y, y * 16);
      const y1 = Math.min(Y + im.height, y * 16 + 16);
      if (y1 <= y0) continue;
      for (let x = r.x; x < r.x + r.w; ) {
        if (G.tile(x, y) !== T.FLOOR) {
          x++;
          continue;
        }
        const s = x;
        while (x < r.x + r.w && G.tile(x, y) === T.FLOOR) x++;
        const x0 = Math.max(X, s * 16);
        const x1 = Math.min(X + im.width, x * 16);
        if (x1 > x0) c.drawImage(im, x0 - X, y0 - Y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
      }
    }
    c.globalAlpha = 1;
  };
  const ev = n => !G.paused && G.frame % n === 0; // for particles spawned from draw()
  const SRC = {
    foundry_cog: 'loose clockwork',
    foundry_rivet: 'a hot rivet',
    foundry_saw: 'a returning sawblade',
    gold: 'stopped time',
    fungal_spore: 'a stinging spore',
    fungal_seed: 'a thrown seed',
    fungal_glob: 'a ripe spore-sac',
    library_let0: 'strong language',
    library_let1: 'fine print',
    library_let2: 'a harsh word',
    library_let3: 'a run-on sentence',
    library_page: 'a paper cut',
    library_blot: 'spilled ink',
    library_tomeb: 'a hardback',
  };
  const pat = (n, b) => G.pat(n, { src: SRC[b.k], ...b });
  const shoot = b => G.shoot({ src: SRC[b.k], ...b });
  // =====================================================================================================
  //  ACTS — big physical set pieces (clock hands, carriages, page turns…). The host casts one message; every machine plays the same timeline and
  //  feeds LOCAL invisible strikes to the core, so things hit exactly where they are drawn and perfect dodges still count.
  //  ACT[k] = {dur, step(a,dt), under(c,a,px), over(c,a,px)}    a: {k,id,eid,t,…params}
  // =====================================================================================================
  const ACT = {};
  let acts = [];
  let ties = [];
  let grabs = [];
  const act = (e, k, o = {}) => {
    const id = G.newId();
    const q = { k, id, eid: e.id };
    for (const i in o) q[i] = typeof o[i] === 'number' ? Math.round(o[i] * 1000) / 1000 : o[i];
    G.cast('f2act', q);
    return id;
  };
  G.rpc.f2act = a => {
    if (!ACT[a.k]) return;
    a.t = 0;
    a.S = [];
    if (a.dur == null) a.dur = ACT[a.k].dur || 3;
    acts.push(a);
    if (ACT[a.k].init) ACT[a.k].init(a);
  };
  const dropAct = a => {
    for (const s of a.S) s.t = 1e9;
    if (ACT[a.k].end) ACT[a.k].end(a);
  };
  G.rpc.f2end = id => {
    acts = acts.filter(a => {
      if (id && a.id !== id) return true;
      dropAct(a);
      return false;
    });
    if (!id) {
      ties = [];
      for (const g of grabs) letGo(g);
      grabs = [];
    }
  };
  const endAct = id => {
    if (id) G.cast('f2end', id);
  };
  let lN = 0; /** a strike that exists only on this machine; mutate the returned object to move it */
  const lst = (a, o) => {
    const s = {
      team: 'e',
      sid: 'L' + ++lN,
      dmg: 1,
      style: 'none',
      src: (G.enemies[(G.enemy(a.eid) || {}).type] || {}).name,
      ...o,
    };
    G.rpc.strike(s);
    a.S.push(s);
    return s;
  };
  const drawActs = (c, over) => {
    const px = G.pen(c);
    const k = over ? 'over' : 'under';
    for (const a of acts) {
      const f = ACT[a.k][k];
      if (!f) continue;
      c.save();
      try {
        f(c, a, px);
      } catch (e) {
        G.err('act.' + a.k, e);
      }
      c.restore();
    }
    drawTies(c, over, px);
  };
  G.on('floor', () => {
    for (const g of grabs) letGo(g);
    acts = [];
    ties = [];
    grabs = [];
  });
  // red telegraphs in the house style, for things the core does not draw
  const tellBox = (c, x, y, ang, len, w, k) => {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.globalAlpha = 0.16 + 0.08 * Math.sin(G.time * 24);
    c.fillStyle = '#ff2a4a';
    c.fillRect(0, -w / 2, len, w);
    c.globalAlpha = 0.34;
    c.fillRect(0, (-w / 2) * k, len, w * k);
    c.globalAlpha = 0.9;
    c.strokeStyle = '#ff5a6a';
    c.strokeRect(0, -w / 2, len, w);
    c.restore();
  };
  const tellRing = (c, x, y, r, k, sq = 1) => {
    c.globalAlpha = 0.18 + 0.08 * Math.sin(G.time * 24);
    c.fillStyle = '#ff2a4a';
    c.beginPath();
    c.ellipse(x, y, r, r * sq, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 0.34;
    c.beginPath();
    c.ellipse(x, y, r * k, r * k * sq, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 0.9;
    c.strokeStyle = '#ff5a6a';
    c.beginPath();
    c.ellipse(x, y, r, r * sq, 0, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
  };
  const ease = k => {
    k = G.clamp(k, 0, 1);
    return k * k * (3 - 2 * k);
  };
  // ---------- ties: a thread or bandage between two things ('p<id>', 'o<id>', 'e<id>'). Dash while it is taut to snap it ----------
  const refPos = r => {
    const id = +r.slice(1);
    const q = r[0] === 'p' ? G.player(id) : r[0] === 'o' ? G.obj(id) : G.enemy(id);
    return q && !q.dead && !(r[0] === 'p' && q.downed) ? q : null;
  };
  G.rpc.f2tie = t => {
    t.t = 0;
    ties.push(t);
  };
  G.rpc.f2untie = (id, how) => {
    const t = ties.find(q => q.id === id);
    if (!t) return;
    ties = ties.filter(q => q !== t);
    if (how) {
      for (const r of [t.a, t.b]) {
        const p = refPos(r);
        if (p) G.fx('pop', p.x, p.y - 6);
      }
    }
  };
  G.rpc.f2snap = id => {
    if (G.isHost() && ties.some(t => t.id === id)) {
      G.castSfx('slash', 0, 0);
      G.cast('f2untie', id, 1);
    }
  };
  G.rpc.f2snap.guest = a => typeof a[0] === 'number';
  const tie = (e, a, b, o) => {
    const id = G.newId();
    G.cast('f2tie', { id, a, b, eid: e.id, len: 60, dur: 5, reel: 0, kind: 'thread', ...o });
    return id;
  };
  const stepTies = dt => {
    for (const t of ties) {
      t.t += dt;
      if (t.reel) t.len = Math.max(14, t.len - t.reel * dt);
      const A = refPos(t.a);
      const B = refPos(t.b);
      if (!A || !B || t.t > t.dur) {
        t.dead = 1;
        continue;
      }
      for (const [p, o, r] of [
        [A, B, t.a],
        [B, A, t.b],
      ]) {
        if (r[0] !== 'p' || !p.local) continue;
        const d = G.dist(p.x, p.y, o.x, o.y);
        if (p.dashT > 0) {
          if (d > t.len * 0.7 && !t.asked) {
            t.asked = 1;
            G.toHost('f2snap', t.id);
          }
          continue;
        }
        if (d > t.len) {
          const m = Math.min(d - t.len, 190 * dt);
          G.move(p, ((o.x - p.x) / d) * m, ((o.y - p.y) / d) * m, 4, false);
        }
      }
    }
    ties = ties.filter(t => !t.dead);
  };
  const drawTies = (c, over, px) => {
    if (over) return;
    for (const t of ties) {
      const A = refPos(t.a);
      const B = refPos(t.b);
      if (!A || !B) continue;
      const d = G.dist(A.x, A.y, B.x, B.y);
      const slack = G.clamp(1 - d / t.len, 0, 1) * 16;
      const n = Math.max(2, Math.ceil(d / 4));
      const taut = d > t.len * 0.9;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const x = A.x + (B.x - A.x) * k + (taut ? Math.sin(G.time * 40 + i) : 0);
        const y = A.y - 5 + (B.y - A.y) * k + Math.sin(k * PI) * slack;
        if (t.kind === 'bandage') {
          px(x - 2, y - 2, 5, 6, DARK);
          px(x - 2, y - 1, 5, 4, i % 3 ? '#f2ead0' : '#cdb784');
        } else {
          px(x - 1, y - 1, 3, 3, DARK);
          px(x, y, 2, 1, (i + ((G.time * 20) | 0)) % 6 ? '#ff8ad8' : '#ffd04a');
        }
      }
      if (taut) {
        for (const r of [t.a, t.b]) {
          const p = r[0] === 'p' && refPos(r);
          if (p && G.frame % 20 < 12) {
            G.text(c, 'DASH!', Math.round(p.x), Math.round(p.y) - 26, '#fff4c0', 'c');
          }
        }
      }
    }
  };
  // ---------- grabs: the host decides, the victim's own machine holds itself in place. Mash dash to wriggle; friends can beat you loose ----------
  const letGo = g => {
    const p = G.player(g.pid);
    if (p && p.local && p.rooted) p.rooted = false;
  };
  G.rpc.f2grab = (pid, eid, dur, ox, oy) => {
    grabs = grabs.filter(g => g.pid !== pid);
    grabs.push({ pid, eid, dur, ox, oy, t: 0, w: 0 });
    G.shake(4);
  };
  G.rpc.f2free = (pid, dmg, ang, src) => {
    const g = grabs.find(q => q.pid === pid);
    if (g) {
      letGo(g);
      grabs = grabs.filter(q => q !== g);
    }
    const p = G.player(pid);
    if (!p) return;
    if (p.local) {
      p.iframes = 0;
      if (dmg) {
        G.damagePlayer(p, G.dmgOf(dmg), src, ang);
      } else {
        p.iframes = 0.7;
      }
      p.kbx = Math.cos(ang) * 260;
      p.kby = Math.sin(ang) * 260;
    }
  };
  G.rpc.f2wrig = pid => {
    const g = grabs.find(q => q.pid === pid);
    if (g) g.w++;
  };
  G.rpc.f2wrig.guest = (a, pid) => a[0] === pid;
  const stepGrabs = dt => {
    for (const g of grabs) {
      g.t += dt;
      const p = G.player(g.pid);
      const e = G.enemy(g.eid);
      if (!p || !e || g.t > g.dur + 1 || p.downed) {
        g.dead = 1;
        letGo(g);
        continue;
      }
      if (p.local) {
        p.rooted = true;
        p.iframes = Math.max(p.iframes, 0.1);
        p.x += (e.x + e.face * g.ox - p.x) * Math.min(1, dt * 18);
        p.y += (e.y + g.oy - p.y) * Math.min(1, dt * 18);
        if (p.input.dash && !g.was) G.toHost('f2wrig', p.id);
        g.was = p.input.dash;
      }
    }
    grabs = grabs.filter(g => !g.dead);
  };
  const drawGrabs = c => {
    for (const g of grabs) {
      const p = G.player(g.pid);
      if (!p) continue;
      const x = Math.round(p.x + Math.sin(G.time * 50) * 1.5);
      const y = Math.round(p.y);
      if (p.local) G.text(c, 'MASH DASH!', x, y - 34, G.frame % 16 < 8 ? '#fff' : '#ffd04a', 'c');
      const k = G.clamp(1 - g.t / g.dur, 0, 1);
      c.fillStyle = DARK;
      c.fillRect(x - 13, y - 24, 26, 4);
      c.fillStyle = '#ff5a4a';
      c.fillRect(x - 12, y - 23, Math.round(24 * k), 2);
    }
  };
  /** who is standing inside a grab right now? (host) */
  const inReach = (x, y, r) =>
    G.alive().find(
      p => !(p.iframes > 0) && !(p.dashT > 0) && !grabs.some(g => g.pid === p.id) && G.dist(p.x, p.y, x, y) < r,
    );
  /** hold a caught player, then hurt them (2) unless freed. Returns true if the bite landed. */
  function* hold(e, p, o = {}) {
    const dur = o.dur || 1.2;
    const d = e.data;
    d.hold = { pid: p.id, dmg: 0 };
    G.cast('f2grab', p.id, e.id, dur, o.ox || 0, o.oy || 0);
    G.castSfx(o.sfx || 'slam', e.x, e.y);
    let ok = true;
    yield* during(dur, dt => {
      if (o.move) o.move(dt);
      const g = grabs.find(q => q.pid === p.id);
      if (!g || g.w >= 5 || d.hold.dmg > e.maxHp * 0.02) {
        ok = false;
        return true;
      }
    });
    d.hold = null;
    const a = G.R.range(0, TAU);
    G.cast('f2free', p.id, ok ? 2 : 0, G.r2(e.face > 0 ? a * 0.2 : PI + a * 0.2), o.src || G.enemies[e.type].name);
    G.castSfx(ok ? 'crit' : 'slash', e.x, e.y);
    if (!ok) G.castFx('library_say', p.x, p.y - 24, { s: 'FREE!', col: '#a8f0b8' });
    return ok;
  }
  /** every boss routes damage through this so friends can break a hold */
  const tally = (e, dmg, pid) => {
    const h = e.data.hold;
    if (h && pid !== h.pid) h.dmg += dmg;
  };
  const stepActs = dt => {
    for (const a of acts) {
      a.t += dt;
      try {
        if (ACT[a.k].step) ACT[a.k].step(a, dt);
      } catch (e) {
        G.err('act.' + a.k, e);
        a.dur = 0;
      }
      if (a.S.length > 12) a.S = a.S.filter(s => !s.dead);
      if (a.t > a.dur) {
        dropAct(a);
        a.dead = 1;
      }
    }
    acts = acts.filter(a => !a.dead);
    stepTies(dt);
    stepGrabs(dt);
  };
  /** leap along an arc: the draw code reads height from anim time. Host moves the ground point. */
  const leap = function* (e, x, y, T, anim) {
    G.setAnim(e, anim);
    const sx = e.x;
    const sy = e.y;
    if (Math.abs(x - sx) > 4) e.face = x > sx ? 1 : -1;
    yield* during(T, (dt, q) => {
      const k = Math.min(1, q / T);
      e.x = G.lerp(sx, x, k);
      e.y = G.lerp(sy, y, k);
    });
    e.x = x;
    e.y = y;
  };
  const lead = (e, k = 0.3) => {
    const t = G.ai.target(e);
    return t ? { x: t.x + (t.vx || 0) * k, y: t.y + (t.vy || 0) * k, t } : { x: e.x, y: e.y, t: null };
  };
  /** an expanding shock ring on the ground: dash through it */
  ACT.shock = {
    dur: 1.2,
    init(a) {
      a.s = lst(a, { shape: 'ring', x: a.x, y: a.y, r: 8, r2: 0, active: 9, dmg: 1, tick: 0.9 });
      G.shake(5);
    },
    step(a) {
      a.R = (a.r0 || 14) + a.t * (a.v || 170);
      a.s.r = a.R + 4;
      a.s.r2 = a.R - 5;
      if (a.R > (a.max || 170)) a.dur = 0;
    },
    under(c, a, px) {
      const k = 1 - a.R / (a.max || 170);
      const n = Math.ceil(a.R * 0.9);
      for (let i = 0; i < n; i++) {
        const g = (i / n) * TAU;
        const w = Math.sin(i * 7.3) * 2;
        const x = a.x + Math.cos(g) * (a.R + w);
        const y = a.y + Math.sin(g) * (a.R + w);
        px(x - 2, y - 1, 5, 5, a.c1 || '#6e3d18');
        px(x - 1, y - 2, 3, 4, a.c0 || '#ffc04a');
        if (i % 3 === 0) px(x, y - 4 * k - 2, 1, 3, '#fff');
      }
    },
  };
  /** gimmick countered: everything stops, the boss sags for t seconds (its onHurt gives +50% while in that anim) */
  function* stagger(e, anim, say, t = 3.2) {
    const d = e.data;
    for (const s of d.sids || []) G.stopStrike(s);
    d.sids = [];
    d.bagged = 0;
    d.hold = null;
    G.cast('f2end', 0);
    G.clearBullets(e.x, e.y, 700);
    e.flags &= ~(16 | 32);
    G.setAnim(e, anim);
    d.staggers = (d.staggers || 0) + 1;
    d.lastStag = e.t;
    G.stagger(e);
    G.castFx('f2_stagger', e.x, e.y, { s: say });
    G.castSfx('shatter', e.x, e.y);
    G.castSfx('chime', e.x, e.y);
    yield t;
  }
  G.fxTypes.f2_stagger = (x, y, o) => {
    G.shake(6);
    for (const [r, w] of [
      [70, 3],
      [46, 2],
    ]) {
      G.part({ x, y: y - 14, shape: 'ring', r0: 8, r1: r, life: 0.55, col: '#ffe9a8', size: w });
    }
    G.burst(x, y - 14, 30, ['#ffe9a8', '#fff', '#ffb34a'], 130, 0.9);
    G.float(x, y - 66, o.s || 'STAGGERED', '#ffe9a8', true);
  };
  const daze = (px, x, y, t) => {
    for (let i = 0; i < 4; i++) {
      const a = t * 3.2 + i * HALF;
      const X = x + Math.cos(a) * 17;
      const Y = y + Math.sin(a) * 5;
      px(X - 1, Y, 3, 1, '#ffe9a8');
      px(X, Y - 1, 1, 3, '#fff');
    }
  };
  const phase = e => {
    const h = e.hp / e.maxHp;
    return h > 0.66 ? 1 : h > 0.33 ? 2 : 3;
  };

  // =====================================================================================================
  //  CLOCKWORK FOUNDRY — brass on verdigris steel, white steam, belts that move you, vents on a timer
  // =====================================================================================================
  {
    const BR = ['#6e3d18', '#b8782a', '#e8b04a', '#fff0b0'];
    const CU = ['#5e2618', '#a5492a', '#d97a48', '#ffc89a'];
    const IR = ['#1e2226', '#3b444a', '#66757a', '#b4c8c8'];
    const VG = ['#17403c', '#2c7468', '#55b098', '#b4f0d4'];
    const HOT = ['#8a2410', '#e0561c', '#ffa53a', '#fff2b0'];
    // ---- tiles ----
    G.paint(
      'foundry_floor',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, '#2b383a');
        px(0, 0, 16, 1, '#354547');
        px(0, 0, 1, 16, '#354547');
        px(0, 15, 16, 1, '#202b2d');
        px(15, 0, 1, 16, '#202b2d');
        for (const [a, b] of [
          [2, 2],
          [13, 2],
          [2, 13],
          [13, 13],
        ]) {
          px(a, b, 1, 1, '#50676a');
          px(a, b + 1, 1, 1, '#1d2729');
        }
        if (f === 1) {
          for (let j = 0; j < 4; j++) {
            px(3, 4 + j * 2.5, 10, 1, '#12191b');
            px(3, 5 + j * 2.5, 10, 1, '#3c4e50');
          }
        }
        if (f === 2) {
          for (let j = 0; j < 4; j++) {
            for (let i = 0; i < 4; i++) {
              const o = (i + j) % 2;
              px(3 + i * 3, 3 + j * 3, o ? 2 : 1, o ? 1 : 2, '#3b4d4f');
            }
          }
        }
        if (f === 3) {
          px.ell(9, 9, 4, 3, '#222c30');
          px.ell(8, 8, 2, 1, '#28343a');
          px(7, 7, 2, 1, '#4b5f70');
        }
        if (f === 4) {
          px(3, 3, 10, 1, '#3f5254');
          px(3, 3, 1, 10, '#3f5254');
          px(3, 12, 10, 1, '#1d2729');
          px(12, 3, 1, 10, '#1d2729');
          px(7, 7, 2, 2, '#7a5224');
          px(7, 7, 1, 1, '#a87434');
        }
        if (f === 5) {
          px.line(3, 11, 8, 6, '#223032');
          px.line(8, 6, 12, 5, '#223032');
          px(4, 11, 2, 1, '#3b4d4f');
        }
      },
      NOOUT,
    );
    G.paint(
      'foundry_top',
      16,
      16,
      4,
      (px, f) => {
        px(0, 0, 16, 16, '#1b1512');
        px(0, 0, 16, 1, '#241c17');
        px(0, 0, 1, 16, '#241c17');
        if (f === 1) {
          px(6, 0, 4, 16, '#2a1f17');
          px(6, 0, 1, 16, '#3d2c1e');
        }
        if (f === 2) {
          px(3, 3, 2, 2, '#33261b');
          px(11, 11, 2, 2, '#33261b');
        }
        if (f === 3) {
          px(0, 6, 16, 4, '#2a1f17');
          px(0, 6, 16, 1, '#3d2c1e');
          px(7, 5, 3, 6, '#33251a');
        }
      },
      NOOUT,
    );
    const plate = px => {
      px(0, 0, 16, 16, '#6b431d');
      px(0, 0, 16, 2, '#d79b45');
      px(0, 2, 16, 1, '#8f5c26');
      px(0, 3, 1, 10, '#83552a');
      px(15, 3, 1, 10, '#4a2d15');
      px(0, 12, 16, 1, '#4a2d15');
      px(0, 13, 16, 3, '#2a1a10');
      px(0, 13, 16, 1, '#8f5c26');
      for (const x of [2, 13]) {
        px(x, 4, 1, 1, '#eab860');
        px(x, 10, 1, 1, '#eab860');
      }
    };
    G.paint(
      'foundry_face',
      16,
      16,
      7,
      (px, f) => {
        plate(px);
        if (f === 1) {
          ball(px, 8, 8, 5, 5, BR);
          px.disc(8, 8, 3, '#f2ead0');
          px(8, 6, 1, 3, '#a02818');
          px(6, 8, 1, 1, '#443');
          px(10, 8, 1, 1, '#443');
        }
        if (f === 2) {
          for (const x of [3, 7, 11]) {
            px(x, 0, 3, 13, '#5e2618');
            px(x, 0, 2, 13, '#a5492a');
            px(x, 0, 1, 13, '#d97a48');
            px(x - 1, 5, 5, 2, '#e8b04a');
          }
        }
        if (f === 3) {
          px(4, 3, 8, 9, DARK);
          px(5, 4, 6, 7, '#e0561c');
          px(5, 6, 6, 4, '#ffa53a');
          px(6, 7, 4, 2, '#fff2b0');
          for (const x of [6, 9]) px(x, 4, 1, 7, '#4a2d15');
          px(4, 3, 8, 1, '#e8b04a');
        }
        if (f === 4) gearShape(px, 8, 8, 6, 8, 0.2, VG, 1.5);
        if (f === 5) {
          px(0, 5, 16, 4, '#17403c');
          px(0, 5, 16, 3, '#2c7468');
          px(0, 5, 16, 1, '#55b098');
          px(5, 4, 3, 6, '#b8782a');
          px(5, 4, 1, 6, '#e8b04a');
        }
        if (f === 6) {
          for (let j = 0; j < 3; j++) {
            px(4, 4 + j * 3, 8, 1, DARK);
            px(4, 5 + j * 3, 8, 1, '#b8782a');
          }
        }
      },
      NOOUT,
    );
    G.paint(
      'foundry_pit',
      16,
      16,
      4,
      (px, f) => {
        px(0, 0, 16, 16, '#0a0706');
        if (f) {
          gearShape(px, f * 5, 14 - f * 2, 8, 9, f, ['#150e0a', '#1c130d', '#261a10', '#33220f'], 2);
        }
      },
      NOOUT,
    );
    G.paint(
      'foundry_vent',
      16,
      16,
      3,
      (px, f) => {
        px(1, 1, 14, 14, '#171c1e');
        px(1, 1, 14, 1, '#b8782a');
        px(1, 1, 1, 14, '#b8782a');
        px(1, 14, 14, 1, '#6e3d18');
        px(14, 1, 1, 14, '#6e3d18');
        const g = ['#0a0d0e', '#d8481c', '#fff2d0'][f];
        for (let i = 0; i < 4; i++) {
          px(3 + i * 3, 3, 2, 10, g);
          px(3 + i * 3, 3, 1, 10, ['#232b2e', '#ffa53a', '#ffffff'][f]);
        }
      },
      NOOUT,
    );
    G.paint(
      'foundry_belt',
      16,
      16,
      4,
      (px, f) => {
        px(0, 0, 16, 16, '#17191b');
        px(0, 0, 16, 2, '#b8782a');
        px(0, 0, 16, 1, '#e8b04a');
        px(0, 14, 16, 2, '#6e3d18');
        px(0, 14, 16, 1, '#b8782a');
        for (let k = -1; k < 3; k++) {
          const x = k * 8 + f * 2;
          for (let j = 0; j < 5; j++) {
            px(x + j, 3 + j, 3, 1, j < 1 ? '#6b7a45' : '#a9b85a');
            px(x + j, 12 - j, 3, 1, j < 1 ? '#6b7a45' : '#a9b85a');
          }
        }
        px(0, 2, 16, 1, '#0c0d0e');
        px(0, 13, 16, 1, '#0c0d0e');
      },
      { ...NOOUT, fps: 9 },
    );
    G.paint(
      'foundry_low',
      16,
      16,
      2,
      (px, f) => {
        px(1, 2, 14, 13, DARK);
        box(px, 2, 3, 12, 7, f ? VG : BR);
        px(2, 10, 12, 4, f ? '#17403c' : '#6e3d18');
        px(3, 11, 10, 1, f ? '#2c7468' : '#b8782a');
        if (f) {
          px(5, 5, 6, 3, '#17403c');
          px(6, 6, 4, 1, '#b4f0d4');
        } else {
          px(7, 3, 2, 7, '#6e3d18');
          px(6, 5, 4, 3, '#fff0b0');
          px(7, 6, 2, 1, '#6e3d18');
        }
      },
      NOOUT,
    );
    G.paint(
      'foundry_crack',
      16,
      16,
      1,
      px => {
        px.line(7, 1, 9, 5, '#160d08');
        px.line(9, 5, 5, 8, '#160d08');
        px.line(5, 8, 8, 13, '#160d08');
        px.line(9, 5, 13, 8, '#160d08');
        px(8, 5, 3, 2, '#160d08');
        px(10, 4, 1, 1, '#eef');
        px(4, 9, 2, 1, '#eef');
      },
      NOOUT,
    );
    G.paint(
      'foundry_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#2a1a10');
        for (let i = 0; i < 4; i++) {
          px(i * 4, 0, 3, 16, '#b8782a');
          px(i * 4, 0, 1, 16, '#e8b04a');
          px(i * 4 + 2, 0, 1, 16, '#6e3d18');
        }
        px(0, 6, 16, 4, '#3b444a');
        px(0, 6, 16, 1, '#66757a');
        ball(px, 8, 8, 3, 3, HOT);
      },
      NOOUT,
    );
    G.paint(
      'foundry_decor',
      16,
      16,
      6,
      (px, f) => {
        if (f === 0) gearShape(px, 7, 9, 4, 7, 0.3, ['#4a3018', '#7a5224', '#a87434'], 1);
        if (f === 1) {
          px(3, 6, 1, 2, '#a87434');
          px(4, 6, 2, 1, '#d9a048');
          px(9, 10, 2, 1, '#8a9a9c');
          px(11, 4, 1, 1, '#a87434');
          px(6, 12, 1, 1, '#8a9a9c');
        }
        if (f === 2) {
          px(0, 7, 16, 3, '#17403c');
          px(0, 7, 16, 2, '#24584f');
          px(0, 7, 16, 1, '#3a8a78');
          px(6, 6, 4, 5, '#7a5224');
          px(6, 6, 4, 1, '#d9a048');
        }
        if (f === 3) {
          px.ell(8, 9, 5, 3, '#151d20');
          px.ell(7, 8, 3, 1, '#38506a');
        }
        if (f === 4) {
          px.line(3, 4, 7, 11, '#66757a');
          px(2, 3, 3, 2, '#8a9a9c');
          px(7, 11, 2, 2, '#8a9a9c');
        }
        if (f === 5) {
          for (let i = 0; i < 4; i++) px(3 + i, 11 - i * 2, 7, 1, i % 2 ? '#a87434' : '#7a5224');
        }
      },
      NOOUT,
    );
    const vent = (x, y) => {
      const p = (G.time + (((x >> 2) + (y >> 2)) % 3) * 1.1) % 3.3;
      return p < 1.9 ? 0 : p < 2.6 ? 1 : 2;
    }; // idle 1.9s, glow .7s, steam .7s
    G.paint(
      'foundry_puff',
      12,
      12,
      3,
      (px, f) => {
        const r = [3, 4.5, 5.5][f];
        px.disc(6, 6, r, ['#ffffff', '#dfe9ea', '#a9b9bc'][f]);
        px.disc(5, 5, r * 0.6, '#ffffff');
        if (f === 2) px.disc(7, 7, 2, '#c4d2d4');
      },
      { outline: false },
    );
    G.paint(
      'foundry_shadowgear',
      144,
      144,
      1,
      px => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          px.line(72, 72, 72 + Math.cos(a) * 68, 72 + Math.sin(a) * 68, '#000', 13);
        }
        px.disc(72, 72, 56, '#000');
      },
      { outline: false },
    );
    {
      const s = G.sprites.foundry_shadowgear.frames[0];
      const x = s.getContext('2d');
      x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        G.pen(x).disc(72 + Math.cos(a) * 34, 72 + Math.sin(a) * 34, 13, '#000');
      }
      G.pen(x).disc(72, 72, 9, '#000');
    }
    // ---- props ----
    G.paint(
      'foundry_crate',
      16,
      18,
      1,
      px => {
        box(px, 1, 2, 14, 7, BR);
        px(1, 9, 14, 8, '#6e3d18');
        px(2, 9, 12, 7, '#935c22');
        px(1, 9, 14, 1, '#4a2a12');
        px.line(3, 10, 12, 15, '#b8782a', 2);
        px.line(12, 10, 3, 15, '#b8782a', 2);
        for (const x of [2, 13]) {
          px(x, 3, 1, 1, '#fff0b0');
          px(x, 15, 1, 1, '#e8b04a');
        }
      },
      { oy: 12 },
    );
    G.paint(
      'foundry_boiler',
      16,
      22,
      2,
      (px, f) => {
        ball(px, 8, 13, 7, 8, f ? HOT : CU);
        px(2, 9, 12, 1, '#e8b04a');
        px(2, 16, 12, 1, '#b8782a');
        px(6, 1, 4, 5, '#3b444a');
        px(6, 1, 1, 5, '#66757a');
        px(5, 0, 6, 2, '#66757a');
        px.disc(8, 13, 3, '#f2ead0');
        px.line(8, 13, f ? 10 : 6, 12, '#a02818');
        px(3, 20, 3, 2, '#1e2226');
        px(10, 20, 3, 2, '#1e2226');
      },
      { oy: 16 },
    );
    G.paint(
      'foundry_lamp',
      12,
      26,
      2,
      (px, f) => {
        px(5, 10, 2, 13, '#66757a');
        px(6, 10, 1, 13, '#3b444a');
        px(3, 22, 6, 2, '#3b444a');
        px(3, 22, 6, 1, '#66757a');
        px(2, 1, 8, 2, '#e8b04a');
        px(2, 9, 8, 2, '#b8782a');
        px(3, 3, 6, 6, '#ffa53a');
        px(4, 3 + f, 4, 5 - f, '#fff2b0');
        px(2, 3, 1, 6, '#6e3d18');
        px(9, 3, 1, 6, '#6e3d18');
      },
      { oy: 22 },
    );
    breakable('foundry_crate', {
      cols: ['#e8b04a', '#b8782a', '#55b098'],
      sfx: 'clink',
      draw: (c, q, x, y) => G.draw(c, 'foundry_crate', 0, x, y),
    });
    breakable('foundry_boiler', {
      hp: 3,
      cols: ['#fff', '#d97a48', '#e8b04a'],
      sfx: 'steam',
      loot: 0.15,
      draw: (c, q, x, y) => G.draw(c, 'foundry_boiler', q.s.hit >= 2 && G.time % 0.2 < 0.1 ? 1 : 0, x, y),
      tick(q) {
        if (q.s.hit && Math.random() < 0.12 * q.s.hit) {
          G.part({ x: q.x, y: q.y - 18, vx: Math.random() * 10 - 5, vy: -30, life: 0.6, col: '#e8f0f0', size: 2 });
        }
      },
      burst(q) {
        G.castFx('foundry_steam', q.x, q.y, { n: 14, r: 34 });
        G.strike({
          team: 'e',
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 34,
          delay: 0.45,
          dmg: 1,
          style: 'blast',
          color: '#eaf4f4',
          src: 'a bursting boiler',
        });
        G.start(
          (function* () {
            yield 0.45;
            for (const e of G.enemiesIn(q.x, q.y, 36)) {
              G.rpc.dmg(e.id, 30 * G.scale().hp, 120, G.ang(q.x, q.y, e.x, e.y), 0, 0);
            }
          })(),
        );
      },
    });
    G.objTypes.foundry_lamp = {
      r: 5,
      solid: true,
      light: 56,
      draw: (c, o) => G.draw(c, 'foundry_lamp', Math.sin(G.time * 13 + o.id) > 0.6 ? 1 : 0, o.dx, o.dy),
    };
    G.fxTypes.foundry_steam = (x, y, o) => {
      for (let i = 0; i < (o.n || 6); i++) {
        const a = Math.random() * TAU;
        const s = (o.r || 16) * 1.6 * Math.random();
        G.part({
          x: x + (Math.random() - 0.5) * 8,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - (o.up || 14),
          life: 0.5 + Math.random() * 0.5,
          shape: 'spr',
          spr: 'foundry_puff',
          f: (Math.random() * 3) | 0,
          drag: 2,
        });
      }
    };
    G.fxTypes.foundry_cogs = (x, y, o) =>
      G.burst(x, y, o.n || 8, ['#e8b04a', '#fff0b0', '#66757a'], 100, 0.6, { grav: 200, size: 2 });
    // ---- bullets ----
    kind(
      'foundry_cog',
      13,
      13,
      2,
      (px, f) => {
        px.disc(6.5, 6.5, 6, DARK);
        for (let i = 0; i < 6; i++) {
          const a = ((i + f * 0.5) / 6) * TAU;
          px(6 + Math.cos(a) * 4.4, 6 + Math.sin(a) * 4.4, 2, 2, '#ff8a2a');
        }
        px.disc(6.5, 6.5, 3.6, '#ffc04a');
        px.disc(6.5, 6.5, 2, '#fff6d0');
        px(6, 6, 1, 1, '#a04010');
      },
      { r: 3.6, fps: 8 },
    );
    kind(
      'foundry_rivet',
      11,
      7,
      1,
      px => {
        px(0, 1, 11, 5, DARK);
        px(1, 0, 8, 7, DARK);
        px(1, 2, 9, 3, '#ff6a2a');
        px(3, 1, 5, 5, '#ff9a3a');
        px(4, 2, 5, 3, '#fff0c0');
      },
      { r: 2.6, orient: true },
    );
    kind(
      'foundry_saw',
      21,
      21,
      2,
      (px, f) => {
        px.disc(10.5, 10.5, 10, DARK);
        for (let i = 0; i < 9; i++) {
          const a = ((i + f * 0.5) / 9) * TAU;
          px.line(10.5, 10.5, 10.5 + Math.cos(a) * 9, 10.5 + Math.sin(a) * 9, '#ff7a3a', 2);
        }
        px.disc(10.5, 10.5, 7, '#ffd8b0');
        px.disc(10.5, 10.5, 5, '#c8d4d4');
        px(8, 6, 3, 1, '#fff');
        px.disc(10.5, 10.5, 2, '#8a2410');
      },
      { r: 7, fps: 20 },
    );

    // ---- enemies ----

    G.enemies.foundry_ticker = {
      name: 'Gearmite',
      floor: 2,
      hp: 20,
      speed: 118,
      r: 7,
      cost: 1,
      color: '#e8b04a',
      anims: [
        { spr: 'foundry_ticker', fps: 16 },
        { spr: 'foundry_ticker_wind', fps: 10 },
        { spr: 'foundry_ticker_bonk', fps: 6 },
      ],
      *brain(e) {
        // winds itself up in front of you, then can barely steer
        G.setAnim(e, 1);
        face(e);
        G.castSfx('gear', e.x, e.y);
        yield G.R.range(0.6, 0.95);
        let a = G.ai.aim(e, 0.5);
        G.setAnim(e, 0);
        const bonk = yield* during(G.R.range(1.1, 1.6), dt => {
          a = G.turn(a, G.ai.aim(e), 1.5 * dt);
          return G.ai.go(e, a, e.speed, dt);
        });
        if (bonk) {
          G.setAnim(e, 2);
          G.castFx('foundry_cogs', e.x, e.y, { n: 4 });
          G.castSfx('clink', e.x, e.y);
          yield 0.7;
        }
      },
    };

    G.enemies.foundry_spitter = {
      name: 'Furnace Drone',
      floor: 2,
      hp: 34,
      speed: 36,
      r: 9,
      cost: 2,
      color: '#d97a48',
      light: 24,
      anims: [{ spr: 'foundry_tot', fps: 7 }, { spr: 'foundry_tot_hot', fps: 14 }, { spr: 'foundry_tot_fire' }],
      draw(c, e, o) {
        const A = this.anims[e.anim];
        const sh = e.anim === 1 ? Math.sin(G.time * 70) * 1.2 : 0;
        if (e.anim === 1 && ev(5)) {
          G.fx('foundry_steam', e.x - e.face * 5, e.y - 18, { n: 1, r: 4, up: 26 });
        }
        D(c, A.spr, e.at * (A.fps || 1), e.x + sh, e.y + 4, o);
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.3, 2), dt => G.ai.strafe(e, dt, 70, 125));
        G.setAnim(e, 1);
        face(e);
        G.castSfx('steam', e.x, e.y);
        yield 0.65;
        G.setAnim(e, 2);
        const a = G.ai.aim(e);
        for (let i = 0; i < 3; i++) {
          pat('fan', {
            k: 'foundry_rivet',
            x: e.x + e.face * 9,
            y: e.y - 3,
            a,
            n: i % 2 ? 3 : 4,
            arc: i % 2 ? 0.5 : 0.8,
            s: 26,
            acc: 95,
            max: 135,
            life: 4,
            sfx: 'eshoot',
          });
          yield 0.22;
        }
        yield 0.5;
      },
    };

    G.enemies.foundry_sawyer = {
      name: 'Sawcaster',
      floor: 2,
      hp: 32,
      speed: 44,
      r: 8,
      cost: 2,
      color: '#55b098',
      sh: 7,
      anims: [
        { spr: 'foundry_sawyer', fps: 8 },
        { spr: 'foundry_sawyer_wind', fps: 12 },
        { spr: 'foundry_sawyer_throw' },
        { spr: 'foundry_sawyer_bare', fps: 9 },
      ],
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1, 1.8), dt => G.ai.strafe(e, dt, 60, 110));
        G.setAnim(e, 1);
        face(e);
        G.castSfx('gear', e.x, e.y);
        yield 0.55;
        const a = G.ai.aim(e, 0.3);
        G.setAnim(e, 2);
        shoot({
          k: 'foundry_saw',
          x: e.x,
          y: e.y - 3,
          a,
          s: 175,
          acc: -150,
          min: -175,
          life: 2.25,
          ghost: 1,
          pierce: 9,
          sfx: 'slash',
        });
        yield 0.3;
        G.setAnim(e, 3);
        yield* during(1.8, dt => G.ai.wander(e, dt, 20));
        G.castSfx('clink', e.x, e.y);
      },
    };

    G.enemies.foundry_piston = {
      name: 'Press Golem',
      floor: 2,
      hp: 72,
      speed: 40,
      r: 12,
      cost: 4,
      heavy: true,
      color: '#b8782a',
      barY: 18,
      sh: 7,
      draw(c, e, o) {
        const h = e.anim === 2 ? Math.sin(Math.min(1, e.at / 0.55) * PI) * 26 : 0;
        D(
          c,
          ['foundry_stamp', 'foundry_stamp_sq', 'foundry_stamp_air', 'foundry_stamp_sq'][e.anim],
          e.at * 3,
          e.x,
          e.y + 5 - h,
          o,
        );
      },
      *brain(e) {
        G.setAnim(e, 0);
        face(e);
        yield G.R.range(0.7, 1.1);
        G.setAnim(e, 1);
        yield 0.35;
        const t = G.ai.target(e);
        if (!t) return;
        const a = G.ang(e.x, e.y, t.x, t.y);
        const d = Math.min(84, G.dist(e.x, e.y, t.x, t.y));
        let p = inside(e, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 16);
        if (G.blocked(p.x, p.y, 8, false)) p = { x: e.x, y: e.y };
        G.strike({
          team: 'e',
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 30,
          delay: 0.55,
          dmg: 1,
          style: 'blast',
          color: '#ffc04a',
          src: 'Press Golem',
          sfx: 'stomp',
        });
        G.setAnim(e, 2);
        const sx = e.x;
        const sy = e.y;
        yield* during(0.55, (dt, q) => {
          const k = Math.min(1, q / 0.55);
          e.x = G.lerp(sx, p.x, k);
          e.y = G.lerp(sy, p.y, k);
        });
        G.setAnim(e, 3);
        pat('ring', { k: 'foundry_cog', x: e.x, y: e.y, a: G.R.range(0, 1), n: 10, s: 95, acc: -40, min: 48, life: 4 });
        yield 0.7;
      },
    };

    G.enemies.foundry_wasp = {
      name: 'Copper Wasp',
      floor: 2,
      hp: 17,
      speed: 72,
      r: 6,
      cost: 1,
      fly: true,
      color: '#d97a48',
      sh: 14,
      draw(c, e, o) {
        D(
          c,
          e.anim ? 'foundry_wasp_hot' : 'foundry_wasp',
          e.at * 24,
          e.x + (e.anim ? Math.sin(G.time * 60) : 0),
          e.y - 4 + Math.sin(e.t * 5) * 2,
          o,
        );
      },
      *brain(e) {
        // lines up on a row or column, brakes, then drills a straight stitch of rivets
        G.setAnim(e, 0);
        const row = G.R.chance(0.5);
        const side = G.R.chance(0.5) ? 1 : -1;
        yield* during(G.R.range(1.2, 2.2), (dt, q) => {
          const t = G.ai.target(e);
          if (!t) return;
          const p = inside(e, t.x + (row ? side * 92 : 0), t.y + (row ? 0 : side * 72), 10);
          if (G.dist(e.x, e.y, p.x, p.y) < 6 && q > 0.5) return true;
          G.ai.go(e, G.ang(e.x, e.y, p.x, p.y), e.speed, dt);
        });
        const t = G.ai.target(e);
        if (!t) {
          yield 0.4;
          return;
        }
        face(e);
        const raw = G.ang(e.x, e.y, t.x, t.y);
        const a = Math.round(raw / HALF) * HALF;
        G.setAnim(e, 1);
        G.castSfx('gear', e.x, e.y);
        yield 0.5;
        pat('line', { k: 'foundry_rivet', x: e.x, y: e.y - 3, a, n: 5, s: 70, s2: 150, life: 4, sfx: 'eshoot' });
        pat('line', { k: 'foundry_rivet', x: e.x, y: e.y - 3, a: a + 0.16 * side, n: 2, s: 70, s2: 110, life: 4 });
        yield 0.5;
      },
    };

    // ---- miniboss: Foreman Grindle ----

    G.enemies.foundry_foreman = {
      name: 'The Foreman',
      title: 'Breaker of Hands',
      floor: 2,
      hp: 420,
      speed: 42,
      r: 15,
      cost: 99,
      heavy: true,
      color: '#e8b04a',
      light: 60,
      barY: 32,
      sh: 9,
      draw(c, e, o) {
        const sp = e.anim === 4;
        if (e.anim === 3 && ev(3)) {
          G.fx('foundry_steam', e.x + e.face * 16, e.y - 18, { n: 1, r: 14, up: 22 });
        }
        D(
          c,
          [
            'foundry_foreman',
            'foundry_foreman_up',
            'foundry_foreman_down',
            'foundry_foreman_whistle',
            'foundry_foreman_down',
          ][e.anim],
          e.at * 7,
          e.x,
          e.y + 6 + (sp ? -2 : 0),
          sp ? { ...o, flip: e.at % 0.28 < 0.14 } : o,
        );
      },
      *brain(e) {
        const walk = function* (t) {
          G.setAnim(e, 0);
          yield* during(t, dt => G.ai.chase(e, dt));
        };
        yield* walk(1.1);
        const at = bag(e, ['wrench', 'whirl', 'whistle', 'wrench']);
        if (at === 'wrench') {
          for (let i = 0; i < 3; i++) {
            G.setAnim(e, 1);
            face(e);
            const a = G.ai.aim(e, 0.2);
            G.strike({
              team: 'e',
              shape: 'cone',
              x: e.x,
              y: e.y,
              len: 58,
              arc: 1.7,
              ang: a,
              delay: 0.6,
              dmg: 1,
              style: 'slash',
              src: 'The Foreman',
              sfx: 'heavySlash',
            });
            yield 0.6;
            G.setAnim(e, 2);
            pat('fan', {
              k: 'foundry_cog',
              x: e.x + Math.cos(a) * 30,
              y: e.y + Math.sin(a) * 30,
              a,
              n: 5 + i * 2,
              arc: 1.5,
              s: 60,
              acc: 50,
              max: 130,
              life: 4,
            });
            yield 0.35;
            yield* walk(0.35);
          }
        }
        if (at === 'whirl') {
          G.setAnim(e, 1);
          yield 0.7;
          G.setAnim(e, 4);
          let q = 0;
          let k = 0;
          yield* during(3.4, dt => {
            G.ai.chase(e, dt, 58);
            q -= dt;
            if (q <= 0) {
              q = 0.24;
              k++;
              pat('ring', {
                k: 'foundry_cog',
                x: e.x,
                y: e.y,
                a: k * 0.33,
                n: 3,
                s: 66,
                w: k % 8 < 4 ? 0.5 : -0.5,
                life: 5,
                sfx: 'slash',
              });
            }
          });
          G.setAnim(e, 0);
          G.castFx('foundry_steam', e.x, e.y, { n: 6 });
          yield 1.1;
        }
        if (at === 'whistle') {
          G.setAnim(e, 3);
          G.castSfx('steam', e.x, e.y);
          yield 0.7;
          summon(e, 'foundry_ticker', 2, 3);
          const A = room(e);
          const dn = G.R.chance(0.5);
          const n = Math.ceil(A.w / 26);
          const g = G.R.i(2, n - 6);
          for (let i = 0; i < 3; i++) {
            const gi = G.clamp(g + (i - 1) * 3, 1, n - 5);
            pat('wall', {
              k: 'foundry_rivet',
              x: A.cx,
              y: dn ? A.y0 + 4 : A.y1 - 4,
              a: dn ? HALF : -HALF,
              n,
              sp: 26,
              gapI: [gi, gi + 3],
              s: 62,
              life: 7,
            });
            yield 0.75;
          }
        }
      },
    };

    // ---- boss: Old Meridian ----
    const HR = -HALF; // 12 o'clock

    G.paint(
      'foundry_dial',
      300,
      206,
      1,
      px => {
        const ring = (k, col, n) => {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU;
            px(150 + Math.cos(a) * 146 * k, 103 + Math.sin(a) * 100 * k, 2, 2, col);
          }
        };
        ring(1, '#a87434', 520);
        ring(0.985, '#6e3d18', 520);
        ring(0.72, '#7a5224', 380);
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TAU;
          const big = i % 5 === 0;
          const q = i % 15 === 0;
          const k0 = q ? 0.74 : big ? 0.8 : 0.93;
          px.line(
            150 + Math.cos(a) * 146 * k0,
            103 + Math.sin(a) * 100 * k0,
            150 + Math.cos(a) * 146 * 0.97,
            103 + Math.sin(a) * 100 * 0.97,
            big ? '#c98a38' : '#6e3d18',
            q ? 5 : big ? 3 : 1,
          );
        }
      },
      { outline: false },
    );
    /** ring that already has a radius, so frozen bullets read as a shape before they move */
    G.rpc.f2ring = ({ n, rad, ...b }) => {
      for (let i = 0; i < n; i++) {
        const a = b.a + (i / n) * TAU;
        G.rpc.shot('e', { ...b, a, x: b.x + Math.cos(a) * rad, y: b.y + Math.sin(a) * rad });
      }
    };
    // ---- Old Meridian: a clock that got up. The floor dial is his real face. ----

    const T450 = [HR + ((4 + 50 / 60) / 12) * TAU, HR + (50 / 60) * TAU];
    /** hands: seq = direction of every tick. The sector between a hand and its ghost is what the tick will hit; everything else is safe, on either side. */
    ACT.hands = {
      init(a) {
        a.i = -1;
        a.A = [[a.h, a.m]];
        for (const d of a.seq) {
          const q = a.A[a.A.length - 1];
          a.A.push([q[0] + d * a.hs, q[1] + d * a.ms]);
        }
        a.T = a.seq.map((_, i) => a.w0 + i * a.P + (a.frz >= 0 && i > a.frz ? 1.5 : 0));
        a.dur = a.T[a.T.length - 1] + 0.9;
        if (a.sec) {
          a.sa = a.h + PI;
          a.ss = lst(a, {
            shape: 'line',
            x: a.x,
            y: a.y,
            ang: a.sa,
            len: 262,
            w: 5,
            delay: a.w0,
            active: 60,
            tick: 0.8,
            dmg: 1,
            src: 'the second hand',
          });
        }
      },
      frozen: a => a.frz >= 0 && a.t > a.T[a.frz] + 0.35 && a.t < a.T[a.frz] + 0.35 + 1.2,
      step(a, dt) {
        const f = ACT.hands.frozen(a);
        if (f && !a.f) {
          a.f = 1;
          G.sfx('bell', a.x, a.y);
          for (const b of G.bullets) {
            if (b.team === 'e') {
              b.delay = 1.2;
              b.hide = 0;
            }
          }
        }
        for (let i = 0; i < a.T.length; i++) {
          if (i > a.i && a.t > a.T[i] - 0.55) {
            a.i = i;
            for (const [k, L, src] of [
              [0, 142, 'the hour hand'],
              [1, 284, 'the minute hand'],
            ]) {
              const p = a.A[i][k];
              const n = a.A[i + 1][k];
              lst(a, {
                shape: 'cone',
                x: a.x,
                y: a.y,
                len: L,
                ang: (p + n) / 2,
                arc: Math.abs(n - p) + 0.04,
                delay: Math.max(0.02, a.T[i] - a.t),
                active: 0.15,
                dmg: 1,
                src,
              });
            }
            if (a.seq[i] < 0) G.sfx('gear', a.x, a.y);
          }
          if (i > (a.done == null ? -1 : a.done) && a.t > a.T[i]) {
            a.done = i;
            G.sfx('stomp', a.x, a.y);
            G.sfx('click', a.x, a.y);
            G.shake(3);
          }
        }
        if (a.ss) {
          if (a.t > a.w0 && !f) a.sa += a.sec * dt;
          a.ss.ang = a.sa;
          a.ss.dmg = f ? 0 : 1;
        }
      },
      pos(a) {
        let i = 0;
        while (i < a.T.length && a.t > a.T[i]) i++;
        let h = a.A[i];
        if (i > 0) {
          const k = ease((a.t - a.T[i - 1]) / 0.14);
          const q = a.A[i - 1];
          h = [G.lerp(q[0], h[0], k), G.lerp(q[1], h[1], k)];
        }
        return [h, i];
      },
      under(c, a, px) {
        const [h, i] = ACT.hands.pos(a);
        const up = Math.min(1, a.t / 0.7);
        const out = Math.min(1, (a.dur - a.t) * 3);
        const f = ACT.hands.frozen(a);
        const next = a.A[i + 1];
        const left = i < a.T.length ? a.T[i] - a.t : 9;
        const x = a.x;
        const y = a.y;
        c.globalAlpha = out;
        if (next && left < a.P * 0.8 + 0.3 && !f) {
          const k = G.clamp(1 - left / (a.P * 0.8), 0, 1);
          const rev = a.seq[i] < 0;
          for (const [n, L, col] of [
            [0, 142, '#ffb04a'],
            [1, 284, '#7af0d0'],
          ]) {
            const p = a.A[i][n];
            const q = next[n];
            const lo = Math.min(p, q);
            const hi = Math.max(p, q);
            c.globalAlpha = (0.1 + 0.16 * k) * out;
            c.fillStyle = rev ? '#ff3a5a' : n ? '#ff5a4a' : '#ff8a2a';
            c.beginPath();
            c.moveTo(x, y);
            c.arc(x, y, L, lo, hi);
            c.closePath();
            c.fill();
            const w = Math.max(0, k * 1.1 - 0.1);
            c.globalAlpha = 0.22 * out * k;
            c.beginPath();
            c.moveTo(x, y);
            c.arc(x, y, L, q > p ? p : p - (p - q) * w, q > p ? p + (q - p) * w : p);
            c.closePath();
            c.fill();
            G.draw(c, n ? 'foundry_minhand' : 'foundry_hourhand', 0, x, y, { rot: q, alpha: 0.2 + 0.22 * k });
            c.globalAlpha = 0.7 * k * out;
            for (let r = 24; r < L; r += 14) {
              px(x + Math.cos(q) * r - 1, y + Math.sin(q) * r - 1, 3, 3, col);
            }
          }
        }
        const g = f ? ease((a.t - a.T[a.frz] - 0.35) * 4) : 0;
        const H = f ? G.lerp(h[0], h[0] + G.angDiff(h[0], T450[0]), g) : h[0];
        const M = f ? G.lerp(h[1], h[1] + G.angDiff(h[1], T450[1]), g) : h[1];
        const hot = i > 0 && a.t - a.T[i - 1] < 0.22;
        for (const [q, s, L, n] of [
          [M, 'foundry_minhand', 284, 1],
          [H, 'foundry_hourhand', 142, 0],
        ]) {
          G.draw(c, s, 0, x + 3, y + 5, { rot: q, alpha: 0.3 * out * up });
          const o = { rot: q, alpha: out };
          if (up < 1) {
            o.sx = up;
            o.sy = 1;
          }
          G.draw(c, s, 0, x, y, o);
          if (hot) {
            const d = a.seq[i - 1];
            const p = a.A[i - 1][n];
            c.globalAlpha = 0.5 * (1 - (a.t - a.T[i - 1]) / 0.22) * out;
            c.fillStyle = '#fff4d0';
            c.beginPath();
            c.moveTo(x, y);
            c.arc(x, y, L, d > 0 ? p : q, d > 0 ? q : p);
            c.closePath();
            c.fill();
            c.globalAlpha = out;
            px.line(x, y, x + Math.cos(q) * L, y + Math.sin(q) * L, '#ffffff', 3);
          }
        }
        if (a.ss && a.t > 0.4) {
          const q = a.sa;
          const live = a.t > a.w0;
          c.globalAlpha = out * (live ? 1 : 0.45);
          px.line(
            x - Math.cos(q) * 26,
            y - Math.sin(q) * 26,
            x + Math.cos(q) * 262,
            y + Math.sin(q) * 262,
            f ? '#8a98a8' : '#d0203a',
            3,
          );
          px.line(x, y, x + Math.cos(q) * 262, y + Math.sin(q) * 262, f ? '#c8d4e0' : '#ff9a8a', 1);
          px.disc(x - Math.cos(q) * 26, y - Math.sin(q) * 26, 4, '#d0203a');
        }
        c.globalAlpha = out;
        G.draw(c, 'foundry_hub', 0, x, y, { rot: H });
      },
      over(c, a) {
        if (!ACT.hands.frozen(a)) return;
        const k = Math.min(1, (a.t - a.T[a.frz] - 0.35) * 5, (a.T[a.frz] + 1.55 - a.t) * 5);
        c.globalAlpha = 0.34 * Math.max(0, k);
        c.fillStyle = '#b8c8e0';
        c.fillRect(G.cam.ox - 8, G.cam.oy - 8, G.view.w + 16, G.view.h + 16);
        c.globalAlpha = Math.max(0, k);
        c.fillStyle = '#fff';
        for (let i = 0; i < 40; i++) {
          c.fillRect(
            Math.round(G.cam.ox + ((i * 97.3) % G.view.w)),
            Math.round(G.cam.oy + ((i * 61.7) % G.view.h)),
            1,
            1,
          );
        }
      },
    };
    /** pendulum: one swing per act, its height chosen at the top of the swing. The dotted path is the path. */
    ACT.pend = {
      init(a) {
        a.W = 0.85;
        a.dur = a.W + a.T + 0.1;
        a.s = lst(a, {
          shape: 'circle',
          x: a.x,
          y: a.y,
          r: 23,
          delay: a.W * 0.8,
          active: 9,
          tick: 0.9,
          dmg: 1,
          src: 'the pendulum',
          kb: 200,
        });
      },
      pt(a, k) {
        const f = Math.cos(k * PI) * a.dir;
        return [a.x - f * a.hw, a.y - f * f * 58];
      },
      step(a) {
        const k = ease2((a.t - a.W) / a.T);
        [a.s.x, a.s.y] = ACT.pend.pt(a, k);
        if (!a.w && a.t > a.W) {
          a.w = 1;
          G.sfx('heavySlash', a.x, a.y);
        }
      },
      under(c, a, px) {
        for (let i = 0; i <= 40; i++) {
          const [x, y] = ACT.pend.pt(a, i / 40);
          const on = (i + ((G.time * 14) | 0)) % 4 < 2;
          if (on) px(x - 1, y - 1, 3, 3, '#ff5a6a');
        }
        const [x, y] = ACT.pend.pt(a, ease2((a.t - a.W) / a.T));
        px.ell(x, y + 10, 22, 8, 'rgba(0,0,0,.45)');
      },
      over(c, a, px) {
        const [x, y] = ACT.pend.pt(a, ease2((a.t - a.W) / a.T));
        const X = a.x;
        const Y = a.y - 330;
        c.globalAlpha = Math.min(1, a.t * 4, (a.dur - a.t) * 6);
        px.line(X, Y, x, y - 14, '#3a2010', 5);
        px.line(X - 1, Y, x - 1, y - 14, '#e8b04a', 2);
        if (a.t > a.W) {
          for (let i = 1; i < 4; i++) {
            const [u, v] = ACT.pend.pt(a, ease2((a.t - a.W - i * 0.035) / a.T));
            px.disc(u, v - 4, 21 - i * 3, 'rgba(255,192,74,.18)');
          }
        }
        px.disc(x, y - 4, 24, DARK);
        ball(px, x, y - 4, 23, 23, BR);
        px.disc(x, y - 4, 13, '#6e3d18');
        ball(px, x, y - 4, 11, 11, HOT);
        px(x - 13, y - 18, 6, 2, '#fff8d8');
      },
    };
    const ease2 = k => {
      k = G.clamp(k, 0, 1);
      return 0.5 - (Math.cos(k * PI) / 2) * 0.55 - (1 - 2 * k) * 0.225;
    }; // quicker at the ends than a real pendulum: less hanging about
    /** the cuckoo on its spring */
    ACT.cuckoo = {
      init(a) {
        a.dur = 1.55;
      },
      step(a) {
        const e = G.enemy(a.eid);
        if (!e) {
          a.dur = 0;
          return;
        }
        if (!a.s) {
          a.s = lst(a, {
            shape: 'line',
            x: e.x,
            y: e.y - 4,
            ang: a.ang,
            len: a.len,
            w: 22,
            delay: 0.7,
            active: 0.2,
            dmg: 2,
            src: 'the clock',
          });
        }
        if (a.t > 0.7 && !a.q) {
          a.q = 1;
          G.sfx('chime', e.x, e.y);
          G.sfx('slash', e.x, e.y);
          G.shake(3);
        }
      },
      ext: a =>
        a.t < 0.7
          ? 0.08 * Math.min(1, a.t * 3)
          : a.t < 0.8
            ? (a.t - 0.7) * 10
            : a.t < 1.25
              ? 1
              : Math.max(0, 1 - (a.t - 1.25) / 0.3),
      under(c, a) {
        const e = G.enemy(a.eid);
        if (e && a.t < 0.7) tellBox(c, e.x, e.y - 4, a.ang, a.len, 22, a.t / 0.7);
      },
      over(c, a, px) {
        const e = G.enemy(a.eid);
        if (!e) return;
        const k = ACT.cuckoo.ext(a);
        const L = k * a.len;
        const C = Math.cos(a.ang);
        const S = Math.sin(a.ang);
        const x0 = e.x;
        const y0 = e.y - 30 + k * 22;
        const X = x0 + C * L;
        const Y = y0 + S * L;
        const n = Math.max(3, (L / 7) | 0);
        for (let i = 0; i < n; i++) {
          const u = (i / n) * L;
          const w = (i % 2 ? 1 : -1) * (7 - k * 3);
          const u1 = ((i + 1) / n) * L;
          px.line(x0 + C * u - S * w, y0 + S * u + C * w, x0 + C * u1 + S * w, y0 + S * u1 - C * w, DARK, 3);
          px.line(x0 + C * u - S * w, y0 + S * u + C * w, x0 + C * u1 + S * w, y0 + S * u1 - C * w, '#b4c8c8', 1);
        }
        G.draw(c, 'foundry_bird', a.t < 0.7 ? 0 : a.t < 0.95 ? 1 : 2, X, Y, {
          rot: a.ang > HALF || a.ang < -HALF ? a.ang - PI : a.ang,
          flip: a.ang > HALF || a.ang < -HALF,
        });
      },
    };

    // body: face without its case, so it can roll

    const perim = (A, s) => {
      const m = 30;
      const R = 72;
      const x0 = A.x0 + m;
      const y0 = A.y0 + m;
      const x1 = A.x1 - m;
      const y1 = A.y1 - m;
      const w = x1 - x0 - 2 * R;
      const h = y1 - y0 - 2 * R;
      const q = R * HALF;
      const L = 2 * (w + h) + 4 * q;
      s = ((s % L) + L) % L;
      const seg = [
        [w, u => [x0 + R + u, y0]],
        [q, u => [x1 - R + Math.sin(u / R) * R, y0 + R - Math.cos(u / R) * R]],
        [h, u => [x1, y0 + R + u]],
        [q, u => [x1 - R + Math.cos(u / R) * R, y1 - R + Math.sin(u / R) * R]],
        [w, u => [x1 - R - u, y1]],
        [q, u => [x0 + R - Math.sin(u / R) * R, y1 - R + Math.cos(u / R) * R]],
        [h, u => [x0, y1 - R - u]],
        [q, u => [x0 + R - Math.cos(u / R) * R, y0 + R - Math.sin(u / R) * R]],
      ];
      for (const [l, f] of seg) {
        if (s <= l) return [...f(s), L];
        s -= l;
      }
      return [x0 + R, y0, L];
    };
    G.enemies.foundry_boss = {
      name: 'Meridian',
      title: 'The Hour That Would Not Pass',
      floor: 2,
      boss: true,
      hp: 1100,
      touch: 0,
      speed: 46,
      r: 24,
      cost: 99,
      heavy: true,
      fly: true,
      color: '#e8b04a',
      noShadow: true,
      zoff: 14,
      // anim 0 drop in, 1 trotting, 2 crouch / winding, 3 fury, 4 airborne (.55s), 5 dizzy, 6 rolling (aux2 = angle), 7 doors open, 8 landed
      draw(c, e, o) {
        const a = e.anim;
        const px = G.pen(c);
        const last = e.hp / e.maxHp < 0.34;
        const mad = a === 2 || a === 3 || a === 7;
        const t = e.t;
        const x = Math.round(e.x + (a === 3 ? Math.sin(G.time * 80) * 2 : 0));
        const roll = a === 6;
        const hop =
          a === 0
            ? (1 - Math.min(1, e.at / 0.55) ** 2) * 200
            : a === 4
              ? Math.sin(Math.min(1, e.at / 0.55) * PI) * 62
              : 0;
        const sq =
          a === 2
            ? 0.88 + Math.sin(G.time * 40) * 0.02
            : a === 8
              ? 0.8 + Math.min(0.2, e.at * 0.9)
              : a === 4
                ? 1.08
                : 1;
        const trot = a === 1 ? Math.abs(Math.sin(e.at * 9)) * 4 : 0;
        const y = Math.round(e.y - hop);
        px.ell(e.x, e.y + 10, 30 - hop * 0.1, 9 - hop * 0.03, 'rgba(0,0,0,.45)');
        const cy = roll ? y - 22 : y - 32 * sq - trot + (a === 5 ? 9 : 0);
        const rot = roll
          ? e.aux2
          : a === 5
            ? Math.sin(e.at * 6) * 0.22 * Math.max(0.2, 1 - e.at)
            : a === 4
              ? e.face * 0.12
              : Math.sin(e.at * 9) * (a === 1 ? 0.05 : 0);
        const g = roll ? e.aux2 : t * (mad ? 1.6 : 0.5);
        if (!roll) {
          D(c, 'foundry_bgear2', 0, x - 30, cy + 10, o, { rot: g, flip: false, flash: 0 });
          D(c, 'foundry_bgear2', 0, x + 30, cy + 6, o, { rot: -g, flip: false, flash: 0 });
          for (const s of [-1, 1]) {
            for (const b of [0, 1]) {
              const ph = e.at * 9 + (s > 0 ? PI : 0) + b * 1.8;
              const st = a === 1 ? Math.sin(ph) * 7 : 0;
              const li = a === 1 ? Math.max(0, Math.cos(ph)) * 5 : 0;
              const up = a === 4 || a === 0 ? 8 : 0;
              const fx = x + s * (13 + b * 12) + st;
              const fy = y + 9 - li - (a === 4 ? 4 : 0) + up;
              const hx = x + s * (9 + b * 7);
              const hy = cy + 24;
              const kx = (hx + fx) / 2 + s * 7;
              const ky = (hy + fy) / 2 - 3;
              for (const [col, w] of [
                [DARK, 5],
                [b ? '#5c5450' : '#3a3434', 3],
              ]) {
                px.line(hx, hy, kx, ky, col, w);
                px.line(kx, ky, fx, fy, col, w);
              }
              px(kx - 1, ky - 1, 2, 2, '#a07c48');
              px(fx - 4 + s, fy, 8, 3, DARK);
              px(fx - 3 + s, fy, 6, 2, '#54504e');
              px(fx - 3 + s, fy, 4, 1, '#7c766e');
            }
          }
        }
        soft(c, 'foundry_face3', last ? 2 : mad ? 1 : 0, x, cy, o, { flip: false, rot, sx: 2 - sq, sy: sq });
        c.translate(x, cy);
        c.rotate(rot);
        const q = G.pen(c);
        let tp = null;
        let bd = 1e9;
        for (const p of G.players) {
          const d = G.dist(p.x, p.y, x, y);
          if (!p.dead && d < bd) {
            bd = d;
            tp = p;
          }
        }
        const ea = (tp ? G.ang(x, cy, tp.x, tp.y) : 0) - rot;
        const shut = a === 5 || a === 8 || (a === 0 && e.at < 1.3);
        for (const X of [-9, 9]) {
          if (shut) {
            q(X - 2, -2, 5, 1, '#e8b04a');
          } else {
            q.disc(X + Math.cos(ea) * 1.4, -2.5 + Math.sin(ea) * 1.2, mad ? 2.4 : 2, last ? '#ff4a2a' : '#ffa53a');
            q(X + Math.cos(ea) * 1.4 - 1, -4 + Math.sin(ea), 1, 1, '#fff');
          }
        }
        const H = acts.find(k => k.k === 'hands' && k.eid === e.id);
        const P = H ? ACT.hands.pos(H)[0] : [e.aux + t * 0.1, HR + t * 1.2];
        for (const [b, L, w, col] of [
          [P[0], 15, 4, '#1e2226'],
          [P[1], 24, 2, '#1e2226'],
        ]) {
          q.line(0, 0, Math.cos(b) * L, Math.sin(b) * L, DARK, w + 2);
          q.line(0, 0, Math.cos(b) * L, Math.sin(b) * L, col, w);
        }
        q.disc(0, 0, 3, '#e8b04a');
        if (a === 7) {
          q(-9, -31, 18, 13, DARK);
          q(-13, -31, 4, 13, '#b8782a');
          q(9, -31, 4, 13, '#b8782a');
        }
        if (roll && ev(2)) G.fx('foundry_cogs', e.x, e.y + 8, { n: 2 });
        if (last && ev(6)) G.fx('foundry_steam', x + G.R.range(-26, 26), cy, { n: 1, r: 8, up: 24 });
        if (a === 0 && e.at > 0.5 && e.at < 0.56) {
          G.shake(7);
          G.fx('foundry_steam', x, e.y, { n: 12, r: 60 });
        }
        if (a === 5 && ev(10)) G.fx('foundry_cogs', x, cy - 20, { n: 1 });
      },
      onHurt(e, d, pid) {
        tally(e, d, pid);
      },
      onDeath: bossOver,
      *brain(e) {
        const A = room(e);
        const d = e.data;
        const land = r => {
          G.castFx('foundry_steam', e.x, e.y + 6, { n: 8, r: 40 });
          G.castSfx('stomp', e.x, e.y);
          if (r) act(e, 'shock', { x: e.x, y: e.y + 6, max: r, v: 165 });
        };
        if (!d.intro) {
          d.intro = 1;
          d.was = 1;
          e.x = A.cx;
          e.y = A.cy;
          e.aux = HR;
          inv(e, true);
          G.setAnim(e, 0);
          yield 0.55;
          G.castSfx('stomp', e.x, e.y);
          yield 0.9;
          for (let i = 0; i < 3; i++) {
            G.castSfx('bell', e.x, e.y);
            yield 0.25;
          }
          G.castSfx('bossRoar', e.x, e.y);
          inv(e, false);
        }
        const trot = function* (T, sp = 62) {
          G.setAnim(e, 1);
          yield* during(T, dt => {
            const q = lead(e, 0);
            if (G.dist(e.x, e.y, q.x, q.y) > 60) {
              const p = inside(e, q.x, q.y, 40);
              glide(e, p.x, p.y, sp, dt);
            }
          });
        };
        const hopTo = function* (x, y, shock, tell = 0.4) {
          const p = inside(e, x, y, 40);
          G.setAnim(e, 2);
          bs(e, {
            shape: 'circle',
            x: p.x,
            y: p.y + 4,
            r: 27,
            delay: tell + 0.55,
            dmg: 1,
            style: 'blast',
            quiet: 1,
            color: '#ffc04a',
            src: 'Meridian',
          });
          yield tell;
          yield* leap(e, p.x, p.y, 0.55, 4);
          G.setAnim(e, 8);
          land(shock);
          yield 0.32;
        };
        const belts = function* (dir) {
          const R = arena(e);
          const cx = Math.floor(A.cx / 16);
          const cy = Math.floor(A.cy / 16);
          const hx = Math.min(8, (A.r.w >> 1) - 3);
          const hy = Math.min(5, (A.r.h >> 1) - 2);
          const L = [];
          for (let x = -hx; x < hx; x++) L.push([x, -hy, 0]);
          for (let y = -hy; y < hy; y++) L.push([hx, y, 1]);
          for (let x = hx; x > -hx; x--) L.push([x, hy, 2]);
          for (let y = hy; y > -hy; y--) L.push([-hx, y, 3]);
          let i = 0;
          for (const [x, y, m] of L) {
            const corner = Math.abs(x) === hx && Math.abs(y) === hy;
            R.set(
              cx + x,
              cy + y,
              T.SPEC,
              dir > 0 ? m : corner ? (x > 0 ? (y > 0 ? 3 : 2) : y > 0 ? 0 : 1) : [2, 3, 0, 1][m],
            );
            if (++i % 3 === 0) yield 0.03;
          }
        };
        const ATK = {
          *hands(p) {
            // the centrepiece
            yield* hopTo(A.cx, A.cy, 0, 0.3);
            const n = p === 1 ? 6 : 8;
            const seq = Array.from({ length: n }, (_, i) => (p > 1 && i > 1 && i % 3 === 2 ? -1 : 1));
            const frz = p === 3 ? 4 : -1;
            const t = lead(e, 0);
            const a0 = G.ang(A.cx, A.cy, t.x, t.y);
            const P = [0, 1.25, 1.12, 1.02][p];
            G.setAnim(e, 3);
            const id = act(e, 'hands', {
              x: Math.round(A.cx),
              y: Math.round(A.cy),
              h: a0 + PI * 0.7,
              m: a0 - 1.9,
              hs: 0.5,
              ms: 1.22,
              seq,
              P,
              w0: 1.7,
              frz,
              sec: p > 1 ? (p === 3 ? 0.75 : 0.6) : 0,
            });
            G.castSfx('bell', e.x, e.y);
            yield 1.2;
            for (let i = 0; i < n; i++) {
              if (frz >= 0 && i === frz + 1) {
                G.setAnim(e, 8);
                yield 1.5;
              } // ten to five. He looks at the door.
              if (i % 2 === 1 || p > 1) {
                const q = lead(e, 0);
                const a = G.ang(A.cx, A.cy, q.x, q.y) + (i % 2 ? 0.9 : -0.9);
                const r = i % 2 ? 78 : 46;
                const w = inside(e, A.cx + Math.cos(a) * r, A.cy + Math.sin(a) * r * 0.8, 40);
                const T0 = P - 0.32 - 0.55;
                G.setAnim(e, 2);
                yield Math.max(0.05, T0);
                yield* leap(e, w.x, w.y, 0.55, 4);
                G.setAnim(e, 8);
                G.castSfx('stomp', e.x, e.y);
                G.castFx('dust', e.x, e.y + 8);
                if (p === 3 && i % 3 === 0) {
                  pat('fan', {
                    k: 'foundry_cog',
                    x: e.x,
                    y: e.y - 8,
                    a: G.ai.aim(e),
                    n: 3,
                    arc: 0.7,
                    s: 78,
                    life: 4,
                    sfx: 'eshoot',
                  });
                }
                yield 0.32;
              } else {
                G.setAnim(e, 3);
                yield P;
              }
            }
            yield 0.5;
            G.setAnim(e, 5);
            G.castFx('foundry_steam', e.x, e.y - 30, { n: 6, r: 16 });
            yield 1.4;
          },
          *roll(p) {
            // folds his legs and bowls along the skirting board, then straight at you
            let s = 0;
            let b = 1e9;
            const L = perim(A, 0)[2];
            for (let i = 0; i < L; i += 16) {
              const q = perim(A, i);
              const k = G.dist(q[0], q[1], e.x, e.y);
              if (k < b) {
                b = k;
                s = i;
              }
            }
            const q = perim(A, s);
            yield* hopTo(q[0], q[1], 0, 0.25);
            G.setAnim(e, 2);
            yield 0.4;
            let dir = G.R.pick([-1, 1]);
            G.setAnim(e, 6);
            const rim = bs(e, {
              shape: 'circle',
              x: e.x,
              y: e.y,
              r: 21,
              active: 40,
              tick: 0.9,
              dmg: 1,
              style: 'none',
              follow: e.id,
              kb: 180,
              src: 'Old Meridian, rolling',
            });
            let v = 60;
            let spit = 0.5;
            let turned = 0;
            const far = p === 1 ? 0.8 : 1.15;
            let gone = 0;
            while (gone < L * far) {
              const dt = (yield 0) || 0;
              v = Math.min(200 + p * 25, v + 320 * dt);
              const o = [e.x, e.y];
              s += dir * v * dt;
              gone += v * dt;
              const n = perim(A, s);
              e.x = n[0];
              e.y = n[1];
              e.aux2 = G.r2((e.aux2 + (dir * v * dt) / 26) % TAU);
              spit -= dt;
              if (spit <= 0) {
                spit = 0.42;
                const a = G.ang(e.x, e.y, A.cx, A.cy);
                pat('fan', {
                  k: 'foundry_cog',
                  x: e.x,
                  y: e.y - 6,
                  a: a + dir * 0.35,
                  n: 2,
                  arc: 0.5,
                  s: 62,
                  life: 4,
                  sfx: 'eshoot',
                });
              }
              if (p > 1 && !turned && gone > L * 0.5) {
                turned = 1;
                G.castSfx('gear', e.x, e.y);
                G.castFx('foundry_cogs', e.x, e.y, { n: 14 });
                yield 0.35;
                dir = -dir;
                v = 40;
              }
            }
            for (let k = 0; k < p; k++) {
              const a = G.ai.aim(e, 0.2);
              const D = 460;
              G.setAnim(e, 2);
              bs(e, {
                shape: 'line',
                x: e.x,
                y: e.y,
                ang: a,
                len: 330,
                w: 42,
                delay: 0.6,
                active: 0.04,
                dmg: 0,
                style: 'slash',
              });
              G.castSfx('gear', e.x, e.y);
              yield 0.6;
              G.setAnim(e, 6);
              let g = 0;
              yield* during(1.4, dt => {
                const nx = e.x + Math.cos(a) * 350 * dt;
                const ny = e.y + Math.sin(a) * 350 * dt;
                const w = inside(e, nx, ny, 28);
                g += 350 * dt;
                e.aux2 = G.r2((e.aux2 + (Math.sign(Math.cos(a) || 1) * 350 * dt) / 26) % TAU);
                e.x = w.x;
                e.y = w.y;
                return Math.abs(w.x - nx) + Math.abs(w.y - ny) > 0.5;
              });
              G.castSfx('stomp', e.x, e.y);
              G.castFx('blast', e.x, e.y, { r: 30, color: '#ffc04a' });
              pat('fan', { k: 'foundry_cog', x: e.x, y: e.y - 6, a: a + PI, n: 5 + p, arc: 2, s: 80, life: 4 });
              if (k < p - 1) yield 0.15;
            }
            G.stopStrike(rim);
            G.setAnim(e, 5);
            yield 1.5;
          },
          *stomp(p) {
            for (let i = 0; i < 2 + p; i++) {
              const q = lead(e, 0.35);
              yield* hopTo(q.x, q.y, i === 1 + p ? 210 : 120, i ? 0.22 : 0.4);
            }
            G.setAnim(e, 5);
            yield 1;
          },
          *cuckoo(p) {
            for (let i = 0; i < 1 + p; i++) {
              yield* trot(0.55, 90);
              const q = lead(e, 0.15);
              const a = G.ang(e.x, e.y - 4, q.x, q.y - 3);
              face(e);
              G.setAnim(e, 7);
              act(e, 'cuckoo', { ang: a, len: 150 });
              yield i < p ? 0.98 : 1.55;
            }
            G.setAnim(e, 5);
            yield 0.8;
          },
          *pendulum(p) {
            G.setAnim(e, 3);
            G.castSfx('bell', e.x, e.y);
            yield 0.4;
            let dir = G.R.pick([-1, 1]);
            for (let i = 0; i < 2 + p; i++) {
              const q = lead(e, 0);
              act(e, 'pend', {
                x: Math.round(A.cx),
                y: Math.round(G.clamp(q.y + 6, A.y0 + 50, A.y1 - 24)),
                hw: A.w / 2 - 20,
                dir,
                T: 1.25 - p * 0.08,
              });
              dir = -dir;
              if (i % 2) {
                yield 0.3;
                const z = lead(e, 0.3);
                yield* hopTo(z.x, z.y, 90, 0.35);
                yield 0.35;
              } else {
                yield* trot(1.75);
              }
            }
            yield 0.4;
          },
        };
        while (true) {
          const p = phase(e);
          if (p !== d.was) {
            d.was = p;
            inv(e, true);
            G.cast('f2end', 0);
            G.clearBullets(e.x, e.y, 500);
            G.setAnim(e, 3);
            G.castSfx('bossRoar', e.x, e.y);
            G.castFx('foundry_steam', e.x, e.y, { n: 24, r: 90 });
            yield 0.9;
            inv(e, false);
            yield* belts(p === 2 ? 1 : -1);
            yield* ATK.hands(p);
          }
          yield* trot(p === 3 ? 0.5 : 0.9);
          yield* ATK[
            bag(e, p === 1 ? ['hands', 'roll', 'cuckoo', 'stomp'] : ['hands', 'roll', 'cuckoo', 'stomp', 'pendulum'])
          ](p);
        }
      },
    };

    // ---- second boss: Engine Nine ----
    const BK = ['#12141a', '#282c38', '#495266', '#93a2ba'];
    const CR = ['#3c0f18', '#7c2230', '#b83c44', '#f09080'];
    const NINE9 = (px, x, y) => {
      px.disc(x, y, 5, '#6e3d18');
      px.disc(x, y, 4, '#e8b04a');
      px(x - 2, y - 3, 4, 1, '#4a1a10');
      px(x - 2, y - 2, 1, 2, '#4a1a10');
      px(x + 1, y - 3, 1, 6, '#4a1a10');
      px(x - 2, y, 4, 1, '#4a1a10');
      px(x - 2, y + 2, 4, 1, '#4a1a10');
    };
    const lampEye = (px, x, y, r, lid) => {
      px.disc(x, y, r + 1.4, '#6e3d18');
      px.disc(x, y, r, lid > 1 ? '#5a4030' : '#ffd77a');
      if (lid < 2) px.disc(x - 1, y, r * 0.5, '#fffbe0');
      if (lid) {
        px(x - r, y - r, r * 2, lid > 1 ? r * 1.6 : r * 0.9, '#3b444a');
        px(x - r, y - r + (lid > 1 ? r * 1.6 : r * 0.9), r * 2, 1, '#66757a');
      }
    };
    const loco = (px, o) => {
      const f = o.f || 0;
      const b = o.b || 0;
      px(8, 41, 86, 5, BK[0]);
      px(8, 41, 86, 1, BK[2]);
      for (let y = 0; y < 24; y++) {
        px(32, 18 + y + b, 56, 1, y < 2 ? BK[2] : y < 5 ? BK[3] : y < 9 ? BK[2] : y < 17 ? BK[1] : BK[0]);
      }
      for (const x of [46, 60, 74]) {
        px(x, 18 + b, 3, 24, '#b8782a');
        px(x, 20 + b, 3, 5, '#fff0b0');
        px(x, 36 + b, 3, 6, '#6e3d18');
      }
      px.ell(89, 30 + b, 6, 12, BK[0]);
      px.ell(88, 29 + b, 5, 11, BK[1]);
      px(80, 3 + b, 9, 16, BK[1]);
      px(80, 3 + b, 3, 16, BK[2]);
      px(77, 1 + b, 15, 4, BK[1]);
      px(77, 1 + b, 15, 1, BK[3]);
      ball(px, 66, 15 + b, 6, 6, BR);
      px(52, 11 + b, 2, 7, '#e8b04a');
      px(50, 10 + b, 6, 2, '#fff0b0');
      box(px, 5, 8 + b, 28, 35, CR);
      px(1, 4 + b, 36, 5, BK[1]);
      px(1, 4 + b, 36, 1, BK[3]);
      px(6, 24 + b, 26, 2, '#e8b04a');
      for (const x of [9, 21]) {
        px(x - 1, 11 + b, 10, 12, '#3c0f18');
        px(x, 12 + b, 8, 10, '#ffb84a');
        px(x, 12 + b, 8, 3, '#ffe0a0');
        px(x + 3, 12 + b, 1, 10, '#3c0f18');
      } // lit cab, nobody in it
      if (o.door) {
        px(12, 26 + b, 14, 17, '#3c0f18');
        px(14, 27 + b, 10, 16, '#ffcf70');
        px(14, 27 + b, 10, 5, '#fff4c8');
        px(10, 26 + b, 3, 17, CR[1]);
        px(25, 26 + b, 3, 17, CR[1]);
        px(12, 44, 14, 2, '#e8b04a');
        px(13, 48, 12, 2, '#b8782a');
      } else {
        NINE9(px, 19, 33 + b);
      }
      if (o.hatch) {
        px(36, 21 + b, 9, 4, '#e8b04a');
        px(34, 26 + b, 13, 14, '#3a0c06');
        px(35, 27 + b, 11, 12, '#ff6a1a');
        px(37, 29 + b, 7, 9, '#ffc04a');
        px(38, 31 + b, 2, 2, '#fff8d0');
        px(41, 31 + b, 2, 2, '#fff8d0');
        px(39, 33 + b, 3, 3, '#fff8d0');
      } else {
        box(px, 35, 27 + b, 10, 12, IR);
        for (let i = 0; i < 3; i++) px(37, 29 + i * 3 + b, 6, 1, '#ff8a2a');
      }
      const wheel = (x, y, r) => {
        px.disc(x, y, r, BK[0]);
        px.disc(x, y, r - 1, CR[1]);
        px.disc(x, y, r - 2.6, BK[0]);
        for (let i = 0; i < 3; i++) {
          const a = (f / 4) * HALF * 1.33 + (i * PI) / 3;
          px.line(
            x - Math.cos(a) * (r - 2),
            y - Math.sin(a) * (r - 2),
            x + Math.cos(a) * (r - 2),
            y + Math.sin(a) * (r - 2),
            CR[2],
          );
        }
        px.disc(x, y, 1.6, '#e8b04a');
      };
      for (const x of [20, 38, 56]) wheel(x, 48, 8);
      wheel(74, 51, 5);
      wheel(86, 51, 5);
      const ra = (f / 4) * TAU;
      const rx = Math.cos(ra) * 4;
      const ry = Math.sin(ra) * 4;
      px(18 + rx, 47 + ry, 42, 2, '#b4c8c8');
      px(56 + rx, 45 + ry * 0.5, 20, 2, '#66757a');
      for (let i = 0; i < 9; i++) px(92 + i * 1.1, 44 + i, 2, 12 - i, i % 2 ? '#b8782a' : '#6e3d18');
      lampEye(px, 93, 21 + b, 4, o.lid);
    };

    const LO = { ox: 53, oy: 45 };
    G.paint('foundry_nine_door', 104, 58, 1, px => loco(px, { lid: 1, door: 1 }), LO);

    G.paint(
      'foundry_railspr',
      480,
      22,
      1,
      px => {
        for (let x = 2; x < 480; x += 12) {
          px(x, 1, 6, 20, '#3a2416');
          px(x, 1, 6, 1, '#5e3c22');
          px(x + 5, 1, 1, 20, '#22140c');
        }
        for (const y of [4, 15]) {
          px(0, y, 480, 3, '#4a565c');
          px(0, y, 480, 1, '#9ab0b4');
          px(0, y + 2, 480, 1, '#1e2226');
        }
      },
      { outline: false },
    );
    G.paint('foundry_bufferspr', 24, 34, 2, (px, f) => {
      box(px, 8, 2, 12, 30, IR);
      for (let i = 0; i < 5; i++) px(8, 3 + i * 6, 12, 3, i % 2 ? '#ffc04a' : '#d8402a');
      for (const y of [7, 25]) {
        px(2, y - 2, 7, 5, '#66757a');
        px(1, y - 3, 3, 7, '#b4c8c8');
      }
      px.disc(14, 16, 4, '#3a0c06');
      px.disc(14, 16, 3, f ? '#ff5a3a' : '#8a2018');
      if (f) px(13, 14, 2, 1, '#fff');
    });
    G.objTypes.foundry_rail = { r: 1, draw() {}, flat: true }; // drawn by drawRails: one object per track. s: {v, len, hot, buf(-1|0|1 end)}
    const drawRails = c => {
      for (const o of G.objs) {
        if (o.type !== 'foundry_rail') continue;
        const s = o.s;
        const L = s.len;
        const im = G.sprites.foundry_railspr.frames[0];
        const k = Math.min(1, o.t / 0.6);
        c.save();
        c.translate(Math.round(o.x), Math.round(o.y));
        if (s.v) c.rotate(HALF);
        const w = Math.round(L * k);
        c.drawImage(im, 0, 0, w, 22, -L / 2, -11, w, 22);
        if (s.hot) {
          c.globalAlpha = 0.55 + 0.35 * Math.sin(G.time * 18);
          c.fillStyle = '#ffb02a';
          c.fillRect(-L / 2, -7, L, 3);
          c.fillRect(-L / 2, 4, L, 3);
          c.globalAlpha = 0.9;
          c.fillStyle = '#fff0b0';
          for (let i = 0; i < L / 32; i++) {
            const q = ((i * 32 + G.time * 120) % L) * s.hot - (L / 2) * s.hot;
            for (let j = 0; j < 4; j++) {
              c.fillRect(Math.round(q - j * s.hot), -1 - j, 2, 1);
              c.fillRect(Math.round(q - j * s.hot), j, 2, 1);
            }
          }
        }
        c.restore();
        if (s.buf) {
          const bx = s.v ? 0 : s.buf * (L / 2 - 9);
          const by = s.v ? s.buf * (L / 2 - 9) : 0;
          G.draw(c, 'foundry_bufferspr', G.time * 3, o.x + bx, o.y + by, {
            rot: s.v ? s.buf * HALF : s.buf < 0 ? PI : 0,
          });
        }
      }
    };
    kind(
      'foundry_ember',
      11,
      11,
      2,
      (px, f) => {
        px.disc(5.5, 5.5, 5, DARK);
        px.disc(5.5, 5.5, 4, '#ff4a1a');
        px.disc(5.5 - f * 0.5, 5, 2.6, '#ffb03a');
        px(4, 3 + f, 2, 2, '#fff8d0');
      },
      { r: 3, fps: 9 },
    );
    SRC.foundry_ember = 'a spark from the wheels';
    // rolling stock
    G.paint(
      'foundry_wagon_h',
      66,
      42,
      2,
      (px, f) => {
        for (let i = 0; i < 9; i++) ball(px, 9 + i * 6, 9 + (i % 3), 5, 5, BK);
        for (let i = 0; i < 5; i++) px(12 + i * 10, 6 + (i % 2) * 2, 2, 1, '#ff8a2a');
        for (let y = 0; y < 20; y++) {
          const w = 31 - Math.max(0, y - 9) * 0.6;
          px(33 - w, 11 + y, w * 2, 1, y < 2 ? IR[3] : y < 9 ? CR[1] : y < 15 ? CR[1] : CR[0]);
        }
        px(4, 18, 58, 2, '#e8b04a');
        for (const x of [14, 32, 50]) px(x, 13, 2, 17, CR[2]);
        px(28, 21, 10, 6, '#e8d4a0');
        px(30, 23, 6, 1, '#7a2230');
        px(5, 31, 56, 3, BK[2]);
        px(0, 31, 5, 3, '#66757a');
        px(61, 31, 5, 3, '#66757a');
        for (const x of [16, 50]) {
          px.disc(x, 36, 5, BK[0]);
          px.disc(x, 36, 4, CR[1]);
          if (f) {
            px.line(x - 3, 36, x + 3, 36, CR[3]);
          } else {
            px.line(x, 33, x, 39, CR[3]);
          }
          px.disc(x, 36, 1.4, '#e8b04a');
        }
      },
      { ox: 34, oy: 32 },
    );
    G.paint(
      'foundry_wagon_v',
      42,
      50,
      2,
      (px, f) => {
        for (let i = 0; i < 6; i++) ball(px, 9 + i * 5, 9 + (i % 2) * 2, 5, 5, BK);
        px(16, 7, 2, 1, '#ff8a2a');
        box(px, 3, 12, 36, 24, CR);
        px(3, 20, 36, 2, '#e8b04a');
        px(12, 13, 2, 22, CR[2]);
        px(28, 13, 2, 22, CR[2]);
        px(16, 24, 10, 7, '#e8d4a0');
        px(18, 26, 6, 1, '#7a2230');
        px(2, 36, 38, 4, BK[2]);
        for (const x of [6, 30]) {
          px(x, 39, 6, 9, BK[0]);
          px(x, 40 + f * 4, 6, 2, CR[2]);
        }
      },
      { ox: 22, oy: 38 },
    );
    /** a loose wagon trundling up and down one track: a wall with somewhere to be */
    const wagPos = a => {
      const L = a.hi - a.lo;
      let q = (a.p0 - a.lo + a.t * a.sp * a.dir) % (2 * L);
      if (q < 0) q += 2 * L;
      return [a.lo + (q > L ? 2 * L - q : q), q > L ? -1 : 1];
    };
    ACT.wagon = {
      init(a) {
        a.s = lst(a, {
          shape: 'rect',
          x: 0,
          y: 0,
          ang: 0,
          len: a.v ? 32 : 58,
          w: a.v ? 34 : 20,
          active: 99,
          tick: 0.9,
          kb: 220,
          src: 'a loose wagon',
        });
      },
      step(a) {
        const [q] = wagPos(a);
        a.s.x = a.x = a.v ? a.c : q;
        a.s.y = a.y = a.v ? q : a.c;
      },
      end(a) {
        G.fx('foundry_steam', a.x, a.y, { n: 8, r: 30 });
        G.fx('foundry_cogs', a.x, a.y);
      },
      over(c, a, px) {
        const blink = a.dur - a.t < 1.2 && G.frame % 8 < 4;
        px.ell(a.x, a.y + 7, a.v ? 20 : 33, 7, 'rgba(0,0,0,.4)');
        G.draw(c, a.v ? 'foundry_wagon_v' : 'foundry_wagon_h', a.t * 5, a.x, a.y, blink ? { alpha: 0.5 } : null);
      },
    };
    ACT.freight = {
      step(a) {
        const e = G.enemy(a.eid);
        if (!e || e.flags & 32) return;
        a.on = 1;
        if (!a.C) {
          a.C = Array.from({ length: a.n }, () =>
            lst(a, {
              shape: 'rect',
              x: -99,
              y: -99,
              ang: 0,
              len: a.v ? 40 : 60,
              w: a.v ? 34 : 22,
              active: 99,
              tick: 0.9,
              kb: 200,
              src: 'a coal wagon',
            }),
          );
        }
        a.C.forEach((s, i) => {
          const g = (a.v ? 56 : 82) + i * (a.v ? 46 : 66);
          s.x = e.x - (a.v ? 0 : a.dir * g);
          s.y = e.y - (a.v ? a.dir * g : 0);
        });
      },
      over(c, a, px) {
        if (!a.C || !a.on) return;
        const e = G.enemy(a.eid);
        const r = e && e.room && e.room.w ? e.room : G.roomAt(G.cam.x, G.cam.y);
        if (r) {
          c.beginPath();
          c.rect(r.x * 16, r.y * 16 - 20, r.w * 16, r.h * 16 + 20);
          c.clip();
        }
        for (const s of a.C) {
          px.ell(s.x, s.y + 7, a.v ? 20 : 33, 7, 'rgba(0,0,0,.4)');
          G.draw(c, a.v ? 'foundry_wagon_v' : 'foundry_wagon_h', a.t * 14, s.x, s.y + Math.sin(a.t * 30 + s.x) * 0.6);
        }
      },
    };
    /** whistle: it breathes in, then a wall of steam shoves everyone away from it. Harmless by itself; mind what is behind you */
    ACT.steam = {
      dur: 2,
      step(a, dt) {
        const e = G.enemy(a.eid);
        if (!e) return;
        if (a.t > 0.8 && !a.q) {
          a.q = 1;
          G.sfx('steam', e.x, e.y);
          G.shake(6);
        }
        if (a.t < 0.8 || a.t > 1.75) return;
        for (const p of G.locals()) {
          const d = G.dist(p.x, p.y, e.x, e.y);
          if (d < a.r && !p.downed && !(p.dashT > 0)) {
            const g = G.ang(e.x, e.y, p.x, p.y);
            const v = 90 + 170 * (1 - d / a.r);
            G.move(p, Math.cos(g) * v * dt, Math.sin(g) * v * dt, 4, false);
          }
        }
        if (G.frame % 2 === 0) {
          const g = Math.random() * TAU;
          G.part({
            x: e.x + Math.cos(g) * 30,
            y: e.y - 6 + Math.sin(g) * 18,
            vx: Math.cos(g) * 260,
            vy: Math.sin(g) * 260,
            life: 0.7,
            shape: 'spr',
            spr: 'foundry_puff',
            f: (Math.random() * 3) | 0,
            drag: 1,
          });
        }
      },
      under(c, a, px) {
        const e = G.enemy(a.eid);
        if (!e) return;
        if (a.t < 0.8) {
          c.globalAlpha = 0.5;
          c.strokeStyle = '#eaf4f4';
          for (let i = 0; i < 3; i++) {
            const k = 1 - ((a.t * 1.6 + i / 3) % 1);
            c.beginPath();
            c.arc(e.x, e.y, 20 + k * (a.r - 20), 0, TAU);
            c.stroke();
          }
        } else {
          for (let i = 0; i < 26; i++) {
            const g = (i / 26) * TAU + Math.floor(a.t * 10) * 0.3;
            const k = (a.t * 2.4 + i * 0.37) % 1;
            const r0 = 30 + k * a.r * 0.8;
            c.globalAlpha = 0.6 * (1 - k);
            px.line(
              e.x + Math.cos(g) * r0,
              e.y + Math.sin(g) * r0,
              e.x + Math.cos(g) * (r0 + 18),
              e.y + Math.sin(g) * (r0 + 18),
              '#ffffff',
              2,
            );
          }
        }
      },
    };
    const doorOf = e => ({ x: e.x - e.face * 34, y: e.y + 9 });
    /** ALL ABOARD: a kind yellow light and a gentle pull toward the open door */
    ACT.board = {
      step(a, dt) {
        const e = G.enemy(a.eid);
        if (!e || a.t < 0.5) return;
        const d0 = doorOf(e);
        for (const p of G.locals()) {
          const d = G.dist(p.x, p.y, d0.x, d0.y);
          if (d < a.r && d > 6 && !p.downed && !(p.dashT > 0) && !p.rooted) {
            const v = 34 + 40 * Math.min(1, a.t / 2);
            G.move(p, ((d0.x - p.x) / d) * v * dt, ((d0.y - p.y) / d) * v * dt, 4, false);
          }
        }
      },
      under(c, a, px) {
        const e = G.enemy(a.eid);
        if (!e) return;
        const d = doorOf(e);
        const k = Math.min(1, a.t * 2, (a.dur - a.t) * 3);
        c.fillStyle = '#ffd77a';
        for (let i = 0; i < a.r; i += 2) {
          c.globalAlpha = 0.26 * k * (1 - i / a.r);
          const w = 16 + i * 1.25;
          c.fillRect(Math.round(d.x - w / 2), Math.round(d.y + i * 0.8), Math.round(w), 2);
        }
        c.globalAlpha = 0.8 * k;
        for (let i = 0; i < 16; i++) {
          const g = i * 2.4;
          const q = 1 - ((a.t * 0.7 + i / 16) % 1);
          const x = d.x + Math.cos(g) * q * a.r;
          const y = d.y + Math.abs(Math.sin(g)) * q * a.r * 0.8;
          px(x, y, 2, 2, '#fff0b0');
        }
        c.globalAlpha = k;
        tellRing(c, d.x, d.y, 17, 0.5 + 0.5 * Math.sin(G.time * 6), 0.6);
      },
    };
    G.enemies.foundry_nine = {
      name: 'Engine Nine',
      title: 'The Iron That Will Not Stop',
      floor: 2,
      boss: true,
      hp: 700,
      touch: 0,
      speed: 0,
      r: 23,
      cost: 99,
      anchored: true,
      heavy: true,
      fly: true,
      color: '#b83c44',
      noShadow: true,
      zoff: 8,
      // anim 0/5 standing, 1 running, 2 doors open, 3 whistle, 4 staggered, 6 running backwards, 7 shovelling run. aux 0 side-on, 1 toward you, 2 away
      draw(c, e, o) {
        const a = e.anim;
        const px = G.pen(c);
        const v = e.aux;
        const run = a === 1 || a === 6 || a === 7;
        const swell = a === 3 ? Math.min(1, e.at / 0.8) * (e.at < 0.8 ? 1 : 0.2) : 0;
        const x =
          e.x + (a === 4 && e.at < 0.4 ? Math.sin(e.at * 90) * 3 : swell ? Math.sin(G.time * 70) * swell * 2 : 0);
        const y = e.y;
        const r = e.room && e.room.w ? e.room : G.roomAt(e.x, e.y);
        c.save();
        if (r && r.w) {
          c.beginPath();
          c.rect(r.x * 16, r.y * 16 - 24, r.w * 16, r.h * 16 + 24);
          c.clip();
        }
        if (v) {
          px.ell(x, y + 8, 24, 9, 'rgba(0,0,0,.45)');
        } else {
          px.ell(x, y + 9, 52, 8, 'rgba(0,0,0,.45)');
        }
        const m = {
          sx: 1 + swell * 0.07,
          sy: 1 + swell * 0.1,
          rot: a === 4 && !v ? e.face * 0.1 * Math.min(1, e.at * 5) : 0,
        };
        const up = a === 6 ? (v === 1 ? 2 : 1) : v;
        if (v) {
          soft(
            c,
            up === 2 ? 'foundry_nine_u' : a === 4 ? 'foundry_nine_dopen' : 'foundry_nine_d',
            e.at * (run ? 16 : 3),
            x,
            y,
            o,
            { ...m, rot: 0, flip: false },
          );
        } else {
          soft(
            c,
            a === 4 || a === 7
              ? 'foundry_nine_open'
              : a === 2
                ? 'foundry_nine_door'
                : run
                  ? 'foundry_nine_h'
                  : 'foundry_nine_stop',
            a === 7 ? e.at * 14 : (a === 6 ? -1 : 1) * e.at * (run ? 26 : 4) + 400,
            x,
            y,
            o,
            m,
          );
        }
        c.restore();
        const fx = v ? x : x + e.face * 31;
        const fy = y - (v ? 48 : 46);
        if (ev(run ? 2 : 14)) G.fx('foundry_steam', fx, fy, { n: 1, r: run ? 10 : 4, up: run ? 20 : 26 });
        if (a === 6 && ev(2)) G.fx('foundry_cogs', x, y + 8, { n: 2 });
        if (a === 4) {
          daze(px, x, y - 52, e.at);
          if (ev(5)) G.fx('foundry_cogs', x - e.face * 13, y - 8, { n: 2 });
        }
        if (a === 2 && e.at > 1.1 && !grabs.length) {
          G.text(c, '. . .'.slice(0, 1 + Math.floor((e.at - 1.1) * 4)), x - e.face * 34, y - 58, '#ffe0a0', 'c');
        } // holds the door. No one ever boards.
      },
      onHurt(e, d, pid) {
        tally(e, d, pid);
        return e.anim === 4 ? d * 1.5 : undefined;
      },
      onDeath(e) {
        bossOver(e);
        for (const o of G.objs.filter(o => o.type === 'foundry_rail')) G.delObj(o);
      },
      *brain(e) {
        const A = room(e);
        const d = e.data;
        const OX = Math.min(150, A.w / 2 - 70);
        const OY = Math.min(104, A.h / 2 - 52);
        const R = () => G.objs.filter(o => o.type === 'foundry_rail');
        const hide = on => {
          if (on) {
            e.flags |= 32;
          } else {
            e.flags &= ~32;
          }
        };
        const pose = (v, dir) => {
          e.aux = v ? (dir > 0 ? 1 : 2) : 0;
          if (!v) e.face = dir;
        };
        const at = (rail, q) => {
          e.x = G.clamp(rail.s.v ? rail.x : rail.x + q, A.x0 - 12, A.x1 + 12);
          e.y = G.clamp(rail.s.v ? rail.y + q : rail.y, A.y0 - 12, A.y1 + 12);
        };
        const busy = o => (d.wag || []).some(w => w.id === o.id && w.until > e.t);
        const hot = (o, h, off) => {
          G.setObj(o, { hot: h });
          if (off)
            G.start(
              (function* () {
                yield off;
                if (G.obj(o.id)) G.setObj(o, { hot: 0 });
              })(),
            );
        };
        const buffers = () => {
          G.R.shuffle(R().filter(o => !busy(o))).forEach((o, i) => {
            const buf = i < 2 ? G.R.pick([-1, 1]) : 0;
            if (o.s.buf !== buf) G.setObj(o, { buf });
          });
          G.castSfx('doorLock', A.cx, A.cy);
        };
        const body = (v, T = 99) =>
          bs(e, {
            shape: 'rect',
            x: e.x,
            y: e.y,
            ang: v ? HALF : 0,
            len: v ? 46 : 92,
            w: v ? 38 : 28,
            delay: 0,
            active: T,
            tick: 0.9,
            dmg: 1,
            style: 'none',
            follow: e.id,
            kb: 200,
            src: 'Engine Nine',
          });
        /** one crossing at speed; the points for the next track are thrown while it is still running. true = met a buffer stop */
        const cross = function* (rail, dir, o = {}) {
          const L = rail.s.len;
          const sp = o.sp || 330;
          const buf = rail.s.buf === dir;
          const end = L / 2 - (buf ? 52 : -40);
          const v = rail.s.v;
          const h = v ? HALF : 0;
          if (!o.lit) {
            hot(rail, dir);
            G.castSfx('steam', rail.x, rail.y);
          }
          bs(e, {
            shape: 'line',
            x: v ? rail.x : rail.x - (dir * L) / 2,
            y: v ? rail.y - (dir * L) / 2 : rail.y,
            ang: dir > 0 ? h : h + PI,
            len: L,
            w: v ? 40 : 34,
            delay: o.warn || 1,
            active: 0.05,
            dmg: 0,
            style: 'slash',
          });
          yield o.warn || 1;
          let q = -L / 2 - 30;
          pose(v, dir);
          at(rail, dir * q);
          hide(false);
          G.setAnim(e, 1);
          G.castSfx('bossRoar', rail.x, rail.y);
          const b = body(v);
          let n = 0;
          let k = 0;
          let fr = o.cars ? act(e, 'freight', { v, dir, n: o.cars, dur: 9 }) : 0;
          let thrown = !o.next;
          while (q < end) {
            const dt = (yield 0) || 0;
            q += sp * dt;
            at(rail, dir * Math.min(q, end));
            if (!thrown && q > -L * 0.1) {
              thrown = 1;
              o.next();
            }
            n -= sp * dt;
            if (!o.cars && n <= 0 && Math.abs(q) < L / 2 - 20) {
              n = 64;
              k++;
              for (const s of [-1, 1]) {
                shoot({
                  k: 'foundry_ember',
                  x: e.x,
                  y: e.y - 2,
                  a: (v ? 0 : HALF) + (s > 0 ? 0 : PI) + ((k % 3) - 1) * 0.22,
                  s: 45,
                  acc: 60,
                  max: 104,
                  life: 3.4,
                });
              }
            }
            if (fr && q > L * 0.16) {
              // uncoupled: the wagons keep the momentum and the grudge
              endAct(fr);
              fr = 0;
              G.castSfx('clink', e.x, e.y);
              G.castFx('foundry_cogs', e.x, e.y, { n: 16 });
              const g0 = v ? 56 : 82;
              const g = v ? 46 : 66;
              const c0 = v ? rail.y : rail.x;
              for (let i = 0; i < o.cars; i++) {
                act(e, 'wagon', {
                  v,
                  c: v ? rail.x : rail.y,
                  p0: G.clamp((v ? e.y : e.x) - dir * (g0 + i * g), c0 - L / 2 + 30, c0 + L / 2 - 30),
                  lo: c0 - L / 2 + 30,
                  hi: c0 + L / 2 - 30,
                  dir: i % 2 ? -dir : dir,
                  sp: 58 + i * 10,
                  dur: o.keep || 11,
                });
              }
              (d.wag = d.wag || []).push({ id: rail.id, until: e.t + (o.keep || 11) + 1 });
              if (rail.s.buf) G.setObj(rail, { buf: 0 });
            }
          }
          G.stopStrike(b);
          hot(rail, 0);
          if (buf && rail.s.buf === dir) {
            G.castFx('blast', e.x + (v ? 0 : dir * 44), e.y + (v ? dir * 30 : 0), { r: 34, color: '#ffc04a' });
            G.castFx('foundry_cogs', e.x, e.y, { n: 24 });
            G.castSfx('explode', e.x, e.y);
            for (const u of R()) {
              if (u.s.buf || u.s.hot) G.setObj(u, { buf: 0, hot: 0 });
            }
            yield* stagger(e, 4, 'DERAILED!', 3.6);
            d.wag = [];
            return true;
          }
          hide(true);
          return false;
        };
        const pick = skip => {
          const t = G.R.pick(G.alive()) || { x: A.cx, y: A.cy };
          const L = R()
            .filter(o => o !== skip && !busy(o))
            .sort((a, b) => Math.abs(a.s.v ? t.x - a.x : t.y - a.y) - Math.abs(b.s.v ? t.x - b.x : t.y - b.y));
          const o = L[0];
          if (!o) return null;
          const u = o.s.v ? t.y - o.y : t.x - o.x;
          return [o, o.s.buf || (u > 0 ? 1 : -1)];
        };
        const arrive = function* () {
          const L = R().filter(o => !o.s.v && !busy(o));
          const t = lead(e, 0);
          const rail = L.sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y))[0] || R().find(o => !o.s.v);
          const dir = t.x > A.cx ? 1 : -1;
          const stop = G.clamp((t.x - A.cx) * 0.7, -110, 110) * dir;
          hot(rail, dir);
          G.castSfx('bell', rail.x, rail.y);
          yield 0.9;
          pose(0, dir);
          let q = -rail.s.len / 2 - 40;
          at(rail, dir * q);
          hide(false);
          G.setAnim(e, 1);
          const b = body(0);
          while (q < stop - 3) {
            const dt = (yield 0) || 0;
            q += Math.max(18, Math.min(260, (stop - q) * 2.6)) * dt;
            at(rail, dir * q);
          }
          G.stopStrike(b);
          hot(rail, 0);
          G.castFx('foundry_steam', e.x, e.y + 6, { n: 10, r: 50 });
          G.castSfx('steam', e.x, e.y);
          G.setAnim(e, 5);
        };
        const leave = function* () {
          if (e.flags & 32) return;
          if (e.aux) {
            const dir = e.aux === 1 ? -1 : 1;
            G.setAnim(e, 6);
            let v = 20;
            const b = body(1);
            while (e.y > A.y0 - 11 && e.y < A.y1 + 11) {
              const dt = (yield 0) || 0;
              v += 260 * dt;
              e.y += dir * v * dt;
            }
            G.stopStrike(b);
            hide(true);
            return;
          }
          G.setAnim(e, 5);
          G.castSfx('bell', e.x, e.y);
          yield 0.45;
          G.setAnim(e, 1);
          const dir = e.face;
          let v = 20;
          const b = body(0);
          while (e.x > A.x0 - 11 && e.x < A.x1 + 11) {
            const dt = (yield 0) || 0;
            v += 420 * dt;
            e.x += dir * v * dt;
          }
          G.stopStrike(b);
          hide(true);
        };
        if (!d.intro) {
          d.intro = 1;
          d.was = 1;
          d.wag = [];
          inv(e, true);
          hide(true);
          G.setAnim(e, 5);
          e.x = A.x0 - 12;
          e.y = A.cy;
          for (const [v, o] of [
            [0, 0],
            [0, -OY],
            [0, OY],
            [1, -OX],
            [1, OX],
            [1, 0],
          ]) {
            G.addObj(
              'foundry_rail',
              A.cx + (v ? o : 0),
              A.cy + (v ? 0 : o),
              { v, len: v ? A.h : A.w, hot: 0, buf: 0 },
              e.room && e.room.w ? e.room : null,
            );
            G.castSfx('clink', A.cx, A.cy);
            yield 0.13;
          }
          G.castSfx('steam', A.x0, A.cy);
          yield 0.3;
          yield* arrive();
          G.castSfx('bossRoar', e.x, e.y);
          G.setAnim(e, 2);
          yield 1.2;
          inv(e, false);
          buffers();
          yield* leave();
        }
        const lob = (n, sp) => {
          for (let i = 0; i < n; i++) {
            const t = G.R.pick(G.alive());
            if (!t) return;
            const q =
              i % 2
                ? inside(e, A.cx + G.R.range(-120, 120), A.cy + G.R.range(-80, 80), 14)
                : inside(e, t.x + (t.vx || 0) * 0.5, t.y + (t.vy || 0) * 0.5, 14);
            act(e, 'lob', {
              x0: Math.round(e.x - e.face * 13),
              y0: Math.round(e.y - 14),
              x: Math.round(q.x),
              y: Math.round(q.y),
              T: sp || 1,
            });
          }
        };
        const ATK = {
          *express(p) {
            let nx = null;
            let last = null;
            for (let i = 0; i < 2 + p; i++) {
              const c = nx || pick(last);
              if (!c) break;
              const lit = !!nx;
              nx = null;
              const more = i < 1 + p;
              if (
                yield* cross(c[0], c[1], {
                  lit,
                  warn: lit ? 0.55 : 1.05,
                  sp: 320 + p * 20,
                  next:
                    more &&
                    (() => {
                      nx = pick(c[0]);
                      if (nx) {
                        G.castSfx('doorLock', nx[0].x, nx[0].y);
                        hot(nx[0], nx[1]);
                      }
                    }),
                })
              ) {
                return;
              }
              last = c[0];
            }
          },
          *freight(p) {
            for (let i = 0; i < Math.min(2, p); i++) {
              const L = R().filter(o => !busy(o) && !o.s.buf);
              const t = lead(e, 0);
              const o = L.sort(
                (a, b) => Math.abs(a.s.v ? t.x - a.x : t.y - a.y) - Math.abs(b.s.v ? t.x - b.x : t.y - b.y),
              )[i ? L.length - 1 : 0];
              if (o) {
                yield* cross(o, G.R.pick([-1, 1]), { cars: o.s.v ? 2 : 3, sp: 225, warn: 1.15, keep: 10 + p * 2 });
              }
            }
          },
          *lap(p) {
            // round the outside, stoking as it goes; then the brakes, and back the way it came
            const top = R().find(o => !o.s.v && o.y < A.cy - 9);
            const loop = [
              [OX, -OY, 1, 1],
              [OX, OY, 0, -1],
              [-OX, OY, 1, -1],
              [-OX, -OY, 0, 1],
            ];
            const outer = R().filter(o => (o.s.v ? Math.abs(o.x - A.cx) > 9 : Math.abs(o.y - A.cy) > 9));
            for (const o of outer) {
              hot(o, 1);
              if (o.s.buf) G.setObj(o, { buf: 0 });
            }
            G.castSfx('bell', A.cx, A.cy);
            yield 1.1;
            e.x = A.x0 - 12;
            e.y = A.cy - OY;
            pose(0, 1);
            hide(false);
            G.setAnim(e, 7);
            let b = body(0);
            let bv = 0;
            let sp = 150;
            let i = 0;
            let coal = 0.4;
            let legs = p === 1 ? 6 : 5;
            let back = false;
            const P = [];
            P.push([A.x0 - 12, A.cy - OY]);
            const run = function* (tx, ty, vert, dir, face) {
              pose(vert, face);
              if (vert !== bv) {
                G.stopStrike(b);
                b = body(vert);
                bv = vert;
              }
              while (true) {
                const dt = (yield 0) || 0;
                sp = Math.min(205 + p * 22, sp + 60 * dt);
                const D = G.dist(e.x, e.y, tx, ty);
                const m = sp * dt;
                coal -= dt;
                if (coal <= 0) {
                  coal = back ? 0.5 : 0.62 - p * 0.06;
                  lob(1);
                  G.castSfx('fire', e.x, e.y);
                }
                if (D <= m) {
                  e.x = tx;
                  e.y = ty;
                  break;
                }
                e.x += ((tx - e.x) / D) * m;
                e.y += ((ty - e.y) / D) * m;
              }
              G.castFx('foundry_cogs', e.x, e.y + 6, { n: 6 });
              G.castSfx('clink', e.x, e.y);
            };
            yield* run(A.cx + OX, A.cy - OY, 0, 1, 1);
            for (; i < legs; i++) {
              const [x, y, vert, dir] = [
                [OX, OY, 1, 1],
                [-OX, OY, 0, -1],
                [-OX, -OY, 1, -1],
                [OX, -OY, 0, 1],
              ][i % 4];
              P.push([e.x, e.y]);
              yield* run(A.cx + x, A.cy + y, vert, dir, dir);
            }
            if (p > 1) {
              G.setAnim(e, 5);
              G.castSfx('gear', e.x, e.y);
              G.castFx('foundry_cogs', e.x, e.y + 8, { n: 26 });
              yield 0.7;
              back = true;
              sp = 90;
              G.setAnim(e, 6);
              for (let k = 0; k < 2 + p; k++) {
                i--;
                const [x, y] = [
                  [OX, -OY],
                  [OX, OY],
                  [-OX, OY],
                  [-OX, -OY],
                ][((i % 4) + 4) % 4];
                const tx = A.cx + x;
                const ty = A.cy + y;
                const vert = Math.abs(tx - e.x) < 3 ? 1 : 0;
                yield* run(tx, ty, vert, 0, vert ? (ty > e.y ? -1 : 1) : tx > e.x ? -1 : 1);
              }
            }
            for (const o of outer) hot(o, 0); // out through the nearest tunnel
            const vx = e.x > A.cx ? 1 : -1;
            pose(0, back ? -vx : vx);
            G.stopStrike(b);
            b = body(0);
            while (e.x > A.x0 - 11 && e.x < A.x1 + 11) {
              const dt = (yield 0) || 0;
              e.x += vx * sp * dt;
            }
            G.stopStrike(b);
            hide(true);
          },
          *station(p) {
            // it stops where you are, opens its doors, and waits
            yield* arrive();
            yield 0.25;
            G.setAnim(e, 2);
            G.castSfx('door', e.x, e.y);
            const T = 2.9;
            const id = act(e, 'board', { r: 130 + p * 12, dur: T });
            let v = null;
            yield* during(T, (dt, q) => {
              const D = doorOf(e);
              if (q > 0.8) v = inReach(D.x, D.y, 13);
              return !!v;
            });
            endAct(id);
            if (v) {
              yield* hold(e, v, { dur: 1.4, ox: -34, oy: 2, src: 'a train' });
            }
            G.setAnim(e, 3);
            act(e, 'steam', { r: 170 });
            const L = G.R.shuffle(R().filter(o => !busy(o) && (o.s.v || Math.abs(o.y - e.y) > 9))).slice(0, 1 + p);
            L.forEach((o, i) => {
              const h = o.s.v ? HALF : 0;
              const w = 0.9 + i * 0.28;
              hot(o, 1, w + 0.5);
              bs(e, {
                shape: 'line',
                x: o.s.v ? o.x : o.x - o.s.len / 2,
                y: o.s.v ? o.y - o.s.len / 2 : o.y,
                ang: h,
                len: o.s.len,
                w: 26,
                delay: w + 0.25,
                active: 0.4,
                dmg: 1,
                style: 'beam',
                color: '#ffc04a',
                src: 'a train',
              });
            });
            yield 1.9;
            G.setAnim(e, 5);
            yield 0.8;
            if (!R().some(o => o.s.buf) && e.t - (d.lastStag || -99) > 8) buffers();
            yield* leave();
          },
        };
        while (true) {
          const p = phase(e);
          if (p !== d.was) {
            d.was = p;
            G.clearBullets(A.cx, A.cy, 500);
            G.castSfx('bossRoar', A.cx, A.cy);
            G.castFx('foundry_steam', e.x, e.y, { n: 24, r: 90 });
            buffers();
          }
          yield* leave();
          if (!R().some(o => o.s.buf) && e.t - (d.lastStag || -99) > 14) buffers();
          yield 0.25;
          yield* ATK[bag(e, ['express', 'lap', 'station', 'freight'])](p);
          if (e.anim === 4) {
            G.setAnim(e, 5);
            yield 0.4;
          }
        }
      },
    };
    /** a shovelful of burning coal, lobbed. Lands exactly in its ring and smoulders. */
    ACT.lob = {
      init(a) {
        a.dur = a.T + 1.7;
        lst(a, { shape: 'circle', x: a.x, y: a.y, r: 18, delay: a.T, active: 1.6, tick: 0.9, src: 'a shovel of coal' });
      },
      step(a) {
        if (a.t > a.T && !a.q) {
          a.q = 1;
          G.fx('blast', a.x, a.y, { r: 18, color: '#ff8a2a' });
          G.sfx('fire', a.x, a.y);
        }
      },
      under(c, a, px) {
        if (a.t < a.T) {
          tellRing(c, a.x, a.y, 18, a.t / a.T);
          return;
        }
        const k = Math.min(1, (a.dur - a.t) * 3);
        c.globalAlpha = 0.5 * k;
        px.disc(a.x, a.y, 17, '#5a1408');
        c.globalAlpha = k;
        for (let i = 0; i < 9; i++) {
          const g = i * 2.4;
          const r = Math.sqrt(i / 9) * 15;
          const x = a.x + Math.cos(g) * r;
          const y = a.y + Math.sin(g) * r;
          const h = 3 + (((G.frame >> 2) + i) % 4);
          px(x - 2, y - 1, 4, 3, '#2a1410');
          px(x - 1, y - h, 2, h, '#ff8a2a');
          px(x, y - h + 2, 1, 2, '#fff0b0');
        }
      },
      over(c, a, px) {
        if (a.t > a.T) return;
        const k = a.t / a.T;
        const x = G.lerp(a.x0, a.x, k);
        const y = G.lerp(a.y0, a.y, k) - Math.sin(k * PI) * 60;
        px.disc(x, y, 6, DARK);
        px.disc(x, y, 5, '#3a1c14');
        px.disc(x - 1, y - 1, 3, '#ff6a1a');
        px(x - 2, y - 2, 2, 2, '#ffe0a0');
      },
    };

    const glows = glowList('foundry', { face: { 3: [34, '#ff9a3a', 0, 4, 0.4] }, haz: [1, 'steam'] });
    G.themes.foundry = {
      id: 'foundry',
      name: 'Clockwork Foundry',
      subtitle: 'The machines never stopped.',
      floor: 2,
      void: '#0b0706',
      edge: 'rgba(232,168,80,.4)',
      pitEdge: '#070404',
      dark: 0.4,
      darkCol: '#0c0806',
      sight: 128,
      tiles: {
        floor: 'foundry_floor',
        wallTop: 'foundry_top',
        wallFace: 'foundry_face',
        pit: 'foundry_pit',
        haz: 'foundry_vent',
        spec: 'foundry_belt',
        low: 'foundry_low',
        crack: 'foundry_crack',
        door: 'foundry_door',
      },
      specDir: true,
      decor: [],
      decorDensity: 9,
      props: [
        { type: 'foundry_crate', weight: 4 },
        { type: 'foundry_boiler', weight: 2 },
        { type: 'foundry_lamp', weight: 2 },
      ],
      enemies: ['foundry_ticker', 'foundry_spitter', 'foundry_sawyer', 'foundry_piston', 'foundry_wasp'],
      boss: 'foundry_boss',
      bosses: ['foundry_boss', 'foundry_nine'],
      miniboss: 'foundry_foreman',
      hazardStyle: { haz: 0.55, spec: 1, pit: 0.4, low: 0.6 },
      music: { root: 45, scale: 'dorian', bpm: 120, mood: 'mech' },
      onTile(p, tile, m) {
        if (tile === T.SPEC) return { x: [46, 0, -46, 0][m & 3], y: [0, 46, 0, -46][m & 3] };
        if (vent(Math.floor(p.x / 16), Math.floor(p.y / 16)) === 2 && p.iframes <= 0) {
          G.damagePlayer(p, 1, 'a steam vent');
        }
      },
      drawTile(c, x, y, t) {
        if (t !== T.HAZ) return false;
        const v = vent(x, y);
        const j = v === 1 ? (G.frame >> 1) % 2 : 0;
        c.drawImage(G.sprites.foundry_vent.frames[v], x * 16 + j, y * 16);
        return true;
      },
      update(dt) {
        stepActs(dt);
        if (G.frame % 4) return;
        const cx = Math.floor(G.cam.x / 16);
        const cy = Math.floor(G.cam.y / 16);
        if (G.parts.length < 420) {
          for (let i = 0; i < 26; i++) {
            const x = cx + Math.floor(Math.random() * 32 - 16);
            const y = cy + Math.floor(Math.random() * 20 - 10);
            if (G.tile(x, y) === T.HAZ && vent(x, y) === 2) {
              G.part({
                x: x * 16 + 3 + Math.random() * 10,
                y: y * 16 + 10,
                vx: Math.random() * 8 - 4,
                vy: -46,
                life: 0.5,
                shape: 'spr',
                spr: 'foundry_puff',
                f: (Math.random() * 3) | 0,
              });
            }
          }
        }
        if (Math.random() < 0.08) {
          G.fx('foundry_steam', G.cam.x + (Math.random() - 0.5) * 440, G.cam.y + (Math.random() - 0.5) * 260, {
            n: 2,
            r: 5,
            up: 20,
          });
        }
      },
      drawUnder(c) {
        rug(c, 'foundry_dial', 0.5);
        drawRails(c);
        drawActs(c, 0);
        const X = Math.floor((G.cam.x - 300) / 230);
        const Y = Math.floor((G.cam.y - 200) / 190);
        for (let j = 0; j < 4; j++) {
          for (let i = 0; i < 4; i++) {
            const a = X + i;
            const b = Y + j;
            G.draw(c, 'foundry_shadowgear', 0, a * 230 + (b & 1) * 115 + 60, b * 190 + 70, {
              alpha: 0.13,
              rot: G.time * 0.16 * ((a + b) & 1 ? 1 : -1),
            });
          }
        }
      },
      drawOver(c, ox, oy) {
        drawActs(c, 1);
        drawGrabs(c);
        for (const g of glows()) {
          if (g.col !== 'steam') {
            G.glow(c, g.x, g.y, g.r, g.col, g.a + Math.sin(G.time * 9 + (g.h % 7)) * 0.05);
            continue;
          }
          for (const [vx, k] of [
            [g.x, 0],
            [g.x + 16, 1],
          ]) {
            const X = vx >> 4;
            const Y = g.y >> 4;
            if (G.tile(X, Y) !== T.HAZ || vent(X, Y) !== 2) continue;
            for (let i = 0; i < 3; i++) {
              const q = (G.time * 2.6 + i / 3 + k * 0.5) % 1;
              G.draw(c, 'foundry_puff', q * 3, vx + Math.sin(i * 9 + X) * 4, g.y + 4 - q * 20, {
                alpha: 0.8 * (1 - q),
              });
            }
          }
        }
        for (const o of G.objs) {
          if (o.type === 'foundry_lamp') G.glow(c, o.dx, o.dy - 14, 30, '#ffa53a', 0.3);
        }
        motes(14, ox, oy, 5, -14, (x, y, i, t) => {
          c.fillStyle = Math.sin(t * 5 + i) > 0 ? '#ffc04a' : '#a5492a';
          c.fillRect(x, y, 1, 1);
        });
      },
      lights: () => glows().filter(g => g.r > 1),
    };
    // decor frames must be separate sprites (render picks by array index)
    G.themes.foundry.decor = [0, 1, 2, 3, 4, 5].map(i => {
      const n = 'foundry_decor' + i;
      const s = G.sprites.foundry_decor;
      G.sprites[n] = { ...s, name: n, frames: [s.frames[i]], white: [null] };
      return n;
    });
  }

  // =====================================================================================================
  //  FUNGAL HOLLOW — indigo dark, magenta and cyan glow, bounce caps, slow spore clouds, amber sting-mire
  // =====================================================================================================
  {
    const MG = ['#5a1058', '#b82a94', '#f45ec4', '#ffd0f0'];
    const CY = ['#0e4a5e', '#1e8ea0', '#4fe0dc', '#d8fff4'];
    const ST = ['#6a5478', '#a894b0', '#dccfda', '#ffffff'];
    const IN = ['#1a1236', '#33245e', '#54408c', '#8a74c4'];
    const SKY = '#7ad8ff';
    // cap(): the shared mushroom silhouette
    const cap = (px, cx, cy, rx, ry, r, spots = [], sc = r[3]) => {
      for (let y = 0; y <= ry; y++) {
        const hw = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
        px(cx - hw, cy - y, hw * 2, 1, y < ry * 0.25 ? r[0] : r[1]);
        if (y > ry * 0.25) px(cx - hw + 1, cy - y, Math.max(1, hw * 0.9), 1, y > ry * 0.5 ? r[2] : r[1]);
      }
      px(cx - rx + 1, cy + 1, rx * 2 - 2, 1, r[0]);
      for (const [x, y, w = 2] of spots) {
        px(cx + x, cy - y, w, Math.max(1, w - 1), sc);
      }
    };
    G.paint(
      'fungal_floor',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, '#241c42');
        const R = G.rng(f * 77 + 5);
        for (let i = 0; i < 16; i++) {
          px(R.i(0, 15), R.i(0, 15), R.i(1, 3), 1, R.pick(['#2b224e', '#1e1738', '#2b224e', '#302658']));
        }
        if (f === 1) {
          px.line(0, 10, 6, 7, '#4a3a80');
          px.line(6, 7, 11, 9, '#4a3a80');
          px.line(11, 9, 15, 5, '#4a3a80');
          px.line(6, 7, 7, 2, '#3c2f6a');
        }
        if (f === 2) {
          px.line(4, 0, 6, 6, '#4a3a80');
          px.line(6, 6, 3, 15, '#4a3a80');
          px.line(6, 6, 13, 10, '#3c2f6a');
          px(6, 6, 1, 1, '#4fe0dc');
        }
        if (f === 3) {
          px.ell(8, 9, 5, 3, '#1c3a50');
          px.ell(7, 8, 3, 1, '#24506a');
          px(4, 6, 1, 1, '#1e8ea0');
          px(11, 7, 1, 1, '#1e8ea0');
        }
        if (f === 4) {
          for (const [x, y] of [
            [3, 4],
            [10, 3],
            [6, 11],
            [12, 12],
          ]) {
            px(x, y, 3, 2, '#1a1434');
            px(x, y, 3, 1, '#3a2e68');
          }
        }
      },
      NOOUT,
    );
    G.paint(
      'fungal_top',
      16,
      16,
      4,
      (px, f) => {
        px(0, 0, 16, 16, '#120c26');
        const R = G.rng(f * 31 + 9);
        for (let i = 0; i < 12; i++) px(R.i(0, 14), R.i(0, 15), 2, 1, R.pick(['#1a1236', '#0e081e']));
        if (f === 1) {
          px(5, 6, 3, 2, '#3a1048');
          px(6, 5, 1, 1, '#5a1058');
        }
        if (f === 2) {
          px(10, 9, 2, 1, '#0e4a5e');
          px(4, 4, 1, 1, '#1e8ea0');
        }
      },
      NOOUT,
    );
    G.paint(
      'fungal_face',
      16,
      16,
      7,
      (px, f) => {
        px(0, 0, 16, 16, '#2a1e4e');
        px(0, 0, 16, 2, '#1e6a72');
        for (let x = 0; x < 16; x++) {
          const l = 2 + (((x * 7 + f * 3) % 5) >> 1);
          px(x, 2, 1, l - 1, '#1a5560');
          if (x % 3 === 0) px(x, 1 + l, 1, 1, '#4fe0dc');
        }
        for (let j = 5; j < 13; j += 3) {
          for (let x = 0; x < 16; x += 5) {
            px(x + ((j * 3) % 5), j, 3, 2, '#3a2c68');
            px(x + ((j * 3) % 5), j, 3, 1, '#4c3c80');
          }
        }
        px(0, 13, 16, 3, '#160e2c');
        px(0, 13, 16, 1, '#1e1640');
        const shelf = (x, y, w, r) => {
          px(x + 1, y - 1, w - 2, 1, r[2]);
          px(x, y, w, 1, r[1]);
          px(x, y + 1, w, 1, r[3]);
          px(x + 1, y + 2, w - 2, 1, r[0]);
        };
        if (f === 1) {
          shelf(1, 6, 7, MG);
          shelf(7, 10, 8, MG);
        }
        if (f === 2) {
          shelf(5, 5, 9, CY);
          shelf(2, 9, 6, CY);
        }
        if (f === 3) {
          for (const [x, y] of [
            [4, 6],
            [10, 5],
            [7, 10],
          ]) {
            px.disc(x, y, 2, '#1e8ea0');
            px(x - 1, y - 1, 2, 2, '#d8fff4');
          }
        }
        if (f === 4) {
          px.line(4, 2, 3, 12, '#54408c');
          px.line(4, 6, 9, 13, '#54408c');
          px.line(12, 2, 11, 12, '#54408c');
        }
        if (f === 5) {
          shelf(3, 8, 10, MG);
          px(5, 7, 1, 1, '#fff');
          px(9, 7, 1, 1, '#fff');
        }
      },
      NOOUT,
    );
    G.paint(
      'fungal_pit',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#07040f');
        if (f === 1) {
          px(5, 8, 1, 1, '#1e8ea0');
          px(11, 12, 1, 1, '#5a1058');
        }
        if (f === 2) {
          px(9, 10, 2, 1, '#0e4a5e');
          px(3, 13, 1, 1, '#1e8ea0');
        }
      },
      NOOUT,
    );
    pool('fungal_mire', 3, ['#b8560c', '', '#5a2408', '#ffd04a', '#8a3a08'], (px, f, ins) => {
      const pts = [
        [4, 5],
        [10, 9],
        [6, 12],
        [12, 4],
      ];
      pts.forEach(([x, y], i) => {
        const s = (i + f) % 3;
        if (!ins(x + 1, y + 1) || !ins(x - 1, y - 1)) return;
        if (s === 0) px(x, y, 1, 1, '#ffd04a');
        if (s === 1) {
          px(x - 1, y - 1, 3, 3, '#e08a1a');
          px(x - 1, y - 1, 2, 1, '#fff8c0');
        }
        if (s === 2) {
          px(x - 1, y, 1, 1, '#ffd04a');
          px(x + 1, y - 1, 1, 1, '#ffd04a');
          px(x, y + 1, 1, 1, '#ffd04a');
        }
      });
    });
    G.paint(
      'fungal_bounce',
      16,
      18,
      3,
      (px, f) => {
        const q = [0, 3, -2][f];
        px.ell(8, 14, 7, 3, 'rgba(0,0,0,.4)');
        px(5, 11, 6, 5, '#a894b0');
        px(5, 11, 2, 5, '#dccfda');
        const cy = 9 + q * 0.6;
        const ry = 7 - q;
        px.ell(8, cy, 8 + q * 0.2, ry, CY[0]);
        px.ell(8, cy - 0.6, 7, ry - 1, CY[1]);
        px.ell(7, cy - 1, 5, ry * 0.6, CY[2]);
        for (const [x, y] of [
          [4, -2],
          [9, -3],
          [11, 1],
          [6, 2],
        ])
          px(x, cy + (y * ry) / 7, 2, 1, '#d8fff4');
      },
      { outline: DARK, ox: 1, oy: 3 },
    );
    G.paint(
      'fungal_low',
      16,
      16,
      2,
      (px, f) => {
        px.ell(8, 12, 7, 3, DARK);
        if (f) {
          px(5, 8, 6, 6, ST[0]);
          px(5, 8, 3, 6, ST[1]);
          px(6, 7, 4, 1, ST[2]);
          ball(px, 8, 7, 6, 3, ['#33245e', '#54408c', '#8a74c4', '#c8b8f0']);
          px(5, 6, 5, 1, '#33245e');
        } else {
          ball(px, 8, 8, 7, 6, IN);
          px(3, 5, 3, 1, '#1e8ea0');
          px(8, 4, 4, 1, '#4fe0dc');
          px(9, 8, 3, 1, '#1e8ea0');
        }
      },
      NOOUT,
    );
    G.paint(
      'fungal_crack',
      16,
      16,
      1,
      px => {
        px.line(8, 1, 6, 6, '#0a0516');
        px.line(6, 6, 10, 9, '#0a0516');
        px.line(10, 9, 8, 13, '#0a0516');
        px.line(6, 6, 2, 8, '#0a0516');
        px(6, 5, 2, 3, '#0a0516');
        px(7, 6, 1, 1, '#f45ec4');
        px(9, 9, 1, 1, '#f45ec4');
      },
      NOOUT,
    );
    G.paint(
      'fungal_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, '#1a1236');
        for (let i = 0; i < 5; i++) {
          px(i * 3.4, 0, 2, 16, '#54408c');
          px(i * 3.4, 0, 1, 16, '#8a74c4');
        }
        px.line(0, 4, 15, 11, '#33245e', 2);
        px.line(0, 12, 15, 5, '#33245e', 2);
        ball(px, 8, 8, 4, 4, MG);
        px(6, 6, 2, 1, '#fff');
      },
      NOOUT,
    );
    const DEC = [
      px => {
        cap(px, 5, 8, 3, 3, MG, [[-1, 2, 1]]);
        px(4, 10, 2, 3, ST[1]);
        cap(px, 11, 11, 2, 2, MG);
        px(10, 13, 2, 2, ST[1]);
      },
      px => {
        cap(px, 8, 7, 4, 4, CY, [
          [-2, 2],
          [1, 1, 1],
        ]);
        px(7, 9, 2, 5, ST[1]);
        px(7, 9, 1, 5, ST[2]);
      },
      px => {
        for (const [x, y] of [
          [4, 6],
          [7, 9],
          [11, 7],
          [9, 12],
          [5, 12],
        ]) {
          px(x, y, 2, 1, '#4fe0dc');
          px(x, y + 1, 1, 2, '#54408c');
        }
      },
      px => {
        for (const [x, h] of [
          [3, 5],
          [6, 8],
          [9, 6],
          [12, 4],
        ]) {
          px.line(x, 14, x + 1, 14 - h, '#1a5560');
          px(x + 1, 14 - h, 1, 1, '#4fe0dc');
        }
      },
      px => {
        px.ell(8, 10, 5, 2, '#1a1434');
        ball(px, 6, 9, 3, 2, IN);
        ball(px, 11, 11, 2, 2, IN);
      },
      px => {
        cap(
          px,
          8,
          9,
          5,
          3,
          ['#33245e', '#54408c', '#8a74c4', '#c8b8f0'],
          [
            [-3, 1, 1],
            [1, 2, 1],
          ],
        );
        px(7, 11, 3, 3, ST[0]);
      },
    ];
    DEC.forEach((fn, i) => G.paint('fungal_decor' + i, 16, 16, 1, fn, NOOUT));
    // ---- props ----
    G.paint(
      'fungal_puff',
      16,
      15,
      2,
      (px, f) => {
        px.ell(8, 13, 5, 1, '#33245e');
        ball(px, 8, 8, 6.5 + f * 0.5, 6 - f * 0.4, ['#3a5a7a', SKY, '#c8f4ff', '#ffffff']);
        px(7, 1 + f, 3, 2, '#1a3a5a');
        px(4, 8, 2, 1, '#3a8ab0');
        px(10, 6, 2, 1, '#3a8ab0');
        px(8, 11, 2, 1, '#3a8ab0');
      },
      { oy: 10 },
    );
    G.paint(
      'fungal_lantern',
      26,
      34,
      2,
      (px, f) => {
        px(11, 14, 4, 17, ST[1]);
        px(11, 14, 2, 17, ST[2]);
        px(14, 14, 1, 17, ST[0]);
        px(9, 29, 8, 3, ST[0]);
        px(9, 29, 4, 2, ST[1]);
        cap(px, 13, 13, 12, 11, MG, [
          [-7, 4, 3],
          [-2, 8, 3],
          [4, 4, 3],
          [1, 2, 2],
        ]);
        for (let i = 0; i < 9; i++) px(3 + i * 2.4, 14, 1, 2 + ((i + f) % 2), '#ffd0f0');
      },
      { oy: 28 },
    );
    G.paint(
      'fungal_sac',
      16,
      17,
      2,
      (px, f) => {
        px(6, 12, 4, 4, ST[0]);
        ball(px, 8, 8 - f * 0.5, 6, 6 + f * 0.5, CY);
        px.line(5, 4, 4, 11, '#0e4a5e');
        px.line(9, 3, 10, 12, '#0e4a5e');
        px(6, 6, 2, 2, '#ffd04a');
        px(10, 8, 1, 2, '#ffd04a');
      },
      { oy: 12 },
    );
    const cloud = (x, y, r = 30, dur = 4) =>
      G.strike({ team: 'e', shape: 'circle', x, y, r, active: dur, dmg: 0, slowMul: 0.5, style: 'ice', color: SKY });
    breakable('fungal_puff', {
      hp: 1,
      cols: ['#c8f4ff', SKY, '#fff'],
      sfx: 'poison',
      loot: 0,
      draw: (c, q, x, y) => G.draw(c, 'fungal_puff', q.t * 2, x, y),
      burst: q => cloud(q.x, q.y, 36, 5),
    });
    breakable('fungal_sac', {
      cols: ['#4fe0dc', '#ffd04a', '#1e8ea0'],
      sfx: 'splash',
      loot: 0.4,
      light: 22,
      draw: (c, q, x, y) => G.draw(c, 'fungal_sac', q.t * 2.4, x, y),
    });
    G.objTypes.fungal_lantern = {
      r: 6,
      solid: true,
      light: 74,
      draw: (c, o) => G.draw(c, 'fungal_lantern', G.time * 2, o.dx, o.dy),
    };
    G.fxTypes.fungal_spores = (x, y, o) =>
      G.burst(x, y, o.n || 14, o.cols || ['#ffd04a', '#fff8c0', '#f45ec4'], o.s || 60, 0.9, { drag: 2, grav: -10 });
    // ---- bullets ----
    kind(
      'fungal_spore',
      12,
      12,
      2,
      (px, f) => {
        px.disc(6, 6, 5.5, DARK);
        px.disc(6, 6, 4.5, '#ff9a1a');
        px.disc(6, 6, 3.4, '#ffe04a');
        px(4 + f, 4, 2, 2, '#fff');
        px(7, 7 - f, 1, 1, '#c85a0a');
        px(5, 8, 1, 1, '#c85a0a');
      },
      { r: 3.2, fps: 5 },
    );
    kind(
      'fungal_seed',
      12,
      8,
      1,
      px => {
        px.ell(6, 4, 6, 4, DARK);
        px.ell(6, 4, 5, 2.6, '#ff6a3a');
        px.ell(7, 4, 3.4, 1.8, '#ffe0a0');
        px(8, 3, 2, 1, '#fff');
      },
      { r: 2.6, orient: true },
    );
    kind(
      'fungal_glob',
      20,
      20,
      2,
      (px, f) => {
        px.disc(10, 10, 9.5, DARK);
        px.ell(10, 10, 8.5 - f * 0.5, 8 + f * 0.5, '#ff8a1a');
        px.ell(9, 9, 6.5, 6, '#ffd04a');
        px.ell(8, 7, 3, 2, '#fffbe0');
        px(13, 12, 2, 2, '#c85a0a');
        px(8, 14, 2, 1, '#c85a0a');
      },
      { r: 6.5, fps: 5 },
    );

    // ---- enemies ----

    /** sporeling: a rotting stalk wearing its cap low; two pin-prick lights in the shadow, a mouth of gills, root fingers */

    G.enemies.fungal_sporeling = {
      name: 'Rotling',
      floor: 2,
      hp: 18,
      speed: 58,
      r: 7,
      cost: 1,
      color: '#f45ec4',
      light: 18,
      draw(c, e, o) {
        const hop = e.anim === 0 ? Math.abs(Math.sin(e.at * 8)) * 3 : 0;
        const sq = e.anim === 1 ? 1 : 1 + Math.sin(e.at * 16) * 0.06;
        D(
          c,
          e.anim ? 'fungal_sporeling_hide' : 'fungal_sporeling',
          e.anim ? (e.at % 1.3 > 1 ? 1 : 0) : e.at * 8,
          e.x + (e.anim === 1 && e.at < 0.2 ? Math.sin(e.at * 90) : 0),
          e.y + 4 - hop,
          o,
          { sx: 1 / sq, sy: sq },
        );
      },
      *brain(e) {
        // plays dead as scenery, then waddles after you in short rushes
        if (!e.data.woke) {
          e.data.woke = 1;
          G.setAnim(e, 1);
          yield* during(G.R.range(0.8, 2.2), () => G.ai.dist(e) < 62 || e.hp < e.maxHp);
        }
        G.setAnim(e, 0);
        G.castFx('dust', e.x, e.y + 5);
        yield* during(G.R.range(1.2, 2.2), dt =>
          G.ai.chase(e, dt, e.speed * (0.75 + 0.5 * Math.abs(Math.sin(e.at * 8)))),
        );
        if (G.R.chance(0.45)) {
          G.setAnim(e, 1);
          yield 0.7;
        }
      },
      onDeath(e) {
        cloud(e.x, e.y, 24, 3.2);
        G.castFx('fungal_spores', e.x, e.y, { n: 10, cols: [SKY, '#fff', '#f45ec4'] });
      },
    };
    /** puffcap: a bloated, blistered spore sac on stubby roots; sunken embers for eyes, a ragged mouth that gapes as it swells */

    G.enemies.fungal_puffer = {
      name: 'Puffcap',
      floor: 2,
      hp: 36,
      speed: 24,
      r: 9,
      cost: 2,
      color: '#ffcf5a',
      light: 20,
      draw(c, e, o) {
        const k = e.anim === 1 ? 1 + Math.min(0.28, e.at * 0.4) : e.anim === 2 ? 0.8 + Math.min(0.2, e.at * 0.5) : 1;
        D(
          c,
          ['fungal_puffer', 'fungal_puffer_in', 'fungal_puffer_out'][e.anim],
          e.anim === 1 ? Math.min(2, e.at * 4) : e.at * 5,
          e.x + (e.anim === 1 ? Math.sin(G.time * 50) * e.at : 0),
          e.y + 4,
          o,
          { sx: k, sy: k },
        );
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.4, 2.2), dt => G.ai.strafe(e, dt, 50, 100));
        G.setAnim(e, 1);
        G.castSfx('wind', e.x, e.y);
        yield 0.8;
        G.setAnim(e, 2); // seeds the ground with drifting, stalling spores
        pat('rand', {
          k: 'fungal_spore',
          x: e.x,
          y: e.y - 5,
          a: G.R.range(0, 6),
          arc: TAU,
          n: 15,
          s: 50,
          s2: 150,
          acc: -62,
          min: 3,
          life: 3.4,
          sfx: 'eshoot2',
        });
        G.castFx('fungal_spores', e.x, e.y - 8, { n: 8 });
        yield 1;
      },
    };

    G.enemies.fungal_witch = {
      name: 'Threadwitch',
      floor: 2,
      hp: 30,
      speed: 30,
      r: 8,
      cost: 2,
      color: '#4fe0dc',
      light: 24,
      drawHidden: true,
      sh: 8,
      draw(c, e, o) {
        const k = e.anim === 2 ? 1 - Math.min(1, e.at / 0.35) : e.anim === 3 ? Math.min(1, e.at / 0.3) : 1;
        if (e.anim === 4) {
          const px = G.pen(c);
          px.ell(e.x, e.y + 6, 6 + Math.sin(e.at * 12), 2, '#4fe0dc');
          if (ev(5)) G.fx('dust', e.x, e.y + 6);
          return;
        }
        c.save();
        c.beginPath();
        c.rect(e.x - 20, e.y - 40, 40, 48);
        c.clip();
        D(c, e.anim === 1 ? 'fungal_witch_up' : 'fungal_witch', e.at * 5, e.x, e.y + 5 + (1 - k) * 24, o);
        c.restore();
      },
      *brain(e) {
        // bows under the soil, follows its threads, pops up and points at where you stand
        G.setAnim(e, 0);
        yield* during(G.R.range(0.6, 1.1), dt => G.ai.strafe(e, dt, 70, 130));
        G.setAnim(e, 1);
        face(e);
        for (let i = 0; i < 3; i++) {
          const t = G.ai.target(e);
          if (!t) break;
          const p = inside(e, t.x + (t.vx || 0) * 0.35 * i, t.y + (t.vy || 0) * 0.35 * i, 8);
          G.strike({
            team: 'e',
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: 19,
            delay: 0.85,
            dmg: 1,
            style: 'poison',
            color: '#ffb02a',
            src: 'a Threadwitch root',
            sfx: 'poison',
          });
          yield 0.38;
        }
        pat('fan', {
          k: 'fungal_seed',
          x: e.x,
          y: e.y - 6,
          a: G.ai.aim(e),
          n: 2,
          arc: 1.3,
          s: 88,
          w: 0,
          home: 0.5,
          life: 3,
          sfx: 'eshoot',
        });
        yield 0.5;
        G.setAnim(e, 2);
        yield 0.35;
        e.flags |= 32;
        G.setAnim(e, 4);
        const s = G.freeSpot(e.room && e.room.w ? e.room : room(e).r, 58, 8);
        yield* during(1.6, dt => glide(e, s.x, s.y, 130, dt));
        e.x = s.x;
        e.y = s.y;
        yield 0.25;
        e.flags &= ~32;
        G.setAnim(e, 3);
        yield 0.3;
      },
    };

    G.enemies.fungal_moth = {
      name: 'Glowmoth',
      floor: 2,
      hp: 15,
      speed: 64,
      r: 6,
      cost: 1,
      fly: true,
      color: '#4fe0dc',
      light: 34,
      sh: 14,
      draw(c, e, o) {
        D(c, 'fungal_moth', e.t * (e.anim ? 20 : 11), e.x, e.y - 5 + Math.sin(e.t * 4) * 3, o);
        if (ev(9)) G.part({ x: e.x, y: e.y, vy: 9, life: 0.7, col: '#4fe0dc' });
      },
      *brain(e) {
        G.setAnim(e, 0);
        e.wa = e.wa || 0;
        yield* during(G.R.range(1.3, 2.1), (dt, q) => {
          const t = G.ai.target(e);
          if (!t) return;
          const a = G.ang(e.x, e.y, t.x, t.y);
          const d = G.dist(e.x, e.y, t.x, t.y);
          G.ai.go(e, a + (d < 60 ? 2.6 : 1.1) * Math.sin(q * 3.5 + e.id), e.speed, dt);
        });
        G.setAnim(e, 1);
        yield 0.5;
        const a = G.ai.aim(e);
        shoot({ k: 'fungal_spore', x: e.x, y: e.y - 4, a, s: 64, sine: [15, 5], life: 6, sfx: 'eshoot' });
        shoot({ k: 'fungal_spore', x: e.x, y: e.y - 4, a, s: 64, sine: [-15, 5], life: 6 });
        yield 0.35;
      },
    };
    /** old morel: a hunched brute of pale, bruised flesh; the honeycomb cap shades its face down to two burning eyes and a jaw of teeth */

    G.enemies.fungal_brute = {
      name: 'Rot Shepherd',
      floor: 2,
      hp: 74,
      speed: 32,
      r: 12,
      cost: 4,
      heavy: true,
      color: '#c46a7a',
      barY: 18,
      sh: 6,
      anims: [
        { spr: 'fungal_morel', fps: 6 },
        { spr: 'fungal_morel_mad', fps: 12 },
        { spr: 'fungal_morel_run', fps: 12 },
      ],
      draw(c, e, o) {
        const A = this.anims[e.anim];
        D(c, A.spr, e.at * A.fps, e.x, e.y + 5, o);
      },
      *brain(e) {
        // stamps, lowers its head, charges; loose spores curl off the cap behind it
        G.setAnim(e, 0);
        yield* during(G.R.range(1.2, 1.9), dt => G.ai.chase(e, dt));
        G.setAnim(e, 1);
        face(e);
        const a = G.ai.aim(e, 0.3);
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y: e.y,
          ang: a,
          len: 130,
          w: 20,
          delay: 0.7,
          active: 0.05,
          dmg: 0,
          style: 'none',
        });
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y: e.y,
          ang: a,
          len: 120,
          w: 16,
          delay: 0.7,
          active: 0.06,
          dmg: 0,
          style: 'poison',
          color: '#ffb02a',
        });
        G.castSfx('stomp', e.x, e.y);
        yield 0.7;
        G.setAnim(e, 2);
        let q = 0;
        let k = 1;
        const hit = yield* during(0.75, dt => {
          q -= dt;
          if (q <= 0) {
            q = 0.15;
            k = -k;
            shoot({ k: 'fungal_spore', x: e.x, y: e.y - 4, a: a + k * 1.7, s: 42, w: k * 0.7, life: 4 });
          }
          return G.ai.go(e, a, 175, dt);
        });
        G.setAnim(e, 1);
        if (hit) {
          G.castSfx('stomp', e.x, e.y);
          G.castFx('blast', e.x, e.y, { r: 18, color: '#ffb02a' });
          pat('fan', {
            k: 'fungal_spore',
            x: e.x,
            y: e.y - 4,
            a: a + PI,
            n: 7,
            arc: 2.2,
            s: 78,
            life: 4,
            sfx: 'eshoot2',
          });
        }
        G.setAnim(e, 0);
        yield hit ? 1.1 : 0.5;
      },
    };

    // ---- miniboss: Grandmother Slow, a snail with a garden ----

    G.enemies.fungal_snail = {
      name: 'The Pale Crawler',
      title: 'It Does Not Hurry',
      floor: 2,
      hp: 430,
      speed: 20,
      r: 16,
      cost: 99,
      heavy: true,
      color: '#d8688a',
      light: 60,
      barY: 26,
      sh: 7,
      draw(c, e, o) {
        if (e.anim === 2) {
          D(c, 'fungal_shell', e.at * 22, e.x, e.y + 7, o, { flip: false });
        } else if (e.anim === 3) {
          D(c, 'fungal_shell', 0, e.x + Math.sin(G.time * 55) * 1.5, e.y + 7, o);
        } else {
          D(c, e.anim ? 'fungal_snail_mad' : 'fungal_snail', e.at * (e.anim ? 7 : 4), e.x, e.y + 7, o);
        }
      },
      onHurt: (e, d) => (e.anim >= 2 ? d * 0.35 : undefined),
      *brain(e) {
        G.setAnim(e, 0);
        let q = 0;
        yield* during(1.7, dt => {
          G.ai.chase(e, dt);
          q -= dt;
          if (q <= 0) {
            q = 0.7;
            cloud(e.x - e.face * 14, e.y + 4, 17, 3.4);
          }
        });
        const at = bag(e, ['spin', 'feelers', 'garden']);
        if (at === 'spin') {
          G.setAnim(e, 3);
          G.castSfx('gear', e.x, e.y);
          yield 0.85;
          G.setAnim(e, 2);
          let a = G.ai.aim(e);
          let t = 0;
          let k = 0;
          yield* during(3.6, dt => {
            const ox = e.x;
            const oy = e.y;
            const vx = Math.cos(a);
            const vy = Math.sin(a);
            if (G.ai.go(e, a, 150, dt)) {
              const hx = Math.abs(e.x - ox) < Math.abs(vx * 150 * dt) * 0.5;
              const hy = Math.abs(e.y - oy) < Math.abs(vy * 150 * dt) * 0.5;
              a = Math.atan2(hy ? -vy : vy, hx ? -vx : vx);
              a = G.turn(a, G.ai.aim(e), 0.3);
              G.castSfx('stomp', e.x, e.y);
              G.castFx('dust', e.x, e.y);
              pat('ring', { k: 'fungal_spore', x: e.x, y: e.y, a: G.R.range(0, 1), n: 8, s: 52, life: 4 });
            } else {
              const A = room(e);
              if ((e.x < A.x0 + 12 && vx < 0) || (e.x > A.x1 - 12 && vx > 0)) a = PI - a;
              if ((e.y < A.y0 + 12 && vy < 0) || (e.y > A.y1 - 12 && vy > 0)) a = -a;
            }
            t -= dt;
            if (t <= 0) {
              t = 0.2;
              k++;
              pat('ring', { k: 'fungal_seed', x: e.x, y: e.y, a: k * 0.55, n: 2, s: 62, w: 0.5, life: 4 });
            }
          });
          G.setAnim(e, 3);
          yield 0.4;
          G.setAnim(e, 0);
          yield 1;
        }
        if (at === 'feelers') {
          G.setAnim(e, 1);
          yield 0.6;
          const a = G.ai.aim(e);
          for (let i = 0; i < 11; i++) {
            for (const s of [-1, 1]) {
              shoot({
                k: 'fungal_seed',
                x: e.x + e.face * 20,
                y: e.y - 14,
                a: a + s * (1 - i * 0.035),
                s: 92,
                w: -s * 0.85,
                life: 5,
                sfx: s > 0 ? 'eshoot' : null,
              });
            }
            yield 0.15;
          }
          yield 0.7;
        }
        if (at === 'garden') {
          G.setAnim(e, 1);
          yield 0.5;
          for (let i = 0; i < 4; i++) {
            shoot({
              k: 'fungal_glob',
              x: e.x,
              y: e.y - 16,
              a: G.ai.aim(e) + (i - 1.5) * 0.55,
              s: 120,
              acc: -80,
              min: 8,
              life: 1.5,
              end: 'ring8',
              sfx: 'eshootBig',
            });
            yield 0.3;
          }
          summon(e, 'fungal_sporeling', 2, 3);
          yield 1;
        }
      },
    };

    // ---- boss: Queen Hyphae ----

    G.enemies.fungal_pod = {
      name: 'Listening Pod',
      floor: 2,
      hp: 46,
      speed: 0,
      r: 10,
      cost: 99,
      anchored: true,
      heavy: true,
      fly: true,
      color: '#f45ec4',
      light: 40,
      barY: 14,
      onDeath(e) {
        const q = G.enemy(e.parent);
        if (q && !q.dead && !pods(q).some(o => o !== e)) {
          G.stagger(q);
          G.castFx('f2_stagger', q.x, q.y, { s: 'UNROOTED!' });
        }
      },
      draw(c, e, o) {
        D(c, 'fungal_podspr', 1 + Math.sin(e.t * 4 + e.id) * 1.4, e.x, e.y + 5, o);
      },
    };

    const Q = { ox: 39, oy: 58 };
    G.paint(
      'fungal_rosette',
      280,
      190,
      1,
      px => {
        const R = G.rng(12);
        for (let i = 0; i < 18; i++) {
          let a = (i / 18) * TAU;
          let x = 140;
          let y = 95;
          for (let j = 0; j < 14; j++) {
            a += R.range(-0.35, 0.35);
            const nx = x + Math.cos(a) * 9.5;
            const ny = y + Math.sin(a) * 6.4;
            px.line(x, y, nx, ny, j < 5 ? '#8a74c4' : '#54408c', j < 4 ? 2 : 1);
            if (j % 5 === 3) px(nx, ny, 2, 2, '#4fe0dc');
            x = nx;
            y = ny;
          }
        }
      },
      { outline: false },
    );
    const pods = e => G.enemyList.filter(o => o.type === 'fungal_pod' && !o.dead);
    const thread = (c, x0, y0, x1, y1, k, hot) => {
      const n = Math.ceil(G.dist(x0, y0, x1, y1) / 5);
      const nx = -(y1 - y0) / (n * 5);
      const ny = (x1 - x0) / (n * 5);
      for (let i = 0; i <= n; i++) {
        const q = i / n;
        const w = Math.sin(q * PI) * Math.sin(G.time * 2 + i * 0.5 + k) * 5;
        c.fillStyle = ((G.time * 9 - i + 400) | 0) % 9 === 0 ? '#ffd04a' : hot ? '#f45ec4' : '#8a4aa8';
        G.dot(c, Math.round(x0 + (x1 - x0) * q + nx * w), Math.round(y0 + (y1 - y0) * q + ny * w), 2);
      }
    };
    /** skipping rope: a live thread swung between two pods. It sweeps the floor: jump it with a dash, or stand beyond the pods. Dies with either pod. */
    ACT.rope = {
      init(a) {
        a.dur = a.W + a.n * a.T + 0.25;
      },
      ends(a) {
        const A = G.enemy(a.a);
        const B = G.enemy(a.b);
        return A && B ? [A.x, A.y, B.x, B.y] : null;
      },
      off(a, t = a.t) {
        const k = t - a.W;
        return a.amp * (k < 0 ? Math.min(1, t * 2) : Math.cos(G.clamp(k / a.T, 0, a.n) * PI)) * a.dir;
      },
      step(a) {
        const E = ACT.rope.ends(a);
        if (!E) {
          a.dur = 0;
          G.sfx('slash', 0, 0);
          return;
        }
        if (a.t < a.W) return;
        const s = Math.floor((a.t - a.W) / a.T);
        if (s !== a.sw && s < a.n) {
          a.sw = s;
          G.sfx('slash', E[0], E[1]);
        }
        const [x0, y0, x1, y1] = E;
        const L = G.dist(x0, y0, x1, y1);
        const C = (x1 - x0) / L;
        const S = (y1 - y0) / L;
        const o = ACT.rope.off(a);
        for (const p of G.locals()) {
          if (p.iframes > 0 || p.downed || p.dead) continue;
          const dx = p.x - x0;
          const dy = p.y - y0;
          const u = dx * C + dy * S;
          const v = -dx * S + dy * C;
          if (u > 6 && u < L - 6 && Math.abs(v - o * Math.sin((u / L) * PI)) < 7) {
            G.damagePlayer(p, G.dmgOf(1), 'a skipping thread', G.ang(0, 0, -S, C));
          }
        }
      },
      under(c, a, px) {
        const E = ACT.rope.ends(a);
        if (!E) return;
        const [x0, y0, x1, y1] = E;
        const L = G.dist(x0, y0, x1, y1);
        const C = (x1 - x0) / L;
        const S = (y1 - y0) / L;
        const live = a.t >= a.W;
        const n = Math.ceil(L / 4);
        const at = (o, u) => {
          const v = o * Math.sin((u / L) * PI);
          return [x0 + C * u - S * v, y0 + S * u + C * v];
        };
        c.globalAlpha = 0.1 + (live ? 0 : 0.08 * Math.sin(G.time * 20));
        c.fillStyle = '#ff2a4a';
        c.beginPath();
        for (let i = 0; i <= 20; i++) {
          const [x, y] = at(a.amp, (i / 20) * L);
          if (i) {
            c.lineTo(x, y);
          } else {
            c.moveTo(x, y);
          }
        }
        for (let i = 20; i >= 0; i--) {
          const [x, y] = at(-a.amp, (i / 20) * L);
          c.lineTo(x, y);
        }
        c.fill();
        c.globalAlpha = 1;
        const o = ACT.rope.off(a);
        if (live) {
          for (let g = 3; g > 0; g--) {
            c.globalAlpha = 0.12 * (4 - g);
            for (let i = 0; i <= n; i += 2) {
              const [x, y] = at(ACT.rope.off(a, a.t - g * 0.025), (i / n) * L);
              px(x - 1, y - 1, 3, 3, '#ffd04a');
            }
          }
        }
        c.globalAlpha = 1;
        for (let i = 0; i <= n; i++) {
          const [x, y] = at(o, (i / n) * L);
          px(x - 2, y + 4, 4, 2, 'rgba(0,0,0,.35)');
          px(x - 2, y - 2, 5, 5, DARK);
        }
        for (let i = 0; i <= n; i++) {
          const [x, y] = at(o, (i / n) * L);
          px(x - 1, y - 1, 3, 3, live ? (i % 3 ? '#ffd04a' : '#fffbe0') : (G.frame >> 2) % 2 ? '#ffd04a' : '#b87ad0');
        }
      },
    };
    /** thread cast like a fishing line */
    ACT.cast = {
      init(a) {
        a.dur = 1.15;
      },
      under(c, a) {
        if (a.t < 0.7) tellBox(c, a.x, a.y, a.ang, a.len, 12, a.t / 0.7);
      },
      over(c, a, px) {
        if (a.t < 0.7) return;
        const k = a.t < 0.82 ? (a.t - 0.7) / 0.12 : 1 - (a.t - 0.82) / 0.33;
        for (let u = 0; u < a.len * k; u += 4) {
          const w = Math.sin(u * 0.12 + a.t * 40) * 3;
          px(
            a.x + Math.cos(a.ang) * u - Math.sin(a.ang) * w - 1,
            a.y + Math.sin(a.ang) * u + Math.cos(a.ang) * w - 1,
            3,
            3,
            u % 12 ? '#ff8ad8' : '#fffbe0',
          );
        }
      },
    };
    G.enemies.fungal_boss = {
      name: 'Hyphae',
      title: 'Queen Under the Rot',
      floor: 2,
      boss: true,
      hp: 600,
      touch: 0,
      speed: 60,
      r: 20,
      cost: 99,
      heavy: true,
      fly: true,
      color: '#f45ec4',
      drawHidden: true,
      noShadow: true,
      zoff: 10,
      // anim 0 rising 1 gliding 2 casting 3 fury 4 sinking 5 moving bulge 6 erupting 7 airborne (.9s) 8 cap stuck in the ground
      draw(c, e, o) {
        const L = pods(e);
        const x = e.x;
        const y = e.y;
        const a = e.anim;
        const px = G.pen(c);
        const up = a === 7 ? Math.sin(Math.min(1, e.at / 0.9) * PI) * 120 : 0;
        if (a !== 5 && a !== 7) L.forEach((p, i) => thread(c, x, y, p.x, p.y - 4, i * 2, a === 2));
        if (a === 5) {
          for (let i = 0; i < 7; i++) {
            const g = (i / 7) * TAU + e.at * 3;
            px.ell(x + Math.cos(g) * 20, y + 5 + Math.sin(g) * 8, 6, 4, '#1a1236');
          }
          px.ell(x, y + 3, 26 + Math.sin(e.at * 18) * 2, 15, '#b82a94');
          px.ell(x, y + 3, 24 + Math.sin(e.at * 18) * 2, 13, '#33245e');
          px.ell(x - 2, y, 18, 9, '#54408c');
          px.ell(x - 5, y - 3, 9, 4, '#8a74c4');
          for (let i = 0; i < 6; i++) {
            const g = (i / 6) * TAU + 0.4;
            const k = 14 + Math.sin(e.at * 20 + i) * 2;
            px.line(x, y - 2, x + Math.cos(g) * k, y + 1 + Math.sin(g) * k * 0.5, i % 2 ? '#ffd04a' : '#f45ec4', 2);
          }
          if (ev(2)) {
            G.part({
              x: x + G.R.range(-16, 16),
              y: y + 6,
              vy: -40,
              vx: G.R.range(-30, 30),
              grav: 160,
              life: 0.6,
              col: G.R.pick(['#54408c', '#33245e', '#f45ec4']),
              size: 3,
            });
          }
          return;
        }
        const rise =
          a === 0
            ? Math.min(1, e.at / 1.1)
            : a === 4
              ? 1 - Math.min(1, e.at / 0.4)
              : a === 6
                ? Math.min(1, e.at / 0.16)
                : 1;
        const wob = a === 8 ? Math.sin(e.at * 22) * Math.max(0, 0.12 - e.at * 0.1) : 0;
        const sway = a === 1 ? Math.sin(e.at * 5) * 0.06 : 0;
        px.ell(x, y + 7, (27 - up * 0.08) * (0.4 + 0.6 * rise), 9 - up * 0.03, 'rgba(0,0,0,.4)');
        c.save();
        if (a !== 7) {
          c.beginPath();
          c.rect(x - 64, y - 96, 128, 110);
          c.clip();
        }
        const spr =
          a === 0 && e.at < 1.7
            ? 'fungal_queen_shut'
            : a === 2
              ? 'fungal_queen_cast'
              : a === 3 || a === 6 || a === 7
                ? 'fungal_queen_mad'
                : a === 8
                  ? 'fungal_queen_shut'
                  : 'fungal_queen';
        const st = a === 7 ? 1 + Math.cos(Math.min(1, e.at / 0.9) * PI) * 0.14 : 1 + Math.sin(e.t * 3) * 0.015;
        soft(
          c,
          spr,
          e.at * (a === 2 ? 6 : 4),
          x + (a === 3 ? Math.sin(G.time * 70) * 1.5 : 0),
          y - up + (1 - rise) * 78 + (a === 8 ? 34 : 0),
          o,
          { sx: 2 - st, sy: st, rot: sway + wob, flip: false },
        );
        c.restore();
        if (a === 8) {
          daze(px, x, y - 34, e.at);
          for (let i = 0; i < 6; i++) px.ell(x - 26 + i * 10, y + 11, 6, 3, i % 2 ? '#33245e' : '#54408c');
        }
        if (L.length && rise >= 1 && a !== 7) {
          const k = 0.3 + 0.12 * Math.sin(G.time * 5);
          c.strokeStyle = '#ffd0f0';
          c.globalAlpha = k;
          c.beginPath();
          c.ellipse(x, y - 20, 42, 46, 0, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
        }
      },
      onHurt(e, d, pid) {
        tally(e, d, pid);
        return pods(e).length ? d * 0.5 : undefined;
      },
      onDeath: bossOver,
      *brain(e) {
        const A = room(e);
        const d = e.data;
        const X = Math.min(140, A.w / 2 - 60);
        const Y = Math.min(96, A.h / 2 - 40);
        let sown = 0;
        const sow = function* (n) {
          G.setAnim(e, 2);
          G.castSfx('summon', e.x, e.y);
          yield 0.35;
          const have = pods(e);
          const S = [
            [-1, -1],
            [1, 1],
            [1, -1],
            [-1, 1],
          ];
          for (const [i, j] of S.slice(0, n)) {
            const p = inside(e, A.cx + i * X, A.cy + j * Y, 24);
            if (have.some(o => G.dist(o.x, o.y, p.x, p.y) < 40)) continue;
            G.spawnEnemy('fungal_pod', p.x, p.y, { room: e.room, owner: e.id });
            G.castFx('spawn', p.x, p.y, { color: '#f45ec4' });
            yield 0.12;
          }
          yield 0.3;
          sown = e.t;
        };
        if (!d.intro) {
          d.intro = 1;
          d.was = 1;
          e.x = A.cx;
          e.y = A.cy;
          inv(e, true);
          G.setAnim(e, 0);
          G.castSfx('crumble', e.x, e.y);
          yield 1.1;
          G.castFx('fungal_spores', e.x, e.y, { n: 40, s: 110 });
          yield 0.6;
          G.castSfx('bossRoar', e.x, e.y);
          yield 0.4;
          yield* sow(3);
          inv(e, false);
        }
        const waltz = function* (t, sp = e.speed) {
          G.setAnim(e, 1);
          const s = G.R.pick([-1, 1]);
          yield* during(t, dt => {
            const q = lead(e, 0);
            const a = G.ang(q.x, q.y, e.x, e.y) + s * 0.9;
            const p = inside(e, q.x + Math.cos(a) * 84, q.y + Math.sin(a) * 70, 46);
            glide(e, p.x, p.y, sp, dt);
          });
        };
        const dive = function* () {
          inv(e, true);
          G.setAnim(e, 4);
          G.castSfx('crumble', e.x, e.y);
          yield 0.4;
          e.flags |= 32;
          G.setAnim(e, 5);
        };
        const erupt = function* (r, dmg) {
          bs(e, {
            shape: 'circle',
            x: e.x,
            y: e.y,
            r,
            delay: 0.6,
            dmg,
            style: 'blast',
            quiet: 1,
            color: '#ffb02a',
            src: 'Hyphae',
          });
          yield 0.6;
          e.flags &= ~32;
          inv(e, false);
          G.setAnim(e, 6);
          G.castSfx('explode', e.x, e.y);
          G.castFx('fungal_spores', e.x, e.y, { n: 30, s: 150 });
          G.castFx('rubble', e.x, e.y);
        };
        const link = (x0, y0, x1, y1, dl) =>
          bs(e, {
            shape: 'line',
            x: x0,
            y: y0,
            ang: G.ang(x0, y0, x1, y1),
            len: G.dist(x0, y0, x1, y1),
            w: 9,
            delay: dl,
            active: 0.35,
            dmg: 1,
            style: 'beam',
            color: '#ffb02a',
            sfx: 'zap',
          });
        const ATK = {
          *bulge(p) {
            // she hears you walking. Turn sharply: the mound corners badly
            yield* dive();
            for (let k = 0; k < 1 + p; k++) {
              let a = G.ai.aim(e);
              let sp = 60;
              yield* during(k ? 1.3 : 1.9, dt => {
                const t = lead(e, 0);
                sp = Math.min(118 + p * 10, sp + 130 * dt);
                a = G.turn(a, G.ang(e.x, e.y, t.x, t.y), (2.3 + p * 0.3) * dt);
                const q = inside(e, e.x + Math.cos(a) * sp * dt, e.y + Math.sin(a) * sp * dt, 30);
                e.x = q.x;
                e.y = q.y;
                return G.dist(e.x, e.y, t.x, t.y) < 14;
              });
              yield* erupt(38, 1);
              pat('ring', { k: 'fungal_seed', x: e.x, y: e.y, a: G.R.range(0, 1), n: 12, s: 104, life: 2.6 });
              if (k < p) {
                yield 0.3;
                yield* dive();
              }
            }
            yield 0.9;
          },
          *ropes(p) {
            // dash through on the beat. Cut a pod to drop its rope
            if (pods(e).length < 2) yield* sow(p > 1 ? 4 : 3);
            const L = pods(e);
            if (L.length < 2) return;
            G.setAnim(e, 2);
            const T = 1.15 - p * 0.1;
            const n = 5 + p;
            const pr =
              L.length > 3 && p > 1
                ? [
                    [0, 2],
                    [3, 1],
                  ]
                : [[0, 1], ...(p > 2 && L.length > 2 ? [[2, 0]] : [])];
            pr.forEach(([i, j], k) => {
              if (L[i] && L[j]) {
                act(e, 'rope', { a: L[i].id, b: L[j].id, amp: 88, W: 1 + (k * T) / 2, T, n, dir: k ? -1 : 1 });
              }
            });
            G.castSfx('laserCharge', e.x, e.y);
            yield 0.9;
            yield* waltz(T * n * 0.55, 74);
            G.setAnim(e, 2);
            yield 0.3;
            yield* waltz(T * n * 0.4, 74);
            yield 0.3;
          },
          *slam(p) {
            for (let k = 0; k < p; k++) {
              const q = lead(e, 0.45);
              const t = inside(e, q.x, q.y, 34);
              G.setAnim(e, 3);
              yield k ? 0.2 : 0.45;
              bs(e, {
                shape: 'circle',
                x: t.x,
                y: t.y + 4,
                r: 44,
                delay: 0.9,
                dmg: 2,
                style: 'blast',
                color: '#ffb02a',
                src: 'a falling cap',
              });
              yield* leap(e, t.x, t.y, 0.9, 7);
              G.setAnim(e, 8);
              G.castSfx('stomp', e.x, e.y);
              act(e, 'shock', { x: e.x, y: e.y + 6, max: 150 + p * 25, v: 150, c0: '#ffd04a', c1: '#8a3a08' });
              yield k < p - 1 ? 0.55 : 1.7;
            }
          },
          *drag(p) {
            // a line cast at you. Dash to snap it, or she reels you in for a listen
            for (let k = 0; k < 1 + (p > 1); k++) {
              yield* waltz(0.5, 90);
              G.setAnim(e, 2);
              const q = lead(e, 0.15);
              const y0 = e.y - 10;
              const a = G.ang(e.x, y0, q.x, q.y);
              act(e, 'cast', { x: Math.round(e.x), y: Math.round(y0), ang: a, len: 230 });
              yield 0.78;
              const v = G.alive().find(t => {
                const dx = t.x - e.x;
                const dy = t.y - y0;
                const u = dx * Math.cos(a) + dy * Math.sin(a);
                const w = -dx * Math.sin(a) + dy * Math.cos(a);
                return u > 0 && u < 234 && Math.abs(w) < 9 && !(t.iframes > 0) && !(t.dashT > 0);
              });
              if (!v) {
                yield 0.3;
                continue;
              }
              G.castSfx('zap', v.x, v.y);
              const id = tie(e, 'p' + v.id, 'e' + e.id, {
                len: Math.max(40, G.dist(e.x, e.y, v.x, v.y)),
                reel: 58 + p * 8,
                dur: 5,
              });
              G.setAnim(e, 3);
              let got = false;
              yield* during(5, () => {
                if (!ties.some(t => t.id === id)) return true;
                if (G.dist(v.x, v.y, e.x, e.y) < 34) {
                  got = true;
                  return true;
                }
              });
              G.cast('f2untie', id, 0);
              if (got) {
                yield* hold(e, v, { dur: 1.4, ox: 24, oy: -4, src: 'Hyphae' });
                G.setAnim(e, 1);
                yield 0.5;
                return;
              }
            }
            G.setAnim(e, 1);
            yield 0.8;
          },
          *network(p) {
            if (pods(e).length < 2) {
              yield* ATK.slam(p);
              return;
            }
            for (let k = 0; k < 2 + p; k++) {
              const L = pods(e);
              if (!L.length) break;
              G.setAnim(e, 1);
              const s = k;
              yield* during(0.35, dt => {
                const q = inside(e, A.cx + Math.cos(s * 2.2) * 80, A.cy + Math.sin(s * 2.2) * 50, 46);
                glide(e, q.x, q.y, 220, dt);
              });
              G.setAnim(e, 2);
              G.castSfx('laserCharge', e.x, e.y);
              for (const q of L) link(e.x, e.y - 4, q.x, q.y - 4, 0.8);
              if (p > 1 && k % 2) {
                L.forEach((q, i) => {
                  const n = L[(i + 1) % L.length];
                  if (L.length > 2 || !i) link(q.x, q.y - 4, n.x, n.y - 4, 0.8);
                });
              }
              yield 0.8;
            }
            yield 0.45;
          },
          *orbit(p) {
            // the pods waltz round her, and she waltzes round the room
            yield* sow(3);
            G.setAnim(e, 3);
            const L = pods(e).slice(0, 4);
            const w = G.R.pick([-1, 1]) * 0.62;
            const a0 = G.R.range(0, TAU);
            const Rr = 98;
            const at = L.map(q => ({ x: q.x, y: q.y }));
            const pos = (i, q) => {
              const a = a0 + (i / L.length) * TAU + w * q;
              return [e.x + Math.cos(a) * Rr, e.y + Math.sin(a) * Rr];
            };
            yield* during(0.9, (dt, q) => {
              glide(e, A.cx, A.cy, 200, dt);
              const k = Math.min(1, q / 0.85);
              L.forEach((o, i) => {
                const [x, y] = pos(i, 0);
                o.x = G.lerp(at[i].x, x, k);
                o.y = G.lerp(at[i].y, y, k);
              });
            });
            const S = L.map((o, i) =>
              bs(e, {
                shape: 'line',
                x: e.x,
                y: e.y,
                ang: a0 + (i / L.length) * TAU,
                len: Rr,
                w: 8,
                delay: 0.8,
                active: 6,
                tick: 0.8,
                spin: w,
                dmg: 1,
                style: 'beam',
                color: '#ffb02a',
                follow: e.id,
                sfx: 'laser',
              }),
            );
            const off = L.map(() => 0);
            G.setAnim(e, 1);
            yield* during(6.6, (dt, q) => {
              if (q > 0.8) glide(e, A.cx + Math.sin(q * 0.8) * 90, A.cy + Math.sin(q * 1.6) * 34, 70, dt);
              L.forEach((o, i) => {
                if (o.dead) {
                  if (!off[i]) {
                    off[i] = 1;
                    G.stopStrike(S[i]);
                  }
                  return;
                }
                [o.x, o.y] = pos(i, q);
              });
              return off.every(k => k);
            });
            for (const s of S) G.stopStrike(s);
            L.forEach((o, i) => {
              if (!o.dead) {
                const p1 = inside(e, o.x, o.y, 20);
                o.x = p1.x;
                o.y = p1.y;
              }
            });
            yield 0.8;
          },
        };
        while (true) {
          const p = phase(e);
          if (p !== d.was) {
            d.was = p;
            G.cast('f2end', 0);
            inv(e, true);
            G.setAnim(e, 3);
            G.clearBullets(e.x, e.y, 500);
            G.castSfx('bossRoar', e.x, e.y);
            G.castFx('fungal_spores', e.x, e.y - 20, { n: 50, s: 140 });
            yield 0.9;
            inv(e, false);
            summon(e, 'fungal_sporeling', p, 5, 70);
            if (p === 3) {
              yield* ATK.orbit(3);
              continue;
            }
          }
          if (!pods(e).length && e.t - sown > 15) yield* sow(p === 1 ? 3 : 4);
          yield* waltz(p === 3 ? 0.5 : 0.9);
          yield* ATK[
            bag(
              e,
              [
                ['bulge', 'ropes', 'slam', 'drag'],
                ['bulge', 'ropes', 'slam', 'drag', 'network'],
                ['bulge', 'ropes', 'slam', 'drag', 'orbit'],
              ][p - 1],
            )
          ](p);
        }
      },
    };
    // ---- second boss: Doctor Morel ----
    const HN = ['#4a2410', '#96582a', '#d89a4c', '#ffe0a0'];

    // his patients: bandaged growths in little beds. They open toward anyone carrying the spore.

    const marked = () => G.players.some(p => p.buffs && p.buffs.fungal_mark > 0 && !p.downed);
    G.objTypes.fungal_patient = {
      r: 9,
      solid: false,
      light: 44,
      draw(c, o) {
        const m = marked();
        G.draw(c, 'fungal_patient', (o.s.well ? 4 : m ? 2 : 0) + ((G.time * (m ? 5 : 1.5) + o.id) & 1), o.dx, o.dy);
        if (!o.s.well && m) {
          const k = (G.time * 1.6) % 1;
          c.strokeStyle = '#ffd04a';
          c.globalAlpha = 1 - k;
          c.beginPath();
          c.ellipse(o.dx, o.dy + 2, 12 + k * 16, 7 + k * 9, 0, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
        }
      },
    };
    G.buffs.fungal_mark = { name: 'Blooming', color: '#ffd04a', debuff: true };
    G.paint('fungal_bloom', 17, 17, 4, (px, f) => {
      const r = 2 + f * 1.3;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px.disc(8.5 + Math.cos(a) * r, 8.5 + Math.sin(a) * r, 1.6 + f * 0.4, i % 2 ? '#ffd04a' : '#ff8a1a');
      }
      px.disc(8.5, 8.5, 2.2, '#fff8c0');
    });
    const MARK_T = 5.5;
    const drawMarks = c => {
      const px = G.pen(c);
      for (const p of G.players) {
        const t = p.buffs && p.buffs.fungal_mark;
        if (!(t > 0) || p.downed || p.dead) continue;
        const hot = t < 2;
        const x = Math.round(p.x);
        const y = Math.round(p.y - 32 - Math.abs(Math.sin(G.time * (hot ? 14 : 5))) * 2);
        const k = G.clamp(t / MARK_T, 0, 1);
        for (let i = 0; i < 24 * k; i++) {
          const a = -HALF + (i / 24) * TAU;
          px(x + Math.cos(a) * 12 - 1, y + Math.sin(a) * 12 - 1, 2, 2, hot ? '#ff5a2a' : '#ffd04a');
        }
        G.draw(c, 'fungal_bloom', 3.9 * (1 - k), x, y);
        G.text(c, String(Math.ceil(t)), x, y - 24, hot ? '#ff8a5a' : '#fff8c0', 'c');
        let b = null;
        let bd = 1e9;
        for (const o of G.objs) {
          if (o.type === 'fungal_patient' && !o.s.well) {
            const d = G.dist(o.x, o.y, p.x, p.y);
            if (d < bd) {
              bd = d;
              b = o;
            }
          }
        }
        c.globalAlpha = 0.6;
        if (b) {
          for (let q = ((G.time * 40) % 12) + 10; q < bd - 12; q += 12) {
            px(p.x + ((b.x - p.x) * q) / bd, p.y + ((b.y - p.y) * q) / bd, 2, 2, '#ffd04a');
          }
        }
        c.globalAlpha = 1;
      }
    };
    const pillKind = (id, a, a2, b, b2) =>
      kind(
        id,
        14,
        9,
        1,
        px => {
          px(1, 0, 12, 9, DARK);
          px(0, 1, 14, 7, DARK);
          px(1, 2, 6, 5, a);
          px(2, 1, 5, 7, a);
          px(7, 1, 5, 7, b);
          px(12, 2, 1, 5, b);
          px(3, 2, 4, 1, a2);
          px(7, 2, 4, 1, b2);
        },
        { r: 3.2, orient: true },
      );
    pillKind('fungal_pill', '#ff3a4a', '#ffb0a8', '#fff0d8', '#ffffff');
    pillKind('fungal_pill2', '#ff8a1a', '#ffe0a0', '#ffee5a', '#ffffff');
    SRC.fungal_pill = 'the red ones, twice daily';
    SRC.fungal_pill2 = 'the yellow ones, with food';

    /** the giant syringe: levelled, then driven home. If it finds a wall it stays there a moment. */
    ACT.syringe = {
      step(a) {
        const e = G.enemy(a.eid);
        if (!e) {
          a.dur = 0;
          return;
        }
        if (a.t > a.W && !a.s) {
          a.s = lst(a, {
            shape: 'line',
            x: e.x,
            y: e.y - 6,
            ang: a.ang,
            len: 104,
            w: 9,
            active: a.run,
            dmg: 1,
            src: 'a sharp scratch',
          });
          G.sfx('heavySlash', e.x, e.y);
        }
        if (a.s) {
          a.s.x = e.x;
          a.s.y = e.y - 6;
        }
      },
      under(c, a) {
        const e = G.enemy(a.eid);
        if (e && a.t < a.W) tellBox(c, e.x, e.y - 6, a.ang, a.len, 16, a.t / a.W);
      },
      over(c, a, px) {
        const e = G.enemy(a.eid);
        if (!e) return;
        const k = Math.min(1, a.t / 0.25);
        const b = a.t < a.W ? -14 * ease(a.t / a.W) : a.t < a.W + a.run ? 6 : 8 + Math.sin(a.t * 70) * 1.5;
        G.draw(c, 'fungal_syringe', a.t * 10, e.x + Math.cos(a.ang) * b, e.y - 6 + Math.sin(a.ang) * b, {
          rot: a.ang,
          sx: k,
          sy: Math.abs(a.ang) > HALF ? -1 : 1,
        });
        if (a.t > a.W && a.t < a.W + a.run) {
          for (let i = 0; i < 5; i++) {
            px.line(
              e.x - Math.cos(a.ang) * (10 + i * 8) - Math.sin(a.ang) * (i - 2) * 6,
              e.y - 6 - Math.sin(a.ang) * (10 + i * 8) + Math.cos(a.ang) * (i - 2) * 6,
              e.x - Math.cos(a.ang) * (34 + i * 8) - Math.sin(a.ang) * (i - 2) * 6,
              e.y - 6 - Math.sin(a.ang) * (34 + i * 8) + Math.cos(a.ang) * (i - 2) * 6,
              'rgba(255,255,255,.4)',
              1,
            );
          }
        }
      },
    };
    /** a bandage bowled across the ward */
    ACT.bandage = {
      pos: a => {
        const q = Math.min(a.len, Math.max(0, a.t - 0.45) * a.sp);
        return [a.x + Math.cos(a.ang) * q, a.y + Math.sin(a.ang) * q];
      },
      init(a) {
        a.dur = 0.45 + a.len / a.sp + 0.5;
      },
      under(c, a, px) {
        if (a.t < 0.45) {
          tellBox(c, a.x, a.y, a.ang, a.len, 16, a.t / 0.45);
          return;
        }
        const [x, y] = ACT.bandage.pos(a);
        const D = G.dist(a.x, a.y, x, y);
        c.globalAlpha = Math.min(1, (a.dur - a.t) * 3);
        for (let u = 0; u < D; u += 4) {
          px(a.x + Math.cos(a.ang) * u - 3, a.y + Math.sin(a.ang) * u - 2, 6, 6, u % 12 ? '#e8dcc0' : '#cdb784');
        }
      },
      over(c, a, px) {
        if (a.t < 0.45) return;
        const [x, y] = ACT.bandage.pos(a);
        px.disc(x, y - 3, 9, DARK);
        px.disc(x, y - 3, 8, '#cdb784');
        px.disc(x - 1, y - 4, 6, '#fff8e8');
        px.disc(x, y - 3, 3, '#cdb784');
        const g = a.t * 14;
        px.line(x, y - 3, x + Math.cos(g) * 7, y - 3 + Math.sin(g) * 7, '#8a7450');
      },
    };
    /** the bag: swallows whatever the players throw, and gives it back. Hold your fire, or get close and use your hands. */
    ACT.bag = {
      init(a) {
        a.dur = a.open + 0.5;
        a.got = 0;
      },
      step(a, dt) {
        const e = G.enemy(a.eid);
        if (!e) {
          a.dur = 0;
          return;
        }
        const x = e.x + e.face * 22;
        const y = e.y - 8;
        if (a.t < 0.35 || a.t > a.open) return;
        for (const b of G.bullets) {
          if (b.team !== 'p' || b.life <= 0) continue;
          const d = G.dist(b.x, b.y, x, y);
          if (d > 125) continue;
          b.home = 0;
          b.a = G.turn(b.a, G.ang(b.x, b.y, x, y), 11 * dt);
          if (d < 24) {
            b.life = 0;
            b.on = null;
            a.got++;
            G.fx('fungal_spores', x, y - 6, { n: 3, s: 40, cols: ['#fff', '#ffd04a'] });
          }
        }
      },
      under(c, a, px) {
        const e = G.enemy(a.eid);
        if (!e || a.t < 0.3 || a.t > a.open) return;
        const x = e.x + e.face * 22;
        const y = e.y - 8;
        for (let i = 0; i < 20; i++) {
          const g = i * 2.4 + a.t * 1.5;
          const k = 1 - ((a.t * 1.5 + i / 20) % 1);
          const r = 16 + k * 100;
          c.globalAlpha = 0.5 * (1 - k);
          px.line(
            x + Math.cos(g) * r,
            y + Math.sin(g) * r * 0.8,
            x + Math.cos(g + 0.25) * (r - 9),
            y + Math.sin(g + 0.25) * (r - 9) * 0.8,
            '#bfeee8',
            1,
          );
        }
      },
      over(c, a) {
        const e = G.enemy(a.eid);
        if (!e) return;
        const fat = 1 + Math.min(0.35, a.got * 0.02);
        const f = a.t < 0.2 || a.t > a.open + 0.1 ? 0 : a.t < 0.35 ? 1 : 2;
        G.draw(c, 'fungal_bigbag', f, e.x + e.face * 22, e.y + 4, {
          sx: fat + (f === 2 ? Math.sin(a.t * 24) * 0.03 : 0),
          sy: fat - (f === 2 ? Math.sin(a.t * 24) * 0.03 : 0),
        });
      },
    };
    G.enemies.fungal_morel = {
      name: 'The Plague Doctor',
      title: 'Twice Buried',
      floor: 2,
      boss: true,
      hp: 1150,
      touch: 0,
      speed: 78,
      r: 16,
      cost: 99,
      heavy: true,
      fly: true,
      color: '#d89a4c',
      drawHidden: true,
      noShadow: true,
      zoff: 8,
      // anim 0 rising 1 house-call steps 2 dosing 3 knocking 4 sinking 5 underground 6 up 7 staggered 8 lunging 9 bag open 10 ether chase 11 needle stuck
      draw(c, e, o) {
        const a = e.anim;
        const x = e.x;
        const y = e.y;
        const px = G.pen(c);
        if (a === 5) {
          px.ell(x, y + 6, 20 + Math.sin(e.at * 12) * 2, 7, '#1a1236');
          px.ell(x, y + 5, 14, 5, '#33245e');
          px.disc(x + 3, y + 1, 5, HN[1]);
          px.disc(x + 2, y, 3, HN[2]);
          if (ev(4)) G.fx('fungal_spores', x + G.R.range(-14, 14), y + 4, { n: 1, s: 26 });
          return;
        }
        const k =
          a === 0
            ? G.clamp(e.at / 1.3, 0, 1)
            : a === 4
              ? 1 - Math.min(1, e.at / 0.7)
              : a === 6
                ? Math.min(1, e.at / 0.4)
                : 1;
        const h = e.hp / e.maxHp;
        const H = h > 0.66 ? 0 : h > 0.33 ? 1 : 2;
        const st = e.at % 0.62;
        const step = a === 1 || a === 10;
        const hop = step && st < 0.4 ? Math.sin((st / 0.4) * PI) * 3 : 0;
        px.ell(x, y + 5, 18 * (0.4 + 0.6 * k), 6, 'rgba(0,0,0,.45)');
        const f = step
          ? st < 0.4
            ? 1 + (Math.floor(e.at / 0.62) % 2) * 2
            : 0
          : a === 3
            ? (e.at * 7) % 4 < 2
              ? 1
              : 0
            : a === 2 || a === 7
              ? e.at * 2.4
              : a === 8 || a === 11
                ? e.at * 14
                : 0;
        c.save();
        if (a !== 8) {
          c.beginPath();
          c.rect(x - 50, y - 84, 100, 91);
          c.clip();
        }
        soft(
          c,
          'fungal_doc_' +
            (a === 2 || a === 8 || a === 11
              ? 'cast'
              : a === 3 || a === 10 || a === 9
                ? 'knock'
                : a === 7
                  ? 'flop'
                  : 'walk') +
            H,
          f,
          x + (a === 11 ? Math.sin(e.at * 60) * 1.5 : 0),
          y + 5 - hop + (1 - k) * 66,
          o,
          { rot: a === 8 ? e.face * 0.22 : a === 11 ? -e.face * 0.12 : 0 },
        );
        c.restore();
        if (a === 7) {
          daze(px, x + e.face * 6, y - 40, e.at);
          if (ev(9)) G.part({ x: x + e.face * 11, y: y - 30, vy: 26, life: 0.9, col: '#bfeee8', size: 2 });
        }
        if (a === 10) {
          const mx = x + e.face * 27;
          const my = y - 14 + Math.sin(e.at * 5) * 2;
          for (let i = 0; i < 9; i++) {
            const g = i * 0.7 + e.at * 1.4;
            c.globalAlpha = 0.16;
            px.disc(mx + Math.cos(g) * (8 + i), my + Math.sin(g * 1.3) * 9, 9 - (i % 4), '#a8ffd8');
          }
          c.globalAlpha = 0.5 + 0.3 * Math.sin(G.time * 8);
          c.strokeStyle = '#a8ffd8';
          c.beginPath();
          c.arc(mx, my + 8, 19, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
          G.draw(c, 'fungal_mask', e.at * 5, mx, my, { flip: e.face < 0 });
          if (ev(6)) {
            G.part({ x: mx + G.R.range(-14, 14), y: my + 8, vy: -14, life: 0.8, col: '#c8ffe0', size: 2 });
          }
        }
      },
      onHurt(e, d, pid) {
        tally(e, d, pid);
        return e.anim === 7 ? d * 1.5 : undefined;
      },
      onDeath(e) {
        bossOver(e);
        for (const m of e.data.marks || []) G.cast('f2unmark', m.pid);
        for (const o of G.objs.filter(o => o.type === 'fungal_patient')) G.setObj(o, { well: 1 });
      },
      *brain(e) {
        const A = room(e);
        const d = e.data;
        const wards = () => G.objs.filter(o => o.type === 'fungal_patient');
        const X = Math.min(140, A.w / 2 - 60);
        const Y = Math.min(78, A.h / 2 - 50);
        if (!d.intro) {
          d.intro = 1;
          d.was = 1;
          d.marks = [];
          d.markAt = e.t + 9;
          inv(e, true);
          e.x = A.cx;
          e.y = A.cy - 30;
          G.setAnim(e, 5);
          G.castSfx('crumble', e.x, e.y);
          yield 0.9;
          G.setAnim(e, 0);
          yield 1.4;
          for (const [i, j] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            const p = inside(e, A.cx + i * X, A.cy + j * Y, 20);
            G.addObj('fungal_patient', p.x, p.y, { well: 0 }, e.room && e.room.w ? e.room : null);
            G.castFx('spawn', p.x, p.y, { color: '#ffd04a' });
            G.castSfx('chime', p.x, p.y);
            yield 0.15;
          }
          G.setAnim(e, 3);
          G.castSfx('click', e.x, e.y);
          yield 0.5;
          G.castSfx('click', e.x, e.y);
          yield 0.5;
          inv(e, false);
          G.start(
            (function* () {
              // marks live outside his own routine, so a cure can interrupt anything he is doing
              while (!e.dead && G.enemyList.includes(e)) {
                yield 0.05;
                for (const m of d.marks.slice()) {
                  m.t -= 0.05;
                  const p = G.player(m.pid);
                  const end = () => {
                    d.marks.splice(d.marks.indexOf(m), 1);
                    G.cast('f2unmark', m.pid);
                  };
                  if (!p || p.downed || p.dead) {
                    end();
                    continue;
                  }
                  if (m.t > 0) {
                    const w = m.t < MARK_T - 0.8 && wards().find(o => !o.s.well && G.dist(o.x, o.y, p.x, p.y) < 24);
                    const him = m.t < 2 && !(e.flags & (32 | 16)) && !d.hold && G.dist(e.x, e.y - 6, p.x, p.y) < 32;
                    if (!w && !him) continue;
                    end();
                    if (w) {
                      G.setObj(w, { well: 1 });
                      G.castFx('fungal_spores', w.x, w.y, { n: 26, s: 90 });
                      G.start(
                        (function* () {
                          yield 14;
                          if (!e.dead && G.obj(w.id)) G.setObj(w, { well: 0 });
                        })(),
                      );
                    }
                    d.back = 1;
                    G.setBrain(e, stagger(e, 7, 'CURED!', 3.4));
                    continue;
                  }
                  end();
                  G.strike({
                    team: 'e',
                    shape: 'circle',
                    x: p.x,
                    y: p.y,
                    r: 26,
                    delay: 0.6,
                    dmg: 1,
                    style: 'poison',
                    color: '#ffb02a',
                    src: 'a bloom',
                    sfx: 'poison',
                  });
                  G.cast('f2ring', {
                    k: 'fungal_spore',
                    x: Math.round(p.x),
                    y: Math.round(p.y),
                    a: 0,
                    n: 14,
                    rad: 18,
                    s: 74,
                    life: 5,
                    delay: 0.6,
                    src: SRC.fungal_spore,
                  });
                }
              }
            })(),
          );
        }
        const step = function* (T, near = 74, sp = e.speed) {
          // step, pause. The way you walk down a corridor at night, only quicker than you remember
          G.setAnim(e, 1);
          e.at = 0;
          let last = -1;
          yield* during(T, dt => {
            const t = lead(e, 0);
            const D = G.dist(e.x, e.y, t.x, t.y);
            const a = G.ang(e.x, e.y, t.x, t.y);
            face(e);
            const s = e.at % 0.62;
            const n = Math.floor(e.at / 0.62);
            if (n !== last) {
              last = n;
              G.castSfx('click', e.x, e.y);
            }
            if (s < 0.4 && Math.abs(D - near) > 8) {
              const v = sp * 1.45 * (D > near ? 1 : -0.7);
              const q = inside(e, e.x + Math.cos(a) * v * dt, e.y + Math.sin(a) * v * dt, 26);
              e.x = q.x;
              e.y = q.y;
            }
          });
        };
        const ATK = {
          *lunge(p) {
            // levels it, runs it home. Sidestep; if it hits the wall it sticks
            for (let k = 0; k < 1 + p; k++) {
              yield* step(k ? 0.45 : 0.7, 110, 95);
              face(e);
              const W = k ? 0.55 : 0.75;
              const q = lead(e, 0.3);
              const a = G.ang(e.x, e.y - 6, q.x, q.y);
              const sp = 400;
              let L = 0;
              while (L < 250) {
                const w = inside(e, e.x + Math.cos(a) * (L + 8), e.y + Math.sin(a) * (L + 8), 30);
                if (Math.abs(w.x - e.x - Math.cos(a) * (L + 8)) + Math.abs(w.y - e.y - Math.sin(a) * (L + 8)) > 1) {
                  break;
                }
                L += 8;
              }
              const wall = L < 250;
              const run = Math.max(0.15, L / sp);
              const last = k === p;
              e.face = Math.cos(a) > 0 ? 1 : -1;
              G.setAnim(e, 2);
              const stick = last || wall ? (wall ? 1.5 : 0.5) : 0.15;
              act(e, 'syringe', { ang: a, W, run, len: L + 104, dur: W + run + stick });
              G.castSfx('laserCharge', e.x, e.y);
              yield W;
              G.setAnim(e, 8);
              yield* during(run, dt => {
                e.x += Math.cos(a) * sp * dt;
                e.y += Math.sin(a) * sp * dt;
              });
              const c = inside(e, e.x, e.y, 28);
              e.x = c.x;
              e.y = c.y;
              if (wall) {
                G.castSfx('stomp', e.x, e.y);
                G.castFx('crumb', e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90);
                pat('fan', {
                  k: 'fungal_pill2',
                  x: c.x + Math.cos(a) * 20,
                  y: c.y - 6,
                  a: a + PI,
                  n: 3 + p,
                  arc: 1.6,
                  s: 80,
                  life: 3,
                  sfx: 'eshoot',
                });
              }
              if (stick > 0.2) {
                G.setAnim(e, 11);
                yield stick;
                if (wall && last) return;
              }
            }
          },
          *bandage(p) {
            // you are tied to a bed (or to each other). Dash when it is taut
            for (let k = 0; k < 1 + p; k++) {
              yield* step(0.5, 100);
              face(e);
              G.setAnim(e, 2);
              const q = lead(e, 0.35);
              const x = Math.round(e.x + e.face * 14);
              const y = Math.round(e.y - 8);
              const a = G.ang(x, y, q.x, q.y);
              const sp = 270;
              const id = act(e, 'bandage', { x, y, ang: a, sp, len: 250 });
              yield 0.45;
              let v = null;
              yield* during(250 / sp, (dt, t) => {
                const u = t * sp;
                v = inReach(x + Math.cos(a) * u, y + Math.sin(a) * u, 12);
                return !!v;
              });
              if (!v) {
                yield 0.15;
                continue;
              }
              endAct(id);
              G.castSfx('page', v.x, v.y);
              const mate = G.alive().find(o => o !== v && G.dist(o.x, o.y, v.x, v.y) < 200);
              const bed = wards().sort((m, n) => G.dist(m.x, m.y, v.x, v.y) - G.dist(n.x, n.y, v.x, v.y))[0];
              if (mate || bed) {
                tie(e, 'p' + v.id, mate ? 'p' + mate.id : 'o' + bed.id, { len: 62, dur: 6, kind: 'bandage' });
              }
              yield 0.3;
              yield* ATK.lunge(Math.min(p, 1));
              return;
            }
            yield 0.4;
          },
          *bag(p) {
            yield* step(0.5, 130);
            face(e);
            G.setAnim(e, 9);
            const T = 2.6;
            const id = act(e, 'bag', { open: T });
            G.castSfx('wind', e.x, e.y);
            yield 0.35;
            yield* during(T - 0.35, dt => {
              const t = lead(e, 0);
              const a = G.ang(e.x, e.y, t.x, t.y);
              const q = inside(e, e.x + Math.cos(a) * 34 * dt, e.y + Math.sin(a) * 34 * dt, 40);
              e.x = q.x;
              e.y = q.y;
            });
            const m = acts.find(o => o.id === id);
            const got = G.clamp(m ? m.got : 0, 0, 40);
            const n = Math.round(3 + got * 0.32);
            yield 0.45; // indigestion
            G.setAnim(e, 3);
            for (let i = 0; i < 3; i++) {
              face(e);
              pat('fan', {
                k: i % 2 ? 'fungal_pill2' : 'fungal_pill',
                x: e.x + e.face * 24,
                y: e.y - 12,
                a: G.ai.aim(e, 0.2),
                n: n + (i % 2),
                arc: Math.min(2.6, 0.22 * n),
                s: 40,
                acc: 90,
                max: 150,
                life: 4,
                sfx: 'eshootBig',
              });
              G.castFx('fungal_spores', e.x + e.face * 24, e.y - 12, { n: 8 });
              yield 0.42;
            }
            yield got < 3 ? 1.6 : 0.7;
          },
          *ether(p) {
            // very gently, he would like you to lie down
            G.setAnim(e, 10);
            G.castSfx('whisper', e.x, e.y);
            yield 0.55;
            let v = null;
            yield* during(4.6 + p * 0.5, (dt, q) => {
              const t = lead(e, 0);
              const a = G.ang(e.x + e.face * 27, e.y - 4, t.x, t.y);
              const sp = 62 + p * 8 + q * 3;
              const w = inside(e, e.x + Math.cos(a) * sp * dt, e.y + Math.sin(a) * sp * dt, 24);
              if (Math.abs(t.x - e.x) > 20) e.face = t.x > e.x ? 1 : -1;
              e.x = w.x;
              e.y = w.y;
              v = inReach(e.x + e.face * 27, e.y - 5, 15);
              return !!v;
            });
            if (v) {
              yield* hold(e, v, { dur: 1.5, ox: 27, oy: 2, sfx: 'whisper', src: 'sleeping spores' });
              G.setAnim(e, 1);
              yield 0.7;
            } else {
              G.setAnim(e, 11);
              G.castSfx('wrong', e.x, e.y);
              yield 1.6;
            }
          }, // breathed his own ether
          *burial(p) {
            for (let k = 0; k < p; k++) {
              inv(e, true);
              G.setAnim(e, 4);
              G.castSfx('crumble', e.x, e.y);
              yield 0.6;
              e.flags |= 32;
              G.setAnim(e, 5);
              const t = lead(e, 0.3);
              const q = inside(e, t.x, t.y, 34);
              yield* during(1.1, dt => glide(e, q.x, q.y, 250, dt));
              bs(e, {
                shape: 'circle',
                x: e.x,
                y: e.y,
                r: 34,
                delay: 0.7,
                dmg: 1,
                style: 'blast',
                color: '#ffb02a',
                sfx: 'crumble',
              });
              yield 0.7;
              e.flags &= ~32;
              inv(e, false);
              G.setAnim(e, 6);
              act(e, 'shock', { x: e.x, y: e.y + 4, max: 130, v: 150, c0: '#a894b0', c1: '#33245e' });
              yield 0.7;
            }
          },
        };
        if (d.back) {
          d.back = 0;
          d.markAt = e.t + 9;
          G.setAnim(e, 1);
          yield 0.3;
        }
        while (true) {
          const p = phase(e);
          if (p !== d.was) {
            d.was = p;
            G.cast('f2end', 0);
            inv(e, true);
            G.clearBullets(e.x, e.y, 500);
            G.setAnim(e, 3);
            G.castSfx('bossRoar', e.x, e.y);
            G.castFx('fungal_spores', e.x, e.y - 40, { n: 40, s: 120 });
            yield 0.9;
            inv(e, false);
            yield* ATK.burial(p);
          }
          if (e.t > d.markAt && !d.marks.length && wards().some(o => !o.s.well)) {
            yield* step(0.6, 80);
            d.markAt = e.t + (p === 1 ? 17 : 14);
            G.setAnim(e, 2);
            face(e);
            for (const t of G.R.shuffle(G.alive()).slice(0, p === 3 && G.players.length > 2 ? 2 : 1)) {
              G.castSfx('poison', t.x, t.y);
              G.castFx('fungal_spores', t.x, t.y - 8, { n: 14 });
              G.buffPlayer(t, 'fungal_mark', MARK_T);
              d.marks.push({ pid: t.id, t: MARK_T });
            }
            yield 0.6;
          }
          yield* step(p === 3 ? 0.5 : 0.9);
          yield* ATK[bag(e, ['lunge', 'bandage', 'bag', 'ether', ...(p > 1 ? ['burial'] : [])])](p);
        }
      },
    };
    G.rpc.f2unmark = id => {
      const p = G.player(id);
      if (p && p.local && p.buffs.fungal_mark) {
        delete p.buffs.fungal_mark;
        G.recalc(p);
      }
    };

    const glows = glowList('fungal', {
      face: {
        1: [30, '#f45ec4', 0, 2, 0.3],
        2: [30, '#4fe0dc', 0, 0, 0.3],
        3: [26, '#4fe0dc', 0, 0, 0.35],
        5: [30, '#f45ec4', 0, 2, 0.3],
      },
      decor: { 0: [24, '#f45ec4', 0, 0, 0.28], 1: [26, '#4fe0dc', 0, 0, 0.32], 2: [18, '#4fe0dc', 0, 0, 0.2] },
      haz: [24, '#ff9a1a', 0, 0, 0.22],
      spec: [24, '#4fe0dc', 0, 0, 0.25],
    });
    const squish = new Map();
    const isCap = (x, y) => (x + y * 2) % 3 === 0; // SPEC patches are glowing moss with a cap on every third tile, so there is always a calm way through
    pool(
      'fungal_moss',
      1,
      ['rgba(22,92,106,.55)', '', 'rgba(30,142,160,.6)', 'rgba(79,224,220,.55)'],
      (px, f, ins, m) => {
        const R = G.rng(41 + m * 9);
        for (let i = 0; i < 15; i++) {
          const x = R.i(1, 14);
          const y = R.i(1, 12);
          if (!ins(x, y) || !ins(x, y + 2)) continue;
          px(x, y, 1, 2, '#1e8ea0');
          if (i % 3 === 0) px(x, y, 1, 1, '#4fe0dc');
        }
      },
    );
    G.themes.fungal = {
      id: 'fungal',
      name: 'Fungal Hollow',
      subtitle: 'It heard you three rooms ago.',
      floor: 2,
      void: '#08040f',
      edge: 'rgba(110,220,220,.28)',
      pitEdge: '#04020a',
      dark: 0.56,
      darkCol: '#0a0420',
      sight: 112,
      tiles: {
        floor: 'fungal_floor',
        wallTop: 'fungal_top',
        wallFace: 'fungal_face',
        pit: 'fungal_pit',
        haz: 'fungal_mire',
        spec: 'fungal_bounce',
        low: 'fungal_low',
        crack: 'fungal_crack',
        door: 'fungal_door',
      },
      decor: DEC.map((_, i) => 'fungal_decor' + i),
      decorDensity: 20,
      props: [
        { type: 'fungal_puff', weight: 3 },
        { type: 'fungal_sac', weight: 3 },
        { type: 'fungal_lantern', weight: 2 },
      ],
      enemies: ['fungal_sporeling', 'fungal_puffer', 'fungal_witch', 'fungal_moth', 'fungal_brute'],
      boss: 'fungal_boss',
      bosses: ['fungal_boss', 'fungal_morel'],
      miniboss: 'fungal_snail',
      hazardStyle: { haz: 0.5, spec: 0.5, pit: 0.4, low: 0.6 },
      music: { root: 50, scale: 'lydian', bpm: 86, mood: 'drip' },
      onTile(p, tile) {
        if (tile === T.HAZ) {
          p.slowMul = 0.7;
          if (p.iframes <= 0) G.damagePlayer(p, 1, 'stinging mire');
          return;
        }
        if (!isCap(Math.floor(p.x / 16), Math.floor(p.y / 16))) return;
        const d = p.data;
        if (d.f2bounce > G.time && d.f2bounce < G.time + 1) return;
        d.f2bounce = G.time + 0.35;
        const a =
          Math.hypot(p.vx, p.vy) > 12
            ? Math.atan2(p.vy, p.vx)
            : G.ang(Math.floor(p.x / 16) * 16 + 8, Math.floor(p.y / 16) * 16 + 8, p.x, p.y + 0.1);
        p.kbx = Math.cos(a) * 430;
        p.kby = Math.sin(a) * 430;
        G.sfx('push', p.x, p.y);
        G.fx('fungal_spores', p.x, p.y, { n: 6, cols: ['#4fe0dc', '#d8fff4'] });
      },
      drawTile(c, x, y, t) {
        if (t === T.HAZ) {
          tileDraw(c, 'fungal_mire', mask(x, y, T.HAZ) + 16 * (Math.floor(G.time * 2.5 + (hsh(x, y) % 3)) % 3), x, y);
          return true;
        }
        if (t === T.SPEC) {
          tileDraw(c, 'fungal_moss', mask(x, y, T.SPEC), x, y);
          if (!isCap(x, y)) return true;
          const q = G.time - (squish.get(y * 4096 + x) || -9);
          const f = q >= 0 && q < 0.1 ? 1 : q >= 0 && q < 0.22 ? 2 : 0;
          c.drawImage(G.sprites.fungal_bounce.frames[f], x * 16 - 1, y * 16 - 3);
          return true;
        }
        return false;
      },
      update(dt) {
        stepActs(dt);
        for (const p of G.players) {
          if (!p.dead && G.tileAt(p.x, p.y) === T.SPEC) {
            const k = Math.floor(p.y / 16) * 4096 + Math.floor(p.x / 16);
            if (!(G.time - squish.get(k) < 0.5)) squish.set(k, G.time);
          }
        }
        if (squish.size > 80) squish.clear();
      },
      drawUnder(c) {
        rug(c, 'fungal_rosette', 0.55);
        drawActs(c, 0);
      },
      drawOver(c, ox, oy) {
        drawActs(c, 1);
        drawGrabs(c);
        drawMarks(c);
        for (const g of glows()) {
          G.glow(c, g.x, g.y, g.r, g.col, g.a * (0.8 + 0.25 * Math.sin(G.time * 1.6 + (g.h % 9))));
        }
        for (const o of G.objs) {
          if (o.type === 'fungal_lantern') {
            G.glow(c, o.dx, o.dy - 14, 46, '#f45ec4', 0.32);
          } else if (o.type === 'fungal_sac') G.glow(c, o.dx, o.dy - 4, 22, '#4fe0dc', 0.3);
        }
        motes(46, ox, oy, 4, -7, (x, y, i, t) => {
          const b = Math.sin(t * 1.3 + i * 2.1);
          if (b < -0.3) return;
          c.globalAlpha = 0.35 + b * 0.5;
          c.fillStyle = i % 3 ? '#4fe0dc' : '#ff8ad8';
          const X = x + Math.round(Math.sin(t * 0.7 + i) * 7);
          c.fillRect(X, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
        });
        c.globalAlpha = 1;
      },
      lights: () => glows(),
    };
  }

  // =====================================================================================================
  //  SUNLESS LIBRARY — navy boards, parchment, candle gold; shelves for walls, ink underfoot, books with opinions
  // =====================================================================================================
  {
    const PG = ['#8a7450', '#cdb784', '#f2e6c0', '#fffdf0'];
    const WD = ['#2a180e', '#5a3820', '#8a5c34', '#c89858'];
    const RD = ['#4a0f1c', '#96283a', '#d0505a', '#ffb0a0'];
    const GD = ['#7a4a12', '#c88a2a', '#ffc860', '#fff4c0'];
    const PL = ['#1e1230', '#3e2a5c', '#6a4c92', '#a88ad0'];
    const SPINES = ['#96283a', '#2c6a6a', '#c88a2a', '#5a4a92', '#cdb784', '#3a5a34', '#7a3a1c'];
    const INK = '#7a6cff';
    G.paint(
      'library_floor',
      16,
      16,
      6,
      (px, f) => {
        px(0, 0, 16, 16, '#212c50');
        for (let j = 0; j < 4; j++) {
          px(0, j * 4 + 3, 16, 1, '#171f3c');
          px(0, j * 4, 16, 1, '#2a3762');
          const x = (j * 7 + f * 5) % 16;
          px(x, j * 4, 1, 4, '#171f3c');
        }
        if (f === 1) {
          px(4, 5, 4, 1, '#1b2546');
          px(9, 9, 3, 1, '#1b2546');
        }
        if (f === 2) {
          px(0, 4, 16, 3, '#263258');
          px(3, 5, 5, 1, '#1b2546');
        }
        if (f === 3) {
          px(10, 13, 2, 1, '#121830');
          px(5, 2, 1, 1, '#121830');
          px(12, 6, 1, 1, '#34447a');
        }
        if (f === 4) {
          px(0, 8, 16, 3, '#1d2748');
          px(6, 9, 6, 1, '#2a3762');
        }
      },
      NOOUT,
    );
    G.paint(
      'library_top',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#150f16');
        px(0, 0, 16, 1, '#1e161c');
        px(0, 8, 16, 1, '#1e161c');
        if (f === 1) {
          px(3, 3, 5, 3, '#241a1e');
          px(3, 3, 5, 1, '#3a2a28');
        }
        if (f === 2) {
          px(9, 10, 4, 4, '#1c1a30');
          px(9, 10, 4, 1, '#2a2848');
        }
      },
      NOOUT,
    );
    G.paint(
      'library_face',
      16,
      16,
      8,
      (px, f) => {
        px(0, 0, 16, 16, '#1a0f0c');
        px(0, 0, 16, 2, WD[2]);
        px(0, 0, 16, 1, WD[3]);
        px(0, 7, 16, 1, WD[1]);
        px(0, 8, 16, 1, WD[0]);
        px(0, 14, 16, 2, WD[0]);
        px(0, 14, 16, 1, WD[1]);
        px(0, 2, 1, 12, WD[1]);
        px(15, 2, 1, 12, WD[0]);
        const R = G.rng(f * 13 + 3);
        const row = (y, h) => {
          let x = 1;
          while (x < 15) {
            const w = R.i(1, 3);
            const hh = h - R.i(0, 2);
            const c = R.pick(SPINES);
            if (R.chance(0.1)) {
              x += 2;
              continue;
            }
            const W = Math.min(w, 15 - x);
            px(x, y + h - hh, W, hh, c);
            px(x, y + h - hh, 1, hh, 'rgba(255,255,255,.22)');
            if (W > 1) {
              px(x + W - 1, y + h - hh, 1, hh, 'rgba(0,0,0,.35)');
              px(x, y + h - hh + 1, W, 1, '#ffc860');
            }
            x += W;
          }
        };
        row(2, 5);
        if (f === 3) {
          px(1, 9, 14, 5, '#1a0f0c');
          px(6, 11, 4, 3, PG[1]);
          px(5, 13, 6, 1, GD[1]);
          px(7, 9, 2, 2, '#ffb02a');
          px(7, 9, 1, 1, '#fff4c0');
        } else if (f === 6) {
          px(1, 9, 14, 5, '#1a0f0c');
          ball(px, 5, 11, 2, 2, ['#2c6a6a', '#3a8a8a', '#7ac8c0', '#fff']);
          px(4, 13, 3, 1, GD[1]);
          px(9, 10, 4, 1, SPINES[0]);
          px(9, 11, 5, 1, SPINES[4]);
          px(9, 12, 4, 2, SPINES[3]);
        } else {
          row(9, 5);
        }
      },
      NOOUT,
    );
    G.paint(
      'library_pit',
      16,
      16,
      3,
      (px, f) => {
        px(0, 0, 16, 16, '#05060e');
        if (f === 1) {
          px(4, 9, 3, 2, '#1a1a2e');
          px(4, 9, 3, 1, '#2a2a46');
        }
        if (f === 2) px(10, 12, 2, 1, '#201c30');
      },
      NOOUT,
    );
    pool('library_ink', 2, ['#0a0a1e', '', '#4a42b8', '#8a7cff', '#14143a'], (px, f, ins) => {
      for (const [x, y, w] of [
        [3, 5, 4],
        [9, 10, 3],
        [6, 13, 2],
      ]) {
        if (ins(x, y) && ins(x + w, y)) px(x + f, y, w, 1, '#3a34a0');
      }
      if (ins(11, 4)) px(11 - f, 4, 1, 1, '#c8c0ff');
    });
    G.paint(
      'library_wax',
      16,
      16,
      3,
      (px, f) => {
        px.ell(8, 11, 7, 4, '#7a5a30');
        px.ell(8, 10.5, 6.5, 3.4, '#e8d49a');
        px.ell(7, 10, 4, 2, '#fff4c8');
        for (const [x, h, k] of [
          [4, 5, 0],
          [8, 8, 1],
          [12, 5, 2],
        ]) {
          const q = h + [0, 1, 2][(f + k) % 3] - 1;
          const w = (f + k) % 2;
          px(x - 1, 10 - q + 2, 3, q - 1, '#ff6a1a');
          px(x - 1 + w, 10 - q + 1, 2, q - 1, '#ffb02a');
          px(x, 10 - q * 0.5, 1, q * 0.5, '#fff8d0');
          px(x + w - 1, 10 - q, 1, 1, '#ff8a2a');
        }
      },
      { ...NOOUT, fps: 8 },
    );
    G.paint(
      'library_low',
      16,
      16,
      2,
      (px, f) => {
        px(1, 4, 14, 11, '#0a0c1a');
        if (f) {
          box(px, 2, 3, 12, 6, WD);
          px(2, 9, 12, 5, WD[0]);
          px(3, 10, 10, 3, '#1a0f0c');
          for (let i = 0; i < 5; i++) px(3 + i * 2, 10, 2, 3, SPINES[i]);
          px(5, 4, 5, 3, PG[2]);
          px(7, 4, 1, 3, PG[0]);
        } else {
          for (const [x, y, w, c] of [
            [2, 11, 12, 0],
            [3, 8, 11, 1],
            [2, 5, 11, 3],
            [4, 3, 9, 2],
          ]) {
            px(x, y, w, 3, SPINES[c]);
            px(x, y, w, 1, 'rgba(255,255,255,.3)');
            px(x + w - 3, y + 1, 3, 1, PG[2]);
          }
        }
      },
      NOOUT,
    );
    G.paint(
      'library_crack',
      16,
      16,
      1,
      px => {
        px(6, 2, 4, 5, '#080408');
        px(4, 9, 7, 5, '#080408');
        px(5, 6, 1, 4, '#080408');
        px(10, 7, 1, 3, '#080408');
        px(7, 3, 1, 3, '#2a3a5a');
        px(4, 12, 5, 2, SPINES[0]);
        px(4, 12, 5, 1, SPINES[2]);
      },
      NOOUT,
    );
    G.paint(
      'library_door',
      16,
      16,
      1,
      px => {
        px(0, 0, 16, 16, WD[0]);
        for (const x of [1, 9]) {
          box(px, x, 0, 6, 16, WD);
          px(x + 1, 2, 4, 5, WD[0]);
          px(x + 1, 9, 4, 5, WD[0]);
        }
        px(6, 6, 4, 4, GD[1]);
        px(6, 6, 4, 1, GD[2]);
        px(7, 7, 2, 2, '#1a0f0c');
      },
      NOOUT,
    );
    const DEC = [
      px => {
        px(4, 5, 6, 7, PG[1]);
        px(4, 5, 5, 6, PG[2]);
        for (let i = 0; i < 3; i++) px(5, 6 + i * 2, 3, 1, '#6a5a4a');
      },
      px => {
        px(3, 8, 8, 4, '#0e1428');
        px(3, 7, 4, 4, PG[2]);
        px(7, 7, 4, 4, PG[1]);
        px(6, 7, 1, 4, PG[0]);
        px(4, 8, 2, 1, '#6a5a4a');
        px(8, 9, 2, 1, '#6a5a4a');
      },
      px => {
        px.ell(8, 9, 3, 2, '#0a0a1e');
        px(12, 7, 1, 1, '#0a0a1e');
        px(4, 12, 2, 1, '#0a0a1e');
        px(7, 8, 1, 1, '#4a42b8');
      },
      px => {
        px(4, 9, 7, 3, SPINES[0]);
        px(4, 9, 7, 1, '#d0505a');
        px(5, 6, 6, 3, SPINES[1]);
        px(5, 6, 6, 1, '#5aa8a0');
        px(9, 7, 2, 1, PG[2]);
      },
      px => {
        px.line(4, 12, 11, 5, PG[2]);
        px.line(6, 11, 11, 6, PG[1]);
        px(3, 12, 2, 1, '#0a0a1e');
      },
    ];
    DEC.forEach((fn, i) => G.paint('library_decor' + i, 16, 16, 1, fn, NOOUT));
    // ---- props ----
    G.paint(
      'library_candle',
      18,
      30,
      3,
      (px, f) => {
        px(8, 10, 2, 16, GD[1]);
        px(8, 10, 1, 16, GD[2]);
        px(5, 25, 8, 2, GD[1]);
        px(5, 25, 8, 1, GD[2]);
        px(3, 11, 12, 2, GD[1]);
        px(3, 11, 12, 1, GD[3]);
        for (const [x, h, k] of [
          [3, 5, 0],
          [8, 7, 1],
          [13, 5, 2],
        ]) {
          px(x, 11 - h, 2, h, PG[2]);
          px(x + 1, 12 - h, 1, h - 1, PG[1]);
          const w = (f + k) % 3;
          px(x, 8 - h - (w === 1), 2, 3, '#ffb02a');
          px(x + (w === 2), 9 - h, 1, 2, '#fffbe0');
        }
      },
      { oy: 25 },
    );
    G.paint(
      'library_books',
      16,
      18,
      1,
      px => {
        for (const [x, y, w, c] of [
          [1, 14, 14, 3],
          [2, 11, 12, 0],
          [1, 8, 12, 1],
          [3, 5, 11, 2],
          [4, 2, 8, 4],
        ]) {
          px(x, y, w, 3, SPINES[c]);
          px(x, y, w, 1, 'rgba(255,255,255,.35)');
          px(x + 2, y + 1, 1, 2, '#ffc860');
          px(x + w - 4, y + 1, 4, 1, PG[2]);
        }
      },
      { oy: 12 },
    );
    G.paint(
      'library_desk',
      20,
      20,
      1,
      px => {
        px(2, 9, 2, 10, WD[0]);
        px(16, 9, 2, 10, WD[0]);
        px(3, 12, 14, 5, WD[0]);
        px(4, 12, 12, 4, WD[1]);
        box(px, 0, 6, 20, 6, WD);
        px(4, 5, 5, 4, PG[2]);
        px(9, 5, 5, 4, PG[1]);
        px(5, 6, 3, 1, '#6a5a4a');
        px(10, 7, 3, 1, '#6a5a4a');
        px(15, 4, 3, 4, '#14143a');
        px.line(16, 4, 19, 0, PG[3]);
      },
      { oy: 13 },
    );
    breakable('library_books', {
      cols: [...SPINES, '#fffdf0'],
      sfx: 'page',
      loot: 0.25,
      draw: (c, q, x, y) => G.draw(c, 'library_books', 0, x, y),
      burst: q => G.castFx('library_pages', q.x, q.y, { n: 6 }),
    });
    breakable('library_desk', {
      hp: 3,
      cols: [WD[1], WD[2], '#f2e6c0', '#14143a'],
      sfx: 'page',
      draw: (c, q, x, y) => G.draw(c, 'library_desk', 0, x, y),
      burst: q => G.castFx('library_pages', q.x, q.y, { n: 8 }),
    });
    G.objTypes.library_candle = {
      r: 5,
      solid: true,
      light: 78,
      draw: (c, o) => G.draw(c, 'library_candle', G.time * 7 + o.id, o.dx, o.dy),
    };
    G.paint(
      'library_leaf',
      9,
      9,
      4,
      (px, f) => {
        if (f === 0) {
          px(1, 1, 7, 7, PG[2]);
          for (let i = 0; i < 3; i++) px(2, 2 + i * 2, 5, 1, '#a8946a');
        }
        if (f === 1) {
          px(1, 2, 7, 5, PG[2]);
          px(2, 3, 5, 1, '#a8946a');
          px(1, 6, 7, 1, PG[1]);
        }
        if (f === 2) {
          px(0, 4, 9, 1, PG[3]);
          px(1, 5, 7, 1, PG[0]);
        }
        if (f === 3) {
          px(1, 2, 7, 5, PG[1]);
          px(1, 2, 7, 1, PG[3]);
        }
      },
      { outline: false },
    );
    G.fxTypes.library_pages = (x, y, o) => {
      for (let i = 0; i < (o.n || 5); i++) {
        const a = Math.random() * TAU;
        const s = 20 + Math.random() * 60;
        G.part({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 20,
          life: 0.7 + Math.random() * 0.6,
          drag: 1.6,
          grav: 26,
          shape: 'fn',
          fn: (c, p) => G.draw(c, 'library_leaf', p.t * 9, p.x, p.y, { alpha: Math.min(1, (p.life - p.t) * 3) }),
        });
      }
    };
    G.fxTypes.library_say = (x, y, o) => G.float(x, y, o.s, o.col || '#fff4c0', !!o.big);
    G.fxTypes.library_stamp = (x, y, o) => {
      G.shake(2);
      G.part({
        x,
        y,
        life: 2.6,
        shape: 'fn',
        fn: (c, p) => {
          c.globalAlpha = Math.min(0.85, p.life - p.t);
          c.translate(Math.round(p.x), Math.round(p.y));
          c.rotate(o.a || 0);
          const q = G.pen(c);
          for (const k of [0, 2]) {
            q(-33 + k, -14 + k, 66 - k * 2, 1, '#d0384a');
            q(-33 + k, 13 - k, 66 - k * 2, 1, '#d0384a');
            q(-33 + k, -14 + k, 1, 28 - k * 2, '#d0384a');
            q(32 - k, -14 + k, 1, 28 - k * 2, '#d0384a');
          }
          G.text(c, 'OVERDUE', 0, -4, '#ff6a74', 'c');
        },
      });
    };
    // ---- bullets ----
    const GLY = {
      A: ['.##.', '#..#', '####', '#..#', '#..#'],
      E: ['####', '#...', '###.', '#...', '####'],
      H: ['#..#', '#..#', '####', '#..#', '#..#'],
      K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
      N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
      R: ['###.', '#..#', '###.', '#.#.', '#..#'],
      S: ['.###', '#...', '.##.', '...#', '###.'],
      T: ['###.', '.#..', '.#..', '.#..', '.#..'],
      O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
    };
    ['SHE', 'TOR', 'ANK', 'EAS'].forEach((w, k) =>
      kind(
        'library_let' + k,
        12,
        12,
        3,
        (px, f) => {
          px.disc(6, 6, 6, DARK);
          px.disc(6, 6, 5, '#ff8a3a');
          px.disc(6, 6, 4.2, '#fff0c0');
          GLY[w[f]].forEach((r, j) => {
            for (let i = 0; i < 4; i++) {
              if (r[i] === '#') px(4 + i, 4 + j - 0.5, 1, 1, '#7a1f12');
            }
          });
        },
        { r: 3.4, fps: 2.2 },
      ),
    );
    kind(
      'library_page',
      14,
      14,
      4,
      (px, f) => {
        const h = [10, 6, 2, 6][f];
        px(1, 6 - h / 2, 12, h + 2, DARK);
        px(0, 7 - h / 2, 14, h, DARK);
        px(1, 7 - h / 2, 12, h, '#ff9a4a');
        px(2, 7 - h / 2, 10, h, '#fff4d0');
        if (h > 4) {
          for (let i = 1; i < h / 2; i++) px(3, 7 - h / 2 + i * 2 - 1, 8, 1, '#c86a3a');
        }
      },
      { r: 3.6, fps: 9 },
    );
    kind(
      'library_blot',
      12,
      12,
      2,
      (px, f) => {
        px.disc(6, 6, 5.6, '#e8e0ff');
        px.disc(6, 6, 4.7, '#6a3aff');
        px.disc(6, 6, 3, '#2a1080');
        px(4, 3 + f, 2, 2, '#fff');
      },
      { r: 3.4, fps: 5 },
    );
    kind(
      'library_tomeb',
      22,
      18,
      4,
      (px, f) => {
        const w = [0, 3, 5, 3][f];
        px(1, 3 + w, 20, 12 - w, DARK);
        px(9, 2, 4, 15, DARK);
        for (const s of [0, 1]) {
          const x = s ? 11 : 2;
          px(x, 4 + w, 9, 9 - w, '#e0384a');
          px(x + (s ? 0 : 1), 3 + w, 8, 9 - w, '#fff0c0');
          px(x + 2, 5 + w, 5, 1, '#c86a3a');
          if (w < 4) px(x + 2, 7 + w, 5, 1, '#c86a3a');
        }
        px(10, 3, 2, 12, '#ff9a4a');
      },
      { r: 6, fps: 11 },
    );

    // ---- enemies ----

    G.enemies.library_flutter = {
      name: 'Grimoire',
      floor: 2,
      hp: 15,
      speed: 62,
      r: 7,
      cost: 1,
      fly: true,
      color: '#d0505a',
      sh: 14,
      draw(c, e, o) {
        if (e.anim) {
          D(
            c,
            'library_flutter_shut',
            e.at * 9,
            e.x + (e.anim === 1 ? Math.sin(G.time * 60) : 0),
            e.y - 4 - (e.anim === 1 ? e.at * 10 : 0),
            o,
            { rot: e.anim === 2 ? (e.face < 0 ? -1 : 1) * e.at * 14 : 0 },
          );
        } else {
          D(c, 'library_flutter', e.t * 11 + e.id, e.x, e.y - 6 + Math.sin(e.t * 5 + e.id) * 3, o);
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.1, 2), dt => G.ai.strafe(e, dt, 60, 95));
        G.setAnim(e, 1);
        face(e);
        G.castSfx('page', e.x, e.y);
        yield 0.5;
        const a = G.ai.aim(e, 0.4);
        G.setAnim(e, 2);
        let q = 0.1;
        yield* during(0.6, dt => {
          q -= dt;
          if (q <= 0) {
            q = 0.19;
            for (const s of [-1, 1]) {
              shoot({ k: 'library_page', x: e.x, y: e.y - 4, a: a + s * 1.57, s: 46, acc: -10, min: 26, life: 3.2 });
            }
          }
          return G.ai.go(e, a, 185, dt);
        });
        G.castFx('library_pages', e.x, e.y, { n: 2 });
      },
    };

    G.enemies.library_inkling = {
      name: 'Ink Wretch',
      floor: 2,
      hp: 20,
      speed: 66,
      r: 7,
      cost: 1,
      fly: false,
      color: INK,
      drawHidden: true,
      noShadow: true,
      draw(c, e, o) {
        const px = G.pen(c);
        const k = e.anim === 1 ? 1 : e.anim === 2 ? 1 + e.at * 1.3 : 0;
        if (e.anim === 1 || e.anim === 2) {
          const w = 8 * k + Math.sin(e.t * 9) * 1.2;
          px.ell(e.x, e.y + 5, w + 1, 4.5 * k, '#8a7cff');
          px.ell(e.x, e.y + 5, w, 3.6 * k, '#0a0a1e');
          px(e.x - 3, e.y + 3, 2, 2, '#fffdf0');
          px(e.x + 2, e.y + 3, 2, 2, '#fffdf0');
          if (ev(10)) G.part({ x: e.x, y: e.y + 6, life: 0.9, col: '#4a42b8', size: 2 });
          return;
        }
        const pop = e.at < 0.2 ? 1.5 - e.at * 2.5 : 1;
        D(c, e.anim === 3 ? 'library_inkling_spit' : 'library_inkling', e.at * 7, e.x, e.y + 4, o, {
          sx: 2 - pop,
          sy: pop,
        });
      },
      *brain(e) {
        // a puddle with ambitions
        e.flags |= 32;
        G.setAnim(e, 1);
        const s = G.R.range(-1, 1);
        yield* during(G.R.range(1.1, 2), dt => {
          const t = G.ai.target(e);
          if (t && G.dist(e.x, e.y, t.x, t.y) < 44) return true;
          G.ai.chase(e, dt);
          G.ai.go(e, G.ai.aim(e) + 1.57, s * 30, dt);
        });
        G.setAnim(e, 2);
        G.castSfx('splash', e.x, e.y);
        yield 0.55;
        e.flags &= ~32;
        G.setAnim(e, 3);
        pat('ring', {
          k: 'library_blot',
          x: e.x,
          y: e.y - 4,
          a: G.R.range(0, 1),
          n: 8,
          s: 72,
          w: G.R.pick([-0.5, 0.5]),
          life: 3.5,
          sfx: 'eshoot',
        });
        yield 0.4;
        G.setAnim(e, 0);
        yield* during(1.2, dt => G.ai.wander(e, dt, 16));
      },
    };

    G.enemies.library_quill = {
      name: 'Quill Blade',
      floor: 2,
      hp: 30,
      speed: 56,
      r: 7,
      cost: 2,
      color: '#a8b8e8',
      sh: 7,
      draw(c, e, o) {
        const h = e.anim === 0 ? Math.abs(Math.sin(e.at * 7)) * 5 : 0;
        if (e.anim === 2) {
          for (let i = 1; i < 4; i++) {
            D(c, 'library_quill_aim', 0, e.x - Math.cos(e.aux) * i * 9, e.y + 4 - Math.sin(e.aux) * i * 9, o, {
              alpha: 0.4 - i * 0.1,
            });
          }
          D(c, 'library_quill_aim', 1, e.x, e.y + 4, o);
        } else {
          D(c, e.anim ? 'library_quill_aim' : 'library_quill', e.at * (e.anim ? 5 : 9), e.x, e.y + 4 - h, o);
        }
      },
      *brain(e) {
        // lunges along a ruled line and leaves a sentence behind
        G.setAnim(e, 0);
        yield* during(G.R.range(1, 1.7), dt => G.ai.strafe(e, dt, 65, 110));
        for (let k = 0; k < 2; k++) {
          G.setAnim(e, 1);
          face(e);
          const a = G.ai.aim(e, 0.25);
          e.aux = G.r2(a);
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: 122,
            w: 10,
            delay: 0.6,
            active: 0.16,
            dmg: 1,
            style: 'slash',
            src: 'a Quill Blade',
          });
          yield 0.6;
          G.setAnim(e, 2);
          G.castSfx('slash', e.x, e.y);
          let gone = 0;
          let nx = 14;
          let i = 0;
          const s = k ? -1 : 1;
          yield* during(0.3, dt => {
            const h = G.ai.go(e, a, 400, dt);
            gone += 400 * dt;
            if (gone > nx) {
              nx += 17;
              shoot({
                k: 'library_let' + (i++ % 4),
                x: e.x - Math.cos(a) * 10,
                y: e.y - 4 - Math.sin(a) * 10,
                a: a + s * HALF,
                s: 12,
                acc: 40,
                max: 74,
                delay: 0.65,
                life: 4,
              });
            }
            return h;
          });
          G.setAnim(e, 0);
          yield 0.5;
        }
        yield 0.5;
      },
    };

    G.enemies.library_scholar = {
      name: 'Hollow Scholar',
      floor: 2,
      hp: 30,
      speed: 34,
      r: 8,
      cost: 2,
      fly: true,
      color: '#8aa4e0',
      light: 34,
      sh: 10,
      draw(c, e, o) {
        const v = e.anim === 2 ? Math.max(0.05, 1 - e.at / 0.3) : e.anim === 3 ? Math.min(1, e.at / 0.3) : 0.92;
        D(
          c,
          e.anim === 1 ? 'library_scholar_cast' : 'library_scholar',
          e.at * 5,
          e.x,
          e.y + 3 + Math.sin(e.t * 2.5) * 2,
          o,
          { alpha: v, sx: e.anim > 1 ? Math.max(0.1, v) : 1, sy: 1 },
        );
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(G.R.range(1.1, 1.8), dt => {
          G.ai.strafe(e, dt, 95, 150);
          return G.ai.dist(e) < 42;
        });
        if (G.ai.dist(e) < 55) {
          G.setAnim(e, 2);
          G.castSfx('teleport', e.x, e.y);
          yield 0.3;
          const s = G.freeSpot(e.room && e.room.w ? e.room : room(e).r, 90, 8);
          e.x = s.x;
          e.y = s.y;
          G.setAnim(e, 3);
          yield 0.35;
        }
        G.setAnim(e, 1);
        face(e);
        G.castSfx('whisper', e.x, e.y);
        yield 0.55;
        const s = G.R.pick([-1, 1]);
        for (let i = 0; i < 4; i++) {
          shoot({
            k: 'library_let' + i,
            x: e.x + e.face * 7,
            y: e.y - 6,
            a: G.ai.aim(e) + s * (1.1 - i * 0.3),
            s: 74,
            home: 0.95,
            life: 2.8,
            sfx: 'eshoot',
          });
          yield 0.24;
        }
        yield 0.6;
      },
    };

    G.enemies.library_tome = {
      name: 'Chained Tome',
      floor: 2,
      hp: 76,
      speed: 27,
      r: 12,
      cost: 4,
      heavy: true,
      color: '#96283a',
      barY: 18,
      sh: 6,
      anims: [{ spr: 'library_golem', fps: 6 }, { spr: 'library_golem_up', fps: 10 }, { spr: 'library_golem_clap' }],
      draw(c, e, o) {
        const A = this.anims[e.anim];
        D(c, A.spr, e.at * (A.fps || 1), e.x, e.y + 5, o);
      },
      *brain(e) {
        // claps, and out come three lines of very small print
        G.setAnim(e, 0);
        yield* during(G.R.range(1.4, 2.1), dt => G.ai.chase(e, dt));
        G.setAnim(e, 1);
        face(e);
        yield 0.75;
        const a = G.ai.aim(e);
        G.setAnim(e, 2);
        G.castSfx('stomp', e.x, e.y);
        G.castFx('library_pages', e.x + e.face * 12, e.y - 6, { n: 5 });
        if (G.ai.dist(e) < 60) {
          G.strike({
            team: 'e',
            shape: 'cone',
            x: e.x,
            y: e.y,
            ang: a,
            len: 40,
            arc: 1.4,
            delay: 0.02 + 0.45,
            dmg: 1,
            style: 'slash',
            src: 'Chained Tome',
          });
        }
        let g = G.R.i(1, 5);
        for (let i = 0; i < 3; i++) {
          pat('wall', {
            k: 'library_let' + i,
            x: e.x,
            y: e.y - 4,
            a,
            n: 9,
            sp: 13,
            gapI: [g, g + 2],
            s: 68,
            life: 5,
            sfx: 'eshoot2',
          });
          g = G.clamp(g + G.R.pick([-2, 2]), 0, 6);
          yield 0.42;
        }
        yield 0.8;
      },
    };

    // ---- miniboss: Volume Thirteen ----
    const vol = (px, o) => {
      const w = o.w || 0;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 25; i++) {
          const y = 10 + Math.pow(i / 25, 1.5) * w * 1.1 + (i < 4 ? 3 - i : 0);
          const X = 30 + (s > 0 ? i : -i - 1);
          px(X, y + 20, 1, 5, s < 0 ? PL[2] : PL[1]);
          px(X, y + 24, 1, 1, PL[0]);
          px(X, y, 1, 21, i > 23 ? PG[1] : s < 0 ? PG[2] : PG[1]);
          px(X, y, 1, 1, PG[3]);
          px(X, y + 20, 1, 2, PG[0]);
          if (i > 3 && i < 22) {
            for (let k = 0; k < 6; k++) {
              if ((i * 5 + k * 7 + (o.f || 0) * 3) % 11 > 2 && !(i > 6 && i < 18 && k > 0 && k < 4)) {
                px(X, y + 3 + k * 3, 1, 1, '#a08c64');
              }
            }
          }
        }
      }
      px(28, 10, 4, 27, PL[0]);
      px(29, 10, 1, 27, PL[2]);
      const e = o.mad ? '#ff4a2a' : '#ffb02a';
      for (const s of [-1, 1]) {
        const x = 30 + s * 12;
        const y = 18 + w * 0.35;
        px.ell(x, y, 5, 4, DARK);
        px.ell(x, y, 3.6, 3, e);
        px(x - 1, y - 2, 2, 4, DARK);
        px(x - 2, y - 2, 1, 1, '#fff');
        px.line(x - 5, y - 6 + (s < 0 ? -1 : 2), x + 5, y - 6 + (s < 0 ? 2 : -1), DARK, 2);
      }
      if (o.mouth) {
        px.ell(30, 33, 11, 6, DARK);
        for (let i = -4; i < 5; i++) {
          px(30 + i * 2.3, 28 + Math.abs(i) * 0.5, 2, 2, '#fff');
          px(30 + i * 2.3, 36 - Math.abs(i) * 0.5, 2, 2, '#fff');
        }
      }
      px(29, 34, 3, 9, RD[1]);
      px(29, 34, 1, 9, RD[2]);
      px(29, 42, 1, 2, RD[1]);
      px(31, 42, 1, 2, RD[1]);
      px.disc(5, 34 + w, 2, GD[1]);
      px.disc(55, 34 + w, 2, GD[1]);
    };

    G.enemies.library_volume = {
      name: 'The Forbidden Volume',
      title: 'Bound in Its Own Skin',
      floor: 2,
      hp: 420,
      speed: 44,
      r: 17,
      cost: 99,
      heavy: true,
      fly: true,
      color: '#cdb784',
      light: 60,
      barY: 30,
      sh: 24,
      draw(c, e, o) {
        const y = e.y - 6 + Math.sin(e.t * 3) * 3;
        if (e.anim === 2) {
          if (ev(6)) G.fx('library_pages', e.x, e.y, { n: 1 });
          D(c, 'library_vol_shut', e.at * 8, e.x + (e.at < 0.5 ? Math.sin(G.time * 60) * 1.5 : 0), y, o);
        } else {
          D(
            c,
            ['library_vol', 'library_vol_flip', '', 'library_vol_mouth'][e.anim],
            e.at * [6, 14, 0, 8][e.anim],
            e.x,
            y,
            o,
            { flip: false },
          );
        }
      },
      *brain(e) {
        G.setAnim(e, 0);
        yield* during(1.6, dt => G.ai.strafe(e, dt, 80, 120));
        const at = bag(e, ['snap', 'chapter', 'footnotes', 'tear']);
        if (at === 'snap') {
          for (let i = 0; i < 3; i++) {
            G.setAnim(e, 2);
            G.castSfx('stomp', e.x, e.y);
            const a = G.ai.aim(e, 0.3);
            const L = 150;
            G.strike({
              team: 'e',
              shape: 'line',
              x: e.x,
              y: e.y,
              ang: a,
              len: L,
              w: 26,
              delay: 0.6,
              active: 0.05,
              dmg: 0,
              style: 'slash',
            });
            yield 0.6;
            let q = 0;
            const hit = yield* during(0.5, dt => {
              q -= dt;
              if (q <= 0) {
                q = 0.12;
                for (const s of [-1, 1]) {
                  shoot({ k: 'library_page', x: e.x, y: e.y, a: a + s * 1.4, s: 40, acc: 18, max: 80, life: 4 });
                }
              }
              return G.ai.go(e, a, 300, dt);
            });
            if (hit) {
              G.castFx('blast', e.x, e.y, { r: 20, color: '#f2e6c0' });
              G.castSfx('stomp', e.x, e.y);
            }
            yield 0.3;
          }
        }
        if (at === 'chapter') {
          G.setAnim(e, 1);
          G.castSfx('page', e.x, e.y);
          yield 0.55;
          let g = G.R.i(2, 9);
          for (let i = 0; i < 6; i++) {
            const a = G.ai.aim(e);
            pat('fan', {
              k: 'library_let' + (i % 4),
              x: e.x + (i % 2 ? 12 : -12),
              y: e.y - 8,
              a: a + (i % 2 ? 0.22 : -0.22),
              n: 9,
              arc: 2.1,
              s: 40,
              acc: 42,
              max: 120,
              w: i % 2 ? 0.16 : -0.16,
              life: 5,
              sfx: 'eshoot2',
            });
            yield 0.42;
          }
          yield 0.6;
        }
        if (at === 'footnotes') {
          G.setAnim(e, 3);
          yield 0.6;
          for (let k = 0; k < 3; k++) {
            pat('ring', {
              k: 'library_blot',
              x: e.x,
              y: e.y,
              a: G.ai.aim(e) + PI,
              n: 7,
              gap: [G.ai.aim(e) + PI, 0.3],
              s: 90,
              acc: -40,
              min: 46,
              home: 0.7,
              life: 3.6,
              sfx: 'eshoot',
            });
            yield 0.85;
          }
          summon(e, 'library_flutter', 2, 3);
          yield 0.6;
        }
        if (at === 'tear') {
          G.setAnim(e, 3);
          G.castSfx('page', e.x, e.y);
          yield 0.6;
          for (let k = 0; k < 3; k++) {
            pat('ring', {
              k: 'library_page',
              x: e.x,
              y: e.y,
              a: k * 0.4,
              n: 7,
              s: 118,
              acc: -90,
              min: 8,
              life: 1.4,
              end: 'ring3',
              sfx: 'page',
            });
            yield 0.7;
          }
          yield 0.9;
        }
      },
    };

    // ---- boss: Madame Hush ----

    G.paint(
      'library_carpet',
      300,
      200,
      1,
      px => {
        px(0, 0, 300, 200, '#3a1430');
        px(4, 4, 292, 192, '#7a5a28');
        px(6, 6, 288, 188, '#4a1a38');
        px(16, 16, 268, 168, '#7a5a28');
        px(17, 17, 266, 166, '#2e1034');
        for (let i = 0; i < 24; i++) {
          for (const y of [11, 189]) {
            px(10 + i * 12, y - 1, 5, 2, '#a87c34');
            px(12 + i * 12, y - 2, 1, 4, '#a87c34');
          }
        }
        for (let i = 0; i < 15; i++) {
          for (const x of [11, 289]) {
            px(x - 1, 18 + i * 12, 2, 5, '#a87c34');
          }
        }
        for (let y = -60; y <= 60; y++) {
          const w = Math.round((60 - Math.abs(y)) * 1.8);
          if (w > 0) {
            px(150 - w, 100 + y, w * 2, 1, Math.abs(y) % 14 < 2 ? '#7a5a28' : '#421638');
            px(150 - w, 100 + y, 2, 1, '#a87c34');
            px(148 + w, 100 + y, 2, 1, '#a87c34');
          }
        }
        px.ell(150, 100, 34, 22, '#a87c34');
        px.ell(150, 100, 32, 20, '#2e1034');
        px(126, 92, 23, 15, '#8a6a34');
        px(151, 92, 23, 15, '#8a6a34');
        for (let i = 0; i < 4; i++) {
          px(129, 95 + i * 3, 17, 1, '#4a1a38');
          px(154, 95 + i * 3, 17, 1, '#4a1a38');
        }
        for (let y = 0; y < 200; y += 3) {
          px(-1, y, 3, 1, '#a87c34');
          px(298, y, 3, 1, '#a87c34');
        }
      },
      { outline: false },
    );
    const STACKS = [
      [
        [-10, -5, 4],
        [6, -5, 4],
        [-10, 3, 4],
        [6, 3, 4],
        [-2, 4, 4],
      ],
      [
        [-11, -1, 3],
        [8, -1, 3],
        [-6, -5, 3],
        [3, -5, 3],
        [-6, 4, 3],
        [3, 4, 3],
      ],
      [
        [-8, -4, 5],
        [3, 3, 5],
        [-11, 3, 4],
        [7, -4, 4],
      ],
      [
        [-4, 2, 3],
        [1, 2, 3],
        [-10, -2, 3],
        [7, -2, 3],
        [-8, 6, 3],
        [5, 6, 3],
      ],
    ];
    /** the arena is a book: a page lifts off one half and slams down on the other. Go where it came from, or stand where the words are missing. */
    ACT.fold = {
      init(a) {
        a.dur = a.W + 0.75;
      },
      phi: a =>
        a.t < a.W - 0.22
          ? ease(a.t / (a.W - 0.22)) * 1.45
          : a.t < a.W
            ? 1.45 + (PI - 1.45) * ((a.t - a.W + 0.22) / 0.22) ** 2
            : PI,
      step(a) {
        if (!a.q && a.t > a.W - 0.5) {
          a.q = 1;
          const X = a.side < 0 ? a.cx - a.w : a.cx;
          const R = (x, y, w, h) => {
            if (w > 3 && h > 3) {
              lst(a, {
                shape: 'rect',
                x: x + w / 2,
                y: y + h / 2,
                ang: 0,
                len: w,
                w: h,
                delay: a.W - a.t,
                active: 0.13,
                dmg: 1,
                src: 'a turning page',
              });
            }
          };
          let y = a.y0;
          for (const [gx, gy, gw, gh] of a.gaps) {
            R(X, y, a.w, gy - y);
            R(X, gy, gx - X, gh);
            R(gx + gw, gy, X + a.w - gx - gw, gh);
            y = gy + gh;
          }
          R(X, y, a.w, a.y0 + a.h - y);
        }
        if (!a.z && a.t > a.W) {
          a.z = 1;
          G.shake(9);
          G.sfx('slam', a.cx, a.y0 + a.h / 2);
          G.sfx('page', a.cx, a.y0);
          for (let i = 0; i < 5; i++) {
            G.fx('library_pages', a.cx + a.side * (20 + Math.random() * a.w * 0.8), a.y0 + Math.random() * a.h, {
              n: 2,
            });
          }
        }
      },
      under(c, a, px) {
        if (a.t > a.W) return;
        const k = a.t / a.W;
        const X = a.side < 0 ? a.cx - a.w : a.cx;
        c.globalAlpha = 0.1 + 0.2 * k + 0.04 * Math.sin(G.time * 20);
        c.fillStyle = '#ff2a4a';
        let y = a.y0;
        const F = (x, y, w, h) => {
          if (w > 0 && h > 0) c.fillRect(x, y, w, h);
        };
        for (const [gx, gy, gw, gh] of a.gaps) {
          F(X, y, a.w, gy - y);
          F(X, gy, gx - X, gh);
          F(gx + gw, gy, X + a.w - gx - gw, gh);
          y = gy + gh;
        }
        F(X, y, a.w, a.y0 + a.h - y);
        c.globalAlpha = 1;
        for (const [gx, gy, gw, gh] of a.gaps) {
          c.globalAlpha = 0.22;
          c.fillStyle = '#fff4c8';
          c.fillRect(gx, gy, gw, gh);
          c.globalAlpha = 0.7 + 0.3 * Math.sin(G.time * 10);
          for (let i = 0; i < gw; i += 6) {
            px(gx + i, gy, 4, 2, '#fff4c8');
            px(gx + i, gy + gh - 2, 4, 2, '#fff4c8');
          }
          for (let i = 0; i < gh; i += 6) {
            px(gx, gy + i, 2, 4, '#fff4c8');
            px(gx + gw - 2, gy + i, 2, 4, '#fff4c8');
          }
        }
      },
      over(c, a, px) {
        const f = ACT.fold.phi(a);
        const C = Math.cos(f);
        const S = Math.sin(f);
        const org = -a.side;
        const out = a.t > a.W + 0.3 ? 1 - (a.t - a.W - 0.3) / 0.45 : 1;
        const st = 8;
        const base = a.t > a.W ? 0.85 * out : 0.2 + 0.62 * Math.min(1, S * 1.4);
        for (let u = 0; u < a.w; u += st) {
          const x0 = a.cx + org * C * u;
          const x1 = a.cx + org * C * (u + st);
          const lift = S * 54 * (u / a.w);
          const x = Math.min(x0, x1);
          const w = Math.max(2, Math.abs(x1 - x0) + 1);
          const lu = a.cx + a.side * (u + st / 2);
          let y = a.y0;
          const sh = f > HALF;
          const seg = (ya, yb) => {
            if (yb <= ya) return;
            c.globalAlpha = base;
            c.fillStyle = u > a.w - 14 ? PG[3] : sh ? PG[1] : PG[2];
            c.fillRect(Math.round(x), Math.round(ya - lift), Math.ceil(w), Math.round(yb - ya));
            c.fillStyle = '#8a7450';
            for (let r = Math.ceil((ya - a.y0 + 6) / 13); a.y0 + r * 13 < yb - 5; r++) {
              if ((u * 3 + r * 7) % 40 > 9) {
                c.fillRect(Math.round(x), Math.round(a.y0 + r * 13 - lift), Math.ceil(w), 3);
              }
            }
          };
          for (const [gx, gy, gw, gh] of a.gaps) {
            if (lu > gx && lu < gx + gw) {
              seg(y, gy);
              y = gy + gh;
            }
          }
          seg(y, a.y0 + a.h);
        }
        c.globalAlpha = base;
        const ex = a.cx + org * C * a.w;
        if (a.t < a.W) px(ex - 1, a.y0 - S * 54, 3, a.h, '#ffffff');
        c.globalAlpha = 0.5 * out;
        px(a.cx - 2, a.y0, 4, a.h, '#2a1410');
      },
    };
    /** OVERDUE, at scale. The shadow follows you, then commits. */
    ACT.stamp = {
      init(a) {
        a.dur = a.W + 3.6;
        const p = G.player(a.pid);
        a.x = p ? p.x : a.x;
        a.y = p ? p.y : a.y;
      },
      step(a, dt) {
        const p = G.player(a.pid);
        const L = a.W - 0.5;
        if (a.t < L) {
          if (p && !p.downed) {
            const k = 1 - Math.exp(-7 * dt);
            a.x += (G.clamp(p.x, a.x0 + 60, a.x1 - 60) - a.x) * k;
            a.y += (G.clamp(p.y, a.y0 + 32, a.y1 - 32) - a.y) * k;
          }
        } else if (!a.q) {
          a.q = 1;
          lst(a, {
            shape: 'rect',
            x: a.x,
            y: a.y,
            ang: 0,
            len: 118,
            w: 60,
            delay: 0.5,
            active: 0.13,
            dmg: 2,
            src: 'an iron stamp',
          });
        }
        if (a.t > a.W && !a.z) {
          a.z = 1;
          G.shake(10);
          G.sfx('slam', a.x, a.y);
          G.sfx('stomp', a.x, a.y);
          lst(a, {
            shape: 'rect',
            x: a.x,
            y: a.y,
            ang: 0,
            len: 112,
            w: 54,
            delay: 0.1,
            active: 3.3,
            dmg: 0,
            slowMul: 0.55,
          });
          for (let i = 0; i < 26; i++) {
            const g = Math.random() * TAU;
            G.part({
              x: a.x + Math.cos(g) * 56,
              y: a.y + Math.sin(g) * 28,
              vx: Math.cos(g) * 130,
              vy: Math.sin(g) * 80,
              life: 0.5,
              col: '#d0384a',
              size: 3,
              drag: 3,
            });
          }
        }
      },
      under(c, a, px) {
        const X = Math.round(a.x);
        const Y = Math.round(a.y);
        if (a.t < a.W) {
          const k = a.t / a.W;
          const w = 60 + 58 * k;
          const h = 30 + 30 * k;
          const L = a.t > a.W - 0.5;
          c.globalAlpha = 0.25 + 0.35 * k;
          px(X - w / 2, Y - h / 2, w, h, '#05040c');
          if (L) {
            c.globalAlpha = 1;
            tellBox(c, X - 59, Y, 0, 118, 60, (a.t - a.W + 0.5) / 0.5);
          }
          return;
        }
        c.globalAlpha = Math.min(0.9, a.dur - a.t);
        for (const k of [0, 4]) {
          px(X - 57 + k, Y - 28 + k, 114 - k * 2, 2, '#d0384a');
          px(X - 57 + k, Y + 26 - k, 114 - k * 2, 2, '#d0384a');
          px(X - 57 + k, Y - 28 + k, 2, 56 - k * 2, '#d0384a');
          px(X + 55 - k, Y - 28 + k, 2, 56 - k * 2, '#d0384a');
        }
        G.text(c, 'OVERDUE', X, Y - 7, '#ff5a6a', 'c', 2);
      },
      over(c, a, px) {
        const X = Math.round(a.x);
        const t = a.t - a.W;
        if (t > 0.75 || t < -0.16) return;
        const Y = Math.round(a.y - (t < 0 ? (-t / 0.16) * 230 : t < 0.3 ? 0 : ((t - 0.3) / 0.45) * 260));
        c.globalAlpha = 1;
        box(px, X - 61, Y - 34, 122, 62, RD);
        px(X - 61, Y + 14, 122, 14, '#2a1410');
        px(X - 57, Y + 18, 114, 8, '#d0384a');
        box(px, X - 48, Y - 48, 96, 16, WD);
        box(px, X - 12, Y - 96, 24, 50, WD);
        ball(px, X, Y - 102, 21, 17, WD);
        px(X - 44, Y - 26, 88, 4, RD[2]);
        for (const s of [-1, 1]) px(X + s * 50 - 2, Y - 28, 4, 38, GD[2]);
      },
    };
    /** bookcases that shut like a lift. Be in the aisle. */
    {
      G.paint(
        'library_case',
        256,
        336,
        1,
        px => {
          px(0, 0, 256, 336, '#150f16');
        },
        { outline: false },
      );
      const im = G.sprites.library_case.frames[0].getContext('2d');
      for (let y = 0; y < 21; y++) {
        for (let x = 0; x < 16; x++) {
          const h = hsh(x + 3, y + 9);
          im.drawImage(G.sprites.library_face.frames[h % 7 < 4 ? h % 3 : [1, 2, 4, 5, 7][h % 5]], x * 16, y * 16);
        }
      }
    }
    ACT.doors = {
      init(a) {
        a.dur = a.W + a.T + 0.3 + 0.9;
        a.half = (a.x1 - a.x0) / 2;
        a.seg = [];
        let y = a.y0;
        for (const [gy, gh] of a.gaps) {
          a.seg.push([y, gy - y]);
          y = gy + gh;
        }
        a.seg.push([y, a.y1 - y]);
        a.L = [];
        for (const s of [-1, 1]) {
          for (const [y, h] of a.seg) {
            if (h > 4) {
              a.L.push([
                s,
                y,
                h,
                lst(a, {
                  shape: 'rect',
                  x: 0,
                  y: y + h / 2,
                  ang: 0,
                  len: 1,
                  w: h - 2,
                  delay: a.W,
                  active: 99,
                  tick: 0.9,
                  dmg: 1,
                  src: 'a closing bookcase',
                }),
              ]);
            }
          }
        }
      },
      d: a =>
        a.t < a.W
          ? 10 * ease(a.t / a.W) + (a.t > 0.3 ? Math.sin(a.t * 60) : 0)
          : a.t < a.W + a.T
            ? 10 + (a.half - 10) * Math.pow((a.t - a.W) / a.T, 1.25)
            : a.t < a.W + a.T + 0.3
              ? a.half
              : a.half * (1 - ease((a.t - a.W - a.T - 0.3) / 0.9)),
      step(a) {
        const d = ACT.doors.d(a);
        for (const [s, , , l] of a.L) {
          l.len = Math.max(1, d - 2);
          l.x = s < 0 ? a.x0 + d / 2 : a.x1 - d / 2;
          if (a.t > a.W + a.T + 0.25) l.dmg = 0;
        }
        if (!a.z && a.t > a.W + a.T) {
          a.z = 1;
          G.shake(9);
          G.sfx('slam', (a.x0 + a.x1) / 2, a.y0);
        }
        if (G.frame % 8 === 0 && a.t < a.W + a.T) G.sfx('push', a.x0 + d, a.y0);
      },
      under(c, a, px) {
        // the floor they will cross is red, with arrows running in ahead of them; the aisle is left plain, between two quiet lines
        if (a.t > a.W + a.T) return;
        const d = ACT.doors.d(a);
        const k = Math.min(1, a.t / a.W);
        const X0 = a.x0 + d;
        const X1 = a.x1 - d;
        const cx = (a.x0 + a.x1) / 2;
        for (const [y, h] of a.seg) {
          if (h < 5 || X1 <= X0) continue;
          c.globalAlpha = 0.16 + 0.2 * k + 0.05 * Math.sin(G.time * 16);
          c.fillStyle = '#ff2a4a';
          c.fillRect(X0, y, X1 - X0, h);
          c.globalAlpha = 0.75 * k;
          px(X0, y, X1 - X0, 2, '#ff5a6a');
          px(X0, y + h - 2, X1 - X0, 2, '#ff5a6a');
          for (let Y = y + 14; Y < y + h - 8; Y += 26) {
            for (let q = (G.time * 46) % 34; q < cx - a.x0 - 12; q += 34) {
              if (q > d) {
                for (const s of [-1, 1]) {
                  for (let n = 0; n < 5; n++) {
                    const X = s < 0 ? a.x0 + q + n * 2 : a.x1 - q - n * 2 - 3;
                    px(X, Y - 5 + n, 3, 1, '#ff8a8a');
                    px(X, Y + 4 - n, 3, 1, '#ff8a8a');
                  }
                }
              }
            }
          }
        }
      },
      over(c, a, px) {
        const d = Math.max(1, Math.round(ACT.doors.d(a)));
        const im = G.sprites.library_case.frames[0];
        for (const [s, y, h] of a.L) {
          const X = s < 0 ? a.x0 : a.x1 - d;
          const oy = y - a.y0;
          c.drawImage(im, s < 0 ? 256 - d : 0, oy, d, h, X, y, d, h);
          px(X, y, d, 2, WD[3]);
          px(X, y + h - 3, d, 3, WD[0]);
          px(s < 0 ? X + d - 3 : X, y, 3, h, WD[3]);
          px(s < 0 ? X + d - 1 : X, y, 1, h, '#ffe0a0');
        }
      },
    };
    G.enemies.library_boss = {
      name: 'The Silent Archivist',
      title: 'Keeper of the Last Page',
      floor: 2,
      boss: true,
      hp: 1150,
      touch: 0,
      speed: 70,
      r: 18,
      cost: 99,
      heavy: true,
      fly: true,
      color: '#f2e6c0',
      noShadow: true,
      zoff: 10,
      // anim 0 arriving 1 gliding 2 casting 3 shush 4 flustered 5 cross 6 (dark, unused) 7 on the ladder 8 leaping (.6s) 9 ruler
      draw(c, e, o) {
        const a = e.anim;
        const lad = a === 7;
        const up = a === 8 ? Math.sin(Math.min(1, e.at / 0.6) * PI) * 74 : 0;
        const y0 = e.y - up + (lad ? -16 : Math.sin(e.t * 1.8) * 3);
        const k = a === 0 ? G.clamp((e.at - 0.9) / 0.5, 0, 1) : 1;
        const x = e.x + (a === 5 ? Math.sin(G.time * 70) * 1.5 : 0);
        const px = G.pen(c);
        px.ell(e.x, e.y + 9, (24 - up * 0.1) * k, 7 * k, 'rgba(0,0,0,.45)');
        if (a === 0 && e.at < 1.4) {
          for (let i = 0; i < 16; i++) {
            const q = Math.max(0, 1 - e.at / 1.3);
            const A = (i / 16) * TAU + e.at * 5;
            const R = 8 + q * 110;
            G.draw(c, 'library_leaf', e.at * 9 + i, e.x + Math.cos(A) * R, e.y - 24 + Math.sin(A) * R * 0.6);
          }
          if (k <= 0) return;
        }
        if (lad) {
          for (const s of [-1, 1]) {
            px(x + s * 15 - 2, y0 - 74, 4, 104, DARK);
            px(x + s * 15 - 1, y0 - 74, 2, 104, WD[2]);
            px(x + s * 15 - 1, y0 - 74, 1, 104, WD[3]);
            const g = e.at * 14;
            px.disc(x + s * 15, y0 + 31, 4, DARK);
            px.disc(x + s * 15, y0 + 31, 3, GD[1]);
            px(x + s * 15 + Math.cos(g) * 2, y0 + 31 + Math.sin(g) * 2, 1, 1, '#fff');
          }
          for (let i = 0; i < 10; i++) px(x - 15, y0 - 70 + i * 10, 30, 3, i % 2 ? WD[1] : WD[2]);
          for (let i = 0; i < 4; i++) {
            px.line(
              x - e.face * (24 + i * 9),
              y0 - 50 + i * 16,
              x - e.face * (40 + i * 9),
              y0 - 50 + i * 16,
              'rgba(255,244,200,.4)',
              1,
            );
          }
        }
        const lean = lad
          ? -e.face * 0.16
          : a === 1
            ? e.face * 0.07
            : a === 9
              ? e.face * 0.15 * Math.sin(e.at * 12)
              : a === 8
                ? e.face * 0.1
                : 0;
        soft(
          c,
          [
            'library_hush',
            'library_hush',
            'library_hush_cast',
            'library_hush_shush',
            'library_hush_flop',
            'library_hush_mad',
            'library_hush_mad',
            'library_hush_cast',
            'library_hush_mad',
            'library_hush_mad',
          ][a],
          e.at * (a === 4 ? 3 : 5),
          x,
          y0 + 4,
          o,
          { flip: false, rot: lean, ...(k < 1 ? { alpha: k } : {}) },
        );
        if (a === 9) {
          const g = e.aux - 0.9 + Math.min(1, (e.at % 0.5) / 0.16) * 1.8;
          const X = x + Math.cos(e.aux) * 14;
          const Y = y0 - 22;
          px.line(X, Y, X + Math.cos(g) * 46, Y + Math.sin(g) * 46, DARK, 6);
          px.line(X, Y, X + Math.cos(g) * 45, Y + Math.sin(g) * 45, GD[2], 4);
          for (let i = 1; i < 9; i++) px(X + Math.cos(g) * i * 5, Y + Math.sin(g) * i * 5, 1, 2, '#7a4a12');
        }
        const n = Math.ceil((e.hp / e.maxHp) * 6);
        if (k >= 1 && !lad) {
          for (let i = 0; i < n; i++) {
            const A = e.t * 1.3 + (i / n) * TAU;
            if (Math.sin(A) > -0.2) {
              G.draw(c, 'library_leaf', e.t * 6 + i, x + Math.cos(A) * 34, y0 - 10 + Math.sin(A) * 11);
            }
          }
        }
        if (a === 4) {
          for (let i = 0; i < 3; i++) {
            const A = e.at * 4 + i * 2.1;
            px(x + Math.cos(A) * 16, y0 - 62 + Math.sin(A) * 4, 3, 3, '#ffe07a');
          }
        }
      },
      onHurt(e, d, pid) {
        tally(e, d, pid);
        return e.anim === 4 ? d * 1.5 : undefined;
      },
      onDeath: bossOver,
      *brain(e) {
        const A = room(e);
        const d = e.data;
        const top = () => e.y - 22;
        const wall = Math.max(A.x0, A.cx - 224);
        const hw = Math.min(224, A.w / 2);
        if (!d.intro) {
          d.intro = 1;
          d.was = 1;
          e.x = A.cx;
          e.y = A.cy - 40;
          inv(e, true);
          G.setAnim(e, 0);
          G.castSfx('page', e.x, e.y);
          yield 1.5;
          G.setAnim(e, 3);
          G.castFx('library_say', e.x, e.y - 78, { s: 'SHHH.', big: 1 });
          G.castSfx('whisper', e.x, e.y);
          yield 1;
          inv(e, false);
        }
        const crumble = () => {
          if (d.arena) {
            for (const q of d.arena.tiles()) {
              if (Math.abs(q.x * 16 + 8 - e.x) < 32 && Math.abs(q.y * 16 + 8 - e.y) < 26) d.arena.undo(q);
            }
          }
        };
        const stalk = function* (T, near = 50, sp = e.speed) {
          G.setAnim(e, 1);
          let c = 0;
          yield* during(T, dt => {
            const t = lead(e, 0);
            face(e);
            if (G.dist(e.x, e.y, t.x, t.y) > near) {
              const q = inside(e, t.x, t.y, 34);
              glide(e, q.x, q.y, sp, dt);
            }
            if ((c += dt) > 0.15) {
              c = 0;
              crumble();
            }
          });
        };
        const stacks = function* () {
          const R = arena(e);
          const L = G.R.pick(STACKS);
          const cx = Math.floor(A.cx / 16);
          const cy = Math.floor(A.cy / 16);
          G.setAnim(e, 5);
          R.clear();
          G.castSfx('crumble', e.x, e.y);
          const seg = L.filter(
            ([x, y, n]) =>
              cx + x > A.r.x + 1 &&
              cx + x + n < A.r.x + A.r.w - 1 &&
              cy + y > A.r.y + 1 &&
              cy + y + 2 < A.r.y + A.r.h - 1,
          );
          for (const [x, y, n] of seg) {
            bs(e, {
              shape: 'rect',
              x: (cx + x + n / 2) * 16,
              y: (cy + y + 1) * 16,
              len: n * 16,
              w: 32,
              ang: 0,
              delay: 1.1,
              active: 0.1,
              dmg: 1,
              style: 'blast',
              quiet: 1,
              color: '#c89858',
              src: 'a bookshelf',
            });
          }
          yield 1.15;
          for (const [x, y, n] of seg) {
            let i = 0;
            for (let X = 0; X < n; X++) {
              const a = R.set(cx + x + X, cy + y, T.WALL);
              const b = R.set(cx + x + X, cy + y + 1, T.WALL);
              i += a + b;
            }
            if (i) {
              G.castFx('library_pages', (cx + x + n / 2) * 16, (cy + y + 2) * 16, { n: 3 });
              G.castSfx('stomp', (cx + x) * 16, (cy + y) * 16);
            }
          }
          yield 0.2;
        };
        const clearStacks = () => {
          if (d.arena && d.arena.tiles().length) {
            for (const q of d.arena.tiles().slice(0, 6)) {
              G.castFx('library_pages', q.x * 16 + 8, q.y * 16 + 8, { n: 1 });
            }
            d.arena.clear();
          }
        };
        const page = (side, W) => {
          const X = side < 0 ? A.cx - hw : A.cx;
          const P = G.alive().filter(p => p.x < A.cx === side < 0);
          const gaps = [];
          for (let i = 0; i < 3; i++) {
            const b = A.h / 3;
            const y0 = A.y0 + b * i;
            const p = P.find(q => q.y >= y0 && q.y < y0 + b);
            const gw = 56;
            const gh = 46;
            const gx = p ? p.x + G.R.pick([-1, 1]) * G.R.range(40, 80) - gw / 2 : X + G.R.range(24, hw - 80);
            gaps.push([
              Math.round(G.clamp(gx, X + 14, X + hw - gw - 14)),
              Math.round(G.R.range(y0 + 8, y0 + b - gh - 8)),
              gw,
              gh,
            ]);
          }
          act(e, 'fold', { cx: A.cx, y0: A.y0, w: hw, h: A.h, side, W, gaps });
        };
        const ATK = {
          *fold(p) {
            clearStacks();
            yield* stalk(0.3);
            G.setAnim(e, 2);
            G.castSfx('page', e.x, e.y);
            const t = lead(e, 0);
            let side = t.x < A.cx ? -1 : 1;
            for (let i = 0; i < 2 + p; i++) {
              const W = i ? 1.35 - p * 0.08 : 1.6;
              page(side, W);
              G.setAnim(e, 5);
              yield* during(0.5, dt => {
                const q = { x: A.cx - side * 70, y: A.cy - 50 };
                glide(e, q.x, q.y, 260, dt);
              });
              G.setAnim(e, 2);
              yield W - 0.5 + 0.1;
              if (p > 1) {
                for (let k = 0; k < 2; k++) {
                  const n = G.R.i(3, 5);
                  pat('wall', {
                    k: 'library_let' + G.R.i(0, 3),
                    x: A.cx + side * G.R.range(50, hw - 40),
                    y: A.y0 + A.h * (0.25 + 0.5 * k),
                    a: side < 0 ? 0 : PI,
                    n,
                    sp: 13,
                    s: 52,
                    life: 4,
                  });
                }
              }
              yield 0.3;
              side = -side;
            }
            G.setAnim(e, 5);
            yield 0.7;
          },
          *stamp(p) {
            for (let i = 0; i < 2 + p; i++) {
              const t = G.R.pick(G.alive());
              if (!t) return;
              act(e, 'stamp', { pid: t.id, x: t.x, y: t.y, W: 1.5 - p * 0.1, x0: A.x0, x1: A.x1, y0: A.y0, y1: A.y1 });
              G.setAnim(e, 2);
              yield 0.35;
              yield* stalk(p === 3 ? 0.7 : 0.95, 90);
            }
            G.setAnim(e, 5);
            yield 0.9;
          },
          *ruler(p) {
            for (let i = 0; i < 2 + p; i++) {
              yield* stalk(i ? 0.32 : 0.8, 34, 175);
              const a = (e.aux = G.r2(G.ai.aim(e, 0.1)));
              face(e);
              G.setAnim(e, 5);
              bs(e, {
                shape: 'cone',
                x: e.x,
                y: e.y - 6,
                ang: a,
                arc: 1.9,
                len: 62,
                delay: 0.5,
                dmg: 1,
                style: 'slash',
                src: 'the long ruler',
                sfx: 'heavySlash',
              });
              yield 0.47;
              G.setAnim(e, 9);
              yield 0.3;
            }
            G.setAnim(e, 5);
            yield 0.8;
          },
          *ladder(p) {
            // rides the shelves, sweeping books onto the floor, then jumps
            clearStacks();
            const Y = A.y0 + 38;
            const L = A.x0 + 70;
            const R = A.x1 - 70;
            let dir = e.x < A.cx ? -1 : 1;
            yield* leap(e, dir < 0 ? L : R, Y, 0.6, 8);
            G.castSfx('push', e.x, e.y);
            const n = 2 + p;
            for (let i = 0; i < n; i++) {
              dir = -dir;
              G.setAnim(e, 7);
              let v = 40;
              let q = 0.1;
              let k = 0;
              const end = dir > 0 ? R : L;
              while ((end - e.x) * dir > 4) {
                const dt = (yield 0) || 0;
                v = Math.min(250 + p * 25, v + 420 * dt);
                e.x += dir * v * dt;
                e.y = Y;
                e.face = dir;
                q -= dt;
                if (q <= 0) {
                  q = p === 3 ? 0.15 : 0.19;
                  k++;
                  if (k % 5 !== 3) {
                    shoot({
                      k: 'library_tomeb',
                      x: e.x,
                      y: e.y + 12,
                      a: HALF + dir * 0.1,
                      s: 60,
                      acc: 110,
                      max: 175,
                      delay: 0.12,
                      life: 4,
                      sfx: k % 2 ? 'page' : null,
                    });
                  }
                }
              }
              G.castSfx('clink', e.x, e.y);
              G.castFx('library_pages', e.x, e.y, { n: 4 });
              yield 0.16;
            }
            const q = lead(e, 0.4);
            const w = inside(e, q.x, q.y, 34);
            bs(e, {
              shape: 'circle',
              x: w.x,
              y: w.y,
              r: 32,
              delay: 0.85,
              dmg: 1,
              style: 'blast',
              color: '#f2e6c0',
              src: 'The Silent Archivist',
            });
            yield 0.25;
            yield* leap(e, w.x, w.y, 0.6, 8);
            G.castSfx('stomp', e.x, e.y);
            act(e, 'shock', { x: e.x, y: e.y + 6, max: 130, v: 150, c0: '#f2e6c0', c1: '#5a3820' });
            G.setAnim(e, 5);
            yield 1;
          },
          *doors(p) {
            clearStacks();
            G.setAnim(e, 5);
            for (let i = 0; i < p; i++) {
              const t = lead(e, 0);
              const gh = 46;
              const ys = [G.clamp(t.y + G.R.pick([-1, 1]) * G.R.range(50, 85), A.y0 + 8, A.y1 - gh - 8)];
              ys.push(ys[0] > A.cy ? ys[0] - G.R.range(120, 150) : ys[0] + G.R.range(120, 150));
              act(e, 'doors', {
                x0: A.x0,
                x1: A.x1,
                y0: A.y0,
                y1: A.y1,
                gaps: ys
                  .filter(y => y > A.y0 + 4 && y < A.y1 - gh - 4)
                  .sort((a, b) => a - b)
                  .map(y => [Math.round(y), gh]),
                W: 0.9,
                T: 1.9 - p * 0.15,
              });
              G.setAnim(e, 2);
              const T0 = 2.8 - p * 0.15;
              const gy = ys[0] + 26;
              yield* during(T0, dt => glide(e, A.cx, A.y0 + 40, 120, dt));
              yield 1.3;
            }
            yield 0.4;
          },
          *silence(p) {
            // SHHH: anyone who attacks during the hush is corrected. If nobody does, she is lost for words.
            yield* stalk(0.6, 90, 130);
            G.setAnim(e, 3);
            G.castSfx('whisper', e.x, e.y);
            G.cast('f2hush', e.id, 3.5);
            yield 1.1;
            let noisy = 0;
            const cd = {};
            yield* during(2.4, dt => {
              const t = lead(e, 0);
              if (G.dist(e.x, e.y, t.x, t.y) > 70) glide(e, t.x, t.y, 34, dt);
              for (const k in cd) cd[k] -= dt;
              const heard = new Set();
              for (const b of G.bullets) {
                if (b.team === 'p' && b.t < 0.04) heard.add(b.pid);
              }
              for (const s of G.strikes) {
                if (s.team === 'p' && s.t < 0.04) heard.add(s.pid);
              }
              for (const id of heard) {
                if (cd[id] > 0) continue;
                cd[id] = 0.8;
                const q = G.player(id);
                if (!q || q.downed || q.dead) continue;
                noisy++;
                G.castFx('library_say', q.x, q.y - 24, { s: 'NOISE!', col: '#ff6a5a' });
                act(e, 'stamp', { pid: id, x: q.x, y: q.y, W: 1.05, x0: A.x0, x1: A.x1, y0: A.y0, y1: A.y1 });
              }
            });
            G.cast('f2hush', 0, 0);
            if (!noisy) {
              G.stagger(e);
              G.setAnim(e, 4);
              G.castSfx('chime', e.x, e.y);
              yield 3.2;
            } else {
              G.setAnim(e, 5);
              yield 0.5;
              yield* ATK.ruler(1);
            }
          },
        };
        while (true) {
          const p = phase(e);
          if (p !== d.was) {
            d.was = p;
            G.cast('f2end', 0);
            inv(e, true);
            G.setAnim(e, 5);
            G.clearBullets(e.x, e.y, 500);
            G.castSfx('bossRoar', e.x, e.y);
            G.castFx('library_pages', e.x, e.y - 24, { n: 24 });
            yield 0.9;
            inv(e, false);
            if (p === 3) yield* ATK.fold(3);
            yield* stacks();
            summon(e, 'library_flutter', p - 1, 3, 60);
          }
          yield* stalk(p === 3 ? 0.4 : 0.7);
          yield* ATK[
            bag(
              e,
              p === 1
                ? ['fold', 'stamp', 'ladder', 'silence', 'ruler']
                : ['fold', 'stamp', 'ladder', 'silence', 'doors', 'ruler'],
            )
          ](p);
        }
      },
    };

    // ---- second boss: The Errata ----
    const IK = ['#07071a', '#15143c', '#2a2670', '#8a7cff'];
    const RED = '#ff4a5a';
    G.paint(
      'library_sheet',
      112,
      70,
      1,
      px => {
        const R = G.rng(8);
        for (let y = 0; y < 70; y++) {
          const a = 3 + R.i(0, 2) + Math.abs(y - 35) * 0.12;
          const b = 109 - R.i(0, 2) - Math.abs(y - 35) * 0.1;
          px(a, y, b - a, 1, y > 66 ? PG[0] : y > 60 ? PG[1] : '#e6d8ae');
          px(a, y, 1, 1, PG[3]);
        }
        for (let j = 0; j < 9; j++) {
          for (let x = 12; x < 100; ) {
            const w = R.i(4, 12);
            px(x, 6 + j * 7, Math.min(w, 100 - x), 1, '#a08c64');
            x += w + 3;
          }
        }
        for (const [x, y, w] of [
          [14, 13, 22],
          [70, 27, 24],
          [30, 55, 30],
        ])
          px(x, y, w, 1, '#d0384a');
        px(8, 2, 1, 64, '#d88a8a');
      },
      {},
    );

    // ---- rules. truth(): what obeying means; struck words mean the reverse
    const RULES = {
      still: ['STAND STILL', 'STILL', 6],
      move: ['KEEP MOVING', 'MOVING', 5],
      left: ['STAY LEFT', 'LEFT', 5],
      right: ['STAY RIGHT', 'RIGHT', 5],
      dash: ['DO NOT DASH', 'NOT', 3],
      apart: ['STAY APART', 'APART', 5],
    };
    let rule = null; /** (key|'' , struck, seconds to write, seconds enforced, centre x, y) */
    G.rpc.f2rule = (k, struck, tw, te, x, y) => {
      rule = k && RULES[k] ? { k, struck, tw, te, x, y, t: 0 } : null;
    };
    const drawRule = (c, ox, oy) => {
      const R = rule;
      if (!R) return;
      const V = G.view;
      const [str, word, wi] = RULES[R.k];
      const on = R.t > R.tw;
      const n = Math.floor(G.clamp(R.t / (R.tw * 0.55), 0, 1) * str.length);
      const txt = str.slice(0, n);
      const px = G.pen(c);
      const fade = Math.min(1, (R.tw + R.te - R.t) * 4);
      const side = R.k === 'left' ? -1 : R.k === 'right' ? 1 : 0;
      const strikeK = R.struck ? G.clamp((R.t - R.tw * 0.62) / (R.tw * 0.2), 0, 1) : 0;
      const good = side * (R.struck ? -1 : 1);
      const hw = 224;
      const hh = 160;
      if (side) {
        c.globalAlpha = 0.7 * fade;
        for (let y = -hh; y < hh; y += 9) px(R.x - 1, R.y + y + ((G.time * 12) % 9), 2, 5, on ? RED : PG[2]);
        if (on) {
          c.globalAlpha = 0.16 * fade;
          c.fillStyle = RED;
          c.fillRect(good < 0 ? R.x : R.x - hw, R.y - hh, hw, hh * 2);
        }
      }
      const big = (X, Y, sc, a, col) => {
        const W = G.textW ? G.textW(str, sc) : str.length * 6 * sc;
        const x0 = Math.round(X - W / 2);
        c.globalAlpha = a * fade;
        G.text(c, txt, x0 + sc, Y + sc, '#0a0716', 'l', sc);
        G.text(c, txt, x0, Y, col, 'l', sc);
        if (strikeK > 0) {
          const at = str.indexOf(word);
          const a0 = G.textW ? G.textW(str.slice(0, at), sc) : at * 6 * sc;
          const w = G.textW ? G.textW(word, sc) : word.length * 6 * sc;
          px(x0 + a0 - sc * 2, Y + sc * 3, (w + sc * 4) * strikeK, sc, RED);
          px(x0 + a0 - sc * 2 + 2, Y + sc * 3 + sc, (w + sc * 4) * strikeK - 2, 1, '#8a1a2a');
        }
      };
      big(R.x, R.y - 14, 4, on ? 0.3 : 0.42, on ? '#ffb0a0' : PG[2]); // across the floor
      const Y = oy + 50;
      const x0 = Math.round(V.w / 2) + ox;
      const w = (G.textW ? G.textW(str, 2) : str.length * 12) + 18;
      c.globalAlpha = 0.82 * fade;
      px(x0 - w / 2, Y - 5, w, 27, PG[2]);
      px(x0 - w / 2, Y - 5, w, 1, '#fff');
      px(x0 - w / 2, Y + 21, w, 1, PG[0]);
      c.globalAlpha = fade; // on the page pinned to the screen
      {
        const Wt = G.textW ? G.textW(str, 2) : str.length * 12;
        const X = Math.round(x0 - Wt / 2);
        G.text(c, txt, X, Y, on ? '#8a1424' : '#1a1430', 'l', 2);
        if (strikeK > 0) {
          const at = str.indexOf(word);
          const a0 = G.textW ? G.textW(str.slice(0, at), 2) : at * 12;
          const ww = G.textW ? G.textW(word, 2) : word.length * 12;
          px(X + a0 - 4, Y + 5, (ww + 8) * strikeK, 3, '#e0203a');
        }
      }
      px(x0 - w / 2 + 3, Y + 17, w - 6, 2, '#b8a478');
      const q = on ? 1 - (R.t - R.tw) / R.te : R.t / R.tw;
      px(x0 - w / 2 + 3, Y + 17, (w - 6) * G.clamp(q, 0, 1), 2, on ? '#e0203a' : '#4a42b8');
      c.globalAlpha = 1;
    };
    /** jaws of torn paper, opening in the ink under you */
    ACT.jaws = {
      init(a) {
        a.dur = a.W + 0.45;
      },
      under(c, a, px) {
        const k = Math.min(1, a.t / a.W);
        px.ell(a.x, a.y, a.r + 6, (a.r + 6) * 0.62, IK[3]);
        px.ell(a.x, a.y, a.r + 4, (a.r + 4) * 0.62, IK[0]);
        if (a.t < a.W) tellRing(c, a.x, a.y, a.r, k, 0.62);
      },
      over(c, a, px) {
        const k = a.t < a.W ? ease(a.t / a.W) * 0.45 : Math.min(1, 0.45 + (a.t - a.W) * 9);
        const n = 11;
        const h = 10 + 26 * k;
        c.globalAlpha = Math.min(1, (a.dur - a.t) * 5);
        for (const [s, j] of [
          [-1, 0],
          [1, 1],
        ]) {
          for (let i = 0; i < n; i++) {
            const g = ((i + 0.5) / n) * PI;
            const x = a.x + Math.cos(g) * a.r * (1 - k * 0.25);
            const y = a.y + s * Math.sin(g) * a.r * 0.62 * (1 - k * 0.55);
            for (let q = 0; q < h; q += 2) {
              const w = 5 * (1 - q / h);
              px(x - w / 2 - 0.5, y - q - 1, w + 2, 2, DARK);
              px(x - w / 2, y - q - 1, w, 2, j ? PG[2] : PG[1]);
            }
          }
        }
      },
    };
    /** a thick stroke of the pen. It dries where it lands and stays until it is rubbed out. */
    ACT.stroke = {
      init(a) {
        a.L = G.dist(a.x0, a.y0, a.x1, a.y1);
        a.g = G.ang(a.x0, a.y0, a.x1, a.y1);
        a.s = lst(a, {
          shape: 'line',
          x: a.x0,
          y: a.y0,
          ang: a.g,
          len: 1,
          w: 13,
          delay: a.W,
          active: 99,
          tick: 0.9,
          dmg: 1,
          src: 'a thick line',
        });
      },
      k: a => G.clamp((a.t - a.W) / a.run, 0, 1),
      gone: a => G.clamp(1 - (a.dur - a.t) / 0.8, 0, 1),
      step(a) {
        const u = ACT.stroke.gone(a) * a.L;
        const L = ACT.stroke.k(a) * a.L;
        a.s.x = a.x0 + Math.cos(a.g) * u;
        a.s.y = a.y0 + Math.sin(a.g) * u;
        a.s.len = Math.max(1, L - u);
        if (u > 0 && G.frame % 2 === 0) {
          G.part({
            x: a.s.x,
            y: a.s.y,
            vx: Math.random() * 60 - 30,
            vy: 20,
            grav: 90,
            life: 0.6,
            col: '#e8a0b0',
            size: 3,
          });
        }
      },
      under(c, a, px) {
        if (a.t < a.W) {
          tellBox(c, a.x0, a.y0, a.g, a.L, 13, a.t / a.W);
          return;
        }
        const u0 = ACT.stroke.gone(a) * a.L;
        const u1 = ACT.stroke.k(a) * a.L;
        const C = Math.cos(a.g);
        const S = Math.sin(a.g);
        const W = u => 8 + Math.sin(u * 0.11 + a.id) * 1.6 + Math.sin(u * 0.31) * 0.8;
        for (const [d, col] of [
          [2.5, RED],
          [1, IK[3]],
          [-1, IK[0]],
        ]) {
          for (let u = u0; u < u1; u += 3) {
            const w = W(u) + d;
            px(a.x0 + C * u - w, a.y0 + S * u - w, w * 2, w * 2, col);
          }
        }
        for (let u = u0 + 6; u < u1; u += 17) {
          const w = W(u);
          px(a.x0 + C * u - w * 0.5, a.y0 + S * u - w * 0.6, 5, 2, IK[2]);
          px(a.x0 + C * u - w * 0.5, a.y0 + S * u - w * 0.6, 2, 1, '#e8e4ff');
        }
      },
      over(c, a) {
        const g = ACT.stroke.gone(a);
        if (g <= 0 || g >= 1) return;
        const x = a.x0 + Math.cos(a.g) * g * a.L;
        const y = a.y0 + Math.sin(a.g) * g * a.L;
        const px = G.pen(c);
        const w = Math.sin(a.t * 40) * 4;
        box(px, x - 9 + w, y - 14, 18, 14, ['#a05a6a', '#e08a9a', '#ffc0c8', '#fff']);
        px(x - 9 + w, y - 6, 18, 3, '#5a4a92');
      },
    };
    /** erased: the floor between the stepping stones simply is not there any more */
    ACT.erase = {
      init(a) {
        a.dur = a.W + a.H + 0.6;
        const cv = (a.cv = G.canvas(a.w, a.h));
        const x = cv.getContext('2d');
        const p = G.pen(x);
        p(0, 0, a.w, a.h, '#06050e');
        for (let i = 0; i < (a.w * a.h) / 420; i++) {
          p(hsh(i, 3) % a.w, hsh(i, 9) % a.h, i % 5 ? 2 : 5, 1, i % 3 ? '#14102a' : '#2a1c3a');
        }
        x.globalCompositeOperation = 'destination-out';
        for (const [X, Y, r] of a.isl) p.disc(X - a.x0, Y - a.y0, r, '#000');
      },
      safe: (a, x, y) => a.isl.some(([X, Y, r]) => G.dist(X, Y, x, y) < r + 3),
      step(a) {
        if (a.t < a.W || a.t > a.W + a.H) return;
        if (!a.z) {
          a.z = 1;
          G.sfx('crumble', a.x0 + a.w / 2, a.y0 + a.h / 2);
          G.shake(6);
        }
        for (const p of G.locals()) {
          if (!(p.iframes > 0) && !(p.dashT > 0) && !p.downed && !p.dead && !ACT.erase.safe(a, p.x, p.y)) {
            G.damagePlayer(p, G.dmgOf(1), 'a blank space');
          }
        }
      },
      under(c, a, px) {
        const k = a.t < a.W ? a.t / a.W : 1;
        const out = a.t > a.W + a.H ? 1 - (a.t - a.W - a.H) / 0.6 : 1;
        if (a.t < a.W) {
          c.globalAlpha = 0.12 + 0.16 * k + 0.05 * Math.sin(G.time * 20);
          const n = Math.ceil((k * a.h) / 10);
          for (let i = 0; i < n; i++) {
            c.drawImage(a.cv, 0, i * 10, a.w, 6 + 4 * k, a.x0, a.y0 + i * 10, a.w, 6 + 4 * k);
          }
        } else {
          c.globalAlpha = 0.93 * out;
          c.drawImage(a.cv, a.x0, a.y0);
        }
        c.globalAlpha = out;
        for (const [X, Y, r] of a.isl) {
          c.globalAlpha = 0.1 * k * out;
          px.disc(X, Y, r, '#fff0c8');
          c.lineWidth = 3;
          c.strokeStyle = a.t < a.W ? '#ffe9a8' : '#cdb784';
          c.globalAlpha = out * (a.t < a.W ? 0.5 + 0.5 * Math.sin(G.time * 12) : 1);
          c.beginPath();
          c.arc(X, Y, r, 0, TAU);
          c.stroke();
          c.lineWidth = 1;
          if (a.t >= a.W) {
            c.strokeStyle = '#ff5a6a';
            c.beginPath();
            c.arc(X, Y, r + 3, 0, TAU);
            c.stroke();
          }
        }
      },
    };
    /** the blot comes apart, goes six ways round you, and is itself again somewhere else */
    ACT.blots = {
      pt(a, i, t = a.t) {
        const k = G.clamp((t - 0.25) / (a.T - 0.25), 0, 1);
        const g = (i / a.n) * TAU + a.rot * k * 4.2;
        const r = Math.sin(k * PI) * a.R;
        return [G.lerp(a.x0, a.x1, ease(k)) + Math.cos(g) * r, G.lerp(a.y0, a.y1, ease(k)) + Math.sin(g) * r * 0.78];
      },
      init(a) {
        a.dur = a.T;
        a.B = Array.from({ length: a.n }, () =>
          lst(a, {
            shape: 'circle',
            x: a.x0,
            y: a.y0,
            r: 11,
            delay: 0.4,
            active: 99,
            tick: 0.9,
            dmg: 1,
            src: 'a loose blot',
          }),
        );
      },
      step(a) {
        a.B.forEach((s, i) => {
          [s.x, s.y] = ACT.blots.pt(a, i);
        });
      },
      under(c, a) {
        if (a.t > a.T - 0.85) tellRing(c, a.x1, a.y1, 40, 1 - (a.T - a.t) / 0.85);
      },
      over(c, a, px) {
        for (let i = 0; i < a.n; i++) {
          for (let g = 4; g > 0; g--) {
            const [x, y] = ACT.blots.pt(a, i, a.t - g * 0.05);
            px.disc(x, y, 9 - g * 1.6, IK[1]);
          }
          const [x, y] = ACT.blots.pt(a, i);
          const w = Math.sin(a.t * 12 + i) * 1.5;
          px.ell(x, y, 15 + w, 14 - w, RED);
          px.ell(x, y, 13 + w, 12 - w, IK[3]);
          px.ell(x, y, 12 + w, 11 - w, IK[0]);
          px(x - 6, y - 7, 5, 2, IK[2]);
          px(x - 5, y - 1, 2, 4, '#f4f0e4');
          px(x + 3, y - 1, 2, 4, '#f4f0e4');
        }
      },
    };
    G.enemies.library_errata = {
      name: 'Errata',
      title: 'The Ink That Eats',
      floor: 2,
      boss: true,
      hp: 1200,
      touch: 0,
      speed: 62,
      r: 24,
      cost: 99,
      heavy: true,
      fly: true,
      color: '#8a7cff',
      drawHidden: true,
      noShadow: true,
      zoff: 6,
      // anim: 0 seeping in 1 oozing 2 writing 3 attacking 4 staggered 5 puddle 6 springing up 7 enforcing 8 scattered (draws nothing) 9 dragging the pen
      draw(c, e, o) {
        const a = e.anim;
        if (a === 8) return;
        const x = e.x;
        const y = e.y;
        const px = G.pen(c);
        const t = e.t;
        const k =
          a === 0 ? G.clamp((e.at - 0.3) / 1.2, 0.1, 1) : a === 5 ? 0.1 : a === 6 ? Math.min(1, 0.1 + e.at * 5) : 1;
        const flat = a === 4 ? Math.min(1, e.at * 4) : 0;
        const oz = a === 1 ? Math.sin(e.at * 7) : 0;
        const spring = a === 6 ? Math.max(0, 0.35 - e.at) * 1.6 : 0;
        const sy =
          (k < 1 ? 0.25 + 0.75 * k : 1) * (1 - flat * 0.45) * (1 + Math.sin(t * 2.2) * 0.03 + oz * 0.13 + spring);
        const sx =
          (k < 1 ? 1.25 - 0.25 * k : 1) * (1 + flat * 0.22) * (1 - Math.sin(t * 2.2) * 0.03 - oz * 0.12 - spring * 0.6);
        const by = y + 12 - 26 * sy;
        const lean = a === 9 ? Math.cos(e.aux) * 0.3 : oz * 0.05;
        if (a === 5) {
          const w = 27 + Math.sin(e.at * 14) * 3;
          px.ell(x, y + 6, w + 2, 14, RED);
          px.ell(x, y + 6, w, 12, IK[3]);
          px.ell(x, y + 6, w - 1.5, 10.5, IK[0]);
          for (let i = 0; i < 4; i++) {
            px.ell(x - e.face * (14 + i * 11), y + 7 + Math.sin(e.at * 10 + i) * 3, 9 - i * 1.7, 4, IK[0]);
          }
          for (const s of [-1, 1]) px(x + s * 7 - 1, y + 3, 3, 5, '#f4f0e4');
          return;
        } else {
          soft(c, 'library_blob', t * (a === 3 || a === 9 ? 12 : 6), x, by, o, { sx, sy, rot: lean, flip: false });
        }
        if (k > 0.8) {
          const ey = by - 4 * sy;
          const col = a === 7 || a === 3 || a === 9 ? RED : '#f4f0e4';
          const bl = t % 3.4 < 0.12;
          const lk = e.face * 3;
          for (const s of [-1, 1]) {
            const X = Math.round(x + s * 11 + lk);
            const Y = Math.round(ey);
            if (a === 4) {
              px.line(X - 3, Y - 3, X + 3, Y + 3, col, 2);
              px.line(X + 3, Y - 3, X - 3, Y + 3, col, 2);
            } else if (bl) {
              px(X - 3, Y, 6, 1, col);
            } else {
              px(X - 1 + s * 2, Y - 5, 2, 10, col);
              px(X - 1 + s, Y - 7, 2, 2, col);
              px(X - 1 + s, Y + 5, 2, 2, col);
              px(X - 1 - s * 2, Y - 1, 2, 3, col);
            }
          }
          px(x - 7 + lk, ey + 12, 14, 2, a === 4 ? '#6a62c0' : col);
          if (a === 7) px(x - 9 + lk, ey + 12 + Math.sin(t * 30), 18, 1, RED);
        }
        const qr =
          a === 2
            ? Math.sin(e.at * 13) * 0.3 + 0.2
            : a === 9
              ? -Math.cos(e.aux) * 0.9
              : a === 3
                ? -0.6 + Math.sin(e.at * 7) * 0.12
                : a === 7
                  ? -0.15
                  : a === 4
                    ? 1.45
                    : a === 0 || a === 6
                      ? 0.1
                      : 0.32 + Math.sin(t * 1.4) * 0.08;
        const qx = a === 9 ? x : x + 24 + (a === 2 ? Math.sin(e.at * 4) * 14 : 0) + flat * 8;
        const qy = y + (a === 9 ? 2 : a === 2 ? 14 + Math.sin(e.at * 13) * 3 : 4) + flat * 14;
        G.draw(c, 'library_bquill', t * 3, qx, qy, { rot: qr });
        if (a === 2 && ev(5)) G.part({ x: qx, y: qy + 3, vx: -12, life: 0.7, col: IK[3], size: 2 });
        if (k > 0.8) {
          for (let i = 0; i < 4; i++) {
            const A = i * 1.57 + t * 0.35;
            const X = Math.round(x + Math.cos(A) * 47);
            const Y = Math.round(y - 14 + Math.sin(A) * 25 + (flat ? Math.min(20, e.at * 40) * (i % 2) : 0));
            px(X - 6, Y - 4, 13, 10, DARK);
            px(X - 4, Y - 5, 9, 1, DARK);
            px(X - 5, Y - 4, 11, 8, '#9c8c6a');
            px(X - 5, Y - 4, 10, 6, '#b8a880');
            px(X + 4, Y + 3, 2, 1, DARK);
            px(X - 5, Y - 4, 2, 1, DARK);
            px(X - 3, Y - 2, 7, 1, '#8a3a34');
            if (i % 2) {
              px.line(X - 2, Y + 1, X + 3, Y + 4, RED);
              px.line(X + 3, Y + 1, X - 2, Y + 4, RED);
            } else {
              px(X - 3, Y + 1, 6, 1, '#6a5a4a');
              px(X - 3, Y + 3, 4, 1, '#6a5a4a');
            }
          }
        }
        if (a === 4) {
          daze(px, x, by - 22, e.at);
          if (ev(8)) G.fx('library_pages', x, by, { n: 1 });
        }
      },
      onHurt(e, d, pid) {
        tally(e, d, pid);
        return e.anim === 4 ? d * 1.5 : undefined;
      },
      onDeath(e) {
        bossOver(e);
        G.cast('f2rule', '', 0, 0, 0, 0, 0);
      },
      *brain(e) {
        const A = room(e);
        const d = e.data;
        const quillY = () => e.y - 14;
        const W2 = Math.min(224, A.w / 2);
        if (!d.intro) {
          d.intro = 1;
          d.was = 1;
          d.n = 1;
          inv(e, true);
          e.x = A.cx;
          e.y = A.cy - 40;
          G.setAnim(e, 0);
          G.castSfx('splash', e.x, e.y);
          yield 1.6;
          G.setAnim(e, 2);
          G.castSfx('page', e.x, e.y);
          yield 0.8;
          G.castSfx('bossRoar', e.x, e.y);
          inv(e, false);
        }
        const ooze = function* (T, sp = e.speed) {
          G.setAnim(e, 1);
          yield* during(T, dt => {
            const q = lead(e, 0);
            face(e);
            if (G.dist(e.x, e.y, q.x, q.y) > 56) {
              const w = inside(e, q.x, q.y, 36);
              glide(e, w.x, w.y, sp * (0.5 + Math.abs(Math.sin(e.at * 3.5))), dt);
            }
          });
        };
        /** writes a rule, enforces it on every living player, and is lost if there is nothing left to correct */
        const law = function* (p) {
          e.flags &= ~32;
          let K = ['still', 'move', 'left', 'right', 'dash'];
          if (G.alive().length > 1) K.push('apart', 'apart');
          K = K.filter(k => k !== d.lastRule);
          const k = (d.lastRule = G.R.pick(K));
          const struck = p > 1 && G.R.chance(p === 3 ? 0.55 : 0.4) ? 1 : 0;
          const tw = p === 3 ? 1.7 : 2;
          const te = 2.8;
          G.cast('f2end', 0);
          G.setAnim(e, 2);
          G.clearBullets(e.x, e.y, 700);
          G.cast('f2rule', k, struck, tw, te, Math.round(A.cx), Math.round(A.cy));
          G.castSfx('page', e.x, e.y);
          const cx = Math.round(A.cx);
          yield* during(tw, (dt, q) => {
            if (Math.random() < dt * 9) G.castSfx('click', e.x, e.y);
          });
          if (struck) G.castSfx('wrong', e.x, e.y);
          G.setAnim(e, 7);
          G.castSfx('bell', e.x, e.y);
          let broken = 0;
          let vol = 1;
          const off = {};
          const cd = {};
          const dashed = {};
          const punish = q => {
            if (cd[q.id] > 0) return;
            cd[q.id] = 0.75;
            broken++;
            G.castFx('library_say', q.x, q.y - 24, { s: 'ERROR', col: '#ff6a74' });
            G.castSfx('wrong', q.x, q.y);
            const x = e.x;
            const y = quillY();
            pat('fan', {
              k: 'library_let' + G.R.i(0, 3),
              x,
              y,
              a: G.ang(x, y, q.x, q.y),
              n: 3 + p * 2,
              arc: 0.9,
              s: 46,
              acc: 90,
              max: 150,
              life: 4,
              sfx: 'eshoot2',
            });
          };
          yield* during(te, (dt, q) => {
            for (const id in cd) cd[id] -= dt;
            const L = G.alive();
            for (const s of L) {
              if (s.dashT > 0) dashed[s.id] = 1;
              if (q < 0.55) continue;
              const mv = s.moving || s.dashT > 0;
              let bad = false;
              if (k === 'still' || k === 'move') {
                const wantMove = (k === 'move') !== !!struck;
                bad = wantMove !== mv;
              } else if (k === 'left' || k === 'right') {
                const right = (k === 'right') !== !!struck;
                bad = right ? s.x < cx - 3 : s.x > cx + 3;
              } else if (k === 'dash') {
                bad = !struck && s.dashT > 0;
              } else if (L.length > 1) {
                const near = Math.min(...L.filter(o => o !== s).map(o => G.dist(o.x, o.y, s.x, s.y)));
                bad = struck ? near > 70 : near < 58;
              }
              off[s.id] = bad ? (off[s.id] || 0) + dt : 0;
              if (off[s.id] > (k === 'dash' ? 0 : 0.3)) punish(s);
            }
            vol -= dt;
            if (vol <= 0) {
              vol = 1.1;
              const x = e.x;
              const y = quillY();
              if (k === 'left' || k === 'right') {
                const right = (k === 'right') !== !!struck;
                pat('wall', {
                  k: 'library_blot',
                  x: cx + ((right ? -1 : 1) * W2) / 2,
                  y: A.y0 + 5,
                  a: HALF,
                  n: 8,
                  sp: 26,
                  s: 80,
                  life: 6,
                  sfx: 'eshoot',
                });
              } else if ((k === 'move' && !struck) || (k === 'still' && struck)) {
                pat('ring', { k: 'library_blot', x, y, a: q, n: 10, s: 54, life: 6, sfx: 'eshoot' });
              }
            }
          });
          if (k === 'dash' && struck) {
            for (const s of G.alive()) {
              if (!dashed[s.id]) {
                cd[s.id] = 0;
                punish(s);
              }
            }
          }
          G.cast('f2rule', '', 0, 0, 0, 0, 0);
          if (!broken && G.alive().length) {
            yield* stagger(e, 4, 'NO ERRORS', 3.4);
          } else {
            G.setAnim(e, 1);
            yield 0.5;
          }
        };
        const ATK = {
          *slide(p) {
            // flat, fast, and under your feet. Keep turning; jump clear when the teeth show
            for (let k = 0; k < 1 + (p > 1) + (p > 2); k++) {
              inv(e, true);
              G.setAnim(e, 5);
              G.castSfx('splash', e.x, e.y);
              let a = G.ai.aim(e);
              let sp = 70;
              yield* during(k ? 1.4 : 2.1, dt => {
                const t = lead(e, 0.1);
                sp = Math.min(125 + p * 12, sp + 110 * dt);
                a = G.turn(a, G.ang(e.x, e.y, t.x, t.y), 2.6 * dt);
                const q = inside(e, e.x + Math.cos(a) * sp * dt, e.y + Math.sin(a) * sp * dt, 30);
                e.face = Math.cos(a) > 0 ? 1 : -1;
                e.x = q.x;
                e.y = q.y;
                return G.dist(e.x, e.y, t.x, t.y) < 12;
              });
              const W = 0.62;
              act(e, 'jaws', { x: Math.round(e.x), y: Math.round(e.y + 6), r: 30, W });
              G.castSfx('laserCharge', e.x, e.y);
              yield W;
              const v = inReach(e.x, e.y + 4, 29);
              inv(e, false);
              G.setAnim(e, 6);
              G.castSfx('slam', e.x, e.y);
              G.castFx('fungal_spores', e.x, e.y, { n: 24, s: 130, cols: ['#8a7cff', '#0a0a1e', '#f4f0e4'] });
              if (v) {
                yield* hold(e, v, { dur: 1.3, ox: 0, oy: 2, src: 'Errata' });
                G.setAnim(e, 1);
                yield 0.4;
                return;
              }
              pat('ring', {
                k: 'library_blot',
                x: e.x,
                y: e.y - 6,
                a: G.R.range(0, 1),
                n: 9,
                s: 82,
                life: 3,
                sfx: 'eshoot',
              });
              yield k < p - 1 ? 0.5 : 1.3;
            }
          },
          *strokes(p) {
            // crossings-out. They stay
            const n = 2 + p;
            const L0 = lead(e, 0);
            for (let i = 0; i < n; i++) {
              const t = lead(e, 0.3);
              const a = (i % 2 ? HALF : 0) + G.R.range(-0.45, 0.45) + (i > 1 ? 0.75 : 0);
              const off = (i % 2 ? -1 : 1) * G.R.range(14, 34);
              const mx = t.x - Math.sin(a) * off;
              const my = t.y + Math.cos(a) * off;
              const s = G.R.pick([-1, 1]);
              const end = k => {
                let u = 0;
                while (u < 150) {
                  const q = inside(e, mx + Math.cos(a) * k * (u + 8), my + Math.sin(a) * k * (u + 8), 20);
                  if (
                    Math.abs(q.x - mx - Math.cos(a) * k * (u + 8)) + Math.abs(q.y - my - Math.sin(a) * k * (u + 8)) >
                    0.5
                  ) {
                    break;
                  }
                  u += 8;
                }
                return { x: mx + Math.cos(a) * k * u, y: my + Math.sin(a) * k * u };
              };
              const P = end(-s);
              const Q = end(s);
              const D = G.dist(P.x, P.y, Q.x, Q.y);
              if (D < 60) continue;
              G.setAnim(e, 1);
              yield* during(0.5, dt => glide(e, P.x, P.y, 460, dt));
              e.x = P.x;
              e.y = P.y;
              const run = D / 380;
              e.aux = G.r2(G.ang(P.x, P.y, Q.x, Q.y));
              G.setAnim(e, 9);
              act(e, 'stroke', {
                x0: Math.round(P.x),
                y0: Math.round(P.y),
                x1: Math.round(Q.x),
                y1: Math.round(Q.y),
                W: 0.6,
                run,
                dur: 8 + p,
              });
              yield 0.6;
              G.castSfx('heavySlash', e.x, e.y);
              yield* during(run, (dt, q) => {
                const k = Math.min(1, q / run);
                e.x = G.lerp(P.x, Q.x, k);
                e.y = G.lerp(P.y, Q.y, k);
              });
              yield 0.18;
            }
            G.setAnim(e, 3);
            yield 0.6;
          },
          *erase(p) {
            // stepping stones on a blank page. Dash between them; he crosses out the one you are on
            G.cast('f2end', 0);
            G.clearBullets(e.x, e.y, 700);
            const isl = [];
            const cols = 5;
            const rows = 3;
            const sx = Math.min(82, (A.w - 80) / (cols - 1));
            const sy = Math.min(84, (A.h - 90) / (rows - 1));
            for (let j = 0; j < rows; j++) {
              for (let i = 0; i < cols; i++) {
                isl.push([
                  Math.round(A.cx + (i - 2) * sx + (j % 2 ? 18 : -18)),
                  Math.round(A.cy + (j - 1) * sy + G.R.range(-6, 6)),
                  30 - p,
                ]);
              }
            }
            for (let k = 0; k < 1 + p; k++) {
              const i = G.R.i(0, isl.length - 1);
              if (G.alive().every(q => G.dist(q.x, q.y, isl[i][0], isl[i][1]) > 70)) isl.splice(i, 1);
            }
            G.setAnim(e, 2);
            const H = 5 + p * 0.6;
            act(e, 'erase', { x0: A.x0, y0: A.y0, w: A.w, h: A.h, isl, W: 1.9, H });
            yield 1.9;
            let q0 = 0;
            while (q0 < H - 1.4) {
              const t = G.R.pick(G.alive()) || { x: A.cx, y: A.cy };
              const s = isl.slice().sort((a, b) => G.dist(a[0], a[1], t.x, t.y) - G.dist(b[0], b[1], t.x, t.y))[0];
              G.setAnim(e, 1);
              yield* during(0.45, dt => {
                const w = inside(e, s[0] + (s[0] > A.cx ? -90 : 90), s[1] - 20, 30);
                glide(e, w.x, w.y, 260, dt);
              });
              face(e);
              G.setAnim(e, 3);
              bs(e, {
                shape: 'circle',
                x: s[0],
                y: s[1],
                r: s[2] + 3,
                delay: 0.85,
                dmg: 1,
                style: 'void',
                color: '#8a5aff',
                src: 'an omission',
                sfx: 'heavySlash',
              });
              G.castSfx('page', s[0], s[1]);
              yield 0.95;
              q0 += 1.4;
            }
            yield Math.max(0.3, H - q0 + 0.3);
            G.setAnim(e, 1);
            yield 0.5;
          },
          *split(p) {
            G.setAnim(e, 3);
            G.castSfx('laserCharge', e.x, e.y);
            yield 0.5;
            for (let k = 0; k < 1 + (p > 2); k++) {
              const t = lead(e, 0.5);
              const q = inside(e, t.x, t.y, 44);
              const T = 3.3 - p * 0.15;
              const x0 = Math.round(e.x);
              const y0 = Math.round(e.y);
              act(e, 'blots', {
                x0,
                y0,
                x1: Math.round(q.x),
                y1: Math.round(q.y),
                n: 4 + p,
                R: 92 + p * 6,
                T,
                rot: G.R.pick([-1, 1]),
              });
              e.flags |= 32;
              G.setAnim(e, 8);
              G.castSfx('splash', e.x, e.y);
              yield T - 0.8;
              bs(e, {
                shape: 'circle',
                x: q.x,
                y: q.y,
                r: 40,
                delay: 0.8,
                dmg: 1,
                style: 'void',
                color: '#8a5aff',
                sfx: 'splash',
              });
              yield* during(0.8, (dt, s) => {
                e.x = G.lerp(x0, q.x, Math.min(1, s / 0.7));
                e.y = G.lerp(y0, q.y, Math.min(1, s / 0.7));
              });
              e.x = q.x;
              e.y = q.y;
              e.flags &= ~32;
              G.setAnim(e, 6);
              act(e, 'shock', { x: e.x, y: e.y + 6, max: 140, v: 155, c0: '#8a7cff', c1: '#0a0a1e' });
              yield 0.7;
            }
            G.setAnim(e, 1);
            yield 0.7;
          },
          *stab(p) {
            for (let k = 0; k < 2 + p; k++) {
              yield* ooze(k ? 0.25 : 0.5, 150);
              G.setAnim(e, 3);
              const a = G.ai.aim(e, 0.25);
              bs(e, {
                shape: 'line',
                x: e.x,
                y: e.y,
                ang: a,
                len: 230,
                w: 18,
                delay: 0.7,
                active: 0.16,
                dmg: 1,
                style: 'slash',
                sfx: 'heavySlash',
                src: 'the pen',
              });
              yield 0.73;
              for (let i = 1; i < 5; i++) {
                const x = e.x + Math.cos(a) * i * 46;
                const y = e.y + Math.sin(a) * i * 46;
                if (G.shootable(G.tileAt(x, y))) {
                  for (const s of [-1, 1]) {
                    shoot({ k: 'library_blot', x, y, a: a + s * HALF, s: 20, acc: 45, max: 90, life: 3 });
                  }
                }
              }
              yield 0.28;
            }
            yield 0.8;
          },
        };
        while (true) {
          const p = phase(e);
          if (p !== d.was) {
            d.was = p;
            G.cast('f2end', 0);
            inv(e, true);
            G.setAnim(e, 3);
            G.clearBullets(e.x, e.y, 500);
            G.castSfx('bossRoar', e.x, e.y);
            G.castFx('fungal_spores', e.x, e.y - 14, { n: 40, s: 130, cols: ['#8a7cff', '#0a0a1e', '#f4f0e4'] });
            yield 0.9;
            inv(e, false);
            d.n = 0;
            yield* ATK.erase(p);
          }
          yield* ooze(p === 3 ? 0.5 : 0.8);
          if (d.n-- <= 0) {
            d.n = p === 1 ? 1 : 1;
            yield* law(p);
          }
          yield* ATK[
            bag(e, p === 1 ? ['slide', 'strokes', 'split', 'stab'] : ['slide', 'strokes', 'split', 'stab', 'erase'])
          ](p);
        }
      },
    };
    G.fxTypes.library_note = (x, y) =>
      G.part({
        x,
        y,
        life: 0.95,
        shape: 'fn',
        fn: (c, p) => {
          c.globalAlpha = Math.min(1, p.t * 6);
          G.text(c, '*', Math.round(p.x), Math.round(p.y) - 8, '#ffe9a8', 'c', 2);
        },
      });
    // a quiet vignette + countdown drawn by every machine while silence is demanded
    let hushT = 0;
    let hushMax = 1;
    let hushId = 0;
    G.rpc.f2hush = (id, t) => {
      hushT = t;
      hushMax = t || 1;
      hushId = id;
    };
    const glows = glowList('library', { face: { 3: [44, '#ffb02a', 0, 3, 0.42] }, haz: [34, '#ff9a2a', 0, 0, 0.3] });
    // four standing candles at the carpet corners light the boss room (scenery only)
    const posts = () => {
      const r = G.floor.rooms.find(q => q.type === 'boss');
      if (!r || !r.seen) return [];
      const x = (r.x + r.w / 2) * 16;
      const y = (r.y + r.h / 2) * 16;
      return [
        [-150, -96],
        [150, -96],
        [-150, 92],
        [150, 92],
      ].map(([a, b]) => ({ x: x + a, y: y + b, r: 96 }));
    };
    const BASE_DARK = 0.54;
    const BASE_SIGHT = 108;
    G.themes.library = {
      id: 'library',
      name: 'Sunless Library',
      subtitle: 'Do not read aloud.',
      floor: 2,
      void: '#05060f',
      edge: 'rgba(214,164,96,.55)',
      pitEdge: '#030409',
      dark: BASE_DARK,
      darkCol: '#04061c',
      sight: BASE_SIGHT,
      tiles: {
        floor: 'library_floor',
        wallTop: 'library_top',
        wallFace: 'library_face',
        pit: 'library_pit',
        haz: 'library_wax',
        spec: 'library_ink',
        low: 'library_low',
        crack: 'library_crack',
        door: 'library_door',
      },
      decor: DEC.map((_, i) => 'library_decor' + i),
      decorDensity: 10,
      props: [
        { type: 'library_candle', weight: 3 },
        { type: 'library_books', weight: 4 },
        { type: 'library_desk', weight: 2 },
      ],
      enemies: ['library_flutter', 'library_inkling', 'library_quill', 'library_scholar', 'library_tome'],
      boss: 'library_boss',
      bosses: ['library_boss', 'library_errata'],
      miniboss: 'library_volume',
      hazardStyle: { haz: 0.3, spec: 0.55, pit: 0.3, low: 1 },
      music: { root: 47, scale: 'harmonic', bpm: 94, mood: 'crypt' },
      onTile(p, tile) {
        if (tile === T.HAZ) {
          if (p.iframes <= 0) G.damagePlayer(p, 1, 'a candle');
          return;
        }
        p.slowMul = 0.55;
        p.data.f2ink = G.time;
        if (p.moving && ev(12)) {
          G.fx('fungal_spores', p.x, p.y + 2, { n: 2, s: 24, cols: ['#4a42b8', '#0a0a1e'] });
        }
      },
      drawTile(c, x, y, t) {
        if (t === T.SPEC) {
          tileDraw(c, 'library_ink', mask(x, y, T.SPEC) + 16 * (Math.floor(G.time * 1.6 + (hsh(x, y) % 2)) % 2), x, y);
          return true;
        }
        return false;
      },
      update(dt) {
        stepActs(dt);
        const th = G.themes.library;
        const b = G.enemyList.find(e => e.type === 'library_boss');
        const ink = G.locals().some(p => G.time - p.data.f2ink < 0.15 && G.time >= p.data.f2ink);
        th.dark = G.lerp(th.dark, b && b.anim === 6 ? 0.9 : BASE_DARK, 1 - Math.exp(-2.5 * dt));
        th.sight = G.lerp(th.sight, ink ? 62 : BASE_SIGHT, 1 - Math.exp(-4 * dt));
        if (hushT > 0) {
          hushT -= dt;
          if (!b) hushT = 0;
        }
        if (rule) {
          rule.t += dt;
          if (rule.t > rule.tw + rule.te + 0.3) rule = null;
        }
        if (ev(40) && G.parts.length < 300 && Math.random() < 0.6) {
          G.part({
            x: G.cam.x + (Math.random() - 0.5) * 420,
            y: G.cam.y - 60 + (Math.random() - 0.5) * 180,
            vx: 8 - Math.random() * 16,
            vy: 14,
            life: 3.4,
            shape: 'fn',
            fn: (c, p) =>
              G.draw(c, 'library_leaf', p.t * 4, p.x + Math.sin(p.t * 2.4) * 10, p.y, {
                alpha: Math.min(0.7, p.t * 2, (p.life - p.t) * 1.5),
              }),
          });
        }
      },
      drawUnder(c) {
        rug(c, 'library_carpet', 0.7);
        for (const e of G.enemyList) {
          if (e.type === 'library_errata') G.draw(c, 'library_sheet', 0, e.x, e.y + 14);
        }
        drawActs(c, 0);
        for (const q of posts()) G.draw(c, 'library_candle', G.time * 7 + q.x, q.x, q.y + 12);
      },
      drawOver(c, ox, oy) {
        drawActs(c, 1);
        drawGrabs(c);
        drawRule(c, ox, oy);
        const dim = G.themes.library.dark > 0.75 ? 0.35 : 1;
        for (const g of glows()) {
          G.glow(c, g.x, g.y, g.r, g.col, (g.a + Math.sin(G.time * 11 + (g.h % 7)) * 0.04) * dim);
        }
        for (const o of G.objs) {
          if (o.type === 'library_candle') {
            G.glow(c, o.dx, o.dy - 18, 52, '#ffa53a', (0.34 + Math.sin(G.time * 10 + o.id) * 0.04) * dim);
          }
        }
        for (const q of posts()) {
          G.glow(c, q.x, q.y - 8, 60, '#ffa53a', (0.34 + Math.sin(G.time * 10 + q.x) * 0.04) * dim);
        }
        motes(26, ox, oy, 3, 3, (x, y, i, t) => {
          c.globalAlpha = 0.25 + 0.2 * Math.sin(t + i * 1.7);
          c.fillStyle = '#ffdc9a';
          c.fillRect(x + Math.round(Math.sin(t * 0.5 + i) * 5), y, 1, 1);
        });
        c.globalAlpha = 1;
        if (hushT > 0) {
          const V = G.view;
          const a = Math.min(1, (hushMax - hushT) * 3, hushT * 4);
          const b = G.enemy(hushId);
          c.globalAlpha = 0.5 * a;
          c.fillStyle = '#04061c';
          for (const [x, y, w, h] of [
            [ox, oy, V.w, 12],
            [ox, oy + V.h - 12, V.w, 12],
            [ox, oy, 12, V.h],
            [ox + V.w - 12, oy, 12, V.h],
          ]) {
            c.fillRect(x, y, w, h);
          }
          c.globalAlpha = a;
          if (b) {
            const w = Math.round(Math.sin(G.time * 9));
            G.text(c, 'SHHH!', b.x + w, b.y - 92, '#fff4c0', 'c', 2);
            G.text(c, 'hold your fire', b.x, b.y - 74, '#ffb0a0', 'c');
            c.strokeStyle = '#ffd04a';
            for (let i = 0; i < 3; i++) {
              const R = ((G.time * 40 + i * 30) % 90) + 10;
              c.globalAlpha = a * (1 - R / 100) * 0.8;
              c.beginPath();
              c.arc(b.x, b.y - 24, R, 0, TAU);
              c.stroke();
            }
            c.globalAlpha = a;
            const k = Math.max(0, hushT / hushMax);
            c.fillStyle = DARK;
            c.fillRect(b.x - 27, b.y + 18, 54, 5);
            c.fillStyle = '#ffd04a';
            c.fillRect(b.x - 26, b.y + 19, 52 * k, 3);
          }
          c.globalAlpha = 1;
        }
      },
      lights: () => {
        const L = G.themes.library.dark > 0.75 ? glows() : [...glows(), ...posts()];
        const z = acts.find(a => a.k === 'erase');
        return z ? [...L, ...z.isl.map(([x, y]) => ({ x, y, r: 40 }))] : L;
      },
    };
  }
}

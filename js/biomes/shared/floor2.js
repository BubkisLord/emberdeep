// Shared by the floor 2 biomes (foundry, fungal, library): painting, set pieces and brain helpers.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = (G.kits.floor2 = {});

  const HALF = PI / 2;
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
  kit.acts = [];
  kit.ties = [];
  kit.grabs = [];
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
    kit.acts.push(a);
    if (ACT[a.k].init) ACT[a.k].init(a);
  };
  const dropAct = a => {
    for (const s of a.S) s.t = 1e9;
    if (ACT[a.k].end) ACT[a.k].end(a);
  };
  G.rpc.f2end = id => {
    kit.acts = kit.acts.filter(a => {
      if (id && a.id !== id) return true;
      dropAct(a);
      return false;
    });
    if (!id) {
      kit.ties = [];
      for (const g of kit.grabs) letGo(g);
      kit.grabs = [];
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
    for (const a of kit.acts) {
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
    for (const g of kit.grabs) letGo(g);
    kit.acts = [];
    kit.ties = [];
    kit.grabs = [];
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
    kit.ties.push(t);
  };
  G.rpc.f2untie = (id, how) => {
    const t = kit.ties.find(q => q.id === id);
    if (!t) return;
    kit.ties = kit.ties.filter(q => q !== t);
    if (how) {
      for (const r of [t.a, t.b]) {
        const p = refPos(r);
        if (p) G.fx('pop', p.x, p.y - 6);
      }
    }
  };
  G.rpc.f2snap = id => {
    if (G.isHost() && kit.ties.some(t => t.id === id)) {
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
    for (const t of kit.ties) {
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
    kit.ties = kit.ties.filter(t => !t.dead);
  };
  const drawTies = (c, over, px) => {
    if (over) return;
    for (const t of kit.ties) {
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
    kit.grabs = kit.grabs.filter(g => g.pid !== pid);
    kit.grabs.push({ pid, eid, dur, ox, oy, t: 0, w: 0 });
    G.shake(4);
  };
  G.rpc.f2free = (pid, dmg, ang, src) => {
    const g = kit.grabs.find(q => q.pid === pid);
    if (g) {
      letGo(g);
      kit.grabs = kit.grabs.filter(q => q !== g);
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
    const g = kit.grabs.find(q => q.pid === pid);
    if (g) g.w++;
  };
  G.rpc.f2wrig.guest = (a, pid) => a[0] === pid;
  const stepGrabs = dt => {
    for (const g of kit.grabs) {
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
    kit.grabs = kit.grabs.filter(g => !g.dead);
  };
  const drawGrabs = c => {
    for (const g of kit.grabs) {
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
      p => !(p.iframes > 0) && !(p.dashT > 0) && !kit.grabs.some(g => g.pid === p.id) && G.dist(p.x, p.y, x, y) < r,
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
      const g = kit.grabs.find(q => q.pid === p.id);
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
    for (const a of kit.acts) {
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
    kit.acts = kit.acts.filter(a => !a.dead);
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

  // used by the other files of this group
  Object.assign(kit, {
    HALF,
    NOOUT,
    hsh,
    ball,
    box,
    gearShape,
    during,
    room,
    inside,
    glide,
    face,
    summon,
    bs,
    arena,
    bossOver,
    bag,
    inv,
    D,
    kind,
    glowList,
    pool,
    mask,
    tileDraw,
    motes,
    breakable,
    soft,
    rug,
    ev,
    SRC,
    pat,
    shoot,
    ACT,
    act,
    endAct,
    lst,
    drawActs,
    tellBox,
    tellRing,
    ease,
    tie,
    drawGrabs,
    inReach,
    hold,
    tally,
    stepActs,
    leap,
    lead,
    stagger,
    daze,
    phase,
  });
}

// Sandglass Tomb — boss: sands_ibbet.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const {
    rnd,
    art,
    box,
    inB,
    smooth,
    P,
    near,
    hang,
    glide,
    during,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    bossOf,
    HK,
    GOT,
    haz,
    hzSet,
    hzDel,
    hzGet,
    segD,
    drawHaz,
    HOLD,
    hold,
    ray,
    tell,
  } = kit;
  const I = 'sands_ibbet';

  // ############ SANDS, second boss: Ibbet, Embalmer of Minutes ############

  const S = G.draw;
  const GO = ['#8a5210', '#d08a1a', '#ffc53a', '#ffef9a'];
  const DK = ['#1c1026', '#38203e', '#5a3450', '#84506a'];
  const Q = { src: 'Ibbet' };

  art(
    'sands_photo',
    9,
    10,
    1,
    px => {
      px(0, 0, 9, 10, '#fffae0');
      px(1, 1, 7, 6, '#6e4426');
      px(2, 3, 2, 4, '#cf9c54');
      px(5, 2, 2, 5, '#cf9c54');
    },
    { rim: false },
  );
  // ---- echoes: every machine records everyone's path from Ibbet's arrival and plays it back `lag` seconds late. Host alone fires for them and judges the counter
  let rec = new Map();
  let eT = 0;
  let lags = [];
  G.on('floor', () => {
    rec = new Map();
    lags = [];
  });
  G.rpc.f3_echo = L => {
    lags = L;
    if (!L.length) rec = new Map();
  };
  const echoAt = (pid, t) => {
    const R = rec.get(pid);
    if (!R || !R.length || t < R[0].t) return null;
    let i = Math.round((t - R[0].t) * 15);
    i = G.clamp(i, 0, R.length - 1);
    while (i > 0 && R[i].t > t) i--;
    while (i < R.length - 1 && R[i + 1].t <= t) i++;
    const a = R[i];
    const b = R[Math.min(i + 1, R.length - 1)];
    const k = b.t > a.t ? G.clamp((t - a.t) / (b.t - a.t), 0, 1) : 0;
    if (G.dist(a.x, a.y, b.x, b.y) > 60) return a;
    return { x: G.lerp(a.x, b.x, k), y: G.lerp(a.y, b.y, k), aim: a.aim, mv: a.mv, fire: a.fire, cut: a.cut };
  };
  const mine = p => (G.players.length > 2 ? lags.slice(0, 1) : lags);
  function stepEcho(dt) {
    const e = bossOf(I);
    if (!e) {
      if (lags.length) lags = [];
      if (rec.size) rec = new Map();
      return;
    }
    if (e.anim === 9 || (G.isHost() && !e.data.go)) return;
    eT += dt;
    for (const p of G.players) {
      let R = rec.get(p.id);
      if (!R) rec.set(p.id, (R = []));
      const l = R[R.length - 1];
      if (l && eT - l.t < 0.066) continue;
      let f = p.local ? p.input.fire : false;
      if (!f) {
        for (const b of G.bullets) {
          if (b.team === 'p' && b.pid === p.id && b.t < 0.12) {
            f = true;
            break;
          }
        }
      }
      R.push({ t: eT, x: p.x, y: p.y, aim: p.aim, mv: p.moving, fire: f, cut: p.downed || p.dead });
      while (R.length && eT - R[0].t > 8) R.shift();
    }
    if (e.anim === 7) return;
    const st = e.anim === 6;
    for (const p of G.players) {
      for (const L of mine(p)) {
        const q = echoAt(p.id, eT - L);
        if (!q || q.cut || st) continue;
        for (const w of G.players) {
          if (w.local && !w.downed && !w.dead && w.iframes <= 0 && G.dist(w.x, w.y, q.x, q.y) < 8) {
            G.damagePlayer(w, 1, w === p ? 'your own past' : 'another’s past', G.ang(q.x, q.y, w.x, w.y));
          }
        }
        if (G.isHost()) {
          const k = p.id + ':' + L;
          const c = (e.data.ec = e.data.ec || {});
          if (q.fire && !(c[k] > eT)) {
            c[k] = eT + 0.62;
            G.shoot({ k: 'sands_orb', x: q.x, y: q.y - 4, a: q.aim, s: 104, life: 3, src: 'your own aim' });
          }
          if (e.data.open && !e.data.busy && !(e.data.sc > e.t) && G.dist(q.x, q.y, e.x, e.y) < 21) {
            e.data.sc = e.t + 14;
            G.setBrain(e, spoiled(e));
          }
        }
      }
    }
  }
  const tmp = G.canvas(64, 64);
  const tc = tmp.getContext('2d');
  const sil = G.canvas(64, 64);
  const sx = sil.getContext('2d');
  /** a player's likeness in sand (or sepia) */
  function ghost(c, p, X, Y, aim, mv, col) {
    tc.clearRect(0, 0, 64, 64);
    G.drawPlayerSprite(
      tc,
      {
        ...p,
        x: 32,
        y: 44,
        aim: aim,
        face: cos(aim) >= 0 ? 1 : -1,
        moving: mv,
        at: G.time,
        flash: 0,
        buffs: {},
        stealth: false,
      },
      32,
      44,
      {},
    );
    tc.globalCompositeOperation = 'source-atop';
    tc.fillStyle = col || (G.frame % 24 < 12 ? 'rgba(255,232,170,.74)' : 'rgba(255,244,205,.8)');
    tc.fillRect(0, 0, 64, 64);
    tc.globalCompositeOperation = 'source-over';
    sx.globalCompositeOperation = 'source-over';
    sx.clearRect(0, 0, 64, 64);
    sx.drawImage(tmp, 0, 0);
    sx.globalCompositeOperation = 'source-in';
    sx.fillStyle = '#c01a4a';
    sx.fillRect(0, 0, 64, 64);
    G.pen(c).ell(X, Y + 1, 10, 4, '#e01a4a');
    G.pen(c).ell(X, Y + 1, 8, 3, '#5a1030');
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      c.drawImage(sil, Math.round(X) - 32 + a, Math.round(Y) - 44 + b);
    }
    c.drawImage(tmp, Math.round(X) - 32, Math.round(Y) - 44);
    c.globalAlpha = 1;
  }
  function drawEcho(c) {
    const e = bossOf(I);
    if (!e || !lags.length || e.anim === 9) return;
    for (const p of G.players) {
      for (const L of mine(p)) {
        const t = eT - L;
        const q = echoAt(p.id, t);
        if (!q || q.cut) continue;
        for (let i = 1; i < 9; i++) {
          const n = echoAt(p.id, t + i * 0.13);
          if (n) {
            c.globalAlpha = 0.75 - i * 0.07;
            c.fillStyle = '#1c0818';
            c.fillRect((n.x - 2) | 0, (n.y - 1) | 0, 4, 3);
            c.fillStyle = '#ff7ab0';
            c.fillRect((n.x - 1) | 0, n.y | 0, 2, 1);
          }
        }
        c.globalAlpha = 1;
        ghost(c, p, q.x, q.y, q.aim, q.mv);
        if (G.frame % 4 === 0) {
          G.part({ x: q.x + rnd(-5, 5), y: q.y - rnd(0, 14), vy: 22, life: 0.5, col: '#ecc985' });
        }
      }
    }
  }
  G.enemies[I] = {
    name: 'Ibbet',
    title: 'The Embalmer',
    floor: 3,
    boss: true,
    hp: 900,
    speed: 90,
    r: 12,
    color: '#ecc985',
    heavy: true,
    anchored: true,
    fly: true,
    sh: 8,
    light: 80,
    onHurt: boostHurt,
    init(e) {
      e.anim = 9;
      e.flags |= 16;
    },
    think(e, dt) {
      phase(e, [0.66, 0.33], turnover);
      e.data.ht = (e.data.ht || 0) + dt;
      if (e.data.ht > 0.1) {
        e.data.ht = 0;
        const h = (e.data.h = e.data.h || []);
        h.push([e.x, e.y]);
        if (h.length > 32) h.shift();
      }
    },
    draw(c, e, o) {
      const A = e.anim;
      const t = e.at;
      const F = { flash: o.flash };
      const m = e.face;
      const run = A === 1;
      const set = A === 2 || A === 3 || A === 5;
      const bob = run ? Math.abs(sin(e.t * 13)) * 3 : sin(e.t * 2.4) * 0.8;
      let lean = run ? 0.3 : 0.1;
      let hg = 0;
      let sand = (e.t * 0.55) % 8;
      let y = 0;
      if (A === 5 || A === 7) hg = smooth(Math.min(1, t / 0.55)) * PI;
      if (A === 7) y = -10 * sin(Math.min(1, t / 1.2) * PI);
      if (A === 6) {
        lean = -0.25;
        y = 5;
        sand = 7;
      }
      if (A >= 10 && A <= 12) {
        const k = A === 12 ? smooth(Math.min(1, t / 0.4)) : 1;
        const r = A === 10 ? t * 11 * (e.aux || 1) : A === 11 ? 0 : 0;
        const sq = A === 11 ? (t < 0.12 ? 0.82 : 1 + sin(t * 40) * 0.02) : 1;
        S(c, 'sands_ihg', (e.t * 6) % 8, e.x, e.y - 9 - (A === 12 ? sin(k * PI) * 16 : 0), {
          ...F,
          rot: r + (A === 12 ? k * TAU : 0),
          sx: 2 - sq,
          sy: sq,
        });
        if (k >= 1) S(c, 'sands_ibody', 0, e.x, e.y - 4, { ...F, rot: r, sx: 0.8, sy: 0.8 });
        if (A === 10) {
          G.part({ x: e.x + rnd(-10, 10), y: e.y + 12, vy: rnd(-30, 0), life: 0.5, col: '#ecc985', size: 2 });
        }
        return;
      }
      if (A === 13) {
        lean = 0.5;
        y = Math.abs(sin(t * 7)) * -1;
      }
      if (A === 14) {
        for (let i = 1; i < 4; i++) {
          S(c, 'sands_ibody', i, e.x + m * i * 9, e.y, { alpha: 0.28, flip: m < 0 });
        }
      }
      c.save();
      c.translate(Math.round(e.x), Math.round(e.y + y));
      c.scale(m, 1);
      if (set) S(c, 'sands_itri', 0, 17, -3, F);
      c.save();
      c.rotate(-lean * 0.4 + (run ? sin(e.t * 13) * 0.08 : 0));
      S(c, 'sands_ihg', sand, -11, -20 - bob, { ...F, rot: hg + (A === 6 ? -0.5 : 0) });
      c.restore();
      S(c, 'sands_ibody', run ? e.t * 13 : 0, 0, -bob * 0.3, { ...F, rot: lean });
      px2(c, -4, -9, 8, 2, '#a06a38');
      const fl = A === 3 && t < 0.14;
      if (A === 6) {
        S(c, 'sands_icam', 0, 20, 6, { ...F, rot: 1.2 });
      } else {
        S(c, 'sands_icam', fl ? 1 : 0, set ? 10 : 6, set ? -9 : -4 - bob * 0.4, { ...F, rot: set ? 0 : 0.25 });
      }
      c.restore();
      if (e.aux2 && A !== 6) {
        const k = 0.5 + 0.5 * sin(G.time * 9);
        c.strokeStyle = '#a8ffe4';
        c.globalAlpha = 0.35 + k * 0.45;
        c.beginPath();
        c.arc(Math.round(e.x), Math.round(e.y - 6), 21, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
        for (let i = 0; i < 4; i++) {
          const a = G.time * 1.2 + (i * PI) / 2;
          c.fillStyle = '#ffef9a';
          G.dot(c, (e.x + cos(a) * 21 - 1) | 0, (e.y - 6 + sin(a) * 21 - 1) | 0, 3);
        }
      } // the shutter is open: anything that crosses this is on the plate
      if (fl) G.glow(c, e.x + m * 24, e.y - 9, 60, '#fff6d0', 0.8 * (1 - t / 0.14));
      if (A === 6) {
        dazed(c, e, e.y - 52);
        if (G.frame % 9 === 0) {
          G.part({
            x: e.x + rnd(-16, 16),
            y: e.y - 40,
            vx: rnd(-34, 34),
            vy: rnd(-20, 12),
            life: 1.5,
            shape: 'spr',
            spr: 'sands_photo',
            rot: rnd(-1, 1),
          });
        }
      }
      if (A !== 6 && G.frame % 8 === 0) {
        G.part({ x: e.x - m * 12 + rnd(-4, 4), y: e.y - 8, vy: 24, life: 0.5, col: '#ffe0a0' });
      }
    },
    *brain(e) {
      if (!e.data.go) {
        yield 1.2;
        G.setAnim(e, 2);
        G.castSfx('click', e.x, e.y);
        yield 0.8;
        G.setAnim(e, 3);
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f3_ring', e.x, e.y - 8, { b: 170, c: '#fff6d0', l: 0.5 });
        yield 0.7;
        e.flags &= ~16;
        G.setAnim(e, 0);
        e.data.go = true;
        G.cast('f3_echo', [4.2]);
      }
      while (true) {
        const ph = e.data.ph || 0;
        const L =
          ph === 0
            ? [photo, wrap, roll, portrait]
            : ph === 1
              ? [photo, wrap, roll, rewind, portrait]
              : [photo, wrap, roll, rewind];
        const f = pickAtk(e, L);
        yield* f(e);
        shut(e);
        G.setAnim(e, 0);
        yield* scurry(e, ...perch(e));
        yield ph ? 0.15 : 0.35;
      }
    },
    onDeath(e) {
      G.cast('f3_echo', []);
      bossEnd(e);
    },
  };
  const px2 = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const open = e => {
    e.data.open = true;
    e.aux2 = 1;
    G.castSfx('click', e.x, e.y);
  };
  const shut = e => {
    e.data.open = false;
    e.aux2 = 0;
  };
  /** your own past walked across the exposure */
  function* spoiled(e) {
    shut(e);
    yield* staggered(e, 6, 3.2);
  }
  function* scurry(e, x, y) {
    shut(e);
    const d = G.dist(e.x, e.y, x, y);
    if (d < 10) return;
    G.setAnim(e, 1);
    yield* glide(e, x, y, Math.max(0.3, d / 170), 26);
    e.face = near(e).x > e.x ? 1 : -1;
    G.setAnim(e, 0);
  }
  const perch = e => {
    const b = box(e);
    const p = near(e);
    for (let i = 0; i < 30; i++) {
      const x = G.R.range(b.x0 + 50, b.x1 - 50);
      const y = G.R.range(b.y0 + 56, b.y1 - 40);
      const d = G.dist(x, y, p.x, p.y);
      if (d > 80 && d < 170) return [x, y];
    }
    return [b.cx, b.cy];
  };
  /** the frame finds you, holds, and flashes. It does not hurt. What hurts is the copy: it comes out of the picture a second later, in the pose you were caught in */
  HK.frame = {
    init(h) {
      h.p0 = h.T + h.lk;
    },
    step(h, dt) {
      const p = G.player(h.tp);
      if (h.t < h.T && p) {
        const k = 1 - Math.pow(0.02, dt);
        h.x += (p.x - h.x) * k;
        h.y += (p.y - 4 - h.y) * k;
      }
      if (h.t >= h.p0 && !h.fl) {
        h.fl = 1;
        G.fx('f3_puff', h.x, h.y, { n: 16, c: ['#fff', '#fff6d0'], s: 90 });
        G.sfx('zap', h.x, h.y);
        for (const w of G.locals()) {
          if (
            !w.downed &&
            !w.dead &&
            !(w.dashT > 0) &&
            Math.abs(w.x - h.x) < h.w / 2 &&
            Math.abs(w.y - 4 - h.y) < h.h / 2
          ) {
            G.toHost('f3_snap', h.id, w.id, Math.round(w.x), Math.round(w.y), G.r2(w.aim));
          }
        }
      }
    },
    draw(h, c, L) {
      const W = h.w;
      const H = h.h;
      const X = Math.round(h.x - W / 2);
      const Y = Math.round(h.y - H / 2);
      const lk = h.t >= h.T;
      const f = h.t - h.p0;
      if (!L) {
        c.globalAlpha = lk ? 0.3 : 0.12;
        c.fillStyle = lk ? '#ff2f6a' : '#fff6d0';
        c.fillRect(X, Y, W, H);
        return;
      }
      if (f > 0) {
        c.globalAlpha = Math.max(0, 1 - f * 4);
        c.fillStyle = '#fff';
        c.fillRect(X, Y, W, H);
      }
      c.globalAlpha = 1;
      for (const [o, col] of [
        [1, '#17061c'],
        [0, lk ? '#ff7ab0' : '#fffae0'],
      ]) {
        c.fillStyle = col;
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          const x = a ? X + W - 3 : X;
          const y = b ? Y + H - 3 : Y;
          c.fillRect(x - o, y - o, 3 + o * 2, 3 + o * 2);
          c.fillRect((a ? X + W - 14 : X) - o, y - o, 14 + o * 2, 3 + o * 2);
          c.fillRect(x - o, (b ? Y + H - 12 : Y) - o, 3 + o * 2, 12 + o * 2);
        }
      }
    },
  };
  const SNAP = {};
  G.rpc.f3_snap = (id, pid, x, y, a) => {
    (SNAP[id] = SNAP[id] || []).push([pid, x, y, a]);
  };
  HK.copy = {
    step(h, dt) {
      if (h.lt != null) {
        h.lt = Math.min(1, h.lt + dt / h.T);
        h.x = G.lerp(h.x0, h.x1, h.lt);
        h.y = G.lerp(h.y0, h.y1, h.lt);
      }
    },
    hit(h, p) {
      return h.lt != null && h.lt < 1 && G.dist(h.x, h.y, p.x, p.y) < 10;
    },
    draw(h, c, L) {
      if (L !== 1) return;
      const p = G.player(h.pid);
      if (!p) return;
      if (h.t < h.arm || h.lt == null) {
        const X = Math.round(h.x);
        const Y = Math.round(h.y);
        c.fillStyle = '#17061c';
        c.fillRect(X - 14, Y - 23, 28, 32);
        c.fillStyle = '#fffae0';
        c.fillRect(X - 13, Y - 22, 26, 30);
        c.fillStyle = '#6e4426';
        c.fillRect(X - 11, Y - 20, 22, 22);
        if (h.t > h.arm - 0.35) c.translate(G.frame % 4 < 2 ? 1 : -1, 0);
      }
      ghost(c, p, h.x, h.y, h.a, h.lt != null && h.lt < 1, 'rgba(150,84,40,.72)');
    },
  };
  const copyOf = (e, [pid, x, y, a], n = 3) => {
    const id = haz('copy', { pid, x, y, a, arm: 0.9, life: 7, src: 'a captured moment' });
    const b = box(e);
    G.castSfx('shatter', x, y);
    G.start(
      (function* () {
        yield 0.9;
        for (let i = 0; i < n; i++) {
          const h = hzGet(id);
          if (!h || e.dead) break;
          const p = G.ai.target(h) || near(e);
          const g = G.ang(h.x, h.y, p.x, p.y);
          const D = Math.min(150, ray(b, h.x, h.y, g, 10).d);
          const T1 = Math.max(0.12, D / 330);
          hzSet(id, { a: G.r2(g), lt: null });
          tell(e, h.x, h.y, g, D, 14, 0.55);
          yield 0.55;
          const o = hzGet(id);
          if (!o || e.dead) break;
          const x1 = o.x + cos(g) * D;
          const y1 = o.y + sin(g) * D;
          hzSet(id, { x0: o.x, y0: o.y, x1, y1, T: T1, lt: 0 });
          G.castSfx('dash', o.x, o.y);
          for (let t = 0; t < T1; t += G.DT) {
            yield 0;
            const q = hzGet(id);
            if (q && e.data.open && !e.data.busy && !(e.data.sc > e.t) && G.dist(q.x, q.y, e.x, e.y) < 22) {
              e.data.sc = e.t + 14;
              hzDel(id);
              G.setBrain(e, spoiled(e));
              return;
            }
          }
          yield 0.3;
        }
        const h = hzGet(id);
        if (h) {
          G.castFx('f3_break', h.x, h.y, { c: ['#fffae0', '#6e4426', '#cf9c54'] });
          hzDel(id);
        }
      })(),
    );
  };
  function* photo(e) {
    const ph = e.data.ph || 0;
    for (let i = 0; i < 2 + (ph > 0); i++) {
      yield* scurry(e, ...perch(e));
      open(e);
      G.setAnim(e, 2);
      const A = G.alive();
      const ids = [];
      for (const p of A.slice(0, ph === 2 ? 4 : 2)) {
        ids.push(
          haz('frame', { x: e.x, y: e.y - 8, tp: p.id, T: 1.25 - ph * 0.1, lk: 0.4, w: 66, h: 54, life: 2, dmg: 0 }),
        );
      }
      G.castSfx('click', e.x, e.y);
      yield 1.7 - ph * 0.1;
      G.setAnim(e, 3);
      yield 0.12;
      for (const id of ids) {
        for (const s of SNAP[id] || []) copyOf(e, s);
        delete SNAP[id];
      }
      yield 0.25;
    }
    yield 0.3;
  }
  /** bandages: three quick casts. Caught, you are wrapped; missed, the strip stays stretched across the room for a while, and drags at your feet */
  HK.strip = {
    step(h) {
      const e = G.enemy(h.eid);
      if (h.t < h.arm) {
        h.x0 = e.x;
        h.y0 = e.y - 8;
      }
      h.d = h.len * G.clamp((h.t - h.arm) / h.T, 0, 1);
      h.x = h.x0 + cos(h.a) * h.d;
      h.y = h.y0 + sin(h.a) * h.d;
      if (h.t > h.arm + h.T) {
        for (const p of G.locals()) {
          if (!(p.dashT > 0) && segD(p.x, p.y, h.x0, h.y0, h.x, h.y) < 7) p.slowMul = 0.5;
        }
      }
    },
    hit(h, p) {
      return h.t < h.arm + h.T + 0.05 && segD(p.x, p.y - 4, h.x0, h.y0, h.x, h.y) < 6;
    },
    on(h, p) {
      if (h.got) return;
      h.got = 1;
      G.toHost('f3_got', h.id, p.id);
    },
    draw(h, c, L) {
      const slack = h.t > h.arm + h.T;
      if (h.t < h.arm || (L === 1) === slack) return;
      const n = Math.max(2, (h.d / 9) | 0);
      const f = Math.min(1, (h.life - h.t) * 2);
      c.globalAlpha = f;
      for (const [w, col] of [
        [7, '#17061c'],
        [5, '#e4d6b0'],
        [1, '#b8a684'],
      ]) {
        c.beginPath();
        for (let i = 0; i <= n; i++) {
          const q = i / n;
          const o = sin(q * 20 + h.t * (slack ? 1.5 : 30)) * (slack ? 3 : 1.5);
          const X = G.lerp(h.x0, h.x, q) - sin(h.a) * o;
          const Y = G.lerp(h.y0, h.y, q) + cos(h.a) * o;
          if (i) {
            c.lineTo(X, Y);
          } else {
            c.moveTo(X, Y);
          }
        }
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
      if (!slack) {
        c.fillStyle = '#ff7ab0';
        G.dot(c, h.x - 3, h.y - 3, 6);
      }
    },
  };
  function* wrap(e) {
    const ph = e.data.ph || 0;
    yield* scurry(e, ...perch(e));
    open(e);
    for (let i = 0; i < 3 + ph; i++) {
      G.setAnim(e, 4);
      const a = G.ai.aim(e, i % 2 ? 0.5 : 0.15);
      const len = Math.min(210, ray(box(e), e.x, e.y, a, 6).d);
      e.face = cos(a) > 0 ? 1 : -1;
      tell(e, e.x, e.y - 8, a, len, 13, 0.62);
      const id = haz('strip', { eid: e.id, a, len, arm: 0.62, T: len / 520, life: 4.2, src: 'a bandage' });
      GOT[id] = 0;
      yield 0.62;
      G.castSfx('slash', e.x, e.y);
      let v = 0;
      yield* during(len / 520 + 0.1, () => {
        v = GOT[id] || v;
        if (v) return 'stop';
      });
      const p = v && G.player(v);
      if (p && !p.downed) {
        hzDel(id);
        hold(p, e, 'wrap', 1.25, 2);
        let tm = 0;
        while (tm < 1.3 && HOLD[p.id]) tm += (yield 0) || G.DT;
        yield 0.3;
        break;
      }
      if (i < 2 + ph) {
        const q = G.ai.aim(e) + G.R.pick([-1.4, 1.4]);
        G.setAnim(e, 1);
        yield* glide(e, e.x + cos(q) * 58, e.y + sin(q) * 46, 0.34, 30);
        open(e);
      }
    }
    shut(e);
    G.setAnim(e, 13);
    yield 0.5;
  }
  /** climbs into the glass and rolls. Off every wall it takes aim again; the line on the floor is where it goes next. Afterwards it cannot stand up */
  function* roll(e) {
    const ph = e.data.ph || 0;
    const b = box(e);
    shut(e);
    G.setAnim(e, 12);
    G.castSfx('gear', e.x, e.y);
    yield 0.45;
    const bd = haz('body', { eid: e.id, r: 15, arm: 0.5, life: 14, dmg: 1, src: 'a runaway hourglass' });
    for (let i = 0; i < 5 + ph; i++) {
      const a = G.ai.aim(e, 0.4) + (i % 3 === 2 ? G.R.pick([-0.35, 0.35]) : 0);
      const R = ray(b, e.x, e.y, a, 20);
      const D = Math.max(50, R.d);
      const v = 235 + i * 14 + ph * 15;
      e.aux = cos(a) > 0 ? 1 : -1;
      tell(e, e.x, e.y, a, D, 26, i ? 0.42 : 0.6);
      yield i ? 0.42 : 0.6;
      G.setAnim(e, 10);
      G.castSfx('dash', e.x, e.y);
      const x0 = e.x;
      const y0 = e.y;
      const T1 = D / v;
      yield* during(T1, (d, t) => {
        const k = Math.min(1, t / T1);
        e.x = G.clamp(x0 + cos(a) * D * k, b.x0 + 18, b.x1 - 18);
        e.y = G.clamp(y0 + sin(a) * D * k, b.y0 + 24, b.y1 - 16);
      });
      G.setAnim(e, 11);
      G.shake(4);
      G.castSfx('stomp', e.x, e.y);
      G.castFx('f3_puff', e.x, e.y, { n: 18, c: ['#ecc985', '#cf9c54'], s: 80 });
      P(e, 'fan', { k: 'sands_orb', n: 5, arc: 1.8, a: G.ai.aim(e), s: 82 });
    }
    hzDel(bd);
    G.setAnim(e, 6);
    e.aux = 0;
    yield 1.5;
  }
  /** three seconds back, please. A dotted line shows the way it came; it goes home along it, and so does everything it fired */
  HK.path = {
    init(h) {
      h.n = h.L.length / 2;
    },
    draw(h, c, L) {
      if (L) return;
      const k = Math.min(1, h.t / 0.7);
      for (let i = 0; i < h.n * k; i++) {
        c.fillStyle = '#17061c';
        G.dot(c, (h.L[i * 2] - 2) | 0, (h.L[i * 2 + 1] + 5) | 0, 5);
        c.fillStyle = ((i - G.frame / 4) | 0) % 5 === 0 ? '#fff' : '#ff7ab0';
        G.dot(c, (h.L[i * 2] - 1) | 0, (h.L[i * 2 + 1] + 6) | 0, 3);
      }
      const X = h.L[h.n * 2 - 2];
      const Y = h.L[h.n * 2 - 1];
      c.globalAlpha = 0.4 + 0.2 * sin(G.time * 12);
      S(c, 'sands_ihg', 7 - ((h.t * 5) % 8), X - 11, Y - 20);
      S(c, 'sands_ibody', 0, X, Y);
    },
  };
  function* rewind(e) {
    const H = (e.data.h || []).slice(-30).reverse();
    if (H.length < 20) return yield* photo(e);
    shut(e);
    G.setAnim(e, 5);
    G.castSfx('reset', e.x, e.y);
    const L = [];
    H.forEach(q => L.push(Math.round(q[0]), Math.round(q[1])));
    let len = 0;
    for (let i = 1; i < H.length; i++) len += G.dist(H[i][0], H[i][1], H[i - 1][0], H[i - 1][1]);
    if (len < 60) return yield* roll(e);
    haz('path', { L, life: 1.75 });
    if (G.bullets.some(b => b.team === 'e')) G.cast('f3_halt', 0.8, PI);
    yield 0.8;
    const bd = haz('body', { eid: e.id, r: 13, life: 1.1, dmg: 1, src: 'its own shadow' });
    G.setAnim(e, 14);
    G.castSfx('dash', e.x, e.y);
    yield* during(0.85, (d, t) => {
      const k = Math.min(H.length - 1, (t / 0.85) * (H.length - 1));
      const i = Math.floor(k);
      const q = H[i];
      const r = H[Math.min(H.length - 1, i + 1)];
      const x = G.lerp(q[0], r[0], k - i);
      const y = G.lerp(q[1], r[1], k - i);
      if (Math.abs(x - e.x) > 0.3) e.face = x > e.x ? -1 : 1;
      e.x = x;
      e.y = y;
    });
    hzDel(bd);
    const g = G.ai.aim(e) + G.R.pick([-0.8, 0.8]);
    haz('wave', { x: e.x, y: e.y, v: 125, max: 190, g, gw: 0.4, c: '#ecc985', c2: '#6e4426', src: 'its own shadow' });
    G.setAnim(e, 13);
    e.data.h = [];
    yield 0.6;
  }
  /** a school group, three rows, arranged with care. There is always a space where two of them ought to be */
  function* portrait(e) {
    const ph = e.data.ph || 0;
    for (let r = 0; r < 2 + (ph > 1); r++) {
      yield* scurry(e, ...perch(e));
      open(e);
      G.setAnim(e, 2);
      const a = G.ai.aim(e);
      const n = 13;
      const L = [];
      let g = G.R.i(3, n - 5);
      for (let q = 0; q < 3 + (ph > 0); q++) {
        for (let i = 0; i < n; i++) {
          if (i >= g && i <= g + 2) continue;
          const o = (i - (n - 1) / 2) * 15;
          const D = 20 + q * 15;
          const x = e.x + cos(a) * D - sin(a) * o;
          const y = e.y - 6 + sin(a) * D + cos(a) * o;
          if (G.shootable(G.tileAt(x, y)) && inB(box(e), x, y, 2)) L.push(x, y, a, 1 + (3 - q) * 0.42);
        }
        g = G.clamp(g + G.R.pick([-2, -1, 1, 2]), 1, n - 4);
      }
      hang(L, { k: 'sands_held', s: 92, life: 5, sfx: 'chime', ...Q });
      yield 1.3;
      G.setAnim(e, 3);
      G.castSfx('click', e.x, e.y);
      yield 1.2;
      P(e, 'ring', { y: e.y - 8, k: 'sands_viol', n: 14, a: G.R.range(0, 1), s: 62 });
      yield 0.6;
    }
  }
  function* turnover(e, ph) {
    shut(e);
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    e.flags |= 16;
    const b = box(e);
    yield* scurry(e, b.cx, b.cy);
    G.setAnim(e, 7);
    G.castSfx('reset', e.x, e.y);
    G.castFx('f3_ring', e.x, e.y, { b: 190, c: '#ecc985', l: 0.8 });
    G.cast('f3_echo', ph === 1 ? [3.2] : [2.8, 5.4]);
    yield 1.3;
    e.flags &= ~16;
    G.setAnim(e, 0);
    e.data.busy = false;
  }
  G.f3.atk.ibbet = { photo, wrap, roll, rewind, portrait, spoiled };
  G.f3.echo = { at: (p, l) => echoAt(p, eT - l), lags: () => lags };
  const th = G.themes.sands;
  const up = th.update;
  const ov = th.drawOver;
  const un = th.drawUnder;
  th.bosses = ['sands_sphinx', I];
  th.update = dt => {
    up(dt);
    stepEcho(dt);
  };
  th.drawOver = (c, ox, oy) => {
    drawEcho(c);
    ov(c, ox, oy);
  };
  th.drawUnder = c => {
    if (un) un(c);
    drawHaz(c, 0);
  };
}

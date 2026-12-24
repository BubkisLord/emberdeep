// Frostbound Vault — boss: frost_sisters.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const {
    rnd,
    pg,
    art,
    box,
    inB,
    P,
    near,
    hang,
    glide,
    during,
    arena,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    wipe,
    seat,
    HK,
    GOT,
    TAP,
    haz,
    hzSet,
    hzDel,
    hzGet,
    segD,
    ray,
    tell,
    leanOf,
    speedOf,
  } = kit;
  const shared = G.kits.frost;
  const { E } = shared;

  // ---------- BOSS: Rime & Aurora, the Sisters Unthawed. frost_sisters (Rime) owns the fight; frost_aurora is a linked puppet that forwards damage.

  const HA = ['#c8ffb0', '#5affa8', '#3affa0', '#2fd8b0', '#2fa8d0', '#5a78f0', '#8a5af0', '#b04af0', '#d04ad8'];
  const HR = ['#fff', '#e2f8ff', '#c4e8ff', '#9fd0f6', '#7fb0ec'];
  function hair(c, e, x, y, pal, n) {
    const m = -e.face;
    for (const pass of [0, 1]) {
      for (let s = 0; s < 2; s++) {
        for (let i = 0; i < n; i++) {
          const k = i / n;
          const w = Math.max(1, Math.round((1 - k) * 5)) + (pass ? 0 : 2);
          const X = x + m * (4 + i * 1.7) + s * 2;
          const Y = y + i * (0.55 + s * 0.5) + sin(e.t * 3.4 - i * 0.42 + s * 1.7) * (1 + i * 0.28);
          c.fillStyle = pass ? pal[Math.min(pal.length - 1, (k * pal.length) | 0)] : '#0b0910';
          c.fillRect(Math.round(X - w / 2), Math.round(Y - w / 2), w, w);
        }
      }
    }
  }
  function drawSis(c, e, o, spr, pal, n) {
    const v = !!(e.flags & 32);
    const y = e.y - 4 + sin(e.t * 2.3 + e.id) * 2;
    const f = e.anim === 1 ? 2 : e.anim === 2 ? 4 : 0;
    const sp = e.anim === 2 ? (Math.floor(e.at * 9) % 2 ? -1 : 1) : 1;
    c.globalAlpha = v ? 0.5 : 1;
    if (e.anim === 5) {
      const k = Math.min(1, e.at / 1.6);
      c.globalAlpha = k * 0.9;
      G.draw(c, 'frost_coffin', 0, e.x, e.y + 4, { sx: 1.7, sy: 1.7 * k });
      c.globalAlpha = Math.max(0, k - 0.4);
    }
    if (e.anim !== 5) hair(c, e, e.x, y - 26, pal, n);
    const ln = leanOf(e);
    const sv = speedOf(e);
    const dz = e.anim === 6;
    G.draw(c, spr, dz ? 0 : f + (((e.t * 5) | 0) % 2), e.x, y + (dz ? 5 : 0), {
      ...o,
      flip: e.face * sp < 0,
      rot: dz ? sin(e.at * 3) * 0.16 : ln,
      sy: dz ? 0.9 : 1,
    });
    if (dz) dazed(c, e, y - 42);
    if (sv > 110 && G.frame % 2) {
      G.part({
        x: e.x - Math.sign(ln || 1) * 6,
        y: e.y + 8,
        vx: -ln * 160 + rnd(-10, 10),
        vy: rnd(-34, -8),
        grav: 90,
        life: 0.4,
        col: '#fff',
      });
    }
    c.globalAlpha = 1;
    if (v) {
      c.strokeStyle = '#dff6ff';
      c.globalAlpha = 0.45;
      c.beginPath();
      c.ellipse(e.x, y - 10, 21, 29, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 0.8;
      for (let i = 0; i < 3; i++) {
        const a = e.t * 1.6 + i * 2.1;
        c.fillStyle = '#fff';
        G.dot(c, (e.x + cos(a) * 21) | 0, (y - 10 + sin(a) * 29) | 0, 2);
      }
      c.globalAlpha = 1;
    }
    if (G.frame % 5 === 0) {
      G.part({
        x: e.x + rnd(-12, 12),
        y: e.y + 4,
        vy: rnd(-4, 10),
        life: 0.7,
        col: pal[(Math.random() * pal.length) | 0],
      });
    }
  }
  E.frost_aurora = {
    name: 'The Second Widow',
    floor: 3,
    hp: 9999,
    r: 13,
    touch: 1,
    color: '#5affa8',
    fly: true,
    anchored: true,
    heavy: true,
    drawHidden: true,
    light: 80,
    sh: 6,
    immune: ['burn', 'poison', 'slow', 'stun'],
    draw(c, e, o) {
      drawSis(c, e, o, 'frost_auro', HA, 17);
    },
    onHurt(e, dmg, pid) {
      const m = e.data.main;
      if (m && !m.dead && !(m.flags & 16)) {
        m.hp -= boostHurt(m, dmg);
        m.lastPid = pid;
        if (m.hp <= 0) G.killEnemy(m, pid);
      }
      return 0;
    },
  };
  const both = e => [e, e.data.sis || e];
  const front = e => (e.data.fr ? e.data.sis : e);
  const back = e => (e.data.fr ? e : e.data.sis);
  const veil = (e, f) => {
    e.data.fr = f;
    const [a, b] = both(e);
    const duo = e.data.ph === 2;
    a.flags = f && !duo ? a.flags | 32 : a.flags & ~32;
    b.flags = !f && !duo ? b.flags | 32 : b.flags & ~32;
  };
  function* glide2(e, ax, ay, bx, by, d) {
    const [a, s] = both(e);
    const g = glide(a, ax, ay, d);
    const h = glide(s, bx, by, d);
    let r = 0;
    g.next();
    h.next();
    while (true) {
      const dt = (yield 0) || G.DT;
      const p = g.next(dt).done;
      const q = h.next(dt).done;
      if (p && q) break;
      if (r++ > 600) break;
    }
  }
  /** always skating: the pair trace a figure eight across the room, half a lap apart */
  const eight = (b, t) => {
    const c = cos(t);
    const q = sin(t);
    const d = 1 + q * q;
    return [b.cx + (c / d) * (b.w / 2 - 34), b.cy + 10 + ((q * c) / d) * (b.h / 2 - 32) * 2.7];
  };
  function* lap(e, dur, v, fn) {
    const [a, s] = both(e);
    const b = box(e);
    let t = 0;
    let bd = 1e9;
    for (let i = 0; i < 48; i++) {
      const q = (i / 48) * TAU;
      const [x, y] = eight(b, q);
      const d = G.dist(x, y, a.x, a.y) + G.dist(...eight(b, q + PI), s.x, s.y);
      if (d < bd) {
        bd = d;
        t = q;
      }
    }
    if (bd > 50) yield* glide2(e, ...eight(b, t), ...eight(b, t + PI), Math.min(0.9, 0.25 + bd / 700));
    yield* during(dur, (dt, T0) => {
      const [x0, y0] = eight(b, t);
      const [x1, y1] = eight(b, t + 0.02);
      const w = (0.02 / Math.max(0.2, G.dist(x0, y0, x1, y1))) * v * dt;
      t += w;
      for (const [q, o] of [
        [a, 0],
        [s, PI],
      ]) {
        const [x, y] = eight(b, t + o);
        if (Math.abs(x - q.x) > 0.3) q.face = x > q.x ? 1 : -1;
        q.x = x;
        q.y = y;
      }
      if (fn) fn(dt, T0);
    });
  }
  /** razor eights: every edge they cut stays sharp for a while. Phase 3: the ribbon is stretched between them */
  function* razors(e) {
    const ph = e.data.ph || 0;
    const [a, s] = both(e);
    const D = ph === 2 ? 5.4 : 4.6;
    yield* lap(e, 0.35, 150);
    G.castSfx('dash', a.x, a.y);
    haz('trail', { eid: a.id, dur: D, life: D + 3, c: '#ff4f9a', src: 'a razor edge' });
    haz('trail', { eid: s.id, dur: D, life: D + 3, c: '#3affa0', src: 'a razor edge' });
    let r = 0;
    if (ph === 2) {
      r = haz('ribbon', { a: a.id, b: s.id, eid: a.id, arm: 1, life: D, src: 'the aurora, pulled tight' });
    }
    let n = 0;
    yield* lap(e, D, 185 + ph * 25, (dt, t) => {
      if (t > 0.8 + n * 1.3) {
        n++;
        const f = front(e);
        P(f, 'fan', { y: f.y + 4, k: 'frost_shard', n: 3, arc: 0.5, a: G.ai.aim(f), s: 104, sfx: 'ice' });
      }
    });
    if (r) hzDel(r);
  }
  HK.ribbon = {
    hit(h, p) {
      const a = G.enemy(h.a);
      const b = G.enemy(h.b);
      return a && b && segD(p.x, p.y - 4, a.x, a.y - 12, b.x, b.y - 12) < 5;
    },
    draw(h, c, L) {
      if (!L) return;
      const a = G.enemy(h.a);
      const b = G.enemy(h.b);
      if (!a || !b) return;
      const on = h.t >= h.arm;
      const k = on ? 1.5 : 9 * (1 - h.t / h.arm) + 2;
      const n = 22;
      for (const [col, w, o] of on
        ? [
            ['#17061c', 9, 0],
            ['#8a5af0', 7, 0],
            ['#2fd8b0', 4, -1],
            ['#c8ffb0', 2, 0],
            ['#fff', 1, 0],
          ]
        : [
            ['#8a5af0', 3, 3],
            ['#3affa0', 2, 0],
          ]) {
        c.beginPath();
        for (let i = 0; i <= n; i++) {
          const q = i / n;
          const x = G.lerp(a.x, b.x, q);
          const y = G.lerp(a.y, b.y, q) - 12 + sin(q * 14 - h.t * 12) * k * sin(q * PI) + o;
          if (i) {
            c.lineTo(x, y);
          } else {
            c.moveTo(x, y);
          }
        }
        c.globalAlpha = on ? 1 : 0.5;
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
      if (on && G.frame % 2) {
        const q = Math.random();
        G.part({
          x: G.lerp(a.x, b.x, q),
          y: G.lerp(a.y, b.y, q) - 10,
          vy: 20,
          life: 0.5,
          col: q < 0.5 ? '#5affa8' : '#b06aff',
        });
      }
    },
  };
  /** the clothesline: a ribbon from wall to wall, swept up and down the room; then one end is planted and the other swings it round */
  function* clothesline(e) {
    const [a, s] = both(e);
    const b = box(e);
    const ph = e.data.ph || 0;
    const T1 = b.h / (165 + ph * 20);
    const up = near(e).y < b.cy;
    const ya = up ? b.y1 - 24 : b.y0 + 34;
    const yb = up ? b.y0 + 34 : b.y1 - 24;
    yield* glide2(e, b.x0 + 18, ya, b.x1 - 18, ya, 0.8);
    a.face = 1;
    s.face = -1;
    G.setAnim(a, 1);
    G.setAnim(s, 1);
    G.castSfx('ribbon', b.cx, ya);
    const r = haz('ribbon', { a: a.id, b: s.id, eid: a.id, arm: 0.85, life: 20, src: 'the aurora, pulled tight' });
    yield 0.85;
    for (let i = 0; i < 2 + (ph > 1); i++) {
      const y = i % 2 ? ya : yb;
      const k = G.R.pick([-1, 0, 1]) * 26;
      G.castSfx('dash', b.cx, y);
      yield* glide2(e, b.x0 + 18, y + k * 0.5, b.x1 - 18, y - k * 0.5, T1);
      G.shake(2);
      yield 0.5;
    }
    const f = front(e);
    const o = back(e);
    const R = Math.min(b.h / 2 - 26, 128);
    const q0 = G.ang(b.cx, b.cy, o.x, o.y);
    yield* f === a
      ? glide2(e, b.cx, b.cy + 6, b.cx + cos(q0) * R, b.cy + 6 + sin(q0) * R, 0.7)
      : glide2(e, b.cx + cos(q0) * R, b.cy + 6 + sin(q0) * R, b.cx, b.cy + 6, 0.7);
    G.setAnim(f, 2);
    const dir = G.R.pick([-1, 1]);
    const W = 1.55 + ph * 0.2;
    yield* during((TAU * 1.25) / W, (dt, t) => {
      const q = q0 + dir * W * t * Math.min(1, t * 1.5);
      {
        const p = near(e);
        const g = G.ang(f.x, f.y, p.x, p.y);
        f.x = G.clamp(f.x + cos(g) * 26 * dt, b.cx - 50, b.cx + 50);
        f.y = G.clamp(f.y + sin(g) * 20 * dt, b.cy - 16, b.cy + 22);
      }
      o.x = f.x + cos(q) * R;
      o.y = f.y + sin(q) * R;
      o.face = -sin(q) * dir > 0 ? 1 : -1;
    });
    hzDel(r);
    G.castFx('f3_ring', f.x, f.y, { b: 40, c: '#5affa8' });
    G.setAnim(a, 0);
    G.setAnim(s, 0);
  }
  /** the rally. Orb passes sister to sister, through wherever you are standing, faster each time. Hit it (3 shots, a swing, or a dash at the last moment) and it goes back; from the third stroke on, she cannot return it */
  HK.orb = {
    step(h) {
      const k = Math.min(1, (h.lt = (h.lt || 0) + G.DT));
      const q = Math.min(1, h.lt / h.T);
      h.x = G.lerp(h.x0, h.x1, q);
      h.y = G.lerp(h.y0, h.y1, q);
      if (h.cool > 0) {
        h.cool -= G.DT;
        return;
      }
      if (h.mine) return;
      for (const b of G.bullets) {
        if (b.mine && b.life > 0 && G.dist(b.x, b.y, h.x, h.y) < h.r + b.r + 4) {
          b.life = 0;
          h.hits = (h.hits || 0) + 1;
          G.fx('spark', b.x, b.y, { color: '#ff8ab8' });
          G.toHost('f3_tap', h.id, 1);
        }
      }
      for (const s of G.strikes) {
        if (
          s.team === 'p' &&
          s.mine &&
          s.t >= s.delay &&
          !(s.f3o === h.id + ':' + h.n) &&
          G.inStrike(s, h.x, h.y, h.r)
        ) {
          s.f3o = h.id + ':' + h.n;
          G.toHost('f3_tap', h.id, 3);
        }
      }
      for (const p of G.locals()) {
        if (p.dashT > 0 && h.dn !== h.n && G.dist(p.x, p.y, h.x, h.y) < h.r + 15) {
          h.dn = h.n;
          G.toHost('f3_tap', h.id, 3);
          G.castFx('perfect', p.x, p.y);
          p.dashCdT *= 0.5;
        }
      }
    },
    hit(h, p) {
      return !h.mine && p.dashT <= 0 && G.dist(p.x, p.y - 3, h.x, h.y) < h.r + p.hitR - 1;
    },
    on(h, p) {
      G.damagePlayer(p, G.dmgOf(h.dmg), 'a returned snow-orb', G.ang(h.x0, h.y0, h.x1, h.y1));
      G.toHost('f3_got', h.id, p.id);
    },
    draw(h, c, L) {
      if (!L) {
        G.pen(c).ell(h.x, h.y + 10, h.r, h.r * 0.4, 'rgba(10,10,40,.45)');
        if (!h.mine) {
          c.globalAlpha = 0.35;
          c.setLineDash([3, 4]);
          c.strokeStyle = '#ff8ab8';
          c.beginPath();
          c.moveTo(h.x, h.y);
          c.lineTo(h.x1, h.y1);
          c.stroke();
        }
        return;
      }
      G.draw(c, 'bk_frost_ball', 0, h.x, h.y, { rot: h.t * 9, sx: h.r / 7.5 });
      if (h.mine) G.glow(c, h.x, h.y, 24, '#9ff4ff', 0.6);
      G.part({ x: h.x + rnd(-4, 4), y: h.y + rnd(-4, 4), life: 0.3, col: h.mine ? '#9ff4ff' : '#ffc0e0', size: 2 });
    },
  };
  function* rally(e) {
    const S2 = both(e);
    const b = box(e);
    const cl = (x, y) => [G.clamp(x, b.x0 + 24, b.x1 - 24), G.clamp(y, b.y0 + 34, b.y1 - 24)];
    let from = 0;
    let t = near(e);
    const q0 = G.ang(t.x, t.y, S2[0].x, S2[0].y);
    {
      const A = cl(t.x + cos(q0) * 130, t.y + sin(q0) * 110);
      const Z = cl(t.x - cos(q0) * 130, t.y - sin(q0) * 110);
      yield* glide2(e, ...A, ...Z, 0.75);
    }
    G.setAnim(S2[0], 1);
    G.castSfx('summon', S2[0].x, S2[0].y);
    S2[0].face = S2[1].x > S2[0].x ? 1 : -1;
    const id = haz('orb', {
      eid: e.id,
      x: S2[0].x,
      y: S2[0].y - 26,
      x0: S2[0].x,
      y0: S2[0].y - 26,
      x1: S2[0].x,
      y1: S2[0].y - 26,
      T: 1,
      r: 9,
      n: 0,
      life: 40,
      dmg: 1,
      arm: 0.7,
    });
    GOT[id] = 0;
    yield 0.7;
    let str = 0;
    for (let n = 0; n < 9; n++) {
      const A = S2[from];
      const Z = S2[1 - from];
      const h = hzGet(id);
      if (!h) break;
      t = near(e);
      const a = G.ang(h.x, h.y, t.x, t.y - 3);
      const r = ray(b, h.x, h.y, a, 26);
      const D = Math.max(70, Math.min(r.d, G.dist(h.x, h.y, t.x, t.y) + 120));
      const [x1, y1] = [h.x + cos(a) * D, h.y + sin(a) * D];
      const v = 128 * Math.pow(1.17, n);
      const T1 = G.dist(h.x, h.y, x1, y1) / v;
      TAP[id] = 0;
      G.setAnim(A, 2);
      hzSet(id, { x0: h.x, y0: h.y, x1, y1, T: T1, lt: 0, n: n + 1, mine: 0, hits: 0, cool: 0.1 });
      G.castSfx('heavySlash', h.x, h.y);
      const g = glide(Z, x1 + cos(a) * 10, y1 + 6 + sin(a) * 8, Math.max(0.25, T1 * 0.92));
      let k = 0;
      let bat = 0;
      g.next();
      while (k < T1) {
        const d = (yield 0) || G.DT;
        k += d;
        g.next(d);
        if (GOT[id]) break;
        if ((TAP[id] || 0) >= 3) {
          bat = 1;
          break;
        }
      }
      G.setAnim(A, 0);
      if (GOT[id]) break;
      if (bat) {
        str++;
        const o = hzGet(id);
        const Y = G.dist(o.x, o.y, Z.x, Z.y) < G.dist(o.x, o.y, A.x, A.y) ? Z : A;
        const d = G.dist(o.x, o.y, Y.x, Y.y - 10);
        const T2 = Math.max(0.12, d / 300);
        G.castSfx('clink', o.x, o.y);
        G.castFx('f3_ring', o.x, o.y, { b: 30, c: '#9ff4ff' });
        hzSet(id, { x0: o.x, y0: o.y, x1: Y.x, y1: Y.y - 10, T: T2, lt: 0, n: n + 1.5, mine: 1 });
        yield T2;
        if (n + str >= 3) {
          hzDel(id);
          G.castFx('f3_break', Y.x, Y.y - 10, { c: ['#fff', '#ffc0e0', '#bfeaff'] });
          G.setBrain(e, sisStag(e));
          yield 1;
          return;
        }
        from = Y === S2[0] ? 0 : 1;
        G.setAnim(Y, 2);
      } else {
        from = 1 - from;
      }
    }
    const h = hzGet(id);
    if (h) {
      hzDel(id);
      G.pat('ring', { k: 'frost_shard', x: h.x, y: h.y, n: 10, a: 0, s: 84, sfx: 'shatter', src: 'a burst snow-orb' });
    }
    G.setAnim(S2[0], 0);
    G.setAnim(S2[1], 0);
  }
  function* sisStag(e) {
    const s = e.data.sis;
    const fr = e.data.fr;
    s.flags &= ~48;
    G.setAnim(s, 6);
    yield* staggered(e, 6, 3.1, function* () {
      G.setAnim(s, 0);
      veil(e, fr);
    });
  }
  /** one plants a mirror of ice and keeps tilting it; the other's beam always finds you by way of it. Break the mirror (6 hits) and the trick is over */
  art('frost_mirr', 11, 44, 2, (px, f, x) => {
    pg(
      x,
      [
        [5, 0],
        [10, 7],
        [9, 37],
        [5, 44],
        [1, 37],
        [0, 7],
      ],
      ['#4b62b4', '#8fd8f0', '#e2f8ff', '#fff'],
    );
    px(4, 6, 1, 28, '#fff');
    px(7, 12, 1, 18, '#a8e8ff');
    if (f) {
      px.line(5, 8, 2, 18, '#2f3a86');
      px.line(2, 18, 8, 26, '#2f3a86');
      px.line(8, 26, 4, 36, '#2f3a86');
    }
  });
  G.objTypes.frost_mirror = {
    r: 13,
    blockShot: true,
    light: 60,
    onShot(o) {
      o.h = (o.h || 0) + 1;
      G.castFx('spark', o.x, o.y, { color: '#bfeaff' });
      if (o.h === 3) G.setObj(o, { ck: 1 });
      if (o.h >= 6 && !o.gone) {
        o.gone = 1;
        G.castFx('f3_break', o.x, o.y, { c: ['#fff', '#bfeaff', '#7596d8'] });
        G.castSfx('shatter', o.x, o.y);
        G.delObj(o);
      }
    },
    tick(o, dt) {
      o.a = G.turn(o.a == null ? o.s.a : o.a, o.s.a, 7 * dt);
    },
    draw(c, o) {
      G.pen(c).ell(o.dx, o.dy + 16, 15, 5, 'rgba(10,10,40,.4)');
      G.draw(c, 'frost_mirr', o.s.ck ? 1 : 0, o.dx, o.dy, { rot: o.a || 0 });
      G.glow(c, o.dx, o.dy, 24, '#8fd8f0', 0.25);
    },
  };
  function* mirror(e) {
    const f = front(e);
    const k = back(e);
    const b = box(e);
    const ph = e.data.ph || 0;
    const S1 = f.x < b.cx ? 1 : -1;
    const m = seat(b, b.cx + S1 * b.w * 0.3, b.cy + G.R.range(-40, 40), 8);
    yield* f === e
      ? glide2(e, b.cx - S1 * b.w * 0.34, b.cy, m.x + S1 * 24, m.y, 0.8)
      : glide2(e, m.x + S1 * 24, m.y, b.cx - S1 * b.w * 0.34, b.cy, 0.8);
    G.setAnim(k, 1);
    const o = G.addObj('frost_mirror', m.x, m.y, { a: 0 }, e.room && e.room.w ? e.room : null);
    G.castSfx('ice', m.x, m.y);
    yield 0.3;
    let ang = PI / 2;
    for (let i = 0; i < 4 + ph; i++) {
      if (!G.obj(o.id)) break;
      ang += G.R.pick([-1, 1]) * G.R.range(0.5, 1.1);
      const t = near(e);
      const X = m.x - S1 * b.w * 0.56;
      const Y = b.cy + sin(ang) * b.h * 0.36;
      f.face = S1;
      yield* during(0.5, d => {
        const q = 1 - Math.pow(0.0008, d);
        f.x += (G.clamp(X, b.x0 + 22, b.x1 - 22) - f.x) * q;
        f.y += (Y - f.y) * q;
        const w = ang + i;
        const kx = G.clamp(m.x + cos(w) * 30, b.x0 + 20, b.x1 - 20);
        k.face = kx > k.x ? 1 : -1;
        k.x += (kx - k.x) * q;
        k.y += (m.y + sin(w) * 26 - k.y) * q;
      });
      const fx = f.x + S1 * 8;
      const fy = f.y - 12;
      const ia = G.ang(fx, fy, m.x, m.y);
      const oa = G.ang(m.x, m.y, t.x, t.y);
      const nx = cos(oa) - cos(ia);
      const ny = sin(oa) - sin(ia);
      G.setObj(o, { a: G.r2(Math.atan2(ny, nx)) });
      G.setAnim(f, 1);
      const d1 = G.dist(fx, fy, m.x, m.y);
      const B = (x, y, a, len, w) =>
        G.strike({
          team: 'e',
          shape: 'line',
          x,
          y,
          ang: a,
          len,
          w,
          delay: 0.9,
          active: 0.42,
          dmg: 1,
          style: 'beam',
          color: '#ff7ac0',
          src: 'a borrowed beam',
        });
      B(fx, fy, ia, d1, 9);
      const outs = ph ? [-0.42, 0, 0.42] : [0];
      for (const q of outs) {
        const r = ray(b, m.x, m.y, oa + q, 2);
        B(m.x, m.y, oa + q, r.d, ph ? 7 : 10);
        if (ph === 2 && !q) {
          const r2 = ray(b, r.x, r.y, r.a, 2);
          B(r.x, r.y, r.a, r2.d, 7);
        }
      }
      G.castSfx('laserCharge', fx, fy);
      yield 0.88;
      if (!G.obj(o.id)) {
        G.cast('f3_end');
        break;
      }
      G.castSfx('laser', m.x, m.y);
      yield 0.4;
      G.setAnim(f, 0);
    }
    if (G.obj(o.id)) {
      G.castFx('f3_break', m.x, m.y, { c: ['#fff', '#bfeaff'] });
      G.delObj(o);
    } else {
      G.setAnim(k, 6);
      yield 1.3;
    }
    G.setAnim(k, 0);
    G.setAnim(f, 0);
  }
  /** pair spin: they whirl after you holding hands, and one lets go. The thrown sister ends up in front, and dizzy */
  function* pairThrow(e) {
    const [a, s] = both(e);
    const b = box(e);
    const ph = e.data.ph || 0;
    for (let r = 0; r < (ph === 2 ? 2 : 1); r++) {
      const X = (a.x + s.x) / 2;
      const Y = (a.y + s.y) / 2;
      yield* glide2(e, X - 17, Y, X + 17, Y, 0.6);
      G.setAnim(a, 2);
      G.setAnim(s, 2);
      G.castSfx('sweep', X, Y);
      let cx = X;
      let cy = Y;
      let q = 0;
      const bd = [
        haz('body', { eid: a.id, r: 11, arm: 0.3, life: 1.6, src: 'a blade of ice' }),
        haz('body', { eid: s.id, r: 11, arm: 0.3, life: 1.6, src: 'a blade of ice' }),
      ];
      yield* during(1.35, (dt, t) => {
        const p = near(e);
        const g = G.ang(cx, cy, p.x, p.y);
        const v = 62 + ph * 14;
        cx = G.clamp(cx + cos(g) * v * dt, b.x0 + 44, b.x1 - 44);
        cy = G.clamp(cy + sin(g) * v * dt, b.y0 + 50, b.y1 - 40);
        q += (4 + t * 6) * dt;
        const R = 17 + t * 5;
        a.x = cx - cos(q) * R;
        a.y = cy - sin(q) * R * 0.8;
        s.x = cx + cos(q) * R;
        s.y = cy + sin(q) * R * 0.8;
      });
      bd.forEach(hzDel);
      const th = back(e);
      const ot = front(e);
      const p = near(e);
      const an = G.ang(th.x, th.y, p.x + (p.vx || 0) * 0.25, p.y + (p.vy || 0) * 0.25);
      const L1 = ray(b, th.x, th.y, an, 20);
      const L2 = ray(b, L1.x, L1.y, L1.a, 20);
      const D2 = Math.min(L2.d, 170);
      tell(e, th.x, th.y, an, L1.d, 24, 0.62, '#ff8ab8');
      tell(e, L1.x, L1.y, L1.a, D2, 24, 0.62, '#ff8ab8');
      yield* during(0.62, dt => {
        q += 12 * dt;
      });
      G.setAnim(ot, 1);
      G.setAnim(th, 2);
      veil(e, th === e ? 0 : 1);
      G.castSfx('heavySlash', th.x, th.y);
      const bod = haz('body', { eid: th.id, r: 12, life: 3, src: 'the Ice Widows', dmg: 1 });
      haz('trail', { eid: th.id, dur: 1.4, life: 4, c: '#ff4f9a', src: 'a razor edge' });
      const go = function* (x, y, D) {
        const x0 = th.x;
        const y0 = th.y;
        const T1 = Math.max(0.1, D / 340);
        th.face = x > x0 ? 1 : -1;
        yield* during(T1, (d, t) => {
          const k = Math.min(1, t / T1);
          th.x = G.lerp(x0, x, k);
          th.y = G.lerp(y0, y, k);
        });
      };
      yield* go(L1.x, L1.y, L1.d);
      G.castSfx('stomp', th.x, th.y);
      G.castFx('f3_break', th.x, th.y, { c: ['#fff', '#d3e8f8'] });
      G.shake(4);
      yield* go(L1.x + cos(L1.a) * D2, L1.y + sin(L1.a) * D2, D2 * 1.2);
      hzDel(bod);
      P(th, 'ring', { k: 'frost_shard', n: 9, a: rnd(0, 1), s: 76, sfx: 'shatter' });
      G.setAnim(th, 6);
      G.setAnim(ot, 0);
      yield* glide(ot, b.cx + (th.x < b.cx ? 90 : -90), b.cy + G.R.pick([-50, 50]), 1.2);
      G.setAnim(th, 0);
    }
  }
  /** the ice organ: columns of icicles sweep the hall; stand in the played-out lanes. The other sister keeps time */
  function* organ(e) {
    const f = front(e);
    const k = back(e);
    const b = box(e);
    yield* glide2(e, ...(f === e ? [b.cx, b.y0 + 34, b.cx, b.y1 - 40] : [b.cx, b.y1 - 40, b.cx, b.y0 + 34]), 0.8);
    G.setAnim(f, 1);
    const W = 30;
    const n = Math.floor(b.w / W);
    const ord = G.R.pick([
      i => (i % 2) * 4 + (i >> 1) * 0.3,
      i => Math.abs(i - (n - 1) / 2) * 0.42,
      i => i * 0.32,
      i => (n - 1 - i) * 0.32,
    ]);
    const rows = Math.floor(b.h / 30);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < rows; j++) {
        if (G.walkable(G.tileAt(b.x0 + ((i + 0.5) * b.w) / n, b.y0 + ((j + 0.5) * b.h) / rows))) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: b.x0 + ((i + 0.5) * b.w) / n,
            y: b.y0 + ((j + 0.5) * b.h) / rows,
            r: 13,
            delay: 0.9 + ord(i) + j * 0.05,
            dmg: 1,
            style: 'ice',
            look: 'icicle',
            src: 'the ice organ',
          });
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      G.castSfx('note' + (1 + i * 2), f.x, f.y);
      {
        const d = i % 2 ? -1 : 1;
        const X = b.cx + d * b.w * 0.3;
        const Z = b.cx - d * b.w * 0.3;
        yield* f === e ? glide2(e, X, f.y, Z, k.y, 0.9) : glide2(e, Z, k.y, X, f.y, 0.9);
      }
      P(k, 'ring', { k: i % 2 ? 'frost_viol' : 'frost_lime', n: 9, a: G.ai.aim(k) + PI / 9, s: 58 });
    }
    G.setAnim(f, 0);
    yield 0.5;
  }
  /** she rings the party with a skated circle of shards that wait, then close in — with a door left open */
  function* pirouette(e) {
    const f = front(e);
    const k = back(e);
    const b = box(e);
    const t = near(f);
    const R = 84;
    const X = G.clamp(t.x, b.x0 + 60, b.x1 - 60);
    const Y = G.clamp(t.y, b.y0 + 56, b.y1 - 56);
    const a0 = G.ang(X, Y, f.x, f.y);
    const dr = G.R.range(1.2, 5);
    yield* glide(f, X + cos(a0) * R, Y + sin(a0) * R, 0.5, 6);
    G.setAnim(f, 2);
    G.castSfx('dash', f.x, f.y);
    const n = 30;
    const L = [];
    let i = 0;
    yield* during(1.15, (d, q) => {
      const A = a0 + (q / 1.15) * TAU;
      f.x = G.clamp(X + cos(A) * R, b.x0 + 8, b.x1 - 8);
      f.y = G.clamp(Y + sin(A) * R, b.y0 + 8, b.y1 - 8);
      while (i < n && i / n <= q / 1.15) {
        const B = a0 + (i / n) * TAU;
        if (Math.abs(G.angDiff(dr, (i / n) * TAU)) > 0.42 && inB(b, X + cos(B) * R, Y + sin(B) * R, 2)) {
          hang([X + cos(B) * R, Y + sin(B) * R, B + PI, 1.7 - q + (i % 3) * 0.28], {
            k: 'frost_held',
            s: 74,
            life: 2.6,
            src: 'a spinning blade',
          });
        }
        i++;
      }
    });
    G.setAnim(f, 0);
    yield 0.6;
    G.setAnim(k, 1);
    for (let j = 0; j < 3; j++) {
      P(k, 'ring', { k: j % 2 ? 'frost_lime' : 'frost_viol', n: 14, a: j * 0.22, s: 62 });
      yield 0.5;
    }
    G.setAnim(k, 0);
    yield 0.4;
  }
  function* sisPhase(e, ph) {
    G.clearBullets(e.x, e.y, 600);
    G.cast('f3_end');
    wipe('frost_mirror');
    const b = box(e);
    const [a, s] = both(e);
    a.flags |= 16;
    s.flags |= 16;
    yield* glide2(e, b.cx - 26, b.cy - 10, b.cx + 26, b.cy - 10, 0.7);
    G.setAnim(a, 1);
    G.setAnim(s, 1);
    G.castSfx('bossRoar', b.cx, b.cy);
    G.castFx('f3_ring', b.cx, b.cy, { b: 170, c: '#dff6ff', l: 0.8 });
    const r = e.room;
    const L = [];
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (r.w) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          const d = Math.hypot((x + 0.5 - cx) / (r.w / 2), (y + 0.5 - cy) / (r.h / 2));
          if (ph === 1 ? d > 0.48 && d < 0.86 : d <= 0.48 && d > 0.2) L.push([x, y]);
        }
      }
    }
    yield 0.5;
    arena(e, T.SPEC, L);
    G.castSfx('ice', b.cx, b.cy);
    yield 0.7;
    a.flags &= ~16;
    s.flags &= ~16;
    veil(e, ph === 1 ? 1 : 0);
    G.setAnim(a, 0);
    G.setAnim(s, 0);
    e.data.busy = false;
  }
  E.frost_sisters = {
    name: 'The Ice Widows',
    title: 'the Sisters Unthawed',
    floor: 3,
    boss: true,
    hp: 960,
    speed: 60,
    r: 13,
    color: '#bff0ff',
    fly: true,
    anchored: true,
    drawHidden: true,
    sh: 6,
    onHurt: boostHurt,
    init(e) {
      e.anim = 5;
      e.flags |= 16;
    },
    draw(c, e, o) {
      drawSis(c, e, o, 'frost_rime', HR, 8);
    },
    think(e) {
      phase(e, [0.66, 0.33], sisPhase);
    },
    *brain(e) {
      if (!e.data.go) {
        const b = box(e);
        e.data.home = [b.cx, b.y0 + b.h * 0.36];
        e.x = b.cx - 26;
        e.y = b.y0 + b.h * 0.36;
        G.castSfx('bell', e.x, e.y);
        const s = (e.data.sis = G.spawnEnemy('frost_aurora', b.cx + 26, e.y, { room: e.room, data: { main: e } }));
        s.spawnT = 0;
        s.anim = 5;
        s.face = -1;
        s.flags |= 16;
        yield 1.7;
        for (const q of [e, s]) {
          G.castFx('f3_break', q.x, q.y, { c: ['#fff', '#bfeaff', '#7596d8'] });
          G.setAnim(q, 1);
        }
        G.castSfx('shatter', e.x, e.y);
        G.castFx('f3_ring', b.cx, e.y, { b: 120, c: '#fff', l: 0.6 });
        yield 0.8;
        for (const q of [e, s]) {
          q.flags &= ~16;
          G.setAnim(q, 0);
        }
        veil(e, 0);
        e.data.go = true;
        e.data.n = 0;
      }
      const ph = e.data.ph || 0;
      while (true) {
        e.data.n++;
        const L =
          ph === 0
            ? [razors, clothesline, rally, pairThrow, organ]
            : ph === 1
              ? [razors, clothesline, rally, pairThrow, mirror, pirouette]
              : [razors, clothesline, rally, pairThrow, mirror];
        yield* pickAtk(e, L)(e);
        yield* lap(e, ph ? 0.8 : 1.2, 130 + ph * 20);
      }
    },
    onDeath(e) {
      const s = e.data.sis;
      bossEnd(e);
      wipe('frost_mirror');
      if (s && !s.dead) {
        G.castFx('bossDie', s.x, s.y, { color: '#5affa8' });
        G.killEnemy(s, 0, true);
      }
    },
  };
  G.f3.atk.sisters = { razors, clothesline, rally, pairThrow, mirror, organ, pirouette, sisStag };
}

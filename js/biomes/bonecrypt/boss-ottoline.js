// Bonecrypt — the second boss: Ottoline.
'use strict';
{
  const { sin, cos, abs, min, max, PI } = Math;
  const HID = 32;
  const kit = G.kits.floor1;
  const {
    enemyBullet,
    rm,
    keep,
    hold,
    tgt,
    others,
    lookAt,
    st,
    pt,
    arena,
    kidsOf,
    bossDef,
    stagger,
    dizzy,
    goTo,
    act,
    unact,
    grab,
    catchBy,
    shotAt,
    quake,
    lane,
    runTo,
    RP,
    ease,
    objsOf,
    dropObs,
    shape,
  } = kit;

  // ============================================================ BOSS: OTTOLINE PLANK
  // anim: 0 measuring someone small who isn't there, 1 hammer up, 2 tape out (aux angle), 3 hammer down, 4 conducting coffins, 5 intro (polishing a lid), 6 stepping in/out, 20 staggered. aux2 = phase
  // COUNTER: she hides in one of six coffins; after the shuffle only hers knocks. Hit it.
  enemyBullet(
    'bonecrypt_nail',
    12,
    5,
    1,
    px => {
      px(0, 0, 2, 5, '#ffcf7a');
      px(2, 1, 8, 3, '#ff9a4a');
      px(2, 2, 9, 1, '#fff6d8');
      px(10, 2, 2, 1, '#fff');
    },
    { r: 2.6, orient: true },
  );
  enemyBullet(
    'bonecrypt_plank',
    9,
    15,
    1,
    px => {
      px(0, 0, 9, 15, '#c8743a');
      px(0, 0, 9, 1, '#ffc88a');
      px(0, 0, 2, 15, '#f0a060');
      px(4, 1, 1, 13, '#8a4422');
      px(4, 6, 2, 3, '#fff0b0');
    },
    { r: 5, orient: true },
  );
  G.paint(
    'bonecrypt_ottocoffin',
    22,
    38,
    2,
    (px, f) => {
      const row = (y, w, c) => px(11 - w, y, w * 2, 1, c);
      for (let y = 0; y < 38; y++) {
        const w = y < 11 ? 6 + y * 0.36 : 10 - (y - 11) * 0.14;
        row(y, w, '#6a3f3a');
        px(11 - w, y, 2, 1, '#a8664e');
        px(11 + w - 2, y, 2, 1, '#42262a');
        if (f && y > 2 && y < 35) {
          row(y, w - 2, '#1c0f1c');
          px(11 - w + 2, y, 1, 1, '#6a3868');
          if (y % 5 === 0) px(11 - w + 3, y, w * 2 - 6, 1, '#301a34');
        }
      }
      px(5, 0, 12, 1, '#c88a68');
      if (!f) {
        px(10, 9, 2, 12, '#d8a24a');
        px(7, 12, 8, 2, '#d8a24a');
        px(10, 9, 1, 12, '#ffe08a');
        px(6, 28, 10, 1, '#4e2c2e');
        for (const [x, y] of [
          [6, 4],
          [15, 4],
          [4, 13],
          [17, 13],
          [6, 33],
          [15, 33],
        ]) {
          px(x, y, 1, 1, '#ffe9b0');
        }
      }
    },
    { oy: 32 },
  );
  G.objTypes.bonecrypt_ottocoffin = {
    r: 9,
    solid: true,
    blockShot: true,
    light: 34,
    init(o) {
      o.kt = -9;
    },
    onState(o, p) {
      if (p.fn != null) o.ft = o.t;
      if (p.kn != null) {
        o.kt = o.t;
        G.burst(o.x, o.y - 4, 9, ['#d8c8b0', '#a89080'], 45, 0.6, { size: 2 });
      }
    },
    draw(c, o) {
      const k = o.t - o.kt;
      const j = k < 0.4 ? sin(k * 70) * 2 * (1 - k / 0.4) : 0;
      const rise = max(0, 1 - o.t * 2);
      G.pen(c).ell(o.dx, o.dy + 6, 12, 4, 'rgba(0,0,0,.4)');
      const fk = o.t - (o.ft == null ? -9 : o.ft);
      const fa =
        fk < 1.5
          ? fk < 0.7
            ? sin(fk * 40) * 0.06 + fk * 0.15
            : fk < 0.82
              ? 0.1 + ((fk - 0.7) / 0.12) * 0.9
              : fk < 1.25
                ? 1
                : 1 - (fk - 1.25) / 0.25
          : 0;
      const fr = G.angDiff(-PI / 2, o.s.fa || 0) * (fk < 0.7 ? fa : fa);
      G.draw(c, 'bonecrypt_ottocoffin', o.s.o ? 1 : 0, o.dx + j, o.dy + rise * 14, {
        rot: j * 0.03 + (fk < 1.5 ? fr : 0),
        alpha: 1 - rise,
      });
      if (k < 0.4) {
        c.fillStyle = '#fff6da';
        for (const s of [-1, 1]) {
          for (let i = 0; i < 2; i++) c.fillRect((o.dx + s * (14 + k * 14)) | 0, (o.dy - 20 + i * 8) | 0, 3, 1);
        }
      }
    },
    onShot(o) {
      const e = o.own;
      const k = e && e.data;
      if (!k || e.dead) return;
      if (k.trap === o.id) {
        k.gd = 1e6;
        return;
      }
      if (!k.hide || G.time < k.arm) {
        if (!(G.time < o.th)) {
          o.th = G.time + 0.3;
          G.castSfx('click', o.x, o.y);
        }
        return;
      }
      if (o.id === k.hide) {
        e.x = o.x;
        e.y = o.y + 16;
        G.setObj(o, { o: 1 });
        stagger(e, 3.4, '#ffd8a0');
      } else if (!o.s.o) {
        G.setObj(o, { o: 1 });
        G.castSfx('door', o.x, o.y);
        if (kidsOf(e).length < 4) {
          G.spawnEnemy('bonecrypt_rattler', o.x, o.y + 16, { room: e.room, owner: e.id });
        }
      }
    },
  };

  const tapeLine = (c, x0, y0, x1, y1) => {
    const p = G.pen(c);
    const L = G.dist(x0, y0, x1, y1);
    p.line(x0, y0, x1, y1, '#0b0910', 5);
    p.line(x0, y0, x1, y1, '#a8894e', 3);
    p.line(x0, y0 - 1, x1, y1 - 1, '#c8ac70', 1);
    for (let d = 4; d < L; d += 7) {
      p(G.lerp(x0, x1, d / L), G.lerp(y0, y1, d / L), 1, d % 21 === 4 ? 3 : 2, '#a8442a');
    }
    p(x1 - 1, y1 - 2, 3, 5, '#c8ccd8');
  };
  const drawOtto = (c, e, o) => {
    const a = e.anim;
    const k = ease(min(1, e.at / 0.14));
    const walk = a === 0 || a === 6;
    const f = o.flash ? { flash: true } : {};
    const arm = (X, Y, side) =>
      G.limb(c, x + (side < 0 ? -7 : 6), y - 17, X, Y, RP.gown, RP.skin, {
        w: 6,
        w1: 4.6,
        hw: 2,
        side,
        bend: 4,
        cuff: RP.cuff,
        flash: o.flash,
      });
    let x = e.x;
    let y = e.y + (walk ? abs(sin(e.t * 4)) * -1.5 : 0);
    let L = [-14, 6];
    let Rr = [14, 6];
    let hd = 0;
    let ham = null;
    let tilt = 0;
    let hy = 0;
    if (a === 0) {
      const q = e.t % 5;
      const w = q < 1.4 ? G.lerp(20, 13, ease(q / 1.4)) : q < 3.6 ? 13 : G.lerp(13, 20, (q - 3.6) / 1.4);
      L = [-w, 2 + (q > 1.4 && q < 3.6 ? 9 : 5)];
      Rr = [w, L[1]];
      hd = q > 1.4 && q < 3.6 ? 1 : 0;
      hy = hd * 2;
      tilt = hd * 0.12;
    }
    if (a === 1) {
      Rr = [G.lerp(14, 11, k), G.lerp(6, -30, k)];
      ham = -1.2;
      hd = 2;
    }
    if (a === 3) {
      Rr = [G.lerp(11, 20, k), G.lerp(-30, 14, k)];
      ham = 0.5;
      hd = 2;
      tilt = 0.1;
      hy = 1;
    }
    if (a === 4) {
      L = [-20, -16 * k];
      Rr = [20, -16 * k];
      hd = 2;
      ham = -0.8;
    }
    if (a === 5) {
      const q = sin(e.t * 3) * 7;
      L = [-4 + q, 16];
      Rr = [8 + q, 16];
      hd = 1;
      tilt = 0.2;
      hy = 3;
    }
    if (a === 20) {
      y += 6;
      L = [-10, 18 + sin(e.t * 2)];
      Rr = [12, 18];
      hd = 1;
      tilt = 0.3 + sin(e.t * 2) * 0.08;
      hy = 5;
    }
    if (a === 7) {
      L = [2, -36 * k];
      Rr = [12, -36 * k];
      hd = 2;
    }
    if (a === 8) {
      L = [cos(e.aux) * 18 - 4, sin(e.aux) * 14 + 2];
      Rr = [cos(e.aux) * 18 + 4, sin(e.aux) * 14 + 4];
      hd = 2;
      tilt = cos(e.aux) * 0.2;
      hy = 2;
    }
    if (a === 2) {
      const q = e.at < 0.1 ? e.at / 0.1 : e.at < 0.45 ? 1 : max(0, 1 - (e.at - 0.45) / 0.15);
      L = [cos(e.aux) * 14, sin(e.aux) * 12 - 4];
      hd = 2;
      if (q > 0) {
        tapeLine(c, x + L[0], y + L[1], x + L[0] + cos(e.aux) * 200 * q, y + L[1] + sin(e.aux) * 200 * q);
      }
    }
    arm(x + L[0], y + L[1], -1);
    G.draw(c, 'bonecrypt_otto', e.t * (walk ? 6 : 2), x, y, { ...f, sy: a === 20 ? 0.9 : 0, sx: a === 20 ? 1 : 0 });
    G.draw(c, 'bonecrypt_otto_head', hd, x + tilt * 8, y - 23 + hy + sin(e.t * 1.7) * 0.6, {
      ...f,
      rot: tilt || 0.0001,
    });
    if (a === 0) tapeLine(c, x + L[0], y + L[1], x + Rr[0], y + Rr[1]);
    arm(x + Rr[0], y + Rr[1], 1);
    if (a === 7) {
      G.draw(c, 'bonecrypt_ottocoffin', 0, x + 7, y - 40 + (1 - k) * 30, {
        rot: -0.25 * e.face + sin(e.t * 30) * 0.03,
        sx: 1.25,
        flash: o.flash,
      });
    }
    if (a === 8) {
      const q = ease(min(1, e.at / 0.1));
      const r = 46 * q + 6;
      G.draw(c, 'bonecrypt_ottocoffin', 0, x + cos(e.aux) * r, y + 6 + sin(e.aux) * r, {
        rot: e.aux + PI / 2,
        sx: 1.4,
        flash: o.flash,
      });
    }
    if (ham != null) {
      const p = G.pen(c);
      const hx = x + Rr[0];
      const hh = y + Rr[1];
      const tx = hx + cos(ham) * 13;
      const ty = hh + sin(ham) * 13;
      p.line(hx, hh, tx, ty, '#0b0910', 5);
      p.line(hx, hh, tx, ty, '#a8664e', 3);
      p(tx - 6, ty - 4, 12, 9, '#0b0910');
      p(tx - 5, ty - 3, 10, 7, '#8a8ea4');
      p(tx - 5, ty - 3, 10, 2, '#e0e4f0');
    }
    if (a === 20) dizzy(c, e, y - 46);
  };
  const ottoSpots = q =>
    [
      [-150, -84],
      [0, -104],
      [150, -84],
      [-150, 74],
      [0, 100],
      [150, 74],
    ].map(([x, y]) => [G.clamp(q.cx + x, q.x0 + 30, q.x1 - 30), G.clamp(q.cy + y, q.y0 + 34, q.y1 - 24)]);
  const FIT = [
    [-15, -46],
    [15, -46],
    [28, -18],
    [15, 48],
    [-15, 48],
    [-28, -18],
  ];
  // a waist-high fence hammered up round somebody. Two hits break a panel
  G.paint(
    'bonecrypt_fence',
    17,
    21,
    2,
    (px, f) => {
      for (let i = 0; i < 3; i++) {
        const h = 15 + ((i * 5 + f * 3) % 4);
        px(i * 6, 20 - h, 5, h, '#7a4c34');
        px(i * 6, 20 - h, 2, h, '#b87c52');
        px(i * 6 + 1, 19 - h, 3, 1, '#d8a070');
        px(i * 6 + 4, 21 - h, 1, h - 1, '#4a2c24');
      }
      px(0, 8, 17, 3, '#94603e');
      px(0, 8, 17, 1, '#d8a070');
      for (const x of [2, 8, 14]) px(x, 9, 1, 1, '#fff0c0');
      if (f) {
        px.line(6, 5, 11, 15, '#2a1816');
        px.line(11, 15, 8, 18, '#2a1816');
      }
    },
    { oy: 16 },
  );
  G.objTypes.bonecrypt_fence = {
    r: 8,
    solid: true,
    blockShot: true,
    init(o) {
      o.hp = 2;
    },
    draw(c, o) {
      const k = min(1, o.t * 8);
      G.draw(c, 'bonecrypt_fence', o.s.b ? 1 : 0, o.dx, o.dy - (1 - k) * 14, { alpha: k });
    },
    onShot(o) {
      if (G.time < (o.cd || 0)) return;
      o.cd = G.time + 0.12;
      if (--o.hp <= 0) {
        G.castFx('f1_bits', o.x, o.y - 4, { c: ['#b87c52', '#7a4c34'] });
        G.castSfx('crumble', o.x, o.y);
        G.delObj(o);
      } else {
        G.setObj(o, { b: 1 });
      }
    },
  };
  const nearCoffin = (e, x, y, not) =>
    objsOf(e)
      .filter(o => o !== not)
      .sort((a, b) => G.dist(a.x, a.y, x, y) - G.dist(b.x, b.y, x, y))[0];

  const OT = {
    // she is always walking to somebody, or stepping out of a box beside them
    *walk(e, s) {
      yield* hold(s, dt => {
        G.setAnim(e, 0);
        const p = tgt(e);
        const a = G.ang(e.x, e.y, p.x, p.y);
        const D = G.dist(e.x, e.y, p.x, p.y);
        if (D > 54) {
          const v = (40 + 46 * max(0, sin(e.t * 5))) * dt;
          e.x += cos(a) * v;
          e.y += sin(a) * v;
        } else {
          e.x += cos(a + 1.6) * 34 * dt;
          e.y += sin(a + 1.6) * 34 * dt;
        }
        const q = keep(e, e.x, e.y, 24);
        e.x = q.x;
        e.y = q.y;
        e.face = p.x > e.x ? 1 : -1;
      });
    },
    // coffin travel: into the nearest, out of the one nearest you (it rattles first)
    *travel(e) {
      const p = tgt(e);
      const A = nearCoffin(e, e.x, e.y);
      if (!A) return yield* OT.walk(e, 1);
      const B = nearCoffin(e, p.x, p.y, A);
      if (!B) return;
      G.setAnim(e, 0);
      yield* runTo(e, A.x, A.y + 14, G.clamp(G.dist(e.x, e.y, A.x, A.y + 14) / 170, 0.1, 1));
      G.setObj(A, { o: 1 });
      G.castSfx('door', A.x, A.y);
      yield 0.2;
      e.flags |= HID;
      G.setObj(A, { o: 0 });
      G.castSfx('doorLock', A.x, A.y);
      e.x = B.x;
      e.y = B.y;
      yield 0.25;
      for (let i = 0; i < 2; i++) {
        G.setObj(B, { kn: (B.s.kn || 0) + 1 });
        G.castSfx('plate', B.x, B.y);
        yield 0.3;
      }
      G.setObj(B, { o: 1 });
      G.castSfx('door', B.x, B.y);
      e.x = B.x;
      e.y = B.y + 16;
      e.flags &= ~HID;
      G.setAnim(e, 4);
      yield 0.28;
      G.setObj(B, { o: 0 });
    },
    *prowl(e, s) {
      if (G.R.chance(0.55)) {
        yield* OT.travel(e);
        if (e.data.phase === 2) yield* OT.swat1(e, 0.62, 0);
      } else {
        yield* OT.walk(e, s);
      }
    },
    // 1. The lid, used as one would use a fly-swatter
    *swat1(e, D, last) {
      const p = tgt(e);
      const a = G.r2(G.ang(e.x, e.y, p.x, p.y));
      const k = min(26, max(0, G.dist(e.x, e.y, p.x, p.y) - 40));
      const q = keep(e, e.x + cos(a) * k, e.y + sin(a) * k, 22);
      lookAt(e);
      G.setAnim(e, 7);
      st(e, {
        shape: 'rect',
        x: q.x + cos(a) * 48,
        y: q.y + 6 + sin(a) * 48,
        ang: a,
        len: 74,
        w: 46,
        delay: D,
        dmg: last ? 2 : 1,
        style: 'blast',
        color: '#d8a070',
        quiet: 1,
        kb: 150,
      });
      yield* runTo(e, q.x, q.y, D);
      e.aux = a;
      G.setAnim(e, 8);
      G.castFx('f1_quake', q.x + cos(a) * 48, q.y + sin(a) * 48, { n: last ? 9 : 5 });
      G.castSfx('stomp', q.x, q.y);
      yield 0.26;
    },
    *swat(e, ph) {
      const D = [0.8, 0.6, 0.6, 0.5, 0.9];
      const n = 3 + (ph > 0) + (ph > 1);
      for (let i = 0; i < n; i++) yield* OT.swat1(e, i === n - 1 ? 0.95 : D[i], i === n - 1);
      yield 1.5;
    },
    // 2. Tape: hooks you, walks you to a box, and tries the lid
    *lasso(e, ph) {
      lookAt(e);
      G.setAnim(e, 5);
      const a = G.r2(G.ai.aim(e, 0.3));
      lane(e, a, 190, 16, 0.62);
      yield 0.62;
      e.aux = a;
      const id = act(e, 'lash', {
        x: e.x - 4,
        y: e.y - 6,
        a,
        len: 188,
        out: 0.14,
        stay: 0.4,
        back: 0.2,
        w: 8,
        head: 12,
        once: 1,
        grab: 1,
        skin: 'tape',
        dur: 0.75,
        sfx: 'slash',
      });
      G.setAnim(e, 4);
      const pid = yield* catchBy(id, 0.3);
      if (pid == null) {
        yield 0.6;
        if (ph) yield* OT.swat1(e, 0.7, 0);
        yield 0.5;
        return;
      }
      unact(id);
      const p = G.player(pid);
      const o = nearCoffin(e, p.x, p.y);
      if (!o) return;
      G.setObj(o, { o: 1, kn: (o.s.kn || 0) + 1 });
      G.castSfx('door', o.x, o.y);
      const w = grab(e, pid, { k: 'tape', dur: 1.25, dmg: 0, x: o.x, y: o.y + 15 }, 24);
      let r;
      while (!(r = w.next()).done) {
        shotAt(e, e.x, e.y - 14, p.x, p.y - 5);
        yield 0;
      }
      if (r.value === 'end') {
        e.data.trap = o.id;
        const z = yield* grab(e, pid, { k: 'coffin', dur: 1.05, dmg: 2, x: o.x, y: o.y + 15 }, 24);
        e.data.trap = 0;
        G.setObj(o, { o: 0, kn: (o.s.kn || 0) + 1 });
        G.castSfx('doorLock', o.x, o.y);
        if (z === 'end') {
          quake(e, { n: 5 });
          yield 0.7;
          return;
        }
      } else {
        G.setObj(o, { o: 0 });
      }
      G.setAnim(e, 20);
      yield 1.7;
      G.setAnim(e, 0);
    },
    // 3. Four sides, one gate, and then she lines you up
    *fence(e, ph) {
      const p = tgt(e);
      const q = rm(e);
      const cx = G.clamp(p.x, q.x0 + 66, q.x1 - 66);
      const cy = G.clamp(p.y, q.y0 + 62, q.y1 - 62);
      const gate = G.R.i(0, 3);
      const L = [];
      const S = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];
      const prev = e.data.fence || [];
      for (const i of prev) G.delObj(G.obj(i));
      e.data.fence = [];
      for (let s = 0; s < 4; s++) {
        const [dx, dy] = S[s];
        const ex = cx + dx * 74;
        const ey = cy + dy * 74;
        const z = keep(e, ex, ey, 18);
        G.setAnim(e, 0);
        yield* runTo(e, z.x, z.y, 0.26);
        G.setAnim(e, 1);
        yield 0.16;
        G.setAnim(e, 3);
        G.castSfx('stomp', e.x, e.y);
        for (let i = -3; i <= 3; i++) {
          if (s === gate && abs(i) < 2) continue;
          const x = cx + dx * 56 + (dx ? 0 : i * 16);
          const y = cy + dy * 52 + (dx ? i * 15 : 0);
          if (dx && abs(i) === 3) continue;
          if (!G.walkable(G.tileAt(x, y)) || G.alive().some(u => abs(u.x - x) < 13 && abs(u.y - y) < 13)) {
            continue;
          }
          e.data.fence.push(G.addObj('bonecrypt_fence', x, y, {}, e.room).id);
        }
        yield 0.12;
      }
      yield 0.3;
      const [gx, gy] = S[(gate + 2) % 4];
      const seq = G.R.shuffle([0, 1, 2, 3]).slice(0, 3 + (ph > 1));
      for (const h of seq) {
        const [hx, hy] = S[h];
        G.setAnim(e, 7);
        st(e, {
          shape: 'rect',
          x: cx + hx * 25,
          y: cy + hy * 24,
          ang: 0,
          len: hx ? 50 : 100,
          w: hx ? 96 : 48,
          delay: 0.85,
          style: 'blast',
          color: '#d8a070',
          quiet: 1,
          sfx: 'stomp',
        });
        yield 0.62;
        const z = keep(e, cx + hx * 74, cy + hy * 74, 18);
        yield* runTo(e, z.x, z.y, 0.23);
        e.aux = G.r2(Math.atan2(-hy, -hx));
        G.setAnim(e, 8);
        quake(e, { n: 6 });
        yield 0.32;
      }
      yield 0.8;
      for (const i of e.data.fence) {
        const o = G.obj(i);
        if (o) {
          G.castFx('f1_bits', o.x, o.y, { c: ['#b87c52', '#7a4c34'] });
          G.delObj(o);
        }
      }
      e.data.fence = [];
      yield 0.4;
    },
    // 4. A fitting: nails in the outline of a coffin, hammered in as she walks round it
    *fitting(e, ph) {
      for (let i = 0; i < 2 + (ph > 0); i++) {
        yield* OT.walk(e, 0.35);
        G.setAnim(e, 1);
        for (const p of others(e, 4)) {
          const r = (G.R.i(0, 3) * PI) / 2;
          const pts = [];
          FIT.forEach(([x0, y0], j) => {
            if (j === 3) return;
            const [x1, y1] = FIT[(j + 1) % 6];
            const n = Math.round(G.dist(x0, y0, x1, y1) / 14);
            for (let q = 0; q < n; q++) {
              const x = G.lerp(x0, x1, q / n);
              const y = G.lerp(y0, y1, q / n);
              const b = Math.atan2(y * 0.45 - y, -x) + r;
              pts.push([x * cos(r) - y * sin(r), x * sin(r) + y * cos(r), b]);
            }
          });
          shape(e, pts, { k: 'bonecrypt_nail', x: p.x, y: p.y - 3, s: 98, delay: 0.85, life: 1.2 });
        }
        G.castSfx('click', e.x, e.y);
        yield 1;
        G.setAnim(e, 3);
        quake(e, { n: 4 });
        yield 0.3;
        yield* OT.swat1(e, 0.62, 0);
      }
      yield 0.7;
    },
    // 5. Which one is hers? She steps in, all six shuffle, ONE knocks
    *shuffle(e, ph) {
      const k = e.data;
      const L = objsOf(e);
      if (L.length < 2) return;
      const me = L.slice().sort((a, b) => G.dist(a.x, a.y, e.x, e.y) - G.dist(b.x, b.y, e.x, e.y))[0];
      k.busy = true;
      G.setAnim(e, 0);
      k.gs = 110;
      k.tx = me.x;
      k.ty = me.y + 14;
      yield* hold(1.8, () => G.dist(e.x, e.y, me.x, me.y + 14) < 5);
      k.tx = null;
      k.gs = 40;
      G.setObj(me, { o: 1 });
      G.castSfx('door', me.x, me.y);
      G.setAnim(e, 6);
      yield 0.5;
      e.flags |= HID;
      e.x = me.x;
      e.y = me.y;
      G.setObj(me, { o: 0 });
      G.castSfx('doorLock', me.x, me.y);
      k.hide = me.id;
      k.arm = 1e9;
      for (const o of L) {
        if (o.s.o) G.setObj(o, { o: 0 });
      }
      yield 0.45;
      for (let i = 0; i < 4 + ph; i++) {
        const [a, b] = i ? G.R.shuffle(L) : [me, G.R.pick(L.filter(o => o !== me))];
        const ax = a.x;
        const ay = a.y;
        const bx = b.x;
        const by = b.y;
        G.castSfx('push', ax, ay);
        for (let q = 1; q <= 3; q++) {
          const u = q / 3;
          G.setObj(a, { x: G.lerp(ax, bx, u), y: G.lerp(ay, by, u) + (q < 3 ? 12 : 0) });
          G.setObj(b, { x: G.lerp(bx, ax, u), y: G.lerp(by, ay, u) - (q < 3 ? 12 : 0) });
          yield 0.1;
        }
        yield 0.12;
      }
      e.x = me.x;
      e.y = me.y;
      yield 0.4;
      k.arm = G.time + 0.1;
      for (let i = 0; i < 5; i++) {
        for (let q = 0; q < 2; q++) {
          G.setObj(me, { kn: (me.s.kn || 0) + 1 });
          G.castSfx('plate', me.x, me.y);
          G.castSfx('click', me.x, me.y);
          yield 0.22;
        }
        const o = G.R.pick(L.filter(q => q !== me));
        const t = tgt(e);
        if (o) {
          st(e, {
            shape: 'circle',
            x: t.x,
            y: t.y,
            r: 25,
            delay: 0.65,
            style: 'blast',
            color: '#d8c8b0',
            sfx: 'stomp',
          });
          {
            const a = G.ang(o.x, o.y, t.x, t.y);
            pt(e, 'fan', {
              k: 'bonecrypt_nail',
              x: o.x + cos(a) * 20,
              y: o.y + sin(a) * 20,
              n: 3 + ph * 2,
              arc: 0.6 + ph * 0.25,
              a,
              s: 96,
              sfx: 'eshoot',
            });
          }
        }
        yield 0.95;
      }
      k.hide = 0;
      k.busy = false;
      G.setObj(me, { o: 1 });
      e.x = me.x;
      e.y = me.y + 14;
      e.flags &= ~HID;
      G.setAnim(e, 3);
      G.castSfx('door', e.x, e.y);
      pt(e, 'ring', { k: 'bonecrypt_nail', n: 20, a: 0, s: 82, y: e.y + 8, sfx: 'eshootBig' });
      yield 0.8;
      for (const o of L) {
        if (o.s.o) G.setObj(o, { o: 0 });
      }
    },
    // 6. Dominoes: every box in the room falls on you, one after another
    *domino(e, ph) {
      const L = G.R.shuffle(objsOf(e));
      G.setAnim(e, 4);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.4;
      for (const o of L) {
        const p = tgt(e);
        const a = G.r2(G.ang(o.x, o.y, p.x, p.y));
        const D = G.dist(o.x, o.y, p.x, p.y);
        if (D > 84) {
          const m = min(1, (D - 58) / D);
          const x0 = o.x;
          const y0 = o.y;
          G.castSfx('push', o.x, o.y);
          for (let i = 1; i < 4; i++) {
            G.setObj(o, { x: G.lerp(x0, x0 + (p.x - x0) * m, i / 3), y: G.lerp(y0, y0 + (p.y - y0) * m, i / 3) });
            yield 0.07;
          }
        }
        G.setObj(o, { fa: a, fn: (o.s.fn || 0) + 1 });
        st(e, {
          shape: 'rect',
          x: o.x + cos(a) * 26,
          y: o.y + sin(a) * 26,
          ang: a,
          len: 58,
          w: 32,
          delay: 0.68,
          style: 'blast',
          color: '#a8664e',
          quiet: 1,
          sfx: 'stomp',
          kb: 120,
        });
        yield 0.34;
        if (G.dist(e.x, e.y, p.x, p.y) > 70) yield* OT.walk(e, 0.16);
        G.setAnim(e, 4);
      }
      yield 1;
      const sp = ottoSpots(rm(e));
      for (let i = 1; i < 4; i++) {
        objsOf(e).forEach((o, j) => {
          if (sp[j]) G.setObj(o, { x: G.lerp(o.x, sp[j][0], i / 3), y: G.lerp(o.y, sp[j][1], i / 3) });
        });
        yield 0.09;
      }
      yield 0.8;
    },
  };
  bossDef('bonecrypt_ottoline', {
    name: 'Ottoline the Coffin-Wright',
    title: 'Measure of the Dead',
    hp: 920,
    speed: 40,
    r: 13,
    sh: 17,
    color: '#dcc8a4',
    phases: [0.64, 0.3],
    rest: [0.8, 0.6, 0.45],
    draw: drawOtto,
    prowl: (e, s) => OT.prowl(e, s),
    attacks: [
      [OT.shuffle, OT.swat, OT.lasso, OT.fitting],
      [OT.fence, OT.shuffle, OT.swat, OT.lasso, OT.domino],
      [OT.domino, OT.fence, OT.swat, OT.lasso, OT.shuffle],
    ],
    setup(e) {
      e.anim = 5;
    },
    reset(e) {
      const k = e.data;
      k.hide = 0;
      k.trap = 0;
      k.busy = false;
      k.gs = 40;
      for (const i of k.fence || []) G.delObj(G.obj(i));
      k.fence = [];
      const sp = ottoSpots(rm(e));
      objsOf(e).forEach((o, i) => {
        if (sp[i] && o.id !== k.hide) G.setObj(o, { x: sp[i][0], y: sp[i][1], o: 0 });
      });
    },
    *intro(e) {
      const q = rm(e);
      e.data.obs = [];
      yield 0.9;
      for (const [x, y] of ottoSpots(q)) {
        const o = G.addObj('bonecrypt_ottocoffin', x, y, { o: 0 }, e.room);
        o.own = e;
        e.data.obs.push(o.id);
        G.castFx('rubble', x, y + 6);
        G.castSfx('stomp', x, y);
        yield 0.2;
      }
      G.setAnim(e, 0);
      yield 1;
      G.setAnim(e, 1);
      yield 0.5;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      quake(e);
      yield 0.5;
    },
    *trans(e, ph) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 10, 110);
      G.setAnim(e, 0);
      yield 1.2;
      e.data.tx = null;
      e.aux2 = ph;
      G.setAnim(e, 1);
      yield 0.45;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      quake(e, { n: 9 });
      for (const o of objsOf(e)) G.setObj(o, { kn: (o.s.kn || 0) + 1 });
      if (ph === 1)
        arena.set(
          e,
          kit.patch(
            q,
            [
              [0.32, 0.5],
              [0.68, 0.5],
            ],
            2,
            4,
          ),
          T.SPEC,
        );
      yield 0.8;
    },
    fin(e) {
      dropObs(e, ['#a8664e', '#6a3f3a', '#ffe08a']);
      for (const i of e.data.fence || []) G.delObj(G.obj(i));
    },
  });

  // used by the other files of this group
  Object.assign(kit, { tapeLine });
}

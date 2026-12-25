// The Thunderhead — boss: storm_giant.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, abs, floor, ceil, round, min, max, hypot } = Math;
  const kit = G.kits.floor5;
  const {
    area,
    someone,
    find,
    during,
    glide,
    P,
    pat,
    phase,
    SET,
    put,
    dots,
    ringLine,
    nearest,
    inA,
    stomp,
    stagger,
    dizzy,
    boss,
    rf,
    enemy,
    burst,
    roar,
  } = kit;
  const BIG = 'storm_giant';
  const FIST = 'storm_fist';
  const shared = G.kits.storm;
  const { N } = shared;

  // ---------- BOSS: Big Weather. He leans over the room and hits it. What comes down stays down a moment: that is when you hit back

  // the sleeve, one per phase
  const ARM = [
    ['#15242f', '#1f3943', '#2f5358', '#48716f', '#6c928a'],
    ['#17222f', '#233544', '#364d59', '#516a70', '#758a89'],
    ['#1d1c2b', '#2f2c3f', '#484355', '#675f6d', '#8c8286'],
  ];
  const big = () => find(BIG);
  const fists = () => G.enemyList.filter(m => m.type === FIST && !m.dead).sort((a, b) => a.aux2 - b.aux2);
  const rodsOf = A =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => [round(A.cx + a * A.w * 0.27), round(A.cy + b * A.h * 0.25)]);
  const zig = (c, x0, y0, x1, y1, col = N.yl, w = 3, seed = 0) => {
    const n = max(3, round(hypot(x1 - x0, y1 - y0) / 14));
    const a = Math.atan2(y1 - y0, x1 - x0);
    let [u, v] = [x0, y0];
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const o = i === n ? 0 : ((G.hash(i + ':' + seed + ':' + floor(G.frame / 3)) % 100) / 100 - 0.5) * 14;
      const X = x0 + (x1 - x0) * k - sin(a) * o;
      const Y = y0 + (y1 - y0) * k + cos(a) * o;
      c.fillStyle = col;
      dots(c, u, v, X, Y, 2, w + 1);
      c.fillStyle = '#fff';
      dots(c, u, v, X, Y, 2, max(1, w - 1));
      u = X;
      v = Y;
    }
  };
  /** a ring of thunder rolling out from a blow, open on one side */
  SET.thunder = {
    hit: (q, p) => {
      const u = q.t - q.wait;
      if (u < 0) return 0;
      const d = hypot(p.x - q.x, p.y - 3 - q.y);
      const R = q.r0 + u * q.s;
      return R < q.R && abs(d - R) < 7 && abs(G.angDiff(q.a, G.ang(q.x, q.y, p.x, p.y - 3))) > q.gw ? 1 : 0;
    },
    light: q => [q.x, q.y, q.t > q.wait && q.t < q.wait + 0.3 ? 150 : 40],
    draw(c, q) {
      const u = q.t - q.wait;
      if (u < 0) {
        const k = q.t / q.wait;
        c.fillStyle = '#7dffe0';
        for (const s of [-1, 1]) {
          for (let r = q.r0; r < q.r0 + 90 * k; r += 7) {
            c.globalAlpha = 0.8 * (1 - (r - q.r0) / 100);
            G.dot(c, round(q.x + cos(q.a + s * q.gw) * r) - 1, round(q.y + sin(q.a + s * q.gw) * r) - 1, 2);
          }
        }
        c.globalAlpha = 1;
        return;
      }
      const R = q.r0 + u * q.s;
      if (R > q.R) return;
      const n = ceil(R * 1.5) + 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        if (abs(G.angDiff(q.a, a)) < q.gw) continue;
        const w = sin(a * 14 + q.t * 20) * 2;
        c.fillStyle = i % 3 ? N.yl : '#fff';
        G.dot(c, round(q.x + cos(a) * (R + w)) - 2, round(q.y + sin(a) * (R + w)) - 2, 4);
        c.globalAlpha = 0.4;
        c.fillStyle = '#a878ff';
        G.dot(c, round(q.x + cos(a) * (R - 6 + w)) - 1, round(q.y + sin(a) * (R - 6 + w)) - 1, 3);
        c.globalAlpha = 1;
      }
    },
  };
  /** forked lightning: a seeded tree of beams that fires from the trunk outward */
  P.fork = (b, add, st) => {
    const R = G.rng('fork' + b.seed);
    const go = (x, y, a, L, d) => {
      st({
        shape: 'line',
        x: round(x),
        y: round(y),
        ang: G.r2(a),
        len: L,
        w: 11 - d * 2,
        delay: b.delay + d * 0.13,
        active: 0.2,
        style: 'beam',
        color: N.yl,
      });
      if (d >= b.d) return;
      const X = x + cos(a) * L;
      const Y = y + sin(a) * L;
      const s = R.range(0.35, 0.6);
      go(X, Y, a + s, L * 0.8, d + 1);
      go(X, Y, a - s + R.range(-0.1, 0.1), L * 0.8, d + 1);
    };
    go(b.x, b.y, b.a, b.L, 0);
  };

  // Every part of him (head, two fists) is a foe with a place on the floor and a height. anim: 0 hanging · 1 drawn back · 2 DOWN, hit it · 3 lifting · 4 flat on the floor and moving · 5 blowing · 6 falling · 9 down and dizzy. Hidden = up in the air

  const zOf = e => {
    const a = e.at;
    const h = e.type === BIG ? 34 : 44;
    switch (e.anim) {
      case 1:
        return min(e.type === BIG ? 230 : 104, h + a * 420);
      case 2:
      case 9:
      case 4:
        return 0;
      case 3:
        return h * min(1, a / 0.35);
      case 5:
        return 14 + sin(a * 5) * 3;
      case 6:
        return max(0, (e.type === BIG ? 230 : 104) * (1 - a / 0.13));
      default:
        return h + sin(e.t * 1.8 + (e.aux2 || 0) * 2) * 4;
    }
  };
  const lift = m => {
    if (!m || m.dead) return;
    m.flags |= HID;
    G.setAnim(m, 3);
  };
  const land = m => {
    m.flags &= ~HID;
    G.setAnim(m, 2);
  };
  /** run something for one hand while the rest of him gets on with it; stops when he changes phase or is knocked silly */
  const hand = (e, gen) => {
    const k = e.data.tok;
    G.start(
      (function* () {
        while (!e.dead && e.data.tok === k) {
          const r = gen.next(DT);
          if (r.done) return;
          if (r.value > 0) {
            let t = r.value;
            while (t > 0 && !e.dead && e.data.tok === k) t -= (yield 0) || DT;
          } else {
            yield 0;
          }
        }
      })(),
    );
  };
  const rodHit = (e, x, y, r) => {
    const D = e.data;
    if (!e.aux2 || D.stag) return false;
    const rod = rodsOf(area(e)).find(p => hypot(p[0] - x, p[1] - y) < r);
    if (!rod) return false;
    D.rodT = 20;
    e.aux2 = 0;
    G.castFx('blast', rod[0], rod[1] - 20, { r: 46, color: N.yl });
    G.castSfx('zap', x, y);
    return true;
  };
  /** one blow: shadow, fall, floor, and then `down` seconds of lying there */
  const slam = function* (e, m, x, y, o = {}) {
    const r = o.r || 40;
    const w = o.wait || 0.78;
    const A = area(e);
    [x, y] = inA(A, x, y, 24).map(round);
    m.data.busy = 1;
    m.flags |= HID;
    G.setAnim(m, 1);
    G.strike({
      team: 'e',
      shape: 'circle',
      x,
      y,
      r,
      delay: w,
      active: 0.15,
      dmg: 1,
      style: 'blast',
      color: '#b8d0f8',
      src: o.src || 'a very large fist',
      sfx: 'explode',
    });
    yield* glide(m, x, y, w - 0.22);
    yield 0.07;
    G.setAnim(m, 6);
    yield 0.15;
    land(m);
    stomp(m, o.big ? 12 : 6);
    if (rodHit(e, x, y, r)) {
      stagger[BIG](e, 3.4);
      return;
    }
    if (o.hit) o.hit(x, y);
    yield o.down || 1;
    m.data.busy = 0;
    lift(m);
    yield 0.3;
  };
  const thunderAt = (x, y, e, o = {}) => {
    const t = someone(e);
    put('thunder', {
      x,
      y,
      a: G.ang(x, y, t.x, t.y) + G.R.pick([-1, 1]) * G.R.range(0.45, 1),
      gw: 0.34,
      wait: 0.04,
      r0: 20,
      s: 150 + 14 * e.data.ph,
      R: 340,
      life: 2.4,
      src: 'thunder',
      ...o,
    });
  };
  /** left, right, left, right, then both at once */
  const gFists = function* (e) {
    const D = e.data;
    const F = fists();
    const n = 4 + D.ph;
    if (F.length < 2) return;
    const gap = [0.74, 0.64, 0.56][D.ph];
    for (let i = 0; i < n; i++) {
      const m = F[i % 2];
      const t = someone(e);
      const k = i % 2 ? 0.3 : 0.12;
      hand(
        e,
        slam(e, m, t.x + (t.vx || 0) * k, t.y + (t.vy || 0) * k, {
          down: gap * 2 - 1.12 > 0.2 ? gap * 2 - 1.12 : 0.2,
          wait: 0.7,
          hit: (x, y) => {
            if (D.ph) {
              pat('fork', {
                x,
                y,
                a: G.R.range(0, TAU),
                L: 62,
                d: 1,
                delay: 0.5,
                seed: G.R.i(1, 9999),
                src: 'forked lightning',
              });
            }
            G.pat('ring', { n: 8 + 2 * D.ph, k: 'storm_hail', x, y, a: G.R.range(0, 1), s: 74, src: 'Keraunos' });
          },
        }),
      );
      yield gap;
    }
    yield 1.1;
    G.castSfx('bossRoar', e.x, e.y);
    const t = someone(e);
    for (const [i, m] of F.entries()) {
      hand(
        e,
        slam(e, m, t.x + (i ? 40 : -40), t.y, {
          r: 52,
          wait: 0.95,
          down: 2.2,
          big: 1,
          hit: (x, y) => thunderAt(x, y, e),
        }),
      );
    }
    yield 3.5;
  };
  /** SIGNATURE. He takes his head out of the picture, and then he puts it back */
  const gHead = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 1 + (D.ph > 1);
    for (let i = 0; i < n; i++) {
      D.free = 1;
      e.flags |= HID;
      G.castSfx('wind', e.x, e.y);
      G.setAnim(e, 1);
      const t = someone(e);
      const T0 = 1.25 - 0.15 * D.ph;
      yield* during(e, T0, (e, d) => {
        const [x, y] = inA(A, t.x, t.y, 40);
        const k = min(1, d * 7);
        e.x += (x - e.x) * k;
        e.y += (y - e.y) * k;
      });
      const x = round(e.x);
      const y = round(e.y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 70,
        delay: 0.84,
        active: 0.18,
        dmg: 2,
        style: 'blast',
        color: N.yl,
        src: 'a falling sky',
        sfx: 'explode',
      });
      yield 0.71;
      G.setAnim(e, 6);
      yield 0.13;
      land(e);
      stomp(e, 16);
      if (rodHit(e, x, y, 74)) {
        stagger[BIG](e, 3.8);
        yield 0;
        return;
      }
      for (let j = 0; j < 1 + D.ph; j++) {
        thunderAt(x, y, e, { wait: 0.06 + j * 0.62, r0: 44, life: 2.4 + j * 0.62 });
      }
      G.pat('ring', {
        n: 16 + 4 * D.ph,
        k: 'storm_bolt',
        x,
        y,
        a: G.R.range(0, 1),
        s: 104,
        delay: 0.1,
        src: 'Keraunos',
      });
      yield i < n - 1 ? 1.1 : 2.9;
      lift(e);
      yield 0.45;
    }
    D.free = 0;
  };
  /** both hands, one row, and you in the middle */
  const gClap = function* (e) {
    const D = e.data;
    const A = area(e);
    const F = fists();
    if (F.length < 2) return;
    for (let i = 0; i < 2 + (D.ph > 0); i++) {
      const t = someone(e);
      const y = round(G.clamp(t.y, A.y0 + 30, A.y1 - 30));
      const x = round(G.clamp(t.x, A.x0 + 70, A.x1 - 70));
      for (const m of F) {
        m.data.busy = 1;
        m.flags |= HID;
        G.setAnim(m, 0);
      }
      const f = [glide(F[0], A.x0 + 18, y, 0.4), glide(F[1], A.x1 - 18, y, 0.4)];
      hand(e, f[0]);
      hand(e, f[1]);
      G.strike({
        team: 'e',
        shape: 'rect',
        x: A.cx,
        y,
        ang: 0,
        len: A.w,
        w: 50,
        delay: 0.92,
        active: 0.2,
        dmg: 1,
        style: 'blast',
        color: '#b8d0f8',
        src: 'a thunderclap',
        sfx: 'explode',
      });
      yield 0.5;
      for (const m of F) G.setAnim(m, 4);
      yield 0.3;
      hand(e, glide(F[0], x - 22, y, 0.16));
      hand(e, glide(F[1], x + 22, y, 0.16));
      yield 0.18;
      for (const m of F) land(m);
      stomp(F[0], 9);
      G.pat('ring', { n: 14 + 2 * D.ph, k: 'storm_orb', x, y, a: G.R.range(0, 1), s: 84, src: 'Keraunos' });
      if (D.ph) {
        for (const s of [-1, 1]) {
          pat('fork', {
            x,
            y,
            a: (s * PI) / 2,
            L: 70,
            d: 2,
            delay: 0.6,
            seed: G.R.i(1, 9999),
            src: 'forked lightning',
          });
        }
      }
      yield i === 1 + (D.ph > 0) ? 1.9 : 0.85;
      for (const m of F) {
        m.data.busy = 0;
        lift(m);
      }
      yield 0.3;
    }
  };
  /** wipes half the room like a table */
  const gSweep = function* (e) {
    const D = e.data;
    const A = area(e);
    const F = fists();
    if (F.length < 2) return;
    for (let i = 0; i < 2 + (D.ph > 1); i++) {
      const t = someone(e);
      const s = i % 2;
      const m = F[s];
      const low = t.y > A.cy;
      const h = A.h * 0.5;
      const y = low ? A.y1 - h / 2 : A.y0 + h / 2;
      const n = 9;
      const w = A.w / n;
      const T0 = 0.95;
      const dt = 0.075;
      m.data.busy = 1;
      m.flags |= HID;
      G.setAnim(m, 0);
      hand(e, glide(m, s ? A.x1 - 10 : A.x0 + 10, y, 0.5));
      G.castSfx('laserCharge', e.x, e.y);
      for (let j = 0; j < n; j++) {
        const c = s ? n - 1 - j : j;
        G.strike({
          team: 'e',
          shape: 'rect',
          x: round(A.x0 + (c + 0.5) * w),
          y: round(y),
          ang: PI / 2,
          len: round(h),
          w: round(w),
          delay: T0 + j * dt,
          active: 0.13,
          dmg: 1,
          style: 'slash',
          color: '#b8d0f8',
          src: 'the back of a hand',
          sfx: j % 4 ? undefined : 'heavySlash',
          quiet: j % 4,
        });
      }
      yield T0 - 0.25;
      G.setAnim(m, 4);
      yield 0.25;
      yield* glide(m, s ? A.x0 + 40 : A.x1 - 40, y, n * dt);
      land(m);
      stomp(m, 6);
      G.pat('fan', {
        n: 9 + 2 * D.ph,
        arc: 2.2,
        k: 'storm_hail',
        x: m.x,
        y: m.y,
        a: s ? 0 : PI,
        s: 96,
        src: 'Keraunos',
      });
      hand(
        e,
        (function* () {
          yield 1.7;
          m.data.busy = 0;
          lift(m);
        })(),
      );
      yield 1.15 - 0.12 * D.ph;
    }
    yield 1.4;
  };
  /** a long breath of hail, and then he has to get his breath back */
  const gBlow = function* (e) {
    const D = e.data;
    const A = area(e);
    D.free = 1;
    G.setAnim(e, 5);
    hand(e, glide(e, A.cx, A.y0 + 34, 0.6));
    G.castSfx('wind', e.x, e.y);
    yield 0.7;
    const sp = 17;
    const w = A.w;
    let s = G.R.pick([1, -1]);
    for (let i = 0; i < 4 + D.ph; i++) {
      const sl = s * 0.55;
      const n = ceil((w + A.h * 0.55) / sp);
      pat('rain', {
        x0: A.x0,
        y0: A.y0,
        w,
        h: A.h,
        sp,
        slope: sl,
        g: G.R.i(4, n - 9),
        gw: 5,
        k: 'storm_hail',
        s: 118 + 8 * D.ph,
        src: 'hail',
        sfx: 'eshoot2',
      });
      if (i % 2) s *= -1;
      if (D.ph && i % 2) {
        const t = someone(e);
        const m = G.R.pick(fists());
        if (m && !m.data.busy) hand(e, slam(e, m, t.x, t.y, { down: 0.8 }));
      }
      yield 0.74;
    }
    yield 0.5;
    G.setAnim(e, 6);
    yield 0.13;
    land(e);
    G.castSfx('stomp', e.x, e.y);
    yield 2.7;
    lift(e);
    D.free = 0;
    yield 0.4;
  };
  enemy(FIST, {
    name: 'Fist',
    hp: 99999,
    speed: 0,
    r: 19,
    cost: 99,
    fly: true,
    heavy: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    sh: 8,
    light: 40,
    color: '#6a82bc',
    immune: ['burn', 'poison', 'stun', 'slow'],
    draw(c, e, o) {
      const b = big();
      G.draw(c, 'storm_fistart', (b ? phase(b) : 0) * 2 + (e.anim === 4 ? 1 : 0), e.x, e.y, {
        flash: o.flash,
        flip: e.aux2 > 0,
      });
      if (e.anim === 2 || e.anim === 9) {
        ringLine(c, e.x, e.y - 4, 27 + sin(e.t * 9) * 1.5, '#7dffe0', 0.75);
      }
    },
    onHurt(e, dmg, pid, ang) {
      const b = big();
      if (b && !(b.flags & INV)) G.rpc.dmg(b.id, dmg, 0, ang, 0, pid);
      return 0;
    },
  });
  const loft = (e, dt) => {
    const D = e.data;
    const A = area(e);
    if (D.on && !e.dead && !fists().length) {
      for (const s of [-1, 1]) {
        const m = G.spawnEnemy(FIST, e.x + s * 70, e.y + 30, { room: e.room });
        if (m) {
          m.spawnT = 0;
          m.aux2 = s;
          m.flags |= HID;
        }
      }
    }
    if (D.rodT > 0 && (D.rodT -= dt) <= 0) {
      e.aux2 = 1;
      G.castSfx('chime', e.x, e.y);
    }
    if (e.anim === 3 && e.at > 0.36) G.setAnim(e, D.on === 2 ? 0 : 3);
    const t = nearest(e);
    const k = min(1, dt * 2.6);
    if (!D.free && !D.stag && e.flags & HID) {
      e.x += (G.clamp(t.x * 0.6 + A.cx * 0.4, A.x0 + 60, A.x1 - 60) - e.x) * k;
      e.y += (G.clamp(t.y - 104, A.y0 - 6, A.cy) - e.y) * k;
    }
    for (const m of fists()) {
      if (m.anim === 3 && m.at > 0.36) G.setAnim(m, 0);
      if (!m.data.busy && m.flags & HID && !D.stag) {
        m.x += (G.clamp(e.x + m.aux2 * 104, A.x0 - 10, A.x1 + 10) - m.x) * k * 1.6;
        m.y += (e.y + 34 - m.y) * k * 1.6;
      }
    }
  };
  const allUp = e => {
    e.data.tok = (e.data.tok || 0) + 1;
    e.data.free = 0;
    for (const m of fists()) {
      m.data.busy = 0;
      lift(m);
    }
    lift(e);
  };
  boss(BIG, {
    floor: 5,
    name: 'Keraunos',
    title: 'The Sky That Fell',
    hp: 520,
    speed: 0,
    r: 34,
    color: '#ffe45a',
    sh: 12,
    sayY: 74,
    light: 110,
    touch: 0,
    kids: [FIST],
    start(e) {
      e.flags |= HID;
      e.aux2 = 1;
      e.data.tok = 0;
    },
    tick: loft,
    *prowl(e, t) {
      yield t;
    },
    hurt: (e, d) => d * (e.anim === 2 && !(e.flags & HID) ? 1.25 : 1),
    /* knocked silly: everything he has falls on the floor */ reset(e) {
      const D = e.data;
      const A = area(e);
      D.tok++;
      D.free = 0;
      [e.x, e.y] = inA(A, e.x, e.y, 44);
      for (const m of fists()) {
        m.data.busy = 0;
        if (D.stag) {
          [m.x, m.y] = inA(A, m.x, m.y, 26);
          m.flags &= ~HID;
          G.setAnim(m, 9);
        } else {
          lift(m);
        }
      }
    },
    wake: allUp,
    intro: function* (e) {
      const A = area(e);
      e.flags |= HID;
      e.data.free = 1;
      e.x = A.cx;
      e.y = A.y0 + 30;
      G.setAnim(e, 1);
      G.castFx('f4_cam', A.cx, A.cy, { t: 3.4 });
      yield 0.9;
      for (const [i, m] of fists().entries()) {
        m.data.busy = 1;
        m.x = A.cx + (i ? 90 : -90);
        m.y = A.cy - 20;
        G.setAnim(m, 6);
        yield 0.14;
        G.setAnim(m, 2);
        stomp(m, 9);
        yield 0.45;
      }
      G.setAnim(e, 3);
      yield 0.5;
      roar(e, '#ffe45a', 200);
      G.setAnim(e, 5);
      yield 1;
      allUp(e);
      yield 0.3;
    },
    shift: function* (e) {
      const A = area(e);
      allUp(e);
      e.data.free = 1;
      yield 0.3;
      yield* glide(e, A.cx, A.y0 + 40, 0.5);
      G.setAnim(e, 5);
      roar(e, '#ffe45a', 260);
      burst(e, ['#ffe45a', '#c890ff', '#fff'], 40, 170);
      yield 1;
      allUp(e);
      yield 0.35;
    },
    draw(c, e, o) {
      giant(c, e, phase(e), e.y, e.anim === 9 ? 2 : e.anim === 2 ? (e.at < 0.5 ? 0 : 2) : 0, { flash: o.flash });
      ringLine(c, e.x, e.y - 12, 52 + sin(e.t * 9) * 1.5, '#7dffe0', 0.7);
      dizzy(c, e, 84);
    },
    phases: [
      [gFists, gHead, gSweep, gBlow],
      [gClap, gHead, gFists, gSweep, gBlow],
      [
        gFists,
        gHead,
        function* (e) {
          yield* gSweep(e);
          yield* gClap(e);
        },
        gBlow,
        gHead,
      ],
    ],
  });
  /** what is hanging in the air is drawn over everything; its shadow is on the floor */
  const loomShade = c => {
    const e = big();
    if (!e) return;
    for (const m of [e, ...fists()]) {
      if (m.flags & HID) {
        const z = zOf(m);
        const k = max(0.35, 1 - z / 260);
        const r = m.type === BIG ? 46 : 21;
        c.globalAlpha = 0.42;
        G.pen(c).ell(m.x, m.y + 4, r * k, r * k * 0.42, '#05030e');
        c.globalAlpha = 1;
      }
    }
  };
  // Between blows he leans in: whatever part of the room you are in, his face, shoulders and fists hang at the top of your screen. Only the picture moves; the shadows and the hits stay where they are.
  const giant = (c, e, ph, y, face, o) => {
    G.draw(c, 'storm_body', ph, e.x, y, o);
    G.draw(c, 'storm_head', ph * 3 + face, e.x, y + 4 + (face === 2 ? 5 + sin(e.t * 3) : sin(e.t * 1.6) * 1.4), {
      ...o,
      rot: face === 2 ? sin(e.t * 2.1) * 0.06 : 0,
    });
  };
  const lean = (y, z, top) => {
    const w = max(0, min(1, z / 34, 1 - (z - 56) / 70));
    return w ? max(y, y + (G.cam.y - G.view.h / 2 + top - y) * w) : y;
  };
  const loom = c => {
    const e = big();
    if (!e || e.dead || !e.data) return;
    const ph = phase(e);
    const hz = zOf(e);
    const up = e.flags & HID;
    const hy = lean(e.y - hz, hz, 88);
    const L = G.locals();
    const over = (x, y, w, h) => L.some(p => abs(p.x - x) < w && p.y < y + 14 && p.y > y - h);
    const al = over(e.x, hy, 62, 78) ? 0.5 : 1;
    const R = ARM[ph];
    const F = fists()
      .filter(m => m.flags & HID)
      .map(m => {
        const z = zOf(m);
        return [m, lean(m.y - z, z, 104)];
      });
    if (up && hz < 215) {
      G.glow(c, e.x, hy - 36, 70, ph === 2 ? '#ff8a3a' : '#8a6aff', 0.2 * al);
      c.globalAlpha = al;
      for (const [m, y] of F) {
        G.limb(c, e.x + m.aux2 * 66, hy - 6, m.x, y - 32, R, null, { w: 15, w1: 13, side: m.aux2, bend: 14, plain: 1 });
      }
      c.globalAlpha = 1;
      giant(c, e, ph, hy, e.anim === 5 ? 1 : 0, { alpha: al });
      if (G.hash(floor(e.t * 7) + 'q' + e.id) % 9 === 0) {
        zig(c, e.x + rf(-46, 46), hy - 60, e.x + rf(-50, 50), hy - 10, N.yl, 1, 3);
      }
    }
    for (const [m, y] of F) {
      G.draw(c, 'storm_fistart', ph * 2 + (m.anim === 4 ? 1 : 0), m.x, y, {
        flip: m.aux2 > 0,
        alpha: over(m.x, y, 24, 40) ? 0.6 : 1,
      });
    }
  };
  const flash = { t: 0 };

  // used by the other files of this group
  Object.assign(shared, { big, rodsOf, loomShade, loom, flash });
}

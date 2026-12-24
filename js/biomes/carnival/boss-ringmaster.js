// The Last Carnival — boss: carnival_ringmaster.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const INV = 16;
  const HID = 32;
  const { sin, cos, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor6;
  const {
    area,
    live,
    someone,
    find,
    during,
    glide,
    phase,
    SET,
    put,
    dots,
    ringLine,
    inA,
    stomp,
    stagger,
    dizzy,
    boss,
    rf,
    enemy,
    stroll,
    burst,
    roar,
    arrive,
    turn,
  } = kit;
  const shared = G.kits.carnival;
  const { N, CONF, BALLS } = shared;

  // ---------- BOSS: Barnaby Last, master of the final ring

  /** a cup of the shell game. Untouchable while they move; when they stop, hit the one he is under */
  enemy('carnival_cup', {
    name: 'Cup',
    hp: 9999,
    speed: 0,
    r: 14,
    cost: 99,
    fly: true,
    heavy: true,
    anchored: true,
    noElite: true,
    touch: 0,
    barY: 9000,
    light: 46,
    color: N.rd,
    immune: ['burn', 'poison', 'stun', 'slow'],
    draw(c, e, o) {
      const z = e.anim === 1 ? min(20, e.at * 90) : e.anim === 2 ? max(0, 20 - e.at * 120) : 0;
      G.pen(c).ell(e.x, e.y + 6, 14, 5, 'rgba(0,0,0,.35)');
      G.draw(c, 'carnival_cup', 0, e.x + (e.anim === 3 ? sin(e.t * 9 + e.id) : 0), e.y - z, { flash: o.flash });
      if (e.anim === 3) ringLine(c, e.x, e.y, 20 + sin(e.t * 6) * 1.5, '#7dffe0', 0.8, 2);
    },
    onHurt(e) {
      const b = find('carnival_ringmaster');
      if (b && e.anim === 3 && !b.data.pick) b.data.pick = e.id;
      return 0;
    },
  });
  /** the floor is a wheel. It slows, it stops, and only the gold wedges are kind */
  const wheelA = q => q.a + q.v * (q.t < q.T ? q.t - (q.t * q.t) / 2 / q.T : q.T / 2);
  const wedge = (q, x, y) => floor((((((G.ang(q.x, q.y, x, y) - wheelA(q)) % TAU) + TAU) % TAU) / TAU) * 8);
  SET.wheel = {
    hit: (q, p) => {
      const u = q.t - q.T - 0.4;
      if (u < 0 || u > 0.26) return 0;
      return hypot(p.x - q.x, p.y - 3 - q.y) < 30 || !q.ok.includes(wedge(q, p.x, p.y - 3)) ? 1 : 0;
    },
    light: q => [q.x, q.y, 170],
    draw(c, q) {
      const a = wheelA(q);
      const u = q.t - q.T - 0.4;
      const hot = u > 0 && u < 0.26;
      const k = min(1, q.t * 4, max(0, (q.life - q.t) * 5));
      c.beginPath();
      c.rect(q.x0, q.y0, q.w, q.h);
      c.clip();
      for (let i = 0; i < 8; i++) {
        const ok = q.ok.includes(i);
        const a0 = a + (i * PI) / 4;
        c.beginPath();
        c.moveTo(q.x, q.y);
        c.arc(q.x, q.y, 330, a0, a0 + PI / 4);
        c.closePath();
        c.fillStyle = ok ? '#ffc83a' : hot ? (i % 2 ? '#fff' : '#ff4a5a') : i % 2 ? '#e8203a' : '#8a1a5a';
        c.globalAlpha = k * (ok ? 0.5 : hot ? 0.85 : 0.3 + 0.16 * min(1, q.t / q.T));
        c.fill();
        c.globalAlpha = k * 0.8;
        c.fillStyle = ok ? '#fff6c0' : '#3a0a1a';
        dots(c, q.x + cos(a0) * 30, q.y + sin(a0) * 30, q.x + cos(a0) * 320, q.y + sin(a0) * 320, 6, 2);
        if (ok) {
          const m = a0 + PI / 8;
          for (const r of [70, 125, 180]) {
            G.draw(c, 'bk_void_star', 1, q.x + cos(m) * r, q.y + sin(m) * r, { sx: 2, rot: q.t * 2, alpha: k });
          }
        }
      }
      c.globalAlpha = k;
      G.pen(c).disc(q.x, q.y, 30, hot ? '#fff' : '#8a1a2a');
      G.pen(c).disc(q.x, q.y, 27, hot ? '#ff4a5a' : '#c8202e');
      for (let i = 0; i < 12; i++) {
        const m = a + (i * TAU) / 12;
        c.fillStyle = (i + ((q.t * 8) | 0)) % 2 ? '#fff6c8' : '#ffb03a';
        G.dot(c, round(q.x + cos(m) * 24) - 1, round(q.y + sin(m) * 24) - 1, 3);
      }
      c.globalAlpha = 1;
    },
  };
  /** pendulums over the ring: the shadow shows the whole swing before the weight comes */
  const swingAt = (q, t) => {
    const a = q.m * sin(q.w * t + q.p);
    return [q.x + sin(a) * q.L, q.y + cos(a) * q.L];
  };
  SET.swing = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const [x, y] = swingAt(q, q.t);
      return hypot(p.x - x, p.y - 3 - y) < 19 ? 1 : 0;
    },
    draw(c, q) {
      c.fillStyle = '#ff4a6a';
      for (let i = -14; i <= 14; i++) {
        const a = (q.m * i) / 14;
        c.globalAlpha = q.t < q.wait ? 0.3 + (0.5 * q.t) / q.wait : 0.3;
        G.dot(c, round(q.x + sin(a) * q.L) - 1, round(q.y + cos(a) * q.L) - 1, 3);
      }
      const [x, y] = swingAt(q, q.t);
      c.globalAlpha = q.t < q.wait ? 0.3 : 0.5;
      G.pen(c).ell(x, y + 8, 17, 7, '#0a0410');
      c.globalAlpha = 1;
    },
    over(c, q) {
      const [x, y] = swingAt(q, q.t);
      const z = q.t < q.wait ? (1 - q.t / q.wait) * 120 : 0;
      c.fillStyle = '#c8b08a';
      dots(c, q.x, q.y - 30, x, y - 12 - z, 5, 2);
      G.draw(c, 'carnival_weight', 0, x, y - 4 - z, { rot: -q.m * sin(q.w * q.t + q.p) });
    },
  };
  /** SIGNATURE. Spin the wheel */
  const cWheel = function* (e) {
    const D = e.data;
    const A = area(e);
    yield* glide(e, A.cx, A.cy, 0.6);
    G.setAnim(e, 2);
    for (let i = 0; i < 2 + D.ph; i++) {
      const T0 = [2.15, 1.85, 1.6][D.ph];
      const k = G.R.i(0, 7);
      const ok = D.ph === 2 ? [k, (k + 3) % 8] : [k, (k + 4) % 8];
      put('wheel', {
        x: A.cx,
        y: A.cy,
        x0: A.x0,
        y0: A.y0,
        w: A.w,
        h: A.h,
        a: G.R.range(0, TAU),
        v: G.R.pick([1, -1]) * G.R.range(1, 1.7),
        T: T0,
        ok,
        life: T0 + 0.9,
        src: 'the knife wheel',
      });
      G.castSfx('gear', e.x, e.y);
      for (let u = 0, j = 0; u < T0; j++) {
        G.castSfx('tick', e.x, e.y);
        const w = 0.1 + (0.22 * u) / T0;
        if (j % 3 === 2) {
          G.pat('ring', { n: 7 + D.ph, k: BALLS[j % 3], x: e.x, y: e.y, a: j * 0.37, s: 72, src: 'Mordane' });
        }
        yield w;
        u += w;
      }
      yield max(0.05, 0.4);
      G.castSfx('explode', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 8 });
      yield 0.5;
    }
    G.setAnim(e, 0);
    yield 0.25;
  };
  /** knives that outline whoever stands still, then knives that do not */
  const cKnives = function* (e) {
    const D = e.data;
    for (let i = 0; i < 3 + D.ph; i++) {
      G.setAnim(e, 2);
      if (!i || (D.ph && i % 2 === 0)) {
        for (const p of live()) {
          const a0 = G.R.range(0, PI);
          const n = 5 + D.ph;
          for (let j = 0; j < n; j++) {
            const a = a0 + (j * TAU) / n;
            const x = p.x - sin(a) * 20 - cos(a) * 90;
            const y = p.y - 3 + cos(a) * 20 - sin(a) * 90;
            G.strike({
              team: 'e',
              shape: 'line',
              x: round(x),
              y: round(y),
              ang: G.r2(a),
              len: 180,
              w: 8,
              delay: 0.66,
              active: 0.16,
              dmg: 1,
              style: 'slash',
              color: '#dfe8f4',
              src: 'a thrown knife',
              sfx: j ? undefined : 'heavySlash',
            });
          }
        }
      }
      yield 0.68;
      const a = G.ai.aim(e, 0.1);
      G.pat('fan', {
        n: 7 + 2 * D.ph,
        arc: 1.05,
        k: 'carnival_knife',
        x: e.x,
        y: e.y - 6,
        a,
        s: 172,
        sfx: 'eshoot2',
        src: 'Mordane',
      });
      G.setAnim(e, 0);
      yield* stroll(e, 0.24, 90);
    }
  };
  const cCannon = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const [x, y] = inA(A, t.x + (t.vx || 0) * 0.3, t.y + (t.vy || 0) * 0.3, 22).map(round);
      const T0 = i ? 0.52 : 0.7;
      e.face = x > e.x ? 1 : -1;
      G.castSfx(i ? 'heavySlash' : 'explode', e.x, e.y);
      burst(e, ['#fff', '#ffc83a', '#8a8296'], 14);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 40,
        delay: T0,
        active: 0.15,
        dmg: 1,
        style: 'blast',
        color: N.go,
        src: 'a cannon',
        sfx: 'explode',
      });
      G.setAnim(e, 5);
      e.aux = T0;
      yield* glide(e, x, y, T0);
      G.setAnim(e, 1);
      stomp(e, 8);
      G.pat('ring', {
        n: 15 + 3 * D.ph,
        k: BALLS[i % 3],
        x: e.x,
        y: e.y,
        a: G.R.range(0, 1),
        s: 100,
        bounce: D.ph > 0 ? 1 : 0,
        life: 4,
        src: 'Mordane',
      });
      yield 0.14;
    }
    G.setAnim(e, 0);
    yield 0.25;
  };
  /** COUNTER: keep your eye on the cup */
  const cShells = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + (D.ph > 1);
    const xs = i => A.cx + (i - (n - 1) / 2) * 84;
    const y = A.cy - 12;
    const cups = [];
    yield* glide(e, A.cx, y, 0.5);
    for (let i = 0; i < n; i++) {
      const m = G.spawnEnemy('carnival_cup', xs(i), y, { room: e.room });
      if (m) {
        m.spawnT = 0;
        G.setAnim(m, 1);
        cups.push(m);
      }
    }
    const it = G.R.pick(cups);
    if (!it) return;
    D.pick = 0;
    e.flags |= INV;
    yield* glide(e, it.x, y + 1, 0.35);
    G.castSfx('chime', e.x, e.y);
    yield 0.75;
    cups.forEach(m => G.setAnim(m, 2));
    yield 0.2;
    e.flags |= HID;
    const T0 = [0.44, 0.36, 0.3][D.ph];
    for (let s = 0; s < 6 + 2 * D.ph; s++) {
      const [a, b] = G.R.shuffle(cups.slice());
      const ax = a.x;
      const bx = b.x;
      G.castSfx('push', a.x, a.y);
      yield* during(e, T0, (e, d, u) => {
        const k = min(1, u / T0);
        const q = k * k * (3 - 2 * k);
        const o = sin(k * PI) * 30;
        a.x = ax + (bx - ax) * q;
        b.x = bx + (ax - bx) * q;
        a.y = y + o;
        b.y = y - o;
      });
      a.x = bx;
      b.x = ax;
      a.y = b.y = y;
      if (s % 3 === 2) {
        G.pat('ring', { n: 9, k: 'carnival_corn', x: A.cx, y: A.y0 + 20, a: 0.3, s: 70, src: 'burning coals' });
      }
    }
    e.x = it.x;
    e.y = y;
    cups.forEach(m => G.setAnim(m, 3));
    G.castSfx('bell', e.x, e.y);
    let left = cups.slice();
    let won = false;
    for (let u = 0; u < 3.4 && !won; u += (yield 0) || DT) {
      if (D.pick) {
        const m = left.find(q => q.id === D.pick);
        D.pick = 0;
        if (m === it) {
          won = true;
        } else if (m) {
          left = left.filter(q => q !== m);
          G.castSfx('wrong', m.x, m.y);
          G.pat('ring', { n: 18, k: 'carnival_corn', x: m.x, y: m.y, a: 0, s: 104, src: 'the wrong cup' });
          G.killEnemy(m, 0, true);
          D.pick = 0;
        }
      }
    }
    for (const m of cups) {
      if (!m.dead) {
        burst(m, [N.rd, N.go, '#fff'], 12);
        G.killEnemy(m, 0, true);
      }
    }
    e.flags &= ~(HID | INV);
    if (won) {
      stagger.carnival_ringmaster(e, 3.6);
      yield 0;
      return;
    }
    G.setAnim(e, 1);
    roar(e, N.go, 120);
    for (let i = 0; i < 3; i++) {
      G.pat('ring', { n: 18, k: BALLS[i], x: e.x, y: e.y, a: i * 0.12, s: 74 + i * 22, src: 'Mordane' });
      yield 0.2;
    }
    G.setAnim(e, 0);
    yield 0.6;
  };
  const cSwing = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 2 + (D.ph > 0) + (D.ph > 1);
    G.setAnim(e, 2);
    G.castSfx('gear', e.x, e.y);
    for (let i = 0; i < n; i++) {
      const L = A.h * (0.62 + 0.24 * (i % 3));
      put('swing', {
        x: A.cx + (i - (n - 1) / 2) * 64,
        y: A.y0 - 50,
        L,
        m: G.r2(min(1.1, Math.asin(min(0.98, (A.w * 0.4) / L)))),
        w: 1.7 + i * 0.22 + D.ph * 0.12,
        p: i * 1.9,
        wait: 1,
        life: 7,
        src: 'a swinging blade',
      });
    }
    yield 1;
    G.setAnim(e, 0);
    for (let i = 0; i < 7; i++) {
      yield* stroll(e, 0.56, 70, 80, 140);
      G.pat('fan', {
        n: 6 + D.ph,
        arc: 1.1,
        k: BALLS[i % 3],
        x: e.x,
        y: e.y - 6,
        a: G.ai.aim(e, 0.15),
        s: 114,
        sfx: 'eshoot',
        src: 'Mordane',
      });
    }
    yield 0.3;
  };
  const cJuggle = function* (e) {
    const D = e.data;
    G.setAnim(e, 2);
    G.castSfx('laserCharge', e.x, e.y);
    yield 0.45;
    const w = G.R.pick([1, -1]);
    for (let i = 0; i < 18 + 5 * D.ph; i++) {
      G.pat('ring', {
        n: 4 + (D.ph > 0),
        k: BALLS[i % 3],
        x: e.x,
        y: e.y - 6,
        a: i * 0.29 * w,
        s: 112,
        bounce: 1,
        life: 4.2,
        sfx: i % 3 ? undefined : 'eshoot',
        src: 'Mordane',
      });
      G.ai.strafe(e, 0.13, 80, 140, 60);
      yield 0.13;
    }
    G.setAnim(e, 0);
    yield 0.35;
  };
  /** pressure that never stops while he is up: the crowd throws knives from the ringside. Quiet while he is staggered or under the cups */
  const heckle = (e, dt) => {
    const D = e.data;
    if (D.on !== 2 || D.stag || e.dead || e.flags & INV) {
      D.hk = 1.5;
      return;
    }
    if ((D.hk = (D.hk ?? 2.5) - dt) > 0) return;
    D.hk = [2.3, 1.9, 1.4][D.ph];
    const A = area(e);
    const t = someone(e);
    const side = G.R.i(0, 1);
    const u = G.R.range(0.15, 0.85);
    for (let i = 0; i < (D.ph ? 2 : 1); i++) {
      const x = side ? A.x0 + A.w * (i ? 1 - u : u) : i ? A.x1 - 6 : A.x0 + 6;
      const y = side ? (i ? A.y1 - 6 : A.y0 + 6) : A.y0 + A.h * (i ? 1 - u : u);
      G.castFx('blast', round(x), round(y), { r: 12, color: '#ff4a5a' });
      // one leads you, the other does not
      const k = i ? 0 : 0.45;
      G.pat('fan', {
        n: 5,
        arc: 0.62,
        k: 'carnival_knife',
        x: round(x),
        y: round(y),
        a: G.r2(G.ang(x, y, t.x + (t.vx || 0) * k, t.y + (t.vy || 0) * k)),
        s: 160 + 12 * D.ph,
        delay: 0.5,
        sfx: 'eshoot2',
        src: 'the crowd',
      });
    }
  };
  boss('carnival_ringmaster', {
    floor: 6,
    name: 'Mordane',
    title: 'The Last Ringmaster',
    hp: 2300,
    speed: 56,
    r: 16,
    color: '#ffc83a',
    sh: 17,
    sayY: 52,
    light: 90,
    tick: heckle,
    gaps: [0.5, 0.38, 0.26],
    kids: ['carnival_cup'],
    reset() {
      for (const m of G.enemyList.slice()) {
        if (m.type === 'carnival_cup' && !m.dead) G.killEnemy(m, 0, true);
      }
    },
    *prowl(e, t) {
      yield* stroll(e, t, 84);
    },
    intro: e => arrive(e, ['#ffc83a', '#ff4a5a', '#4ac8ff']),
    shift: e => turn(e, ['#ffc83a', '#ff4a5a', '#4ac8ff']),
    draw(c, e, o) {
      const ph = phase(e);
      const z = e.anim === 5 ? sin(min(1, e.at / (e.aux || 0.6)) * PI) * 58 : 0;
      if (z) G.pen(c).ell(e.x, e.y + 14, 13, 5, 'rgba(0,0,0,.4)');
      G.glow(c, e.x, e.y - 8 - z, 54, ph === 2 ? '#ff4a5a' : '#ffc83a', 0.24);
      G.draw(
        c,
        'carnival_ring',
        ph * 3 + (e.anim === 2 ? 2 : floor(e.t * 5) % 2),
        e.x,
        e.y - z + (e.anim === 9 ? 4 : 0),
        { ...o, rot: e.anim === 5 ? e.at * 14 * e.face : e.anim === 9 ? 0.12 * sin(e.at * 3) : 0 },
      );
      dizzy(c, e, 60);
      if (e.anim === 2 && G.frame % 3 === 0) {
        G.part({
          x: e.x + e.face * 13,
          y: e.y - 28,
          vx: rf(-40, 40),
          vy: rf(-60, -20),
          life: 0.8,
          col: G.R.pick(CONF),
          size: 2,
        });
      }
    },
    phases: [
      [cWheel, cKnives, cCannon, cShells],
      [cWheel, cSwing, cJuggle, cShells, cKnives],
      [
        function* (e) {
          yield* cCannon(e);
          yield* cJuggle(e);
        },
        cWheel,
        function* (e) {
          yield* cSwing(e);
          yield* cKnives(e);
        },
        cShells,
      ],
    ],
  });
}

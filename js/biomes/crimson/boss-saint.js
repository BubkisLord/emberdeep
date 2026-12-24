// Crimson Cathedral — boss: crimson_saint.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const INV = 16;
  const { sin, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    paint,
    area,
    live,
    someone,
    during,
    glide,
    phase,
    SET,
    put,
    unput,
    getSet,
    ringLine,
    grab,
    nearest,
    stagger,
    dizzy,
    boss,
    mess,
    rf,
  } = kit;
  const shared = G.kits.crimson;
  const { C } = shared;

  // ---------- BOSS: Saint Ceravine, the Ever-Melting

  const CR = [
    [-15, -72],
    [-9, -77],
    [-1, -80],
    [7, -77],
    [13, -72],
  ];
  paint(
    'crimson_puddle',
    66,
    26,
    3,
    (px, f) => {
      px.ell(33, 14, 31, 10, C.w0);
      px.ell(33, 13, 30 - f, 9, C.w1);
      px.ell(30, 12, 25 + f, 6, C.w2);
      px.ell(24, 10, 12, 2.4, C.w3);
      px.ell(33, 11, 8, 6, C.g1);
      px.ell(32, 10, 7, 5, C.g2);
      px(27, 10, 4, 1, '#4a2410');
      px(33, 10, 4, 1, '#4a2410');
      px(14 + f * 4, 15, 3, 2, C.w3);
      px(46 - f * 3, 13, 3, 2, C.w3);
    },
    { oy: 14 },
  );

  G.fxTypes.crimson_slam = (x, y, o) =>
    G.part({
      x,
      y,
      life: o.life,
      shape: 'fn',
      fn: (c, q) => {
        const k = q.t / q.life;
        const z = k < 0.75 ? 1 - Math.pow(k / 0.75, 4) : 0;
        G.draw(c, 'crimson_hand', 1, q.x, q.y - z * 90, {
          alpha: k > 0.85 ? (1 - k) / 0.15 : min(0.9, 0.3 + k),
          sx: o.k || 2,
          flip: !!o.flip,
        });
      },
    });

  const pool = (x, y, r, delay, t = 2.6) =>
    G.strike({
      team: 'e',
      shape: 'circle',
      x,
      y,
      r,
      delay,
      active: t,
      tick: 1,
      style: 'fire',
      color: C.amb,
      src: 'hot wax',
    });
  // moves: colossal hands slam, wipe and cup; melts and hunts; lowers a candle-snuffer over your shadow; turns the rose window so only one colour is safe.
  // COUNTER: walk the snuffer's shadow onto HER: her crown goes out.

  const follow = (q, dt, k) => {
    const p = G.player(q.pid);
    if (p && q.t < q.lock) {
      const m = min(1, dt * k);
      q.x += (p.x - q.x) * m;
      q.y += (p.y - q.y) * m;
    }
  };
  const danger = (c, q, k) => {
    c.fillStyle = '#ff2a4a';
    c.globalAlpha = 0.16 + 0.3 * k;
  };
  SET.slam = {
    step: (q, dt) => follow(q, dt, 7),
    hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.13 && abs(p.x - q.x) < 31 && abs(p.y - q.y) < 33 ? 1 : 0),
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      if (q.t < q.wait) {
        danger(c, q, k);
        c.fillRect(q.x - 30, q.y - 32, 60, 64);
        c.globalAlpha = 0.9;
        c.strokeStyle = q.t > q.lock ? '#fff' : '#ff5a6a';
        c.lineWidth = q.t > q.lock ? 2 : 1;
        c.strokeRect(round(q.x) - 29.5, round(q.y) - 31.5, 59, 63);
      }
    },
    over(c, q) {
      const u = (q.t - q.lock) / (q.wait - q.lock);
      const z =
        q.t < q.lock
          ? 74 + sin(q.t * 7) * 5
          : q.t < q.wait
            ? 74 * (1 - u * u * u) + 8 * sin(u * PI)
            : max(0, q.t - q.wait - 0.35) * 260;
      const sq = q.t > q.wait && q.t < q.wait + 0.12 ? 1.18 : 1;
      if (q.t < 0.2) c.globalAlpha = q.t * 5;
      if (q.t > q.life - 0.15) c.globalAlpha = max(0, (q.life - q.t) / 0.15);
      G.draw(c, 'crimson_hand', 1, q.x, q.y + 4 - z, { flip: !!q.flip, sx: 2.15 * sq, sy: 1.95 / sq });
    },
  };
  SET.sweep = {
    x: q =>
      q.t < q.wait
        ? q.dir > 0
          ? q.x0
          : q.x1
        : G.lerp(q.dir > 0 ? q.x0 : q.x1, q.dir > 0 ? q.x1 : q.x0, min(1, (q.t - q.wait) / q.dur)),
    hit: (q, p) =>
      q.t > q.wait && q.t < q.wait + q.dur && abs(p.x - SET.sweep.x(q)) < 20 && abs(p.y - 2 - q.y) < q.h / 2 ? 1 : 0,
    draw(c, q) {
      const x = SET.sweep.x(q);
      const k = min(1, q.t / q.wait);
      const a = q.dir > 0 ? x : q.x0;
      const w = q.dir > 0 ? q.x1 - x : x - q.x0;
      danger(c, q, k * 0.6);
      c.fillRect(a, q.y - q.h / 2, w, q.h);
      c.globalAlpha = 0.8;
      c.fillStyle = '#ff7a7a';
      for (let i = 0; i < 9; i++) {
        const u = ((i / 9 + q.t * 0.8) % 1) * w;
        const X = q.dir > 0 ? a + u : a + w - u;
        for (let j = -2; j <= 2; j++) G.dot(c, round(X - q.dir * abs(j) * 3), round(q.y + j * 3), 3);
      }
      if (q.t > q.wait) {
        c.globalAlpha = 0.5;
        c.fillStyle = C.w2;
        const L = min(abs(x - (q.dir > 0 ? q.x0 : q.x1)), 90);
        c.fillRect(q.dir > 0 ? x - L : x, q.y - q.h / 2 + 6, L, q.h - 12);
      }
    },
    over(c, q) {
      const x = SET.sweep.x(q);
      const k = q.t < q.wait ? min(1, q.t * 4) : 1;
      c.globalAlpha = k * min(1, (q.life - q.t) * 6);
      for (const j of q.h > 70 ? [-0.24, 0.24] : [0]) {
        G.draw(c, 'crimson_hand', 0, x + (q.t < q.wait ? -q.dir * 8 * sin(k * PI) : 0), q.y + j * q.h + 10, {
          rot: q.dir * 0.5,
          flip: q.dir < 0,
          sx: 1.7,
        });
      }
    },
  };
  SET.cup = {
    step(q, dt) {
      follow(q, dt, 5.5);
    },
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      if (q.t < q.wait) {
        danger(c, q, k);
        G.pen(c).disc(q.x, q.y, 25, '#ff2a4a');
        ringLine(c, q.x, q.y, 25, q.t > q.lock ? '#fff' : '#ff5a6a', 1, q.t > q.lock ? 2 : 1);
      }
    },
    over(c, q) {
      const k = q.held ? 1 : q.t < q.lock ? 0 : min(1, (q.t - q.lock) / (q.wait - q.lock));
      const g = 58 - 44 * k * k;
      const lift = q.held ? min(26, (q.t - q.wait) * 70) : 0;
      c.globalAlpha = min(1, q.t * 5, (q.life - q.t) * 5);
      for (const s of [-1, 1]) {
        G.draw(c, 'crimson_hand', 0, q.x + s * g, q.y + 8 - lift + (q.held ? sin(q.t * 30) : 0), {
          flip: s > 0,
          sx: 1.5,
          rot: -s * 0.22 * k,
        });
      }
    },
  };
  SET.snuff = {
    step: (q, dt) => {
      follow(q, dt, 2.6);
      if (!q.rang && q.t > q.wait) {
        q.rang = 1;
        G.sfx('bell', q.x, q.y);
        G.shake(9);
        G.burst(q.x, q.y, 26, ['#8a7a80', '#4a3a44', '#ffcf6a'], 90, 0.9, { size: 3 });
      }
    },
    hit: (q, p) => (q.t > q.wait && q.t < q.wait + 0.14 && hypot(p.x - q.x, p.y - 2 - q.y) < q.r ? 1 : 0),
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      c.globalAlpha = 0.3 + 0.4 * k;
      G.pen(c).ell(q.x, q.y, q.r * (1.5 - 0.5 * k), q.r * (1.5 - 0.5 * k) * 0.8, '#0a0206');
      ringLine(c, q.x, q.y, q.r, q.t > q.lock ? '#fff' : '#ff5a6a', 0.95, q.t > q.lock ? 3 : 2);
    },
    over(c, q) {
      const u = G.clamp((q.t - q.lock) / (q.wait - q.lock), 0, 1);
      const z =
        q.t < q.lock ? 104 - (26 * q.t) / q.lock : q.t < q.wait ? 78 * (1 - u * u) : max(0, q.t - q.wait - 0.4) * 300;
      c.globalAlpha = min(1, q.t * 3) * (q.t < q.lock ? 0.85 : 1);
      G.draw(c, 'crimson_snuffer', 0, q.x, q.y + 14 - z, { rot: q.t < q.lock ? sin(q.t * 3) * 0.1 : 0, sx: 1.25 });
    },
  };
  const ROSE = ['#ff4a5a', '#ffc23a', '#4a92ff'];
  SET.rose = {
    at(q) {
      const u = q.t - q.wait;
      const k = min(q.seq.length - 1, max(0, floor(u / q.beat)));
      const f = u < 0 ? 0 : u - k * q.beat;
      return { k, f, hot: u > 0 && f > q.beat - 0.3 && u < q.seq.length * q.beat, ang: q.a + q.w * q.t };
    },
    slice: (q, x, y, ang) => floor((((((Math.atan2(y - q.y, x - q.x) - ang) / TAU) * 12) % 12) + 12) % 12) % 3,
    hit(q, p) {
      const s = SET.rose.at(q);
      if (!s.hot) return 0;
      const d = hypot(p.x - q.x, p.y - q.y);
      return d > 16 && SET.rose.slice(q, p.x, p.y, s.ang) !== q.seq[s.k] ? 1 : 0;
    },
    light: q => [q.x, q.y, 200],
    draw(c, q) {
      const s = SET.rose.at(q);
      const safe = q.seq[s.k];
      const k = min(1, q.t * 2, (q.life - q.t) * 3);
      const near = max(0, s.f / (q.beat - 0.3));
      for (let i = 0; i < 12; i++) {
        const col = i % 3;
        const ok = col === safe;
        const a = s.ang + (i / 12) * TAU;
        c.beginPath();
        c.moveTo(q.x, q.y);
        c.arc(q.x, q.y, 400, a, a + TAU / 12);
        c.closePath();
        c.fillStyle = s.hot && !ok ? '#fff0e0' : ROSE[col];
        c.globalAlpha = k * (s.hot ? (ok ? 0.5 : 0.5) : ok ? 0.34 + 0.12 * sin(q.t * 8) : 0.2 - 0.1 * near);
        c.fill();
        c.globalAlpha = k * (ok ? 0.95 : 0.3);
        c.strokeStyle = ok ? '#fff' : '#1a0810';
        c.lineWidth = ok ? 2 : 1;
        c.stroke();
      }
    },
    over(c, q) {
      const s = SET.rose.at(q);
      const col = ROSE[q.seq[s.k]];
      const y = q.y - 92;
      ringLine(c, q.x, y, 15, '#fff', 1, 2);
      G.pen(c).disc(q.x, y, 13, col);
      G.glow(c, q.x, y, 40, col, 0.6);
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(q.x, y, 19, -PI / 2, -PI / 2 + TAU * min(1, s.f / (q.beat - 0.3)));
      c.stroke();
      c.lineWidth = 1;
    },
  };
  const drifty = function* (e, t, sp = 52) {
    yield* during(e, t, (e, d, u) => {
      const T0 = nearest(e);
      const a = G.ang(e.x, e.y, T0.x, T0.y);
      const D = G.dist(e.x, e.y, T0.x, T0.y);
      G.ai.go(e, a + (D < 80 ? PI * 0.75 : 0) + sin(u * 2.6 + e.id) * 1.1, sp, d);
    });
  };
  const cSlam = function* (e) {
    const D = e.data;
    const n = 3 + D.ph;
    G.setAnim(e, 1);
    for (let i = 0; i < n; i++) {
      const L = D.ph === 2 ? live() : [someone(e)];
      for (const p of L) {
        put('slam', {
          pid: p.id,
          x: p.x,
          y: p.y,
          lock: 0.75 - 0.08 * D.ph,
          wait: 1.1 - 0.08 * D.ph,
          life: 1.85,
          flip: i % 2,
          src: 'a colossal hand',
        });
      }
      yield* drifty(e, 1.1 - 0.08 * D.ph, 40);
      G.castSfx('stomp', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 8 });
      if (i === n - 1) {
        yield 0.05;
        const p = L[0];
        G.pat('ring', { n: 14, k: 'crimson_wax', x: p.x, y: p.y, a: G.R.range(0, 1), s: 62, src: 'splashed wax' });
      }
    }
    G.setAnim(e, 0);
    yield 0.5;
  };
  const cSweep = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 2 + D.ph;
    G.setAnim(e, 1);
    let s = G.R.pick([1, -1]);
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const h = 88;
      const wait = 0.9 - 0.1 * D.ph;
      const y = G.clamp(t.y, A.y0 + h / 2, A.y1 - h / 2);
      const o = { x0: A.x0 + 14, x1: A.x1 - 14, wait, dur: 1.15, life: wait + 1.3, src: 'a sweeping hand' };
      put('sweep', { ...o, y, h, dir: s });
      if (D.ph > 0 && i % 2) {
        const y2 = y > A.cy ? y - h - 46 : y + h + 46;
        if (y2 > A.y0 + 20 && y2 < A.y1 - 20) put('sweep', { ...o, y: y2, h: 60, dir: -s });
      }
      G.castSfx('wind', e.x, e.y);
      yield* drifty(e, wait + 0.75, 46);
      s = -s;
    }
    G.setAnim(e, 0);
    yield 0.6;
  };
  const cCup = function* (e) {
    const D = e.data;
    const tries = 1 + (D.ph > 0);
    G.setAnim(e, 5);
    for (let i = 0; i < tries; i++) {
      const p = nearest(e);
      if (!p.id) return;
      const lock = 1.05 - 0.1 * D.ph;
      const wait = lock + 0.34;
      const id = put('cup', { pid: p.id, x: p.x, y: p.y, lock, wait, life: wait + 0.5 });
      yield* drifty(e, wait, 34);
      G.castSfx('clink', e.x, e.y);
      const q = getSet(id);
      if (!q) return;
      const r = yield* grab(e, {
        p,
        x: q.x,
        y: q.y - 3,
        r: 24,
        secs: 1.7,
        ox: q.x - e.x,
        oy: q.y - e.y - 20,
        src: 'cupped hands',
        vy: 160,
        caught: () => {
          const h = getSet(id);
          if (h) G.cast('f4mod', id, { held: 1, life: h.t + 1.8 });
        },
      });
      unput(id);
      if (r) {
        yield 0.8;
        break;
      }
      yield 0.35;
    }
    G.setAnim(e, 0);
    yield 0.7;
  };
  const cMelt = function* (e) {
    const D = e.data;
    for (let i = 0; i < 1 + (D.ph > 0); i++) {
      G.setAnim(e, 2);
      G.castSfx('splash', e.x, e.y);
      yield 0.6;
      G.setAnim(e, 4);
      e.flags |= INV;
      let c = 0;
      let a = G.ai.aim(e);
      yield* during(e, 2.5, (e, d, u) => {
        a = G.turn(a, G.ai.aim(e), (2.3 + D.ph * 0.4) * d);
        G.ai.go(e, a, 66 + u * 26, d);
        if ((c -= d) < 0) {
          c = 0.3;
          pool(e.x, e.y, 13, 0.45, 1.8 + D.ph * 0.5);
        }
      });
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 48,
        delay: 0.75,
        style: 'blast',
        color: C.w2,
        src: 'the saint rising',
        sfx: 'splash',
      });
      yield 0.75;
      e.flags &= ~INV;
      G.setAnim(e, 3);
      G.castFx('f4_burst', e.x, e.y, { n: 44, cols: [C.w3, C.w2, C.amb], sp: 140, size: 2 });
      const g = G.ai.aim(e);
      for (const [k, s] of [
        ['crimson_wax', 62],
        ['crimson_flame', 96],
      ]) {
        G.pat('ring', { n: 18, k, x: e.x, y: e.y, a: g + PI / 18, s, src: 'the saint rising' });
      }
      yield 0.9;
    }
    G.setAnim(e, 0);
    yield 0.5;
  };
  const cSnuff = function* (e) {
    const D = e.data;
    const n = 2 + D.ph;
    G.setAnim(e, 1);
    for (let i = 0; i < n; i++) {
      const p = someone(e);
      const lock = 1.75 - 0.2 * D.ph;
      const wait = lock + 0.4;
      const id = put('snuff', {
        pid: p.id,
        x: p.x,
        y: p.y - 40,
        r: 31,
        lock,
        wait,
        life: wait + 0.65,
        src: 'an iron snuffer',
      });
      G.castSfx('gear', p.x, p.y);
      yield* during(e, wait + 0.03, (e, d) => {
        const t = p.id && !p.downed ? p : nearest(e);
        if (G.dist(e.x, e.y, t.x, t.y) > 54) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), 50, d);
      });
      const q = getSet(id);
      if (q && hypot(q.x - e.x, (q.y - e.y) * 1.1) < 29) {
        G.castFx('f4_burst', e.x, e.y - 60, { n: 40, cols: ['#8a7a80', '#4a3a44', '#c8b8b8'], sp: 70, size: 3 });
        stagger.crimson_saint(e, 3.4);
        yield 0;
        return;
      }
      yield 0.25;
    }
    G.setAnim(e, 0);
    yield 0.6;
  };
  const cRose = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    const beat = 2.05 - 0.15 * D.ph;
    yield* glide(e, A.cx, A.cy, 0.8);
    G.setAnim(e, 5);
    const seq = [];
    for (let i = 0; i < n; i++) seq.push(i ? (seq[i - 1] + G.R.i(1, 2)) % 3 : G.R.i(0, 2));
    put('rose', {
      x: e.x,
      y: e.y,
      a: G.R.range(0, 6),
      w: (G.R.chance(0.5) ? 1 : -1) * [0.09, 0.16, 0.22][D.ph],
      seq,
      beat,
      wait: 0.9,
      life: 0.9 + n * beat + 0.3,
      src: 'the wrong colour',
    });
    yield 0.9;
    for (let i = 0; i < n; i++) {
      G.castSfx('note' + (1 + seq[i] * 3), e.x, e.y);
      yield beat - 0.3;
      G.castSfx('laser', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 4 });
      yield 0.3;
    }
    G.setAnim(e, 0);
    yield 0.7;
  };
  boss('crimson_saint', {
    name: 'The Burning Saint',
    title: 'The Ever-Melting',
    hp: 1240,
    speed: 30,
    r: 20,
    color: C.w2,
    sh: 6,
    zoff: 4,
    sayY: 92,
    *prowl(e, t) {
      yield* drifty(e, t, 60);
    },
    draw(c, e, o) {
      const ph = phase(e);
      const A = e.anim;
      const y = e.y + 12;
      let k = 1;
      if (A === 2) k = max(0.12, 1 - e.at * 1.3);
      if (A === 3) k = min(1, 0.12 + e.at * 1.8);
      if (A === 9) k = 0.7 + sin(e.at * 3) * 0.03;
      const br = 1 + sin(e.t * 2) * 0.012;
      if (A !== 4) {
        const g = A === 5 ? 0.9 : 0.5;
        G.draw(c, 'crimson_rosewin', 0, e.x, y - 50 * k, { rot: e.t * 0.12, alpha: g * k, sx: 0.9 + 0.1 * k });
        G.glow(c, e.x, y - 50 * k, 60, ph === 2 ? '#ff7a2a' : '#ffb04a', (A === 5 ? 0.4 : 0.2) * k);
      }
      if (A === 4) {
        G.draw(c, 'crimson_puddle', e.t * 6, e.x, y - 4, { flash: o.flash });
        if (G.frame % 4 === 0) {
          G.part({ x: e.x + rf(-20, 20), y: y - 6, vy: -18, life: 0.5, col: C.w3, size: 2 });
        }
        return;
      }
      G.draw(c, 'crimson_saint', ph * 4 + (floor(e.t * 3) % 4), e.x + (A === 6 ? sin(e.at * 45) : 0), y, {
        flash: o.flash,
        sy: k * br,
        sx: 1 + (1 - k) * 0.35,
      });
      if (k > 0.5 && A !== 9) {
        CR.forEach(([a, b], i) => {
          G.draw(c, 'crimson_fire', e.t * 9 + i, e.x + a * (1 + (1 - k) * 0.35), y + b * k * br + 1);
        });
      }
      if (A !== 9) {
        G.glow(c, e.x, y - 78 * k, 26, '#ff8a2a', 0.35 * k);
      } else if (G.frame % 8 === 0) {
        G.part({ x: e.x + rf(-14, 14), y: y - 74 * k, vy: -16, life: 1.2, col: '#a89aa0', size: 2 });
      }
      dizzy(c, e, 66);
      if (k > 0.8) {
        const u = A === 1 || A === 5;
        const w = sin(e.t * 2.2) * 2;
        for (const s of [-1, 1]) {
          G.draw(c, 'crimson_hand', u ? 1 : 0, e.x + s * (u ? 40 : 27), y - (u ? 48 : 22) + w * s, {
            flip: s > 0,
            flash: o.flash,
            rot: u ? 0 : s * -0.35,
            sx: 0.8,
          });
        }
      }
    },
    *intro(e) {
      G.castFx('f4_cam', e.x, e.y - 20, { t: 3.6 });
      G.setAnim(e, 4);
      yield 0.8;
      G.castSfx('bell', e.x, e.y);
      yield 0.5;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y, { n: 40, cols: [C.w3, C.w2, C.amb], sp: 110, size: 2 });
      yield 0.9;
      G.setAnim(e, 5);
      for (let i = 0; i < 4; i++) {
        G.castSfx('note' + (1 + i * 2), e.x, e.y);
        yield 0.35;
      }
      G.castFx('f4_shake', e.x, e.y, { n: 6 });
      yield 0.4;
      G.setAnim(e, 0);
    },
    *shift(e, p) {
      G.setAnim(e, 6);
      0;
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 9 });
      yield 1;
      const A = area(e);
      G.setAnim(e, 2);
      yield 0.7;
      G.setAnim(e, 4);
      yield* glide(e, A.cx, A.cy - 10, 0.9);
      if (p === 2) {
        const r = e.room;
        const L = [];
        if (r && r.w) {
          for (let y = 0; y < r.h; y++) {
            for (let x = 0; x < r.w; x++) {
              if (x < 1 || y < 1 || x >= r.w - 1 || y >= r.h - 1) L.push([r.x + x, r.y + y]);
            }
          }
        }
        G.castFx('f4_ring', e.x, e.y, { b: 260, col: C.amb, size: 4, life: 0.9 });
        yield 0.5;
        mess(e, L, T.HAZ);
      }
      G.setAnim(e, 3);
      yield 0.7;
      G.setAnim(e, 0);
    },
    phases: [
      [cSlam, cMelt, cSnuff, cSweep],
      [cSlam, cCup, cRose, cSnuff, cMelt, cSweep],
      [
        function* (e) {
          yield* cSweep(e);
          yield* cSlam(e);
        },
        cRose,
        cCup,
        cSnuff,
        function* (e) {
          yield* cMelt(e);
          yield* cSlam(e);
        },
      ],
    ],
  });

  // used by the other files of this group
  Object.assign(shared, { pool });
}

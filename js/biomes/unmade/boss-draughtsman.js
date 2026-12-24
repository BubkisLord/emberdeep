// The Unmade — boss: unmade_draughtsman.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const INV = 16;
  const { sin, cos, floor, ceil, round, min, max, hypot } = Math;
  const kit = G.kits.floor6;
  const {
    area,
    someone,
    glide,
    pat,
    phase,
    SET,
    put,
    dots,
    ringLine,
    inA,
    stagger,
    dizzy,
    boss,
    rf,
    stroll,
    arrive,
    turn,
  } = kit;
  const shared = G.kits.unmade;
  const { N } = shared;

  // ---------- BOSS: the Draughtsman. A hand, a pencil, a rubber

  /** SIGNATURE. A piece of the page rubbed out: blank white, and there is nothing there to stand on */
  SET.blank = {
    hit: (q, p) =>
      q.t > q.wait &&
      q.t < q.life - 0.25 &&
      p.x > q.x + 3 &&
      p.x < q.x + q.w - 3 &&
      p.y > q.y + 2 &&
      p.y < q.y + q.h - 2
        ? 1
        : 0,
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      const off = q.t > q.life - 0.25 ? max(0, (q.life - q.t) * 4) : 1;
      if (q.t < q.wait) {
        c.globalAlpha = 0.1 + 0.2 * k;
        c.fillStyle = '#ff2a4a';
        c.fillRect(q.x, q.y, q.w, q.h);
        c.globalAlpha = 1;
      }
      const rows = ceil(q.h / 12);
      c.fillStyle = '#fffcf0';
      for (let j = 0; j < rows; j++) {
        const u = G.clamp(k * rows - j, 0, 1);
        const w = round((q.w * u * off) / 2) * 2;
        if (w <= 0) continue;
        const h = min(12, q.h - j * 12);
        c.fillRect(j % 2 ? q.x + q.w - w : q.x, q.y + j * 12, w, h);
      }
      c.fillStyle = q.t < q.wait ? '#ff3a4a' : '#1c1a2a';
      for (const [a, b, u, v] of [
        [q.x, q.y, q.x + q.w, q.y],
        [q.x + q.w, q.y, q.x + q.w, q.y + q.h],
        [q.x, q.y + q.h, q.x + q.w, q.y + q.h],
        [q.x, q.y, q.x, q.y + q.h],
      ]) {
        dots(c, a, b, u, v, 7, 2);
      }
    },
    over(c, q) {
      if (q.t > q.wait + 0.1) return;
      const rows = ceil(q.h / 12);
      const k = min(0.999, q.t / q.wait) * rows;
      const j = floor(k);
      const u = k - j;
      const x = q.x + (j % 2 ? 1 - u : u) * q.w;
      const y = q.y + j * 12 + 4;
      G.draw(c, 'unmade_eraser', 0, x, y - 6);
      if (G.frame % 2) {
        G.part({ x: x + rf(-10, 10), y: y + 6, vx: rf(-50, 50), vy: rf(-40, 0), life: 0.5, col: N.pk, size: 2 });
      }
    },
  };
  /** the pencil traces whoever is moving: your own path goes live behind you */
  SET.trace = {
    init(q) {
      q.tr = {};
      q.now = 0;
    },
    step(q) {
      q.now = q.t;
      if (q.t > q.life - 2.7) return;
      for (const p of G.players) {
        if (p.downed || p.dead) continue;
        const L = (q.tr[p.id] = q.tr[p.id] || []);
        const z = L[L.length - 1];
        if (!z || hypot(z[0] - p.x, z[1] - p.y) > 4 || q.t - z[2] > 0.14) L.push([p.x, p.y, q.t]);
        while (L.length && q.t - L[0][2] > 2.7) L.shift();
      }
    },
    hit: (q, p) =>
      (q.tr[p.id] || []).some(z => {
        const a = q.t - z[2];
        return a > 0.82 && a < 2.5 && hypot(z[0] - p.x, z[1] - p.y) < 8;
      })
        ? 1
        : 0,
    draw(c, q) {
      const me = G.locals().map(p => String(p.id));
      for (const id in q.tr) {
        const own = me.includes(id);
        const L = q.tr[id];
        for (let i = 1; i < L.length; i++) {
          const a = q.t - L[i][2];
          const hot = a > 0.82;
          if (a > 2.5 || hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) > 60) continue;
          c.globalAlpha = own ? (a > 2.2 ? (2.5 - a) * 3 : 1) : 0.3;
          c.fillStyle = hot ? '#ff2a3a' : '#5a5870';
          dots(c, L[i - 1][0], L[i - 1][1] + 3, L[i][0], L[i][1] + 3, 2, hot ? 6 : 2);
          if (hot) {
            c.fillStyle = '#ffd0c8';
            dots(c, L[i - 1][0], L[i - 1][1] + 3, L[i][0], L[i][1] + 3, 3, 2);
          }
        }
      }
      c.globalAlpha = 1;
    },
  };
  SET.blot = {
    hit: (q, p) => (q.t > q.wait && q.t < q.life - 0.3 && hypot(p.x - q.x, p.y - q.y) < q.r - 1 ? 1 : 0),
    draw(c, q) {
      const px = G.pen(c);
      if (q.t < q.wait) {
        const k = q.t / q.wait;
        ringLine(c, q.x, q.y, q.r, '#ff2a4a', 0.9, 2);
        c.globalAlpha = 0.2 + 0.3 * k;
        px.disc(q.x, q.y, q.r * k, '#ff2a4a');
        c.globalAlpha = 1;
        return;
      }
      const a = min(1, (q.life - q.t) * 3);
      const g = min(1, (q.t - q.wait) * 9);
      c.globalAlpha = a;
      px.disc(q.x, q.y, q.r * g, '#12102a');
      for (let i = 0; i < 7; i++) {
        const b = i * 0.9 + q.x;
        px.disc(q.x + cos(b) * q.r * 0.92 * g, q.y + sin(b) * q.r * 0.92 * g, 3 + (i % 3), '#12102a');
      }
      px.ell(q.x - q.r * 0.3, q.y - q.r * 0.35, q.r * 0.3, q.r * 0.14, '#4a52c8');
      c.globalAlpha = 1;
    },
  };
  const uHatch = function* (e) {
    const D = e.data;
    const A = area(e);
    const a0 = G.R.pick([PI / 4, -PI / 4, 0]);
    const sp = 27;
    const L = 540;
    G.castSfx('laserCharge', e.x, e.y);
    for (let r = 0; r < 2 + (D.ph > 0); r++) {
      G.setAnim(e, 2);
      const a = a0 + ((r % 2) * PI) / 2;
      const n = 18;
      const odd = r > 1 ? 1 : G.R.i(0, 1);
      const order = Array.from({ length: n }, (_, i) => (i % 2 === odd ? i >> 1 : -1));
      pat('lanes', {
        x: A.cx - (cos(a) * L) / 2,
        y: A.cy - (sin(a) * L) / 2,
        a,
        order,
        sp,
        len: L,
        w: 15,
        delay: 0.68,
        dt: 0.05,
        active: 0.2,
        cols: [N.i2, '#2a5ad8'],
        src: 'cross-hatching',
      });
      yield 0.86;
      G.castSfx('heavySlash', e.x, e.y);
      G.pat('fan', {
        n: 5 + 2 * D.ph,
        arc: 1,
        k: 'unmade_red',
        x: e.x,
        y: e.y,
        a: G.ai.aim(e),
        s: 112,
        sfx: 'eshoot',
        src: 'the Unmaker',
      });
      yield 0.2;
    }

    // COUNTER: the point sticks. Hit hard enough while it is stuck and it snaps
    G.setAnim(e, 3);
    D.wound = 0;
    G.castFx('f4_say', e.x, e.y, { id: e.id, txt: 'The point is stuck. Snap it!', life: 2.2 });
    for (let u = 0; u < 2.4; u += (yield 0) || DT) {
      if (D.wound > e.maxHp * 0.021) {
        G.castSfx('shatter', e.x, e.y);
        stagger.unmade_draughtsman(e, 3.4);
        yield 0;
        return;
      }
    }
    G.castSfx('stomp', e.x, e.y);
    G.setAnim(e, 0);
    G.pat('ring', {
      n: 16 + 2 * D.ph,
      k: 'unmade_dart',
      x: e.x,
      y: e.y,
      a: 0,
      s: 140,
      sfx: 'eshoot2',
      src: 'the Unmaker',
    });
    yield 0.3;
  };
  const joined = L => {
    if (!L.length) return true;
    const S = new Set(L);
    const Q = [L[0]];
    S.delete(L[0]);
    for (const k of Q) {
      for (const n of [k % 4 ? k - 1 : -1, k % 4 < 3 ? k + 1 : -1, k - 4, k + 4]) {
        if (S.has(n)) {
          S.delete(n);
          Q.push(n);
        }
      }
    }
    return !S.size;
  };
  const uRub = function* (e) {
    const D = e.data;
    const A = area(e);
    const w = A.w / 4;
    const h = A.h / 2;
    const n = 4 + D.ph;
    const gap = [0.86, 0.76, 0.68][D.ph];
    const T0 = n * gap + 2.4;
    let left = [0, 1, 2, 3, 4, 5, 6, 7];
    G.setAnim(e, 1);
    yield 0.4;
    for (let i = 0; i < n; i++) {
      const c = left.filter(k => joined(left.filter(q => q !== k)));
      const p = someone(e);
      const here = floor((p.x - A.x0) / w) + 4 * floor((p.y - A.y0) / h);
      const k = c.includes(here) && G.R.chance(0.6) ? here : G.R.pick(c);
      left = left.filter(q => q !== k);
      put('blank', {
        x: A.x0 + (k % 4) * w,
        y: A.y0 + (k >> 2) * h,
        w,
        h,
        wait: 0.92,
        life: T0 - i * gap,
        src: 'nothing at all',
      });
      G.castSfx('wind', e.x, e.y);
      yield* stroll(e, gap * 0.5, 60, 70, 130);
      G.pat('fan', {
        n: 3 + D.ph,
        arc: 0.7,
        k: i % 2 ? 'unmade_red' : 'unmade_ink',
        x: e.x,
        y: e.y,
        a: G.ai.aim(e),
        s: 102,
        sfx: 'eshoot',
        src: 'the Unmaker',
      });
      yield* stroll(e, gap * 0.5, 60, 70, 130);
    }
    for (let i = 0; i < 3; i++) {
      yield 0.42;
      const t = someone(e);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(t.x),
        y: round(t.y),
        r: 27,
        delay: 0.6,
        active: 0.14,
        dmg: 1,
        style: 'blast',
        color: N.i2,
        src: 'an iron nib',
        sfx: 'stomp',
      });
    }
    yield 0.65;
    G.castSfx('solve', e.x, e.y);
    G.setAnim(e, 0);
    yield 0.2;
  };
  const uTrace = function* (e) {
    const D = e.data;
    const T0 = 7.2 + D.ph * 0.6;
    G.setAnim(e, 1);
    G.castSfx('chime', e.x, e.y);
    yield 0.5;
    put('trace', { life: T0, src: 'your own outline' });
    for (let u = 0, i = 0; u < T0 - 1.4; i++) {
      yield* stroll(e, 0.75, 70, 90, 150);
      G.pat('ring', {
        n: 9 + 2 * D.ph,
        k: i % 2 ? 'unmade_ink' : 'unmade_red',
        x: e.x,
        y: e.y,
        a: G.ai.aim(e) + 0.3,
        s: 82 + 6 * D.ph,
        sfx: 'eshoot',
        src: 'the Unmaker',
      });
      u += 0.75;
    }
    G.setAnim(e, 0);
    yield 0.25;
  };
  const uBlots = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 8 + 3 * D.ph;
    G.setAnim(e, 2);
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const k = i % 3 ? 74 : 0;
      const a = G.R.range(0, TAU);
      const [x, y] = inA(A, t.x + (t.vx || 0) * 0.25 + cos(a) * k, t.y + (t.vy || 0) * 0.25 + sin(a) * k, 20);
      put('blot', { x, y, r: G.R.i(22, 30), wait: 0.74, life: 4.4, src: 'spilt ink' });
      if (i % 3 === 2) {
        G.castSfx('stomp', x, y);
        G.pat('ring', { n: 8, k: 'unmade_ink', x, y, a: G.R.range(0, 1), s: 80, delay: 0.74, src: 'spilt ink' });
      }
      yield 0.24;
    }
    G.setAnim(e, 0);
    yield* stroll(e, 0.6);
  };
  const uScrawl = function* (e) {
    const D = e.data;
    const A = area(e);
    for (let j = 0; j < 3 + D.ph; j++) {
      const t = someone(e);
      const a = G.R.range(0, PI);
      const n = 9;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 21;
        const v = i % 2 ? 40 : -40;
        pts.push(inA(A, t.x + cos(a) * u - sin(a) * v, t.y + sin(a) * u + cos(a) * v, 5).map(round));
      }
      G.setAnim(e, 2);
      G.castSfx('laserCharge', e.x, e.y);
      pat('path', { pts, w: 11, delay: 0.62, dt: 0.035, active: 0.2, cols: [N.red, '#8a1420'], src: 'crossing-out' });
      yield* glide(e, ...inA(A, t.x + 60 * (e.x > t.x ? 1 : -1), t.y - 40, 40), 0.5);
      yield 0.28;
      G.castSfx('heavySlash', e.x, e.y);
      G.pat('ring', { n: 9 + 2 * D.ph, k: 'unmade_red', x: e.x, y: e.y, a: G.ai.aim(e), s: 90, src: 'the Unmaker' });
    }
    G.setAnim(e, 0);
    yield 0.25;
  };
  const uSign = function* (e) {
    const A = area(e);
    const pts = [];
    for (let i = 0; i <= 42; i++) {
      const u = i / 42;
      const a = u * TAU * 3.5;
      pts.push(inA(A, A.x0 + 30 + u * (A.w - 60) + cos(a) * 34, A.cy + sin(a) * A.h * 0.33, 6).map(round));
    }
    G.setAnim(e, 2);
    G.castSfx('laserCharge', e.x, e.y);
    pat('path', { pts, w: 14, delay: 0.78, dt: 0.04, active: 0.34, cols: ['#2a3ae0', N.ink], src: 'a signature' });
    for (let i = 0; i < 4; i++) {
      yield 0.6;
      G.pat('ring', { n: 12, k: 'unmade_red', x: e.x, y: e.y, a: i * 0.2, s: 88, sfx: 'eshoot', src: 'the Unmaker' });
    }
    G.setAnim(e, 0);
    yield 0.5;
  };
  /** the nib keeps stabbing at whoever is there, whatever the hand is doing. Quiet while he is staggered or his point is stuck */
  const stab = (e, dt) => {
    const D = e.data;
    if (D.on !== 2 || D.stag || e.dead || e.flags & INV || e.anim === 3) {
      D.nb = 0.9;
      return;
    }
    if ((D.nb = (D.nb ?? 2) - dt) > 0) return;
    D.nb = [1.9, 1.4, 1][D.ph];
    const A = area(e);
    const t = someone(e);
    const first = G.R.i(0, 1);
    // later on two at a time: where you stand, and where you are going
    for (let i = 0; i < (D.ph ? 2 : 1); i++) {
      const lead = (i + first) % 2 ? 0.55 : 0;
      const [x, y] = inA(A, t.x + (t.vx || 0) * lead, t.y + (t.vy || 0) * lead, 10).map(round);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 28,
        delay: 0.62 + i * 0.16,
        active: 0.14,
        dmg: 1,
        style: 'blast',
        color: N.i2,
        src: 'an iron nib',
        sfx: 'stomp',
      });
      if (D.ph && !i) {
        G.pat('ring', {
          n: 7 + 2 * D.ph,
          k: 'unmade_dart',
          x,
          y,
          a: G.R.range(0, 1),
          s: 98,
          delay: 0.7,
          src: 'an iron nib',
        });
      }
    }
  };
  boss('unmade_draughtsman', {
    floor: 6,
    name: 'The Unmaker',
    title: 'Who Takes It Back',
    hp: 2300,
    speed: 56,
    r: 18,
    color: '#ffc83a',
    sh: 20,
    sayY: 50,
    light: 70,
    tick: stab,
    gaps: [0.5, 0.38, 0.26],
    *prowl(e, t) {
      yield* stroll(e, t, 86);
    },
    intro: e => arrive(e, ['#2a3ae0', '#ffc83a', '#1c1a2a']),
    shift: e => turn(e, ['#ff3a4a', '#2a3ae0', '#1c1a2a']),
    draw(c, e, o) {
      const st = e.anim === 3;
      const w = st ? 0 : e.anim === 2 ? sin(e.t * 26) * 3 : sin(e.t * 2) * 3;
      G.draw(
        c,
        'unmade_hand',
        st ? 2 + (floor(e.t * 8) % 2) : phase(e) ? 1 : 0,
        e.x + w + (st ? sin(e.at * 40) : 0),
        e.y + (st ? 4 : e.anim === 9 ? 6 : cos(e.t * 2.6) * 3 - 3),
        { flash: o.flash, rot: e.anim === 9 ? 0.3 : e.anim === 2 ? sin(e.t * 13) * 0.12 : 0 },
      );
      if (st) {
        ringLine(c, e.x - 24, e.y + 26, 10 + sin(e.t * 9) * 2, '#0ab8a0', 1, 2);
        G.glow(c, e.x - 24, e.y + 24, 14, '#ff6a3a', 0.7);
      }
      dizzy(c, e, 54);
      if (!kit.all().some(q => q.k === 'blank' && q.t < q.wait)) {
        G.draw(c, 'unmade_eraser', 0, e.x + 46, e.y - 14 + sin(e.t * 1.6) * 5, { flash: o.flash });
      }
      if (e.anim === 2 && G.frame % 3 === 0) {
        G.part({ x: e.x - 24, y: e.y + 22, vx: rf(-30, 30), vy: rf(-10, 20), life: 0.5, col: N.ink, size: 2 });
      }
    },
    phases: [
      [uHatch, uBlots, uTrace, uRub],
      [uRub, uScrawl, uHatch, uTrace, uBlots],
      [
        function* (e) {
          yield* uScrawl(e);
          yield* uBlots(e);
        },
        uRub,
        function* (e) {
          yield* uSign(e);
          yield* uHatch(e);
        },
        uTrace,
      ],
    ],
  });
}

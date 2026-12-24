// storm — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const { max, floor, round, abs, sin, cos, hypot } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    sfx,
    rnd,
    foes,
    hit,
    blast,
    def,
    shade,
    ringD,
    disc,
    dial,
    P,
    bx,
    colLane,
    LOWT,
    laneWarn,
    DEEP,
  } = kit;

  // ============================================================ THUNDERHEAD — lightning looks for people who stand still
  const COPR = ['#6a2e1c', '#c0683a', '#ffa86a'];
  P(
    'ltrod',
    14,
    34,
    1,
    px => {
      px(6, 4, 2, 24, COPR[1]);
      px(6, 4, 1, 24, COPR[2]);
      px.disc(7, 3, 3, COPR[2]);
      px(6, 1, 1, 2, '#fff');
      for (const y of [10, 15, 20]) {
        px(3, y, 8, 2, '#4aa88a');
        px(3, y, 8, 1, '#a0f0d0');
      }
      bx(px, 2, 28, 10, 5, COPR);
    },
    { oy: 29 },
  );
  P(
    'fan',
    24,
    26,
    1,
    px => {
      bx(px, 9, 17, 6, 7, DEEP);
      bx(px, 5, 23, 14, 3, DEEP);
      px.disc(12, 9, 9, DEEP[0]);
      px.disc(12, 9, 8, '#0e1220');
    },
    { oy: 21 },
  );
  P(
    'blade',
    17,
    17,
    1,
    px => {
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3;
        px.disc(8.5 + cos(a) * 4, 8.5 + sin(a) * 4, 3, COPR[1]);
        px.disc(8.5 + cos(a) * 5, 8.5 + sin(a) * 5, 1.6, COPR[2]);
      }
      px.disc(8.5, 8.5, 2, '#fff0c8');
    },
    { outline: false },
  );
  P(
    'leyden',
    14,
    20,
    2,
    (px, f) => {
      bx(px, 2, 5, 10, 13, ['#2a4a7a', '#4a7ac0', '#a8d8ff']);
      px(2, 12, 10, 6, COPR[1]);
      px(2, 12, 10, 1, COPR[2]);
      px(5, 2, 4, 3, COPR[0]);
      px.disc(7, 2, 2, COPR[2]);
      px.line(5, 7, 8, 9, f ? '#fff' : '#ffe95a');
      px.line(8, 9, 6, 11, f ? '#ffe95a' : '#fff');
    },
    { oy: 15 },
  );
  const bolt = (r, x, y, d, foe, rad, pid, o = {}) =>
    blast(r, {
      shape: 'circle',
      x,
      y,
      r: rad,
      delay: d,
      active: 0.16,
      dmg: 1,
      foe,
      st: { stun: 0.8 },
      pid,
      style: 'none',
      bm: 'bolt',
      el: 'shock',
      src: 'lightning',
      sfx: 'zap',
      ...o,
    });
  def('ltrod', {
    nm: 'Lightning Rod',
    tip: 'Shoot it: calls the sky down on everything round it',
    r: 7,
    solid: true,
    block: true,
    light: 40,
    cd: 7,
    go(o, a) {
      sfx('laserCharge', o);
      bolt(o.room, o.x, o.y, 0.75, 46, 54, a.pid);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_ltrod', 0, x, y);
      if (!o.s.cd) G.glow(c, x, y - 26, 10 + sin(o.t * 6) * 2, '#ffe95a', 0.4);
      dial(c, o, x, y + 6, 7, '#ffe95a');
    },
  });
  def('fan', {
    nm: 'Cloud Fan',
    tip: 'Turn it on: blows foes and shots the way you face',
    r: 9,
    solid: true,
    block: true,
    verb: 'Turn on',
    cd: 9,
    go(o, a) {
      G.setObj(o, { a: G.r2(a.ang) });
      sfx('wind', o);
      G.start(
        (function* () {
          for (let i = 0; i < 8 && live(o.room); i++) {
            for (const e of foes(o.room, e => !G.enemies[e.type].anchored)) {
              if (G.dist(e.x, e.y, o.x, o.y) < 130 && abs(G.angDiff(a.ang, G.ang(o.x, o.y, e.x, e.y))) < 0.6) {
                hit(e, 5, { kb: 260, a: a.ang, st: { slow: 0.6 }, pid: a.pid });
              }
            }
            for (const d of [30, 66, 102]) G.clearBullets(o.x + cos(a.ang) * d, o.y + sin(a.ang) * d, 26);
            yield 0.3;
          }
        })(),
      );
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 2.4;
      shade(c, x, y + 4, 11);
      G.draw(c, 'bm_fan', 0, x, y);
      G.draw(c, 'bm_blade', 0, x, y - 12, { rot: o.t * (on ? 26 : 1.4) });
      if (on) {
        const a = o.s.a || 0;
        c.fillStyle = '#cfe4ff';
        for (let i = 0; i < 16; i++) {
          const q = (G.time * 2 + i * 0.19) % 1;
          const v = ((i % 5) - 2) * (6 + q * 16);
          const d = 14 + q * 112;
          c.globalAlpha = 0.8 * (1 - q);
          const X = x + cos(a) * d - sin(a) * v;
          const Y = y + sin(a) * d + cos(a) * v;
          for (let j = 0; j < 5; j++) G.dot(c, X + cos(a) * j * 2, Y + sin(a) * j * 2, 2);
        }
        c.globalAlpha = 1;
      }
      dial(c, o, x, y + 7, 9, '#cfe4ff');
    },
  });
  def('leyden', {
    nm: 'Leyden Jar',
    tip: 'Burst it: the charge jumps from foe to foe',
    r: 7,
    solid: true,
    block: true,
    light: 34,
    hp: 4,
    brk(o) {
      sfx('zap', o);
      let x = o.x;
      let y = o.y;
      const seen = new Set();
      const L = [[round(x), round(y - 6)]];
      for (let i = 0; i < 6; i++) {
        const e = foes(o.room, e => !seen.has(e.id) && G.dist(e.x, e.y, x, y) < 110).sort(
          (a, b) => G.dist(a.x, a.y, x, y) - G.dist(b.x, b.y, x, y),
        )[0];
        if (!e) break;
        seen.add(e.id);
        hit(e, 34 - i * 3, { st: { stun: 1 } });
        x = e.x;
        y = e.y;
        L.push([round(x), round(y)]);
      }
      if (L.length > 1) G.cast('bm_arc', L);
      G.castFx('bm_puff', o.x, o.y, { c: ['#a8d8ff', '#ffe95a'], s: 90 });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 8);
      G.draw(c, 'bm_leyden', floor(o.t * 6 + o.id), x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  const jag = (c, x0, y0, x1, y1, w = 7) => {
    const n = max(2, round(hypot(x1 - x0, y1 - y0) / 11));
    const px = G.pen(c);
    let X = x0;
    let Y = y0;
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      const x = i === n ? x1 : x0 + (x1 - x0) * k + rnd(-w, w);
      const y = i === n ? y1 : y0 + (y1 - y0) * k + rnd(-w, w);
      px.line(X, Y, x, y, '#ffd84a', 3);
      px.line(X, Y, x, y, '#fff', 1);
      X = x;
      Y = y;
    }
  };
  G.rpc.bm_arc = L => {
    for (let i = 1; i < L.length; i++) {
      const [a, b] = L[i - 1];
      const [d, e] = L[i];
      G.part({
        x: a,
        y: b,
        life: 0.35,
        shape: 'fn',
        fn: (c, q) => {
          c.globalAlpha = 1 - q.t / q.life;
          jag(c, a, b, d, e);
          c.globalAlpha = 1;
        },
      });
    }
  };
  B.storm = {
    rule: 'Keep moving',
    tip: 'Stand still and lightning finds you. It finds foes beside you, too',
    col: '#ffe95a',
    warn: 'The front is moving in. Follow the gaps',
    snd: 'explode',
    items: [
      ['ltrod', 2, 2, { gap: 4 }],
      ['fan', 1, 1, { gap: 4 }],
      ['leyden', 2, 3],
    ],
    all(o, dt) {
      const r = o.room;
      for (const p of G.players) {
        if (p.dead || p.downed || !G.inRoom(r, p.x, p.y)) {
          p.bmV = 0;
          continue;
        }
        const m = hypot(p.x - (p.bmX || 0), p.y - (p.bmY || 0)) / max(dt, 0.001) > 22;
        p.bmX = p.x;
        p.bmY = p.y;
        p.bmStill = m ? 0 : (p.bmStill || 0) + dt;
        p.bmV = G.clamp((p.bmV || 0) + (p.bmStill > 0.16 ? 0.5 : -1.1) * dt, 0, 1);
        if (p.bmV >= 1) {
          p.bmV = 0;
          if (G.isHost()) bolt(r, p.x, p.y, 0.7, 40, 34, p.id);
        }
      }
    },
    *event(o, r) {
      const n = max(6, round(r.w / 3.5));
      const d = R.pick([0, 1]);
      for (let b = 0; b < 2 && live(r); b++) {
        for (let i = 0; i < n + 1; i++) {
          const L = [];
          const a = (d + b) % 2 ? n - 1 - i : i;
          for (const j of [a, (a + (n >> 1)) % n]) {
            if (j >= 0 && j < n) L.push(j);
          }
          for (const j of new Set(L)) {
            blast(r, {
              shape: 'rect',
              ...colLane(r, j, n),
              delay: 0.95,
              active: 0.18,
              dmg: 1,
              foe: 26,
              st: { stun: 0.5 },
              style: 'none',
              bm: 'sheet',
              src: 'the front',
              sfx: 'zap',
            });
          }
          yield 0.42;
        }
        yield 0.6;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'sheet') laneWarn(c, s, '#ffe95a');
        if (s.bm === 'bolt' && s.t < s.delay) {
          const k = s.t / s.delay;
          disc(c, s.x, s.y, s.r, '#ff2a4a', 0.16);
          disc(c, s.x, s.y, s.r * k, '#ff2a4a', 0.22);
          ringD(c, s.x, s.y, s.r, '#ffe95a', 0.9, 0);
        }
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.t > s.delay) {
          if (s.bm === 'bolt') {
            jag(c, s.x + 20, s.y - 190, s.x, s.y, 9);
            disc(c, s.x, s.y, s.r, '#fff6b0', 0.5);
          }
          if (s.bm === 'sheet') {
            for (const v of [-0.25, 0.25]) {
              jag(c, s.x + v * s.w, s.y - s.len / 2 - 20, s.x + v * s.w, s.y + s.len / 2, 6);
            }
          }
        }
      }
      for (const p of G.players) {
        if (p.bmV > 0.25 && !p.dead && live(o.room)) {
          const x = round(p.x);
          const y = round(p.y);
          if (p.local) {
            c.fillStyle = '#0b0910';
            c.fillRect(x - 9, y - 25, 18, 4);
            c.fillStyle = p.bmV > 0.75 && G.frame % 8 < 4 ? '#fff' : '#ffe95a';
            c.fillRect(x - 8, y - 24, round(16 * p.bmV), 2);
          }
          if (G.frame % 5 === 0) {
            G.part({ x: x + rnd(-6, 6), y: y - rnd(0, 14), life: 0.15, col: '#ffe95a', size: 2 });
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.rect(mx + s * 8 - 1, my - 2, 3, 1, LOWT);
          c.rect(mx + s * 8 - 1, my + 2, 3, 1, LOWT);
          c.mark('ltrod', mx + s * 8, my);
          c.mark('leyden', mx + s * 3, 3);
          c.mark('leyden', mx + s * 3, c.h - 4);
        }
        c.mark('fan', mx, my - 3);
      },
    },
  };
}

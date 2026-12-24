// sands — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, max, round, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    DX,
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    ctlOf,
    sx,
    W,
    foes,
    folk,
    ground,
    light,
    hit,
    blast,
    def,
    toppler,
    shade,
    ringD,
    disc,
    dial,
    since,
    wait,
    P,
    bx,
    lee,
  } = kit;

  // ============================================================ SANDGLASS TOMB — half the room is running late
  const SAND = ['#8a5a34', '#d8ac68', '#f8dc9a'];
  const TEAL = ['#14566a', '#2fd0bc', '#a8ffe4'];
  P(
    'column',
    20,
    34,
    2,
    (px, f) => {
      if (f) {
        px(1, 26, 18, 7, SAND[0]);
        px(2, 26, 16, 5, SAND[1]);
        px(2, 26, 16, 1, SAND[2]);
        px(5, 28, 10, 2, SAND[0]);
        return;
      }
      bx(px, 3, 5, 14, 25, SAND);
      px(1, 0, 18, 6, SAND[1]);
      px(1, 0, 18, 2, SAND[2]);
      px(1, 28, 18, 5, SAND[0]);
      px(1, 28, 18, 1, SAND[2]);
      px(3, 9, 14, 2, TEAL[1]);
      px(3, 22, 14, 2, TEAL[1]);
      px(8, 13, 4, 7, SAND[0]);
      px(9, 14, 2, 2, TEAL[2]);
    },
    { oy: 27 },
  );
  P(
    'obelisk',
    18,
    44,
    2,
    (px, f) => {
      for (let j = 0; j < 38; j++) {
        const w = 4 + j * 0.18;
        px(9 - w, j + 3, w * 2, 1, SAND[1]);
        px(9 - w, j + 3, 2, 1, SAND[2]);
        px(9 + w - 2, j + 3, 2, 1, SAND[0]);
      }
      px(7, 0, 4, 4, '#ffd84a');
      px(8, 0, 1, 3, '#fff');
      for (let i = 0; i < 4; i++) {
        px(7, 12 + i * 6, 4, 1, TEAL[0]);
        px(8, 14 + i * 6, 2, 2, TEAL[1]);
      }
      px(0, 40, 18, 4, SAND[0]);
      px(0, 40, 18, 1, SAND[2]);
      if (f) px.line(4, 22, 14, 26, SAND[0], 2);
    },
    { oy: 40 },
  );
  P(
    'plate',
    24,
    20,
    2,
    (px, f) => {
      bx(px, 0, 0, 24, 20, f ? [SAND[0], '#b08a50', '#c8a060'] : SAND);
      bx(px, 4, 3, 16, 13, f ? ['#6a4428', '#8a6038', '#a87a48'] : ['#a87a48', '#c89a5a', '#fff0c0']);
      px(9, 6, 6, 6, f ? '#ff5a3a' : TEAL[1]);
      px(11, 7, 2, 4, '#1c1026');
      px(10, 8, 4, 2, '#1c1026');
    },
    {},
  );
  P(
    'turnglass',
    22,
    30,
    1,
    px => {
      px(1, 0, 20, 4, '#c8902a');
      px(1, 0, 20, 1, '#ffe08a');
      px(1, 26, 20, 4, '#a8701c');
      px(1, 26, 20, 1, '#ffd05a');
      px(2, 4, 2, 22, '#a8701c');
      px(18, 4, 2, 22, '#7a4c14');
      for (let j = 0; j < 11; j++) {
        const w = 7 - j * 0.55;
        px(11 - w, 4 + j, w * 2, 1, '#8ae0e0');
        px(11 - w, 25 - j, w * 2, 1, '#8ae0e0');
      }
      px(6, 8, 10, 3, '#ffd96a');
      px(8, 11, 6, 2, '#ffd96a');
      px(10, 13, 2, 9, '#fff0c4');
      px(6, 22, 10, 4, '#ffd96a');
      px(6, 5, 1, 4, '#fff');
    },
    { oy: 15 },
  );
  def('column', {
    nm: 'Sinking Column',
    tip: 'Cover that comes and goes as the hours turn',
    r: 8,
    solid: o => o.s.u === 1,
    may: 1,
    block: o => o.s.u === 1,
    init(o) {
      if (o.s.u == null) o.s.u = 1;
    },
    upd(o, dt) {
      const q = ctlOf(o.room);
      if (!q) return;
      const w = q.s.side ^ (o.s.q || 0) ? 1 : 0;
      if (w === o.s.u) return;
      if (w) {
        if (folk(o.room).some(p => near(p, o, 17))) return;
        for (const e of foes(o.room, e => near(e, o, 16))) {
          hit(e, 20, { kb: 260, a: G.ang(o.x, o.y, e.x, e.y + 0.1), st: { stun: 0.8 } });
        }
      }
      G.setObj(o, { u: w });
      if (o.id % 3 === 0) sfx('crumble', o);
      G.castFx('dust', o.x, o.y + 4);
    },
    on(o, q) {
      if (q.u != null) o.st = o.t;
    },
    draw(c, o, x, y) {
      const k = min(1, (o.t - (o.st == null ? -9 : o.st)) / 0.4);
      const z = o.s.u ? 1 - k : k;
      const H = 26;
      if (z >= 1) return G.draw(c, 'bm_column', 1, x, y);
      shade(c, x, y + 4, 10);
      const s = G.sprites.bm_column;
      const im = s.frames[0];
      const h = round(s.h - H * z);
      c.drawImage(im, 0, 0, s.w, h, x - s.ox, y - s.oy + s.h - h, s.w, h);
    },
  });
  toppler('obelisk', {
    nm: 'Leaning Obelisk',
    tip: 'One push and it falls. Mind which way',
    r: 8,
    spr: 'bm_obelisk',
    len: 58,
    w: 22,
    dmg: 48,
    src: 'an obelisk',
  });
  def('plate', {
    nm: 'Buried Trap',
    tip: 'Goes off under anything that steps on it. Lure them',
    r: 11,
    flat: true,
    cd: 4,
    shot: true,
    go(o, a) {
      sfx('click', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 28,
        delay: 0.65,
        dmg: 1,
        foe: 36,
        kb: 120,
        st: { stun: 0.5 },
        pid: a.pid,
        style: 'blast',
        color: '#f2d58e',
        src: 'a four-thousand-year-old grudge',
        sfx: 'explode',
      });
    },
    upd(o) {
      if (!o.s.cd && [...folk(o.room).filter(p => !(p.dashT > 0)), ...foes(o.room, ground)].some(q => near(q, o, 12))) {
        G.objTypes.bm_plate.goNow(o, {});
      }
    },
    draw(c, o, x, y) {
      G.draw(c, 'bm_plate', o.s.cd ? 1 : 0, x, y);
    },
  });
  def('turnglass', {
    nm: 'Great Hourglass',
    tip: 'Turn it: slow time swaps sides, and shots in it stop',
    r: 8,
    solid: true,
    block: true,
    light: 50,
    verb: 'Turn',
    cd: 9,
    go(o) {
      const q = ctlOf(o.room);
      if (!q) return false;
      q.turn = 12;
      G.setObj(q, { side: q.s.side ? 0 : 1, w: 0 });
      sfx('chime', o);
      G.clearBullets(
        cx(o.room) + (q.s.ax ? 0 : ((q.s.side ? 1 : -1) * W(o.room)) / 4),
        cy(o.room) + (q.s.ax ? ((q.s.side ? 1 : -1) * sx(o.room)) / 4 : 0),
        110,
      );
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 14, 10);
      G.draw(c, 'bm_turnglass', 0, x, y, { rot: k < 0.6 ? (k / 0.6) * PI : 0.001 });
      dial(c, o, x, y + 17, 9, '#2fd0bc');
    },
  });
  def('sinkhole', {
    nm: 'Sand Plug',
    tip: 'Break it: the floor drains, dragging foes in',
    r: 9,
    flat: true,
    shotEl: 1,
    er: 9,
    cd: 13,
    light: 20,
    go(o, a) {
      o.pull = 4.5;
      o.pid = a.pid;
      sfx('wind', o);
    },
    el(o, el, q) {
      G.objTypes.bm_sinkhole.goNow(o, { pid: q.pid });
    },
    upd(o, dt) {
      if (!(o.pull > 0)) return;
      o.pull -= dt;
      for (const e of foes(o.room, e => near(e, o, 66) && light(e))) {
        const a = G.ang(e.x, e.y, o.x, o.y);
        if (G.dist(e.x, e.y, o.x, o.y) > 6) {
          G.move(e, cos(a) * 62 * dt, sin(a) * 62 * dt, min(7, e.r), false);
        }
      }
      if (G.frame % 30 === 0) {
        for (const e of foes(o.room, e => near(e, o, 30))) hit(e, 9, { st: { slow: 1 }, pid: o.pid });
      }
    },
    all(o, dt) {
      if (o.s.cd && o.t - o.kt < 4.5) {
        for (const p of G.locals()) {
          if (near(p, o, 60) && !(p.dashT > 0)) {
            const a = G.ang(p.x, p.y, o.x, o.y);
            G.move(p, cos(a) * 34 * dt, sin(a) * 34 * dt, 4, false);
          }
        }
      }
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 4.5;
      if (on) {
        const u = min(1, k * 3) * min(1, (4.5 - k) * 3);
        for (let i = 5; i > 0; i--) disc(c, x, y, i * 12 * u, i % 2 ? '#a87a48' : '#c89a5a', 0.55);
        disc(c, x, y, 7 * u, '#2a1420', 0.9);
        c.fillStyle = '#fff0c0';
        for (let i = 0; i < 16; i++) {
          const q = (G.time * 0.8 + i / 16) % 1;
          const a = i * 2.4 + q * 5;
          const d = 60 * (1 - q) * u;
          c.fillRect(x + cos(a) * d, y + sin(a) * d, 2, 1);
        }
      } else {
        G.pen(c).ell(x, y, 11, 8, SAND[0]);
        G.pen(c).ell(x, y - 1, 10, 7, o.s.cd ? '#9a7040' : SAND[1]);
        if (!o.s.cd) {
          ringD(c, x, y - 1, 6, TEAL[1], 0.9, 0);
          c.fillStyle = '#1c1026';
          c.fillRect(x - 1, y - 3, 2, 5);
        }
      }
    },
  });
  const slowHalf = (o, x, y) => {
    const r = o.room;
    const h = o.s.ax ? (y > cy(r) ? 1 : 0) : x > cx(r) ? 1 : 0;
    return h === o.s.side;
  };
  B.sands = {
    rule: 'Half the room is running late',
    tip: 'In the teal half, foes and their shots crawl. It swaps when the glass turns',
    col: '#a8ffe4',
    warn: 'Sandstorm! Stay close to what you can see',
    snd: 'wind',
    items: [
      ['turnglass', 1, 1],
      ['column', 3, 4, { s: R => ({ q: R.i(0, 1) }) }],
      ['obelisk', 1, 2],
      ['plate', 2, 2],
      ['sinkhole', 1, 1, { gap: 4 }],
    ],
    start: r => ({ side: R.i(0, 1), ax: r.w > 20 ? 0 : 1, w: 0, st: 0 }),
    begin(o) {
      o.turn = 11;
    },
    host(o, dt) {
      if ((o.turn -= dt) <= 0) {
        if (o.s.w) {
          G.setObj(o, { side: o.s.side ? 0 : 1, w: 0 });
          o.turn = 11;
          sfx('chime', { x: cx(o.room), y: cy(o.room) });
        } else {
          G.setObj(o, { w: 1 });
          o.turn = 1.2;
        }
      }
      if (G.frame % 12 === 0) {
        for (const e of foes(o.room, e => slowHalf(o, e.x, e.y))) G.addStatus(e, 'slow', 0.3);
      }
    },
    all(o, dt) {
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && slowHalf(o, b.x, b.y) && G.inRoom(o.room, b.x, b.y)) {
          const k = 0.52;
          b.x -= cos(b.a) * b.s * dt * k;
          b.y -= sin(b.a) * b.s * dt * k;
          b.life += dt * k;
          b.t -= dt * k;
          if (b.acc) b.s -= b.acc * dt * k;
          if (b.w) b.a -= b.w * dt * k;
        }
      }
      for (const p of G.locals()) {
        if (G.inRoom(o.room, p.x, p.y)) {
          if (slowHalf(o, p.x, p.y) && p.slowMul == null) p.slowMul = 0.86;
          if (o.s.st === 2 && !(p.dashT > 0) && !p.downed && !lee(p.x, p.y, o.s.wd || 0)) {
            G.move(p, DX[o.s.wd || 0] * 24 * dt, 0, 4, false);
          }
        }
      }
    },
    *event(o, r) {
      G.setObj(o, { st: 1, wd: R.pick([0, 2]) });
      if (!(yield* wait(r, 1.5))) return;
      G.setObj(o, { st: 2 });
      yield* wait(r, 6.5);
      if (live(r)) G.setObj(o, { st: 0 });
    },
    under(c, o, r) {
      const u = min(1, since(o, 'side') * 2.5);
      const s = o.s.side;
      const ax = o.s.ax;
      const x = r.x * 16;
      const y = r.y * 16;
      const w = W(r);
      const h = sx(r);
      const X = ax ? x : x + (s ? w / 2 : 0);
      const Y = ax ? y + (s ? h / 2 : 0) : y;
      const w2 = ax ? w : w / 2;
      const h2 = ax ? h / 2 : h;
      c.globalAlpha = 0.2 * u;
      c.fillStyle = '#2fd0bc';
      c.fillRect(X, Y, w2, h2);
      if (o.s.w && G.frame % 16 < 8) {
        c.globalAlpha = 0.13;
        c.fillRect(ax ? x : x + (s ? 0 : w / 2), ax ? y + (s ? 0 : h / 2) : y, w2, h2);
      }
      c.globalAlpha = 0.8;
      c.fillStyle = '#a8ffe4';
      if (ax) {
        for (let i = 0; i < w; i += 8) c.fillRect(x + i, y + h / 2, 4, 1);
      } else {
        for (let i = 0; i < h; i += 8) c.fillRect(x + w / 2, y + i, 1, 4);
      }
      for (let i = 0; i < 12; i++) {
        const q = (G.time * 0.12 + i * 0.37) % 1;
        c.globalAlpha = 0.7 * sin(q * PI) * u;
        c.fillRect(X + (((i * 71) % 100) / 100) * w2, Y + (1 - q) * h2, 2, 2);
      }
      c.globalAlpha = 1;
    },
    veil(c, o, r) {
      const s = o.s.st;
      if (!s && since(o, 'st') > 1) return;
      const u =
        s === 1
          ? min(1, since(o, 'st') / 1.5) * 0.45
          : s === 2
            ? min(1, 0.45 + since(o, 'st'))
            : max(0, 1 - since(o, 'st'));
      const x = r.x * 16;
      const y = r.y * 16 - 24;
      const w = W(r);
      const h = sx(r) + 24;
      const d = o.s.wd ? -1 : 1;
      c.fillStyle = '#a8743a';
      c.globalAlpha = 0.16 * u;
      c.fillRect(x, y, w, h);
      for (const R0 of [96, 72]) {
        c.globalAlpha = 0.4 * u;
        c.beginPath();
        c.rect(x, y, w, h);
        const L = G.locals().filter(p => !p.dead);
        if (L.length === 1) c.arc(L[0].x, L[0].y - 4, R0 + sin(G.time * 2) * 3, 0, TAU);
        c.fill('evenodd');
      }
      c.globalAlpha = 1;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      for (let i = 0; i < 60; i++) {
        const v = ((i * 41) % 100) / 100;
        const q = (G.time * (0.8 + (i % 5) * 0.2) + i * 0.173) % 1;
        c.globalAlpha = (0.3 + (i % 3) * 0.15) * u;
        c.fillStyle = i % 3 ? '#f2d58e' : '#8a5a34';
        c.fillRect(
          d > 0 ? x + q * w : x + w - q * w,
          y + v * h + sin(G.time * 3 + i) * 4,
          12 + (i % 4) * 6,
          1 + (i % 2),
        );
      }
      c.restore();
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        let k = 0;
        for (let x = 4; x < c.w - 3; x += 5) {
          for (const y of [4, c.h - 5]) c.mark('column', x, y, { q: k++ % 2 });
        }
        c.mark('turnglass', mx, (c.h >> 1) - 2);
        c.mark('plate', mx - 4, c.h >> 1);
        c.mark('plate', mx + 4, c.h >> 1);
        c.mark('obelisk', 6, c.h >> 1);
        c.mark('obelisk', c.w - 7, c.h >> 1);
      },
    },
  };
}

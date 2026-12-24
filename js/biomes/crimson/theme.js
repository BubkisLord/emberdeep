// Crimson Cathedral — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const DT = G.DT;
  const PI = Math.PI;
  const { sin, cos, abs, floor, round, min } = Math;
  const kit = G.kits.floor4;
  const { paint, TILE, hsh, oval, poly, deco4, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook } =
    kit;
  const shared = G.kits.crimson;
  const { C, cLip } = shared;

  const cDecor = deco4('crimson_dec', [
    px => {
      px(4, 9, 2, 1, C.r3);
      px(5, 8, 1, 1, C.r2);
      px(10, 5, 2, 1, C.r2);
      px(11, 6, 1, 1, C.r1);
      px(8, 12, 1, 1, C.r3);
    },
    px => {
      px.ell(8, 9, 5, 3, C.w0);
      px.ell(8, 8.5, 4, 2.4, C.w1);
      px(7, 4, 3, 5, C.w2);
      px(7, 4, 1, 5, C.w3);
      px(8, 3, 1, 1, '#2a1010');
    },
    px => {
      poly(
        px.x,
        [
          [3, 5],
          [12, 3],
          [14, 11],
          [5, 13],
        ],
        '#d8c8a0',
      );
      for (let i = 0; i < 3; i++) px(5 + (i % 2), 6 + i * 2, 6, 1, '#8a7a60');
      px(8, 5, 1, 3, C.r2);
      px(5, 13, 9, 1, '#140a12');
    },
    px => {
      oval(px, 8, 8, 6, 6, C.g0);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        px.disc(8 + cos(a) * 3.4, 8 + sin(a) * 3.4, 1.6, '#5a2030');
      }
      px(7, 7, 2, 2, C.g1);
    },
    px => {
      px(5, 3, 7, 10, '#1a0d16');
      px(4, 3, 7, 9, C.r1);
      px(4, 3, 1, 9, C.r2);
      px(7, 4, 1, 2, C.g2);
      px(6, 6, 3, 2, C.g2);
    },
  ]);
  const abyss = wrapCanvas(256, (x, n) => {
    const R = G.rng('abyss');
    const px = G.pen(x);
    px(0, 0, n, n, '#0e0409');
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 3; k++) {
        const X = i * 52 + (k % 2) * 26;
        const Y = k * 86;
        px(X + 6, Y + 14, 14, 50, '#1a0812');
        px.ell(X + 13, Y + 14, 7, 9, '#1a0812');
        px(X + 8, Y + 16, 10, 46, '#240c18');
        px(X + 12, Y + 8, 2, 54, '#1a0812');
      }
    }
    for (let i = 0; i < 60; i++) {
      const a = R.i(2, n - 3);
      const b = R.i(2, n - 3);
      px(a, b, 1, 1, R.pick(['#ff9a3a', '#7a2a1a', '#ffd86a']));
    }
    for (let i = 0; i < 16; i++) {
      const a = R.i(4, n - 5);
      const b = R.i(6, n - 5);
      px(a - 1, b - 1, 3, 3, '#6a2414');
      px(a, b - 1, 1, 2, '#ffc04a');
      px(a, b + 1, 1, 3, C.w1);
    }
  });
  // ---------- theme
  const gust = () => {
    const t = G.time % 3;
    return t < 1.05 ? sin((t / 1.05) * PI) : 0;
  };
  const shaft = G.canvas(150, 270);
  {
    const x = shaft.getContext('2d');
    const px = G.pen(x);
    for (let y = 0; y < 270; y += 2) {
      const a = 0.5 * (1 - y / 270);
      x.globalAlpha = a;
      const o = floor(y * 0.3);
      px(o, y, 22, 2, '#ff9a5a');
      px(o + 22, y, 6, 2, '#ff5a6a');
      px(o + 32, y, 14, 2, '#ffd08a');
    }
  }
  G.themes.crimson = {
    id: 'crimson',
    name: 'Crimson Cathedral',
    subtitle: 'The candles are still lit.',
    floor: 4,
    void: '#0a0409',
    edge: '#7a4c20',
    dark: 0.38,
    darkCol: '#12020a',
    sight: 128,
    tiles: {
      floor: 'crimson_floor',
      wallTop: 'crimson_top',
      wallFace: 'crimson_face',
      pit: 'crimson_pit',
      haz: 'crimson_haz',
      spec: 'crimson_spec',
      low: 'crimson_low',
      crack: 'crimson_crack',
      door: 'crimson_door',
    },
    specDir: true,
    decor: cDecor,
    decorDensity: 9,
    props: [
      { type: 'crimson_candles', weight: 5 },
      { type: 'crimson_urn', weight: 3 },
      { type: 'crimson_lectern', weight: 2 },
    ],
    enemies: ['crimson_wick', 'crimson_cantor', 'crimson_censer', 'crimson_glazier', 'crimson_sexton'],
    miniboss: 'crimson_organist',
    boss: 'crimson_saint',
    bosses: ['crimson_saint', 'crimson_confessor'],
    hazardStyle: { haz: 0.55, spec: 0.7, pit: 0.45, low: 0.9 },
    music: { root: 45, scale: 'harmonic', bpm: 96, mood: 'cathedral' },
    // HAZ: molten wax — slows, then scalds if you linger. SPEC: processional carpet — the organ breathes and the whole rug pushes you along
    onTile(p, t, m) {
      if (t === T.HAZ) {
        p._wax = G.time - (p._waxAt || 0) > 0.15 ? 0 : (p._wax || 0) + DT;
        p._waxAt = G.time;
        p.slowMul = 0.62;
        if (p._wax > 0.4) {
          p._wax = -0.5;
          G.damagePlayer(p, 1, 'molten wax');
        }
        return;
      }
      const k = 10 + 78 * gust();
      const a = ((m || 0) * PI) / 2;
      return { x: cos(a) * k, y: sin(a) * k };
    },
    drawTile(c, x, y, t, m) {
      if (t !== T.SPEC) {
        c.drawImage(G.sprites.crimson_haz.frames[floor(G.time * 4 + (hsh(x, y) % 4)) % 4], x * 16, y * 16);
        for (const [dx, dy, a, b, w, h] of [
          [0, -1, 0, 0, 16, 1],
          [-1, 0, 0, 0, 1, 16],
          [1, 0, 15, 0, 1, 16],
          [0, 1, 0, 15, 16, 1],
        ]) {
          if (G.tile(x + dx, y + dy) !== T.HAZ) {
            c.fillStyle = '#7a3a1e';
            c.fillRect(x * 16 + a, y * 16 + b, w, h);
          }
        }
        return true;
      }
      const X = x * 16;
      const Y = y * 16;
      const on = gust() > 0.15;
      const k = floor(G.time * 6 + (m % 2 ? y : x) * (m > 1 ? 1 : -1)) % 3;
      c.save();
      c.translate(X + 8, Y + 8);
      c.rotate((m * PI) / 2);
      c.drawImage(G.sprites.crimson_spec.frames[on && ((k % 3) + 3) % 3 === 0 ? 1 : 0], -8, -8);
      c.restore();
      c.fillStyle = C.g2;
      const f = G.floor;
      if (G.tile(x, y - 1) !== T.SPEC) {
        c.fillRect(X, Y + 1, 16, 1);
      }
      if (G.tile(x, y + 1) !== T.SPEC) {
        c.fillRect(X, Y + 14, 16, 1);
      }
      if (G.tile(x - 1, y) !== T.SPEC) c.fillRect(X + 1, Y, 1, 16);
      if (G.tile(x + 1, y) !== T.SPEC) c.fillRect(X + 14, Y, 1, 16);
      return true;
    },
    drawUnder(c) {
      emblem(c, 'crimson_emblem', 0.5);
      blitPit(c, [[abyss, 0.6, 0, -1.5]], cLip);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, i] of shared.panes) {
        if (abs(x - G.cam.x) < 280 && abs(y - G.cam.y + 20) < 190) {
          G.draw(c, 'crimson_cast' + i, 0, x, y, { alpha: 0.2 + 0.04 * sin(G.time + x) });
        }
      }
      c.restore();
    },
    update(dt) {
      camStep(dt);
      shared.watch();
      ambient(7, dt, (x, y) =>
        G.part({
          x,
          y,
          vx: rf(-4, 4),
          vy: rf(-16, -7),
          life: rf(1.2, 2.6),
          col: G.R.pick(['#ff9a3a', '#ffcf6a', '#c8502a']),
        }),
      );
      ambient(2.2, dt, (x, y) => {
        const s = Math.random() * 6;
        G.part({
          x,
          y,
          vx: 9,
          vy: 13,
          life: 3,
          shape: 'fn',
          fn: (c, q) => {
            c.globalAlpha = min(1, (q.life - q.t) * 2) * min(1, q.t * 3);
            c.fillStyle = '#e04a52';
            const X = round(q.x + sin(q.t * 3 + s) * 7);
            const Y = round(q.y);
            c.fillRect(X, Y, sin(q.t * 5 + s) > 0 ? 3 : 2, 2);
            c.fillStyle = '#ff9a90';
            c.fillRect(X, Y, 1, 1);
            c.globalAlpha = 1;
          },
        });
      });
    },
    drawOver(c, ox, oy) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.075;
      for (let i = -1; i < 4; i++) {
        c.drawImage(shaft, ox + ((((i * 190 - ox * 0.35) % 760) + 760) % 760) - 150, oy);
      }
      c.restore();
      drawTalk(c);
    },
    lights: () =>
      shared.panes
        .filter(q => abs(q[0] - G.cam.x) < 280 && abs(q[1] - G.cam.y) < 180)
        .map(q => ({ x: q[0] + 4, y: q[1] + 14, r: 28 })),
  };
  const DGL = ['#7a1a30', '#8a5a1c', '#24583c', '#2a4478', '#5a2a70'];
  const DGh = ['#9a3040', '#a87a34', '#34704c', '#3c5c94', '#74408c'];
  paint(
    'crimson_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      const x = px.x;
      px.disc(O, O, 99, C.g0);
      px.disc(O, O, 97, '#1a0a14');
      [
        [70, 94, 24, 0.11, 0],
        [44, 67, 12, 0.2, 0.5],
        [18, 41, 12, 0.19, 0],
      ].forEach(([r0, r1, n, w, o], k) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + o) / n) * TAU;
          const q = (R, t) => [O + cos(a + t) * R, O + sin(a + t) * R];
          const g = (i + k) % 5;
          poly(x, [q(r0, -w * 0.8), q(r1 - 5, -w), q(r1, 0), q(r1 - 5, w), q(r0, w * 0.8)], DGL[g]);
          poly(x, [q(r0 + 2, -w * 0.6), q(r1 - 6, -w * 0.75), q(r1 - 6, -w * 0.2), q(r0 + 2, -w * 0.2)], DGh[g]);
        }
        oval(px, O, O, r1 + 1.5, r1 + 1.5, C.g0, 0, 2);
      });
      px.disc(O, O, 16, C.g0);
      px.disc(O, O, 14, '#7a1a30');
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        px.disc(O + cos(a) * 8, O + sin(a) * 8, 3, '#a87a34');
      }
      px.disc(O, O, 4, C.g2);
    },
    { outline: false },
  );
  paint('crimson_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0e0409'), TILE);
  hook('crimson');
}

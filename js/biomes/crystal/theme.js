// Prism Dream — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const { sin, cos, abs, floor, round, min } = Math;
  const kit = G.kits.floor4;
  const { paint, TILE, oval, poly, deco4, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook } = kit;
  const shared = G.kits.crystal;
  const { Q, RAIN, qLip, bloom } = shared;

  const qDecor = deco4('crystal_dec', [
    px => {
      poly(
        px.x,
        [
          [4, 12],
          [6, 6],
          [8, 12],
        ],
        Q.pk,
      );
      px(5, 9, 1, 3, '#ffe0f4');
      poly(
        px.x,
        [
          [8, 12],
          [10, 8],
          [12, 12],
        ],
        Q.cy,
      );
      px(9, 10, 1, 2, '#fff');
      px(3, 12, 10, 1, '#5a50a4');
    },
    px => {
      for (let i = 0; i < 5; i++) {
        px.disc(8 + cos((i * TAU) / 5) * 3, 8 + sin((i * TAU) / 5) * 3, 1.8, i % 2 ? '#d4a8ff' : '#ffc0e8');
      }
      px(7, 7, 2, 2, Q.ye);
    },
    px => {
      px(4, 5, 1, 1, '#fff');
      px(11, 9, 1, 1, '#fff');
      px(10, 9, 3, 1, Q.cy2);
      px(11, 8, 1, 3, Q.cy2);
      px(6, 12, 1, 1, Q.pk2);
    },
    px => {
      oval(px, 8, 8, 5, 5, '#a8f0ff');
      oval(px, 8, 8, 3, 3, '#ffb8e4');
      px(6, 5, 2, 1, '#fff');
    },
    px => {
      px.ell(8, 9, 6, 3, '#b8b0ee');
      px.ell(6, 7, 3, 2.6, '#cfc8fa');
      px.ell(10, 7, 3, 2, '#cfc8fa');
      px(5, 6, 2, 1, '#eee8ff');
    },
  ]);
  const dream = wrapCanvas(256, (x, n) => {
    const R = G.rng('dream');
    const px = G.pen(x);
    const rows = [
      '#ffb8d8',
      '#ffc4d8',
      '#ffd0dc',
      '#f4c8ec',
      '#dcbcf6',
      '#c4b8fa',
      '#b0c8fc',
      '#a4dcfc',
      '#b0c8fc',
      '#c4b8fa',
      '#dcbcf6',
      '#f4c8ec',
    ];
    for (let y = 0; y < n; y++) {
      for (let k = 0; k < 1; k++) {
        const i = (y / n) * rows.length;
        const fr = i % 1;
        const dith = y % 4 < fr * 4 ? 1 : 0;
        px(0, y, n, 1, rows[(floor(i) + dith) % rows.length]);
      }
    }
  });
  const clouds = wrapCanvas(256, (x, n) => {
    const R = G.rng('clouds');
    const px = G.pen(x);
    for (let i = 0; i < 13; i++) {
      const cx = R.i(0, n);
      const cy = R.i(16, n - 24);
      const w = R.i(14, 30);
      for (const o of [-n, 0, n]) {
        px.ell(cx + o, cy + 4, w, 6, '#c8a8f0');
        for (let k = -2; k < 3; k++) {
          px.disc(cx + o + k * w * 0.32, cy - (2 - abs(k)) * 3, 8 - abs(k) * 1.5, '#f0dcff');
        }
        px.ell(cx + o, cy + 2, w - 2, 5, '#f0dcff');
        for (let k = -1; k < 2; k++) px.disc(cx + o + k * w * 0.3 - 2, cy - 5 + abs(k) * 3, 5, '#fff');
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = R.i(3, n - 4);
      const b = R.i(3, n - 4);
      px(a - 1, b, 3, 1, '#fff');
      px(a, b - 1, 1, 3, '#fff');
    }
  });
  const bT = i => {
    const t = bloom.get(i);
    return t == null ? 9 : G.time - t;
  };
  // ---------- theme
  const caust = G.canvas(300, 300);
  {
    const x = caust.getContext('2d');
    const px = G.pen(x);
    RAIN.forEach((c, i) => {
      for (let y = 0; y < 300; y++) px(20 + i * 13 + y * 0.45, y, 13, 1, c);
    });
  }
  G.themes.crystal = {
    id: 'crystal',
    name: 'Prism Dream',
    subtitle: 'It is still asleep.',
    floor: 4,
    void: '#2a2060',
    edge: '#a8f0ff',
    dark: 0.16,
    darkCol: '#2a1060',
    sight: 140,
    pitEdge: '#6a5ab8',
    tiles: {
      floor: 'crystal_floor',
      wallTop: 'crystal_top',
      wallFace: 'crystal_face',
      pit: 'crystal_pit',
      haz: 'crystal_haz',
      spec: 'crystal_spec',
      low: 'crystal_low',
      crack: 'crystal_crack',
      door: 'crystal_door',
    },
    decor: qDecor,
    decorDensity: 9,
    props: [
      { type: 'crystal_cluster', weight: 5 },
      { type: 'crystal_chime', weight: 2 },
      { type: 'crystal_lamp', weight: 3 },
    ],
    enemies: ['crystal_jelly', 'crystal_prismite', 'crystal_glass', 'crystal_hobby', 'crystal_bee'],
    miniboss: 'crystal_kaleido',
    boss: 'crystal_oneira',
    bosses: ['crystal_oneira', 'crystal_adagio'],
    hazardStyle: { haz: 0.55, spec: 0.8, pit: 0.7, low: 0.7 },
    music: { root: 57, scale: 'wholetone', bpm: 112, mood: 'dream' },
    onTile(p, t) {
      if (t === T.HAZ) {
        const b = bT(floor(p.y / 16) * G.floor.w + floor(p.x / 16));
        if (b > 0.55 && b < 1.1) G.damagePlayer(p, 1, 'a shardbloom');
        return;
      }
      return { x: p.vx * 0.42, y: p.vy * 0.42 };
    }, // mirror tiles: you glide 40% faster
    drawTile(c, x, y, t) {
      const X = x * 16;
      const Y = y * 16;
      if (t === T.HAZ) {
        const b = bT(y * G.floor.w + x);
        c.drawImage(
          G.sprites.crystal_haz.frames[b < 0.55 ? ((b * 12) % 2 < 1 ? 1 : 0) : b < 1.1 ? 2 : b < 1.35 ? 3 : 0],
          X,
          Y,
        );
        return true;
      }
      c.drawImage(G.sprites.crystal_spec.frames[0], X, Y);
      c.fillStyle = '#fff';
      if (G.tile(x, y - 1) !== T.SPEC) c.fillRect(X, Y, 16, 1);
      if (G.tile(x - 1, y) !== T.SPEC) c.fillRect(X, Y, 1, 16);
      c.fillStyle = '#7a8ae0';
      if (G.tile(x, y + 1) !== T.SPEC) c.fillRect(X, Y + 15, 16, 1);
      if (G.tile(x + 1, y) !== T.SPEC) c.fillRect(X + 15, Y, 1, 16);
      return true;
    },
    drawUnder(c) {
      emblem(c, 'crystal_emblem', 0.6);
      blitPit(
        c,
        [
          [dream, 0.8, 0, 0],
          [clouds, 0.55, 5, 0],
        ],
        qLip,
      ); // true reflections in the mirror tiles
      for (const p of G.players) {
        if (p.dead) continue;
        const tx = floor(p.x / 16);
        const ty = floor(p.y / 16);
        let any = false;
        c.save();
        c.beginPath();
        for (let j = 0; j < 3; j++) {
          for (let i = -1; i < 2; i++) {
            if (G.tile(tx + i, ty + j) === T.SPEC) {
              c.rect((tx + i) * 16, (ty + j) * 16, 16, 16);
              any = true;
            }
          }
        }
        if (any) {
          c.clip();
          c.translate(round(p.x), round(p.y) + 5);
          c.scale(1, -1);
          c.globalAlpha = 0.42;
          G.drawPlayerSprite(c, p, 0, -5);
        }
        c.restore();
      }
    },
    update(dt) {
      camStep(dt);
      const f = G.floor;
      for (const p of G.players) {
        if (!p.dead && !p.downed && !(p.dashT > 0)) {
          const i = floor(p.y / 16) * f.w + floor(p.x / 16);
          if (f.tiles[i] === T.HAZ && bT(i) > 1.9) {
            bloom.set(i, G.time);
            G.sfx('ice', p.x, p.y);
          }
        }
      }
      ambient(6, dt, (x, y) =>
        G.part({
          x,
          y,
          vx: rf(-5, 5),
          vy: rf(-10, -4),
          life: rf(1, 2.2),
          col: G.R.pick(RAIN),
          size: Math.random() < 0.3 ? 2 : 1,
        }),
      );
      ambient(1.6, dt, (x, y) => {
        const r = floor(rf(2, 5));
        G.part({
          x,
          y,
          vx: 5,
          vy: -11,
          life: 3,
          shape: 'fn',
          fn: (c, q) => {
            c.globalAlpha = 0.75 * min(1, (q.life - q.t) * 3);
            c.strokeStyle = floor(q.t * 2) % 2 ? '#ffd0f0' : '#c8f8ff';
            c.beginPath();
            c.arc(round(q.x + sin(q.t * 2) * 5) + 0.5, round(q.y) + 0.5, r, 0, TAU);
            c.stroke();
            c.fillStyle = '#fff';
            c.fillRect(round(q.x + sin(q.t * 2) * 5) - 1, round(q.y) - 1, 1, 1);
            c.globalAlpha = 1;
          },
        });
      });
    },
    drawOver(c, ox, oy) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        c.globalAlpha = 0.055 + 0.02 * sin(G.time * 0.7 + i * 2);
        c.drawImage(caust, ox + ((((i * 330 + G.time * 6 - ox * 0.4) % 780) + 780) % 780) - 300, oy);
      }
      c.restore();
      drawTalk(c);
    },
  };
  paint(
    'crystal_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      const x = px.x;
      const S1 = ['#c88ad0', '#9a8ae8', '#7aaae0', '#8ac8d0', '#a8a0f0', '#d89ac8'];
      px.disc(O, O, 99, '#b0a8ec');
      px.disc(O, O, 96, '#7a72c0');
      [
        [92, 12, 0, 0.26],
        [74, 12, 0.5, 0.25],
        [54, 6, 0, 0.5],
        [40, 6, 0.5, 0.5],
        [24, 6, 0, 0.5],
      ].forEach(([r, n, o, w], k) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + o) / n) * TAU;
          const q = (R, t) => [O + cos(a + t) * R, O + sin(a + t) * R];
          poly(x, [q(r, 0), q(r * 0.7, w * 0.8), q(r * 0.45, 0)], S1[(i + k) % 6]);
          poly(x, [q(r, 0), q(r * 0.7, -w * 0.8), q(r * 0.45, 0)], S1[(i + k + 1) % 6]);
          px.line(...q(r * 0.45, 0), ...q(r, 0), '#d8d0ff');
        }
      });
      px.disc(O, O, 7, '#e8e0ff');
    },
    { outline: false },
  );
  paint('crystal_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#dcbcf6'), TILE);
  hook('crystal');
}

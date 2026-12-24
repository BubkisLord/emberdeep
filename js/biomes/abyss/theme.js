// Sunken Trench — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { sin, cos, min } = Math;
  const kit = G.kits.floor5;
  const { paint, oval, poly, deco4, find, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook } = kit;
  const shared = G.kits.abyss;
  const { N, lip } = shared;

  const dec = deco4('abyss_dec', [
    px => {
      px.ell(8, 9, 5, 3, '#0d2832');
      poly(
        px.x,
        [
          [8, 4],
          [13, 11],
          [3, 11],
        ],
        '#d89a7a',
      );
      px(8, 5, 1, 6, '#a05a4a');
      px(6, 8, 1, 3, '#a05a4a');
      px(10, 8, 1, 3, '#a05a4a');
    },
    px => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU - PI / 2;
        px.line(8, 8, 8 + cos(a) * 5, 8 + sin(a) * 5, '#e07a4a', 2);
      }
      px(7, 7, 2, 2, '#ffc890');
    },
    px => {
      px(3, 6, 1, 8, '#2a7a5a');
      px(5, 3, 1, 11, '#3a9a6a');
      px(7, 7, 1, 7, '#2a7a5a');
      px(6, 5, 1, 2, '#3a9a6a');
    },
    px => {
      px(3, 9, 9, 3, '#5a3a2a');
      px(3, 9, 9, 1, '#8a5a3a');
      px(5, 7, 1, 2, '#5a3a2a');
      px(12, 10, 2, 1, '#5a3a2a');
    },
    px => {
      px(5, 10, 2, 2, '#ffd86a');
      px(8, 11, 2, 1, '#c08a2a');
      px(9, 8, 2, 2, '#ffd86a');
      px(6, 7, 1, 1, '#fff');
    },
  ]);
  const deep = wrapCanvas(256, (x, n) => {
    const R = G.rng('trench');
    const px = G.pen(x);
    x.fillStyle = '#020a14';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 40; i++) {
      px.ell(R.i(30, n - 30), R.i(20, n - 20), R.i(12, 30), R.i(5, 12), R.pick(['#04141f', '#061c2a', '#082636']));
    }
    for (let i = 0; i < 70; i++) {
      px(R.i(0, n - 1), R.i(0, n - 1), 1, 1, R.pick(['#2a8a9a', '#1a5a6a', '#6af0e0']));
    }
  });
  const glows = wrapCanvas(192, (x, n) => {
    const R = G.rng('trenchfish');
    const px = G.pen(x);
    for (let i = 0; i < 12; i++) {
      const a = R.i(10, n - 14);
      const b = R.i(8, n - 8);
      const c = R.pick(['#6af0e0', '#ff9ad0', '#8ac8ff']);
      px(a, b, 4, 2, c);
      px(a - 2, b - 1, 1, 1, c);
      px(a - 2, b + 2, 1, 1, c);
      px(a - 1, b, 1, 2, c);
      px(a + 3, b, 1, 1, '#fff');
    }
  });
  // ---------- theme
  let dim = 0;
  G.themes.abyss = {
    id: 'abyss',
    name: 'Sunken Trench',
    subtitle: 'No light has reached this far.',
    floor: 5,
    void: '#020a12',
    edge: '#2a6472',
    dark: 0.5,
    darkCol: '#01060f',
    sight: 116,
    tiles: {
      floor: 'abyss_floor',
      wallTop: 'abyss_top',
      wallFace: 'abyss_face',
      pit: 'abyss_pit',
      haz: 'abyss_haz',
      spec: 'abyss_spec',
      low: 'abyss_low',
      crack: 'abyss_crack',
      door: 'abyss_door',
    },
    decor: dec,
    decorDensity: 9,
    props: [
      { type: 'abyss_glow', weight: 5 },
      { type: 'abyss_amph', weight: 4 },
      { type: 'abyss_chest', weight: 1 },
    ],
    enemies: ['abyss_lantern', 'abyss_puffer', 'abyss_jelly', 'abyss_crab', 'abyss_eel'],
    miniboss: 'abyss_diver',
    boss: 'abyss_leviathan',
    bosses: ['abyss_leviathan'],
    hazardStyle: { haz: 0.4, spec: 0.5, pit: 0.8, low: 0.6 },
    music: { root: 43, scale: 'dorian', bpm: 84, mood: 'deep' },
    onTile(p, t) {
      if (t === T.HAZ) {
        G.damagePlayer(p, 1, 'a sea urchin');
      } else if (t === T.SPEC) p.slowMul = 1.25;
    },
    drawUnder(c) {
      emblem(c, 'abyss_emblem', 0.75);
      blitPit(
        c,
        [
          [deep, 0.75, 2, -1],
          [glows, 0.5, 6, 0],
        ],
        lip,
      );
    },
    update(dt) {
      camStep(dt);
      const b = find('abyss_leviathan');
      dim += ((b && b.anim === 6 ? 1 : 0) - dim) * min(1, dt * 3);
      this.dark = 0.5 + 0.42 * dim;
      ambient(10, dt, (x, y) =>
        G.part({
          x,
          y,
          vx: rf(-4, 4),
          vy: rf(-22, -9),
          life: rf(1.4, 2.8),
          col: G.R.pick(['#8ae8e0', '#2a8a9a', '#d8fff4']),
          size: Math.random() < 0.25 ? 2 : 1,
        }),
      );
    },
    drawOver(c) {
      drawTalk(c);
    },
    lights: () => [],
  };
  paint(
    'abyss_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      px.disc(O, O, 98, '#0f2e3c');
      oval(px, O, O, 97, 97, '#8a5a3a', 0, 2);
      oval(px, O, O, 92, 92, N.d, 0, 1);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const r = i % 2 ? 60 : 86;
        poly(
          px.x,
          [
            [O + cos(a - 0.13) * 30, O + sin(a - 0.13) * 30],
            [O + cos(a) * r, O + sin(a) * r],
            [O + cos(a + 0.13) * 30, O + sin(a + 0.13) * 30],
          ],
          i % 2 ? '#174656' : '#1f5a66',
        );
      }
      for (let i = 0; i < 260; i++) {
        const a = i * 0.05;
        const r = 4 + i * 0.1;
        px(O + cos(a) * r, O + sin(a) * r, 2, 2, i % 9 < 5 ? '#c08a4a' : '#8a5a3a');
      }
    },
    { outline: false },
  );
  hook('abyss');
}

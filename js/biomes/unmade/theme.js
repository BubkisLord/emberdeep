// The Unmade — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const { sin, cos } = Math;
  const kit = G.kits.floor6;
  const { paint, oval, deco4, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook } = kit;
  const shared = G.kits.unmade;
  const { N, lip } = shared;

  const dec = deco4('unmade_dec', [
    px => {
      oval(px, 8, 8, 5, 5, N.i3);
      px(6, 6, 1, 1, N.i3);
      px(10, 6, 1, 1, N.i3);
      px.line(6, 10, 10, 10, N.i3);
    },
    px => {
      for (let i = 0; i < 4; i++) px(4 + i * 2, 7 + (i % 2) * 2, 3, 1, N.pk);
      px(6, 11, 2, 1, '#c86a80');
    },
    px => {
      px.line(3, 8, 12, 8, N.red);
      px.line(9, 5, 12, 8, N.red);
      px.line(9, 11, 12, 8, N.red);
    },
    px => {
      px.ell(8, 8, 4, 3, '#2a2c4c');
      px(12, 5, 1, 1, '#2a2c4c');
      px(4, 12, 2, 1, '#2a2c4c');
    },
    px => {
      px(4, 11, 8, 1, N.i3);
      px.line(4, 11, 8, 4, N.i3);
      px.line(8, 4, 12, 11, N.i3);
    },
  ]);
  const blankPg = wrapCanvas(256, (x, n) => {
    const R = G.rng('blank');
    const px = G.pen(x);
    x.fillStyle = '#fffcf0';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 16; i++) {
      const a = R.i(20, n - 40);
      const b = R.i(20, n - 30);
      for (let k = 0; k < 5; k++) px.line(a + k * 4, b + 10, a + k * 4 + 6, b, '#ece4cc');
    }
    for (let i = 0; i < 9; i++) {
      oval(px, R.i(30, n - 30), R.i(30, n - 30), R.i(8, 20), R.i(6, 16), '#e4dac0');
    }
  });
  // ---------- theme. HAZ = angry red scribble; SPEC = wet ink
  G.themes.unmade = {
    id: 'unmade',
    name: 'The Unmade',
    subtitle: 'The world stops here.',
    floor: 6,
    void: '#232130',
    edge: '#1c1a2a',
    dark: 0.16,
    darkCol: '#1a1626',
    sight: 150,
    tiles: {
      floor: 'unmade_floor',
      wallTop: 'unmade_top',
      wallFace: 'unmade_face',
      pit: 'unmade_pit',
      haz: 'unmade_haz',
      spec: 'unmade_spec',
      low: 'unmade_low',
      crack: 'unmade_crack',
      door: 'unmade_door',
    },
    decor: dec,
    decorDensity: 9,
    props: [
      { type: 'unmade_well', weight: 4 },
      { type: 'unmade_ball', weight: 5 },
      { type: 'unmade_lamp', weight: 2 },
    ],
    enemies: ['unmade_scrib', 'unmade_stick', 'unmade_dot', 'unmade_rub', 'unmade_square'],
    miniboss: 'unmade_draft',
    boss: 'unmade_draughtsman',
    bosses: ['unmade_draughtsman'],
    hazardStyle: { haz: 0.4, spec: 0.5, pit: 0.9, low: 0.6 },
    music: { root: 45, scale: 'dorian', bpm: 112, mood: 'blank' },
    onTile(p, t) {
      if (t === T.HAZ) {
        G.damagePlayer(p, 1, 'black scrawl');
      } else if (t === T.SPEC) p.slowMul = 0.7;
    },
    drawUnder(c) {
      emblem(c, 'unmade_emblem', 0.8);
      blitPit(c, [[blankPg, 0.8, 0, 0]], lip);
    },
    update(dt) {
      camStep(dt);
      ambient(5, dt, (x, y) =>
        G.part({ x, y, vx: rf(-6, 6), vy: rf(-8, -2), life: rf(1, 2.4), col: G.R.pick([N.i3, N.pk, '#8a8270']) }),
      );
    },
    drawOver(c) {
      drawTalk(c);
    },
    lights: () => [],
  };
  paint(
    'unmade_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      for (const r of [96, 94, 60, 58]) {
        oval(px, O + (r % 3) - 1, O, r, r, r % 4 ? '#8a866e' : '#a29c84');
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        px.line(O + cos(a) * 58, O + sin(a) * 58, O + cos(a) * 96, O + sin(a) * 96, '#a29c84');
      }
      px.line(4, O, 196, O, '#b8a987');
      px.line(O, 4, O, 196, '#b8a987');
      for (const [r, c] of [
        [40, '#c86a5a'],
        [22, '#5a7ac8'],
      ]) {
        oval(px, O, O, r, r * 0.6, c, 0, 2);
        oval(px, O + 1, O - 1, r + 2, r * 0.6 - 1, c);
      }
      px.disc(O, O, 7, '#3a3850');
      px(O - 3, O - 3, 2, 2, '#fff');
    },
    { outline: false },
  );
  hook('unmade');
}

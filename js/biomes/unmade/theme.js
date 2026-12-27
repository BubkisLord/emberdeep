// The Unmade — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const { sin, cos } = Math;
  const kit = G.kits.floor6;
  const { paint, oval, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook } = kit;
  const shared = G.kits.unmade;
  const { N } = shared;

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
    dark: 0.16,
    darkCol: '#1a1626',
    sight: 150,
    tiles: { pit: 'unmade_pit', haz: 'unmade_haz', spec: 'unmade_spec', crack: 'unmade_crack', door: 'unmade_door' },
    props: [
      { type: 'unmade_well', weight: 4 },
      { type: 'unmade_ball', weight: 5 },
      { type: 'unmade_lamp', weight: 2 },
    ],
    enemies: ['unmade_scrib', 'unmade_stick', 'unmade_dot', 'unmade_rub', 'unmade_square', 'unmade_trace'],
    miniboss: 'unmade_draft',
    boss: 'unmade_draughtsman',
    bosses: ['unmade_draughtsman', 'unmade_figure'],
    hazardStyle: { haz: 0.4, spec: 0.5, pit: 0.9, low: 0.6 },
    music: { root: 45, scale: 'dorian', bpm: 112, mood: 'blank' },
    onTile(p, t) {
      if (t === T.HAZ) {
        G.damagePlayer(p, 1, 'black scrawl');
      } else if (t === T.SPEC) p.slowMul = 0.7;
    },
    drawUnder(c) {
      emblem(c, 'unmade_emblem', 0.8);
      blitPit(c, [[blankPg, 0.8, 0, 0]]);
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

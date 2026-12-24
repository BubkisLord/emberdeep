// The Last Carnival — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { sin, cos, floor } = Math;
  const kit = G.kits.floor6;
  const { paint, oval, poly, deco4, drawTalk, camStep, blitPit, emblem, wrapCanvas, rf, ambient, hook } = kit;
  const shared = G.kits.carnival;
  const { N, CONF, lip } = shared;

  const dec = deco4('carnival_dec', [
    px => {
      for (let i = 0; i < 9; i++) px(((i * 5) % 14) + 1, ((i * 7) % 13) + 2, (i % 2) + 1, 1, CONF[i % 5]);
    },
    px => {
      px(4, 8, 7, 4, '#ffecc8');
      px(4, 8, 7, 1, '#d8303a');
      px(6, 5, 1, 3, '#fff');
      px(9, 6, 1, 2, '#fff');
      px(5, 6, 2, 1, '#e8b83a');
    },
    px => {
      px(5, 7, 6, 4, '#ff8ab0');
      px(5, 7, 1, 4, '#c84a7a');
      px(7, 8, 3, 1, '#fff');
      px(7, 10, 2, 1, '#fff');
    },
    px => {
      px.ell(8, 9, 6, 3, '#a8784e');
      px(5, 8, 2, 1, '#d8a870');
      px(9, 10, 3, 1, '#7a5236');
    },
    px => {
      px.line(3, 12, 11, 5, '#fff');
      px(11, 4, 3, 2, '#8ae05a');
      px(10, 3, 2, 2, '#8ae05a');
    },
  ]);
  const night = wrapCanvas(256, (x, n) => {
    const R = G.rng('midway');
    const px = G.pen(x);
    x.fillStyle = '#0c0616';
    x.fillRect(0, 0, n, n);
    for (let i = 0; i < 110; i++) {
      px(R.i(0, n - 1), R.i(0, n - 1), 1, 1, R.pick(['#5a3a7a', '#a87ac0', '#ffe0a0']));
    }
    for (const [a, b, r] of [
      [70, 70, 34],
      [180, 170, 46],
    ]) {
      oval(px, a, b, r, r, '#3a1a4a', 0, 2);
      for (let i = 0; i < 12; i++) {
        const q = (i / 12) * TAU;
        px.line(a, b, a + cos(q) * r, b + sin(q) * r, '#2a1238');
        px(a + cos(q) * r - 1, b + sin(q) * r - 1, 3, 3, CONF[i % 5]);
      }
    }
  });
  // ---------- theme. HAZ = knife slots that go up and down in turn; SPEC = moving walkway
  const slot = (x, y) => (G.time + ((x + y) % 2) * 1.5) % 3;
  const way = (x, y) => (((x >> 3) + (y >> 3)) % 2 ? 1 : -1);
  G.themes.carnival = {
    id: 'carnival',
    name: 'The Last Carnival',
    subtitle: 'No one leaves.',
    floor: 6,
    void: '#120818',
    edge: '#c8963e',
    dark: 0.4,
    darkCol: '#0a0314',
    sight: 122,
    tiles: {
      floor: 'carnival_floor',
      wallTop: 'carnival_top',
      wallFace: 'carnival_face',
      pit: 'carnival_pit',
      haz: 'carnival_haz',
      spec: 'carnival_spec',
      low: 'carnival_low',
      crack: 'carnival_crack',
      door: 'carnival_door',
    },
    decor: dec,
    decorDensity: 8,
    props: [
      { type: 'carnival_lamp', weight: 5 },
      { type: 'carnival_cart', weight: 2 },
      { type: 'carnival_prize', weight: 4 },
    ],
    enemies: ['carnival_hound', 'carnival_juggler', 'carnival_mime', 'carnival_jack', 'carnival_eleph'],
    miniboss: 'carnival_horse',
    boss: 'carnival_ringmaster',
    bosses: ['carnival_ringmaster'],
    hazardStyle: { haz: 0.5, spec: 0.5, pit: 0.7, low: 0.7 },
    music: { root: 48, scale: 'minor', bpm: 140, mood: 'circus' },
    onTile(p, t) {
      const x = floor(p.x / 16);
      const y = floor(p.y / 16);
      if (t === T.HAZ) {
        if (slot(x, y) > 2.2) G.damagePlayer(p, 1, 'a knife slot');
      } else if (t === T.SPEC) return { x: way(x, y) * 34, y: 0 };
    },
    drawTile(c, x, y, t) {
      if (t === T.HAZ) {
        const h = slot(x, y);
        c.drawImage(G.sprites.carnival_haz.frames[h > 2.2 ? 2 : h > 1.6 ? 1 : 0], x * 16, y * 16);
        return true;
      }
      if (t === T.SPEC) {
        const im = G.sprites.carnival_spec.frames[floor(G.time * 6) % 2];
        c.save();
        if (way(x, y) < 0) {
          c.translate(x * 16 + 16, y * 16);
          c.scale(-1, 1);
          c.drawImage(im, 0, 0);
        } else {
          c.drawImage(im, x * 16, y * 16);
        }
        c.restore();
        return true;
      }
      return false;
    },
    drawUnder(c) {
      emblem(c, 'carnival_emblem', 0.8);
      blitPit(c, [[night, 0.6, 2, 0]], lip);
    },
    update(dt) {
      camStep(dt);
      ambient(7, dt, (x, y) =>
        G.part({
          x,
          y: y - 30,
          vx: rf(-12, 12),
          vy: rf(14, 26),
          life: rf(1, 2),
          col: G.R.pick(CONF),
          size: Math.random() < 0.5 ? 2 : 1,
        }),
      );
    },
    drawOver(c) {
      drawTalk(c);
    },
    lights: () => [],
  };
  paint(
    'carnival_emblem',
    200,
    200,
    1,
    px => {
      const O = 100;
      px.disc(O, O, 99, '#a8784e');
      px.disc(O, O, 96, '#8e5a44');
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        poly(
          px.x,
          [
            [O, O],
            [O + cos(a) * 92, O + sin(a) * 92],
            [O + cos(a + PI / 16) * 95, O + sin(a + PI / 16) * 95],
            [O + cos(a + PI / 8) * 92, O + sin(a + PI / 8) * 92],
          ],
          i % 2 ? '#8a2a3a' : '#c0a070',
        );
      }
      oval(px, O, O, 96, 96, N.go, 0, 3);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        px.disc(O + cos(a) * 92, O + sin(a) * 92, 2, i % 2 ? '#fff6c8' : '#ffb03a');
      }
      px.disc(O, O, 28, N.go);
      px.disc(O, O, 25, '#8a2a3a');
    },
    { outline: false },
  );
  hook('carnival');
}

// The Last Carnival — tiles, props, bullets and scenery.
'use strict';
{
  const kit = G.kits.floor6;
  const { paint, TILE, kind, prop } = kit;
  const shared = (G.kits.carnival = {});

  // ====================================================================== THE LAST CARNIVAL

  const N = {
    k: '#1a0d22',
    a: '#3a1a34',
    b: '#5a2a42',
    c: '#7a3c50',
    wd: '#8a5a3a',
    wl: '#c08a56',
    rd: '#d8303a',
    cr: '#ffecc8',
    go: '#ffc83a',
    bl: '#3a8ae0',
    pk: '#ff6ab0',
  };
  const CONF = ['#ff4a5a', '#ffc83a', '#4ac8ff', '#ff8ad0', '#8ae05a'];
  ['#e8303a', '#2a7ae0', '#e0a01a'].forEach((c, i) =>
    kind(
      'carnival_ball' + i,
      9,
      9,
      2,
      (px, f) => {
        px.disc(4.5, 4.5, 4, c);
        if (f) {
          px(1, 4, 7, 2, '#fff');
        } else {
          px(4, 1, 2, 7, '#fff');
        }
        px(2, 2, 2, 2, '#fff');
      },
      { r: 3.1, fps: 8 },
    ),
  );
  kind(
    'carnival_knife',
    15,
    7,
    1,
    px => {
      px(0, 2, 5, 3, '#a02a3a');
      px(5, 1, 2, 5, N.go);
      px(7, 2, 6, 3, '#dfe8f4');
      px(7, 2, 7, 1, '#fff');
      px(13, 3, 2, 1, '#fff');
    },
    { r: 2.5, orient: true },
  );
  kind(
    'carnival_corn',
    8,
    8,
    2,
    (px, f) => {
      px.disc(4, 4, 3, '#e8b83a');
      px.disc(3 + f, 3, 2, '#fffbe8');
      px.disc(5 - f, 5, 1.6, '#fffbe8');
    },
    { r: 2.6, spin: 4 },
  );

  const BALLS = ['carnival_ball0', 'carnival_ball1', 'carnival_ball2'];
  paint('carnival_pit', 16, 16, 1, px => px(0, 0, 16, 16, '#0c0616'), TILE);
  prop('carnival_lamp', {
    sprite: 'carnival_lamp',
    hp: 2,
    fps: 4,
    light: 58,
    cols: ['#fff6c8', '#ffb03a', '#3a1a34'],
    sfx: 'shatter',
    over: (c, q) => G.glow(c, q.dx, q.dy - 17, 28, '#ffb84a', 0.22),
  });
  prop('carnival_cart', {
    sprite: 'carnival_cart',
    hp: 3,
    cols: ['#fffbe8', '#e8b83a', N.rd],
    pop: q => G.castFx('f4_burst', q.x, q.y, { n: 26, cols: ['#fffbe8', '#e8b83a'], sp: 120, size: 2 }),
  });
  prop('carnival_prize', { sprite: 'carnival_prize', hp: 1, cols: ['#c89060', '#ff9ad0', '#fff'], chance: 0.5 });

  // used by the other files of this group
  Object.assign(shared, { N, CONF, BALLS });
}

// The Unmade — tiles, props, bullets and scenery.
'use strict';
{
  const { sin, cos } = Math;
  const kit = G.kits.floor6;
  const { paint, TILE, oval, poly, kind, prop } = kit;
  const shared = (G.kits.unmade = {});

  // ====================================================================== THE UNMADE — the part nobody finished drawing

  const N = {
    pp: '#cfc2a2',
    pl: '#ddd2b6',
    pd: '#b8a987',
    gr: '#b4b49c',
    ink: '#1c1a2a',
    i2: '#3a3850',
    i3: '#6a6880',
    red: '#d8303a',
    blu: '#2a5ad8',
    wh: '#fffcf0',
    yl: '#f0b83a',
    pk: '#f08aa0',
  };
  kind(
    'unmade_ink',
    9,
    9,
    2,
    (px, f) => {
      px.disc(4.5, 4.5, 4, '#12102a');
      px.disc(4.3, 4.3, 3, '#2a3ae0');
      px(2 + f, 2, 2, 2, '#fff');
    },
    { r: 3, fps: 6 },
  );
  kind(
    'unmade_red',
    9,
    9,
    2,
    (px, f) => {
      px.disc(4.5, 4.5, 4, '#7a0a1a');
      px.disc(4.3, 4.3, 3, '#ff3a4a');
      px.line(1 + f, 6, 6, 1 + f, '#ffb0b0');
    },
    { r: 3, fps: 6 },
  );
  kind(
    'unmade_dart',
    15,
    5,
    1,
    px => {
      px(0, 1, 3, 3, N.pk);
      px(3, 1, 2, 3, '#a8a8b8');
      px(5, 1, 6, 3, N.yl);
      px(11, 1, 2, 3, '#f8e0b8');
      px(13, 2, 2, 1, N.ink);
    },
    { r: 2.4, orient: true },
  );
  // ---------- tiles: squared paper on a dark desk
  const sheet = (px, o) => {
    px(0, 0, 16, 16, o % 4 === 3 ? '#cabd9c' : N.pp);
    px(0, 0, 16, 1, N.gr);
    px(0, 0, 1, 16, N.gr);
    px(0, 8, 16, 1, '#c4baa0');
    px(8, 0, 1, 16, '#c4baa0');
  };
  paint(
    'unmade_crack',
    16,
    16,
    1,
    px => {
      for (const [a, b, c, d] of [
        [7, 0, 9, 5],
        [9, 5, 6, 9],
        [6, 9, 9, 15],
      ]) {
        px.line(a, b, c, d, N.ink);
        px.line(a + 1, b, c + 1, d, N.wh);
      }
    },
    TILE,
  );
  paint(
    'unmade_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, N.ink);
      px(2, 1, 12, 15, '#e8dfc6');
      px(2, 1, 12, 1, N.wh);
      oval(px, 11, 9, 1.4, 1.4, N.ink);
      px(4, 3, 3, 4, N.pd);
      px(9, 3, 3, 4, N.pd);
      px(4, 10, 3, 4, N.pd);
    },
    TILE,
  );
  paint(
    'unmade_haz',
    16,
    16,
    2,
    (px, f) => {
      sheet(px, 0);
      for (let i = 0; i < 14; i++) {
        const a = i * 2.1 + f * 0.4;
        const r = 6.5 - i * 0.1;
        px.line(8 + cos(a) * r, 8 + sin(a) * r, 8 + cos(a + 2.3) * r, 8 + sin(a + 2.3) * r, i % 3 ? N.red : '#8a1420');
      }
    },
    TILE,
  );
  paint(
    'unmade_spec',
    16,
    16,
    2,
    (px, f) => {
      px(0, 0, 16, 16, '#26284a');
      px(1, 1, 14, 14, '#1c1e3c');
      px(3 + f * 4, 4, 4, 1, '#4a50a0');
      px(8 - f * 3, 10, 4, 1, '#4a50a0');
      px(5, 7, 1, 1, '#8a94e0');
    },
    TILE,
  );
  paint('unmade_pit', 16, 16, 1, px => px(0, 0, 16, 16, N.wh), TILE);
  // ---------- props
  paint(
    'unmade_well',
    14,
    16,
    1,
    px => {
      px(2, 6, 10, 9, N.ink);
      px(3, 6, 8, 8, '#4a5a8a');
      px(3, 6, 2, 8, '#a8c0f0');
      px(4, 3, 6, 3, N.ink);
      px(5, 3, 4, 2, '#1a2ac0');
      px(4, 9, 6, 3, N.wh);
    },
    { oy: 11 },
  );
  paint(
    'unmade_ball',
    14,
    13,
    2,
    (px, f) => {
      px.disc(7, 7, 6, N.ink);
      px.disc(6.8, 6.6, 5, '#e8dfc6');
      px.line(3, 6, 7, 4, '#a8a294');
      px.line(7, 4, 10, 8, '#a8a294');
      px.line(5, 10, 9, 8 + f, '#a8a294');
      px(5, 3, 2, 1, N.wh);
    },
    { oy: 9 },
  );
  paint(
    'unmade_lamp',
    18,
    26,
    1,
    px => {
      px(4, 23, 10, 2, N.ink);
      px.line(9, 23, 5, 13, N.ink, 2);
      px.line(5, 13, 11, 6, N.ink, 2);
      poly(
        px.x,
        [
          [9, 2],
          [15, 7],
          [14, 12],
          [6, 5],
        ],
        N.red,
      );
      px(11, 9, 3, 2, '#fff6b0');
    },
    { oy: 21 },
  );
  prop('unmade_well', { sprite: 'unmade_well', hp: 2, cols: ['#1a2ac0', '#2a3ae0', N.ink], sfx: 'shatter' });
  prop('unmade_ball', { sprite: 'unmade_ball', hp: 1, cols: ['#e8dfc6', N.wh], sfx: 'page' });
  prop('unmade_lamp', {
    sprite: 'unmade_lamp',
    hp: 2,
    light: 60,
    cols: [N.red, '#fff6b0', N.ink],
    over: (c, q) => G.glow(c, q.dx + 4, q.dy - 10, 18, '#fff0a0', 0.3),
  });

  // used by the other files of this group
  Object.assign(shared, { N });
}

// The heroes at the bar (Gambler, Angler, Gravedigger) — what they share: weapons, bullets, looks.
'use strict';
{
  const { PAL, COL, BODY, EXTRA, BACK, build, bk, wp, plot } = G.forge;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = (G.kits.newcomers = {});

  const sg = v => (v < 0 ? -1 : 1);
  const rows = s => s.replace(/^\n/, '').split('\n');
  const more = p => 1 + 0.55 * Math.min(6, Math.round(p.stats.extraShots || 0)); // what extra shots are worth to something that is not a shot
  const ringFx = (c, x, y, R, n, cols, sq = 0.92) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      plot(c, x + cos(a) * R, y + sin(a) * R * sq, 2, cols[i % cols.length]);
    }
  };

  // ═════════ looks ═════════
  Object.assign(PAL, {
    gambler: {
      k: '#3a3150',
      K: '#1c1630',
      r: '#d8405a',
      R: '#8a2440',
      f: '#ecc6a0',
      F: '#ba8866',
      h: '#4a2c22',
      e: '#1a1420',
      w: '#f6f2e6',
      W: '#c2baac',
      g: '#ffd35a',
      c: '#35a06a',
      C: '#1f6a4a',
      d: '#123c2e',
    },
    angler: {
      y: '#ffd23f',
      Y: '#d0902a',
      l: '#fff3a8',
      o: '#8f5a24',
      f: '#f4c49a',
      F: '#c68a66',
      r: '#ee8f72',
      h: '#a8502c',
      H: '#74321f',
      e: '#1a1420',
      n: '#2f4a78',
      N: '#1e3154',
      w: '#f6f2e6',
      W: '#c4c0c4',
      s: '#ff6a5a',
      S: '#b83a40',
      g: '#9dfff0',
    },
    gravedigger: {
      h: '#6c6a48',
      H: '#45442e',
      f: '#dcae86',
      F: '#a87c5e',
      e: '#17120f',
      b: '#d6d6c8',
      B: '#96988c',
      c: '#7c6a50',
      C: '#524332',
      k: '#2a211b',
      s: '#a8443c',
      g: '#8dffcf',
    },
  });
  Object.assign(COL, { gambler: '#46c98a', angler: '#ff7d6e', gravedigger: '#d6bc8c' });
  Object.assign(BACK, {
    gambler: ['#12342a', '#2f7a56'],
    angler: ['#14304a', '#2f6a8a'],
    gravedigger: ['#2a241c', '#665640'],
  });
  Object.assign(BODY, {
    gambler: rows(`
....kkkkkK....
....kkkkkK....
....kkkkkK....
....rrrrrR....
..kkkkkkkkkK..
...hfffffFF...
...hfefffeF...
...hfffffFF...
....fwwwFF....
...cwwrwwCC...
..cccwrwcCCC..
.cccggwwcCCCC.
.ff.ccgcCC.FF.
....cccCCC....
....ccdCCC....
...ccc..CCC...`),
    angler: rows(`
.....lyyyY......
....lyyyyyYY....
...lyyyyyyyYY...
.lyyyyyyyyyyyYY.
yyYYYYYYYYYYYYo.
.o.hhffffffF....
...hhfefffeF....
...hffefffeF....
....frffffrF....
....sssssssS....
...yysssssSYY...
..lyywwwwwWYYY..
..yyynnnnnNYYY..
..yyywwwwwWYYY..
.ff.yynnnNY.FF..
....yyyyyYY.....
...yyyyyyYYY....`),
    gravedigger: rows(`
....hhhhhH....
...hhhhhhHH...
.hhhhhhhhhhHH.
...ffffffFF...
...ffefffeF...
...fffffFFF...
..bbbffbbBBB..
..bbbbbbbBBB..
..cbbbbbbBCC..
.cccbbbbBCCCC.
.cccsbbBsCCCC.
.ccccsssCCCCC.
.ff.cccccC.FF.
....kkgkkk....
....cccCCC....
...cccc.CCC...`),
  });
  Object.assign(EXTRA, {
    gambler: {
      leg: ['k', 'K', 'K', 2, 3],
      back(px, P, s, f, y) {
        const w = s === 'run' ? [0, 1, 2, 1][f] : s === 'dash' ? 4 : f;
        px(5 - w, y + 11, 4 + w, 4, P.C);
        px(4 - w, y + 14, 3, 2, P.d);
      },
      front(px, P, s, f, y) {
        px(14, y + 1, 2, 3, P.w);
        px(15, y + 2, 1, 1, P.r);
      },
    },
    angler: {
      leg: ['n', 'N', 's', 2, 3],
      back(px, P, s, f, y) {
        px(4, y + 10, 5, 5, '#6e4a28');
        px(4, y + 10, 4, 4, '#b88a50');
        px(4, y + 12, 4, 1, '#8a6034');
        px(5, y + 9, 3, 1, '#d8b078');
        const w = s === 'dash' ? 4 : s === 'run' ? 1 + (f & 1) : 0;
        if (w) px(6 - w, y + 15, w + 2, 2, P.Y);
      },
      front(px, P, s, f, y) {
        const b = s === 'idle' ? f : s === 'run' ? f & 1 : 0;
        px(14, y - 1, 3, 1, P.o);
        px(17, y, 1, 2, P.o);
        px(18, y + 2 - b, 1, 1 + b, P.o);
        px(17, y + 3, 3, 3, '#3fc4b8');
        px(17, y + 3, 2, 2, P.g);
        px(17, y + 3, 1, 1, '#fff');
      },
    },
    gravedigger: {
      leg: ['C', 'k', 'k', 3, 4],
      back(px, P, s, f, y) {
        const w = s === 'run' ? [0, 1, 1, 0][f] : s === 'dash' ? 3 : 0;
        px(4 - w, y + 9, 5, 7, P.C);
      },
      front(px, P, s, f, y) {
        px(11, y + 14, 3, 3, P.k);
        px(12, y + 14, 1, 2, P.g);
      },
    },
  });
  for (const id of ['gambler', 'angler', 'gravedigger']) build(id);
  wp(
    'hand',
    13,
    14,
    1,
    px => {
      for (const [x, y, c] of [
        [0, 3, '#c2baac'],
        [3, 1, '#e4ddcc'],
        [6, 3, '#f6f2e6'],
      ]) {
        px(x, y, 6, 9, '#1c1630');
        px(x, y, 5, 8, c);
      }
      px(8, 5, 2, 2, '#d8405a');
      px(7, 9, 1, 1, '#d8405a');
      px(4, 3, 1, 2, '#3a3150');
    },
    5,
    9,
  );
  wp(
    'rod',
    25,
    6,
    1,
    px => {
      px(0, 3, 8, 2, '#6e4528');
      px(0, 3, 7, 1, '#a87444');
      px(6, 3, 10, 1, '#c08048');
      px(14, 2, 7, 1, '#d8a060');
      px(20, 1, 5, 1, '#f0d0a0');
      px(5, 4, 4, 2, '#5e6778');
      px(5, 4, 2, 1, '#dfe6f0');
      px(11, 4, 1, 1, '#a4adba');
      px(17, 3, 1, 1, '#a4adba');
    },
    3,
    3,
  );
  wp(
    'spade',
    25,
    9,
    1,
    px => {
      px(0, 4, 17, 1, '#a87444');
      px(0, 5, 17, 1, '#6e4528');
      px(0, 2, 2, 5, '#6e4528');
      px(16, 1, 7, 7, '#5e6778');
      px(16, 1, 7, 5, '#a4adba');
      px(17, 1, 5, 1, '#dfe6f0');
      px(23, 2, 1, 5, '#8a93a4');
      px(18, 4, 4, 1, '#6e4528');
    },
    5,
    4,
  );
  wp(
    'pick',
    22,
    15,
    1,
    px => {
      px(0, 7, 18, 1, '#a87444');
      px(0, 8, 18, 1, '#6e4528');
      px(16, 2, 3, 12, '#5e6778');
      px(16, 2, 2, 11, '#a4adba');
      px(14, 0, 3, 3, '#dfe6f0');
      px(14, 12, 3, 3, '#8a93a4');
    },
    5,
    7,
  );
  wp(
    'candle',
    13,
    13,
    2,
    (px, f) => {
      px(0, 5, 5, 2, '#5e6778');
      px(4, 2, 8, 9, '#2a211b');
      px(5, 3, 6, 7, '#1f5a4a');
      px(6, 4 + f, 4, 5 - f, '#8dffcf');
      px(7, 5 + f, 2, 3, '#fff');
      px(4, 1, 8, 1, '#8a93a4');
    },
    2,
    6,
  );
  bk(
    'gcard',
    9,
    6,
    2,
    (px, f) => {
      px(0, 0, 9, 6, '#f6f2e6');
      px(0, 5, 9, 1, '#c2baac');
      if (f) {
        px(1, 1, 7, 4, '#35a06a');
        px(3, 2, 3, 2, '#f6f2e6');
      } else {
        px(3, 1, 3, 2, '#d8405a');
        px(4, 3, 1, 1, '#d8405a');
        px(1, 1, 1, 1, '#1c1630');
      }
    },
    { r: 3.5, orient: true, fps: 10, trail: '#35a06a' },
  );
  bk(
    'die',
    9,
    9,
    3,
    (px, f) => {
      px(0, 0, 9, 9, '#c2baac');
      px(0, 0, 8, 8, '#f6f2e6');
      for (const [x, y] of [
        [
          [1, 1],
          [6, 6],
          [4, 4],
        ],
        [
          [1, 1],
          [6, 1],
          [1, 6],
          [6, 6],
        ],
        [[4, 4]],
      ][f]) {
        px(x, y, 2, 2, '#d8405a');
      }
    },
    { r: 5, fps: 9, trail: '#c2baac' },
  );
  bk(
    'coin',
    10,
    10,
    4,
    (px, f) => {
      const w = [9, 6, 2, 6][f];
      px.ell(5, 5, w / 2, 4.6, '#a8762a');
      px.ell(4.6, 4.6, w / 2 - 0.4, 4, '#ffd860');
      if (w > 4) px(4, 3, 1, 4, '#fff2b0');
    },
    { r: 5, fps: 18, trail: '#ffd860' },
  );
  bk(
    'harpoon',
    19,
    7,
    1,
    px => {
      px(0, 3, 14, 1, '#a87444');
      px(0, 2, 2, 3, '#ff6a5a');
      px(12, 2, 4, 3, '#a4adba');
      px(12, 0, 2, 2, '#8a93a4');
      px(12, 5, 2, 2, '#8a93a4');
      px(15, 3, 4, 1, '#fff');
    },
    { r: 5, orient: true, trail: '#c4c0c4' },
  );
  bk(
    'fly',
    9,
    7,
    2,
    (px, f) => {
      px(2, 3, 5, 2, '#57b0a8');
      px(0, 2, 3, 1, '#ff6a5a');
      px(0, 4, 3, 1, '#ff6a5a');
      px(3, f ? 0 : 1, 3, 3, '#ffd84a');
      px(7, 3, 2, 1, '#dfe6f0');
    },
    { r: 3.5, orient: true, fps: 16, trail: '#57b0a8' },
  );
  G.paint(
    'h_lure',
    5,
    9,
    1,
    px => {
      px(1, 0, 3, 3, '#ff6a5a');
      px(1, 0, 1, 2, '#ffb0a0');
      px(1, 3, 3, 2, '#fff4e4');
      px(2, 5, 1, 3, '#a4adba');
      px(3, 7, 1, 1, '#dfe6f0');
      px(4, 5, 1, 2, '#dfe6f0');
    },
    { ox: 2, oy: 3 },
  );
  G.paint(
    'h_bigfish',
    58,
    30,
    2,
    (px, f) => {
      px.ell(25, 16, 23, 10, '#1f5a6a');
      px.ell(25, 15, 22, 9, '#2f7a8a');
      px.ell(24, 20, 20, 5.4, '#c8c4a0');
      px.ell(24, 19, 19, 4.6, '#f0ecd0');
      px.ell(26, 10, 16, 3, '#57b0a8');
      for (let i = 0; i < 6; i++) {
        px(13 + i * 5, 11 + (i & 1) * 3, 3, 2, '#57b0a8');
        px(14 + i * 5, 15, 2, 1, '#1f5a6a');
      }
      const w = f ? 2 : 0;
      px(45, 12, 6, 8, '#2f7a8a');
      px(49, 4 + w, 5, 10, '#ff8a6a');
      px(52, 1 + w, 5, 8, '#ff8a6a');
      px(49, 17 - w, 5, 9, '#d0564a');
      px(52, 21 - w, 5, 8, '#d0564a');
      px(18, 2, 14, 5, '#ff8a6a');
      px(22, 0, 12, 4, '#ff8a6a');
      for (const x of [21, 25, 29]) px(x, 1, 1, 6, '#d0564a');
      px(22, 24, 8, 4, '#d0564a');
      px(1, 17, 13, 5, '#3a1420');
      px(1, 17, 13, 1, '#1f5a6a');
      for (const x of [2, 5, 8, 11]) {
        px(x, 18, 2, 2, '#fff');
        px(x + 1, 21, 1, 1, '#fff');
      }
      px(3, 22, 12, 2, '#f0ecd0');
      px.disc(10, 11, 3.6, '#fff');
      px.disc(9, 11, 1.8, '#10202a');
      px(5, 7, 8, 1, '#1f5a6a');
      px(16, 12, 1, 9, '#1f5a6a');
    },
    { ox: 26, oy: 16 },
  );
  G.paint(
    'h_chum',
    15,
    16,
    2,
    (px, f) => {
      px(3, 1 + f, 3, 6, '#57b0a8');
      px(2, 0 + f, 5, 2, '#2f7a8a');
      px(8, 2 - f, 3, 6, '#f0ecd0');
      px(10, 1 - f + 1, 2, 2, '#ff8a6a');
      px(2, 6, 11, 2, '#a8443c');
      px(2, 8, 11, 7, '#5e6778');
      px(2, 8, 9, 7, '#8a93a4');
      px(3, 8, 3, 7, '#c2cad6');
      px(2, 11, 11, 1, '#5e6778');
      px(2, 14, 11, 1, '#4a5262');
    },
    { oy: 14 },
  );
  G.paint(
    'h_anchor',
    32,
    40,
    1,
    px => {
      px.disc(16, 5, 5, '#5e6778');
      px.disc(16, 5, 2.4, '#1a1424');
      px(13, 8, 6, 28, '#5e6778');
      px(13, 8, 3, 27, '#a4adba');
      px(13, 8, 1, 27, '#dfe6f0');
      px(7, 12, 18, 4, '#5e6778');
      px(7, 12, 17, 2, '#a4adba');
      for (const [x, y, w] of [
        [1, 24, 5],
        [3, 29, 6],
        [7, 33, 18],
        [23, 29, 6],
        [26, 24, 5],
      ]) {
        px(x, y, w, 6, '#5e6778');
        px(x, y, w - 1, 3, '#a4adba');
      }
      px(0, 21, 7, 4, '#c2cad6');
      px(25, 21, 7, 4, '#8a93a4');
    },
    { oy: 38 },
  );
  bk(
    'wisp',
    11,
    11,
    3,
    (px, f) => {
      px.disc(5, 6, 4, '#1f7a62');
      px.disc(5, 6, 2.8, '#8dffcf');
      px(4, 5, 2, 3, '#fff');
      px(4 + (f - 1) * 2, 0 + (f % 2), 2, 3, '#4acfa4');
    },
    { r: 5, fps: 8, trail: '#4acfa4' },
  );

  G.paint(
    'h_zomb',
    15,
    18,
    4,
    (px, f) => {
      const l = [1, 0, -1, 0][f];
      const b = f & 1;
      px(4, 1 + b, 7, 6, '#7fae8a');
      px(4, 1 + b, 6, 5, '#a8d4a4');
      px(4, b, 5, 2, '#5a4a3a');
      px(6, 3 + b, 1, 2, '#1a2a22');
      px(9, 3 + b, 1, 1, '#d8405a');
      px(6, 6 + b, 4, 1, '#3a5a48');
      px(4, 7 + b, 7, 6, '#524332');
      px(4, 7 + b, 5, 5, '#7c6a50');
      px(5, 10 + b, 3, 1, '#d6d6c8');
      px(9, 7 + b, 6, 2, '#a8d4a4');
      px(9, 10 + b, 5, 2, '#7fae8a');
      px(4 + l, 13, 2, 4, '#45442e');
      px(8 - l, 13, 2, 4, '#45442e');
    },
    { oy: 16 },
  );
  G.paint(
    'h_grave',
    15,
    15,
    1,
    px => {
      px.ell(7, 12, 7, 2.6, '#3a2a20');
      px.ell(7, 11, 6, 2.2, '#6a4c34');
      px(4, 1, 7, 10, '#5e6778');
      px(3, 3, 9, 8, '#5e6778');
      px(4, 2, 6, 9, '#8a93a4');
      px(4, 2, 5, 1, '#b8c0cc');
      px(6, 4, 2, 5, '#4a5262');
      px(5, 5, 4, 1, '#4a5262');
    },
    { oy: 12 },
  );
  G.paint(
    'h_tomb',
    40,
    50,
    1,
    px => {
      px.ell(20, 46, 19, 4, '#3a2a20');
      px(5, 40, 30, 6, '#3c4454');
      px(5, 40, 29, 3, '#6a7488');
      px(8, 6, 24, 35, '#4a5262');
      px.disc(20, 12, 11.6, '#4a5262');
      px(8, 10, 21, 31, '#7c869a');
      px.disc(18, 12, 10.4, '#7c869a');
      px(10, 6, 3, 30, '#a4adba');
      px(11, 3, 8, 2, '#c2cad6');
      px(13, 13, 14, 2, '#3c4454');
      px(13, 17, 14, 2, '#3c4454');
      px(13, 13, 2, 9, '#3c4454');
      px(17, 13, 2, 9, '#3c4454');
      px(17, 26, 3, 9, '#3c4454');
      px(14, 28, 9, 2, '#3c4454');
      px(28, 20, 1, 9, '#2c3444');
      px(26, 28, 3, 1, '#2c3444');
      px(24, 33, 5, 4, '#4f7a4a');
      px(25, 32, 3, 1, '#7aa86a');
    },
    { oy: 46 },
  );
  G.paint(
    'h_coffin',
    28,
    16,
    1,
    px => {
      px(2, 3, 24, 11, '#4a2f20');
      px(0, 5, 28, 7, '#4a2f20');
      px(2, 3, 23, 9, '#8a5c36');
      px(0, 5, 26, 5, '#8a5c36');
      px(2, 3, 22, 1, '#b8845a');
      px(9, 6, 10, 2, '#ffd860');
      px(12, 4, 2, 7, '#ffd860');
    },
    { oy: 12 },
  );

  // used by the other files of this group
  Object.assign(kit, { more });
}

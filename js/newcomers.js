// newcomers.js — three heroes who are not Nan's: the Gambler, the Angler and the Gravedigger. Same shape as heroes.js (whose toolkit, G.forge, does the work).
// A class may set botOk(p, slot) to tell the practice bots when an ability is worth pressing. An ability with `minor: true` does not count as using an ability for relics and perks.
'use strict';
{
  const {
    PAL,
    COL,
    BODY,
    EXTRA,
    BACK,
    build,
    W,
    C,
    M,
    VIS,
    FX,
    def,
    icon,
    VI,
    prim,
    at,
    bk,
    wp,
    wpn,
    port,
    volley,
    rate,
    thin,
    reach,
    fired,
    mark,
    landing,
    self,
    ps,
    mine,
    has,
    R_,
    ultLock,
    fnPart,
    plot,
    shade,
    eat,
  } = G.forge;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const sg = v => (v < 0 ? -1 : 1);
  const rows = s => s.replace(/^\n/, '').split('\n');
  const seg = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const L = dx * dx + dy * dy || 1;
    const k = G.clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1);
    return Math.hypot(px - ax - dx * k, py - ay - dy * k);
  };
  const more = p => 1 + 0.55 * Math.min(6, Math.round(p.stats.extraShots || 0)); // what extra shots are worth to something that is not a shot
  const say = (p, s, col = '#ffd860') => {
    G.float(p.x, p.y - 24, s, col, true);
  };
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

  // ═════════ the Gambler: Hit, Stand, twenty-one ═════════
  const FACE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const pull = () => G.R.i(1, 13);
  const sum = H => {
    let t = 0;
    let a = 0;
    for (const r of H || []) {
      t += Math.min(10, r);
      if (r === 1) a++;
    }
    return a && t + 10 <= 21 ? t + 10 : t;
  };
  const hand = p => p.data.hand || (p.data.hand = []);
  const total = p => sum(p.data.hand);
  const luck = p => 1 + total(p) * 0.02;
  Object.assign(G.buffs, {
    busted: { name: 'Busted', mul: { speed: 0.6 }, color: '#d8405a', debuff: true },
    allin: {
      name: 'All In',
      mul: { speed: 1.1 },
      color: '#ffd860',
      tick(p) {
        p.cd.a1 = Math.min(p.cd.a1, 0.3);
        p.cd.a2 = Math.min(p.cd.a2, 1.5);
        if (G.frame % 4 === 0) {
          G.part({ x: p.x + G.R.range(-8, 8), y: p.y, vy: -30, life: 0.6, col: '#ffd860' });
        }
      },
    },
  });
  const cards = (x, y, n, sp = 90) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random();
      G.part({
        x,
        y: y - 6,
        vx: cos(a) * sp,
        vy: sin(a) * sp - 20,
        drag: 2.5,
        life: 0.7,
        shape: 'spr',
        spr: 'h_b_gcard',
        f: i & 1,
      });
    }
  };
  FX.h_bust = (x, y) => {
    cards(x, y, 7, 60);
    G.part({ x, y, shape: 'ring', r0: 14, r1: 3, life: 0.25, col: '#d8405a', size: 2 });
  };
  FX.h_21 = (x, y) => {
    cards(x, y, 14, 130);
    G.part({ x, y, shape: 'ring', r0: 6, r1: 46, life: 0.35, col: '#ffd860', size: 3 });
  };
  const bust = p => {
    const D = p.data;
    const ins = R_(p, 'b_insured');
    const t = ins ? 1 : 2;
    D.hand = [];
    D.streak = 0;
    G.buffPlayer(p, 'busted', t);
    p.cd.fire = t;
    G.later(p, 0.02, () => {
      p.cd.a1 = Math.max(p.cd.a1, ins ? 3 : 5);
    });
    if (ins) G.shieldPlayer(p, 1, 2);
    if (R_(p, 'b_high')) p.hp = Math.max(1, p.hp - 1);
    say(p, 'BUST', '#ff6a7a');
    G.castFx('h_bust', p.x, p.y);
    G.castSfx('wrong', p.x, p.y);
    G.hook(p, 'onBust');
  };
  const settle = p => {
    const D = p.data;
    const t = total(p);
    if (t > 21) {
      const st = D.fifth || -99;
      const save = p.buffs.allin || (has(p, 'fifthace') && G.time > st);
      if (!save) return bust(p);
      if (!p.buffs.allin) {
        D.fifth = G.time + (G.lvOf && G.lvOf(p, 'fifthace') > 1 ? 9 : 15);
        say(p, 'UP THE SLEEVE');
      }
      D.hand = [1, 13];
    }
    if (total(p) === 21) {
      say(p, D.hand.length === 2 && !p.buffs.allin ? 'BLACKJACK' : 'TWENTY-ONE');
      G.castFx('h_21', p.x, p.y);
      G.castSfx('relic', p.x, p.y);
      if (R_(p, 'b_house')) {
        p.dashCdT = 0;
        p.ult = Math.min(100, p.ult + 8);
        G.shieldPlayer(p, 1, 2);
      }
      G.hook(p, 'onTwentyOne');
    }
  };
  const deal = (p, get, n) => {
    const D = p.data;
    if (total(p) >= 21) return false;
    for (let i = 0; i < n; i++) {
      D.hand = [...hand(p), D.next || get()];
      D.next = get();
    }
    D.cardT = G.time;
    G.sfx('page', p.x, p.y);
    G.castFx('spark', p.x, p.y - 14, { color: '#f6f2e6' });
    settle(p);
  };
  /** cash a hand in. Returns its total, or 0 if there is nothing to stand on */
  const cash = p => {
    const D = p.data;
    const t = total(p);
    if (!t) return 0;
    D.hand = [];
    D.pay = 1 + 0.06 * (R_(p, 'b_hot') ? D.streak || 0 : 0) + (t === 21 && R_(p, 'b_high') ? 0.6 : 0);
    D.streak = t >= 17 ? Math.min(5, (D.streak || 0) + 1) : 0;
    if (t >= 17 && R_(p, 'b_tip') && G.R.chance(0.35)) {
      G.toHost('r_gold', 2, p.id);
      G.float(p.x, p.y - 30, '+2', '#ffd84a');
    }
    if (R_(p, 'b_push')) {
      G.later(p, 0.02, () => {
        p.cd.a1 = 0;
      });
    }
    return t;
  };
  const stake = t => ({ dmg: t >= 21 ? 110 : 8 + t * t * 0.13, len: 46 + t * 5 });
  VIS.fan21 = s => {
    const n = Math.round(6 + s.len / 9);
    for (let i = 0; i < n; i++) {
      const a = s.ang + (i / (n - 1) - 0.5) * s.arc;
      const v = s.len * 3.4 * (0.8 + (i % 3) * 0.1);
      G.part({
        x: s.x + cos(a) * 8,
        y: s.y - 4 + sin(a) * 8,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 3,
        life: 0.42,
        shape: 'spr',
        spr: 'h_b_gcard',
        f: i & 1,
      });
    }
    fnPart(0.2, (c, q) => {
      const k = q.t / q.life;
      const R = s.len * Math.min(1, k * 1.8);
      const m = Math.ceil((R * s.arc) / 4);
      c.globalAlpha = 1 - k;
      for (let i = 0; i <= m; i++) {
        const a = s.ang + (i / m - 0.5) * s.arc;
        plot(c, s.x + cos(a) * R, s.y + sin(a) * R, 2, i & 1 ? '#f6f2e6' : s.big ? '#ffd860' : '#46c98a');
      }
      c.globalAlpha = 1;
    });
  };
  VIS.bigcard = s =>
    fnPart(s.delay + 0.55, (c, q) => {
      const h = Math.max(0, 1 - q.t / s.delay) ** 2 * 150;
      const a = Math.min(1, (q.life - q.t) * 4);
      const X = Math.round(s.x);
      const Y = Math.round(s.y - h);
      const p = G.pen(c);
      if (h > 1) {
        c.globalAlpha = 0.3;
        p.ell(X, s.y, 22 * (1 - h / 170), 14 * (1 - h / 170), '#0b0910');
      }
      c.globalAlpha = a;
      p(X - 18, Y - 25, 36, 50, '#0b0910');
      p(X - 17, Y - 24, 34, 48, '#f6f2e6');
      p(X - 17, Y + 20, 34, 4, '#c2baac');
      p.disc(X - 5, Y - 3, 6, '#d8405a');
      p.disc(X + 5, Y - 3, 6, '#d8405a');
      for (let i = 0; i < 9; i++) p(X - 9 + i, Y + 1 + i, 19 - i * 2, 1, '#d8405a');
      G.text(c, FACE[s.big] || '', X - 11, Y - 22, '#1c1630', 'c', 1, true);
      c.globalAlpha = 1;
    });
  VIS.jackpot = s =>
    fnPart(s.active, (c, q) => {
      for (let i = 0; i < 20; i++) {
        const u = (q.t * 2.2 + i * 0.618) % 1;
        const k = Math.floor(q.t * 2.2 + i * 0.618) * 37 + i * 91;
        const a = (k % 628) / 100;
        const r = s.r * Math.sqrt(((k * 13) % 100) / 100);
        G.draw(c, 'h_b_coin', q.t * 18 + i, s.x + cos(a) * r, s.y + sin(a) * r - (1 - u) * 110, null);
      }
    });
  W.gambler = (c, p, x, y, a, s, age, o) => {
    if (s !== 'under') {
      const k = Math.max(0, 1 - age / 0.14);
      wpn(c, 'hand', 0, x + cos(a) * (8 + k * 4), y + 2 + sin(a) * (6 + k * 3), a, { flash: o.flash });
    }
    const D = p.data;
    if (!p.local || !D || o.alpha || o.dash || s === 'under') return;
    const H = D.hand || [];
    const t = sum(H);
    const up = y - 25;
    const X = Math.round(x);
    const px = G.pen(c);
    const pop = G.time - (D.cardT || -9) < 0.15 ? 1 : 0;
    if (p.buffs && p.buffs.busted > 0) {
      G.text(c, 'BUST', X, up - 1, '#ff6a7a', 'c');
      return;
    }
    if (D.next == null && !H.length) return;
    const col = t === 21 ? (G.frame & 8 ? '#fff' : '#ffd860') : t >= 17 ? '#7dff9a' : '#f6f2e6';
    if (t) G.text(c, String(t), X - 3, up - 2 - pop, col, 'c');
    if (t < 21) {
      const n = D.next || 0;
      const know = R_(p, 'b_count');
      const v = Math.min(10, n);
      const bc = n === 1 ? '#ffd860' : v <= 5 ? '#46c98a' : v <= 8 ? '#ffb04a' : '#d8405a';
      const w = know ? 9 : 5;
      px(X + 6, up - 2, w + 2, 9, '#0b0910');
      px(X + 7, up - 1, w, 7, bc);
      if (know) {
        G.text(c, n === 10 ? 'X' : FACE[n], X + 12, up - 1, '#1c1630', 'c', 1, true);
      } else {
        px(X + 9, up + 2, 1, 1, '#fff');
      }
    } // the next card: green low, amber middling, red high, gold an ace
  };
  const toss = (p, o) => {
    const k = luck(p);
    volley(
      p,
      { k: 'h_gcard', s: 290, life: 0.42 + total(p) * 0.012, dmg: 6.2 * k, kb: 22, sfx: 'shoot' },
      { ...o, n: 2, spread: 0.13, m: 13 },
    );
  };
  const guard = fn =>
    function (p) {
      if (p.buffs.busted > 0) {
        p.cd.fire = 0.1;
        return;
      }
      fn.call(this, p);
    };
  def('gambler', {
    name: 'Gambler',
    title: 'Never Knowingly Ahead',
    botRange: 78,
    stats: { maxHp: 9, ultGain: 0.5, speed: 78 },
    blurb:
      'Lost a house, a horse and a surname at cards, and won two of them back. Came in out of the snow to ask if anybody fancied a hand.',
    primary: {
      name: 'Quick Deal',
      desc: 'Flick two cards at a time. The higher the hand you are holding, the further they fly and the harder they cut.',
      pace: 0.34,
    },
    passive: {
      name: 'Marked Backs',
      desc: 'You can tell what is on top of the deck: green is low, amber middling, red high, gold an ace. Dashing shuffles it.',
    },
    dashDur: 0.2,
    dashMul: 1.05,
    dashDesc: 'Cut the deck: a quick slide that swaps the next card for another.',
    volley: toss,
    fire: guard(p => {
      p.cd.fire = 0.34 / rate(p);
      toss(p, { mul: 1 });
      fired(p);
    }),
    a1: {
      name: 'Hit',
      desc: 'Draw a card, or two to start a hand. Over 21 is a bust: for 2s you are slow and cannot attack, and Hit is gone for 5s.',
      cd: 0.9,
      minor: true,
      use(p) {
        return deal(p, pull, hand(p).length ? 1 : 2);
      },
    },
    a2: {
      name: 'Stand',
      desc: 'Throw the whole hand. Range and damage climb with the total. Exactly 21 hits everything around you far harder, stuns, and clears bullets.',
      cd: 4,
      aim: p => {
        const t = total(p);
        const S = stake(t);
        return t >= 21
          ? { shape: 'circle', r: 128 * reach(p), range: 0 }
          : { shape: 'cone', len: S.len * reach(p), arc: 1.15, range: 0 };
      },
      use(p) {
        const t = cash(p);
        if (!t) return false;
        const S = stake(t);
        const m = p.data.pay;
        const q = { x: p.x, y: p.y, ang: p.aim };
        if (t >= 21) {
          const r = 128 * reach(p);
          ps(p, { shape: 'circle', ...q, r, dmg: S.dmg * m, kb: 170, status: { stun: 1.4 } });
          ps(p, { shape: 'cone', ...q, len: r, arc: 6.28, dmg: 0, vis: 'fan21', big: 1 });
          G.clearBullets(p.x, p.y, r);
          G.shake(6);
          G.castSfx('explode', p.x, p.y);
        } else {
          ps(p, {
            shape: 'cone',
            ...q,
            len: S.len * reach(p),
            arc: 1.15,
            dmg: S.dmg * m,
            kb: 60 + t * 4,
            vis: 'fan21',
          });
          G.castSfx('heavySlash', p.x, p.y);
          if (t > 16) G.shake(2);
        }
      },
    },
    ult: {
      name: 'All In',
      desc: 'For 7s you cannot bust: anything over 21 counts as 21. Hit and Stand come back almost at once.',
      use(p) {
        G.buffPlayer(p, 'allin', 7);
        delete p.buffs.busted;
        G.recalc(p);
        p.cd.a1 = p.cd.a2 = 0;
        p.cd.fire = 0;
        ultLock(p, 7);
        G.castFx('h_21', p.x, p.y);
        G.castSfx('levelTitle', p.x, p.y);
        G.nova(p, p.x, p.y, 60, 30, { kb: 180, color: '#ffd860', ult: false });
      },
    },
    update(p) {
      const D = p.data;
      if (D.next == null) D.next = pull();
    },
    onDash(p) {
      const D = p.data;
      D.next = D.get ? D.get() : pull();
      G.sfx('page', p.x, p.y);
      G.castFx('spark', p.x, p.y - 10, { color: '#46c98a' });
    },
    /** practice bots play like a cautious uncle */
    botOk(p, k) {
      const t = total(p);
      if (k === 'a1') return !!p.buffs.allin || t < 15 || t + Math.min(10, p.data.next || 10) <= 21;
      if (k === 'a2') {
        return t >= 17 || (t > 0 && !p.buffs.allin && t + Math.min(10, p.data.next || 10) > 21);
      }
      return true;
    },
  });
  icon('gambler', 'primary', px => {
    px.line(2, 11, 6, 8, '#f6f2e6');
    px(5, 3, 6, 8, '#f6f2e6');
    px(7, 5, 2, 3, '#d8405a');
    px(2, 4, 3, 1, '#46c98a');
    px(1, 7, 3, 1, '#46c98a');
  });
  icon('gambler', 'a1', px => {
    px(2, 3, 6, 8, '#c2baac');
    px(5, 2, 6, 9, '#f6f2e6');
    px(7, 4, 2, 5, '#46c98a');
    px(6, 6, 4, 1, '#46c98a');
  });
  icon('gambler', 'a2', px => {
    for (let i = 0; i < 4; i++) {
      px.line(6, 12, 2 + i * 3, 3 + (i === 0 || i === 3 ? 1 : 0), i & 1 ? '#c2baac' : '#f6f2e6', 3);
    }
    px(5, 5, 1, 2, '#d8405a');
    px(8, 5, 1, 2, '#d8405a');
    px(5, 11, 4, 2, '#ecc6a0');
  });
  icon('gambler', 'ult', px => {
    for (const [x, y, c] of [
      [2, 9, '#d8405a'],
      [2, 6, '#46c98a'],
      [8, 9, '#ffd860'],
      [8, 6, '#d8405a'],
      [8, 3, '#5ab8e8'],
    ]) {
      px(x, y, 5, 3, c);
      px(x, y, 5, 1, '#fff');
      px(x, y + 2, 5, 1, '#1c1630');
    }
  });
  VI(
    'gambler',
    'fire',
    'dice',
    {
      name: 'Loaded Bones',
      desc: 'Roll two dice that bounce off walls. They hit for what they show, and a double goes off with a bang.',
      pace: 0.44,
      volley(p, o) {
        const a = G.R.i(1, 6);
        const b = G.R.i(1, 6);
        const k = luck(p);
        volley(
          p,
          {
            k: 'h_die',
            s: 230,
            life: 0.62 + total(p) * 0.012,
            bounce: 1,
            kb: 40,
            sfx: 'click',
            dmg: (a + b) * 1.15 * k,
          },
          { ...o, n: 2, spread: 0.16, m: 12 },
          a === b ? { end: q => G.nova(p, q.x, q.y, 26, 5 + a * 1.6, { color: '#f6f2e6', kb: 60 }) } : undefined,
        );
      },
      fire: guard(function (p) {
        p.cd.fire = 0.44 / rate(p);
        this.volley(p, { mul: 1 });
        fired(p);
      }),
    },
    px => {
      px(2, 5, 6, 6, '#f6f2e6');
      px(3, 6, 1, 1, '#d8405a');
      px(6, 9, 1, 1, '#d8405a');
      px(8, 2, 5, 5, '#f6f2e6');
      px(10, 4, 1, 1, '#d8405a');
    },
  );
  VI(
    'gambler',
    'fire',
    'coin',
    {
      name: 'Double or Nothing',
      desc: 'Flip one gold piece straight through everyone. Heads it hits hard; tails it barely does.',
      pace: 0.48,
      volley(p, o) {
        const heads = G.R.chance(0.55);
        volley(
          p,
          {
            k: heads ? 'h_coin' : 'h_coin',
            s: heads ? 330 : 220,
            life: 0.55 + total(p) * 0.012,
            pierce: 4,
            dmg: (heads ? 26 : 7) * luck(p),
            sx: heads ? 1.25 : 0.8,
            kb: heads ? 90 : 10,
            sfx: 'coin',
          },
          { ...o, m: 12, spread: 0.2 },
        );
      },
      fire: guard(function (p) {
        p.cd.fire = 0.48 / rate(p);
        this.volley(p, { mul: 1 });
        fired(p);
      }),
    },
    px => {
      px.disc(7, 7, 5, '#a8762a');
      px.disc(6.5, 6.5, 4.2, '#ffd860');
      px(6, 4, 2, 5, '#fff2b0');
    },
  );
  VI(
    'gambler',
    'a1',
    'double',
    {
      name: 'Double Down',
      desc: 'Draw one card and count it twice. You get there in half the time, or go over in half the time.',
      cd: 1.3,
      minor: true,
      use(p) {
        const D = p.data;
        if (total(p) >= 21) return false;
        const c = D.next || pull();
        D.hand = [...hand(p), c, c];
        D.next = pull();
        D.cardT = G.time;
        G.sfx('page', p.x, p.y);
        settle(p);
      },
    },
    px => {
      for (const [x, y] of [
        [2, 4],
        [7, 2],
      ]) {
        px(x, y, 5, 8, '#f6f2e6');
        px(x + 1, y + 2, 3, 3, '#d8405a');
      }
    },
  );
  const low = () => G.R.i(2, 6);
  VI(
    'gambler',
    'a1',
    'marked',
    {
      name: 'Shaved Deck',
      desc: 'Only twos to sixes. You will hardly ever bust, but it takes far longer to get anywhere.',
      cd: 1.25,
      minor: true,
      use(p) {
        p.data.get = low;
        if ((p.data.next || 9) > 6) p.data.next = low();
        return deal(p, low, hand(p).length ? 1 : 2);
      },
    },
    px => {
      px(4, 2, 7, 9, '#f6f2e6');
      for (const [x, y] of [
        [5, 3],
        [8, 3],
        [5, 7],
        [8, 7],
      ])
        px(x, y, 2, 2, '#46c98a');
      px(2, 11, 10, 1, '#c2baac');
    },
  );
  VI(
    'gambler',
    'a2',
    'split',
    {
      name: 'Fifty-Two Pickup',
      desc: 'Throw the hand in the air: one seeking card for every two points. Exactly 21 lets go of twenty-one of them.',
      cd: 4,
      use(p) {
        const t = cash(p);
        if (!t) return false;
        const n = t >= 21 ? 21 : Math.ceil(t / 2);
        const m = p.data.pay;
        for (let i = 0; i < n; i++) {
          const q = G.fire({
            p,
            k: 'h_gcard',
            x: p.x,
            y: p.y - 6,
            a: p.aim + (t >= 21 ? (i / n) * TAU : (i - (n - 1) / 2) * 0.24),
            s: 200,
            life: 1.3,
            dmg: 9 * m,
            pierce: 1,
            home: 7,
            kb: 20,
            sfx: i ? undefined : 'page',
          });
          if (q) q.noProc = i > 5;
        }
        if (t >= 21) {
          G.clearBullets(p.x, p.y, 70);
          G.shake(4);
        }
      },
    },
    px => {
      for (const [x, y] of [
        [2, 2],
        [8, 1],
        [5, 6],
        [1, 9],
        [9, 9],
      ]) {
        px(x, y, 4, 4, '#f6f2e6');
        px(x + 1, y + 1, 2, 2, x & 1 ? '#d8405a' : '#46c98a');
      }
    },
  );
  VI(
    'gambler',
    'a2',
    'cashout',
    {
      name: 'Cash Out',
      desc: 'Take the money and leave. 12 or more is 1 shield, 17 is 2 and Haste, and 21 is 3 and heals you 1. Shoves foes away.',
      cd: 9,
      aim: self(48),
      use(p) {
        const t = cash(p);
        if (!t) return false;
        const n = t >= 21 ? 3 : t >= 17 ? 2 : t >= 12 ? 1 : 0;
        if (n) G.shieldPlayer(p, n);
        if (n > 1) G.buffPlayer(p, 'haste', 3);
        if (n > 2) G.healPlayer(p, 1);
        G.nova(p, p.x, p.y, 48 * reach(p), 6 + t, { kb: 220, color: '#ffd860', sfx: 'coin' });
        G.clearBullets(p.x, p.y, 48);
      },
    },
    px => {
      px.ell(7, 9, 5, 4, '#a8762a');
      px.ell(6, 8, 4.4, 3.4, '#c8a04a');
      px(5, 2, 4, 3, '#a8762a');
      px(6, 6, 1, 5, '#fff2b0');
      px(5, 7, 3, 1, '#fff2b0');
    },
  );
  VI(
    'gambler',
    'ult',
    'dealer',
    {
      name: 'The House Wins',
      desc: 'Five cards the size of doors come down on whoever is nearest. Face cards and aces hit hardest.',
      use(p) {
        for (let i = 0; i < 5; i++) {
          G.later(p, i * 0.32, () => {
            const t = G.nearEnemy(p.x, p.y, 210);
            const n = pull();
            const v = n === 1 ? 11 : Math.min(10, n);
            const x = t ? t.x + G.R.range(-6, 6) : p.x + G.R.range(-60, 60);
            const y = t ? t.y + G.R.range(-6, 6) : p.y + G.R.range(-40, 40);
            ps(p, {
              shape: 'circle',
              x,
              y,
              r: 38,
              delay: 0.32,
              dmg: 26 + v * 6,
              kb: 120,
              status: { stun: 0.5 },
              vis: 'bigcard',
              big: n,
              isUlt: 1,
              sfx: 'slam',
            });
            G.later(p, 0.32, () => G.clearBullets(x, y, 38));
          });
        }
        G.castSfx('page', p.x, p.y);
        ultLock(p, 4);
      },
    },
    px => {
      px(3, 1, 8, 12, '#f6f2e6');
      px(5, 5, 2, 2, '#d8405a');
      px(7, 5, 2, 2, '#d8405a');
      px(5, 6, 4, 2, '#d8405a');
      px(6, 8, 2, 1, '#d8405a');
      px(4, 2, 1, 2, '#1c1630');
    },
  );
  VI(
    'gambler',
    'ult',
    'slots',
    {
      name: 'One-Armed Bandit',
      desc: 'Pull the lever. Coins rain on your foes for 5s, or you win 3 shields and 2 health, or everyone is stunned and your ability is ready. Sometimes it is all three.',
      aim: { shape: 'circle', r: 88, range: 0 },
      use(p) {
        const w = G.R.f();
        const all = w < 0.12;
        const k = all ? -1 : G.R.i(0, 2);
        const x = p.x;
        const y = p.y;
        if (all || k === 0) {
          ps(p, {
            shape: 'circle',
            x,
            y,
            r: 96,
            active: 5,
            tick: 0.4,
            dmg: 17,
            follow: 'p' + p.id,
            vis: 'jackpot',
            isUlt: 1,
          });
        }
        if (all || k === 1) {
          G.shieldPlayer(p, 3);
          G.healPlayer(p, 2);
        }
        if (all || k === 2) {
          G.nova(p, x, y, 170, 70, { status: { stun: 2.6 }, color: '#ffd860', ult: false });
          G.clearBullets(x, y, 170);
          p.cd.a2 = 0;
        } else {
          G.nova(p, x, y, 70, 30, { kb: 160, color: '#ffd860', ult: false });
        }
        say(p, all ? 'JACKPOT' : ['COINS', 'CHERRIES', 'BELLS'][k]);
        G.castFx('h_21', x, y);
        G.castSfx(k === 2 ? 'bell' : 'coin', x, y);
        ultLock(p, 5);
      },
    },
    px => {
      px(2, 3, 9, 8, '#d8405a');
      px(3, 5, 7, 4, '#f6f2e6');
      for (let i = 0; i < 3; i++) px(3 + i * 2 + (i ? 1 : 0), 6, 1, 2, '#1c1630');
      px(12, 3, 1, 6, '#c2baac');
      px(11, 2, 3, 2, '#ffd860');
    },
  );

  // ═════════ the Angler: hook one, throw it at the others ═════════
  const boatless = e => {
    const d = G.enemies[e.type];
    return d.boss || d.heavy;
  };
  const liveFoe = e => e && !e.dead && !(e.flags & 32) && !(e.spawnT > 0);
  const lineLen = p => (R_(p, 'l_line') ? 1.2 : 1) * reach(p);
  const rodTip = p => [p.x + cos(p.aim || 0) * 17, p.y - 9 + sin(p.aim || 0) * 12];
  /** shove a foe about d pixels (foes slow by .86 a frame, so a push of v carries .119 v) */
  const haul = (p, e, d, a, dmg = 0, o = {}) =>
    G.damageEnemy(e, dmg, { p, noHook: !dmg, silent: !dmg, ang: a, kb: (d * 8.4) / (p.stats.knock || 1), ...o });
  const sag = (c, x0, y0, x1, y1, drop, col) => {
    const q = G.pen(c);
    const n = Math.max(3, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
    let X = x0;
    let Y = y0;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const a = x0 + (x1 - x0) * u;
      const b = y0 + (y1 - y0) * u + sin(u * Math.PI) * drop;
      q.line(X, Y, a, b, col, 1);
      X = a;
      Y = b;
    }
  };
  const splash = (x, y, n = 10, v = 60) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      G.part({
        x: x + cos(a) * 4,
        y,
        vx: cos(a) * v,
        vy: -40 - Math.random() * v,
        grav: 260,
        life: 0.5,
        size: 1 + (i & 1),
        col: ['#dff8ff', '#6fd0e8', '#3a86b8'][i % 3],
      });
    }
    G.part({ x, y, shape: 'ring', r0: 3, r1: 8 + n, life: 0.3, col: '#bfeefa', size: 1 });
  };
  FX.h_splash = (x, y, o) => splash(x, y, o.n, o.v);
  VIS.cast = s =>
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      const u = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
      const d = 14 + (s.len - 14) * u;
      const X = s.x + cos(s.ang) * d;
      const Y = s.y - 4 + sin(s.ang) * d;
      sag(c, s.x + cos(s.ang) * 17, s.y - 9 + sin(s.ang) * 12, X, Y, k < 0.35 ? -14 * (1 - u) : 6 * u, '#e8f4f8');
      G.draw(c, s.big ? 'h_b_harpoon' : 'h_lure', 0, X, Y, s.big ? { rot: s.ang || 0.001 } : null);
    });
  VIS.plop = s => splash(s.x, s.y, 7, 40);
  VIS.net = s =>
    fnPart(1.3, (c, q) => {
      const k = Math.min(1, q.t * 5);
      const shut = q.t > 0.3 ? Math.max(0.35, 1 - (q.t - 0.3) * 2) : 1;
      const R = s.r * k * shut;
      const p = G.pen(c);
      c.globalAlpha = Math.min(1, (q.life - q.t) * 3);
      for (let i = -3; i <= 3; i++) {
        const o = i / 3.5;
        const h = Math.sqrt(1 - o * o) * R;
        p.line(s.x + o * R, s.y - h * 0.85, s.x + o * R, s.y + h * 0.85, '#d8c49a', 1);
        p.line(s.x - h, s.y + o * R * 0.85, s.x + h, s.y + o * R * 0.85, '#d8c49a', 1);
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        plot(c, s.x + cos(a) * R - 1, s.y + sin(a) * R * 0.85 - 1, 3, i & 1 ? '#ff6a5a' : '#fff4e4');
      }
      c.globalAlpha = 1;
    });
  VIS.whirl = s =>
    fnPart(0.42, (c, q) => {
      const k = q.t / q.life;
      const a = s.ang + k * 7.4;
      const R = s.r * Math.min(1, k * 4);
      for (let i = 0; i < 26; i++) {
        const b = a - i * 0.07;
        plot(c, s.x + cos(b) * R, s.y + sin(b) * R * 0.92, i < 8 ? 2 : 1, i < 5 ? '#fff' : '#6fd0e8');
      }
      sag(c, s.x, s.y - 8, s.x + cos(a) * R, s.y + sin(a) * R * 0.92, 0, '#e8f4f8');
      G.draw(c, 'h_lure', 0, s.x + cos(a) * R, s.y + sin(a) * R * 0.92, null);
    });
  VIS.wavewall = s =>
    fnPart(0.5, (c, q) => {
      const k = q.t / q.life;
      const D = s.len * Math.min(1, k * 1.5);
      const n = Math.ceil(D * s.arc * 1.3) + 4;
      const p = G.pen(c);
      c.globalAlpha = Math.min(1, (1 - k) * 2.5);
      for (let i = 0; i <= n; i++) {
        const a = s.ang + (i / n - 0.5) * s.arc;
        const e = Math.min(1, i / 9, (n - i) / 9);
        const h = Math.round((8 + sin(i * 0.17 + q.t * 20) * 2.4 + sin(i * 0.51 - q.t * 13) * 1.2) * e);
        const X = Math.round(s.x + cos(a) * D);
        const Y = Math.round(s.y + sin(a) * D);
        if (h < 1) continue;
        p(X, Y - h, 3, h + 2, '#3a86b8');
        p(X + 1, Y - h, 2, h - 3, '#6fd0e8');
        if ((i * 7) % 11 < 2) p(X + 1, Y - h * 0.45, 1, 2, '#a8ecf8');
        p(X, Y - h - 1 - (i % 5 === 0 ? 1 : 0), 2, 2, '#f0fcff');
      }
      c.globalAlpha = 1;
    });
  /** the fish comes up at one end (ang, len: where from, seen from the landing) and goes in at the other */
  VIS.bigfish = s => {
    splash(s.x + cos(s.ang) * s.len, s.y + sin(s.ang) * s.len, 14, 90);
    fnPart(s.delay + 0.12, (c, q) => {
      const u = Math.min(1, q.t / s.delay);
      const d = s.len * (1 - u);
      const h = sin(u * Math.PI) * (40 + s.len * 0.25);
      const X = s.x + cos(s.ang) * d;
      const Y = s.y + sin(s.ang) * d;
      const left = cos(s.ang) > 0;
      const tilt = cos(u * Math.PI) * 1;
      c.globalAlpha = 0.35;
      G.pen(c).ell(X, Y, 24 - h * 0.12, 9 - h * 0.05, '#0b0910');
      c.globalAlpha = 1;
      if (u < 1) {
        G.draw(c, 'h_bigfish', q.t * 9, X, Y - h - 6, { flip: left, rot: (left ? tilt : -tilt) || 0.001 });
      }
    });
  };
  VIS.kraken = s => {
    splash(s.x, s.y, 24, 110);
    fnPart(s.active, (c, q) => {
      const g = Math.min(1, q.t * 3, (q.life - q.t) * 3);
      const p = G.pen(c);
      c.globalAlpha = 0.4 * g;
      p.ell(s.x, s.y, s.r, s.r * 0.8, '#173a5c');
      p.ell(s.x, s.y, s.r * 0.7, s.r * 0.55, '#0c1e38');
      c.globalAlpha = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        const R = s.r * (i & 1 ? 0.45 : 0.82);
        const x = s.x + cos(a) * R;
        const y = s.y + sin(a) * R * 0.8;
        const sw = sin(q.t * 7 + i * 1.7);
        for (let j = 0; j < 49; j++) {
          const u = j / 48;
          const w = Math.max(1, Math.round(9 * (1 - u)));
          const X = Math.round(x + sw * u * u * 24);
          const Y = Math.round(y - u * 40 * g + abs(sw) * u * u * 14);
          const L = X - (w >> 1);
          p(L - 1, Y, w + 2, 1, '#3a1430');
          p(L, Y, w, 2, '#8a3a6a');
          p(L, Y, Math.ceil(w * 0.6), 2, '#d0608a');
          if (w > 4) p(L + 1, Y, 1, 1, '#f08cb0');
          if (j % 6 === 2 && w > 2) p(L + w - 2, Y, 1, 2, '#ffd0d8');
        }
      }
    });
  };
  VIS.trawl = s =>
    fnPart(0.7, (c, q) => {
      const R = s.r * (1 - q.t / q.life);
      const p = G.pen(c);
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const b = ((i + 1) / n) * TAU;
        p.line(s.x + cos(a) * R, s.y + sin(a) * R * 0.9, s.x + cos(b) * R, s.y + sin(b) * R * 0.9, '#d8c49a', 2);
        p.line(s.x + cos(a) * R, s.y + sin(a) * R * 0.9, s.x + cos(b) * R * 0.7, s.y + sin(b) * R * 0.63, '#a88a5c', 1);
        if (i % 2) plot(c, s.x + cos(a) * R - 2, s.y + sin(a) * R * 0.9 - 2, 4, '#ff6a5a');
      }
    });
  /** the line itself: it hangs from the rod to whoever is on the hook, and it is what remembers that somebody is */
  const fullCd = p => 5 * (((G.infusionOf && G.infusionOf(p, 'a1')) || {}).cd || 1);
  const onHook = p => mine(p, 'h_line')[0];
  M.h_line = {
    r: 3,
    update(m, p, dt) {
      const e = G.enemy(m.data.e);
      if (!p || p.dead || p.downed || !liveFoe(e)) {
        m.life = 0;
        return;
      }
      m.x = e.x;
      m.y = e.y;
      const d = G.dist(p.x, p.y, e.x, e.y);
      if (d > 230) {
        m.life = 0;
        return;
      }
      m.tug = (m.tug == null ? 0.3 : m.tug) - dt;
      if (m.tug <= 0 && d > 40) {
        m.tug = 0.2;
        haul(p, e, Math.min(50, d - 30), G.ang(e.x, e.y, p.x, p.y));
      }
    },
    draw(c, m) {
      const p = G.player(m.pid);
      if (!p || p.dead) return;
      const [x, y] = rodTip(p);
      const low = m.life < 0.6 && (m.t * 14) & 1;
      sag(c, x, y, m.x, m.y - 6, 2 + sin(m.t * 40), low ? '#ff6a5a' : '#fff');
      G.draw(c, 'h_lure', 0, m.x, m.y - 6, null);
    },
    end(m, p) {
      if (p && !m.thrown) p.cd.a1 = Math.max(p.cd.a1, fullCd(p));
    },
  };
  /** a foe on its way through the air into its friends */
  const flight = (p, dt) => {
    const D = p.data;
    if (!D.flung || !D.flung.length) return;
    D.flung = D.flung.filter(f => {
      const e = G.enemy(f.id);
      f.t -= dt;
      if (!e || e.dead) return false;
      const m = R_(p, 'l_bowl') ? 1.4 : 1;
      const smash = (x, y) => {
        G.castFx('blast', x, y, { r: 20, color: '#6fd0e8' });
        G.castSfx('slam', x, y);
        G.shake(4);
        if (R_(p, 'l_wall')) {
          p.ult = Math.min(100, p.ult + 4);
          p.cd.a2 -= 1;
        }
      };
      for (const o of G.enemiesIn(e.x, e.y, e.r + 22)) {
        if (o.id !== e.id && liveFoe(o) && !f.hit.includes(o.id) && G.dist(e.x, e.y, o.x, o.y) < e.r + o.r + 8) {
          f.hit.push(o.id);
          G.damageEnemy(o, 36 * m, { p, kb: 190, ang: G.ang(e.x, e.y, o.x, o.y), status: { stun: 0.6 } });
          if (f.hit.length < 3) G.damageEnemy(e, 26 * m, { p });
          smash(o.x, o.y);
        }
      }
      if (f.t < 0.42 && G.blocked(e.x + cos(f.a) * 9, e.y + sin(f.a) * 9, 5, false)) {
        G.damageEnemy(e, 30 * m, { p, status: { stun: 1 } });
        smash(e.x, e.y);
        return false;
      }
      return f.t > 0 && f.hit.length < 4;
    });
  };
  const reelTo = (p, x, y, t, fn) => {
    const q = landing(p, x, y);
    p.iframes = Math.max(p.iframes, t + 0.25);
    p.slide = { x: q.x, y: q.y, t };
    G.later(p, t, fn);
  };
  const firstOn = (p, L, w) => {
    let b = null;
    let bd = L;
    const X = p.x + cos(p.aim) * L;
    const Y = p.y + sin(p.aim) * L;
    for (const e of G.enemyList) {
      if (liveFoe(e) && seg(e.x, e.y, p.x, p.y, X, Y) < e.r + w) {
        const d = G.dist(p.x, p.y, e.x, e.y);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
    }
    return b;
  };
  const patient = p => {
    const D = p.data;
    const on = R_(p, 'l_calm') && D.calm >= 0.9;
    D.calm = 0;
    return on ? 1.7 : 1;
  };
  const castLine = (p, o) => {
    const L = 116 * lineLen(p);
    const t = G.aimPoint(p, L, 90);
    const d = G.clamp(G.dist(p.x, p.y, t.x, t.y), 34, L);
    const q = at(p, o);
    const m = o.mul * more(p);
    const hv = R_(p, 'l_heavy');
    ps(p, {
      shape: 'line',
      ...q,
      ang: p.aim,
      len: d,
      w: 12,
      dmg: 7 * m * (hv ? 0.5 : 1),
      kb: 15,
      vis: 'cast',
      sfx: 'shoot',
    });
    ps(p, {
      shape: 'circle',
      x: q.x + cos(p.aim) * d,
      y: q.y + sin(p.aim) * d,
      r: 17 * reach(p),
      delay: 0.09,
      dmg: 13.5 * m * (hv ? 1.6 : 1),
      kb: 45,
      vis: 'plop',
    });
  };
  W.angler = (c, p, x, y, a, s, age, o) => {
    if (s === 'under') return;
    const k = Math.max(0, 1 - age / 0.22);
    const f = cos(a) < 0 ? 1 : -1;
    const held = p.id && G.minions.some(m => m.type === 'h_line' && m.pid === p.id);
    const r = a + f * (held ? 0.55 + sin(G.time * 30) * 0.05 : 0.3 - k * 0.7);
    wpn(c, 'rod', 0, x + cos(a) * 5, y + 2 + sin(a) * 4, r || 0.001, { flash: o.flash });
  };
  def('angler', {
    name: 'Angler',
    title: 'You Should Have Seen It',
    botRange: 78,
    stats: { maxHp: 9, ultGain: 0.46, speed: 75 },
    blurb:
      'Has been fishing the same hole in the ice for eleven years. Last week something in it pulled back, so he came down to have a word.',
    primary: {
      name: 'Cast Off',
      desc: 'Flick the line to where you point. The lure at the end of it hits far harder than the line does.',
      pace: 0.5,
    },
    passive: { name: 'Two Birds', desc: 'A thrown foe hurts everyone it hits, and itself. Walls count too.' },
    dashDur: 0.24,
    dashDesc: 'Wet Boots: a long, quick slide.',
    dashMul: 1.1,
    volley: castLine,
    fire(p) {
      p.cd.fire = 0.5 / rate(p);
      castLine(p, { mul: patient(p) });
      fired(p);
    },
    a1: {
      name: 'Hook',
      desc: 'Hook the first foe in line and reel it in. For 2.2s it is on your line: press again to throw it where you aim. If it is too big to pull, it pulls you, and you land boots first.',
      cd: 5,
      minor: true,
      aim: p =>
        onHook(p)
          ? { shape: 'line', len: 130, w: 24, range: 0 }
          : { shape: 'line', len: 170 * lineLen(p), w: 18, range: 0 },
      use(p) {
        const held = onHook(p);
        if (held) {
          const e = G.enemy(held.data.e);
          held.thrown = true;
          G.delMinion(held);
          if (!liveFoe(e)) return false;
          haul(p, e, 150, p.aim, 14, { status: { stun: 0.7 } });
          (p.data.flung = p.data.flung || []).push({ id: e.id, a: p.aim, t: 0.5, hit: [] });
          G.castFx('h_splash', e.x, e.y, { n: 8, v: 50 });
          G.castSfx('sweep', p.x, p.y);
          if (has(p, 'luckylure')) {
            const n = G.lvOf(p, 'luckylure') > 1 ? 0.45 : 0.6;
            G.later(p, 0.02, () => {
              p.cd.a1 = Math.min(p.cd.a1, fullCd(p) * n);
            });
          }
          return;
        }
        const L = 170 * lineLen(p);
        const e = firstOn(p, L, 10);
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: e ? G.dist(p.x, p.y, e.x, e.y) : L,
          w: 4,
          dmg: 0,
          vis: 'cast',
        });
        G.castSfx('arrow', p.x, p.y);
        if (!e) {
          G.later(p, 0.02, () => {
            p.cd.a1 = Math.min(p.cd.a1, 1);
          });
          return;
        }
        p.data.hk = { id: e.id, t: G.time + 5 };
        G.hook(p, 'onAbility', 'a1');
        const a = G.ang(e.x, e.y, p.x, p.y);
        const d = G.dist(p.x, p.y, e.x, e.y);
        if (boatless(e)) {
          G.damageEnemy(e, 16, { p });
          reelTo(p, e.x + cos(a) * (e.r + 14), e.y + sin(a) * (e.r + 14), 0.22, () => {
            G.nova(p, p.x, p.y, 36 * reach(p), 34, { color: '#6fd0e8', kb: 120, status: { stun: 0.5 }, sfx: 'slam' });
            G.clearBullets(p.x, p.y, 34);
          });
          return;
        }
        haul(p, e, Math.max(0, d - 28), a, 16, { status: { stun: 2.2, slow: 2.2 } });
        for (const m of mine(p, 'h_line')) G.delMinion(m);
        G.addMinion(p, 'h_line', e.x, e.y, 2.2, { e: e.id });
        G.later(p, 0.02, () => {
          if (onHook(p)) p.cd.a1 = 0.2;
        });
      },
    },
    a2: {
      name: 'Cast Net',
      desc: 'Throw a weighted net. It closes on everyone under it, drags them into one heap, and holds them for 1.2s.',
      cd: 8,
      aim: p => ({ shape: 'circle', r: 46 * reach(p), range: 125, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 125, 60);
        const r = 46 * reach(p);
        const x = t.x;
        const y = t.y;
        ps(p, {
          shape: 'circle',
          x,
          y,
          r,
          delay: 0.22,
          dmg: 24,
          status: { stun: 1.2, slow: 2 },
          vis: 'net',
          sfx: 'sweep',
        });
        G.later(p, 0.26, () => {
          for (const e of G.enemiesIn(x, y, r + 6)) {
            if (liveFoe(e)) haul(p, e, G.dist(e.x, e.y, x, y) * 0.75, G.ang(e.x, e.y, x, y));
          }
        });
      },
    },
    ult: {
      name: 'The One That Got Away',
      desc: 'It is here, and it is as big as he said. A giant fish leaps through your foes three times, swallowing bullets.',
      use(p) {
        let x = p.x;
        let y = p.y;
        for (let i = 0; i < 3; i++) {
          G.later(p, i * 0.75, () => {
            const L = G.enemiesIn(p.x, p.y, 230)
              .filter(liveFoe)
              .sort((a, b) => G.dist(x, y, a.x, a.y) - G.dist(x, y, b.x, b.y));
            const e = L[i % Math.min(3, L.length || 1)];
            const a = p.aim + (i - 1) * 0.8;
            const X = e ? e.x : p.x + cos(a) * 80;
            const Y = e ? e.y : p.y + sin(a) * 80;
            const far = G.dist(x, y, X, Y) < 30;
            if (far) {
              x = X + (i & 1 ? 60 : -60);
              y = Y + 12;
            }
            ps(p, {
              shape: 'circle',
              x: X,
              y: Y,
              r: 54,
              delay: 0.5,
              dmg: 68,
              kb: 190,
              status: { stun: 0.7 },
              vis: 'bigfish',
              ang: G.ang(X, Y, x, y),
              len: G.dist(x, y, X, Y),
              isUlt: 1,
            });
            G.castSfx('teleport', x, y);
            G.later(p, 0.5, () => {
              G.castFx('h_splash', X, Y, { n: 26, v: 110 });
              G.castSfx('slam', X, Y);
              G.clearBullets(X, Y, 62);
              G.shake(7);
            });
            x = X;
            y = Y;
          });
        }
        ultLock(p, 4);
      },
    },
    update(p, dt) {
      const D = p.data;
      flight(p, dt);
      if (!p.input.fire) D.calm = Math.min(2, (D.calm || 0) + dt);
    },
    onHit(p, d, e) {
      const h = p.data.hk;
      return R_(p, 'l_barb') && h && h.id === e.id && G.time < h.t ? d * 1.15 : d;
    },
    onKill(p, k) {
      const D = p.data;
      if (R_(p, 'l_creel') && D.hk && D.hk.id === k.id && G.time < D.hk.t && G.R.chance(0.4)) {
        G.toHost('r_gold', 2, p.id);
        G.float(k.x, k.y - 14, '+2', '#ffd84a');
      }
    },
    onDash(p) {
      G.castFx('h_splash', p.x, p.y, { n: 6, v: 30 });
      if (R_(p, 'l_wet')) {
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 30,
          active: 3,
          tick: 0.4,
          dmg: 4,
          status: { slow: 1 },
          vis: 'pool',
        });
      }
    },
  });
  VIS.pool = s =>
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 6, (q.life - q.t) * 3);
      const p = G.pen(c);
      c.globalAlpha = 0.5;
      p.ell(s.x, s.y, s.r * k, s.r * 0.75 * k, '#2f78a8');
      p.ell(s.x - 2, s.y - 1, s.r * 0.75 * k, s.r * 0.5 * k, '#5ab8d8');
      c.globalAlpha = 1;
      const u = (q.t * 1.2) % 1;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        plot(c, s.x + cos(a) * s.r * k * u, s.y + sin(a) * s.r * 0.75 * k * u, 1, '#dff8ff');
      }
    });
  const lure = (px, x, y) => {
    px(x, y, 3, 4, '#ff6a5a');
    px(x, y + 2, 3, 2, '#fff4e4');
    px(x + 1, y + 4, 1, 2, '#a4adba');
    px(x + 2, y + 5, 1, 1, '#dfe6f0');
  };
  icon('angler', 'primary', px => {
    px.line(1, 12, 8, 2, '#c08048', 2);
    px.line(9, 2, 11, 6, '#e8f4f8');
    lure(px, 10, 6);
  });
  icon('angler', 'a1', px => {
    px(8, 1, 2, 8, '#dfe6f0');
    px(4, 9, 5, 2, '#a4adba');
    px(3, 6, 2, 4, '#a4adba');
    px(2, 6, 2, 1, '#dfe6f0');
    px(4, 5, 1, 2, '#dfe6f0');
    px(7, 0, 4, 2, '#ff6a5a');
  });
  icon('angler', 'a2', px => {
    for (let i = 0; i < 4; i++) {
      px(2 + i * 3, 2, 1, 9, '#d8c49a');
      px(2, 2 + i * 3, 10, 1, '#a88a5c');
    }
    for (const [x, y] of [
      [1, 1],
      [10, 1],
      [1, 10],
      [10, 10],
    ])
      px(x, y, 3, 3, '#ff6a5a');
  });
  icon('angler', 'ult', px => {
    px.ell(6, 7, 5, 3.4, '#2f7a8a');
    px.ell(6, 8, 4.4, 2, '#f0ecd0');
    px(11, 4, 2, 2, '#2f7a8a');
    px(11, 9, 2, 2, '#2f7a8a');
    px(10, 6, 2, 3, '#2f7a8a');
    px(3, 5, 2, 2, '#fff');
    px(3, 6, 1, 1, '#10202a');
    px(5, 2, 3, 2, '#57b0a8');
  });
  VI(
    'angler',
    'fire',
    'harpoon',
    {
      name: 'Harpoon',
      desc: 'Swap the rod for something with less conversation in it. Slow, heavy, and it goes through everyone in the way.',
      ...prim(0.8, (p, o) => {
        volley(
          p,
          {
            k: 'h_harpoon',
            s: 360,
            life: 0.46 * lineLen(p),
            dmg: 30 * (o.x == null ? patient(p) : 1),
            pierce: 5,
            kb: 90,
            sfx: 'heavySlash',
          },
          { ...o, m: 14 },
        );
      }),
    },
    px => {
      px.line(2, 12, 9, 5, '#a87444', 2);
      px(9, 2, 3, 3, '#dfe6f0');
      px(8, 4, 2, 3, '#a4adba');
      px(11, 1, 2, 2, '#fff');
    },
  );
  VI(
    'angler',
    'fire',
    'fly',
    {
      name: 'Fly Fishing',
      desc: 'Quick little flicks of a feathered fly that turns towards foes. Weak, but it hardly ever misses.',
      ...prim(0.24, (p, o) => {
        volley(
          p,
          {
            k: 'h_fly',
            s: 230,
            life: 0.62 * lineLen(p),
            dmg: 9 * (o.x == null ? patient(p) : 1),
            home: 6,
            kb: 8,
            sfx: 'shoot',
          },
          { ...o, m: 13 },
        );
      }),
    },
    px => {
      px(5, 6, 4, 3, '#57b0a8');
      px(3, 4, 3, 2, '#ff6a5a');
      px(8, 3, 3, 3, '#ffd84a');
      px(9, 8, 3, 1, '#dfe6f0');
      px(11, 6, 1, 3, '#dfe6f0');
      px.line(1, 12, 5, 8, '#e8f4f8');
    },
  );
  M.h_chum = {
    taunt: true,
    r: 7,
    update(m) {
      eat(m, 12);
    },
    draw(c, m) {
      shade(c, m, 14);
      G.draw(c, 'h_chum', m.t * 4, m.x, m.y - (m.t < 0.25 ? sin((m.t / 0.25) * Math.PI) * 18 : 0), {
        alpha: m.life < 1 && (m.t * 12) & 1 ? 0.6 : 1,
      });
    },
    end(m, p) {
      if (p) {
        G.nova(p, m.x, m.y, 50 * reach(p), 46, { color: '#ff6a5a', kb: 140, sfx: 'shatter', status: { slow: 2 } });
        G.castFx('h_splash', m.x, m.y, { n: 18, v: 80 });
      }
    },
  };
  VI(
    'angler',
    'a1',
    'chum',
    {
      name: 'Chum Bucket',
      desc: 'Lob a bucket of something regrettable. Foes go for it instead of you for 3s, it soaks up bullets, and then it goes off.',
      cd: 9,
      aim: { shape: 'circle', r: 50, range: 130 },
      use(p) {
        const t = G.aimPoint(p, 130, 60);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_chum', q.x, q.y, 3);
        G.castFx('h_splash', q.x, q.y, { n: 8, v: 40 });
        G.castSfx('click', q.x, q.y);
      },
    },
    px => {
      px(3, 5, 8, 7, '#8a93a4');
      px(3, 5, 3, 7, '#c2cad6');
      px(3, 4, 8, 2, '#a8443c');
      px(4, 2, 2, 3, '#57b0a8');
      px(8, 1, 2, 4, '#f0ecd0');
    },
  );
  VI(
    'angler',
    'a1',
    'swing',
    {
      name: 'Big Swing',
      desc: 'Swing the hook around your head once. It hits everyone near you and sends them away. For when they are all very close.',
      cd: 5.5,
      aim: self(72),
      use(p) {
        const r = 72 * reach(p);
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          delay: 0.06,
          dmg: 36,
          kb: 280,
          status: { stun: 0.4 },
          vis: 'whirl',
          ang: p.aim,
          sfx: 'sweep',
        });
        G.clearBullets(p.x, p.y, r * 0.7);
      },
    },
    px => {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 5.2;
        px(6 + cos(a) * 5, 6 + sin(a) * 5, 2, 1, i > 8 ? '#fff' : '#6fd0e8');
      }
      px(6, 6, 2, 2, '#ffd84a');
      lure(px, 8, 1);
    },
  );
  VI(
    'angler',
    'a2',
    'wave',
    {
      name: 'Bow Wave',
      desc: 'Kick up a wall of water in front of you. It washes foes away and bullets with them.',
      cd: 7.5,
      aim: p => ({ shape: 'cone', len: 105 * reach(p), arc: 1.5, range: 0 }),
      use(p) {
        const L = 105 * reach(p);
        const a = p.aim;
        ps(p, {
          shape: 'cone',
          x: p.x,
          y: p.y,
          ang: a,
          len: L,
          arc: 1.5,
          dmg: 32,
          kb: 420,
          status: { slow: 2 },
          vis: 'wavewall',
          sfx: 'sweep',
        });
        for (const d of [30, 62, 90]) G.clearBullets(p.x + cos(a) * d, p.y + sin(a) * d, 20 + d * 0.35);
      },
    },
    px => {
      px(2, 8, 11, 4, '#3a86b8');
      px(3, 5, 6, 4, '#6fd0e8');
      px(4, 3, 5, 2, '#f0fcff');
      px(8, 5, 3, 1, '#f0fcff');
      px(2, 11, 11, 1, '#2a5a88');
    },
  );
  VI(
    'angler',
    'a2',
    'zip',
    {
      name: 'Gone Fishing',
      desc: 'Hook a spot on the floor and pull yourself to it. Nothing can touch you on the way, and you arrive with a splash.',
      cd: 6,
      aim: p => ({ shape: 'circle', r: 38 * reach(p), range: 160 }),
      use(p) {
        const t = p.aimPt || G.aimPoint(p, 160, 100);
        const a = G.ang(p.x, p.y, t.x, t.y);
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: a,
          len: Math.max(20, G.dist(p.x, p.y, t.x, t.y)),
          w: 18,
          dmg: 16,
          kb: 40,
          vis: 'cast',
        });
        reelTo(p, t.x, t.y, 0.24, () => {
          G.nova(p, p.x, p.y, 38 * reach(p), 30, { color: '#6fd0e8', kb: 170, status: { stun: 0.4 }, sfx: 'slam' });
          G.clearBullets(p.x, p.y, 40);
          G.castFx('h_splash', p.x, p.y, { n: 16, v: 80 });
        });
      },
    },
    px => {
      px.line(1, 12, 9, 4, '#e8f4f8');
      lure(px, 9, 1);
      px(2, 8, 4, 2, '#ff6a5a');
      px(2, 5, 2, 4, '#ff6a5a');
      px(1, 11, 7, 1, '#6fd0e8');
    },
  );
  VI(
    'angler',
    'ult',
    'kraken',
    {
      name: 'Something Bigger',
      desc: 'He hooked it by accident. For 5s its arms come up through the floor and flatten whoever is standing there.',
      aim: { shape: 'circle', r: 76, range: 130, snap: true },
      use(p) {
        const t = G.aimPoint(p, 130, 70);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 76,
          active: 5,
          tick: 0.4,
          dmg: 19,
          kb: 0,
          status: { slow: 1 },
          vis: 'kraken',
          isUlt: 1,
        });
        for (let i = 0; i < 10; i++) {
          G.later(p, i * 0.5, () => {
            G.clearBullets(t.x, t.y, 60);
            G.castSfx('stomp', t.x, t.y);
          });
        }
        G.shake(5);
        ultLock(p, 5);
      },
    },
    px => {
      for (const [x, h] of [
        [1, 6],
        [5, 10],
        [10, 7],
      ]) {
        px(x, 12 - h, 3, h, '#8a3a6a');
        px(x, 12 - h, 2, h, '#d0608a');
        px(x + 2, 11 - h, 2, 2, '#d0608a');
      }
      px(0, 12, 14, 1, '#3a86b8');
    },
  );
  VI(
    'angler',
    'ult',
    'trawl',
    {
      name: 'The Whole Catch',
      desc: 'Drag every foe around you into one big heap at your feet, stun them, and drop the anchor on it.',
      aim: self(170),
      use(p) {
        const x = p.x + cos(p.aim) * 34;
        const y = p.y + sin(p.aim) * 34;
        const r = 170;
        ps(p, { shape: 'circle', x, y, r, dmg: 24, status: { stun: 2 }, vis: 'trawl', isUlt: 1, sfx: 'sweep' });
        G.clearBullets(p.x, p.y, r);
        G.later(p, 0.05, () => {
          for (const e of G.enemiesIn(x, y, r)) {
            if (liveFoe(e)) haul(p, e, Math.max(0, G.dist(e.x, e.y, x, y) - 8), G.ang(e.x, e.y, x, y));
          }
        });
        ps(p, {
          shape: 'circle',
          x,
          y,
          r: 50,
          delay: 1,
          dmg: 120,
          kb: 160,
          status: { stun: 1 },
          vis: 'anchor',
          isUlt: 1,
          sfx: 'slam',
        });
        G.later(p, 1, () => {
          G.shake(8);
          G.castFx('h_splash', x, y, { n: 24, v: 110 });
        });
        ultLock(p, 3);
      },
    },
    px => {
      px(6, 1, 2, 11, '#8a93a4');
      px(4, 3, 6, 1, '#8a93a4');
      px(2, 8, 1, 3, '#8a93a4');
      px(11, 8, 1, 3, '#8a93a4');
      px(3, 10, 8, 2, '#c2cad6');
      px(5, 0, 4, 2, '#c2cad6');
    },
  );
  VIS.anchor = s =>
    fnPart(s.delay + 0.5, (c, q) => {
      const h = Math.max(0, 1 - q.t / s.delay) ** 1.6 * 210;
      c.globalAlpha = 0.35;
      G.pen(c).ell(s.x, s.y, 18, 8, '#0b0910');
      c.globalAlpha = Math.min(1, (q.life - q.t) * 4);
      G.draw(c, 'h_anchor', 0, s.x, s.y - h, null);
      c.globalAlpha = 1;
    });

  // ═════════ the Gravedigger: graves, and who is in them ═════════
  const plots = p => mine(p, 'h_grave');
  const dead = p => mine(p, 'h_zomb');
  const hands = p => 5 + (R_(p, 'd_deep') ? 2 : 0) + (has(p, 'graveboots') ? 1 : 0);
  FX.h_dirt = (x, y, o) => {
    for (let i = 0; i < (o.n || 12); i++) {
      const a = Math.random() * TAU;
      G.part({
        x: x + cos(a) * 4,
        y,
        vx: cos(a) * 50,
        vy: -40 - Math.random() * 50,
        grav: 260,
        life: 0.5,
        size: 2 + (i & 1),
        col: ['#6a4c34', '#8a6a4a', '#3a2a20'][i % 3],
      });
    }
  };
  VIS.spadeslash = s => VIS.slash({ ...s });
  VIS.crack = s => {
    fnPart(0.45, (c, q) => {
      const k = q.t / q.life;
      const L = s.len * Math.min(1, k * 4);
      const R = G.rng(Math.round(s.x * 3 + s.y));
      const p = G.pen(c);
      let o = 0;
      c.globalAlpha = Math.min(1, (1 - k) * 2);
      for (let d = 8; d < L; d += 5) {
        const n = R.range(-5, 5);
        p.line(
          s.x + cos(s.ang) * d - sin(s.ang) * o,
          s.y + sin(s.ang) * d + cos(s.ang) * o,
          s.x + cos(s.ang) * (d + 5) - sin(s.ang) * n,
          s.y + sin(s.ang) * (d + 5) + cos(s.ang) * n,
          '#1a120e',
          4,
        );
        plot(c, s.x + cos(s.ang) * d + n, s.y + sin(s.ang) * d - 8 * sin(k * 3.1) + n, 2, '#8a6a4a');
        o = n;
      }
      c.globalAlpha = 1;
    });
  };
  VIS.pit = s =>
    fnPart(1.6, (c, q) => {
      const k = Math.min(1, q.t * 6, (q.life - q.t) * 3);
      const p = G.pen(c);
      p.ell(s.x, s.y, s.r * k, s.r * 0.7 * k, '#3a2a20');
      p.ell(s.x, s.y + 1, s.r * 0.84 * k, s.r * 0.55 * k, '#120c0a');
    });
  VIS.hands = s => {
    const P = Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4;
      const r = s.r * 0.9 * Math.sqrt((i + 0.5) / 9);
      return [cos(a) * r, sin(a) * r * 0.85];
    });
    fnPart(s.active, (c, q) => {
      const u = Math.min(1, q.t * 5, (q.life - q.t) * 4);
      const p = G.pen(c);
      P.forEach(([x, y], i) => {
        const X = Math.round(s.x + x + sin(q.t * 6 + i) * 2);
        const h = Math.round((9 + (i % 3) * 2) * u);
        p(s.x + x - 3, s.y + y, 7, 2, '#3a2a20');
        p(X, s.y + y - h, 2, h, '#a8d4a4');
        p(X - 1, s.y + y - h - 2, 1, 3, '#a8d4a4');
        p(X + 1, s.y + y - h - 3, 1, 3, '#a8d4a4');
        p(X + 3, s.y + y - h - 2, 1, 3, '#7fae8a');
      });
    });
  };
  VIS.wake = s =>
    fnPart(s.active, (c, q) => {
      const f = G.player(+String(s.follow).slice(1));
      if (!f) return;
      const out = Math.min(1, q.t * 4, (q.life - q.t) * 3);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + q.t * 2.6;
        const R = s.r * (0.55 + 0.4 * sin(q.t * 3 + i * 2));
        G.draw(c, 'h_zomb', q.t * 6 + i, f.x + cos(a) * R, f.y + sin(a) * R * 0.85 - 3, {
          alpha: 0.5 * out || 0.01,
          flip: sin(a) > 0,
        });
        G.draw(c, 'h_b_wisp', q.t * 8 + i, f.x + cos(a) * R, f.y + sin(a) * R * 0.85 - 9, { alpha: 0.6 * out || 0.01 });
      }
    });
  VIS.tombfall = s =>
    fnPart(s.delay, (c, q) => {
      const h = (1 - q.t / q.life) ** 1.5 * 200;
      c.globalAlpha = 0.35;
      G.pen(c).ell(s.x, s.y, 20 * (1 - h / 230), 9 * (1 - h / 230), '#0b0910');
      c.globalAlpha = 1;
      G.draw(c, 'h_tomb', 0, s.x, s.y - h, null);
    });
  /** turn up a grave, if there is ground there to dig */
  const dig = (p, x, y) => {
    const q = G.blocked(x, y, 4, false) ? landing(p, x, y) : { x, y };
    const L = plots(p);
    if (L.some(m => G.dist(m.x, m.y, q.x, q.y) < 13)) return;
    if (L.length >= 6) G.delMinion(L.sort((a, b) => a.life - b.life)[0]);
    G.addMinion(p, 'h_grave', q.x, q.y, 18);
    G.castFx('h_dirt', q.x, q.y, { n: 10 });
  };
  const rise = (p, x, y, life = 12, o = {}) => {
    const L = dead(p).filter(m => !m.data.big);
    const cap = o.cap || hands(p);
    if (L.length >= cap) G.delMinion(L.sort((a, b) => a.life - b.life)[0]);
    G.addMinion(p, 'h_zomb', x, y, life + (R_(p, 'd_wake') ? 5 : 0) + (G.lvOf && G.lvOf(p, 'graveboots') > 1 ? 3 : 0), {
      s: G.R.i(0, 9),
      ...o.d,
    });
    G.castFx('h_dirt', x, y, {});
  };
  M.h_grave = {
    r: 6,
    update(m, p) {
      if (!p || p.dead) m.life = 0;
    },
    draw(c, m) {
      const k = Math.min(1, m.t * 5);
      const low = m.life < 3 && (m.t * 6) & 1;
      G.draw(c, 'h_grave', 0, m.x, m.y + (1 - k) * 8, { sy: k || 0.01, alpha: low ? 0.5 : 1 });
      if (G.frame % 24 === (m.x | 0) % 24) {
        G.part({ x: m.x + (Math.random() - 0.5) * 8, y: m.y - 6, vy: -16, life: 0.8, col: '#4acfa4' });
      }
    },
  };
  M.h_zomb = {
    r: 6,
    update(m, p, dt) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      if (m.t < 0.45) return;
      const big = m.data.big;
      let e = m.tgt && G.enemy(m.tgt);
      if (!e || e.dead || e.flags & 32 || G.frame % 50 === m.data.s * 5) {
        e = G.nearEnemy(m.x, m.y, 190);
        m.tgt = e ? e.id : 0;
      }
      const t = e || { x: p.x + cos(m.data.s * 0.7) * 26, y: p.y + sin(m.data.s * 0.7) * 20, r: 0 };
      const d = G.dist(m.x, m.y, t.x, t.y);
      const a = G.ang(m.x, m.y, t.x, t.y);
      const near = e ? e.r + (big ? 16 : 9) : 6;
      m.aim = a;
      if (d > 260) {
        const q = landing(p, p.x + 10, p.y + 8);
        m.x = q.x;
        m.y = q.y;
      }
      m.moving = d > near;
      if (m.moving) {
        const o = a + sin(m.t * 2 + m.data.s) * 0.3;
        G.move(m, cos(o) * (big ? 60 : 76) * dt, sin(o) * (big ? 60 : 76) * dt, 3, true);
      }
      m.cd = (m.cd == null ? 0.2 : m.cd) - dt;
      if (e && !m.moving && m.cd <= 0) {
        const w = (R_(p, 'd_work') ? 1.7 : 1) * (G.lvOf && G.lvOf(p, 'graveboots') > 1 ? 1.2 : 1);
        m.hitT = G.time;
        if (big) {
          m.cd = 1;
          G.nova(p, m.x, m.y, 40, 27 * w, {
            color: '#8dffcf',
            kb: 130,
            sfx: 'stomp',
            status: { stun: 0.25 },
            ult: false,
          });
        } else {
          m.cd = 0.8;
          G.damageEnemy(e, 7.5 * w, { p, noHook: true, kb: 20, ang: a, ult: m.data.u ? false : undefined });
          G.castFx('spark', e.x, e.y, { color: '#8dffcf' });
        }
      }
      if (G.time > (m.eatN || 0) && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, m.x, m.y - 4) < 8)) {
        m.eatN = G.time + (big ? 0.1 : 1.4);
        G.clearBullets(m.x, m.y - 4, big ? 20 : 9);
      } // they shamble into the way
    },
    draw(c, m) {
      const k = Math.min(1, m.t / 0.45);
      const z = m.data.big ? 2.1 : 1;
      const bite = G.time - (m.hitT || -9) < 0.15 ? 3 : 0;
      if (!m.mine) {
        m.moving = G.dist(m.x, m.y, m.lx || 0, m.ly || 0) > 0.2;
        m.lx = m.x;
        m.ly = m.y;
      }
      if (k < 1) {
        c.save();
        c.beginPath();
        c.rect(m.x - 30, m.y - 60, 60, 61);
        c.clip();
        G.draw(c, 'h_zomb', 0, m.x, m.y + (1 - k) * 17 * z, { sx: z, sy: z });
        c.restore();
        return;
      }
      shade(c, m, 10 * z);
      G.draw(c, 'h_zomb', m.moving ? m.t * 7 : 0, m.x + cos(m.aim || 0) * bite, m.y, {
        sx: z,
        sy: z,
        flip: cos(m.aim || 0) < 0,
        alpha: m.life < 1.2 && (m.t * 9) & 1 ? 0.5 : 1,
      });
    },
    end(m, p) {
      G.castFx('h_dirt', m.x, m.y, {});
      if (p && !p.dead && R_(p, 'd_spite')) G.nova(p, m.x, m.y, 30, 18, { color: '#8dffcf', kb: 50 });
    },
  };
  M.h_tomb = {
    r: 14,
    update(m, p, dt) {
      if (!p || p.dead) {
        m.life = 0;
        return;
      }
      m.cd = (m.cd == null ? 0.3 : m.cd) - dt;
      if (m.cd <= 0) {
        m.cd = 1.1;
        const a = G.R.range(0, TAU);
        const q = landing(m, m.x + cos(a) * 26, m.y + 6 + sin(a) * 14);
        rise(p, q.x, q.y, 8, { cap: 10, d: { u: 1 } });
      }
    },
    draw(c, m) {
      const j = m.t < 0.2 ? (G.frame & 1) * 2 - 1 : 0;
      G.glow(c, m.x, m.y - 14, 46, '#8dffcf', 0.3 + 0.1 * sin(m.t * 4));
      G.draw(c, 'h_tomb', 0, m.x + j, m.y, { alpha: m.life < 1 && (m.t * 10) & 1 ? 0.5 : 1 });
      if (G.frame % 8 === 0) {
        G.part({ x: m.x + (Math.random() - 0.5) * 40, y: m.y, vy: -26, life: 1, col: '#4acfa4' });
      }
    },
    end(m) {
      G.castFx('h_dirt', m.x, m.y, { n: 24 });
      G.castSfx('crumble', m.x, m.y);
    },
  };
  W.gravedigger = (c, p, x, y, a, s, age, o) => {
    if (s === 'under') return;
    const v = ((p.meta && p.meta.load) || {}).fire;
    const A = (p.data && p.data.sw) || 0;
    if (v === 'lantern') {
      wpn(c, 'candle', G.time * 5, x + cos(a) * (8 + Math.max(0, 1 - age / 0.15) * 4), y + 2 + sin(a) * 6, 0, {
        flash: o.flash,
      });
      return;
    }
    const dur = v === 'mattock' ? 0.26 : 0.18;
    const k = Math.min(1, age / dur);
    const e = 1 - (1 - k) * (1 - k);
    const sw = age < dur + 0.12 ? 1.25 * (A & 1 ? 1 : -1) * (e * 2 - 1) : (p.face || 1) * -0.6;
    const r = a + sw;
    wpn(c, v === 'mattock' ? 'pick' : 'spade', 0, x + cos(r) * 6, y + 1 + sin(r) * 5, r, { flash: o.flash });
  };
  /** every few seconds of honest work turns up a grave by itself */
  const toil = (p, t, x, y) => {
    const D = p.data;
    if (!G.enemiesIn(x, y, 60).length) return;
    D.dig = (D.dig || 0) + t;
    if (D.dig >= 4.2) {
      D.dig = 0;
      const e = G.nearEnemy(x, y, 90);
      if (e) dig(p, e.x + (p.x > e.x ? 1 : -1) * (e.r + 6), e.y + 4);
    }
  };
  const swing = (p, o) => {
    const D = p.data;
    const big = o.big;
    const q = at(p, o);
    const m = o.mul * more(p);
    if (big) {
      const x = q.x + cos(p.aim) * 26;
      const y = q.y + sin(p.aim) * 26;
      ps(p, {
        shape: 'circle',
        x,
        y,
        r: 25 * reach(p),
        dmg: 25 * m,
        kb: 110,
        status: { stun: 0.25 },
        style: 'blast',
        color: '#8a6a4a',
        sfx: 'slam',
      });
      G.castFx('h_dirt', x, y, { n: 8 });
      mark(p.id, 1);
    } else {
      ps(p, {
        shape: 'cone',
        ...q,
        ang: p.aim,
        len: 40 * reach(p),
        arc: 2,
        dmg: 14 * m,
        kb: 55,
        vis: 'spadeslash',
        dir: D.sw & 1 ? 1 : -1,
        sfx: 'slash',
      });
    }
  };
  def('gravedigger', {
    name: 'Gravedigger',
    title: 'Six Feet and No Further',
    botRange: 26,
    stats: { maxHp: 12, speed: 72, ultGain: 0.5, armor: 0.15 },
    blurb:
      'Has buried half the county and is on good terms with most of them. Came down to ask, politely, who keeps sending people back up.',
    primary: {
      name: 'Spade',
      desc: 'Two broad swings and then a flat-of-the-blade slam that stuns. Close work.',
      pace: 0.46,
    },
    passive: {
      name: 'Fresh Ground',
      desc: 'Foes that die near you leave a grave, up to six at once. Digging away at one foe turns up a grave every few seconds as well.',
    },
    dashDur: 0.26,
    dashMul: 0.9,
    dashDesc: 'Mole: duck under the ground and come up in a spray of dirt.',
    volley(p, o) {
      swing(p, o);
    },
    fire(p) {
      const D = p.data;
      const t = 0.46 / rate(p);
      D.sw = (D.sw || 0) + 1;
      const big = D.sw % 3 === 0;
      p.cd.fire = t * (big ? 1.25 : 1);
      swing(p, { mul: 1, big });
      mark(p.id, big ? 1 : 0);
      toil(p, t, p.x + cos(p.aim) * 24, p.y + sin(p.aim) * 24);
      fired(p, { big });
    },
    a1: {
      name: 'Up You Get',
      desc: 'Everyone buried in the area climbs out and fights for you for 12s, five at most. With no grave there, you turn one up yourself.',
      cd: 6,
      aim: { shape: 'circle', r: 62, range: 120 },
      use(p) {
        const t = G.aimPoint(p, 120, 40);
        const L = plots(p).filter(m => G.dist(m.x, m.y, t.x, t.y) < 66);
        if (!L.length) {
          const q = landing(p, t.x, t.y);
          L.push({ x: q.x, y: q.y });
        }
        for (const m of L) {
          if (m.id) G.delMinion(m);
          G.nova(p, m.x, m.y, 28, 16, { color: '#8dffcf', kb: 40 });
          rise(p, m.x, m.y);
          if (R_(p, 'd_rob') && G.R.chance(0.25)) {
            G.toHost('r_gold', 2, p.id);
            G.float(m.x, m.y - 16, '+2', '#ffd84a');
          }
        }
        if (R_(p, 'd_over')) p.cd.a2 -= 0.8 * L.length;
        G.castSfx('summon', t.x, t.y);
      },
    },
    a2: {
      name: 'Six Feet Under',
      desc: 'The ground gives way. Foes in the pit are hurt and held for a moment, and a grave is left behind.',
      cd: 7.5,
      aim: p => ({ shape: 'circle', r: 36 * reach(p), range: 110, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 110, 40);
        const r = 36 * reach(p);
        const x = t.x;
        const y = t.y;
        ps(p, { shape: 'circle', x, y, r, delay: 0.2, dmg: 32, status: { stun: 1.3 }, vis: 'pit', sfx: 'crumble' });
        G.later(p, 0.3, () => dig(p, x, y));
      },
    },
    ult: {
      name: 'Family Plot',
      desc: 'A gravestone the size of a house comes down on your foes. While it stands, 10s, the dead keep climbing out from under it.',
      aim: { shape: 'circle', r: 54, range: 140, snap: true },
      use(p) {
        const t = G.aimPoint(p, 140, 60);
        const q = landing(p, t.x, t.y);
        ps(p, {
          shape: 'circle',
          x: q.x,
          y: q.y,
          r: 54,
          delay: 0.55,
          dmg: 95,
          kb: 220,
          status: { stun: 1.2 },
          vis: 'tombfall',
          isUlt: 1,
        });
        G.castSfx('fall', q.x, q.y);
        G.later(p, 0.55, () => {
          G.addMinion(p, 'h_tomb', q.x, q.y, 10);
          G.clearBullets(q.x, q.y, 70);
          G.castFx('h_dirt', q.x, q.y, { n: 26 });
          G.castSfx('slam', q.x, q.y);
          G.shake(9);
        });
        ultLock(p, 8);
      },
    },
    onKill(p, k) {
      if (!k.boss && G.dist(p.x, p.y, k.x, k.y) < 240) dig(p, k.x, k.y);
    },
    onDash(p) {
      G.castFx('h_dirt', p.x, p.y, {});
    },
    onDashEnd(p) {
      G.castFx('h_dirt', p.x, p.y, { n: 16 });
      for (const e of G.enemiesIn(p.x, p.y, 28)) {
        G.damageEnemy(e, 12, { p, noHook: true, kb: 130, ang: G.ang(p.x, p.y, e.x, e.y) });
      }
    },
  });
  {
    const d = C.gravedigger.draw;
    C.gravedigger.draw = (c, p, x, y, o = {}) => {
      if (!o.ghost && (!o.dash || o.alpha)) return d(c, p, x, y, o);
      // the trail behind a dash is dirt as well
      const n = G.pen(c);
      const j = sin(G.time * 40) * 1.5;
      n.ell(x, y, 9, 5, '#3a2a20');
      n.ell(x + j, y - 2, 7, 4, '#6a4c34');
      n.ell(x - 1, y - 3, 4, 2, '#8a6a4a');
      if (!o.ghost && G.frame % 2 === 0) {
        G.part({ x: x + (Math.random() - 0.5) * 8, y: y + 2, vy: -30, life: 0.3, size: 2, col: '#6a4c34' });
      }
    };
  }
  icon('gravedigger', 'primary', px => {
    px.line(2, 12, 8, 6, '#a87444', 2);
    px(7, 2, 5, 5, '#a4adba');
    px(8, 1, 5, 4, '#dfe6f0');
    px(7, 6, 3, 2, '#5e6778');
  });
  icon('gravedigger', 'a1', px => {
    px.ell(7, 11, 5.4, 2, '#6a4c34');
    px(6, 4, 2, 7, '#a8d4a4');
    px(4, 2, 1, 4, '#a8d4a4');
    px(6, 1, 1, 4, '#a8d4a4');
    px(8, 1, 1, 4, '#a8d4a4');
    px(10, 3, 1, 3, '#7fae8a');
    px(4, 5, 6, 2, '#a8d4a4');
  });
  icon('gravedigger', 'a2', px => {
    px.ell(7, 8, 6, 4, '#6a4c34');
    px.ell(7, 8, 4.6, 2.8, '#120c0a');
    px(6, 1, 2, 4, '#8dffcf');
    px(5, 4, 4, 1, '#8dffcf');
    px(6, 5, 2, 1, '#8dffcf');
  });
  icon('gravedigger', 'ult', px => {
    px(3, 3, 8, 9, '#8a93a4');
    px(4, 2, 6, 1, '#8a93a4');
    px(3, 3, 1, 9, '#c2cad6');
    px(6, 4, 2, 6, '#3c4454');
    px(5, 5, 4, 2, '#3c4454');
    px(1, 12, 12, 1, '#6a4c34');
  });
  VI(
    'gravedigger',
    'fire',
    'mattock',
    {
      name: 'Mattock',
      desc: 'One great overhead blow at a time. It splits the floor in a line and hits everyone standing on it.',
      pace: 0.82,
      volley(p, o) {
        const q = at(p, o);
        ps(p, {
          shape: 'line',
          ...q,
          ang: p.aim,
          len: 74 * reach(p),
          w: 24,
          dmg: 36 * o.mul * more(p),
          kb: 120,
          status: { slow: 0.8 },
          vis: 'crack',
          sfx: 'slam',
        });
      },
      fire(p) {
        const t = 0.82 / rate(p);
        p.data.sw = (p.data.sw || 0) + 1;
        p.cd.fire = t;
        this.volley(p, { mul: 1 });
        mark(p.id, 1);
        G.shake(1);
        toil(p, t, p.x + cos(p.aim) * 36, p.y + sin(p.aim) * 36);
        fired(p);
      },
    },
    px => {
      px.line(3, 12, 8, 4, '#a87444', 2);
      px.line(3, 3, 12, 5, '#a4adba', 2);
      px(2, 3, 2, 2, '#dfe6f0');
      px(12, 5, 1, 2, '#5e6778');
    },
  );
  VI(
    'gravedigger',
    'fire',
    'lantern',
    {
      name: 'Corpse Candle',
      desc: 'Swap the spade for a lantern that lets out seeking wisps. Safer, further off, and gentler.',
      pace: 0.4,
      volley(p, o) {
        volley(
          p,
          { k: 'h_wisp', s: 190, life: 0.85, dmg: 12, home: 5, kb: 20, sfx: 'shoot' },
          { ...o, m: 12, spread: 0.5 },
        );
      },
      fire(p) {
        const t = 0.4 / rate(p);
        p.cd.fire = t;
        this.volley(p, { mul: 1 });
        const e = G.aimPoint(p, 150, 60);
        toil(p, t, e.x, e.y);
        fired(p);
      },
    },
    px => {
      px(4, 3, 6, 8, '#2a211b');
      px(5, 4, 4, 6, '#1f7a62');
      px(6, 5, 2, 4, '#8dffcf');
      px(5, 1, 4, 1, '#a4adba');
      px(4, 2, 1, 1, '#a4adba');
      px(9, 2, 1, 1, '#a4adba');
    },
  );
  VI(
    'gravedigger',
    'a1',
    'bones',
    {
      name: 'Bone Yard',
      desc: 'Let nobody up: every grave in the area goes off like a bomb and throws bones. With no grave there, a small one does.',
      cd: 5.5,
      aim: { shape: 'circle', r: 62, range: 130 },
      use(p) {
        const t = G.aimPoint(p, 130, 40);
        const L = plots(p).filter(m => G.dist(m.x, m.y, t.x, t.y) < 66);
        const one = !L.length;
        if (one) L.push({ x: t.x, y: t.y });
        L.forEach((m, i) => {
          if (m.id) G.delMinion(m);
          G.later(p, i * 0.08, () => {
            G.nova(p, m.x, m.y, one ? 30 : 42, one ? 26 : 38, { color: '#d6d6c8', kb: 130, sfx: 'explode' });
            G.castFx('h_dirt', m.x, m.y, {});
            G.clearBullets(m.x, m.y, 30);
            if (!one) {
              for (let j = 0; j < 5; j++) {
                const q = G.fire({
                  p,
                  k: 'h_nail',
                  x: m.x,
                  y: m.y - 4,
                  a: (j / 5) * TAU + i,
                  s: 230,
                  life: 0.45,
                  dmg: 9,
                  pierce: 1,
                });
                if (q) q.noProc = true;
              }
            }
          });
        });
      },
    },
    px => {
      px.line(3, 3, 11, 11, '#d6d6c8', 2);
      px.line(11, 3, 3, 11, '#96988c', 2);
      for (const [x, y] of [
        [2, 2],
        [10, 2],
        [2, 10],
        [10, 10],
      ])
        px(x, y, 3, 3, '#d6d6c8');
    },
  );
  VI(
    'gravedigger',
    'a1',
    'grasp',
    {
      name: 'Grasping Hands',
      desc: 'Hands come up wherever you aim and out of every grave you have, dragging at ankles for 4s.',
      cd: 8,
      aim: p => ({ shape: 'circle', r: 40 * reach(p), range: 130, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 130, 50);
        for (const q of [t, ...plots(p)]) {
          ps(p, {
            shape: 'circle',
            x: q.x,
            y: q.y,
            r: 40 * reach(p),
            active: 4,
            tick: 0.4,
            dmg: 6,
            status: { slow: 1 },
            vis: 'hands',
            sfx: 'crumble',
          });
        }
      },
    },
    px => {
      px.ell(7, 12, 6, 1.6, '#6a4c34');
      for (const [x, h] of [
        [2, 6],
        [6, 9],
        [10, 5],
      ]) {
        px(x, 11 - h, 2, h, '#a8d4a4');
        px(x - 1, 10 - h, 1, 2, '#a8d4a4');
        px(x + 2, 10 - h, 1, 2, '#7fae8a');
      }
    },
  );
  M.h_coffin = {
    r: 12,
    update(m, p, dt) {
      if (!p) return;
      const a = m.data.a;
      const v = 270 * Math.max(0.3, 1 - m.t);
      m.aim = a;
      if (G.move(m, cos(a) * v * dt, sin(a) * v * dt, 6, true)) m.life = Math.min(m.life, 0.05);
      eat(m, 17);
      m.hits = m.hits || new Set();
      for (const e of G.enemiesIn(m.x, m.y, 16)) {
        if (!m.hits.has(e.id)) {
          m.hits.add(e.id);
          G.damageEnemy(e, 34, { p, kb: 240, ang: a, status: { stun: 0.7 } });
        }
      }
      if (G.frame % 3 === 0) G.castFx('h_dirt', m.x - cos(a) * 12, m.y - sin(a) * 12, { n: 2 });
    },
    draw(c, m) {
      shade(c, m, 24);
      G.draw(c, 'h_coffin', 0, m.x, m.y - 3, { rot: m.aim || 0.001 });
    },
    end(m, p) {
      G.castFx('h_dirt', m.x, m.y, {});
      if (p) dig(p, m.x, m.y);
    },
  };
  VI(
    'gravedigger',
    'a2',
    'coffin',
    {
      name: 'Special Delivery',
      desc: 'Shove a coffin across the floor. It bowls foes over, soaks up bullets, and becomes a grave where it stops.',
      cd: 6.5,
      aim: { shape: 'line', len: 150, w: 30, range: 0 },
      use(p) {
        G.addMinion(p, 'h_coffin', p.x + cos(p.aim) * 10, p.y + sin(p.aim) * 10, 0.8, { a: G.r2(p.aim) });
        G.castSfx('push', p.x, p.y);
      },
    },
    px => {
      px(3, 1, 7, 12, '#4a2f20');
      px(2, 3, 9, 4, '#4a2f20');
      px(4, 2, 5, 10, '#8a5c36');
      px(3, 4, 7, 2, '#8a5c36');
      px(6, 4, 1, 5, '#ffd860');
      px(5, 5, 3, 1, '#ffd860');
    },
  );
  VI(
    'gravedigger',
    'a2',
    'play',
    {
      name: 'Play Dead',
      desc: 'Lie down in the dirt. Nothing can touch you for 1.2s and foes lose interest, then you sit up rather suddenly. Heals 1 if a grave is near.',
      cd: 11,
      aim: self(56),
      use(p) {
        p.iframes = Math.max(p.iframes, 1.3);
        G.buffPlayer(p, 'veil', 1.2);
        p.casting = 1.2;
        G.castFx('h_dirt', p.x, p.y, { n: 18 });
        G.later(p, 1.2, () => {
          G.nova(p, p.x, p.y, 56 * reach(p), 46, { color: '#8dffcf', kb: 180, status: { stun: 1 }, sfx: 'slam' });
          G.castFx('h_dirt', p.x, p.y, { n: 18 });
          const m = plots(p).find(q => G.dist(q.x, q.y, p.x, p.y) < 70);
          if (m) {
            G.delMinion(m);
            G.healPlayer(p, 1);
          }
          G.shake(4);
        });
      },
    },
    px => {
      px.ell(7, 10, 6, 3, '#6a4c34');
      px(2, 7, 8, 2, '#7c6a50');
      px(10, 6, 3, 3, '#dcae86');
      px(11, 3, 1, 2, '#8dffcf');
      px(9, 2, 1, 1, '#8dffcf');
    },
  );
  VI(
    'gravedigger',
    'ult',
    'wake',
    {
      name: 'The Wake',
      desc: 'For 6s every mourner in the parish walks in a ring around you. They wear foes down and soak up bullets.',
      aim: self(84),
      use(p) {
        const r = 84 * reach(p);
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          active: 6,
          tick: 0.4,
          dmg: 17,
          kb: 20,
          status: { slow: 0.6 },
          follow: 'p' + p.id,
          vis: 'wake',
          isUlt: 1,
        });
        for (let i = 0; i < 20; i++) {
          G.later(p, i * 0.3, () => {
            if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < r)) {
              G.clearBullets(p.x, p.y, r);
            }
          });
        }
        G.castSfx('bell', p.x, p.y);
        ultLock(p, 6);
      },
    },
    px => {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        px(6 + cos(a) * 5, 6 + sin(a) * 5, 2, 2, '#8dffcf');
      }
      px(6, 4, 2, 6, '#d6bc8c');
      px(5, 5, 4, 1, '#d6bc8c');
    },
  );
  VI(
    'gravedigger',
    'ult',
    'tom',
    {
      name: 'Old Tom',
      desc: 'Dig up the biggest one. Old Tom fights for 14s, hits everything around him, and stands in front of bullets.',
      aim: { shape: 'circle', r: 40, range: 90 },
      use(p) {
        const t = G.aimPoint(p, 90, 40);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_zomb', q.x, q.y, 14, { big: 1, s: 3 });
        G.nova(p, q.x, q.y, 50, 60, { color: '#8dffcf', kb: 180, sfx: 'slam', ult: false });
        G.castFx('h_dirt', q.x, q.y, { n: 26 });
        G.castSfx('bossRoar', q.x, q.y);
        G.shake(6);
        ultLock(p, 9);
      },
    },
    px => {
      px(3, 1, 8, 7, '#a8d4a4');
      px(3, 1, 7, 2, '#5a4a3a');
      px(5, 4, 1, 2, '#1a2a22');
      px(8, 4, 2, 1, '#d8405a');
      px(5, 7, 5, 1, '#3a5a48');
      px(2, 8, 10, 5, '#7c6a50');
    },
  );
  G.newcomers = { sum, total, dig, rise, plots, onHook, FACE };

  // ═════════ portraits ═════════
  port('gambler', ['#0e2620', '#1b4636', '#2c6a50'], (px, P) => {
    px.ell(16, 35, 14, 10, P.C);
    px.ell(13, 35, 11, 9, P.c);
    px(12, 25, 8, 7, P.w);
    px(15, 26, 2, 6, P.r);
    px(13, 25, 6, 2, P.r);
    px(9, 27, 3, 5, P.d);
    px(20, 27, 3, 5, P.d);
    px.ell(16, 17, 8, 8, P.F);
    px.ell(15, 17, 7.6, 8, P.f);
    px(8, 13, 2, 7, P.h);
    px(22, 13, 2, 6, P.h);
    px(11, 16, 3, 2, '#fff');
    px(18, 16, 3, 2, '#fff');
    px(12, 16, 2, 2, '#1f6a4a');
    px(18, 16, 2, 2, '#1f6a4a');
    px(10, 14, 4, 1, P.h);
    px(18, 13, 4, 1, P.h);
    px(15, 18, 2, 2, P.F);
    px(11, 21, 9, 1, P.h);
    px(10, 20, 2, 1, P.h);
    px(19, 20, 2, 1, P.h);
    px(13, 22, 6, 1, '#fff');
    px(18, 22, 1, 1, P.g);
    px(9, 0, 14, 10, P.K);
    px(9, 0, 12, 10, P.k);
    px(10, 0, 2, 9, '#5a4e78');
    px(9, 7, 14, 3, P.R);
    px(9, 7, 12, 2, P.r);
    px(4, 10, 24, 2, P.K);
    px(5, 10, 20, 1, P.k);
    px(20, 2, 4, 6, P.w);
    px(21, 4, 2, 2, P.r);
    for (const [x, y, c] of [
      [23, 24, '#c2baac'],
      [26, 22, '#f6f2e6'],
    ]) {
      px(x, y, 6, 9, P.K);
      px(x, y, 5, 8, c);
    }
    px(28, 24, 2, 3, P.r);
  });
  port('angler', ['#14283c', '#24506c', '#3f86a0'], (px, P) => {
    for (let i = 0; i < 9; i++) px(2 + ((i * 7) % 29), (i * 11) % 26, 1, 2, '#9fd8e8');
    px.ell(16, 36, 15, 10, P.Y);
    px.ell(13, 36, 12, 9, P.y);
    px(5, 29, 2, 3, P.l);
    px(11, 26, 10, 6, P.w);
    px(11, 28, 10, 1, P.n);
    px(11, 30, 10, 1, P.n);
    px(9, 23, 14, 4, P.S);
    px(9, 23, 12, 3, P.s);
    px(18, 26, 4, 5, P.s);
    px(21, 26, 1, 5, P.S);
    px.ell(16, 16, 8.4, 8, P.F);
    px.ell(15, 16, 8, 8, P.f);
    px(7, 12, 3, 8, P.h);
    px(6, 19, 3, 4, P.h);
    px(7, 22, 2, 2, P.H);
    px(22, 12, 2, 6, P.H);
    px(10, 12, 5, 1, P.H);
    px(17, 12, 5, 1, P.H);
    px(10, 14, 4, 4, '#fff');
    px(17, 14, 4, 4, '#fff');
    px(12, 14, 2, 3, '#2f7a8a');
    px(19, 14, 2, 3, '#2f7a8a');
    px(13, 15, 1, 2, P.e);
    px(20, 15, 1, 2, P.e);
    px(10, 13, 4, 1, P.e);
    px(17, 13, 4, 1, P.e);
    px(15, 17, 2, 2, P.r);
    px(9, 19, 3, 1, P.r);
    px(20, 19, 3, 1, P.r);
    px(10, 18, 1, 1, P.F);
    px(12, 18, 1, 1, P.F);
    px(21, 18, 1, 1, P.F);
    px(13, 21, 6, 1, '#7a3a34');
    px(18, 20, 2, 1, '#7a3a34');
    px(14, 21, 3, 1, '#fff');
    px.ell(15, 7, 10, 7, P.Y);
    px.ell(14, 6, 9.4, 6.4, P.y);
    px(8, 2, 5, 2, P.l);
    px(6, 4, 3, 3, P.l);
    px.ell(15, 11, 14.5, 2.8, P.o);
    px.ell(14, 10, 14, 2.4, P.Y);
    px.ell(13, 9.4, 13, 1.8, P.y);
    px(3, 9, 8, 1, P.l);
    px(19, 5, 4, 3, P.s);
    px(20, 5, 1, 3, '#fff');
    px(22, 8, 1, 2, '#dfe6f0');
    px(19, 0, 6, 1, P.o);
    px(25, 1, 3, 1, P.o);
    px(28, 2, 1, 5, P.o);
    px.disc(28, 9, 5, '#2f8a98');
    px.disc(28, 9, 3.4, '#5fe0d0');
    px(26, 7, 3, 3, P.g);
    px(27, 7, 1, 1, '#fff');
  });
  port('gravedigger', ['#1c1814', '#383024', '#5a4c38'], (px, P) => {
    px.ell(16, 35, 15, 10, P.C);
    px.ell(13, 35, 12, 9, P.c);
    px(9, 26, 14, 3, P.s);
    px(26, 2, 2, 30, '#6e4528');
    px(26, 2, 1, 30, '#a87444');
    px(23, 0, 8, 8, '#5e6778');
    px(23, 0, 7, 7, '#a4adba');
    px(24, 0, 5, 1, '#dfe6f0');
    px.ell(16, 15, 9, 8, P.F);
    px.ell(15, 15, 8.6, 8, P.f);
    px(10, 14, 3, 2, '#fff');
    px(18, 14, 3, 2, '#fff');
    px(11, 14, 2, 2, '#3a5a48');
    px(18, 14, 2, 2, '#3a5a48');
    px(9, 12, 5, 2, P.B);
    px(17, 12, 5, 2, P.B);
    px(14, 15, 4, 4, P.F);
    px(14, 15, 3, 3, '#f0c49c');
    px.ell(16, 23, 9, 7, P.B);
    px.ell(15, 22, 8.6, 6.6, P.b);
    px(9, 18, 13, 3, P.b);
    px(13, 21, 5, 1, '#7a4a3a');
    px(11, 24, 2, 4, P.B);
    px(17, 25, 2, 3, P.B);
    px.ell(16, 8, 13, 3, P.H);
    px.ell(15, 7, 12.4, 2.4, P.h);
    px(8, 1, 15, 7, P.H);
    px(8, 1, 13, 6, P.h);
    px(9, 1, 3, 5, '#8c8a62');
    px(8, 6, 15, 1, P.k);
  });
}

// puzzles.js — 21 procedurally generated puzzle rooms. Logic runs on the HOST; visuals read o.s only.
// Every puzzle is a central "area" (inlaid board) with a free walkable ring round it, so doors are never cut off.
// Host controller: room.data.pz = P. The hint tablet object ticks it. P.sol holds the generator's own proof of solvability.
'use strict';
{
  const T = G.T;
  const TAU = Math.PI * 2;
  const D4 = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const ST = ['#23212e', '#3d3b4e', '#5c5b72', '#848398', '#b4b2c0'];
  const BR = ['#3e2616', '#74491f', '#b07f35', '#e2b857', '#fff0b4'];
  const GL = ['#12384a', '#23809a', '#55d4dc', '#d8ffff'];
  const HUES = ['#ff5a5a', '#ffd24a', '#4a9bff', '#7be06a', '#c77aff', '#ff9a4a'];
  const MIX = [null, '#ff4d4d', '#ffd93a', '#ff9226', '#3f8cff', '#b45cff', '#4fd35a', '#f6f4ff']; // bit1 red, bit2 yellow, bit4 blue

  // ====================================================================== sprites
  const F = { outline: false };
  const P2 = (n, w, h, f, fn, o) => G.paint('z_' + n, w, h, f, fn, o);
  const slab = (px, a, b, c, d) => {
    px(0, 0, 16, 16, a);
    px(1, 1, 14, 14, c);
    px(1, 1, 14, 1, d);
    px(1, 1, 1, 14, d);
    px(1, 14, 14, 1, b);
    px(14, 1, 1, 14, b);
  };
  P2(
    'slab',
    16,
    16,
    5,
    (px, f) => {
      // 0 plain 1 lit 2 gold 3 dark 4 ice
      if (f === 0) {
        slab(px, ST[0], ST[1], ST[2], ST[3]);
        px(4, 5, 3, 1, ST[1]);
        px(10, 10, 2, 1, ST[1]);
      }
      if (f === 1) {
        slab(px, GL[0], GL[1], GL[1], GL[2]);
        px(5, 5, 6, 6, GL[2]);
        px(6, 6, 4, 4, GL[3]);
      }
      if (f === 2) {
        slab(px, BR[0], BR[1], BR[2], BR[3]);
        px(6, 6, 4, 4, BR[3]);
      }
      if (f === 3) {
        slab(px, '#17151f', ST[0], '#2e2c3b', ST[1]);
      }
      if (f === 4) {
        px(0, 0, 16, 16, '#7fb9d6');
        px(0, 0, 16, 1, '#a5d6ea');
        px(0, 0, 1, 16, '#a5d6ea');
        px(3, 9, 4, 1, '#cdf0fa');
        px(6, 8, 4, 1, '#cdf0fa');
        px(9, 7, 3, 1, '#cdf0fa');
        px(11, 12, 3, 1, '#659fc0');
      }
    },
    F,
  );
  const frameBox = (px, n, a, b, c, d) => {
    px(0, 0, n, n, a);
    px(1, 1, n - 2, n - 2, c);
    px(1, 1, n - 2, 1, d);
    px(1, 1, 1, n - 2, d);
    px(1, n - 2, n - 2, 1, b);
    px(n - 2, 1, 1, n - 2, b);
  };
  P2(
    'rune',
    22,
    22,
    3,
    (px, f) => {
      // 0 asleep 1 awake 2 gold
      const a = [
        [ST[0], ST[1], ST[2], ST[3]],
        [GL[0], GL[1], GL[1], GL[2]],
        [BR[0], BR[1], BR[2], BR[3]],
      ][f];
      const g = [ST[1], GL[3], BR[4]][f];
      frameBox(px, 22, ...a);
      px(3, 3, 16, 1, a[1]);
      px(3, 18, 16, 1, a[3]);
      px(3, 3, 1, 16, a[1]);
      px(18, 3, 1, 16, a[3]);
      for (let i = 0; i < 4; i++) {
        px(10 - i, 6 + i, 2 + i * 2, 1, g);
        px(10 - i, 15 - i, 2 + i * 2, 1, g);
      }
      px(10, 9, 2, 4, a[2]);
    },
    F,
  );
  P2(
    'pan',
    34,
    28,
    1,
    px => {
      px.ell(17, 14, 17, 13, BR[0]);
      px.ell(17, 14, 16, 12, BR[2]);
      px.ell(17, 13, 15, 11, BR[3]);
      px.ell(17, 14, 13, 10, ST[0]);
      px.ell(17, 15, 12, 8, ST[1]);
      px.ell(17, 15, 10, 7, '#34324a');
      for (let i = 0; i < 6; i++) {
        px(17 + Math.cos((i * TAU) / 6) * 14.5 - 1, 14 + Math.sin((i * TAU) / 6) * 11 - 1, 2, 2, BR[4]);
      }
    },
    F,
  );
  P2(
    'tablet',
    16,
    20,
    2,
    (px, f) => {
      px(2, 2, 12, 16, ST[2]);
      px(3, 1, 10, 1, ST[3]);
      px(2, 2, 1, 15, ST[4]);
      px(3, 1, 9, 1, ST[4]);
      px(12, 3, 2, 14, ST[1]);
      px(1, 17, 14, 3, ST[1]);
      px(1, 17, 14, 1, ST[3]);
      const g = f ? GL[3] : GL[2];
      for (const [x, y, w] of [
        [5, 5, 2],
        [8, 5, 3],
        [5, 8, 5],
        [5, 11, 1],
        [7, 11, 3],
        [5, 14, 4],
      ]) {
        px(x, y + 1, w, 1, ST[0]);
        px(x, y, w, 1, g);
      }
    },
    { oy: 15 },
  );
  P2(
    'lever',
    16,
    14,
    2,
    (px, f) => {
      px(1, 8, 14, 5, ST[2]);
      px(1, 8, 14, 1, ST[4]);
      px(1, 12, 14, 1, ST[1]);
      px(5, 9, 6, 2, ST[0]);
      px.line(8, 9, f ? 13 : 3, 2, BR[2], 2);
      px.disc(f ? 13 : 3, 2, 2, '#e05a4a');
      px(f ? 12 : 2, 1, 1, 1, '#ffc0a8');
    },
    { oy: 9 },
  );
  P2(
    'block',
    16,
    20,
    2,
    (px, f) => {
      px(0, 0, 16, 11, ST[3]);
      px(0, 0, 16, 1, ST[4]);
      px(0, 0, 1, 11, ST[4]);
      px(2, 2, 12, 7, ST[2]);
      px(3, 3, 11, 6, ST[3]);
      px(0, 11, 16, 9, ST[1]);
      px(0, 11, 16, 1, ST[2]);
      px(0, 15, 16, 1, ST[0]);
      px(f ? 5 : 9, 12, 1, 3, ST[0]);
      px(f ? 11 : 4, 16, 1, 4, ST[0]);
      if (f) {
        px(5, 4, 6, 1, ST[1]);
        px(7, 5, 2, 3, ST[1]);
      }
    },
    { oy: 12, outline: '#14121c' },
  );
  P2(
    'crate',
    14,
    18,
    2,
    (px, f) => {
      const a = f ? BR : ['#2e2230', '#55405a', '#7c6080', '#a98aa6', '#dcc6d2'];
      px(0, 0, 14, 11, a[3]);
      px(0, 0, 14, 1, a[4]);
      px(0, 0, 1, 11, a[4]);
      px(2, 2, 10, 7, a[2]);
      px(4, 3, 6, 5, f ? '#fff6c8' : GL[1]);
      px(5, 4, 4, 3, f ? '#ffd24a' : GL[2]);
      px(0, 11, 14, 7, a[1]);
      px(0, 11, 14, 1, a[2]);
      px(1, 13, 2, 3, BR[2]);
      px(11, 13, 2, 3, BR[2]);
      px(0, 17, 14, 1, a[0]);
    },
    { oy: 11 },
  );
  P2(
    'seal',
    16,
    16,
    2,
    (px, f) => {
      const a = f ? BR[3] : GL[2];
      const b = f ? BR[2] : GL[1];
      px(1, 1, 14, 14, ST[0]);
      px(2, 2, 12, 1, a);
      px(2, 13, 12, 1, b);
      px(2, 2, 1, 12, a);
      px(13, 2, 1, 12, b);
      for (let i = 0; i < 4; i++) {
        px(5 + i, 4 + i, 1, 1, a);
        px(10 - i, 4 + i, 1, 1, a);
        px(5 + i, 11 - i, 1, 1, b);
        px(10 - i, 11 - i, 1, 1, b);
      }
    },
    F,
  );
  P2(
    'idol',
    14,
    22,
    2,
    (px, f) => {
      const a = f
        ? ['#2a2340', '#4b4478', '#7a72b4', '#aaa4dc', '#e4e0ff']
        : ['#1f3444', '#3a6278', '#6496a8', '#9cc8d2', '#e2fbff'];
      px(1, 17, 12, 5, a[1]);
      px(1, 17, 12, 1, a[3]);
      px(3, 8, 8, 9, a[2]);
      px(3, 8, 2, 9, a[3]);
      px(9, 8, 2, 9, a[1]);
      px.disc(7, 5, 4, a[2]);
      px(4, 2, 3, 3, a[3]);
      px(5, 1, 3, 1, a[4]);
      px(5, 5, 1, 2, a[0]);
      px(8, 5, 1, 2, a[0]);
      px(5, 11, 4, 1, a[0]);
      px(4, 12, 6, 1, a[4]);
    },
    { oy: 17 },
  );
  P2(
    'emit',
    14,
    16,
    1,
    px => {
      px(1, 10, 12, 6, ST[1]);
      px(1, 10, 12, 1, ST[3]);
      px.disc(7, 6, 6, BR[2]);
      px(3, 1, 6, 1, BR[4]);
      px(1, 4, 1, 4, BR[3]);
      px.disc(7, 6, 4, BR[0]);
      px.disc(7, 6, 3, '#fff');
    },
    { oy: 10 },
  );
  P2(
    'recv',
    14,
    18,
    2,
    (px, f) => {
      px(1, 12, 12, 6, ST[1]);
      px(1, 12, 12, 1, ST[4]);
      px(2, 9, 10, 3, BR[1]);
      px(2, 9, 10, 1, BR[3]);
      const a = f ? '#fff' : ST[3];
      const b = f ? '#fff' : ST[2];
      for (let i = 0; i < 5; i++) {
        px(6 - (i >> 1), i, 2 + (i >> 1) * 2, 1, a);
      }
      px(4, 5, 6, 3, b);
      px(5, 8, 4, 1, b);
      px(5, 3, 1, 4, '#fff');
    },
    { oy: 12 },
  );
  P2(
    'mirror',
    16,
    20,
    2,
    (px, f) => {
      px(2, 12, 12, 8, ST[1]);
      px(2, 12, 12, 1, ST[3]);
      px(3, 9, 10, 4, ST[2]);
      px(3, 9, 10, 1, ST[4]);
      const s = f ? 1 : -1;
      for (let i = -6; i <= 6; i++) {
        const y = 7 + i * s;
        px(7 + i, y - 1, 2, 4, BR[1]);
        px(7 + i, y - 2, 2, 3, i % 5 === 0 ? '#fff' : '#a9d8ea');
        px(7 + i, y - 2, 1, 1, '#f2ffff');
      }
      px.disc(1, f ? 1 : 14, 1, BR[3]);
      px.disc(14, f ? 14 : 1, 1, BR[3]);
    },
    { oy: 11 },
  );
  for (let w = 0; w < 2; w++) {
    P2(
      'pipe' + w,
      16,
      16,
      16,
      (px, m) => {
        slab(px, ST[0], ST[1], ST[2], ST[3]);
        const c = w ? '#2f9fd0' : '#191722';
        const h = w ? '#a6f0ff' : '#2b2838';
        const arm = (g, W) => {
          const o = 8 - W / 2;
          if (m & 1) px(o, o, 16 - o, W, g);
          if (m & 2) px(o, o, W, 16 - o, g);
          if (m & 4) px(0, o, 16 - o, W, g);
          if (m & 8) px(o, 0, W, 16 - o, g);
        };
        arm(BR[1], 8);
        arm(BR[3], 7);
        arm(c, 4);
        if (w) arm(h, 1);
      },
      F,
    );
  }
  P2(
    'bell',
    14,
    18,
    18,
    (px, f) => {
      const c = HUES[(f / 3) | 0];
      const k = [0, -1, 1][f % 3];
      px(0, 0, 14, 2, BR[1]);
      px(0, 0, 14, 1, BR[3]);
      px(1, 2, 1, 14, BR[1]);
      px(12, 2, 1, 14, BR[1]);
      px(0, 15, 14, 3, ST[1]);
      px(0, 15, 14, 1, ST[3]);
      px(6 + k, 2, 2, 2, BR[3]);
      px(5 + k, 4, 4, 2, c);
      px(4 + k, 6, 6, 4, c);
      px(3 + k * 2, 10, 8, 2, c);
      px(5 + k, 4, 1, 6, '#fff');
      px(9 + k, 7, 1, 4, 'rgba(0,0,0,.35)');
      px(6 + k * 3, 12, 2, 2, BR[4]);
    },
    { oy: 13 },
  );
  P2(
    'gong',
    20,
    20,
    2,
    (px, f) => {
      px(0, 1, 2, 18, BR[1]);
      px(18, 1, 2, 18, BR[1]);
      px(0, 1, 20, 2, BR[2]);
      px(0, 1, 20, 1, BR[4]);
      px.disc(10, 10, 7, BR[1]);
      px.disc(10, 10, 6, BR[2]);
      px.disc(9, 9, 4, f ? BR[4] : BR[3]);
      px.disc(10, 10, 2, BR[1]);
    },
    { oy: 16 },
  );
  P2(
    'bowl',
    18,
    15,
    1,
    px => {
      px(6, 9, 6, 4, BR[1]);
      px(4, 13, 10, 2, BR[1]);
      px(4, 13, 10, 1, BR[3]);
      px(1, 4, 16, 3, BR[2]);
      px(2, 7, 14, 2, BR[1]);
      px(4, 9, 10, 1, BR[0]);
      px(1, 4, 16, 1, BR[4]);
      px(3, 3, 12, 1, BR[2]);
      px(3, 5, 12, 1, ST[0]);
    },
    { oy: 11 },
  );
  MIX.forEach(
    (c, i) =>
      c &&
      P2(
        'fl' + i,
        10,
        13,
        4,
        (px, f) => {
          const s = [0, 1, 0, -1][f];
          const t = f % 2;
          px.ell(5, 9, 4, 4, c);
          px(3 + s, 3 + t, 4, 6, c);
          px(4 + s, 1 + t, 2, 3, c);
          px.ell(5, 10, 3, 2, i === 7 ? '#ffe9c0' : '#fff2b0');
          px(4 + s, 6, 2, 4, '#fff');
        },
        { outline: '#1a0f18', oy: 12 },
      ),
  );
  const icon = rows => rows.split('/');
  const EM = [
    ['Sun', '....#..../.#.....#./...###.../..#####../#.#####.#/..#####../...###.../.#.....#./....#....'],
    ['Moon', '...###.../..###..../.###...../.###...../.###...../.###...../..###...#/...#####./.........'],
    ['Crown', '#...#...#/#...#...#/##.###.##/#########/#########/#########/........./#########/.........'],
    ['Serpent', '..####.../.#...##../.#......./..####.../......#../.......#./.#.....#./..#####../.........'],
    ['Tree', '...###.../..#####../.#######./.#######./..#####../....#..../....#..../...###.../.........'],
    ['Key', '..###..../.#...#.../.#...#.../..###..../...#...../...###.../...#...../...###.../.........'],
    ['Eye', '........./..#####../.#.....#./#..###..#/#..###..#/.#.###.#./..#####../........./.........'],
    ['Fish', '........./...###..#/..######./.#.#####./.#######./..######./...###..#/........./.........'],
  ];
  EM.forEach(([n, r], i) => {
    const mkI = (nm, c) => G.sprite('z_' + nm + i, { pal: { '#': c }, frames: [icon(r)], outline: '#14121c' });
    mkI('em', '#fff0b4');
    mkI('eg', '#8d8aa0');
  });
  P2(
    'target',
    16,
    20,
    4,
    (px, f) => {
      const a = [ST[2], BR[2], '#ff5a4a', GL[2]][f];
      const b = [ST[3], BR[3], '#ffe08a', GL[3]][f];
      px(6, 14, 4, 6, BR[1]);
      px(3, 18, 10, 2, ST[1]);
      px.disc(8, 8, 8, BR[1]);
      px.disc(8, 8, 7, a);
      px.disc(8, 8, 5, f ? b : ST[1]);
      px.disc(8, 8, 3, a);
      px.disc(8, 8, 1, '#fff');
    },
    { oy: 15 },
  );
  P2(
    'lens',
    16,
    20,
    2,
    (px, f) => {
      px(6, 11, 4, 7, BR[1]);
      px(3, 17, 10, 3, ST[1]);
      px(3, 17, 10, 1, ST[3]);
      px.disc(8, 6, 6, BR[2]);
      px.disc(8, 6, 5, f ? GL[3] : GL[1]);
      px(5, 3, 3, 2, f ? '#fff' : GL[2]);
      px(3, 2, 2, 1, BR[4]);
    },
    { oy: 15 },
  );
  P2(
    'gem',
    10,
    12,
    4,
    (px, f) => {
      const w = [4, 3, 1, 3][f];
      for (let j = 0; j < 12; j++) {
        const k = Math.min(w, Math.round(((j < 6 ? j : 11 - j) * w) / 4));
        px(5 - k, j, k * 2 || 1, 1, j < 6 ? GL[2] : GL[1]);
      }
      px(5 - (w >> 1), 3, 1, 5, '#fff');
    },
    { oy: 11 },
  );
  P2(
    'garg',
    16,
    16,
    2,
    (px, f) => {
      px(1, 1, 14, 12, ST[2]);
      px(1, 1, 14, 1, ST[4]);
      px(0, 0, 3, 5, ST[3]);
      px(13, 0, 3, 5, ST[2]);
      px(3, 4, 3, 3, f ? '#ffb04a' : ST[0]);
      px(10, 4, 3, 3, f ? '#ffb04a' : ST[0]);
      px(4, 9, 8, 5, ST[0]);
      if (f) px(5, 10, 6, 4, '#ff5a2a');
      px(5, 9, 1, 2, ST[4]);
      px(10, 9, 1, 2, ST[4]);
    },
    { oy: 8 },
  );
  P2(
    'wisp',
    12,
    14,
    4,
    (px, f) => {
      const s = [0, 1, 0, -1][f];
      px.disc(6, 9, 5, '#ff9a3c');
      px(5 + s, 1, 2, 5, '#ff9a3c');
      px(4, 4, 4, 3, '#ffc85a');
      px.disc(6, 9, 3, '#ffe9a0');
      px(4, 8, 1, 2, '#5a2a1a');
      px(7, 8, 1, 2, '#5a2a1a');
    },
    { oy: 10 },
  );
  P2(
    'stone',
    14,
    13,
    2,
    (px, f) => {
      const a = f ? BR : ST;
      px.ell(7, 7, 6, 5, a[2]);
      px(3, 3, 7, 2, a[3]);
      px(4, 2, 5, 1, a[4]);
      px(2, 10, 10, 2, a[1]);
      px(5, 0, 4, 3, BR[2]);
      px(6, 1, 2, 1, ST[0]);
    },
    { oy: 9 },
  );
  P2(
    'star',
    14,
    14,
    3,
    (px, f) => {
      const a = [ST[3], GL[2], BR[3]][f];
      const b = [ST[2], GL[1], BR[2]][f];
      px.disc(7, 7, 6, ST[0]);
      px(6, 1, 2, 12, a);
      px(1, 6, 12, 2, a);
      px(4, 4, 6, 6, b);
      px(5, 5, 4, 4, a);
      px(6, 6, 2, 2, '#fff');
    },
    F,
  );
  P2('dial', 26, 26, 2, (px, f) => {
    px.disc(13, 13, 12, BR[0]);
    px.disc(13, 13, 11, f ? BR[3] : BR[2]);
    px.disc(13, 13, 9, BR[1]);
    px.disc(13, 13, 8, f ? '#fff3c8' : '#d8cfc0');
    px.disc(14, 14, 7, f ? '#ffe9a0' : '#b9aea6');
    px.disc(13, 13, 6, f ? '#fff3c8' : '#d8cfc0');
    for (let i = 0; i < 8; i++) {
      px(13 + Math.cos((i * TAU) / 8) * 10.5 - 0.5, 13 + Math.sin((i * TAU) / 8) * 10.5 - 0.5, 1, 1, BR[4]);
    }
    px(11, 0, 4, 4, '#ff5a4a');
    px(12, 4, 2, 1, '#ff5a4a');
  });
  P2(
    'watch',
    24,
    34,
    3,
    (px, f) => {
      px(2, 28, 20, 6, ST[1]);
      px(2, 28, 20, 1, ST[3]);
      px(5, 12, 14, 16, ST[2]);
      px(5, 12, 3, 16, ST[3]);
      px(16, 12, 3, 16, ST[1]);
      px.disc(12, 10, 10, ST[2]);
      px(5, 3, 8, 2, ST[3]);
      px(7, 1, 6, 1, ST[4]);
      px.ell(12, 11, 8, 5, ST[0]);
      if (f === 0) {
        px(4, 11, 16, 1, ST[4]);
        px(6, 12, 12, 1, ST[1]);
      } else {
        px.ell(12, 11, 7, f === 1 ? 2 : 4, '#fff0d0');
        px.disc(12, 11, f === 1 ? 2 : 3, '#ff3a3a');
        px(11, 10, 2, 2, '#2a0510');
      }
      px(8, 20, 8, 1, BR[2]);
      px(9, 22, 6, 1, BR[2]);
    },
    { oy: 27 },
  );
  P2(
    'candle',
    8,
    14,
    1,
    px => {
      px(1, 11, 6, 3, BR[1]);
      px(1, 11, 6, 1, BR[3]);
      px(2, 4, 4, 7, '#d9cdb8');
      px(2, 4, 1, 7, '#fff6e2');
      px(5, 5, 1, 6, '#a3957f');
      px(4, 2, 1, 2, ST[0]);
    },
    { oy: 11 },
  );
  P2(
    'obel',
    16,
    30,
    2,
    (px, f) => {
      px(1, 25, 14, 5, ST[1]);
      px(1, 25, 14, 1, ST[3]);
      px(4, 6, 8, 19, ST[2]);
      px(4, 6, 2, 19, ST[4]);
      px(10, 6, 2, 19, ST[1]);
      px(5, 3, 6, 3, ST[3]);
      px(6, 1, 4, 2, ST[4]);
      const g = f ? '#ffb0e0' : '#c04a90';
      px(7, 9, 2, 3, g);
      px(6, 14, 4, 1, g);
      px(7, 17, 2, 4, g);
    },
    { oy: 25 },
  );
  P2(
    'card',
    24,
    26,
    3,
    (px, f) => {
      const [a, b, c, d] = [
        ['#1c1830', '#37305a', '#524a80', '#7a70b0'],
        [ST[0], ST[1], '#1f1c2b', ST[3]],
        [BR[0], BR[1], '#3a2c1a', BR[3]],
      ][f];
      px(0, 0, 24, 26, a);
      px(1, 1, 22, 24, c);
      px(1, 1, 22, 1, d);
      px(1, 1, 1, 24, d);
      px(1, 24, 22, 1, b);
      px(22, 1, 1, 24, b);
      if (!f) {
        px(5, 6, 14, 14, b);
        px(7, 8, 10, 10, c);
        px(9, 10, 6, 6, d);
        px(11, 12, 2, 2, '#c8c0f0');
      }
    },
    F,
  );
  P2(
    'sage',
    18,
    26,
    2,
    (px, f) => {
      px(1, 21, 16, 5, ST[1]);
      px(1, 21, 16, 1, ST[3]);
      px(4, 9, 10, 12, ST[2]);
      px(3, 12, 12, 9, ST[2]);
      px(4, 9, 2, 12, ST[3]);
      px(12, 10, 3, 11, ST[1]);
      px.disc(9, 6, 5, ST[3]);
      px(5, 1, 8, 4, ST[2]);
      px(4, 3, 2, 6, ST[2]);
      px(12, 3, 2, 6, ST[1]);
      px(6, 0, 6, 1, ST[4]);
      px(7, 6, 1, 1, f ? '#ffd24a' : ST[0]);
      px(10, 6, 1, 1, f ? '#ffd24a' : ST[0]);
      px(7, 9, 4, 4, ST[4]);
      px(8, 8, 2, 1, ST[0]);
    },
    { oy: 21 },
  );
  P2(
    'plate',
    16,
    16,
    2,
    (px, f) => {
      px(1, 1, 14, 14, ST[0]);
      if (f) {
        px(3, 3, 10, 10, BR[2]);
        px(3, 3, 10, 1, BR[4]);
        px(6, 6, 4, 4, '#fff6c8');
      } else {
        px(2, 1, 12, 12, ST[3]);
        px(2, 1, 12, 1, ST[4]);
        px(2, 12, 12, 2, ST[1]);
        px(5, 4, 6, 6, ST[2]);
        px(6, 5, 4, 4, BR[2]);
      }
    },
    F,
  );
  P2(
    'orb',
    16,
    16,
    4,
    (px, f) => {
      px.disc(8, 8, 7, '#3a5f8a');
      px.disc(7, 7, 6, '#5f97c4');
      px.disc(6, 6, 3, '#a8dcf0');
      px(4, 4, 2, 2, '#fff');
      const k = [0, 3, 6, 9][f];
      px(3 + k, 9, 2, 2, BR[3]);
      px(1 + ((k + 6) % 12), 6, 2, 1, BR[3]);
    },
    { oy: 11 },
  );
  P2(
    'socket',
    20,
    20,
    2,
    (px, f) => {
      px.disc(10, 10, 9, BR[1]);
      px.disc(10, 10, 8, BR[3]);
      px.disc(10, 10, 6, f ? '#ffe9a0' : ST[0]);
      if (!f) {
        px.disc(10, 11, 4, '#0a0810');
      }
    },
    F,
  );

  // ====================================================================== helpers
  const pz = o => o.room && o.room.data && o.room.data.pz;
  /** send only what changed */
  const set = (o, patch) => {
    if (!o) return;
    let d = null;
    for (const k in patch) {
      const cur = k === 'x' ? o.x : k === 'y' ? o.y : o.s[k];
      if (cur !== patch[k]) (d = d || {})[k] = patch[k];
    }
    if (d) G.setObj(o, d);
  };
  const tw = s => (G.textW ? G.textW(s, 1) : s.length * 5);
  const key = (i, j) => i + ',' + j;
  const wrap = (str, w) => {
    const out = [];
    let l = '';
    for (const q of str.split(' ')) {
      if (l && (l + ' ' + q).length > w) {
        out.push(l);
        l = q;
      } else {
        l = l ? l + ' ' + q : q;
      }
    }
    out.push(l);
    return out;
  };
  G.rpc.z_tiles = L => {
    for (const [x, y, t] of L) G.rpc.tile(x, y, t, 0);
  };
  G.rpc.z_pos = (pid, x, y) => {
    const p = G.player(pid);
    if (!p || !p.local) return;
    p.x = x;
    p.y = y;
    p.vx = p.vy = 0;
    p.dashT = 0;
    G.sfx('fall', x, y);
    G.damagePlayer(p, 1, 'a false slab');
  };
  G.rpc.z_done = rid => {
    const r = G.floor.rooms[rid];
    for (const o of G.objs) {
      if (o.room === r && G.objTypes[o.type].z) {
        o.s.done = 1;
        o.doneT = 0;
        if (G.objTypes[o.type].sink) G.burst(o.x, o.y, 5, [BR[3], BR[4]], 50, 0.7);
      }
    }
    const c = G.roomCenter(r);
    G.shake(3);
    G.sfx('solve', c.x, c.y);
    for (let i = 0; i < 3; i++) {
      G.part({
        x: c.x,
        y: c.y,
        shape: 'ring',
        r0: 4 + i * 8,
        r1: 60 + i * 34,
        life: 0.5 + i * 0.18,
        col: i === 1 ? '#fff' : BR[3],
        size: 2,
      });
    }
    for (let i = 0; i < 40; i++) {
      G.part({
        x: G.R.range(r.x * 16, (r.x + r.w) * 16),
        y: G.R.range(r.y * 16, (r.y + r.h) * 16),
        vy: G.R.range(-50, -18),
        life: G.R.range(0.6, 1.6),
        col: G.R.pick([BR[3], BR[4], '#fff']),
        size: G.R.i(1, 2),
      });
    }
  };
  G.fxTypes.z_bad = (x, y) => {
    G.part({ x, y, shape: 'ring', r0: 3, r1: 26, life: 0.3, col: '#ff5a5a', size: 2 });
    G.burst(x, y, 10, ['#ff5a5a', '#7a3a4a'], 60, 0.5);
  };
  G.fxTypes.z_ok = (x, y, o) => {
    G.part({ x, y, shape: 'ring', r0: 3, r1: 16, life: 0.3, col: o.c || GL[2], size: 1 });
    G.burst(x, y, 7, [o.c || GL[2], '#fff'], 45, 0.45);
  };

  const ambush = (P, n) => {
    const L = (G.floor.theme.enemies || []).filter(id => {
      const d = G.enemies[id];
      return d && !d.boss && !d.anchored && (d.cost || 1) <= 2;
    });
    if (!L.length) return [];
    const out = [];
    for (let i = 0; i < n; i++) {
      const s = G.freeSpot(P.room, 56);
      const e = G.spawnEnemy(G.R.pick(L), s.x, s.y, { room: P.room });
      if (e) {
        out.push(e);
        P.mobs.push(e);
      }
    }
    G.castSfx('summon', ...P.mid());
    return out;
  };
  /** wrong move: a little ambush; if one is still going, a slap on the wrist */
  const fail = (P, p, n = 1, o = null) => {
    P.fails++;
    const [x, y] = o ? [o.x, o.y] : p ? [p.x, p.y] : P.mid();
    G.castSfx('wrong', x, y);
    G.castFx('z_bad', x, y);
    if (P.live() < 3) {
      ambush(P, Math.min(4, n + (P.lv >> 1)));
    } else if (p) G.damagePlayer(p, 1, 'a spiteful puzzle');
  };
  const good = (o, c) => {
    G.castFx('z_ok', o.x, o.y - 4, c ? { c } : {});
  };
  const solve = P => {
    if (P.solved) return;
    P.solved = true;
    const L = P.pits.map(([x, y]) => [x, y, T.FLOOR]);
    if (L.length) G.cast('z_tiles', L);
    G.cast('z_done', P.room.id);
    G.start(
      (function* () {
        yield 0.7;
        if (G.puzzleSolved) {
          G.puzzleSolved(P.room);
        } else {
          P.room.state = 'clear';
          if (G.dropLoot) {
            G.dropLoot(...P.mid(), { gold: 20 });
          } else {
            G.addGold(20);
          }
        }
      })(),
    );
  };
  /** host controller */
  const make = (room, R, lv, id) => {
    const P = {
      id,
      room,
      R,
      lv,
      t: 0,
      solved: false,
      fails: 0,
      mobs: [],
      hits: [],
      hitT: {},
      pc: {},
      pits: [],
      ps: [],
      n: G.players.length,
      X: i => (P.ax + i + 0.5) * 16,
      Y: j => (P.ay + j + 0.5) * 16,
      mid: () => {
        const c = G.roomCenter(room);
        return [c.x, c.y];
      },
      live: () => P.mobs.filter(e => !e.dead).length,
      add: (type, x, y, s) => G.addObj('z_' + type, x, y, s, room),
      at: (type, i, j, s) => P.add(type, P.X(i), P.Y(j), s),
      area(w, h, k, s = {}) {
        P.w = w;
        P.h = h;
        P.ax = room.x + Math.floor((room.w - w) / 2);
        P.ay = room.y + Math.floor((room.h - h) / 2);
        P.board = P.add('board', (P.ax + w / 2) * 16, (P.ay + h / 2) * 16, { k, w, h, ...s });
        const r = Math.min(120, Math.max(56, h * 8 + 30));
        for (const q of w > 9 ? [0.25, 0.75] : [0.5]) {
          P.add('light', (P.ax + w * q) * 16, (P.ay + h / 2) * 16, { r });
        }
      },
      inA: (i, j) => i >= 0 && j >= 0 && i < P.w && j < P.h,
      pit(L, t = T.PIT) {
        const q = L.map(([i, j]) => [P.ax + i, P.ay + j]);
        P.pits.push(...q);
        G.cast(
          'z_tiles',
          q.map(([x, y]) => [x, y, t]),
        );
      },
      after(s, fn) {
        G.start(
          (function* () {
            yield s;
            if (!P.solved) fn();
          })(),
        );
      },
      text(o, str, w = 30, dy = 0) {
        return P.add('text', o.x, o.y + dy, { tx: wrap(str, w) });
      },
    };
    return (room.data.pz = P);
  };
  /** cells of the area (plus a 1-tile ring) a walker can reach from the ring. occ: Set of 'i,j' */
  const flood = (w, h, occ, si = -1, sj = -1) => {
    const seen = new Set([key(si, sj)]);
    const q = [[si, sj]];
    for (let n = 0; n < q.length; n++) {
      for (const [a, b] of D4) {
        const i = q[n][0] + a;
        const j = q[n][1] + b;
        const k = key(i, j);
        if (i < -1 || j < -1 || i > w || j > h || occ.has(k) || seen.has(k)) continue;
        seen.add(k);
        q.push([i, j]);
      }
    }
    return seen;
  };
  const reachable = (w, h, occ, need) => {
    const s = flood(w, h, occ);
    return need.every(([i, j]) => D4.some(([a, b]) => s.has(key(i + a, j + b))));
  };
  /** pick n cells out of the area, min chebyshev spacing sp, avoiding a Set */
  const scatter = (P, R, n, sp, no = new Set(), m = 0) => {
    for (let s = sp; s >= 0; s--) {
      for (let t = 0; t < 40; t++) {
        const out = [];
        for (let g = 0; g < 200 && out.length < n; g++) {
          const i = R.i(m, P.w - 1 - m);
          const j = R.i(m, P.h - 1 - m);
          if (
            no.has(key(i, j)) ||
            out.some(([a, b]) => Math.max(Math.abs(a - i), Math.abs(b - j)) < s || (a === i && b === j))
          ) {
            continue;
          }
          out.push([i, j]);
        }
        if (out.length === n) return out;
      }
    }
    return [];
  };
  const perms = a =>
    a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));

  // ====================================================================== object types
  const V = {};
  const BD = {}; // V: prop visuals by s.v ; BD: board visuals by s.k
  const def = (id, d) => {
    const fn = f => (typeof f === 'function' ? f : () => f);
    const { solid, blockShot, label, use, onShot, draw } = d;
    d.z = 1;
    if (solid) d.solid = o => !o.s.done && !!fn(solid)(o);
    if (blockShot) d.blockShot = o => !o.s.done && !!fn(blockShot)(o);
    if (label != null) d.label = (o, p) => (o.s.done ? false : fn(label)(o, p) || false);
    if (use) {
      d.use = (o, p) => {
        const P = pz(o);
        if (P && !P.solved && !o.s.done) use(o, p, P);
      };
    }
    if (onShot) {
      d.onShot = (o, dmg, a, pid) => {
        const P = pz(o);
        if (P && !P.solved && !o.s.done) onShot(o, pid, P);
      };
    }
    if (d.sink) {
      d.draw = (c, o) => {
        let y = 0;
        if (o.s.done) {
          const k = (o.doneT || 0) / 0.8;
          if (k >= 1) return;
          y = Math.round(k * k * 30);
          c.beginPath();
          c.rect(o.dx - 40, o.dy - 60, 80, 68);
          c.clip();
        }
        draw(c, o, y);
      };
    }
    const tk = d.tick;
    d.tick = (o, dt) => {
      if (o.s.done) o.doneT = (o.doneT || 0) + dt;
      if (o.s.p !== o._p) {
        o._p = o.s.p;
        o.pt = 0;
      } else {
        o.pt = (o.pt == null ? 9 : o.pt) + dt;
      }
      if (tk) tk(o, dt);
    };
    G.objTypes['z_' + id] = d;
  };
  const inCam = o => {
    const v = G.view;
    o.dx = G.clamp(o.x, G.cam.x - v.w / 2, G.cam.x + v.w / 2);
    o.dy = G.clamp(o.y, G.cam.y - v.h / 2, G.cam.y + v.h / 2);
  }; // big drawings: keep culling point on screen
  const vis = (c, o, y = 0) => {
    const f = V[o.s.v];
    if (f) f(c, o, Math.round(o.dx), Math.round(o.dy) + y);
  };
  const lab = o => o.s.lab;
  def('light', { draw() {}, light: o => o.s.r });
  def('board', {
    flat: true,
    tick: inCam,
    draw(c, o) {
      const s = o.s;
      const x = Math.round(o.x - s.w * 8);
      const y = Math.round(o.y - s.h * 8);
      const f = BD[s.k];
      if (!s.bare) {
        const a = s.done ? BR[3] : BR[2];
        const b = s.done ? BR[2] : BR[1];
        const W = s.w * 16;
        const H = s.h * 16;
        c.fillStyle = 'rgba(12,9,20,.55)';
        c.fillRect(x, y, W, H);
        c.fillStyle = b;
        c.fillRect(x - 3, y - 3, W + 6, 3);
        c.fillRect(x - 3, y + H, W + 6, 3);
        c.fillRect(x - 3, y, 3, H);
        c.fillRect(x + W, y, 3, H);
        c.fillStyle = a;
        c.fillRect(x - 2, y - 3, W + 4, 1);
        c.fillRect(x - 3, y - 2, 1, H + 4);
        c.fillStyle = BR[4];
        for (const [i, j] of [
          [-4, -4],
          [W, -4],
          [-4, H],
          [W, H],
        ]) {
          c.fillStyle = BR[0];
          c.fillRect(x + i, y + j, 5, 5);
          c.fillStyle = BR[3];
          c.fillRect(x + i + 1, y + j + 1, 3, 3);
        }
      }
      if (f) f(c, o, x, y, s);
    },
  });
  def('solid', {
    r: 8,
    solid: true,
    sink: true,
    label: lab,
    light: o => o.s.li || 0,
    use: (o, p, P) => P.onUse && P.onUse(o, p),
    draw: vis,
  });
  def('flat', {
    r: 8,
    flat: true,
    label: lab,
    light: o => o.s.li || 0,
    use: (o, p, P) => P.onUse && P.onUse(o, p),
    draw: vis,
  });
  def('soft', {
    r: 8,
    sink: true,
    label: lab,
    light: o => o.s.li || 0,
    use: (o, p, P) => P.onUse && P.onUse(o, p),
    draw: vis,
  });
  def('shot', {
    r: 8,
    solid: true,
    blockShot: true,
    sink: true,
    light: o => o.s.li || 0,
    onShot: (o, pid, P) => P.hits.push({ o, pid }),
    draw: vis,
  });
  def('push', { r: 7.5, solid: true, sink: true, light: 26, draw: vis });
  /** hold against a side for .2s to shove. Works for remote players too: "moving but going nowhere" */
  const pushing = (P, o, p) => {
    const q = o.pu || (o.pu = {});
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    const h = Math.abs(dx) > Math.abs(dy);
    const a = h ? Math.sign(dx) : 0;
    const b = h ? 0 : Math.sign(dy);
    const D = h ? Math.abs(dx) : Math.abs(dy);
    if (
      D > 14.5 ||
      (h ? Math.abs(dy) : Math.abs(dx)) > 9 ||
      !p.moving ||
      p.dashT > 0 ||
      (p.local && p.input.mx * a + p.input.my * b < 0.5)
    ) {
      delete q[p.id];
      return;
    }
    const e = q[p.id];
    const k = key(a, b);
    if (!e || e.k !== k || G.dist(p.x, p.y, e.x, e.y) > 2.5) {
      q[p.id] = { t0: G.time, x: p.x, y: p.y, k };
    } else if (G.time - e.t0 > 0.2) {
      delete q[p.id];
      P.push(o, a, b, p);
    }
  };
  def('text', {
    top: true,
    draw(c, o) {
      // speech panel, shown to a local player standing close (nearest one only)
      if (o.s.done || !o.s.tx) return;
      const p = G.locals().find(
        p =>
          !p.dead &&
          G.dist(p.x, p.y, o.x, o.y) < 34 &&
          !G.objs.some(q => q !== o && q.type === 'z_text' && G.dist(p.x, p.y, q.x, q.y) < G.dist(p.x, p.y, o.x, o.y)),
      );
      if (!p) return;
      const L = o.s.tx;
      const w = Math.max(...L.map(tw)) + 12;
      const h = L.length * 10 + 8;
      const x = Math.round(G.clamp(o.x - w / 2, G.cam.ox + 4, G.cam.ox + G.view.w - w - 4));
      const y = Math.round(Math.max(G.cam.oy + 4, o.y - 30 - h));
      c.fillStyle = '#0b0910';
      c.fillRect(x - 1, y - 1, w + 2, h + 2);
      c.fillStyle = BR[2];
      c.fillRect(x, y, w, h);
      c.fillStyle = '#1c1926';
      c.fillRect(x + 1, y + 1, w - 2, h - 2);
      L.forEach((t, i) => G.text(c, t, x + 6, y + 5 + i * 10, '#f0e6d0'));
    },
  });
  def('beam', {
    top: true,
    tick: inCam,
    draw(c, o) {
      if (o.s.done && o.doneT > 1.2) return;
      for (const { c: col, p } of o.s.b || []) {
        const seg = (w, f, a) => {
          c.globalAlpha = a;
          c.fillStyle = f;
          for (let i = 2; i < p.length; i += 2) {
            const x = Math.min(p[i - 2], p[i]);
            const y = Math.min(p[i - 1], p[i + 1]);
            c.fillRect(
              Math.round(x - w / 2),
              Math.round(y - w / 2),
              Math.abs(p[i] - p[i - 2]) + w,
              Math.abs(p[i + 1] - p[i - 1]) + w,
            );
          }
        };
        seg(6, col, 0.22);
        seg(3 + ((G.time * 12) & 1), col, 0.75);
        seg(1, '#fff', 1);
        c.globalAlpha = 1;
        const n = p.length;
        if (G.frame % 5 === 0) {
          G.part({ x: p[n - 2], y: p[n - 1], vx: G.R.range(-30, 30), vy: G.R.range(-40, 10), life: 0.3, col });
        }
      }
    },
  });
  def('tablet', {
    r: 8,
    light: 30,
    label: o => o.s.hint,
    draw(c, o) {
      G.draw(c, 'z_tablet', o.s.done ? 0 : G.time * 2, o.dx, o.dy);
      if (!o.s.done) {
        G.text(c, '?', o.dx, Math.round(o.dy - 27 + Math.sin(G.time * 3) * 1.5), BR[4], 'c');
      }
    },
    use(o) {
      G.castSfx('page', o.x, o.y);
    },
    update(o, dt) {
      const P = pz(o);
      if (!P || P.solved) return;
      P.t += dt;
      const ps = (P.ps = G.alive().filter(p => G.roomAt(p.x, p.y) === P.room));
      for (const id in P.pc) {
        if (!ps.some(p => String(p.id) === id)) delete P.pc[id];
      }
      if (!ps.length) {
        P.hits.length = 0;
        return;
      }
      if (P.hits.length) {
        // one blast may touch several things: keep the one each player is really aiming at; held fire counts once
        const by = {};
        for (const h of P.hits) {
          const p = G.player(h.pid) || ps[0];
          const old = P.hitT[h.o.id] || -9;
          P.hitT[h.o.id] = G.time;
          if (G.time - old < (P.hold == null ? 0.5 : P.hold)) continue;
          const a = Math.abs(G.angDiff(p.aim, G.ang(p.x, p.y, h.o.x, h.o.y)));
          const sc = a * 60 + G.dist(p.x, p.y, h.o.x, h.o.y) * 0.3;
          if (!by[p.id] || sc < by[p.id].sc) by[p.id] = { sc, o: h.o, p };
        }
        P.hits.length = 0;
        for (const k in by) {
          if (!P.solved && P.onHit) P.onHit(by[k].o, by[k].p);
        }
      }
      if (P.onStep) {
        for (const p of ps) {
          const fx = p.x / 16 - P.ax;
          const fy = p.y / 16 - P.ay;
          const i = Math.floor(fx);
          const j = Math.floor(fy);
          if (!P.inA(i, j)) {
            if (P.pc[p.id]) {
              P.pc[p.id] = null;
              if (P.onLeave) P.onLeave(p);
            }
            continue;
          }
          if (p.dashT > 0 || Math.abs(fx - i - 0.5) > (P.tol || 0.4) || Math.abs(fy - j - 0.5) > (P.tol || 0.4)) {
            continue;
          }
          const pr = P.pc[p.id];
          if (pr && pr[0] === i && pr[1] === j) continue;
          P.pc[p.id] = [i, j];
          P.onStep(i, j, p, pr);
          if (P.solved) return;
        }
      }
      if (P.push) {
        for (const p of ps) {
          for (const o of P.crates) {
            if (!P.solved) pushing(P, o, p);
          }
        }
      }
      if (P.upd) P.upd(dt, ps);
    },
  });
  def('lever', {
    r: 8,
    label: 'Reset the puzzle',
    light: 20,
    draw(c, o) {
      G.draw(c, 'z_lever', o.pt < 0.5 ? 1 : 0, o.dx, o.dy);
    },
    use(o, p, P) {
      if (P.busy) return;
      set(o, { p: (o.s.p || 0) + 1 });
      G.castSfx('reset', o.x, o.y);
      P.reset();
    },
  });
  /** things in somebody's hands. s.by = player id (0 = on the floor) ; label works from replicated state on every machine */
  const dropSpot = (o, x, y) =>
    G.objs.find(q => q.room === o.room && !q.s.done && q.s.take && !q.s.ok && G.dist(q.x, q.y, x, y) < 34);
  def('carry', {
    r: 7,
    light: o => (o.s.v === 'stone' ? 16 : 44),
    draw(c, o) {
      vis(c, o);
    },
    label: (o, p) =>
      o.s.v === 'wisp'
        ? false
        : o.s.by === p.id
          ? (dropSpot(o, p.x, p.y) || {}).s?.take || (o.s.v === 'stone' ? 'Put down' : false)
          : o.s.by
            ? false
            : 'Lift',
    sink: true,
    use: (o, p, P) => P.onCarry(o, p),
    tick(o) {
      const p = o.s.by && G.player(o.s.by);
      if (!p) return;
      if (o.s.v === 'wisp') {
        const d = G.dist(o.x, o.y, p.x, p.y);
        if (d > 15) {
          const k = Math.min(1, ((d - 15) / d) * 0.35);
          o.x += (p.x - o.x) * k;
          o.y += (p.y - o.y) * k;
        }
      } else {
        o.x = p.x;
        o.y = p.y + 0.1;
      }
      o.dx = o.x;
      o.dy = o.y;
    },
  });

  /** register. aw/ah = largest area used by the puzzle; the room needs at least a ring around it */
  const puzzle = (id, name, hint, aw, ah, weight, fn) => {
    G.puzzles[id] = {
      id,
      name,
      hint,
      w: aw + 3,
      h: ah + 3,
      weight,
      needsClear: false,
      build(room, rng, level = 1) {
        const lv = G.clamp(Math.round(level) || 1, 1, 4);
        room.data = room.data || {};
        const L = [];
        const pr = new Set((G.floor.theme.props || []).map(p => p.type));
        for (let y = room.y; y < room.y + room.h; y++) {
          for (let x = room.x; x < room.x + room.w; x++) {
            if (G.tile(x, y) !== T.FLOOR) L.push([x, y, T.FLOOR]);
          }
        }
        if (L.length) G.cast('z_tiles', L);
        for (const o of G.objs.slice()) {
          if (pr.has(o.type) && G.inRoom(room, o.x, o.y)) G.delObj(o);
        }
        const P = make(room, rng, lv, id);
        P.hint = hint;
        fn(P, rng, lv);
        const d = (room.doors || [])[0] || { x: room.x, y: room.y + 2 };
        const x0 = room.x * 16 + 10;
        const x1 = (room.x + room.w) * 16 - 10;
        const y0 = room.y * 16 + 13;
        const y1 = (room.y + room.h) * 16 - 8;
        const C = [
          [x0, y0],
          [x1, y0],
          [x0, y1],
          [x1, y1],
        ].sort((a, b) => G.dist(a[0], a[1], d.x * 16, d.y * 16) - G.dist(b[0], b[1], d.x * 16, d.y * 16));
        P.tablet = P.add('tablet', ...C[0], { hint: P.hint, arm: 0 });
        if (P.more) P.text(P.tablet, P.more, 40);
        if (P.reset) P.lever = P.add('lever', ...C[1], {});
        return P;
      },
      reset(room) {
        const P = room.data && room.data.pz;
        if (P && !P.solved && P.reset) P.reset();
      },
    };
  };

  // ====================================================================== 1 mirrors & beams (use)
  V.block = (c, o, x, y) => G.draw(c, 'z_block', o.s.f || 0, x, y);
  V.emit = (c, o, x, y) => {
    G.draw(c, 'z_emit', 0, x, y);
    c.fillStyle = HUES[o.s.c];
    c.fillRect(x - 2, y - 6, 4, 4);
  };
  V.recv = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 6, 18, HUES[o.s.c], 0.6);
    G.draw(c, 'z_recv', o.s.on ? 1 : 0, x, y);
    c.fillStyle = HUES[o.s.c];
    c.fillRect(x - 3, y - 1, 6, 2);
    c.fillRect(x - 1, y - 9, 2, 3);
  };
  V.mirror = (c, o, x, y) => G.draw(c, 'z_mirror', o.s.m, x, y, o.pt < 0.1 ? { flash: true } : null);
  const refl = (m, [a, b]) => (m ? [b, a] : [-b, -a]); // 0 '/', 1 '\'
  puzzle(
    'mirrors',
    "The Lamplighter's Mirrors",
    'Turn the mirrors: carry each light to the crystal of its colour',
    11,
    7,
    1,
    (P, R, lv) => {
      P.area(11, 7, 'grid');
      const two = lv >= 3;
      const T0 = [3, 4, 3, 4][lv - 1];
      let best = null;
      let turns;
      for (let tr = 0; !best; tr++) {
        turns = Math.max(1, T0 - Math.floor(tr / 2500));
        const occ = new Map();
        const beam = new Set();
        const rays = [];
        let ok = true;
        for (let r = 0; r < (two ? 2 : 1) && ok; r++) {
          let i = r ? P.w - 1 : 0;
          let j = R.i(0, P.h - 1);
          let d = r ? [-1, 0] : [1, 0];
          if (occ.has(key(i, j)) || beam.has(key(i, j))) {
            ok = false;
            break;
          }
          occ.set(key(i, j), { t: 'emit', c: r ? 2 : 0 });
          const em = [i, j, d];
          for (let k = 0; k <= turns && ok; k++) {
            const len = R.i(2, 5);
            let ii = i;
            let jj = j;
            const seg = [];
            for (let q = 0; q < len; q++) {
              ii += d[0];
              jj += d[1];
              if (!P.inA(ii, jj) || occ.has(key(ii, jj))) {
                ok = false;
                break;
              }
              seg.push(key(ii, jj));
            }
            if (!ok) break;
            const end = seg.pop();
            if (beam.has(end)) {
              ok = false;
              break;
            }
            seg.forEach(s => beam.add(s));
            i = ii;
            j = jj;
            if (k === turns) {
              occ.set(end, { t: 'recv', c: r ? 2 : 0 });
            } else {
              const m = R.i(0, 1);
              occ.set(end, { t: 'mirror', m });
              d = refl(m, d);
            }
          }
          rays.push(em);
        }
        if (!ok) continue;
        for (let k = 0, g = 0; k < 2 + lv && g < 60; g++) {
          const c = key(R.i(1, P.w - 2), R.i(0, P.h - 1));
          if (occ.has(c) || beam.has(c)) continue;
          occ.set(c, k < 1 + (lv >> 1) ? { t: 'mirror', m: R.i(0, 1), fake: 1 } : { t: 'block' });
          k++;
        }
        if (
          reachable(
            P.w,
            P.h,
            new Set(occ.keys()),
            [...occ].filter(q => q[1].t === 'mirror').map(q => q[0].split(',').map(Number)),
          )
        ) {
          best = { occ, rays };
        }
      }
      const { occ, rays } = best;
      const real = [...occ.values()].filter(q => q.t === 'mirror' && !q.fake);
      P.sol = [];
      for (const [k, q] of occ) {
        const [i, j] = k.split(',').map(Number);
        if (q.t === 'mirror') {
          q.want = q.m;
          if (R.chance(0.6) || q === real[0] || (two && q === real[turns])) q.m ^= 1;
          q.o = P.at('solid', i, j, { v: 'mirror', m: q.m, lab: 'Turn mirror' });
          if (!q.fake) P.sol.push([q.o, q.want]);
        } else {
          q.o = P.at('solid', i, j, { v: q.t, c: q.c || 0, f: R.i(0, 1), li: q.t === 'block' ? 0 : 34 });
        }
      }
      P.beam = P.add('beam', ...P.mid(), { b: [] });
      const trace = () => {
        const b = [];
        let lit = 0;
        for (const o of occ.values()) o.hit = 0;
        for (const [i0, j0, d0] of rays) {
          let i = i0;
          let j = j0;
          let d = d0;
          const col = occ.get(key(i, j)).c;
          const p = [P.X(i), P.Y(j) - 5];
          for (let n = 0; n < 200; n++) {
            i += d[0];
            j += d[1];
            if (!P.inA(i, j)) {
              p.push(P.X(i) - d[0] * 8, P.Y(j) - d[1] * 8 - 5);
              break;
            }
            const q = occ.get(key(i, j));
            if (!q) continue;
            p.push(P.X(i), P.Y(j) - 5);
            if (q.t === 'mirror') {
              d = refl(q.o.s.m, d);
              continue;
            }
            if (q.t === 'recv' && q.c === col) {
              q.hit = 1;
              lit++;
            }
            break;
          }
          b.push({ c: HUES[col], p });
        }
        for (const q of occ.values()) {
          if (q.t === 'recv') set(q.o, { on: q.hit });
        }
        G.setObj(P.beam, { b });
        if (lit === rays.length) solve(P);
        return lit;
      };
      P.onUse = o => {
        set(o, { m: o.s.m ^ 1, p: (o.s.p || 0) + 1 });
        G.castSfx('click', o.x, o.y);
        trace();
      };
      trace();
    },
  );
  BD.grid = (c, o, x, y, s) => {
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 1; i < s.w; i++) c.fillRect(x + i * 16, y, 1, s.h * 16);
    for (let j = 1; j < s.h; j++) c.fillRect(x, y + j * 16, s.w * 16, 1);
    const X = x >> 4;
    const Y = y >> 4;
    const pit = (i, j) => G.tile(X + i, Y + j) === T.PIT;
    for (let j = 0; j < s.h; j++) {
      for (let i = 0; i < s.w; i++) {
        if (pit(i, j)) {
          const u = x + i * 16;
          const v = y + j * 16;
          c.fillStyle = '#050308';
          c.fillRect(u, v, 16, 16);
          if (!pit(i, j - 1)) {
            c.fillStyle = ST[1];
            c.fillRect(u, v, 16, 5);
            c.fillStyle = ST[3];
            c.fillRect(u, v, 16, 1);
          }
          c.fillStyle = ST[2];
          if (!pit(i - 1, j)) c.fillRect(u, v, 1, 16);
          if (!pit(i + 1, j)) c.fillRect(u + 15, v, 1, 16);
          if (!pit(i, j + 1)) c.fillRect(u, v + 15, 16, 1);
        }
      }
    }
  };

  // ====================================================================== 2 lights-out runes (use)
  V.rune = (c, o, x, y) => {
    G.draw(c, 'z_rune', o.s.done ? 2 : o.s.on ? 1 : 0, x, y, o.pt < 0.05 ? { flash: true } : null);
    if (o.s.on) G.glow(c, x, y, 16, GL[2], 0.3);
  };
  puzzle('lights', 'Runes of Accord', 'Wake every rune. Each touch flips its neighbours too', 9, 9, 1, (P, R, lv) => {
    const n = lv < 3 ? 3 : 4;
    const diag = R.chance(0.35);
    const N = n * n;
    const k = [2, 3, 4, 5][lv - 1];
    P.hint = diag ? 'Wake every rune. Each touch also flips the DIAGONAL neighbours' : P.hint;
    P.area(n * 2 + 1, n * 2 + 1, 'grid');
    const nb = a => {
      const i = a % n;
      const j = (a / n) | 0;
      const r = [a];
      for (const [x, y] of diag
        ? [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]
        : D4) {
        if (i + x >= 0 && i + x < n && j + y >= 0 && j + y < n) r.push(a + x + y * n);
      }
      return r;
    };
    let st;
    do {
      P.sol = R.shuffle([...Array(N).keys()]).slice(0, k);
      st = Array(N).fill(1);
      for (const a of P.sol) {
        for (const b of nb(a)) st[b] ^= 1;
      }
    } while (st.filter(v => !v).length < 3);
    const O = st.map((on, a) =>
      P.at('flat', 1 + (a % n) * 2, 1 + ((a / n) | 0) * 2, { v: 'rune', on, a, lab: 'Touch rune', li: 22 }),
    );
    P.sol = P.sol.map(a => O[a]);
    P.onUse = o => {
      for (const b of nb(o.s.a)) set(O[b], { on: O[b].s.on ^ 1, p: (O[b].s.p || 0) + 1 });
      G.castSfx('note' + (1 + (O.filter(q => q.s.on).length % 8)), o.x, o.y);
      if (O.every(q => q.s.on)) solve(P);
    };
    P.reset = () => O.forEach((o, a) => set(o, { on: st[a] }));
  });

  // ====================================================================== 3 crates (push; reverse-play BFS gives the exact minimum number of shoves)
  V.crate = (c, o, x, y) => G.draw(c, 'z_crate', o.s.on ? 1 : 0, x, y);
  V.seal = (c, o, x, y) => {
    G.draw(c, 'z_seal', o.s.done || o.s.on ? 1 : 0, x, y);
  };
  const shove = (P, o, i, j) => {
    set(o, { x: P.X(i), y: P.Y(j) });
  };
  puzzle(
    'crates',
    "The Quarrymaster's Test",
    'Shove every block onto a glowing seal. Blocks only push, never pull',
    8,
    6,
    1.1,
    (P, R, lv) => {
      const n = [1, 2, 2, 3][lv - 1];
      const W = [6, 7, 7, 8][lv - 1];
      const H = [5, 5, 6, 6][lv - 1];
      const want = [5, 6, 9, 11][lv - 1];
      P.area(W, H, 'grid');
      let best = null;
      const SW = W + 2;
      const SN = SW * (H + 2);
      const sid = (i, j) => i + 1 + (j + 1) * SW;
      const DS = [1, SW, -1, -SW];
      const inA = Array.from({ length: SN }, (_, k) => P.inA((k % SW) - 1, ((k / SW) | 0) - 1));
      const Q = new Int16Array(SN);
      for (let tr = 0, t0 = performance.now(); !best || (tr < 9 && performance.now() - t0 < 60); tr++) {
        // breadth-first over PULLS from the solved position; cells are ints in a grid that includes the ring
        const cells = scatter(P, R, R.i(3, 5) + n, 1);
        const goals = cells.slice(0, n);
        const walls = new Set(cells.slice(n).map(c => key(...c)));
        const wall = new Uint8Array(SN);
        for (const c of cells.slice(n)) wall[sid(...c)] = 1;
        const mkS = (cr, p) => {
          const reg = new Uint8Array(SN);
          const occ = c => wall[c] || cr.includes(c);
          let h = 0;
          let t = 0;
          let min = p;
          Q[t++] = p;
          reg[p] = 1;
          while (h < t) {
            const c = Q[h++];
            const x = c % SW;
            if (c < min) min = c;
            for (let d = 0; d < 4; d++) {
              const k = c + DS[d];
              if (k < 0 || k >= SN || (d === 0 && x === SW - 1) || (d === 2 && x === 0) || reg[k] || occ(k)) {
                continue;
              }
              reg[k] = 1;
              Q[t++] = k;
            }
          }
          return {
            cr,
            reg,
            min,
            k:
              cr
                .slice()
                .sort((a, b) => a - b)
                .join() +
              '|' +
              min,
          };
        };
        const g0 = goals.map(c => sid(...c));
        const q = [{ ...mkS(g0, 0), d: 0, up: null }];
        const seen = new Set([q[0].k]);
        for (let h = 0; h < q.length && q.length < 900 && q[h].d < want + 1; h++) {
          const s = q[h];
          s.cr.forEach((c, ci) => {
            for (let d = 0; d < 4; d++) {
              const c1 = c + DS[d];
              const c2 = c1 + DS[d];
              if (!inA[c1] || c2 < 0 || c2 >= SN || !s.reg[c1] || !s.reg[c2]) continue;
              const cr = s.cr.slice();
              cr[ci] = c1;
              const t = mkS(cr, c2);
              if (seen.has(t.k)) continue;
              seen.add(t.k);
              q.push({ ...t, d: s.d + 1, up: s, mv: [ci, (c1 % SW) - 1, ((c1 / SW) | 0) - 1, -D4[d][0], -D4[d][1]] });
            }
          });
        }
        for (const s of q) {
          if (s.cr.some(c => g0.includes(c)) || s.min !== 0) continue;
          const sc = Math.abs(s.d - want) + R.f() * 0.5;
          if (!best || sc < best.sc) best = { sc, s, goals, walls };
        }
        if (best && best.sc < 1) break;
      }
      P.sol = [];
      for (let s = best.s; s.up; s = s.up) P.sol.push(s.mv); // [crate, fromI, fromJ, dirX, dirY]
      const Z = best.goals.map(g => ({ g, o: P.at('flat', ...g, { v: 'seal', li: 26 }) }));
      for (const w of best.walls) {
        P.at('solid', ...w.split(',').map(Number), { v: 'block', f: R.i(0, 1) });
      }
      const start = best.s.cr.map(c => [(c % SW) - 1, ((c / SW) | 0) - 1]);
      const C = (P.crates = start.map(c => {
        const o = P.at('push', ...c, { v: 'crate', on: 0 });
        o.c = c;
        return o;
      }));
      const isB = (i, j) => !P.inA(i, j) || best.walls.has(key(i, j)) || C.some(q => q.c[0] === i && q.c[1] === j);
      P.push = (o, a, b) => {
        const i = o.c[0] + a;
        const j = o.c[1] + b;
        if (isB(i, j) || P.ps.some(p => Math.abs(p.x - P.X(i)) < 11 && Math.abs(p.y - P.Y(j)) < 11)) {
          return G.castSfx('clink', o.x, o.y);
        }
        o.c = [i, j];
        const on = Z.some(z => z.g[0] === i && z.g[1] === j) ? 1 : 0;
        if (on && !o.s.on) good(o, BR[3]);
        set(o, { x: P.X(i), y: P.Y(j), on });
        G.castSfx(on ? 'plate' : 'push', o.x, o.y);
        for (const z of Z) set(z.o, { on: C.some(q => key(...q.c) === key(...z.g)) ? 1 : 0 });
        if (C.every(q => q.s.on)) solve(P);
      };
      P.reset = () => {
        C.forEach((o, i) => {
          o.c = start[i];
          set(o, { x: P.X(o.c[0]), y: P.Y(o.c[1]), on: 0 });
        });
        Z.forEach(z => set(z.o, { on: 0 }));
      };
    },
  );

  // ====================================================================== 4 aqueduct (walk: stepping on a pipe turns it; dash to skip pipes)
  const rot = m => ((m << 1) & 15) | (m >> 3);
  BD.pipes = (c, o, x, y, s) => {
    for (let k = 0; k < s.g.length; k++) {
      const i = k % s.w;
      const j = (k / s.w) | 0;
      G.draw(c, 'z_pipe' + s.f[k], parseInt(s.g[k], 16), x + i * 16 + 8, y + j * 16 + 8);
    }
    const yi = y + s.a * 16 + 8;
    const yo = y + s.b * 16 + 8;
    c.fillStyle = BR[1];
    c.fillRect(x - 13, yi - 5, 13, 10);
    c.fillRect(x + s.w * 16, yo - 5, 13, 10);
    c.fillStyle = '#2f9fd0';
    c.fillRect(x - 14, yi - 3, 14, 6);
    c.fillStyle = '#a6f0ff';
    c.fillRect(x - 13 + (((G.time * 12) % 12) | 0), yi - 1, 3, 1);
    c.fillStyle = s.done ? '#2f9fd0' : ST[0];
    c.fillRect(x + s.w * 16, yo - 3, 14, 6);
    c.fillStyle = s.done ? '#a6f0ff' : GL[2];
    for (let i = 0; i < 3; i++) c.fillRect(x + s.w * 16 + 3 + i, yo - 3 + i, 1, 6 - i * 2);
  };
  puzzle(
    'pipes',
    'The Dry Aqueduct',
    'Every pipe you STEP on turns once. Lead the water across',
    6,
    5,
    1,
    (P, R, lv) => {
      const W = [4, 5, 5, 6][lv - 1];
      const H = [3, 3, 4, 5][lv - 1];
      const N = W * H;
      let a, b, path;
      for (path = null; !path; ) {
        a = R.i(0, H - 1);
        b = R.i(0, H - 1);
        const seen = new Set();
        const go = (i, j, acc) => {
          if (i < 0 || j < 0 || i >= W || j >= H || seen.has(key(i, j))) return null;
          seen.add(key(i, j));
          const A = [...acc, [i, j]];
          if (i === W - 1 && j === b) return A;
          for (const [x, y] of R.shuffle(D4)) {
            const r = go(i + x, j + y, A);
            if (r) return r;
          }
          return null;
        };
        const p = go(0, a, []);
        if (p && p.length >= W + lv - 1) path = p;
      }
      const want = Array.from({ length: N }, () => R.pick([5, 3, 3, 3, 7]));
      const dir = (p, q) => 1 << D4.findIndex(([x, y]) => p[0] + x === q[0] && p[1] + y === q[1]);
      const on = new Set();
      path.forEach((c, k) => {
        const m = (k ? dir(c, path[k - 1]) : 4) | (k < path.length - 1 ? dir(c, path[k + 1]) : 1);
        want[c[0] + c[1] * W] = m;
        on.add(c[0] + c[1] * W);
      });
      const fill = g => {
        const f = Array(N).fill(0);
        const q = [];
        if (g[a * W] & 4) {
          q.push(a * W);
          f[a * W] = 1;
        }
        for (let n = 0; n < q.length; n++) {
          const i = q[n] % W;
          const j = (q[n] / W) | 0;
          D4.forEach(([x, y], d) => {
            const u = i + x;
            const v = j + y;
            const k = u + v * W;
            if (!((g[q[n]] >> d) & 1) || u < 0 || v < 0 || u >= W || v >= H || f[k] || !((g[k] >> ((d + 2) % 4)) & 1)) {
              return;
            }
            f[k] = 1;
            q.push(k);
          });
        }
        return f;
      };
      const won = (g, f) => f[b * W + W - 1] && g[b * W + W - 1] & 1;
      let g;
      do {
        g = want.map(m => {
          for (let r = R.i(0, 3); r--; ) m = rot(m);
          return m;
        });
      } while (won(g, fill(g)) || fill(g).filter(v => v).length > 2);
      const hex = v => v.map(m => m.toString(16)).join('');
      const g0 = g.slice();
      P.area(W, H, 'pipes', { g: hex(g), f: fill(g).join(''), a, b });
      P.want = want;
      P.need = [...on];
      P.g = () => g;
      const upd = () => {
        const f = fill(g);
        set(P.board, { g: hex(g), f: f.join('') });
        return f;
      };
      P.onStep = (i, j) => {
        const k = i + j * W;
        const was = P.board.s.f.split('1').length;
        g[k] = rot(g[k]);
        const f = upd();
        G.castSfx(f.filter(v => v).length >= was ? 'splash' : 'gear', P.X(i), P.Y(j));
        if (won(g, f)) solve(P);
      };
      P.reset = () => {
        g = g0.slice();
        upd();
      };
    },
  );

  // ====================================================================== 5 chimes (shoot/strike)
  V.bell = (c, o, x, y) => {
    const k = o.pt < 0.5;
    if (k) G.glow(c, x, y - 4, 24, HUES[o.s.c], 0.7 * (1 - o.pt));
    G.draw(c, 'z_bell', o.s.c * 3 + (k ? 1 + ((o.pt * 12) & 1) : 0), x, y);
    if (k) G.draw(c, 'z_bell', o.s.c * 3, x, y, { flash: true, alpha: Math.max(0.01, 0.6 - o.pt * 2) });
  };
  V.gong = (c, o, x, y) => {
    G.draw(c, 'z_gong', o.pt < 0.4 ? 1 : 0, x, y);
    for (let i = 0; i < o.s.n; i++) {
      c.fillStyle = i < o.s.k ? BR[4] : ST[2];
      c.fillRect(x - o.s.n * 2 + i * 4, y - 21, 3, 3);
    }
  };
  puzzle(
    'chimes',
    'The Remembering Bells',
    'Ring the gong, listen, then strike the bells in the same order',
    11,
    7,
    1,
    (P, R, lv) => {
      P.area(11, 7, 'none');
      const n = lv < 3 ? 4 : 5;
      const L = lv + 2;
      const spots =
        n === 4
          ? [
              [1, 1],
              [9, 1],
              [1, 5],
              [9, 5],
            ]
          : [
              [1, 1],
              [9, 1],
              [1, 5],
              [9, 5],
              [5, 0],
            ];
      const notes = R.shuffle([1, 3, 5, 6, 8]);
      const B = spots.map(([i, j], a) => P.at('shot', i, j, { v: 'bell', c: a, li: 30 }));
      const seq = (P.sol = []);
      while (seq.length < L) {
        const a = R.i(0, n - 1);
        if (a !== seq[seq.length - 1]) seq.push(a);
      }
      const gong = (P.gong = P.at('solid', 5, 3, { v: 'gong', lab: 'Ring the gong', li: 40, n: L, k: 0 }));
      let round = 2;
      let at = 0;
      let armed = false;
      P.B = B;
      const ring = a => {
        set(B[a], { p: (B[a].s.p || 0) + 1 });
        G.castSfx('note' + notes[a], B[a].x, B[a].y);
      };
      const play = () => {
        P.busy = true;
        armed = false;
        at = 0;
        set(gong, { lab: '' });
        G.start(
          (function* () {
            yield 0.7;
            for (let k = 0; k < round && !P.solved; k++) {
              ring(seq[k]);
              yield 0.62 - lv * 0.05;
            }
            P.busy = false;
            armed = true;
            set(gong, { lab: 'Hear it again' });
          })(),
        );
      };
      P.onUse = o => {
        if (P.busy) return;
        set(o, { p: (o.s.p || 0) + 1 });
        G.castSfx('bell', o.x, o.y);
        play();
      };
      P.armed = () => armed;
      P.onHit = (o, p) => {
        if (P.busy || P.live()) return;
        const a = B.indexOf(o);
        if (a < 0) return;
        ring(a);
        if (!armed) return;
        if (a !== seq[at]) {
          armed = false;
          at = 0;
          set(gong, { lab: 'Try again' });
          return fail(P, p, 1, o);
        }
        at++;
        good(o, HUES[a]);
        if (at < round) return;
        set(gong, { k: round });
        if (round >= L) return solve(P);
        round++;
        armed = false;
        P.busy = true;
        P.after(0.9, play);
      };
    },
  );

  // ====================================================================== 6 riddle of the braziers (think, order)
  V.brz = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 12, 22, '#ff9a3c', 0.5);
    G.draw(c, 'z_bowl', 0, x, y);
    if (o.s.on) G.draw(c, 'z_fl3', G.time * 9 + x, x, y - 5);
    G.draw(c, (o.s.on ? 'z_em' : 'z_eg') + o.s.e, 0, x, y - 26 + (o.s.on ? 0 : Math.sin(G.time * 2 + x) * 1));
  };
  puzzle(
    'riddle',
    'Whom the Fire Obeys',
    'Read the verse on this tablet, then light the braziers in order',
    11,
    7,
    1,
    (P, R, lv) => {
      const n = [3, 4, 4, 5][lv - 1];
      const E = R.shuffle([...EM.keys()]).slice(0, n);
      const nm = a => EM[E[a]][0];
      const order = (P.sol = R.shuffle([...Array(n).keys()]));
      const pos = a => order.indexOf(a);
      P.area(11, 7, 'none');
      const ords = ['first', 'second', 'third', 'fourth', 'fifth'];
      const cl = [];
      for (let a = 0; a < n; a++) {
        if (pos(a) && pos(a) < n - 1) {
          cl.push([`The ${nm(a)} burns neither first nor last.`, q => q.indexOf(a) > 0 && q.indexOf(a) < n - 1]);
        }
        if (lv < 3) cl.push([`The ${nm(a)} burns ${ords[pos(a)]}.`, q => q.indexOf(a) === pos(a)]);
        for (let b = 0; b < n; b++) {
          if (a === b) continue;
          const d = pos(b) - pos(a);
          if (d > 0) {
            cl.push([
              R.pick([`The ${nm(a)} wakes before the ${nm(b)}.`, `The ${nm(b)} waits for the ${nm(a)}.`]),
              q => q.indexOf(a) < q.indexOf(b),
            ]);
          }
          if (d === 1) {
            cl.push([`The ${nm(b)} follows straight after the ${nm(a)}.`, q => q.indexOf(b) === q.indexOf(a) + 1]);
          }
          if (a < b && Math.abs(d) > 1) {
            cl.push([
              `The ${nm(a)} and the ${nm(b)} never burn back to back.`,
              q => Math.abs(q.indexOf(a) - q.indexOf(b)) > 1,
            ]);
          }
        }
      }
      let left = perms([...Array(n).keys()]);
      let use = [];
      for (const c of R.shuffle(cl)) {
        const l = left.filter(c[1]);
        if (l.length < left.length) {
          use.push(c);
          left = l;
        }
        if (left.length === 1) break;
      }
      for (const c of use.slice()) {
        const u = use.filter(q => q !== c);
        if (perms([...Array(n).keys()]).filter(q => u.every(k => k[1](q))).length === 1) use = u;
      }
      P.unique = left.length === 1 && left[0].join() === order.join();
      P.more = use.map(c => c[0]).join(' / ');
      const spots = R.shuffle([
        [1, 1],
        [5, 0],
        [9, 1],
        [1, 5],
        [9, 5],
        [5, 6],
      ]).slice(0, n);
      const B = (P.B = spots.map(([i, j], a) =>
        P.at('solid', i, j, { v: 'brz', e: E[a], on: 0, lab: 'Light the ' + nm(a), li: 26 }),
      ));
      let at = 0;
      P.at('soft', 5, 3, { v: 'verse', li: 40 });
      P.add('text', P.X(5), P.Y(3), { tx: use.map(c => c[0]) });
      P.onUse = (o, p) => {
        const a = B.indexOf(o);
        if (a < 0 || o.s.on) return;
        if (order[at] === a) {
          at++;
          set(o, { on: 1, li: 60, lab: '' });
          G.castSfx('fire', o.x, o.y);
          good(o, '#ff9a3c');
          if (at === n) solve(P);
        } else {
          at = 0;
          for (const q of B) set(q, { on: 0, li: 26, lab: 'Light the ' + EM[q.s.e][0] });
          fail(P, p, 1, o);
        }
      };
    },
  );
  V.verse = (c, o, x, y) => {
    G.draw(c, 'z_rune', 0, x, y);
    G.draw(c, 'z_tablet', G.time * 2, x, y);
  };

  // ====================================================================== 7 the glass floor (memory, walk; false slabs drop)
  BD.glass = (c, o, x, y, s) => {
    for (let k = 0; k < s.g.length; k++) {
      const X = x + (k % s.w) * 16 + 8;
      const Y = y + ((k / s.w) | 0) * 16 + 8;
      const v = s.g[k];
      if (v === '2') continue;
      G.draw(c, 'z_slab', s.done ? 2 : v === '1' ? 1 : v === '3' ? 2 : 3, X, Y);
      if (v === '1') G.glow(c, X, Y, 12, GL[2], 0.25);
    }
  };
  V.lens = (c, o, x, y) => G.draw(c, 'z_lens', o.pt < 2 || !o.s.lab ? 1 : 0, x, y);
  V.gem = (c, o, x, y) => {
    if (!o.s.got) {
      const b = Math.sin(G.time * 3 + x) * 2;
      G.glow(c, x, y - 8, 16, GL[2], 0.5);
      G.draw(c, 'z_gem', G.time * 6, x, y - 3 + b);
    }
  };
  puzzle(
    'glass',
    'The Glass Floor',
    'Look through the lens, remember the true path, gather the shards',
    9,
    7,
    1,
    (P, R, lv) => {
      const W = [7, 7, 9, 9][lv - 1];
      const H = [5, 6, 6, 7][lv - 1];
      const n = lv < 3 ? 2 : 3;
      let safe, gems;
      for (;;) {
        safe = new Set();
        const e = R.i(0, W - 1);
        let q = [e, H - 1];
        safe.add(key(...q));
        gems = [];
        for (let t = 0; t < 400 && gems.length < n; t++) {
          const nx = R.shuffle(D4)
            .map(([a, b]) => [q[0] + a, q[1] + b])
            .filter(
              ([i, j]) =>
                i > 0 &&
                j > 0 &&
                i < W - 1 &&
                j < H - 1 &&
                !safe.has(key(i, j)) &&
                D4.filter(([a, b]) => safe.has(key(i + a, j + b))).length === 1,
            );
          if (nx.length && !(t % 9 === 8)) {
            q = nx[0];
            safe.add(key(...q));
            if (safe.size > (gems.length + 1) * (2 + lv * 0.7) + 1 && !gems.some(g => G.dist(...g, ...q) < 3)) {
              gems.push(q);
            }
          } else {
            q = R.pick([...safe])
              .split(',')
              .map(Number);
          }
        }
        if (gems.length === n) break;
      }
      P.sol = gems;
      P.safe = safe;
      P.tol = 0.32;
      const g0 = Array(W * H).fill('0');
      const g = g0.slice();
      P.area(W, H, 'glass', { g: g.join('') });
      const push = () => set(P.board, { g: g.join('') });
      let looks = 0;
      let left = n;
      const O = gems.map(q => P.at('soft', ...q, { v: 'gem', li: 24, got: 0 }));
      const lens = (P.lens = P.add('soft', P.X((W - 1) / 2), P.Y(H) + 1, {
        v: 'lens',
        lab: 'Look through the lens',
        li: 30,
      }));
      P.onUse = o => {
        if (o !== lens || P.busy) return;
        P.busy = true;
        looks++;
        if (looks > 2) ambush(P, 1);
        G.castSfx('whisper', o.x, o.y);
        set(o, { p: looks, lab: '' });
        const m = g.map((v, k) => (v === '0' && safe.has(key(k % W, (k / W) | 0)) ? '1' : v));
        set(P.board, { g: m.join('') });
        P.after(2.9 - lv * 0.25, () => {
          P.busy = false;
          push();
          set(o, { lab: looks < 2 ? 'Look again' : 'Look again (something will notice)' });
        });
      };
      P.onStep = (i, j, p) => {
        const k = i + j * W;
        if (safe.has(key(i, j))) {
          if (g[k] !== '3') {
            g[k] = '3';
            if (!P.busy) push();
            G.castSfx('note' + (1 + ((i + j) % 8)), P.X(i), P.Y(j));
          }
          const a = gems.findIndex(q => q[0] === i && q[1] === j);
          if (a >= 0 && !O[a].s.got) {
            set(O[a], { got: 1, li: 0 });
            G.castSfx('chime', O[a].x, O[a].y);
            good(O[a]);
            if (!--left) solve(P);
          }
        } else if (g[k] !== '2') {
          g[k] = '2';
          push();
          P.fails++;
          P.pit([[i, j]]);
          G.castFx('crumb', P.X(i), P.Y(j));
          G.castSfx('shatter', P.X(i), P.Y(j));
          P.pc[p.id] = null;
          G.toOwner(p, 'z_pos', p.id, P.lens.x, P.lens.y + 6);
        }
      };
    },
  );

  // ====================================================================== 8 sliding idol (push, slides until something stops it)
  BD.ice = (c, o, x, y, s) => {
    for (let j = 0; j < s.h; j++) {
      for (let i = 0; i < s.w; i++) G.draw(c, 'z_slab', 4, x + i * 16 + 8, y + j * 16 + 8);
    }
    c.fillStyle = 'rgba(255,255,255,.35)';
    const t = (G.time * 30) % (s.w * 16 + 60);
    if (t < s.w * 16 - 6) c.fillRect((x + t) | 0, y + 3, 5, 1);
  };
  V.idol = (c, o, x, y) => G.draw(c, 'z_idol', o.s.f || 0, x, y);
  puzzle(
    'slide',
    'The Restless Idol',
    'Shove the idol. It slides until something stops it. Rest it on the seal',
    9,
    7,
    1,
    (P, R, lv) => {
      const W = [7, 7, 8, 9][lv - 1];
      const H = [5, 6, 7, 7][lv - 1];
      const want = [3, 4, 5, 6][lv - 1];
      P.area(W, H, 'ice');
      let best = null;
      for (let tr = 0; !best || (tr < 120 && best.d < want); tr++) {
        const c = scatter(P, R, 1 + R.i(4, 6 + lv), 1);
        const s = c[0];
        const walls = new Set(c.slice(1).map(q => key(...q)));
        const node = (i, j, pi, pj, up, mv) => {
          const reg = flood(W, H, new Set([...walls, key(i, j)]), pi, pj);
          return { i, j, reg, up, mv, d: up ? up.d + 1 : 0, k: key(i, j) + '|' + [...reg].sort()[0] };
        };
        const q = [node(s[0], s[1], -1, -1)];
        const seen = new Set([q[0].k]);
        const first = new Map([[key(...s), q[0]]]);
        for (let h = 0; h < q.length; h++) {
          const n = q[h];
          for (const [a, b] of D4) {
            if (!n.reg.has(key(n.i - a, n.j - b))) continue;
            let i = n.i;
            let j = n.j;
            while (P.inA(i + a, j + b) && !walls.has(key(i + a, j + b))) {
              i += a;
              j += b;
            }
            if (i === n.i && j === n.j) continue;
            const m = node(i, j, i - a, j - b, n, [a, b]);
            if (!first.has(key(i, j))) first.set(key(i, j), m);
            if (!seen.has(m.k)) {
              seen.add(m.k);
              q.push(m);
            }
          }
        }
        for (const n of first.values()) {
          if (n.d > 1 && n.d <= want + 1 && (!best || n.d > best.d)) best = { d: n.d, n, s, walls };
        }
      }
      P.sol = [];
      for (let n = best.n; n.up; n = n.up) P.sol.unshift(n.mv);
      const G0 = [best.n.i, best.n.j];
      const seal = P.at('flat', ...G0, { v: 'seal', li: 30 });
      for (const w of best.walls) {
        P.at('solid', ...w.split(',').map(Number), { v: 'block', f: R.i(0, 1) });
      }
      const o = (P.idol = P.at('push', ...best.s, { v: 'idol' }));
      P.crates = [o];
      o.c = best.s;
      let mv = 0;
      P.push = (o, a, b) => {
        let [i, j] = o.c;
        while (P.inA(i + a, j + b) && !best.walls.has(key(i + a, j + b))) {
          i += a;
          j += b;
        }
        if (key(i, j) === key(...o.c)) return G.castSfx('clink', o.x, o.y);
        o.c = [i, j];
        shove(P, o, i, j);
        G.castSfx('ice', o.x, o.y);
        if (i === G0[0] && j === G0[1]) {
          set(seal, { on: 1 });
          P.after(0.25, () => solve(P));
        } else if (++mv % (best.d * 4) === 0) ambush(P, 1);
      };
      P.reset = () => {
        o.c = best.s;
        shove(P, o, ...best.s);
      };
    },
  );

  // ====================================================================== 9 shooting gallery (shoot, rhythm)
  V.targ = (c, o, x, y) => {
    const s = o.s;
    if (s.st === 2) G.glow(c, x, y - 7, 22, '#ff9a5a', 0.5);
    G.draw(c, 'z_target', s.st || 0, x, y, o.pt < 0.1 ? { flash: true } : null);
    if (s.st === 1) {
      c.strokeStyle = BR[3];
      c.beginPath();
      c.arc(x, y - 7, 10 + (1 - Math.min(1, o.pt)) * 8, 0, TAU);
      c.stroke();
    }
  };
  V.tally = (c, o, x, y) => {
    G.draw(c, 'z_rune', 0, x, y);
    for (let i = 0; i < o.s.n; i++) {
      const a = (i / o.s.n) * TAU - 1.57;
      c.fillStyle = '#14121c';
      c.fillRect((x + Math.cos(a) * 14 - 2) | 0, (y + Math.sin(a) * 14 - 2) | 0, 5, 5);
      c.fillStyle = i < o.s.k ? BR[3] : ST[1];
      c.fillRect((x + Math.cos(a) * 14 - 1) | 0, (y + Math.sin(a) * 14 - 1) | 0, 3, 3);
    }
    G.draw(c, 'z_target', o.s.on ? 2 : 0, x, y + 4, { sx: 0.7 });
  };
  puzzle(
    'gallery',
    "The Jester's Gallery",
    'Stand on the centre slab, then hit each target only while it burns red',
    9,
    7,
    1,
    (P, R, lv) => {
      P.area(9, 7, 'none');
      const all = [
        [0, 3],
        [2, 0],
        [6, 0],
        [8, 3],
        [6, 6],
        [2, 6],
      ];
      const n = [4, 5, 6, 6][lv - 1];
      const O = (P.O = R.shuffle(all)
        .slice(0, n)
        .map(([i, j]) => P.at('shot', i, j, { v: 'targ', st: 0, li: 26 })));
      const N = 4 + lv;
      const win = 2.1 - lv * 0.15;
      const hub = P.at('flat', 4, 3, { v: 'tally', n: N, k: 0, on: 0, li: 44 });
      let cur = -1;
      let nxt = -1;
      let t = 0;
      let k = 0;
      let run = false;
      P.hold = 0.12;
      const pick = () => {
        let a;
        do {
          a = G.R.i(0, n - 1);
        } while (a === cur);
        return a;
      };
      const st = (a, v) => a >= 0 && set(O[a], { st: v, p: (O[a].s.p || 0) + 1 });
      const adv = () => {
        st(cur, 0);
        cur = nxt;
        nxt = pick();
        st(cur, 2);
        st(nxt, 1);
        t = win;
      };
      P.cur = () => cur;
      const stop = () => {
        run = false;
        cur = nxt = -1;
        O.forEach(o => set(o, { st: 0 }));
        set(hub, { on: 0, k: (k = 0) });
      };
      P.upd = (dt, ps) => {
        if (!run) {
          if (ps.some(p => G.dist(p.x, p.y, hub.x, hub.y) < 11)) {
            run = true;
            set(hub, { on: 1 });
            G.castSfx('bell', hub.x, hub.y);
            nxt = pick();
            st(nxt, 1);
            t = 1;
          }
          return;
        }
        t -= dt;
        if (t > 0) return;
        if (cur >= 0) {
          P.miss = (P.miss || 0) + 1;
          G.castSfx('wrong', hub.x, hub.y);
          set(hub, { k: (k = Math.max(0, k - 1)) });
          if (P.miss % 6 === 0) ambush(P, 1);
          if (P.miss % 4 === 0 && !ps.some(p => P.inA(Math.floor(p.x / 16 - P.ax), Math.floor(p.y / 16 - P.ay)))) {
            return stop();
          }
        }
        adv();
      };
      P.onHit = (o, p) => {
        const a = O.indexOf(o);
        if (!run || a < 0) return;
        if (a === cur) {
          good(o, '#ffb04a');
          G.castSfx('note' + Math.min(8, 1 + k), o.x, o.y);
          set(hub, { k: ++k });
          if (k >= N) return solve(P);
          adv();
        } else if (o.s.st === 0 && !(P.jest > G.time)) {
          P.jest = G.time + 1;
          G.castSfx('eshoot2', o.x, o.y);
          G.shoot({ k: 'gold', x: o.x, y: o.y - 6, a: G.ang(o.x, o.y, p.x, p.y), s: 70, src: "a jester's target" });
        }
      };
    },
  );

  // ====================================================================== 10 wisp escort (dodge, lead)
  V.garg = (c, o, x, y) => {
    const p = (o.s.t0 + o.t * 1) % o.s.per;
    G.draw(c, 'z_garg', p > o.s.per - 0.55 || p < o.s.on ? 1 : 0, x, y);
  };
  V.wisp = (c, o, x, y) => {
    G.glow(c, x, y - 4, 20, '#ff9a3c', 0.5);
    G.draw(c, 'z_wisp', G.time * 8, x, y - 2 + Math.sin(G.time * 5) * 1.5);
  };
  V.nest = (c, o, x, y) => {
    G.draw(c, 'z_bowl', 0, x, y);
    if (o.s.on || o.s.done) {
      G.draw(c, 'z_fl3', G.time * 9, x, y - 5);
    } else {
      c.fillStyle = BR[4];
      const b = (Math.sin(G.time * 4) * 2) | 0;
      for (let i = 0; i < 4; i++) c.fillRect(x - 3 + i, y - 20 + b + i, 7 - i * 2, 1);
    }
  };
  BD.lanes = (c, o, x, y, s) => {
    for (const l of s.l) {
      c.fillStyle = 'rgba(255,90,42,.10)';
      c.fillRect(x + l * 16, y, 16, s.h * 16);
      c.fillStyle = 'rgba(255,150,80,.35)';
      for (let j = 0; j < s.h; j++) {
        c.fillRect(x + l * 16 + 6, y + j * 16 + 6 + (((G.time * 16) % 16) | 0), 4, 1);
      }
    }
  };
  puzzle(
    'wisp',
    'A Light for the Far Lamp',
    'Touch the wisp to wake it. Lead it across. One bullet will snuff it',
    15,
    9,
    1,
    (P, R, lv) => {
      const W = Math.min(P.room.w, 21);
      const H = P.room.h;
      const n = [2, 3, 3, 4][lv - 1];
      const side = R.chance(0.5);
      const L = Array.from({ length: n }, (_, i) => Math.round(W / 2 + (i - (n - 1) / 2) * 3 - 0.5));
      P.area(W, H, 'lanes', { l: L, bare: 1 });
      P.lanes = L;
      const per = 2.7 - lv * 0.1;
      const on = 1.05;
      const sx = side ? W - 2 : 1;
      const my = H >> 1;
      const home = [P.X(sx), P.Y(my)];
      const w = (P.wisp = P.add('carry', ...home, { v: 'wisp', by: 0 }));
      const nest = (P.nest = P.at('solid', side ? 1 : W - 2, my, { v: 'nest', li: 50 }));
      P.at('flat', sx, my, { v: 'seal' });
      const E = (P.E = L.map((l, i) => {
        const t0 = (i * (R.chance(0.5) ? 0.9 : 1.35)) % per;
        return { l, t: t0, o: P.at('soft', l, 0, { v: 'garg', t0, per, on, li: 24 }) };
      }));
      let out = 0;
      P.per = per;
      P.onTime = on;
      P.upd = (dt, ps) => {
        for (const e of E) {
          const b = e.t;
          e.t += dt;
          if (e.t >= per) {
            e.t -= per;
            G.pat('spiral', {
              n: 6,
              arms: 1,
              step: 0,
              dt: on / 6,
              k: 'orb',
              x: e.o.x,
              y: P.Y(0) + 6,
              a: Math.PI / 2,
              s: 105,
              src: 'a gargoyle',
              sfx: 'eshoot',
            });
          }
        }
        if (out > 0) {
          out -= dt;
          return;
        }
        if (!w.s.by) {
          const p = ps.find(p => G.dist(p.x, p.y, w.x, w.y) < 14);
          if (p) {
            set(w, { by: p.id });
            G.castSfx('fire', w.x, w.y);
          }
          return;
        }
        const p = G.player(w.s.by);
        if (
          !p ||
          p.downed ||
          G.dist(p.x, p.y, w.x, w.y) > 130 ||
          !G.inRoom(P.room, p.x, p.y, -8) ||
          G.bullets.some(b => b.team === 'e' && !(b.delay > 0) && b.life > 0 && G.dist(b.x, b.y, w.x, w.y - 3) < 7)
        ) {
          G.castFx('z_bad', w.x, w.y);
          G.castSfx('steam', w.x, w.y);
          set(w, { by: 0, x: home[0], y: home[1] });
          out = 0.5;
          if (++P.fails % 3 === 0) ambush(P, 1);
          return;
        }
        if (G.dist(w.x, w.y, nest.x, nest.y) < 24 || G.dist(p.x, p.y, nest.x, nest.y) < 24) {
          set(nest, { on: 1 });
          solve(P);
        }
      };
    },
  );

  // ====================================================================== 11 scales (carry, weigh)
  V.stone = (c, o, x, y) => {
    const h = o.s.by ? 20 : 0;
    G.draw(c, 'z_stone', o.s.on ? 1 : 0, x, y - h);
    if (o.s.w) {
      const n = o.s.w;
      for (let i = 0; i < n; i++) {
        c.fillStyle = '#14121c';
        c.fillRect(x - 4 + (i % 3) * 3, y - 6 - h + ((i / 3) | 0) * 3, 2, 2);
      }
    } else {
      G.draw(c, 'z_eg' + o.s.e, 0, x, y - 2 - h, { sx: 0.8 });
    }
  };
  V.scale = (c, o, x, y) => {
    const d = G.clamp(o.s.d, -8, 8);
    const px = G.pen(c);
    o.tl = (o.tl || 0) + (d - (o.tl || 0)) * 0.08;
    const t = o.tl * 1.3;
    px(x - 11, y - 2, 22, 6, ST[1]);
    px(x - 11, y - 2, 22, 1, ST[4]);
    px(x - 2, y - 38, 4, 37, BR[2]);
    px(x - 2, y - 38, 1, 37, BR[4]);
    px.line(x - 34, y - 36 - t, x + 34, y - 36 + t, BR[1], 3);
    px.line(x - 34, y - 37 - t, x + 34, y - 37 + t, BR[3], 1);
    for (const s of [-1, 1]) {
      const X = x + s * 34;
      const Y = y - 36 + s * t;
      px.line(X, Y, X - 9, Y + 16, BR[2]);
      px.line(X, Y, X + 9, Y + 16, BR[2]);
      px.ell(X, Y + 17, 11, 3, BR[1]);
      px.ell(X, Y + 16, 11, 2, BR[3]);
    }
    G.draw(c, 'z_gem', 0, x - 34, y - 21 - t);
    px.disc(x, y - 38, 3, o.s.d === 0 ? '#9be04a' : BR[4]);
  };
  V.pan = (c, o, x, y) => {
    G.draw(c, 'z_pan', 0, x, y);
  };
  puzzle(
    'scales',
    'What an Ember Weighs',
    'Lay stones on the brass ring until the scale hangs level',
    11,
    7,
    1,
    (P, R, lv) => {
      P.area(11, 7, 'none');
      const n = [4, 5, 5, 6][lv - 1];
      const ws = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n);
      const k = lv < 3 ? 2 : 3;
      const sub = (P.sol = R.shuffle([...Array(n).keys()]).slice(0, k));
      const target = sub.reduce((s, a) => s + ws[a], 0);
      const blind = lv >= 3;
      if (blind) P.hint = 'The stones are unmarked. Watch how far the scale tips, and make it level';
      const sc = P.at('solid', 5, 1, { v: 'scale', d: -target, li: 60 });
      const pan = (P.pan = P.at('flat', 8, 4, { v: 'pan', take: 'Lay it on the scale', li: 40 }));
      const es = R.shuffle([...EM.keys()]);
      const spots = R.shuffle([
        [0, 4],
        [1, 6],
        [3, 5],
        [4, 6],
        [2, 3],
        [0, 2],
        [5, 4],
      ]).slice(0, n);
      const O = (P.O = ws.map((w, a) => {
        const o = P.at('carry', ...spots[a], { v: 'stone', w: blind ? 0 : w, e: es[a], by: 0, on: 0 });
        o.home = spots[a];
        o.w = w;
        return o;
      }));
      const weigh = () => {
        const d = O.reduce((s, o) => s + (o.s.on ? o.w : 0), 0) - target;
        set(sc, { d });
        G.castSfx('gear', sc.x, sc.y);
        if (d === 0) {
          P.after(0.6, () => {
            if (sc.s.d === 0) solve(P);
          });
        }
      };
      const slots = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU) * 12, Math.sin((i / 6) * TAU) * 9]);
      P.drop = (o, p) => {
        const near = G.dist(p.x, p.y, pan.x, pan.y) < 34;
        if (near) {
          const s = slots.findIndex((_, i) => !O.some(q => q.s.on && q.slot === i));
          o.slot = s;
          set(o, { by: 0, on: 1, x: G.r2(pan.x + slots[s][0]), y: G.r2(pan.y + slots[s][1]) });
          G.castSfx('plate', o.x, o.y);
          weigh();
        } else {
          set(o, { by: 0, x: G.r2(p.x), y: G.r2(p.y) });
          G.castSfx('click', o.x, o.y);
        }
      };
      P.onCarry = (o, p) => {
        if (o.s.by === p.id) return P.drop(o, p);
        if (o.s.by) return;
        const h = O.find(q => q.s.by === p.id);
        if (h) P.drop(h, p);
        const was = o.s.on;
        set(o, { by: p.id, on: 0 });
        G.castSfx('click', p.x, p.y);
        if (was) weigh();
      };
      P.upd = () => {
        for (const o of O) {
          if (o.s.by) {
            const p = G.player(o.s.by);
            if (!p || p.downed || !G.inRoom(P.room, p.x, p.y, -4)) {
              set(o, { by: 0, x: P.X(o.home[0]), y: P.Y(o.home[1]) });
            }
          }
        }
      };
      P.reset = () => {
        for (const o of O) set(o, { by: 0, on: 0, x: P.X(o.home[0]), y: P.Y(o.home[1]) });
        weigh();
      };
    },
  );

  // ====================================================================== 12 constellation (walk, one unbroken line)
  BD.sky = (c, o, x, y, s) => {
    const q = k => [x + (k % 4) * 48 + 24, y + ((k / 4) | 0) * 48 + 24];
    const px = G.pen(c);
    c.fillStyle = 'rgba(20,24,70,.45)';
    c.fillRect(x, y, s.w * 16, s.h * 16);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = (i * 7 + ((G.time * 2) | 0)) % 9 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.6)';
      c.fillRect(x + ((i * 67) % (s.w * 16)), y + ((i * 41) % (s.h * 16)), 1, 1);
    }
    s.e.forEach(([a, b], i) => {
      const A = q(a);
      const B = q(b);
      if (s.u[i] === '1') {
        px.line(...A, ...B, s.done ? BR[2] : GL[1], 3);
        px.line(...A, ...B, s.done ? BR[4] : GL[3], 1);
      } else {
        c.fillStyle = '#8d93c8';
        for (let k = 1; k < 9; k++) {
          c.fillRect((G.lerp(A[0], B[0], k / 9) - 1) | 0, (G.lerp(A[1], B[1], k / 9) - 1) | 0, 2, 2);
        }
      }
    });
  };
  V.star = (c, o, x, y) => {
    if (o.s.f) G.glow(c, x, y, 20, o.s.f === 2 ? BR[3] : GL[2], 0.5);
    G.draw(c, 'z_star', o.s.f, x, y);
    if (o.s.f === 2) {
      c.strokeStyle = BR[4];
      c.beginPath();
      c.arc(x, y, 9 + Math.sin(G.time * 6), 0, TAU);
      c.stroke();
    }
  };
  puzzle(
    'stars',
    'The Unbroken Constellation',
    'Walk star to star. Trace every line exactly once, without a break',
    12,
    9,
    1,
    (P, R, lv) => {
      const L = [5, 7, 9, 11][lv - 1];
      let tr, E;
      for (;;) {
        tr = [R.i(0, 11)];
        E = new Set();
        while (E.size < L) {
          const a = tr[tr.length - 1];
          const i = a % 4;
          const j = (a / 4) | 0;
          const o = [];
          for (let y = -1; y < 2; y++) {
            for (let x = -1; x < 2; x++) {
              const u = i + x;
              const v = j + y;
              const b = u + v * 4;
              if ((!x && !y) || u < 0 || v < 0 || u > 3 || v > 2 || E.has(Math.min(a, b) + '-' + Math.max(a, b))) {
                continue;
              }
              if (x && y && E.has(Math.min(i + j * 4 + x, a + y * 4) + '-' + Math.max(i + j * 4 + x, a + y * 4))) {
                continue;
              }
              o.push(b);
            }
          }
          if (!o.length) break;
          const b = R.pick(o);
          E.add(Math.min(a, b) + '-' + Math.max(a, b));
          tr.push(b);
        }
        if (E.size === L && (lv < 2 || new Set(tr).size < tr.length)) break;
      }
      P.sol = tr;
      const e = R.shuffle([...E]).map(s => s.split('-').map(Number));
      const deg = a => e.filter(q => q.includes(a)).length;
      const odd = [...new Set(tr)].filter(a => deg(a) % 2);
      if (lv < 3 && odd.length) P.hint += '. Start where an ODD number of lines meet';
      P.area(12, 9, 'sky', { e, u: '0'.repeat(L) });
      const S = {};
      for (const a of new Set(tr)) {
        S[a] = P.at('flat', (a % 4) * 3 + 1, ((a / 4) | 0) * 3 + 1, { v: 'star', f: 0, li: 24 });
      }
      P.S = S;
      let cur = -1;
      let u = Array(L).fill(0);
      let n = 0;
      P.reset = () => {
        cur = -1;
        u.fill(0);
        n = 0;
        set(P.board, { u: u.join('') });
        for (const a in S) set(S[a], { f: 0 });
      };
      let who = 0;
      P.upd = (dt, ps) => {
        if (P.busy) return;
        const w = cur >= 0 && ps.find(p => p.id === who);
        if (cur >= 0 && (!w || !G.inRoom({ x: P.ax, y: P.ay, w: P.w, h: P.h }, w.x, w.y, -7))) {
          P.reset();
          G.castSfx('reset', ...P.mid());
        }
        for (const p of ps) {
          if (p.dashT > 0 || (cur >= 0 && p.id !== who)) continue;
          for (const a in S) {
            if (+a === cur || G.dist(p.x, p.y, S[a].x, S[a].y) > 9) continue;
            if (cur < 0) {
              cur = +a;
              who = p.id;
              set(S[a], { f: 2 });
              G.castSfx('note1', p.x, p.y);
              continue;
            }
            const k = e.findIndex((q, i) => !u[i] && q.includes(cur) && q.includes(+a));
            if (k < 0) continue;
            u[k] = 1;
            n++;
            set(S[cur], { f: 1 });
            cur = +a;
            set(S[a], { f: 2 });
            set(P.board, { u: u.join('') });
            G.castSfx('note' + (1 + (n % 8)), p.x, p.y);
            good(S[a]);
            if (n === L) return solve(P);
            if (!e.some((q, i) => !u[i] && q.includes(cur))) {
              P.busy = true;
              fail(P, p, 1, S[a]);
              P.after(0.7, () => {
                P.busy = false;
                P.reset();
              });
              return;
            }
          }
        }
      };
    },
  );

  // ====================================================================== 13 colour braziers (carry, mix)
  const PRI = { 1: 'red', 2: 'yellow', 4: 'blue' };
  V.font = (c, o, x, y) => {
    G.glow(c, x, y - 10, 20, MIX[o.s.c], 0.5);
    G.draw(c, 'z_bowl', 0, x, y);
    G.draw(c, 'z_fl' + o.s.c, G.time * 9, x, y - 5);
  };
  V.flame = (c, o, x, y) => {
    G.glow(c, x, y - 22, 18, MIX[o.s.c], 0.5);
    if (o.s.li && o.t > o.s.li - 2 && G.frame % 10 < 4) return;
    G.draw(c, 'z_fl' + o.s.c, G.time * 9, x, y - 18);
  };
  V.mix = (c, o, x, y) => {
    const s = o.s;
    G.draw(c, 'z_bowl', 0, x, y);
    if (s.m) {
      G.glow(c, x, y - 10, 20, MIX[s.m], 0.5);
      G.draw(c, 'z_fl' + s.m, G.time * 9 + x, x, y - 5);
    }
    const Y = Math.round(y - 27 + (s.ok ? 0 : Math.sin(G.time * 2 + x)));
    c.fillStyle = '#14121c';
    c.fillRect(x - 8, Y - 7, 16, 13);
    c.fillStyle = s.ok ? BR[4] : BR[2];
    c.fillRect(x - 7, Y - 6, 14, 11);
    c.fillStyle = MIX[s.w];
    c.fillRect(x - 5, Y - 4, 10, 7);
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.fillRect(x - 5, Y - 4, 4, 1);
    if (s.pip) {
      [1, 2, 4]
        .filter(b => s.w & b)
        .forEach((b, i, A) => {
          c.fillStyle = MIX[b];
          c.fillRect(x - A.length * 2 + i * 5, Y - 11, 3, 3);
        });
    }
  };
  puzzle(
    'colours',
    "The Dyer's Braziers",
    'Carry flames and mix them until each brazier burns the colour above it',
    13,
    7,
    1,
    (P, R, lv) => {
      P.area(13, 7, 'none');
      const n = [2, 3, 3, 4][lv - 1];
      const tg = R.shuffle(lv < 3 ? [3, 5, 6] : [3, 5, 6, 7]).slice(0, n);
      const life = [0, 0, 7, 5.5][lv - 1];
      if (life) P.hint = 'Mix flames to match the colour above each brazier. Carried flames burn out!';
      const fs = R.shuffle([
        [0, 0],
        [12, 0],
        [0, 6],
        [12, 6],
      ]);
      const FN = (P.F = R.shuffle([1, 2, 4]).map((c, i) =>
        P.at('solid', ...fs[i], { v: 'font', c, lab: 'Take the ' + PRI[c] + ' flame', li: 40 }),
      ));
      const ms =
        n === 4
          ? [
              [3, 1],
              [5, 5],
              [7, 1],
              [9, 5],
            ]
          : n === 3
            ? [
                [3, 3],
                [6, 3],
                [9, 3],
              ]
            : [
                [4, 3],
                [8, 3],
              ];
      const M = (P.M = ms.map((q, i) =>
        P.at('solid', ...q, { v: 'mix', w: tg[i], m: 0, ok: 0, pip: lv < 3 ? 1 : 0, take: 'Feed the brazier', li: 34 }),
      ));
      P.sol = tg;
      const held = (P.held = new Map());
      P.onUse = (o, p) => {
        if (o.s.v !== 'font') return;
        const h = held.get(p.id);
        if (h) G.delObj(h);
        held.set(p.id, P.add('carry', p.x, p.y, { v: 'flame', c: o.s.c, by: p.id, li: life }));
        G.castSfx('fire', o.x, o.y);
      };
      P.onCarry = (o, p) => {
        const q = dropSpot(o, p.x, p.y);
        if (!q || o.s.by !== p.id) return;
        const t = M.filter(m => !m.s.ok && G.dist(m.x, m.y, p.x, p.y) < 34).sort(
          (a, b) => G.dist(a.x, a.y, p.x, p.y) - G.dist(b.x, b.y, p.x, p.y),
        )[0];
        if (!t) return;
        held.delete(p.id);
        const c = o.s.c;
        G.delObj(o);
        if (!(t.s.w & c)) {
          set(t, { m: 0 });
          P.fails++;
          G.castSfx('steam', t.x, t.y);
          G.castFx('smoke', t.x, t.y - 8, {});
          G.pat('ring', {
            n: 10 + lv,
            k: 'gold',
            x: t.x,
            y: t.y - 4,
            a: G.R.range(0, 6),
            s: 55,
            src: 'a badly mixed flame',
          });
          if (P.fails % 3 === 0) ambush(P, 1);
          return;
        }
        const m = t.s.m | c;
        const ok = m === t.s.w ? 1 : 0;
        set(t, { m, ok });
        G.castSfx(ok ? 'chime' : 'fire', t.x, t.y);
        if (ok) good(t, MIX[m]);
        if (M.every(q => q.s.ok)) solve(P);
      };
      P.upd = () => {
        for (const [id, o] of held) {
          const p = G.player(id);
          if (!p || p.downed || !G.inRoom(P.room, p.x, p.y, -4) || (life && o.t > life)) {
            held.delete(id);
            G.castSfx('steam', o.x, o.y);
            G.delObj(o);
          }
        }
      };
    },
  );

  // ====================================================================== 14 linked dials (use, modular arithmetic)
  BD.gears = (c, o, x, y, s) => {
    const px = G.pen(c);
    for (const [a, b] of s.l) {
      const A = s.p[a];
      const B = s.p[b];
      px.line(x + A[0] * 16 + 8, y + A[1] * 16 + 8, x + B[0] * 16 + 8, y + B[1] * 16 + 8, BR[0], 5);
      px.line(x + A[0] * 16 + 8, y + A[1] * 16 + 8, x + B[0] * 16 + 8, y + B[1] * 16 + 8, BR[2], 3);
      px.line(x + A[0] * 16 + 8, y + A[1] * 16 + 7, x + B[0] * 16 + 8, y + B[1] * 16 + 7, BR[3], 1);
    }
  };
  V.dial = (c, o, x, y) => {
    const s = o.s;
    const k = Math.max(0, 1 - o.pt * 5);
    const a = ((s.a - k) / s.m) * TAU - Math.PI / 2;
    G.draw(c, 'z_dial', s.a === 0 ? 1 : 0, x, y);
    for (let i = 1; i < s.m; i++) {
      const b = (i / s.m) * TAU - Math.PI / 2;
      c.fillStyle = ST[2];
      c.fillRect(Math.round(x + Math.cos(b) * 7) - 1, Math.round(y + Math.sin(b) * 7) - 1, 2, 2);
    }
    G.pen(c).line(x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7, s.a === 0 ? '#b0371f' : ST[0], 2);
    c.fillStyle = BR[2];
    c.fillRect(x - 1, y - 1, 3, 3);
  };
  puzzle(
    'dials',
    "The Clockmaker's Knot",
    'Turn every dial to its red mark. Pipes turn joined dials together',
    11,
    7,
    1,
    (P, R, lv) => {
      const n = [3, 3, 4, 5][lv - 1];
      const m = [4, 6, 6, 8][lv - 1];
      const ps =
        n === 3
          ? [
              [1, 5],
              [5, 1],
              [9, 5],
            ]
          : n === 4
            ? [
                [1, 1],
                [9, 1],
                [1, 5],
                [9, 5],
              ]
            : [
                [1, 1],
                [9, 1],
                [1, 5],
                [9, 5],
                [5, 3],
              ];
      let l = [];
      let st;
      const all = [];
      for (let a = 0; a < n; a++) {
        for (let b = a + 1; b < n; b++) all.push([a, b]);
      }
      for (;;) {
        l = R.shuffle(all).slice(0, n - 1);
        const s = new Set([0]);
        for (let k = 0; k < n; k++) {
          for (const [a, b] of l) {
            if (s.has(a) || s.has(b)) {
              s.add(a);
              s.add(b);
            }
          }
        }
        if (
          s.size < n ||
          (n === 4 && l.some(([a, b]) => a === 0 && b === 3) && l.some(([a, b]) => a === 1 && b === 2)) ||
          (n === 5 && l.some(([a, b]) => b !== 4 && a + b === 3))
        ) {
          continue;
        }
        const x = Array(n).fill(0);
        for (let k = 0; k < lv + 2; k++) x[R.i(0, n - 1)]++;
        const adj = a => [a, ...l.filter(q => q.includes(a)).map(q => (q[0] === a ? q[1] : q[0]))];
        st = Array(n).fill(0);
        x.forEach((c, a) => {
          for (const b of adj(a)) st[b] = (((st[b] - c) % m) + m) % m;
        });
        if (st.filter(v => v).length < 2) continue;
        P.sol = x;
        P.adj = adj;
        break;
      }
      P.area(11, 7, 'gears', { l, p: ps });
      const O = (P.O = ps.map((q, a) => P.at('solid', ...q, { v: 'dial', a: st[a], m, lab: 'Turn dial', li: 34 })));
      P.onUse = o => {
        for (const b of P.adj(O.indexOf(o))) {
          const v = (O[b].s.a + 1) % m;
          set(O[b], { a: v, p: (O[b].s.p || 0) + 1 });
          if (!v) good(O[b], BR[3]);
        }
        G.castSfx('gear', o.x, o.y);
        if (O.every(q => q.s.a === 0)) solve(P);
      };
      P.reset = () => O.forEach((o, a) => set(o, { a: st[a] }));
    },
  );

  // ====================================================================== 15 the watcher (stand still when the eye opens)
  V.watch = (c, o, x, y) => {
    if (o.s.e === 2) G.glow(c, x, y - 16, 46, '#ff3a3a', 0.45 + 0.1 * Math.sin(G.time * 20));
    G.draw(c, 'z_watch', o.s.done ? 0 : o.s.e, x, y);
  };
  V.cand = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 10, 18, '#ffb04a', 0.5);
    G.draw(c, 'z_candle', 0, x, y);
    if (o.s.on) {
      G.draw(c, 'z_fl3', G.time * 9 + x, x, y - 7, { sx: 0.7 });
    } else {
      c.fillStyle = 'rgba(255,240,180,.6)';
      c.fillRect(x - 1, (y - 15 + Math.sin(G.time * 4 + x)) | 0, 2, 2);
    }
  };
  BD.watch = (c, o, x, y, s) => {
    if (s.e === 2) {
      c.fillStyle = 'rgba(255,40,40,' + (0.1 + 0.05 * Math.sin(G.time * 12)) + ')';
      c.fillRect(x, y, s.w * 16, s.h * 16);
    } else if (s.e === 1) {
      c.fillStyle = 'rgba(255,190,80,.08)';
      c.fillRect(x, y, s.w * 16, s.h * 16);
    }
  };
  puzzle(
    'watcher',
    'The Watcher That Naps',
    'Touch every candle. When the eye opens, do not move a muscle',
    13,
    9,
    1,
    (P, R, lv) => {
      P.area(13, 9, 'watch', { e: 0 });
      const n = 4 + lv;
      const no = new Set();
      for (let j = 3; j < 6; j++) {
        for (let i = 5; i < 8; i++) no.add(key(i, j));
      }
      const C = (P.C = scatter(P, R, n, 3, no).map(q => P.at('soft', ...q, { v: 'cand', on: 0, li: 22 })));
      const eye = (P.eye = P.at('solid', 6, 4, { v: 'watch', e: 0, li: 50 }));
      let t = 2.5;
      const at = {};
      P.upd = (dt, ps) => {
        t -= dt;
        const e = eye.s.e;
        if (t <= 0) {
          const v = (e + 1) % 3;
          set(eye, { e: v });
          set(P.board, { e: v });
          t = v === 0 ? G.R.range(1.7, 3.4 - lv * 0.2) : v === 1 ? 0.6 : 1 + lv * 0.15;
          if (v === 1) G.castSfx('laserCharge', eye.x, eye.y);
          if (v === 2) {
            G.castSfx('whisper', eye.x, eye.y);
            for (const k in at) delete at[k];
            P.grace = 0.18;
          }
        }
        if (eye.s.e === 2) {
          P.grace -= dt;
          for (const p of ps) {
            if (P.grace > 0 || !P.inA(Math.floor(p.x / 16 - P.ax), Math.floor(p.y / 16 - P.ay))) {
              at[p.id] = null;
              continue;
            }
            if (!at[p.id]) {
              at[p.id] = { x: p.x, y: p.y };
              continue;
            }
            const q = at[p.id];
            if (!q.hit && G.dist(p.x, p.y, q.x, q.y) > 4) {
              q.hit = 1;
              P.fails++;
              G.pat('fan', {
                n: 3 + (lv >> 1),
                arc: 0.7,
                k: 'orb',
                x: eye.x,
                y: eye.y - 16,
                a: G.ang(eye.x, eye.y - 16, p.x, p.y),
                s: 95,
                src: 'the Watcher',
                sfx: 'eshoot2',
              });
              const lit = C.filter(c => c.s.on);
              if (lit.length) {
                const c = G.R.pick(lit);
                set(c, { on: 0, li: 22 });
                G.castFx('smoke', c.x, c.y - 10, { n: 5 });
              }
            }
          }
          return;
        }
        for (const c of C) {
          if (!c.s.on && ps.some(p => G.dist(p.x, p.y, c.x, c.y) < 12)) {
            set(c, { on: 1, li: 44 });
            good(c, '#ffb04a');
            G.castSfx('fire', c.x, c.y);
          }
        }
        if (C.every(c => c.s.on)) solve(P);
      };
    },
  );

  // ====================================================================== 16 the vigil (bullet hell, patience)
  V.obel = (c, o, x, y) => {
    G.glow(c, x, y - 14, 26, '#ff5ab0', 0.3);
    G.draw(c, 'z_obel', G.time * 4, x, y);
  };
  def('zone', {
    flat: true,
    light: 54,
    tick(o, dt) {
      o.zt = (o.zt || 0) + dt;
      const s = o.s;
      const k = Math.min(1, o.zt / s.d);
      const e = k * k * (3 - 2 * k);
      o.zx = G.lerp(s.x0, s.x1, e);
      o.zy = G.lerp(s.y0, s.y1, e);
      o.dx = o.zx;
      o.dy = o.zy;
    },
    draw(c, o) {
      const s = o.s;
      const x = Math.round(o.zx);
      const y = Math.round(o.zy);
      const r = s.r;
      if (s.done || o.zx == null) return;
      G.glow(c, x, y, r + 8, '#ffe9a8', 0.3);
      c.strokeStyle = '#ffe9a8';
      c.setLineDash([4, 3]);
      c.lineDashOffset = -G.time * 10;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + TAU * s.pr);
      c.stroke();
      c.lineWidth = 1;
    },
  });
  G.objTypes.z_zone.onState = (o, q) => {
    if (q.x1 != null) o.zt = 0;
  };
  puzzle(
    'vigil',
    'The Long Vigil',
    'Stay inside the drifting circle until its rim is full. Keep calm',
    13,
    9,
    1,
    (P, R, lv) => {
      P.area(13, 9, 'none');
      const x0 = P.ax * 16;
      const y0 = P.ay * 16;
      const rr = 32 - lv * 1.5;
      const way = (P.sol = Array.from({ length: 24 }, () => [
        Math.round(R.range(x0 + 34, x0 + 174)),
        Math.round(R.range(y0 + 34, y0 + 110)),
      ]));
      const need = 10 + lv * 2;
      let w = 0;
      let on = false;
      let pr = 0;
      let idle = 0;
      let pt = 1;
      let kind = 0;
      const OB = [
        [0, 0],
        [12, 0],
        [0, 8],
        [12, 8],
      ]
        .slice(0, lv < 3 ? 2 : 4)
        .map(q => P.at('solid', ...(lv < 3 ? [q[0], 4] : q), { v: 'obel', li: 36 }));
      const z = (P.zone = P.add('zone', ...way[0], {
        x0: way[0][0],
        y0: way[0][1],
        x1: way[0][0],
        y1: way[0][1],
        d: 1,
        r: rr,
        pr: 0,
      }));
      z.zx = way[0][0];
      z.zy = way[0][1];
      P.upd = (dt, ps) => {
        const ins = ps.filter(p => G.dist(p.x, p.y, z.zx, z.zy) < rr).length;
        if (ins) {
          idle = 0;
          if (!on) {
            on = true;
            pt = 1;
            G.castSfx('bell', z.x, z.y);
          }
          pr += (dt / need) * Math.min(1.5, 0.75 + ins * 0.25);
        } else {
          idle += dt;
          pr = Math.max(0, pr - dt * 0.03);
          if (idle > 4) on = false;
        }
        set(z, { pr: Math.round(Math.min(1, pr) * 40) / 40 });
        if (pr >= 1) {
          G.clearBullets(...P.mid(), 300);
          return solve(P);
        }
        if (!on) return;
        if (z.zt >= z.s.d + 0.8) {
          const a = way[w % 24];
          const b = way[++w % 24];
          set(z, {
            x0: a[0],
            y0: a[1],
            x1: b[0],
            y1: b[1],
            d: G.r2(Math.max(1.2, G.dist(...a, ...b) / (24 + lv * 3))),
          });
          if (z.zt) z.zt = 0;
        }
        if ((pt -= dt) > 0) return;
        const o = OB[kind % OB.length];
        const a = G.ang(o.x, o.y, z.zx, z.zy);
        const B = { x: o.x, y: o.y - 12, src: 'the Vigil' };
        switch (kind++ % 3) {
          case 0:
            G.pat('ring', { ...B, k: 'orb', n: 14 + lv * 2, a: G.R.range(0, 6), s: 48, sfx: 'eshoot' });
            break;
          case 1:
            G.pat('spiral', {
              ...B,
              k: 'violet',
              n: 14 + lv * 2,
              arms: 2,
              step: 0.31,
              dt: 0.09,
              a,
              s: 52,
              sfx: 'eshoot2',
            });
            break;
          default:
            G.pat('fan', { ...B, k: 'gold', n: 5, arc: 1.3, a, s: 60, sfx: 'eshoot' });
        }
        pt = [1.9, 1.7, 1.5, 1.3][lv - 1];
      };
    },
  );

  // ====================================================================== 17 split sigils (use, memory match; the halves of a pair always lie on opposite sides)
  const glyph = {};
  const bits = sd =>
    glyph[sd] ||
    (glyph[sd] = (() => {
      const R = G.rng(sd * 7919 + 13);
      const b = [];
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 4; i++) {
          if (R.chance(i === 0 ? 0.62 : 0.46)) b.push([i, j]);
        }
      }
      return b;
    })());
  V.card = (c, o, x, y) => {
    const s = o.s;
    G.draw(c, 'z_card', s.f, x, y);
    if (!s.f) return;
    c.fillStyle = s.f === 2 ? BR[4] : GL[2];
    for (const [i, j] of bits(s.sd)) {
      c.fillRect(s.hf ? x - 5 + i * 3 : x + 2 - i * 3, y - 10 + j * 3, 3, 3);
    }
    c.fillStyle = s.f === 2 ? BR[3] : GL[1];
    c.fillRect(s.hf ? x - 7 : x + 6, y - 8, 1, 16);
  };
  puzzle(
    'sigils',
    'Halves of a Whole',
    'Turn two slabs. Join each left half to its mirrored right half',
    13,
    7,
    1,
    (P, R, lv) => {
      P.area(13, 7, 'none');
      const n = 3 + lv;
      const cs = [
        [0, 1],
        [2, 1],
        [4, 1],
        [0, 3],
        [2, 3],
        [4, 3],
        [0, 5],
        [2, 5],
        [4, 5],
      ];
      const sd = Array.from({ length: n }, (_, i) => R.i(1, 9999) * 10 + i);
      const side = h => {
        const q = R.shuffle(cs).slice(0, n);
        const s = R.shuffle([...Array(n).keys()]);
        return q.map(([i, j], a) =>
          P.at('flat', h ? i + 8 : i, j, { v: 'card', f: 0, hf: h, sd: sd[s[a]], lab: 'Turn slab', li: 20 }),
        );
      };
      const O = (P.O = [...side(0), ...side(1)]);
      let up = [];
      let bad = 0;
      P.onUse = o => {
        if (P.busy || o.s.f) return;
        set(o, { f: 1, lab: '' });
        up.push(o);
        G.castSfx('page', o.x, o.y);
        if (up.length < 2) return;
        const [a, b] = up;
        if (a.s.sd === b.s.sd) {
          up = [];
          for (const q of [a, b]) {
            set(q, { f: 2 });
            good(q, BR[3]);
          }
          G.castSfx('chime', o.x, o.y);
          if (O.every(q => q.s.f === 2)) solve(P);
        } else {
          P.busy = true;
          P.after(1.1, () => {
            P.busy = false;
            for (const q of up) set(q, { f: 0, lab: 'Turn slab' });
            up = [];
            if (++bad % (n + 2) === 0) fail(P, null, 1);
          });
        }
      };
    },
  );

  // ====================================================================== 18 the mimic (statue copies your steps; BFS over both positions)
  V.mimic = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 8, 20, '#b8a8ff', 0.5);
    G.draw(c, 'z_idol', 1, x, y);
  };
  V.pad = (c, o, x, y) => {
    G.draw(c, 'z_plate', o.s.on ? 1 : 0, x, y);
  };
  BD.twin = (c, o, x, y, s) => {
    BD.grid(c, o, x, y, s);
    c.fillStyle = BR[1];
    c.fillRect(x + 80, y, 16, s.h * 16);
    c.fillStyle = BR[2];
    for (let j = 0; j < s.h; j++) c.fillRect(x + 84, y + j * 16 + 3, 8, 10);
    if (s.on) {
      c.fillStyle = '#b8a8ff';
      for (let j = 0; j < s.h; j++) {
        c.fillRect(x + 86, (y + ((j * 16 + G.time * 30) % (s.h * 16))) | 0, 4, 3);
      }
    }
  };
  puzzle(
    'mimic',
    'The Statue That Learned to Walk',
    'Step on the plate and the statue copies you. End with both on seals',
    11,
    6,
    1,
    (P, R, lv) => {
      const H = [5, 5, 6, 6][lv - 1];
      const N = 5;
      const want = [6, 8, 10, 12][lv - 1];
      P.area(11, H, 'twin', { on: 0 });
      const MD = R.pick(
        lv < 2
          ? [[-1, 1]]
          : [
              [-1, 1],
              [1, -1],
              [-1, -1],
            ],
      );
      const names = {
        '-1,1': 'mirrors you left to right',
        '1,-1': 'mirrors you up to down',
        '-1,-1': 'does the opposite of you',
      };
      P.hint = 'Step on the plate: the statue ' + names[MD.join()] + '. End with both of you on seals';
      let best = null;
      for (let tr = 0; !best || (tr < 60 && best.d < want); tr++) {
        const pick = (k, no) => {
          const s = new Set();
          while (s.size < k) {
            const c = key(R.i(0, N - 1), R.i(0, H - 1));
            if (!no.includes(c)) s.add(c);
          }
          return s;
        };
        const ps = key(R.i(0, 4), H - 1);
        const hs = key(R.i(0, 4), R.i(0, H - 1));
        const A = pick(R.i(2, 4), [ps]);
        const B = pick(R.i(3, 5), [hs]);
        const ok = (S, i, j) => i >= 0 && j >= 0 && i < N && j < H && !S.has(key(i, j));
        const q = [{ p: ps.split(',').map(Number), s: hs.split(',').map(Number), d: 0, up: null }];
        const seen = new Set([ps + '|' + hs]);
        for (let h = 0; h < q.length; h++) {
          const n = q[h];
          for (const [a, b] of D4) {
            const i = n.p[0] + a;
            const j = n.p[1] + b;
            if (!ok(A, i, j)) continue;
            let u = n.s[0] + a * MD[0];
            let v = n.s[1] + b * MD[1];
            if (!ok(B, u, v)) [u, v] = n.s;
            const k = key(i, j) + '|' + key(u, v);
            if (seen.has(k)) continue;
            seen.add(k);
            q.push({ p: [i, j], s: [u, v], d: n.d + 1, up: n, mv: [a, b] });
          }
        }
        const c = q.filter(n => n.d <= want + 3 && n.d > 2 && key(...n.s) !== hs && key(...n.p) !== ps).pop();
        if (c && (!best || c.d > best.d)) best = { d: c.d, n: c, A, B, ps: q[0].p, hs: q[0].s, ok };
      }
      const { n: g, A, B, ps, hs, ok } = best;
      P.sol = [];
      for (let n = g; n.up; n = n.up) P.sol.unshift(n.mv);
      for (const c of A) {
        const [i, j] = c.split(',').map(Number);
        P.at('solid', i, j, { v: 'block', f: 0 });
      }
      for (const c of B) {
        const [i, j] = c.split(',').map(Number);
        P.at('solid', i + 6, j, { v: 'block', f: 1 });
      }
      P.start0 = ps;
      const pad = P.at('flat', ...ps, { v: 'pad', on: 0, li: 26 });
      const ga = P.at('flat', ...g.p, { v: 'seal', li: 26 });
      const gb = P.at('flat', g.s[0] + 6, g.s[1], { v: 'seal', li: 26 });
      const M = P.at('soft', hs[0] + 6, hs[1], { v: 'mimic', on: 0, li: 30 });
      let who = null;
      let s = hs;
      P.reset = () => {
        who = null;
        s = hs;
        set(M, { x: P.X(hs[0] + 6), y: P.Y(hs[1]), on: 0 });
        for (const o of [pad, P.board, ga, gb]) set(o, { on: 0 });
      };
      P.onLeave = p => {
        if (p.id === who) {
          P.reset();
          G.castSfx('reset', p.x, p.y);
        }
      };
      P.linked = () => who;
      P.onStep = (i, j, p, pr) => {
        if (who == null) {
          if (i === ps[0] && j === ps[1]) {
            who = p.id;
            for (const o of [pad, P.board, M]) set(o, { on: 1 });
            G.castSfx('plate', p.x, p.y);
          }
          return;
        }
        if (p.id !== who) return;
        if (i > 4 || !pr) return P.reset();
        let a = i - pr[0];
        let b = j - pr[1];
        const st = [];
        const X = () => {
          for (let k = 0; k < Math.abs(a); k++) st.push([Math.sign(a), 0]);
        };
        const Y = () => {
          for (let k = 0; k < Math.abs(b); k++) st.push([0, Math.sign(b)]);
        };
        if (ok(A, pr[0] + Math.sign(a), pr[1])) {
          X();
          Y();
        } else {
          Y();
          X();
        }
        for (const [x, y] of st) {
          const u = s[0] + x * MD[0];
          const v = s[1] + y * MD[1];
          if (ok(B, u, v)) s = [u, v];
        }
        const was = key(M.x, M.y);
        set(M, { x: P.X(s[0] + 6), y: P.Y(s[1]) });
        G.castSfx(was === key(M.x, M.y) ? 'clink' : 'stomp', M.x, M.y);
        const w = i === g.p[0] && j === g.p[1];
        const v = s[0] === g.s[0] && s[1] === g.s[1];
        set(ga, { on: w ? 1 : 0 });
        set(gb, { on: v ? 1 : 0 });
        if (w && v) solve(P);
      };
    },
  );

  // ====================================================================== 19 liars (pure logic; the riddle is checked against every possible world)
  V.sage = (c, o, x, y) => {
    G.draw(c, 'z_sage', o.pt < 1 ? 1 : 0, x, y);
    G.draw(c, 'z_em' + o.s.e, 0, x, y - 32 + Math.sin(G.time * 2 + x));
  };
  puzzle('liars', 'The Parliament of Statues', '', 11, 6, 1, (P, R, lv) => {
    const n = [3, 3, 4, 4][lv - 1];
    const k = [1, 2, 1, 2][lv - 1];
    const E = R.shuffle([...EM.keys()]).slice(0, n);
    const nm = a => 'The ' + EM[E[a]][0];
    P.area(11, 6, 'none');
    const sets = [];
    for (let m = 0; m < 1 << n; m++) {
      if ([...Array(n).keys()].filter(i => (m >> i) & 1).length === k) sets.push(m);
    }
    let S;
    let sol = -1;
    for (let tr = 0; sol < 0; tr++) {
      S = Array.from({ length: n }, (_, i) => {
        const o = R.pick([...Array(n).keys()].filter(a => a !== i));
        return R.weighted([
          { weight: 2, t: 'The ember is under me.', f: L => L === i, k: 0 },
          { weight: 2, t: 'The ember is not under me.', f: L => L !== i, k: 0 },
          { weight: 2, t: nm(o) + ' has the ember.', f: L => L === o, k: 1 },
          { weight: 2, t: nm(o) + ' does not have it.', f: L => L !== o, k: 1 },
          { weight: 3, t: nm(o) + ' is lying.', f: (L, m) => !!((m >> o) & 1), k: 2 },
          { weight: 2, t: nm(o) + ' speaks true.', f: (L, m) => !((m >> o) & 1), k: 2 },
        ]);
      });
      if (new Set(S.map(s => s.k)).size < 2 || new Set(S.map(s => s.t)).size < n) continue;
      const Ls = new Set();
      for (let L = 0; L < n; L++) {
        for (const m of sets) {
          if (S.every((s, i) => s.f(L, m) === !((m >> i) & 1))) Ls.add(L);
        }
      }
      if (Ls.size === 1) sol = [...Ls][0];
    }
    P.sol = sol;
    P.hint = `Hear each statue. Exactly ${['', 'ONE lies', 'TWO lie'][k]}. Claim the one that hides the ember`;
    const spots =
      n === 3
        ? [
            [1, 3],
            [5, 1],
            [9, 3],
          ]
        : [
            [1, 3],
            [4, 1],
            [7, 1],
            [10, 3],
          ];
    P.at('soft', 5, 5, { v: 'verse', li: 40 });
    P.add('text', P.X(5), P.Y(5), {
      tx: [`Exactly ${['', 'ONE of us lies.', 'TWO of us lie.'][k]}`, 'One of us hides the ember.'],
    });
    const O = (P.O = spots.map((q, i) => {
      const o = P.at('solid', ...q, { v: 'sage', e: E[i], lab: 'Claim ' + nm(i).replace('The', 'the'), li: 34 });
      P.add('text', o.x, o.y - 8, { tx: [nm(i) + ' says:', '"' + S[i].t + '"'] });
      return o;
    }));
    P.onUse = (o, p) => {
      const i = O.indexOf(o);
      if (i < 0) return;
      set(o, { p: (o.s.p || 0) + 1 });
      if (i === sol) {
        good(o, BR[3]);
        solve(P);
      } else {
        set(o, { lab: '' });
        fail(P, p, 2, o);
      }
    };
  });

  // ====================================================================== 20 sandglass sprint (dash, routing)
  V.sand = (c, o, x, y) => {
    const s = o.s;
    const k = s.run ? Math.max(0, 1 - o.pt / s.T) : 1;
    const px = G.pen(c);
    px(x - 8, y - 22, 16, 3, BR[2]);
    px(x - 8, y - 22, 16, 1, BR[4]);
    px(x - 8, y + 1, 16, 4, BR[1]);
    px(x - 8, y + 1, 16, 1, BR[3]);
    for (let j = 0; j < 20; j++) {
      const w = Math.max(1, Math.round(Math.abs(j - 9.5) * 0.65));
      px(x - w - 1, y - 19 + j, w * 2 + 2, 1, '#6f8fa8');
      const full = j < 10 ? j >= 10 - k * 9 : j >= 10 + k * 9;
      px(x - w, y - 19 + j, w * 2, 1, full ? '#ffd27a' : '#22303e');
    }
    if (s.run) px(x, y - 10, 1, 9, '#ffd27a');
  };
  puzzle(
    'sprint',
    'Before the Sand Runs Out',
    'Press every plate before the glass empties. Dash across the gaps',
    13,
    8,
    1,
    (P, R, lv) => {
      const W = 13;
      const H = 8;
      const n = 3 + lv;
      P.area(W, H, 'grid');
      const cen = new Set();
      for (let j = 2; j < 6; j++) {
        for (let i = 5; i < 8; i++) cen.add(key(i, j));
      }
      let pl, pits, D;
      const dist = s => {
        const d = new Map([[key(...s), 0]]);
        const q = [[...s, 0]];
        while (q.length) {
          q.sort((a, b) => a[2] - b[2]);
          const [i, j, c] = q.shift();
          if (c > d.get(key(i, j))) continue;
          for (let y = -1; y < 2; y++) {
            for (let x = -1; x < 2; x++) {
              if (!x && !y) continue;
              const u = i + x;
              const v = j + y;
              if (
                u < -1 ||
                v < -1 ||
                u > W ||
                v > H ||
                pits.has(key(u, v)) ||
                key(u, v) === '6,3' ||
                (x && y && (pits.has(key(u, j)) || pits.has(key(i, v)) || key(u, j) === '6,3' || key(i, v) === '6,3'))
              ) {
                continue;
              }
              const e = c + Math.hypot(x, y) * 16;
              if (e < (d.get(key(u, v)) ?? 1e9)) {
                d.set(key(u, v), e);
                q.push([u, v, e]);
              }
            }
          }
        }
        return d;
      };
      for (;;) {
        pits = new Set();
        for (let k = 0; k < 2 + lv; k++) {
          const v = R.chance(0.5);
          const i = R.i(0, W - 3);
          const j = R.i(0, H - 3);
          for (let q = 0; q < 3; q++) {
            const c = v ? key(i, j + q) : key(i + q, j);
            if (!cen.has(c)) pits.add(c);
          }
        }
        pl = scatter(P, R, n, 3, new Set([...pits, ...cen]));
        if (pl.length < n) continue;
        D = pl.map(a => {
          const d = dist(a);
          return pl.map(b => d.get(key(...b)) ?? 1e9);
        });
        if (D.flat().every(v => v < 1e8)) break;
      }
      let tour = 1e9;
      for (const q of perms([...Array(n).keys()])) {
        let s = 0;
        for (let i = 1; i < n; i++) s += D[q[i - 1]][q[i]];
        if (s < tour) {
          tour = s;
          P.sol = q;
        }
      }
      P.tour = tour;
      P.pit([...pits].map(c => c.split(',').map(Number)));
      const O = (P.O = pl.map(q => P.at('flat', ...q, { v: 'pad', on: 0, li: 26 })));
      const gl = P.at('solid', 6, 3, { v: 'sand', T: 9, run: 0, li: 50 });
      let t = 0;
      let run = false;
      let tries = 0;
      P.upd = (dt, ps) => {
        for (const o of O) {
          if (!o.s.on && ps.some(p => G.dist(p.x, p.y, o.x, o.y) < 11)) {
            if (!run) {
              run = true;
              const sp = Math.min(...ps.map(p => p.stats.speed || 78));
              t = P.T = G.r2(
                (tour / sp) * [1.5, 1.4, 1.32, 1.25][lv - 1] * (ps.length > 1 ? 0.75 : 1) + 0.7 + tries * 0.25,
              );
              set(gl, { T: t, run: 1, p: (gl.s.p || 0) + 1 });
            }
            set(o, { on: 1, li: 44 });
            G.castSfx('plate', o.x, o.y);
            good(o, BR[3]);
          }
        }
        if (!run) return;
        if (O.every(o => o.s.on)) return solve(P);
        if ((t -= dt) <= 0) {
          run = false;
          tries = Math.min(8, tries + 1);
          set(gl, { run: 0 });
          for (const o of O) set(o, { on: 0, li: 26 });
          G.castSfx('wrong', gl.x, gl.y);
          if (tries % 3 === 0) ambush(P, 1);
        }
      };
    },
  );

  // ====================================================================== 21 the shepherd's orb (shoot to roll it)
  const ORB_R = 7;
  def('orb', {
    r: 9,
    blockShot: true,
    sink: true,
    light: 40,
    onShot: (o, pid, P) => P.hits.push({ o, pid }),
    draw: (c, o, y) => {
      const x = Math.round(o.dx);
      G.draw(c, 'z_orb', (o.roll || 0) / 5, x, Math.round(o.dy) + y);
    },
    tick(o, dt) {
      // integrated identically everywhere, re-synced by every hit
      const s = o.s;
      if (s.done || o.vx == null) return;
      const v = Math.hypot(o.vx, o.vy);
      if (v < 3) {
        o.vx = o.vy = 0;
      } else {
        const k = Math.exp(-2.1 * dt);
        const wall = (x, y) =>
          x < s.x0 + ORB_R || x > s.x1 - ORB_R || y < s.y0 + ORB_R || y > s.y1 - ORB_R || G.tileAt(x, y) === T.LOW;
        o.vx *= k;
        o.vy *= k;
        let nx = o.x + o.vx * dt;
        let ny = o.y + o.vy * dt;
        if (wall(nx, o.y)) {
          o.vx *= -0.7;
          nx = o.x;
        }
        if (wall(nx, ny)) {
          o.vy *= -0.7;
          ny = o.y;
        }
        o.x = nx;
        o.y = ny;
        o.roll = (o.roll || 0) + v * dt;
      }
      o.dx = o.x;
      o.dy = o.y;
    },
  });
  G.objTypes.z_orb.onState = (o, q) => {
    if (q.v) {
      o.vx = q.v[0];
      o.vy = q.v[1];
    }
  };
  V.sock = (c, o, x, y) => {
    G.glow(c, x, y, 24, BR[3], 0.3);
    G.draw(c, 'z_socket', o.s.on ? 1 : 0, x, y);
  };
  puzzle(
    'orb',
    "The Shepherd's Orb",
    'Strike the orb to roll it away from you. Sink it in the brass socket',
    12,
    7,
    1,
    (P, R, lv) => {
      const W = 12;
      const H = 7;
      const m = lv > 2 ? 2 : 1;
      P.area(W, H, 'grid');
      let pits, low, s, g;
      for (;;) {
        const L = R.chance(0.5);
        const sx = L ? 1 : W - 2;
        s = [
          [sx, 2],
          [sx, 4],
        ].slice(0, m);
        if (m < 2) s = [[sx, 3]];
        g = R.shuffle([
          [W - 1 - sx, 1],
          [W - 1 - sx, 5],
          [W - 1 - sx, 3],
        ]).slice(0, m);
        const no = new Set();
        for (const q of [...s, ...g]) {
          for (let y = -1; y < 2; y++) {
            for (let x = -1; x < 2; x++) no.add(key(q[0] + x, q[1] + y));
          }
        }
        const c = scatter(P, R, 3 + lv, 1, no);
        const np = Math.min(4, lv + 1);
        pits = c.slice(0, np);
        low = c.slice(np);
        const rg = flood(W, H, new Set(c.map(q => key(...q))));
        const go = new Set([key(...s[0])]);
        const q = [s[0]];
        for (let h = 0; h < q.length; h++) {
          for (const [a, b] of D4) {
            const i = q[h][0] + a;
            const j = q[h][1] + b;
            const k = key(i, j);
            if (P.inA(i, j) && rg.has(k) && !go.has(k)) {
              go.add(k);
              q.push([i, j]);
            }
          }
        }
        if ([...s, ...g].every(q => go.has(key(...q)))) break;
      }
      P.bad = new Set([...pits, ...low].map(q => key(...q)));
      P.goals = g;
      P.pit(pits);
      P.pit(low, T.LOW);
      const S = g.map(q => P.at('flat', ...q, { v: 'sock', on: 0, li: 40 }));
      const O = (P.O = s.map(q => {
        const o = P.at('orb', ...q, { x0: P.ax * 16, y0: P.ay * 16, x1: (P.ax + W) * 16, y1: (P.ay + H) * 16 });
        o.home = q;
        o.vx = o.vy = 0;
        return o;
      }));
      P.hold = 0.1;
      P.S = S;
      const home = o => set(o, { x: P.X(o.home[0]), y: P.Y(o.home[1]), v: [0, 0] });
      P.onHit = (o, p) => {
        if (o.sunk) return;
        const a = G.ang(p.x, p.y - 3, o.x, o.y);
        const sp = 68;
        let vx = o.vx + Math.cos(a) * sp;
        let vy = o.vy + Math.sin(a) * sp;
        const v = Math.hypot(vx, vy);
        if (v > 150) {
          vx *= 150 / v;
          vy *= 150 / v;
        }
        G.setObj(o, { x: G.r2(o.x), y: G.r2(o.y), v: [G.r2(vx), G.r2(vy)] });
        G.castSfx('clink', o.x, o.y);
      };
      P.upd = () => {
        for (const o of O) {
          if (o.sunk) continue;
          if (G.tileAt(o.x, o.y) === T.PIT) {
            G.castFx('smoke', o.x, o.y, { n: 6 });
            G.castSfx('fall', o.x, o.y);
            home(o);
            if (++P.fails % 3 === 0) ambush(P, 1);
            continue;
          }
          const k = S.findIndex((q, i) => !q.s.on && G.dist(q.x, q.y, o.x, o.y) < 10);
          if (k >= 0) {
            o.sunk = true;
            set(o, { x: S[k].x, y: S[k].y, v: [0, 0] });
            set(S[k], { on: 1 });
            good(S[k], BR[3]);
            G.castSfx('plate', o.x, o.y);
            if (O.every(q => q.sunk)) return solve(P);
          }
        }
      };
      P.reset = () => {
        for (const o of O) {
          if (!o.sunk) home(o);
        }
      };
    },
  );
}

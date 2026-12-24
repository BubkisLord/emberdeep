// rooms.js — room controllers, waves, elites, rewards, shop, shrines, pickups, exit portal. Host drives everything through casts.
'use strict';
{
  const T = G.T;
  const R = G.R;
  const N = () => G.run.floorN + G.run.loop * G.FLOORS;
  const NP = () => Math.max(1, G.players.length);

  // ============================================================ ART
  const P = (n, w, h, fr, fn, o) => G.paint('d_' + n, w, h, fr, fn, o);
  G.paint(
    'door_shut',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#1a1118');
      for (let x = 0; x < 16; x += 4) {
        px(x, 0, 3, 16, '#7a4d30');
        px(x, 0, 1, 16, '#a06a3e');
        px(x + 2, 0, 1, 16, '#553322');
      }
      px(0, 2, 16, 3, '#59606e');
      px(0, 2, 16, 1, '#8b95a6');
      px(0, 11, 16, 3, '#59606e');
      px(0, 11, 16, 1, '#8b95a6');
      for (const x of [2, 7, 12]) {
        px(x, 3, 2, 1, '#d5dde8');
        px(x, 12, 2, 1, '#d5dde8');
      }
      px(6, 7, 4, 3, '#c9963a');
      px(7, 8, 2, 1, '#3a2010');
    },
    { outline: false, ox: 0, oy: 0 },
  );
  // coins, hearts, keys
  P(
    'coin',
    7,
    7,
    4,
    (px, f) => {
      const w = [3.4, 2.4, 1, 2.4][f];
      px.ell(3.5, 3, w, 3.4, '#b8701c');
      px.ell(3.5, 3, w - 0.5, 2.6, '#ffc83a');
      if (f !== 2) {
        px(f === 3 ? 3 : 2, 1, 1, 3, '#fff2b0');
      } else {
        px(3, 1, 1, 4, '#fff2b0');
      }
    },
    { fps: 8 },
  );
  P(
    'coin5',
    9,
    9,
    4,
    (px, f) => {
      const w = [4.4, 3.2, 1, 3.2][f];
      px.ell(4.5, 4, w, 4.4, '#a8462a');
      px.ell(4.5, 4, w - 0.6, 3.4, '#ff9a3a');
      if (f === 0) {
        px(3, 2, 3, 1, '#ffe0a0');
        px(3, 2, 1, 4, '#ffe0a0');
        px(4, 4, 2, 2, '#c96420');
      } else {
        px(f === 2 ? 4 : 3, 2, 1, 4, '#ffe0a0');
      }
    },
    { fps: 8 },
  );
  G.sprite('d_heart', {
    pal: { a: '#ff5a6e', b: '#c22a4e', c: '#ffd0d4', d: '#86183e' },
    frames: ['.aa.bb.\nacaaabb\naaaaabb\naaaabbb\n.aabbd.\n..abd..\n...d...'],
    fps: 2,
  });
  G.sprite('d_key', {
    pal: { a: '#ffe07a', b: '#c98a2a', c: '#fff6cc' },
    frames: ['.aab....\nac.ab...\na..abbbb\nbb.b.b.b\n.bbb.a.b'],
  });
  G.sprite('d_ward', {
    pal: { a: '#7ad0ff', b: '#3a7ac8', c: '#e4f8ff', d: '#24508e' },
    frames: ['aaaabbb\nacaabbd\nacaabbd\naaaabbd\n.aabbd.\n..abd..'],
  });
  // chests: frame 0 closed, 1 opening, 2 open
  const chest = (n, w0, w1, w2, m0, m1, extra) =>
    P(
      n,
      18,
      16,
      3,
      (px, f) => {
        px(1, 7, 16, 8, w1);
        px(1, 7, 16, 1, w2);
        px(1, 13, 16, 2, w2);
        px(2, 9, 14, 1, w0);
        for (const x of [1, 15]) {
          px(x, 7, 2, 8, m1);
          px(x, 7, 1, 8, m0);
        }
        if (!f) {
          px(1, 2, 16, 5, w1);
          px(2, 1, 14, 1, w0);
          px(2, 2, 14, 2, w0);
          px(1, 6, 16, 1, m1);
          px(1, 2, 2, 5, m0);
          px(15, 2, 2, 5, m1);
          px(7, 5, 4, 5, m0);
          px(8, 6, 2, 3, '#2a1610');
          px(7, 5, 4, 1, '#fff2c8');
        } else {
          px(2, 6, 14, 3, '#180c10');
          const h = f === 1 ? 3 : 1;
          px(1, h - 1, 16, f === 1 ? 4 : 5, w2);
          px(2, h, 14, 2, w1);
          px(1, h - 1, 2, 5, m1);
          px(15, h - 1, 2, 5, m1);
          px(3, 6, 12, 1, '#ffd86a');
          if (f === 2) {
            px(5, 6, 8, 2, '#ffbe3a');
            px(6, 5, 2, 1, '#fff0b0');
            px(10, 5, 1, 1, '#fff0b0');
          }
        }
        if (extra) extra(px, f);
      },
      { oy: 12 },
    );
  chest('chest0', '#b57a45', '#8a5630', '#5c3622', '#b9c0cc', '#6d7482');
  chest('chest1', '#e8605a', '#b23348', '#74203c', '#ffd866', '#c78a2c');
  chest('chest2', '#7d8ba4', '#56617a', '#363e54', '#d6a04a', '#8a5a2a', (px, f) => {
    if (!f) {
      px(6, 4, 6, 7, '#d6a04a');
      px(6, 4, 6, 1, '#ffe49a');
      px(8, 6, 2, 2, '#1a1118');
      px(8, 7, 1, 3, '#1a1118');
    }
  });
  // the mimic awake: hop frames then bite
  P(
    'mimic',
    20,
    20,
    4,
    (px, f) => {
      const o = [0, 2, 5, 7][f];
      const y = [2, 1, 0, 0][f];
      px(2, 11 - (f === 1 ? 1 : 0), 16, 7, '#8a5630');
      px(2, 16, 16, 2, '#5c3622');
      px(2, 11, 2, 7, '#b9c0cc');
      px(16, 11, 2, 7, '#6d7482');
      px(3, 10 - o + y + 1, 14, o + 1, '#4a0f26');
      if (o > 2) {
        px(8, 9, 4, 6, '#ff6a8a');
        px(9, 13, 3, 4, '#ff6a8a');
        px(9, 9, 1, 5, '#ffb0c0');
      }
      px(2, 5 - o + y + 1, 16, 5, '#8a5630');
      px(3, 4 - o + y + 1, 14, 2, '#b57a45');
      px(2, 5 - o + y + 1, 2, 5, '#b9c0cc');
      px(16, 5 - o + y + 1, 2, 5, '#6d7482');
      for (let x = 4; x < 16; x += 3) {
        px(x, 10 - o + y + 1, 2, 2, '#fff4dc');
        px(x + 1, 10, 1, 2, '#fff4dc');
      }
      px(5, 6 - o + y + 1, 3, 2, '#ffe04a');
      px(12, 6 - o + y + 1, 3, 2, '#ffe04a');
      px(6, 6 - o + y + 1, 1, 2, '#200');
      px(13, 6 - o + y + 1, 1, 2, '#200');
    },
    { oy: 14 },
  );
  // pedestal, shop stand
  P(
    'ped',
    16,
    13,
    1,
    px => {
      px(1, 0, 14, 3, '#a7a2b8');
      px(1, 0, 14, 1, '#d6d2e2');
      px(1, 3, 14, 1, '#5a546c');
      px(3, 4, 10, 6, '#7c768e');
      px(3, 4, 2, 6, '#9c96b0');
      px(11, 4, 2, 6, '#55506a');
      px(1, 10, 14, 3, '#6a647c');
      px(1, 10, 14, 1, '#8e88a2');
    },
    { oy: 8 },
  );
  P(
    'stand',
    18,
    13,
    1,
    px => {
      px(1, 1, 16, 6, '#b03a4a');
      px(1, 1, 16, 1, '#e0646a');
      px(1, 6, 16, 1, '#f0c060');
      for (let x = 2; x < 17; x += 3) px(x, 7, 1, 1, '#f0c060');
      px(2, 8, 14, 4, '#6e452c');
      px(2, 8, 14, 1, '#8f5d3a');
      px(2, 11, 14, 1, '#4a2c20');
    },
    { oy: 8 },
  );
  P(
    'tag',
    25,
    9,
    1,
    px => {
      px(0, 0, 25, 9, '#241a22');
      px(0, 0, 25, 1, '#5a4450');
    },
    { outline: false },
  );
  // breakables
  P(
    'pot',
    12,
    13,
    4,
    (px, f) => {
      if (f === 2) {
        px(0, 2, 12, 10, '#94633a');
        px(0, 2, 12, 1, '#c08a52');
        px(1, 3, 10, 8, '#7a4c2c');
        px(1, 6, 10, 2, '#a8733f');
        px.line(1, 3, 10, 10, '#a8733f', 1);
        px(0, 2, 2, 10, '#a8733f');
        px(10, 2, 2, 10, '#5c3622');
        px(0, 11, 12, 1, '#4e2d1e');
        return;
      }
      const C = [
        ['#c9683f', '#ea9a62', '#8c3f34'],
        ['#4d7f95', '#7fb8c4', '#305270'],
        0,
        ['#8a6fa8', '#b9a0d0', '#5a4480'],
      ][f];
      px.ell(6, 7, 5.2, 5.4, C[0]);
      px.ell(8, 8, 3.4, 4, C[2]);
      px.ell(5, 7, 3.6, 4.5, C[0]);
      px(3, 4, 2, 4, C[1]);
      px(3, 0, 6, 2, C[1]);
      px(4, 2, 4, 1, C[2]);
      px(2, 7, 8, 1, f === 3 ? '#e9d27a' : C[1]);
      if (f === 3) px(5, 5, 2, 1, '#e9d27a');
    },
    { oy: 9 },
  );
  P(
    'lever',
    12,
    13,
    2,
    (px, f) => {
      px(1, 9, 10, 4, '#5c5870');
      px(1, 9, 10, 1, '#8a86a0');
      px(4, 9, 4, 2, '#1a1622');
      if (f) {
        px.line(6, 9, 10, 4, '#a8733f', 2);
        px.disc(10, 3, 2, '#5ad08a');
      } else {
        px.line(6, 9, 2, 4, '#a8733f', 2);
        px.disc(2, 3, 2, '#e85a4a');
        px(1, 2, 1, 1, '#ffd0c0');
      }
    },
    { oy: 9 },
  );
  // campfire, whetstone, brazier
  const flame = (px, x, y, f, s = 1, c = ['#e8482a', '#ff9a34', '#fff0a0']) => {
    const w = [0, 1, 0, -1][f % 4];
    const h = [0, 1, 2, 1][f % 4];
    px.ell(x, y - 3 * s, 4 * s, 4.5 * s, c[0]);
    px(x - 1 + w, y - (9 + h) * s, 2, 5 * s, c[0]);
    px(x - 3 * s - w, y - (6 + h / 2) * s, 1, 3, c[0]);
    px.ell(x, y - 2.4 * s, 2.6 * s, 3.2 * s, c[1]);
    px(x + w, y - (6 + h / 2) * s, 1, 3 * s, c[1]);
    px.ell(x, y - 1.4 * s, 1.5 * s, 2 * s, c[2]);
  };
  P(
    'fire',
    24,
    24,
    4,
    (px, f) => {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        px.disc(12 + Math.cos(a) * 9, 18 + Math.sin(a) * 3.6, 2, i > 4 ? '#8d88a0' : '#5f5a72');
      }
      px.line(5, 20, 17, 16, '#6b4029', 3);
      px.line(7, 16, 19, 20, '#8a5636', 3);
      flame(px, 12, 18, f, 1.35);
    },
    { oy: 18, fps: 8 },
  );
  P(
    'whet',
    20,
    16,
    1,
    px => {
      px.disc(10, 7, 6, '#6f7690');
      px.disc(9, 6, 4.6, '#9aa3ba');
      px.disc(10, 7, 1.6, '#4a3020');
      px(2, 10, 16, 2, '#8a5636');
      px(3, 12, 2, 4, '#6b4029');
      px(15, 12, 2, 4, '#6b4029');
      px(2, 10, 16, 1, '#b57a45');
      px.line(14, 2, 19, 7, '#dfe8f4', 1);
    },
    { oy: 12 },
  );
  P(
    'braz',
    16,
    24,
    5,
    (px, f) => {
      px(3, 12, 10, 4, '#6d6478');
      px(3, 12, 10, 1, '#a39ab0');
      px(4, 16, 8, 1, '#463f52');
      px(7, 16, 2, 5, '#565064');
      px(4, 21, 8, 2, '#6d6478');
      if (f < 4) {
        flame(px, 8, 13, f, 1.15);
      } else {
        px(5, 11, 6, 1, '#2a2430');
      }
    },
    { oy: 19, fps: 8 },
  );
  // shrines: shared body, coloured heart; glyph drawn per kind
  P(
    'shrine',
    24,
    30,
    2,
    (px, f) => {
      px(2, 25, 20, 5, '#4e4860');
      px(2, 25, 20, 1, '#847e98');
      px(5, 21, 14, 4, '#676080');
      px(5, 21, 14, 1, '#9a94b0');
      px(6, 5, 12, 16, '#57506c');
      px(6, 5, 2, 16, '#857e9c');
      px(16, 5, 2, 16, '#3a3450');
      px(4, 2, 16, 4, '#6f6888');
      px(4, 2, 16, 1, '#aaa4c0');
      px(8, 0, 8, 2, '#6f6888');
      px(8, 8, 8, 10, f ? '#1c1826' : '#120e1a');
      px(8, 8, 8, 1, '#2e283c');
    },
    { oy: 25 },
  );
  P(
    'spring',
    28,
    20,
    4,
    (px, f) => {
      px.ell(14, 11, 13.2, 8, '#5c5674');
      px.ell(14, 10, 13, 7.4, '#8d87a4');
      px.ell(14, 10, 10.6, 5.4, '#a62a5a');
      px.ell(14, 11, 9.6, 4.4, '#ee4a78');
      px(8 + f, 9, 5, 1, '#ffb4c6');
      px(15 - f, 12, 4, 1, '#ffb4c6');
      px(18, 9 + (f % 2), 2, 1, '#ffd8e0');
    },
    { oy: 13, fps: 5 },
  );
  // shopkeeper Mossop, a hooded toad with a lantern and too much luggage
  P(
    'keeper',
    30,
    30,
    4,
    (px, f) => {
      const b = f === 1 || f === 2 ? 1 : 0;
      const bl = f === 3;
      px.ell(20, 15 + b, 8, 10, '#6a4630');
      px(14, 7 + b, 13, 3, '#8f6240');
      px(15, 13 + b, 12, 1, '#4c3022');
      px(22, 3 + b, 3, 6, '#c9b48a');
      px(18, 2 + b, 4, 7, '#a8553a');
      px(18, 2 + b, 4, 1, '#d88a5a');
      px.ell(12, 20 + b * 0.5, 9, 8.4, '#3f6a42');
      px.ell(11, 21, 7, 6.6, '#5b9150');
      px.ell(11, 23, 5, 4.4, '#d9d79a');
      px(3, 26, 6, 3, '#3f6a42');
      px(13, 26, 6, 3, '#3f6a42');
      px.ell(11, 11 + b, 8.4, 6.4, '#355a3c');
      px.ell(11, 11 + b, 7.6, 5.4, '#69a558');
      px.ell(6, 6 + b, 2.8, 2.8, '#69a558');
      px.ell(15, 6 + b, 2.8, 2.8, '#69a558');
      if (bl) {
        px(4, 6 + b, 4, 1, '#25402c');
        px(13, 6 + b, 4, 1, '#25402c');
      } else {
        px.ell(6, 6 + b, 1.9, 1.9, '#ffd95a');
        px.ell(15, 6 + b, 1.9, 1.9, '#ffd95a');
        px(5, 5 + b, 2, 3, '#201820');
        px(14, 5 + b, 2, 3, '#201820');
      }
      px(5, 13 + b, 12, 1, '#2c4a30');
      px(4, 12 + b, 1, 1, '#2c4a30');
      px(17, 12 + b, 1, 1, '#2c4a30');
      px(9, 9 + b, 1, 1, '#355a3c');
      px(12, 9 + b, 1, 1, '#355a3c');
      px(4, 15 + b, 14, 3, '#b23c4c');
      px(4, 15 + b, 14, 1, '#e0646a');
      px(15, 17 + b, 3, 5, '#b23c4c');
      px(0, 15, 1, 5, '#8a5636');
      px(0, 15, 4, 1, '#8a5636');
      px(0, 20, 5, 6, '#5a4a30');
      px(1, 21, 3, 4, f % 2 ? '#ffd86a' : '#ffeaa0');
    },
    { oy: 25 },
  );
  P(
    'counter',
    72,
    14,
    1,
    px => {
      px(0, 0, 72, 5, '#9a6540');
      px(0, 0, 72, 1, '#c88e5c');
      px(0, 5, 72, 9, '#6e452c');
      for (let x = 0; x < 72; x += 9) px(x, 5, 1, 9, '#4a2c20');
      px(0, 13, 72, 1, '#3a2018');
      px(6, 5, 60, 3, '#b03a4a');
      for (let x = 6; x < 66; x += 4) px(x, 8, 2, 2, '#b03a4a');
      px(6, 5, 60, 1, '#e0646a');
    },
    { oy: 8 },
  );
  P(
    'rug',
    176,
    64,
    1,
    px => {
      px(0, 0, 176, 64, '#5a2438');
      px(2, 2, 172, 60, '#c08a44');
      px(4, 4, 168, 56, '#6e2c44');
      for (let x = 12; x < 168; x += 16) {
        px.disc(x, 10, 2, '#a84a58');
        px.disc(x, 53, 2, '#a84a58');
      }
      px(10, 18, 156, 1, '#8a3a50');
      px(10, 45, 156, 1, '#8a3a50');
    },
    { outline: false },
  );
  P('die', 13, 13, 1, px => {
    px(0, 1, 12, 11, '#c8bca0');
    px(0, 1, 12, 2, '#fff6dc');
    px(10, 3, 2, 9, '#8f8468');
    for (const [x, y] of [
      [2, 4],
      [7, 4],
      [2, 9],
      [7, 9],
      [5, 6],
    ])
      px(x, y, 2, 2, '#b23348');
  });
  // hourglass, light wisp
  P(
    'hour',
    16,
    22,
    4,
    (px, f) => {
      px(1, 0, 14, 3, '#c78a2c');
      px(1, 0, 14, 1, '#ffd866');
      px(1, 19, 14, 3, '#c78a2c');
      px(1, 19, 14, 1, '#ffd866');
      px(2, 3, 1, 16, '#8a5a2a');
      px(13, 3, 1, 16, '#8a5a2a');
      px.ell(8, 6, 4.5, 4, '#bfe6f0');
      px.ell(8, 15, 4.5, 4, '#bfe6f0');
      px(7, 10, 2, 2, '#bfe6f0');
      px.ell(8, 7, 3.4, 2.4, '#ffb84a');
      px(7, 10, 2, 5, '#ffb84a');
      px(5 - (f % 2), 16, 6 + 2 * (f % 2), 2, '#ffb84a');
    },
    { oy: 17 },
  );
  P(
    'wisp',
    13,
    13,
    2,
    (px, f) => {
      px.disc(6.5, 6, 5.4 + f * 0.5, '#ff9a34');
      px.disc(6.5, 6, 3.8, '#ffe28a');
      px.disc(6.5, 6, 1.8, '#fff');
    },
    { outline: false, fps: 6 },
  );
  // portal: spiral ring, 6 frames, cool and warm versions
  for (const [n, C] of [
    ['portal', ['#1b1440', '#3c2f9a', '#6a5cf0', '#9fd8ff', '#ffffff']],
    ['portalw', ['#40140a', '#a83a1a', '#f0802a', '#ffd86a', '#ffffff']],
  ]) {
    P(
      n,
      40,
      40,
      6,
      (px, f) => {
        px.ell(20, 20, 19, 17, '#3a3450');
        px.ell(20, 19, 18, 16, '#7a739a');
        px.ell(20, 20, 15.5, 13.5, C[0]);
        for (let a = 0; a < 3; a++) {
          for (let i = 0; i < 26; i++) {
            const k = i / 26;
            const r = 15 * (1 - k);
            const t = a * 2.094 + k * 4 + (f * 2.094) / 6;
            const x = 20 + Math.cos(t) * r;
            const y = 20 + Math.sin(t) * r * 0.87;
            px.disc(x, y, 2.6 * (1 - k * 0.6), C[Math.min(4, 1 + ((k * 4) | 0))]);
          }
        }
        px.disc(20, 20, 3, C[4]);
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + 0.39;
          px(19 + Math.cos(a) * 17.4, 18.5 + Math.sin(a) * 15.4, 3, 3, (i + f) % 4 ? '#b8b0d8' : C[3]);
        }
      },
      { fps: 10 },
    );
  }
  // affix badges 7x7
  const AF = (id, col, rows) => G.sprite('d_af_' + id, { pal: { a: col, b: '#fff' }, frames: [rows] });
  AF('splitting', '#8de05a', 'a.....a\naa...aa\n.a...a.\n..a.a..\n...a...\n...a...');
  AF('shielded', '#6ac8ff', 'aaaaaaa\nabbbaaa\nabbaaaa\naaaaaaa\n.aaaaa.\n...a...');
  AF('vampiric', '#ff4a6a', 'a.....a\naa.a.aa\naaaaaaa\n.b...b.\n.b...b.');
  AF('frenzied', '#ff8a2a', '....aa.\n..aaa..\n.aaaaa.\n...aa..\n..aa...\n..a....');
  AF('volatile', '#ffd23a', '....b..\n...a...\n.aaaaa.\naabaaaa\naaaaaaa\n.aaaaa.');
  AF('frost', '#a0f0ff', '...a...\n.a.a.a.\n..aba..\naabbbaa\n..aba..\n.a.a.a.\n...a...');
  AF('warping', '#c07aff', '.aaaa..\na....a.\na.aa.a.\na.a..a.\na..aa..\n.a.....');
  AF('gilded', '#ffc83a', 'a..a..a\nabaabaa\naaaaaaa\naaaaaaa');
  AF('mirrored', '#d8e4f8', '..aaa..\n.abbaa.\n.abaaa.\n.aaaaa.\n..aaa..\n...a...\n...a...');
  AF('summoner', '#6af0b0', '.aaaaa.\naabbbaa\naababaa\naabbbaa\n.ababa.');
  AF('storm', '#ffef5a', '...aaa.\n..aaa..\n.aaaaa.\n...aa..\n..aa...\n.aa....');
  AF('toxic', '#a8d83a', '...a...\n..aaa..\n.abaaa.\n.abaaa.\n..aaa..');

  // ============================================================ HELPERS
  const say = (txt, col = '#ffe9a8') => G.cast('d_say', txt, col);
  G.rpc.d_say = (txt, col) => {
    if (G.ui && G.ui.toast) {
      G.ui.toast(txt);
    } else {
      for (const p of G.locals()) G.float(p.x, p.y - 30, txt, col);
    }
  };
  G.rpc.d_state = (rid, st, ev) => {
    const r = G.floor && G.floor.rooms[rid];
    if (!r) return;
    r.state = st;
    if (ev) G.emit(ev, r);
  };
  const setState = (r, st, ev) => G.cast('d_state', r.id, st, ev || 0);
  G.rpc.d_tp = (pid, x, y, safe) => {
    const p = G.player(pid);
    if (!p) return;
    if (p.local) {
      p.x = p.safeX = x;
      p.y = p.safeY = y;
      p.dashT = 0;
      p.kbx = p.kby = 0;
      p.iframes = Math.max(p.iframes, safe || 0.8);
    }
  };
  G.rpc.d_pay = (pid, n) => {
    const p = G.player(pid);
    if (p && p.local) {
      p.hp = Math.max(1, p.hp - n);
      p.flash = 0.2;
      G.fx('hurt', p.x, p.y);
      G.sfx('hurt', p.x, p.y);
    }
  };
  G.rpc.d_unrelic = (pid, id) => {
    const p = G.player(pid);
    if (!p) return;
    const i = p.relics.indexOf(id);
    if (i >= 0) {
      p.relics.splice(i, 1);
      G.recalc(p);
    }
  };
  G.rpc.d_reveal = () => {
    for (const r of G.floor.rooms) G.revealRoom(r);
  };
  G.fxTypes.d_poof = (x, y, o) => {
    G.burst(x, y, 12, [o.color || '#c9a0ff', '#fff'], 60, 0.5);
    G.part({ x, y, shape: 'ring', r0: 2, r1: 18, life: 0.3, col: o.color || '#c9a0ff', size: 2 });
  };
  G.fxTypes.d_shards = (x, y, o) =>
    G.burst(
      x,
      y,
      12,
      [
        ['#c9683f', '#ea9a62', '#8c3f34'],
        ['#4d7f95', '#7fb8c4', '#305270'],
        ['#94633a', '#c08a52', '#5c3622'],
        ['#8a6fa8', '#b9a0d0', '#5a4480'],
      ][o.v || 0],
      75,
      0.55,
      { grav: 150, size: 2 },
    );
  G.fxTypes.d_ray = (x, y, o) => {
    for (let i = 0; i < 20; i++) {
      G.part({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 8,
        vy: -40 - Math.random() * 50,
        life: 0.9,
        col: Math.random() < 0.5 ? '#fff' : o.color || '#ffd86a',
        size: 1 + (Math.random() < 0.3),
      });
    }
    G.part({ x, y, shape: 'ring', r0: 4, r1: 34, life: 0.45, col: o.color || '#ffd86a', size: 2 });
  };
  G.fxTypes.d_drain = (x, y, o) => {
    for (let i = 0; i < 10; i++) {
      const k = i / 10;
      G.part({
        x: G.lerp(x, o.x, k),
        y: G.lerp(y, o.y, k),
        vx: (o.x - x) * 0.6,
        vy: (o.y - y) * 0.6,
        life: 0.35,
        col: '#ff4a6a',
        size: 2,
      });
    }
  };

  const stand = (x, y) => {
    const t = G.tileAt(x, y);
    return t === T.FLOOR || t === T.SPEC || t === T.DOOR;
  };
  /** nearest safe floor to a point (loot never lands in a pit) */
  function ground(x, y) {
    if (stand(x, y)) return { x, y };
    for (let r = 8; r < 200; r += 8) {
      for (let a = 0; a < 12; a++) {
        const X = x + Math.cos(a * 0.5236) * r;
        const Y = y + Math.sin(a * 0.5236) * r;
        if (stand(X, Y)) {
          const q = { x: Math.floor(X / 16) * 16 + 8, y: Math.floor(Y / 16) * 16 + 8 };
          return q;
        }
      }
    }
    return { x, y };
  }
  /** would a solid thing here wall something off? Floods the room with a player-sized body (4px grid), once as it is and once with the thing in place: every door and nearly all the floor must stay connected */
  function sealer(r) {
    const x0 = (r.x - 1) * 16;
    const y0 = (r.y - 1) * 16;
    const W = (r.w + 2) * 4;
    const H = (r.h + 2) * 4;
    const B = 5;
    const free = new Uint8Array(W * H);
    const ok = (x, y) => {
      const t = G.tileAt(x, y);
      return G.walkable(t) || t === T.SHUT;
    };
    const px = i => x0 + (i % W) * 4 + 2;
    const py = i => y0 + ((i / W) | 0) * 4 + 2;
    for (let i = 0; i < W * H; i++) {
      const x = px(i);
      const y = py(i);
      if (ok(x - B, y - B) && ok(x + B, y - B) && ok(x - B, y + B) && ok(x + B, y + B)) free[i] = 1;
    }
    for (const o of G.objs) {
      const d = G.objTypes[o.type];
      if (!d || !d.solid || (typeof d.solid === 'function' && !d.solid(o))) continue;
      const q = (d.r || 8) + B;
      for (let y = Math.max(0, Math.floor((o.y - q - y0) / 4)); y < H && y0 + y * 4 < o.y + q; y++) {
        for (let x = Math.max(0, Math.floor((o.x - q - x0) / 4)); x < W && x0 + x * 4 < o.x + q; x++) {
          if (Math.abs(px(x) - o.x) < q && Math.abs(y0 + y * 4 + 2 - o.y) < q) free[y * W + x] = 0;
        }
      }
    }
    const size = (from, X, Y, q) => {
      const D = new Uint8Array(W * H);
      const Q = [from];
      const cut = i => Math.abs(px(i) - X) < q && Math.abs(py(i) - Y) < q;
      D[from] = 1;
      for (let i = 0; i < Q.length; i++) {
        const k = Q[i];
        const c = k % W;
        for (const n of [c < W - 1 ? k + 1 : -1, c ? k - 1 : -1, k + W, k - W]) {
          if (n >= 0 && n < W * H && free[n] && !D[n] && !cut(n)) {
            D[n] = 1;
            Q.push(n);
          }
        }
      }
      last = D;
      return Q.length;
    };
    let last;
    let main = null;
    let start = -1;
    let all = 0;
    const base = () => {
      const seen = [];
      for (let i = 0; i < W * H; i += 7) {
        if (free[i] && !seen.some(D => D[i])) {
          const n = size(i, -1e6, 0, 0);
          seen.push(last);
          if (n > all) {
            all = n;
            start = i;
            main = last;
          }
          if (n > W * H * 0.3) break;
        }
      }
    };
    return (X, Y, R) => {
      const q = R + B;
      const cx = Math.floor((X - x0) / 4);
      const cy = Math.floor((Y - y0) / 4);
      const m = Math.ceil(q / 4) + 1;
      let open = true;
      for (let j = -m; j <= m && open; j++) {
        for (let i = -m; i <= m; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) === m && !(cx + i >= 0 && cx + i < W && free[(cy + j) * W + cx + i])) {
            open = false;
            break;
          }
        }
      }
      if (open) return false;
      if (!main) base();
      if (!main || !main[cy * W + cx]) return true; // a clear ring all round can seal nothing
      let own = 0;
      let s = -1;
      const cut = i => Math.abs(px(i) - X) < q && Math.abs(py(i) - Y) < q;
      for (let i = 0; i < W * H; i++) {
        if (main[i]) {
          if (cut(i)) {
            own++;
          } else if (s < 0) s = i;
        }
      }
      if (s < 0) return true;
      const n = size(s, X, Y, q);
      return Math.min(n, all - own - n) > 40;
    };
  }
  /** free place for a solid object inside a room near x,y, off doors and off players, never plugging a way through */
  function place(r, x, y, rad = 9) {
    let seals = null;
    for (let d = 0; d < 260; d += 8) {
      for (let a = 0; a < 16; a++) {
        const X = x + Math.cos(a * 0.3927) * d;
        const Y = y + Math.sin(a * 0.3927) * d;
        if (!G.inRoom(r, X, Y, 14) || G.blocked(X, Y, rad, false) || G.tileAt(X, Y) !== T.FLOOR) continue;
        if (
          r.doors.some(q => G.dist(q.x * 16 + 8, q.y * 16 + 8, X, Y) < 36) ||
          G.players.some(p => !p.dead && G.dist(p.x, p.y, X, Y) < 17) ||
          G.objs.some(o => o.room === r && G.dist(o.x, o.y, X, Y) < 20)
        ) {
          continue;
        }
        if ((seals = seals || sealer(r))(X, Y, rad)) continue;
        return { x: X, y: Y };
      }
    }
    return ground(x, y);
  }
  /** random spawn point: safe floor, away from players */
  function spot(r, minD = 70, rad = 8) {
    let s;
    for (let i = 0; i < 24; i++) {
      s = G.freeSpot(r, minD, rad);
      if (stand(s.x, s.y)) return s;
    }
    return ground(s.x, s.y);
  }
  const alive = r =>
    G.enemyList.filter(e => !e.dead && !(G.enemies[e.type] || {}).noCount && (e.room === r || G.inRoom(r, e.x, e.y)));
  const has = (s, p) => s.indexOf(',' + p.id + ',') >= 0;
  const everyone = s => G.players.every(p => p.dead || has(s, p));

  // ---------- doors & party
  function lock(r) {
    for (const d of r.doors) {
      for (const [x, y] of G.doorTiles(d)) {
        const t = G.tile(x, y);
        if (t === T.DOOR || (d.secret && t === T.FLOOR)) G.setTile(x, y, T.SHUT);
      }
    }
    G.castSfx('doorLock', (r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16);
  }
  function unlock(r) {
    for (const d of r.doors) {
      for (const [x, y] of G.doorTiles(d)) {
        if (G.tile(x, y) === T.SHUT) G.setTile(x, y, T.DOOR);
      }
    }
    G.castSfx('door', (r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16);
  }
  /** whoever has stepped in is walked clear of the closing door; anyone still outside is left where they are, and may come in when they like (G.heldIn) */
  function clearDoors(r) {
    for (const p of G.players) {
      if (p.dead || !G.inRoom(r, p.x, p.y)) continue;
      for (const d of r.doors) {
        const X = d.x * 16 + 8;
        const Y = d.y * 16 + 8;
        if (Math.abs(p.x - X) > 30 || Math.abs(p.y - Y) > 30 || G.inRoom(r, p.x, p.y, 7)) continue;
        const q = {
          x: G.clamp(p.x, r.x * 16 + 12, (r.x + r.w) * 16 - 12),
          y: G.clamp(p.y, r.y * 16 + 12, (r.y + r.h) * 16 - 12),
        };
        if (p.local) {
          G.rpc.d_slide(p.id, q.x, q.y);
        } else {
          G.toOwner(p, 'd_slide', p.id, Math.round(q.x), Math.round(q.y));
        }
        break;
      }
    }
  }
  G.rpc.d_slide = (id, x, y) => {
    const p = G.player(id);
    if (p && p.local) p.slide = { x, y, t: 0.22 };
  };
  /** the doors only ever close on somebody: step back out while they swing and they wait, open, until someone comes in again */
  const someIn = (r, m) => G.players.some(p => !p.dead && !p.downed && G.inRoom(r, p.x, p.y, m));
  function* seal(r) {
    setState(r, 'active', 'roomLock');
    do {
      while (!someIn(r, 9)) yield 0.05;
      clearDoors(r);
      yield 0.24;
    } while (!someIn(r, 5));
    lock(r);
    yield 0.3;
  }
  function open(r) {
    G.cast('clr', Math.round((r.x + r.w / 2) * 16), Math.round((r.y + r.h / 2) * 16), 420);
    for (const e of G.enemyList.slice()) {
      if (e.room === r && !e.dead) G.killEnemy(e, 0);
    }
    unlock(r);
    setState(r, 'clear', 'roomClear');
    G.castSfx('unlock', (r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16);
  }

  // ============================================================ LOOT
  /** scatter pickups: {gold, heart, key, ward, life(s, coins vanish)} */
  G.dropLoot = (x, y, { gold = 0, heart = 0, key = 0, ward = 0, life = 0 } = {}) => {
    if (!G.isHost()) return;
    const g = ground(x, y);
    const out = (t, s) => {
      let q = g;
      for (let i = 0; i < 8; i++) {
        const a = R.range(0, 6.283);
        const d = R.range(8, 24);
        const X = g.x + Math.cos(a) * d;
        const Y = g.y + Math.sin(a) * d;
        if (stand(X, Y) && !G.blocked(X, Y, 3, false)) {
          q = { x: X, y: Y };
          break;
        }
      }
      G.addObj(t, q.x, q.y, { ...s, fx: Math.round(g.x), fy: Math.round(g.y) }, G.roomAt(q.x, q.y));
    };
    gold = Math.round(gold);
    let n = 0;
    while (gold > 0 && n++ < 14) {
      const v = gold >= 40 ? 10 : gold >= 8 ? 5 : 1;
      gold -= v;
      out('d_coin', life ? { v, l: life } : { v });
    }
    if (gold > 0) out('d_coin', { v: gold });
    for (let i = 0; i < heart; i++) out('d_heart', {});
    for (let i = 0; i < key; i++) out('d_key', {});
    for (let i = 0; i < ward; i++) out('d_ward', {});
  };
  G.rpc.d_pick = (id, pid, k, v) => {
    const o = G.obj(id);
    const p = G.player(pid);
    if (o && p) {
      const x = o.dx;
      const y = o.dy;
      G.part({
        x,
        y,
        life: 0.22,
        shape: 'fn',
        fn: (c, q) => {
          const t = q.t / q.life;
          G.draw(
            c,
            k === 'd_coin' && v >= 5 ? 'd_coin5' : k,
            q.t * 10,
            G.lerp(x, p.x, t * t),
            G.lerp(y - 4, p.y - 6, t * t),
          );
        },
      });
    }
    G.objs = G.objs.filter(q => q.id !== id);
    if (k === 'd_coin') G.rpc.gold(v, pid);
    if (k === 'd_key') G.rpc.keys(1);
    if (p) {
      G.sfx({ d_coin: 'coin', d_key: 'key', d_heart: 'heart', d_ward: 'shield' }[k], p.x, p.y);
      if (p.local) {
        if (k === 'd_coin') {
          if (v > 1) G.float(p.x, p.y - 16, '+' + v, '#ffd84a');
        } else if (k === 'd_key') G.float(p.x, p.y - 16, '+KEY', '#ffe07a');
      }
    }
  };
  const pickup = (type, o) =>
    (G.objTypes[type] = {
      r: 7,
      ...o,
      init(q) {
        if (q.s.fx != null) {
          q.dx = q.s.fx;
          q.dy = q.s.fy;
        }
      },
      update(q) {
        if (q.s.l && q.t > q.s.l) return G.delObj(q);
        if (q.t < 0.45) return;
        let b = null;
        let bd = 1e9;
        const vac = type === 'd_coin' && q.t > 0.9 && q.room && q.room.state === 'clear';
        for (const p of G.players) {
          if (p.downed || p.dead || !o.want(p)) continue;
          const d = G.dist(p.x, p.y, q.x, q.y);
          const m = type === 'd_coin' || type === 'd_key' ? p.stats.magnet || 36 : 14;
          if ((d < m || (vac && G.roomAt(p.x, p.y) === q.room)) && d < bd) {
            bd = d;
            b = p;
          }
        }
        if (b) {
          if (o.got) o.got(b, q);
          G.cast('d_pick', q.id, b.id, type, q.s.v || 0);
        }
      },
      draw(c, q) {
        const hop = Math.max(0, Math.sin(Math.min(1, q.t / 0.45) * Math.PI)) * 12;
        const bob = q.t > 0.45 ? Math.sin(q.t * 4) * 1.5 : 0;
        if (q.s.l && q.t > q.s.l - 1.6 && G.frame % 8 < 4) return;
        c.fillStyle = 'rgba(0,0,0,.35)';
        c.fillRect(Math.round(q.dx) - 3, Math.round(q.dy) + 3, 6, 2);
        const n = type === 'd_coin' && q.s.v >= 5 ? 'd_coin5' : type;
        G.draw(c, n, type === 'd_coin' ? q.t * 8 + q.id : 0, q.dx, q.dy - 3 - hop - bob);
        if (type !== 'd_coin' && (G.frame + q.id * 7) % 90 < 6) {
          c.fillStyle = '#fff';
          c.fillRect(Math.round(q.dx) - 2, Math.round(q.dy) - 7, 1, 3);
          c.fillRect(Math.round(q.dx) - 3, Math.round(q.dy) - 6, 3, 1);
        }
      },
      light: 14,
    });
  pickup('d_coin', { want: () => true });
  pickup('d_key', { want: () => true });
  pickup('d_heart', { want: p => p.hp < p.maxHp, got: p => G.healPlayer(p, 2) });
  pickup('d_ward', { want: p => (p.shield || 0) < 4, got: p => G.shieldPlayer(p, 2) });

  // ---------- relic pedestals: one pick per player per group
  const RAR = { common: '#c8d0dc', rare: '#5ab4ff', epic: '#c98aff', cursed: '#ff5a6a', fused: '#ffb03a' };
  const ODDS = { 1: [66, 30, 4], 2: [46, 45, 9], 3: [16, 59, 25] };
  function rollRelic(tier, extra = []) {
    const ids = Object.keys(G.relics);
    if (!ids.length || !G.rollRelic) return null;
    const luck = Math.max(...G.players.map(p => p.stats.luck || 0));
    const own = [...new Set(G.players.flatMap(p => p.relics))];
    const maxed = own.filter(id => G.players.some(p => G.lvOf(p, id) >= G.maxLv(id)));
    const fits = id => {
      const r = G.relics[id];
      return r && (!r.classes || G.players.every(p => r.classes.includes(p.cls)));
    };
    let last = null;
    const cls = G.players.length === 1 ? G.players[0].cls : undefined;
    for (let i = 0; i < 24; i++) {
      const o = ODDS[Math.min(3, tier)];
      const w = R.range(0, 100) - Math.min(25, luck * 5);
      const rarity = tier === 'cursed' ? 'cursed' : w < o[2] ? 'epic' : w < o[2] + o[1] ? 'rare' : 'common';
      const id = G.rollRelic(R, {
        ...(i < 14 ? { rarity } : {}),
        luck,
        exclude: i < 20 ? [...own, ...extra] : [...maxed, ...extra],
        cls,
      });
      if (!id || extra.includes(id)) continue;
      last = id;
      if (fits(id)) return id;
    }
    return last;
  }
  function offer(r, x, y, n, tier, o = {}) {
    const ids = [];
    for (let i = 0; i < n; i++) {
      const id = rollRelic(o.cursed && i === n - 1 ? 'cursed' : tier, ids);
      if (id) ids.push(id);
    }
    const lean = ids.length > 1 && R.chance(0.55) && G.steer(ids, tier);
    if (lean) ids[R.i(0, ids.length - (o.cursed ? 2 : 1))] = lean; // now and then one of them builds on what somebody already carries
    if (!ids.length) {
      G.dropLoot(x, y, { gold: 20 + tier * 10 });
      return [];
    }
    const g = G.newId();
    return ids.map((rel, i) => {
      const q = o.exact
        ? { x: x + (i - (ids.length - 1) / 2) * 40, y }
        : place(r, x + (i - (ids.length - 1) / 2) * 36, y);
      G.castFx('d_ray', q.x, q.y, { color: RAR[G.relics[rel].rarity] });
      return G.addObj('d_ped', q.x, q.y, { rel, g, got: ',' }, r);
    });
  }
  const drawRelic = (c, o, y, dim) => {
    const d = G.relics[o.s.rel];
    if (!d) return;
    const col = RAR[d.rarity] || '#fff';
    const b = Math.sin(o.t * 2.6 + o.id) * 1.6;
    if (!dim) G.glow(c, o.dx, y + b, 17, col, 0.4);
    G.draw(c, d.icon, 0, o.dx, y + b, dim ? { alpha: 0.3 } : null);
    if (!dim && (G.frame + o.id * 11) % 26 === 0) {
      G.part({ x: o.dx + (Math.random() - 0.5) * 14, y: y + 8, vy: -16, life: 0.7, col });
    }
  };
  G.objTypes.d_ped = {
    r: 7,
    solid: true,
    light: 34,
    label: (o, p) => {
      const d = G.relics[o.s.rel];
      return !d || o.s.end || has(o.s.got, p) ? false : `Take|${G.relicOffer(p, o.s.rel)}`;
    },
    use(o, p) {
      if (o.s.end || has(o.s.got, p)) return;
      G.giveRelic(p, o.s.rel);
      G.castFx('d_ray', p.x, p.y, { color: RAR[G.relics[o.s.rel].rarity] });
      G.castSfx('relic', p.x, p.y);
      const got = o.s.got + p.id + ',';
      const done = everyone(got);
      for (const q of G.objs.slice()) {
        if (q.type === 'd_ped' && q.s.g === o.s.g) {
          G.setObj(q, done ? { got, end: 1 } : { got });
        }
      }
    },
    onState(o, s) {
      if (s.end) o.endT = o.t;
    },
    update(o) {
      if (o.s.end && o.t - o.endT > 0.7) {
        G.castFx('d_poof', o.x, o.y);
        G.delObj(o);
      }
    },
    draw(c, o) {
      const mine = G.locals().some(p => !has(o.s.got, p));
      G.draw(c, 'd_ped', 0, o.dx, o.dy);
      if (!o.s.end) {
        drawRelic(c, o, o.dy - 17, !mine);
        if (mine) G.drawOfferMark(c, o.s.rel, o.dx, o.dy - 31);
      }
    },
  };

  // ---------- chests
  const goldMul = () => (1 + 0.35 * (NP() - 1)) * (1 + 0.15 * (N() - 1));
  function* spill(o, tier) {
    const r = o.room;
    const x = o.x;
    const y = o.y;
    yield 0.35;
    const L = {
      gold: R.i(10, 16) * tier * goldMul(),
      heart: R.chance(0.08) ? 1 : 0,
      key: R.chance(0.22) ? 1 : 0,
      ward: R.chance(0.15) ? 1 : 0,
    };
    G.dropLoot(x, y + 14, L);
    if (tier > 1) offer(r, x, y + 34, tier > 1 ? 2 : 1, tier);
  }
  G.objTypes.d_chest = {
    r: 8,
    solid: true,
    light: o => (o.s.k === 1 && !o.s.o ? 30 : 18),
    label: o =>
      o.s.o
        ? false
        : o.s.k === 2
          ? G.run.keys > 0
            ? 'Unlock|Iron Chest|Costs 1 key'
            : 'Locked|Iron Chest|You need a key'
          : o.s.k === 1
            ? 'Open|Gilded Chest|Something good hums inside'
            : 'Open|Wooden Chest|Probably just a chest',
    use(o, p) {
      if (o.s.o) return;
      if (o.s.k === 2) {
        if (G.run.keys < 1) {
          G.castSfx('deny', o.x, o.y);
          return;
        }
        G.addKeys(-1);
        G.castSfx('unlock', o.x, o.y);
      }
      if (o.s.m) {
        const x = o.x;
        const y = o.y;
        const r = o.room;
        G.delObj(o);
        G.castFx('d_poof', x, y, { color: '#ff6a8a' });
        G.castSfx('bossRoar', x, y);
        say('The chest has opinions!', '#ff8a9a');
        const e = G.spawnEnemy('d_mimic', x, y, { room: r });
        if (e) e.spawnT = 0.3;
        return;
      }
      G.setObj(o, { o: 1 });
      G.castSfx('chest', o.x, o.y);
      G.start(spill(o, o.s.t || 1));
    },
    onState(o, s) {
      if (s.o) o.oT = o.t;
    },
    draw(c, o) {
      const n = 'd_chest' + o.s.k;
      const f = !o.s.o ? 0 : o.oT != null && o.t - o.oT < 0.15 ? 1 : 2;
      const tw = o.s.m && (G.time * 1.1 + o.id) % 5 < 0.12 ? 1 : 0;
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.fillRect(Math.round(o.dx) - 9, Math.round(o.dy) + 3, 18, 3);
      if (o.s.k === 1 && !f) G.glow(c, o.dx, o.dy - 2, 20, '#ffd86a', 0.3);
      G.draw(c, n, f, o.dx + tw, o.dy - tw);
    },
  };
  /** G.spawnReward(room,x,y,tier): 1 chest (may be locked or a mimic), 2 gilded chest with a relic choice, 3 three strong relics */
  G.spawnReward = (room, x, y, tier = 1) => {
    if (!G.isHost()) return;
    if (!room) room = G.roomAt(x, y);
    if (tier >= 3) {
      offer(room, x, y, 3, 3);
      G.dropLoot(x, y + 20, { gold: 26 * goldMul(), heart: NP(), key: 1 });
      G.castSfx('chime', x, y);
      return;
    }
    const q = place(room, x, y);
    const k = tier === 2 ? 1 : 0;
    G.castFx('d_ray', q.x, q.y);
    G.castSfx('chime', q.x, q.y);
    return G.addObj('d_chest', q.x, q.y, { k, t: tier }, room);
  };
  function roomChest(r, x, y) {
    const w = R.range(0, 100);
    const q = place(r, x, y);
    G.castFx('d_ray', q.x, q.y);
    G.addObj(
      'd_chest',
      q.x,
      q.y,
      w < 6 ? { k: 2, t: 2 } : w < 11 && G.run.floorN + r.depth > 2 ? { k: 0, t: 2, m: 1 } : { k: 0, t: 1 },
      r,
    );
  }

  // ---------- breakables & hidden lever
  G.objTypes.d_pot = {
    r: 6,
    solid: true,
    blockShot: true,
    onShot(o, dmg, ang, pid) {
      if (o.gone) return;
      o.gone = true;
      const { x, y, room } = o;
      G.castFx('d_shards', x, y, { v: o.s.v || 0 });
      G.castSfx('shatter', x, y);
      G.delObj(o);
      if (o.s.lev) {
        G.addObj('d_lever', x, y, { on: 0 }, room);
        G.castSfx('click', x, y);
        return;
      }
      const w = R.f();
      if (w < 0.24) {
        G.dropLoot(x, y, { gold: R.i(1, 3) });
      } else if (w < 0.248) {
        G.dropLoot(x, y, { heart: 1 });
      } else if (w < 0.263) G.dropLoot(x, y, { key: 1 });
    },
    draw(c, o) {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(Math.round(o.dx) - 6, Math.round(o.dy) + 3, 12, 2);
      G.draw(c, 'd_pot', o.s.v || 0, o.dx, o.dy);
      if (o.s.lev && G.frame % 100 < 10) {
        c.fillStyle = '#e9d27a';
        c.fillRect(Math.round(o.dx) - 1, Math.round(o.dy) - 2, 2, 1);
      }
    },
  };
  G.objTypes.d_lever = {
    r: 6,
    label: o =>
      o.s.on || (o.room && o.room.state === 'active') ? false : 'Pull|Hidden Lever|Who hides a lever under a pot?',
    use(o) {
      if (o.s.on) return;
      G.setObj(o, { on: 1 });
      G.castSfx('click', o.x, o.y);
      G.start(
        (function* () {
          yield 0.5;
          const c = G.roomCenter(o.room);
          G.castSfx('secret', o.x, o.y);
          say('A stash rises from the floor');
          const q = place(o.room, (c.x + o.x) / 2, (c.y + o.y) / 2);
          G.castFx('rubble', q.x, q.y);
          G.addObj('d_chest', q.x, q.y, { k: R.chance(0.4) ? 1 : 0, t: R.chance(0.4) ? 2 : 1 }, o.room);
          G.dropLoot(q.x, q.y, { gold: 14 * goldMul(), ward: 1 });
        })(),
      );
    },
    draw(c, o) {
      G.draw(c, 'd_lever', o.s.on, o.dx, o.dy);
    },
  };

  // ============================================================ MIMIC (registered at boot so stub detection still works)
  G.on('boot', () => {
    G.enemies.d_mimic = {
      name: 'Mimic',
      floor: 1,
      hp: 95,
      speed: 60,
      r: 9,
      cost: 4,
      color: '#b57a45',
      heavy: true,
      *brain(e) {
        for (let k = 0; ; k++) {
          for (let j = 0; j < 3; j++) {
            G.setAnim(e, 1);
            yield 0.22;
            G.setAnim(e, 2);
            G.castSfx('stomp', e.x, e.y);
            for (let t = 0; t < 0.32; t += G.DT) {
              G.ai.chase(e, G.DT, 150);
              yield 0;
            }
            G.setAnim(e, 0);
            yield 0.2;
          }
          G.setAnim(e, 3);
          e.aux = 1;
          yield 0.5;
          const a = G.ai.aim(e);
          if (k % 2) {
            G.pat('ring', { k: 'gold', n: 14, x: e.x, y: e.y, a, s: 75, sfx: 'eshootBig', src: 'a mimic' });
          } else {
            for (let i = 0; i < 3; i++) {
              G.pat('fan', {
                k: 'gold',
                n: 5,
                arc: 0.9,
                x: e.x,
                y: e.y,
                a: G.ai.aim(e),
                s: 95,
                sfx: 'eshoot',
                src: 'a mimic',
              });
              yield 0.28;
            }
          }
          e.aux = 0;
          yield 0.5;
        }
      },
      onDeath(e) {
        G.dropLoot(e.x, e.y, { gold: 30 * goldMul(), heart: 1, key: 1 });
        const r = e.room && e.room.w ? e.room : G.roomAt(e.x, e.y);
        if (r) offer(r, e.x, e.y, 2, 2);
      },
      draw(c, e, o) {
        const f = [e.spawnT > 0 ? 0 : 1, 0, 2, 3][e.anim] || 0;
        G.draw(
          c,
          'd_mimic',
          f,
          e.x + (e.aux ? (G.frame % 4 < 2 ? 1 : -1) : 0),
          e.y - (e.anim === 2 ? Math.sin(Math.min(1, e.at / 0.32) * Math.PI) * 9 : 0),
          o,
        );
      },
    };
  });

  // ============================================================ ELITE AFFIXES
  const A = G.affixes;
  const tm = (e, k, dt, every) => {
    const D = e.data;
    if (D[k] == null) D[k] = every * R.range(0.4, 0.8);
    D[k] -= dt;
    if (D[k] <= 0) {
      D[k] = every;
      return true;
    }
    return false;
  };
  const D = e => G.enemies[e.type];
  // ---- what an elite can do besides its own moves: big marked areas and thick volleys. Everything is telegraphed; n is the floor
  const ES = 'an elite';
  const aimAt = e => {
    const t = G.ai.target(e) || e;
    return { x: t.x, y: t.y, a: G.ang(e.x, e.y, t.x, t.y) };
  };
  const hue = e => (A[e.elite[0]] || {}).color || '#ffd84a';
  const blow = (e, o) => G.strike({ team: 'e', dmg: 1, src: ES, color: hue(e), ...o });
  const KIT = {
    /** a string of slams that walks after you, the last one the size of a cart */
    *slams(e, n) {
      const m = 2 + Math.min(4, n);
      for (let i = 0; i < m; i++) {
        const t = aimAt(e);
        blow(e, { shape: 'circle', x: t.x, y: t.y, r: 32, delay: 0.62, sfx: 'stomp' });
        yield 0.24;
      }
      const t = aimAt(e);
      blow(e, { shape: 'circle', x: t.x, y: t.y, r: 62, delay: 0.85, dmg: n > 2 ? 2 : 1, sfx: 'slam' });
      G.pat('ring', { k: 'orb', n: 12 + n * 2, x: t.x, y: t.y, a: R.range(0, 6.28), s: 80, delay: 0.85, src: ES });
      yield 0.95;
    },
    /** lunges, each along a marked lane */
    *charge(e, n) {
      for (let i = 0; i < 2 + (n > 2) + (n > 3); i++) {
        const t = aimAt(e);
        const a = t.a;
        const L = 175;
        const w = e.r * 2 + 16;
        blow(e, { shape: 'line', x: e.x, y: e.y, ang: a, len: L, w, delay: 0.48, active: 0.16, sfx: 'dash' });
        G.castSfx('dash', e.x, e.y);
        yield 0.48;
        let d = 0;
        while (d < L - 12) {
          const dt = (yield 0) || 0;
          const v = Math.min(780 * dt, L - 12 - d);
          if (G.move(e, Math.cos(a) * v, Math.sin(a) * v, Math.min(e.r, 7), D(e).fly)) break;
          d += v || 0.5;
        }
        G.pat('fan', {
          k: 'orb',
          n: 5 + (n >> 1),
          arc: 2.2,
          x: e.x,
          y: e.y,
          a: aimAt(e).a,
          s: 92,
          delay: 0.1,
          src: ES,
        });
        yield 0.14;
      }
      yield 0.2;
    },
    /** a star of beams, then the same star turned into its own gaps */
    *star(e, n) {
      const m = 5 + Math.min(3, n);
      const a = aimAt(e).a;
      const x = e.x;
      const y = e.y;
      for (let k = 0; k < 2 + (n > 2 ? 1 : 0); k++) {
        for (let i = 0; i < m; i++) {
          blow(e, {
            shape: 'line',
            x,
            y,
            ang: a + ((i + k * 0.5) / m) * 6.2832,
            len: 280,
            w: 20,
            delay: 0.7,
            active: 0.16,
            style: 'beam',
            sfx: i ? null : 'zap',
          });
        }
        yield 0.58;
      }
      yield 0.2;
    },
    /** out from its feet: get away, then get back in */
    *nova(e, n) {
      const x = e.x;
      const y = e.y;
      blow(e, { shape: 'circle', x, y, r: 78, delay: 0.72, dmg: n > 2 ? 2 : 1, sfx: 'slam' });
      yield 0.62;
      blow(e, { shape: 'ring', x, y, r: 150, r2: 82, delay: 0.72, sfx: 'explode' });
      yield 0.62;
      if (n > 1) blow(e, { shape: 'ring', x, y, r: 222, r2: 154, delay: 0.72, sfx: 'explode' });
      G.pat('ring', { k: 'big', n: 10 + n * 2, x, y, a: R.range(0, 6.28), s: 74, delay: 0.2, src: ES });
      yield 0.6;
    },
    /** quick wide fans, thrown one on the heels of another */
    *fans(e, n) {
      for (let i = 0; i < 2 + Math.min(4, n); i++) {
        const t = aimAt(e);
        G.pat('fan', {
          k: i % 2 ? 'needle' : 'orb',
          n: 4 + (n >> 1) + (i % 2),
          arc: 1.25,
          x: e.x,
          y: e.y,
          a: t.a,
          s: 108 + i * 6,
          delay: 0.3,
          src: ES,
          sfx: 'eshootBig',
        });
        yield 0.27;
      }
      yield 0.25;
    },
    /** a pinwheel that turns round and comes back the other way */
    *wheel(e, n) {
      const a = R.range(0, 6.28);
      const m = 13 + n;
      for (const s of [1, -1]) {
        G.pat('spiral', {
          k: 'orb',
          n: m,
          arms: 2 + Math.min(2, n - 1),
          step: 0.2 * s,
          dt: 0.07,
          x: e.x,
          y: e.y,
          a: a + (s < 0 ? 0.5 : 0),
          s: 84,
          delay: 0,
          src: ES,
          sfx: 'eshootBig',
        });
        yield m * 0.07 + 0.12;
      }
    },
    /** thick rings with one way through each */
    *rings(e, n) {
      let g = aimAt(e).a;
      for (let i = 0; i < 1 + Math.min(3, n); i++) {
        g += R.pick([-1, 1]) * R.range(0.5, 1);
        G.pat('ring', {
          k: 'big',
          n: 20 + n * 2,
          x: e.x,
          y: e.y,
          a: R.range(0, 6.28),
          s: 78,
          delay: 0.4,
          gap: [g, 0.4],
          src: ES,
          sfx: 'eshootBig',
        });
        yield 0.55;
      }
      yield 0.2;
    },
    /** the floor you are on is quartered: rows, then columns */
    *lattice(e, n) {
      for (const v of [0, 1]) {
        const t = aimAt(e);
        const a = v * 1.5708;
        for (let i = -2; i <= 2; i++) {
          blow(e, {
            shape: 'rect',
            x: t.x - Math.sin(a) * i * 46,
            y: t.y + Math.cos(a) * i * 46,
            ang: a,
            len: 330,
            w: 22,
            delay: 0.68,
            active: 0.14,
            sfx: i ? null : 'slam',
          });
        }
        yield 0.62;
      }
      if (n > 1) {
        G.pat('fan', { k: 'big', n: 5, arc: 1, x: e.x, y: e.y, a: aimAt(e).a, s: 98, delay: 0.3, src: ES });
      }
      yield 0.3;
    },
  };
  /** two moves at a time */
  function* both(a, b) {
    const L = [
      [a, 0],
      [b, 0.45],
    ];
    let dt = 0;
    while (L.some(q => q[0])) {
      for (const q of L) {
        if (q[0]) {
          q[1] -= dt;
          let g = 0;
          while (q[0] && q[1] <= 0 && g++ < 6) {
            const r = q[0].next(dt);
            if (r.done) {
              q[0] = null;
            } else {
              q[1] = r.value || 0;
              if (!r.value) break;
            }
          }
        }
      }
      dt = (yield 0) || 0;
    }
  }
  Object.assign(A, {
    splitting: {
      name: 'Splitting',
      color: '#8de05a',
      onDeath(e) {
        for (const s of [-1, 1]) {
          const q = ground(e.x + s * 14, e.y);
          const n = G.spawnEnemy(e.type, q.x, q.y, { hpMul: 1.6, room: e.room });
          if (n) n.spawnT = 0.5;
        }
      },
    },
    shielded: {
      name: 'Shielded',
      color: '#6ac8ff',
      init(e) {
        e.data.sh = e.data.shM = e.maxHp * 0.22;
      },
      onHurt(e, dmg) {
        const q = e.data;
        q.shT = 6;
        if (q.sh > 0) {
          const a = Math.min(q.sh, dmg);
          q.sh -= a;
          aura(e, { sh: Math.ceil((q.sh / q.shM) * 5) });
          if (q.sh <= 0) {
            G.castFx('blast', e.x, e.y, { r: 22, color: '#6ac8ff' });
            G.castSfx('shatter', e.x, e.y);
          }
          return dmg - a;
        }
      },
      think(e, dt) {
        const q = e.data;
        if (q.sh <= 0 && !(q.shN > 1) && (q.shT -= dt) <= 0) {
          q.shN = (q.shN || 0) + 1;
          q.sh = q.shM;
          aura(e, { sh: 5 });
          G.castSfx('shield', e.x, e.y);
        }
      },
    },
    vampiric: {
      name: 'Vampiric',
      color: '#ff4a6a',
      think(e, dt) {
        const q = e.data;
        if (tm(e, 'vt', dt, 3)) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 62,
            delay: 0.8,
            dmg: 1,
            follow: e.id,
            style: 'void',
            color: '#ff4a6a',
            src: 'a thirsty elite',
          });
          q.vh = 0.85;
        }
        if (q.vh > 0 && (q.vh -= dt) <= 0) {
          const t = G.alive().find(p => G.dist(p.x, p.y, e.x, e.y) < 66);
          if (t) {
            e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02);
            G.castFx('d_drain', t.x, t.y, { x: Math.round(e.x), y: Math.round(e.y) });
          }
        }
      },
    },
    frenzied: {
      name: 'Frenzied',
      color: '#ff8a2a',
      think(e, dt) {
        if (e.hp > e.maxHp * 0.55) return;
        if (!e.data.fz) {
          e.data.fz = 1;
          e.speed *= 1.45;
          G.castFx('blast', e.x, e.y, { r: 20, color: '#ff8a2a' });
          aura(e, { fz: 1 });
        }
        e.wait -= dt * 0.45;
      },
    },
    volatile: {
      name: 'Volatile',
      color: '#ffd23a',
      onDeath(e) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 66,
          delay: 1,
          dmg: 1,
          style: 'blast',
          color: '#ffd23a',
          src: 'a volatile corpse',
          sfx: 'explode',
        });
        G.pat('ring', {
          k: 'gold',
          n: 16,
          x: e.x,
          y: e.y,
          a: R.range(0, 6),
          s: 78,
          delay: 1,
          src: 'a volatile corpse',
        });
      },
    },
    frost: {
      name: 'Frostbound',
      color: '#a0f0ff',
      init(e) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 54,
          delay: 0.7,
          active: 900,
          follow: e.id,
          slowMul: 0.58,
          style: 'ice',
          quiet: 1,
        });
      },
    },
    warping: {
      name: 'Warping',
      color: '#c07aff',
      think(e, dt) {
        const q = e.data;
        if (D(e).anchored) return;
        if (tm(e, 'wt', dt, 3.4)) {
          const t = G.ai.target(e);
          if (!t || !e.room || !e.room.w) return;
          for (let i = 0; i < 14; i++) {
            const a = R.range(0, 6.283);
            const X = t.x + Math.cos(a) * 74;
            const Y = t.y + Math.sin(a) * 74;
            if (G.inRoom(e.room, X, Y, 14) && stand(X, Y) && !G.blocked(X, Y, 8, false)) {
              q.wx = X;
              q.wy = Y;
              q.ww = 0.65;
              G.castFx('spawn', X, Y, { color: '#c07aff' });
              G.castFx('d_poof', X, Y);
              break;
            }
          }
        }
        if (q.ww > 0 && (q.ww -= dt) <= 0) {
          G.castFx('d_poof', e.x, e.y);
          e.x = q.wx;
          e.y = q.wy;
          G.castFx('d_poof', e.x, e.y);
          G.castSfx('teleport', e.x, e.y);
          G.pat('ring', { k: 'violet', n: 14, x: e.x, y: e.y, a: G.ai.aim(e) + 0.22, s: 82, src: 'a warping elite' });
        }
      },
    },
    gilded: {
      name: 'Gilded',
      color: '#ffc83a',
      onHurt(e, dmg) {
        const q = e.data;
        q.gd = (q.gd || 0) + dmg;
        if (q.gd > e.maxHp * 0.14) {
          q.gd = 0;
          G.dropLoot(e.x, e.y, { gold: 2 });
        }
        return dmg * 0.75;
      },
      onDeath(e) {
        G.dropLoot(e.x, e.y, { gold: 16 * goldMul() });
      },
    },
    mirrored: {
      name: 'Mirrored',
      color: '#d8e4f8',
      onHurt(e, dmg, pid) {
        if (e.data.mr > 0) return;
        e.data.mr = 1.6;
        const p = G.player(pid);
        if (p) {
          const a = G.ang(e.x, e.y, p.x, p.y);
          G.pat('fan', {
            k: 'needle',
            n: 3,
            arc: 0.5,
            x: e.x + Math.cos(a) * 10,
            y: e.y + Math.sin(a) * 10,
            a,
            s: 105,
            delay: 0.35,
            sfx: 'clink',
            src: 'your own reflection',
          });
        }
      },
      think(e, dt) {
        if (e.data.mr > 0) e.data.mr -= dt;
      },
    },
    summoner: {
      name: 'Summoning',
      color: '#6af0b0',
      think(e, dt) {
        if (tm(e, 'su', dt, 6.5) && G.enemyList.filter(q => q.data.sumBy === e.id).length < 4) {
          const ids = pool().filter(id => (G.enemies[id].cost || 1) <= 1);
          const id = ids.length ? R.pick(ids) : e.type;
          G.castSfx('summon', e.x, e.y);
          for (const s of [-1, 1]) {
            const q = ground(e.x + s * 22, e.y + 6);
            G.spawnEnemy(id, q.x, q.y, { hpMul: 0.6, room: e.room, data: { sumBy: e.id } });
          }
        }
      },
    },
    storm: {
      name: 'Stormtouched',
      color: '#ffef5a',
      think(e, dt) {
        if (tm(e, 'st', dt, 2.2)) {
          for (const p of G.alive()) {
            if (G.dist(p.x, p.y, e.x, e.y) < 260) {
              G.strike({
                team: 'e',
                shape: 'circle',
                x: p.x,
                y: p.y,
                r: 32,
                delay: 0.75,
                dmg: 1,
                style: 'shock',
                src: 'a grudge of lightning',
                sfx: 'zap',
              });
            }
          }
        }
      },
    },
    /** every elite carries this hidden kit on top of its own moves, and plays like a small boss: one signature move after another out of KIT, barely a breath between them,
     *  two at once when it is down to its last quarter. At half health it blows its top. */
    champion: {
      hidden: true,
      think(e, dt) {
        const q = e.data;
        const t = G.ai.target(e);
        if (!t || e.spawnT > 0) return;
        const n = Math.min(5, N());
        const h = e.hp / e.maxHp;
        if ((q.rage || 0) < (h < 0.25 && n > 2 ? 2 : h < 0.55 ? 1 : 0)) {
          q.rage = (q.rage || 0) + 1;
          q.ck = 0.7;
          G.castFx('blast', e.x, e.y, { r: 40, color: '#ff5a3a' });
          G.castSfx('bossRoar', e.x, e.y);
          for (const i of n > 1 ? [0, 1] : [0]) {
            G.pat('ring', {
              k: 'orb',
              n: 14 + n * 2,
              x: e.x,
              y: e.y,
              a: R.range(0, 6.28),
              s: 72 + i * 26,
              delay: 0.3,
              src: 'an enraged elite',
            });
          }
        }
        if (q.go) {
          q.gw -= dt;
          let g = 0;
          while (q.go && q.gw <= 0 && g++ < 6) {
            const r = q.go.next(dt);
            if (r.done) {
              q.go = null;
            } else {
              q.gw = r.value || 0;
              if (!r.value) break;
            }
          }
          return;
        }
        if (q.ck == null) q.ck = 0.8;
        if ((q.ck -= dt) > 0) return;
        q.ck =
          [2, 2, 1.8, 1.45, 1.15, 0.85][n] *
          (G.enemyList.some(o => o !== e && !o.dead && o.elite && o.room === e.room) ? 1.5 : 1) *
          [1, 0.7, 0.5][q.rage || 0] *
          [1.35, 1, 0.8][G.run.diff];
        if (!q.bag || !q.bag.length) {
          q.bag = R.shuffle(Object.keys(KIT).filter(k => k !== 'charge' || !D(e).anchored));
        }
        const k = q.bag.pop();
        q.gw = 0;
        q.go =
          q.rage > 1 && q.bag.length && k !== 'charge'
            ? both(KIT[k](e, n), KIT[q.bag[0] === 'charge' ? 'fans' : q.bag.shift()](e, n))
            : KIT[k](e, n);
      },
    },
    toxic: {
      name: 'Toxic',
      color: '#a8d83a',
      think(e, dt) {
        if (tm(e, 'tx', dt, 0.7)) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y + 3,
            r: 18,
            delay: 0.55,
            active: 3,
            tick: 1.1,
            dmg: 1,
            style: 'poison',
            src: 'something regrettable on the floor',
          });
        }
      },
    },
  });
  // badge/aura object that shadows each elite on every machine
  const aura = (e, s) => {
    const o = e.data.aura && G.obj(e.data.aura);
    if (o && Object.keys(s).some(k => o.s[k] !== s[k])) G.setObj(o, s);
  };
  G.on('spawn', e => {
    if (e.elite && e.elite.length && G.isHost()) {
      const o = G.addObj('d_aura', e.x, e.y, {
        e: e.id,
        a: e.elite.filter(q => !(A[q] || {}).hidden),
        sh: e.elite.includes('shielded') ? 5 : 0,
      });
      if (o) e.data.aura = o.id;
    }
  });
  G.objTypes.d_aura = {
    top: true,
    r: 1,
    update(o) {
      if (!G.enemy(o.s.e)) G.delObj(o);
    },
    tick(o) {
      const e = G.enemy(o.s.e);
      if (e) {
        o.x = o.dx = e.x;
        o.y = o.dy = e.y;
      }
    },
    draw(c, o) {
      const e = G.enemy(o.s.e);
      if (!e || e.flags & 32 || e.spawnT > 0.3) return;
      const x = Math.round(e.x);
      const y = Math.round(e.y);
      const w = o.s.a.length * 10;
      const top = y - e.r - 17;
      o.s.a.forEach((a, i) => {
        G.draw(c, 'd_af_' + a, 0, x - w / 2 + i * 10 + 5, top);
      });
      if (o.s.sh > 0) {
        c.strokeStyle = '#6ac8ff';
        c.globalAlpha = 0.35 + o.s.sh * 0.11;
        c.beginPath();
        c.arc(x, y - 2, e.r + 6 + Math.sin(G.time * 4), 0, 6.283);
        c.stroke();
        c.globalAlpha = 0.1;
        c.fillStyle = '#6ac8ff';
        c.fill();
        c.globalAlpha = 1;
      }
      if (o.s.fz && G.frame % 3 === 0) {
        G.part({ x: x + (Math.random() - 0.5) * e.r * 2, y, vy: -35, life: 0.4, col: '#ff8a2a', size: 2 });
      }
      const near = G.locals().some(p => G.dist(p.x, p.y, e.x, e.y) < 130);
      if (near) {
        G.text(
          c,
          o.s.a.map(a => (A[a] || {}).name || a).join(' '),
          x,
          top - 13,
          (A[o.s.a[0]] || {}).color || '#fff',
          'c',
        );
      }
    },
  };
  function rollAffixes(n) {
    const k = Object.keys(A).filter(q => !A[q].hidden);
    const out = [];
    while (out.length < n) {
      const a = R.pick(k);
      if (out.includes(a) || (a === 'frost' && out.includes('toxic')) || (a === 'toxic' && out.includes('frost'))) {
        continue;
      }
      out.push(a);
    }
    return out;
  }

  // ============================================================ WAVES
  const pool = () => {
    const L = (G.floor.theme.enemies || []).filter(id => G.enemies[id] && !G.enemies[id].boss);
    return L.length
      ? L
      : Object.keys(G.enemies)
          .filter(id => !G.enemies[id].boss && id !== 'd_mimic')
          .slice(0, 4);
  };
  const cost = id => G.enemies[id].cost || 1;
  function budget(r) {
    let b =
      (19 + Math.min(8, r.depth) * 2.1 + Math.min(6, N()) * 3.5 + (N() > 2 ? (Math.min(5, N()) - 2) * 4 : 0)) *
      (1 + 0.45 * (NP() - 1)) *
      [0.85, 1, 1.15][G.run.diff];
    if (G.floor.data.wrath) {
      b *= 1.5;
      G.floor.data.wrath = 0;
    }
    return b * (r.data.mul || 1);
  } // N(): floor, counts loops
  function compose(b, r) {
    // choose 2-3 kinds and fill the budget, heavy ones first
    const early = N() === 1 && r.depth <= 1;
    const L = R.shuffle(pool().filter(id => cost(id) <= (early ? 2 : 4) && cost(id) <= b * 0.7 + 0.5));
    if (!L.length) L.push(pool().sort((a, c) => cost(a) - cost(c))[0]);
    const kinds = L.slice(0, R.i(2, 3));
    if (!kinds.some(k => cost(k) <= 1)) {
      const c1 = L.find(k => cost(k) <= 1);
      if (c1) kinds.push(c1);
    }
    const out = [];
    const cap = 11 + NP() * 2;
    let heavy = 0;
    for (let g = 0; g < 60 && b >= 0.9 && out.length < cap; g++) {
      const id = R.pick(kinds);
      const c = cost(id);
      if (c > b + 0.5) {
        if (kinds.every(k => cost(k) > b + 0.5)) break;
        continue;
      }
      if (c >= 3 && heavy >= 1 + Math.floor(N() / 2) + (NP() > 2 ? 1 : 0)) {
        if (kinds.every(k => cost(k) >= 3)) break;
        continue;
      }
      if (c >= 3) heavy++;
      b -= c;
      out.push(id);
    }
    if (!out.length) out.push(kinds[0]);
    return out;
  }
  function* spawnAll(r, ids, o = {}) {
    for (const id of ids) {
      const s = spot(r, 72, Math.min(8, G.enemies[id].r || 7));
      G.spawnEnemy(id, s.x, s.y, { room: r, ...o });
      yield 0.09;
    }
    G.castSfx('summon', ...Object.values(G.roomCenter(r)));
  }
  /** wait until at most `left` foes remain; rescues anything stuck where nobody can reach it */
  function* until(r, left = 0, maxT = 1e9) {
    let t = 0;
    let stuck = 0;
    let last = -1;
    while (t < maxT) {
      const L = alive(r);
      if (L.length <= left) return;
      const hp = L.reduce((s, e) => s + e.hp, 0);
      stuck = hp === last ? stuck + 0.2 : 0;
      last = hp;
      for (const e of L) {
        const tl = G.tileAt(e.x, e.y);
        const out = !G.inRoom(r, e.x, e.y, -4) || !(G.walkable(tl) || (G.enemies[e.type].fly && G.shootable(tl)));
        e.data.lost = out ? (e.data.lost || 0) + 0.2 : 0;
        if ((e.data.lost > 1.2 || (stuck > 15 && !G.enemies[e.type].boss)) && !(e.flags & 32)) {
          const s = spot(r, 40);
          G.castFx('d_poof', e.x, e.y);
          e.x = s.x;
          e.y = s.y;
          e.data.lost = 0;
          G.castFx('d_poof', e.x, e.y);
        }
      }
      if (stuck > 15) stuck = 0;
      yield 0.2;
      t += 0.2;
    }
  }
  function* waves(r, b) {
    const n = b < 20 ? 2 : b < 34 ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const ids = compose((b / n) * (i === n - 1 ? 1.15 : 1), r);
      yield* spawnAll(r, ids);
      if (i < n - 1) {
        yield 0.8;
        yield* until(r, Math.max(1, (ids.length * 0.4) | 0), 13);
        yield 0.4;
      }
    }
    yield 0.8;
    yield* until(r);
  }

  // ---------- special combat rooms
  const V = {
    *survive(r) {
      const d = 20 + Math.min(4, N()) * 2;
      const c = G.roomCenter(r);
      const q = place(r, c.x, c.y);
      say(`Hold out for ${d} seconds!`, '#ffd86a');
      const h = G.addObj('d_hour', q.x, q.y, { d }, r);
      const cap = 4 + Math.min(5, N()) + (NP() - 1) * 2;
      let t = 0;
      while (t < d) {
        const L = alive(r);
        if (L.length < cap) {
          yield* spawnAll(r, compose(Math.min(4, 1.5 + N() * 0.5 + NP() * 0.5), r).slice(0, 4), { hpMul: 0.85 });
        }
        yield 1;
        t = h.t;
      }
      G.castSfx('bell', q.x, q.y);
      G.delObj(h);
      for (let i = 0; i < 6 && alive(r).length; i++) {
        for (const e of alive(r)) G.killEnemy(e, 0);
        yield 0.3;
      }
      yield* until(r);
      r.data.bonus = 1;
    },
    *brazier(r) {
      const c = G.roomCenter(r);
      const q = place(r, c.x, c.y);
      say('Keep the flame alive! Kills feed it, foes smother it', '#ffb45a');
      const o = G.addObj('d_braz', q.x, q.y, { f: 100 }, r);
      const ctx = { on: true };
      r.data.braz = o;
      let f = 100;
      r.data.feed = () => {
        f = Math.min(100, f + 11);
      };
      G.start(
        (function* () {
          while (ctx.on && f > 0) {
            yield 0.5;
            const n = G.enemyList.filter(e => !e.dead && G.dist(e.x, e.y, o.x, o.y) < 52).length;
            f = Math.max(0, f - 1.5 - Math.min(5, n) * 2.4);
            if (Math.round(f) !== o.s.f) G.setObj(o, { f: Math.round(f) });
            if (f <= 0) {
              say('The flame gutters out…', '#8a88a0');
              G.castSfx('fall', o.x, o.y);
              G.castFx('smoke', o.x, o.y - 8);
            }
          }
        })(),
      );
      yield* waves(r, budget(r));
      ctx.on = false;
      r.data.feed = null;
      if (f > 0) {
        r.data.bonus = 2;
        G.setObj(o, { f: 100 });
        say('The flame holds. It is grateful', '#ffb45a');
      }
    },
    *dark(r) {
      const c = G.roomCenter(r);
      say('The dark is hungry. Stay in the light!', '#c9a0ff');
      const o = G.addObj('d_dark', c.x, c.y, { lx: Math.round(c.x), ly: Math.round(c.y), r: 84 + NP() * 8 }, r);
      const ctx = { on: true };
      const out = {};
      G.start(
        (function* () {
          let x = c.x;
          let y = c.y;
          let g = { x, y };
          while (ctx.on) {
            yield 0.2;
            if (G.dist(x, y, g.x, g.y) < 8) {
              g = { x: R.range(r.x + 5, r.x + r.w - 5) * 16, y: R.range(r.y + 4, r.y + r.h - 4) * 16 };
            }
            const a = G.ang(x, y, g.x, g.y);
            const s = 4 + Math.min(4, N()) * 0.5;
            x += Math.cos(a) * s;
            y += Math.sin(a) * s;
            G.setObj(o, { lx: Math.round(x), ly: Math.round(y) });
            for (const p of G.alive()) {
              if (G.roomAt(p.x, p.y) !== r) continue;
              out[p.id] = G.dist(p.x, p.y, x, y) > o.s.r ? (out[p.id] || 0) + 0.2 : 0;
              if (out[p.id] > 1.8) {
                out[p.id] = 0;
                G.damagePlayer(p, 1, 'the hungry dark');
              }
            }
          }
          G.delObj(o);
        })(),
      );
      yield* waves(r, budget(r) * 0.85);
      ctx.on = false;
      r.data.bonus = 1;
    },
    *goldrush(r) {
      say('Cursed gold! Grab it before it sours', '#ffc83a');
      const ctx = { on: true };
      G.start(
        (function* () {
          for (let t = 0; ctx.on && t < 22; t += 0.42) {
            const s = spot(r, 0, 4);
            G.strike({
              team: 'e',
              shape: 'circle',
              x: s.x,
              y: s.y,
              r: 15,
              delay: 0.95,
              dmg: 1,
              style: 'blast',
              color: '#ffc83a',
              quiet: 1,
              src: 'greed',
            });
            G.start(
              (function* () {
                yield 1;
                if (ctx.on) {
                  G.castFx('coin', s.x, s.y);
                  G.dropLoot(s.x, s.y, { gold: R.i(1, 3) * (NP() > 2 ? 2 : 1), life: 5 });
                }
              })(),
            );
            yield 0.42;
          }
        })(),
      );
      yield* waves(r, budget(r) * 0.7);
      ctx.on = false;
    },
    *horde(r) {
      say('Here they come. All of them', '#ff8a7a');
      const ids = pool().sort((a, b) => cost(a) - cost(b));
      const k = ids.filter(i => cost(i) <= 1);
      const L = k.length ? k : ids.slice(0, 1);
      const b = budget(r) * 1.55;
      const n = 3;
      for (let i = 0; i < n; i++) {
        const m = Math.min(11 + NP() * 2, Math.ceil(b / n));
        const kind = [R.pick(L), R.pick(L)];
        yield* spawnAll(
          r,
          Array.from({ length: m }, () => R.pick(kind)),
          { hpMul: 0.5 },
        );
        yield 0.8;
        if (i < n - 1) yield* until(r, 3, 14);
      }
      yield* until(r);
      r.data.bonus = 1;
    },
    *bombard(r) {
      say('Incoming! Watch your feet', '#ff9a5a');
      const ctx = { on: true };
      G.start(
        (function* () {
          yield 2;
          while (ctx.on) {
            for (const p of G.alive()) {
              if (G.roomAt(p.x, p.y) === r) {
                for (let i = 0; i < 3; i++) {
                  G.strike({
                    team: 'e',
                    shape: 'circle',
                    x: p.x + (i ? R.range(-60, 60) : 0),
                    y: p.y + (i ? R.range(-50, 50) : 0),
                    r: 24,
                    delay: 1.05 + i * 0.16,
                    dmg: 1,
                    style: 'blast',
                    src: 'artillery with no manners',
                    sfx: 'explode',
                  });
                }
              }
            }
            yield R.range(2.6, 3.6);
          }
        })(),
      );
      yield* waves(r, budget(r) * 0.78);
      ctx.on = false;
      r.data.bonus = 1;
    },
    *captain(r) {
      const b = budget(r);
      yield* spawnAll(r, compose(b * 0.33, r));
      yield 1;
      yield* until(r, 1, 12);
      elite(r, 1, 0.45);
      say('A captain joins the fray', '#ffd86a');
      yield* spawnAll(r, compose(b * 0.33, r));
      yield 0.8;
      yield* until(r);
      r.data.bonus = 1;
    },
  };
  G.on('kill', k => {
    if (!G.isHost() || G.state !== 'play') return;
    const r = (k.e && k.e.room) || G.roomAt(k.x, k.y);
    if (r && r.data && r.data.feed) r.data.feed();
    if (k.boss) return;
    if (k.flags & 1) {
      G.dropLoot(k.x, k.y, { gold: 9 * goldMul(), heart: R.chance(0.05) ? 1 : 0 });
    } else if (k.pid && R.chance(0.3)) G.dropLoot(k.x, k.y, { gold: R.i(1, 2) });
  });
  G.objTypes.d_hour = {
    r: 8,
    solid: true,
    light: 50,
    draw(c, o) {
      const left = Math.max(0, o.s.d - o.t);
      G.draw(c, 'd_hour', o.t * 5, o.dx, o.dy + Math.sin(o.t * 3));
      G.text(
        c,
        String(Math.ceil(left)),
        Math.round(o.dx),
        Math.round(o.dy) - 34,
        left < 5 ? '#ff7a6a' : '#ffe9a8',
        'c',
        2,
      );
    },
  };
  G.objTypes.d_braz = {
    r: 8,
    solid: true,
    light: o => 20 + o.s.f * 0.7,
    draw(c, o) {
      const on = o.s.f > 0;
      if (on) {
        c.strokeStyle = 'rgba(255,180,90,.35)';
        c.beginPath();
        c.arc(o.dx, o.dy, 52, 0, 6.283);
        c.stroke();
        G.glow(c, o.dx, o.dy - 10, 26, '#ff9a34', 0.2 + o.s.f * 0.003);
      }
      G.draw(c, 'd_braz', on ? Math.floor(o.t * 8) % 4 : 4, o.dx, o.dy);
      if (on) {
        const x = Math.round(o.dx) - 13;
        const y = Math.round(o.dy) + 7;
        c.fillStyle = '#0b0910';
        c.fillRect(x, y, 26, 4);
        c.fillStyle = o.s.f < 30 ? '#ff5a4a' : '#ffb04a';
        c.fillRect(x + 1, y + 1, Math.ceil((24 * o.s.f) / 100), 2);
      }
    },
  };
  G.objTypes.d_dark = {
    top: true,
    r: 1,
    light: 0,
    tick(o, dt) {
      const k = Math.min(1, dt * 6);
      o.vx = o.vx == null ? o.s.lx : o.vx + (o.s.lx - o.vx) * k;
      o.vy = o.vy == null ? o.s.ly : o.vy + (o.s.ly - o.vy) * k;
      o.dx = G.cam.x;
      o.dy = G.cam.y;
    },
    draw(c, o) {
      if (o.vx == null) return;
      const r = o.room;
      const a = Math.min(1, o.t);
      c.fillStyle = '#07030f';
      c.globalAlpha = 0.66 * a;
      c.beginPath();
      c.rect(r.x * 16, r.y * 16, r.w * 16, r.h * 16);
      c.arc(o.vx, o.vy, o.s.r + Math.sin(o.t * 5), 0, 6.283);
      c.fill('evenodd');
      c.globalAlpha = a;
      c.strokeStyle = '#ffb45a';
      c.setLineDash([6, 4]);
      c.lineDashOffset = -o.t * 14;
      c.beginPath();
      c.arc(o.vx, o.vy, o.s.r, 0, 6.283);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      G.draw(c, 'd_wisp', o.t * 6, o.vx, o.vy - 20 + Math.sin(o.t * 4) * 3);
    },
  };

  /** an elite's health does not depend on what it was: 'part' of the pool for this floor, about a third of what the guardian has */
  const POOL = [0, 680, 900, 1250, 1600, 1600, 1650];
  function elite(r, nAff, part = 1, id = null) {
    const L = pool().filter(i => !G.enemies[i].noElite);
    const big = L.filter(i => cost(i) >= 2 && cost(i) <= 3);
    id = id || R.pick(big.length ? big : L);
    const s = spot(r, 90);
    const e = G.spawnEnemy(id, s.x, s.y, {
      room: r,
      elite: rollAffixes(nAff).concat('champion'),
      hpMul: (POOL[Math.min(6, N())] * part) / G.enemies[id].hp,
    });
    if (e) e.speed *= 1.25;
    return e;
  }
  /** relics stay special (about 4 a floor): treasure room, boss, and the first champion (elite or miniboss) of each floor pay one; later champions pay supplies.
   *  The first puzzle of each floor grows everyone's heart instead: +1 max health for the run. */
  G.rpc.d_vital = () => {
    for (const p of G.players) {
      p.meta = { ...p.meta, stats: { ...(p.meta.stats || {}), maxHp: ((p.meta.stats || {}).maxHp || 0) + 1 } };
      G.recalc(p);
      if (p.local && !p.downed && !p.dead) {
        G.float(p.x, p.y - 18, '+1 MAX HEALTH', '#ff9ab0');
        G.fx('heal', p.x, p.y);
      }
    }
  };
  const hurt = () => G.alive().some(p => p.hp <= p.maxHp * 0.5);
  const first = k => {
    const D = G.floor.data;
    const n = (D['n_' + k] = (D['n_' + k] || 0) + 1);
    return n === 1;
  };
  const cache = c => G.dropLoot(c.x, c.y, { gold: 30 * goldMul(), heart: hurt() ? 1 : 0, ward: NP(), key: 1 });
  function* combat(r, p0) {
    yield* seal(r);
    const v = r.data.variant;
    yield* V[v] ? V[v](r) : waves(r, budget(r));
    if (!r.data.done) finish(r);
  }
  function finish(r) {
    r.data.done = 1;
    open(r);
    const c = G.roomCenter(r);
    const hurt = G.alive().some(p => p.hp <= p.maxHp * 0.5);
    const b = r.data.bonus || 0;
    G.dropLoot(c.x, c.y, {
      gold: R.i(7, 11) * goldMul(),
      heart: R.chance(hurt ? 0.07 : 0) ? 1 : 0,
      key: R.chance(0.13) ? 1 : 0,
      ward: R.chance(0.08) ? 1 : 0,
    });
    if (b >= 2) {
      cache(c);
    } else if (R.chance(b === 1 ? 0.6 : 0.24)) roomChest(r, c.x, c.y);
  }
  function* eliteRoom(r, p0) {
    yield* seal(r);
    const b = budget(r);
    const n = N() >= 3 || NP() >= 3 ? 2 : 1;
    const af = N() >= 3 || (N() === 2 && R.chance(0.5)) ? 2 : 1;
    for (let i = 0; i < n; i++) elite(r, af, n > 1 ? 0.55 : 1);
    G.castSfx('bossRoar', ...Object.values(G.roomCenter(r)));
    yield* spawnAll(r, compose(b * 0.22, r));
    yield 1;
    yield* until(r);
    open(r);
    const c = G.roomCenter(r);
    G.dropLoot(c.x, c.y + 20, { gold: 34 * goldMul(), heart: hurt() ? 1 + NP() : 0, key: 1 });
    offer(r, c.x, c.y, first('champ') ? 3 : 2, 2);
    cache({ x: c.x, y: c.y + 34 });
    G.castSfx('chime', c.x, c.y);
  } // an elite is a small boss: it always pays a relic choice, a key and a cache

  // ---------- bosses
  G.rpc.d_boss = (id, type, tries) => {
    const e = G.enemy(id);
    if (e) return G.emit('bossStart', e);
    tries = tries || 0;
    if (tries < 30) setTimeout(() => G.rpc.d_boss(id, type, tries + 1), 100);
  };
  const bossy = r =>
    G.enemyList.some(
      e => !e.dead && (G.enemies[e.type].boss || e.data.champ) && (e.room === r || G.inRoom(r, e.x, e.y)),
    );
  function summonBoss(r, id, champMul) {
    const c = G.roomCenter(r);
    let e;
    G.castFx('d_ray', c.x, c.y - 30, { color: '#ff7a5a' });
    G.castSfx('bossRoar', c.x, c.y);
    if (id && G.enemies[id]) {
      e = G.spawnEnemy(id, c.x, c.y - 34, { room: r });
    } else {
      const L = pool().sort((a, b) => cost(b) - cost(a));
      e = G.spawnEnemy(L[0], c.x, c.y - 34, { room: r, elite: rollAffixes(3), hpMul: champMul, data: { champ: 1 } });
      say(`Champion: ${G.enemies[L[0]].name}`, '#ffd86a');
    }
    if (e && G.enemies[e.type].boss) G.cast('d_boss', e.id, e.type, 0);
    return e;
  }
  /** host picks among the theme's bosses, favouring ones this player has met least */
  G.pickBoss = th => {
    const L = (th.bosses || [th.boss]).filter(b => G.enemies[b]);
    if (G.run.forceBoss && G.enemies[G.run.forceBoss]) return G.run.forceBoss;
    if (!L.length) return th.boss;
    const met = b => G.save.codex.enemies[b] || 0;
    const m = Math.min(...L.map(met));
    return G.R.weighted(L, b => (met(b) === m ? 4 : 1));
  };
  function* bossRoom(r, p0) {
    yield* seal(r);
    yield 0.5;
    summonBoss(r, G.pickBoss(G.floor.theme), 9);
    yield 1;
    let gone = 0;
    while (gone < 1) {
      gone = bossy(r) ? 0 : gone + 0.2;
      if (!gone) {
        for (const e of alive(r)) {
          if (!G.inRoom(r, e.x, e.y, -20)) {
            const c = G.roomCenter(r);
            e.x = c.x;
            e.y = c.y;
          }
        }
      }
      yield 0.2;
    }
    open(r);
    const c = G.roomCenter(r);
    yield 1.2;
    G.dropLoot(c.x, c.y + 24, { gold: 45 * goldMul(), heart: hurt() ? NP() : 0, key: 1 });
    if (!(G.run.floorN >= G.FLOORS)) {
      offer(r, c.x, c.y + 46, 3, 3);
      G.infuseOffer(r, c.x, c.y + 4, place);
    }
    G.castFx('d_ray', c.x, c.y - 48, { color: '#9fd8ff' });
    G.castSfx('portal', c.x, c.y);
    G.addObj('d_portal', c.x, c.y - 48, { c: -1, n: 0, f: G.run.floorN >= G.FLOORS ? 1 : 0 }, r);
  }
  function* miniRoom(r, p0) {
    yield* seal(r);
    yield 0.3;
    summonBoss(r, G.floor.theme.miniboss, 4);
    yield 1;
    while (bossy(r)) yield 0.2;
    yield* until(r, 0, 12);
    open(r);
    const c = G.roomCenter(r);
    yield 0.6;
    if (first('champ')) {
      G.spawnReward(r, c.x, c.y, 3);
    } else {
      cache(c);
    }
  }
  let goNext = null;
  G.on('floor', () => {
    goNext = null;
  });
  /** takes the party down only once everybody still standing is in it */
  G.objTypes.d_portal = {
    r: 18,
    flat: true,
    light: 70,
    update(o, dt) {
      if (o.t < 1 || goNext) return;
      const L = G.alive();
      const near = L.filter(p => G.dist(p.x, p.y, o.x, o.y) < 24);
      o.hold = L.length && near.length === L.length ? (o.hold || 0) + dt : 0;
      if (near.length !== o.s.n) G.setObj(o, { n: near.length });
      if (o.hold > 0.7) {
        goNext = G.floor;
        G.castSfx('portal', o.x, o.y);
      }
    },
    draw(c, o) {
      const k = Math.min(1, o.t * 1.5);
      const n = o.s.f ? 'd_portalw' : 'd_portal';
      G.glow(c, o.dx, o.dy, 44, o.s.f ? '#ff9a34' : '#6a5cf0', 0.4 * k);
      G.draw(c, n, o.t * 10, o.dx, o.dy, k < 1 ? { sx: k || 0.01 } : null);
      if (G.frame % 6 === 0) {
        const a = Math.random() * 6.28;
        G.part({
          x: o.dx + Math.cos(a) * 22,
          y: o.dy + Math.sin(a) * 19,
          vx: -Math.cos(a) * 24,
          vy: -Math.sin(a) * 22,
          life: 0.7,
          col: o.s.f ? '#ffd86a' : '#9fd8ff',
        });
      }
      const all = G.alive().length;
      G.text(
        c,
        o.s.n > 0 && o.s.n < all ? `${o.s.n}/${all} in. Waiting for everyone` : o.s.f ? 'Relight the Ember' : 'Descend',
        Math.round(o.dx),
        Math.round(o.dy) - 33,
        o.s.f ? '#ffd86a' : '#cfe8ff',
        'c',
      );
    },
  };

  // ============================================================ PUZZLES
  G.puzzleSolved = r => {
    if (!G.isHost() || !r || r.data.solved) return;
    r.data.solved = true;
    if (r.data.sealed) unlock(r);
    setState(r, 'clear', 'roomClear');
    const c = G.roomCenter(r);
    G.castSfx('solve', c.x, c.y);
    G.castFx('d_ray', c.x, c.y, { color: '#7de8ff' });
    G.start(
      (function* () {
        yield 0.7;
        const q = place(r, c.x, c.y);
        G.castFx('d_ray', q.x, q.y);
        if (first('puzzle')) {
          G.cast('d_vital');
          G.castSfx('heart', q.x, q.y);
          say('Clever. Your hearts grow by one', '#ff9ab0');
          G.dropLoot(q.x, q.y, { gold: 24 * goldMul(), key: 1 });
        } else {
          cache(q);
        }
      })(),
    );
  };
  function* puzzleRoom(r, p0) {
    const id = r.data.puzzle;
    const z = id && G.puzzles[id];
    if (!z) {
      setState(r, 'active');
      yield 0.4;
      G.puzzleSolved(r);
      return;
    }
    setState(r, 'active');
    const build = () => {
      try {
        z.build(
          r,
          G.rng(G.run.seed + ':pz' + G.run.floorN + ':' + G.run.loop + ':' + r.id),
          G.clamp(G.run.floorN, 1, 4),
        );
      } catch (e) {
        G.err('puzzle.' + id, e);
        G.puzzleSolved(r);
      }
    };
    if (z.needsClear) {
      r.data.sealed = 1;
      yield* seal(r);
      yield* waves(r, budget(r) * 0.5);
      unlock(r);
      r.data.sealed = 0;
      build();
    } else {
      build();
    }
    if (r.data.solved) return;
    say(z.name, '#9fe8ff'); // puzzles bring their own hint tablet and reset lever
  }

  // ============================================================ SHOP
  const price = b => Math.round(b * (1 + 0.4 * (Math.min(5, N()) - 1)) * [0.9, 1, 1.1][G.run.diff]);
  const CHAT = [
    'Welcome, warm-blooded customer!',
    'No refunds. No returns. No fire.',
    'I had legs like yours once. Sold them.',
    'Everything here fell off a skeleton.',
    'The Ember? Bad for business, the dark is.',
    'Lick nothing. Trust me.',
    'My cousin is a prince. Allegedly.',
    'Buy something before I get attached.',
    'Cracked walls hide things. So do I.',
    'I accept gold, and gold.',
  ];
  const THX = ['A pleasure! Mind the drip.', 'It suits you. Probably.', 'Sold! Ribbit. Pardon me.'];
  const NOPE = ['Your purse is croaking.', 'Come back heavier.', 'I am a toad, not a charity.'];
  G.objTypes.d_rug = {
    r: 1,
    flat: true,
    draw(c, o) {
      G.draw(c, 'd_rug', 0, o.dx, o.dy);
    },
  };
  G.objTypes.d_counter = {
    r: 1,
    draw(c, o) {
      G.draw(c, 'd_counter', 0, o.dx, o.dy);
    },
  };
  G.objTypes.d_post = { r: 9, solid: true, blockShot: true, draw() {} };
  const chat = (r, L) => {
    const k = G.objs.find(o => o.type === 'd_keeper' && o.room === r);
    if (k) G.setObj(k, { say: R.pick(L) });
  };
  G.objTypes.d_keeper = {
    r: 14,
    light: 60,
    label: 'Chat|Mossop|Peddler of the down-below',
    use(o) {
      chat(o.room, CHAT);
      G.castSfx('click', o.x, o.y);
    },
    onState(o, s) {
      if (s.say) o.sayT = o.t;
    },
    draw(c, o) {
      const b = o.t % 4.3;
      G.draw(c, 'd_keeper', b < 0.14 ? 3 : Math.floor(o.t * 2.5) % 3, o.dx, o.dy);
      if (o.sayT != null && o.t - o.sayT < 3.4) {
        const mx = Math.min(200, G.view.w - 24);
        const ls = G.textWrap ? G.textWrap(o.s.say, mx) : [o.s.say];
        const w = Math.max(...ls.map(s => (G.textW ? G.textW(s) : s.length * 5))) + 8;
        const h = ls.length * 10 + 3;
        const x = Math.round(o.dx);
        const y = Math.round(o.dy) - 29 - h;
        const ox = G.cam.ox || 0;
        const bx = Math.round(G.clamp(x - w / 2, ox + 4, Math.max(ox + 4, ox + G.view.w - w - 4)));
        const tx = G.clamp(x, bx + 4, bx + w - 4);
        c.fillStyle = '#0b0910';
        c.fillRect(bx - 1, y - 1, w + 2, h + 2);
        c.fillStyle = '#f6ecd2';
        c.fillRect(bx, y, w, h);
        c.fillRect(tx - 2, y + h, 5, 2);
        c.fillRect(tx - 1, y + h + 2, 2, 2);
        ls.forEach((s, i) => G.text(c, s, bx + (w >> 1), y + 3 + i * 10, '#3a2430', 'c'));
      }
    },
  };
  const WARE = {
    heart: ['Bottled Heart', 'Restore 3 health', 'd_heart'],
    key: ['Spare Key', 'Opens one iron chest', 'd_key'],
    ward: ['Ward Charm', 'Gain a 3-point shield', 'd_ward'],
    roll: ['Loaded Die', 'Swap the relic on the stall for another', 'd_die'],
  };
  G.objTypes.d_ware = {
    r: 7,
    solid: true,
    light: 26,
    label: (o, p) => {
      if (o.s.sold) return false;
      const w = WARE[o.s.k];
      return `Buy ${o.s.p}g|${o.s.k === 'relic' ? G.relicOffer(p, o.s.rel) : w[0] + '|' + w[1]}`;
    },
    use(o, p) {
      const s = o.s;
      if (s.sold) return;
      if (p.gold < s.p) {
        G.castSfx('deny', o.x, o.y);
        chat(o.room, NOPE);
        return;
      }
      if (s.k === 'heart' && p.hp >= p.maxHp) {
        G.castSfx('deny', o.x, o.y);
        chat(o.room, ['You look fine. Unfortunately.']);
        return;
      }
      G.addGold(-s.p, p);
      G.castSfx('buy', o.x, o.y);
      G.castFx('coin', o.x, o.y - 8);
      chat(o.room, THX);
      if (s.k === 'relic') {
        G.setObj(o, { sold: 1 });
        G.giveRelic(p, s.rel);
        G.castSfx('relic', p.x, p.y);
        G.castFx('d_ray', p.x, p.y, { color: RAR[G.relics[s.rel].rarity] });
      } else if (s.k === 'heart') {
        G.healPlayer(p, 3);
        G.setObj(o, { p: Math.round(s.p * 1.5) });
      } else if (s.k === 'key') {
        G.addKeys(1);
        G.setObj(o, { p: Math.round(s.p * 1.4) });
      } else if (s.k === 'ward') {
        G.shieldPlayer(p, 3);
        G.setObj(o, { p: Math.round(s.p * 1.5) });
      } else {
        G.setObj(o, { p: s.p + 10 });
        const used = [];
        for (const q of G.objs.slice()) {
          if (q.type === 'd_ware' && q.s.k === 'relic' && q.room === o.room) {
            const w = ware(used);
            if (w) {
              used.push(w.rel);
              G.setObj(q, { ...w, sold: 0 });
              G.castFx('d_poof', q.x, q.y - 8);
            }
          }
        }
      }
    },
    draw(c, o) {
      G.draw(c, 'd_stand', 0, o.dx, o.dy);
      if (o.s.sold) {
        G.text(c, 'SOLD', Math.round(o.dx), Math.round(o.dy) - 14, '#8a7a80', 'c');
        return;
      }
      if (o.s.k === 'relic') {
        drawRelic(c, o, o.dy - 16);
        G.drawOfferMark(c, o.s.rel, o.dx, o.dy - 30);
      } else {
        G.draw(c, WARE[o.s.k][2], 0, o.dx, o.dy - 14 + Math.sin(o.t * 2.6 + o.id) * 1.4);
      }
      const x = Math.round(o.dx);
      const y = Math.round(o.dy) + 13;
      const ok = G.locals().some(p => p.gold >= o.s.p);
      G.draw(c, 'd_tag', 0, x, y);
      G.draw(c, 'd_coin', 0, x - 8, y);
      G.text(c, String(o.s.p), x + 4, y - 4, ok ? '#ffd86a' : '#c85a5a', 'c');
    },
  };
  const ware = used => {
    const rel = (R.chance(0.35) && G.steer(used, 2)) || rollRelic(R.chance(0.12) ? 'cursed' : 2, used);
    return rel
      ? { k: 'relic', rel, p: price({ common: 140, rare: 200, epic: 280, cursed: 120 }[G.relics[rel].rarity] || 180) }
      : null;
  };

  // ============================================================ SHRINES
  Object.assign(G.buffs, {
    d_glass: { name: 'Glass Oath', mul: { dmg: 1.35 }, stats: { maxHp: -3 }, color: '#9fe8ff' },
    d_edge: { name: 'Honed Edge', mul: { dmg: 1.2 }, color: '#dfe8f4' },
    d_stone: { name: 'Stoneskin', stats: { armor: 0.4 }, mul: { speed: 0.92 }, color: '#b0a898' },
    d_quick: { name: 'Borrowed Time', mul: { speed: 1.15, rate: 1.2 }, color: '#ffd86a' },
  });
  const need = (n, p) => (p.hp > n ? '' : 'You are too weak to pay');
  const gold = (n, p) => (p.gold >= n ? '' : 'Not enough gold');
  const pay = (p, n) => (p.local ? G.rpc.d_pay(p.id, n) : G.toOwner(p, 'd_pay', p.id, n));
  const gift = (p, tier) => {
    const id = (R.chance(0.25) && G.steer([], tier, p)) || rollRelic(tier);
    if (id) {
      G.giveRelic(p, id);
      G.castSfx('relic', p.x, p.y);
      G.castFx('d_ray', p.x, p.y, { color: RAR[G.relics[id].rarity] });
      say(`${p.name} receives ${G.relics[id].name}`);
    } else {
      G.dropLoot(p.x, p.y, { gold: 30 });
    }
  };
  // per:1 = once per player, else total uses for the party. can(p,o) returns a refusal line or ''
  const SH = (G.shrines = {
    blood: {
      name: 'Shrine of the Pinprick',
      desc: 'Pay 3 health for a relic',
      col: '#ff4a6a',
      per: 1,
      can: p => need(3, p),
      use(p) {
        pay(p, 3);
        gift(p, 2);
      },
    },
    greed: {
      name: 'Shrine of the Open Palm',
      desc: () => `Offer ${price(25)} gold. It might give something back`,
      col: '#ffc83a',
      n: 3,
      can: p => gold(price(25), p),
      use(p, o) {
        G.addGold(-price(25), p);
        const w = R.f();
        if (w < 0.3) {
          gift(p, 2);
          return;
        }
        if (w < 0.6) {
          G.dropLoot(o.x, o.y + 20, { heart: 2, key: 1 });
          say('The palm offers small comforts');
        } else {
          G.castSfx('wrong', o.x, o.y);
          say('The palm closes. How rude', '#a89ab0');
        }
      },
    },
    war: {
      name: 'Shrine of the Clenched Fist',
      desc: 'Fight an elite here and now for a gilded chest',
      col: '#ff8a2a',
      n: 1,
      use(p, o) {
        const r = o.room;
        G.start(
          (function* () {
            yield* seal(r);
            elite(r, Math.min(2, 1 + (N() > 1)), 0.55);
            if (NP() > 1) elite(r, 1, 0.4);
            yield 1;
            yield* until(r);
            open(r);
            G.spawnReward(r, o.x, o.y + 44, 2);
          })(),
        );
      },
    },
    coin: {
      name: 'Shrine of the Flipped Coin',
      desc: 'Double your gold (up to +60), or lose half',
      col: '#ffe07a',
      n: 1,
      can: p => (p.gold >= 10 ? '' : 'The coin wants higher stakes'),
      use(p, o) {
        if (R.chance(0.52)) {
          G.addGold(Math.min(60, p.gold), p);
          G.castSfx('coin', o.x, o.y);
          G.castFx('d_ray', o.x, o.y);
          say('Heads! Your purse swells');
        } else {
          G.addGold(-Math.floor(p.gold / 2), p);
          G.castSfx('wrong', o.x, o.y);
          say('Tails. The house thanks you', '#a89ab0');
        }
      },
    },
    glass: {
      name: 'Shrine of the Glass Oath',
      desc: '+35% damage but -3 max health for 4 minutes',
      col: '#9fe8ff',
      per: 1,
      can: p => need(3, p),
      use(p) {
        G.buffPlayer(p, 'd_glass', 240);
        G.castSfx('buff', p.x, p.y);
      },
    },
    stone: {
      name: 'Shrine of the Slow Stone',
      desc: 'Shield and 40% chance to blunt hits, but 8% slower, 4 minutes',
      col: '#c8bca8',
      per: 1,
      use(p) {
        G.buffPlayer(p, 'd_stone', 240);
        G.shieldPlayer(p, 4);
        G.castSfx('shield', p.x, p.y);
      },
    },
    swap: {
      name: 'Shrine of the Fair Trade',
      desc: 'Give up a random relic for a stronger one',
      col: '#c98aff',
      per: 1,
      can: p => (G.loose(p).length ? '' : 'You have nothing it wants'),
      use(p) {
        const id = R.pick(G.loose(p));
        G.cast('d_unrelic', p.id, id);
        say(`${p.name} gives up ${G.relics[id].name}…`, '#c98aff');
        gift(p, 3);
      },
    },
    eye: {
      name: 'Shrine of the Lidless Eye',
      desc: 'Pay 1 health to see the whole floor, secrets too',
      col: '#6af0b0',
      n: 1,
      can: p => need(1, p),
      use(p) {
        pay(p, 1);
        G.cast('d_reveal');
        G.castSfx('secret', p.x, p.y);
      },
    },
    wrath: {
      name: 'Shrine of the Loud Bell',
      desc: 'Everyone is fully healed. The next fight hears about it',
      col: '#ff9ad0',
      n: 1,
      use(p, o) {
        for (const q of G.alive()) G.healPlayer(q, 99);
        G.floor.data.wrath = 1;
        G.castSfx('bell', o.x, o.y);
        G.shake(6);
        say('Something heard that', '#ff9ad0');
      },
    },
    key: {
      name: 'Shrine of the Hungry Lock',
      desc: 'Feed it a key for two relics to choose from',
      col: '#e0b05a',
      n: 1,
      can: () => (G.run.keys > 0 ? '' : 'It only eats keys'),
      use(p, o) {
        G.addKeys(-1);
        offer(o.room, o.x, o.y + 42, 2, 2);
      },
    },
    haste: {
      name: 'Shrine of Borrowed Time',
      desc: 'Pay 2 health: faster feet and hands for 4 minutes',
      col: '#ffd86a',
      per: 1,
      can: p => need(2, p),
      use(p) {
        pay(p, 2);
        G.buffPlayer(p, 'd_quick', 240);
        G.castSfx('buff', p.x, p.y);
      },
    },
  });
  const GLYPH = {
    blood: [
      [3, 1, 2, 2],
      [2, 3, 4, 3],
      [3, 6, 2, 1],
    ],
    greed: [
      [1, 3, 6, 4],
      [1, 1, 1, 2],
      [3, 0, 1, 3],
      [5, 0, 1, 3],
      [7, 2, 1, 2],
    ],
    war: [
      [1, 1, 6, 4],
      [2, 5, 4, 2],
    ],
    coin: [
      [2, 0, 4, 1],
      [1, 1, 6, 5],
      [2, 6, 4, 1],
    ],
    glass: [
      [1, 0, 6, 1],
      [2, 1, 4, 2],
      [3, 3, 2, 3],
      [1, 6, 6, 1],
    ],
    stone: [
      [2, 1, 4, 1],
      [1, 2, 6, 4],
      [0, 6, 8, 1],
    ],
    swap: [
      [1, 1, 5, 1],
      [5, 0, 1, 3],
      [2, 5, 5, 1],
      [2, 4, 1, 3],
    ],
    eye: [
      [2, 1, 4, 1],
      [0, 2, 3, 2],
      [5, 2, 3, 2],
      [2, 4, 4, 1],
      [3, 2, 2, 2],
    ],
    wrath: [
      [3, 0, 2, 1],
      [2, 1, 4, 3],
      [1, 4, 6, 1],
      [3, 6, 2, 1],
    ],
    key: [
      [1, 1, 3, 3],
      [3, 3, 4, 1],
      [6, 4, 1, 2],
      [4, 4, 1, 1],
    ],
    haste: [
      [3, 0, 3, 2],
      [2, 2, 3, 1],
      [3, 3, 3, 1],
      [2, 4, 2, 3],
    ],
  };
  const spent = (o, p) => (SH[o.s.k].per ? has(o.s.by, p) : o.s.n >= SH[o.s.k].n);
  G.objTypes.d_shrine = {
    r: 11,
    solid: true,
    blockShot: true,
    light: 52,
    label: (o, p) => {
      const k = SH[o.s.k];
      if (spent(o, p) || (o.room && o.room.state === 'active')) return false;
      return `Pray|${k.name}|${typeof k.desc === 'function' ? k.desc() : k.desc}`;
    },
    use(o, p) {
      const k = SH[o.s.k];
      if (spent(o, p) || o.room.state === 'active') return;
      const no = k.can ? k.can(p, o) : '';
      if (no) {
        G.castSfx('deny', o.x, o.y);
        say(no, '#ff9a9a');
        return;
      }
      G.setObj(o, { by: o.s.by + p.id + ',', n: o.s.n + 1 });
      G.castFx('d_ray', o.x, o.y - 6, { color: k.col });
      k.use(p, o);
    },
    draw(c, o) {
      const k = SH[o.s.k];
      const on = !G.locals().every(p => spent(o, p));
      const x = Math.round(o.dx);
      const y = Math.round(o.dy);
      if (on) G.glow(c, x, y - 12, 26, k.col, 0.3 + 0.08 * Math.sin(o.t * 3));
      G.draw(c, 'd_shrine', on ? 0 : 1, x, y);
      c.fillStyle = on ? k.col : '#4a4458';
      const b = on ? Math.round(Math.sin(o.t * 2.4)) : 0;
      for (const [a, q, w, h] of GLYPH[o.s.k]) c.fillRect(x - 4 + a, y - 16 + q + b, w, h);
      if (on && G.frame % 14 === 0) {
        G.part({ x: x + (Math.random() - 0.5) * 18, y: y - 4, vy: -20, life: 0.9, col: k.col });
      }
    },
  };
  // ---------- rest
  const party = (o, p, extra) => {
    for (const q of G.objs.slice()) {
      if (q.s.g === o.s.g) G.setObj(q, { by: q.s.by + p.id + ',' });
    }
  };
  G.objTypes.d_fire = {
    r: 9,
    solid: true,
    light: 110,
    label: (o, p) => (has(o.s.by, p) ? false : 'Rest|Campfire|Recover half your health (or use the whetstone instead)'),
    use(o, p) {
      if (has(o.s.by, p)) return;
      party(o, p);
      G.healPlayer(p, Math.ceil(p.maxHp / 2));
      G.castSfx('heal', p.x, p.y);
      G.castFx('d_ray', o.x, o.y, { color: '#ff9a34' });
    },
    draw(c, o) {
      G.glow(c, o.dx, o.dy - 6, 40, '#ff9a34', 0.3 + 0.05 * Math.sin(o.t * 9));
      G.draw(c, 'd_fire', o.t * 8, o.dx, o.dy);
      if (G.frame % 9 === 0) {
        G.part({
          x: o.dx + (Math.random() - 0.5) * 8,
          y: o.dy - 12,
          vy: -34,
          vx: (Math.random() - 0.5) * 10,
          life: 1,
          col: '#ffb45a',
        });
      }
    },
  };
  G.objTypes.d_whet = {
    r: 8,
    solid: true,
    light: 24,
    label: (o, p) =>
      has(o.s.by, p) ? false : 'Sharpen|Whetstone|+20% damage for 5 minutes (or rest at the fire instead)',
    use(o, p) {
      if (has(o.s.by, p)) return;
      party(o, p);
      G.buffPlayer(p, 'd_edge', 300);
      G.castSfx('buff', p.x, p.y);
      G.castFx('spark', o.x, o.y - 6);
      G.castFx('d_ray', p.x, p.y, { color: '#dfe8f4' });
    },
    draw(c, o) {
      G.draw(c, 'd_whet', 0, o.dx, o.dy);
      if (G.frame % 70 < 4) {
        c.fillStyle = '#fff';
        c.fillRect((o.dx + 7) | 0, (o.dy - 12) | 0, 3, 1);
        c.fillRect((o.dx + 8) | 0, (o.dy - 13) | 0, 1, 3);
      }
    },
  };
  G.objTypes.d_spring = {
    r: 12,
    solid: true,
    light: 50,
    label: (o, p) => (has(o.s.by, p) ? false : 'Drink|Heartspring|Restore all health and gain a shield'),
    use(o, p) {
      if (has(o.s.by, p)) return;
      G.setObj(o, { by: o.s.by + p.id + ',' });
      G.healPlayer(p, 99);
      G.shieldPlayer(p, 2);
      G.castSfx('splash', o.x, o.y);
      G.castFx('d_ray', p.x, p.y, { color: '#ff7a9a' });
    },
    draw(c, o) {
      G.glow(c, o.dx, o.dy - 2, 26, '#ff5a8a', 0.28);
      G.draw(c, 'd_spring', o.t * 5, o.dx, o.dy);
    },
  };
  /** drifting mote that betrays an illusory wall (all machines, visual only) */
  G.objTypes.d_mote = {
    r: 1,
    flat: true,
    tick(o, dt) {
      if (G.frame % 170 === o.id % 170 && G.locals().some(p => G.dist(p.x, p.y, o.x, o.y) < 110)) {
        for (let i = 0; i < 3; i++) {
          G.part({
            x: o.x + (Math.random() - 0.5) * 20,
            y: o.y + (Math.random() - 0.5) * 20,
            vx: o.s.vx * 12,
            vy: o.s.vy * 12 - 3,
            life: 1.4,
            col: '#b7a8e8',
          });
        }
      }
    },
    draw() {},
  };

  // ============================================================ SETUP (floor populated by host) & ENTRY
  const S = (G.roomSetup = {
    treasure(r) {
      const c = G.roomCenter(r);
      offer(r, c.x, c.y - 6, 3, 2, { exact: 1, cursed: R.chance(0.12) });
    },
    shop(r) {
      const c = G.roomCenter(r);
      const top = r.y * 16;
      G.addObj('d_rug', c.x, c.y + 14, {}, r);
      G.addObj('d_keeper', c.x, top + 26, { say: '' }, r);
      G.addObj('d_counter', c.x, top + 42, {}, r);
      for (const k of [-27, -9, 9, 27]) G.addObj('d_post', c.x + k, top + 40, {}, r);
      const used = [];
      const W = [];
      for (let i = 0; i < 1; i++) {
        const w = ware(used);
        if (w) {
          used.push(w.rel);
          W.push(w);
        }
      }
      if (!W.length) W.push({ k: 'ward', p: price(30) });
      W.push({ k: R.chance(0.25) ? 'ward' : 'heart', p: price(42) }, { k: 'key', p: price(20) });
      if (used.length) W.push({ k: 'roll', p: price(12) });
      W.forEach((w, i) => G.addObj('d_ware', c.x + (i - (W.length - 1) / 2) * 31, c.y + 12, w, r));
      const q = place(r, c.x + (R.chance(0.5) ? 1 : -1) * Math.min(86, r.w * 8 - 26), c.y - 8, 13);
      G.addObj('d_forge', q.x, q.y, {}, r);
    },
    shrine(r) {
      const c = G.roomCenter(r);
      const PAY = ['blood', 'greed', 'key'];
      const L = R.shuffle(Object.keys(SH).filter(k => k !== 'swap' || G.players.some(p => p.relics.length > 1)));
      const k = [L[0], L.slice(1).find(q => !(PAY.includes(q) && PAY.includes(L[0])))];
      for (const [i, s] of [
        [0, -1],
        [1, 1],
      ]) {
        G.addObj('d_shrine', c.x + s * 38, c.y - 14, { k: k[i], by: ',', n: 0 }, r);
      }
    },
    rest(r) {
      const c = G.roomCenter(r);
      const g = G.newId();
      G.addObj('d_fire', c.x, c.y, { g, by: ',' }, r);
      G.addObj('d_whet', c.x + 46, c.y - 12, { g, by: ',' }, r);
    },
    secret(r) {
      const c = G.roomCenter(r);
      const w = R.i(0, 4);
      const at = (t, s, dx = 0) => G.addObj(t, c.x + dx, c.y - 4, s, r);
      if (w === 0) {
        at('d_chest', { k: 1, t: 2 });
      } else if (w === 1) {
        at('d_chest', { k: 0, t: 1 });
        G.dropLoot(c.x, c.y + 14, { gold: 26 * goldMul(), key: 1 });
      } else if (w === 2) {
        at('d_spring', { by: ',' });
      } else if (w === 3) {
        offer(r, c.x, c.y - 4, 2, 2, { cursed: true, exact: 1 });
      } else {
        at('d_shrine', { k: R.pick(['blood', 'greed', 'glass', 'eye', 'key', 'haste']), by: ',', n: 0 });
      }
    },
    supersecret(r) {
      const c = G.roomCenter(r);
      offer(r, c.x, c.y - 4, 2, 3, { exact: 1 });
      G.dropLoot(c.x, c.y + 14, { gold: 20 * goldMul(), heart: 1, key: 1 });
      for (const d of r.doors) {
        const h = G.floor.rooms[d.to];
        const q = h.doors.find(k => k.to === r.id);
        if (q) {
          G.addObj(
            'd_mote',
            q.x * 16 + (q.dir % 2 ? 16 : 8),
            q.y * 16 + (q.dir % 2 ? 8 : 16),
            { vx: [-1, 0, 1, 0][q.dir], vy: [0, -1, 0, 1][q.dir] },
            h,
          );
        }
      }
    },
    boss() {
      // last setup call hides the floor's lever
      if (!R.chance(0.6)) return;
      const L = G.objs.filter(o => o.type === 'd_pot' && o.room && o.room.type === 'combat');
      if (L.length) {
        const o = R.pick(L);
        G.setObj(o, { lev: 1, v: 3 });
      }
    },
  });
  const ENTER = { combat, elite: eliteRoom, miniboss: miniRoom, boss: bossRoom, puzzle: puzzleRoom };
  const HELLO = { secret: 'You found a secret room!', supersecret: 'That wall was lying to you!' };
  function enter(r, p) {
    r.entered = true;
    const f = ENTER[r.type];
    setState(r, f ? r.state : 'clear', 'roomEnter');
    if (HELLO[r.type]) {
      say(HELLO[r.type]);
      G.castSfx('secret', p.x, p.y);
    }
    if (r.type === 'shop') {
      chat(r, CHAT);
    }
    if (f && r.state !== 'clear') G.start(f(r, p));
  }
  G.on('secretOpen', (x, y) => {
    if (G.isHost()) {
      G.castSfx('secret', x * 16, y * 16);
    }
  });
  /** loitering is noticed: anyone who stays on one spot in a live fight gets a marked, dodgeable strike */
  function loiter(dt) {
    for (const p of G.alive()) {
      const r = G.roomAt(p.x, p.y);
      const o = p.camp || (p.camp = { x: p.x, y: p.y, t: 0 });
      if (
        !r ||
        r.state !== 'active' ||
        r.type === 'puzzle' ||
        G.dist(p.x, p.y, o.x, o.y) > 20 ||
        !G.enemyList.some(e => e.room === r && !(e.spawnT > 0))
      ) {
        o.x = p.x;
        o.y = p.y;
        o.t = 0;
        continue;
      }
      if ((o.t += dt) > 2.4) {
        o.t = 1;
        G.strike({
          team: 'e',
          shape: 'circle',
          x: Math.round(p.x),
          y: Math.round(p.y),
          r: 24,
          delay: 0.85,
          dmg: 1,
          style: 'void',
          color: '#c08aff',
          src: 'standing still',
          sfx: 'explode',
        });
      }
    }
  }
  /** a friend who is in a room that is under way: whoever is outside may travel in to join them, as they may walk in through its shut doors. The one nearest its middle, standing if possible */
  G.friendIn = (p, r) => {
    const m = G.roomCenter(r);
    const k = q => (q.downed ? 1e4 : 0) + G.dist(q.x, q.y, m.x, m.y);
    return G.players.filter(q => q !== p && !q.dead && G.inRoom(r, q.x, q.y, 5)).sort((a, b) => k(a) - k(b))[0] || null;
  };
  /** quick travel from the map: any room somebody has visited, unless you are in a fight; into a fight only if a friend is in it. G.canWarp(p, room) -> true | reason. Call G.warp(p, room) on the player's machine. */
  G.canWarp = (p, r) => {
    if (r && p.local && G.dev.on()) {
      return p.downed || p.dead ? 'Not while down' : G.roomAt(p.x, p.y) === r ? 'You are here' : true;
    }
    if (!r || !r.seen || !(r.visited || r.entered || r.state === 'clear' || r.type === 'start')) {
      return 'Not found yet';
    }
    if (p.downed || p.dead) return 'Not while down';
    const h = G.roomAt(p.x, p.y);
    if (h && h.state === 'active' && h.type !== 'puzzle') return 'Not during a fight';
    if (r.state === 'active' && r.type !== 'puzzle' && h !== r && !G.friendIn(p, r)) {
      return 'That room is sealed';
    }
    if (G.tileAt(p.x, p.y) === T.PIT) return 'Not from here';
    return h === r ? 'You are here' : true;
  };
  G.warp = (p, r) => {
    if (G.canWarp(p, r) === true) G.toHost('warp', p.id, r.id);
  };
  G.rpc.warp = (pid, rid) => {
    const p = G.player(pid);
    const r = G.floor && G.floor.rooms[rid];
    if (!G.isHost() || !p || !r || G.canWarp(p, r) !== true) return;
    const m = G.roomCenter(r);
    const w = r.state === 'active' && r.type !== 'puzzle' && G.friendIn(p, r);
    const q = (w && place(r, w.x, w.y, 6)) || place(r, m.x, m.y + 18, 6);
    if (!q) return;
    const x = Math.round(q.x);
    const y = Math.round(q.y);
    G.castFx('d_poof', p.x, p.y);
    if (p.local) {
      G.rpc.d_tp(p.id, x, y, w ? 1.5 : 0);
    } else {
      G.toOwner(p, 'd_tp', p.id, x, y, w ? 1.5 : 0);
    }
    G.castFx('d_poof', x, y);
    G.castSfx('teleport', x, y);
  };
  G.rpc.warp.guest = (a, pid) => a[0] === pid;
  G.on('roomEnter', r => {
    r.visited = true;
    if (G.floor.seen) G.revealRoom(r);
  }); // found by one, on everybody's map
  G.updateRooms = dt => {
    loiter(dt);
    if (goNext) {
      const f = goNext;
      goNext = null;
      if (f === G.floor && G.state === 'play') {
        G.nextFloor();
        return;
      }
    }
    if (G.state !== 'play') return;
    for (const p of G.alive()) {
      const r = G.roomAt(p.x, p.y);
      if (
        r &&
        !r.entered &&
        ((G.inRoom(r, p.x, p.y, 15) && !(p.dashT > 0)) ||
          (r.data && (r.lin = (r.lin || 0) + dt) > 1.2 && G.inRoom(r, p.x, p.y, 9)))
      ) {
        enter(r, p);
      }
    }
  };
}

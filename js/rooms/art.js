// Rooms — what stands in rooms, painted.
'use strict';
{
  const kit = (G.kits.rooms = {});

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

  // used by the other files of this group
  Object.assign(kit, { R, N, NP });
}

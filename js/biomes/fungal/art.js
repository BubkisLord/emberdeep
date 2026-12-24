// Fungal Hollow — tiles, props, bullets and scenery.
'use strict';
{
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const { NOOUT, ball, kind, pool, breakable } = kit;
  const SKY = '#7ad8ff';
  const shared = (G.kits.fungal = {});

  // =====================================================================================================
  //  FUNGAL HOLLOW — indigo dark, magenta and cyan glow, bounce caps, slow spore clouds, amber sting-mire
  // =====================================================================================================

  const MG = ['#5a1058', '#b82a94', '#f45ec4', '#ffd0f0'];
  const CY = ['#0e4a5e', '#1e8ea0', '#4fe0dc', '#d8fff4'];
  const ST = ['#6a5478', '#a894b0', '#dccfda', '#ffffff'];
  const IN = ['#1a1236', '#33245e', '#54408c', '#8a74c4'];
  // cap(): the shared mushroom silhouette
  const cap = (px, cx, cy, rx, ry, r, spots = [], sc = r[3]) => {
    for (let y = 0; y <= ry; y++) {
      const hw = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
      px(cx - hw, cy - y, hw * 2, 1, y < ry * 0.25 ? r[0] : r[1]);
      if (y > ry * 0.25) px(cx - hw + 1, cy - y, Math.max(1, hw * 0.9), 1, y > ry * 0.5 ? r[2] : r[1]);
    }
    px(cx - rx + 1, cy + 1, rx * 2 - 2, 1, r[0]);
    for (const [x, y, w = 2] of spots) {
      px(cx + x, cy - y, w, Math.max(1, w - 1), sc);
    }
  };
  G.paint(
    'fungal_floor',
    16,
    16,
    6,
    (px, f) => {
      px(0, 0, 16, 16, '#241c42');
      const R = G.rng(f * 77 + 5);
      for (let i = 0; i < 16; i++) {
        px(R.i(0, 15), R.i(0, 15), R.i(1, 3), 1, R.pick(['#2b224e', '#1e1738', '#2b224e', '#302658']));
      }
      if (f === 1) {
        px.line(0, 10, 6, 7, '#4a3a80');
        px.line(6, 7, 11, 9, '#4a3a80');
        px.line(11, 9, 15, 5, '#4a3a80');
        px.line(6, 7, 7, 2, '#3c2f6a');
      }
      if (f === 2) {
        px.line(4, 0, 6, 6, '#4a3a80');
        px.line(6, 6, 3, 15, '#4a3a80');
        px.line(6, 6, 13, 10, '#3c2f6a');
        px(6, 6, 1, 1, '#4fe0dc');
      }
      if (f === 3) {
        px.ell(8, 9, 5, 3, '#1c3a50');
        px.ell(7, 8, 3, 1, '#24506a');
        px(4, 6, 1, 1, '#1e8ea0');
        px(11, 7, 1, 1, '#1e8ea0');
      }
      if (f === 4) {
        for (const [x, y] of [
          [3, 4],
          [10, 3],
          [6, 11],
          [12, 12],
        ]) {
          px(x, y, 3, 2, '#1a1434');
          px(x, y, 3, 1, '#3a2e68');
        }
      }
    },
    NOOUT,
  );
  G.paint(
    'fungal_top',
    16,
    16,
    4,
    (px, f) => {
      px(0, 0, 16, 16, '#120c26');
      const R = G.rng(f * 31 + 9);
      for (let i = 0; i < 12; i++) px(R.i(0, 14), R.i(0, 15), 2, 1, R.pick(['#1a1236', '#0e081e']));
      if (f === 1) {
        px(5, 6, 3, 2, '#3a1048');
        px(6, 5, 1, 1, '#5a1058');
      }
      if (f === 2) {
        px(10, 9, 2, 1, '#0e4a5e');
        px(4, 4, 1, 1, '#1e8ea0');
      }
    },
    NOOUT,
  );
  G.paint(
    'fungal_face',
    16,
    16,
    7,
    (px, f) => {
      px(0, 0, 16, 16, '#2a1e4e');
      px(0, 0, 16, 2, '#1e6a72');
      for (let x = 0; x < 16; x++) {
        const l = 2 + (((x * 7 + f * 3) % 5) >> 1);
        px(x, 2, 1, l - 1, '#1a5560');
        if (x % 3 === 0) px(x, 1 + l, 1, 1, '#4fe0dc');
      }
      for (let j = 5; j < 13; j += 3) {
        for (let x = 0; x < 16; x += 5) {
          px(x + ((j * 3) % 5), j, 3, 2, '#3a2c68');
          px(x + ((j * 3) % 5), j, 3, 1, '#4c3c80');
        }
      }
      px(0, 13, 16, 3, '#160e2c');
      px(0, 13, 16, 1, '#1e1640');
      const shelf = (x, y, w, r) => {
        px(x + 1, y - 1, w - 2, 1, r[2]);
        px(x, y, w, 1, r[1]);
        px(x, y + 1, w, 1, r[3]);
        px(x + 1, y + 2, w - 2, 1, r[0]);
      };
      if (f === 1) {
        shelf(1, 6, 7, MG);
        shelf(7, 10, 8, MG);
      }
      if (f === 2) {
        shelf(5, 5, 9, CY);
        shelf(2, 9, 6, CY);
      }
      if (f === 3) {
        for (const [x, y] of [
          [4, 6],
          [10, 5],
          [7, 10],
        ]) {
          px.disc(x, y, 2, '#1e8ea0');
          px(x - 1, y - 1, 2, 2, '#d8fff4');
        }
      }
      if (f === 4) {
        px.line(4, 2, 3, 12, '#54408c');
        px.line(4, 6, 9, 13, '#54408c');
        px.line(12, 2, 11, 12, '#54408c');
      }
      if (f === 5) {
        shelf(3, 8, 10, MG);
        px(5, 7, 1, 1, '#fff');
        px(9, 7, 1, 1, '#fff');
      }
    },
    NOOUT,
  );
  G.paint(
    'fungal_pit',
    16,
    16,
    3,
    (px, f) => {
      px(0, 0, 16, 16, '#07040f');
      if (f === 1) {
        px(5, 8, 1, 1, '#1e8ea0');
        px(11, 12, 1, 1, '#5a1058');
      }
      if (f === 2) {
        px(9, 10, 2, 1, '#0e4a5e');
        px(3, 13, 1, 1, '#1e8ea0');
      }
    },
    NOOUT,
  );
  pool('fungal_mire', 3, ['#b8560c', '', '#5a2408', '#ffd04a', '#8a3a08'], (px, f, ins) => {
    const pts = [
      [4, 5],
      [10, 9],
      [6, 12],
      [12, 4],
    ];
    pts.forEach(([x, y], i) => {
      const s = (i + f) % 3;
      if (!ins(x + 1, y + 1) || !ins(x - 1, y - 1)) return;
      if (s === 0) px(x, y, 1, 1, '#ffd04a');
      if (s === 1) {
        px(x - 1, y - 1, 3, 3, '#e08a1a');
        px(x - 1, y - 1, 2, 1, '#fff8c0');
      }
      if (s === 2) {
        px(x - 1, y, 1, 1, '#ffd04a');
        px(x + 1, y - 1, 1, 1, '#ffd04a');
        px(x, y + 1, 1, 1, '#ffd04a');
      }
    });
  });
  G.paint(
    'fungal_bounce',
    16,
    18,
    3,
    (px, f) => {
      const q = [0, 3, -2][f];
      px.ell(8, 14, 7, 3, 'rgba(0,0,0,.4)');
      px(5, 11, 6, 5, '#a894b0');
      px(5, 11, 2, 5, '#dccfda');
      const cy = 9 + q * 0.6;
      const ry = 7 - q;
      px.ell(8, cy, 8 + q * 0.2, ry, CY[0]);
      px.ell(8, cy - 0.6, 7, ry - 1, CY[1]);
      px.ell(7, cy - 1, 5, ry * 0.6, CY[2]);
      for (const [x, y] of [
        [4, -2],
        [9, -3],
        [11, 1],
        [6, 2],
      ])
        px(x, cy + (y * ry) / 7, 2, 1, '#d8fff4');
    },
    { outline: DARK, ox: 1, oy: 3 },
  );
  G.paint(
    'fungal_low',
    16,
    16,
    2,
    (px, f) => {
      px.ell(8, 12, 7, 3, DARK);
      if (f) {
        px(5, 8, 6, 6, ST[0]);
        px(5, 8, 3, 6, ST[1]);
        px(6, 7, 4, 1, ST[2]);
        ball(px, 8, 7, 6, 3, ['#33245e', '#54408c', '#8a74c4', '#c8b8f0']);
        px(5, 6, 5, 1, '#33245e');
      } else {
        ball(px, 8, 8, 7, 6, IN);
        px(3, 5, 3, 1, '#1e8ea0');
        px(8, 4, 4, 1, '#4fe0dc');
        px(9, 8, 3, 1, '#1e8ea0');
      }
    },
    NOOUT,
  );
  G.paint(
    'fungal_crack',
    16,
    16,
    1,
    px => {
      px.line(8, 1, 6, 6, '#0a0516');
      px.line(6, 6, 10, 9, '#0a0516');
      px.line(10, 9, 8, 13, '#0a0516');
      px.line(6, 6, 2, 8, '#0a0516');
      px(6, 5, 2, 3, '#0a0516');
      px(7, 6, 1, 1, '#f45ec4');
      px(9, 9, 1, 1, '#f45ec4');
    },
    NOOUT,
  );
  G.paint(
    'fungal_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#1a1236');
      for (let i = 0; i < 5; i++) {
        px(i * 3.4, 0, 2, 16, '#54408c');
        px(i * 3.4, 0, 1, 16, '#8a74c4');
      }
      px.line(0, 4, 15, 11, '#33245e', 2);
      px.line(0, 12, 15, 5, '#33245e', 2);
      ball(px, 8, 8, 4, 4, MG);
      px(6, 6, 2, 1, '#fff');
    },
    NOOUT,
  );
  const DEC = [
    px => {
      cap(px, 5, 8, 3, 3, MG, [[-1, 2, 1]]);
      px(4, 10, 2, 3, ST[1]);
      cap(px, 11, 11, 2, 2, MG);
      px(10, 13, 2, 2, ST[1]);
    },
    px => {
      cap(px, 8, 7, 4, 4, CY, [
        [-2, 2],
        [1, 1, 1],
      ]);
      px(7, 9, 2, 5, ST[1]);
      px(7, 9, 1, 5, ST[2]);
    },
    px => {
      for (const [x, y] of [
        [4, 6],
        [7, 9],
        [11, 7],
        [9, 12],
        [5, 12],
      ]) {
        px(x, y, 2, 1, '#4fe0dc');
        px(x, y + 1, 1, 2, '#54408c');
      }
    },
    px => {
      for (const [x, h] of [
        [3, 5],
        [6, 8],
        [9, 6],
        [12, 4],
      ]) {
        px.line(x, 14, x + 1, 14 - h, '#1a5560');
        px(x + 1, 14 - h, 1, 1, '#4fe0dc');
      }
    },
    px => {
      px.ell(8, 10, 5, 2, '#1a1434');
      ball(px, 6, 9, 3, 2, IN);
      ball(px, 11, 11, 2, 2, IN);
    },
    px => {
      cap(
        px,
        8,
        9,
        5,
        3,
        ['#33245e', '#54408c', '#8a74c4', '#c8b8f0'],
        [
          [-3, 1, 1],
          [1, 2, 1],
        ],
      );
      px(7, 11, 3, 3, ST[0]);
    },
  ];
  DEC.forEach((fn, i) => G.paint('fungal_decor' + i, 16, 16, 1, fn, NOOUT));
  // ---- props ----
  G.paint(
    'fungal_puff',
    16,
    15,
    2,
    (px, f) => {
      px.ell(8, 13, 5, 1, '#33245e');
      ball(px, 8, 8, 6.5 + f * 0.5, 6 - f * 0.4, ['#3a5a7a', SKY, '#c8f4ff', '#ffffff']);
      px(7, 1 + f, 3, 2, '#1a3a5a');
      px(4, 8, 2, 1, '#3a8ab0');
      px(10, 6, 2, 1, '#3a8ab0');
      px(8, 11, 2, 1, '#3a8ab0');
    },
    { oy: 10 },
  );
  G.paint(
    'fungal_lantern',
    26,
    34,
    2,
    (px, f) => {
      px(11, 14, 4, 17, ST[1]);
      px(11, 14, 2, 17, ST[2]);
      px(14, 14, 1, 17, ST[0]);
      px(9, 29, 8, 3, ST[0]);
      px(9, 29, 4, 2, ST[1]);
      cap(px, 13, 13, 12, 11, MG, [
        [-7, 4, 3],
        [-2, 8, 3],
        [4, 4, 3],
        [1, 2, 2],
      ]);
      for (let i = 0; i < 9; i++) px(3 + i * 2.4, 14, 1, 2 + ((i + f) % 2), '#ffd0f0');
    },
    { oy: 28 },
  );
  G.paint(
    'fungal_sac',
    16,
    17,
    2,
    (px, f) => {
      px(6, 12, 4, 4, ST[0]);
      ball(px, 8, 8 - f * 0.5, 6, 6 + f * 0.5, CY);
      px.line(5, 4, 4, 11, '#0e4a5e');
      px.line(9, 3, 10, 12, '#0e4a5e');
      px(6, 6, 2, 2, '#ffd04a');
      px(10, 8, 1, 2, '#ffd04a');
    },
    { oy: 12 },
  );
  const cloud = (x, y, r = 30, dur = 4) =>
    G.strike({ team: 'e', shape: 'circle', x, y, r, active: dur, dmg: 0, slowMul: 0.5, style: 'ice', color: SKY });
  breakable('fungal_puff', {
    hp: 1,
    cols: ['#c8f4ff', SKY, '#fff'],
    sfx: 'poison',
    loot: 0,
    draw: (c, q, x, y) => G.draw(c, 'fungal_puff', q.t * 2, x, y),
    burst: q => cloud(q.x, q.y, 36, 5),
  });
  breakable('fungal_sac', {
    cols: ['#4fe0dc', '#ffd04a', '#1e8ea0'],
    sfx: 'splash',
    loot: 0.4,
    light: 22,
    draw: (c, q, x, y) => G.draw(c, 'fungal_sac', q.t * 2.4, x, y),
  });
  G.objTypes.fungal_lantern = {
    r: 6,
    solid: true,
    light: 74,
    draw: (c, o) => G.draw(c, 'fungal_lantern', G.time * 2, o.dx, o.dy),
  };
  G.fxTypes.fungal_spores = (x, y, o) =>
    G.burst(x, y, o.n || 14, o.cols || ['#ffd04a', '#fff8c0', '#f45ec4'], o.s || 60, 0.9, { drag: 2, grav: -10 });
  // ---- bullets ----
  kind(
    'fungal_spore',
    12,
    12,
    2,
    (px, f) => {
      px.disc(6, 6, 5.5, DARK);
      px.disc(6, 6, 4.5, '#ff9a1a');
      px.disc(6, 6, 3.4, '#ffe04a');
      px(4 + f, 4, 2, 2, '#fff');
      px(7, 7 - f, 1, 1, '#c85a0a');
      px(5, 8, 1, 1, '#c85a0a');
    },
    { r: 3.2, fps: 5 },
  );
  kind(
    'fungal_seed',
    12,
    8,
    1,
    px => {
      px.ell(6, 4, 6, 4, DARK);
      px.ell(6, 4, 5, 2.6, '#ff6a3a');
      px.ell(7, 4, 3.4, 1.8, '#ffe0a0');
      px(8, 3, 2, 1, '#fff');
    },
    { r: 2.6, orient: true },
  );
  kind(
    'fungal_glob',
    20,
    20,
    2,
    (px, f) => {
      px.disc(10, 10, 9.5, DARK);
      px.ell(10, 10, 8.5 - f * 0.5, 8 + f * 0.5, '#ff8a1a');
      px.ell(9, 9, 6.5, 6, '#ffd04a');
      px.ell(8, 7, 3, 2, '#fffbe0');
      px(13, 12, 2, 2, '#c85a0a');
      px(8, 14, 2, 1, '#c85a0a');
    },
    { r: 6.5, fps: 5 },
  );

  // used by the other files of this group
  Object.assign(shared, { DEC, cloud });
}

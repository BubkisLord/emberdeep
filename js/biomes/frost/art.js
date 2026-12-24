// Frostbound Vault — tiles, props, bullets and scenery.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, pg, ball, art, tile, speck, bk, dot, held, breakable } = kit;

  // ############################################################ FROSTBOUND VAULT ############################################################

  const I = ['#1a1c52', '#2f3a86', '#4b62b4', '#7596d8', '#a9cbf0', '#e2f5ff']; // ice ramp (indigo → white)
  const N = ['#171338', '#262257', '#3a3a7c', '#5a63a8']; // indigo cloth/fur
  const SN = ['#7f9cd2', '#a9c6ea', '#d3e8f8', '#ffffff']; // snow
  // ---------- tiles
  tile('frost_floor', 7, (px, f, x) => {
    const R = G.rng('ff' + f);
    px(0, 0, 16, 16, '#5a72ac');
    px(0, 0, 16, 1, '#7690c6');
    px(0, 0, 1, 16, '#6c86be');
    px(0, 15, 16, 1, '#435792');
    px(15, 0, 1, 16, '#4a5f9b');
    speck(px, R, 5, ['#637cb6', '#526aa3'], 2);
    if (f === 1) {
      px(0, 7, 16, 1, '#435792');
      px(0, 8, 16, 1, '#6c86be');
      px(7, 8, 1, 8, '#435792');
    }
    if (f === 2) {
      px.line(3, 2, 7, 7, '#40548e');
      px.line(7, 7, 6, 12, '#40548e');
      px.line(7, 7, 12, 9, '#4a5f9b');
      px(4, 2, 1, 1, '#8ba6d8');
    }
    if (f === 3) {
      px.ell(10, 11, 5, 3, '#a9c6ea');
      px.ell(9, 10, 4, 2, '#d3e8f8');
    }
    if (f === 4) {
      px.ell(4, 4, 4, 3, '#a9c6ea');
      px.ell(4, 3, 3, 2, '#e2f2fb');
      px(12, 12, 2, 1, '#a9c6ea');
    }
    if (f === 5) {
      px(3, 3, 10, 10, '#4d64a0');
      px(4, 4, 8, 8, '#5f78b3');
      for (const [a, b, w, h] of [
        [7, 4, 2, 8],
        [4, 7, 8, 2],
      ])
        px(a, b, w, h, '#93b2e4');
      for (const [a, b] of [
        [5, 5],
        [10, 5],
        [5, 10],
        [10, 10],
      ])
        px(a, b, 1, 1, '#93b2e4');
    }
  });
  tile('frost_top', 3, (px, f) => {
    const R = G.rng('ft' + f);
    px(0, 0, 16, 16, '#a4bfe4');
    speck(px, R, 9, ['#b9d2ef', '#92aedb', '#c9def4'], 0);
    if (f === 1) {
      px.ell(8, 9, 6, 4, '#c3daf2');
      px.ell(7, 8, 4, 2, '#dcecf9');
    }
    if (f === 2) px.line(3, 11, 12, 4, '#8ba7d6');
  });
  tile('frost_face', 4, (px, f) => {
    px(0, 0, 16, 16, '#3a4690');
    for (let j = 0; j < 3; j++) {
      for (let i = -1; i < 2; i++) {
        const X = i * 10 + (j % 2 ? 5 : 0);
        const Y = 2 + j * 5;
        px(X, Y, 9, 4, '#6d8fd2');
        px(X, Y, 9, 1, '#a5c8f0');
        px(X, Y + 3, 9, 1, '#5472b8');
        px(X + 2, Y + 1, 2, 1, '#c8e4fa');
      }
    }
    px(0, 0, 16, 3, '#e8f5ff');
    px(0, 3, 16, 1, '#b9d6f2');
    px(0, 14, 16, 2, '#262a66');
    const L = [
      [3, 5, 1, 6, 4, 3],
      [6, 2, 4, 1, 3, 2],
      [2, 4, 7, 3, 2, 5],
      [1, 2, 1, 2, 1, 1],
    ][f];
    L.forEach((h, i) => {
      const X = i * 3 - 1 + (f & 1);
      px(X, 3, 2, h, '#d5edfc');
      px(X, 3 + h, 1, 2, '#f4fcff');
      px(X + 1, 3, 1, h, '#8fb8e6');
    });
    if (f === 3) {
      px(5, 5, 6, 9, '#1c1d55');
      px(6, 5, 4, 8, '#2a3a80');
      px(6, 7, 3, 4, '#8fd8f0');
      px(7, 7, 1, 2, '#e8ffff');
      px(7, 11, 2, 2, '#b8406a');
    } // something small, asleep in the ice
  });
  tile('frost_pit', 2, (px, f) => {
    px(0, 0, 16, 16, '#0d0c2c');
    px(2 + f * 5, 9, 4, 1, '#191a4a');
    px(9 - f * 4, 13, 5, 1, '#151540');
    px(12, 4 + f, 1, 1, '#4b62b4');
  });
  tile(
    'frost_low',
    2,
    (px, f, x) => {
      ball(x, 8, 10, 7.5, 5.5, SN);
      pg(
        x,
        [
          [3, 11],
          [5, 2 + f],
          [8, 11],
        ],
        I.slice(2),
      );
      pg(
        x,
        [
          [7, 12],
          [10, 0],
          [13, 12],
        ],
        I.slice(2),
      );
      px(10, 2, 1, 6, '#fff');
      px(1, 14, 14, 1, '#435792');
    },
    {},
  );
  tile('frost_ice', 4, (px, f, x) => {
    px(0, 0, 16, 16, '#8fd0ee');
    const R = G.rng('fi' + f);
    for (let k = 0; k < 3; k++) {
      const a = R.i(-4, 10);
      const b = R.i(0, 12);
      px.line(a, b + 4, a + 6, b - 2, '#a9e0f6');
    }
    px.line(f * 3, 13, f * 3 + 4, 9, '#d9f6ff');
    if (f === 2) {
      px.line(4, 3, 8, 7, '#6fb2da');
      px.line(8, 7, 14, 6, '#6fb2da');
      px.line(8, 7, 7, 13, '#6fb2da');
    }
    if (f === 3) px.ell(9, 8, 4, 2, '#7bbfe4');
  });
  const edges = (n, a, b, back) =>
    tile(n, 8, (px, f) => {
      if (f < 4) {
        const E = (d, c) =>
          f === 0
            ? px(15 - d, 0, 1, 16, c)
            : f === 1
              ? px(0, 15 - d, 16, 1, c)
              : f === 2
                ? px(d, 0, 1, 16, c)
                : px(0, d, 16, 1, c);
        a.forEach((c, i) => c && E(i, c));
        for (let i = 0; i < 5; i++) {
          const q = (i * 5 + f * 3) % 15;
          if (f % 2) {
            px(q, f === 1 ? 15 - a.length : a.length, 2, 1, b);
          } else {
            px(f === 0 ? 15 - a.length : a.length, q, 1, 2, b);
          }
        }
      } else {
        const X = f === 4 || f === 7 ? 13 : 0;
        const Y = f < 6 ? 13 : 0;
        px(X, Y, 3, 3, a[1] || a[0]);
        px(X ? 14 : 0, Y ? 14 : 0, 2, 2, back);
        px(X ? 15 : 0, Y ? 13 : 2, 1, 1, back);
        px(X ? 13 : 2, Y ? 15 : 0, 1, 1, back);
      }
    });
  G.f3edges = edges;
  edges('frost_ice_e', ['#e8f8ff', '#c4ebfa'], '#c4ebfa', '#5a72ac');
  tile('frost_haz', 3, (px, f, x) => {
    px(0, 12, 16, 3, '#435792');
    for (const [X, h, w] of [
      [2, 7, 4],
      [6, 12, 4],
      [11, 9, 4],
    ]) {
      pg(
        x,
        [
          [X, 14],
          [X + w / 2, 14 - h],
          [X + w, 14],
        ],
        ['#7f2a6a', '#c04a8a', '#ffb0d8', '#fff'],
      );
    }
    px([3, 7, 12][f], [8, 3, 6][f], 2, 1, '#fff');
  }); // rime thorns: pink so they read as "no"
  tile('frost_crack', 1, px => {
    for (const [a, b, c, d] of [
      [7, 1, 8, 6],
      [8, 6, 4, 10],
      [8, 6, 12, 9],
      [4, 10, 5, 15],
      [12, 9, 11, 14],
    ]) {
      px.line(a, b, c, d, '#1a1c52');
    }
    px(9, 5, 1, 1, '#fff');
  });
  tile('frost_door', 1, (px, f, x) => {
    px(0, 0, 16, 16, '#262a66');
    for (let i = 0; i < 4; i++) {
      px(i * 4, 1, 3, 14, '#8fc4ec');
      px(i * 4, 1, 1, 14, '#e2f5ff');
      px(i * 4 + 2, 1, 1, 14, '#5a8acb');
    }
    px(0, 6, 16, 3, '#3a4690');
    px(6, 5, 4, 5, '#e2f5ff');
    px(7, 6, 2, 3, '#ff6aa8');
  });
  tile('frost_dec', 6, (px, f, x) => {
    if (f === 0) {
      px.ell(8, 9, 6, 3, '#a9c6ea');
      px.ell(7, 8, 4, 2, '#eef8ff');
    }
    if (f === 1) {
      pg(
        x,
        [
          [5, 13],
          [7, 5],
          [9, 13],
        ],
        I.slice(2),
      );
      pg(
        x,
        [
          [9, 13],
          [11, 8],
          [13, 13],
        ],
        I.slice(2),
      );
    }
    if (f === 2) {
      for (const [a, b] of [
        [4, 11],
        [7, 8],
        [11, 7],
        [13, 4],
      ]) {
        px(a, b, 2, 1, '#40548e');
        px(a, b + 1, 1, 1, '#40548e');
      }
    } // tiny footprints
    if (f === 3) {
      px(4, 7, 7, 2, '#d8d0e8');
      px(3, 6, 2, 1, '#d8d0e8');
      px(3, 9, 2, 1, '#d8d0e8');
      px(11, 5, 3, 4, '#d8d0e8');
      px(12, 6, 1, 1, '#262257');
    }
    if (f === 4) {
      px.line(8, 3, 8, 13, '#93b2e4');
      px.line(3, 8, 13, 8, '#93b2e4');
      px.line(5, 5, 11, 11, '#7e9ed6');
      px.line(11, 5, 5, 11, '#7e9ed6');
    }
    if (f === 5) {
      px(5, 10, 6, 3, '#c04a6a');
      px(5, 10, 6, 1, '#f08aa0');
      px(8, 9, 1, 1, '#fff');
    } // lost mitten
  });
  // ---------- props
  art('frost_icicle', 11, 26, 1, (px, f, x) => {
    pg(
      x,
      [
        [0, 0],
        [11, 0],
        [6, 26],
        [5, 26],
      ],
      I.slice(1),
    );
    px(3, 2, 1, 14, '#fff');
  });
  art(
    'frost_spike',
    18,
    26,
    3,
    (px, f, x) => {
      const h = [10, 24, 22][f];
      pg(
        x,
        [
          [2, 26],
          [9, 26 - h],
          [16, 26],
        ],
        I.slice(1),
      );
      pg(
        x,
        [
          [0, 26],
          [3, 26 - h * 0.5],
          [7, 26],
        ],
        I.slice(1),
      );
      pg(
        x,
        [
          [11, 26],
          [15, 26 - h * 0.6],
          [18, 26],
        ],
        I.slice(1),
      );
      px(8, 26 - h * 0.8, 1, h * 0.5, '#fff');
    },
    { oy: 24 },
  );
  art(
    'frost_man',
    16,
    20,
    2,
    (px, f, x) => {
      ball(x, 8, 14, 6.5, 5.5, SN);
      ball(x, 8, 6, 4.5, 4.5, SN);
      px(6, 5, 1, 2, '#171338');
      px(9, 5, 1, 2, '#171338');
      px(7, 7, 4, 1, '#ff8a3a');
      px(4, 9, 8, 2, f ? '#4a7bd0' : '#d0406a');
      px(10, 10, 2, 4, f ? '#355a9e' : '#a02a50');
      px(7, 13, 1, 1, '#171338');
      px(7, 16, 1, 1, '#171338');
      px.line(1, 10, 4, 13, '#5a3a3a');
      px.line(12, 13, 15, 9, '#5a3a3a');
      if (f) {
        px(4, 1, 8, 2, '#262257');
        px(5, -1, 6, 3, '#262257');
      }
    },
    { oy: 16 },
  );
  art(
    'frost_bra',
    14,
    22,
    3,
    (px, f, x) => {
      px(6, 11, 2, 8, N[2]);
      px(3, 19, 8, 2, N[1]);
      pg(
        x,
        [
          [1, 8],
          [13, 8],
          [10, 12],
          [4, 12],
        ],
        N,
      );
      px.ell(7, 5, 3.5, 4 + (f === 1 ? 1 : 0), '#3a9ae8');
      px.ell(7, 6, 2, 3, '#a8f0ff');
      px([5, 8, 7][f], [1, 0, 2][f], 1, 2, '#7ad8ff');
      px(6, 6, 2, 2, '#fff');
    },
    { oy: 19 },
  );
  art(
    'frost_coffin',
    18,
    26,
    1,
    (px, f, x) => {
      pg(
        x,
        [
          [4, 0],
          [14, 0],
          [18, 7],
          [15, 26],
          [3, 26],
          [0, 7],
        ],
        I.slice(1),
      );
      px(6, 7, 6, 13, '#2f3a86');
      px(7, 6, 4, 4, '#8b7ac0');
      px(7, 7, 1, 1, '#171338');
      px(10, 7, 1, 1, '#171338');
      px(6, 11, 6, 6, '#4b62b4');
      px(3, 3, 1, 15, '#fff');
      px(5, 2, 1, 5, '#fff');
    },
    { oy: 21 },
  );
  breakable('frost_snowman', 'frost_man', ['#fff', '#d3e8f8', '#a9c6ea'], { sfx: 'splash' });
  breakable('frost_coffin', 'frost_coffin', ['#e2f5ff', '#a9cbf0', '#4b62b4'], { hp: 3, type: { r: 8 } });
  G.objTypes.frost_brazier = {
    r: 5,
    solid: true,
    blockShot: false,
    light: 74,
    draw(c, o) {
      G.draw(c, 'frost_bra', G.time * 7 + o.id, o.dx, o.dy);
      G.glow(c, o.dx, o.dy - 12, 26, '#4ab8ff', 0.22);
      if (G.frame % 14 === 0) {
        G.part({ x: o.dx + rnd(-3, 3), y: o.dy - 16, vy: -18, life: 0.6, col: '#a8f0ff' });
      }
    },
  };
  // ---------- bullets: hot pink cores on the blue floor (Rime), lime/violet (Aurora)
  bk(
    'frost_shard',
    13,
    7,
    2.6,
    (px, f, x) => {
      pg(
        x,
        [
          [0, 3.5],
          [5, 0],
          [13, 3.5],
          [5, 7],
        ],
        '#ff3d8f',
      );
      pg(
        x,
        [
          [2, 3.5],
          [5, 1.5],
          [11, 3.5],
          [5, 5.5],
        ],
        '#ffc0e0',
      );
      px(4, 3, 5, 1, '#fff');
    },
    { orient: true },
  );
  bk(
    'frost_flake',
    11,
    11,
    3,
    (px, f, x) => {
      for (let i = 0; i < 3; i++) {
        const a = (i * PI) / 3 + 0.26;
        px.line(5 - cos(a) * 5, 5 - sin(a) * 5, 5 + cos(a) * 5, 5 + sin(a) * 5, '#ff5aa0', 2);
      }
      px.disc(5.5, 5.5, 3, '#ffd0e8');
      px(4, 4, 3, 3, '#fff');
    },
    { spin: 3 },
  );
  bk(
    'frost_ball',
    15,
    15,
    5.4,
    (px, f, x) => {
      px.disc(7.5, 7.5, 7.5, '#ff4f9a');
      ball(x, 7.5, 7.5, 6, 6, ['#d39ad0', '#ffd6ea', '#fff', '#fff']);
    },
    { spin: 5 },
  );
  bk('frost_lime', 9, 9, 3.1, dot(4.5, '#1fd86a', '#c8ffb0'), { n: 2 });
  bk('frost_viol', 9, 9, 3.1, dot(4.5, '#b03cff', '#f0c4ff'), { n: 2 });
  bk(
    'frost_held',
    13,
    9,
    3,
    (px, f, x) => {
      const c = f ? ['#ff3d8f', '#ffc0e0'] : ['#3a8ae0', '#c0ecff'];
      pg(
        x,
        [
          [0, 4.5],
          [4, 0],
          [13, 4.5],
          [4, 9],
        ],
        c[0],
      );
      pg(
        x,
        [
          [2, 4.5],
          [5, 2],
          [11, 4.5],
          [5, 7],
        ],
        c[1],
      );
      px(4, 4, 5, 1, '#fff');
    },
    { orient: true, n: 2 },
  );
  held('frost_held');
  // ---------- enemy art
  // Rimeling — an indigo snow-imp that belly-slides like it is the best day of its life

  // Hoarfrost Archer — hooded, patient, furious about the draught

  // Shiver Wisp — a cold little soul with orbiting splinters

  art('frost_splint', 5, 8, 1, (px, f, x) => {
    pg(
      x,
      [
        [2.5, 0],
        [5, 4],
        [2.5, 8],
        [0, 4],
      ],
      I.slice(3),
    );
  });
}

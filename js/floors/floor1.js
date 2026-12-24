// floors/floor1.js — THE THRESHOLD. Three themes: bonecrypt, sewers, rootruin (tiles, props, enemies, minibosses, bosses).
// Sections: toolkit · tiles & decor · props · small-enemy art · boss art · theme mechanics · enemy brains · bosses · registration
'use strict';
{
  // ============================================================ toolkit
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, floor, PI } = Math;
  const stamp = (px, X, Y, pal, art) =>
    art.split('\n').forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        const c = pal[r[i]];
        if (c) px(X + i, Y + j, 1, 1, c);
      }
    });
  const ball = (px, x, y, rx, ry, [d, m, l, h]) => {
    px.ell(x, y, rx, ry, d);
    px.ell(x - rx * 0.1, y - ry * 0.12, rx * 0.84, ry * 0.84, m);
    if (l) px.ell(x - rx * 0.26, y - ry * 0.3, rx * 0.5, ry * 0.48, l);
    if (h) px(x - rx * 0.5, y - ry * 0.58, max(1, rx * 0.22), max(1, ry * 0.16), h);
  };
  const flat = { outline: false, ox: 0, oy: 0 };
  const tile = (name, n, fn, o) =>
    G.paint(name, 16, 16, n, (px, f, x) => fn(px, f, G.rng(name + f), x), { ...flat, ...o });
  const vary = (name, list) => {
    const s = G.sprites[name];
    s.frames = list.map(i => s.frames[i]);
    s.white = s.frames.map(() => null);
  };
  const speck = (px, R, n, cols) => {
    for (let i = 0; i < n; i++) px(R.i(0, 15), R.i(0, 15), 1, 1, R.pick(cols));
  };
  const hsh = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const BONE = {
    B: '#f4ead0',
    b: '#d0be9c',
    s: '#94806e',
    k: '#2a1a36',
    r: '#ff6a5a',
    v: '#8a5ad0',
    V: '#5a3896',
    g: '#ffd070',
  };
  const SKULL = '.BBBBBb.\nBBBBBBbs\nBkkBkkbs\nBkkBkkbs\n.BBkBbs.\n.bsbsbs.';
  const enemyBullet = (id, w, h, n, fn, o) => {
    G.paint('bk_' + id, w, h, n, fn, { outline: '#1a0a14' });
    G.bulletKinds[id] = { sprite: 'bk_' + id, ...o };
  };

  // ============================================================ BONECRYPT tiles
  tile('bonecrypt_floor', 7, (px, f, R) => {
    const slab = (x, y, w, h, c = '#4a4156') => {
      px(x, y, w, h, c);
      px(x, y, w, 1, '#5b5068');
      px(x, y, 1, h, '#544a61');
      px(x, y + h - 1, w, 1, '#352d42');
      px(x + w - 1, y, 1, h, '#3a3247');
    };
    px(0, 0, 16, 16, '#352d42');
    if (f === 1 || f === 5) {
      slab(0, 0, 16, 8, '#4c4358');
      slab(0, 8, 8, 8, '#463d52');
      slab(8, 8, 8, 8);
    } else if (f === 2) {
      slab(0, 0, 8, 16, '#473e53');
      slab(8, 0, 8, 16);
    } else {
      slab(0, 0, 16, 16);
    }
    speck(px, R, 7, ['#564c63', '#40384c', '#6a5c66']);
    if (f === 3) {
      px.line(3, 2, 7, 7, '#2c2538');
      px.line(7, 7, 6, 12, '#2c2538');
      px.line(7, 7, 12, 9, '#2c2538');
      px(8, 7, 2, 1, '#6a5d74');
    }
    if (f === 4) {
      px(4, 9, 6, 1, '#a89680');
      px(3, 8, 1, 3, '#b8a68e');
      px(10, 8, 1, 3, '#b8a68e');
    }
    if (f === 6) {
      px.ell(8, 8, 5, 5, '#3a3148');
      px.ell(8, 8, 4, 4, '#51475f');
      px(5, 5, 6, 5, '#7a6c74');
      px(6, 7, 1, 2, '#2c2538');
      px(9, 7, 1, 2, '#2c2538');
      px(6, 10, 4, 1, '#695c66');
    }
  });
  vary('bonecrypt_floor', [0, 1, 0, 2, 5, 3, 0, 1, 2, 4, 5, 0, 2, 1, 6, 5, 3]);
  tile('bonecrypt_top', 4, (px, f, R) => {
    px(0, 0, 16, 16, '#16101f');
    for (let j = 0; j < 4; j++) {
      px(0, j * 4, 16, 1, '#1e1729');
      px((j % 2) * 8 + 3, j * 4, 1, 4, '#1e1729');
    }
    if (f) {
      px(R.i(2, 10), R.i(2, 12), 3, 1, '#2b2138');
      px(R.i(2, 12), R.i(2, 12), 2, 1, '#3a2d48');
    }
  });
  tile('bonecrypt_face', 6, (px, f, R) => {
    px(0, 0, 16, 16, '#241a30');
    const mini = (x, y) => {
      px(x, y, 5, 4, '#bfae90');
      px(x, y, 4, 1, '#e2d5b4');
      px(x + 4, y + 1, 1, 3, '#86735f');
      px(x + 1, y + 2, 1, 2, '#1c1226');
      px(x + 3, y + 2, 1, 2, '#1c1226');
      px(x + 1, y + 4, 3, 1, '#94806e');
    };
    const ends = y => {
      for (let i = 0; i < 4; i++) {
        px(i * 4, y, 3, 3, '#a3917a');
        px(i * 4, y, 2, 1, '#cfbf9f');
        px(i * 4 + 1, y + 1, 1, 1, '#4a3a48');
      }
    };
    if (f === 2) {
      px(3, 1, 10, 13, '#0f0a18');
      px(4, 0, 8, 1, '#0f0a18');
      px(2, 2, 1, 12, '#6a5a66');
      px(13, 2, 1, 12, '#4a3e50');
      mini(5, 8);
      px(4, 13, 8, 1, '#6a5a66');
    } else if (f === 4) {
      px(1, 2, 14, 11, '#5f5264');
      px(1, 2, 14, 1, '#7d6d7c');
      px(1, 12, 14, 1, '#3c3246');
      for (let j = 4; j < 11; j += 2) px(3, j, R.i(5, 10), 1, '#3c3246');
    } else {
      mini(0, 1);
      mini(5, 1);
      mini(11, 1);
      ends(8);
      if (f % 2) {
        px(5, 1, 5, 5, '#1c1226');
        mini(6, 2);
      }
    }
    px(0, 0, 16, 1, '#7a6a72');
    px(0, 6, 16, 1, '#6a5a66');
    px(0, 7, 16, 1, '#3c3046');
    if (f !== 2 && f !== 4) {
      px(0, 11, 16, 1, '#1a1224');
      px(0, 12, 16, 2, '#5a4c5c');
      px(0, 12, 16, 1, '#766672');
    }
    px(0, 14, 16, 2, '#2c2238');
  });
  tile('bonecrypt_pit', 3, (px, f, R) => {
    px(0, 0, 16, 16, '#08050e');
    speck(px, R, 4, ['#1c1030', '#281546']);
    px(R.i(0, 9), R.i(8, 14), 6, 1, '#1a0f2c');
  });
  tile('bonecrypt_low', 2, (px, f) => {
    px(1, 3, 14, 12, '#1c1428');
    px(2, 2, 12, 9, f ? '#75667a' : '#6e6074');
    px(2, 2, 12, 1, '#9a8a94');
    px(2, 2, 1, 9, '#887886');
    px(2, 11, 12, 4, '#443a50');
    px(2, 11, 12, 1, '#2c2438');
    if (f) {
      px(6, 4, 4, 5, '#c0ae90');
      px(6, 5, 1, 2, '#2a1a36');
      px(9, 5, 1, 2, '#2a1a36');
    } else {
      px(7, 4, 2, 6, '#4e4358');
      px(5, 5, 6, 1, '#4e4358');
    }
  });
  const crackArt = (dark, lite) => px => {
    for (const [a, b, w, q] of [
      [7, 0, 1, 4],
      [8, 3, 1, 4],
      [6, 6, 2, 2],
      [5, 8, 1, 4],
      [4, 11, 1, 3],
      [9, 6, 3, 1],
      [12, 7, 1, 3],
      [13, 9, 1, 3],
      [8, 10, 1, 4],
    ]) {
      px(a, b, w, q, dark);
      px(a + w, b, 1, 1, lite);
    }
    px(6, 7, 3, 2, '#050308');
  };
  tile('bonecrypt_crack', 1, crackArt('#0c0714', '#b3a0a0'));
  tile('bonecrypt_door', 1, px => {
    px(0, 0, 16, 16, '#1c1226');
    for (let i = 0; i < 4; i++) {
      px(1 + i * 4, 0, 2, 16, '#cbb996');
      px(1 + i * 4, 0, 1, 16, '#f0e4c4');
      px(i * 4, 2, 4, 2, '#a5927a');
      px(i * 4, 12, 4, 2, '#a5927a');
    }
    px(5, 5, 6, 6, '#e8dcbc');
    px(6, 7, 1, 2, '#2a1a36');
    px(9, 7, 1, 2, '#2a1a36');
    px(6, 10, 4, 1, '#94806e');
  });
  // spike plates (0 idle, 1 tips/warn, 2 rising, 3 full) and grasping grave soil
  tile('bonecrypt_spikes', 4, (px, f) => {
    px(0, 0, 16, 16, '#2b2338');
    px(1, 1, 14, 14, f === 1 ? '#6b4550' : '#57495f');
    px(1, 1, 14, 1, f === 1 ? '#b0605a' : '#75657c');
    px(1, 14, 14, 1, '#362c44');
    for (const [x, y] of [
      [4, 5],
      [11, 5],
      [4, 12],
      [11, 12],
    ]) {
      px(x - 1, y - 1, 3, 2, '#150d1e');
      const h = [0, 2, 5, 8][f];
      if (h) {
        px(x - 1, y - h + 1, 3, h - 1, '#c9b692');
        px(x - 1, y - h + 1, 1, h - 1, '#f6ecd0');
        px(x, y - h, 1, 1, '#fff');
        px(x + 1, y - h + 1, 1, h - 1, '#8a7668');
        if (f === 3) px(x, y - h - 1, 1, 1, '#fff');
      }
    }
  });
  tile('bonecrypt_grave', 3, (px, f, R) => {
    px(0, 0, 16, 16, '#35262f');
    px.ell(8, 8, 7, 6, '#4a3538');
    px.ell(7, 7, 5, 4, '#5a4240');
    speck(px, R, 12, ['#6e534a', '#2a1d28', '#7d6054']);
    if (f === 1) {
      px(10, 9, 3, 1, '#d0be9c');
      px(12, 8, 1, 3, '#f4ead0');
    }
    if (f === 2) {
      px(4, 5, 1, 5, '#8c7a68');
      px(3, 6, 3, 1, '#8c7a68');
      px(3, 10, 4, 1, '#2a1d28');
    }
  });
  G.paint(
    'bonecrypt_hand',
    7,
    9,
    3,
    (px, f) => {
      const y = [5, 2, 0][f];
      px(2, y + 3, 3, 9, '#d0be9c');
      px(3, y + 3, 1, 9, '#94806e');
      px(1, y + 2, 5, 2, '#f4ead0');
      px(1, y, 1, 2, '#f4ead0');
      px(3, y - 0, 1, 2, '#f4ead0');
      px(5, y + (f === 2 ? 1 : 0), 1, 2, '#d0be9c');
    },
    { oy: 9 },
  );
  const decor = (name, art) =>
    art.map((fn, i) => {
      tile(name + '_dec' + i, 1, fn);
      return name + '_dec' + i;
    });
  const bonecryptDecor = decor('bonecrypt', [
    px => {
      px(4, 10, 7, 2, '#c3b190');
      px(3, 9, 2, 1, '#e8dcbc');
      px(3, 12, 2, 1, '#e8dcbc');
      px(10, 9, 2, 1, '#c3b190');
      px(10, 12, 2, 1, '#94806e');
      px(4, 12, 7, 1, '#2e2538');
    },
    px => {
      stamp(px, 4, 6, BONE, '.bbbbb.\nbBBBBbs\nbkkbkks\nbkkbkks\n.bsbss.');
      px(4, 11, 8, 1, '#2e2538');
    },
    px => {
      px(6, 8, 3, 5, '#d8c8a4');
      px(6, 8, 1, 5, '#f4ead0');
      px(5, 13, 6, 1, '#8c7a68');
      px(9, 10, 2, 3, '#b8a684');
      px(7, 7, 1, 1, '#2a1a36');
    },
    px => {
      px.line(2, 3, 13, 12, '#5f5470');
      px.line(3, 3, 5, 10, '#5f5470');
      px.line(3, 3, 11, 4, '#5f5470');
      px.line(4, 7, 8, 7, '#5f5470');
      px.line(7, 4, 10, 9, '#5f5470');
    },
    px => {
      px(3, 11, 2, 1, '#a89680');
      px(7, 9, 3, 1, '#a89680');
      px(11, 12, 2, 1, '#c3b190');
      px(6, 13, 1, 1, '#c3b190');
    },
    px => {
      for (const [x, y] of [
        [4, 9],
        [8, 6],
        [10, 11],
      ]) {
        px(x, y, 1, 4, '#4c6448');
        px(x - 1, y, 3, 2, '#9a62c8');
        px(x, y - 1, 1, 1, '#cfa2f0');
      }
    },
  ]);
  G.paint(
    'bonecrypt_candle',
    13,
    13,
    4,
    (px, f) => {
      const c = (x, y, h, i) => {
        px(x, y, 3, h, '#e9dcb8');
        px(x, y, 1, h, '#fff6da');
        px(x + 2, y + 1, 1, h - 1, '#b39a78');
        const w = (f + i) % 4;
        px(x + 1, y - 2 - (w === 1), 1, 2 + (w === 1), '#fff2a8');
        px(x + (w > 1 ? 0 : 1), y - 1, 2, 1, '#ffa63a');
      };
      c(1, 6, 6, 0);
      c(5, 3, 9, 1);
      c(9, 7, 5, 2);
      px(0, 12, 13, 1, '#8c7688');
    },
    { oy: 13, fps: 7 },
  );

  // ============================================================ SEWERS tiles
  tile('sewers_floor', 7, (px, f, R) => {
    px(0, 0, 16, 16, '#16302f');
    for (let j = 0; j < 4; j++) {
      for (let i = -1; i < 2; i++) {
        const x = i * 8 + (j % 2) * 4;
        const c = ['#254946', '#28504b', '#224340'][(i + j * 2 + f + 4) % 3];
        px(max(0, x), j * 4, min(7, x + 7) - (x < 0 ? 0 : 0) > 0 ? (x < 0 ? x + 7 : min(7, 16 - x)) : 0, 3, c);
        if (x >= 0) px(x, j * 4, min(5, 16 - x), 1, '#32605a');
      }
    }
    if (f === 2 || f === 5) {
      px.ell(8, 9, 6, 4, '#1b5450');
      px.ell(7, 8, 5, 3, '#267068');
      px(4, 7, 4, 1, '#69c4ae');
      px(9, 10, 2, 1, '#48a090');
    }
    if (f === 3) {
      px(2, 2, 12, 12, '#0c1a1b');
      for (let i = 0; i < 4; i++) {
        px(3 + i * 3, 3, 2, 10, '#4c6a68');
        px(3 + i * 3, 3, 1, 10, '#7a9a92');
      }
      px(2, 2, 12, 1, '#5c7c78');
      px(2, 13, 12, 1, '#304846');
    }
    if (f === 4) {
      px(R.i(2, 6), 6, 4, 2, '#4e7e3a');
      px(9, 10, 4, 2, '#4e7e3a');
      px(10, 10, 2, 1, '#7cb04a');
    }
    if (f === 6) speck(px, R, 10, ['#4e7e3a', '#3c6438', '#16302f']);
  });
  vary('sewers_floor', [0, 1, 4, 0, 2, 1, 6, 0, 1, 4, 3, 0, 1, 5, 6, 0, 1]);
  tile('sewers_top', 4, (px, f) => {
    px(0, 0, 16, 16, '#081716');
    px(0, 0, 16, 1, '#0d2120');
    px(0, 8, 16, 1, '#0d2120');
    px(4, 0, 1, 8, '#0d2120');
    px(12, 8, 1, 8, '#0d2120');
    if (f === 2) {
      px(0, 4, 16, 4, '#1f3a38');
      px(0, 4, 16, 1, '#3a605a');
      px(6, 3, 3, 6, '#2c4e4a');
      px(6, 3, 1, 6, '#4a7870');
    }
  });
  tile('sewers_face', 6, (px, f, R) => {
    px(0, 0, 16, 16, '#1a3b3b');
    for (let j = 0; j < 3; j++) {
      for (let i = -1; i < 2; i++) {
        const x = i * 8 + (j % 2) * 4;
        for (let k = 0; k < 7; k++) {
          if (x + k >= 0 && x + k < 16) {
            px(x + k, 1 + j * 5, 1, 4, ['#3c7470', '#35686a', '#417c70'][(i + j + f + 3) % 3]);
            px(x + k, 1 + j * 5, 1, 1, '#5a9a8c');
          }
        }
      }
    }
    if (f === 2) {
      px.disc(8, 8, 6, '#7a5a3c');
      px.disc(8, 8, 5, '#a87848');
      px.disc(8, 8, 4, '#081312');
      px(6, 9, 4, 7, '#68b83e');
      px(6, 9, 1, 7, '#b0ec5c');
      px(9, 10, 1, 6, '#3f8030');
    } else if (f === 4) {
      px(3, 4, 10, 11, '#081312');
      px(4, 3, 8, 1, '#081312');
      for (let i = 0; i < 3; i++) {
        px(4 + i * 3, 4, 2, 11, '#547472');
        px(4 + i * 3, 4, 1, 11, '#88aaa2');
      }
    } else {
      for (let i = 0; i < 16; i++) {
        if (R.chance(0.4)) {
          const h = R.i(1, f === 0 ? 3 : 6);
          px(i, 0, 1, h, '#58a03a');
          px(i, h, 1, 1, '#92d84e');
        }
      }
    }
    px(0, 14, 16, 2, '#24524a');
    px(0, 14, 16, 1, '#6aa84a');
  });
  tile('sewers_pit', 3, (px, f, R) => {
    px(0, 0, 16, 16, '#03110f');
    px(R.i(0, 10), R.i(2, 14), 5, 1, '#0a2a27');
    px(R.i(0, 10), R.i(2, 14), 3, 1, '#0f3a34');
  });
  tile('sewers_low', 2, (px, f) => {
    if (f) {
      px(1, 2, 14, 13, '#0b1a1a');
      px(2, 2, 12, 12, '#7a5638');
      px(2, 2, 12, 1, '#b8885a');
      px(2, 6, 12, 1, '#4e3424');
      px(2, 10, 12, 1, '#4e3424');
      px(4, 2, 1, 12, '#a87848');
      px(11, 2, 1, 12, '#5e4028');
      px(2, 13, 12, 1, '#3f2a1e');
    } else {
      px(0, 4, 16, 10, '#0b1a1a');
      px(0, 5, 16, 8, '#7e6a46');
      px(0, 5, 16, 1, '#c0a468');
      px(0, 6, 16, 2, '#a08852');
      px(0, 11, 16, 2, '#4e4230');
      px(6, 3, 5, 11, '#94794c');
      px(6, 3, 1, 11, '#d0b478');
      px(10, 4, 1, 10, '#54452f');
      px(7, 12, 1, 2, '#7ed44a');
    }
  });
  tile('sewers_crack', 1, crackArt('#061211', '#a4e0c0'));
  tile('sewers_door', 1, px => {
    px(0, 0, 16, 16, '#0b1a1a');
    for (let i = 0; i < 4; i++) {
      px(1 + i * 4, 0, 2, 16, '#5c7c78');
      px(1 + i * 4, 0, 1, 16, '#9cc0b4');
    }
    for (const y of [3, 11]) {
      px(0, y, 16, 2, '#4a6663');
      px(0, y, 16, 1, '#84a89c');
    }
    px.disc(8, 8, 4, '#a8623a');
    px.disc(8, 8, 2, '#0b1a1a');
    px(7, 4, 2, 8, '#d08a50');
    px(4, 7, 8, 2, '#d08a50');
  });
  // toxic pool — 4 frame bubbling
  tile(
    'sewers_toxic',
    4,
    (px, f) => {
      px(0, 0, 16, 16, '#3f8a2c');
      for (let j = 0; j < 4; j++) {
        const o = (f * 4 + j * 5) % 16;
        px(o, j * 4 + 1, 5, 1, '#6cc43a');
        if (o > 11) px(0, j * 4 + 1, o - 11, 1, '#6cc43a');
        px((o + 8) % 16, j * 4 + 3, 3, 1, '#2f6c28');
      }
      const b = [
        [4, 5],
        [11, 11],
        [10, 3],
        [3, 12],
      ][f];
      px.disc(b[0], b[1], 2, '#b8f04e');
      px(b[0] - 1, b[1] - 1, 1, 1, '#fbffc8');
      const q = [
        [11, 11],
        [10, 3],
        [3, 12],
        [4, 5],
      ][f];
      px(q[0], q[1], 1, 1, '#e6ff8a');
    },
    { fps: 4 },
  );
  // current — 8 frames flowing east; engine-independent (drawn by drawTile with rotation)
  tile(
    'sewers_current',
    8,
    (px, f) => {
      px(0, 0, 16, 16, '#1c6a7a');
      px(0, 0, 16, 16, '#1d6675');
      for (const [y, o, w, c] of [
        [2, 0, 6, '#48a8b0'],
        [6, 9, 4, '#2f8896'],
        [9, 5, 7, '#58bcc0'],
        [13, 12, 5, '#3a98a4'],
      ]) {
        for (let i = 0; i < w; i++) px((o + i + f * 2) % 16, y, 1, 1, i === w - 1 ? '#c8fff0' : c);
      }
      for (let i = 0; i < 3; i++) {
        const x = (6 + i + f * 2) % 16;
        px(x, 6 + i - 1, 1, 1, '#a8f0e4');
        px(x, 10 - i, 1, 1, '#a8f0e4');
      }
    },
    { fps: 14 },
  );
  // ground cover: noise-placed blobs drawn over plain floor so rooms read as places, not grids (3 sizes × 2)
  const cover = (name, cols, sp) => {
    const blob = (px, f, R, r, k, c) => {
      for (let i = 0; i < 8; i++) {
        const a = R.range(0, TAU);
        const d = R.range(0, r * 0.6);
        px.ell(15 + cos(a) * d, 15 + sin(a) * d, r * k, r * k * 0.8, c);
      }
    };
    G.paint(name + '0', 30, 30, 6, (px, f) => blob(px, f, G.rng(name + f), [7, 9, 12][f >> 1], 0.5, cols[0]), {
      outline: false,
      ox: 15,
      oy: 15,
    });
    G.paint(
      name + '1',
      30,
      30,
      6,
      (px, f) => {
        const R = G.rng(name + 'b' + f);
        const r = [4, 7, 10][f >> 1];
        if (cols[1]) blob(px, f, R, r, 0.42, cols[1]);
        if (cols[2]) {
          for (let i = 0; i < 3; i++) {
            px.ell(15 + R.range(-r, r) * 0.7, 15 + R.range(-r, r) * 0.6, 2.4, 1.6, cols[2]);
          }
        }
        for (let i = 0; i < 2 + (f >> 1); i++) {
          px(15 + R.range(-r, r) * 0.9, 15 + R.range(-r, r) * 0.8, 1, R.i(1, 2), R.pick(sp));
        }
      },
      { outline: false, ox: 15, oy: 15 },
    );
  };
  cover('rootruin_cover', ['#566e2c', '#688634', '#7c9c3c'], ['#a8c850', '#4a6428', '#ffd45a', '#c8dc6a']);
  cover('sewers_cover', ['#1c453c', '#235446', null], ['#3c7a44', '#4c8a48']);
  cover('bonecrypt_cover', ['#463a4c', '#53455a', null], ['#7c6c74', '#a8978a', '#655664']);
  const sewersDecor = decor('sewers', [
    px => {
      px.ell(8, 9, 6, 4, '#1b5450');
      px.ell(8, 9, 5, 3, '#2a7a70');
      px(5, 8, 4, 1, '#82dcc4');
    },
    px => {
      px(4, 9, 6, 1, '#cfe0c8');
      for (let i = 0; i < 3; i++) px(5 + i * 2, 7, 1, 5, '#a8bca4');
      px(10, 8, 3, 3, '#cfe0c8');
      px(11, 9, 1, 1, '#0b1a1a');
      px(3, 7, 1, 5, '#cfe0c8');
    },
    px => {
      px(5, 7, 5, 6, '#4f7a4a');
      px(5, 7, 1, 6, '#9cd08a');
      px(6, 5, 2, 2, '#4f7a4a');
      px(6, 4, 2, 1, '#b08a5a');
      px(7, 9, 2, 2, '#d8d0a8');
    },
    px => {
      px.ell(8, 10, 6, 3, '#3f7a30');
      px.ell(7, 9, 4, 2, '#6cb83e');
      px(5, 8, 2, 1, '#c4f05c');
    },
    px => {
      px(3, 11, 9, 2, '#6a5236');
      px(3, 11, 9, 1, '#94754c');
      px(8, 9, 2, 2, '#6a5236');
    },
    px => {
      px(5, 10, 6, 3, '#e0b83a');
      px(5, 10, 6, 1, '#ffe27a');
      px(4, 7, 4, 4, '#e8c042');
      px(5, 8, 1, 1, '#1a0a14');
      px(2, 9, 2, 1, '#f08030');
      px(4, 13, 8, 1, '#14302e');
    },
  ]);
  G.paint(
    'sewers_lamp',
    9,
    12,
    2,
    (px, f) => {
      px(3, 0, 3, 2, '#4a6663');
      px(1, 2, 7, 7, '#4a6663');
      px(2, 3, 5, 5, f ? '#c8ff8a' : '#d8ffa0');
      px(3, 4, 2, 2, '#ffffff');
      px(1, 5, 7, 1, '#4a6663');
      px(4, 2, 1, 7, '#4a6663');
      px(3, 9, 3, 1, '#2c4442');
    },
    { oy: 6, fps: 1.3 },
  );
  G.paint(
    'sewers_pipe',
    16,
    13,
    1,
    px => {
      px(0, 2, 11, 6, '#8a5c3c');
      px(0, 2, 11, 1, '#d09660');
      px(0, 3, 11, 1, '#b07a4c');
      px(0, 7, 11, 1, '#5a3a2a');
      px(9, 1, 5, 12, '#9a6a44');
      px(9, 1, 1, 12, '#dca468');
      px(13, 2, 1, 11, '#5a3a2a');
      px(8, 9, 7, 3, '#b07a4c');
      px(8, 9, 7, 1, '#e4b078');
      px(3, 1, 2, 8, '#a8744a');
      px(3, 1, 1, 8, '#dca468');
    },
    { oy: 7 },
  );

  // ============================================================ ROOTRUIN tiles
  tile('rootruin_floor', 8, (px, f, R) => {
    px(0, 0, 16, 16, '#54492a');
    const sl = (x, y, w, h, c) => {
      px(x, y, w, h, c);
      px(x, y, w, 1, '#b0935a');
      px(x, y, 1, h, '#9c824e');
      px(x + w - 1, y + 1, 1, h - 1, '#836e42');
      px(x, y + h - 1, w, 1, '#675632');
    };
    if (f === 1 || f === 6) {
      sl(0, 0, 9, 15, '#8a7446');
      sl(10, 0, 6, 7, '#836e42');
      sl(10, 8, 6, 7, '#8f7849');
    } else if (f === 2) {
      sl(0, 0, 15, 7, '#836e42');
      sl(0, 8, 7, 7, '#8c7647');
      sl(8, 8, 7, 7, '#866f43');
    } else {
      sl(0, 0, 15, 15, '#877144');
    }
    speck(px, R, 8, ['#a08a58', '#75633a', '#6a7234']);
    if (f === 3 || f === 6) {
      px.ell(3, 13, 6, 4, '#4a6428');
      px.ell(2, 13, 4, 3, '#5f7e30');
      px(1, 11, 2, 1, '#8aa83e');
      px(5, 12, 1, 1, '#8aa83e');
    }
    if (f === 4) {
      px.ell(8, 8, 5, 5, '#675632');
      px.ell(8, 8, 4, 4, '#9c824e');
      px(7, 4, 2, 8, '#675632');
      px(5, 6, 6, 1, '#675632');
      px(6, 9, 4, 1, '#675632');
    }
    if (f === 5) {
      px.line(0, 10, 6, 8, '#4c3820', 2);
      px.line(6, 8, 15, 12, '#4c3820', 2);
      px.line(0, 9, 6, 7, '#7a5c34');
      px.line(6, 7, 15, 11, '#7a5c34');
    }
    if (f === 7) {
      px.ell(11, 4, 5, 4, '#4a6428');
      px.ell(12, 3, 4, 3, '#6a8a36');
      px(10, 2, 2, 1, '#9cba48');
    }
  });
  vary('rootruin_floor', [0, 1, 2, 0, 1, 0, 2, 1, 2, 3, 4, 7, 0, 1, 5, 6, 2, 0, 1]);
  tile('rootruin_top', 4, (px, f, R) => {
    px(0, 0, 16, 16, '#16280f');
    const Q = G.rng('canopy');
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 9; i++) {
        const x = Q.i(0, 15);
        const y = Q.i(0, 15);
        for (const [ox, oy] of [
          [0, 0],
          [-16, 0],
          [16, 0],
          [0, -16],
          [0, 16],
        ]) {
          px.ell(x + ox, y + oy - k, 3 - k * 0.7, 2.4 - k * 0.6, ['#1d3614', '#294a1a', '#3b6424'][k]);
        }
      }
    }
    if (f) {
      for (let i = 0; i < 3; i++) px(R.i(2, 13), R.i(2, 13), 2, 1, f === 2 ? '#e8b848' : '#6f9a34');
    }
  });
  tile('rootruin_face', 7, (px, f, R) => {
    px(0, 0, 16, 16, '#5a4426');
    const bl = (x, y, w, h, c) => {
      px(x, y, w, h, c);
      px(x, y, w, 1, '#d0a45a');
      px(x, y, 1, h, '#b88e4c');
      px(x, y + h - 1, w, 1, '#765a30');
    };
    if (f === 3) {
      bl(1, 0, 14, 14, '#a07c42');
      px(4, 5, 3, 3, '#4a3620');
      px(9, 5, 3, 3, '#4a3620');
      px(5, 6, 1, 1, '#ffc24a');
      px(10, 6, 1, 1, '#ffc24a');
      px(7, 7, 2, 3, '#765a30');
      px(5, 11, 6, 1, '#4a3620');
      px(4, 10, 1, 1, '#4a3620');
      px(11, 10, 1, 1, '#4a3620');
    } else if (f === 5) {
      bl(0, 0, 16, 14, '#987540');
      for (let i = 0; i < 2; i++) {
        px.ell(4 + i * 8, 7, 3, 3, '#765a30');
        px.ell(4 + i * 8, 7, 2, 2, '#b88e4c');
        px(3 + i * 8, 6, 2, 2, '#765a30');
      }
    } else {
      bl(0, 0, 9, 7, '#a07c42');
      bl(10, 0, 6, 7, '#94713c');
      bl(0, 8, 5, 6, '#94713c');
      bl(6, 8, 10, 6, '#9c783f');
    }
    for (let i = 0; i < 16; i++) {
      const h = 1 + ((i * 7 + f * 5) % 4 === 0 ? 3 : (i * 5 + f) % 3);
      px(i, 0, 1, h, '#41641f');
      px(i, 0, 1, 1, '#6c9430');
      px(i, h, 1, 1, '#2c4818');
    }
    if (f === 2 || f === 4) {
      for (const x of [4, 11]) {
        for (let j = 0; j < 12; j++) {
          px(x + (sin(j * 0.9 + x) > 0 ? 1 : 0), j, 1, 1, '#355a1c');
          if (j % 3 === 1) px(x + (j % 2 ? -1 : 2), j, 1, 2, '#7ba63a');
        }
      }
    }
    px(0, 14, 16, 2, '#41552a');
    px(0, 14, 16, 1, '#5f7e30');
  });
  tile('rootruin_pit', 3, (px, f, R) => {
    px(0, 0, 16, 16, '#080a05');
    px.line(R.i(0, 6), 0, R.i(4, 12), 15, '#171a0c');
    px.line(R.i(8, 14), 0, R.i(4, 12), 12, '#12160a');
    speck(px, R, 2, ['#3a4a1c']);
  });
  tile('rootruin_low', 2, (px, f) => {
    if (f) {
      px(1, 4, 14, 11, '#1c1a0e');
      px.ell(8, 7, 7, 5, '#5c4426');
      px(1, 7, 14, 6, '#5c4426');
      px(2, 8, 2, 6, '#7a5c34');
      px(11, 8, 2, 6, '#46321c');
      px.ell(8, 6, 6, 4, '#c09a5c');
      px.ell(8, 6, 4, 2.6, '#a07c46');
      px.ell(8, 6, 2, 1.4, '#c8a468');
      px(1, 10, 3, 2, '#5f7e30');
    } else {
      px(1, 2, 14, 13, '#1c1a0e');
      px(2, 2, 12, 8, '#a5834a');
      px(2, 2, 12, 1, '#d8b068');
      px(2, 10, 12, 4, '#6c5230');
      px(2, 10, 12, 1, '#4c3a22');
      px(2, 2, 7, 2, '#5f7e30');
      px(2, 4, 3, 1, '#5f7e30');
      px(3, 2, 3, 1, '#9cba48');
      px(8, 6, 3, 2, '#765a30');
    }
  });
  tile('rootruin_crack', 1, crackArt('#22180c', '#f0cc80'));
  tile('rootruin_door', 1, px => {
    px(0, 0, 16, 16, '#1e1a0c');
    for (let i = 0; i < 5; i++) {
      const x = 1 + i * 3;
      for (let j = 0; j < 16; j++) {
        const o = sin(j * 0.7 + i * 2) > 0 ? 1 : 0;
        px(x + o, j, 2, 1, '#6a4c2a');
        px(x + o, j, 1, 1, '#9c7440');
      }
    }
    for (const [x, y] of [
      [2, 3],
      [10, 2],
      [6, 8],
      [12, 10],
      [3, 13],
    ]) {
      px(x, y, 3, 2, '#5f8a2e');
      px(x, y, 2, 1, '#9cc848');
    }
    px(6, 6, 4, 4, '#ffb83a');
    px(7, 7, 2, 2, '#fff0b0');
  });
  // snare roots: 0 dormant loop, 1 stirring, 2-3 snapped
  tile('rootruin_snare', 4, (px, f) => {
    px.ell(8, 9, 7, 5, 'rgba(24,18,8,.55)');
    const c = f ? ['#6a3a24', '#b0603a'] : ['#5a4022', '#8c6636'];
    if (f < 2) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const r = f ? 5 : 6;
        px(8 + cos(a) * r - 1, 9 + sin(a) * r * 0.65 - 1, 2, 2, c[0]);
        if (i % 2) px(8 + cos(a) * r - 1, 9 + sin(a) * r * 0.65 - 1, 1, 1, c[1]);
        if (i % 4 === 0) {
          px(8 + cos(a) * (r + 1.6), 9 + sin(a) * (r + 1.6) * 0.65 - 1, 1, 1, f ? '#ffd070' : '#c8a058');
        }
      }
    } else {
      for (const [x, l] of [
        [3, 1],
        [6, -1],
        [10, 1],
        [13, -1],
      ]) {
        const h = f === 2 ? 8 : 12;
        for (let j = 0; j < h; j++) {
          px(x + sin(j * 0.6) * l * 1.5, 13 - j, 2, 1, c[0]);
          px(x + sin(j * 0.6) * l * 1.5, 13 - j, 1, 1, c[1]);
        }
        px(x + sin(h * 0.6) * l * 1.5, 13 - h, 1, 1, '#fff0b0');
      }
    }
  });
  tile(
    'rootruin_sun',
    4,
    (px, f, R) => {
      px.ell(8, 8, 8, 8, 'rgba(255,206,96,.16)');
      px(0, 0, 16, 16, 'rgba(255,196,72,.12)');
      const Q = G.rng('sun');
      for (let i = 0; i < 9; i++) {
        const x = Q.i(1, 14);
        const y = Q.i(2, 13);
        px(x, y, 1, 2, '#9cba48');
        if ((i + f) % 4 === 0) px(x, y - 1, 1, 1, '#fff2a0');
      }
    },
    { fps: 5 },
  );
  const rootruinDecor = decor('rootruin', [
    px => {
      for (const [x, h] of [
        [4, 5],
        [6, 7],
        [8, 4],
        [10, 6],
      ]) {
        px(x, 13 - h, 1, h, '#6f9a34');
        px(x + (h % 2 ? 1 : -1), 13 - h, 1, 2, '#9cc848');
      }
    },
    px => {
      for (const [x, y, c] of [
        [4, 8, '#ffd45a'],
        [10, 6, '#ff9ab0'],
        [9, 11, '#fff0c0'],
      ]) {
        px(x, y + 1, 1, 4, '#4a7a28');
        px(x - 1, y, 3, 1, c);
        px(x, y - 1, 1, 3, c);
        px(x, y, 1, 1, '#c07020');
      }
    },
    px => {
      px.ell(8, 9, 5, 4, '#4a6428');
      px.ell(7, 8, 4, 3, '#6a8a36');
      px(4, 6, 3, 1, '#a8c850');
    },
    px => {
      px(3, 9, 5, 4, '#a08450');
      px(3, 9, 5, 1, '#d0ac68');
      px(9, 11, 4, 2, '#8c7044');
      px(9, 11, 4, 1, '#c09a5c');
      px(3, 13, 10, 1, '#3c4224');
    },
    px => {
      for (const [x, y, c] of [
        [3, 6, '#c86a2a'],
        [8, 10, '#e0a03a'],
        [11, 5, '#a8482a'],
      ]) {
        px(x, y, 3, 1, c);
        px(x + 1, y - 1, 2, 1, c);
        px(x - 1, y + 1, 1, 1, '#5a3a1c');
      }
    },
    px => {
      px.line(1, 12, 7, 7, '#4c3820', 2);
      px.line(7, 7, 14, 4, '#4c3820', 2);
      px.line(1, 11, 7, 6, '#8c6636');
      px.line(7, 6, 14, 3, '#8c6636');
      px(9, 8, 1, 3, '#5a4022');
    },
  ]);
  G.paint(
    'rootruin_vine',
    11,
    15,
    2,
    (px, f) => {
      for (let j = 0; j < 12; j++) {
        const x = 5 + sin(j * 0.5 + f * 0.5) * 1.4;
        px(x, j, 1, 1, '#355a1c');
        if (j % 3 === 1) {
          px(x - 2, j, 2, 1, '#6f9a34');
          px(x + 1, j + 1, 2, 1, '#9cc848');
        }
      }
      px(3, 11, 5, 3, '#ff9a2a');
      px(4, 10, 3, 4, '#ffc24a');
      px(5, 11, 1, 2, '#fff6c0');
    },
    { oy: 5, fps: 1.5 },
  );

  // ============================================================ bullets
  enemyBullet(
    'bonecrypt_bone',
    11,
    7,
    1,
    px => {
      px(2, 2, 7, 3, '#ff9a4a');
      px(2, 3, 7, 1, '#fff4d8');
      for (const x of [0, 8]) {
        px(x, 0, 3, 3, '#ffd9a0');
        px(x, 4, 3, 3, '#ffb870');
        px(x + 1, 1, 1, 1, '#fff');
      }
    },
    { r: 3.2, spin: 7 },
  );
  enemyBullet(
    'bonecrypt_note',
    9,
    11,
    2,
    (px, f) => {
      px.ell(3, 8, 3, 2.4, '#ff3a8a');
      px(1, 7, 3, 2, '#ffd0e4');
      px(5, 1, 1, 7, '#ff9ac4');
      px(6, 1, 2, 2, '#ff3a8a');
      px(7, 3, 1, f ? 3 : 2, '#ff9ac4');
    },
    { r: 3, fps: 6 },
  );
  enemyBullet(
    'bonecrypt_flame',
    8,
    9,
    3,
    (px, f) => {
      px.ell(4, 6, 3.4, 3, '#ff7a2a');
      px.ell(4, 5, 2, 3, '#ffc04a');
      px([3, 4, 5][f], 0, 1, 3, '#ff7a2a');
      px(3, 5, 2, 2, '#fffbe0');
    },
    { r: 3, fps: 10 },
  );
  enemyBullet(
    'sewers_drop',
    9,
    9,
    2,
    (px, f) => {
      px.disc(4, 4, 4, '#b8d818');
      px.disc(4, 4, 3, '#ecff5a');
      px(2, 2, 3, 3, '#fff');
      if (f) px(5, 6, 2, 1, '#8aa410');
    },
    { r: 3.2 },
  );
  enemyBullet(
    'sewers_glob',
    15,
    15,
    2,
    (px, f) => {
      px.disc(7, 7, 6.6, '#d8781a');
      px.disc(7, 7, 5.4, '#ffb52a');
      px.disc(6, 6, 3, '#ffe89a');
      px(4, 4, 2, 2, '#fff');
      px(f ? 9 : 8, 9, 2, 2, '#d8781a');
    },
    { r: 5.5, fps: 6 },
  );
  enemyBullet(
    'rootruin_petal',
    9,
    7,
    2,
    (px, f) => {
      px.ell(4, 3, 4, 3, '#ff5a9a');
      px.ell(4, 3, 3, 1.6 + f * 0.5, '#ffb0d0');
      px(3, 2, 3, 1, '#fff');
      px(7, 3, 2, 1, '#ff5a9a');
    },
    { r: 3, spin: 2.4 },
  );
  enemyBullet(
    'rootruin_leaf',
    11,
    7,
    2,
    (px, f) => {
      px.ell(5, 3, 4, 2.6 + f * 0.4, '#ff6a1a');
      px.ell(5, 3, 3, 1.6, '#ffb43a');
      px(2, 3, 6, 1, '#fff2b0');
      px(9, 3, 2, 1, '#ff6a1a');
    },
    { r: 3, orient: true },
  );
  enemyBullet(
    'rootruin_seed',
    9,
    7,
    1,
    px => {
      px.ell(4, 3, 4, 3, '#e8782a');
      px.ell(4, 3, 3, 2, '#ffd45a');
      px(2, 2, 3, 1, '#fff');
    },
    { r: 3, orient: true },
  );
  enemyBullet(
    'rootruin_icicle',
    13,
    5,
    1,
    px => {
      px(0, 1, 9, 3, '#58c8ff');
      px(9, 2, 4, 1, '#ffffff');
      px(1, 2, 10, 1, '#ffffff');
      px(2, 1, 6, 1, '#d0f6ff');
    },
    { r: 2.6, orient: true },
  );
  enemyBullet(
    'rootruin_flake',
    9,
    9,
    1,
    px => {
      px(4, 0, 1, 9, '#c8f2ff');
      px(0, 4, 9, 1, '#c8f2ff');
      px.line(1, 1, 7, 7, '#7ad4ff');
      px.line(7, 1, 1, 7, '#7ad4ff');
      px(3, 3, 3, 3, '#fff');
    },
    { r: 3, spin: 1.6 },
  );

  // ============================================================ small enemy art
  // [leg swing, bob]
  // --- Rattler: wobbly skeleton with a violet scarf. 0-3 walk, 4-5 windup, 6 lunge, 7 pile

  // --- Candlewick: floating skull with a candle for a hat; flame swells while charging

  // --- Thurifer: hooded monk; the censer itself is drawn live on its chain

  // --- Sexton: tiny hat, large handbell, larger nerves. 0-3 run, 4-5 ring

  // --- Pallbearer: bruiser under a coffin. 0-3 walk, 4 heave, 5 slam

  // --- Gutter Rat: tin-can helmet. 0-3 run, 4-5 sniff

  // --- Gulper: frog that lives in puddles. 0-1 idle, 2-3 swelling, 4 spit
  /** gulper: a drain toad, warty and slime-dark; heavy lids over slit eyes, a long lipless mouth, a throat sac that swells pale and veined */

  G.paint(
    'sewers_ripple',
    24,
    12,
    4,
    (px, f) => {
      const r = 4 + f * 2;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        px(12 + cos(a) * r, 6 + sin(a) * r * 0.45, 1, 1, f > 2 ? '#3a98a4' : '#9cf0e0');
      }
      px(9, 4, 2, 2, '#ffe24a');
      px(14, 4, 2, 2, '#ffe24a');
    },
    { outline: false, fps: 6 },
  );
  // --- Slurry: ambulatory sludge with a fish in it
  G.paint(
    'sewers_slurry',
    22,
    19,
    4,
    (px, f) => {
      const q = [0, 1, 2, 1][f];
      const w = 9 + q * 0.7;
      const h = 8 - q * 0.9;
      const y = 17 - h;
      px.ell(11, 16, w + 1, 2.5, '#1e3a18');
      ball(px, 11, y, w, h, ['#2a4a1c', '#4a6e24', '#6e8e2e', '#b8c86a']);
      // sewage mound: a rib, a bottle neck, a bone, and two drowned lights
      px.line(5, y + 1, 9, y - 2, '#c8c0a0');
      px.line(6, y + 2, 10, y - 1, '#8a8470');
      px(14, y - 3, 2, 4, '#3a6a6a');
      px(14, y - 4, 2, 1, '#9ad0c8');
      px(9, y + 3, 2, 2, '#8a8470');
      px(9, y + 3, 1, 1, '#d8d0b0');
      px(7, y - h * 0.25, 1, 1, '#e8f45a');
      px(13, y - h * 0.05, 1, 1, '#c8d44a');
      px(4 + f, 14, 1, 3, '#8a9a3a');
      px(17 - f, 15, 1, 2, '#6e8e2e');
    },
    { oy: 13 },
  );
  // --- Brolly Newt. 0-3 walk, 4-5 twirl pose; umbrella separate

  // --- Manhole Crab. 0-3 sidle, 4 claws up, 5 hidden in shell

  // --- poppable bubble (0-1 wobble, 2-3 about to burst)
  G.paint('sewers_bubble', 21, 21, 4, (px, f) => {
    const hot = f > 1;
    const rx = 9 + (f % 2) * 0.8;
    const ry = 9.8 - (f % 2) * 0.8;
    const x = 10;
    const y = 10;
    px.ell(x, y, rx, ry, hot ? '#ffb52a' : '#a8f0e0');
    px.ell(x, y, rx - 1.4, ry - 1.4, hot ? 'rgba(160,80,20,1)' : '#2a8078');
    px.ell(x, y, rx - 3, ry - 3, hot ? '#c8782a' : '#246c68');
    px(5, 4, 4, 2, '#fff');
    px(4, 6, 2, 2, '#fff');
    px(13, 14, 3, 1, hot ? '#ffe89a' : '#d0fff0');
    px.disc(10, 10, 2.4, hot ? '#fff0a0' : '#ecff5a');
  });

  // --- Acorn Cadet. 0-3 march, 4 salute/windup; ball sprite for roll
  /** acorn cadet: a nut-shell trooper; the cap is a helmet pulled low, the face a dark visor slot with two small lights */

  // --- Snapdragon spitter. 0-1 sway, 2 puffed, 3 spit, sprout frames 4-6
  /** snapdragon: a carnivorous bloom on a thorned stalk; the petals are jaws, the middle is a throat ringed with thorn teeth */

  // --- Rootcaller: short-sighted mole druid. 0-3 shuffle, 4-5 cast

  // --- Pollen Nurse moth. 0-3 flap

  // --- Moss Idol bruiser. 0-3 stomp, 4 dormant, 5 raised, 6 slam

  // ============================================================ miniboss art
  // Sir Ribald the Unburied: rusted plate, violet plume; the sword is drawn live

  // Madame Siphon the eel: 0 idle, 1 idle, 2 mouth open, 3-5 sinking

  G.paint(
    'sewers_foam',
    34,
    12,
    3,
    (px, f) => {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        px.disc(
          17 + cos(a) * (12 + ((i + f) % 3)),
          6 + sin(a) * 3.4,
          1.6 + ((i + f) % 2),
          i % 3 ? '#7ad8cc' : '#e0fff6',
        );
      }
    },
    { outline: false, fps: 7 },
  );
  // Old Mother Thistle: 0-3 trot, 4 pawing, 5 dazed

  // ============================================================ boss art
  // Maestro Ossifer: body + heads; arms and baton are drawn live

  // the orchestra: spectral players 0 strings, 1 drum, 2 horn, 3 harp  (frames 2n idle, 2n+1 playing)
  G.paint('bonecrypt_orch', 26, 28, 8, (px, f) => {
    const k = f >> 1;
    const p = f & 1;
    const y = 4 - p;
    for (let i = 0; i < 6; i++) {
      px(7 + i * 0.8 + (p ? 1 : 0), y + 16 + i, 11 - i * 1.7, 1, i > 3 ? '#4a3080' : '#5a3a98');
    }
    px(6, y + 8, 13, 9, '#5a3a98');
    px(6, y + 8, 4, 9, '#8a62cc');
    px(11, y + 8, 3, 3, '#fffaf0');
    stamp(px, 8, y + 1, { ...BONE, B: '#e4dcf8', b: '#b8a8e0', s: '#7a68a8' }, SKULL);
    px(8, y - 1, 8, 2, '#2e1c46');
    if (p) {
      px(9, y + 3, 2, 2, '#ffd070');
      px(12, y + 3, 2, 2, '#ffd070');
    }
    if (k === 0) {
      ball(px, 17, y + 11, 3.4, 4.4, ['#7a3a1c', '#b8622a', '#f0a04a', null]);
      px(17, y + 1, 2, 8, '#5a2a18');
      px.line(p ? 10 : 13, y + 14, p ? 24 : 25, y + (p ? 6 : 10), '#fff6da');
    }
    if (k === 1) {
      px(2, y + 15, 21, 8, '#a83a4a');
      px(2, y + 15, 7, 8, '#d8606a');
      px(2, y + 14, 21, 2, '#f4ead0');
      px(2, y + 22, 21, 1, '#ffd45a');
      px.line(4, y + 8, 7, y + (p ? 13 : 8), '#f4ead0', 2);
      px.line(21, y + 8, 18, y + (p ? 13 : 5), '#d0be9c', 2);
    }
    if (k === 2) {
      px.line(15, y + 6, 20, y + 8 - p, '#ffd45a', 2);
      px.ell(22, y + 9 - p, 3, 4.6, '#f0b83a');
      px.ell(22, y + 9 - p, 1.6, 3, '#5a3010');
      px.disc(17, y + 12, 3, '#c08a2a');
      px(17, y + 11, 1, 1, '#1c1028');
    }
    if (k === 3) {
      px.line(18, y - 1, 24, y + 4, '#ffd45a', 2);
      px.line(18, y - 1, 19, y + 20, '#f0b83a', 2);
      px.line(24, y + 4, 20, y + 20, '#c08a2a', 2);
      for (let i = 0; i < 3; i++) px(20 + i, y + 3 + i * 2, 1, 14 - i * 4, '#fff');
    }
  });
  // King Bulgor

  // The Oakenhart: bark stag whose antlers carry the season
  const SEASON = [
    ['#28301c', '#434e2a', '#66703a', '#8e9252'],
    ['#3a2016', '#6a3a20', '#96562c', '#be8448'],
    ['#38465a', '#5e7488', '#92a8b4', '#c8d8dc'],
  ];
  const BARK = [
    ['#1e1814', '#362c24', '#54463a', '#7a6852'],
    ['#201612', '#3c2a20', '#5e4432', '#866248'],
    ['#1e2028', '#363c48', '#565e6a', '#848e98'],
  ];

  // ============================================================ props (dungeon scatters these)
  const breakable = (type, spr, cols, o = {}) => {
    G.objTypes[type] = {
      r: o.r || 6,
      solid: true,
      blockShot: true,
      light: o.light,
      draw: (c, ob) => G.draw(c, spr, o.fps ? ob.t * o.fps : ob.id, ob.dx, ob.dy),
      onShot(ob) {
        if (ob.dead) return;
        ob.dead = true;
        G.castFx('f1_bits', ob.x, ob.y - 3, { c: cols });
        G.castSfx(o.sfx || 'crumble', ob.x, ob.y);
        G.delObj(ob);
        if (G.dropLoot && G.R.chance(o.loot || 0.22)) {
          G.dropLoot(ob.x, ob.y, G.R.chance(0.12) ? { heart: 1 } : { gold: G.R.i(1, 3) });
        }
        if (o.brk) o.brk(ob);
      },
    };
  };
  const fixture = (type, spr, light, r = 6, fps = 6) => {
    G.objTypes[type] = { r, solid: true, light, draw: (c, ob) => G.draw(c, spr, ob.t * fps, ob.dx, ob.dy) };
  };
  G.fxTypes.f1_bits = (x, y, o) => G.burst(x, y, 14, o.c || ['#ccc', '#888'], 75, 0.6, { grav: 150 });
  G.paint(
    'bonecrypt_urn',
    11,
    14,
    2,
    (px, f) => {
      ball(px, 5.5, 8, 5, 5, ['#4a3658', '#75587e', '#a886a4', '#e4c8d4']);
      px(3, 1, 5, 3, '#75587e');
      px(2, 0, 7, 2, '#a886a4');
      px(2, 7, 7, 1, '#f0c050');
      if (f) px(4, 9, 3, 2, '#f0c050');
      px(3, 12, 5, 1, '#4a3658');
    },
    { oy: 11 },
  );
  G.paint(
    'bonecrypt_brazier',
    15,
    20,
    4,
    (px, f) => {
      px(6, 11, 3, 7, '#94806e');
      px(6, 11, 1, 7, '#e8dcbc');
      px(3, 17, 9, 2, '#d0be9c');
      px(2, 8, 11, 4, '#5f5264');
      px(2, 8, 11, 1, '#9a8a94');
      px(5, 9, 5, 3, '#d0be9c');
      px(5, 10, 1, 1, '#2a1a36');
      px(8, 10, 1, 1, '#2a1a36');
      const h = [6, 7, 5, 8][f];
      px.ell(7.5, 6, 4, h * 0.5, '#ff8a2a');
      px(6 + (f % 2), 8 - h, 3, h, '#ffb84a');
      px(7, 5, 2, 3, '#fff6c0');
    },
    { oy: 16 },
  );
  G.paint(
    'bonecrypt_tomb',
    18,
    23,
    1,
    px => {
      px(2, 4, 13, 17, '#75667a');
      px(4, 2, 9, 2, '#75667a');
      px(3, 3, 11, 1, '#75667a');
      px(2, 4, 2, 17, '#a594a4');
      px(4, 2, 7, 1, '#b8a6b4');
      px(13, 5, 2, 16, '#4c4058');
      px(5, 7, 7, 1, '#4c4058');
      px(5, 9, 5, 1, '#4c4058');
      px(5, 11, 6, 1, '#4c4058');
      px(0, 19, 18, 3, '#5a4c5c');
      px(0, 19, 18, 1, '#8a7a88');
      px(3, 17, 2, 2, '#9a62c8');
      px(4, 16, 1, 1, '#cfa2f0');
    },
    { oy: 18 },
  );
  G.paint(
    'sewers_barrel',
    13,
    15,
    2,
    (px, f) => {
      px(1, 1, 11, 13, '#7a5638');
      px(0, 4, 13, 7, '#7a5638');
      px(1, 2, 3, 11, '#a87848');
      px(10, 3, 2, 10, '#4e3424');
      px(1, 1, 11, 2, '#c09058');
      px(0, 5, 13, 1, '#7c9a98');
      px(0, 10, 13, 1, '#4a6663');
      if (f) {
        px(6, 6, 3, 4, '#7ed44a');
        px(7, 10, 1, 3, '#7ed44a');
      }
    },
    { oy: 12 },
  );
  G.paint(
    'sewers_jar',
    11,
    14,
    4,
    (px, f) => {
      px(2, 0, 7, 2, '#a8623a');
      px(1, 2, 9, 11, '#3a7a78');
      px(2, 3, 7, 9, '#58b8a4');
      px(3 + (f % 2), 5 + [0, 1, 2, 1][f], 4, 3, '#d8ff8a');
      px(4, 6 + [0, 1, 2, 1][f], 2, 1, '#fff');
      px(2, 3, 1, 7, '#d8fff0');
      px(1, 12, 9, 1, '#204a4a');
    },
    { oy: 11 },
  );
  G.paint(
    'sewers_valve',
    17,
    18,
    1,
    px => {
      px(6, 6, 5, 11, '#7e6a46');
      px(6, 6, 2, 11, '#c0a468');
      px(4, 15, 9, 3, '#5a4a34');
      px(4, 15, 9, 1, '#a08852');
      px.disc(8.5, 6, 6, '#8a2e2a');
      px.disc(8, 5.6, 5, '#d8503a');
      px.disc(8.5, 6, 3, '#0b1a1a');
      px(8, 0, 1, 12, '#ff8a60');
      px(3, 5, 12, 1, '#ff8a60');
      px(7, 5, 3, 3, '#ffd070');
    },
    { oy: 14 },
  );
  G.paint(
    'rootruin_pot',
    13,
    14,
    2,
    (px, f) => {
      ball(px, 6.5, 8, 5.6, 5, ['#6a3a20', '#a8622e', '#d8924a', '#ffd89a']);
      px(3, 2, 7, 2, '#d8924a');
      px(3, 4, 7, 1, '#6a3a20');
      for (let i = 0; i < 4; i++) px(2 + i * 3, 7 + ((i + f) % 2), 2, 1, '#f0d080');
      if (f) {
        px(5, 0, 1, 3, '#7ba63a');
        px(7, 0, 2, 2, '#9cc848');
      }
    },
    { oy: 11 },
  );
  G.paint(
    'rootruin_bloom',
    17,
    24,
    4,
    (px, f) => {
      px.line(8, 22, 9, 9, '#4a7a28', 2);
      px.line(8, 21, 2, 19, '#5f8a2e', 2);
      px.line(9, 21, 15, 18, '#355a1c', 2);
      const r = 4.6 + (f % 2) * 0.6;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px.disc(8.5 + cos(a) * 4, 7 + sin(a) * 3.6, 3, i % 2 ? '#e07a1e' : '#ff9a2a');
      }
      px.disc(8.5, 7, r - 1, '#ffc84a');
      px.disc(8, 6.4, r - 2.6, '#fff6c0');
    },
    { oy: 19, fps: 3 },
  );
  G.paint(
    'rootruin_pillar',
    18,
    32,
    2,
    (px, f) => {
      const t = f ? 9 : 0;
      px(2, 2 + t, 14, 28 - t, '#947040');
      px(2, 2 + t, 4, 28 - t, '#c49a58');
      px(13, 2 + t, 3, 28 - t, '#6a5030');
      px(8, 4 + t, 1, 24 - t, '#6a5030');
      px(11, 4 + t, 1, 24 - t, '#6a5030');
      px(0, 26, 18, 5, '#8a6a3c');
      px(0, 26, 18, 1, '#d8b068');
      if (f) {
        px(2, 8, 5, 4, '#947040');
        px(9, 9, 4, 2, '#947040');
      } else {
        px(0, 0, 18, 4, '#a5834a');
        px(0, 0, 18, 1, '#e4bc78');
      }
      px(2, 2 + t, 9, 2, '#5f8a2e');
      for (let j = 0; j < 14; j++) {
        px(4 + sin(j * 0.6) * 2, 4 + t + j, 2, 1, j % 3 ? '#4a7a28' : '#9cc848');
      }
    },
    { oy: 26 },
  );
  breakable('bonecrypt_urn', 'bonecrypt_urn', ['#a886a4', '#75587e', '#4a3658']);
  fixture('bonecrypt_brazier', 'bonecrypt_brazier', 72, 6, 9);
  fixture('bonecrypt_tomb', 'bonecrypt_tomb', 0, 7);
  breakable('sewers_barrel', 'sewers_barrel', ['#a87848', '#7a5638', '#7c9a98']);
  breakable('sewers_jar', 'sewers_jar', ['#d8ff8a', '#58b8a4', '#d8fff0'], { light: 46, sfx: 'shatter', fps: 4 });
  fixture('sewers_valve', 'sewers_valve', 0, 7);
  breakable('rootruin_pot', 'rootruin_pot', ['#d8924a', '#a8622e', '#6a3a20']);
  fixture('rootruin_bloom', 'rootruin_bloom', 70, 5, 3);
  G.objTypes.rootruin_pillar = {
    r: 8,
    solid: true,
    blockShot: true,
    draw: (c, o) => G.draw(c, 'rootruin_pillar', o.id, o.dx, o.dy),
  };

  // ============================================================ theme mechanics & ambience (visuals run on every machine)
  const inView = (x, y, m = 20) => abs(x - G.cam.x) < G.view.w / 2 + m && abs(y - G.cam.y) < G.view.h / 2 + m;
  const spotInView = () => {
    const x = G.cam.x + (Math.random() - 0.5) * G.view.w;
    const y = G.cam.y + (Math.random() - 0.5) * G.view.h;
    const tx = floor(x / 16);
    const ty = floor(y / 16);
    const f = G.floor;
    return G.walkable(G.tile(tx, ty)) && f.seen && f.seen[ty * f.w + tx] ? { x, y } : null;
  };
  let COV = null;
  let flats = new Set();
  let flatT = 0;
  const FIXN = (x, y) => {
    const v = (a, b) => (hsh(a * 3 + 11, b * 5 + 7) % 1000) / 1000;
    const s = 4.2;
    const X = floor(x / s);
    const Y = floor(y / s);
    const u = x / s - X;
    const w = y / s - Y;
    return G.lerp(G.lerp(v(X, Y), v(X + 1, Y), u), G.lerp(v(X, Y + 1), v(X + 1, Y + 1), u), w);
  };
  let FIX = [];
  let LIT = [];
  let drips = [];
  let snares = new Map();
  const seenT = (x, y) => {
    const f = G.floor;
    return f.seen && f.seen[y * f.w + x];
  };
  G.on('floor', f => {
    FIX = [];
    LIT = [];
    drips = [];
    covDirty = true;
    flatKey = '';
    snares.clear();
    if (f.theme.floor !== 1 || !f.theme.f1) return;
    COV = new Uint8Array(f.w * f.h);
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < f.w; x++) {
        if (f.tiles[y * f.w + x] === T.FLOOR) {
          const n = FIXN(x, y) - f.theme.coverMin;
          if (n > 0) COV[y * f.w + x] = 1 + min(2, floor(n * 14)) * 2 + (hsh(x, y) & 1);
        }
      }
    }
    const every = f.theme.fixEvery;
    for (let y = 1; y < f.h - 1; y++) {
      for (let x = 1; x < f.w - 1; x++) {
        if (
          G.tile(x, y) === T.WALL &&
          G.tile(x, y + 1) === T.FLOOR &&
          G.tile(x - 1, y + 1) === T.FLOOR &&
          G.tile(x + 1, y + 1) === T.FLOOR &&
          hsh(x, y * 7) % every === 0 &&
          !FIX.some(q => q.y === y && abs(q.x - x) < 3)
        ) {
          FIX.push({ x, y, k: hsh(y, x) % 3 });
        }
      }
    }
    if (f.theme.id === 'bonecrypt') {
      for (const r of f.rooms) {
        for (let y = r.y + 1; y < r.y + r.h; y++) {
          for (const [x, d] of [
            [r.x, -1],
            [r.x + r.w - 1, 1],
          ]) {
            if (
              G.tile(x, y) === T.FLOOR &&
              G.tile(x + d, y) === T.WALL &&
              G.tile(x + d, y - 1) === T.WALL &&
              G.tile(x + d, y + 1) === T.WALL &&
              hsh(x, y * 3) % (r.type === 'boss' ? 3 : 7) === 0 &&
              !FIX.some(q => q.x === x && abs(q.y - y) < 2)
            ) {
              FIX.push({ x, y, k: hsh(y, x) % 3, g: d });
            }
          }
        }
      }
    }
  });
  const fixLights = r => () => {
    LIT.length = 0;
    for (const q of FIX) {
      if (seenT(q.x, q.y) && inView(q.x * 16, q.y * 16, r)) {
        LIT.push(q.L || (q.L = { x: q.x * 16 + 8, y: q.y * 16 + 12, r }));
      }
    }
    return LIT;
  };
  // ground cover is baked into one padded view-sized canvas, rebuilt only when the camera leaves the padding or tiles/plates change
  const PAD = 48;
  let covC = null;
  let covX = 0;
  let covY = 0;
  let covDirty = true;
  let flatKey = '';
  G.on('tile', () => {
    covDirty = true;
  });
  const drawCover = (c, name) => {
    const f = G.floor;
    const vw = G.view.w + PAD * 2;
    const vh = G.view.h + PAD * 2;
    const L = Math.round(G.cam.x - vw / 2);
    const U = Math.round(G.cam.y - vh / 2);
    if (G.time - flatT > 0.5 || G.time < flatT) {
      flatT = G.time;
      const S = new Set();
      for (const o of G.objs) {
        const d = G.objTypes[o.type];
        if (d && d.flat) {
          for (let j = -1; j < 2; j++) {
            for (let i = -1; i < 2; i++) S.add((floor(o.y / 16) + j) * f.w + floor(o.x / 16) + i);
          }
        }
      }
      const k = [...S].join();
      if (k !== flatKey) {
        flatKey = k;
        flats = S;
        covDirty = true;
      }
    }
    if (!covC || covC.width !== vw || covC.height !== vh) {
      covC = G.canvas(vw, vh);
      covDirty = true;
    }
    if (covDirty || abs(L - covX) > PAD - 12 || abs(U - covY) > PAD - 12) {
      covDirty = false;
      covX = L;
      covY = U;
      const q = covC.getContext('2d');
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.clearRect(0, 0, vw, vh);
      q.translate(-L, -U);
      const x0 = max(1, floor(L / 16) - 1);
      const y0 = max(1, floor(U / 16) - 1);
      const x1 = min(f.w - 1, x0 + vw / 16 + 3);
      const y1 = min(f.h - 1, y0 + vh / 16 + 3);
      for (let p = 0; p < 2; p++) {
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const i = y * f.w + x;
            const v = COV[i];
            if (v && f.tiles[i] === T.FLOOR && !flats.has(i)) {
              const ok =
                f.tiles[i - 1] === T.FLOOR &&
                f.tiles[i + 1] === T.FLOOR &&
                f.tiles[i - f.w] === T.FLOOR &&
                f.tiles[i + f.w] === T.FLOOR;
              const h = hsh(x * 3, y * 5);
              G.draw(
                q,
                name + p,
                ok ? v - 1 : (v - 1) & 1,
                x * 16 + 8 + (ok ? (h % 9) - 4 : 0),
                y * 16 + 8 + (ok ? ((h >> 5) % 7) - 3 : 0),
              );
            }
          }
        }
      }
    }
    c.drawImage(covC, covX, covY);
  };
  const stillWall = q => q.g || G.tile(q.x, q.y) === T.WALL;
  // -- spikes: a room-wide two-beat cycle so neighbouring 2×2 blocks alternate
  const SPK = 2.8;
  const spikePhase = (x, y) => (G.time + ((((x >> 1) + (y >> 1)) & 1) * SPK) / 2) % SPK;
  const spikeFrame = k => (k < 1.45 ? 0 : k < 1.95 ? 1 : k < 2.02 ? 2 : k < 2.7 ? 3 : 2);
  // -- snare roots: touched → stirs .55s → snaps
  G.rpc.f1_snare = (x, y) => {
    snares.set(x + ',' + y, G.time);
    if (inView(x * 16, y * 16)) G.sfx('click', x * 16, y * 16);
  };
  const snareT = (x, y) => {
    const t = snares.get(x + ',' + y);
    return t == null ? 9 : G.time - t;
  };
  const M = {};
  M.bonecrypt = {
    drawTile(c, x, y, t) {
      if (t === T.HAZ) {
        c.drawImage(G.sprites.bonecrypt_spikes.frames[spikeFrame(spikePhase(x, y))], x * 16, y * 16);
        return true;
      }
      c.drawImage(G.sprites.bonecrypt_grave.frames[[0, 0, 1, 0, 0, 2, 0][hsh(x, y) % 7]], x * 16, y * 16);
      c.fillStyle = '#7d6a78';
      if (G.tile(x, y - 1) !== t) c.fillRect(x * 16, y * 16, 16, 1);
      if (G.tile(x - 1, y) !== t) c.fillRect(x * 16, y * 16, 1, 16);
      c.fillStyle = '#1c1226';
      if (G.tile(x, y + 1) !== t) c.fillRect(x * 16, y * 16 + 15, 16, 1);
      if (G.tile(x + 1, y) !== t) c.fillRect(x * 16 + 15, y * 16, 1, 16);
      for (const p of G.players) {
        if (!p.dead && Math.floor(p.x / 16) === x && Math.floor(p.y / 16) === y) {
          for (let i = 0; i < 3; i++) {
            G.draw(
              c,
              'bonecrypt_hand',
              min(2, abs(sin(G.time * 3 + i * 2)) * 3),
              x * 16 + 3 + i * 5,
              y * 16 + 10 + (i % 2) * 5,
            );
          }
        }
      }
      return true;
    },
    onTile(p, t) {
      if (t === T.HAZ) {
        const k = spikePhase(Math.floor(p.x / 16), Math.floor(p.y / 16));
        if (k > 2.0 && k < 2.65) G.damagePlayer(p, 1, 'a spike trap');
      } else {
        p.slowMul = 0.58;
      }
    },
    update() {
      if (G.frame % 9 === 0) {
        const s = spotInView();
        if (s) {
          G.part({
            x: s.x,
            y: s.y,
            vx: 4 + Math.random() * 4,
            vy: -3 - Math.random() * 3,
            life: 2.4,
            col: Math.random() < 0.25 ? '#b48aec' : '#a8988c',
          });
        }
      }
      if (G.frame % 5 === 0 && FIX.length) {
        const q = FIX[(Math.random() * FIX.length) | 0];
        if (inView(q.x * 16, q.y * 16) && seenT(q.x, q.y)) {
          G.part({ x: q.x * 16 + 4 + Math.random() * 8, y: q.y * 16 + 3, vy: -12, life: 0.9, col: '#ffb84a' });
        }
      }
    },
    drawUnder(c) {
      drawCover(c, 'bonecrypt_cover');
      for (const q of FIX) {
        if (stillWall(q) && inView(q.x * 16, q.y * 16)) {
          const cx = q.x * 16 + 8 + (q.g || 0) * 3;
          G.draw(c, 'bonecrypt_candle', G.time * 7 + q.k, cx, q.y * 16 + 16);
          G.glow(c, cx, q.y * 16 + 14, 34, '#ff9a3c', 0.34 + 0.04 * sin(G.time * 9 + q.k * 2));
        }
      }
    },
  };
  const curDir = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  M.sewers = {
    drawTile(c, x, y, t, m) {
      if (t === T.HAZ) {
        const s = G.sprites.sewers_toxic;
        c.drawImage(s.frames[(floor(G.time * 4) + (x + y)) & 3], x * 16, y * 16);
        c.fillStyle = '#1c3a1c';
        if (G.tile(x, y - 1) !== T.HAZ) {
          c.fillRect(x * 16, y * 16, 16, 2);
          c.fillStyle = '#c4f05c';
          c.fillRect(x * 16, y * 16 + 2, 16, 1);
        }
        return true;
      }
      const im = G.sprites.sewers_current.frames[floor(G.time * 14) & 7];
      if (!m) {
        c.drawImage(im, x * 16, y * 16);
      } else {
        c.save();
        c.translate(x * 16 + 8, y * 16 + 8);
        c.rotate((m * PI) / 2);
        c.drawImage(im, -8, -8);
        c.restore();
      }
      c.fillStyle = '#8ae8dc';
      if (G.tile(x, y - 1) !== T.SPEC) c.fillRect(x * 16, y * 16, 16, 1);
      if (G.tile(x, y + 1) !== T.SPEC) c.fillRect(x * 16, y * 16 + 15, 16, 1);
      if (G.tile(x - 1, y) !== T.SPEC) c.fillRect(x * 16, y * 16, 1, 16);
      if (G.tile(x + 1, y) !== T.SPEC) c.fillRect(x * 16 + 15, y * 16, 1, 16);
      return true;
    },
    onTile(p, t, m, dt) {
      if (t === T.HAZ) {
        p.slowMul = 0.7;
        p.f1tox = G.time - (p.f1toxT || -9) < 0.1 ? (p.f1tox || 0) + dt : 0;
        p.f1toxT = G.time;
        if (G.frame % 6 === 0) {
          G.part({ x: p.x + Math.random() * 8 - 4, y: p.y, vy: -20, life: 0.5, col: '#c4f05c', size: 2 });
        }
        if (p.f1tox > 0.4) G.damagePlayer(p, 1, 'foul water');
        return;
      }
      const d = curDir[m || 0];
      return { x: d[0] * 48, y: d[1] * 48 };
    },
    update(dt) {
      if (G.isHost()) {
        for (const e of G.enemyList) {
          const d = G.enemies[e.type];
          if (!d.fly && !d.boss && !d.anchored && !d.heavy && e.spawnT <= 0 && G.tileAt(e.x, e.y) === T.SPEC) {
            const v = curDir[G.floor.meta[Math.floor(e.y / 16) * G.floor.w + Math.floor(e.x / 16)] || 0];
            G.move(e, v[0] * 34 * dt, v[1] * 34 * dt, min(e.r, 7), false);
          }
        }
      }
      if (G.frame % 7 === 0 && drips.length < 24) {
        const s = spotInView();
        if (s) drips.push({ x: s.x | 0, y: s.y | 0, t: 0 });
      }
      for (const d of drips) d.t += dt;
      drips = drips.filter(d => d.t < 1.1);
      for (const e of G.enemyList) {
        if (e.type === 'sewers_toadking' && e.anim === 7 && e.at > 0.5) {
          for (const p of G.locals()) {
            if (!p.downed && !p.dead && !(p.dashT > 0)) {
              const D = G.dist(e.x, e.y, p.x, p.y);
              if (D > 34) {
                const a = G.ang(p.x, p.y, e.x, e.y);
                G.move(p, cos(a) * 40 * dt, sin(a) * 40 * dt, 4, false);
              }
            }
          }
        }
      }
    },
    drawUnder(c) {
      drawCover(c, 'sewers_cover');
      for (const q of FIX) {
        if (stillWall(q) && inView(q.x * 16, q.y * 16)) {
          if (q.k === 1) {
            G.draw(c, 'sewers_pipe', 0, q.x * 16 + 6, q.y * 16 + 8);
            const k = (G.time * 0.8 + q.x * 0.37) % 1;
            c.fillStyle = '#a8f0e0';
            c.fillRect(q.x * 16 + 9, q.y * 16 + 14 + k * k * 12, 1, 3);
            if (k > 0.85) c.fillRect(q.x * 16 + 6, q.y * 16 + 26, 7, 1);
          } else {
            G.draw(c, 'sewers_lamp', G.time * 1.3 + q.k, q.x * 16 + 8, q.y * 16 + 6);
            G.glow(c, q.x * 16 + 8, q.y * 16 + 10, 34, '#9cf04a', 0.24);
          }
        }
      }
      for (const d of drips) {
        if (d.t < 0.4) {
          c.fillStyle = '#a8f0e0';
          c.fillRect(d.x, d.y - (1 - d.t / 0.4) * 70, 1, 4);
        } else {
          const k = (d.t - 0.4) / 0.7;
          c.globalAlpha = (1 - k) * 0.7;
          c.strokeStyle = '#7ad8cc';
          c.beginPath();
          c.ellipse(d.x + 0.5, d.y + 0.5, 2 + k * 8, 1 + k * 3.4, 0, 0, TAU);
          c.stroke();
          c.globalAlpha = 1;
        }
      }
    },
  };
  G.paint(
    'rootruin_shaft',
    90,
    150,
    1,
    (px, f, x) => {
      for (const [o, w, a] of [
        [0, 34, 0.5],
        [5, 24, 0.5],
        [10, 13, 0.6],
      ]) {
        x.globalAlpha = a * 0.5;
        for (let j = 0; j < 150; j++) {
          if (j > 118) x.globalAlpha = a * 0.5 * (1 - (j - 118) / 32);
          px(56 - j * 0.36 + o, j, w, 1, '#ffd884');
        }
      }
      x.globalAlpha = 1;
    },
    { outline: false, ox: 30, oy: 118 },
  );
  M.rootruin = {
    drawTile(c, x, y, t) {
      if (t === T.HAZ) {
        const k = snareT(x, y);
        c.drawImage(
          G.sprites.rootruin_snare.frames[k < 0.55 ? 1 : k < 0.62 ? 2 : k < 0.95 ? 3 : k < 1.05 ? 2 : 0],
          x * 16 + (k < 0.55 && G.frame % 6 < 3 ? 1 : 0),
          y * 16,
        );
        return true;
      }
      c.drawImage(G.sprites.rootruin_sun.frames[(floor(G.time * 5) + x * 3 + y) & 3], x * 16, y * 16);
      return true;
    },
    onTile(p, t) {
      if (t === T.HAZ) {
        const x = Math.floor(p.x / 16);
        const y = Math.floor(p.y / 16);
        const k = snareT(x, y);
        if (k > 1.5) {
          G.cast('f1_snare', x, y);
        } else if (k > 0.57 && k < 0.92) G.damagePlayer(p, 1, 'thorns');
      } else {
        p.slowMul = 1.22;
        if (p.dashCdT > 0) p.dashCdT -= G.DT * 0.6;
        if (G.frame % 8 === 0) {
          G.part({ x: p.x + Math.random() * 10 - 5, y: p.y, vy: -22, life: 0.6, col: '#ffe89a' });
        }
      }
    },
    update() {
      const boss = G.enemyList.find(e => e.type === 'rootruin_oakenhart');
      const s0 = boss ? boss.aux2 : -1;
      if (G.frame % (boss ? 4 : 11) === 0) {
        const s = spotInView();
        if (s) {
          if (s0 === 2) {
            G.part({
              x: s.x,
              y: s.y,
              vx: -10 + Math.random() * 6,
              vy: 14,
              life: 1.8,
              col: Math.random() < 0.5 ? '#fff' : '#a8dcf4',
              size: Math.random() < 0.3 ? 2 : 1,
            });
          } else if (s0 >= 0) {
            G.part({
              x: s.x,
              y: s.y,
              vx: 8,
              vy: 12,
              life: 1.6,
              col: SEASON[s0][1 + ((Math.random() * 2) | 0)],
              size: 2,
            });
          } else {
            G.part({
              x: s.x,
              y: s.y,
              vx: 5 + Math.random() * 5,
              vy: 4 + Math.random() * 5,
              life: 2.2,
              col: ['#c8d84a', '#e8a83a', '#7ba63a'][(Math.random() * 3) | 0],
              size: 2,
            });
          }
        }
      }
      if (G.frame % 16 === 0) {
        const s = spotInView();
        if (s) G.part({ x: s.x, y: s.y, vx: Math.random() * 12 - 6, vy: -5, life: 2, col: '#ffe89a' });
      }
    },
    drawUnder(c) {
      drawCover(c, 'rootruin_cover');
      for (const q of FIX) {
        if (stillWall(q) && inView(q.x * 16, q.y * 16)) {
          G.draw(c, 'rootruin_vine', G.time * 1.5 + q.k, q.x * 16 + 8, q.y * 16 + 5);
          G.glow(c, q.x * 16 + 8, q.y * 16 + 13, 26, '#ffb03a', 0.3);
        }
      }
    },
    drawOver(c, ox, oy) {
      const b = G.enemyList.some(e => e.type === 'rootruin_oakenhart' && e.aux2 === 2);
      if (b) return;
      const X0 = floor(ox / 144) - 1;
      const Y0 = floor(oy / 144) - 1;
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = Y0; j < Y0 + 5; j++) {
        for (let i = X0; i < X0 + 7; i++) {
          const h = hsh(i + 99, j + 77);
          const x = i * 144 + (h % 90);
          const y = j * 144 + ((h >> 8) % 90);
          const tx = floor(x / 16);
          const ty = floor(y / 16);
          const r =
            tx > 0 && ty > 0 && tx < G.floor.w && ty < G.floor.h
              ? G.floor.rooms[G.floor.roomAt[ty * G.floor.w + tx]]
              : null;
          if (!r || !r.seen || tx < r.x + 2 || tx > r.x + r.w - 6 || ty < r.y + 4 || ty > r.y + r.h - 2) {
            continue;
          }
          c.globalAlpha = 0.13 + 0.05 * sin(G.time * 0.6 + (h % 7));
          G.draw(c, 'rootruin_shaft', 0, x, y);
        }
      }
      c.restore();
    },
  };

  // ============================================================ AI toolkit
  const rm = e => {
    const r = e.room && e.room.w ? e.room : { x: floor(e.x / 16) - 10, y: floor(e.y / 16) - 7, w: 20, h: 14 };
    return {
      r,
      x0: r.x * 16,
      y0: r.y * 16,
      x1: (r.x + r.w) * 16,
      y1: (r.y + r.h) * 16,
      w: r.w * 16,
      h: r.h * 16,
      cx: (r.x + r.w / 2) * 16,
      cy: (r.y + r.h / 2) * 16,
    };
  };
  const keep = (e, x, y, m = 20) => {
    const q = rm(e);
    return { x: G.clamp(x, q.x0 + m, q.x1 - m), y: G.clamp(y, q.y0 + m, q.y1 - m) };
  };
  /** run fn(dt, t) every frame for s seconds (respects slow) */
  function* hold(s, fn) {
    let dt = G.DT;
    for (let t = 0; t < s; t += dt) {
      if (fn && fn(dt, t) === true) return;
      dt = (yield 0) || G.DT;
    }
  }
  const tgt = e => G.ai.target(e) || { x: e.x + 40, y: e.y + 20, vx: 0, vy: 0 };
  const others = (e, n = 4) =>
    G.alive()
      .slice()
      .sort((a, b) => G.dist(e.x, e.y, a.x, a.y) - G.dist(e.x, e.y, b.x, b.y))
      .slice(0, n);
  const lookAt = e => {
    e.face = tgt(e).x >= e.x ? 1 : -1;
  };
  const st = (e, o) => G.strike({ team: 'e', dmg: 1, src: G.enemies[e.type].name, ...o });
  const sh = (e, o) => G.shoot({ x: e.x, y: e.y, src: G.enemies[e.type].name, ...o });
  const pt = (e, n, o) => G.pat(n, { x: e.x, y: e.y, src: G.enemies[e.type].name, ...o });
  const INV = 16;
  const HID = 32;
  G.fxTypes.f1_ring = (x, y, o) => {
    G.part({
      x,
      y,
      shape: 'ring',
      r0: o.a || 4,
      r1: o.r || 30,
      life: o.l || 0.4,
      col: o.c || '#ffd45a',
      size: o.w || 1,
    });
  };
  G.fxTypes.f1_puff = (x, y, o) => {
    G.burst(x, y, o.n || 12, o.c || ['#7ad8cc', '#e0fff6'], o.s || 60, 0.5, { size: 2 });
  };
  /** boss barks */

  /** change many tiles with one message: list of [x,y] */
  G.rpc.f1_tiles = (l, t, m) => {
    for (const [x, y, q] of l) G.rpc.tile(x, y, t, q == null ? m : q);
  };
  const arena = {
    // boss-room tile changes that are always undone
    set(e, l, t) {
      const s = (e.data.tiles = e.data.tiles || {});
      l = l.filter(([x, y]) => G.tile(x, y) === T.FLOOR && G.roomAt(x * 16 + 8, y * 16 + 8) === e.room);
      for (const [x, y] of l) s[x + ',' + y] = 1;
      if (l.length) G.cast('f1_tiles', l, t, 0);
    },
    drop(e, l) {
      const s = e.data.tiles || {};
      l = l.filter(([x, y]) => s[x + ',' + y]);
      for (const [x, y] of l) delete s[x + ',' + y];
      if (l.length) G.cast('f1_tiles', l, T.FLOOR, 0);
      return l.length;
    },
    undo(e) {
      const l = Object.keys(e.data.tiles || {}).map(k => k.split(',').map(Number));
      if (l.length) G.cast('f1_tiles', l, T.FLOOR, 0);
      e.data.tiles = {};
    },
  };
  /** bullets that hover on a circle around (x,y), then fly inward. gap:[angle, half] */
  G.rpc.f1_cage = b => {
    const { n, R, gap, ...B } = b;
    for (let i = 0; i < n; i++) {
      const a = b.a + (i / n) * TAU;
      if (gap && abs(G.angDiff(gap[0], a)) < gap[1]) continue;
      const x = b.x + cos(a) * R;
      const y = b.y + sin(a) * R;
      if (!G.shootable(G.tileAt(x, y))) continue;
      G.rpc.shot('e', { ...B, x, y, a: a + PI });
    }
  };
  /** petal-curve ring: speed varies around the circle, so the ring opens as a flower */
  G.rpc.f1_flower = b => {
    const { n, pet, amp, ...B } = b;
    for (let i = 0; i < n; i++) {
      const q = (i / n) * TAU;
      G.rpc.shot('e', { ...B, a: b.a + q, s: b.s * (1 + amp * cos(pet * q)) });
    }
  };
  const special = (n, e, b) => {
    b = { src: G.enemies[e.type].name, dmg: 1, ...b };
    b.s *= G.scale().shotSpeed;
    for (const k in b) {
      if (typeof b[k] === 'number') b[k] = Math.round(b[k] * 1000) / 1000;
    }
    G.cast(n, b);
  };
  const kidsOf = e => G.enemyList.filter(k => k.parent === e.id && !k.dead);
  const wipeKids = e => {
    for (const k of kidsOf(e)) {
      G.castFx('f1_puff', k.x, k.y);
      G.killEnemy(k, 0, true);
    }
  };
  /** boss scaffolding: phases at hp fractions, smooth glide to e.data.tx/ty, attack bag without repeats */
  const bossDef = (id, d) => {
    const th = d.phases;
    G.enemies[id] = {
      floor: 1,
      boss: true,
      heavy: true,
      cost: 20,
      r: 20,
      fly: true,
      immune: ['slow'],
      ...d,
      init(e) {
        e.data.phase = 0;
        e.data.gs = d.speed || 40;
        e.flags |= INV;
        if (d.setup) d.setup(e);
      },
      think(e, dt) {
        const k = e.data;
        if (k.ready && k.phase < th.length && e.hp / e.maxHp < th[k.phase]) {
          k.phase++;
          k.bag = null;
          k.tx = null;
          k.stag = false;
          clearActs(e);
          if (d.reset) d.reset(e);
          e.flags = (e.flags & ~HID) | INV;
          G.clearBullets(e.x, e.y, 400);
          G.strikes.filter(s => s.team === 'e').forEach(s => G.stopStrike(s.sid));
          G.setBrain(e, trans(e));
          return;
        }
        if (d.tick) d.tick(e, dt);
        if (k.tx != null) {
          const D = G.dist(e.x, e.y, k.tx, k.ty);
          const sp = min(k.gs, D * 3) * dt;
          if (D > 1) {
            e.x += ((k.tx - e.x) / D) * sp;
            e.y += ((k.ty - e.y) / D) * sp;
          }
        }
      },
      *brain(e) {
        const k = e.data;
        if (!k.ready) {
          yield* d.intro(e);
          k.ready = true;
          e.flags &= ~INV;
        } else if (e.flags & INV) e.flags &= ~INV;
        for (;;) {
          if (!k.bag || !k.bag.length) {
            const all = d.attacks[k.phase];
            k.bag = G.R.shuffle(all);
            if (k.bag[0] === k.last && all.length > 1) k.bag.push(k.bag.shift());
          }
          const f = (k.last = k.bag.shift());
          yield* f(e, k.phase);
          G.setAnim(e, 0);
          if (d.prowl) {
            yield* d.prowl(e, d.rest[k.phase]);
          } else {
            yield d.rest[k.phase];
          }
        }
      },
      onHurt(e, dmg, pid, ang) {
        let v = d.onHurt ? d.onHurt(e, dmg, pid, ang) : undefined;
        if (v === undefined) v = dmg;
        e.data.gd = (e.data.gd || 0) + v;
        return e.data.stag ? v * 1.5 : v;
      },
      onDeath(e) {
        clearActs(e);
        arena.undo(e);
        wipeKids(e);
        if (d.fin) d.fin(e);
        G.clearBullets(e.x, e.y, 500);
      },
    };
    function* trans(e) {
      yield* d.trans(e, e.data.phase);
      e.flags &= ~INV;
    }
  };
  /** the counter pay-off: drop everything, reel for s seconds taking +50% damage. anim 20. returns false if not possible now.
   *  Never call from inside the boss's own brain — use tick/think/object handlers. */
  G.fxTypes.f1_stag = (x, y, o) => {
    G.burst(x, y, 34, [o.c || '#ffe97a', '#fff'], 150, 0.8, { size: 2 });
    G.part({ x, y, shape: 'ring', r0: 6, r1: 70, life: 0.5, col: '#fff', size: 3 });
    G.part({ x, y, shape: 'ring', r0: 2, r1: 46, life: 0.7, col: o.c || '#ffe97a', size: 2 });
    G.float(x, y - 44, 'STAGGERED', '#ffe97a', true);
    G.shake(7);
  };
  const stagger = (e, s = 3.2, c) => {
    const k = e.data;
    const d = G.enemies[e.type];
    if (!k.ready || k.stag || e.dead || (e.flags & INV && !(e.flags & HID))) return false;
    clearActs(e);
    if (d.reset) d.reset(e);
    k.stag = true;
    k.tx = null;
    e.flags &= ~(HID | INV);
    G.clearBullets(e.x, e.y, 400);
    G.strikes.filter(q => q.team === 'e').forEach(q => G.stopStrike(q.sid));
    G.setAnim(e, 20);
    G.castFx('f1_stag', e.x, e.y, { c });
    G.castSfx('bell', e.x, e.y);
    G.castSfx('shatter', e.x, e.y);
    if (G.stagger) G.stagger(e);
    G.setBrain(
      e,
      (function* () {
        yield s;
        k.stag = false;
        G.setAnim(e, 0);
        yield 0.4;
      })(),
    );
    return true;
  };
  const dizzy = (c, e, y, w = 14) => {
    for (let i = 0; i < 4; i++) {
      const a = e.t * 4 + (i * TAU) / 4;
      c.fillStyle = i & 1 ? '#fff' : '#ffe97a';
      G.dot(c, (e.x + cos(a) * w) | 0, (y + sin(a) * 4) | 0, 2);
    }
  };
  // who made a noise lately (shots or swings), host side
  const noise = {};
  let noiseT = -1;
  const listen = () => {
    if (noiseT === G.time) return;
    noiseT = G.time;
    for (const b of G.bullets) {
      if (b.team === 'p' && b.t < 0.1 && b.pid) noise[b.pid] = G.time;
    }
    for (const s of G.strikes) {
      if (s.team === 'p' && s.t < 0.1 && s.pid) noise[s.pid] = G.time;
    }
  };
  G.on('floor', () => {
    for (const k in noise) delete noise[k];
  });
  const goTo = (e, x, y, sp) => {
    const p = keep(e, x, y, 34);
    e.data.tx = p.x;
    e.data.ty = p.y;
    if (sp) e.data.gs = sp;
  };

  // ============================================================ BONECRYPT enemies
  const E = (id, d) => {
    G.enemies[id] = { floor: 1, ...d };
  };
  E('bonecrypt_rattler', {
    name: 'Bone Soldier',
    hp: 22,
    speed: 40,
    r: 7,
    cost: 1,
    color: '#e8dcc0',
    anims: [
      { spr: 'bonecrypt_rattler', fps: 8 },
      { spr: 'bonecrypt_rattler_wind', fps: 16 },
      { spr: 'bonecrypt_rattler_lunge' },
      { spr: 'bonecrypt_rattler_pile' },
    ],
    *brain(e) {
      if (e.anim === 3) {
        G.castFx('f1_puff', e.x, e.y, { c: ['#f4ead0', '#8a5ad0'], n: 8 });
        e.data.up = true;
      }
      G.setAnim(e, 0);
      yield* hold(3, dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 60 && G.los(e.x, e.y, tgt(e).x, tgt(e).y);
      });
      if (G.ai.dist(e) > 70) return;
      G.setAnim(e, 1);
      lookAt(e);
      G.castSfx('click', e.x, e.y);
      yield 0.55;
      const a = G.ai.aim(e);
      G.setAnim(e, 2);
      yield* hold(0.36, dt => {
        G.ai.go(e, a, 165, dt);
      });
      G.setAnim(e, 0);
      yield 0.65;
    },
    onHurt(e, dmg) {
      if (!e.data.fell && e.hp - dmg <= 0) {
        e.data.fell = true;
        e.hp = dmg + Math.max(6, e.maxHp * 0.4);
        e.status.stun = 2.2;
        G.setAnim(e, 3);
        e.co = null;
        G.setBrain(e, G.enemies[e.type].brain(e));
        G.castSfx('crumble', e.x, e.y);
        G.castFx('f1_bits', e.x, e.y, { c: ['#f4ead0', '#d0be9c'] });
        return dmg;
      }
    },
  });
  E('bonecrypt_candlewick', {
    name: 'Tallow Wretch',
    hp: 18,
    speed: 34,
    r: 7,
    cost: 1,
    fly: true,
    sh: 11,
    barY: 14,
    light: 52,
    color: '#ffb84a',
    anims: [
      { spr: 'bonecrypt_wick', fps: 7 },
      { spr: 'bonecrypt_wick_charge', fps: 12 },
    ],
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1.3, 2.2), dt => {
        G.ai.strafe(e, dt, 75, 125);
      });
      G.setAnim(e, 1);
      lookAt(e);
      G.castSfx('fire', e.x, e.y);
      yield 0.6;
      e.data.n = (e.data.n || 0) + 1;
      if (e.data.n % 3) {
        pt(e, 'fan', { k: 'bonecrypt_flame', n: 3, arc: 0.6, a: G.ai.aim(e), s: 66, y: e.y - 4, sfx: 'eshoot' });
      } else {
        pt(e, 'ring', { k: 'bonecrypt_flame', n: 8, a: G.ai.aim(e) + 0.39, s: 52, sfx: 'eshoot' });
      }
      yield 0.5;
    },
  });
  E('bonecrypt_thurifer', {
    name: 'Censer Bearer',
    hp: 28,
    speed: 26,
    r: 7,
    cost: 2,
    color: '#8a5ad0',
    light: 30,
    draw(c, e, o) {
      const k = e.anim === 1 ? min(1, e.at / 0.7) : 0;
      const a = PI / 2 + sin(e.t * 3) * 0.7 + k * TAU * 1.5 * k;
      const l = 9 + k * 6;
      const f = e.face;
      const hx = e.x + 6 * f;
      const hy = e.y - 1;
      const cx = hx + cos(a) * l * f;
      const cy = hy + sin(a) * l * 0.8;
      const front = sin(a) > 0;
      const cen = () => {
        const p = G.pen(c);
        for (let i = 1; i < 5; i++) {
          p(hx + ((cx - hx) * i) / 5, hy + ((cy - hy) * i) / 5, 1, 1, i % 2 ? '#fff0b0' : '#8a6430');
        }
        G.draw(c, 'bonecrypt_censer', e.t * 5, cx, cy + 3);
      };
      if (!front) cen();
      G.draw(c, 'bonecrypt_monk', e.t * 5, e.x, e.y, o);
      if (front) cen();
      if (G.frame % 7 === 0) G.part({ x: cx, y: cy, vy: -14, vx: 2, life: 0.9, col: '#b07ae0', size: 2 });
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1.8, 2.5), dt => {
        G.ai.strafe(e, dt, 60, 120);
      });
      G.setAnim(e, 1);
      yield 0.6;
      const t = tgt(e);
      const a = G.R.range(0, TAU);
      for (const [x, y] of [
        [t.x, t.y],
        [t.x + cos(a) * 44, t.y + sin(a) * 36],
      ]) {
        const p = keep(e, x, y, 8);
        st(e, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 21,
          delay: 0.85,
          active: 2.8,
          tick: 1,
          style: 'void',
          sfx: 'poison',
        });
      }
      yield 0.4;
    },
  });
  E('bonecrypt_sexton', {
    name: 'Grave Sexton',
    hp: 20,
    speed: 46,
    r: 7,
    cost: 2,
    color: '#f0b83a',
    anims: [{ spr: 'bonecrypt_sexton', fps: 0 }],
    draw(c, e, o) {
      const f = e.anim === 1 ? 4 + (floor(e.at * 9) & 1) : floor(e.t * 11) & 3;
      const hop = e.anim === 1 ? abs(sin(e.at * 14)) * 4 : 0;
      G.draw(c, 'bonecrypt_sexton', f, e.x, e.y - hop, o);
      if (e.anim === 1 && e.at < 0.6) G.text(c, '!', e.x, e.y - 28 - hop, '#ffd45a', 'c');
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(2.4, 3.2), dt => {
        G.ai.strafe(e, dt, 115, 170);
      });
      G.setAnim(e, 1);
      G.castSfx('bell', e.x, e.y);
      yield 0.65;
      G.castFx('f1_ring', e.x, e.y, { r: 110, l: 0.5, c: '#ffd45a' });
      pt(e, 'ring', { k: 'bonecrypt_note', n: 10, a: G.R.range(0, 1), s: 48, sfx: 'eshoot2' });
      for (const a of G.enemyList) {
        if (a !== e && !G.enemies[a.type].boss && G.dist(a.x, a.y, e.x, e.y) < 110) {
          if (a.anim === 3 && a.type === 'bonecrypt_rattler') a.status.stun = min(a.status.stun || 0.1, 0.1);
          if (!a.data.hasteT) {
            const b = a.speed;
            a.speed = b * 1.35;
            a.data.hasteT = 1;
            G.castFx('f1_ring', a.x, a.y, { r: 14 });
            G.start(
              (function* () {
                yield 3;
                a.speed = b;
                a.data.hasteT = 0;
              })(),
            );
          }
        }
      }
      yield 0.7;
    },
  });
  E('bonecrypt_pallbearer', {
    name: 'Pallbearer',
    hp: 68,
    speed: 25,
    r: 11,
    cost: 4,
    heavy: true,
    color: '#b07458',
    sh: 7,
    barY: 18,
    anims: [{ spr: 'bonecrypt_bearer', fps: 5 }, { spr: 'bonecrypt_bearer_heave' }, { spr: 'bonecrypt_bearer_slam' }],
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(2.4, 3.4), dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 50;
      });
      lookAt(e);
      const a = G.ai.aim(e);
      G.setAnim(e, 1);
      if (G.ai.dist(e) < 76) {
        st(e, {
          shape: 'line',
          x: e.x,
          y: e.y + 3,
          ang: a,
          len: 66,
          w: 26,
          delay: 0.8,
          style: 'blast',
          sfx: 'stomp',
          kb: 120,
        });
        yield 0.8;
        G.setAnim(e, 2);
        G.castFx('rubble', e.x + cos(a) * 44, e.y + sin(a) * 44);
        pt(e, 'fan', { k: 'bonecrypt_bone', n: 5, arc: 1.5, a, s: 64, x: e.x + cos(a) * 34, y: e.y + sin(a) * 34 });
        yield 1.1;
      } else {
        yield 0.7;
        pt(e, 'wall', { k: 'bonecrypt_bone', n: 4, sp: 15, a: G.ai.aim(e, 0.4), s: 74, sfx: 'eshoot2' });
        G.setAnim(e, 2);
        yield 0.7;
      }
    },
  });
  // miniboss — Sir Ribald. anim: 0 walk, 1 sword raised, 2 swung, 3 planted
  E('bonecrypt_ribald', {
    name: 'Sir Aldric, Unburied',
    hp: 300,
    speed: 34,
    r: 12,
    cost: 10,
    heavy: true,
    miniboss: true,
    color: '#8a5ad0',
    sh: 9,
    barY: 26,
    light: 60,
    immune: ['stun'],
    draw(c, e, o) {
      const y = e.y + (e.anim === 3 ? 1 : 0);
      const fr = e.anim ? 0 : e.t * 6;
      const f = e.face;
      let a;
      let hx = e.x + 9 * f;
      let hy = y;
      if (e.anim === 1) {
        a = e.aux - f * (1.9 * min(1, e.at / 0.3));
      } else if (e.anim === 2) {
        a = e.aux + f * (-1.9 + 3.4 * min(1, e.at / 0.12));
      } else if (e.anim === 3) {
        a = PI / 2;
        hx = e.x + 13 * f;
        hy = y - 14 + min(1, e.at / 0.1) * 6;
      } else {
        a = f > 0 ? -0.9 : PI + 0.9;
      }
      const back = e.anim === 1;
      if (back) G.draw(c, 'bonecrypt_sword', 0, hx, hy, { rot: a, flash: o.flash });
      G.draw(c, 'bonecrypt_knight', fr, e.x, y, o);
      if (!back) G.draw(c, 'bonecrypt_sword', 0, hx, hy, { rot: a, flash: o.flash });
      G.pen(c).disc(hx, hy, 2, '#c4c8d8');
    },
    *slash(e, d) {
      e.aux = G.ai.aim(e);
      lookAt(e);
      G.setAnim(e, 1);
      st(e, {
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: e.aux,
        len: 58,
        arc: 2,
        delay: d,
        style: 'slash',
        sfx: 'heavySlash',
        kb: 100,
      });
      yield d;
      G.setAnim(e, 2);
      pt(e, 'fan', {
        k: 'bonecrypt_bone',
        n: 6,
        arc: 1.5,
        a: e.aux,
        s: 70,
        x: e.x + cos(e.aux) * 24,
        y: e.y + sin(e.aux) * 24,
        sfx: 'eshoot2',
      });
      yield 0.35;
    },
    *brain(e) {
      const D = G.enemies[e.type];
      G.setAnim(e, 0);
      yield* hold(1.8, dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 46;
      });
      const n = (e.data.n = ((e.data.n || 0) + 1) % 3);
      if (n === 1) {
        yield* D.slash(e, 0.7);
        yield* hold(0.25, dt => {
          G.ai.chase(e, dt, 90);
        });
        yield* D.slash(e, 0.55);
        yield 0.8;
      } else if (n === 2) {
        G.setAnim(e, 1);
        e.aux = -PI / 2;
        yield 0.5;
        G.setAnim(e, 3);
        G.castFx('rubble', e.x, e.y + 8);
        G.castSfx('stomp', e.x, e.y);
        let g = G.ai.aim(e);
        for (let i = 0; i < 4; i++) {
          pt(e, 'ring', { k: 'bonecrypt_bone', n: 18, a: g, gap: [g, 0.45], s: 58, sfx: 'eshoot2' });
          g += 0.5 * (e.data.n2 = -(e.data.n2 || 1)) * (i + 1) * 0.6;
          yield 0.65;
        }
        yield 0.6;
      } else {
        e.aux = G.ai.aim(e);
        lookAt(e);
        G.setAnim(e, 1);
        yield 0.45;
        G.setAnim(e, 3);
        G.castSfx('stomp', e.x, e.y);
        for (const p of others(e, 2)) {
          const a = G.ang(e.x, e.y, p.x, p.y);
          for (let i = 1; i < 9; i++) {
            const q = { x: e.x + cos(a) * i * 22, y: e.y + sin(a) * i * 22 };
            if (G.inRoom(rm(e).r, q.x, q.y, 4)) {
              st(e, {
                shape: 'circle',
                ...q,
                r: 12,
                delay: 0.5 + i * 0.1,
                style: 'blast',
                color: '#f4ead0',
                quiet: i % 2,
              });
            }
          }
        }
        yield 1.6;
      }
    },
  });

  // ============================================================ SEWERS enemies
  E('sewers_ratling', {
    name: 'Plague Rat',
    hp: 13,
    speed: 74,
    r: 6,
    cost: 1,
    color: '#94807a',
    sh: 4,
    draw(c, e, o) {
      G.draw(c, 'sewers_rat', e.anim ? 4 + (floor(e.at * 7) & 1) : floor(e.t * 14) & 3, e.x, e.y, o);
    },
    *brain(e) {
      G.setAnim(e, 0);
      const s = G.R.chance(0.5) ? 1 : -1;
      yield* hold(G.R.range(0.7, 1.1), (dt, t) => {
        const T2 = tgt(e);
        const a = G.ang(e.x, e.y, T2.x, T2.y);
        if (G.los(e.x, e.y, T2.x, T2.y) && G.ai.dist(e) > 24) {
          G.ai.go(e, a + sin(t * 9) * 0.9 * s, e.speed, dt);
        } else {
          G.ai.chase(e, dt);
        }
      });
      G.setAnim(e, 1);
      yield G.R.range(0.35, 0.7);
    },
  });
  E('sewers_gulper', {
    name: 'Gulper',
    hp: 20,
    speed: 60,
    r: 8,
    cost: 1,
    color: '#62a850',
    sh: 5,
    drawHidden: true,
    anchored: true,
    draw(c, e, o) {
      if (e.anim === 3) {
        G.draw(c, 'sewers_ripple', e.t * 6, e.x, e.y + 4);
        return;
      }
      const k = min(1, e.at / 0.15);
      const s = ['sewers_gulper', 'sewers_gulper_swell', 'sewers_gulper_spit'][e.anim];
      G.draw(c, s, e.at * 8, e.x, e.y + (e.anim === 0 ? (1 - k) * 5 : 0), o);
    },
    *brain(e) {
      e.flags |= HID;
      G.setAnim(e, 3);
      G.castSfx('splash', e.x, e.y);
      yield* hold(G.R.range(1, 1.8), dt => {
        G.ai.strafe(e, dt, 70, 120, 58);
      });
      yield 0.45;
      e.flags &= ~HID;
      G.setAnim(e, 0);
      lookAt(e);
      G.castFx('f1_puff', e.x, e.y + 4);
      yield 0.3;
      G.setAnim(e, 1);
      yield 0.6;
      const a = G.ai.aim(e);
      G.setAnim(e, 2);
      for (let i = 0; i < 3; i++) {
        sh(e, { k: 'sewers_drop', a: a + (i - 1) * 0.2, s: 78, sfx: 'eshoot' });
        yield 0.16;
      }
      yield 0.15;
      G.setAnim(e, 0);
      yield 1.1;
    },
  });
  E('sewers_slurry', {
    name: 'Slurry',
    hp: 34,
    speed: 24,
    r: 9,
    cost: 2,
    color: '#8cd844',
    sh: 5,
    draw(c, e, o) {
      G.draw(c, 'sewers_slurry', e.t * 5, e.x, e.y, o);
    },
    immune: ['poison'],
    think(e, dt) {
      G.ai.chase(e, dt, e.speed * (0.6 + 0.7 * abs(sin(e.t * 3))));
      e.data.tr = (e.data.tr || 0) + dt;
      if (e.data.tr > 0.9) {
        e.data.tr = 0;
        st(e, { shape: 'circle', x: e.x, y: e.y + 4, r: 12, delay: 0.5, active: 2.6, tick: 1, style: 'poison' });
      }
    },
    onDeath(e) {
      st(e, {
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 24,
        delay: 0.6,
        active: 2.4,
        tick: 1,
        style: 'poison',
        sfx: 'poison',
      });
      pt(e, 'ring', { k: 'sewers_drop', n: 6, a: G.R.range(0, 1), s: 44 });
    },
  });
  E('sewers_brolly', {
    name: 'Sewer Stalker',
    hp: 26,
    speed: 44,
    r: 7,
    cost: 2,
    color: '#e87832', // aux = umbrella facing
    draw(c, e, o) {
      const sp = e.anim === 1;
      const f = sp ? 4 + (floor(e.at * 8) & 1) : floor(e.t * 8) & 3;
      const a = sp ? e.aux + e.at * 11 : e.aux;
      const x = e.x + cos(a) * 8;
      const y = e.y - 2 + sin(a) * 6;
      const back = sin(a) < -0.2;
      const u = () => G.draw(c, 'sewers_brolly', sp ? e.at * 14 : 0, x, y, { rot: a, sx: 0.85, flash: o.flash });
      if (back) u();
      G.draw(c, 'sewers_newt', f, e.x, e.y, o);
      if (!back) u();
    },
    init(e) {
      e.aux = 0;
    },
    think(e, dt) {
      if (e.anim === 0) e.aux = G.r2(G.turn(e.aux, G.ai.aim(e), 2.4 * dt));
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(2, 3), dt => {
        const t = tgt(e);
        let ally = null;
        let bd = 150;
        for (const a of G.enemyList) {
          if (a !== e && a.type !== e.type && !(a.flags & HID)) {
            const d = G.dist(a.x, a.y, e.x, e.y);
            if (d < bd) {
              bd = d;
              ally = a;
            }
          }
        }
        if (ally) {
          const a = G.ang(ally.x, ally.y, t.x, t.y);
          const x = ally.x + cos(a) * 22;
          const y = ally.y + sin(a) * 22;
          if (G.dist(e.x, e.y, x, y) > 5) G.ai.go(e, G.ang(e.x, e.y, x, y), e.speed, dt);
        } else {
          G.ai.strafe(e, dt, 40, 70);
        }
        lookAt(e);
      });
      G.setAnim(e, 1);
      G.castSfx('splash', e.x, e.y);
      yield 0.55;
      pt(e, 'spiral', { k: 'sewers_drop', n: 6, arms: 2, step: 0.52, dt: 0.09, a: e.aux, s: 60, sfx: 'eshoot' });
      yield 0.9;
      e.aux = G.r2(G.ai.aim(e));
    },
    onHurt(e, dmg, pid, ang) {
      if (e.anim === 0 && pid && abs(G.angDiff(ang + PI, e.aux)) < 1) {
        G.castSfx('clink', e.x, e.y);
        G.castFx('spark', e.x + cos(e.aux) * 10, e.y + sin(e.aux) * 8, { color: '#ff8a80' });
        return dmg * 0.2;
      }
    },
  });
  E('sewers_manhole', {
    name: 'Iron Crab',
    hp: 66,
    speed: 40,
    r: 12,
    cost: 4,
    heavy: true,
    color: '#7c989a',
    sh: 6,
    barY: 12,
    anims: [{ spr: 'sewers_crab', fps: 10 }, { spr: 'sewers_crab_up' }, { spr: 'sewers_crab_shell' }],
    *brain(e) {
      const k = e.data;
      if (!k.hid && e.hp < e.maxHp * 0.5) {
        k.hid = 1;
        G.setAnim(e, 2);
        e.flags |= INV;
        G.castSfx('clink', e.x, e.y);
        yield 0.7;
        pt(e, 'spiral', {
          k: 'sewers_drop',
          n: 10,
          arms: 3,
          step: 0.27,
          dt: 0.14,
          a: G.R.range(0, 6),
          s: 56,
          sfx: 'splash',
        });
        yield 1.7;
        e.flags &= ~INV;
      }
      G.setAnim(e, 0);
      k.d = G.R.chance(0.5) ? 1 : -1;
      yield* hold(G.R.range(1.6, 2.4), dt => {
        const t = tgt(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        if (G.los(e.x, e.y, t.x, t.y)) {
          if (G.ai.go(e, a + k.d * 0.85, e.speed, dt)) k.d *= -1;
        } else {
          G.ai.chase(e, dt);
        }
        return G.ai.dist(e) < 34;
      });
      G.setAnim(e, 1);
      const a = G.ai.aim(e);
      const x = e.x + cos(a) * 20;
      const y = e.y + sin(a) * 20;
      if (G.ai.dist(e) < 70) {
        st(e, { shape: 'circle', x, y, r: 32, delay: 0.75, style: 'blast', color: '#7ad8cc', sfx: 'stomp', kb: 130 });
        yield 0.75;
        pt(e, 'ring', { k: 'sewers_drop', x, y, n: 10, a, s: 58 });
      } else {
        yield 0.55;
        pt(e, 'line', { k: 'sewers_glob', n: 3, a: G.ai.aim(e, 0.5), s: 58, s2: 96, sfx: 'eshoot2' });
      }
      G.setAnim(e, 0);
      yield 0.8;
    },
  });
  // a bubble: drifts, can be popped by any hit; if ignored it bursts into a ring
  E('sewers_bubble', {
    name: 'Rot Bubble',
    hp: 5,
    speed: 20,
    r: 9,
    cost: 0,
    minor: true,
    fly: true,
    color: '#a8f0e0',
    sh: 14,
    light: 30,
    touch: 1,
    draw(c, e, o) {
      G.draw(
        c,
        'sewers_bubble',
        (e.anim ? 2 : 0) + (floor(e.t * (e.anim ? 12 : 4)) & 1),
        e.x,
        e.y + sin(e.t * 3) * 2,
        o,
      );
    },
    *brain(e) {
      const k = e.data;
      if (k.a != null) {
        yield* hold(0.7, (dt, t) => {
          G.ai.go(e, k.a, 90 * (1 - t), dt);
        });
      }
      yield* hold(k.life || 4.5, dt => {
        const p = tgt(e);
        G.ai.go(e, G.ang(e.x, e.y, p.x, p.y), e.speed, dt);
      });
      G.setAnim(e, 1);
      yield 0.8;
      pt(e, 'ring', { k: 'sewers_drop', n: 8, a: G.R.range(0, 1), s: 50, sfx: 'splash' });
      G.castFx('f1_puff', e.x, e.y);
      G.killEnemy(e, 0, true);
    },
    onDeath(e) {
      G.castFx('f1_ring', e.x, e.y, { r: 16, c: '#a8f0e0' });
      G.castSfx('splash', e.x, e.y);
    },
  });
  // miniboss — Madame Siphon. anim: 0 up, 1 mouth, 2 sinking, 3 under, 4 rising
  E('sewers_siphon', {
    name: 'The Siphon Eel',
    hp: 290,
    speed: 90,
    r: 13,
    cost: 10,
    heavy: true,
    miniboss: true,
    anchored: true,
    fly: true,
    color: '#5cc0ac',
    drawHidden: true,
    sh: 6,
    barY: 24,
    light: 60,
    immune: ['stun'],
    draw(c, e, o) {
      G.draw(c, 'sewers_foam', e.t * 7, e.x, e.y + 8);
      if (e.anim === 3) {
        G.draw(c, 'sewers_ripple', e.t * 7, e.x, e.y + 6);
        return;
      }
      const s = ['sewers_eel', 'sewers_eel_open', 'sewers_eel_sink', '', 'sewers_eel_rise'][e.anim];
      G.draw(
        c,
        s,
        e.anim === 2 ? min(2, e.at * 9) : e.anim === 4 ? min(3, e.at * 12) : e.t * 4,
        e.x + (e.anim ? 0 : sin(e.t * 2) * 2),
        e.y,
        o,
      );
    },
    *dive(e) {
      G.setAnim(e, 2);
      G.castSfx('splash', e.x, e.y);
      yield 0.33;
      e.flags |= HID;
      G.setAnim(e, 3);
      const t = tgt(e);
      const a = G.R.range(0, TAU);
      const p = keep(e, t.x + cos(a) * 60, t.y + sin(a) * 50, 26);
      yield* hold(1.6, dt => {
        const D = G.dist(e.x, e.y, p.x, p.y);
        if (D < 4) return true;
        const s = min(e.speed * 1.4 * dt, D);
        e.x += ((p.x - e.x) / D) * s;
        e.y += ((p.y - e.y) / D) * s;
      });
      st(e, { shape: 'circle', x: e.x, y: e.y, r: 28, delay: 0.7, style: 'blast', color: '#7ad8cc', kb: 110 });
      yield 0.7;
      e.flags &= ~HID;
      G.setAnim(e, 4);
      G.castFx('f1_puff', e.x, e.y, { n: 26, s: 110 });
      pt(e, 'ring', { k: 'sewers_drop', n: 12, a: 0, s: 54, sfx: 'splash' });
      yield 0.5;
      G.setAnim(e, 0);
      yield 0.3;
    },
    *brain(e) {
      yield* G.enemies[e.type].dive(e);
      const n = (e.data.n = ((e.data.n || 0) + 1) % 3);
      G.setAnim(e, 1);
      if (n === 1) {
        const d = G.R.chance(0.5) ? 1 : -1;
        const a = G.ai.aim(e);
        G.castSfx('laserCharge', e.x, e.y);
        st(e, {
          shape: 'line',
          x: e.x,
          y: e.y - 6,
          ang: a - d * 0.75,
          len: 260,
          w: 13,
          delay: 0.95,
          active: 2,
          tick: 0.8,
          spin: 0,
          style: 'beam',
          color: '#5ae0d0',
          sid: 'siph' + e.id + G.newId(),
          sfx: 'laser',
        });
        yield 0.95;
        for (let i = 0; i < 5; i++) {
          pt(e, 'fan', {
            k: 'sewers_drop',
            n: 5,
            arc: 1.3,
            a: a - d * 0.75 + d * (0.55 + i * 0.22),
            s: 62,
            sfx: 'eshoot',
          });
          yield 0.42;
        }
      } else if (n === 2) {
        for (let i = 0; i < 4; i++) {
          G.spawnEnemy('sewers_bubble', e.x, e.y - 6, {
            room: e.room,
            owner: e.id,
            data: { a: (i * TAU) / 4 + 0.5 },
          }).spawnT = 0;
          yield 0.25;
        }
        yield 1;
      } else {
        for (let i = 0; i < 4; i++) {
          pt(e, 'fan', { k: 'sewers_drop', n: i % 2 ? 6 : 7, arc: 1.7, a: G.ai.aim(e), s: 66, sfx: 'eshoot2' });
          yield 0.55;
        }
      }
      G.setAnim(e, 0);
      yield 1;
    },
    onDeath(e) {
      wipeKids(e);
    },
  });

  // ============================================================ ROOTRUIN enemies
  E('rootruin_cadet', {
    name: 'Oakling',
    hp: 16,
    speed: 42,
    r: 6,
    cost: 1,
    color: '#c88434',
    draw(c, e, o) {
      if (e.anim === 2) {
        G.draw(c, 'rootruin_acorn_ball', 0, e.x, e.y + 1 - abs(sin(e.at * 12)) * 3, {
          rot: e.at * 16 * e.face,
          flash: o.flash,
        });
      } else if (e.anim === 3) {
        G.draw(c, 'rootruin_acorn', 0, e.x, e.y, { ...o, rot: sin(e.at * 14) * 0.25 });
      } else {
        G.draw(
          c,
          e.anim ? 'rootruin_acorn_wind' : 'rootruin_acorn',
          e.t * 9,
          e.x + (e.anim ? sin(e.t * 50) : 0),
          e.y,
          o,
        );
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1, 1.9), dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 40;
      });
      G.setAnim(e, 1);
      lookAt(e);
      yield 0.55;
      let a = G.ai.aim(e, 0.3);
      let b = 2;
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      yield* hold(0.95, (dt, t) => {
        const x = e.x;
        const y = e.y;
        if (G.ai.go(e, a, 150 * (1 - t * 0.5), dt) && b-- > 0) {
          const hx = abs(e.x - x) < 0.1;
          const hy = abs(e.y - y) < 0.1;
          a = Math.atan2(hy ? -sin(a) : sin(a), hx ? -cos(a) : cos(a));
          G.castSfx('click', e.x, e.y);
        }
        return b < 0;
      });
      G.setAnim(e, 3);
      yield 0.8;
    },
  });
  E('rootruin_snapdragon', {
    name: 'Snapjaw',
    hp: 24,
    speed: 0,
    r: 8,
    cost: 1,
    anchored: true,
    heavy: true,
    color: '#ff7a4a',
    sh: 6,
    barY: 14,
    drawHidden: true,
    draw(c, e, o) {
      if (e.anim === 3) {
        if (G.frame % 5 === 0) {
          G.part({ x: e.x + Math.random() * 12 - 6, y: e.y + 4, vy: -16, life: 0.4, col: '#7a5c34', size: 2 });
        }
        G.pen(c).ell(e.x, e.y + 5, 7, 3, '#5a4022');
        G.pen(c).ell(e.x - 1, e.y + 4, 5, 2, '#7a5c34');
        return;
      }
      const s = [
        'rootruin_spitter',
        'rootruin_spitter_puff',
        'rootruin_spitter_spit',
        '',
        'rootruin_spitter_grow',
        'rootruin_spitter_sink',
      ][e.anim];
      G.draw(c, s, e.anim === 4 ? min(2, e.at * 8) : e.anim === 5 ? min(1, e.at * 6) : e.t * 4, e.x, e.y, o);
    },
    *brain(e) {
      for (let i = 0; i < 2; i++) {
        G.setAnim(e, 0);
        yield G.R.range(0.8, 1.3);
        lookAt(e);
        G.setAnim(e, 1);
        yield 0.55;
        G.setAnim(e, 2);
        if (i) {
          pt(e, 'line', { k: 'rootruin_seed', n: 4, a: G.ai.aim(e, 0.6), s: 60, s2: 104, y: e.y - 6, sfx: 'eshoot2' });
        } else {
          pt(e, 'fan', { k: 'rootruin_seed', n: 3, arc: 0.7, a: G.ai.aim(e), s: 74, y: e.y - 6, sfx: 'eshoot' });
        }
        yield 0.3;
      }
      G.setAnim(e, 0);
      yield 0.5;
      G.setAnim(e, 5);
      yield 0.33;
      e.flags |= HID;
      G.setAnim(e, 3);
      yield 0.7;
      const r = e.room && e.room.w ? G.freeSpot(e.room, 64, 9) : e;
      e.x = r.x;
      e.y = r.y;
      yield 0.7;
      e.flags &= ~HID;
      G.setAnim(e, 4);
      yield 0.45;
    },
  });
  E('rootruin_rootcaller', {
    name: 'Rootcaller',
    hp: 26,
    speed: 28,
    r: 7,
    cost: 2,
    color: '#7ba63a',
    draw(c, e, o) {
      G.draw(c, 'rootruin_mole', e.anim ? 4 + (floor(e.at * 8) & 1) : floor(e.t * 7) & 3, e.x, e.y, o);
      if (e.anim && G.frame % 4 === 0) {
        G.part({ x: e.x + 9 * e.face, y: e.y - 14, vx: Math.random() * 20 - 10, vy: -14, life: 0.5, col: '#ffe89a' });
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(G.R.range(1.6, 2.4), dt => {
        G.ai.strafe(e, dt, 80, 130);
      });
      G.setAnim(e, 1);
      lookAt(e);
      G.castSfx('gear', e.x, e.y);
      yield 0.3;
      const a = G.ai.aim(e);
      for (let i = 1; i < 9; i++) {
        const x = e.x + cos(a) * i * 20;
        const y = e.y + sin(a) * i * 20 + sin(i * 1.3) * 3;
        if (!G.walkable(G.tileAt(x, y))) break;
        st(e, {
          shape: 'circle',
          x,
          y,
          r: 11,
          delay: 0.5 + i * 0.1,
          active: 0.3,
          style: 'blast',
          color: '#b0603a',
          quiet: 1,
          sfx: i % 3 === 1 ? 'crumble' : undefined,
        });
      }
      yield 1.2;
      const t = tgt(e);
      const p = keep(e, t.x, t.y, 8);
      st(e, {
        shape: 'ring',
        x: p.x,
        y: p.y,
        r: 34,
        r2: 21,
        delay: 0.9,
        active: 1.4,
        tick: 1,
        style: 'poison',
        color: '#9a6a34',
      });
      yield 0.8;
    },
  });
  E('rootruin_moth', {
    name: 'Sporemother',
    hp: 18,
    speed: 48,
    r: 7,
    cost: 2,
    fly: true,
    sh: 14,
    color: '#f0b44a',
    light: 34,
    draw(c, e, o) {
      G.draw(c, 'rootruin_moth', e.t * 14, e.x, e.y - 3 + sin(e.t * 5) * 3, o);
      if (G.frame % 9 === 0) {
        G.part({ x: e.x + Math.random() * 14 - 7, y: e.y + 4, vy: 16, life: 0.7, col: '#ffe04a' });
      }
    },
    *brain(e) {
      yield* hold(G.R.range(1.8, 2.6), dt => {
        let w = null;
        let k = 1;
        for (const a of G.enemyList) {
          if (a !== e && a.type !== e.type && a.hp / a.maxHp < k && !G.enemies[a.type].boss) {
            k = a.hp / a.maxHp;
            w = a;
          }
        }
        if (w && G.dist(w.x, w.y, e.x, e.y) > 26) {
          G.ai.go(e, G.ang(e.x, e.y, w.x, w.y) + sin(e.t * 4) * 0.5, e.speed, dt);
        } else {
          G.ai.strafe(e, dt, 80, 130);
        }
      });
      let done = 0;
      for (const a of G.enemyList) {
        if (a !== e && a.hp < a.maxHp && !G.enemies[a.type].boss && G.dist(a.x, a.y, e.x, e.y) < 50) {
          a.hp = min(a.maxHp, a.hp + 8 * G.scale().hp);
          G.castFx('heal', a.x, a.y);
          done = 1;
        }
      }
      if (done) {
        G.castFx('f1_ring', e.x, e.y, { r: 50, c: '#ffe04a' });
        G.castSfx('heal', e.x, e.y);
      }
      for (let i = 0; i < 6; i++) {
        sh(e, { k: 'gold', a: (i / 6) * TAU, s: 34, acc: -26, min: 7, life: 3.2, x: e.x, y: e.y - 2 });
      }
      yield 0.4;
    },
  });
  E('rootruin_idol', {
    name: 'Moss Idol',
    hp: 72,
    speed: 24,
    r: 11,
    cost: 4,
    heavy: true,
    color: '#b8965a',
    sh: 8,
    barY: 20,
    anims: [
      { spr: 'rootruin_idol', fps: 5 },
      { spr: 'rootruin_idol_up' },
      { spr: 'rootruin_idol_slam' },
      { spr: 'rootruin_idol_sleep' },
    ],
    init(e) {
      e.anim = 3;
    },
    *brain(e) {
      if (!e.data.woke) {
        yield* hold(5, () => e.hp < e.maxHp || G.ai.dist(e) < 85);
        e.data.woke = 1;
        G.castFx('crumb', e.x, e.y - 10);
        G.castSfx('crumble', e.x, e.y);
        yield 0.3;
      }
      G.setAnim(e, 0);
      yield* hold(G.R.range(2, 3), dt => {
        G.ai.chase(e, dt);
        return G.ai.dist(e) < 44;
      });
      lookAt(e);
      const a = G.ai.aim(e);
      G.setAnim(e, 1);
      if ((e.data.k ^= 1)) {
        for (const d of [-0.55, 0, 0.55]) {
          st(e, {
            shape: 'line',
            x: e.x,
            y: e.y + 6,
            ang: a + d,
            len: 120,
            w: 13,
            delay: 0.85,
            style: 'fire',
            color: '#ffb84a',
            sfx: d ? undefined : 'stomp',
          });
        }
        yield 0.85;
        G.setAnim(e, 2);
        G.castFx('rubble', e.x, e.y + 10);
        yield 1;
      } else {
        yield 0.7;
        G.setAnim(e, 2);
        sh(e, { k: 'sewers_glob', a: G.ai.aim(e, 0.5), s: 70, life: 1.7, end: 'ring8', sfx: 'eshootBig' });
        yield 0.8;
      }
    },
  });
  // miniboss — Old Mother Thistle. anim: 0 trot, 1 pawing, 2 charge, 3 dazed, 4 bristle
  E('rootruin_thistle', {
    name: 'The Thornback',
    hp: 300,
    speed: 46,
    r: 14,
    cost: 10,
    heavy: true,
    miniboss: true,
    color: '#c05ae0',
    sh: 9,
    barY: 18,
    light: 50,
    immune: ['stun'],
    draw(c, e, o) {
      const s = e.anim === 1 ? 'rootruin_boar_paw' : e.anim === 3 ? 'rootruin_boar_daze' : 'rootruin_boar';
      const j = e.anim === 1 || e.anim === 4 ? sin(e.t * 50) : 0;
      G.draw(c, s, e.t * (e.anim === 2 ? 18 : 8), e.x + j, e.y - (e.anim === 2 ? abs(sin(e.t * 16)) * 3 : 0), o);
      if (e.anim === 3) {
        for (let i = 0; i < 3; i++) {
          const a = e.t * 5 + i * 2.1;
          c.fillStyle = '#ffe97a';
          G.dot(c, (e.x + e.face * 14 + cos(a) * 9) | 0, (e.y - 18 + sin(a) * 3) | 0, 2);
        }
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* hold(1.4, dt => {
        G.ai.strafe(e, dt, 90, 150);
      });
      const n = (e.data.n = ((e.data.n || 0) + 1) % 3);
      if (n) {
        for (let i = 0; i < n; i++) {
          lookAt(e);
          const a = G.ai.aim(e, 0.3);
          G.setAnim(e, 1);
          st(e, { shape: 'line', x: e.x, y: e.y, ang: a, len: 230, w: 24, delay: 0.75, dmg: 0, style: 'none' });
          st(e, {
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: 230,
            w: 24,
            delay: 0.75,
            active: 0.05,
            dmg: 0,
            style: 'slash',
          });
          yield 0.75;
          G.setAnim(e, 2);
          G.castSfx('dash', e.x, e.y);
          let hit = false;
          let q = 0;
          yield* hold(1, dt => {
            q += dt;
            if (q > 0.12) {
              q = 0;
              for (const s of [-1, 1]) sh(e, { k: 'violet', a: a + (s * PI) / 2, s: 34, delay: 0.5, life: 3 });
            }
            hit = G.ai.go(e, a, 240, dt) || !G.inRoom(rm(e).r, e.x, e.y, 13);
            return hit;
          });
          if (hit) {
            G.setAnim(e, 3);
            G.castFx('rubble', e.x, e.y);
            G.castSfx('stomp', e.x, e.y);
            pt(e, 'ring', { k: 'violet', n: 14, a, s: 56, sfx: 'eshoot2' });
            yield i === n - 1 ? 1.5 : 0.7;
          }
        }
      } else {
        G.setAnim(e, 4);
        yield 0.7;
        const a = G.ai.aim(e);
        for (let i = 0; i < 5; i++) {
          pt(e, 'ring', { k: i % 2 ? 'orb' : 'violet', n: 14, a: a + ((i % 2) * PI) / 14, s: 62, sfx: 'eshoot2' });
          yield 0.5;
        }
        yield 0.7;
      }
    },
  });

  // ============================================================ SET PIECES — big moving hazards that run identically on every machine
  // Host casts one f1_act; each machine moves & draws it from its own clock and checks only its LOCAL players, so it hits exactly where it is drawn.
  // AK[kind] = {init(a), tick(a,dt), hit(a,p)->{dmg,ang,kb,grab}|falsy, push(a,p,dt), draw(c,a) under actors, over(c,a) above lighting}
  let ACTS = [];
  const AK = {};
  const HOLDS = {};
  const FREED = {};
  const SNAG = {};
  G.on('floor', () => {
    ACTS = [];
    for (const o of [HOLDS, FREED, SNAG]) {
      for (const k in o) delete o[k];
    }
  });
  G.rpc.f1_act = (k, id, b) => {
    const a = { ...b, k, id, t: 0 };
    if (AK[k].init) AK[k].init(a);
    ACTS.push(a);
    if (b.sfx) G.sfx(b.sfx, b.x, b.y);
  };
  G.rpc.f1_unact = id => {
    ACTS = ACTS.filter(a => a.id !== id && a.e !== id);
  };
  const act = (e, k, b) => {
    const id = 'a' + G.newId();
    const o = { e: e.id, src: G.enemies[e.type].name, dur: 1, dmg: 1 };
    for (const q in b) {
      const v = b[q];
      if (v !== undefined) o[q] = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    }
    G.cast('f1_act', k, id, o);
    return id;
  };
  const unact = id => G.cast('f1_unact', id);
  const clearActs = e => {
    G.cast('f1_unact', e.id);
    for (const pid in HOLDS) {
      if (HOLDS[pid].e === e.id || HOLDS[pid].b === e.id) G.cast('f1_free', HOLDS[pid].pid, 'cut');
    }
  };
  const segD = (px, py, x0, y0, x1, y1) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const L = dx * dx + dy * dy || 1;
    const k = G.clamp(((px - x0) * dx + (py - y0) * dy) / L, 0, 1);
    return Math.hypot(px - x0 - dx * k, py - y0 - dy * k);
  };
  // ---- holds: a grabbed player. The owner's machine moves them; a dash always frees them; hurting the boss (host) frees them too.
  G.rpc.f1_hold = (pid, h) => {
    const p = G.player(pid);
    if (!p || p.downed || p.dead) return;
    HOLDS[pid] = { ...h, pid, t: 0, x0: p.x, y0: p.y };
    delete FREED[pid];
    G.sfx('hurt', p.x, p.y);
    if (p.local) {
      p.dashCdT = min(p.dashCdT, 0.35);
      G.shake(3);
    }
  };
  G.rpc.f1_free = (pid, why) => {
    const h = HOLDS[pid];
    if (!h) return;
    delete HOLDS[pid];
    FREED[pid] = why;
    const p = G.player(pid);
    if (!p) return;
    if (p.local && why !== 'end') p.iframes = max(p.iframes, 0.35);
    G.fx('f1_ring', p.x, p.y - 4, { r: 20, c: why === 'end' ? '#ff6a5a' : '#fff' });
  };
  G.rpc.f1_endhold = pid => {
    const h = HOLDS[pid];
    if (h) h.t = h.dur;
  };
  G.rpc.f1_snag = (id, pid) => {
    if (SNAG[id] == null) SNAG[id] = pid;
  };
  G.rpc.f1_free.guest = (a, pid) => a[0] === pid;
  G.rpc.f1_snag.guest = (a, pid) => a[1] === pid;
  G.rpc.f1_snare.guest = a => Number.isInteger(a[0]) && Number.isInteger(a[1]);
  const HP = {
    // where a held player is, by hold kind
    tongue: (h, b) => {
      const k = min(1, h.t / h.dur);
      const q = k * k * (3 - 2 * k);
      return [G.lerp(h.x0, b.x, q * 0.9), G.lerp(h.y0, b.y + 8, q * 0.9) + sin(h.t * 30) * 1.5];
    },
    mouth: (h, b) => [b.x + sin(h.t * 40) * 2, b.y + 6],
    bubble: (h, b) => [b.x, b.y + 4 + sin(h.t * 4) * 2],
    tape: h => {
      const k = min(1, h.t / h.dur);
      return [G.lerp(h.x0, h.x, k), G.lerp(h.y0, h.y, k) + sin(h.t * 34)];
    },
    coffin: h => [h.x + sin(h.t * 50) * 1.5, h.y],
    hand: (h, b) => [b.x, b.y + 6 + sin(h.t * 9) * 2],
  };
  function stepHolds(dt) {
    for (const k in HOLDS) {
      const h = HOLDS[k];
      const p = G.player(h.pid);
      const b = G.enemy(h.e);
      h.t += dt;
      if (!p || p.downed || p.dead || !b) {
        delete HOLDS[k];
        FREED[h.pid] = 'cut';
        continue;
      }
      if (G.isHost() && h.t > h.dur + 1.2) {
        G.cast('f1_free', h.pid, 'end');
        continue;
      }
      if (!p.local) continue;
      if (p.dashT > 0) {
        G.cast('f1_free', h.pid, 'dash');
        continue;
      }
      const [x, y] = HP[h.k](h, b);
      if (!G.blocked(x, y, 4, false)) {
        p.x = x;
        p.y = y;
      } else if (!G.blocked(x, p.y, 4, false)) {
        p.x = x;
      } else if (!G.blocked(p.x, y, 4, false)) p.y = y;
      p.vx = p.vy = 0;
      p.offT = 0;
      p.iframes = max(p.iframes, 0.05);
      if (h.t >= h.dur) {
        G.cast('f1_free', h.pid, 'end');
        if (h.dmg) {
          p.iframes = 0;
          G.damagePlayer(p, G.dmgOf(h.dmg), h.src || '', 0);
          const a = G.ang(b.x, b.y, p.x, p.y + 1);
          p.kbx = cos(a) * 200;
          p.kby = sin(a) * 200;
        }
      }
    }
  }
  /** host: hold a player and wait. Returns 'end' (it landed), 'dash' or 'cut'. thr = damage that frees them */
  function* grab(e, pid, h, thr = 30) {
    const k = e.data;
    k.gd = 0;
    G.cast('f1_hold', pid, { e: e.id, src: G.enemies[e.type].name, ...h });
    while (HOLDS[pid]) {
      if (k.gd > thr * G.scale().hp) {
        G.cast('f1_free', pid, 'cut');
        G.castSfx('crit', e.x, e.y);
      }
      yield 0;
    }
    return FREED[pid] || 'cut';
  }
  /** host: wait up to s seconds for an act to catch somebody */
  function* catchBy(id, s) {
    yield* hold(s, () => SNAG[id] != null);
    const p = SNAG[id];
    return p == null || HOLDS[p] ? null : p;
  }
  /** host: player shots crossing a segment count as hits on the boss's tongue/tape */
  const shotAt = (e, x0, y0, x1, y1) => {
    for (const b of G.bullets) {
      if (b.team === 'p' && !b.f1c && segD(b.x, b.y, x0, y0, x1, y1) < 9) {
        b.f1c = 1;
        e.data.gd = (e.data.gd || 0) + b.dmg;
      }
    }
  };
  function stepActs(dt) {
    let w = 0;
    const L = G.locals();
    for (const a of ACTS.slice()) {
      a.t += dt;
      const K = AK[a.k];
      if (K.tick) {
        try {
          K.tick(a, dt);
        } catch (x) {
          G.err('act.' + a.k, x);
          a.t = a.dur;
          continue;
        }
      } // its boss may be gone
      for (const p of L) {
        if (p.downed || p.dead || HOLDS[p.id]) continue;
        if (K.push && !(p.dashT > 0)) K.push(a, p, dt);
        if (!K.hit) continue;
        const early = p.dashT > 0.1;
        if (p.iframes > 0 && !(early && p.f1pf !== p.dashAng)) continue;
        const h = K.hit(a, p);
        if (!h) continue;
        if (p.dashT > 0) {
          p.f1pf = p.dashAng;
          p.dashCdT = Math.max(p.dashCdT * 0.45, p.iframes + 0.3);
          p.ult = min(100, p.ult + 5);
          G.castFx('perfect', p.x, p.y);
          G.sfx('perfect', p.x, p.y);
          G.hook(p, 'onPerfect');
          G.emit('perfect', p);
          continue;
        }
        if (h.grab) {
          if (!a.sn) {
            a.sn = 1;
            G.toHost('f1_snag', a.id, p.id);
          }
        } else if (a.dmg) {
          G.damagePlayer(p, G.dmgOf(a.dmg), a.src, h.ang || 0);
          if (h.kb) {
            p.kbx = cos(h.ang) * h.kb;
            p.kby = sin(h.ang) * h.kb;
          }
        }
      }
    }
    ACTS = ACTS.filter(a => a.t < a.dur);
    for (const p of L) {
      if (!(p.dashT > 0)) p.f1pf = null;
    }
  }
  /** tests/AI: would a body at p be hit by a prop `ahead` seconds from now? age: ignore props younger than this */
  (G.threats = G.threats || []).push((p, ahead, age) => {
    for (const a of ACTS) {
      const K = AK[a.k];
      if (!K.hit || a.t < age) continue;
      const t = a.t;
      a.t += ahead;
      let r = 0;
      try {
        r = a.t < a.dur && K.hit(a, p);
      } catch (x) {}
      a.t = t;
      if (r) return true;
    }
    return false;
  });
  const drawActs = c => {
    for (const a of ACTS) {
      if (AK[a.k].draw) {
        c.save();
        AK[a.k].draw(c, a);
        c.restore();
      }
    }
  };
  const overActs = c => {
    for (const a of ACTS) {
      if (AK[a.k].over) {
        c.save();
        AK[a.k].over(c, a);
        c.restore();
      }
    }
    for (const k in HOLDS) {
      const h = HOLDS[k];
      const p = G.player(h.pid);
      const b = G.enemy(h.e);
      if (p && b && HD[h.k]) {
        c.save();
        HD[h.k](c, h, p, b);
        c.restore();
      }
      if (p && p.local) {
        G.text(c, 'DASH!', Math.round(p.x), Math.round(p.y) - 34 + (G.frame % 16 < 8 ? 1 : 0), '#fff6a0', 'c');
      }
    }
  };
  for (const id of ['bonecrypt', 'sewers', 'rootruin']) {
    const m = M[id];
    const u = m.update;
    const d = m.drawUnder;
    const o = m.drawOver;
    m.update = dt => {
      u(dt);
      stepHolds(dt);
      stepActs(dt);
    };
    m.drawUnder = c => {
      d(c);
      drawActs(c);
    };
    m.drawOver = (c, x, y) => {
      if (o) o(c, x, y);
      overActs(c);
    };
  }
  G.fxTypes.f1_quake = (x, y, o) => {
    G.shake(o.n || 7);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      G.part({
        x: x + cos(a) * 16,
        y: y + sin(a) * 8,
        vx: cos(a) * 110,
        vy: sin(a) * 60,
        life: 0.55,
        col: (o.c || ['#c8b89c', '#8a7a68'])[i & 1],
        size: 3,
        drag: 4,
      });
    }
  };
  G.fxTypes.f1_step = (x, y, o) => {
    for (let i = 0; i < 6; i++) {
      G.part({
        x: x + Math.random() * 20 - 10,
        y,
        vx: Math.random() * 50 - 25,
        vy: -8,
        life: 0.4,
        col: o.c || '#a89a88',
        size: 2,
        drag: 3,
      });
    }
  };
  const quake = (e, o = {}) => {
    G.castFx('f1_quake', e.x, e.y + 14, o);
    G.castSfx('stomp', e.x, e.y);
  };
  /** aiming lane: telegraph only */
  const lane = (e, a, len, w, delay, o = {}) =>
    st(e, { shape: 'line', x: e.x, y: e.y, ang: a, len, w, delay, active: 0.01, dmg: 0, style: 'slash', ...o });
  const runTo = function* (e, x, y, s, fn) {
    const x0 = e.x;
    const y0 = e.y;
    yield* hold(s, (dt, t) => {
      const k = min(1, (t + dt) / s);
      e.x = G.lerp(x0, x, k);
      e.y = G.lerp(y0, y, k);
      return fn && fn(dt, t);
    });
  };

  // ---- shared kinds
  /** wave: a crest running outwards. gaps:[angles], gw half-width of each gap; cover: chairs shelter you */
  const COVER = 'bonecrypt_chair';
  const sheltered = (x, y, p) =>
    G.objs.some(
      o =>
        o.type === COVER && segD(o.x, o.y, x, y, p.x, p.y) < 13 && G.dist(x, y, o.x, o.y) < G.dist(x, y, p.x, p.y) - 4,
    );
  const inGap = (a, q) => (a.gaps || []).some(g => abs(G.angDiff(g, q)) < a.gw);
  AK.wave = {
    hit(a, p) {
      const r = a.r0 + a.v * a.t;
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const d = Math.hypot(dx, dy);
      if (abs(d - r) > 6.5) return;
      const q = Math.atan2(dy, dx);
      if (inGap(a, q) || (a.cover && sheltered(a.x, a.y, p))) return;
      return { ang: q, kb: 90 };
    },
    draw(c, a) {
      const r = a.r0 + a.v * a.t;
      const n = Math.ceil((r * TAU) / 5);
      const f = min(1, (a.dur - a.t) * 5);
      const C = WAVE[a.skin || 0];
      c.globalAlpha = f;
      for (let i = 0; i < n; i++) {
        const q = (i / n) * TAU;
        if (inGap(a, q)) continue;
        const X = a.x + cos(q) * r;
        const Y = a.y + sin(q) * r;
        if (!inView(X, Y)) continue;
        const h = 2 + ((i * 7 + floor(a.t * 20)) % 3);
        c.fillStyle = '#0b0910';
        c.fillRect((X - 5) | 0, (Y - 5 - h) | 0, 9, 11 + h);
        c.fillStyle = C[0];
        c.fillRect((X - 4) | 0, (Y - 4 - h) | 0, 7, 9 + h);
      }
      for (let i = 0; i < n; i++) {
        const q = (i / n) * TAU;
        if (inGap(a, q)) continue;
        const X = a.x + cos(q) * r;
        const Y = a.y + sin(q) * r;
        if (!inView(X, Y)) continue;
        const h = 2 + ((i * 7 + floor(a.t * 20)) % 3);
        c.fillStyle = C[1];
        G.dot(c, (X - 3) | 0, (Y - 3 - h) | 0, 5);
        c.fillStyle = C[2];
        c.fillRect((X - 2) | 0, (Y - 3 - h) | 0, 3, 2);
      }
    },
  };
  const WAVE = [
    ['#2a8a94', '#7ae0dc', '#ffffff'],
    ['#8a3a9a', '#ff7ad0', '#fff0fa'],
    ['#8a5a2c', '#e8a84a', '#fff2b0'],
    ['#4a88b8', '#a8dcf4', '#ffffff'],
  ];
  const wave = (e, o) =>
    act(e, 'wave', {
      x: e.x,
      y: e.y + 8,
      r0: 30,
      v: 135,
      dur: 1.5,
      gw: 0.36,
      gaps: [0, 1, 2].map(i => G.r2((i * TAU) / 3 + G.R.range(0, TAU))),
      ...o,
    });
  /** body: the boss itself is the hazard while it charges */
  AK.body = {
    hit(a, p) {
      const e = G.enemy(a.e);
      if (!e || e.flags & HID) return;
      const d = G.dist(p.x, p.y, e.x, e.y + (a.oy || 6));
      if (d < a.r) return { ang: G.ang(e.x, e.y, p.x, p.y), kb: 170 };
    },
  };
  /** thrown/rolling round thing: optional flight (tf) from x,y to x1,y1, then rolls along a, bouncing inside box */
  AK.roller = {
    init(a) {
      a.gx = a.x;
      a.gy = a.y;
      a.vx = cos(a.a) * a.v;
      a.vy = sin(a.a) * a.v;
      a.rot = 0;
      a.tf = a.tf || 0;
    },
    tick(a, dt) {
      if (a.t < a.tf) {
        const k = a.t / a.tf;
        a.gx = G.lerp(a.x, a.x1, k);
        a.gy = G.lerp(a.y, a.y1, k);
        a.z = sin(k * PI) * 58 + (1 - k) * 34;
        a.rot += dt * 5;
        return;
      }
      if (!a.ld && a.tf) {
        a.ld = 1;
        G.fx('f1_quake', a.gx, a.gy, { n: 5 });
        G.sfx('stomp', a.gx, a.gy);
      }
      a.z = abs(sin(a.t * 9)) * 3;
      a.gx += a.vx * dt;
      a.gy += a.vy * dt;
      a.rot += (a.vx * dt) / 14 || (a.vy * dt) / 14;
      const [x0, y0, x1, y1] = a.box;
      const m = 15;
      for (const [k, v, lo, hi] of [
        ['gx', 'vx', x0 + m, x1 - m],
        ['gy', 'vy', y0 + m, y1 - m],
      ]) {
        if ((a[k] < lo && a[v] < 0) || (a[k] > hi && a[v] > 0)) {
          a[v] *= -1;
          a[k] = G.clamp(a[k], lo, hi);
          G.fx('dust', a.gx, a.gy);
          G.sfx('stomp', a.gx, a.gy);
        }
      }
      if (a.dur - a.t < dt * 1.5) {
        G.fx('rubble', a.gx, a.gy);
        G.sfx('crumble', a.gx, a.gy);
      }
    },
    hit(a, p) {
      if (a.t < a.tf) return;
      const d = G.dist(p.x, p.y, a.gx, a.gy);
      if (d < (a.t < a.tf + 0.12 && a.tf ? 27 : 15)) return { ang: G.ang(a.gx, a.gy, p.x, p.y), kb: 150 };
    },
    draw(c, a) {
      const p = G.pen(c);
      if (a.t < a.tf) {
        const k = a.t / a.tf;
        c.globalAlpha = 0.3 + 0.3 * k;
        p.ell(a.x1, a.y1, 27, 18, '#ff2a4a');
        c.globalAlpha = 1;
        c.strokeStyle = '#ff8a7a';
        c.beginPath();
        c.ellipse(a.x1, a.y1, 27, 18, 0, 0, TAU);
        c.stroke();
        p.ell(a.x1, a.y1, 27 * k, 18 * k, 'rgba(0,0,0,.45)');
      } else {
        p.ell(a.gx, a.gy + 9, 14, 5, 'rgba(0,0,0,.4)');
        c.globalAlpha = 0.55;
        for (let i = 1; i < 6; i++) {
          const X = a.gx + a.vx * i * 0.07;
          const Y = a.gy + a.vy * i * 0.07;
          p(X, Y + 6, 2, 2, '#ffd08a');
        }
        c.globalAlpha = 1;
      }
    },
    over(c, a) {
      G.draw(c, a.spr, 0, a.gx, a.gy - (a.z || 0), { rot: a.rot || 0.001 });
    },
  };
  const boxOf = e => {
    const q = rm(e);
    return [q.x0, q.y0, q.x1, q.y1];
  };
  /** tide: a wall crossing the whole room with holes. d 0..3 E S W N; gaps: positions across it */
  AK.tide = {
    front: a => {
      const [x0, y0, x1, y1] = a.box;
      const s = a.v * max(0, a.t - a.tw);
      return a.d === 0 ? x0 + s : a.d === 2 ? x1 - s : a.d === 1 ? y0 + s : y1 - s;
    },
    hit(a, p) {
      if (a.t < a.tw) return;
      const h = a.d % 2 === 0;
      const f = AK.tide.front(a);
      if (abs((h ? p.x : p.y) - f) > 9 || a.gaps.some(g => abs((h ? p.y : p.x) - g) < a.gw)) return;
      return { ang: (a.d * PI) / 2, kb: 190 };
    },
    draw(c, a) {
      const h = a.d % 2 === 0;
      const f = AK.tide.front(a);
      const [x0, y0, x1, y1] = a.box;
      const lo = h ? y0 : x0;
      const hi = h ? y1 : x1;
      const warm = a.t < a.tw;
      const dir = a.d < 2 ? 1 : -1;
      if (warm) {
        c.globalAlpha = 0.25 + 0.2 * sin(a.t * 20);
        c.fillStyle = '#ff2a4a';
        if (h) {
          c.fillRect(f - (dir < 0 ? 24 : 0), y0, 24, hi - lo);
        } else {
          c.fillRect(x0, f - (dir < 0 ? 24 : 0), hi - lo, 24);
        }
        c.globalAlpha = 1;
      }
      for (const g of a.gaps) {
        c.fillStyle = 'rgba(255,255,255,.13)';
        for (let i = 0; i < 5; i++) {
          const s = f + dir * (22 + i * 16 + ((a.t * 40) % 16));
          if (h) {
            c.fillRect(s, g - 4, 6, 1);
            c.fillRect(s, g + 4, 6, 1);
          } else {
            c.fillRect(g - 4, s, 1, 6);
            c.fillRect(g + 4, s, 1, 6);
          }
        }
      }
      for (let q = lo + 6; q < hi; q += 11) {
        if (a.gaps.some(g => abs(q - g) < a.gw + 3)) continue;
        const X = h ? f : q;
        const Y = h ? q : f;
        if (!inView(X, Y)) continue;
        if (a.skin === 1) {
          const k = floor(q);
          for (let i = 0; i < 5; i++) {
            const u = a.t * 7 + k + i * 1.9;
            G.draw(c, 'rootruin_bee', 2 + (((G.frame + i) >> 1) & 1), X + cos(u) * 7, Y + sin(u * 1.3) * 7, {
              sx: 1.4,
            });
          }
        } else {
          G.draw(c, 'sewers_crest', a.t * 9 + q * 0.3, X, Y, { rot: (a.d * PI) / 2 || 0.0001, alpha: warm ? 0.55 : 1 });
        }
      }
    },
  };
  /** log: a long trunk rolling across the floor */
  AK.log = {
    pos: a => a.y + a.v * max(0, a.t - a.tw),
    hit(a, p) {
      if (a.t < a.tw * 0.6) return;
      if (abs(p.x - a.x) < a.len / 2 && abs(p.y - AK.log.pos(a)) < 9) {
        return { ang: a.v > 0 ? PI / 2 : -PI / 2, kb: 190 };
      }
    },
    draw(c, a) {
      const y = AK.log.pos(a);
      const L = a.len;
      const x = a.x - L / 2;
      const p = G.pen(c);
      const s = floor((max(0, a.t - a.tw) * abs(a.v)) / 4);
      const j = a.t < a.tw ? sin(a.t * 50) : 0;
      p(x + 3, y + 7, L - 4, 6, 'rgba(0,0,0,.35)');
      p(x - 1, y - 10 + j, L + 2, 19, '#1a120a');
      p(x, y - 9 + j, L, 17, '#7a5230');
      p(x, y - 9 + j, L, 4, '#c08a50');
      p(x, y - 5 + j, L, 3, '#9a6a3c');
      p(x, y + 4 + j, L, 4, '#4c301c');
      for (let i = 0; i < L / 13; i++) {
        const yy = (((i * 5 + (a.v > 0 ? s : -s)) % 16) + 16) % 16;
        p(x + 6 + i * 13, y - 9 + yy + j, 7, 1, '#3c2414');
      }
      for (const X of [x - 3, x + L - 4]) {
        p.ell(X + 3.5, y - 0.5 + j, 5, 9.5, '#1a120a');
        p.ell(X + 3.5, y - 0.5 + j, 4, 8.5, '#e0b878');
        p.ell(X + 3.5, y - 0.5 + j, 2.6, 5, '#b0804a');
        p.ell(X + 3.5, y - 0.5 + j, 1.4, 2.4, '#e0b878');
      }
      if (abs(a.x - G.cam.x) < 400 && G.frame % 3 === 0) {
        G.part({ x: x + Math.random() * L, y: y + 6, vx: 0, vy: -10, life: 0.3, col: '#b09a78', size: 2 });
      }
    },
  };
  /** lash: tongue / tape / anchor chain shooting out along a. grab or hurt */
  AK.lash = {
    len(a) {
      const u = a.t - (a.tw || 0);
      if (u < 0) return 0;
      if (u < a.out) return (a.len * u) / a.out;
      if (u < a.out + a.stay) return a.len;
      return a.len * max(0, 1 - (u - a.out - a.stay) / a.back);
    },
    ang: a => a.a + (a.sw ? a.sw * G.clamp((a.t - (a.tw || 0) - a.out - 0.15) / (a.st || 1), 0, 1) : 0),
    hit(a, p) {
      const L = AK.lash.len(a);
      if (L < 6 || (a.once && a.t > (a.tw || 0) + a.out + 0.12)) return;
      const q = AK.lash.ang(a);
      const X = a.x + cos(q) * L;
      const Y = a.y + sin(q) * L;
      if (segD(p.x, p.y - 3, a.x, a.y, X, Y) < a.w || G.dist(p.x, p.y - 3, X, Y) < (a.head || a.w)) {
        return { grab: a.grab, ang: q, kb: 120 };
      }
    },
    draw(c, a) {
      if (a.t < (a.tw || 0) || a.sw) {
        const q = a.a + (a.sw || 0);
        const s = a.a;
        c.globalAlpha = 0.14 + 0.06 * sin(a.t * 14);
        c.fillStyle = '#ff2a4a';
        if (a.sw) {
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.arc(a.x, a.y, a.len + 6, min(s, q), max(s, q));
          c.fill();
        }
      }
    },
    over(c, a) {
      const L = AK.lash.len(a);
      if (L > 3) {
        const q = AK.lash.ang(a);
        LASH[a.skin](c, a.x, a.y, a.x + cos(q) * L, a.y + sin(q) * L, q, a.t);
      }
    },
  };
  const tongueArt = (c, x, y, X, Y, q) => {
    const P = G.pen(c);
    P.line(x, y, X, Y, '#1a0a14', 11);
    P.line(x, y, X, Y, '#5a2e2c', 9);
    P.line(x, y - 1, X, Y - 1, '#7c443c', 7);
    P.line(x, y - 2, X, Y - 2, '#a06a52', 4);
    P.line(x, y - 3, X, Y - 3, '#c09880', 1);
    G.draw(c, 'sewers_tongue', 0, X, Y, { rot: q, sx: 1.25 });
  };
  const LASH = {
    tongue: tongueArt,
    tape: (c, x, y, X, Y) => tapeLine(c, x, y, X, Y),
    anchor: (c, x, y, X, Y, q) => {
      chain(c, x, y, X, Y);
      G.draw(c, 'sewers_anchor', 0, X, Y, { rot: q - PI / 2, sx: 1.3 });
    },
  };
  const HD = {
    tongue: (c, h, p, b) => {
      const y = b.y - 6;
      const q = G.ang(b.x, y, p.x, p.y - 4);
      tongueArt(c, b.x, y, p.x - cos(q) * 4, p.y - 4 - sin(q) * 4, q);
    },
    tape: (c, h, p, b) => {
      tapeLine(c, b.x - 6, b.y - 14, p.x, p.y - 5);
      const P = G.pen(c);
      for (let i = 0; i < 3; i++) P(p.x - 7, p.y - 11 + i * 4, 14, 2, i & 1 ? '#a8894e' : '#8a6c3a');
    },
    bubble: (c, h, p) => {
      G.draw(c, 'sewers_bubble', (h.t * 5) & 1, p.x, p.y - 6, { sx: 1.5, alpha: 0.55 });
    },
    coffin: (c, h) => {
      const k = min(1, h.t / h.dur);
      G.draw(c, 'bonecrypt_ottocoffin', 0, h.x + (1 - k) * 22 * (sin(h.t * 6) > -2 ? 1 : 1), h.y - 6, {
        rot: (1 - k) * 0.5,
        alpha: 0.55 + k * 0.45,
      });
    },
    hand: (c, h, p, b) => handBees(c, b.x, b.y, h.t, 1, 1),
  };
  /** ink-dark smoke that hides what is in it */
  AK.smoke = {
    over(c, a) {
      const f = min(1, a.t * 4, (a.dur - a.t) * 2);
      for (let i = 0; i < 12; i++) {
        const u = i * 2.4 + a.t * 0.5;
        const r = a.r * (0.2 + 0.7 * (((i * 37) % 10) / 10));
        c.globalAlpha = 0.82 * f;
        const x = a.x + cos(u) * r;
        const y = a.y - 10 + sin(u) * r * 0.8;
        const s = 9 + (i % 4) * 3;
        G.pen(c).disc(x, y, s, ['#6e6258', '#8a7c6e', '#a89a88'][i % 3]);
        G.pen(c).disc(x - 2, y - 3, s * 0.6, ['#8a7c6e', '#a89a88', '#cfc2ae'][i % 3]);
      }
      if (a.lit) {
        c.globalAlpha = f;
        G.glow(c, a.x + 12, a.y, 26, '#ff9a3c', 0.5 + 0.3 * sin(a.t * 12));
        G.pen(c)(a.x + 9, a.y - 2, 5, 6, '#ffe08a');
      }
    },
  };

  // ============================================================ BOSS: MAESTRO OSSIFER
  // anim: 0 idle, 1/2 conducting beats, 3 both arms up, 4 downbeat, 5 intro tapping, 6 bow. aux2 = phase
  G.objTypes.bonecrypt_player = {
    r: 8,
    light: 44,
    draw(c, o) {
      const p = o.s.on != null && o.t - (o.pt || -9) < 0.28;
      const y = o.dy + sin(o.t * 2 + o.s.k) * 2;
      c.globalAlpha = min(1, o.t * 1.4) * 0.92;
      G.draw(c, 'bonecrypt_orch', o.s.k * 2 + (p ? 1 : 0), o.dx, y - (p ? 2 : 0), { flip: o.s.f < 0 });
      c.globalAlpha = 1;
      if (p && G.frame % 5 === 0) {
        G.part({
          x: o.dx + Math.random() * 16 - 8,
          y: y - 12,
          vy: -26,
          vx: Math.random() * 10 - 5,
          life: 0.7,
          col: '#ffd45a',
          size: 2,
        });
      }
    },
    onState(o, p) {
      if (p.on != null) o.pt = o.t;
    },
  };
  const RP = {
    coat: ['#17112a', '#2a2438', '#403654', '#5c4e74', '#7d6e98'],
    bone: ['#4a3c3a', '#7c6c5c', '#a89a80', '#cfc3a2', '#ece4cc'],
    gown: ['#17131f', '#2a2438', '#3e3456', '#544a70', '#716690'],
    skin: ['#4a3638', '#74584f', '#94766a', '#b59a86', '#cdb8a0'],
    canvas: ['#2f2628', '#574c40', '#7e705a', '#a39272', '#c4b590'],
    lead: ['#1e222a', '#363d47', '#525c66', '#747f88', '#9aa5aa'],
    linen: ['#3c332f', '#6a5c4e', '#96866c', '#bcac88', '#dccfa8'],
    cuff: ['#5a4a3c', '#8c7c64', '#b4a688', '#d2c6a6', '#ece4cc'],
    brass: ['#2c2018', '#5a4222', '#8a6a30', '#b4904a', '#d8bc78'],
    wrap: ['#241a1c', '#3c2c2a', '#584438', '#74604c', '#927e64'],
  };
  const POSE = {
    0: [
      [23, 8, -0.6],
      [-21, 10],
    ],
    1: [
      [29, -16, -1.2],
      [-24, 12],
    ],
    2: [
      [17, 6, 0.5],
      [-29, -14],
    ],
    3: [
      [25, -30, -1.4],
      [-25, -30],
    ],
    4: [
      [25, 16, 0.9],
      [-25, 16],
    ],
    5: [
      [18, 0, 0.3],
      [-16, 8],
    ],
    6: [
      [8, 12, 0.4],
      [-30, 4],
    ],
    7: [
      [20, 14, 0.9],
      [-19, -24],
    ],
    20: [
      [16, 24, 1.3],
      [-14, 24],
    ],
    8: [
      [15, -24, -1.57],
      [-20, 14],
    ],
    9: [
      [27, 0, 0],
      [-26, -10],
    ],
  };
  const PREV = { 0: 0, 1: 2, 2: 1, 3: 0, 4: 3, 5: 0, 6: 0, 7: 0, 20: 0, 8: 0, 9: 8 };
  const drawMaestro = (c, e, o) => {
    const step = e.anim === 1 || e.anim === 2 || !e.anim ? -abs(sin(e.t * 6)) * 5 : 0;
    const by = e.y + sin(e.t * 2.2) * 2 - 4 + step;
    const k = min(1, e.at / 0.16);
    const ez = 1 - (1 - k) * (1 - k);
    const A = POSE[e.anim] || POSE[0];
    const B = POSE[PREV[e.anim]] || POSE[0];
    const mix = (i, j) => G.lerp(B[i][j], A[i][j], ez);
    let rx = mix(0, 0);
    let ry = mix(0, 1);
    let ra = mix(0, 2);
    if (e.anim === 9) {
      rx = cos(e.aux) * 30;
      ry = sin(e.aux) * 24 - 4;
      ra = e.aux;
    }
    if (e.anim === 5) {
      const t = e.at % 0.4;
      ry += t < 0.12 ? -7 : 0;
      ra += t < 0.12 ? -0.5 : 0;
    }
    const bow = e.anim === 20 ? 9 + sin(e.t * 2) : e.anim === 6 ? min(1, e.at * 3) * 6 : 0;
    const lx = mix(1, 0);
    const ly = mix(1, 1);
    c.globalAlpha = 0.22;
    G.pen(c).ell(e.x, e.y + 27, 20 + sin(e.t * 2.2) * 2, 5, '#b48aec');
    c.globalAlpha = 1;
    const lm = (sx, X, Y, side) =>
      G.limb(c, e.x + sx, by - 9, X, Y, RP.coat, RP.bone, {
        w: 8,
        w1: 6,
        hw: 2.6,
        side,
        bend: 6,
        cuff: RP.cuff,
        flash: o.flash,
      });
    lm(-11, e.x + lx, by + ly + bow, -1);
    G.draw(c, 'bonecrypt_maestro', e.t * 4, e.x, by, { flash: o.flash });
    const hd = e.anim === 3 || e.anim === 4 ? 1 : e.aux2 === 2 ? 2 : 0;
    G.draw(
      c,
      'bonecrypt_maestro_head',
      hd,
      e.x + (e.anim === 1 ? 1 : e.anim === 2 ? -1 : 0),
      by - 13 + bow + (e.anim === 1 || e.anim === 2 ? max(0, 2 - e.at * 12) : 0),
      { flash: o.flash },
    );
    lm(11, e.x + rx, by + ry + bow, 1);
    const p = G.pen(c);
    const hx = e.x + rx;
    const hy = by + ry + bow;
    const bl = e.anim === 9 ? 34 : 22;
    const tx = hx + cos(ra) * bl;
    const ty = hy + sin(ra) * bl;
    p.line(hx - cos(ra) * 4, hy - sin(ra) * 4, tx, ty, '#0b0910', 4);
    p.line(hx - cos(ra) * 4, hy - sin(ra) * 4, tx, ty, '#cfc3a2', 2);
    p(tx - 1, ty - 1, 3, 3, '#0b0910');
    p(tx - 1, ty - 1, 2, 2, e.aux2 === 2 ? '#d8502c' : '#d89a3c');
    if (e.anim === 7) {
      const q = floor(e.at * 3) % 4;
      for (let i = 0; i < 3; i++) {
        p(e.x - 10 + i * 8, by - 54, 5, 5, '#0b0910');
        p(e.x - 9 + i * 8, by - 53, 3, 3, i < q ? '#fff6da' : '#6a5a80');
      }
    }
    if (e.anim === 20) dizzy(c, e, by - 36, 20);
    if (e.anim && e.anim !== 7 && G.frame % 3 === 0) {
      G.part({ x: tx, y: ty, life: 0.4, col: '#ffd45a', size: 2 });
    }
  };
  const NOTES = [1, 3, 5, 8, 6, 5, 3, 2];
  const band = (e, i) => {
    const o = G.obj((e.data.band || [])[i % 4]);
    if (o) G.setObj(o, { on: (o.s.on || 0) + 1 });
    return o;
  };
  const tick = e => {
    G.setAnim(e, e.anim === 1 ? 2 : 1);
    e.data.b = (e.data.b || 0) + 1;
    G.castSfx('note' + NOTES[e.data.b % 8], e.x, e.y);
  };
  G.paint(
    'bonecrypt_bignote',
    17,
    23,
    2,
    (px, f) => {
      px.ell(6, 18, 6, 4.4, '#ff3a8a');
      px.ell(5, 17, 4, 2.6, '#ffc0dc');
      px(3, 15, 3, 1, '#fff');
      px(10, 2, 2, 16, '#ff9ac4');
      px(10, 2, 5, 4, '#ff3a8a');
      px(12, 5, 3, 3 + f * 2, '#ff9ac4');
    },
    { outline: '#1a0a14', ox: 8, oy: 18 },
  );
  G.paint(
    'bonecrypt_cymbal',
    20,
    104,
    1,
    px => {
      px.ell(9, 52, 8, 51, '#8a5a1c');
      px.ell(9.5, 52, 7, 49, '#e0a83a');
      px.ell(8, 46, 4, 36, '#ffd86a');
      px.ell(6.6, 36, 1.6, 20, '#fff6c0');
      for (const r of [12, 24, 36]) {
        px(12, 52 - r, 2, 1, '#a8742a');
        px(12, 52 + r, 2, 1, '#a8742a');
      }
      px.ell(11, 52, 5, 9, '#c08a2a');
      px.ell(11, 50, 3, 6, '#ffe89a');
      px(15, 48, 4, 8, '#7a1c3a');
    },
    { ox: 10, oy: 53 },
  );
  G.paint(
    'bonecrypt_chair',
    18,
    25,
    1,
    px => {
      px(2, 0, 14, 13, '#7a1c3a');
      px(2, 0, 14, 1, '#e8708a');
      px(2, 0, 2, 13, '#b83a5a');
      px(4, 2, 10, 9, '#a82a4a');
      for (const [x, y] of [
        [6, 4],
        [11, 4],
        [8, 7],
      ])
        px(x, y, 1, 1, '#ffd45a');
      px(1, 0, 1, 24, '#c89a4a');
      px(16, 0, 1, 24, '#8a6430');
      px(0, 12, 18, 5, '#c83a5a');
      px(0, 12, 18, 1, '#ff9ab0');
      px(0, 17, 18, 2, '#8a6430');
      px(2, 19, 2, 5, '#c89a4a');
      px(14, 19, 2, 5, '#8a6430');
    },
    { oy: 20 },
  );
  G.objTypes.bonecrypt_chair = {
    r: 9,
    solid: true,
    blockShot: true,
    light: 26,
    draw(c, o) {
      const m = abs(o.x - o.dx) + abs(o.y - o.dy);
      G.pen(c).ell(o.dx, o.dy + 4, 11, 4, 'rgba(0,0,0,.4)');
      G.draw(c, 'bonecrypt_chair', 0, o.dx, o.dy, { rot: G.clamp((o.x - o.dx) * 0.03, -0.3, 0.3) || 0.0001 });
      if (m > 4 && G.frame % 2 === 0) {
        G.part({ x: o.dx, y: o.dy + 5, life: 0.4, col: '#a89a88', size: 2 });
      }
    },
  };
  // staff: eight lines slide down (or up) the whole floor; notes ride the lines, spaces are safe
  AK.staff = {
    init(a) {
      const R = G.rng(a.seed);
      a.ns = [];
      for (let l = 0; l < a.n; l++) {
        const dir = l & 1 ? -1 : 1;
        for (let t = R.range(0.3, 0.9); t < a.dur - 0.5; t += R.range(0.85, 1.5) * a.gapT) {
          a.ns.push({ l, t, dir });
        }
      }
    },
    y: (a, l) => a.y + a.v * a.t + l * a.g,
    nx: (a, n) => (n.dir > 0 ? a.box[0] + (a.t - n.t) * a.s : a.box[2] - (a.t - n.t) * a.s),
    hit(a, p) {
      for (const n of a.ns) {
        if (a.t < n.t + 0.25) continue;
        const x = AK.staff.nx(a, n);
        if (x > a.box[0] && x < a.box[2] && abs(p.x - x) < 7.5 && abs(p.y - 3 - AK.staff.y(a, n.l)) < 7) {
          return { ang: n.dir > 0 ? 0 : PI };
        }
      }
    },
    draw(c, a) {
      const f = min(1, a.t * 2, (a.dur - a.t) * 2);
      const [x0, y0, x1, y1] = a.box;
      for (let l = 0; l < a.n; l++) {
        const y = Math.round(AK.staff.y(a, l));
        if (y < y0 + 4 || y > y1 - 4) continue;
        c.globalAlpha = f * 0.9;
        c.fillStyle = '#1a0a14';
        c.fillRect(x0, y - 1, x1 - x0, 4);
        c.fillStyle = '#e0a83a';
        c.fillRect(x0, y, x1 - x0, 2);
        c.fillStyle = '#fff2b0';
        for (let i = 0; i < 9; i++) {
          c.fillRect(x0 + ((((i * 53 + (l & 1 ? -1 : 1) * a.t * a.s) % (x1 - x0)) + (x1 - x0)) % (x1 - x0)), y, 9, 1);
        }
      }
    },
    over(c, a) {
      const [x0, y0, x1, y1] = a.box;
      for (const n of a.ns) {
        const u = a.t - n.t;
        if (u < 0) continue;
        const x = AK.staff.nx(a, n);
        const y = AK.staff.y(a, n.l);
        if (x < x0 + 2 || x > x1 - 2 || y < y0 || y > y1) continue;
        G.draw(c, 'bonecrypt_bignote', a.t * 5 + n.l, x, y, { alpha: min(1, u * 4), rot: sin(a.t * 8 + n.t) * 0.15 });
      }
    },
  };
  // cymbals: two giant discs clap shut along one row
  AK.cymbals = {
    xs(a) {
      const m = (a.x0 + a.x1) / 2;
      const t = a.t - a.tw;
      const k =
        t < 0
          ? sin(a.t * 26) * 0.012 - 0.02 * min(1, a.t * 2)
          : t < 0.3
            ? (t / 0.3) ** 2
            : t < 0.6
              ? 1
              : 1 - (t - 0.6) / 0.5;
      return [G.lerp(a.x0, m - 8, k), G.lerp(a.x1, m + 8, k)];
    },
    tick(a) {
      if (!a.cl && a.t > a.tw + 0.3) {
        a.cl = 1;
        const m = (a.x0 + a.x1) / 2;
        G.fx('f1_quake', m, a.y, { n: 9, c: ['#ffe89a', '#fff'] });
        G.sfx('bell', m, a.y);
        G.part({ x: m, y: a.y, shape: 'ring', r0: 10, r1: 120, life: 0.4, col: '#ffe89a', size: 4 });
      }
    },
    hit(a, p) {
      const t = a.t - a.tw;
      if (t < 0 || t > 0.5 || abs(p.y - 3 - a.y) > 47) return;
      const [l, r] = AK.cymbals.xs(a);
      if (abs(p.x - l) < 11 || abs(p.x - r) < 11) return { ang: p.y > a.y ? PI / 2 : -PI / 2, kb: 190 };
    },
    draw(c, a) {
      const t = a.t - a.tw;
      if (t < 0.3) {
        const k = G.clamp(a.t / a.tw, 0, 1);
        c.globalAlpha = 0.13 + 0.07 * sin(a.t * 20);
        c.fillStyle = '#ff2a4a';
        c.fillRect(a.x0, a.y - 47, a.x1 - a.x0, 94);
        c.globalAlpha = 0.9;
        c.fillStyle = '#ff8a7a';
        c.fillRect(a.x0, a.y - 48, a.x1 - a.x0, 1);
        c.fillRect(a.x0, a.y + 47, a.x1 - a.x0, 1);
        const m = (a.x0 + a.x1) / 2;
        const L = ((a.x1 - a.x0) / 2) * k;
        c.globalAlpha = 0.25;
        c.fillRect(a.x0, a.y - 47, L, 94);
        c.fillRect(a.x1 - L, a.y - 47, L, 94);
      }
    },
    over(c, a) {
      const [l, r] = AK.cymbals.xs(a);
      const f = min(1, a.t * 4, (a.dur - a.t) * 4);
      G.draw(c, 'bonecrypt_cymbal', 0, l, a.y, { flip: true, alpha: f });
      G.draw(c, 'bonecrypt_cymbal', 0, r, a.y, { alpha: f });
    },
  };
  // bow: a violin bow as wide as the hall saws its way across; broken hairs leave one gap that saws with it
  AK.bow = {
    uv(a, p) {
      return a.ax ? [p.y - 3, p.x] : [p.x, p.y - 3];
    },
    pos: a => a.v0 + a.v * max(0, a.t - a.tw),
    saw: a => sin(a.t * 3.2) * 34,
    hit(a, p) {
      if (a.t < a.tw) return;
      const [u, v] = AK.bow.uv(a, p);
      if (abs(v - AK.bow.pos(a)) < 8 && abs(u - a.gu - AK.bow.saw(a)) > 19) {
        return { ang: a.ax ? (a.v > 0 ? 0 : PI) : a.v > 0 ? PI / 2 : -PI / 2, kb: 60 };
      }
    },
    over(c, a) {
      const v = AK.bow.pos(a);
      const s = AK.bow.saw(a);
      const g = a.gu + s;
      const u0 = a.u0 - 30 + s;
      const u1 = a.u1 + 30 + s;
      const d = Math.sign(a.v);
      const R = (u, w, q, h, col) => {
        c.fillStyle = col;
        if (a.ax) {
          c.fillRect(Math.round(q), Math.round(u), h, w);
        } else {
          c.fillRect(Math.round(u), Math.round(q), w, h);
        }
      };
      c.globalAlpha = min(1, a.t * 2) * (a.t < a.tw ? 0.55 : 1);
      c.save();
      c.globalAlpha *= 0.3;
      for (let i = 1; i < 4; i++) R(a.u0, a.u1 - a.u0, v + d * i * 15, 1, '#ff8a7a');
      c.restore();
      for (const [x, w] of [
        [u0, g - 19 - u0],
        [g + 19, u1 - g - 19],
      ]) {
        R(x, w, v - 5, 11, '#1a0a14');
        R(x, w, v - 4, 9, '#cfc2a8');
        R(x, w, v - 3, 2, '#fffdf0');
        R(x, w, v, 1, '#94866e');
        R(x, w, v + 2, 1, '#94866e');
        R(x, w, v + (d > 0 ? 4 : -5), 1, '#ffe07a');
      }
      for (const x of [g - 19, g + 19]) {
        for (let i = 0; i < 4; i++) {
          R(x - (x < g ? 0 : 6), 6, v - 4 + i * 3 + sin(a.t * 20 + i) * 2, 1, '#fffdf0');
        }
      }
      R(u0, u1 - u0, v - d * 13 - 2, 6, '#1a0a14');
      R(u0, u1 - u0, v - d * 13 - 1, 4, '#8a3a1c');
      R(u0, u1 - u0, v - d * 13 - 1, 1, '#e08a4a');
      for (const x of [u0, u1 - 14]) {
        R(x, 14, v - 14, 24, '#1a0a14');
        R(x + 1, 12, v - 13, 22, '#3a2030');
        R(x + 3, 4, v - 3, 6, '#ffe89a');
      }
      if (a.t > a.tw && G.frame % 2 === 0) {
        const u = a.u0 + Math.random() * (a.u1 - a.u0);
        G.part(
          a.ax
            ? { x: v, y: u, vx: -d * 20, life: 0.5, col: '#fff6d0' }
            : { x: u, y: v, vy: -d * 20, life: 0.5, col: '#fff6d0' },
        );
      }
    },
  };
  const MA = {
    // strides about on the beat, never where you left him
    *stride(e, s, sp = 78) {
      const q = rm(e);
      let t = 0;
      while (t < s) {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + G.R.pick([-1, 1]) * G.R.range(0.5, 1.1);
        goTo(e, p.x + cos(a) * 100, p.y + sin(a) * 84, sp);
        for (let i = 0; i < 2 && t < s; i++) {
          tick(e);
          G.castFx('f1_step', e.x, e.y + 24, { c: '#8a7a9a' });
          t += 0.42;
          yield 0.42;
        }
      }
      e.data.tx = null;
    },
    // 1. The staff slides over the whole floor. Stand in the spaces.
    *staff(e, ph) {
      const q = rm(e);
      const up = ph === 2;
      const g = 46;
      const n = 8;
      const v = 34 + ph * 3;
      G.setAnim(e, 3);
      G.castSfx('chime', e.x, e.y);
      act(e, 'staff', {
        box: boxOf(e),
        y: up ? q.y1 - 16 : q.y0 - g * (n - 1) + 16,
        v: up ? -v : v,
        g,
        n,
        s: 108 + ph * 12,
        gapT: 1.05 - ph * 0.12,
        seed: G.R.i(1, 1e6),
        dur: 9.6,
      });
      yield 0.8;
      yield* MA.stride(e, 3);
      yield* MA.thrust(e, 0.85);
      yield* MA.stride(e, 2.4);
      if (ph) {
        yield* MA.thrust(e, 0.75);
      }
      yield* MA.rest(e);
    },
    // the rest. If nobody makes a sound in it, he hears it.
    *rest(e) {
      const k = e.data;
      k.tx = null;
      G.setAnim(e, 7);
      k.rest0 = G.time + 0.4;
      k.rest = G.time + 1.5;
      yield 1.65;
      k.rest = 0;
    },
    // 2. Cymbals: the row you are standing in
    *cymbals(e, ph) {
      const q = rm(e);
      for (let i = 0; i < 2 + ph; i++) {
        G.setAnim(e, 3);
        const t = i % 2 && G.alive().length > 1 ? G.R.pick(G.alive()) : tgt(e);
        act(e, 'cymbals', {
          x0: q.x0 + 4,
          x1: q.x1 - 4,
          y: G.clamp(t.y - 3, q.y0 + 48, q.y1 - 48),
          tw: i ? 0.85 : 1.15,
          dur: 2.2,
          sfx: 'gear',
        });
        yield i ? 0.7 : 1;
        G.setAnim(e, 4);
        band(e, 1);
        yield 0.3;
        yield* MA.stride(e, 0.84, 96);
      }
      yield 0.3;
    },
    // 3. The bow: dash through the hairs, or find the frayed gap
    *bow(e, ph) {
      const q = rm(e);
      const ax = G.R.i(0, 1);
      const f = G.R.chance(0.5) ? 1 : -1;
      const V = 54 + ph * 5;
      const L = ax ? q.w : q.h;
      G.setAnim(e, 3);
      band(e, 0);
      act(e, 'bow', {
        ax,
        u0: ax ? q.y0 : q.x0,
        u1: ax ? q.y1 : q.x1,
        v0: ax ? (f > 0 ? q.x0 + 10 : q.x1 - 10) : f > 0 ? q.y0 + 10 : q.y1 - 10,
        v: V * f,
        gu: (ax ? q.cy : q.cx) + G.R.range(-70, 70),
        tw: 1.1,
        dur: 1.1 + (L - 20) / V,
        sfx: 'whisper',
      });
      yield 0.7;
      const T0 = 1.1 + L / V - 0.9;
      if (ph === 2) {
        yield* MA.stride(e, 1.6);
        yield* MA.thrust(e, 0.75);
        yield* MA.stride(e, max(0.5, T0 - 4.2));
      } else {
        yield* MA.stride(e, T0 * 0.45);
        yield* MA.thrust(e, 0.7);
        yield* MA.stride(e, T0 * 0.3);
      }
      yield 0.5;
    },
    // 4. Fencing: long, short, short. The last one leaves him open.
    *thrust(e, D, L = 135) {
      const a = G.r2(G.ai.aim(e, 0.15));
      const k = e.data;
      k.tx = null;
      lookAt(e);
      G.setAnim(e, 8);
      lane(e, a, L + 34, 20, D, { sfx: 'slash' });
      yield D;
      e.aux = a;
      G.setAnim(e, 9);
      act(e, 'body', { r: 22, dur: 0.24, oy: 4 });
      st(e, {
        shape: 'line',
        x: e.x,
        y: e.y,
        ang: a,
        len: L + 34,
        w: 14,
        delay: 0,
        active: 0.16,
        style: 'slash',
        kb: 120,
      });
      const p = keep(e, e.x + cos(a) * L, e.y + sin(a) * L, 24);
      yield* runTo(e, p.x, p.y, 0.15);
      yield 0.16;
    },
    *lunge(e, ph) {
      const W3 = [0.85, 0.62, 0.62, 0.8, 0.58, 0.58];
      for (let i = 0; i < 3 + (ph ? 3 : 0); i++) {
        yield* MA.thrust(e, W3[i]);
        G.castSfx('note' + NOTES[i], e.x, e.y);
        if (i === 2 && ph) {
          yield* MA.stride(e, 0.84, 110);
        }
      }
      pt(e, 'fan', {
        k: 'bonecrypt_note',
        n: 7,
        arc: 1.6,
        a: e.aux,
        s: 66,
        x: e.x + cos(e.aux) * 40,
        y: e.y + sin(e.aux) * 30,
        sfx: 'eshoot2',
      });
      G.setAnim(e, 6);
      yield 1.35;
    },
    // 5. Tutti: chairs skid in; the whole orchestra plays one chord. Get behind something.
    *tutti(e, ph) {
      const q = rm(e);
      const k = e.data;
      const L = [];
      goTo(e, q.cx, q.cy, 110);
      G.setAnim(e, 3);
      G.castSfx('push', e.x, e.y);
      const spots = G.R.shuffle([
        [-120, -70],
        [120, -70],
        [-130, 60],
        [130, 60],
        [-45, 96],
        [50, -104],
        [0, 78],
      ]).slice(0, 5 + (G.players.length > 2));
      for (const [x, y] of spots) {
        const o = G.addObj(
          'bonecrypt_chair',
          x < 0 ? q.x0 + 12 : q.x1 - 12,
          G.clamp(q.cy + y, q.y0 + 16, q.y1 - 16),
          {},
          e.room,
        );
        L.push([o, q.cx + x * 0.82, q.cy + y * 0.85]);
      }
      k.obs = L.map(l => l[0].id);
      for (let i = 1; i <= 6; i++) {
        for (const [o, x, y] of L) G.setObj(o, { x: G.lerp(o.x, x, i / 6), y: G.lerp(o.y, y, i / 6) });
        yield 0.1;
      }
      k.tx = null;
      for (let i = 0; i < 2 + (ph > 1); i++) {
        G.setAnim(e, 8);
        for (let j = 0; j < 5; j++) {
          G.castSfx('note' + (j + 3), e.x, e.y);
          band(e, j);
          G.castFx('f1_ring', e.x, e.y, { r: 60 - j * 9, a: 70 - j * 9, c: '#ff7ad0', l: 0.3 });
          yield 0.26;
        }
        G.setAnim(e, 4);
        quake(e, { c: ['#ff7ad0', '#fff'] });
        act(e, 'wave', {
          x: e.x,
          y: e.y + 4,
          r0: 16,
          v: 185,
          dur: 1.5,
          gaps: [],
          gw: 0,
          cover: 1,
          skin: 1,
          sfx: 'eshootBig',
        });
        yield 0.5;
        if (i < 1 + (ph > 1)) {
          const b = keep(e, q.cx + G.R.pick([-1, 1]) * 90, q.cy + G.R.range(-50, 50), 40);
          goTo(e, b.x, b.y, 150);
          for (let j = 0; j < 3; j++) {
            tick(e);
            yield 0.4;
          }
          k.tx = null;
        } else {
          yield 1;
        }
      }
      for (const [o, x] of L) {
        G.setObj(o, { x: x < q.cx ? q.x0 + 10 : q.x1 - 10 });
      }
      yield 0.35;
      dropObs(e, ['#c83a5a', '#c89a4a']);
      yield 0.5;
    },
  };
  bossDef('bonecrypt_maestro', {
    name: 'The Ossuary Conductor',
    title: 'Last Hand of the Choir',
    hp: 1300,
    speed: 40,
    r: 19,
    sh: 25,
    color: '#b48aec',
    phases: [0.66, 0.33],
    rest: [1.2, 0.85, 0.8],
    draw: drawMaestro,
    reset(e) {
      e.data.rest = 0;
      dropObs(e, ['#c83a5a', '#c89a4a']);
    },
    prowl: (e, s) => MA.stride(e, s),
    tick(e) {
      const k = e.data;
      if (!k.rest) return;
      listen();
      if (G.time > k.rest0) {
        if (Object.values(noise).some(t => t > k.rest0)) {
          k.rest = 0;
        } else if (G.time > k.rest) {
          k.rest = 0;
          stagger(e, 3.4, '#b48aec');
        }
      }
    },
    attacks: [
      [MA.staff, MA.lunge, MA.cymbals],
      [MA.tutti, MA.bow, MA.lunge, MA.staff, MA.cymbals],
      [MA.bow, MA.tutti, MA.lunge, MA.staff, MA.cymbals],
    ],
    *intro(e) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 26, 40);
      G.setAnim(e, 0);
      yield 0.6;
      G.setAnim(e, 5);
      for (let i = 0; i < 3; i++) {
        G.castSfx('click', e.x, e.y);
        yield 0.4;
      }
      e.data.band = [];
      for (let i = 0; i < 4; i++) {
        const o = G.addObj(
          'bonecrypt_player',
          q.cx + (i < 2 ? -1 : 1) * q.w * (i % 3 ? 0.3 : 0.4),
          q.cy - (i % 3 ? 96 : 44),
          { k: i, f: i < 2 ? 1 : -1 },
          e.room,
        );
        e.data.band.push(o.id);
        G.castFx('f1_puff', o.x, o.y, { c: ['#b48aec', '#fff'] });
        G.castSfx('note' + (i * 2 + 1), o.x, o.y);
        yield 0.25;
      }
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      yield 1;
      G.setAnim(e, 4);
      yield 0.4;
    },
    *trans(e, ph) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 26, 90);
      G.setAnim(e, 6);
      yield 0.8;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      e.aux2 = ph;
      for (let i = 0; i < 4; i++) {
        band(e, i);
        G.castSfx('note' + (i * 2 + 1), e.x, e.y);
        yield 0.25;
      }
      G.setAnim(e, 4);
      quake(e, { c: ['#b48aec', '#fff'] });
      yield 0.4;
    },
    fin(e) {
      dropObs(e, ['#c83a5a']);
      for (const id of e.data.band || []) {
        const o = G.obj(id);
        if (o) {
          G.castFx('f1_puff', o.x, o.y, { c: ['#b48aec', '#fff'] });
          G.delObj(o);
        }
      }
    },
  });

  // ============================================================ BOSS: KING BULGOR
  // anim: 0 squat, 1 mouth open, 2 tongue out, 3 crouch, 4 long leap, 5 landed, 6 throat, 7 inhale, 8 asleep, 9 belch, 10 hop, 11 launching off the screen, 12 only a shadow, 13 dropping, 14 reeling, 15 chewing, 16 sore tongue, 20 staggered. aux2 = phase
  const LEAP = 0.75;
  const HOP = 0.36;
  const TL = 175;
  G.paint(
    'sewers_pad',
    58,
    38,
    1,
    px => {
      px.ell(28, 19, 28, 18, '#1c4a3a');
      px.ell(28, 18, 27, 16, '#3a8a4a');
      px.ell(26, 16, 23, 12, '#58b050');
      px.ell(22, 12, 12, 5, '#86d060');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        px.line(28, 18, 28 + cos(a) * 24, 18 + sin(a) * 14, '#2c6a40');
      }
      px(40, 20, 18, 3, '#1c6a7a');
      px(48, 18, 10, 8, 'rgba(0,0,0,0)');
      px.ell(12, 26, 4, 3, '#ff9ac4');
      px.ell(12, 25, 2, 1.6, '#fff0f6');
    },
    { outline: '#0c2a26', ox: 29, oy: 20 },
  );
  G.paint(
    'sewers_crest',
    17,
    19,
    4,
    (px, f) => {
      const h = [0, 2, 3, 1][f];
      px(1, 2, 13, 15, '#1c6a7a');
      px(5, 1, 10, 17, '#2f98a4');
      px(10, 1, 6, 17, '#7ae0dc');
      for (let i = 0; i < 4; i++) px(12 + ((i + f) % 3), 1 + i * 4.4, 4, 4, '#fff');
      px(3 - (h % 2), 5 + h, 5, 1, '#48b8c0');
      px(2, 12 - h, 6, 1, '#48b8c0');
    },
    { outline: '#06201f' },
  );
  G.objTypes.sewers_pad = {
    r: 10,
    flat: true,
    draw(c, o) {
      const k = min(1, o.t * 2);
      const s = o.t - (o.kt == null ? -9 : o.kt);
      const b = s < 0.5 ? sin(s * 20) * (1 - s * 2) * 0.12 : 0;
      G.draw(c, 'sewers_pad', 0, o.dx, o.dy + sin(o.t * 2 + o.x) * 1.5, { alpha: k, sx: 1 - b, sy: 1 + b });
    },
    onState(o, p) {
      if (p.b != null) {
        o.kt = o.t;
        G.fx('f1_puff', o.x, o.y, { n: 14, s: 90 });
      }
    },
  };
  const drawToad = (c, e, o) => {
    const p = e.aux2 | 0;
    const n = 'sewers_toad' + p;
    const a = e.anim;
    if (a === 12) {
      const k = min(1, e.at / 1.6);
      const r = 10 + k * 26;
      const hot = e.at > 1.1;
      const P = G.pen(c);
      P.ell(e.x, e.y + 8, r + 3, (r + 3) * 0.55, 'rgba(0,0,0,.35)');
      P.ell(e.x, e.y + 8, r, r * 0.55, hot && G.frame % 8 < 4 ? '#3a0a14' : '#04100f');
      return;
    }
    let s = n;
    let f = e.t * 3;
    let y = e.y;
    let sq = { flash: o.flash, flip: e.face < 0 };
    let cr = 31;
    if ([1, 2, 7, 9, 14].includes(a)) {
      s = n + '_open';
    } else if (a === 3 || a === 5) {
      s = n + '_crouch';
      cr = 25;
    } else if (a === 20 || a === 8) {
      s = n + '_shut';
      cr = 29;
    } else if (a === 4 || a === 10) {
      const D = a === 4 ? LEAP : HOP;
      s = n + '_air';
      cr = 33;
      y -= sin(min(1, e.at / D) * PI) * (a === 4 ? 56 : 20);
    } else if (a === 11 || a === 13) {
      s = n + '_air';
      cr = 33;
      const k = a === 11 ? (e.at / 0.34) ** 2 : 1 - min(1, e.at / 0.15);
      y -= k * 250;
      sq.sy = 1.15;
      sq.sx = 0.92;
    } else if (a === 6) {
      s = n + '_puff';
      f = e.at % 0.8 < 0.4 ? 0 : 1;
    } else if (a === 15) {
      s = n + ((e.at * 6) & 1 ? '_crouch' : '_shut');
      cr = (e.at * 6) & 1 ? 25 : 29;
    } else if (a === 16) s = n + '_open';
    if (a === 5 && e.at < 0.14) {
      sq.sx = 1.18;
      sq.sy = 0.8;
      cr = 20;
    }
    const jit = a === 7 || a === 3 || a === 1 ? sin(e.t * 45) : a === 16 ? sin(e.t * 9) * 3 : 0;
    G.draw(c, s, f, e.x + jit, y, sq);
    const cy = y - cr * (sq.sy || 1) + (a === 0 ? sin(e.t * 3) : 0);
    if (p < 2) {
      G.draw(c, 'sewers_crown', 0, e.x + 1 + jit, cy - (a === 5 && e.at < 0.3 ? sin((e.at / 0.3) * PI) * 9 : 0), {
        rot: p ? 0.22 : -0.06,
        flash: o.flash,
      });
    }
    if (a === 16) {
      const P = G.pen(c);
      const q = sin(e.t * 5) * 4;
      P.line(e.x, y - 4, e.x + 6 + q, y + 14, '#1a0a14', 10);
      P.line(e.x, y - 4, e.x + 6 + q, y + 13, '#ff7a8a', 7);
      P.line(e.x - 1, y - 4, e.x + 5 + q, y + 12, '#ffc0c4', 2);
    }
    if (a === 7) {
      for (let i = 0; i < 2; i++) {
        const q = Math.random() * TAU;
        const R = 60 + Math.random() * 90;
        G.part({
          x: e.x + cos(q) * R,
          y: e.y + sin(q) * R * 0.8,
          vx: -cos(q) * R * 1.9,
          vy: -sin(q) * R * 1.5,
          life: 0.5,
          col: '#c8fff0',
          size: 1 + i,
        });
      }
      c.strokeStyle = '#c8fff0';
      for (let i = 0; i < 3; i++) {
        const k = 1 - ((e.at * 1.4 + i / 3) % 1);
        c.globalAlpha = (1 - k) * 0.5;
        c.beginPath();
        c.ellipse(e.x, e.y, 20 + k * 90, 14 + k * 70, 0, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (a === 20 || a === 16) dizzy(c, e, y - 36, 24);
    if (a === 8 && G.frame % 40 === 0) G.float(e.x + 24, e.y - 30, 'z', '#a8f0e0');
  };

  // the burp: a bubble big enough to live in. Pop it (or dash) before it floats you home to him
  E('sewers_burp', {
    name: 'Bile Cloud',
    hp: 14,
    speed: 40,
    r: 15,
    cost: 0,
    minor: true,
    fly: true,
    heavy: true,
    touch: 0,
    color: '#a8f0e0',
    sh: 20,
    light: 44,
    draw(c, e, o) {
      if (!Object.values(HOLDS).some(h => h.e === e.id)) {
        G.draw(c, 'sewers_bubble', floor(e.t * 4) & 1, e.x, e.y + sin(e.t * 3) * 2, {
          ...o,
          sx: 1.55 + sin(e.t * 5) * 0.05,
        });
      }
    },
    think(e, dt) {
      const k = e.data;
      const b = G.enemy(e.parent);
      if (!b) return;
      const held = Object.values(HOLDS).find(h => h.e === e.id);
      if (held) {
        const a = G.ang(e.x, e.y, b.x, b.y);
        const D = G.dist(e.x, e.y, b.x, b.y);
        e.x += cos(a) * 44 * dt;
        e.y += sin(a) * 44 * dt;
        if (D < 34 && held.t < held.dur) {
          G.cast('f1_endhold', held.pid);
          if (b.anim < 11) {
            G.setAnim(b, 15);
          }
        }
        k.had = held.pid;
        return;
      }
      if (k.had) {
        G.killEnemy(e, 0, true);
        G.castFx('f1_puff', e.x, e.y);
        return;
      }
      const t = tgt(e);
      if (b.anim !== 7) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), e.speed, dt);
      if (e.t > 8) {
        G.castFx('f1_puff', e.x, e.y);
        G.killEnemy(e, 0, true);
        return;
      }
      for (const p of G.alive()) {
        if (G.dist(p.x, p.y - 4, e.x, e.y) < 17 && !(p.dashT > 0) && !HOLDS[p.id]) {
          G.cast('f1_hold', p.id, { e: e.id, b: b.id, k: 'bubble', dur: 4.5, dmg: 1, src: 'Bulgor' });
          G.castSfx('splash', e.x, e.y);
          return;
        }
      }
    },
    onDeath(e) {
      for (const q in HOLDS) {
        if (HOLDS[q].e === e.id) G.cast('f1_free', HOLDS[q].pid, 'cut');
      }
      G.castFx('f1_ring', e.x, e.y, { r: 30, c: '#a8f0e0' });
      G.castSfx('splash', e.x, e.y);
    },
  });
  /** one hop of at most d px towards x,y */
  function* hop(e, x, y, d = 62) {
    const a = G.ang(e.x, e.y, x, y);
    const D = min(d, G.dist(e.x, e.y, x, y));
    const p = keep(e, e.x + cos(a) * D, e.y + sin(a) * D, 30);
    if (abs(cos(a)) > 0.2) e.face = cos(a) > 0 ? 1 : -1;
    G.setAnim(e, 3);
    yield 0.15;
    G.setAnim(e, 10);
    G.castSfx('push', e.x, e.y);
    yield* runTo(e, p.x, p.y, HOP);
    G.setAnim(e, 5);
    G.castFx('f1_step', e.x, e.y + 14, { c: '#7ad8cc' });
    yield 0.13;
  }
  function* leap(e, x, y, o = {}) {
    const p = keep(e, x, y, 36);
    e.face = p.x > e.x ? 1 : -1;
    G.setAnim(e, 3);
    st(e, {
      shape: 'circle',
      x: p.x,
      y: p.y + 8,
      r: o.r || 36,
      delay: 0.32 + LEAP,
      style: 'blast',
      color: '#7ad8cc',
      kb: 150,
      quiet: 1,
    });
    yield 0.32;
    G.setAnim(e, 4);
    e.flags |= HID;
    G.castSfx('dash', e.x, e.y);
    yield* runTo(e, p.x, p.y, LEAP);
    e.flags &= ~HID;
    G.setAnim(e, 5);
    quake(e, { c: ['#7ad8cc', '#e0fff6'], n: 6 });
  }
  const TO = {
    // hops about you in a restless ring
    *prowl(e, s) {
      let t = 0;
      const d = G.R.pick([-1, 1]);
      while (t < s) {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + d * 0.75;
        yield* hop(e, p.x + cos(a) * 92, p.y + sin(a) * 76);
        t += 0.65;
      }
    },
    // 1. Off the top of the screen. Watch the shadow, not the ceiling.
    *sky(e, ph) {
      for (let i = 0; i < 1 + ph; i++) {
        const T1 = [1.75, 1.35, 1.05][i];
        G.setAnim(e, 3);
        yield i ? 0.4 : 0.65;
        G.setAnim(e, 11);
        e.flags |= HID;
        G.castFx('f1_quake', e.x, e.y + 14, { n: 4, c: ['#7ad8cc', '#e0fff6'] });
        G.castSfx('dash', e.x, e.y);
        yield 0.36;
        G.setAnim(e, 12);
        yield* hold(T1, (dt, t) => {
          const p = tgt(e);
          const a = G.ang(e.x, e.y, p.x, p.y);
          const D = G.dist(e.x, e.y, p.x, p.y);
          const s = min(D / dt, 118 + D * 0.4) * dt;
          e.x += cos(a) * s;
          e.y += sin(a) * s;
          const q = keep(e, e.x, e.y, 30);
          e.x = q.x;
          e.y = q.y;
        });
        st(e, {
          shape: 'circle',
          x: e.x,
          y: e.y + 8,
          r: 40,
          delay: 0.6,
          dmg: 2,
          style: 'blast',
          color: '#7ad8cc',
          kb: 170,
        });
        yield 0.46;
        G.setAnim(e, 13);
        yield 0.14;
        e.flags &= ~HID;
        G.setAnim(e, 5);
        quake(e, { n: 11, c: ['#7ad8cc', '#fff'] });
        wave(e, { r0: 40, v: 140 + ph * 8, gw: 0.4 });
        if (ph === 2 && i === ph) {
          pt(e, 'ring', { k: 'sewers_drop', n: 14, a: G.R.range(0, 1), s: 58, sfx: 'splash' });
        }
        yield i === ph ? 1.3 : 0.45;
      }
    },
    // 2. The tongue. It grabs, it reels, he chews. Dash out of it or shoot it.
    *lash(e, ph) {
      for (let i = 0; i < 1 + (ph > 0); i++) {
        const k = e.data;
        const u = tgt(e);
        if (G.dist(u.x, u.y, e.x, e.y) > 110 || i) {
          yield* hop(e, u.x, u.y, 58);
        } else {
          const b = G.ang(e.x, e.y, u.x, u.y) + 1.4;
          yield* hop(e, e.x + cos(b) * 60, e.y + sin(b) * 50);
        }
        lookAt(e);
        G.setAnim(e, 1);
        const D = i ? 0.5 : 0.62;
        const a = G.r2(G.ai.aim(e, 0.3));
        lane(e, a, TL + 6, 20, D, { y: e.y - 6, sfx: 'slash' });
        yield D;
        G.setAnim(e, 2);
        const id = act(e, 'lash', {
          x: e.x,
          y: e.y - 6,
          a,
          len: TL,
          out: 0.13,
          stay: 0.5,
          back: 0.2,
          w: 9,
          head: 13,
          once: 1,
          grab: 1,
          skin: 'tongue',
          dur: 0.84,
        });
        const pid = yield* catchBy(id, 0.3);
        if (pid != null) {
          unact(id);
          G.setAnim(e, 14);
          const w = grab(e, pid, { k: 'tongue', dur: 1.45, dmg: 2 }, 26);
          let r;
          while (!(r = w.next()).done) {
            const p = G.player(pid);
            if (p) shotAt(e, e.x, e.y - 6, p.x, p.y - 4);
            yield 0;
          }
          if (r.value === 'end') {
            G.setAnim(e, 15);
            G.castSfx('stomp', e.x, e.y);
            yield 0.9;
            continue;
          }
          G.castSfx('hurt', e.x, e.y);
          G.setAnim(e, 16);
          yield 1.9;
          return;
        }
        yield 0.55;
        G.setAnim(e, 16);
        yield i || !ph ? 1.1 : 0.4;
      }
    },
    // 3. The big gulp: he waddles after you, mouth first. A bubble in the throat stops him cold.
    *gulp(e, ph) {
      G.setAnim(e, 3);
      yield 0.35;
      G.setAnim(e, 7);
      G.castSfx('wind', e.x, e.y);
      for (const s of [-1, 1]) {
        if (kidsOf(e).length < 7) {
          const p = keep(e, e.x + s * 140, e.y + 60, 16);
          const b = G.spawnEnemy('sewers_bubble', p.x, p.y, { room: e.room, owner: e.id, data: { life: 6 } });
          if (b) b.spawnT = 0.3;
        }
      }
      yield 0.5;
      let got = null;
      yield* hold(3.1 + ph * 0.3, dt => {
        const p = tgt(e);
        const a = G.ang(e.x, e.y, p.x, p.y);
        e.x += cos(a) * (16 + ph * 5) * dt;
        e.y += sin(a) * (16 + ph * 5) * dt;
        e.face = p.x > e.x ? 1 : -1;
        const q = keep(e, e.x, e.y, 30);
        e.x = q.x;
        e.y = q.y;
        for (const u of G.alive()) {
          if (G.dist(u.x, u.y, e.x, e.y + 4) < 27 && !(u.dashT > 0) && !HOLDS[u.id]) {
            got = u.id;
            return true;
          }
        }
      });
      if (got != null) {
        G.setAnim(e, 14);
        const r = yield* grab(e, got, { k: 'mouth', dur: 0.75, dmg: 2 }, 22);
        G.setAnim(e, r === 'end' ? 15 : 16);
        yield 1.1;
      } else {
        G.setAnim(e, 16);
        yield 1.2;
      }
      if (ph) yield* TO.burp(e, ph);
    },
    // 4. Excuse him.
    *burp(e, ph) {
      G.setAnim(e, 6);
      yield 0.7;
      G.setAnim(e, 9);
      G.castSfx('eshootBig', e.x, e.y);
      for (let i = 0; i < 1 + (ph > 1) + (G.players.length > 2); i++) {
        if (!G.enemyList.some(q => q.type === 'sewers_burp' && q.parent === e.id && i)) {
          const a = G.ai.aim(e) + i * 0.9;
          const b = G.spawnEnemy('sewers_burp', e.x + cos(a) * 26, e.y - 4 + sin(a) * 20, {
            room: e.room,
            owner: e.id,
          });
          if (b) b.spawnT = 0;
        }
      }
      yield 0.4;
      yield* TO.prowl(e, 0.8);
    },
    // 5. Pad to pad to pad to you
    *pads(e, ph) {
      const L = objsOf(e);
      if (!L.length) return;
      let last = null;
      for (let i = 0; i < 2 + ph; i++) {
        const p = tgt(e);
        const o =
          L.filter(q => q !== last && G.dist(q.x, q.y, e.x, e.y) > 40).sort(
            (a, b) => G.dist(a.x, a.y, p.x, p.y) - G.dist(b.x, b.y, p.x, p.y),
          )[G.R.i(0, 1)] || L[0];
        last = o;
        yield* leap(e, o.x, o.y - 6, { r: 32 });
        G.setObj(o, { b: (o.s.b || 0) + 1 });
        wave(e, { r0: 28, v: 120, dur: 0.75, gw: 0.42 });
        yield 0.22;
      }
      const p = tgt(e);
      yield* leap(e, p.x, p.y);
      wave(e, { r0: 36, v: 140, dur: 1.2 });
      yield 1.4;
    },
    // 6. No crown, no manners: the tongue goes all the way round
    *whirl(e, ph) {
      yield* hop(e, rm(e).cx, rm(e).cy, 90);
      G.setAnim(e, 1);
      const a = G.ai.aim(e) + PI;
      const d = G.R.chance(0.5) ? 1 : -1;
      const L = 118;
      st(e, { shape: 'circle', x: e.x, y: e.y - 6, r: L + 8, delay: 0.9, active: 0.01, dmg: 0, style: 'slash' });
      yield 0.9;
      G.setAnim(e, 2);
      G.castSfx('heavySlash', e.x, e.y);
      act(e, 'lash', {
        x: e.x,
        y: e.y - 6,
        a,
        len: L,
        out: 0.16,
        stay: 2.7,
        back: 0.2,
        sw: d * TAU * 1.15,
        st: 2.4,
        w: 8,
        head: 12,
        skin: 'tongue',
        dur: 3.05,
      });
      yield 3.05;
      G.setAnim(e, 16);
      yield 1.7;
    },
  };
  bossDef('sewers_toadking', {
    name: 'Bulgor',
    title: 'The Bloated King',
    hp: 1300,
    speed: 30,
    r: 24,
    sh: 15,
    color: '#8cd844',
    drawHidden: true,
    phases: [0.66, 0.33],
    rest: [1.3, 0.7, 0.65],
    draw: drawToad,
    prowl: (e, s) => TO.prowl(e, s),
    tick(e, dt) {
      if (e.anim === 7 && e.at > 0.5) {
        for (const b of kidsOf(e)) {
          if (b.type === 'sewers_bubble' || b.type === 'sewers_burp') {
            const a = G.ang(b.x, b.y, e.x, e.y);
            b.x += cos(a) * 58 * dt;
            b.y += sin(a) * 58 * dt;
            if (G.dist(b.x, b.y, e.x, e.y) < 26) {
              G.killEnemy(b, 0, true);
              stagger(e, 3.4, '#a8f0e0');
              return;
            }
          }
        }
      }
    },
    attacks: [
      [TO.sky, TO.lash, TO.burp, TO.gulp],
      [TO.pads, TO.sky, TO.lash, TO.gulp],
      [TO.sky, TO.whirl, TO.lash, TO.pads, TO.gulp],
    ],
    setup(e) {
      e.anim = 8;
    },
    *intro(e) {
      yield 1.1;
      G.setAnim(e, 0);
      G.castSfx('click', e.x, e.y);
      yield 0.5;
      G.setAnim(e, 6);
      yield 0.9;
      G.setAnim(e, 9);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f1_ring', e.x, e.y, { r: 130, l: 0.6, c: '#c4f05c', w: 3 });
      yield 0.9;
    },
    *trans(e, ph) {
      const q = rm(e);
      G.setAnim(e, 9);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.9;
      e.aux2 = ph;
      G.setAnim(e, 3);
      yield 0.2;
      G.setAnim(e, 4);
      yield* runTo(e, q.cx, q.cy - 10, LEAP);
      G.setAnim(e, 5);
      quake(e, { n: 12, c: ['#7ad8cc', '#fff'] });
      arena.undo(e);
      dropObs(e, ['#58b050', '#86d060']);
      e.data.obs = [];
      const l = [];
      const P = [
        [0.2, 0.24],
        [0.8, 0.24],
        [0.5, 0.5],
        [0.2, 0.76],
        [0.8, 0.76],
      ];
      for (const [fx, fy] of P) {
        const o = G.addObj('sewers_pad', q.x0 + q.w * fx, q.y0 + q.h * fy, {}, e.room);
        e.data.obs.push(o.id);
      }
      if (ph === 1) {
        for (const [f, d] of [
          [0.18, 0],
          [0.44, 2],
          [0.7, 0],
        ]) {
          for (let j = 0; j < 2; j++) {
            for (let x = 0; x < q.r.w; x++) l.push([q.r.x + x, q.r.y + floor(q.r.h * f) + j, d]);
          }
        }
      } else {
        const m = 2;
        const w = q.r.w - 1 - m;
        const h = q.r.h - 1 - m;
        for (let k = 0; k < 2; k++) {
          for (let x = m + k; x < w - k; x++) {
            l.push([q.r.x + x, q.r.y + m + k, 0]);
            l.push([q.r.x + x + 1, q.r.y + h - k, 2]);
          }
          for (let y = m + k; y < h - k; y++) {
            l.push([q.r.x + w - k, q.r.y + y, 1]);
            l.push([q.r.x + m + k, q.r.y + y + 1, 3]);
          }
        }
      }
      arena.set(e, l, T.SPEC);
      yield 0.8;
    },
    fin(e) {
      dropObs(e, ['#58b050', '#86d060']);
    },
  });

  // ============================================================ BOSS: THE OAKENHART
  // anim: 0 stand, 1 head down pawing, 2 tossing the antlers, 3 gallop, 4 landed, 5 asleep, 6 season turning, 9 antlers stuck, 10 trot, 11 rearing, 12 leap, 13 antler sweep (aux = side), 20 staggered. aux2 = season 0 summer 1 autumn 2 winter
  const drawStag = (c, e, o) => {
    const s = e.aux2 | 0;
    const a = e.anim;
    const F = e.face || 1;
    let x = e.x;
    let y = e.y;
    let rot = 0;
    let f = floor(e.t * 1.6) % 2;
    if (e.flags & HID) return;
    if (a === 1) {
      f = 5;
      x -= F * min(1, e.at * 3) * 5 - sin(e.t * 44) * 0.8;
    } else if (a === 2 || a === 6) {
      f = floor(e.at * 9) % 2 ? 2 : 6;
    } else if (a === 3) {
      f = 3 + (floor(e.at * 9) % 2);
      y -= abs(sin(e.at * 14)) * 5;
    } else if (a === 4) {
      f = 6;
    } else if (a === 9) {
      f = 5;
      x += sin(e.t * 34) * 1.6;
      y += 2;
    } else if (a === 10) {
      f = floor(e.t * 5.5) % 2 ? 4 : 0;
      y -= abs(sin(e.t * 9)) * 3;
    } else if (a === 11) {
      f = 2;
    } else if (a === 12) {
      f = 3;
      y -= sin(min(1, e.at / 0.33) * PI) * 30;
    } else if (a === 13) {
      f = e.at < 0.12 ? 3 : 5;
      rot = F * 0.1;
    } else if (a === 5) {
      f = 7;
    } else if (a === 20) {
      f = 7;
      dizzy(c, e, y - 52, 20);
    }
    G.draw(c, 'rootruin_stag' + s, f, x, y, { rot, flash: o.flash, flip: F < 0 });
    if (G.frame % (a === 2 || a === 6 ? 2 : 16) === 0) {
      G.part({
        x: x + F * (14 + Math.random() * 26),
        y: y - 62 + Math.random() * 20,
        vx: Math.random() * 30 - 15,
        vy: 18,
        life: 1.1,
        col: SEASON[s][1 + ((Math.random() * 3) | 0)],
        size: 2,
      });
    }
  };
  // the herd: things that ran with him once. They cross a marked lane and are gone
  AK.herd = {
    hit(a, p) {
      const d = (a.t - a.tw) * a.v;
      if (d < -10 || d > a.len + 20) return;
      const X = a.x + cos(a.a) * d;
      const Y = a.y + sin(a.a) * d;
      if (abs(p.x - X) < 26 && abs(p.y - Y) < 14) return { ang: a.a, kb: 170 };
    },
    over(c, a) {
      const d = (a.t - a.tw) * a.v;
      if (a.t < a.tw - 0.25 || d > a.len + 30) return;
      const k = min(1, (a.t - a.tw + 0.25) * 4, (a.len + 30 - d) / 40);
      const X = a.x + cos(a.a) * d;
      const Y = a.y + sin(a.a) * d;
      for (let i = 3; i >= 0; i--) {
        G.draw(
          c,
          'rootruin_stag' + a.s,
          3 + (floor(a.t * 9 + a.i) % 2),
          X - cos(a.a) * i * 13,
          Y - sin(a.a) * i * 13 - abs(sin(a.t * 14 + a.i)) * 5,
          { flip: a.f < 0, alpha: max(0.02, k * [0.62, 0.26, 0.14, 0.07][i]) },
        );
      }
      if (G.frame % 3 === 0) {
        G.part({ x: X, y: Y + 12, vy: -14, life: 0.5, col: SEASON[a.s][2], size: 2 });
      }
    },
  };
  const SK = ['rootruin_petal', 'rootruin_leaf', 'rootruin_icicle'];
  G.paint(
    'rootruin_rootwall',
    22,
    26,
    3,
    (px, f) => {
      for (let i = 0; i < 4; i++) {
        const x = 3 + i * 5;
        const h = 16 + ((i * 7 + f * 5) % 9);
        for (let j = 0; j < h; j++) {
          const o = sin(j * 0.42 + i * 1.8 + f) * 2.4;
          const w = 5 - (j / h) * 3.4;
          px(x + o - w / 2, 25 - j, w, 1, '#4c3420');
          px(x + o - w / 2, 25 - j, max(1, w * 0.45), 1, '#96693c');
        }
        px(x + sin(h * 0.42 + i * 1.8 + f) * 2.4 - 0.5, 25 - h, 1, 1, '#ffe89a');
        if (i % 2) {
          px(x + 1, 12 + f, 3, 2, '#7ba63a');
          px(x + 1, 12 + f, 2, 1, '#b8d860');
        }
      }
    },
    { ox: 11, oy: 22 },
  );
  // root walls are real WALL tiles; this remembers which so every machine can draw roots over them
  let ROOTS = new Set();
  G.on('floor', () => {
    ROOTS = new Set();
  });
  {
    const base = G.rpc.f1_tiles;
    G.rpc.f1_tiles = (l, t, m) => {
      for (const [x, y] of l) {
        const k = x + ',' + y;
        if (t === T.WALL) {
          ROOTS.add(k);
          G.fx('dust', x * 16 + 8, y * 16 + 12);
        } else if (ROOTS.delete(k)) {
          G.fx('f1_bits', x * 16 + 8, y * 16 + 6, { c: ['#96693c', '#4c3420', '#7ba63a'] });
        }
      }
      base(l, t, m);
    };
    const o = M.rootruin.drawOver;
    const u = M.rootruin.update;
    M.rootruin.drawOver = (c, x, y) => {
      for (const k of ROOTS) {
        const [a, b] = k.split(',').map(Number);
        G.draw(c, 'rootruin_rootwall', hsh(a, b) % 3, a * 16 + 8, b * 16 + 12);
      }
      o(c, x, y);
    };
    M.rootruin.update = dt => {
      u(dt);
      if (G.enemyList.some(e => e.type === 'rootruin_oakenhart' && e.aux2 === 2)) {
        for (const p of G.locals()) p.slip = max(p.slip || 0, 0.9);
      }
    };
  }
  const box2 = e => {
    const q = rm(e);
    return [q.x0 + 26, q.y0 + 30, q.x1 - 26, q.y1 - 30];
  };
  const ST = {
    // canters round you, hooves drumming
    *canter(e, s, sp = 92, r = 112) {
      const d = (e.data.dir2 = -(e.data.dir2 || G.R.pick([-1, 1])));
      G.setAnim(e, 10);
      let c = 0;
      yield* hold(s, dt => {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + d * 0.55;
        const q = keep(e, p.x + cos(a) * r, p.y + sin(a) * r * 0.85, 34);
        const D = G.dist(e.x, e.y, q.x, q.y);
        if (D > 2) {
          const v = min(sp * dt, D);
          e.x += ((q.x - e.x) / D) * v;
          e.y += ((q.y - e.y) / D) * v;
          if (abs(q.x - e.x) > 8) e.face = q.x > e.x ? 1 : -1;
        }
        c += dt;
        if (c > 0.34) {
          c = 0;
          G.castFx('f1_step', e.x, e.y + 16);
          G.castSfx('push', e.x, e.y);
        }
      });
    },
    // 1. The charge. Stand near a wall, step aside, and he will be a while.
    *charge(e, ph, n = 2 + (ph > 0), quick) {
      const k = e.data;
      for (let i = 0; i < n; i++) {
        const a = G.r2(G.ai.aim(e, 0.2));
        const D = i || quick ? 0.6 : 0.85;
        const L = 250;
        const B = box2(e);
        e.face = cos(a) > 0 ? 1 : -1;
        k.tx = null;
        G.setAnim(e, 1);
        let R = L;
        const cx = cos(a);
        const sy = sin(a);
        if (cx) R = min(R, ((cx > 0 ? B[2] : B[0]) - e.x) / cx);
        if (sy) R = min(R, ((sy > 0 ? B[3] : B[1]) - e.y) / sy);
        R = max(10, R);
        const wall = (R < L - 4 && i === n - 1) || R < 60;
        lane(e, a, R + 26, 40, D, { y: e.y + 6 });
        G.castFx('f1_step', e.x - 14 * e.face, e.y + 16);
        G.castSfx('push', e.x, e.y);
        yield D;
        G.setAnim(e, 3);
        G.castSfx('dash', e.x, e.y);
        const T1 = R / 360;
        act(e, 'body', { r: 27, dur: T1 + 0.05, oy: 8 });
        let f = 0;
        yield* runTo(e, e.x + cx * R, e.y + sy * R, T1, dt => {
          f += dt;
          if (f > 0.06) {
            f = 0;
            G.castFx('f1_step', e.x, e.y + 16, { c: SEASON[ph][2] });
          }
          ST.crash(e);
        });
        if (wall) {
          G.setAnim(e, 9);
          quake(e, { n: 12, c: SEASON[ph].slice(1, 3) });
          const x = e.x + cx * 24;
          const y = e.y + sy * 24;
          pt(e, 'fan', { k: SK[ph], x, y, n: 9, arc: 2.6, a: a + PI, s: 58, sfx: 'eshootBig' });
          G.castFx('rubble', x, y);
          yield 2.1;
          return;
        }
        G.setAnim(e, 4);
        G.castFx('f1_quake', e.x, e.y + 14, { n: 3 });
        yield 0.3;
      }
    },
    crash(e) {
      const l = [];
      const X = floor(e.x / 16);
      const Y = floor((e.y + 6) / 16);
      for (let i = -2; i < 3; i++) {
        for (let j = -2; j < 3; j++) {
          if (G.tile(X + i, Y + j) === T.WALL && G.dist((X + i + 0.5) * 16, (Y + j + 0.5) * 16, e.x, e.y + 6) < 34) {
            l.push([X + i, Y + j]);
          }
        }
      }
      if (l.length && arena.drop(e, l)) G.castSfx('crumble', e.x, e.y);
    },
    // 2. Roots heave up into walls. They are only in your way.
    *maze(e, ph) {
      const q = rm(e);
      const r = q.r;
      const L = [];
      const rows = [4, 9, 14].filter(j => j < r.h - 3);
      G.setAnim(e, 1);
      yield 0.5;
      G.setAnim(e, 4);
      quake(e, { n: 8 });
      for (const j of rows) {
        const g1 = G.R.i(3, floor(r.w / 2) - 4);
        const g2 = G.R.i(floor(r.w / 2) + 1, r.w - 7);
        let s0 = null;
        for (let x = 2; x < r.w - 1; x++) {
          const open = x >= r.w - 2 || (x >= g1 && x < g1 + 3) || (x >= g2 && x < g2 + 3);
          if (!open) {
            L.push([r.x + x, r.y + j]);
            if (s0 == null) s0 = x;
          } else if (s0 != null) {
            st(e, {
              shape: 'rect',
              x: (r.x + (s0 + x) / 2) * 16,
              y: (r.y + j + 0.5) * 16,
              len: (x - s0) * 16,
              w: 18,
              ang: 0,
              delay: 1.1,
              style: 'blast',
              color: '#b0703a',
              quiet: 1,
              sfx: 'crumble',
            });
            s0 = null;
          }
        }
      }
      yield 1.1;
      const clear = L.filter(
        ([x, y]) =>
          G.dist(x * 16 + 8, y * 16 + 8, e.x, e.y + 6) > 30 &&
          !G.alive().some(p => abs(p.x - x * 16 - 8) < 13 && abs(p.y - y * 16 - 8) < 13),
      );
      e.data.maze = clear;
      arena.set(e, clear, T.WALL);
      G.castFx('f1_quake', e.x, e.y, { n: 8 });
      yield 0.3;
      yield* ST.canter(e, 1);
      yield* ST.charge(e, ph, 3 + ph, 1);
      arena.drop(e, clear);
      yield 0.3;
    },
    // 3. In close: two sweeps of the antlers, a step behind each, then he puts his whole neck into the third
    *rake(e, ph) {
      const near = () => {
        const t = tgt(e);
        return G.dist(e.x, e.y, t.x, t.y) < 58;
      };
      G.setAnim(e, 3);
      G.castSfx('dash', e.x, e.y);
      yield* hold(1, dt => {
        if (near()) return true;
        const a = G.ai.aim(e);
        lookAt(e);
        e.x += cos(a) * 190 * dt;
        e.y += sin(a) * 190 * dt;
        const p = keep(e, e.x, e.y, 26);
        e.x = p.x;
        e.y = p.y;
      });
      for (let i = 0; i < 3; i++) {
        const big = i === 2;
        const a = G.r2(G.ai.aim(e));
        const D = i ? 0.5 : 0.6;
        lookAt(e);
        G.setAnim(e, 1);
        st(e, {
          shape: 'cone',
          x: e.x,
          y: e.y + 4,
          ang: a,
          len: big ? 96 : 72,
          arc: big ? 1.5 : 2.4,
          delay: D + (big ? 0.15 : 0),
          active: 0.12,
          style: 'slash',
          color: SEASON[ph][3],
          sfx: 'heavySlash',
          kb: big ? 220 : 120,
        });
        yield D + (big ? 0.15 : 0);
        G.setAnim(e, 13);
        if (big) {
          pt(e, 'fan', {
            k: SK[ph],
            n: 7 + ph * 2,
            arc: 1.7,
            a,
            s: 84,
            x: e.x + cos(a) * 30,
            y: e.y + sin(a) * 30,
            sfx: 'eshootBig',
          });
          G.castFx('f1_quake', e.x + cos(a) * 34, e.y + sin(a) * 34, { n: 4 });
        }
        const p = keep(e, e.x + cos(a) * 26, e.y + sin(a) * 26, 30);
        yield* runTo(e, p.x, p.y, 0.16);
        yield big ? 1 : 0.1;
      }
    },
    // 4. He drives his antlers into the floor and the roots come up in rows, reaching for you
    *roots(e, ph) {
      for (let k = 0; k < 2 + ph; k++) {
        lookAt(e);
        G.setAnim(e, k ? 1 : 11);
        yield k ? 0.35 : 0.55;
        G.setAnim(e, 4);
        quake(e, { n: 6 });
        const a = G.ai.aim(e, 0.25);
        const n = k % 2 ? 4 : 3;
        for (let j = 0; j < n; j++) {
          const q = a + (j - (n - 1) / 2) * 0.42;
          for (let i = 0; i < 9; i++) {
            const x = e.x + cos(q) * (34 + i * 25);
            const y = e.y + 8 + sin(q) * (34 + i * 25);
            const p = keep(e, x, y, 8);
            if (abs(p.x - x) + abs(p.y - y) > 2) break;
            st(e, {
              shape: 'circle',
              x,
              y,
              r: 12,
              delay: 0.6 + i * 0.06,
              active: 0.3,
              style: 'blast',
              color: '#8a6440',
              kb: 60,
              quiet: 1,
              sfx: i % 3 ? undefined : 'crumble',
            });
          }
        }
        yield 0.62;
      }
      yield 0.5;
    },
    // 5. He goes among the trees. The herd comes through in lanes, and he is the last of it
    *herd(e, ph) {
      const q = rm(e);
      G.setAnim(e, 11);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.7;
      G.setAnim(e, 12);
      G.castFx('f1_puff', e.x, e.y - 20, { c: SEASON[ph], n: 26, s: 120 });
      yield 0.3;
      e.flags |= HID;
      const n = 3 + ph;
      for (let k = 0; k < n; k++) {
        const d = k % 2 ? -1 : 1;
        const t = tgt(e);
        const L = ph > 1 ? 3 : 2;
        const y0 = G.clamp(t.y, q.y0 + 26, q.y1 - 26);
        const ys = [y0];
        while (ys.length < L) {
          const y = q.y0 + 24 + G.R.f() * (q.h - 48);
          if (ys.every(v => abs(v - y) > 38) || G.R.chance(0.02)) ys.push(y);
        }
        for (const [i, y] of ys.entries()) {
          const x = d > 0 ? q.x0 + 8 : q.x1 - 8;
          const tw = 0.8 + i * 0.16;
          st(e, {
            shape: 'line',
            x,
            y: y + 4,
            ang: d > 0 ? 0 : PI,
            len: q.w - 16,
            w: 26,
            delay: tw,
            active: 0.01,
            dmg: 0,
            style: 'slash',
            color: SEASON[ph][3],
            quiet: 1,
          });
          act(e, 'herd', {
            x,
            y,
            a: d > 0 ? 0 : PI,
            f: d,
            i,
            s: ph,
            v: 400,
            len: q.w - 16,
            tw,
            dur: tw + (q.w + 40) / 400,
          });
        }
        G.castSfx('push', q.cx, y0);
        yield 0.82;
        G.castSfx('dash', q.cx, y0);
        yield 0.34;
      }
      const t = tgt(e);
      const d = n % 2 ? -1 : 1;
      const y = G.clamp(t.y, q.y0 + 34, q.y1 - 34);
      e.x = d > 0 ? q.x0 + 30 : q.x1 - 30;
      e.y = y;
      e.face = d;
      e.flags &= ~HID;
      G.castFx('f1_puff', e.x, e.y - 20, { c: SEASON[ph], n: 20, s: 100 });
      yield* ST.charge(e, ph, 1 + (ph > 0), 1);
    },
    // 6. Rears, bounds, stamps. The season answers.
    *stomp(e, ph, n = 2 + (ph > 0)) {
      for (let i = 0; i < n; i++) {
        const t = tgt(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        const D = min(130, G.dist(e.x, e.y, t.x, t.y));
        const p = keep(e, e.x + cos(a) * D, e.y + sin(a) * D, 32);
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 11);
        st(e, {
          shape: 'circle',
          x: p.x,
          y: p.y + 10,
          r: 40,
          delay: 0.85,
          style: 'blast',
          color: SEASON[ph][2],
          kb: 150,
          quiet: 1,
        });
        yield 0.5;
        G.setAnim(e, 12);
        yield* runTo(e, p.x, p.y, 0.33);
        G.setAnim(e, 4);
        quake(e, { n: 9, c: SEASON[ph].slice(1, 3) });
        wave(e, { r0: 38, v: 130, dur: 1.1, skin: ph === 2 ? 3 : 2 });
        if (ph === 0) {
          for (let j = 0; j < 5; j++) {
            const s = G.freeSpot(rm(e).r, 0, 8);
            st(e, { shape: 'circle', x: s.x, y: s.y, r: 15, delay: 0.9, style: 'blast', color: '#ffc0dc', quiet: 1 });
          }
        }
        if (ph === 1) pt(e, 'ring', { k: SK[1], n: 12, a: G.R.range(0, 1), s: 50, w: 0.3, sfx: 'eshoot2' });
        if (ph === 2) {
          for (let j = 0; j < 6; j++) {
            st(e, {
              shape: 'line',
              x: e.x,
              y: e.y + 6,
              ang: a + PI / 6 + (j * PI) / 3,
              len: 240,
              w: 13,
              delay: 0.8,
              active: 0.2,
              style: 'beam',
              color: '#8ae6ff',
              sfx: j ? undefined : 'ice',
            });
          }
        }
        yield 0.75;
      }
      yield 0.9;
    },
    // 7. He tosses his head and the season comes down, while he keeps moving
    *petals(e) {
      const q = rm(e);
      const n = floor(q.w / 46);
      G.setAnim(e, 2);
      yield 0.6;
      for (let i = 0; i < 8; i++) {
        pt(e, 'wall', {
          k: SK[0],
          x: q.cx + (i % 2 ? 23 : 0),
          y: q.y0 + 6,
          a: PI / 2,
          n: n - (i % 2),
          sp: 46,
          s: 54,
          sine: [13, 2],
          life: 9,
          sfx: i % 2 ? undefined : 'eshoot',
        });
        if (i === 3) {
          yield* ST.canter(e, 0.62);
        } else {
          yield* ST.canter(e, 0.62);
        }
      }
      yield* ST.charge(e, 0, 1, 1);
    },
    *whiteout(e) {
      const q = rm(e);
      const n = floor(q.w / 21);
      let c = G.R.i(4, n - 9);
      let v = G.R.chance(0.5) ? 1 : -1;
      G.setAnim(e, 2);
      G.castSfx('wind', e.x, e.y);
      yield 0.8;
      G.setAnim(e, 10);
      for (let i = 0; i < 15; i++) {
        pt(e, 'wall', {
          k: 'rootruin_flake',
          x: q.cx,
          y: q.y0 + 6,
          a: PI / 2,
          n,
          sp: 21,
          gapI: [n - 1 - c - 4, n - 1 - c],
          s: 62,
          life: 9,
        });
        if (i % 2) {
          if (G.R.chance(0.2)) v = -v;
          if (c + v < 1 || c + v > n - 6) v = -v;
          c += v;
        }
        goTo(e, q.x0 + (c + 2.5) * 21 + 11 > q.cx ? q.x0 + 70 : q.x1 - 70, q.y0 + 60, 90);
        yield 0.4;
      }
      e.data.tx = null;
      yield* ST.charge(e, 2, 2, 1);
    },
  };
  bossDef('rootruin_oakenhart', {
    name: 'The Oakenhart',
    title: 'Who Wears the Forest',
    hp: 1300,
    speed: 40,
    r: 21,
    sh: 17,
    color: '#f0b654',
    phases: [0.66, 0.33],
    rest: [1.1, 0.85, 0.65],
    draw: drawStag,
    reset(e) {
      e.flags &= ~HID;
      if (e.data.maze) arena.drop(e, e.data.maze);
      e.data.maze = null;
    },
    prowl: (e, s) => ST.canter(e, s),
    tick(e) {
      if (e.anim !== 3 || e.at < 0.05) return;
      for (const ox of [-8, 8]) {
        if (G.tileAt(e.x + ox, e.y + 14) === T.HAZ) {
          const x = floor((e.x + ox) / 16);
          const y = floor((e.y + 14) / 16);
          for (let i = -1; i < 2; i++) {
            for (let j = -1; j < 2; j++) {
              if (G.tile(x + i, y + j) === T.HAZ) G.cast('f1_snare', x + i, y + j);
            }
          }
          stagger(e, 3.4, SEASON[e.aux2][2]);
          return;
        }
      }
    },
    attacks: [
      [ST.charge, ST.rake, ST.roots, ST.petals, ST.stomp],
      [ST.herd, ST.charge, ST.rake, ST.maze, ST.roots, ST.stomp],
      [ST.herd, ST.rake, ST.whiteout, ST.charge, ST.roots, ST.stomp],
    ],
    setup(e) {
      e.anim = 5;
    },
    *intro(e) {
      yield 1.3;
      G.castFx('rubble', e.x, e.y + 14);
      G.castSfx('crumble', e.x, e.y);
      G.setAnim(e, 2);
      yield 0.7;
      G.setAnim(e, 11);
      G.castSfx('bossRoar', e.x, e.y);
      yield 1;
      G.setAnim(e, 4);
      quake(e);
      G.castFx('f1_ring', e.x, e.y, { r: 140, l: 0.7, c: '#ffc0dc', w: 3 });
      yield 0.4;
      arena.set(
        e,
        patch(
          rm(e),
          [
            [0.16, 0.24],
            [0.84, 0.24],
            [0.16, 0.78],
            [0.84, 0.78],
          ],
          3,
          2,
        ),
        T.SPEC,
      );
    },
    *trans(e, ph) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 14, 110);
      G.setAnim(e, 10);
      yield 1;
      e.data.tx = null;
      G.setAnim(e, 6);
      G.castSfx('wind', e.x, e.y);
      yield 0.9;
      e.aux2 = ph;
      arena.undo(e);
      G.setAnim(e, 4);
      G.castFx('f1_ring', e.x, e.y, { r: 220, l: 0.8, c: SEASON[ph][2], w: 3 });
      G.castFx('f1_puff', e.x, e.y - 30, { c: SEASON[ph], n: 40, s: 150 });
      G.castSfx('bossRoar', e.x, e.y);
      arena.set(
        e,
        ph === 1
          ? patch(
              q,
              [
                [0.25, 0.35],
                [0.75, 0.35],
                [0.25, 0.66],
                [0.75, 0.66],
              ],
              3,
              2,
            )
          : patch(
              q,
              [
                [0.5, 0.82],
                [0.12, 0.5],
                [0.88, 0.5],
              ],
              3,
              2,
            ),
        T.HAZ,
      );
      yield 0.7;
    },
  });
  function patch(q, at, w, h) {
    const l = [];
    for (const [i, j] of at) {
      for (let a = 0; a < w; a++) {
        for (let b = 0; b < h; b++) {
          l.push([q.r.x + floor(q.r.w * i) - (w >> 1) + a, q.r.y + floor(q.r.h * j) - (h >> 1) + b]);
        }
      }
    }
    return l;
  }

  // ============================================================ SECOND BOSSES — shared bits
  /** jointed arm drawn live. w: thickness, hand colour */
  const FL = ['#fff', '#fff'];
  const ease = k => 1 - (1 - k) * (1 - k);
  const objsOf = e => (e.data.obs || []).map(G.obj).filter(Boolean);
  const dropObs = (e, c) => {
    for (const o of objsOf(e)) {
      G.castFx('f1_bits', o.x, o.y - 8, { c });
      G.delObj(o);
    }
    e.data.obs = [];
  };
  /** explicit bullet shape: pts [[dx,dy,angle],…] around x,y — one message */
  G.rpc.f1_shape = b => {
    const { pts, ...B } = b;
    for (const [dx, dy, a] of pts) {
      const x = b.x + dx;
      const y = b.y + dy;
      if (G.shootable(G.tileAt(x, y))) G.rpc.shot('e', { ...B, x, y, a });
    }
  };
  const shape = (e, pts, b) =>
    special('f1_shape', e, { ...b, pts: pts.map(p => p.map(v => Math.round(v * 100) / 100)) });

  // ============================================================ BOSS: OTTOLINE PLANK
  // anim: 0 measuring someone small who isn't there, 1 hammer up, 2 tape out (aux angle), 3 hammer down, 4 conducting coffins, 5 intro (polishing a lid), 6 stepping in/out, 20 staggered. aux2 = phase
  // COUNTER: she hides in one of six coffins; after the shuffle only hers knocks. Hit it.
  enemyBullet(
    'bonecrypt_nail',
    12,
    5,
    1,
    px => {
      px(0, 0, 2, 5, '#ffcf7a');
      px(2, 1, 8, 3, '#ff9a4a');
      px(2, 2, 9, 1, '#fff6d8');
      px(10, 2, 2, 1, '#fff');
    },
    { r: 2.6, orient: true },
  );
  enemyBullet(
    'bonecrypt_plank',
    9,
    15,
    1,
    px => {
      px(0, 0, 9, 15, '#c8743a');
      px(0, 0, 9, 1, '#ffc88a');
      px(0, 0, 2, 15, '#f0a060');
      px(4, 1, 1, 13, '#8a4422');
      px(4, 6, 2, 3, '#fff0b0');
    },
    { r: 5, orient: true },
  );
  G.paint(
    'bonecrypt_ottocoffin',
    22,
    38,
    2,
    (px, f) => {
      const row = (y, w, c) => px(11 - w, y, w * 2, 1, c);
      for (let y = 0; y < 38; y++) {
        const w = y < 11 ? 6 + y * 0.36 : 10 - (y - 11) * 0.14;
        row(y, w, '#6a3f3a');
        px(11 - w, y, 2, 1, '#a8664e');
        px(11 + w - 2, y, 2, 1, '#42262a');
        if (f && y > 2 && y < 35) {
          row(y, w - 2, '#1c0f1c');
          px(11 - w + 2, y, 1, 1, '#6a3868');
          if (y % 5 === 0) px(11 - w + 3, y, w * 2 - 6, 1, '#301a34');
        }
      }
      px(5, 0, 12, 1, '#c88a68');
      if (!f) {
        px(10, 9, 2, 12, '#d8a24a');
        px(7, 12, 8, 2, '#d8a24a');
        px(10, 9, 1, 12, '#ffe08a');
        px(6, 28, 10, 1, '#4e2c2e');
        for (const [x, y] of [
          [6, 4],
          [15, 4],
          [4, 13],
          [17, 13],
          [6, 33],
          [15, 33],
        ]) {
          px(x, y, 1, 1, '#ffe9b0');
        }
      }
    },
    { oy: 32 },
  );
  G.objTypes.bonecrypt_ottocoffin = {
    r: 9,
    solid: true,
    blockShot: true,
    light: 34,
    init(o) {
      o.kt = -9;
    },
    onState(o, p) {
      if (p.fn != null) o.ft = o.t;
      if (p.kn != null) {
        o.kt = o.t;
        G.burst(o.x, o.y - 4, 9, ['#d8c8b0', '#a89080'], 45, 0.6, { size: 2 });
      }
    },
    draw(c, o) {
      const k = o.t - o.kt;
      const j = k < 0.4 ? sin(k * 70) * 2 * (1 - k / 0.4) : 0;
      const rise = max(0, 1 - o.t * 2);
      G.pen(c).ell(o.dx, o.dy + 6, 12, 4, 'rgba(0,0,0,.4)');
      const fk = o.t - (o.ft == null ? -9 : o.ft);
      const fa =
        fk < 1.5
          ? fk < 0.7
            ? sin(fk * 40) * 0.06 + fk * 0.15
            : fk < 0.82
              ? 0.1 + ((fk - 0.7) / 0.12) * 0.9
              : fk < 1.25
                ? 1
                : 1 - (fk - 1.25) / 0.25
          : 0;
      const fr = G.angDiff(-PI / 2, o.s.fa || 0) * (fk < 0.7 ? fa : fa);
      G.draw(c, 'bonecrypt_ottocoffin', o.s.o ? 1 : 0, o.dx + j, o.dy + rise * 14, {
        rot: j * 0.03 + (fk < 1.5 ? fr : 0),
        alpha: 1 - rise,
      });
      if (k < 0.4) {
        c.fillStyle = '#fff6da';
        for (const s of [-1, 1]) {
          for (let i = 0; i < 2; i++) c.fillRect((o.dx + s * (14 + k * 14)) | 0, (o.dy - 20 + i * 8) | 0, 3, 1);
        }
      }
    },
    onShot(o) {
      const e = o.own;
      const k = e && e.data;
      if (!k || e.dead) return;
      if (k.trap === o.id) {
        k.gd = 1e6;
        return;
      }
      if (!k.hide || G.time < k.arm) {
        if (!(G.time < o.th)) {
          o.th = G.time + 0.3;
          G.castSfx('click', o.x, o.y);
        }
        return;
      }
      if (o.id === k.hide) {
        e.x = o.x;
        e.y = o.y + 16;
        G.setObj(o, { o: 1 });
        stagger(e, 3.4, '#ffd8a0');
      } else if (!o.s.o) {
        G.setObj(o, { o: 1 });
        G.castSfx('door', o.x, o.y);
        if (kidsOf(e).length < 4) {
          G.spawnEnemy('bonecrypt_rattler', o.x, o.y + 16, { room: e.room, owner: e.id });
        }
      }
    },
  };

  const tapeLine = (c, x0, y0, x1, y1) => {
    const p = G.pen(c);
    const L = G.dist(x0, y0, x1, y1);
    p.line(x0, y0, x1, y1, '#0b0910', 5);
    p.line(x0, y0, x1, y1, '#a8894e', 3);
    p.line(x0, y0 - 1, x1, y1 - 1, '#c8ac70', 1);
    for (let d = 4; d < L; d += 7) {
      p(G.lerp(x0, x1, d / L), G.lerp(y0, y1, d / L), 1, d % 21 === 4 ? 3 : 2, '#a8442a');
    }
    p(x1 - 1, y1 - 2, 3, 5, '#c8ccd8');
  };
  const drawOtto = (c, e, o) => {
    const a = e.anim;
    const k = ease(min(1, e.at / 0.14));
    const walk = a === 0 || a === 6;
    const f = o.flash ? { flash: true } : {};
    const arm = (X, Y, side) =>
      G.limb(c, x + (side < 0 ? -7 : 6), y - 17, X, Y, RP.gown, RP.skin, {
        w: 6,
        w1: 4.6,
        hw: 2,
        side,
        bend: 4,
        cuff: RP.cuff,
        flash: o.flash,
      });
    let x = e.x;
    let y = e.y + (walk ? abs(sin(e.t * 4)) * -1.5 : 0);
    let L = [-14, 6];
    let Rr = [14, 6];
    let hd = 0;
    let ham = null;
    let tilt = 0;
    let hy = 0;
    if (a === 0) {
      const q = e.t % 5;
      const w = q < 1.4 ? G.lerp(20, 13, ease(q / 1.4)) : q < 3.6 ? 13 : G.lerp(13, 20, (q - 3.6) / 1.4);
      L = [-w, 2 + (q > 1.4 && q < 3.6 ? 9 : 5)];
      Rr = [w, L[1]];
      hd = q > 1.4 && q < 3.6 ? 1 : 0;
      hy = hd * 2;
      tilt = hd * 0.12;
    }
    if (a === 1) {
      Rr = [G.lerp(14, 11, k), G.lerp(6, -30, k)];
      ham = -1.2;
      hd = 2;
    }
    if (a === 3) {
      Rr = [G.lerp(11, 20, k), G.lerp(-30, 14, k)];
      ham = 0.5;
      hd = 2;
      tilt = 0.1;
      hy = 1;
    }
    if (a === 4) {
      L = [-20, -16 * k];
      Rr = [20, -16 * k];
      hd = 2;
      ham = -0.8;
    }
    if (a === 5) {
      const q = sin(e.t * 3) * 7;
      L = [-4 + q, 16];
      Rr = [8 + q, 16];
      hd = 1;
      tilt = 0.2;
      hy = 3;
    }
    if (a === 20) {
      y += 6;
      L = [-10, 18 + sin(e.t * 2)];
      Rr = [12, 18];
      hd = 1;
      tilt = 0.3 + sin(e.t * 2) * 0.08;
      hy = 5;
    }
    if (a === 7) {
      L = [2, -36 * k];
      Rr = [12, -36 * k];
      hd = 2;
    }
    if (a === 8) {
      L = [cos(e.aux) * 18 - 4, sin(e.aux) * 14 + 2];
      Rr = [cos(e.aux) * 18 + 4, sin(e.aux) * 14 + 4];
      hd = 2;
      tilt = cos(e.aux) * 0.2;
      hy = 2;
    }
    if (a === 2) {
      const q = e.at < 0.1 ? e.at / 0.1 : e.at < 0.45 ? 1 : max(0, 1 - (e.at - 0.45) / 0.15);
      L = [cos(e.aux) * 14, sin(e.aux) * 12 - 4];
      hd = 2;
      if (q > 0) {
        tapeLine(c, x + L[0], y + L[1], x + L[0] + cos(e.aux) * 200 * q, y + L[1] + sin(e.aux) * 200 * q);
      }
    }
    arm(x + L[0], y + L[1], -1);
    G.draw(c, 'bonecrypt_otto', e.t * (walk ? 6 : 2), x, y, { ...f, sy: a === 20 ? 0.9 : 0, sx: a === 20 ? 1 : 0 });
    G.draw(c, 'bonecrypt_otto_head', hd, x + tilt * 8, y - 23 + hy + sin(e.t * 1.7) * 0.6, {
      ...f,
      rot: tilt || 0.0001,
    });
    if (a === 0) tapeLine(c, x + L[0], y + L[1], x + Rr[0], y + Rr[1]);
    arm(x + Rr[0], y + Rr[1], 1);
    if (a === 7) {
      G.draw(c, 'bonecrypt_ottocoffin', 0, x + 7, y - 40 + (1 - k) * 30, {
        rot: -0.25 * e.face + sin(e.t * 30) * 0.03,
        sx: 1.25,
        flash: o.flash,
      });
    }
    if (a === 8) {
      const q = ease(min(1, e.at / 0.1));
      const r = 46 * q + 6;
      G.draw(c, 'bonecrypt_ottocoffin', 0, x + cos(e.aux) * r, y + 6 + sin(e.aux) * r, {
        rot: e.aux + PI / 2,
        sx: 1.4,
        flash: o.flash,
      });
    }
    if (ham != null) {
      const p = G.pen(c);
      const hx = x + Rr[0];
      const hh = y + Rr[1];
      const tx = hx + cos(ham) * 13;
      const ty = hh + sin(ham) * 13;
      p.line(hx, hh, tx, ty, '#0b0910', 5);
      p.line(hx, hh, tx, ty, '#a8664e', 3);
      p(tx - 6, ty - 4, 12, 9, '#0b0910');
      p(tx - 5, ty - 3, 10, 7, '#8a8ea4');
      p(tx - 5, ty - 3, 10, 2, '#e0e4f0');
    }
    if (a === 20) dizzy(c, e, y - 46);
  };
  const ottoSpots = q =>
    [
      [-150, -84],
      [0, -104],
      [150, -84],
      [-150, 74],
      [0, 100],
      [150, 74],
    ].map(([x, y]) => [G.clamp(q.cx + x, q.x0 + 30, q.x1 - 30), G.clamp(q.cy + y, q.y0 + 34, q.y1 - 24)]);
  const FIT = [
    [-15, -46],
    [15, -46],
    [28, -18],
    [15, 48],
    [-15, 48],
    [-28, -18],
  ];
  // a waist-high fence hammered up round somebody. Two hits break a panel
  G.paint(
    'bonecrypt_fence',
    17,
    21,
    2,
    (px, f) => {
      for (let i = 0; i < 3; i++) {
        const h = 15 + ((i * 5 + f * 3) % 4);
        px(i * 6, 20 - h, 5, h, '#7a4c34');
        px(i * 6, 20 - h, 2, h, '#b87c52');
        px(i * 6 + 1, 19 - h, 3, 1, '#d8a070');
        px(i * 6 + 4, 21 - h, 1, h - 1, '#4a2c24');
      }
      px(0, 8, 17, 3, '#94603e');
      px(0, 8, 17, 1, '#d8a070');
      for (const x of [2, 8, 14]) px(x, 9, 1, 1, '#fff0c0');
      if (f) {
        px.line(6, 5, 11, 15, '#2a1816');
        px.line(11, 15, 8, 18, '#2a1816');
      }
    },
    { oy: 16 },
  );
  G.objTypes.bonecrypt_fence = {
    r: 8,
    solid: true,
    blockShot: true,
    init(o) {
      o.hp = 2;
    },
    draw(c, o) {
      const k = min(1, o.t * 8);
      G.draw(c, 'bonecrypt_fence', o.s.b ? 1 : 0, o.dx, o.dy - (1 - k) * 14, { alpha: k });
    },
    onShot(o) {
      if (G.time < (o.cd || 0)) return;
      o.cd = G.time + 0.12;
      if (--o.hp <= 0) {
        G.castFx('f1_bits', o.x, o.y - 4, { c: ['#b87c52', '#7a4c34'] });
        G.castSfx('crumble', o.x, o.y);
        G.delObj(o);
      } else {
        G.setObj(o, { b: 1 });
      }
    },
  };
  const nearCoffin = (e, x, y, not) =>
    objsOf(e)
      .filter(o => o !== not)
      .sort((a, b) => G.dist(a.x, a.y, x, y) - G.dist(b.x, b.y, x, y))[0];

  const OT = {
    // she is always walking to somebody, or stepping out of a box beside them
    *walk(e, s) {
      yield* hold(s, dt => {
        G.setAnim(e, 0);
        const p = tgt(e);
        const a = G.ang(e.x, e.y, p.x, p.y);
        const D = G.dist(e.x, e.y, p.x, p.y);
        if (D > 54) {
          const v = (40 + 46 * max(0, sin(e.t * 5))) * dt;
          e.x += cos(a) * v;
          e.y += sin(a) * v;
        } else {
          e.x += cos(a + 1.6) * 34 * dt;
          e.y += sin(a + 1.6) * 34 * dt;
        }
        const q = keep(e, e.x, e.y, 24);
        e.x = q.x;
        e.y = q.y;
        e.face = p.x > e.x ? 1 : -1;
      });
    },
    // coffin travel: into the nearest, out of the one nearest you (it rattles first)
    *travel(e) {
      const p = tgt(e);
      const A = nearCoffin(e, e.x, e.y);
      if (!A) return yield* OT.walk(e, 1);
      const B = nearCoffin(e, p.x, p.y, A);
      if (!B) return;
      G.setAnim(e, 0);
      yield* runTo(e, A.x, A.y + 14, G.clamp(G.dist(e.x, e.y, A.x, A.y + 14) / 170, 0.1, 1));
      G.setObj(A, { o: 1 });
      G.castSfx('door', A.x, A.y);
      yield 0.2;
      e.flags |= HID;
      G.setObj(A, { o: 0 });
      G.castSfx('doorLock', A.x, A.y);
      e.x = B.x;
      e.y = B.y;
      yield 0.25;
      for (let i = 0; i < 2; i++) {
        G.setObj(B, { kn: (B.s.kn || 0) + 1 });
        G.castSfx('plate', B.x, B.y);
        yield 0.3;
      }
      G.setObj(B, { o: 1 });
      G.castSfx('door', B.x, B.y);
      e.x = B.x;
      e.y = B.y + 16;
      e.flags &= ~HID;
      G.setAnim(e, 4);
      yield 0.28;
      G.setObj(B, { o: 0 });
    },
    *prowl(e, s) {
      if (G.R.chance(0.55)) {
        yield* OT.travel(e);
        if (e.data.phase === 2) yield* OT.swat1(e, 0.62, 0);
      } else {
        yield* OT.walk(e, s);
      }
    },
    // 1. The lid, used as one would use a fly-swatter
    *swat1(e, D, last) {
      const p = tgt(e);
      const a = G.r2(G.ang(e.x, e.y, p.x, p.y));
      const k = min(26, max(0, G.dist(e.x, e.y, p.x, p.y) - 40));
      const q = keep(e, e.x + cos(a) * k, e.y + sin(a) * k, 22);
      lookAt(e);
      G.setAnim(e, 7);
      st(e, {
        shape: 'rect',
        x: q.x + cos(a) * 48,
        y: q.y + 6 + sin(a) * 48,
        ang: a,
        len: 74,
        w: 46,
        delay: D,
        dmg: last ? 2 : 1,
        style: 'blast',
        color: '#d8a070',
        quiet: 1,
        kb: 150,
      });
      yield* runTo(e, q.x, q.y, D);
      e.aux = a;
      G.setAnim(e, 8);
      G.castFx('f1_quake', q.x + cos(a) * 48, q.y + sin(a) * 48, { n: last ? 9 : 5 });
      G.castSfx('stomp', q.x, q.y);
      yield 0.26;
    },
    *swat(e, ph) {
      const D = [0.8, 0.6, 0.6, 0.5, 0.9];
      const n = 3 + (ph > 0) + (ph > 1);
      for (let i = 0; i < n; i++) yield* OT.swat1(e, i === n - 1 ? 0.95 : D[i], i === n - 1);
      yield 1.5;
    },
    // 2. Tape: hooks you, walks you to a box, and tries the lid
    *lasso(e, ph) {
      lookAt(e);
      G.setAnim(e, 5);
      const a = G.r2(G.ai.aim(e, 0.3));
      lane(e, a, 190, 16, 0.62);
      yield 0.62;
      e.aux = a;
      const id = act(e, 'lash', {
        x: e.x - 4,
        y: e.y - 6,
        a,
        len: 188,
        out: 0.14,
        stay: 0.4,
        back: 0.2,
        w: 8,
        head: 12,
        once: 1,
        grab: 1,
        skin: 'tape',
        dur: 0.75,
        sfx: 'slash',
      });
      G.setAnim(e, 4);
      const pid = yield* catchBy(id, 0.3);
      if (pid == null) {
        yield 0.6;
        if (ph) yield* OT.swat1(e, 0.7, 0);
        yield 0.5;
        return;
      }
      unact(id);
      const p = G.player(pid);
      const o = nearCoffin(e, p.x, p.y);
      if (!o) return;
      G.setObj(o, { o: 1, kn: (o.s.kn || 0) + 1 });
      G.castSfx('door', o.x, o.y);
      const w = grab(e, pid, { k: 'tape', dur: 1.25, dmg: 0, x: o.x, y: o.y + 15 }, 24);
      let r;
      while (!(r = w.next()).done) {
        shotAt(e, e.x, e.y - 14, p.x, p.y - 5);
        yield 0;
      }
      if (r.value === 'end') {
        e.data.trap = o.id;
        const z = yield* grab(e, pid, { k: 'coffin', dur: 1.05, dmg: 2, x: o.x, y: o.y + 15 }, 24);
        e.data.trap = 0;
        G.setObj(o, { o: 0, kn: (o.s.kn || 0) + 1 });
        G.castSfx('doorLock', o.x, o.y);
        if (z === 'end') {
          quake(e, { n: 5 });
          yield 0.7;
          return;
        }
      } else {
        G.setObj(o, { o: 0 });
      }
      G.setAnim(e, 20);
      yield 1.7;
      G.setAnim(e, 0);
    },
    // 3. Four sides, one gate, and then she lines you up
    *fence(e, ph) {
      const p = tgt(e);
      const q = rm(e);
      const cx = G.clamp(p.x, q.x0 + 66, q.x1 - 66);
      const cy = G.clamp(p.y, q.y0 + 62, q.y1 - 62);
      const gate = G.R.i(0, 3);
      const L = [];
      const S = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];
      const prev = e.data.fence || [];
      for (const i of prev) G.delObj(G.obj(i));
      e.data.fence = [];
      for (let s = 0; s < 4; s++) {
        const [dx, dy] = S[s];
        const ex = cx + dx * 74;
        const ey = cy + dy * 74;
        const z = keep(e, ex, ey, 18);
        G.setAnim(e, 0);
        yield* runTo(e, z.x, z.y, 0.26);
        G.setAnim(e, 1);
        yield 0.16;
        G.setAnim(e, 3);
        G.castSfx('stomp', e.x, e.y);
        for (let i = -3; i <= 3; i++) {
          if (s === gate && abs(i) < 2) continue;
          const x = cx + dx * 56 + (dx ? 0 : i * 16);
          const y = cy + dy * 52 + (dx ? i * 15 : 0);
          if (dx && abs(i) === 3) continue;
          if (!G.walkable(G.tileAt(x, y)) || G.alive().some(u => abs(u.x - x) < 13 && abs(u.y - y) < 13)) {
            continue;
          }
          e.data.fence.push(G.addObj('bonecrypt_fence', x, y, {}, e.room).id);
        }
        yield 0.12;
      }
      yield 0.3;
      const [gx, gy] = S[(gate + 2) % 4];
      const seq = G.R.shuffle([0, 1, 2, 3]).slice(0, 3 + (ph > 1));
      for (const h of seq) {
        const [hx, hy] = S[h];
        G.setAnim(e, 7);
        st(e, {
          shape: 'rect',
          x: cx + hx * 25,
          y: cy + hy * 24,
          ang: 0,
          len: hx ? 50 : 100,
          w: hx ? 96 : 48,
          delay: 0.85,
          style: 'blast',
          color: '#d8a070',
          quiet: 1,
          sfx: 'stomp',
        });
        yield 0.62;
        const z = keep(e, cx + hx * 74, cy + hy * 74, 18);
        yield* runTo(e, z.x, z.y, 0.23);
        e.aux = G.r2(Math.atan2(-hy, -hx));
        G.setAnim(e, 8);
        quake(e, { n: 6 });
        yield 0.32;
      }
      yield 0.8;
      for (const i of e.data.fence) {
        const o = G.obj(i);
        if (o) {
          G.castFx('f1_bits', o.x, o.y, { c: ['#b87c52', '#7a4c34'] });
          G.delObj(o);
        }
      }
      e.data.fence = [];
      yield 0.4;
    },
    // 4. A fitting: nails in the outline of a coffin, hammered in as she walks round it
    *fitting(e, ph) {
      for (let i = 0; i < 2 + (ph > 0); i++) {
        yield* OT.walk(e, 0.35);
        G.setAnim(e, 1);
        for (const p of others(e, 4)) {
          const r = (G.R.i(0, 3) * PI) / 2;
          const pts = [];
          FIT.forEach(([x0, y0], j) => {
            if (j === 3) return;
            const [x1, y1] = FIT[(j + 1) % 6];
            const n = Math.round(G.dist(x0, y0, x1, y1) / 14);
            for (let q = 0; q < n; q++) {
              const x = G.lerp(x0, x1, q / n);
              const y = G.lerp(y0, y1, q / n);
              const b = Math.atan2(y * 0.45 - y, -x) + r;
              pts.push([x * cos(r) - y * sin(r), x * sin(r) + y * cos(r), b]);
            }
          });
          shape(e, pts, { k: 'bonecrypt_nail', x: p.x, y: p.y - 3, s: 98, delay: 0.85, life: 1.2 });
        }
        G.castSfx('click', e.x, e.y);
        yield 1;
        G.setAnim(e, 3);
        quake(e, { n: 4 });
        yield 0.3;
        yield* OT.swat1(e, 0.62, 0);
      }
      yield 0.7;
    },
    // 5. Which one is hers? She steps in, all six shuffle, ONE knocks
    *shuffle(e, ph) {
      const k = e.data;
      const L = objsOf(e);
      if (L.length < 2) return;
      const me = L.slice().sort((a, b) => G.dist(a.x, a.y, e.x, e.y) - G.dist(b.x, b.y, e.x, e.y))[0];
      k.busy = true;
      G.setAnim(e, 0);
      k.gs = 110;
      k.tx = me.x;
      k.ty = me.y + 14;
      yield* hold(1.8, () => G.dist(e.x, e.y, me.x, me.y + 14) < 5);
      k.tx = null;
      k.gs = 40;
      G.setObj(me, { o: 1 });
      G.castSfx('door', me.x, me.y);
      G.setAnim(e, 6);
      yield 0.5;
      e.flags |= HID;
      e.x = me.x;
      e.y = me.y;
      G.setObj(me, { o: 0 });
      G.castSfx('doorLock', me.x, me.y);
      k.hide = me.id;
      k.arm = 1e9;
      for (const o of L) {
        if (o.s.o) G.setObj(o, { o: 0 });
      }
      yield 0.45;
      for (let i = 0; i < 4 + ph; i++) {
        const [a, b] = i ? G.R.shuffle(L) : [me, G.R.pick(L.filter(o => o !== me))];
        const ax = a.x;
        const ay = a.y;
        const bx = b.x;
        const by = b.y;
        G.castSfx('push', ax, ay);
        for (let q = 1; q <= 3; q++) {
          const u = q / 3;
          G.setObj(a, { x: G.lerp(ax, bx, u), y: G.lerp(ay, by, u) + (q < 3 ? 12 : 0) });
          G.setObj(b, { x: G.lerp(bx, ax, u), y: G.lerp(by, ay, u) - (q < 3 ? 12 : 0) });
          yield 0.1;
        }
        yield 0.12;
      }
      e.x = me.x;
      e.y = me.y;
      yield 0.4;
      k.arm = G.time + 0.1;
      for (let i = 0; i < 5; i++) {
        for (let q = 0; q < 2; q++) {
          G.setObj(me, { kn: (me.s.kn || 0) + 1 });
          G.castSfx('plate', me.x, me.y);
          G.castSfx('click', me.x, me.y);
          yield 0.22;
        }
        const o = G.R.pick(L.filter(q => q !== me));
        const t = tgt(e);
        if (o) {
          st(e, {
            shape: 'circle',
            x: t.x,
            y: t.y,
            r: 25,
            delay: 0.65,
            style: 'blast',
            color: '#d8c8b0',
            sfx: 'stomp',
          });
          {
            const a = G.ang(o.x, o.y, t.x, t.y);
            pt(e, 'fan', {
              k: 'bonecrypt_nail',
              x: o.x + cos(a) * 20,
              y: o.y + sin(a) * 20,
              n: 3 + ph * 2,
              arc: 0.6 + ph * 0.25,
              a,
              s: 96,
              sfx: 'eshoot',
            });
          }
        }
        yield 0.95;
      }
      k.hide = 0;
      k.busy = false;
      G.setObj(me, { o: 1 });
      e.x = me.x;
      e.y = me.y + 14;
      e.flags &= ~HID;
      G.setAnim(e, 3);
      G.castSfx('door', e.x, e.y);
      pt(e, 'ring', { k: 'bonecrypt_nail', n: 20, a: 0, s: 82, y: e.y + 8, sfx: 'eshootBig' });
      yield 0.8;
      for (const o of L) {
        if (o.s.o) G.setObj(o, { o: 0 });
      }
    },
    // 6. Dominoes: every box in the room falls on you, one after another
    *domino(e, ph) {
      const L = G.R.shuffle(objsOf(e));
      G.setAnim(e, 4);
      G.castSfx('bossRoar', e.x, e.y);
      yield 0.4;
      for (const o of L) {
        const p = tgt(e);
        const a = G.r2(G.ang(o.x, o.y, p.x, p.y));
        const D = G.dist(o.x, o.y, p.x, p.y);
        if (D > 84) {
          const m = min(1, (D - 58) / D);
          const x0 = o.x;
          const y0 = o.y;
          G.castSfx('push', o.x, o.y);
          for (let i = 1; i < 4; i++) {
            G.setObj(o, { x: G.lerp(x0, x0 + (p.x - x0) * m, i / 3), y: G.lerp(y0, y0 + (p.y - y0) * m, i / 3) });
            yield 0.07;
          }
        }
        G.setObj(o, { fa: a, fn: (o.s.fn || 0) + 1 });
        st(e, {
          shape: 'rect',
          x: o.x + cos(a) * 26,
          y: o.y + sin(a) * 26,
          ang: a,
          len: 58,
          w: 32,
          delay: 0.68,
          style: 'blast',
          color: '#a8664e',
          quiet: 1,
          sfx: 'stomp',
          kb: 120,
        });
        yield 0.34;
        if (G.dist(e.x, e.y, p.x, p.y) > 70) yield* OT.walk(e, 0.16);
        G.setAnim(e, 4);
      }
      yield 1;
      const sp = ottoSpots(rm(e));
      for (let i = 1; i < 4; i++) {
        objsOf(e).forEach((o, j) => {
          if (sp[j]) G.setObj(o, { x: G.lerp(o.x, sp[j][0], i / 3), y: G.lerp(o.y, sp[j][1], i / 3) });
        });
        yield 0.09;
      }
      yield 0.8;
    },
  };
  bossDef('bonecrypt_ottoline', {
    name: 'Ottoline the Coffin-Wright',
    title: 'Measure of the Dead',
    hp: 920,
    speed: 40,
    r: 13,
    sh: 17,
    color: '#dcc8a4',
    phases: [0.64, 0.3],
    rest: [0.8, 0.6, 0.45],
    draw: drawOtto,
    prowl: (e, s) => OT.prowl(e, s),
    attacks: [
      [OT.shuffle, OT.swat, OT.lasso, OT.fitting],
      [OT.fence, OT.shuffle, OT.swat, OT.lasso, OT.domino],
      [OT.domino, OT.fence, OT.swat, OT.lasso, OT.shuffle],
    ],
    setup(e) {
      e.anim = 5;
    },
    reset(e) {
      const k = e.data;
      k.hide = 0;
      k.trap = 0;
      k.busy = false;
      k.gs = 40;
      for (const i of k.fence || []) G.delObj(G.obj(i));
      k.fence = [];
      const sp = ottoSpots(rm(e));
      objsOf(e).forEach((o, i) => {
        if (sp[i] && o.id !== k.hide) G.setObj(o, { x: sp[i][0], y: sp[i][1], o: 0 });
      });
    },
    *intro(e) {
      const q = rm(e);
      e.data.obs = [];
      yield 0.9;
      for (const [x, y] of ottoSpots(q)) {
        const o = G.addObj('bonecrypt_ottocoffin', x, y, { o: 0 }, e.room);
        o.own = e;
        e.data.obs.push(o.id);
        G.castFx('rubble', x, y + 6);
        G.castSfx('stomp', x, y);
        yield 0.2;
      }
      G.setAnim(e, 0);
      yield 1;
      G.setAnim(e, 1);
      yield 0.5;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      quake(e);
      yield 0.5;
    },
    *trans(e, ph) {
      const q = rm(e);
      goTo(e, q.cx, q.cy - 10, 110);
      G.setAnim(e, 0);
      yield 1.2;
      e.data.tx = null;
      e.aux2 = ph;
      G.setAnim(e, 1);
      yield 0.45;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      quake(e, { n: 9 });
      for (const o of objsOf(e)) G.setObj(o, { kn: (o.s.kn || 0) + 1 });
      if (ph === 1)
        arena.set(
          e,
          patch(
            q,
            [
              [0.32, 0.5],
              [0.68, 0.5],
            ],
            2,
            4,
          ),
          T.SPEC,
        );
      yield 0.8;
    },
    fin(e) {
      dropObs(e, ['#a8664e', '#6a3f3a', '#ffe08a']);
      for (const i of e.data.fence || []) G.delObj(G.obj(i));
    },
  });

  // ============================================================ BOSS: DAME SLUICE
  // anim: 0 turning a wheel that isn't there, 1 winding the anchor, 2 anchor swing (aux radius), 3 heave, 4 lamp, 5 intro, 6 calling the tide, 7 venting, 20 staggered. aux2 = phase + pressure (0-.98)
  // COUNTER: attacks fill her gauge. Past the red her suit hardens and one valve glows: open it.
  enemyBullet(
    'sewers_surf',
    11,
    11,
    2,
    (px, f) => {
      px.disc(5, 5, 5, '#58c8ff');
      px.disc(5, 5, 3.6, '#d8fbff');
      px(3, 3, 3, 2, '#fff');
      px(f ? 7 : 6, 7, 2, 1, '#58c8ff');
    },
    { r: 3.8 },
  );
  enemyBullet(
    'sewers_mine',
    17,
    17,
    2,
    (px, f) => {
      for (let i = 0; i < 8; i++) {
        px.line(8, 8, 8 + cos((i * PI) / 4) * 7.5, 8 + sin((i * PI) / 4) * 7.5, '#ffb52a', 2);
      }
      px.disc(8, 8, 5.6, '#8a5a20');
      px.disc(8, 8, 4.8, '#e0a040');
      px.disc(7, 7, 2.4, f ? '#ff4a3a' : '#fff0b0');
      px(6, 6, 1, 1, '#fff');
    },
    { r: 6, fps: 7 },
  );
  G.paint(
    'sewers_sluicevalve',
    25,
    30,
    4,
    (px, f) => {
      px(8, 12, 9, 15, '#7e6a46');
      px(8, 12, 3, 15, '#c0a468');
      px(15, 12, 2, 15, '#4e4230');
      px(5, 25, 15, 4, '#5a4a34');
      px(5, 25, 15, 1, '#a08852');
      const hot = f > 1;
      const a0 = ((f % 2) * PI) / 8;
      px.disc(12, 10, 9.4, hot ? '#e88a1a' : '#6a4a20');
      px.disc(12, 10, 8, hot ? '#ffe48a' : '#d09a3c');
      px.disc(12, 10, 5.6, hot ? '#a8481a' : '#14302e');
      for (let i = 0; i < 4; i++) {
        px.line(
          12 - cos(a0 + (i * PI) / 4) * 7,
          10 - sin(a0 + (i * PI) / 4) * 7,
          12 + cos(a0 + (i * PI) / 4) * 7,
          10 + sin(a0 + (i * PI) / 4) * 7,
          hot ? '#fff6c0' : '#e8b84c',
          2,
        );
      }
      px.disc(12, 10, 2.6, hot ? '#ffffff' : '#fff0a8');
    },
    { oy: 25 },
  );
  G.objTypes.sewers_sluicevalve = {
    r: 9,
    solid: true,
    blockShot: true,
    light: o => (o.s.g ? 70 : 34),
    init(o) {
      o.kt = -9;
    },
    onState(o, p) {
      if (p.tn != null) {
        o.kt = o.t;
        G.fx('f1_puff', o.x, o.y - 8, { n: 10 });
      }
    },
    draw(c, o) {
      const k = o.t - o.kt;
      const sp = k < 0.6 ? o.t * 24 : o.s.g ? o.t * 3 : 0;
      if (o.s.g) G.glow(c, o.dx, o.dy - 14, 34, '#ffc84a', 0.5 + 0.2 * sin(o.t * 10));
      if (o.s.w) {
        const q = G.pen(c);
        q(o.dx - 5, o.dy - 14, 11, 16, '#0b0910');
        q(o.dx - 4, o.dy - 13, 9, 15, '#7e6a46');
        q(o.dx - 4, o.dy - 13, 3, 15, '#c0a468');
        q(o.dx - 8, o.dy, 17, 4, '#5a4a34');
        return;
      }
      G.draw(c, 'sewers_sluicevalve', (o.s.g ? 2 : 0) + (floor(sp) & 1), o.dx + (o.s.g ? sin(o.t * 40) : 0), o.dy);
      const p = G.pen(c);
      const a = (o.s.d * PI) / 2;
      const x = o.dx;
      const y = o.dy - 32 + sin(o.t * 3);
      const cx = cos(a);
      const sy = sin(a);
      const col = o.s.on ? '#8ffff0' : '#5a9a94';
      const ar = (q, w) => {
        p.line(x - cx * 5, y - sy * 5, x + cx * 5, y + sy * 5, q, w);
        p.line(x + cx * 5, y + sy * 5, x + cx - sy * 4, y + sy + cx * 4, q, w);
        p.line(x + cx * 5, y + sy * 5, x + cx + sy * 4, y + sy - cx * 4, q, w);
      };
      ar('#0b0910', 4);
      ar(col, 2);
      if (o.s.g && G.frame % 4 === 0) {
        G.part({ x: x + Math.random() * 14 - 7, y: o.dy - 18, vy: -34, life: 0.6, col: '#fff6c0', size: 2 });
      }
    },
    onShot(o) {
      const e = o.own;
      if (!e || e.dead || o.s.w || G.time < (o.cd || 0)) return;
      o.cd = G.time + 0.9;
      const k = e.data;
      G.castSfx('gear', o.x, o.y);
      G.setObj(o, { tn: (o.s.tn || 0) + 1 });
      setFlow(e, o.s.d);
      if (o.s.g && k.pr >= 0.7 && stagger(e, 3.4, '#8ffff0')) {
        e.aux2 = k.phase;
        G.castSfx('steam', e.x, e.y);
        G.castFx('f1_puff', e.x, e.y - 20, { n: 40, s: 160, c: ['#fff', '#c8fff0'] });
      }
    },
  };
  /** point every current tile in a room the same way: one tiny message */
  G.rpc.f1_flow = (rid, d) => {
    const f = G.floor;
    const r = f.rooms[rid];
    if (r) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (f.tiles[y * f.w + x] === T.SPEC) f.meta[y * f.w + x] = d;
        }
      }
    }
  };
  const setFlow = (e, d) => {
    e.data.dir = d;
    if (e.room && e.room.id != null) G.cast('f1_flow', e.room.id, d);
    for (const o of objsOf(e)) {
      if (!!o.s.on !== (o.s.d === d)) G.setObj(o, { on: o.s.d === d ? 1 : 0 });
    }
  };
  const glowValve = (e, v) => {
    for (const o of objsOf(e)) {
      if (!!o.s.g !== (o === v)) G.setObj(o, { g: o === v ? 1 : 0 });
    }
  };

  const chain = (c, x0, y0, x1, y1, sag = 0) => {
    const p = G.pen(c);
    const n = max(2, floor(G.dist(x0, y0, x1, y1) / 6));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const x = G.lerp(x0, x1, k);
      const y = G.lerp(y0, y1, k) + sin(k * PI) * sag;
      p(x - 2, y - 2, 5, 5, '#0b0910');
      p(x - 1, y - 1, i & 1 ? 3 : 2, i & 1 ? 2 : 3, i & 1 ? '#8e9299' : '#5c5f66');
    }
  };
  const drawDame = (c, e, o) => {
    const ph = floor(e.aux2 + 0.001);
    const pr = e.aux2 - ph;
    const a = e.anim;
    const hot = pr >= 0.7;
    const arm = (X, Y, side) =>
      G.limb(c, x + side * 15, y - 11, X, Y, RP.canvas, RP.lead, {
        w: 12,
        w1: 9,
        hw: 4.4,
        side,
        bend: 6,
        cuff: RP.brass,
        flash: o.flash,
      });
    let x = e.x + (hot ? sin(e.t * 45) * (pr - 0.5) * 2 : 0);
    let y = e.y + (a === 0 ? -max(0, sin(e.t * 5)) * 4 : 0);
    let L = [-24, 4];
    let Rr = [24, 4];
    let anc = [e.x - 30, e.y + 16, 0];
    let sag = 6;
    let k = ease(min(1, e.at / 0.3));
    let rot = 0;
    if (a === 0) {
      const q = e.t % 4.4;
      const th = q < 1.6 ? ease(q / 1.6) * 1.4 : q < 3 ? 1.4 : 1.4 * (1 - (q - 3) / 1.4);
      L = [cos(PI + th) * 17, sin(PI + th) * 13 + 2];
      Rr = [cos(th) * 17, sin(th) * 13 + 2];
    }
    if (a === 1) {
      const q = e.at * (3 + e.at * 5);
      Rr = [18, -26];
      anc = [x + 18 + cos(q) * 20, y - 34 + sin(q) * 9, q];
      sag = 0;
    }
    if (a === 2) {
      const q = (e.at / 0.6) * TAU * 1.25 + PI;
      Rr = [cos(q) * 22, sin(q) * 12 - 6];
      anc = [x + cos(q) * e.aux, y + 4 + sin(q) * e.aux, q - PI / 2];
      sag = 0;
    }
    if (a === 3) {
      L = [-16, -26 * k];
      Rr = [16, -26 * k];
    }
    if (a === 6 || a === 5) {
      L = [-28, -14 * k];
      Rr = [28, -14 * k];
    }
    if (a === 8 || a === 9) {
      L = [cos(e.aux) * 18 - 8, sin(e.aux) * 14];
      Rr = [cos(e.aux) * 22 + 6, sin(e.aux) * 16];
    }
    if (a === 10) {
      Rr = [cos(e.aux) * 26, sin(e.aux) * 20 - 6];
      L = [-22, 8];
    }
    if (a === 7) {
      L = [-26, 10];
      Rr = [26, 10];
    }
    if (a === 20) {
      y += 5;
      rot = sin(e.t * 2.5) * 0.06 + 0.08;
      L = [-18, 22];
      Rr = [20, 22];
    }
    if (a !== 1 && a !== 2 && a !== 10) {
      chain(c, x + L[0], y + L[1], anc[0], anc[1], sag);
      G.draw(c, 'sewers_anchor', 0, anc[0], anc[1], { rot: 1.1 });
    }
    if (a) arm(x + L[0], y + L[1], -1);
    G.draw(c, 'sewers_dame', a === 0 || a === 5 ? e.t * 4 : 0, x, y, { flash: o.flash, rot: rot || 0 });
    const p = G.pen(c);
    const hx = x + rot * 20;
    const hy = y - 27;
    if (!o.flash) {
      const g = a === 20 ? '#3a5a58' : hot ? '#d8602c' : ph === 2 ? '#d89a3c' : '#8ab8a4';
      const b = a === 20 ? 1 : 2;
      for (const q of [-4, 3]) {
        p(hx + q - 1, hy - 1, 4, b + 2, '#1a1a20');
        p(hx + q, hy, 2, b, g);
      }
      if (ph === 2) {
        p.line(hx - 6, hy - 6, hx - 1, hy - 2, '#8e9299');
        p.line(hx - 1, hy - 2, hx + 1, hy + 4, '#8e9299');
      }
      if (hot && a !== 20) G.glow(c, hx, hy, a === 4 ? 40 : 22, g, a === 4 ? 0.5 : 0.25);
    }
    // chest gauge: the tell
    const gy = y - 6;
    const an = PI * 0.85 + pr * PI * 1.3;
    p.disc(x, gy, 6, '#0b0910');
    p.disc(x, gy, 5, '#8a6a30');
    p.disc(x, gy, 4, hot && G.frame % 10 < 5 ? '#d8703c' : '#b8a884');
    p(x + 2, gy - 2, 1, 4, '#8a2e2a');
    p.line(x, gy, x + cos(an) * 4, gy + sin(an) * 4, '#1a0a14');
    p(x - 1, gy - 1, 2, 2, '#1a0a14');
    if (!a) arm(x + L[0], y + L[1], -1);
    arm(x + Rr[0], y + Rr[1], 1);
    if (a === 1 || a === 2) {
      chain(c, x + Rr[0], y + Rr[1], anc[0], anc[1]);
      G.draw(c, 'sewers_anchor', 0, anc[0], anc[1], { rot: anc[2] });
    }
    if (hot && a !== 20) {
      c.strokeStyle = '#ffd0a0';
      c.globalAlpha = 0.4 + 0.25 * sin(e.t * 12);
      c.beginPath();
      c.ellipse(x + 0.5, y - 9.5, 32, 37, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
      if (G.frame % 4 === 0) {
        G.part({
          x: x + (Math.random() < 0.5 ? -1 : 1) * 18,
          y: y - 22,
          vx: Math.random() * 50 - 25,
          vy: -30,
          life: 0.5,
          col: '#fff',
          size: 2,
        });
      }
    }
    if (a === 8 || a === 9) {
      const X = x + cos(e.aux) * 20;
      const Y = y + sin(e.aux) * 15;
      const q = G.pen(c);
      q.line(X - cos(e.aux) * 10, Y - sin(e.aux) * 10, X + cos(e.aux) * 12, Y + sin(e.aux) * 12, '#0b0910', 9);
      q.line(X - cos(e.aux) * 10, Y - sin(e.aux) * 10, X + cos(e.aux) * 11, Y + sin(e.aux) * 11, '#e8b84c', 6);
      q.line(X + cos(e.aux) * 8, Y + sin(e.aux) * 8, X + cos(e.aux) * 11, Y + sin(e.aux) * 11, '#fff0a8', 7);
    }
    if (a === 20) dizzy(c, e, y - 48, 18);
  };

  // anim (new): 8/9 hosing (aux angle), 10 hauling the anchor (aux angle)
  // hose: a jet from her nozzle that shoves you along it. It only hurts if it pins you against something
  AK.hose = {
    ends(a) {
      const e = G.enemy(a.e);
      if (!e) return null;
      const c = cos(e.aux);
      const s = sin(e.aux);
      const x = e.x + c * 30;
      const y = e.y + 2 + s * 24;
      let L = 0;
      while (
        L < a.len &&
        G.shootable(G.tileAt(x + c * L, y + s * L)) &&
        !G.objs.some(o => o.type === 'sewers_sluicevalve' && G.dist(o.x, o.y - 6, x + c * L, y + s * L) < 11)
      ) {
        L += 8;
      }
      return [x, y, x + c * L, y + s * L, e.aux, L];
    },
    push(a, p, dt) {
      if (a.t < a.tw) return;
      const q = AK.hose.ends(a);
      if (!q || segD(p.x, p.y - 3, q[0], q[1], q[2], q[3]) > 11) {
        a.pin = max(0, (a.pin || 0) - dt);
        return;
      }
      const x = p.x;
      const y = p.y;
      G.move(p, cos(q[4]) * 150 * dt, sin(q[4]) * 150 * dt, 4, false);
      if (G.dist(x, y, p.x, p.y) < 60 * dt) {
        a.pin = (a.pin || 0) + dt;
        if (a.pin > 0.4) {
          a.pin = 0;
          if (!(p.iframes > 0)) G.damagePlayer(p, G.dmgOf(1), 'a torrent', q[4]);
        }
      }
    },
    over(c, a) {
      const q = AK.hose.ends(a);
      if (!q) return;
      const [x, y, X, Y, an, L] = q;
      const P = G.pen(c);
      if (a.t < a.tw) {
        c.globalAlpha = 0.3 + 0.2 * sin(a.t * 24);
        P.line(x, y, X, Y, '#ff5a6a', 2);
        c.globalAlpha = 1;
        for (let i = 0; i < 3; i++) {
          P(x + cos(an) * (((a.t * 40) % 20) + i * 5), y + sin(an) * 8 + i * 4, 2, 3, '#a8f0e0');
        }
        return;
      }
      const nx = -sin(an);
      const ny = cos(an);
      P.line(x, y, X, Y, '#0c3a4a', 17);
      P.line(x, y, X, Y, '#2f98a4', 14);
      P.line(x + nx * 2, y + ny * 2 - 2, X + nx * 2, Y + ny * 2 - 2, '#7ae0dc', 7);
      for (let d = (a.t * 420) % 22; d < L; d += 22) {
        P.line(
          x + cos(an) * d,
          y + sin(an) * d - 2,
          x + cos(an) * min(L, d + 11),
          y + sin(an) * min(L, d + 11) - 2,
          '#fff',
          3,
        );
      }
      for (let i = 0; i < 7; i++) {
        const u = a.t * 9 + i * 2.3;
        const r = 7 + 9 * abs(sin(u));
        P.disc(X + cos(u * 1.3) * r, Y + sin(u) * r, 3 + (i % 3), i & 1 ? '#7ae0dc' : '#ffffff');
      }
      if (G.frame % 2 === 0) {
        G.part({
          x: X,
          y: Y,
          vx: -cos(an) * 60 + Math.random() * 80 - 40,
          vy: -40 - Math.random() * 40,
          life: 0.5,
          col: '#c8fff0',
          size: 2,
          grav: 160,
        });
      }
    },
  };
  const SL = {
    *walk(e, s) {
      G.setAnim(e, 0);
      yield s;
    },
    // 1. Anchor away. The chain hurts too; it comes back the way it went — or sweeps
    *hurl(e, ph) {
      for (let i = 0; i < 2; i++) {
        yield* SL.walk(e, 0.8);
        lookAt(e);
        const a = G.r2(G.ai.aim(e, 0.25));
        const D = i ? 0.7 : 0.95;
        const sw = ph ? (G.R.chance(0.5) ? 1 : -1) * 1.5 : 0;
        const q = rm(e);
        let L = 60;
        while (L < 230 && G.inRoom(q.r, e.x + cos(a) * (L + 14), e.y + sin(a) * (L + 14), 4)) L += 6;
        G.setAnim(e, 1);
        lane(e, a, L + 12, 22, D, { y: e.y - 4 });
        yield D;
        e.aux = a;
        G.setAnim(e, 10);
        const T0 = 0.22;
        const S = sw ? 1.25 : 0.55;
        const B = ph === 2 && i ? 0.5 : 0.95;
        act(e, 'lash', {
          x: e.x,
          y: e.y - 4,
          a,
          len: L,
          out: T0,
          stay: S,
          back: B,
          sw,
          st: 0.95,
          w: 6,
          head: 14,
          skin: 'anchor',
          dur: T0 + S + B,
          sfx: 'heavySlash',
        });
        yield T0;
        const hx = e.x + cos(a) * L;
        const hy = e.y + sin(a) * L;
        G.castFx('f1_quake', hx, hy, { n: 7, c: ['#7ad8cc', '#fff'] });
        G.castSfx('stomp', hx, hy);
        yield S;
        if (ph === 2 && i) {
          const b = a + sw;
          const z = keep(e, e.x + cos(b) * (L - 30), e.y + sin(b) * (L - 30), 34);
          act(e, 'body', { r: 27, dur: B, oy: 4 });
          G.castSfx('gear', e.x, e.y);
          yield* runTo(e, z.x, z.y, B);
          quake(e, { c: ['#7ad8cc', '#fff'], n: 9 });
          wave(e, { r0: 34, v: 130, dur: 0.9 });
          yield 1.3;
        } else {
          yield B;
          if (!i) yield* SL.walk(e, 0.7);
        }
      }
      yield 0.7;
    },
    // 2. The hose: leans into it and turns slowly. Charges bob about for it to push you into
    *hose(e, ph) {
      yield* SL.toss(e, 3 + ph);
      lookAt(e);
      const k = e.data;
      k.ha = e.aux = G.r2(G.ai.aim(e));
      G.setAnim(e, 8);
      const D = 3 + ph * 0.5;
      act(e, 'hose', { len: 330, tw: 0.8, dur: 0.8 + D, sfx: 'steam' });
      yield 0.8;
      G.setAnim(e, 9);
      G.castSfx('splash', e.x, e.y);
      let c = 0;
      yield* hold(D, dt => {
        const w = 0.4 + ph * 0.06;
        k.ha = G.turn(k.ha, G.ai.aim(e), w * dt);
        e.aux = G.r2(k.ha);
        const q = keep(e, e.x - cos(e.aux) * 20 * dt, e.y - sin(e.aux) * 20 * dt, 32);
        e.x = q.x;
        e.y = q.y;
        c += dt;
        if (c > 0.5) {
          c = 0;
          G.castSfx('steam', e.x, e.y);
          G.castFx('f1_step', e.x, e.y + 16, { c: '#7ad8cc' });
        }
      });
      G.setAnim(e, 20);
      yield 1.4;
    },
    *toss(e, n) {
      G.setAnim(e, 3);
      yield 0.45;
      const a = G.ai.aim(e);
      for (let i = 0; i < n; i++) {
        sh(e, {
          k: 'sewers_mine',
          y: e.y - 10,
          a: a + (i - (n - 1) / 2) * 0.62 + G.R.range(-0.1, 0.1),
          s: 124 + (i % 2) * 34,
          acc: -72,
          min: 0,
          life: 2.9 + i * 0.2,
          end: 'ring6',
        });
      }
      G.castSfx('eshootBig', e.x, e.y);
      yield 0.3;
    },
    // 3. The gate gives: one wall of water, one way through. The valves choose which way it comes
    *tide(e, ph) {
      const q = rm(e);
      G.setAnim(e, 6);
      G.castSfx('wind', e.x, e.y);
      yield 0.4;
      for (let i = 0; i < 2 + (ph > 0); i++) {
        const d = ((e.data.dir || 0) + (ph === 2 && i % 2 ? 1 : 0)) % 4;
        const h = d % 2 === 0;
        const lo = h ? q.y0 : q.x0;
        const hi = h ? q.y1 : q.x1;
        const p = tgt(e);
        const near = h ? p.y : p.x;
        const v = 92 + ph * 8;
        const gap = G.clamp(near + G.R.pick([-1, 1]) * G.R.range(50, 100), lo + 62, hi - 62);
        G.setAnim(e, 6);
        act(e, 'tide', {
          d,
          box: boxOf(e),
          v,
          gaps: [gap],
          gw: 25,
          tw: 1.2,
          dur: 1.2 + (h ? q.w : q.h) / v,
          sfx: 'splash',
        });
        yield 0.9;
        yield* SL.stomps(e, ph, 1 + (ph > 0));
        yield* SL.walk(e, 0.9);
      }
      yield 1.2;
    },
    // 4. Boots
    *stomps(e, ph, n = 3 + ph) {
      for (let i = 0; i < n; i++) {
        const t = tgt(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        const D = min(52, G.dist(e.x, e.y, t.x, t.y));
        const p = keep(e, e.x + cos(a) * D, e.y + sin(a) * D, 32);
        const W1 = i ? 0.52 : 0.7;
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 3);
        st(e, {
          shape: 'circle',
          x: p.x,
          y: p.y + 10,
          r: 37,
          delay: W1,
          style: 'blast',
          color: '#7ad8cc',
          quiet: 1,
          kb: 140,
        });
        yield W1 - 0.24;
        yield* runTo(e, p.x, p.y, 0.24);
        G.setAnim(e, 0);
        quake(e, { n: 8, c: ['#7ad8cc', '#fff'] });
        if (i === n - 1) wave(e, { r0: 34, v: 125, dur: 1.1 });
        yield 0.16;
      }
      yield n > 2 ? 1.2 : 0.2;
    },
    // 5. Tears the wheel off its valve and bowls it
    *wheel(e, ph) {
      const q = rm(e);
      const o = objsOf(e)
        .filter(v => !v.s.g)
        .sort((a, b) => G.dist(a.x, a.y, e.x, e.y) - G.dist(b.x, b.y, e.x, e.y))[0];
      if (!o) return;
      const z = keep(e, o.x + (o.x < q.cx ? 34 : o.x > q.cx + 20 ? -34 : 0), o.y + (abs(o.x - q.cx) < 20 ? 30 : 4), 30);
      e.data.tx = null;
      G.setAnim(e, 0);
      yield* runTo(e, z.x, z.y, G.clamp(G.dist(e.x, e.y, z.x, z.y) / 105, 0.3, 2.4));
      G.setAnim(e, 3);
      G.castSfx('gear', o.x, o.y);
      yield 0.45;
      G.setObj(o, { w: 1 });
      for (let i = 0; i < 2 + (ph > 1); i++) {
        G.setAnim(e, 1);
        const a = G.r2(G.ai.aim(e, 0.25));
        lane(e, a, 170, 28, 0.7);
        yield 0.7;
        e.aux = a;
        G.setAnim(e, 10);
        act(e, 'roller', {
          spr: 'sewers_wheel',
          x: e.x + cos(a) * 24,
          y: e.y + sin(a) * 20,
          a,
          v: 172,
          dur: 4,
          box: boxOf(e),
          sfx: 'gear',
        });
        yield 0.4;
        yield* SL.walk(e, 1);
      }
      yield* SL.stomps(e, ph, 2);
      yield 0.8;
      if (G.obj(o.id)) {
        G.setObj(o, { w: 0 });
        G.castSfx('gear', o.x, o.y);
      }
    },
  };
  G.rpc.f1_spin = (sid, w) => {
    const s = G.strikes.find(q => q.sid === sid);
    if (s) s.spin = w;
  };
  G.paint('sewers_wheel', 33, 33, 1, px => {
    px.disc(16, 16, 15.6, '#6a4418');
    px.disc(16, 16, 14.4, '#e8b84c');
    px.disc(15, 15, 13, '#ffe08a');
    px.disc(16, 16, 11, '#a8481a');
    px.disc(16, 16, 10, '#14302e');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      px.line(16, 16, 16 + cos(a) * 12, 16 + sin(a) * 12, '#b07a2c', 4);
      px.line(16, 15, 16 + cos(a) * 12, 15 + sin(a) * 12, '#ffd86a', 2);
    }
    px.disc(16, 16, 4, '#b07a2c');
    px.disc(15, 15, 2.6, '#fff0a8');
  });
  bossDef('sewers_sluice', {
    name: 'The Drowned Warden',
    title: 'Who Shut the Gate',
    hp: 1300,
    speed: 30,
    r: 20,
    sh: 18,
    color: '#e8b84c',
    phases: [0.66, 0.33],
    rest: [1.6, 1.2, 0.9],
    draw: drawDame,
    prowl: (e, s) => SL.walk(e, s),
    attacks: [
      [SL.hurl, SL.tide, SL.stomps, SL.wheel],
      [SL.hose, SL.hurl, SL.wheel, SL.tide, SL.stomps],
      [SL.hurl, SL.hose, SL.tide, SL.wheel, SL.stomps],
    ],
    setup(e) {
      e.anim = 5;
      e.data.pr = 0;
    },
    tick(e, dt) {
      const k = e.data;
      if (!k.ready || k.stag || e.flags & INV) return;
      const was = k.pr;
      if (e.anim !== 0 && e.anim !== 20 && !k.blowing) k.pr += dt * (0.07 + k.phase * 0.012);
      if (was < 0.7 && k.pr >= 0.7) {
        glowValve(e, G.R.pick(objsOf(e).filter(o => o.s.d !== k.dir && !o.s.w)));
        G.castSfx('steam', e.x, e.y);
      }
      k.pr = min(1, k.pr);
      e.aux2 = k.phase + min(0.98, G.r2(k.pr));
      if (e.anim === 0) {
        const s = max(0, sin(e.t * 5));
        const p = tgt(e);
        const D = G.ai.dist(e);
        const a = G.ang(e.x, e.y, p.x, p.y - 14);
        if (D > 46) {
          e.x += cos(a) * s * 86 * dt;
          e.y += sin(a) * s * 86 * dt;
          const q = keep(e, e.x, e.y, 30);
          e.x = q.x;
          e.y = q.y;
          if (abs(cos(a)) > 0.2) e.face = cos(a) > 0 ? 1 : -1;
        }
        if (s === 0 && k.st) {
          k.st = 0;
          G.castFx('f1_step', e.x, e.y + 16, { c: '#7ad8cc' });
          G.castSfx('push', e.x, e.y);
        } else if (s > 0.5) k.st = 1;
      }
      if (k.pr >= 1 && !k.blowing && !Object.values(HOLDS).length) {
        k.blowing = true;
        clearActs(e);
        G.strikes.filter(s => s.team === 'e').forEach(s => G.stopStrike(s.sid));
        for (const o of objsOf(e)) {
          if (o.s.w) G.setObj(o, { w: 0 });
        }
        G.setBrain(
          e,
          (function* () {
            G.setAnim(e, 7);
            G.castSfx('laserCharge', e.x, e.y);
            yield 0.8;
            for (let i = 0; i < 3; i++) {
              G.castSfx('steam', e.x, e.y);
              G.castFx('f1_puff', e.x, e.y - 10, { n: 30, s: 140, c: ['#fff', '#c8fff0'] });
              wave(e, { r0: 26, v: 128, dur: 1.5, gw: 0.42 });
              k.pr = max(0.02, 0.66 - i * 0.3);
              if (!i) glowValve(e, null);
              yield 0.75;
            }
            k.pr = 0;
            k.blowing = false;
            yield 0.8;
          })(),
        );
      }
    },
    reset(e) {
      const k = e.data;
      k.pr = 0;
      k.blowing = false;
      e.aux2 = floor(e.aux2 + 0.001);
      glowValve(e, null);
      for (const o of objsOf(e)) {
        if (o.s.w) G.setObj(o, { w: 0 });
      }
    },
    onHurt(e, dmg) {
      if (!e.data.stag && e.data.pr >= 0.7) {
        if (G.R.chance(0.35)) G.castSfx('clink', e.x, e.y);
        return dmg * 0.6;
      }
    },
    *intro(e) {
      const q = rm(e);
      e.data.obs = [];
      yield 0.7;
      for (const [x, y, d] of [
        [q.x0 + 44, q.cy, 0],
        [q.x1 - 44, q.cy, 2],
        [q.cx, q.y0 + 46, 1],
      ]) {
        const o = G.addObj('sewers_sluicevalve', x, y, { d, on: 0, g: 0 }, e.room);
        o.own = e;
        e.data.obs.push(o.id);
        G.castFx('f1_puff', x, y);
        G.castSfx('gear', x, y);
        yield 0.3;
      }
      G.setAnim(e, 6);
      yield 1.4;
      G.castSfx('bossRoar', e.x, e.y);
      flood(e, 0);
      setFlow(e, 0);
      yield 0.9;
    },
    *trans(e, ph) {
      G.setAnim(e, 5);
      yield 1.2;
      G.setAnim(e, 6);
      G.castSfx('bossRoar', e.x, e.y);
      quake(e, { n: 10, c: ['#7ad8cc', '#fff'] });
      e.aux2 = ph;
      arena.undo(e);
      flood(e, ph);
      setFlow(e, e.data.dir || 0);
      G.castFx('f1_ring', e.x, e.y, { r: 180, l: 0.7, c: '#8ffff0', w: 3 });
      yield 0.9;
    },
    fin(e) {
      dropObs(e, ['#e8b84c', '#7e6a46', '#8ffff0']);
    },
  });
  function flood(e, ph) {
    const q = rm(e);
    const l = [];
    const cy = floor(q.cy / 16);
    const cx = floor(q.cx / 16);
    for (let y = q.r.y; y < q.r.y + q.r.h; y++) {
      for (let x = q.r.x; x < q.r.x + q.r.w; x++) {
        const dy = abs(y + 0.5 - cy);
        const dx = abs(x + 0.5 - cx);
        if (
          ph === 0
            ? dy > 3 && dy < 6
            : ph === 1
              ? (dy > 3 && dy < 6) || (dx > 5 && dx < 8)
              : dy < 3 || (dx > 8 && dx < 11)
        ) {
          l.push([x, y]);
        }
      }
    }
    arena.set(e, l, T.SPEC);
  }

  // ============================================================ BOSS: ABEL QUILL
  // anim: 0 drifting, stoops to tell the bees, 1 lantern raised, 2 waggle dance, 3 arms wide, 5 intro, 20 staggered. aux2 = phase
  // COUNTER: the swarm hunts whoever last made a noise. Stay quiet and it calms; lead it back through him and it staggers him.
  enemyBullet(
    'rootruin_honey',
    9,
    9,
    2,
    (px, f) => {
      for (let y = 0; y < 9; y++) {
        const w = [2, 3, 4, 4, 4, 4, 4, 3, 2][y];
        px(4.5 - w, y, w * 2, 1, '#f08a1a');
      }
      px(2, 2, 5, 5, '#ffc83a');
      px(2, 2, 3, 2, '#fff6c0');
      if (f) px(5, 5, 1, 1, '#fff6c0');
    },
    { r: 3 },
  );
  enemyBullet(
    'rootruin_puff',
    13,
    13,
    3,
    (px, f) => {
      px.disc(6, 6, 6, '#b88a6a');
      px.disc(5.6, 5.4, 4.8, '#ecd4b8');
      px.disc(6, 6, 2.6 + f * 0.3, '#ff8a3a');
      px(5, 5, 2, 2, '#fff2c0');
    },
    { r: 4.4, fps: 6 },
  );
  enemyBullet(
    'rootruin_sting',
    11,
    7,
    2,
    (px, f) => {
      px(2, 2, 6, 4, '#ffc83a');
      px(4, 2, 1, 4, '#3a1c10');
      px(6, 2, 1, 4, '#3a1c10');
      px(8, 3, 3, 2, '#ff6a3a');
      px(3, f ? 0 : 1, 3, 2, '#ffffff');
    },
    { r: 2.8, orient: true, fps: 16 },
  );
  G.paint(
    'rootruin_bee',
    5,
    5,
    4,
    (px, f) => {
      px(1, 2, 3, 2, f > 1 ? '#ff7a2a' : '#ffc83a');
      px(2, 2, 1, 2, '#2a140c');
      px(1, f & 1 ? 0 : 1, 2, 1, '#fff');
    },
    { outline: '#2a140c' },
  );

  const drawAbel = (c, e, o) => {
    const a = e.anim;
    const ph = e.aux2 | 0;
    const k = ease(min(1, e.at / 0.25));
    const fl = o.flash ? { flash: true } : {};
    const fc = e.face;
    const arm = (X, Y, side) =>
      G.limb(c, x + side * 7, y - 22, X, Y, RP.linen, RP.wrap, {
        w: 7,
        w1: 5.6,
        hw: 2.4,
        side,
        bend: 5,
        cuff: RP.wrap,
        flash: o.flash,
      });
    let x = e.x;
    let y = e.y + sin(e.t * 1.6) * 2;
    let L = [-13, 12];
    let Rr = [15, 6];
    let hd = 0;
    let lean = 0;
    let hy = 0;
    let near = null;
    let nd = 80;
    for (const q of G.enemyList) {
      if (q.type === 'rootruin_swarm' && q.aux === 1) {
        const D = G.dist(q.x, q.y, x, y);
        if (D < nd) {
          nd = D;
          near = q;
        }
      }
    }
    if (near && a !== 20) {
      lean = (x > near.x ? 1 : -1) * (1 - nd / 80) * 0.22;
      hd = 2;
      L = [-16, -18];
    } // he flinches from an angry swarm: the tell
    if (a === 0 && !near) {
      const q = e.t % 6;
      if (q > 2 && q < 5) {
        const u = min(1, (q - 2) * 2, (5 - q) * 2);
        lean = fc * 0.22 * u;
        hy = 5 * u;
        L = [-6 + fc * 10 * u, 4 - 14 * u];
        hd = 1;
      }
    }
    if (a === 1) Rr = [14, -30 * k];
    if (a === 3 || a === 5) {
      L = [-24, -12 * k];
      Rr = [24, -12 * k];
    }
    if (a === 2) {
      lean = sin(e.at * 9) * 0.2;
      L = [-20, -6 + sin(e.at * 9) * 10];
      Rr = [20, -6 - sin(e.at * 9) * 10];
    }
    if (a === 6) {
      Rr = [cos(e.aux) * 26, sin(e.aux) * 20 - 4];
      lean = cos(e.aux) * 0.15;
      hd = 2;
    }
    if (a === 7) {
      L = [-18, -20 * k];
      Rr = [18, 4];
      hd = 2;
    }
    if (a === 20) {
      y += 8;
      lean = -0.3 + sin(e.t * 2) * 0.05;
      hy = 6;
      L = [-14, 20];
      Rr = [16, 22];
      hd = 1;
    }
    if (a === 3 || a === 1) hd = 2;
    arm(x + L[0], y + L[1], -1);
    G.draw(c, 'rootruin_abel', e.t * 3, x, y, {
      ...fl,
      rot: lean * 0.4 || 0.0001,
      sy: a === 20 ? 0.9 : 0,
      sx: a === 20 ? 1 : 0,
    });
    G.draw(c, 'rootruin_abel_hat', hd, x + lean * 40, y - 37 + hy, { ...fl, rot: lean || 0.0001 });
    arm(x + Rr[0], y + Rr[1], 1);
    const lx = x + Rr[0];
    const ly = y + Rr[1] + 8;
    const p = G.pen(c);
    const hot = ph === 2 || a === 1;
    p.line(lx, ly - 7, lx, ly - 3, '#0b0910', 3);
    p(lx - 6, ly - 4, 12, 14, '#0b0910');
    p(lx - 5, ly - 3, 10, 12, '#3a3d44');
    p(lx - 5, ly - 3, 10, 2, '#5c5f66');
    p(lx - 5, ly + 7, 10, 2, '#262a33');
    p(lx - 5, ly - 3, 1, 11, '#8e9299');
    p(lx - 3, ly, 6, 6, '#7a2f1a');
    p(lx - 2, ly + 1, 4, 5, hot ? '#f0b850' : '#d8702c');
    p(lx - 1, ly + 3, 2, 2, '#f0d8a0');
    p(lx - 3, ly - 6, 5, 3, '#5c5f66');
    p(lx - 3, ly - 6, 1, 3, '#8e9299');
    G.glow(c, lx, ly + 3, hot ? 40 : 26, '#ff9a3c', 0.5);
    if (G.frame % (hot ? 4 : 9) === 0) {
      G.part({
        x: lx - 2,
        y: ly - 8,
        vx: Math.random() * 12 - 6,
        vy: -18,
        life: 1.3,
        col: '#d8ccbc',
        size: 3,
        drag: 0.6,
      });
    }
    if (a === 20) dizzy(c, e, y - 54, 18);
  };
  const HEX = (R, per) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      const b = a + PI / 3;
      for (let j = 0; j < per; j++) {
        pts.push([G.lerp(cos(a), cos(b), j / per) * R, G.lerp(sin(a), sin(b), j / per) * R]);
      }
    }
    return pts;
  };
  /** hexagonal wavefront: speeds vary so the ring stays a perfect hexagon; sides skip/skip2 are left open */
  G.rpc.f1_hexring = b => {
    const { per, skip, skip2, ...B } = b;
    for (let i = 0; i < 6 * per; i++) {
      const s = floor(i / per);
      const u = ((i % per) + 0.5) / per;
      if (s === skip || s === skip2) continue;
      const X = 1 - u * 0.5;
      const Y = sin(PI / 3) * u;
      G.rpc.shot('e', { ...B, a: b.a + (s * PI) / 3 + Math.atan2(Y, X), s: b.s * Math.hypot(X, Y) });
    }
  };

  // anim (new): 6 swinging the lantern (aux angle), 7 directing the swarm
  // the swarm: one unhittable enemy drawn as many bees. aux 0 calm, 1 angry, 2 scattered, 3 open hand, 4 closing hand, 5 spear (aux2 angle)
  const HAND = [
    [-12, 6],
    [-6, 10],
    [0, 12],
    [6, 10],
    [12, 5],
    [-10, 0],
    [0, 4],
    [10, 0],
    [-15, -8],
    [-17, -15],
    [-18, -21],
    [-6, -10],
    [-7, -18],
    [-8, -26],
    [2, -11],
    [2, -20],
    [2, -29],
    [10, -9],
    [11, -17],
    [13, -25],
    [18, 0],
    [23, -5],
    [27, -11],
    [-4, 0],
    [5, -2],
    [0, -4],
  ];
  const handBees = (c, x, y, t, k, ang) => {
    c.globalAlpha = 0.3;
    HAND.forEach(([a, b]) => {
      const q = k ? 0.62 : 1;
      const cy = k ? (b < -8 ? b * -0.25 + 2 : b * 0.8) : b;
      G.pen(c).disc(x + a * q * 1.25 + 2, y + cy * q * 1.25 + 1, 5, '#7a2410');
    });
    c.globalAlpha = 1;
    HAND.forEach(([a, b], i) => {
      const q = k ? 0.62 : 1;
      const cy = k ? (b < -8 ? b * -0.25 + 2 : b * 0.8) : b;
      const X = x + a * q * 1.25 + sin(t * 13 + i) * 1.6;
      const Y = y + cy * q * 1.25 + cos(t * 11 + i * 2) * 1.6;
      for (const d of [0, 1]) {
        G.draw(c, 'rootruin_bee', (ang ? 2 : 0) + (((G.frame + i) >> 1) & 1), X + d * 4, Y + d * 3, { sx: 1.3 });
      }
    });
  };
  E('rootruin_swarm', {
    name: 'The Swarm',
    hp: 999,
    r: 9,
    speed: 60,
    cost: 0,
    minor: true,
    fly: true,
    touch: 0,
    heavy: true,
    noShadow: true,
    drawHidden: true,
    light: 40,
    color: '#ffc83a',
    immune: ['stun', 'slow', 'burn', 'poison'],
    init(e) {
      e.flags |= HID | INV;
      e.va = G.R.range(0, TAU);
    },
    draw(c, e) {
      const m = e.aux | 0;
      const P = G.pen(c);
      if (m === 3 || m === 4) {
        P.ell(e.x, e.y + 26, 20, 8, 'rgba(0,0,0,.4)');
        if (!Object.values(HOLDS).some(h => h.e === e.id)) handBees(c, e.x, e.y, e.t, m === 4, 1);
        return;
      }
      if (m === 5) {
        const a = e.aux2;
        const cs = cos(a);
        const sn = sin(a);
        for (let i = 0; i < 30; i++) {
          const u = i / 30;
          const w = u > 0.7 ? (1 - u) * 26 : 3;
          const d = (u - 0.5) * 74;
          const o = ((((i * 7) % 5) - 2) / 2) * w + sin(e.t * 20 + i);
          G.draw(c, 'rootruin_bee', 2 + (((G.frame + i) >> 1) & 1), e.x + cs * d - sn * o, e.y + sn * d + cs * o, {
            sx: u > 0.7 ? 1.4 : 1.15,
          });
        }
        return;
      }
      const R = [15, 11, 30][m];
      const sp = [2.2, 6, 3][m];
      const n = 26;
      P.ell(e.x, e.y + 12, 12, 4, 'rgba(0,0,0,.25)');
      if (m === 1) {
        c.globalAlpha = 0.16;
        P.disc(e.x, e.y, 14, '#ff5a2a');
        c.globalAlpha = 1;
      }
      for (let i = 0; i < n; i++) {
        const a = e.t * sp * (0.7 + (i % 5) * 0.13) + i * 2.4;
        const r = R * (0.35 + 0.65 * abs(sin(i * 1.7 + e.t * (1 + (i % 3) * 0.4))));
        G.draw(
          c,
          'rootruin_bee',
          (m === 1 ? 2 : 0) + (((G.frame + i) >> 1) & 1),
          e.x + cos(a) * r * 1.15,
          e.y + sin(a * 1.13) * r * 0.85,
        );
      }
      if (m === 1 && G.frame % 20 < 10) G.text(c, '!', e.x, e.y - 26, '#ff8a4a', 'c');
    },
    think(e, dt) {
      listen();
      const k = e.data;
      const b = G.enemy(e.parent);
      if (!b || b.dead) return;
      if (k.form) return;
      k.daze = max(0, (k.daze || 0) - dt);
      let who = null;
      let bt = G.time - 1.3;
      if (!k.daze) {
        for (const p of G.alive()) {
          if (noise[p.id] > bt && !p.stealth && !HOLDS[p.id]) {
            bt = noise[p.id];
            who = p;
          }
        }
      }
      if (who && who.id !== k.who) {
        const old = G.player(k.who);
        if (old && G.alive().includes(old) && G.time - k.sw < 0.6) {
          who = old;
        } else {
          k.sw = G.time;
          k.who = who.id;
        }
      }
      if (!who) k.who = 0;
      const mode = k.daze ? 2 : who ? 1 : 0;
      if (mode === 1 && e.aux !== 1) G.castSfx('whisper', e.x, e.y);
      e.aux = mode;
      const D = G.dist(e.x, e.y, b.x, b.y - 10);
      const i = k.i || 0;
      let tx, ty, sp, tr;
      if (mode === 1) {
        tx = who.x;
        ty = who.y - 3;
        sp = 54 + b.data.phase * 5;
        tr = 2.9;
      } else {
        const a = e.t * 0.8 + i * PI;
        tx = b.x + cos(a) * 54;
        ty = b.y - 6 + sin(a) * 34;
        sp = 66;
        tr = 4;
        if (D < 70) k.armed = false;
      }
      e.va = G.turn(e.va, G.ang(e.x, e.y, tx, ty), tr * dt);
      const s = sp * min(1, 0.25 + G.dist(e.x, e.y, tx, ty) / 16);
      e.x += cos(e.va) * s * dt;
      e.y += sin(e.va) * s * dt;
      G.clampRoom(e);
      if (mode !== 1) return;
      if (D > 78) k.armed = true;
      if (k.armed && D < 26 && !(b.flags & HID) && stagger(b, 3.4, '#ffc83a')) {
        G.castSfx('hurt', b.x, b.y);
        for (const q of swarms(b)) {
          q.data.daze = 4.6;
          q.data.armed = false;
        }
        return;
      }
      const nr = G.alive().find(p => G.dist(p.x, p.y - 3, e.x, e.y) < 11 && !(p.dashT > 0));
      if (!nr) {
        k.nt = 0;
      } else if (!k.nt) k.nt = G.time;
      // a brush is forgiven; settling on you is not
      for (const p of nr && G.time - k.nt > 0.15 ? [nr] : []) {
        k.nt = 0;
        k.daze = 2.4;
        k.armed = false;
        G.damagePlayer(p, 1, 'the choir', e.va);
        return;
      }
    },
  });
  const swarms = e => kidsOf(e).filter(k => k.type === 'rootruin_swarm');
  E('rootruin_bumble', {
    name: 'Hive Wasp',
    hp: 6,
    speed: 58,
    r: 5,
    cost: 0,
    minor: true,
    fly: true,
    sh: 9,
    color: '#ffc83a',
    draw(c, e, o) {
      G.draw(c, 'rootruin_bumble', G.frame >> 1, e.x, e.y - 2 + sin(e.t * 9) * 2, o);
    },
    think(e, dt) {
      const p = tgt(e);
      G.ai.go(e, G.ang(e.x, e.y, p.x, p.y - 3) + sin(e.t * 4 + e.id) * 0.8, e.speed, dt);
    },
  });

  G.paint(
    'rootruin_hive',
    27,
    28,
    2,
    (px, f) => {
      for (let y = 0; y < 27; y++) {
        const w = 12.6 * Math.sqrt(max(0, 1 - ((y - 14) / 13.6) ** 2));
        const b = floor(y / 4) & 1;
        px(13.5 - w, y, w * 2, 1, b ? '#c8862a' : '#e0a43c');
        px(13.5 - w, y, w * 0.6, 1, b ? '#e8ac4a' : '#ffd070');
        px(13.5 + w * 0.5, y, w * 0.5, 1, b ? '#8a5418' : '#a86c22');
      }
      px.ell(14, 17, 4.6, 4, '#3a1c10');
      px.ell(14, 18, 3, 2.4, '#ffb52a');
      px(11, 0, 5, 2, '#5a4022');
      if (f) {
        px.line(5, 8, 10, 14, '#4a2810');
        px.line(10, 14, 7, 20, '#4a2810');
        px.line(20, 7, 18, 13, '#4a2810');
      }
    },
    { oy: 21 },
  );
  G.objTypes.rootruin_hive = {
    r: 11,
    solid: true,
    blockShot: true,
    light: 48,
    init(o) {
      o.hp = 7;
    },
    draw(c, o) {
      G.pen(c).ell(o.dx, o.dy + 5, 14, 5, 'rgba(0,0,0,.4)');
      const j = o.t - (o.kt == null ? -9 : o.kt);
      G.draw(c, 'rootruin_hive', o.s.b ? 1 : 0, o.dx + (j < 0.2 ? sin(j * 90) * 2 : 0), o.dy, {
        sx: 1 + sin(o.t * 6) * 0.03,
        sy: 1 - sin(o.t * 6) * 0.03,
      });
      if (G.frame % 9 === 0) {
        G.part({
          x: o.dx + Math.random() * 20 - 10,
          y: o.dy - 14,
          vx: Math.random() * 30 - 15,
          vy: -14,
          life: 0.7,
          col: '#ffd45a',
        });
      }
    },
    onState(o, p) {
      if (p.h != null) o.kt = o.t;
    },
    onShot(o) {
      if (G.time < (o.cd || 0) || o.dead) return;
      o.cd = G.time + 0.1;
      if (--o.hp <= 0) {
        o.dead = true;
        G.castFx('f1_bits', o.x, o.y - 6, { c: ['#ffd070', '#c8862a', '#8a5418'] });
        G.castSfx('crumble', o.x, o.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: o.x,
          y: o.y,
          r: 26,
          delay: 0.3,
          active: 5,
          dmg: 0,
          slowMul: 0.55,
          style: 'poison',
          color: '#ffb52a',
          src: 'a hive',
        });
        G.delObj(o);
      } else {
        G.setObj(o, { h: o.hp, b: o.hp < 4 ? 1 : 0 });
      }
    },
    update(o, dt) {
      const e = o.own;
      if (!e || e.dead) return;
      o.sp = (o.sp == null ? 1 : o.sp) - dt;
      if (o.sp <= 0) {
        o.sp = 2.1;
        if (G.enemyList.filter(q => q.type === 'rootruin_bumble').length < 6) {
          const b = G.spawnEnemy('rootruin_bumble', o.x, o.y + 15, { room: e.room, owner: e.id });
          if (b) b.spawnT = 0.25;
        }
      }
    },
  };
  AK.lob = {
    tick(a) {
      if (!a.ld && a.t >= a.tf) {
        a.ld = 1;
        G.fx('f1_quake', a.x1, a.y1, { n: 5 });
        G.sfx('stomp', a.x1, a.y1);
      }
    },
    hit(a, p) {
      if (a.t >= a.tf && a.t < a.tf + 0.1 && G.dist(p.x, p.y, a.x1, a.y1) < 21) {
        return { ang: G.ang(a.x1, a.y1, p.x, p.y), kb: 130 };
      }
    },
    draw(c, a) {
      if (a.t > a.tf) return;
      const k = a.t / a.tf;
      c.globalAlpha = 0.4;
      G.pen(c).ell(a.x1, a.y1, 21, 14, '#ff2a4a');
      G.pen(c).ell(a.x1, a.y1, 21 * k, 14 * k, '#000');
    },
    over(c, a) {
      if (a.t > a.tf) return;
      const k = a.t / a.tf;
      G.draw(c, a.spr, 0, G.lerp(a.x, a.x1, k), G.lerp(a.y, a.y1, k) - sin(k * PI) * 60, { rot: a.t * 7 });
    },
  };
  AK.snag = {
    hit(a, p) {
      if (G.dist(p.x, p.y - 3, a.x, a.y) < a.r) return { grab: 1 };
    },
  };
  const AQ = {
    // backs away, always facing you, trailing smoke
    *back(e, s, want = 128) {
      G.setAnim(e, 0);
      let c = 0;
      let d = G.R.pick([-1, 1]);
      yield* hold(s, dt => {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y);
        const D = G.dist(e.x, e.y, p.x, p.y);
        const b = D < want - 15 ? a + d * 0.7 : D > want + 40 ? a + PI : a + d * 1.57;
        const v = D < want - 15 ? 74 : 44;
        const x = e.x;
        const y = e.y;
        e.x += cos(b) * v * dt;
        e.y += sin(b) * v * dt;
        const q = keep(e, e.x, e.y, 30);
        if (abs(q.x - e.x) + abs(q.y - e.y) > 0.2) d = -d;
        e.x = q.x;
        e.y = q.y;
        e.face = p.x > e.x ? 1 : -1;
        c += dt;
        if (c > 0.3) {
          c = 0;
          G.castFx('smoke', e.x - 6, e.y + 12, { n: 5, color: '#b8a898' });
        }
      });
    },
    form(s, m, a = 0) {
      s.data.form = m;
      s.aux = m;
      s.aux2 = G.r2(a);
      s.data.armed = false;
    },
    free(s, daze = 1.6) {
      if (!s) return;
      s.data.form = 0;
      s.data.daze = daze;
      s.aux = 2;
      s.aux2 = 0;
    },
    // 1. The hand: hangs over you, then closes
    *hand(e, ph) {
      const s = swarms(e)[0];
      if (!s) return;
      for (let i = 0; i < 1 + (ph > 0); i++) {
        G.setAnim(e, 7);
        AQ.form(s, 3);
        G.castSfx('whisper', s.x, s.y);
        let c = 0;
        yield* hold(i ? 1.15 : 1.6, (dt, t) => {
          const p = tgt(s);
          const D = G.dist(s.x, s.y, p.x, p.y - 26);
          const a = G.ang(s.x, s.y, p.x, p.y - 26);
          const v = min(D, (128 + ph * 10) * dt);
          s.x += cos(a) * v;
          s.y += sin(a) * v;
        });
        const x = s.x;
        const y = s.y + 24;
        st(e, { shape: 'circle', x, y, r: 23, delay: 0.5, active: 0.01, dmg: 0, style: 'slash' });
        yield 0.5;
        s.aux = 4;
        s.y = y - 4;
        G.castSfx('stomp', x, y);
        G.castFx('f1_quake', x, y, { n: 4, c: ['#ffc83a', '#ff7a2a'] });
        const id = act(e, 'snag', { x, y, r: 22, dur: 0.15 });
        const pid = yield* catchBy(id, 0.4);
        if (pid != null) {
          const w = grab(e, pid, { e: s.id, b: e.id, k: 'hand', dur: 1.9, dmg: 2 }, 30);
          let r;
          while (!(r = w.next()).done) {
            const a = G.ang(s.x, s.y, e.x, e.y - 30);
            s.x += cos(a) * 46 * G.DT;
            s.y += sin(a) * 46 * G.DT;
            yield 0;
          }
          AQ.free(s, 2.2);
          if (r.value !== 'end') {
            G.setAnim(e, 20);
            yield 1.6;
          } else {
            yield 0.5;
          }
          return;
        }
      }
      AQ.free(s);
      yield* AQ.back(e, 0.8);
    },
    // 2. The spear: lines up, goes through
    *spear(e, ph) {
      const S = swarms(e);
      if (!S.length) return;
      G.setAnim(e, 7);
      for (let i = 0; i < 3 + ph; i++) {
        const s = S[i % S.length];
        const p = tgt(e);
        const a = G.r2(i ? G.ang(s.x, s.y, p.x, p.y - 3) : G.ang(e.x, e.y, p.x, p.y));
        const z = keep(e, p.x - cos(a) * 118, p.y - sin(a) * 118, 12);
        AQ.form(s, 5, a);
        G.castSfx('whisper', s.x, s.y);
        yield* runTo(s, z.x, z.y, 0.32);
        const p2 = tgt(e);
        const b = G.r2(G.ang(s.x, s.y, p2.x, p2.y - 3));
        s.aux2 = b;
        const D = i ? 0.52 : 0.75;
        st(e, {
          shape: 'line',
          x: s.x,
          y: s.y,
          ang: b,
          len: 270,
          w: 14,
          delay: D + 0.06,
          active: 0.14,
          style: 'slash',
          kb: 120,
          sfx: 'arrow',
        });
        yield D;
        const q = keep(e, s.x + cos(b) * 236, s.y + sin(b) * 236, 6);
        yield* runTo(s, q.x, q.y, 0.2);
        G.castFx('dust', s.x, s.y);
        yield 0.12;
        if (i % 2) yield* AQ.back(e, 0.3);
        G.setAnim(e, 7);
      }
      for (const s of S) AQ.free(s);
      yield* AQ.back(e, 0.9);
    },
    // 3. The wall: they go round by the edges and come back as one thing with two holes
    *wall(e, ph) {
      const q = rm(e);
      const S = swarms(e);
      G.setAnim(e, 7);
      G.castSfx('summon', e.x, e.y);
      for (const s of S) AQ.free(s, 5);
      for (let i = 0; i < 2 + (ph > 1); i++) {
        const d = i ? G.R.i(0, 3) : G.R.i(0, 1) * 2;
        const h = d % 2 === 0;
        const lo = h ? q.y0 : q.x0;
        const hi = h ? q.y1 : q.x1;
        const v = 84 + ph * 6;
        const g = G.R.range(lo + 40, (lo + hi) / 2 - 34);
        act(e, 'tide', {
          skin: 1,
          d,
          box: boxOf(e),
          v,
          gaps: [g, g + (hi - lo) / 2],
          gw: 21,
          tw: 1.1,
          dur: 1.1 + (h ? q.w : q.h) / v,
          sfx: 'whisper',
        });
        yield 0.6;
        yield* AQ.back(e, 1.5);
        yield* AQ.swing(e, 0.7);
        yield* AQ.back(e, 0.6);
      }
      yield 1;
    },
    // 4. The hive: break it or live with it
    *hive(e, ph) {
      G.setAnim(e, 1);
      yield 0.6;
      const L = G.objs.filter(o => o.type === 'rootruin_hive');
      if (L.length > 1) return yield* AQ.spear(e, ph);
      for (let i = 0; i < 1 + (ph > 1); i++) {
        const p = tgt(e);
        const a = G.R.range(0, TAU);
        const z = keep(e, p.x + cos(a) * 44, p.y + sin(a) * 40, 26);
        G.setAnim(e, 3);
        act(e, 'lob', { spr: 'rootruin_hive', x: e.x, y: e.y - 30, x1: z.x, y1: z.y, tf: 0.95, dur: 1.1, sfx: 'dash' });
        yield 0.97;
        const o = G.addObj('rootruin_hive', z.x, z.y, {}, e.room);
        o.own = e;
        (e.data.obs = e.data.obs || []).push(o.id);
      }
      yield* AQ.back(e, 1.2);
      yield* AQ.comb(e, ph);
    },
    // 5. Gone. Three clouds; the one with a light in it has him
    *vanish(e, ph) {
      const q = rm(e);
      for (let r = 0; r < 1 + (ph > 1); r++) {
        G.setAnim(e, 1);
        act(e, 'smoke', { x: e.x, y: e.y, r: 34, dur: 1.3 });
        G.castSfx('steam', e.x, e.y);
        yield 0.45;
        e.flags |= HID;
        yield 0.45;
        const p = tgt(e);
        const a0 = G.R.range(0, TAU);
        const n = 3;
        const me = G.R.i(0, n - 1);
        const P = [];
        for (let i = 0; i < n; i++) {
          const a = a0 + (i * TAU) / n;
          P.push(keep(e, p.x + cos(a) * 62, p.y + sin(a) * 56, 28));
          act(e, 'smoke', { x: P[i].x, y: P[i].y, r: 26, dur: 1.9, lit: i === me ? 1 : undefined });
        }
        e.x = P[me].x;
        e.y = P[me].y;
        yield 1.15;
        e.flags &= ~HID;
        yield* AQ.swing(e, 0.6, 1);
        yield* AQ.back(e, 0.5);
      }
      yield 0.8;
    },
    *swing(e, D, fire) {
      const a = G.r2(G.ai.aim(e));
      lookAt(e);
      G.setAnim(e, 1);
      st(e, {
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 62,
        arc: 1.9,
        delay: D,
        style: 'fire',
        color: '#ff9a3c',
        sfx: 'fire',
        kb: 130,
      });
      yield D;
      e.aux = a;
      G.setAnim(e, 6);
      pt(e, 'fan', {
        k: 'rootruin_puff',
        x: e.x + cos(a) * 30,
        y: e.y + sin(a) * 26,
        n: 5,
        arc: 1.5,
        a,
        s: 92,
        acc: -46,
        min: 10,
        life: 3,
        sfx: 'eshoot',
      });
      yield 0.4;
    },
    // 6. The honeycomb he keeps under his coat, thrown as he goes
    *comb(e, ph) {
      for (let i = 0; i < 2 + (ph > 1); i++) {
        G.setAnim(e, 3);
        yield 0.4;
        const a = G.ai.aim(e);
        const n = 3;
        for (let j = 0; j < n; j++) {
          const b = a + (j - 1) * 0.72;
          shape(
            e,
            HEX(21, 3).map(([x, y]) => [x, y, b]),
            { k: 'rootruin_honey', x: e.x + cos(b) * 26, y: e.y - 8 + sin(b) * 26, s: 64, life: 7 },
          );
        }
        G.castSfx('eshootBig', e.x, e.y);
        yield* AQ.back(e, 0.9);
      }
    },
  };
  bossDef('rootruin_quill', {
    name: 'The Beekeeper',
    title: 'Whose Swarm Hears You',
    hp: 1250,
    speed: 34,
    r: 14,
    sh: 19,
    color: '#ffc83a',
    phases: [0.64, 0.32],
    rest: [1.6, 1.2, 0.9],
    draw: drawAbel,
    prowl: (e, s) => AQ.back(e, s),
    attacks: [
      [AQ.hand, AQ.spear, AQ.vanish, AQ.comb],
      [AQ.hive, AQ.wall, AQ.hand, AQ.spear, AQ.vanish],
      [AQ.wall, AQ.spear, AQ.hive, AQ.hand, AQ.vanish],
    ],
    tick(e, dt) {
      if (e.anim === 7) {
        const p = tgt(e);
        const a = G.ang(p.x, p.y, e.x, e.y) + 0.9 * sin(e.t * 0.5);
        const q = keep(e, e.x + cos(a) * 42 * dt, e.y + sin(a) * 42 * dt, 30);
        e.x = q.x;
        e.y = q.y;
        e.face = p.x > e.x ? 1 : -1;
      }
    },
    setup(e) {
      e.anim = 5;
    },
    reset(e) {
      for (const s of swarms(e)) {
        if (s.data.form) AQ.free(s, 2);
      }
    },
    *intro(e) {
      G.setAnim(e, 0);
      yield 1.8;
      const s = G.spawnEnemy('rootruin_swarm', e.x + 30, e.y, { room: e.room, owner: e.id, data: { i: 0 } });
      if (s) s.spawnT = 0.3;
      G.setAnim(e, 1);
      G.castSfx('whisper', e.x, e.y);
      yield 0.9;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f1_ring', e.x, e.y, { r: 140, l: 0.7, c: '#ffc83a', w: 3 });
      yield 0.7;
    },
    *trans(e, ph) {
      const q = rm(e);
      act(e, 'smoke', { x: e.x, y: e.y, r: 34, dur: 1.2 });
      G.setAnim(e, 1);
      yield 0.5;
      e.flags |= HID;
      yield 0.5;
      e.x = q.cx;
      e.y = q.cy - 14;
      act(e, 'smoke', { x: e.x, y: e.y, r: 30, dur: 1 });
      yield 0.4;
      e.flags &= ~HID;
      e.aux2 = ph;
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f1_ring', e.x, e.y, { r: 180, l: 0.7, c: '#ffc83a', w: 3 });
      arena.undo(e);
      arena.set(
        e,
        patch(
          q,
          ph === 1
            ? [
                [0.16, 0.26],
                [0.84, 0.26],
                [0.16, 0.76],
                [0.84, 0.76],
              ]
            : [
                [0.12, 0.5],
                [0.88, 0.5],
              ],
          3,
          2,
        ),
        ph === 1 ? G.T.SPEC : G.T.HAZ,
      );
      if ((ph === 2 || G.players.length > 2) && swarms(e).length < 2) {
        G.spawnEnemy('rootruin_swarm', e.x - 30, e.y, { room: e.room, owner: e.id, data: { i: 1 } });
      }
      yield 0.8;
    },
    fin(e) {
      dropObs(e, ['#ffd070', '#c8862a']);
    },
  });

  // ============================================================ themes
  const tiles = (id, haz, spec) => ({
    floor: id + '_floor',
    wallTop: id + '_top',
    wallFace: id + '_face',
    pit: id + '_pit',
    low: id + '_low',
    crack: id + '_crack',
    door: id + '_door',
    haz,
    spec,
  });
  Object.assign(G.themes, {
    bonecrypt: {
      id: 'bonecrypt',
      coverMin: 0.6,
      name: 'Bonecrypt',
      subtitle: 'The dead do not lie still here.',
      floor: 1,
      f1: true,
      fixEvery: 6,
      void: '#0a0710',
      edge: 'rgba(190,150,210,.2)',
      dark: 0.48,
      darkCol: '#0a0418',
      sight: 104,
      tiles: tiles('bonecrypt', 'bonecrypt_spikes', 'bonecrypt_grave'),
      decor: bonecryptDecor,
      decorDensity: 11,
      props: [
        { type: 'bonecrypt_urn', weight: 5 },
        { type: 'bonecrypt_brazier', weight: 2 },
        { type: 'bonecrypt_tomb', weight: 2 },
      ],
      enemies: [
        'bonecrypt_rattler',
        'bonecrypt_candlewick',
        'bonecrypt_thurifer',
        'bonecrypt_sexton',
        'bonecrypt_pallbearer',
      ],
      boss: 'bonecrypt_maestro',
      bosses: ['bonecrypt_maestro', 'bonecrypt_ottoline'],
      miniboss: 'bonecrypt_ribald',
      hazardStyle: { haz: 0.8, spec: 0.5, pit: 0.35, low: 0.6 },
      music: { root: 45, scale: 'harmonic', bpm: 96, mood: 'crypt' },
      lights: fixLights(56),
      ...M.bonecrypt,
    },
    sewers: {
      id: 'sewers',
      coverMin: 0.56,
      name: 'Drowned Sewers',
      subtitle: 'Something large moves under the water.',
      floor: 1,
      f1: true,
      fixEvery: 6,
      void: '#030e0d',
      edge: 'rgba(110,220,190,.2)',
      dark: 0.38,
      darkCol: '#01100f',
      sight: 116,
      tiles: tiles('sewers', 'sewers_toxic', 'sewers_current'),
      specDir: true,
      decor: sewersDecor,
      decorDensity: 11,
      props: [
        { type: 'sewers_barrel', weight: 5 },
        { type: 'sewers_jar', weight: 3 },
        { type: 'sewers_valve', weight: 1 },
      ],
      enemies: ['sewers_ratling', 'sewers_gulper', 'sewers_slurry', 'sewers_brolly', 'sewers_manhole'],
      boss: 'sewers_toadking',
      bosses: ['sewers_toadking', 'sewers_sluice'],
      miniboss: 'sewers_siphon',
      hazardStyle: { haz: 0.55, spec: 0.9, pit: 0.3, low: 0.45 },
      music: { root: 43, scale: 'dorian', bpm: 104, mood: 'drip' },
      lights: fixLights(44),
      ...M.sewers,
    },
    rootruin: {
      id: 'rootruin',
      coverMin: 0.5,
      name: 'Rootbound Ruins',
      subtitle: 'What grew over the walls is still hungry.',
      floor: 1,
      f1: true,
      fixEvery: 7,
      void: '#0a1006',
      edge: 'rgba(200,220,110,.22)',
      dark: 0.2,
      darkCol: '#120c02',
      sight: 150,
      tiles: tiles('rootruin', 'rootruin_snare', 'rootruin_sun'),
      decor: rootruinDecor,
      decorDensity: 16,
      props: [
        { type: 'rootruin_pot', weight: 5 },
        { type: 'rootruin_pillar', weight: 2 },
        { type: 'rootruin_bloom', weight: 2 },
      ],
      enemies: ['rootruin_cadet', 'rootruin_snapdragon', 'rootruin_rootcaller', 'rootruin_moth', 'rootruin_idol'],
      boss: 'rootruin_oakenhart',
      bosses: ['rootruin_oakenhart', 'rootruin_quill'],
      miniboss: 'rootruin_thistle',
      hazardStyle: { haz: 0.6, spec: 0.7, pit: 0.4, low: 0.7 },
      music: { root: 50, scale: 'lydian', bpm: 100, mood: 'crypt' },
      lights: fixLights(48),
      ...M.rootruin,
    },
  });
}

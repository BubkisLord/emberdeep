// Rootbound Ruins — tiles, props, bullets and scenery.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, floor } = Math;
  const kit = G.kits.floor1;
  const {
    ball,
    tile,
    vary,
    speck,
    hsh,
    enemyBullet,
    crackArt,
    decor,
    cover,
    SEASON,
    breakable,
    fixture,
    inView,
    spotInView,
    snares,
    drawCover,
    stillWall,
    M,
    carryActs,
  } = kit;

  cover('rootruin_cover', ['#566e2c', '#688634', '#7c9c3c'], ['#a8c850', '#4a6428', '#ffd45a', '#c8dc6a']);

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
  breakable('rootruin_pot', 'rootruin_pot', ['#d8924a', '#a8622e', '#6a3a20']);
  fixture('rootruin_bloom', 'rootruin_bloom', 70, 5, 3);
  G.objTypes.rootruin_pillar = {
    r: 8,
    solid: true,
    blockShot: true,
    draw: (c, o) => G.draw(c, 'rootruin_pillar', o.id, o.dx, o.dy),
  };
  const snareT = (x, y) => {
    const t = snares.get(x + ',' + y);
    return t == null ? 9 : G.time - t;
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
      for (const q of kit.FIX) {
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
  carryActs('rootruin');

  // used by the other files of this group
  Object.assign(kit, { rootruinDecor });
}

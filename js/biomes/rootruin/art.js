// Rootbound Ruins — tiles, props, bullets and scenery.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, floor } = Math;
  const kit = G.kits.floor1;
  const {
    ball,
    tile,

    speck,
    hsh,
    enemyBullet,
    crackArt,

    SEASON,
    breakable,
    fixture,
    inView,
    spotInView,
    snares,

    stillWall,
    M,
    carryActs,
  } = kit;

  tile('rootruin_pit', 3, (px, f, R) => {
    px(0, 0, 16, 16, '#080a05');
    px.line(R.i(0, 6), 0, R.i(4, 12), 15, '#171a0c');
    px.line(R.i(8, 14), 0, R.i(4, 12), 12, '#12160a');
    speck(px, R, 2, ['#3a4a1c']);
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
  Object.assign(kit, {});
}

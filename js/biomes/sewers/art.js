// Drowned Sewers — tiles, props, bullets and scenery.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, min, max, floor, PI } = Math;
  const kit = G.kits.floor1;
  const {
    ball,
    tile,
    vary,
    speck,
    enemyBullet,
    crackArt,
    decor,
    cover,
    breakable,
    fixture,
    inView,
    spotInView,
    drawCover,
    stillWall,
    M,
    carryActs,
  } = kit;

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
  cover('sewers_cover', ['#1c453c', '#235446', null], ['#3c7a44', '#4c8a48']);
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
  breakable('sewers_barrel', 'sewers_barrel', ['#a87848', '#7a5638', '#7c9a98']);
  breakable('sewers_jar', 'sewers_jar', ['#d8ff8a', '#58b8a4', '#d8fff0'], { light: 46, sfx: 'shatter', fps: 4 });
  fixture('sewers_valve', 'sewers_valve', 0, 7);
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
      if (G.frame % 7 === 0 && kit.drips.length < 24) {
        const s = spotInView();
        if (s) kit.drips.push({ x: s.x | 0, y: s.y | 0, t: 0 });
      }
      for (const d of kit.drips) d.t += dt;
      kit.drips = kit.drips.filter(d => d.t < 1.1);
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
      for (const q of kit.FIX) {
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
      for (const d of kit.drips) {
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
  carryActs('sewers');

  // used by the other files of this group
  Object.assign(kit, { sewersDecor });
}

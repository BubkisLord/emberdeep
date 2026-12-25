// Bonecrypt — tiles, props, bullets and scenery.
'use strict';
{
  const { sin, abs, min } = Math;
  const SPK = 2.8;
  const kit = G.kits.floor1;
  const {
    ball,
    tile,

    speck,
    hsh,
    enemyBullet,
    crackArt,

    breakable,
    fixture,
    inView,
    spotInView,
    snares,
    seenT,

    stillWall,
    M,
    carryActs,
  } = kit;

  tile('bonecrypt_pit', 3, (px, f, R) => {
    px(0, 0, 16, 16, '#08050e');
    speck(px, R, 4, ['#1c1030', '#281546']);
    px(R.i(0, 9), R.i(8, 14), 6, 1, '#1a0f2c');
  });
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
  // Old Mother Thistle: 0-3 trot, 4 pawing, 5 dazed

  // ============================================================ boss art
  // Maestro Ossifer: body + heads; arms and baton are drawn live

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
  breakable('bonecrypt_urn', 'bonecrypt_urn', ['#a886a4', '#75587e', '#4a3658']);
  fixture('bonecrypt_brazier', 'bonecrypt_brazier', 72, 6, 9);
  fixture('bonecrypt_tomb', 'bonecrypt_tomb', 0, 7);
  G.on('floor', f => {
    kit.FIX = [];
    kit.LIT = [];
    kit.drips = [];
    snares.clear();
    if (f.theme.floor !== 1 || !f.theme.f1) return;
    const every = f.theme.fixEvery;
    for (let y = 1; y < f.h - 1; y++) {
      for (let x = 1; x < f.w - 1; x++) {
        if (
          G.tile(x, y) === T.WALL &&
          G.tile(x, y + 1) === T.FLOOR &&
          G.tile(x - 1, y + 1) === T.FLOOR &&
          G.tile(x + 1, y + 1) === T.FLOOR &&
          hsh(x, y * 7) % every === 0 &&
          !kit.FIX.some(q => q.y === y && abs(q.x - x) < 3)
        ) {
          kit.FIX.push({ x, y, k: hsh(y, x) % 3 });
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
              !kit.FIX.some(q => q.x === x && abs(q.y - y) < 2)
            ) {
              kit.FIX.push({ x, y, k: hsh(y, x) % 3, g: d });
            }
          }
        }
      }
    }
  });
  const spikePhase = (x, y) => (G.time + ((((x >> 1) + (y >> 1)) & 1) * SPK) / 2) % SPK;
  const spikeFrame = k => (k < 1.45 ? 0 : k < 1.95 ? 1 : k < 2.02 ? 2 : k < 2.7 ? 3 : 2);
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
      if (G.frame % 5 === 0 && kit.FIX.length) {
        const q = kit.FIX[(Math.random() * kit.FIX.length) | 0];
        if (inView(q.x * 16, q.y * 16) && seenT(q.x, q.y)) {
          G.part({ x: q.x * 16 + 4 + Math.random() * 8, y: q.y * 16 + 3, vy: -12, life: 0.9, col: '#ffb84a' });
        }
      }
    },
    drawUnder(c) {
      for (const q of kit.FIX) {
        if (stillWall(q) && inView(q.x * 16, q.y * 16)) {
          const cx = q.x * 16 + 8 + (q.g || 0) * 3;
          G.draw(c, 'bonecrypt_candle', G.time * 7 + q.k, cx, q.y * 16 + 16);
          G.glow(c, cx, q.y * 16 + 14, 34, '#ff9a3c', 0.34 + 0.04 * sin(G.time * 9 + q.k * 2));
        }
      }
    },
  };
  carryActs('bonecrypt');

  // used by the other files of this group
  Object.assign(kit, {});
}

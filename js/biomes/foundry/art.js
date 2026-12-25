// Clockwork Foundry — tiles, props, bullets and scenery.
'use strict';
{
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const { NOOUT, ball, box, gearShape, kind, breakable } = kit;
  const shared = (G.kits.foundry = {});

  // =====================================================================================================
  //  CLOCKWORK FOUNDRY — brass on verdigris steel, white steam, belts that move you, vents on a timer
  // =====================================================================================================

  const BR = ['#6e3d18', '#b8782a', '#e8b04a', '#fff0b0'];
  const CU = ['#5e2618', '#a5492a', '#d97a48', '#ffc89a'];
  const HOT = ['#8a2410', '#e0561c', '#ffa53a', '#fff2b0'];
  G.paint(
    'foundry_pit',
    16,
    16,
    4,
    (px, f) => {
      px(0, 0, 16, 16, '#0a0706');
      if (f) {
        gearShape(px, f * 5, 14 - f * 2, 8, 9, f, ['#150e0a', '#1c130d', '#261a10', '#33220f'], 2);
      }
    },
    NOOUT,
  );
  G.paint(
    'foundry_vent',
    16,
    16,
    3,
    (px, f) => {
      px(1, 1, 14, 14, '#171c1e');
      px(1, 1, 14, 1, '#b8782a');
      px(1, 1, 1, 14, '#b8782a');
      px(1, 14, 14, 1, '#6e3d18');
      px(14, 1, 1, 14, '#6e3d18');
      const g = ['#0a0d0e', '#d8481c', '#fff2d0'][f];
      for (let i = 0; i < 4; i++) {
        px(3 + i * 3, 3, 2, 10, g);
        px(3 + i * 3, 3, 1, 10, ['#232b2e', '#ffa53a', '#ffffff'][f]);
      }
    },
    NOOUT,
  );
  G.paint(
    'foundry_belt',
    16,
    16,
    4,
    (px, f) => {
      px(0, 0, 16, 16, '#17191b');
      px(0, 0, 16, 2, '#b8782a');
      px(0, 0, 16, 1, '#e8b04a');
      px(0, 14, 16, 2, '#6e3d18');
      px(0, 14, 16, 1, '#b8782a');
      for (let k = -1; k < 3; k++) {
        const x = k * 8 + f * 2;
        for (let j = 0; j < 5; j++) {
          px(x + j, 3 + j, 3, 1, j < 1 ? '#6b7a45' : '#a9b85a');
          px(x + j, 12 - j, 3, 1, j < 1 ? '#6b7a45' : '#a9b85a');
        }
      }
      px(0, 2, 16, 1, '#0c0d0e');
      px(0, 13, 16, 1, '#0c0d0e');
    },
    { ...NOOUT, fps: 9 },
  );
  G.paint(
    'foundry_crack',
    16,
    16,
    1,
    px => {
      px.line(7, 1, 9, 5, '#160d08');
      px.line(9, 5, 5, 8, '#160d08');
      px.line(5, 8, 8, 13, '#160d08');
      px.line(9, 5, 13, 8, '#160d08');
      px(8, 5, 3, 2, '#160d08');
      px(10, 4, 1, 1, '#eef');
      px(4, 9, 2, 1, '#eef');
    },
    NOOUT,
  );
  G.paint(
    'foundry_door',
    16,
    16,
    1,
    px => {
      px(0, 0, 16, 16, '#2a1a10');
      for (let i = 0; i < 4; i++) {
        px(i * 4, 0, 3, 16, '#b8782a');
        px(i * 4, 0, 1, 16, '#e8b04a');
        px(i * 4 + 2, 0, 1, 16, '#6e3d18');
      }
      px(0, 6, 16, 4, '#3b444a');
      px(0, 6, 16, 1, '#66757a');
      ball(px, 8, 8, 3, 3, HOT);
    },
    NOOUT,
  );
  G.paint(
    'foundry_puff',
    12,
    12,
    3,
    (px, f) => {
      const r = [3, 4.5, 5.5][f];
      px.disc(6, 6, r, ['#ffffff', '#dfe9ea', '#a9b9bc'][f]);
      px.disc(5, 5, r * 0.6, '#ffffff');
      if (f === 2) px.disc(7, 7, 2, '#c4d2d4');
    },
    { outline: false },
  );
  G.paint(
    'foundry_shadowgear',
    144,
    144,
    1,
    px => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        px.line(72, 72, 72 + Math.cos(a) * 68, 72 + Math.sin(a) * 68, '#000', 13);
      }
      px.disc(72, 72, 56, '#000');
    },
    { outline: false },
  );
  {
    const s = G.sprites.foundry_shadowgear.frames[0];
    const x = s.getContext('2d');
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      G.pen(x).disc(72 + Math.cos(a) * 34, 72 + Math.sin(a) * 34, 13, '#000');
    }
    G.pen(x).disc(72, 72, 9, '#000');
  }
  // ---- props ----
  G.paint(
    'foundry_crate',
    16,
    18,
    1,
    px => {
      box(px, 1, 2, 14, 7, BR);
      px(1, 9, 14, 8, '#6e3d18');
      px(2, 9, 12, 7, '#935c22');
      px(1, 9, 14, 1, '#4a2a12');
      px.line(3, 10, 12, 15, '#b8782a', 2);
      px.line(12, 10, 3, 15, '#b8782a', 2);
      for (const x of [2, 13]) {
        px(x, 3, 1, 1, '#fff0b0');
        px(x, 15, 1, 1, '#e8b04a');
      }
    },
    { oy: 12 },
  );
  G.paint(
    'foundry_boiler',
    16,
    22,
    2,
    (px, f) => {
      ball(px, 8, 13, 7, 8, f ? HOT : CU);
      px(2, 9, 12, 1, '#e8b04a');
      px(2, 16, 12, 1, '#b8782a');
      px(6, 1, 4, 5, '#3b444a');
      px(6, 1, 1, 5, '#66757a');
      px(5, 0, 6, 2, '#66757a');
      px.disc(8, 13, 3, '#f2ead0');
      px.line(8, 13, f ? 10 : 6, 12, '#a02818');
      px(3, 20, 3, 2, '#1e2226');
      px(10, 20, 3, 2, '#1e2226');
    },
    { oy: 16 },
  );
  G.paint(
    'foundry_lamp',
    12,
    26,
    2,
    (px, f) => {
      px(5, 10, 2, 13, '#66757a');
      px(6, 10, 1, 13, '#3b444a');
      px(3, 22, 6, 2, '#3b444a');
      px(3, 22, 6, 1, '#66757a');
      px(2, 1, 8, 2, '#e8b04a');
      px(2, 9, 8, 2, '#b8782a');
      px(3, 3, 6, 6, '#ffa53a');
      px(4, 3 + f, 4, 5 - f, '#fff2b0');
      px(2, 3, 1, 6, '#6e3d18');
      px(9, 3, 1, 6, '#6e3d18');
    },
    { oy: 22 },
  );
  breakable('foundry_crate', {
    cols: ['#e8b04a', '#b8782a', '#55b098'],
    sfx: 'clink',
    draw: (c, q, x, y) => G.draw(c, 'foundry_crate', 0, x, y),
  });
  breakable('foundry_boiler', {
    hp: 3,
    cols: ['#fff', '#d97a48', '#e8b04a'],
    sfx: 'steam',
    loot: 0.15,
    draw: (c, q, x, y) => G.draw(c, 'foundry_boiler', q.s.hit >= 2 && G.time % 0.2 < 0.1 ? 1 : 0, x, y),
    tick(q) {
      if (q.s.hit && Math.random() < 0.12 * q.s.hit) {
        G.part({ x: q.x, y: q.y - 18, vx: Math.random() * 10 - 5, vy: -30, life: 0.6, col: '#e8f0f0', size: 2 });
      }
    },
    burst(q) {
      G.castFx('foundry_steam', q.x, q.y, { n: 14, r: 34 });
      G.strike({
        team: 'e',
        shape: 'circle',
        x: q.x,
        y: q.y,
        r: 34,
        delay: 0.45,
        dmg: 1,
        style: 'blast',
        color: '#eaf4f4',
        src: 'a bursting boiler',
      });
      G.start(
        (function* () {
          yield 0.45;
          for (const e of G.enemiesIn(q.x, q.y, 36)) {
            G.rpc.dmg(e.id, 30 * G.scale().hp, 120, G.ang(q.x, q.y, e.x, e.y), 0, 0);
          }
        })(),
      );
    },
  });
  G.objTypes.foundry_lamp = {
    r: 5,
    solid: true,
    light: 56,
    draw: (c, o) => G.draw(c, 'foundry_lamp', Math.sin(G.time * 13 + o.id) > 0.6 ? 1 : 0, o.dx, o.dy),
  };
  G.fxTypes.foundry_steam = (x, y, o) => {
    for (let i = 0; i < (o.n || 6); i++) {
      const a = Math.random() * TAU;
      const s = (o.r || 16) * 1.6 * Math.random();
      G.part({
        x: x + (Math.random() - 0.5) * 8,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - (o.up || 14),
        life: 0.5 + Math.random() * 0.5,
        shape: 'spr',
        spr: 'foundry_puff',
        f: (Math.random() * 3) | 0,
        drag: 2,
      });
    }
  };
  G.fxTypes.foundry_cogs = (x, y, o) =>
    G.burst(x, y, o.n || 8, ['#e8b04a', '#fff0b0', '#66757a'], 100, 0.6, { grav: 200, size: 2 });
  // ---- bullets ----
  kind(
    'foundry_cog',
    13,
    13,
    2,
    (px, f) => {
      px.disc(6.5, 6.5, 6, DARK);
      for (let i = 0; i < 6; i++) {
        const a = ((i + f * 0.5) / 6) * TAU;
        px(6 + Math.cos(a) * 4.4, 6 + Math.sin(a) * 4.4, 2, 2, '#ff8a2a');
      }
      px.disc(6.5, 6.5, 3.6, '#ffc04a');
      px.disc(6.5, 6.5, 2, '#fff6d0');
      px(6, 6, 1, 1, '#a04010');
    },
    { r: 3.6, fps: 8 },
  );
  kind(
    'foundry_rivet',
    11,
    7,
    1,
    px => {
      px(0, 1, 11, 5, DARK);
      px(1, 0, 8, 7, DARK);
      px(1, 2, 9, 3, '#ff6a2a');
      px(3, 1, 5, 5, '#ff9a3a');
      px(4, 2, 5, 3, '#fff0c0');
    },
    { r: 2.6, orient: true },
  );
  kind(
    'foundry_saw',
    21,
    21,
    2,
    (px, f) => {
      px.disc(10.5, 10.5, 10, DARK);
      for (let i = 0; i < 9; i++) {
        const a = ((i + f * 0.5) / 9) * TAU;
        px.line(10.5, 10.5, 10.5 + Math.cos(a) * 9, 10.5 + Math.sin(a) * 9, '#ff7a3a', 2);
      }
      px.disc(10.5, 10.5, 7, '#ffd8b0');
      px.disc(10.5, 10.5, 5, '#c8d4d4');
      px(8, 6, 3, 1, '#fff');
      px.disc(10.5, 10.5, 2, '#8a2410');
    },
    { r: 7, fps: 20 },
  );

  // used by the other files of this group
  Object.assign(shared, { BR, HOT });
}

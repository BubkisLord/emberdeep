// Emberforge — tiles, props, bullets and scenery.
'use strict';
{
  const PI = Math.PI;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, pg, ball, art, tile, speck, bk, dot, held, breakable } = kit;

  // ############################################################ EMBERFORGE ############################################################

  const B = ['#130e18', '#231b2a', '#3a2d40', '#5b485e'];
  const L = ['#8a1810', '#d83a10', '#ff8a1e', '#ffd84a', '#fff6c0'];
  const IR = ['#241f2e', '#453d55', '#716888', '#aca4bc', '#ebe7f2'];
  const LE = ['#2c1618', '#4a2822', '#6e3f2c'];
  const wav = (x, y, t) => {
    const k = PI / 32;
    return (
      sin(x * k * 2 + sin(y * k * 2 + t) * 1.4) +
      sin(y * k * 3 - t + sin(x * k * 2) * 1.7) +
      sin((x + y) * k * 2 + t) * 0.8 +
      sin((x * 3 - y * 2) * k + 2) * 0.6
    );
  };
  // ---------- tiles
  tile('forge_floor', 7, (px, f, x) => {
    const R = G.rng('ef' + f);
    px(0, 0, 16, 16, '#2c2432');
    px(0, 0, 16, 1, '#40354a');
    px(0, 0, 1, 16, '#382e41');
    px(0, 15, 16, 1, '#1a141f');
    px(15, 0, 1, 16, '#1f1825');
    speck(px, R, 7, ['#352b3c', '#251d2a'], 1);
    if (f === 1) {
      px(0, 7, 16, 1, '#1a141f');
      px(0, 8, 16, 1, '#382e41');
      px(9, 0, 1, 7, '#1a141f');
      px(4, 8, 1, 8, '#1a141f');
    }
    if (f === 2) {
      px.line(0, 11, 5, 9, '#5e1612');
      px.line(5, 9, 9, 11, '#8a1810');
      px.line(9, 11, 15, 8, '#5e1612');
      px(6, 10, 2, 1, '#d83a10');
      px.line(9, 11, 11, 15, '#5e1612');
    }
    if (f === 3) {
      px(2, 2, 12, 12, '#241d2a');
      px(3, 3, 10, 10, '#32293a');
      for (const [a, b] of [
        [3, 3],
        [12, 3],
        [3, 12],
        [12, 12],
      ])
        px(a, b, 1, 1, '#716888');
    }
    if (f === 4) {
      px.line(3, 3, 6, 6, '#1a141f');
      px.line(6, 6, 5, 11, '#1a141f');
      px.line(6, 6, 11, 5, '#1f1825');
      px(12, 11, 2, 1, '#1a141f');
    }
    if (f === 5) px.ell(9, 9, 4, 2, '#201924');
  });
  tile('forge_top', 3, (px, f) => {
    const R = G.rng('et' + f);
    px(0, 0, 16, 16, '#1b151f');
    speck(px, R, 8, ['#251d2a', '#130e18'], 0);
    if (f === 1) {
      px.line(2, 5, 8, 8, '#5e1612');
      px.line(8, 8, 13, 13, '#5e1612');
      px(7, 7, 2, 1, '#b02c10');
    }
    if (f === 2) {
      px(3, 3, 9, 1, '#2c2432');
      px(3, 3, 1, 9, '#2c2432');
    }
  });
  tile('forge_face', 4, (px, f) => {
    px(0, 0, 16, 16, '#0f0b13');
    for (let j = 0; j < 3; j++) {
      for (let i = -1; i < 2; i++) {
        const X = i * 8 + (j % 2 ? 4 : 0);
        const Y = 1 + j * 5;
        px(X, Y, 7, 4, '#4a3b4e');
        px(X, Y, 7, 1, '#715c74');
        px(X, Y + 3, 7, 1, '#33283a');
      }
    }
    px(0, 0, 16, 1, '#8b7290');
    if (f === 0) {
      for (let i = 0; i < 16; i += 8) px(i + 3, 5, 1, 1, '#ff8a1e');
    }
    if (f === 1) {
      px(4, 3, 8, 10, '#0f0b13');
      px(5, 4, 6, 8, '#d83a10');
      px(6, 7, 4, 5, '#ffd84a');
      for (let i = 5; i < 11; i += 2) px(i, 4, 1, 8, '#241f2e');
    } // furnace grate
    if (f === 2) {
      px(2, 0, 3, 16, '#716888');
      px(2, 0, 1, 16, '#aca4bc');
      px(1, 5, 5, 2, '#453d55');
      px(11, 2, 1, 9, '#aca4bc');
      px(10, 11, 3, 2, '#716888');
    }
    if (f === 3) {
      px.line(9, 0, 7, 6, '#ff8a1e');
      px.line(7, 6, 10, 15, '#ffd84a');
      px.line(10, 0, 8, 6, '#d83a10');
      px.line(8, 6, 11, 15, '#d83a10');
    }
    px(0, 14, 16, 2, '#241018');
    px(0, 15, 16, 1, '#5e1612');
  });
  tile('forge_pit', 2, (px, f) => {
    px(0, 0, 16, 16, '#080509');
    px(2 + f * 6, 10, 5, 1, '#3a0e10');
    px(9 - f * 5, 13, 4, 1, '#5e1612');
    px(12, 14, 2, 1, '#8a1810');
  });
  tile('forge_low', 2, (px, f, x) => {
    px(1, 14, 14, 2, '#130e18');
    if (!f) {
      px(3, 2, 10, 3, IR[3]);
      px(1, 2, 3, 2, IR[3]);
      px(12, 2, 3, 2, IR[2]);
      px(3, 2, 10, 1, IR[4]);
      px(3, 5, 10, 2, IR[1]);
      px(6, 7, 4, 4, IR[2]);
      px(4, 11, 8, 3, IR[1]);
      px(4, 11, 8, 1, IR[2]);
    } else {
      ball(x, 8, 9, 7, 6, B.concat('#7c6680'));
      px.line(4, 9, 8, 7, '#d83a10');
      px.line(8, 7, 11, 11, '#d83a10');
      px(8, 7, 1, 1, '#ffd84a');
    }
  });
  tile('forge_lava', 128, (px, f) => {
    const t = ((f >> 4) / 8) * TAU;
    const ox = (f & 3) * 16;
    const oy = ((f >> 2) & 3) * 16;
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++) {
        const v = wav(i + ox, j + oy, t);
        const a = Math.abs(v);
        px(
          i,
          j,
          1,
          1,
          a < 0.14
            ? '#fff0a0'
            : a < 0.36
              ? '#ffc83a'
              : a < 0.8
                ? '#ff9422'
                : a < 1.6
                  ? '#f26a18'
                  : v > 0
                    ? '#e04e14'
                    : '#c43a14',
        );
      }
    }
  });
  G.f3edges('forge_lava_e', ['#130e18', '#3a2d40', '#ffe07a'], '#3a2d40', '#2c2432');
  tile('forge_vent', 3, (px, f) => {
    px(0, 0, 16, 16, '#130e18');
    px(1, 1, 14, 14, '#453d55');
    px(1, 1, 14, 1, '#8a8298');
    px(1, 1, 1, 14, '#716888');
    px(3, 3, 10, 10, ['#1a1016', '#8a1810', '#ffc83a'][f]);
    for (let i = 3; i < 13; i += 3) {
      px(i, 3, 2, 10, '#5a5168');
      px(i, 3, 1, 10, '#8a8298');
    }
    if (f) {
      for (let i = 5; i < 13; i += 3) px(i, 3, 1, 10, ['', '#ff6a1a', '#fff6c0'][f]);
    }
  });
  tile('forge_crack', 1, px => {
    for (const [a, b, c, d] of [
      [7, 1, 8, 6],
      [8, 6, 4, 10],
      [8, 6, 12, 9],
      [4, 10, 5, 15],
      [12, 9, 11, 14],
    ]) {
      px.line(a, b, c, d, '#0a070c');
    }
    px(8, 6, 1, 2, '#ff8a1e');
    px(5, 11, 1, 1, '#d83a10');
  });
  tile('forge_door', 1, px => {
    px(0, 0, 16, 16, '#130e18');
    px(1, 0, 14, 16, '#453d55');
    for (let i = 1; i < 15; i += 4) {
      px(i, 0, 3, 16, '#716888');
      px(i, 0, 1, 16, '#aca4bc');
    }
    px(0, 3, 16, 2, '#241f2e');
    px(0, 11, 16, 2, '#241f2e');
    px(6, 6, 4, 4, '#ff8a1e');
    px(7, 7, 2, 2, '#fff6c0');
  });
  tile('forge_dec', 6, (px, f, x) => {
    if (f === 0) {
      px.ell(8, 9, 4, 2, '#4a3b4e');
      px(6, 8, 2, 1, '#716888');
      px(10, 11, 2, 1, '#4a3b4e');
    }
    if (f === 1) {
      px.line(4, 11, 11, 5, '#716888');
      px(10, 3, 3, 3, '#aca4bc');
    }
    if (f === 2) {
      for (let i = 0; i < 4; i++) {
        px(3 + i * 3, 8 + (i % 2), 2, 2, '#5b485e');
        px(3 + i * 3, 8 + (i % 2), 1, 1, '#aca4bc');
      }
    }
    if (f === 3) {
      px.ell(8, 9, 5, 3, '#1a141f');
      px.ell(7, 9, 2, 1, '#5e1612');
    }
    if (f === 4) {
      px(5, 8, 5, 3, '#453d55');
      px(5, 8, 5, 1, '#aca4bc');
      px(6, 9, 1, 1, '#130e18');
    }
    if (f === 5) {
      px(4, 6, 2, 6, '#aca4bc');
      px(4, 11, 6, 2, '#716888');
      px(9, 6, 2, 6, '#716888');
    }
  }); // horseshoe for a horse of alarming size
  // ---------- props
  art(
    'forge_fallsword',
    13,
    40,
    1,
    (px, f, x) => {
      pg(
        x,
        [
          [4, 8],
          [9, 8],
          [8, 34],
          [6.5, 40],
          [5, 34],
        ],
        ['#ff8a1e', '#ffd84a', '#fff6c0', '#fff'],
      );
      px(1, 7, 11, 2, IR[2]);
      px(5, 1, 3, 6, LE[2]);
      px(5, 0, 3, 2, IR[4]);
    },
    { oy: 36 },
  );
  art('forge_glob', 11, 11, 2, (px, f, x) => {
    ball(x, 5.5, 5.5, 5, 5, L);
    px(3 + f, 3, 2, 2, '#fff');
  });
  art(
    'forge_bubble',
    24,
    14,
    4,
    (px, f, x) => {
      const r = [3, 5, 8, 11][f];
      ball(x, 12, 12, r, r * 0.7, L);
      px(12 - r * 0.4, 12 - r * 0.5, 2, 1, '#fff');
    },
    { oy: 10, outline: false, rim: false },
  );
  art(
    'forge_bra',
    16,
    24,
    4,
    (px, f, x) => {
      px(3, 20, 3, 4, IR[1]);
      px(10, 20, 3, 4, IR[1]);
      pg(
        x,
        [
          [0, 11],
          [16, 11],
          [13, 20],
          [3, 20],
        ],
        IR,
      );
      px(3, 13, 2, 3, '#ff8a1e');
      px(7, 13, 2, 3, '#ff8a1e');
      px(11, 13, 2, 3, '#ff8a1e');
      const h = [9, 7, 10, 8][f];
      pg(
        x,
        [
          [2, 11],
          [4, 11 - h * 0.7],
          [7, 11 - h * 0.5],
          [8 + (f % 2), 11 - h],
          [11, 11 - h * 0.5],
          [13, 11 - h * 0.8],
          [14, 11],
        ],
        L,
      );
      pg(
        x,
        [
          [5, 11],
          [8, 11 - h * 0.5],
          [11, 11],
        ],
        '#fff6c0',
      );
    },
    { oy: 21, rim: false },
  );
  art(
    'forge_crate',
    16,
    16,
    2,
    (px, f, x) => {
      if (f) {
        px(1, 4, 14, 11, LE[1]);
        for (let i = 0; i < 3; i++) px(1, 5 + i * 4, 14, 1, LE[2]);
        px(3, 1, 3, 9, IR[3]);
        px(8, 0, 2, 9, IR[4]);
        px(11, 2, 3, 8, IR[2]);
        px(1, 7, 14, 1, IR[1]);
      } else {
        px(1, 2, 14, 13, LE[1]);
        px(1, 2, 14, 2, LE[2]);
        px(1, 13, 14, 2, LE[0]);
        px.line(3, 5, 12, 12, LE[2], 2);
        px(1, 2, 2, 13, IR[1]);
        px(13, 2, 2, 13, IR[1]);
      }
    },
    { oy: 12 },
  );
  art(
    'forge_keg',
    14,
    18,
    2,
    (px, f, x) => {
      ball(x, 7, 9, 6.5, 8.5, ['#5e1612', '#a02a18', '#d8482a', '#ff8a5a']);
      px(1, 4, 12, 2, IR[1]);
      px(1, 12, 12, 2, IR[1]);
      px(1, 4, 5, 1, IR[3]);
      px(5, 7, 4, 4, '#ffd84a');
      px(6, 8, 2, 2, '#130e18');
      px(6, 0, 2, 2, f ? '#fff6c0' : LE[2]);
      if (f) px(5, 0, 4, 1, '#ffd84a');
    },
    { oy: 14 },
  );
  breakable('forge_crate', 'forge_crate', ['#6e3f2c', '#4a2822', '#aca4bc'], { sfx: 'crumble', hp: 2 });
  G.objTypes.forge_keg = {
    r: 6,
    solid: true,
    blockShot: true,
    light(o) {
      return o.s.lit ? 40 : 0;
    },
    onShot(o) {
      if (o.lit) return;
      o.lit = 1;
      G.setObj(o, { lit: 1 });
      G.castSfx('fire', o.x, o.y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 38,
        delay: 0.8,
        dmg: 1,
        style: 'blast',
        kb: 140,
        sfx: 'explode',
        src: 'a powder keg',
      });
      G.start(
        (function* () {
          yield 0.82;
          for (const e of G.enemiesIn(o.x, o.y, 38)) {
            G.rpc.dmg(e.id, 34 * G.scale().hp, 120, G.ang(o.x, o.y, e.x, e.y), 0, 0);
          }
          for (const q of G.objs) {
            if (q !== o && q.type === 'forge_keg' && G.dist(q.x, q.y, o.x, o.y) < 44) {
              G.objTypes.forge_keg.onShot(q);
            }
          }
          G.delObj(o);
        })(),
      );
    },
    draw(c, o) {
      const l = o.s.lit;
      G.draw(c, 'forge_keg', l && G.frame % 8 < 4 ? 1 : 0, o.dx + (l ? (G.frame % 4 < 2 ? 1 : -1) : 0), o.dy, {
        flash: l && G.frame % 12 < 3,
      });
      if (l) {
        G.part({ x: o.dx, y: o.dy - 14, vx: rnd(-30, 30), vy: rnd(-40, -10), life: 0.3, col: '#ffd84a' });
      }
    },
  };
  G.objTypes.forge_brazier = {
    r: 6,
    solid: true,
    blockShot: false,
    light: 82,
    draw(c, o) {
      G.draw(c, 'forge_bra', G.time * 8 + o.id, o.dx, o.dy);
      G.glow(c, o.dx, o.dy - 12, 34, '#ff7a1a', 0.3);
      if (G.frame % 9 === 0) {
        G.part({ x: o.dx + rnd(-5, 5), y: o.dy - 16, vx: rnd(-6, 6), vy: -30, life: 0.8, col: '#ffb52a' });
      }
    },
  };
  // ---------- bullets
  bk('forge_ember', 7, 7, 2.4, dot(3.5, '#ff4a1a', '#ffd84a'), { n: 2, oc: '#1c0508' });
  bk(
    'forge_slag',
    12,
    12,
    4.2,
    (px, f, x) => {
      px.disc(6, 6, 6, '#ff3a1a');
      px.disc(6, 6, 4.2, '#ffb52a');
      px.disc(5 + f, 5, 2.2, '#fff6c0');
    },
    { n: 2, oc: '#1c0508', trail: '#ff7a1a' },
  );
  bk(
    'forge_wave',
    8,
    15,
    3.4,
    (px, f, x) => {
      pg(
        x,
        [
          [0, 0],
          [5, 2],
          [8, 7.5],
          [5, 13],
          [0, 15],
          [3, 7.5],
        ],
        '#ff5a1a',
      );
      pg(
        x,
        [
          [2, 2],
          [5, 4],
          [7, 7.5],
          [5, 11],
          [2, 13],
          [4, 7.5],
        ],
        '#ffd84a',
      );
      px(5, 5, 1, 5, '#fff');
    },
    { orient: true, oc: '#1c0508' },
  );
  const swd = (px, f, x) => {
    const h = f ? ['#ff7a1a', '#ffe08a', '#fff'] : ['#c02a10', '#ff8a1e', '#ffd84a'];
    pg(
      x,
      [
        [7, 1],
        [18, 1.5],
        [24, 4],
        [18, 6.5],
        [7, 7],
      ],
      h[0],
    );
    pg(
      x,
      [
        [8, 2],
        [18, 2.5],
        [22, 4],
        [18, 4],
        [8, 4],
      ],
      h[1],
    );
    px(9, 3, 9, 1, h[2]);
    px(5, 0, 2, 8, IR[3]);
    px(1, 3, 4, 2, LE[2]);
    px(0, 3, 1, 2, IR[4]);
  };
  bk('forge_sword', 24, 8, 3.2, swd, { orient: true, n: 2, oc: '#1c0508' });
  held('forge_sword');
  bk(
    'forge_bighammer',
    30,
    30,
    10,
    (px, f, x) => {
      px.line(3, 27, 18, 12, LE[2], 3);
      pg(
        x,
        [
          [13, 4],
          [19, 0],
          [30, 11],
          [26, 17],
        ],
        IR,
      );
      pg(
        x,
        [
          [15, 5],
          [19, 2],
          [22, 5],
          [18, 8],
        ],
        '#ffd84a',
      );
      px.line(20, 10, 26, 13, '#ff8a1e');
    },
    { spin: 14, oc: '#1c0508', trail: '#ff8a1e' },
  );
  // ---------- enemy art
  // Cinderling — a lump of coal with ambitions

  // Slag Slinger — a cook, technically

  // Bellowsback — inhales with its whole personality

  // Anvil Guard — brings the anvil to work

  // Apprentice Smith — still on probation

  art(
    'forge_anvil',
    20,
    13,
    1,
    (px, f, x) => {
      px(4, 0, 13, 4, IR[2]);
      px(0, 0, 5, 2, IR[2]);
      px(1, 0, 16, 1, IR[4]);
      px(7, 4, 7, 4, IR[1]);
      px(4, 8, 13, 5, IR[1]);
      px(4, 8, 13, 1, IR[2]);
    },
    { oy: 8 },
  );
}

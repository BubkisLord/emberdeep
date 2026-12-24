// Sandglass Tomb — tiles, props, bullets and scenery.
'use strict';
{
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, pg, ball, art, tile, speck, bk, dot, held, breakable } = kit;
  const SYM = 4;
  const shared = (G.kits.sands = {});

  // ############################################################ SANDGLASS TOMB ############################################################

  const SA = ['#6e4426', '#a06a38', '#cf9c54', '#ecc985', '#fff0c4'];
  const GO = ['#8a5210', '#d08a1a', '#ffc53a', '#ffef9a'];
  const TQ = ['#0e4a5c', '#148a8e', '#2fd0bc', '#a8ffe4'];
  const DK = ['#1c1026', '#38203e', '#5a3450', '#84506a'];
  // ---------- tiles
  const glyph = (px, x, y, k, c) => {
    [
      () => {
        px(x + 1, y, 3, 1, c);
        px(x, y + 1, 1, 2, c);
        px(x + 4, y + 1, 1, 2, c);
        px(x + 1, y + 3, 3, 1, c);
        px(x + 2, y + 1, 1, 2, c);
      },
      () => {
        px(x + 2, y, 1, 5, c);
        px(x, y + 1, 5, 1, c);
      },
      () => {
        for (let i = 0; i < 5; i++) px(x + i, y + 1 + (i % 2), 1, 1, c);
        for (let i = 0; i < 5; i++) px(x + i, y + 3 + (i % 2), 1, 1, c);
      },
      () => {
        px(x, y, 5, 1, c);
        px(x + 1, y + 1, 3, 1, c);
        px(x + 2, y + 2, 1, 1, c);
        px(x + 1, y + 3, 3, 1, c);
        px(x, y + 4, 5, 1, c);
      },
    ][k % 4]();
  };
  tile('sands_floor', 7, (px, f) => {
    const R = G.rng('sf' + f);
    px(0, 0, 16, 16, '#b98a4c');
    px(0, 0, 16, 1, '#d2a664');
    px(0, 0, 1, 16, '#c99b59');
    px(0, 15, 16, 1, '#93683a');
    px(15, 0, 1, 16, '#9d7140');
    speck(px, R, 6, ['#c39556', '#aa7c43'], 2);
    if (f === 1) {
      px(0, 7, 16, 1, '#93683a');
      px(0, 8, 16, 1, '#cc9f5e');
      px(8, 0, 1, 7, '#93683a');
    }
    if (f === 2) {
      px(3, 3, 10, 10, '#a87a42');
      px(3, 3, 10, 1, '#86602f');
      px(3, 3, 1, 10, '#86602f');
      glyph(px, 6, 6, 0, '#2a8c88');
    }
    if (f === 3) {
      for (let i = 0; i < 3; i++) {
        for (let q = 1; q < 15; q++) px(q, 4 + i * 4 + Math.round(sin(q * 0.5 + i) * 1), 1, 1, '#d8ae6c');
      }
    } // windblown ripples
    if (f === 4) {
      px.line(2, 3, 7, 6, '#86602f');
      px.line(7, 6, 9, 12, '#86602f');
      px.line(7, 6, 13, 5, '#93683a');
    }
    if (f === 5) {
      px.ell(11, 12, 4, 2, '#dcb473');
      px.ell(10, 11, 2, 1, '#ecc985');
    }
    if (f === 6) {
      px(3, 3, 10, 10, '#a87a42');
      px(3, 3, 10, 1, '#86602f');
      glyph(px, 6, 6, 3, '#86602f');
    }
  });
  tile('sands_top', 3, (px, f) => {
    const R = G.rng('st' + f);
    px(0, 0, 16, 16, '#7d5230');
    speck(px, R, 8, ['#8a5d38', '#6c4527'], 0);
    if (f === 1) {
      px(3, 3, 10, 10, '#6c4527');
      px(4, 4, 8, 8, '#7d5230');
    }
    if (f === 2) {
      for (let q = 1; q < 15; q++) px(q, 8 + Math.round(sin(q * 0.5)), 1, 1, '#946740');
    }
  });
  tile('sands_face', 4, (px, f) => {
    px(0, 0, 16, 16, '#d6a85e');
    px(0, 0, 16, 1, '#f6dc9c');
    px(0, 1, 16, 2, '#148a8e');
    for (let i = 0; i < 16; i += 4) px(i + 1, 1, 2, 2, '#2fd0bc');
    px(0, 3, 16, 1, '#8a5210');
    px(0, 13, 16, 1, '#8a5210');
    px(0, 14, 16, 2, '#5c3a24');
    for (let i = 0; i < 16; i += 4) px(i, 14, 2, 1, '#148a8e');
    if (f === 0) {
      px(7, 4, 1, 9, '#b98747');
      px(8, 4, 1, 9, '#e8c07a');
      glyph(px, 1, 6, 1, '#9a6a34');
      glyph(px, 10, 6, 2, '#9a6a34');
    }
    if (f === 1) {
      px(4, 4, 8, 9, '#b98747');
      px(5, 5, 6, 8, '#1c1026');
      px(7, 6, 2, 2, '#ffc53a');
      px(6, 8, 4, 5, '#148a8e');
      px(7, 9, 2, 3, '#ffc53a');
    } // niche with a small god
    if (f === 2) {
      glyph(px, 2, 6, 3, '#148a8e');
      glyph(px, 9, 6, 0, '#a8402a');
      px(1, 12, 14, 1, '#b98747');
    }
    if (f === 3) {
      for (let i = 0; i < 4; i++) {
        px(1 + i * 4, 4, 2, 9, '#e8c07a');
        px(3 + i * 4, 4, 1, 9, '#a8783e');
      }
    }
  });
  tile('sands_pit', 2, (px, f) => {
    px(0, 0, 16, 16, '#150a16');
    for (let i = 0; i < 3; i++) {
      px(2 + i * 5 + f * 2, 0, 1, 5 + ((i * 3 + f * 4) % 7), i % 2 ? '#a06a38' : '#6e4426');
    }
    px(5, 13, 6, 1, '#24121f');
  });
  tile('sands_low', 2, (px, f, x) => {
    px(1, 14, 14, 2, '#6e4426');
    if (!f) {
      px(2, 2, 12, 12, SA[2]);
      px(2, 2, 12, 3, SA[4]);
      px(2, 12, 12, 2, SA[1]);
      px(12, 5, 2, 9, SA[1]);
      glyph(px, 5, 7, 1, '#148a8e');
    } else {
      pg(
        x,
        [
          [3, 14],
          [4, 5],
          [12, 5],
          [13, 14],
        ],
        SA,
      );
      px(2, 2, 12, 4, SA[3]);
      px(2, 2, 12, 1, SA[4]);
      px(4, 3, 8, 1, '#148a8e');
      px.line(9, 6, 7, 11, SA[0]);
    }
  });
  tile('sands_qs', 128, (px, f) => {
    const t = ((f >> 4) / 8) * TAU;
    const ox = (f & 3) * 16;
    const oy = ((f >> 2) & 3) * 16;
    const k = PI / 32;
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++) {
        const x = i + ox;
        const y = j + oy;
        const v = sin(y * k * 8 + sin(x * k * 2 + t) * 1.5 + sin(x * k * 3 + y * k + 1) * 0.9 - t);
        px(
          i,
          j,
          1,
          1,
          v > 0.82 ? '#f2d58e' : v > 0.3 ? '#dcb066' : v > -0.5 ? '#cd9c50' : v > -0.88 ? '#b9873f' : '#9c6c30',
        );
      }
    }
  });
  G.f3edges('sands_qs_e', ['#7d5230', '#a87a42'], '#e8c07a', '#b98a4c');
  tile('sands_haz', 3, (px, f, x) => {
    px(0, 13, 16, 2, '#7d5230');
    for (const [X, h, w, l] of [
      [1, 9, 5, -1],
      [6, 13, 5, 1],
      [11, 8, 4, 1],
    ]) {
      pg(
        x,
        [
          [X, 14],
          [X + w / 2 + l * 2, 14 - h],
          [X + w, 14],
        ],
        ['#8a1c48', '#d8486e', '#ffc0b0', '#fff6e0'],
      );
    }
    px([3, 8, 13][f], [9, 4, 9][f], 1, 2, '#fff');
  }); // broken hourglass glass
  tile('sands_crack', 1, px => {
    for (const [a, b, c, d] of [
      [7, 1, 8, 6],
      [8, 6, 4, 10],
      [8, 6, 12, 9],
      [4, 10, 5, 15],
      [12, 9, 11, 14],
    ]) {
      px.line(a, b, c, d, '#4a2c18');
    }
    px(9, 5, 1, 1, '#fff0c4');
  });
  tile('sands_door', 1, px => {
    px(0, 0, 16, 16, '#5c3a24');
    px(1, 0, 14, 16, '#cf9c54');
    px(1, 0, 14, 2, '#fff0c4');
    px(7, 2, 2, 14, '#6e4426');
    px(1, 6, 14, 3, '#148a8e');
    px(1, 6, 14, 1, '#2fd0bc');
    px(5, 4, 6, 7, '#ffc53a');
    px(6, 5, 4, 5, '#8a5210');
    px(7, 6, 2, 3, '#a8ffe4');
  });
  tile('sands_dec', 6, (px, f, x) => {
    if (f === 0) {
      px.ell(8, 9, 5, 3, '#dcb473');
      px.ell(7, 8, 3, 1.5, '#ecc985');
    }
    if (f === 1) {
      px(4, 8, 6, 4, '#a06a38');
      px(4, 8, 6, 1, '#ecc985');
      px(9, 11, 4, 2, '#148a8e');
    }
    if (f === 2) {
      px(6, 5, 5, 4, '#fff0c4');
      px(7, 6, 1, 1, '#38203e');
      px(9, 6, 1, 1, '#38203e');
      px(7, 9, 3, 1, '#ecc985');
      px(3, 11, 6, 1, '#ecc985');
    }
    if (f === 3) {
      for (const [a, b] of [
        [4, 5],
        [9, 8],
        [6, 11],
        [12, 12],
      ])
        px(a, b, 2, 1, '#ffc53a');
    }
    if (f === 4) glyph(px, 5, 5, 2, '#148a8e');
    if (f === 5) {
      px(7, 4, 1, 9, '#86602f');
      px(4, 6, 7, 1, '#86602f');
      px(5, 10, 5, 1, '#86602f');
    }
  });
  // ---------- props and set pieces
  art(
    'sands_block',
    24,
    26,
    1,
    (px, f, x) => {
      pg(
        x,
        [
          [2, 5],
          [22, 5],
          [22, 26],
          [2, 26],
        ],
        SA,
      );
      px(0, 0, 24, 6, SA[3]);
      px(0, 0, 24, 2, SA[4]);
      px(2, 6, 20, 2, TQ[1]);
      glyph(px, 9, 13, 0, TQ[2]);
      px(2, 22, 20, 2, GO[1]);
    },
    { oy: 21 },
  );
  art(
    'sands_jar',
    13,
    18,
    3,
    (px, f, x) => {
      ball(x, 6.5, 11.5, 6, 6.5, [GO, TQ, SA][f].concat('#fff'));
      px(3, 3, 7, 4, SA[2]);
      px(4, 5, 5, 1, SA[0]);
      if (f === 0) {
        px(4, 0, 5, 4, SA[3]);
        px(4, 1, 1, 1, '#1c1026');
        px(8, 1, 1, 1, '#1c1026');
      } else if (f === 1) {
        pg(
          x,
          [
            [3, 4],
            [4, 0],
            [10, 2],
            [8, 4],
          ],
          SA,
        );
      } else {
        px(3, 1, 7, 3, SA[1]);
      }
      px(2, 10, 9, 1, DK[1]);
      px(2, 13, 9, 1, DK[1]);
    },
    { oy: 14 },
  );
  art(
    'sands_hg',
    18,
    26,
    6,
    (px, f, x) => {
      px(1, 0, 16, 3, GO[2]);
      px(1, 0, 16, 1, GO[3]);
      px(1, 23, 16, 3, GO[1]);
      px(1, 23, 16, 1, GO[2]);
      px(2, 3, 2, 20, GO[1]);
      px(14, 3, 2, 20, GO[0]);
      pg(
        x,
        [
          [5, 3],
          [13, 3],
          [13, 8],
          [10, 13],
          [13, 18],
          [13, 23],
          [5, 23],
          [5, 18],
          [8, 13],
          [5, 8],
        ],
        '#2f8ea0',
      );
      const k = f / 5;
      const up = Math.round(6 * (1 - k));
      const dn = Math.round(7 * k);
      pg(
        x,
        [
          [6 + (6 - up) * 0.3, 10 - up],
          [12 - (6 - up) * 0.3, 10 - up],
          [9.5, 13],
          [8.5, 13],
        ],
        '#ffd96a',
      );
      if (k > 0 && k < 1) px(9, 13, 1, 9, '#fff0c4');
      if (dn > 0)
        pg(
          x,
          [
            [5, 23],
            [9, 23 - dn],
            [13, 23],
          ],
          '#ffd96a',
        );
      px(6, 4, 1, 4, '#d8fff4');
      px(6, 18, 1, 3, '#a8ffe4');
    },
    { oy: 21 },
  );
  art(
    'sands_bra',
    14,
    24,
    3,
    (px, f, x) => {
      pg(
        x,
        [
          [5, 12],
          [9, 12],
          [11, 24],
          [3, 24],
        ],
        SA,
      );
      px(3, 22, 8, 2, TQ[1]);
      pg(
        x,
        [
          [0, 8],
          [14, 8],
          [11, 13],
          [3, 13],
        ],
        GO,
      );
      const h = [8, 6, 9][f];
      pg(
        x,
        [
          [2, 8],
          [5, 8 - h * 0.7],
          [7 + (f % 2), 8 - h],
          [9, 8 - h * 0.6],
          [12, 8],
        ],
        TQ.slice(1),
      );
      px(6, 5, 2, 3, '#fff');
    },
    { oy: 21, rim: false },
  );
  breakable('sands_jar', 'sands_jar', ['#ecc985', '#ffc53a', '#2fd0bc'], { sfx: 'shatter' });
  G.objTypes.sands_brazier = {
    r: 5,
    solid: true,
    blockShot: false,
    light: 74,
    draw(c, o) {
      G.draw(c, 'sands_bra', G.time * 8 + o.id, o.dx, o.dy);
      G.glow(c, o.dx, o.dy - 14, 26, '#2fd0bc', 0.25);
      if (G.frame % 11 === 0) {
        G.part({ x: o.dx + rnd(-3, 3), y: o.dy - 18, vy: -22, life: 0.7, col: '#a8ffe4' });
      }
    },
  };
  // Shoot an hourglass: everything hostile in the air near it crawls for a while. Runs on every machine from replicated o.s.on.
  const slowZone = (X, Y, R, k, dt) => {
    for (const b of G.bullets) {
      if (b.team === 'e' && b.delay <= 0 && G.dist(b.x, b.y, X, Y) < R) {
        b.x -= cos(b.a) * b.s * dt * k;
        b.y -= sin(b.a) * b.s * dt * k;
        b.life += dt * k;
        b.t -= dt * k;
        if (b.acc) b.s -= b.acc * dt * k;
        if (b.w) b.a -= b.w * dt * k;
      }
    }
  };
  G.objTypes.sands_hourglass = {
    r: 7,
    solid: true,
    blockShot: true,
    light: 46,
    onShot(o) {
      if (o.s.on || o.cd > 0) return;
      o.on = 5;
      o.cd = 13;
      G.setObj(o, { on: 1, emp: 0 });
      G.castSfx('chime', o.x, o.y);
      G.castFx('f3_ring', o.x, o.y, { a: 8, b: 76, c: '#2fd0bc', l: 0.4 });
    },
    update(o, dt) {
      if (o.on > 0) {
        o.on -= dt;
        if (o.on <= 0) G.setObj(o, { on: 0, emp: 1 });
      }
      if (o.cd > 0) {
        o.cd -= dt;
        if (o.cd <= 0) {
          G.setObj(o, { emp: 0 });
          G.castSfx('click', o.x, o.y);
        }
      }
    },
    onState(o, p) {
      if (p.on) o.t0 = G.time;
    },
    tick(o, dt) {
      if (o.s.on) slowZone(o.x, o.y, 76, 0.72, dt);
    },
    draw(c, o) {
      const on = o.s.on;
      const k = on ? Math.min(1, (G.time - (o.t0 || 0)) / 5) : o.s.emp ? 1 : 0;
      if (on) bubble(c, o.dx, o.dy, 76);
      G.draw(c, 'sands_hg', on ? 0.5 + k * 4.4 : k * 5, o.dx, o.dy, { rot: on && k < 0.06 ? k * 52 : 0 });
      if (!on && !o.s.emp && G.time % 2.4 < 0.12) {
        c.fillStyle = '#fff';
        G.dot(c, (o.dx - 3) | 0, (o.dy - 17) | 0, 2);
      }
    },
  };
  function bubble(c, x, y, R, col = '#2fd0bc') {
    c.save();
    c.globalAlpha = 0.13;
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, R, 0, TAU);
    c.fill();
    c.globalAlpha = 0.7;
    c.strokeStyle = '#a8ffe4';
    c.beginPath();
    c.arc(x, y, R, 0, TAU);
    c.stroke();
    c.fillStyle = '#a8ffe4';
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      const r = i % 3 ? R - 5 : R - 9;
      for (let q = r; q < R - 1; q += 2) c.fillRect((x + cos(a) * q) | 0, (y + sin(a) * q) | 0, 1, 1);
    }
    const a = G.time * 0.8;
    for (let q = 14; q < R - 14; q += 3) G.dot(c, (x + cos(a) * q) | 0, (y + sin(a) * q) | 0, 2);
    c.restore();
  }
  art(
    'sands_sym',
    17,
    17,
    SYM,
    (px, f, x) => {
      const c = ['#ffc53a', '#a8ffe4', '#ff7ab0', '#c79aff'][f];
      const w = '#fff';
      if (f === 0) {
        px.disc(8.5, 8.5, 4, c);
        for (let i = 0; i < 8; i++) {
          px.line(
            8 + cos((i * PI) / 4) * 6,
            8 + sin((i * PI) / 4) * 6,
            8 + cos((i * PI) / 4) * 8,
            8 + sin((i * PI) / 4) * 8,
            c,
          );
        }
        px(7, 6, 2, 2, w);
      }
      if (f === 1) {
        px.disc(8, 8.5, 7, c);
        x.clearRect(9, 0, 8, 17);
        for (let y = 0; y < 17; y++) {
          const q = Math.round(6 - Math.abs(y - 8) * 0.55);
          x.clearRect(8 - 2 + Math.max(0, 2 - q), y, 0, 1);
        }
        px(9, 1, 3, 1, c);
        px(9, 15, 3, 1, c);
        px(6, 5, 1, 6, w);
        x.clearRect(7, 5, 2, 7);
      }
      if (f === 2) {
        pg(
          x,
          [
            [0, 8],
            [8, 3],
            [17, 8],
            [8, 13],
          ],
          c,
        );
        px.disc(8.5, 8, 3, '#1c1026');
        px(7, 6, 2, 2, w);
        px.line(6, 13, 4, 16, c);
        px.line(11, 12, 14, 15, c);
      }
      if (f === 3) {
        ball(x, 8.5, 9.5, 5, 6, ['#7a4ac0', '#c79aff', '#fff']);
        px(8, 5, 1, 10, '#1c1026');
        px.line(1, 4, 4, 7, c);
        px.line(15, 4, 12, 7, c);
        px.line(1, 14, 4, 12, c);
        px.line(15, 14, 12, 12, c);
        px(6, 2, 5, 3, c);
      }
    },
    { rim: false },
  );
  G.objTypes.sands_sigil = {
    r: 30,
    flat: true,
    draw(c, o) {
      const k = Math.min(1, o.t * 3);
      const R = 30 * k;
      c.save();
      c.globalAlpha = 0.5;
      c.fillStyle = '#1c1026';
      c.beginPath();
      c.arc(o.dx, o.dy, R, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = '#ffef9a';
      c.beginPath();
      c.arc(o.dx, o.dy, R, 0, TAU);
      c.stroke();
      c.globalAlpha = 0.6;
      c.beginPath();
      c.arc(o.dx, o.dy, Math.max(1, R - 4), 0, TAU);
      c.stroke();
      c.restore();
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4 + G.time * 0.5;
        c.fillStyle = '#2fd0bc';
        G.dot(c, (o.dx + cos(a) * (R - 2) - 1) | 0, (o.dy + sin(a) * (R - 2) - 1) | 0, 2);
      }
      G.draw(c, 'sands_sym', o.s.sym, o.dx, o.dy);
    },
  };
  // ---------- bullets: turquoise while time holds them, crimson once it lets go
  bk('sands_orb', 9, 9, 3.1, dot(4.5, '#e01a4a', '#ffa0b0'), { n: 2, oc: '#1c0818' });
  bk('sands_big', 14, 14, 5, dot(7, '#c01a5a', '#ff8ab0'), { n: 2, oc: '#1c0818' });
  bk('sands_viol', 9, 9, 3.1, dot(4.5, '#6a1ae0', '#d0a8ff'), { n: 2, oc: '#12061c' });
  bk('sands_held', 9, 9, 3.1, (px, f) => dot(4.5, ...(f ? ['#e01a4a', '#ffa0b0'] : ['#0e7a80', '#4fe8d0']))(px, 0), {
    n: 2,
    oc: '#1c0818',
  });
  held('sands_held');
  bk(
    'sands_dart',
    14,
    8,
    2.6,
    (px, f, x) => {
      const c = f ? ['#e01a4a', '#ffb0c0'] : ['#0e7a80', '#6ff0d8'];
      pg(
        x,
        [
          [0, 0],
          [6, 2],
          [14, 4],
          [6, 6],
          [0, 8],
          [3, 4],
        ],
        c[0],
      );
      pg(
        x,
        [
          [3, 2],
          [7, 3],
          [12, 4],
          [7, 5],
          [3, 6],
          [5, 4],
        ],
        c[1],
      );
      px(5, 3, 4, 1, '#fff');
    },
    { orient: true, n: 2, oc: '#1c0818' },
  );
  held('sands_dart');

  // used by the other files of this group
  Object.assign(shared, { slowZone, bubble });
}

// foundry — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { min, max, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    DX,
    DY,
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    ctlOf,
    foes,
    folk,
    ground,
    light,
    hit,
    blast,
    stopS,
    tiles,
    roomTiles,
    kx,
    ky,
    key,
    def,
    dropper,
    shade,
    twinkle,
    P,
    bx,
    orb,
    IRON,
    colLane,
    LOWT,
  } = kit;

  // ============================================================ CLOCKWORK FOUNDRY — the line never stops
  P(
    'press',
    34,
    20,
    1,
    px => {
      bx(px, 1, 0, 32, 9, IRON);
      px(3, 3, 28, 2, '#c8862a');
      for (let i = 0; i < 5; i++) px(4 + i * 6, 3, 3, 2, '#2a1a10');
      bx(px, 4, 9, 26, 7, ['#3a3040', '#7a7488', '#c4c0d4']);
      for (let i = 0; i < 6; i++) px(5 + i * 4, 16, 3, 3, '#9a98ae');
    },
    { oy: 19 },
  );
  P('presspad', 34, 26, 2, (px, f) => {
    bx(px, 0, 0, 34, 26, ['#1c1418', '#3a2e30', '#5e4c48']);
    for (let i = 0; i < 6; i++) {
      for (const y of [1, 22]) px(2 + i * 6, y, 3, 3, f ? '#ff5a3a' : '#e8a82a');
    }
    px(6, 7, 22, 12, '#2a2024');
    px(8, 9, 18, 8, '#443638');
    px.line(12, 10, 21, 16, '#5e4c48');
    px.line(21, 10, 12, 16, '#5e4c48');
  });
  P(
    'post',
    5,
    44,
    1,
    px => {
      bx(px, 0, 0, 5, 44, IRON);
      for (let i = 0; i < 6; i++) px(1, 4 + i * 7, 3, 2, '#c8862a');
    },
    { oy: 40 },
  );
  P(
    'switch',
    16,
    20,
    2,
    (px, f) => {
      bx(px, 1, 12, 14, 7, IRON);
      px(3, 14, 10, 2, '#1c1418');
      px.line(8, 13, f ? 13 : 3, 4, '#9a98ae', 2);
      orb(px, f ? 13 : 3, 3.4, 3, f ? ['#1c6a4a', '#3ac88a', '#a8ffd0'] : ['#8a2a1a', '#e85a3a', '#ffb090']);
      px(2, 17, 3, 1, '#c8862a');
      px(11, 17, 3, 1, '#c8862a');
    },
    { oy: 16 },
  );
  P(
    'pipe',
    18,
    24,
    1,
    px => {
      bx(px, 4, 6, 10, 16, ['#5a2a1a', '#a85a32', '#e89a62']);
      bx(px, 2, 4, 14, 4, ['#4a2014', '#8a4426', '#d88a54']);
      bx(px, 2, 19, 14, 4, ['#4a2014', '#8a4426', '#d88a54']);
      px.disc(9, 13, 4, '#7a201c');
      px.disc(8.6, 12.6, 3, '#d8503a');
      px(8, 9, 2, 8, '#ffb070');
      px(5, 12, 8, 2, '#ffb070');
    },
    { oy: 19 },
  );
  P(
    'nozzle',
    10,
    8,
    1,
    px => {
      bx(px, 0, 1, 6, 6, ['#4a2014', '#8a4426', '#d88a54']);
      px(6, 0, 3, 8, '#e89a62');
      px(8, 1, 2, 6, '#2a1210');
    },
    { ox: 0, oy: 4 },
  );
  P(
    'ladle',
    26,
    24,
    2,
    (px, f) => {
      px(5, 0, 1, 8, IRON[2]);
      px(20, 0, 1, 8, IRON[1]);
      bx(px, 3, 7, 20, 13, IRON);
      px(5, 19, 16, 3, IRON[0]);
      px(3, 6, 20, 3, '#ff8a2a');
      px(5 + f * 3, 6, 8, 1, '#fff0a0');
      px(3, 12, 20, 1, '#c8862a');
      px(22, 8, 4, 4, IRON[1]);
      px(24, 9, 2, 3, '#ffb84a');
    },
    { oy: 20, fps: 3 },
  );
  const beltsOf = r => roomTiles(r, T.SPEC);
  def('press', {
    nm: 'Stamping Press',
    tip: 'Lure foes under it, or shoot it to stamp now',
    r: 13,
    cd: 2.4,
    light: 34,
    shotEl: 1,
    er: 11,
    el(o, el, q) {
      G.objTypes.bm_press.goNow(o, { pid: q.pid });
    },
    go(o, a) {
      blast(o.room, {
        shape: 'rect',
        x: o.x,
        y: o.y,
        len: 34,
        w: 28,
        ang: 0,
        delay: 0.7,
        dmg: 1,
        foe: 48,
        st: { stun: 0.8 },
        pid: a.pid,
        style: 'none',
        src: 'a stamping press',
        sfx: 'stomp',
      });
      sfx('gear', o);
    },
    upd(o, dt) {
      if (o.s.cd) return;
      const on = [...folk(o.room), ...foes(o.room, ground)].some(q => abs(q.x - o.x) < 14 && abs(q.y - o.y) < 11);
      o.onT = on ? (o.onT || 0) + dt : 0;
      if (o.onT > 0.3) {
        o.onT = 0;
        G.objTypes.bm_press.goNow(o, {});
      }
    },
    draw(c, o, x, y, k) {
      const go = o.s.cd && k < 0.7;
      const z = !o.s.cd
        ? 30
        : k < 0.55
          ? 30 + sin(k * 60)
          : k < 0.7
            ? 30 * (1 - (k - 0.55) / 0.15)
            : k < 1.1
              ? 0
              : min(30, (k - 1.1) * 24);
      G.draw(c, 'bm_presspad', go && G.frame % 8 < 4 ? 1 : 0, x, y);
      if (go) {
        c.globalAlpha = 0.35;
        c.fillStyle = '#ff2a4a';
        c.fillRect(x - 17, y - 13, 34, 26);
        c.globalAlpha = 1;
      }
    },
    on(o, q) {
      if (q.cd) o.b = 0;
    },
  });
  def('switch', {
    nm: 'Line Switch',
    tip: 'Throw it: every belt runs the other way',
    r: 7,
    solid: true,
    block: true,
    light: 30,
    verb: 'Throw',
    cd: 3,
    go(o) {
      const q = ctlOf(o.room);
      flip(o.room);
      if (q) {
        q.line = 13;
        if (q.s.w) G.setObj(q, { w: 0 });
      }
      sfx('gear', o);
    },
    draw(c, o, x, y) {
      const q = ctlOf(o.room);
      shade(c, x, y + 3, 8);
      G.draw(c, 'bm_switch', q && q.s.rev ? 1 : 0, x, y);
      twinkle(c, o, x + 4, y - 8);
    },
  });
  const flip = r => {
    const f = G.floor;
    const L = beltsOf(r);
    tiles(
      r,
      L,
      T.SPEC,
      L.map(k => (f.meta[k] + 2) % 4),
    );
    const q = ctlOf(r);
    if (q) G.setObj(q, { rev: q.s.rev ? 0 : 1 });
  };
  def('pipe', {
    nm: 'Steam Valve',
    tip: 'Open it: a scalding jet along the arrow',
    r: 7,
    solid: true,
    block: true,
    verb: 'Open',
    cd: 7,
    go(o, a) {
      const A = (o.s.d * PI) / 2;
      sfx('steam', o);
      blast(o.room, {
        shape: 'line',
        x: o.x + cos(A) * 9,
        y: o.y + sin(A) * 9,
        ang: A,
        len: 100,
        w: 20,
        delay: 0.7,
        active: 1.9,
        dmg: 1,
        foe: 10,
        kb: 170,
        pid: a.pid,
        every: 0.35,
        style: 'none',
        bm: 'steam',
        src: 'a steam jet',
        sfx: 'steam',
      });
    },
    draw(c, o, x, y, k) {
      const d = o.s.d;
      const on = o.s.cd && k > 0.6 && k < 2.6;
      shade(c, x, y + 3, 9);
      if (d === 3) G.draw(c, 'bm_nozzle', 0, x, y - 6, { rot: -PI / 2 });
      G.draw(c, 'bm_pipe', 0, x + (o.s.cd && k < 0.7 ? sin(o.t * 60) : 0), y);
      if (d !== 3) {
        G.draw(c, 'bm_nozzle', 0, x + DX[d] * 5, y - 4 + DY[d] * 6, { rot: (d * PI) / 2 || 0.001 });
      }
      if (!o.s.cd) {
        const q = (o.t * 1.5) % 1;
        c.globalAlpha = (1 - q) * 0.6;
        c.fillStyle = '#ffe0b0';
        const X = x + DX[d] * (16 + q * 14);
        const Y = y + DY[d] * (16 + q * 14);
        for (let j = 0; j < 3; j++) {
          c.fillRect(X - DX[d] * j - (d % 2 ? j : 0), Y - DY[d] * j - (d % 2 ? 0 : j), 1, 1);
          c.fillRect(X - DX[d] * j + (d % 2 ? j : 0), Y - DY[d] * j + (d % 2 ? 0 : j), 1, 1);
        }
        c.globalAlpha = 1;
      }
    },
  });
  dropper('ladle', {
    nm: 'Molten Ladle',
    tip: 'Shoot it: pours a pool of slag underneath',
    spr: 'bm_ladle',
    fps: 3,
    chain: '#9a98ae',
    h: 34,
    light: 52,
    cd: 13,
    stay: 1,
    drop(o, a) {
      o.sid = blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 27,
        delay: 0.75,
        active: 4.6,
        dmg: 1,
        foe: 13,
        st: { burn: 2 },
        pid: a.pid,
        style: 'fire',
        color: '#ff8a2a',
        el: 'fire',
        src: 'molten slag',
        sfx: 'fire',
      });
    },
    el(o, el) {
      if (el === 'ice' && o.sid) {
        stopS(o.room, o.sid);
        o.sid = 0;
        sfx('steam', o);
        G.castFx('smoke', o.x, o.y, { n: 16, color: '#dde' });
        for (const e of foes(o.room, e => near(e, o, 40))) hit(e, 10, { st: { stun: 1 } });
      }
    },
  });
  {
    const t = G.objTypes.bm_ladle;
    const d = t.draw;
    t.draw = (c, o) => {
      const s = o.s.d;
      if (s) {
        const u = o.t - (o.st || 0);
        const x = round(o.dx);
        const y = round(o.dy);
        if (u > 0.3 && u < 1.6) {
          c.fillStyle = '#ffb84a';
          c.fillRect(x + 11, y - 24, 3, 24);
          c.fillStyle = '#fff0a0';
          c.fillRect(x + 12, y - 24, 1, 24);
        }
        o.s.d = 0;
        d(c, o);
        o.s.d = s;
      } else {
        d(c, o);
      }
    };
  }
  B.foundry = {
    rule: 'The line never stops',
    tip: 'Belts carry everyone and reverse on the whistle',
    col: '#ffc86a',
    warn: 'OVERPRESSURE! The floor is about to vent',
    snd: 'steam',
    items: [
      ['press', 2, 2, { gap: 4 }],
      ['switch', 1, 1],
      [
        'pipe',
        1,
        2,
        {
          s: (R, r, x, y) => ({
            d:
              abs(x - r.x - r.w / 2) > abs(y - r.y - r.h / 2) ? (x < r.x + r.w / 2 ? 0 : 2) : y < r.y + r.h / 2 ? 1 : 3,
          }),
        },
      ],
      ['ladle', 1, 1],
    ],
    prep(c, r, R) {
      if (c.t.some(t => t === T.SPEC)) return;
      const v = c.w > 20 ? 0 : R.i(0, 1);
      const p = v ? R.i(4, c.w - 6) : R.i(3, c.h - 5);
      const d = R.i(0, 1) * 2 + v;
      for (let i = 1; i < (v ? c.h : c.w) - 1; i++) {
        for (let j = 0; j < 2; j++) {
          const x = v ? p + j : i;
          const y = v ? i : p + j;
          if (c.get(x, y) === T.FLOOR) c.set(x, y, T.SPEC, d);
        }
      }
    },
    start: () => ({ w: 0, rev: 0 }),
    begin(o) {
      o.line = 9;
    },
    host(o, dt) {
      const r = o.room;
      const f = G.floor;
      if ((o.line -= dt) <= 0) {
        if (o.s.w) {
          G.setObj(o, { w: 0 });
          flip(r);
          o.line = 13;
        } else {
          G.setObj(o, { w: 1 });
          o.line = 1.2;
          sfx('steam', { x: cx(r), y: cy(r) });
        }
      }
      for (const e of foes(r, light)) {
        if (G.tileAt(e.x, e.y) === T.SPEC) {
          const m = f.meta[key(e.x, e.y)] & 3;
          G.move(e, DX[m] * 36 * dt, DY[m] * 36 * dt, min(7, e.r), false);
        }
      }
    },
    *event(o, r) {
      const n = max(6, round(r.w / 3));
      const v = R.i(0, 1);
      for (let b = 0; b < 4 && live(r); b++) {
        for (let i = 0; i < n; i++) {
          if ((i + b + v) % 2 === 0) {
            blast(r, {
              shape: 'rect',
              ...colLane(r, i, n),
              delay: 1.05,
              active: 0.5,
              dmg: 1,
              foe: 11,
              kb: 60,
              style: 'none',
              bm: 'vent',
              src: 'overpressure',
              ...(b % 2 ? {} : {}),
            });
          }
        }
        sfx('steam', { x: cx(r), y: cy(r) });
        yield 1.5;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'vent' || s.bm === 'steam') {
          const h = s.shape === 'line' ? s.len / 2 : 0;
          c.save();
          c.translate(s.x + cos(s.ang) * h, s.y + sin(s.ang) * h);
          c.rotate(s.ang);
          const k = s.t / s.delay;
          if (k < 1) {
            c.globalAlpha = 0.2 + 0.1 * sin(G.time * 24);
            c.fillStyle = '#ff2a4a';
            c.fillRect(-s.len / 2, -s.w / 2, s.len, s.w);
            c.globalAlpha = 0.4;
            c.fillRect(-s.len / 2, (-s.w / 2) * k, s.len, s.w * k);
            c.globalAlpha = 0.9;
            c.strokeStyle = '#ff5a6a';
            c.strokeRect(-s.len / 2, -s.w / 2, s.len, s.w);
          }
          c.restore();
        }
      }
      if (o.s.w && G.frame % 14 < 7) {
        c.globalAlpha = 0.4;
        c.fillStyle = '#ffb84a';
        for (const k of beltsOf(r)) c.fillRect(kx(k) - 8, ky(k) - 8, 16, 16);
        c.globalAlpha = 1;
      }
    },
    over(c, o, r) {
      for (const q of G.objs) {
        if (q.type === 'bm_press' && q.room === r) {
          const k = q.t - q.kt;
          const x = round(q.dx);
          const y = round(q.dy);
          const z = !q.s.cd
            ? 30
            : k < 0.55
              ? 30 + sin(k * 60)
              : k < 0.7
                ? 30 * (1 - (k - 0.55) / 0.15)
                : k < 1.1
                  ? 0
                  : min(30, (k - 1.1) * 24);
          c.globalAlpha = z > 20 ? 0.82 : 1;
          G.draw(c, 'bm_post', 0, x - 18, y + 8);
          G.draw(c, 'bm_post', 0, x + 18, y + 8);
          G.draw(c, 'bm_press', 0, x, y + 9 - z);
          c.globalAlpha = 1;
          if (q.s.cd && k > 0.68 && k < 0.8) G.burst(x, y + 6, 2, ['#ffd878', '#fff'], 80, 0.3);
        }
      }
      for (const s of G.strikes) {
        if ((s.bm === 'vent' || s.bm === 'steam') && s.t > s.delay) {
          for (let i = 0; i < (s.bm === 'vent' ? 9 : 12); i++) {
            const q = (G.time * 2.4 + i * 0.11) % 1;
            const l = s.shape === 'line' ? (i / 12 + q * 0.1) * s.len : (i / 9 - 0.45) * s.len;
            const v = sin(i * 7) * s.w * 0.3;
            G.draw(
              c,
              'foundry_puff',
              q * 3,
              s.x + cos(s.ang) * l - sin(s.ang) * v,
              s.y + sin(s.ang) * l + cos(s.ang) * v - q * 10,
              { alpha: 0.75 * (1 - q) + 0.1, sx: 1.4 },
            );
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const m = c.h >> 1;
        const d = c.R.i(0, 1) * 2;
        for (const [y, k] of [
          [2, 0],
          [c.h - 4, 0],
          [m - 1, 1],
        ]) {
          c.rect(2, y, c.w - 4, 2, SPECT, (d + k * 2) % 4);
        }
        for (let x = 6; x < c.w - 5; x += 6) {
          c.set(x, m - 2 > 4 ? 5 : 4, LOWT);
        }
        c.mark('press', 7, m + 2);
        c.mark('press', c.w - 8, m + 2);
        c.mark('press', c.w >> 1, m - 2);
        c.mark('switch', c.w >> 1, m + 2);
        c.mark('ladle', 4, m + 2);
      },
    },
  };
  const SPECT = T.SPEC;

  // used by the other files of this group
  Object.assign(kit, { SPECT });
}

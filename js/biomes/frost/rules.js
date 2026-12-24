// frost — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const { min, max, floor, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    W,
    foes,
    folk,
    ground,
    blast,
    tiles,
    restore,
    key,
    dunk,
    def,
    slider,
    dropper,
    shade,
    ringD,
    P,
    bx,
    flameP,
    FIRE,
    IRON,
    colLane,
    LOWT,
    SPECT,
  } = kit;

  // ============================================================ FROSTBOUND VAULT — stay warm, mind the ice
  const ICE = ['#5a86c8', '#a9d4f4', '#eefaff'];
  P(
    'hearth',
    20,
    26,
    5,
    (px, f) => {
      bx(px, 3, 13, 14, 7, IRON);
      px(5, 15, 2, 3, '#ff8a2a');
      px(9, 15, 2, 3, '#ff8a2a');
      px(13, 15, 2, 3, '#ff8a2a');
      px(4, 20, 2, 5, IRON[0]);
      px(14, 20, 2, 5, IRON[0]);
      px(2, 12, 16, 2, IRON[2]);
      if (f < 4) {
        flameP(px, 10, 13, f, FIRE, 1.2);
        flameP(px, 6, 13, f + 1, FIRE, 0.7);
        flameP(px, 14, 13, f + 2, FIRE, 0.7);
      } else {
        px(4, 10, 12, 2, '#dff0ff');
        px(6, 9, 6, 1, '#fff');
        if (f) px(5, 15, 10, 3, '#3a3a50');
      }
    },
    { oy: 21 },
  );
  P(
    'iceblock',
    20,
    22,
    1,
    px => {
      bx(px, 1, 7, 18, 14, ICE);
      px(1, 1, 18, 7, '#d4f0ff');
      px(1, 1, 18, 1, '#fff');
      px(1, 1, 1, 20, '#fff');
      px.line(5, 10, 9, 17, '#fff');
      px.line(13, 9, 16, 13, '#d4f0ff');
      px(6, 3, 5, 1, '#fff');
      px(4, 15, 3, 1, ICE[0]);
    },
    { oy: 15 },
  );
  P(
    'icicles',
    26,
    30,
    1,
    (px, f, x) => {
      for (const [a, w, h] of [
        [3, 6, 18],
        [9, 8, 28],
        [17, 6, 20],
      ]) {
        for (let j = 0; j < h; j++) {
          const q = Math.ceil((w * (1 - j / h)) / 2);
          px(a + w / 2 - q, j, q * 2, 1, ICE[1]);
          px(a + w / 2 - q, j, max(1, q * 0.7), 1, ICE[2]);
          px(a + w / 2 + q - 1, j, 1, 1, ICE[0]);
        }
      }
      px(2, 0, 22, 3, '#fff');
    },
    { oy: 28 },
  );
  P('iceshards', 30, 14, 1, px => {
    const Q = G.rng(5);
    for (let i = 0; i < 9; i++) {
      const x = Q.range(3, 27);
      const y = Q.range(3, 11);
      px(x, y, 3, 2, ICE[1]);
      px(x, y, 2, 1, '#fff');
    }
  });
  def('hearth', {
    nm: 'Ember Brazier',
    tip: 'Warms you. Light it with F or fire; shoot it to scatter coals',
    r: 8,
    solid: true,
    block: true,
    verb: 'Light',
    when: o => !o.s.l,
    light: o => (o.s.l ? 92 : 14),
    init(o) {
      if (o.s.l == null) o.s.l = 1;
    },
    go(o, a) {
      if (a.use || (a.el === 'fire' && !o.s.l)) {
        if (o.s.l) return false;
        G.setObj(o, { l: 1 });
        sfx('fire', o);
        return false;
      }
      if (!o.s.l) return false;
      o.jab = (o.jab || 0) + 1;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      if (o.jab < 3) return false;
      o.jab = 0;
      G.setObj(o, { l: 0 });
      sfx('fire', o);
      blast(o.room, {
        shape: 'cone',
        x: o.x,
        y: o.y,
        ang: a.ang,
        len: 74,
        arc: 1.1,
        delay: 0.6,
        active: 1.6,
        dmg: 1,
        foe: 16,
        st: { burn: 3 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'scattered coals',
      });
      return false;
    },
    el(o, el) {
      if (el === 'fire' && !o.s.l && o.t - o.kt > 1.8) {
        G.setObj(o, { l: 1 });
        sfx('fire', o);
      }
    },
    on(o, q) {
      if (q.l != null) o.kt = o.t;
    },
    draw(c, o, x, y) {
      shade(c, x, y + 4, 9);
      if (o.s.l) {
        ringD(c, x, y, 56, '#ffb84a', 0.35);
        G.glow(c, x, y - 10, 40, '#ff8a2a', 0.3);
      }
      G.draw(c, 'bm_hearth', o.s.l ? floor(o.t * 8) % 4 : 4, x, y);
    },
  });
  const warmAt = (r, x, y) =>
    G.objs.some(o => o.type === 'bm_hearth' && o.room === r && o.s.l && G.dist(o.x, o.y, x, y) < 58);
  slider('iceblock', {
    nm: 'Block of Ice',
    tip: 'Give it a shove: it will not stop until something does',
    hp: 10,
    dmg: 34,
    jabs: 1,
    jabFar: 260,
    sp: 210,
    src: 'a block of ice',
    el(o, el) {
      if (el === 'fire' && (o.melt = (o.melt || 0) + 1) > 5) {
        o.gone = 1;
        G.castFx('bm_splash', o.x, o.y, { c: '#bfeaff' });
        sfx('splash', o);
        G.delObj(o);
      }
    },
    brk(o) {
      G.castFx('bm_puff', o.x, o.y, { c: ICE, s: 90 });
      sfx('shatter', o);
    },
    idle() {},
    stop(o) {
      for (const q of G.objs) {
        if (q.type === 'bm_thin' && q.room === o.room && !q.s.b && near(q, o, 24)) crack(q, 0.3);
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 11);
      G.draw(c, 'bm_iceblock', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  function crack(o, t = 0.7) {
    if (o.s.b || !live(o.room)) return;
    G.setObj(o, { b: 1 });
    o.bt = t;
    sfx('ice', o);
  }
  const nine = o => [-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => key(o.x + i * 16, o.y + j * 16)));
  def('thin', {
    nm: 'Thin Ice',
    tip: 'Cracks under weight or blows. Foes that fall in stay cold',
    r: 22,
    er: 20,
    flat: true,
    temp: false,
    go(o) {
      crack(o, 0.6);
      return false;
    },
    el(o, el) {
      if (el === 'fire') crack(o, 0.5);
      if (el === 'ice' && o.s.b === 2) o.bt = 0;
    },
    upd(o, dt) {
      const r = o.room;
      if (!o.s.b) {
        let w = 0;
        for (const p of folk(r)) {
          if (!(p.dashT > 0) && near(p, o, 26) && abs(p.x - o.x) < 23 && abs(p.y - o.y) < 23) w += 0.75;
        }
        for (const e of foes(r, ground)) {
          if (abs(e.x - o.x) < 22 && abs(e.y - o.y) < 22) w += G.enemies[e.type].heavy ? 2 : 0.4;
        }
        o.w = w ? (o.w || 0) + w * dt : max(0, (o.w || 0) - dt * 0.4);
        const lv = o.w > 0.7 ? 1 : 0;
        if (lv !== (o.s.c || 0)) {
          G.setObj(o, { c: lv });
          if (lv) sfx('ice', o);
        }
        if (o.w > 1.3) crack(o);
        return;
      }
      if ((o.bt -= dt) > 0) return;
      if (o.s.b === 1) {
        G.setObj(o, { b: 2 });
        o.bt = 8;
        o.w = 0;
        tiles(
          r,
          nine(o).filter(k => G.floor.tiles[k] === T.FLOOR),
          T.PIT,
        );
        G.castFx('bm_splash', o.x, o.y, { c: '#bfeaff', r: 34 });
        sfx('splash', o);
        for (const e of foes(r, ground)) {
          if (abs(e.x - o.x) < 24 && abs(e.y - o.y) < 24) dunk(r, e, 46);
        }
      } else {
        restore(r, nine(o));
        G.setObj(o, { b: 0, c: 0 });
        sfx('ice', o);
      }
    },
    on(o, q) {
      if (q.b != null) o.kt = o.t;
    },
    draw(c, o, x, y, k) {
      const b = o.s.b;
      x -= 24;
      y -= 24;
      if (b === 2) {
        const u = min(1, k * 4);
        const z = k > 6.6 ? min(1, (k - 6.6) / 1.4) : 0;
        c.fillStyle = '#16306e';
        c.fillRect(x, y, 48, 48);
        c.fillStyle = '#2a5aa0';
        for (let i = 0; i < 7; i++) {
          c.fillRect(x + 2 + ((i * 17 + floor(G.time * 6)) % 38), y + 4 + i * 6, 7, 1);
        }
        c.fillStyle = '#d4f0ff';
        for (const [a, d, w, h] of [
          [0, 0, 48, 3],
          [0, 0, 3, 48],
          [45, 0, 3, 48],
          [0, 45, 48, 3],
        ]) {
          c.fillRect(x + a, y + d, w, h);
        }
        for (let i = 0; i < 6; i++) {
          const s = 9 - (i % 3) * 2;
          c.fillStyle = '#e8f8ff';
          c.fillRect(x + 6 + ((i * 13) % 34) + sin(G.time + i) * 2, y + 6 + ((i * 19) % 34), s * u, s * 0.6);
        }
        if (z) {
          c.globalAlpha = z * 0.8;
          c.fillStyle = '#a9d4f4';
          c.fillRect(x, y, 48, 48);
          c.globalAlpha = 1;
        }
        return;
      }
      c.globalAlpha = 0.5;
      c.fillStyle = '#7ab4e8';
      c.fillRect(x + 1, y + 1, 46, 46);
      c.globalAlpha = 0.9;
      c.fillStyle = '#d4f0ff';
      for (let i = 0; i < 12; i++) {
        c.fillRect(x + i * 4, y, 2, 1);
        c.fillRect(x + i * 4, y + 47, 2, 1);
        c.fillRect(x, y + i * 4, 1, 2);
        c.fillRect(x + 47, y + i * 4, 1, 2);
      }
      c.fillStyle = '#fff';
      c.fillRect(x + 8, y + 9, 9, 1);
      c.fillRect(x + 30, y + 34, 7, 1);
      c.globalAlpha = 1;
      const n = b ? 8 : o.s.c ? 5 : 2;
      const j = b && G.frame % 4 < 2 ? 1 : 0;
      const pen = G.pen(c);
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + 1;
        const l = 10 + ((i * 7) % 13);
        pen.line(x + 24 + j, y + 24, x + 24 + cos(a) * l, y + 24 + sin(a) * l, b ? '#fff' : '#3a6ab8');
        pen.line(
          x + 24 + cos(a) * l * 0.6,
          y + 24 + sin(a) * l * 0.6,
          x + 24 + cos(a + 0.6) * l,
          y + 24 + sin(a + 0.6) * l,
          b ? '#fff' : '#3a6ab8',
        );
      }
    },
  });
  dropper('icicles', {
    nm: 'Icicle Cluster',
    tip: 'Shoot it down on whoever is below',
    spr: 'bm_icicles',
    rub: 'bm_iceshards',
    h: 34,
    cd: 13,
    rad: 28,
    dmg: 42,
    st: { slow: 3, stun: 0.6 },
    style: 'ice',
    src: 'an icicle',
    land(o) {
      for (const q of G.objs) {
        if (q.type === 'bm_thin' && q.room === o.room && near(q, o, 44)) crack(q, 0.2);
      }
    },
  });
  B.frost = {
    rule: 'Keep warm',
    tip: 'Away from a lit brazier the cold creeps in and slows you',
    col: '#bfeaff',
    warn: 'AVALANCHE! Find a clear lane',
    snd: 'crumble',
    items: [
      ['thin', 1, 2, { gap: 4 }],
      ['hearth', 2, 2, { gap: 5 }],
      ['iceblock', 2, 3],
      ['icicles', 1, 1],
    ],
    start: () => ({ bz: 0 }),
    all(o, dt) {
      const r = o.room;
      for (const p of G.locals()) {
        if (p.downed || p.dead) continue;
        const w = warmAt(r, p.x, p.y) || p.buffs.bm_warm;
        p.bmCold = G.clamp((p.bmRoom === r ? p.bmCold || 0 : 0) + (w ? -0.5 : o.s.bz ? 0.14 : 0.065) * dt, 0, 1);
        p.bmRoom = r;
        if (p.bmCold >= 1) p.slowMul = min(p.slowMul == null ? 1 : p.slowMul, 0.68);
      }
    },
    *event(o, r) {
      const n = max(5, round(r.w / 4));
      const L = R.shuffle([...Array(n).keys()]);
      const a = L.slice(0, ceilHalf(n));
      const b = L.slice(ceilHalf(n));
      G.setObj(o, { bz: 1 });
      for (const g of [a, b]) {
        if (!live(r)) return;
        for (const i of g) {
          blast(r, {
            shape: 'rect',
            ...colLane(r, i, n),
            delay: 1.7,
            active: 0.6,
            dmg: 1,
            foe: 24,
            st: { slow: 3 },
            style: 'none',
            bm: 'snow',
            src: 'an avalanche',
            every: 0.7,
          });
        }
        G.start(
          (function* () {
            yield 1.8;
            if (live(r)) {
              for (const q of G.objs) {
                if (
                  q.type === 'bm_hearth' &&
                  q.room === r &&
                  q.s.l &&
                  g.some(i => abs(q.x - colLane(r, i, n).x) < W(r) / n / 2)
                ) {
                  G.setObj(q, { l: 0 });
                  G.castFx('smoke', q.x, q.y - 8);
                }
              }
            }
            G.cast('bm_shake', 6);
            G.castSfx('crumble', cx(r), cy(r));
          })(),
        );
        yield 2.3;
      }
      if (live(r)) G.setObj(o, { bz: 0 });
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'snow') laneWarn(c, s, '#bfeaff');
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'snow' && s.t > s.delay - 0.15) {
          const k = (s.t - s.delay + 0.15) / 0.75;
          const y0 = s.y - s.len / 2 - 20;
          const f = y0 + (s.len + 40) * k;
          for (let i = 0; i < 16; i++) {
            const x = s.x - s.w / 2 + (((i * 31) % 100) / 100) * s.w;
            const y = f - ((i * 47) % 70);
            if (y < y0 || y > y0 + s.len + 20) continue;
            G.pen(c).disc(x, y, 4 + (i % 4) * 2, i % 3 ? '#eefaff' : '#a9d4f4');
          }
        }
      }
      for (const p of G.players) {
        if (p.local && p.bmCold > 0.35 && !p.dead) {
          const k = p.bmCold;
          const x = round(p.x);
          const y = round(p.y);
          c.fillStyle = '#0b1030';
          c.fillRect(x - 9, y - 25, 18, 4);
          c.fillStyle = k >= 1 ? (G.frame % 20 < 10 ? '#fff' : '#7ad8ff') : '#7ad8ff';
          c.fillRect(x - 8, y - 24, round(16 * k), 2);
          if (k >= 1) {
            c.globalAlpha = 0.4;
            G.pen(c).ell(x, y - 5, 7, 9, '#a9e4ff');
            c.globalAlpha = 1;
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.blob(mx, my, 5, SPECT);
        c.blob(mx - 5, my, 3, SPECT);
        c.blob(mx + 5, my, 3, SPECT);
        for (const s of [-1, 1]) {
          c.rect(mx + s * 5 - 1, my - 1, 3, 3, T.FLOOR);
          c.mark('thin', mx + s * 5, my);
          c.mark('hearth', mx + s * 8, 3);
        }
        c.mark('iceblock', mx - 1, 3);
        c.mark('iceblock', mx + 1, c.h - 4);
        c.mark('icicles', mx, my);
        c.s4(3, 3, 1, 1, LOWT);
      },
    },
  };
  const ceilHalf = n => Math.ceil(n / 2);
  /** red telegraph for lanes whose strike is drawn by us (style none) */
  function laneWarn(c, s, col) {
    if (s.t > s.delay) return;
    const k = s.t / s.delay;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.ang);
    c.globalAlpha = 0.17 + 0.08 * sin(G.time * 24);
    c.fillStyle = '#ff2a4a';
    c.fillRect(-s.len / 2, -s.w / 2, s.len, s.w);
    c.globalAlpha = 0.34;
    c.fillRect(-s.len / 2, (-s.w / 2) * k, s.len, s.w * k);
    c.globalAlpha = 0.9;
    c.strokeStyle = col || '#ff5a6a';
    c.strokeRect(-s.len / 2 + 0.5, -s.w / 2 + 0.5, s.len - 1, s.w - 1);
    c.restore();
  }

  // used by the other files of this group
  Object.assign(kit, { laneWarn });
}

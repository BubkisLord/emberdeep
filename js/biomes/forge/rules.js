// forge — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { min, max, abs, sin, cos, hypot } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    whole,
    cells,
    doorNear,
    foes,
    folk,
    ground,
    hit,
    blast,
    tiles,
    restore,
    roomTiles,
    kx,
    ky,
    fling,
    def,
    shade,
    dial,
    twinkle,
    P,
    bx,
    IRON,
    WOOD,
  } = kit;

  // ============================================================ EMBERFORGE — the lava breathes
  P(
    'trough',
    24,
    20,
    2,
    (px, f) => {
      bx(px, 1, 7, 22, 11, WOOD);
      px(0, 6, 24, 3, IRON[1]);
      px(0, 6, 24, 1, IRON[2]);
      px(3, 7, 18, 3, f ? '#2a2030' : '#3a9ad0');
      if (!f) {
        px(5, 7, 6, 1, '#c8f0ff');
        px(14, 8, 4, 1, '#c8f0ff');
      }
      px(4, 11, 2, 6, IRON[1]);
      px(18, 11, 2, 6, IRON[1]);
      px(0, 14, 24, 2, IRON[1]);
    },
    { oy: 14 },
  );
  P(
    'chain',
    14,
    30,
    2,
    (px, f) => {
      bx(px, 2, 0, 10, 6, IRON);
      for (let j = 0; j < 7; j++) {
        px(6, 6 + j * 3, 2, 2, j % 2 ? IRON[1] : IRON[2]);
      }
      px.disc(7, 26 + (f ? 1 : 0), 3.4, '#c8862a');
      px.disc(7, 26 + (f ? 1 : 0), 1.6, '#1c1418');
    },
    { oy: 27 },
  );
  P(
    'gate',
    18,
    34,
    1,
    px => {
      for (const x of [1, 7, 13]) {
        px(x, 0, 4, 30, IRON[1]);
        px(x, 0, 1, 30, IRON[2]);
        px(x + 3, 0, 1, 30, IRON[0]);
        px(x, 30, 4, 1, IRON[2]);
        px(x + 1, 31, 2, 2, IRON[2]);
      }
      for (const y of [4, 14, 24]) {
        px(0, y, 18, 3, IRON[1]);
        px(0, y, 18, 1, '#e8783a');
      }
    },
    { oy: 30 },
  );
  P(
    'bellow',
    26,
    22,
    2,
    (px, f) => {
      const h = f ? 5 : 11;
      px(2, 18, 22, 3, WOOD[0]);
      bx(px, 3, 17 - h, 18, h, ['#5a1c1a', '#a03a2a', '#e06a4a']);
      for (let i = 1; i < 4; i++) px(3, 17 - h + (i * h) / 4, 18, 1, '#5a1c1a');
      bx(px, 1, 14 - h, 22, 4, WOOD);
      px(22, 12, 4, 5, IRON[1]);
      px(24, 11, 2, 7, '#e8783a');
    },
    { oy: 17 },
  );
  def('trough', {
    nm: 'Quenching Trough',
    tip: 'Tip it: lava nearby sets into walkable crust',
    r: 9,
    solid: true,
    block: true,
    verb: 'Tip',
    cd: 12,
    go(o, a) {
      const r = o.room;
      const L = roomTiles(r, T.HAZ).filter(k => hypot(kx(k) - o.x, ky(k) - o.y) < 78);
      sfx('steam', o);
      G.castFx('bm_splash', o.x, o.y, { c: '#bfeaff', r: 60 });
      G.castFx('smoke', o.x, o.y, { n: 20, color: '#dde' });
      for (const e of foes(r, e => near(e, o, 60 + e.r))) {
        hit(e, 16, { st: { stun: 1.2 }, kb: 120, a: G.ang(o.x, o.y, e.x, e.y), pid: a.pid });
      }
      if (L.length) crust(r, L);
    },
    draw(c, o, x, y) {
      shade(c, x, y + 3, 11);
      G.draw(c, 'bm_trough', o.s.cd ? 1 : 0, x, y);
      dial(c, o, x, y + 6, 12, '#7ad8ff');
    },
  });
  function crust(r, L) {
    tiles(r, L, T.FLOOR);
    G.addObj('bm_crust', cx(r), cy(r), { l: L }, r);
  }
  def('crust', {
    nm: 'Cooling Crust',
    r: 1,
    flat: true,
    temp: true,
    upd(o) {
      if (o.t > 8.6 && !o.s.w) G.setObj(o, { w: 1 });
      if (o.t > 10) {
        o.gone = 1;
        restore(o.room, o.s.l);
        G.delObj(o);
      }
    },
    all(o) {
      o.dx = G.cam.x;
      o.dy = G.cam.y;
    },
    draw(c, o) {
      const w = o.s.w;
      const heat = w ? 0.5 + 0.5 * sin(o.t * 16) : max(0, 1 - o.t * 0.5);
      for (const k of o.s.l) {
        const x = kx(k) - 8;
        const y = ky(k) - 8;
        const h = (k * 7919) % 5;
        c.fillStyle = '#2a1c22';
        c.fillRect(x, y, 16, 16);
        c.fillStyle = '#4a363a';
        c.fillRect(x + 1, y + 1, 7 + h, 6);
        c.fillRect(x + 6 - h / 2, y + 9, 8, 5);
        c.fillStyle = '#6a5254';
        c.fillRect(x + 1, y + 1, 6 + h, 1);
        if (heat > 0) {
          c.globalAlpha = heat;
          c.fillStyle = '#ff8a2a';
          c.fillRect(x + 9 + (h % 3), y, 1, 9);
          c.fillRect(x + 2, y + 8, 12, 1);
          c.globalAlpha = 1;
        }
      }
    },
  });
  def('chain', {
    nm: 'Gate Chain',
    tip: 'Pull it: the gate slams down on whoever is under it',
    r: 6,
    solid: true,
    block: true,
    verb: 'Pull',
    cd: 3,
    go(o, a) {
      const L = gatesOf(o);
      if (!L.length) return false;
      sfx('gear', o);
      const dn = !L[0].s.d;
      for (const g of L) {
        if (dn) {
          G.setObj(g, { d: 1 });
          g.dn = 0.7;
          g.up = 9;
          blast(o.room, {
            shape: 'rect',
            x: g.x,
            y: g.y,
            len: 18,
            w: 18,
            ang: 0,
            delay: 0.7,
            dmg: 1,
            foe: 40,
            st: { stun: 1 },
            kb: 90,
            pid: a.pid,
            style: 'blast',
            quiet: 1,
            src: 'a portcullis',
            sfx: 'stomp',
          });
        } else {
          G.setObj(g, { d: 0 });
          g.up = 0;
        }
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 2, 6);
      G.draw(c, 'bm_chain', k < 0.3 ? 1 : 0, x, y);
      twinkle(c, o, x, y - 4);
    },
  });
  const gatesOf = o =>
    G.objs
      .filter(g => g.type === 'bm_gate' && g.room === o.room)
      .sort((a, b) => G.dist(a.x, a.y, o.x, o.y) - G.dist(b.x, b.y, o.x, o.y))
      .slice(0, 3);
  def('gate', {
    nm: 'Portcullis',
    r: 8,
    solid: o => o.s.d === 2,
    may: 1,
    block: o => o.s.d === 2,
    init(o) {
      o.s.d = o.s.d || 0;
    },
    upd(o, dt) {
      if (o.s.d === 1 && (o.dn -= dt) <= 0) {
        for (const p of folk(o.room)) {
          if (near(p, o, 16) && abs(p.x - o.x) < 13 && abs(p.y - o.y) < 13) {
            fling(p, G.ang(o.x, o.y, p.x, p.y + 0.1), 220);
          }
        }
        G.setObj(o, { d: 2 });
      }
      if (o.s.d === 2 && (o.up -= dt) <= 0) G.setObj(o, { d: 0 });
    },
    on(o, q) {
      if (q.d != null) o.st = o.t;
    },
    draw(c, o, x, y) {
      const u = o.t - (o.st == null ? -9 : o.st);
      const z = o.s.d === 2 ? 0 : o.s.d === 1 ? 24 * (1 - min(1, u / 0.7) ** 4) : min(24, u * 50);
      if (z > 20) {
        c.globalAlpha = 0.5;
        c.fillStyle = '#1c1418';
        for (const i of [-7, -1, 5]) c.fillRect(x + i, y + 1, 3, 3);
        c.globalAlpha = 0.85;
        const s = G.sprites.bm_gate;
        c.drawImage(s.frames[0], 0, 24, s.w, 11, x - s.ox, y - 34, s.w, 11);
        c.globalAlpha = 1;
      } else {
        shade(c, x, y + 2, 9);
        G.draw(c, 'bm_gate', 0, x, y - z);
      }
    },
  });
  def('bellow', {
    nm: 'War Bellows',
    tip: 'Hit it: a gout of fire that blows foes and shots away',
    r: 9,
    solid: true,
    block: true,
    verb: 'Pump',
    cd: 8,
    go(o, a) {
      const r = o.room;
      G.setObj(o, { a: G.r2(a.ang) });
      sfx('steam', o);
      blast(r, {
        shape: 'cone',
        x: o.x,
        y: o.y,
        ang: a.ang,
        len: 92,
        arc: 1,
        delay: 0.6,
        active: 0.4,
        dmg: 1,
        foe: 20,
        kb: 300,
        st: { burn: a.el === 'fire' ? 5 : 2.5 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'the bellows',
        sfx: 'fireball',
      });
      G.start(
        (function* () {
          yield 0.62;
          if (live(r)) G.clearBullets(o.x + cos(a.ang) * 50, o.y + sin(a.ang) * 50, 52);
        })(),
      );
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 11);
      G.draw(
        c,
        'bm_bellow',
        k < 0.6 || (o.s.cd && k > 1) ? (k < 0.6 ? 0 : 1) : 0,
        x + (k < 0.6 ? sin(o.t * 60) : 0),
        y,
        { flip: o.s.a != null && cos(o.s.a) < 0 },
      );
    },
  });
  B.forge = {
    rule: 'The lava breathes',
    tip: 'Pools swell and shrink. The edges glow before they rise',
    col: '#ffb45a',
    warn: 'They are pouring the crucible',
    snd: 'fire',
    items: [
      ['trough', 1, 2, { gap: 5 }],
      ['gate', 1, 1, { line: 3, with: 'chain', gap: 3 }],
      ['bellow', 1, 1],
    ],
    prep(c, r, R) {
      if (c.t.filter(t => t === T.HAZ).length > 5) return;
      for (let i = 0; i < 2; i++) c.blob(R.i(5, c.w - 6), R.i(4, c.h - 5), 1, T.HAZ);
    },
    data(r, R, f) {
      const w = f.w;
      const S = new Set();
      const no = new Set();
      for (const q of [...r.data.bm, ...(r.data.props || [])]) {
        for (let j = -1; j < 2; j++) {
          for (let i = -1; i < 2; i++) no.add((q.y + j) * w + q.x + i);
        }
      }
      for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
        for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
          const k = y * w + x;
          if (
            f.tiles[k] === T.FLOOR &&
            !no.has(k) &&
            !doorNear(r, x, y, 5) &&
            [1, -1, w, -w].some(d => f.tiles[k + d] === T.HAZ)
          ) {
            S.add(k);
          }
        }
      }
      const base = new Set((r.data.props || []).map(p => p.y * w + p.x));
      for (const q of r.data.bm) {
        for (const k of cells(q, w)) base.add(k);
      }
      const L = R.shuffle([...S]);
      const out = [];
      if (whole(f, r, new Set([...base, ...L]))) {
        out.push(...L);
      } else {
        for (let i = 0; i < L.length; i += 4) {
          const g = L.slice(i, i + 4);
          if (whole(f, r, new Set([...base, ...out, ...g]))) out.push(...g);
        }
      }
      r.data.shore = out;
    },
    start: () => ({ t: 0 }),
    begin(o) {
      o.tide = 7;
    },
    host(o, dt) {
      const r = o.room;
      const L = r.data.shore || [];
      const f = G.floor;
      if ((o.tide -= dt) <= 0 && L.length) {
        if (o.s.t === 0) {
          G.setObj(o, { t: 1 });
          o.tide = 1.5;
          sfx('laserCharge', { x: cx(r), y: cy(r) });
        } else if (o.s.t === 1) {
          tiles(
            r,
            L.filter(k => f.tiles[k] === T.FLOOR && !G.objs.some(q => q.type === 'bm_crust' && q.s.l.includes(k))),
            T.HAZ,
          );
          G.setObj(o, { t: 2 });
          o.tide = 5.5;
          sfx('fire', { x: cx(r), y: cy(r) });
        } else {
          restore(
            r,
            L.filter(k => f.tiles[k] === T.HAZ),
          );
          G.setObj(o, { t: 0 });
          o.tide = 8;
        }
      }
      if (G.frame % 30 === 0) {
        for (const e of foes(r, ground)) {
          if (G.tileAt(e.x, e.y) === T.HAZ) hit(e, 6, { st: { burn: 1 } });
        }
      }
      if (G.frame % 10 === 0) {
        const q = kit.SRC.find(q => q.el === 'ice');
        if (q && !(o.iceT > G.time)) {
          const X = q.s ? q.s.x + cos(q.s.ang || 0) * (q.s.len || 0) * 0.6 : q.x;
          const Y = q.s ? q.s.y + sin(q.s.ang || 0) * (q.s.len || 0) * 0.6 : q.y;
          const C = roomTiles(r, T.HAZ).filter(k => hypot(kx(k) - X, ky(k) - Y) < 34);
          if (C.length) {
            o.iceT = G.time + 0.8;
            crust(r, C);
            G.castSfx('steam', X, Y);
          }
        }
      }
    },
    *event(o, r) {
      for (let i = 0; i < 2 && live(r); i++) {
        const p = R.pick(folk(r));
        if (!p) return;
        const a = R.range(0, PI);
        const n = 260;
        blast(r, {
          shape: 'rect',
          x: p.x,
          y: p.y,
          len: n * 2,
          w: 26,
          ang: a,
          delay: 1.4,
          active: 2.6,
          dmg: 1,
          foe: 14,
          st: { burn: 2 },
          style: 'fire',
          bm: 'pour',
          el: 'fire',
          src: 'a crucible’s worth of bronze',
          sfx: 'fireball',
        });
        yield 1.9;
      }
    },
    under(c, o, r) {
      if (o.s.t !== 1) return;
      const k = 0.35 + 0.3 * sin(G.time * 14);
      for (const q of r.data.shore || []) {
        if (G.floor.tiles[q] !== T.FLOOR) continue;
        const x = kx(q) - 8;
        const y = ky(q) - 8;
        c.globalAlpha = k;
        c.fillStyle = '#ff5a1a';
        c.fillRect(x, y, 16, 16);
        c.globalAlpha = 1;
        c.fillStyle = '#ffd84a';
        c.fillRect(x + 3, y + 7, 5, 1);
        c.fillRect(x + 7, y + 8, 6, 1);
        c.fillRect(x + 7, y + 3, 1, 5);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.rect(5, 3, 3, c.h - 6, T.HAZ);
        c.rect(c.w - 8, 3, 3, c.h - 6, T.HAZ);
        c.rect(5, my - 1, 3, 3, T.FLOOR);
        c.rect(c.w - 8, my - 1, 3, 3, T.FLOOR);
        c.group([-1, 0, 1].map((j, i) => ({ t: 'gate', x: 9, y: my + j, s: { i, v: 1 } })));
        c.mark('chain', 9, my - 3);
        c.mark('trough', mx, my - 2 > 3 ? 3 : 2);
        c.mark('trough', mx, c.h - 4);
        c.mark('bellow', mx + 3, my + 1);
      },
    },
  };
}

// bonecrypt — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const { min, floor, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    sfx,
    doorNear,
    sx,
    W,
    foes,
    hit,
    blast,
    def,
    toppler,
    shade,
    ringD,
    disc,
    dial,
    P,
    bx,
    flameP,
    FIRE,
    WOOD,
  } = kit;

  const BONE = ['#94806e', '#d0be9c', '#f4ead0'];
  const BRASS = ['#6e4a1e', '#c08a34', '#ffd878'];

  // ============================================================ BONECRYPT — nothing here stays dead
  P(
    'bell',
    20,
    28,
    1,
    px => {
      bx(px, 1, 2, 3, 24, WOOD);
      bx(px, 16, 2, 3, 24, WOOD);
      bx(px, 0, 0, 20, 4, WOOD);
      px(0, 25, 5, 3, WOOD[0]);
      px(15, 25, 5, 3, WOOD[0]);
    },
    { oy: 24 },
  );
  P(
    'bellb',
    12,
    14,
    1,
    px => {
      px(5, 0, 2, 2, BRASS[2]);
      px.ell(6, 6, 4, 5, BRASS[1]);
      px(1, 9, 10, 2, BRASS[1]);
      px(1, 9, 10, 1, BRASS[2]);
      px(3, 3, 1, 6, BRASS[2]);
      px(9, 4, 1, 6, BRASS[0]);
      px(5, 11, 2, 2, BRASS[0]);
    },
    { oy: 1 },
  );
  P(
    'coffin',
    16,
    30,
    2,
    (px, f, x) => {
      px(3, 0, 10, 29, WOOD[0]);
      px(1, 4, 14, 16, WOOD[0]);
      px(3, 1, 9, 27, WOOD[1]);
      px(2, 5, 11, 14, WOOD[1]);
      px(3, 1, 2, 27, WOOD[2]);
      if (f) {
        px(4, 4, 8, 21, '#1c1226');
        px.disc(8, 8, 3, BONE[1]);
        px(6, 7, 1, 2, '#1c1226');
        px(9, 7, 1, 2, '#1c1226');
        for (let i = 0; i < 3; i++) px(5, 13 + i * 3, 6, 1, BONE[1]);
      } else {
        px(7, 6, 2, 12, BRASS[1]);
        px(5, 9, 6, 2, BRASS[1]);
        px(7, 6, 1, 12, BRASS[2]);
      }
    },
    { oy: 27 },
  );
  P(
    'gcandle',
    14,
    20,
    5,
    (px, f) => {
      px.ell(7, 16, 6, 3, BONE[0]);
      px.ell(7, 15, 5, 2.4, BONE[1]);
      bx(px, 5, 8, 4, 8, ['#b8a080', '#efe0bc', '#fffbe6']);
      px(4, 11, 1, 4, '#efe0bc');
      if (f < 4) {
        flameP(px, 7, 8, f, FIRE, 0.9);
      } else {
        px(6, 6, 1, 2, '#3a2a3a');
      }
    },
    { oy: 16 },
  );
  P(
    'bones',
    18,
    11,
    1,
    px => {
      px.line(2, 8, 14, 4, BONE[1], 2);
      px.line(3, 3, 15, 9, BONE[0], 2);
      px(1, 7, 2, 3, BONE[2]);
      px(14, 3, 3, 2, BONE[2]);
      px.disc(9, 5, 3.4, BONE[1]);
      px.disc(8.4, 4.4, 2.4, BONE[2]);
      px(7, 4, 1, 2, '#2a1a36');
      px(10, 4, 1, 2, '#2a1a36');
    },
    { oy: 6 },
  );
  P(
    'ghost',
    14,
    18,
    2,
    (px, f) => {
      px.ell(7, 7, 5, 6, '#8fb8e8');
      px(2, 7, 10, 7, '#8fb8e8');
      px.ell(6.4, 6, 3.6, 4.6, '#d8ecff');
      for (let i = 0; i < 4; i++) px(2 + i * 3, 13, 2, 2 + ((i + f) % 2) * 2, '#8fb8e8');
      px(4, 6, 2, 3, '#1c1a40');
      px(8, 6, 2, 3, '#1c1a40');
      px(6, 10, 2, 2, '#1c1a40');
    },
    { outline: false, fps: 5 },
  );
  def('bell', {
    nm: 'Passing Bell',
    tip: 'Ring it: stuns foes, bursts every bone pile',
    r: 8,
    solid: true,
    block: true,
    light: 40,
    verb: 'Ring',
    cd: 12,
    go(o, a) {
      const r = o.room;
      G.castSfx('bell', o.x, o.y);
      G.castFx('bm_ring', o.x, o.y - 8, { r: 110, c: '#ffd878', l: 0.6 });
      for (const e of foes(r, e => G.dist(e.x, e.y, o.x, o.y) < 110)) {
        hit(e, 6, { st: { stun: 1.3 }, pid: a.pid });
      }
      for (const q of G.objs.slice()) {
        if (q.type === 'bm_bones' && q.room === r) crush(q, a.pid, 30, 24);
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 11);
      G.draw(c, 'bm_bell', 0, x, y);
      G.draw(c, 'bm_bellb', 0, x, y - 20, { rot: k < 2 ? sin(k * 11) * 0.7 * (1 - k / 2) : 0.001 });
      dial(c, o, x, y + 6, 12, '#ffd878');
      if (!o.s.cd) G.glow(c, x, y - 12, 16, '#ffd878', 0.16);
    },
  });
  toppler('coffin', {
    nm: 'Standing Coffin',
    tip: 'Shoot or shove it: it falls away from you',
    r: 7,
    spr: 'bm_coffin',
    len: 42,
    w: 22,
    dmg: 40,
    burns: 1,
    src: 'a falling coffin',
  });
  def('gcandle', {
    nm: 'Wake Candle',
    tip: 'Foes in its light take +25%. Shoot it to spill burning wax',
    r: 6,
    solid: true,
    block: true,
    light: o => (o.s.cd ? 0 : 70),
    cd: 9,
    go(o, a) {
      sfx('fire', o);
      blast(o.room, {
        shape: 'line',
        x: o.x,
        y: o.y,
        ang: a.ang,
        len: 72,
        w: 20,
        delay: 0.6,
        active: 2.6,
        dmg: 1,
        foe: 10,
        st: { burn: 2 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'spilled wax',
      });
    },
    el(o, el) {
      if (el === 'fire' && o.s.cd && o.cdT < 8) {
        o.cdT = 0;
        G.setObj(o, { cd: 0 });
        sfx('fire', o);
      }
    },
    upd(o) {
      if (!o.s.cd && (G.frame + o.id) % 20 === 0) {
        for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 46 + e.r)) {
          G.addStatus(e, 'mark', 0.5);
        }
      }
    },
    draw(c, o, x, y) {
      if (!o.s.cd) {
        disc(c, x, y, 46, '#ffb84a', 0.07);
        ringD(c, x, y, 46, '#ffd878', 0.4);
      }
      G.draw(c, 'bm_gcandle', o.s.cd ? 4 : floor(o.t * 8) % 4, x, y);
      if (!o.s.cd) G.glow(c, x, y - 10, 22, '#ff9a3c', 0.3);
    },
  });
  function crush(q, pid, rad = 26, dmg = 14) {
    if (q.gone) return;
    q.gone = 1;
    G.castFx('bm_puff', q.x, q.y, { c: BONE, s: 80 });
    G.castFx('bm_ring', q.x, q.y, { r: rad, c: '#d8ecff', l: 0.3 });
    sfx('crumble', q);
    for (const e of foes(q.room, e => G.dist(e.x, e.y, q.x, q.y) < rad + e.r)) {
      hit(e, dmg, { kb: 90, a: G.ang(q.x, q.y, e.x, e.y), pid });
    }
    G.delObj(q);
  }
  def('bones', {
    nm: 'Restless Bones',
    tip: 'Stamp on them before they stand up again',
    r: 7,
    flat: true,
    temp: true,
    go(o, a) {
      crush(o, a.pid);
      return false;
    },
    touch(o, p) {
      if (o.t > 0.35) crush(o, p.id);
    },
    upd(o) {
      if (o.t > 7.4 && !o.s.w) {
        G.setObj(o, { w: 1 });
        sfx('click', o);
      }
      if (o.t > 9) {
        o.gone = 1;
        const e =
          foes(o.room).length < 14 && G.spawnEnemy('bonecrypt_rattler', o.x, o.y, { room: o.room, hpMul: 0.55 });
        if (e) {
          risen.add(e.id);
          G.castFx('bm_puff', o.x, o.y, { c: ['#8fb8e8', '#fff'] });
        }
        G.delObj(o);
      }
    },
    draw(c, o, x, y) {
      const w = o.s.w;
      if (w) ringD(c, x, y, 11, '#8fb8e8', 0.8);
      G.draw(c, 'bm_bones', 0, x + (w ? sin(o.t * 50) : 0), y - (w ? abs(sin(o.t * 14)) * 3 : 0));
      c.fillStyle = '#8fb8e8';
      const k = (o.t * 0.7) % 1;
      c.globalAlpha = 1 - k;
      G.dot(c, x + round(sin(o.t * 5) * 3), y - round(k * 14), 2);
      c.globalAlpha = 1;
    },
  });
  const risen = new Set();
  G.on('floor', () => risen.clear());
  /** kills in a live room: some biomes answer them */
  G.on('kill', k => {
    if (!G.isHost() || k.boss) return;
    const r = G.roomAt(k.x, k.y);
    if (!live(r)) return;
    const b = B[G.floor.theme.id];
    if (b && b.kill) b.kill(r, k);
  });
  /** lanes that light up one after another; each entry {x,y,len,w,ang} */
  function* lanes(r, list, gap, o) {
    for (const L of list) {
      if (!live(r)) return;
      for (const q of L) blast(r, { shape: 'rect', dmg: 1, ...o, ...q });
      yield gap;
    }
  }
  const colLane = (r, i, n) => ({
    x: r.x * 16 + (W(r) * (i + 0.5)) / n,
    y: cy(r),
    len: sx(r),
    w: W(r) / n - 3,
    ang: PI / 2,
  });
  const rowLane = (r, i, n) => ({
    x: cx(r),
    y: r.y * 16 + (sx(r) * (i + 0.5)) / n,
    len: W(r),
    w: sx(r) / n - 3,
    ang: 0,
  });
  B.bonecrypt = {
    rule: 'Nothing stays dead',
    tip: 'Fallen foes leave bones that rise again. Stamp on them, or ring the bell',
    col: '#cfe0ff',
    warn: 'A procession is passing through',
    snd: 'bell',
    items: [
      ['bell', 1, 1],
      ['coffin', 2, 3],
      ['gcandle', 2, 2, { gap: 4 }],
    ],
    kill(r, k) {
      if (risen.has(k.id)) {
        risen.delete(k.id);
        return;
      }
      if (
        (G.enemies[k.type].cost || 1) > 3 ||
        G.enemies[k.type].minor ||
        G.tileAt(k.x, k.y) !== T.FLOOR ||
        doorNear(r, k.x / 16, k.y / 16, 2)
      ) {
        return;
      }
      if (G.objs.filter(o => o.type === 'bm_bones' && o.room === r).length < 5) {
        G.addObj('bm_bones', k.x, k.y, {}, r);
      }
    },
    *event(o, r) {
      const v = R.chance(0.5);
      const n = v ? 6 : 4;
      const a = R.shuffle([0, 1, 2, 3, 4, 5].slice(0, n));
      yield* lanes(
        r,
        [[a[0]], [a[1], a[2]], [a[3]], [a[0], a[2]]].map(g => g.map(i => (v ? colLane(r, i, n) : rowLane(r, i, n)))),
        1.15,
        {
          delay: 1.2,
          active: 0.5,
          foe: 14,
          style: 'holy',
          color: '#8fb8e8',
          bm: 'ghost',
          src: 'somebody else’s funeral',
          sfx: 'whisper',
        },
      );
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'ghost') {
          const k = min(1, s.t / (s.delay + 0.5));
          const n = 4;
          for (let i = 0; i < n; i++) {
            const q = (k * 1.5 - i * 0.14) * s.len - s.len / 2;
            if (abs(q) > s.len / 2) continue;
            G.draw(
              c,
              'bm_ghost',
              G.time * 5 + i,
              s.x + cos(s.ang) * q,
              s.y + sin(s.ang) * q - 4 + sin(G.time * 6 + i) * 2,
              { alpha: s.t < s.delay ? 0.45 : 0.95 },
            );
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const m = c.w >> 1;
        for (let y = 3; y < c.h - 4; y += 3) {
          for (const s of [-1, 1]) {
            const x0 = m + s * 3 + (s < 0 ? -4 : 0);
            for (let i = 0; i < 5; i++) {
              if (x0 + i > 2 && x0 + i < c.w - 3) c.set(x0 + i, y, LOWT);
            }
          }
        }
        c.mark('bell', m, 3);
        for (const s of [-1, 1]) {
          c.mark('coffin', m + s * 9, c.h >> 1);
          c.mark('gcandle', m + s * 2, 5);
          c.mark('gcandle', m + s * 2, c.h - 4);
        }
      },
    },
  };
  const LOWT = T.LOW;

  // used by the other files of this group
  Object.assign(kit, { colLane, rowLane, LOWT });
}

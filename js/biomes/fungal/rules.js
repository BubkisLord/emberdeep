// fungal — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, round, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    near,
    sfx,
    sx,
    W,
    foes,
    light,
    hit,
    blast,
    fling,
    ray,
    def,
    glide,
    shade,
    wait,
    again,
    P,
    bx,
    LOWT,
  } = kit;

  // ============================================================ FUNGAL HOLLOW — every death seeds the air
  P(
    'cloud',
    60,
    48,
    4,
    (px, f) => {
      const Q = G.rng(3);
      for (let i = 0; i < 26; i++) {
        const a = Q.range(0, TAU);
        const d = Q.range(0, 20);
        const x = 30 + cos(a) * d + sin((f * PI) / 2 + i) * 1.5;
        const y = 24 + sin(a) * d * 0.75;
        px.disc(x, y, Q.range(3, 7), ['#7a3a8a', '#a84aa0', '#c86ab8'][i % 3]);
      }
      for (let i = 0; i < 18; i++) {
        const a = Q.range(0, TAU);
        const d = Q.range(0, 24);
        px(
          30 + cos(a + f * 0.2) * d,
          24 + sin(a + f * 0.2) * d * 0.75,
          1 + (i % 2),
          1 + (i % 2),
          i % 3 ? '#ffb0e8' : '#fff0c0',
        );
      }
    },
    { outline: false, fps: 4 },
  );
  P(
    'cap',
    26,
    22,
    3,
    (px, f) => {
      const h = [0, 4, -3][f];
      bx(px, 9, 10, 8, 10, ['#8a7a9a', '#d8c8e0', '#fff4ff']);
      px.ell(13, 8 + h, 12 + (f === 1 ? 1 : 0), 7 - (f === 1 ? 2 : 0), '#1e5a78');
      px.ell(12.4, 7 + h, 11, 5.6 - (f === 1 ? 2 : 0), '#2aa8b8');
      px.ell(11, 5 + h, 7, 3, '#7af0e8');
      for (const [x, y] of [
        [6, 8],
        [13, 9],
        [19, 7],
        [10, 4],
      ])
        px(x, y + h, 3, 2, '#eafffa');
    },
    { oy: 14 },
  );
  P(
    'colony',
    22,
    26,
    2,
    (px, f) => {
      const C = f ? ['#c89a2a', '#ffe06a', '#fffbe0'] : ['#3a2a6a', '#6a52b0', '#a08ae0'];
      px.ell(11, 22, 9, 3, '#2a1a40');
      for (const [x, h, r] of [
        [6, 11, 4],
        [15, 8, 4.4],
        [11, 17, 5.4],
      ]) {
        px(x - 1, 22 - h, 3, h, '#d8c8e0');
        px(x - 1, 22 - h, 1, h, '#fff4ff');
        px.ell(x + 0.5, 22 - h, r, r * 0.7, C[0]);
        px.ell(x, 21.5 - h, r * 0.8, r * 0.5, C[1]);
        px(x - 1, 20 - h, 2, 1, C[2]);
      }
    },
    { oy: 21 },
  );
  P(
    'puffsac',
    22,
    20,
    2,
    (px, f) => {
      if (f) {
        px.ell(11, 15, 9, 3, '#5a2a5a');
        px.ell(11, 14, 6, 2, '#2a1030');
        return;
      }
      px.ell(11, 11, 10, 8, '#7a2a6a');
      px.ell(10.4, 10, 8.6, 6.6, '#d04aa8');
      px.ell(8.4, 7.6, 4, 3, '#ff9ad8');
      px(9, 2, 4, 3, '#5a1a4a');
      px(5, 13, 2, 2, '#ffd0f0');
      px(14, 9, 2, 2, '#ffd0f0');
      px(12, 14, 2, 2, '#ffd0f0');
    },
    { oy: 14 },
  );
  const addCloud = (r, x, y, rad, ripe) => {
    if (G.objs.filter(q => q.type === 'bm_cloud' && q.room === r).length > 8) return null;
    return G.addObj('bm_cloud', x, y, { r: rad, ...(ripe ? { ripe } : {}) }, r);
  };
  function pop(o, pid, hot) {
    if (o.gone || o.lit) return;
    o.lit = 1;
    const rad = o.s.r + (hot ? 12 : 6);
    const r = o.room;
    G.setObj(o, { lit: 1 });
    blast(r, {
      shape: 'circle',
      x: o.x,
      y: o.y,
      r: rad,
      delay: 0.6,
      dmg: 1,
      foe: 32,
      kb: 120,
      st: hot ? { burn: 2 } : null,
      pid,
      style: 'blast',
      color: '#ff7ad0',
      src: 'flammable air',
      sfx: 'explode',
      el: 'fire',
    });
    G.start(
      (function* () {
        yield 0.62;
        if (o.gone) return;
        o.gone = 1;
        G.delObj(o);
        for (const q of G.objs.slice()) {
          if (q.type === 'bm_cloud' && q.room === r && G.dist(q.x, q.y, o.x, o.y) < rad + q.s.r) {
            pop(q, pid, hot);
          }
        }
      })(),
    );
  }
  def('cloud', {
    nm: 'Spore Cloud',
    tip: 'Chokes if you linger. Shoot it and it explodes',
    r: 10,
    er: 14,
    shotEl: 1,
    temp: true,
    top: 1,
    flat: true,
    light: 24,
    go(o, a) {
      if (o.t > 0.8) pop(o, a.pid, a.el === 'fire');
      return false;
    },
    el(o, el, q) {
      if (el === 'ice') {
        o.gone = 1;
        G.castFx('bm_puff', o.x, o.y, { c: ['#dff', '#c86ab8'] });
        G.delObj(o);
      } else if (o.t > 0.8) pop(o, q.pid, el === 'fire');
    },
    upd(o, dt) {
      if (o.s.g && o.gT > 0) o.gT -= dt;
      if (o.t > (o.s.life || 11) && !o.lit) {
        o.gone = 1;
        G.delObj(o);
        return;
      }
      if ((G.frame + o.id) % 30 === 0) {
        for (const e of foes(o.room, e => near(e, o, o.s.r))) G.addStatus(e, 'slow', 0.7);
      }
    },
    all(o, dt) {
      for (const p of G.locals()) {
        if (!p.downed && !p.dead && near(p, o, o.s.r)) {
          p.slowMul = 0.8;
          p.bmChoke = (p.bmChokeT > G.time - 0.1 ? p.bmChoke : 0) + dt;
          p.bmChokeT = G.time;
          if (p.bmChoke > 1.6) {
            p.bmChoke = 0.2;
            G.damagePlayer(p, 1, 'heavy breathing');
          }
        }
      }
    },
    draw(c, o, x, y) {
      const k = (min(1, o.t * 2) * o.s.r) / 26;
      const l = o.s.lit;
      G.draw(c, 'bm_cloud', o.t * 4 + o.id, x, y - 3, {
        alpha: l && G.frame % 6 < 3 ? 1 : 0.62,
        sx: k * (l ? 1 + sin(o.t * 40) * 0.05 : 1),
        sy: k,
      });
    },
  });
  def('cap', {
    nm: 'Launch Cap',
    tip: 'Hop on: lands you across the room with a slam',
    r: 9,
    light: 36,
    touch(o, p) {
      if (!again('c' + p.id, 1)) return;
      const a = G.ang(p.x, p.y, o.x, o.y);
      const r = o.room;
      const q = ray(r, o.x, o.y, a, 104) || ray(r, o.x, o.y, a + PI, 104);
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      sfx('push', o);
      if (!q) {
        fling(p, a, 420, 0.3);
        return;
      }
      G.toOwner(p, 'bm_leap', p.id, round(q.x), round(q.y), 0.42);
      G.start(
        (function* () {
          yield 0.42;
          if (!live(r)) return;
          G.castFx('bm_ring', q.x, q.y, { r: 34, c: '#7af0e8', l: 0.35 });
          G.castSfx('stomp', q.x, q.y);
          for (const e of foes(r, e => G.dist(e.x, e.y, q.x, q.y) < 34 + e.r)) {
            hit(e, 22, { kb: 200, a: G.ang(q.x, q.y, e.x, e.y), st: { stun: 0.7 }, pid: p.id });
          }
        })(),
      );
    },
    upd(o) {
      if (o.t < (o.fT || 0)) return;
      for (const e of foes(o.room, light)) {
        if (near(e, o, 12)) {
          o.fT = o.t + 0.8;
          G.setObj(o, { k: (o.s.k || 0) + 1 });
          hit(e, 14, { kb: 480, a: G.ang(e.x, e.y, o.x, o.y + 0.1), st: { stun: 0.6 } });
          sfx('push', o);
          break;
        }
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 5, 10);
      G.draw(c, 'bm_cap', k < 0.1 ? 1 : k < 0.24 ? 2 : 0, x, y);
    },
  });
  def('colony', {
    nm: 'Glow Colony',
    tip: 'Wake all three: threads of light cut through foes',
    r: 7,
    solid: true,
    block: true,
    light: o => (o.s.l ? 70 : 26),
    init(o) {
      o.s.l = o.s.l || 0;
    },
    go(o, a) {
      if (o.s.l) return false;
      o.lT = 8;
      G.setObj(o, { l: 1 });
      sfx('note' + (3 + G.objs.filter(q => q.type === 'bm_colony' && q.room === o.room && q.s.l).length), o);
      const L = G.objs.filter(q => q.type === 'bm_colony' && q.room === o.room);
      if (L.length > 1 && L.every(q => q.s.l)) {
        sfx('solve', o);
        for (let i = 0; i < (L.length > 2 ? L.length : 1); i++) {
          const p = L[i];
          const q = L[(i + 1) % L.length];
          blast(o.room, {
            shape: 'line',
            x: p.x,
            y: p.y - 6,
            ang: G.ang(p.x, p.y, q.x, q.y),
            len: G.dist(p.x, p.y, q.x, q.y),
            w: 9,
            delay: 0.3,
            active: 4,
            foe: 8,
            st: { stun: 0.25 },
            pid: a.pid,
            pal: 1,
            every: 0.4,
            style: 'beam',
            color: '#ffe06a',
          });
        }
        for (const q of L) {
          q.lT = 0;
          q.cdT = 12;
          G.setObj(q, { l: 2, cd: 1 });
        }
      }
      return false;
    },
    ready(o) {
      G.setObj(o, { l: 0 });
    },
    upd(o, dt) {
      if (o.s.l === 1 && (o.lT -= dt) <= 0) {
        G.setObj(o, { l: 0 });
        sfx('uiBack', o);
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 2, 9);
      G.draw(c, 'bm_colony', o.s.l && !(o.s.l === 2 && k > 4.4) ? 1 : 0, x, y);
      if (o.s.l === 1 || (o.s.l === 2 && k < 4.4)) G.glow(c, x, y - 12, 26, '#ffe06a', 0.35);
    },
  });
  def('puffsac', {
    nm: 'Spore Sac',
    tip: 'Shoot it: a fresh cloud, ready to blow',
    r: 8,
    solid: true,
    block: true,
    light: 24,
    cd: 10,
    go(o, a) {
      sfx('steam', o);
      const q = addCloud(o.room, o.x, o.y, 32);
      if (q && a.el === 'fire') {
        G.start(
          (function* () {
            yield 0.3;
            if (live(o.room)) pop(q, a.pid, 1);
          })(),
        );
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 10);
      const b = sin(o.t * 2.4 + o.id) * 0.04;
      G.draw(c, 'bm_puffsac', o.s.cd ? 1 : 0, x, y, o.s.cd ? null : { sx: 1 + b, sy: 1 - b });
    },
  });
  B.fungal = {
    rule: 'Every death seeds the air',
    tip: 'Kills leave spore clouds. Shoot them and they explode, one into the next',
    col: '#ff9ad8',
    warn: 'The Hollow breathes out',
    snd: 'whisper',
    items: [
      ['cap', 2, 2, { gap: 4 }],
      ['colony', 3, 3, { gap: 5 }],
      ['puffsac', 1, 2],
    ],
    kill(r, k) {
      if (!G.enemies[k.type].minor) addCloud(r, k.x, k.y, (G.enemies[k.type].cost || 1) > 2 ? 32 : 25);
    },
    *event(o, r) {
      const l = R.i(0, 1);
      const L = [];
      for (let i = 0; i < 5; i++) {
        const x = l ? (r.x + r.w) * 16 - 14 : r.x * 16 + 14;
        const y = r.y * 16 + (sx(r) * (i + 0.5)) / 5;
        const q = addCloud(r, x, y, 20);
        if (q) L.push(q);
      }
      if (!(yield* wait(r, 1.4))) return;
      for (const q of L) {
        if (G.obj(q.id) && !q.gone) {
          glide(q, q.x + (l ? -1 : 1) * W(r) * 0.8, q.y + R.range(-20, 20), 8, { ge: 1 });
        }
      }
      yield* wait(r, 6);
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.rect(mx - 3, my - 3, 7, 7, PITT);
        c.rect(mx - 1, my - 1, 3, 3, T.FLOOR);
        c.rect(mx, my - 3, 1, 7, T.FLOOR);
        c.mark('cap', mx - 5, my);
        c.mark('cap', mx + 5, my);
        c.mark('colony', mx, 2);
        c.mark('colony', 4, c.h - 4);
        c.mark('colony', c.w - 5, c.h - 4);
        c.s4(3, 3, 1, 1, LOWT);
      },
    },
  };
  const PITT = T.PIT;

  // used by the other files of this group
  Object.assign(kit, { PITT });
}

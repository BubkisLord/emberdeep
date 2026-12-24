// void — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, max, floor, round, abs, sin, cos, hypot } = Math;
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
    stand,
    sfx,
    sx,
    W,
    foes,
    light,
    hit,
    blast,
    def,
    glide,
    shade,
    ringD,
    dial,
    since,
    wait,
    again,
    P,
    bx,
    orb,
    PITT,
  } = kit;

  // ============================================================ VOID OBSERVATORY — down is a matter of opinion
  const VIO = ['#2a1a5a', '#6a48d0', '#b8a0ff'];
  const GOLD = ['#7a5a1c', '#d8a83a', '#fff0b0'];
  P(
    'well',
    28,
    24,
    2,
    (px, f) => {
      px.ell(14, 17, 13, 6, VIO[0]);
      px.ell(14, 16, 12, 5, GOLD[0]);
      px.ell(14, 15.4, 11, 4.4, GOLD[1]);
      px.ell(14, 15.6, 8, 3, f ? '#e8d8ff' : '#120a2c');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px(13 + cos(a) * 11, 15 + sin(a) * 4.6, 2, 2, '#fff6c8');
      }
      px(13, 6, 2, 7, GOLD[1]);
      orb(px, 14, 5, 4, f ? ['#a83a7a', '#ff7ad0', '#ffe0f4', '#fff'] : ['#2a4aa8', '#5a9af0', '#d0ecff', '#fff']);
    },
    { oy: 16 },
  );
  P('rock', 18, 16, 3, (px, f) => {
    const Q = G.rng(20 + f);
    px.ell(9, 8, 8, 6.6, '#3a3058');
    px.ell(8.4, 7.2, 6.8, 5.4, '#6a5c90');
    px.ell(6.6, 5.4, 3.6, 2.6, '#a89ac8');
    for (let i = 0; i < 4; i++) px(Q.i(5, 12), Q.i(5, 11), 2, 1, '#3a3058');
    px(12, 9, 2, 2, '#8fe6ff');
  });
  P(
    'star',
    14,
    26,
    1,
    px => {
      bx(px, 3, 20, 8, 5, GOLD);
      px(6, 10, 2, 11, GOLD[1]);
      px(6, 10, 1, 11, GOLD[2]);
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2;
        px.line(7, 6, 7 + cos(a) * 6, 6 + sin(a) * 6, '#ffe89a', 2);
      }
      px.disc(7, 6, 3, '#fff');
    },
    { oy: 21 },
  );
  P(
    'stardoor',
    26,
    32,
    3,
    (px, f) => {
      px.ell(13, 15, 12, 14, GOLD[0]);
      px.ell(12.6, 14.6, 11, 13, GOLD[1]);
      px.ell(13, 15, 9, 11, '#0a0624');
      for (let i = 0; i < 22; i++) {
        const k = i / 22;
        const a = k * 9 + f * 2.09;
        const r = 9 * (1 - k);
        px(13 + cos(a) * r * 0.9, 15 + sin(a) * r * 1.1, 2, 2, ['#3a2a9a', '#6a5cf0', '#9fd8ff', '#fff'][floor(k * 4)]);
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        px(12 + cos(a) * 11, 14 + sin(a) * 13, 2, 2, GOLD[2]);
      }
      px(5, 28, 16, 3, GOLD[0]);
      px(5, 28, 16, 1, GOLD[2]);
    },
    { oy: 25, fps: 8 },
  );
  def('well', {
    nm: 'Gravity Engine',
    tip: 'Wake it: drags foes and shots in, then hurls them out',
    r: 8,
    solid: true,
    block: true,
    light: 50,
    verb: 'Wake',
    cd: 11,
    go(o, a) {
      o.pull = 3.6;
      o.pid = a.pid;
      sfx('portal', o);
    },
    upd(o, dt) {
      if (!(o.pull > 0)) return;
      o.pull -= dt;
      for (const e of foes(o.room, e => light(e) || (G.enemies[e.type].fly && !G.enemies[e.type].anchored))) {
        const D = G.dist(e.x, e.y, o.x, o.y);
        if (D < 96 && D > 16) {
          const a = G.ang(e.x, e.y, o.x, o.y);
          G.move(e, cos(a) * 78 * dt, sin(a) * 78 * dt, min(7, e.r), G.enemies[e.type].fly);
        }
      }
      if (o.pull <= 0) {
        sfx('explode', o);
        G.castFx('bm_ring', o.x, o.y, { r: 70, c: '#ff7ad0', l: 0.35 });
        for (const e of foes(o.room, e => near(e, o, 70 + e.r))) {
          hit(e, 30, { kb: 380, a: G.ang(o.x, o.y, e.x, e.y), st: { stun: 0.8 }, pid: o.pid });
        }
      }
    },
    all(o, dt) {
      if (!(o.s.cd && o.t - o.kt < 3.6)) return;
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0)) {
          const d = hypot(b.x - o.x, b.y - o.y);
          if (d < 11) {
            b.life = 0;
            b.end = null;
          } else if (d < 96) b.a = G.turn(b.a, G.ang(b.x, b.y, o.x, o.y), 3.4 * dt);
        }
      }
      for (const p of G.locals()) {
        if (near(p, o, 90) && !(p.dashT > 0)) {
          const a = G.ang(p.x, p.y, o.x, o.y);
          G.move(p, cos(a) * 26 * dt, sin(a) * 26 * dt, 4, false);
        }
      }
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 3.6;
      if (on) {
        ringD(c, x, y, 96, '#b8a0ff', 0.5);
        for (let i = 0; i < 4; i++) {
          const q = 1 - ((G.time * 0.9 + i / 4) % 1);
          c.globalAlpha = 0.5 * (1 - q);
          c.strokeStyle = '#ff7ad0';
          c.beginPath();
          c.arc(x, y, q * 92 + 4, 0, TAU);
          c.stroke();
        }
        c.globalAlpha = 1;
      }
      G.draw(c, 'bm_well', on ? 1 : 0, x + (on && k > 3 ? sin(o.t * 70) : 0), y);
      if (!on) dial(c, o, x, y + 9, 11, '#b8a0ff');
    },
  });
  def('orrery', {
    nm: 'Little Orrery',
    tip: 'Its moons are cover. Shoot one and it flies',
    r: 5,
    solid: true,
    light: 44,
    use: false,
    draw(c, o, x, y) {
      ringD(c, x, y - 2, 34, '#d8a83a', 0.4);
      shade(c, x, y + 3, 6);
      G.draw(c, 'bm_star', 0, x, y);
      G.glow(c, x, y - 15, 18, '#ffe89a', 0.3);
    },
    upd(o, dt) {
      const n = G.objs.filter(q => q.type === 'bm_moon' && q.s.o === o.id).length;
      if (n < 3) {
        o.re = (o.re == null ? 0 : o.re) - dt;
        if (o.re <= 0) {
          o.re = 6;
          if (o.room) {
            for (let i = 0; i < 3; i++) {
              if (!G.objs.some(q => q.type === 'bm_moon' && q.s.o === o.id && q.s.i === i && !q.s.g)) {
                G.addObj(
                  'bm_moon',
                  o.x,
                  o.y,
                  { o: o.id, i, ox: o.x, oy: o.y, a: G.r2((o.t * 0.9 + (i * TAU) / 3) % TAU) },
                  o.room,
                );
                break;
              }
            }
          }
          if (n < 2 && o.t < 6) o.re = 0.01;
        }
      }
    },
  });
  def('moon', {
    nm: 'Loose Moon',
    r: 8,
    block: true,
    temp: true,
    go(o, a) {
      if (o.s.g) return false;
      let n = 0;
      while (
        n < 300 &&
        G.shootable(G.tileAt(o.x + cos(a.ang) * (n + 8), o.y + sin(a.ang) * (n + 8))) &&
        G.inRoom(o.room, o.x + cos(a.ang) * n, o.y + sin(a.ang) * n, 4)
      ) {
        n += 6;
      }
      o.seen = new Set();
      o.pid = a.pid;
      o.ang = a.ang;
      glide(o, o.x + cos(a.ang) * n, o.y + sin(a.ang) * n, max(0.2, n / 240), { ge: 1 });
      sfx('push', o);
      return false;
    },
    all(o) {
      if (o.s.g) return;
      const a = o.s.a + o.t * 0.9;
      o.x = o.dx = o.s.ox + cos(a) * 34;
      o.y = o.dy = o.s.oy + sin(a) * 34;
    },
    upd(o, dt) {
      if (!o.s.g) return;
      for (const e of foes(o.room, e => near(e, o, 10 + e.r))) {
        if (!o.seen.has(e.id)) {
          o.seen.add(e.id);
          hit(e, 34, { kb: 220, a: o.ang, st: { stun: 0.6 }, pid: o.pid });
        }
      }
      if ((o.gT -= dt) <= 0) {
        o.gone = 1;
        G.castFx('rubble', o.x, o.y);
        sfx('crumble', o);
        G.delObj(o);
      }
    },
    draw(c, o, x, y) {
      shade(c, x, y + 9, 6);
      G.draw(
        c,
        'bm_rock',
        o.s.i,
        x,
        y + (o.s.g ? 0 : sin(o.t * 2 + o.s.i) * 1.5),
        o.s.g ? { rot: (floor(o.t * 14) * PI) / 4 } : null,
      );
    },
  });
  def('stardoor', {
    nm: 'Star-Door',
    tip: 'In here, out there. Your shots go through too',
    r: 8,
    flat: false,
    light: 44,
    touch(o, p) {
      const q = twin(o);
      if (!q || !again('d' + p.id, 1.3)) return;
      const e = exitOf(q, G.ang(p.x, p.y, o.x, o.y));
      if (!e) return;
      G.castFx('bm_puff', p.x, p.y, { c: ['#9fd8ff', '#6a5cf0'] });
      G.toOwner(p, 'bm_port', p.id, round(e.x), round(e.y));
      G.castFx('bm_puff', e.x, e.y, { c: ['#9fd8ff', '#fff'] });
      sfx('teleport', q);
    },
    upd(o) {
      if (G.frame % 4) return;
      for (const e of foes(o.room, light)) {
        if (near(e, o, 11) && again('e' + e.id, 2)) {
          const q = twin(o);
          const x = q && exitOf(q, G.ang(e.x, e.y, o.x, o.y));
          if (x) {
            e.x = x.x;
            e.y = x.y;
            hit(e, 6, { st: { stun: 0.5 } });
            sfx('teleport', q);
          }
        }
      }
    },
    all(o) {
      const q = twin(o);
      if (q) {
        for (const b of G.bullets) {
          if (b.team === 'p' && !b.bmP && b.life > 0 && abs(b.x - o.x) < 11 && abs(b.y - 2 - o.y) < 13) {
            b.bmP = 1;
            b.x = q.x + (b.x - o.x);
            b.y = q.y + (b.y - o.y);
          }
        }
      }
    },
    draw(c, o, x, y) {
      shade(c, x, y + 5, 11);
      G.draw(c, 'bm_stardoor', o.t * 8 + o.s.p, x, y);
      G.glow(c, x, y - 10, 22, '#6a5cf0', 0.3);
    },
  });
  const twin = o => G.objs.find(q => q.type === 'bm_stardoor' && q !== o && q.room === o.room && q.s.p !== o.s.p);
  const exitOf = (q, a) => {
    for (const da of [0, 0.8, -0.8, 1.6, -1.6, PI]) {
      const x = q.x + cos(a + da) * 22;
      const y = q.y + sin(a + da) * 22;
      if (stand(x, y) && !G.blocked(x, y, 6, false)) return { x, y };
    }
    return null;
  };
  B.void = {
    rule: 'Down is a matter of opinion',
    tip: 'Gravity leans one way, then another. It bends every shot',
    col: '#c8b8ff',
    warn: 'A star is collapsing. Get clear!',
    snd: 'portal',
    items: [
      ['well', 1, 1, { gap: 4 }],
      ['orrery', 1, 1, { gap: 5 }],
      ['stardoor', 2, 2, { pair: 1, gap: 3 }],
    ],
    start: () => ({ g: -1, n: -1 }),
    begin(o) {
      o.gr = 5;
    },
    host(o, dt) {
      if ((o.gr -= dt) <= 0) {
        if (o.s.n >= 0) {
          G.setObj(o, { g: o.s.n, n: -1 });
          o.gr = 9;
          sfx('wind', { x: cx(o.room), y: cy(o.room) });
        } else {
          G.setObj(o, { n: R.pick([0, 1, 2, 3].filter(i => i !== o.s.g)), g: -1 });
          o.gr = 1.3;
        }
      }
      const g = o.s.g;
      if (g >= 0) {
        for (const e of foes(o.room, light)) {
          G.move(e, DX[g] * 24 * dt, DY[g] * 24 * dt, min(7, e.r), false);
        }
      }
      if (o.s.sg) {
        for (const e of foes(o.room, e => !G.enemies[e.type].anchored)) {
          const [x, y] = o.s.sg;
          const D = G.dist(e.x, e.y, x, y);
          if (D > 12 && D < 170) {
            const a = G.ang(e.x, e.y, x, y);
            G.move(e, cos(a) * 58 * dt, sin(a) * 58 * dt, min(7, e.r), G.enemies[e.type].fly);
          }
        }
      }
    },
    all(o, dt) {
      const g = o.s.g;
      const r = o.room;
      if (g >= 0) {
        for (const b of G.bullets) {
          if (b.life > 0 && !(b.delay > 0) && !b.ghost) {
            b.x += DX[g] * 20 * dt;
            b.y += DY[g] * 20 * dt;
          }
        }
      }
      for (const p of G.locals()) {
        if (p.downed || p.dead || p.dashT > 0 || !G.inRoom(r, p.x, p.y)) continue;
        if (g >= 0) G.move(p, DX[g] * 23 * dt, DY[g] * 23 * dt, 4, false);
        if (o.s.sg) {
          const [x, y] = o.s.sg;
          const a = G.ang(p.x, p.y, x, y);
          if (G.dist(p.x, p.y, x, y) > 8) G.move(p, cos(a) * 46 * dt, sin(a) * 46 * dt, 4, false);
        }
      }
    },
    *event(o, r) {
      const s = G.freeSpot(r, 50);
      G.setObj(o, { sg: [round(s.x), round(s.y)] });
      blast(r, {
        shape: 'circle',
        x: s.x,
        y: s.y,
        r: 60,
        delay: 3.4,
        dmg: 1,
        foe: 46,
        kb: 200,
        st: { stun: 1 },
        style: 'void',
        color: '#b8a0ff',
        src: 'a very small star',
        sfx: 'explode',
      });
      yield* wait(r, 3.4);
      if (live(r)) {
        G.setObj(o, { sg: 0 });
        G.cast('bm_shake', 6);
      }
    },
    under(c, o, r) {
      const n = o.s.n >= 0 ? o.s.n : o.s.g;
      if (n >= 0) {
        const w = o.s.n >= 0;
        const x0 = r.x * 16;
        const y0 = r.y * 16;
        c.fillStyle = w ? '#ffe89a' : '#8a7ae8';
        for (let i = 0; i < 20; i++) {
          const q = (G.time * (w ? 1.6 : 0.7) + i * 0.173) % 1;
          const X = x0 + (((i * 67) % 100) / 100) * W(r) + DX[n] * q * 26;
          const Y = y0 + (((i * 43) % 100) / 100) * sx(r) + DY[n] * q * 26;
          c.globalAlpha = (w ? 0.9 : 0.5) * sin(q * PI);
          for (let j = 0; j < 4; j++) {
            c.fillRect(X - (n % 2 ? j : DX[n] * j), Y - (n % 2 ? DY[n] * j : j), 1, 1);
            c.fillRect(X - (n % 2 ? -j : DX[n] * j), Y - (n % 2 ? DY[n] * j : -j), 1, 1);
          }
        }
        c.globalAlpha = 1;
      }
      if (o.s.sg) {
        const [x, y] = o.s.sg;
        const k = min(1, since(o, 'sg') / 3.4);
        for (let i = 0; i < 26; i++) {
          const q = (G.time * 0.9 + i / 26) % 1;
          const a = i * 2.4 + q * 3;
          const d = 130 * (1 - q);
          c.globalAlpha = q * 0.8;
          c.fillStyle = i % 3 ? '#b8a0ff' : '#fff';
          G.dot(c, x + cos(a) * d, y + sin(a) * d, 2);
        }
        c.globalAlpha = 1;
        G.pen(c).disc(x, y, 4 + k * 8 + sin(G.time * 20), '#fff');
        G.pen(c).disc(x, y, 2 + k * 8, '#120a2c');
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.rect(mx + (s < 0 ? -6 : 5), 2, 2, c.h - 4, PITT);
          c.rect(mx + (s < 0 ? -6 : 5), s < 0 ? my - 4 : my + 2, 2, 3, T.FLOOR);
        }
        c.mark('well', mx, my);
        c.mark('orrery', mx, my - 4 > 2 ? 3 : 2);
        c.group([
          { t: 'stardoor', x: 3, y: my + 1, s: { p: 0 }, all: 1 },
          { t: 'stardoor', x: c.w - 4, y: my - 1, s: { p: 1 } },
        ]);
      },
    },
  };

  // used by the other files of this group
  Object.assign(kit, { GOLD });
}

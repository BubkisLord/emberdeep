// court — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const { max, floor, round, abs, sin, cos, hypot } = Math;
  const kit = G.kits.rules;
  const { R, B, live, sfx, foes, folk, hit, blast, def, shade, ringD, dial, P, bx, LOWT } = kit;
  const { N } = G.kits.court;
  const rf = (a, b) => a + Math.random() * (b - a);

  // ============================================================ THE SLEEPING COURT — half the court is still asleep. Hit a sleeper and it takes three times the harm; but noise wakes them
  const BRASS = ['#5a3e18', N.gd, N.gl];
  const WOOD = ['#2a1410', '#5a2e1a', '#8a4a2a'];
  P(
    'musicbox',
    16,
    20,
    2,
    (px, f) => {
      bx(px, 1, 9, 14, 10, WOOD);
      px(2, 10, 12, 1, BRASS[1]);
      px(2, 17, 12, 1, BRASS[0]);
      // the lid, propped open at a slant
      for (let i = 0; i < 8; i++) px(2 + i, 8 - floor(i * 0.7), 12 - i, 1, i ? WOOD[1] : WOOD[2]);
      px(7, 4, 2, 4, BRASS[1]);
      // the dancer on the spindle, turning
      px(7 + f, 1, 2, 3, N.sh);
      px(6, 3, 4, 1, N.vl);
      px(13, 12, 2, 2, BRASS[2]);
      px(14, 11 + f, 1, 1, BRASS[2]);
    },
    { oy: 17 },
  );
  P(
    'stand',
    12,
    30,
    2,
    (px, f) => {
      px(5, 8, 2, 19, BRASS[0]);
      px(5, 8, 1, 19, BRASS[1]);
      bx(px, 2, 26, 8, 3, BRASS);
      // three arms and their candles
      px(1, 8, 10, 1, BRASS[1]);
      px(1, 5, 1, 3, BRASS[1]);
      px(10, 5, 1, 3, BRASS[1]);
      for (const x of [1, 5, 10]) {
        px(x, 2 + (x === 5 ? -1 : 1), x === 5 ? 2 : 1, 3, N.wax);
        px(x, f + (x === 5 ? -1 : 1), 1, 2, N.fl);
      }
      px(4, 15, 4, 1, N.wax);
      px(6, 16, 1, 3, N.wax);
    },
    { oy: 28 },
  );

  // who is asleep, on every machine
  const zz = new Set();
  G.rpc.court_zz = (id, on) => (on ? zz.add(id) : zz.delete(id));
  G.on('floor', () => zz.clear());
  /** host: wake a sleeper, now or after a moment of stirring */
  const wake = (e, t = 0) => {
    if (!zz.has(e.id)) return;
    const D = e.data;
    if (t > 0) {
      if (!(D.czWake > 0)) D.czWake = t;
      return;
    }
    G.cast('court_zz', e.id, 0);
    D.czWake = 0;
    e.status.stun = 0;
    G.castFx('f4_burst', e.x, e.y - 10, { n: 6, cols: [N.gl, N.sh], sp: 40, size: 1 });
  };
  const sleep = e => {
    if (zz.has(e.id) || e.dead) return;
    G.cast('court_zz', e.id, 1);
    e.data.czHp = e.hp;
    e.data.czWake = 0;
  };
  G.courtAsleep = e => zz.has(e.id);
  // the lapdog's yapping wakes whatever sleeps near it; the butler's bell wakes the whole room
  G.on('court_bark', d => {
    for (const e of G.enemyList) if (!e.dead && G.dist(e.x, e.y, d.x, d.y) < 120) wake(e);
  });
  G.on('court_bell', d => {
    for (const e of G.enemyList) if (!e.dead && G.dist(e.x, e.y, d.x, d.y) < 400) wake(e);
  });
  const may = e => {
    const d = G.enemies[e.type];
    return !d.boss && !d.heavy && e.type !== 'court_dog' && e.type !== 'court_butler';
  };

  def('musicbox', {
    nm: 'Music Box',
    tip: 'Wind it: the tune puts nearby foes back to sleep',
    r: 7,
    solid: true,
    block: true,
    verb: 'Wind',
    cd: 12,
    light: 14,
    go(o) {
      sfx('chime', o);
      let n = 0;
      for (const e of foes(o.room, e => may(e) && G.dist(e.x, e.y, o.x, o.y) < 120)) {
        sleep(e);
        n++;
      }
      G.castFx('f4_ring', o.x, o.y, { b: 120, col: N.milk, size: 2 });
      if (n) G.castFx('f4_say', o.x, o.y, { id: 0, txt: 'Hush...', life: 1.6 });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 8);
      G.draw(c, 'bm_musicbox', k < 1.2 ? floor(o.t * 6) % 2 : 0, x, y);
      if (k < 1.5 && G.frame % 14 === 0) {
        G.part({ x: x + rf(-4, 4), y: y - 22, vx: rf(-10, 10), vy: -18, life: 1.2, col: N.milk, size: 2 });
      }
      dial(c, o, x, y + 6, 12, N.gl);
    },
  });
  def('stand', {
    nm: 'Candle Stand',
    tip: 'Shoot it over: it falls towards the foes nearest it and spills burning wax down the line',
    r: 6,
    solid: true,
    block: true,
    light: 30,
    hp: 3,
    brk(o) {
      sfx('crack', o);
      const F = foes(o.room).sort((a, b) => G.dist(a.x, a.y, o.x, o.y) - G.dist(b.x, b.y, o.x, o.y))[0];
      const a = F ? G.ang(o.x, o.y, F.x, F.y) : R.f() * TAU;
      blast(o.room, {
        shape: 'line',
        x: o.x,
        y: o.y,
        ang: G.r2(a),
        len: 110,
        w: 16,
        delay: 0.25,
        active: 2.4,
        pal: 1,
        foe: 8,
        every: 0.5,
        st: { burn: 3 },
        style: 'fire',
        src: 'burning wax',
        onFoe: e => wake(e),
      });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 2, 6);
      G.draw(c, 'bm_stand', floor(o.t * 8 + o.id) % 2, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });

  B.court = {
    rule: 'Let them sleep',
    tip: 'Sleeping foes take three times the harm from the first blow. Shots that pass close to one wake it',
    col: N.milk,
    warn: 'The long clock is about to strike',
    snd: 'bell',
    items: [
      ['musicbox', 1, 2, { gap: 5 }],
      ['stand', 2, 3],
    ],
    host(o, dt) {
      const r = o.room;
      const F = foes(r);
      // the foes already in the room when you come in: about half of the common ones are asleep on their feet
      o.czT = (o.czT || 0) + dt;
      for (const e of F) {
        const D = e.data;
        if (D.czSeen) continue;
        D.czSeen = 1;
        if (o.czT < 2.5 && may(e) && R.chance(0.5)) sleep(e);
      }
      for (const e of F) {
        if (!zz.has(e.id)) continue;
        const D = e.data;
        // the first blow on a sleeper lands three times over
        if (e.hp < D.czHp - 0.01) {
          const lost = D.czHp - e.hp;
          const v = max(1, round(lost * 2));
          G.cast('bm_n', round(e.x), round(e.y - e.r - 12), v);
          e.hp -= v;
          if (e.hp <= 0) {
            G.killEnemy(e, e.lastPid);
            continue;
          }
          wake(e);
          continue;
        }
        e.status.stun = max(e.status.stun || 0, 0.25);
        // a shot going past close by makes it stir, and it wakes a moment later
        if (!(D.czWake > 0)) {
          for (const b of G.bullets) {
            if ((b.team === 'p' || b.team === 'a') && abs(b.x - e.x) < 46 && abs(b.y - e.y) < 46 && hypot(b.x - e.x, b.y - e.y) < 46) {
              wake(e, 0.7);
              break;
            }
          }
        } else if ((D.czWake -= dt) <= 0) wake(e);
      }
    },
    start() {
      return {};
    },
    *event(o, r) {
      // the long clock strikes: every sleeper in the room wakes, and the chimes go out across the floor in rings
      for (const e of foes(r)) wake(e);
      const x = (r.x + r.w / 2) * 16;
      const y = (r.y + r.h / 2) * 16;
      const M = max(r.w, r.h) * 8 + 20;
      for (let s = 0; s < 3 && live(r); s++) {
        sfx('bell', { x, y });
        for (let rr = 24; rr < M; rr += 34) {
          blast(r, {
            shape: 'ring',
            x,
            y,
            r: rr + 9,
            r2: rr - 9,
            delay: 0.9,
            active: 0.12,
            dmg: 1,
            foe: 6,
            style: 'none',
            court: 'chime',
            src: 'the long clock',
          });
          yield 0.14;
        }
        yield 1.1;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.court !== 'chime') continue;
        const k = s.t / s.delay;
        if (k < 1) ringD(c, s.x, s.y, (s.r + s.r2) / 2, N.gl, 0.25 + 0.5 * k, 1);
        else ringD(c, s.x, s.y, (s.r + s.r2) / 2, '#ffffff', 0.9, 0);
      }
    },
    over(c, o, r) {
      // Zz over every sleeper, rising and fading; a stirring one shakes
      for (const e of foes(r, e => zz.has(e.id))) {
        const d = G.enemies[e.type];
        const x = round(e.x);
        const y = round(e.y - (d.barY || e.r + 14));
        for (let i = 0; i < 2; i++) {
          const k = (G.time * 0.7 + i * 0.5 + e.id * 0.13) % 1;
          c.globalAlpha = 1 - k;
          G.text(c, 'z', x + 3 + i * 4 + round(k * 4), y - round(k * 10), i ? N.milk : N.sh, 'c');
        }
        c.globalAlpha = 1;
      }
    },
    layout: {
      w: 1.5,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        // a long banquet table down the middle, broken in the centre where the music box stands
        for (let i = -6; i <= 6; i++) {
          if (abs(i) > 1) c.set(mx + i, my, LOWT);
        }
        c.mark('musicbox', mx, my);
        for (const s of [-1, 1]) {
          c.mark('stand', mx + s * 4, my - 3);
          c.mark('stand', mx - s * 4, my + 3);
        }
      },
    },
  };
  void [folk, hit, cos];
}

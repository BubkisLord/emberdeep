// carnival — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const { min, max, floor, round, sin, cos, hypot } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    say,
    sfx,
    ctlOf,
    sx,
    W,
    foes,
    folk,
    hit,
    blast,
    ray,
    def,
    shade,
    ringD,
    disc,
    dial,
    since,
    P,
    bx,
    LOWT,
    laneWarn,
  } = kit;

  // ============================================================ THE LAST CARNIVAL — step right up
  const TENT = ['#8a1a2a', '#d8303a', '#ff8a7a'];
  const GOLDY = ['#8a5a1a', '#e8a82a', '#ffe89a'];
  P(
    'cannon',
    26,
    18,
    1,
    px => {
      bx(px, 5, 5, 20, 9, TENT);
      px(22, 4, 4, 11, GOLDY[1]);
      px(22, 4, 1, 11, GOLDY[2]);
      px(10, 5, 2, 9, GOLDY[1]);
      px(16, 5, 2, 9, GOLDY[1]);
      px.disc(5, 9.5, 5, TENT[0]);
      px.disc(5, 9, 4, TENT[1]);
      px.disc(1, 9.5, 1.6, GOLDY[1]);
    },
    { ox: 9, oy: 9, outline: true },
  );
  P(
    'wheels',
    20,
    11,
    1,
    px => {
      px.disc(5, 5.5, 5, GOLDY[0]);
      px.disc(5, 5.5, 3.4, GOLDY[1]);
      px.disc(15, 5.5, 5, GOLDY[0]);
      px.disc(15, 5.5, 3.4, GOLDY[1]);
      px(4, 2, 2, 7, GOLDY[0]);
      px(14, 2, 2, 7, GOLDY[0]);
    },
    { oy: 5 },
  );
  P(
    'striker',
    18,
    48,
    1,
    px => {
      bx(px, 5, 7, 8, 36, ['#2a4a9a', '#4a7ae0', '#a8d0ff']);
      px(7, 9, 4, 32, '#1a1a3a');
      for (let i = 0; i < 6; i++) {
        px(8, 11 + i * 5, 2, 2, ['#ff4a5a', '#ff8a3a', '#ffc83a', '#c8e05a', '#6ad86a', '#4ac8ff'][i]);
      }
      px.disc(9, 5, 5, GOLDY[0]);
      px.disc(8.7, 4.7, 4, GOLDY[1]);
      px(7, 2, 2, 2, GOLDY[2]);
      bx(px, 1, 42, 16, 5, TENT);
    },
    { oy: 42 },
  );
  P(
    'pinata',
    22,
    20,
    2,
    (px, f) => {
      const C = ['#ff6ab0', '#ffc83a', '#4ac8ff', '#8ae05a'];
      for (let i = 0; i < 6; i++) px(4, (6 + i * 1.5) | 0, 12, 2, C[(i + f) % 4]);
      for (const x of [4, 7, 12, 15]) px(x, 14, 2, 5, C[x % 4]);
      px(15, 2, 5, 7, C[0]);
      px(18, 5, 4, 4, C[1]);
      px(15, 0, 2, 3, C[2]);
      px(18, 4, 1, 2, '#1a0a20');
      px(1, 7, 3, 2, C[3]);
    },
    { oy: 15 },
  );
  def('cannon', {
    nm: 'Circus Cannon',
    tip: 'Fire it: a very hard ball flies the way you hit it',
    r: 9,
    solid: true,
    block: true,
    light: 26,
    verb: 'Fire',
    cd: 7,
    go(o, a) {
      const A = G.r2(a.ang);
      const q = ray(o.room, o.x, o.y, A, 240, 4) || { x: o.x + cos(A) * 60, y: o.y + sin(A) * 60 };
      const L = max(40, G.dist(o.x, o.y, q.x, q.y));
      G.setObj(o, { a: A });
      sfx('laserCharge', o);
      blast(o.room, {
        shape: 'line',
        x: o.x,
        y: o.y,
        ang: A,
        len: round(L),
        w: 18,
        delay: 0.6,
        active: 0.14,
        dmg: 1,
        foe: 40,
        kb: 200,
        pid: a.pid,
        style: 'blast',
        color: '#ffc83a',
        src: 'a circus cannon',
        sfx: 'explode',
      });
      blast(o.room, {
        shape: 'circle',
        x: q.x,
        y: q.y,
        r: 34,
        delay: 0.72,
        dmg: 1,
        foe: 24,
        st: { stun: 0.8 },
        pid: a.pid,
        style: 'blast',
        color: '#ff6ab0',
        src: 'a circus cannon',
        quiet: 1,
      });
    },
    draw(c, o, x, y, k) {
      const a = o.s.a || 0;
      const b = o.s.cd && k > 0.6 && k < 0.9 ? 5 : 0;
      shade(c, x, y + 5, 12);
      G.draw(c, 'bm_cannon', 0, x - cos(a) * b, y - 5 - sin(a) * b + (o.s.cd && k < 0.6 ? sin(o.t * 60) : 0), {
        rot: a || 0.001,
      });
      G.draw(c, 'bm_wheels', 0, x, y + 3);
      dial(c, o, x, y + 11, 7, '#ffc83a');
    },
  });
  def('striker', {
    nm: 'High Striker',
    tip: 'Six good hits ring the bell and flatten the crowd',
    r: 7,
    solid: true,
    block: true,
    light: 40,
    go(o, a) {
      const n = (o.s.n || 0) + 1;
      o.hold = 5;
      if (n < 6) {
        G.setObj(o, { n });
        sfx('note' + n, o);
        return false;
      }
      G.setObj(o, { n: 0 });
      G.castSfx('bell', o.x, o.y);
      G.castFx('bm_ring', o.x, o.y - 30, { r: 120, c: '#ffc83a', l: 0.6 });
      G.castFx('bm_puff', o.x, o.y - 30, { c: ['#ff4a5a', '#ffc83a', '#4ac8ff', '#ff8ad0'], n: 40, s: 130, l: 1.2 });
      for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 125)) {
        hit(e, 26, { st: { stun: 1.6 }, pid: a.pid });
      }
    },
    upd(o, dt) {
      if (o.s.n && (o.hold -= dt) <= 0) {
        o.hold = 0.8;
        G.setObj(o, { n: o.s.n - 1 });
      }
    },
    cd: 6,
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 9);
      G.draw(c, 'bm_striker', 0, x, y);
      const n = o.s.cd && k < 0.5 ? 6 : o.s.n || 0;
      G.pen(c)(x - 3, y - 7 - n * 5, 6, 3, '#fff');
      if (!o.s.cd) G.glow(c, x, y - 37, 12, '#ffc83a', 0.3);
      dial(c, o, x, y + 7, 6, '#ffc83a');
    },
  });
  def('pinata', {
    nm: 'Piñata',
    tip: 'Break it: sweets for you, a sharp surprise for them',
    r: 8,
    solid: true,
    block: true,
    hp: 7,
    brk(o) {
      sfx('shatter', o);
      G.castFx('bm_puff', o.x, o.y, { c: ['#ff6ab0', '#ffc83a', '#4ac8ff', '#8ae05a'], n: 34, s: 120, l: 1 });
      for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 60)) {
        hit(e, 24, { kb: 180, a: G.ang(o.x, o.y, e.x, e.y) });
      }
      for (const p of folk(o.room)) G.addGold(4, p);
    },
    draw(c, o, x, y, k) {
      const z = 5 + sin(o.t * 2 + o.id) * 2;
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_pinata', floor(o.t * 3), x + (k < 0.3 ? sin(o.t * 50) * 3 : 0), y - z, {
        rot: k < 0.5 ? sin(k * 24) * 0.4 : 0.001,
      });
    },
  });
  B.carnival = {
    rule: 'Step right up',
    tip: 'Drop the foe in the spotlight before time runs out: everyone wins a prize. Too slow, and it gets angry',
    col: '#ffc83a',
    warn: 'Ladies and gentlemen: the knife act!',
    snd: 'bell',
    items: [
      ['cannon', 1, 2, { gap: 4 }],
      ['striker', 1, 1, { gap: 4 }],
      ['pinata', 1, 2],
    ],
    start: () => ({ m: 0, w: 0 }),
    begin(o) {
      o.nx = 3;
    },
    host(o, dt) {
      const r = o.room;
      const e = o.s.m && G.enemy(o.s.m);
      if (o.s.m && !e) {
        G.setObj(o, { m: 0 });
        o.nx = 6;
      } else if (e && (o.lt -= dt) <= 0) {
        G.setObj(o, { m: 0 });
        o.nx = 7;
        e.bmMad = 1;
        e.speed *= 1.4;
        e.hp = min(e.maxHp, e.hp + round(e.maxHp * 0.3));
        say('Too slow!', '#ff6a7a');
        sfx('bossRoar', e);
        G.castFx('bm_ring', e.x, e.y, { r: 60, c: '#ff4a5a', l: 0.5 });
        G.pat('ring', { n: 12, k: 'carnival_ball0', x: e.x, y: e.y, a: 0, s: 80, src: 'a sore loser' });
      } else if (!o.s.m && (o.won || 0) < 3 && (o.nx -= dt) <= 0) {
        const L = foes(r, e => !e.bmMad && !G.enemies[e.type].minor && !G.enemies[e.type].boss);
        o.nx = 2;
        if (L.length) {
          const e = R.pick(L);
          o.lt = 11 + (e.hp / max(1, G.scale().hp)) * 0.09;
          G.setObj(o, { m: e.id, l: G.r2(o.lt) });
          sfx('chime', e);
          say('Step right up!', '#ffc83a');
        }
      }
    },
    kill(r, k) {
      const o = ctlOf(r);
      if (!o || !o.s.m || k.id !== o.s.m) return;
      o.won = (o.won || 0) + 1;
      G.setObj(o, { m: 0 });
      o.nx = 7;
      say('We have a winner!', '#ffe89a');
      G.castSfx('relic', k.x, k.y);
      G.castFx('bm_puff', k.x, k.y, { c: ['#ff6ab0', '#ffc83a', '#4ac8ff', '#8ae05a'], n: 40, s: 140, l: 1.2 });
      for (const p of folk(r)) {
        G.addGold(6, p);
        G.shieldPlayer(p, 1, 3);
        G.buffPlayer(p, 'might', 6);
      }
    },
    *event(o, r) {
      const v = R.i(0, 1);
      const L = hypot(W(r), sx(r));
      const n = 9;
      for (let b = 0; b < 4 && live(r); b++) {
        const a = (b + v) % 2 ? 0.62 : -0.62;
        for (let i = 0; i < n; i++) {
          if ((i + b) % 2) {
            const q = (i - (n - 1) / 2) * 34;
            blast(r, {
              shape: 'rect',
              x: cx(r) - sin(a) * q,
              y: cy(r) + cos(a) * q,
              len: L,
              w: 15,
              ang: a,
              delay: 1.05,
              active: 0.2,
              dmg: 1,
              foe: 18,
              style: 'none',
              bm: 'knife',
              src: 'the knife act',
              sfx: i > 2 ? undefined : 'heavySlash',
            });
          }
        }
        yield 1.3;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'knife') {
          c.save();
          c.beginPath();
          c.rect(r.x * 16, r.y * 16 - 8, W(r), sx(r) + 8);
          c.clip();
          laneWarn(c, s, '#ffc83a');
          c.restore();
        }
      }
      const e = o.s.m && G.enemy(o.s.m);
      if (e && !e.dead) {
        disc(c, e.x, e.y + 3, 22, '#fff0a0', 0.28);
        ringD(c, e.x, e.y + 3, 22, '#ffc83a', 1);
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'knife' && s.t > s.delay - 0.12) {
          const k = (s.t - s.delay + 0.12) / 0.32;
          const d = (k - 0.5) * s.len;
          for (let i = -2; i < 3; i++) {
            const X = s.x + cos(s.ang) * (d + i * 44);
            const Y = s.y + sin(s.ang) * (d + i * 44) - 6;
            if (G.inRoom(r, X, Y)) G.draw(c, 'bk_carnival_knife', 0, X, Y, { rot: s.ang });
          }
        }
      }
      const e = o.s.m && G.enemy(o.s.m);
      if (e && !e.dead) {
        const k = max(0, 1 - since(o, 'm') / (o.s.l || 12));
        const x = round(e.x);
        const y = round(e.y - e.r - 20);
        c.globalAlpha = 0.1;
        c.fillStyle = '#fff0a0';
        for (let i = 0; i < 60; i++) {
          const w = 8 + i * 0.45;
          c.fillRect(round(x - w / 2), y - 46 + i * 1, round(w), 1);
        }
        c.globalAlpha = 1;
        c.fillStyle = '#0b0910';
        c.fillRect(x - 13, y, 26, 5);
        c.fillStyle = k < 0.3 && G.frame % 14 < 7 ? '#fff' : k < 0.3 ? '#ff4a5a' : '#ffc83a';
        c.fillRect(x - 12, y + 1, round(24 * k), 3);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + 0.26;
          const x = round(mx + cos(a) * 9);
          const y = round(my + sin(a) * (c.h / 2 - 3));
          if (i % 3 !== 1) c.set(x, y, LOWT);
        }
        c.mark('striker', mx, my - 2);
        c.mark('cannon', 4, my);
        c.mark('cannon', c.w - 5, my);
        c.mark('pinata', mx - 5, my + 1);
        c.mark('pinata', mx + 5, my + 1);
      },
    },
  };
}

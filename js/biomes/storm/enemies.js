// The Thunderhead — the enemies.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, abs, floor, min } = Math;
  const kit = G.kits.floor5;
  const { during, lane, rush, stomp, rf, enemy } = kit;
  const shared = G.kits.storm;
  const { N } = shared;

  // ---------- foes

  enemy('storm_spark', {
    name: 'Static Wraith',
    hp: 13,
    speed: 60,
    r: 6,
    cost: 1,
    fly: true,
    color: N.yl,
    light: 34,
    sh: 8,
    draw(c, e, o) {
      G.draw(c, 'storm_spark', e.t * 12, e.x + (e.anim === 1 ? sin(e.at * 70) * 2 : 0), e.y - 3, {
        ...o,
        rot: e.anim === 2 ? e.at * 20 : 0,
      });
      G.glow(c, e.x, e.y - 3, 14, '#ffe45a', 0.3);
      if (e.anim === 2) G.part({ x: e.x, y: e.y - 3, life: 0.3, col: '#ffe45a', size: 2 });
    },
    *brain(e) {
      yield* during(e, G.R.range(0.8, 1.5), (e, d) => G.ai.strafe(e, d, 60, 110));
      let a = G.ai.aim(e, 0.2);
      for (let i = 0; i < 2; i++) {
        G.setAnim(e, 1);
        lane(e, a, 88, 8, 0.48);
        yield 0.48;
        G.setAnim(e, 2);
        G.castSfx('zap', e.x, e.y);
        yield* rush(e, a, 88, 340);
        a = G.ai.aim(e, 0.1);
      }
      G.setAnim(e, 0);
      G.pat('ring', { n: 4, k: 'storm_bolt', x: e.x, y: e.y - 3, a, s: 104, src: 'a Static Wraith' });
      yield 0.6;
    },
  });

  enemy('storm_vane', {
    name: 'Storm Rook',
    hp: 25,
    speed: 40,
    r: 7,
    cost: 2,
    color: N.cl,
    draw(c, e, o) {
      G.draw(
        c,
        'storm_vane',
        e.anim ? floor(e.at * 16) % 4 : (e.t * 2) % 2,
        e.x,
        e.y - (e.anim ? 0 : abs(sin(e.t * 7)) * 3),
        o,
      );
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 80, 140));
      G.setAnim(e, 1);
      G.castSfx('wind', e.x, e.y);
      yield 0.55;
      const w = G.R.pick([1, -1]);
      const a = G.ai.aim(e);
      for (let i = 0; i < 7; i++) {
        G.pat('ring', {
          n: 4,
          k: 'storm_bolt',
          x: e.x,
          y: e.y - 5,
          a: a + i * 0.2 * w,
          s: 112,
          sfx: i % 2 ? undefined : 'eshoot',
          src: 'a Storm Rook',
        });
        yield 0.15;
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });

  enemy('storm_cloud', {
    name: 'Thunderhead',
    hp: 26,
    speed: 58,
    r: 9,
    cost: 2,
    fly: true,
    color: '#8a82b0',
    light: 24,
    sh: 22,
    draw(c, e, o) {
      const y = e.y - 18 + sin(e.t * 2 + e.id) * 2;
      G.draw(c, 'storm_cloud', e.anim ? 2 : (e.t * 2) % 2, e.x + (e.anim ? sin(e.at * 50) : 0), y, o);
      if (!e.anim && G.frame % 5 === 0) {
        G.part({ x: e.x + rf(-9, 9), y: y + 8, vy: 90, life: 0.16, col: '#8ab8ff' });
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1.1, 1.9), (e, d) => {
        const t = G.ai.target(e);
        if (t && G.dist(e.x, e.y, t.x, t.y) > 6) G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), e.speed, d);
      });
      for (let i = 0; i < 2; i++) {
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 27,
          delay: 0.62,
          active: 0.16,
          dmg: 1,
          style: 'shock',
          color: N.yl,
          src: 'a Thunderhead',
          sfx: 'zap',
        });
        yield 0.66;
        G.pat('ring', { n: 7, k: 'storm_hail', x: e.x, y: e.y, a: G.ai.aim(e) + PI / 7, s: 78, src: 'a Thunderhead' });
        G.setAnim(e, 0);
        yield* during(e, 0.5, (e, d) => G.ai.chase(e, d, 80));
      }
      yield 0.5;
    },
  });

  enemy('storm_rod', {
    name: 'Galvanist',
    hp: 38,
    speed: 46,
    r: 8,
    cost: 3,
    color: N.yl,
    light: 26,
    draw(c, e, o) {
      G.draw(c, 'storm_rod', e.anim ? 2 : (e.t * 6) % 2, e.x, e.y, o);
      if (e.anim) G.glow(c, e.x + e.face * 7, e.y - 22, 8 + e.at * 14, '#ffe45a', 0.5);
    },
    *brain(e) {
      yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.strafe(e, d, 90, 140));
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      const t = G.ai.target(e) || e;
      const a = G.R.range(0, PI);
      const n = 3;
      for (let i = 0; i < n; i++) {
        const q = a + (i * PI) / n;
        const L = 74;
        G.strike({
          team: 'e',
          shape: 'line',
          x: t.x - cos(q) * L,
          y: t.y - sin(q) * L,
          ang: q,
          len: L * 2,
          w: 9,
          delay: 0.78 + i * 0.14,
          active: 0.16,
          dmg: 1,
          style: 'beam',
          color: N.yl,
          src: 'a Galvanist',
          sfx: 'zap',
        });
      }
      yield 1.25;
      G.setAnim(e, 0);
      yield 0.5;
    },
  });

  enemy('storm_ram', {
    name: 'Storm Ram',
    hp: 64,
    speed: 34,
    r: 13,
    cost: 4,
    heavy: true,
    color: '#6a6098',
    light: 24,
    draw(c, e, o) {
      G.draw(
        c,
        'storm_ram',
        e.anim === 1 ? 2 : (e.t * (e.anim === 2 ? 16 : 5)) % 2,
        e.x + (e.anim === 1 ? -e.face * min(5, e.at * 9) : 0),
        e.y,
        o,
      );
      if (e.anim === 2) G.fx('f4_burst', e.x, e.y + 6, { n: 1, cols: ['#ffe45a', '#fff'], sp: 40 });
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.6), (e, d) => G.ai.chase(e, d));
      for (let i = 0; i < 2; i++) {
        const a = G.ai.aim(e, 0.15);
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        lane(e, a, 240, 22, 0.66);
        yield 0.68;
        G.setAnim(e, 2);
        const w = yield* rush(e, a, 240, 270);
        stomp(e, 5);
        G.pat('ring', { n: w ? 14 : 9, k: 'storm_orb', x: e.x, y: e.y, a, s: 72, src: 'a Storm Ram' });
        G.setAnim(e, 3);
        yield w ? 0.8 : 0.25;
      }
      G.setAnim(e, 0);
      yield 0.5;
    },
  });

  /** a shepherd the storm already took once: he plants his copper crook, and the lightning runs from it to where you stood. It goes through him too */
  enemy('storm_shepherd', {
    name: 'Struck Shepherd',
    hp: 30,
    speed: 52,
    r: 7,
    cost: 2,
    color: '#a0602e',
    light: 20,
    draw(c, e, o) {
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 : floor(e.t * 5) % 2;
      G.draw(c, 'storm_shepherd', f, e.x, e.y, o);
      if (e.anim === 1) G.glow(c, e.x + e.face * 8, e.y - 22, 6 + e.at * 12, '#ffe45a', 0.5);
      if (e.anim === 2 && G.frame % 6 === 0) {
        G.part({ x: e.x + rf(-3, 3), y: e.y - 18, vy: -16, life: 0.7, col: '#5a5060', size: 2 });
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1.2, 2), (e, d) => G.ai.strafe(e, d, 80, 130));
      const t = G.ai.target(e);
      if (!t) {
        yield 0.5;
        return;
      }
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      const x0 = e.x + e.face * 8;
      const y0 = e.y - 4;
      const a = G.ang(x0, y0, t.x, t.y);
      const L = min(210, G.dist(x0, y0, t.x, t.y) + 40);
      G.strike({
        team: 'e',
        shape: 'line',
        x: x0,
        y: y0,
        ang: a,
        len: L,
        w: 10,
        delay: 0.85,
        active: 0.16,
        dmg: 1,
        style: 'beam',
        color: N.yl,
        src: 'a Struck Shepherd',
        sfx: 'zap',
      });
      // the bolt forks where it grounds
      G.pat('fan', {
        n: 3,
        arc: 1.1,
        k: 'storm_bolt',
        x: x0 + cos(a) * L,
        y: y0 + sin(a) * L,
        a,
        s: 78,
        delay: 0.9,
        src: 'a Struck Shepherd',
      });
      yield 0.9;
      // smoking and open afterwards
      G.setAnim(e, 2);
      yield 0.9;
      G.setAnim(e, 0);
      yield 0.3;
    },
  });
}

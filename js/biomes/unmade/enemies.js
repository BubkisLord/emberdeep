// The Unmade — the enemies.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, floor, round, min, max } = Math;
  const kit = G.kits.floor6;
  const { area, during, lane, rush, rf, enemy } = kit;
  const shared = G.kits.unmade;
  const { N } = shared;

  // ---------- foes: drawings, some better than others

  enemy('unmade_scrib', {
    name: 'Scrawl',
    hp: 14,
    speed: 86,
    r: 7,
    cost: 1,
    fly: true,
    color: N.ink,
    sh: 7,
    draw(c, e, o) {
      G.draw(c, 'unmade_scrib', e.t * 10, e.x + (e.anim ? sin(e.at * 60) : 0), e.y - 2, o);
    },
    *brain(e) {
      for (let i = 0; i < 3; i++) {
        const a = G.ai.aim(e) + G.R.pick([-0.8, 0.8, 0]);
        yield* rush(e, a, 46, 150);
        yield 0.12;
      }
      G.setAnim(e, 1);
      yield 0.48;
      G.pat('fan', {
        n: 4,
        arc: 0.9,
        k: 'unmade_ink',
        x: e.x,
        y: e.y,
        a: G.ai.aim(e, 0.15),
        s: 96,
        sfx: 'eshoot',
        src: 'a Scrawl',
      });
      G.setAnim(e, 0);
      yield 0.5;
    },
  });

  enemy('unmade_stick', {
    name: 'Hanged Man',
    hp: 26,
    speed: 48,
    r: 7,
    cost: 2,
    color: N.i2,
    draw(c, e, o) {
      G.draw(c, 'unmade_stick', (e.anim ? 2 : 0) + (floor(e.t * 7) % 2), e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 90, 145));
      G.setAnim(e, 1);
      for (let i = 0; i < 3; i++) {
        yield i ? 0.24 : 0.55;
        G.pat('fan', {
          n: i === 2 ? 5 : 2,
          arc: i === 2 ? 1 : 0.22,
          k: 'unmade_dart',
          x: e.x,
          y: e.y - 5,
          a: G.ai.aim(e, 0.25),
          s: 142,
          sfx: 'eshoot',
          src: 'a Hanged Man',
        });
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });

  enemy('unmade_dot', {
    name: 'Blot',
    hp: 40,
    speed: 60,
    r: 10,
    cost: 3,
    heavy: true,
    color: N.ink,
    draw(c, e, o) {
      const z = e.anim === 2 ? sin(min(1, e.at / 0.7) * PI) * 40 : 0;
      if (z) G.pen(c).ell(e.x, e.y + 7, 10, 4, 'rgba(20,16,40,.4)');
      G.draw(c, 'unmade_dot', e.anim === 1 || e.anim === 3 ? 1 : 0, e.x, e.y - z, o);
    },
    *brain(e) {
      yield G.R.range(0.4, 0.9);
      for (let i = 0; i < 2; i++) {
        const t = G.ai.target(e);
        if (!t) break;
        const a = G.ang(e.x, e.y, t.x, t.y);
        const L = min(130, G.dist(e.x, e.y, t.x, t.y));
        G.setAnim(e, 1);
        yield 0.25;
        G.setAnim(e, 2);
        const x = e.x + cos(a) * L;
        const y = e.y + sin(a) * L;
        G.strike({
          team: 'e',
          shape: 'circle',
          x: round(x),
          y: round(y),
          r: 32,
          delay: 0.7,
          active: 0.14,
          dmg: 1,
          style: 'blast',
          color: N.i2,
          src: 'a Blot',
          sfx: 'stomp',
        });
        yield* rush(e, a, L, L / 0.7 + 1);
        if (e.at < 0.7) yield max(0.02, 0.7 - e.at);
        G.setAnim(e, 3);
        G.pat('ring', { n: 10, k: 'unmade_ink', x: e.x, y: e.y, a, s: 76, src: 'a Blot' });
        yield 0.4;
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });

  enemy('unmade_rub', {
    name: 'Effacer',
    hp: 44,
    speed: 52,
    r: 11,
    cost: 3,
    heavy: true,
    color: '#8ad86a',
    draw(c, e, o) {
      G.draw(c, 'unmade_rub', e.anim ? 2 : (e.t * 6) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
      if (e.anim === 2) {
        G.part({ x: e.x + rf(-8, 8), y: e.y + 6, vx: rf(-30, 30), vy: -20, life: 0.6, col: '#8ad86a', size: 2 });
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(0.9, 1.5), (e, d) => G.ai.chase(e, d));
      let a = G.ai.aim(e, 0.1);
      for (let i = 0; i < 3; i++) {
        G.setAnim(e, 1);
        e.face = cos(a) > 0 ? 1 : -1;
        lane(e, a, 120, 20, 0.52);
        yield 0.54;
        G.setAnim(e, 2);
        G.castSfx('wind', e.x, e.y);
        yield* rush(e, a, 120, 300);
        G.pat('fan', { n: 5, arc: 1.6, k: 'unmade_red', x: e.x, y: e.y, a: a + PI, s: 72, src: 'an Effacer' });
        a = G.ai.aim(e, 0.1);
      }
      G.setAnim(e, 0);
      yield 0.7;
    },
  });

  enemy('unmade_square', {
    name: 'Angle',
    hp: 64,
    speed: 34,
    r: 13,
    cost: 4,
    heavy: true,
    color: '#8ad0f0',
    light: 20,
    draw(c, e, o) {
      G.draw(c, 'unmade_square', e.anim ? 2 : 0, e.x, e.y - 3 + sin(e.t * 2) * 2, {
        ...o,
        rot: e.anim === 1 ? min(PI / 2, e.at * 4) * e.face : 0,
      });
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 80, 130));
      const A = area(e);
      const t = G.ai.target(e) || e;
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      for (let i = 0; i < 2; i++) {
        const x = round(t.x);
        const y = round(t.y);
        G.strike({
          team: 'e',
          shape: 'rect',
          x: A.cx,
          y,
          ang: 0,
          len: A.w,
          w: 13,
          delay: 0.85,
          active: 0.2,
          dmg: 1,
          style: 'beam',
          color: '#4a9ae0',
          src: 'a ruled line',
          sfx: 'laser',
        });
        G.strike({
          team: 'e',
          shape: 'rect',
          x,
          y: A.cy,
          ang: PI / 2,
          len: A.h,
          w: 13,
          delay: 1,
          active: 0.2,
          dmg: 1,
          style: 'beam',
          color: '#4a9ae0',
          src: 'a ruled line',
          sfx: 'laser',
        });
        yield 0.6;
      }
      G.pat('ring', {
        n: 12,
        k: 'unmade_red',
        x: e.x,
        y: e.y,
        a: G.ai.aim(e) + 0.26,
        s: 80,
        sfx: 'eshoot2',
        src: 'an Angle',
      });
      yield 0.8;
      G.setAnim(e, 0);
      yield 0.5;
    },
  });

  /** a tracing: it walks the very steps somebody took a moment ago, and the line it leaves stays wet for a while. Never double back on yourself */
  enemy('unmade_trace', {
    name: 'Tracing',
    hp: 22,
    speed: 90,
    r: 7,
    cost: 2,
    color: '#9a9aa8',
    draw(c, e, o) {
      G.draw(c, 'unmade_trace', e.anim === 1 ? 4 : floor(e.t * 8) % 4, e.x, e.y, { ...o, alpha: 0.88 });
    },
    *brain(e) {
      const D = e.data;
      const LAG = 84;
      let d = G.DT;
      let ink = 0;
      let shot = 2.5;
      for (;;) {
        let t = D.sub ? G.player(D.sub) : null;
        if (!t || t.downed || t.dead) {
          t = G.ai.target(e);
          D.sub = t && t.id;
          D.path = [];
        }
        if (!t) {
          d = (yield 0.3) || G.DT;
          continue;
        }
        D.path.push([t.x, t.y]);
        if (D.path.length > LAG) {
          const [x, y] = D.path.shift();
          const gap = G.dist(e.x, e.y, x, y);
          if (gap > 1) G.ai.go(e, G.ang(e.x, e.y, x, y), min(130, gap / d), d);
        }
        if ((ink += d) > 0.3) {
          ink = 0;
          G.strike({
            team: 'e',
            shape: 'circle',
            x: round(e.x),
            y: round(e.y),
            r: 6,
            delay: 0.5,
            active: 1.6,
            tick: 1,
            dmg: 1,
            style: 'void',
            color: N.ink,
            src: 'a wet line',
          });
        }
        if ((shot -= d) < 0) {
          shot = G.R.range(2.6, 3.4);
          G.setAnim(e, 1);
          G.pat('fan', {
            n: 3,
            arc: 0.45,
            k: 'unmade_dart',
            x: e.x,
            y: e.y - 6,
            a: G.ang(e.x, e.y, t.x, t.y),
            s: 90,
            delay: 0.45,
            sfx: 'eshoot',
            src: 'a Tracing',
          });
        } else if (e.anim === 1 && e.at > 0.5) G.setAnim(e, 0);
        d = (yield 0) || G.DT;
      }
    },
  });
}

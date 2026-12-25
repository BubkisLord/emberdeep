// Void Observatory — the enemies.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const { sin, cos, abs, floor, min } = Math;
  const kit = G.kits.floor4;
  const { live, during, enemy, rf } = kit;
  const shared = G.kits.void;
  const { N } = shared;

  // ---------- enemies

  enemy('void_mote', {
    name: 'Falling Star',
    hp: 13,
    speed: 58,
    r: 6,
    cost: 1,
    fly: true,
    color: '#ffcf52',
    light: 26,
    sh: 9,
    draw(c, e, o) {
      const b = sin(e.t * 6 + e.id) * 2;
      G.draw(c, 'void_mote', e.anim ? 2 : e.t * 5, e.x, e.y - 3 + b, {
        ...o,
        rot: e.anim ? sin(e.at * 40) * 0.15 : sin(e.t * 3) * 0.15,
        sx: e.anim ? 1 + min(0.3, e.at * 0.5) : 1,
      });
      if (G.frame % 9 === 0) G.part({ x: e.x, y: e.y - 3, vy: 6, life: 0.5, col: '#ffcf52' });
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.9), (e, d) => G.ai.strafe(e, d, 45, 85));
      G.setAnim(e, 1);
      yield 0.5;
      G.pat('ring', {
        n: 5,
        k: 'void_star',
        x: e.x,
        y: e.y - 3,
        a: G.ai.aim(e),
        s: 66,
        sfx: 'eshoot',
        src: 'a stray star',
      });
      G.setAnim(e, 0);
      yield 0.3;
    },
  });

  enemy('void_lens', {
    name: 'Lensman',
    hp: 26,
    speed: 36,
    r: 7,
    cost: 2,
    color: '#5a4ec0',
    light: 20,
    draw(c, e, o) {
      G.draw(c, 'void_lens', e.anim ? 2 : e.t * 4, e.x + (e.anim === 2 ? -e.face * 2 : 0), e.y, o);
      if (e.anim === 1) G.glow(c, e.x + e.face * 8, e.y - 8, 10 + e.at * 6, '#ff5ab0', 0.5);
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.7), (e, d) => G.ai.strafe(e, d, 110, 170));
      const a = G.ai.aim(e, 0.25);
      const y = e.y - 6;
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 1);
      G.castSfx('laserCharge', e.x, e.y);
      G.strike({
        team: 'e',
        shape: 'line',
        x: e.x,
        y,
        ang: a,
        len: 380,
        w: 7,
        delay: 0.85,
        active: 0.22,
        dmg: 1,
        style: 'beam',
        color: '#ff7ac0',
        src: 'a focused lens',
        sfx: 'laser',
      });
      yield 0.87;
      G.setAnim(e, 2);
      G.pat('line', { n: 6, k: 'void_moon', x: e.x, y, a, s: 26, s2: 120, src: 'a lensed moonbeam' });
      yield 0.7;
      G.setAnim(e, 0);
    },
  });

  enemy('void_toad', {
    name: 'Gravity Fiend',
    hp: 38,
    speed: 46,
    r: 9,
    cost: 2,
    color: '#6a4acc',
    light: 22,
    draw(c, e, o) {
      const hop = e.anim === 1 ? abs(sin(e.at * 6)) * 7 : 0;
      if (e.anim === 2) {
        const k = 1 - ((e.t * 1.6) % 1);
        c.strokeStyle = '#b088ff';
        c.globalAlpha = 0.5 * (1 - k * 0.8);
        c.beginPath();
        c.arc(e.x, e.y, 14 + k * 90, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
        if (G.frame % 2) G.fx('f4_in', e.x, e.y + 2, { n: 1, r: 80, cols: ['#b088ff', '#fff'] });
      }
      G.draw(
        c,
        'void_toad',
        e.anim === 2 ? 2 + ((e.t * 10) % 2) : e.anim === 3 ? 4 : hop > 2 ? 0 : (e.t * 2) % 2,
        e.x,
        e.y - hop,
        o,
      );
    },
    *brain(e) {
      G.setAnim(e, 1);
      yield* during(e, G.R.range(1, 1.6), (e, d) => (G.ai.dist(e) > 70 ? G.ai.chase(e, d) : G.ai.strafe(e, d, 50, 90)));
      G.setAnim(e, 2);
      G.castSfx('wind', e.x, e.y);
      for (const p of live()) {
        if (G.dist(p.x, p.y, e.x, e.y) < 170) G.buffPlayer(p, 'void_pull', 1.5);
      }
      yield 1.5;
      G.setAnim(e, 3);
      const a = G.ai.aim(e);
      G.pat('ring', {
        n: 16,
        k: 'void_dust',
        x: e.x,
        y: e.y + 2,
        a,
        s: 80,
        gap: [a + PI / 2, 0.5],
        sfx: 'eshoot2',
        src: 'a gravity well',
      });
      G.shoot({ k: 'void_moon', x: e.x, y: e.y + 2, a, s: 58, src: 'a gravity well' });
      yield 0.8;
      G.setAnim(e, 0);
      yield 0.3;
    },
  });

  enemy('void_moth', {
    name: 'Pale Moth',
    hp: 20,
    speed: 66,
    r: 7,
    cost: 2,
    fly: true,
    color: '#c8d8ff',
    light: 26,
    sh: 14,
    draw(c, e, o) {
      G.draw(c, 'void_moth', [0, 1, 2, 1][floor(e.t * 11) % 4], e.x, e.y - 6 + sin(e.t * 4) * 3, { flash: o.flash });
      if (G.frame % 6 === 0) {
        G.part({ x: e.x + rf(-8, 8), y: e.y - 2, vy: 14, life: 0.7, col: '#a8b8f0' });
      }
    },
    *brain(e) {
      const a0 = G.R.range(0, TAU);
      const w = G.R.chance(0.5) ? 1 : -1;
      let c = 0.4;
      yield* during(e, 3.2, (e, d, u) => {
        const t = G.ai.target(e);
        if (!t) return;
        const a = a0 + u * 1.2 * w;
        const X = t.x + cos(a) * 78;
        const Y = t.y + sin(a) * 58;
        const D = G.ang(e.x, e.y, X, Y);
        G.ai.go(e, D + sin(u * 7) * 0.5, min(e.speed * 1.2, G.dist(e.x, e.y, X, Y) * 3), d);
        if ((c -= d) < 0) {
          c = 0.38;
          G.shoot({
            k: 'void_dust',
            x: e.x,
            y: e.y,
            a: G.ang(e.x, e.y, t.x, t.y),
            s: 1,
            acc: 34,
            max: 74,
            delay: 0.8,
            life: 5,
            src: 'pale dust',
          });
        }
      });
      yield 0.8;
    },
  });

  enemy('void_arm', {
    name: 'The Armillary',
    hp: 62,
    speed: 30,
    r: 13,
    cost: 4,
    heavy: true,
    color: N.B2,
    light: 30,
    immune: ['poison'],
    draw(c, e, o) {
      const s = [6, 16, 26, 4][e.anim];
      G.draw(
        c,
        'void_arm',
        e.t * s,
        e.x + (e.anim === 1 ? sin(e.at * 50) : 0),
        e.y - 3 + (e.anim === 3 ? 3 : sin(e.t * 3) * 1.5),
        { flash: o.flash, rot: e.anim === 2 ? e.at * 12 * e.face : e.anim === 3 ? 0.3 : 0 },
      );
    },
    *brain(e) {
      yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.chase(e, d));
      if (G.R.chance(0.55)) {
        const a = G.ai.aim(e);
        G.setAnim(e, 1);
        G.castSfx('gear', e.x, e.y);
        G.strike({
          team: 'e',
          shape: 'line',
          x: e.x,
          y: e.y,
          ang: a,
          len: 230,
          w: 20,
          delay: 0.7,
          active: 0.1,
          dmg: 0,
          style: 'slash',
        });
        yield 0.72;
        G.setAnim(e, 2);
        let u = 0;
        let hit = false;
        let d = DT;
        while (u < 1.1 && !hit) {
          hit = G.ai.go(e, a, 225, d);
          u += d;
          d = yield 0;
        }
        G.castSfx('stomp', e.x, e.y);
        G.castFx('f4_shake', e.x, e.y, { n: 4 });
        G.pat('ring', { n: 10, k: 'void_star', x: e.x, y: e.y, a, s: 70, src: 'an armillary sphere' });
        G.setAnim(e, 3);
        yield 1.1;
      } else {
        G.setAnim(e, 1);
        yield 0.55;
        const w = G.R.chance(0.5) ? 1 : -1;
        G.pat('spiral', {
          n: 15,
          arms: 3,
          step: 0.2 * w,
          dt: 0.09,
          k: 'void_comet',
          x: e.x,
          y: e.y - 3,
          a: G.ai.aim(e) + 0.5,
          s: 78,
          sfx: 'eshoot',
          src: 'an armillary sphere',
        });
        yield 1.7;
      }
      G.setAnim(e, 0);
    },
  });
}

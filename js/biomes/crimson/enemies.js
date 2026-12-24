// Crimson Cathedral — the enemies.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const { sin, cos, abs, min } = Math;
  const kit = G.kits.floor4;
  const { during, enemy, rf } = kit;
  const shared = G.kits.crimson;
  const { C, GL } = shared;

  // ---------- enemies

  enemy('crimson_wick', {
    name: 'Wax Wretch',
    hp: 14,
    speed: 62,
    r: 6,
    cost: 1,
    color: C.w2,
    light: 40,
    draw(c, e, o) {
      const j = e.anim === 1 ? abs(sin(min(1, e.at / 0.45) * PI)) * 11 : 0;
      const k = 0.72 + (0.28 * e.hp) / e.maxHp;
      G.draw(c, 'crimson_wick', e.anim === 2 ? 3 : j > 2 ? 2 : (e.t * 4) % 2, e.x, e.y - j, { ...o, sx: 1, sy: k });
      G.draw(c, 'crimson_fire', e.t * 10, e.x, e.y - j - 8 * k, { sx: e.anim === 2 ? 1.5 : 1, flash: o.flash });
      G.glow(c, e.x, e.y - j - 10, 16, '#ff7a2a', 0.4);
    },
    *brain(e) {
      for (let i = 0; i < G.R.i(2, 3); i++) {
        G.setAnim(e, 1);
        const t = G.ai.target(e);
        yield* during(e, 0.45, (e, d) => G.ai.chase(e, d, e.speed * 1.5));
        G.setAnim(e, 0);
        yield 0.22;
      }
      if (G.ai.dist(e) < 150) {
        G.setAnim(e, 2);
        yield 0.5;
        G.pat('fan', {
          n: 3,
          arc: 0.7,
          k: 'crimson_flame',
          x: e.x,
          y: e.y - 8,
          a: G.ai.aim(e),
          s: 88,
          sfx: 'fire',
          src: 'a Wax Wretch',
        });
        G.setAnim(e, 0);
        yield 0.5;
      }
    },
    onDeath(e) {
      G.strike({
        team: 'e',
        shape: 'circle',
        x: e.x,
        y: e.y,
        r: 15,
        delay: 0.5,
        active: 2.2,
        tick: 1,
        style: 'fire',
        color: C.amb,
        src: 'spilled wax',
      });
    },
  });

  enemy('crimson_cantor', {
    name: 'Hollow Cantor',
    hp: 24,
    speed: 36,
    r: 7,
    cost: 2,
    fly: true,
    color: C.r2,
    light: 24,
    sh: 10,
    draw(c, e, o) {
      G.draw(
        c,
        'crimson_cantor',
        (e.anim ? 2 : 0) + ((e.t * (e.anim ? 9 : 4)) % 2),
        e.x,
        e.y - 3 + sin(e.t * 2.4) * 2,
        o,
      );
      if (e.anim && G.frame % 8 === 0) {
        G.fx('f4_ring', e.x, e.y - 8, { a: 3, b: 18, col: '#ff8ab0', life: 0.4, size: 1 });
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1.1, 1.8), (e, d) => G.ai.strafe(e, d, 85, 140));
      G.setAnim(e, 1);
      yield 0.5;
      const a = G.ai.aim(e);
      const s = e.id % 2 ? 1 : -1;
      for (let i = 0; i < 4; i++) {
        G.pat('fan', {
          n: 3,
          arc: 0.9,
          k: 'crimson_note',
          x: e.x,
          y: e.y - 5,
          a,
          s: 74,
          sine: [13 * (i % 2 ? s : -s), 4.5],
          life: 5,
          sfx: 'note' + (1 + ((e.id + i * 2) % 8)),
          src: 'a sour note',
        });
        yield 0.28;
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });

  enemy('crimson_censer', {
    name: 'Censer Fiend',
    hp: 27,
    speed: 44,
    r: 7,
    cost: 2,
    fly: true,
    heavy: false,
    color: C.g2,
    light: 34,
    sh: 8,
    barY: 20,
    draw(c, e, o) {
      const r = sin(e.t * (e.anim ? 9 : 3.2)) * (e.anim ? 0.95 : 0.5);
      G.draw(c, 'crimson_thurible', e.t * 5, e.x - sin(r) * -13, e.y - 14, { rot: -r, flash: o.flash });
      if (G.frame % 5 === 0) {
        G.part({
          x: e.x + sin(r) * 13,
          y: e.y - 6,
          vx: rf(-5, 5),
          vy: -16,
          life: 1,
          col: G.R.pick(['#c8a0a8', '#8a6a78', '#e8c8c0']),
          size: 2,
        });
      }
    },
    *brain(e) {
      let c = 0.5;
      yield* during(e, 2.4, (e, d, u) => {
        G.ai.strafe(e, d, 40, 95, e.speed * (1 + 0.5 * sin(u * 4)));
        if ((c -= d) < 0) {
          c = 0.8;
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 20,
            delay: 0.6,
            active: 2.4,
            tick: 1.1,
            dmg: 1,
            slowMul: 0.7,
            style: 'poison',
            color: '#d88a9a',
            src: 'burning incense',
          });
        }
      });
      G.setAnim(e, 1);
      G.castSfx('chime', e.x, e.y);
      yield 0.6;
      for (let i = 0; i < 6; i++) {
        G.pat('fan', {
          n: 2,
          arc: PI,
          k: 'crimson_flame',
          x: e.x,
          y: e.y - 4,
          a: i * 0.55 * (e.id % 2 ? 1 : -1),
          s: 70,
          sfx: 'fire',
          src: 'a Censer Fiend',
        });
        yield 0.13;
      }
      G.setAnim(e, 0);
      yield 0.4;
    },
  });

  enemy('crimson_glazier', {
    name: 'Glass Knight',
    hp: 64,
    speed: 34,
    r: 10,
    cost: 4,
    heavy: true,
    color: GL[3],
    light: 26,
    draw(c, e, o) {
      G.draw(
        c,
        'crimson_glazier',
        e.anim === 1 ? 2 : e.anim === 2 ? 3 : (e.t * 4) % 2,
        e.x + (e.anim === 1 ? sin(e.at * 50) : 0),
        e.y,
        o,
      );
      if (!e.anim) {
        const a = e.aux;
        c.strokeStyle = '#ffe9a8';
        c.globalAlpha = 0.35 + 0.15 * sin(e.t * 5);
        c.beginPath();
        c.arc(e.x, e.y - 3, 16, a - 0.9, a + 0.9);
        c.stroke();
        c.globalAlpha = 1;
      }
    },
    think(e, dt) {
      if (!e.anim) {
        const a = G.ai.aim(e);
        e.aux = G.r2(G.turn(e.aux, a, 2.2 * dt));
      }
    },
    onHurt(e, dmg, pid, ang) {
      if (!e.anim && abs(G.angDiff(ang + PI, e.aux)) < 0.95) {
        if (!(e.data.ck > G.time)) {
          e.data.ck = G.time + 0.25;
          G.castSfx('clink', e.x, e.y);
          G.castFx('f4_burst', e.x + cos(e.aux) * 13, e.y - 3 + sin(e.aux) * 13, {
            n: 4,
            cols: ['#ffe9a8', '#fff'],
            sp: 60,
            life: 0.3,
          });
        }
        return dmg * 0.2;
      }
    },
    *brain(e) {
      yield* during(e, G.R.range(1.4, 2.2), (e, d) => {
        if (G.ai.dist(e) > 34) G.ai.chase(e, d);
      });
      if (G.ai.dist(e) > 130) return;
      const a = G.ai.aim(e);
      G.setAnim(e, 1);
      e.face = cos(a) > 0 ? 1 : -1;
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 62,
        arc: 1.5,
        delay: 0.65,
        active: 0.15,
        style: 'slash',
        src: 'a Glass Knight',
        sfx: 'heavySlash',
      });
      yield 0.5;
      let d = DT;
      for (let u = 0; u < 0.16; u += d) {
        G.ai.go(e, a, 120, d);
        d = yield 0;
      }
      G.setAnim(e, 2);
      for (let k = 0; k < 4; k++) {
        G.pat('fan', {
          n: 2,
          arc: 0.3 + k * 0.38,
          k: 'crimson_p' + k,
          x: e.x,
          y: e.y - 4,
          a,
          s: 96 - k * 9,
          src: 'a Glass Knight',
        });
      }
      yield 0.75;
      G.setAnim(e, 0);
    },
    onDeath(e) {
      G.castSfx('shatter', e.x, e.y);
      for (let k = 0; k < 4; k++) {
        G.pat('ring', {
          n: 5,
          k: 'crimson_p' + k,
          x: e.x,
          y: e.y,
          a: (k * TAU) / 20,
          s: 52,
          delay: 0.25,
          life: 3,
          src: 'a shattered window',
        });
      }
    },
  });

  enemy('crimson_sexton', {
    name: 'Bell Ringer',
    hp: 32,
    speed: 30,
    r: 8,
    cost: 2,
    color: C.g1,
    light: 24,
    draw(c, e, o) {
      G.draw(c, 'crimson_sexton', e.anim ? 2 + ((e.t * 8) % 2) : (e.t * 4) % 2, e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(1.2, 2), (e, d) => G.ai.strafe(e, d, 90, 150));
      G.setAnim(e, 1);
      yield 0.3;
      const { x, y } = e;
      for (let i = 0; i < 3; i++) {
        const r = 34 + i * 34;
        G.strike({
          team: 'e',
          shape: 'ring',
          x,
          y,
          r,
          r2: r - 20,
          delay: 0.6 + i * 0.34,
          active: 0.14,
          style: 'shock',
          color: '#ffe08a',
          quiet: 1,
          src: 'a tolling bell',
        });
      }
      yield 0.6;
      for (let i = 0; i < 3; i++) {
        G.castSfx('bell', x, y);
        G.castFx('f4_ring', x, y, { a: 14 + i * 34, b: 38 + i * 34, col: '#ffe08a', life: 0.3 });
        yield 0.34;
      }
      for (const q of G.enemyList) {
        if (
          q !== e &&
          !G.enemies[q.type].boss &&
          G.dist(q.x, q.y, e.x, e.y) < 90 &&
          q.hp < q.maxHp &&
          !(q.spawnT > 0)
        ) {
          q.hp = min(q.maxHp, q.hp + q.maxHp * 0.12);
          G.castFx('heal', q.x, q.y);
        }
      }
      G.setAnim(e, 0);
      yield 0.4;
    },
  });
}

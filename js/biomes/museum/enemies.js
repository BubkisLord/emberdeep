// The Specimen Hall — the enemies.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, abs, floor, round, min } = Math;
  const kit = G.kits.floor5;
  const { during, glide, lane, rush, rf, enemy } = kit;
  const shared = G.kits.museum;
  const { N } = shared;

  // ---------- foes

  /** a death's-head hawkmoth, still on its pin. It flits, then shakes the dust off its wings over you */
  enemy('museum_moth', {
    name: "Death's-Head",
    hp: 12,
    speed: 74,
    r: 6,
    cost: 1,
    fly: true,
    color: '#a07a54',
    light: 16,
    sh: 10,
    draw(c, e, o) {
      const y = e.y - 8 + sin(e.t * 9 + e.id) * 2;
      G.draw(c, 'museum_moth', floor(e.t * (e.anim ? 22 : 14)) % 4, e.x + (e.anim ? sin(e.at * 60) : 0), y, o);
      if (e.anim && G.frame % 3 === 0) {
        G.part({ x: e.x + rf(-8, 8), y: y + 4, vy: 30, life: 0.5, col: G.R.pick(['#a07a54', '#d8ccae']), size: 1 });
      }
    },
    *brain(e) {
      // three darts, each to a fresh angle round the target, never straight at it
      for (let i = 0; i < 3; i++) {
        const t = G.ai.target(e) || e;
        const a = G.ang(t.x, t.y, e.x, e.y) + G.R.range(-1.3, 1.3);
        const d = G.R.range(40, 70);
        yield* glide(e, t.x + cos(a) * d, t.y + sin(a) * d, 0.35);
        yield 0.12;
      }
      const t = G.ai.target(e) || e;
      yield* glide(e, t.x, t.y - 4, 0.4);
      G.setAnim(e, 1);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(e.x),
        y: round(e.y),
        r: 24,
        delay: 0.62,
        active: 0.3,
        dmg: 1,
        style: 'blast',
        color: '#a07a54',
        src: "a death's-head's dust",
        sfx: 'wind',
      });
      yield 0.8;
      G.setAnim(e, 0);
      yield 0.3;
    },
  });

  /** a specimen jar that hops. When it lands, the fluid slops out; when it breaks, what was inside gets out */
  const hopTo = function* (e, x, y, t) {
    G.setAnim(e, 1);
    yield 0.42;
    G.strike({
      team: 'e',
      shape: 'circle',
      x: round(x),
      y: round(y),
      r: 17,
      delay: t,
      active: 0.1,
      dmg: 1,
      style: 'blast',
      color: N.f2,
      src: 'a hopping jar',
    });
    G.setAnim(e, 2);
    yield* glide(e, x, y, t);
    G.setAnim(e, 0);
    G.castFx('f4_burst', e.x, e.y + 4, { n: 8, cols: [N.f2, N.f3], sp: 60, life: 0.4, size: 2 });
  };
  enemy('museum_jar', {
    name: 'Specimen Jar',
    hp: 22,
    speed: 40,
    r: 7,
    cost: 2,
    color: N.f2,
    light: 14,
    draw(c, e, o) {
      if (e.anim === 2) {
        const k = min(1, e.at / 0.5);
        G.draw(c, 'museum_jar', 3, e.x, e.y - sin(k * PI) * 16, o);
      } else G.draw(c, 'museum_jar', e.anim === 1 ? 2 : floor(e.t * 3) % 2, e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(0.5, 1), () => {});
      for (let i = 0; i < 3; i++) {
        const t = G.ai.target(e) || e;
        const a = G.ang(e.x, e.y, t.x, t.y);
        const d = min(64, G.dist(e.x, e.y, t.x, t.y));
        const [x, y] = [e.x + cos(a) * d, e.y + sin(a) * d];
        if (G.blocked(x, y, 6, false)) break;
        yield* hopTo(e, x, y, 0.5);
        if (i === 2) {
          G.pat('fan', {
            n: 3,
            arc: 0.9,
            k: 'museum_drop',
            x: e.x,
            y: e.y,
            a: G.ai.aim(e),
            s: 70,
            src: 'slopped fluid',
          });
        }
        yield 0.3;
      }
      yield 0.6;
    },
    onDeath(e) {
      G.castSfx('shatter', e.x, e.y);
      const k = G.spawnEnemy('museum_jarling', e.x, e.y, { room: e.room });
      if (k) k.spawnT = 0.25;
    },
  });

  /** what was in the jar: wet, pale and quick */
  enemy('museum_jarling', {
    name: 'Pickled Thing',
    hp: 8,
    speed: 96,
    r: 5,
    cost: 1,
    touch: 1,
    color: N.bone,
    draw(c, e, o) {
      G.draw(c, 'museum_jarling', floor(e.t * 12) % 3, e.x, e.y, o);
      if (G.frame % 9 === 0) G.part({ x: e.x, y: e.y + 2, life: 0.5, col: N.f2, size: 1 });
    },
    *brain(e) {
      yield* during(e, G.R.range(0.7, 1.1), (e, d) => G.ai.chase(e, d, 96));
      // it freezes, then darts sideways: hard to pin down
      yield 0.25;
      const a = G.ai.aim(e) + G.R.pick([1, -1]) * 0.9;
      yield* rush(e, a, 40, 220);
    },
  });

  /** two dogs sewn into one. Kill it and the stitches give: both halves keep coming */
  enemy('museum_hound', {
    name: 'Stitched Hound',
    hp: 38,
    speed: 62,
    r: 9,
    cost: 3,
    color: '#848078',
    draw(c, e, o) {
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 : floor(e.t * 8) % 2;
      G.draw(c, 'museum_hound', f, e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(0.9, 1.5), (e, d) => G.ai.strafe(e, d, 60, 110));
      const a = G.ai.aim(e, 0.15);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 1);
      lane(e, a, 150, 16, 0.55);
      yield 0.55;
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      yield* rush(e, a, 150, 300);
      G.setAnim(e, 0);
      yield 0.6;
    },
    touch: e => (e.anim === 2 ? 1 : 0),
    onDeath(e) {
      G.castSfx('crack', e.x, e.y);
      for (const [type, dx] of [
        ['museum_half_f', 8],
        ['museum_half_b', -8],
      ]) {
        const h = G.spawnEnemy(type, e.x + dx * e.face, e.y, { room: e.room });
        if (h) {
          h.spawnT = 0.2;
          h.face = e.face;
        }
      }
    },
  });
  /** the front half: drags itself along by the forelegs and snaps */
  enemy('museum_half_f', {
    name: 'Front Half',
    hp: 12,
    speed: 44,
    r: 7,
    cost: 1,
    color: '#848078',
    draw(c, e, o) {
      G.draw(c, 'museum_half_f', e.anim ? 1 : floor(e.t * 4) % 2, e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, G.R.range(0.8, 1.2), (e, d) => G.ai.chase(e, d, 44));
      if (G.ai.dist(e) > 40) return;
      const a = G.ai.aim(e);
      G.setAnim(e, 1);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: 30,
        arc: 1,
        delay: 0.5,
        active: 0.1,
        dmg: 1,
        style: 'slash',
        color: N.bone,
        src: 'the front half of a dog',
        sfx: 'slash',
      });
      yield 0.8;
      G.setAnim(e, 0);
    },
  });
  /** the back half: blind, it hops about and kicks at whatever it bumps into */
  enemy('museum_half_b', {
    name: 'Back Half',
    hp: 10,
    speed: 70,
    r: 6,
    cost: 1,
    touch: 1,
    color: '#6e4a30',
    draw(c, e, o) {
      G.draw(c, 'museum_half_b', floor(e.t * 7) % 2, e.x, e.y - abs(sin(e.t * 9)) * 4, o);
    },
    *brain(e) {
      const a = G.ai.aim(e) + G.R.range(-1.2, 1.2);
      yield* rush(e, a, G.R.range(30, 60), 110);
      yield 0.35;
    },
  });

  /** a curator who never went home. It throws pins that stick in the floor, then is somewhere else */
  enemy('museum_ghost', {
    name: 'Night Curator',
    hp: 24,
    speed: 40,
    r: 7,
    cost: 2,
    fly: true,
    color: '#a8c0d4',
    light: 22,
    sh: 12,
    draw(c, e, o) {
      if (e.anim === 3) c.globalAlpha = 0.25 + 0.5 * abs(sin(e.at * 9));
      G.draw(
        c,
        'museum_ghost',
        e.anim === 2 ? 2 : e.anim === 3 ? 3 : floor(e.t * 3) % 2,
        e.x,
        e.y - 4 + sin(e.t * 2.5) * 2,
        o,
      );
      c.globalAlpha = 1;
    },
    *brain(e) {
      yield* during(e, G.R.range(1, 1.6), (e, d) => G.ai.strafe(e, d, 90, 140, 40));
      G.setAnim(e, 2);
      G.castSfx('laserCharge', e.x, e.y);
      yield 0.6;
      // the pins slow and stick in the boards: for a while the floor between you is spiked
      G.pat('fan', {
        n: 5,
        arc: 1.1,
        k: 'museum_pin',
        x: e.x,
        y: e.y - 8,
        a: G.ai.aim(e),
        s: 150,
        acc: -150,
        min: 0,
        life: 3.2,
        sfx: 'eshoot2',
        src: "a curator's pin",
      });
      yield 0.5;
      G.setAnim(e, 3);
      yield 0.5;
      // it fades, and stands up again somewhere else round you
      const t = G.ai.target(e) || e;
      const q = G.R.range(0, PI * 2);
      const [x, y] = [t.x + cos(q) * 110, t.y + sin(q) * 110];
      if (!G.blocked(x, y, 6, false)) {
        e.x = x;
        e.y = y;
      }
      yield 0.35;
      G.setAnim(e, 0);
    },
  });

  /** a great beetle under its bell jar. The glass takes every blow; once it breaks, the beetle is quick and angry */
  enemy('museum_beetle', {
    name: 'Bell-Jar Beetle',
    hp: 44,
    speed: 30,
    r: 10,
    cost: 3,
    heavy: true,
    color: '#4e8a62',
    init(e) {
      e.aux2 = 1;
      e.data.glass = 30;
    },
    draw(c, e, o) {
      const k = e.aux2 ? 0 : 3;
      G.draw(c, 'museum_beetle', k + (e.anim ? 2 : floor(e.t * 5) % 2), e.x, e.y, o);
    },
    onHurt(e, dmg) {
      const D = e.data;
      if (!e.aux2) return dmg;
      D.glass -= dmg;
      if (!(D.ck > G.time)) {
        D.ck = G.time + 0.2;
        G.castSfx('clink', e.x, e.y);
      }
      if (D.glass <= 0) {
        e.aux2 = 0;
        G.castSfx('shatter', e.x, e.y);
        G.pat('ring', { n: 6, k: 'museum_shard', x: e.x, y: e.y - 8, a: rf(0, 1), s: 90, src: 'flying glass' });
      }
      return 0;
    },
    *brain(e) {
      const sp = e.aux2 ? 30 : 58;
      yield* during(e, G.R.range(1, 1.6), (e, d) => G.ai.chase(e, d, sp));
      const a = G.ai.aim(e);
      e.face = cos(a) > 0 ? 1 : -1;
      G.setAnim(e, 1);
      const L = e.aux2 ? 70 : 140;
      lane(e, a, L, 22, 0.6);
      yield 0.6;
      yield* rush(e, a, L, e.aux2 ? 150 : 260);
      G.setAnim(e, 0);
      yield e.aux2 ? 0.8 : 0.5;
    },
    touch: e => (e.anim ? 1 : 0),
  });
}

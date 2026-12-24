// Crimson Cathedral — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const { sin, abs, floor, ceil } = Math;
  const kit = G.kits.floor4;
  const { area, someone, during, pat, enemy, rf } = kit;
  const shared = G.kits.crimson;
  const { C } = shared;

  // ---------- miniboss: Maestro Diapason, a pipe organ that got up and left

  enemy('crimson_organist', {
    name: 'The Pipe Organist',
    hp: 420,
    speed: 34,
    r: 17,
    cost: 8,
    heavy: true,
    color: C.g2,
    light: 70,
    barY: 30,
    sayY: 54,
    sh: 12,
    draw(c, e, o) {
      G.draw(
        c,
        'crimson_organ',
        e.anim ? 2 + ((e.t * 7) % 2) : (e.t * 5) % 2,
        e.x,
        e.y - (e.anim ? abs(sin(e.t * 9)) * 2 : 0),
        { flash: o.flash },
      );
      for (const s of [-1, 1]) {
        G.draw(c, 'crimson_fire', e.t * 9 + s, e.x + s * 25, e.y - 8, {});
      }
      if (e.anim && G.frame % 7 === 0) {
        G.part({ x: e.x + rf(-20, 20), y: e.y - 36, vy: -34, life: 0.8, shape: 'spr', spr: 'bk_crimson_note' });
      }
    },
    *brain(e) {
      const A = area(e);
      if (!e.data.hi) {
        e.data.hi = 1;
        yield 1;
      }
      yield* during(e, 1.2, (e, d) => G.ai.strafe(e, d, 70, 130));
      G.setAnim(e, 1);
      const k = G.R.i(0, 2);
      if (k === 0) {
        for (let v = 0; v < 3; v++) {
          const n = ceil(A.w / 30);
          const t = someone(e);
          const at = floor((t.x - A.x0) / (A.w / n));
          const order = Array.from({ length: n }, (_, i) => (i === at ? 0 : G.R.chance(0.42) ? G.R.i(0, 2) : -1));
          order[(at + G.R.pick([1, -1]) + n) % n] = -1;
          pat('lanes', {
            x: A.cx,
            y: A.y0,
            a: PI / 2,
            order,
            sp: A.w / n,
            w: 17,
            len: A.h,
            delay: 0.8,
            dt: 0.22,
            active: 0.25,
            cols: ['#ffe08a', '#ff9a6a'],
            src: 'a dreadful chord',
          });
          yield 0.8;
          for (let i = 0; i < 3; i++) {
            G.castSfx('note' + (1 + ((v * 2 + i * 2) % 8)), e.x, e.y);
            yield 0.22;
          }
        }
      } else if (k === 1) {
        for (let i = 0; i < 7; i++) {
          const a = G.ai.aim(e) + sin(i * 1.3) * 0.5;
          G.pat('fan', {
            n: 5,
            arc: 1.5,
            k: 'crimson_note',
            x: e.x,
            y: e.y - 18,
            a,
            s: 76,
            sine: [16 * (i % 2 ? 1 : -1), 3.6],
            life: 6,
            sfx: 'note' + (1 + i),
            src: 'an arpeggio',
          });
          yield 0.38;
        }
      } else {
        G.castSfx('steam', e.x, e.y);
        yield 0.4;
        for (let i = 0; i < 8; i++) {
          const t = someone(e);
          const q = i % 2 ? t : { x: G.R.range(A.x0 + 20, A.x1 - 20), y: G.R.range(A.y0 + 20, A.y1 - 20) };
          G.strike({
            team: 'e',
            shape: 'circle',
            x: q.x,
            y: q.y,
            r: 24,
            delay: 0.9,
            style: 'blast',
            color: C.g2,
            src: 'fortissimo',
            sfx: 'stomp',
          });
          yield 0.3;
        }
        G.pat('ring', {
          n: 24,
          k: 'crimson_note',
          x: e.x,
          y: e.y - 10,
          a: 0,
          s: 64,
          gap: [G.ai.aim(e) + 0.5, 0.4],
          sfx: 'note1',
          src: 'fortissimo',
        });
        yield 0.6;
      }
      G.setAnim(e, 0);
      yield 0.6;
    },
  });
}

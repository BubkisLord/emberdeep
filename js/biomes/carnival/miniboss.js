// The Last Carnival — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, floor } = Math;
  const kit = G.kits.floor6;
  const { area, someone, during, glide, inA, lane, rush, stomp, rf, enemy } = kit;
  const shared = G.kits.carnival;
  const { CONF, BALLS } = shared;

  // ---------- miniboss: Gallopade, the horse that left the carousel

  enemy('carnival_horse', {
    name: 'The Carousel',
    hp: 430,
    speed: 96,
    r: 13,
    cost: 8,
    fly: true,
    heavy: true,
    color: '#ff6ab0',
    light: 64,
    barY: 26,
    sayY: 40,
    draw(c, e, o) {
      G.draw(c, 'carnival_horse', e.anim === 1 ? 2 : (e.t * 8) % 2, e.x, e.y - 3 + sin(e.t * 6) * 4, o);
      if (G.frame % 4 === 0) {
        G.part({ x: e.x + rf(-14, 14), y: e.y + 10, vy: -14, life: 0.7, col: G.R.pick(CONF), size: 2 });
      }
    },
    *brain(e) {
      yield* during(e, 0.8, (e, d) => G.ai.strafe(e, d, 80, 120));
      const A = area(e);
      const k = G.R.i(0, 2);
      if (k === 0) {
        // round and round, tighter each lap
        const t = someone(e);
        const cx0 = G.clamp(t.x, A.x0 + 110, A.x1 - 110);
        const cy0 = G.clamp(t.y, A.y0 + 84, A.y1 - 84);
        const w = G.R.pick([1, -1]);
        const a0 = G.ang(cx0, cy0, e.x, e.y);
        yield* glide(e, ...inA(A, cx0 + cos(a0) * 118, cy0 + sin(a0) * 86, 16), 0.5);
        let c = 0;
        yield* during(e, 4.4, (e, d, u) => {
          const a = a0 + w * u * 2.7;
          const r = 1 - u * 0.14;
          const x = cx0 + cos(a) * 118 * r;
          const y = cy0 + sin(a) * 86 * r;
          e.face = x > e.x ? 1 : -1;
          [e.x, e.y] = inA(A, x, y, 14);
          if ((c -= d) < 0) {
            c = 0.17;
            G.shoot({
              k: BALLS[floor(u * 6) % 3],
              x: e.x,
              y: e.y,
              a: a + PI,
              s: 8,
              acc: 46,
              max: 82,
              delay: 0.45,
              life: 4.5,
              sfx: 'eshoot',
              src: 'a carousel',
            });
          }
        });
      } else if (k === 1) {
        for (let i = 0; i < 4; i++) {
          const t = someone(e);
          const a = G.ang(e.x, e.y, t.x, t.y);
          e.face = cos(a) > 0 ? 1 : -1;
          G.setAnim(e, 1);
          lane(e, a, 270, 24, 0.56);
          yield 0.58;
          G.castSfx('heavySlash', e.x, e.y);
          yield* rush(e, a, 270, 390);
          stomp(e, 4);
          G.pat('ring', { n: 9, k: 'carnival_corn', x: e.x, y: e.y, a, s: 80, src: 'The Carousel' });
          G.setAnim(e, 0);
          yield 0.22;
        }
      } else {
        G.setAnim(e, 1);
        yield 0.5;
        const w = G.R.pick([1, -1]);
        for (let i = 0; i < 20; i++) {
          G.pat('ring', {
            n: 5,
            k: BALLS[i % 3],
            x: e.x,
            y: e.y,
            a: i * 0.17 * w,
            s: 92,
            w: 0.3 * w,
            sfx: i % 3 ? undefined : 'eshoot',
            src: 'The Carousel',
          });
          yield 0.13;
        }
        G.setAnim(e, 0);
      }
      yield 0.3;
    },
  });
}

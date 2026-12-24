// Void Observatory — the miniboss.
'use strict';
{
  const DT = G.DT;
  const PI = Math.PI;
  const { sin, cos, min } = Math;
  const kit = G.kits.floor4;
  const { area, someone, during, enemy } = kit;

  // ---------- miniboss: Perihelia, the Errant Comet

  enemy('void_perihelia', {
    name: 'Perihelia, the Errant Comet',
    hp: 400,
    speed: 60,
    r: 11,
    cost: 8,
    fly: true,
    heavy: true,
    color: '#ffb04a',
    light: 60,
    barY: 16,
    sh: 16,
    sayY: 42,
    draw(c, e, o) {
      if (e.anim === 1) {
        const a = e.aux;
        for (let i = 1; i < 6; i++) {
          G.draw(c, 'void_perihelia', 2, e.x - cos(a) * i * 9, e.y - 4 - sin(a) * i * 9, {
            alpha: 0.5 - i * 0.08,
            sx: 1 - i * 0.12,
            flip: cos(a) < 0,
          });
        }
        G.draw(c, 'void_perihelia', 2, e.x, e.y - 4, { ...o, flip: cos(a) < 0 });
        G.fx('f4_burst', e.x, e.y, { n: 2, cols: ['#ffcf6a', '#ff8a3a', '#8fe6ff'], sp: 40 });
      } else {
        G.draw(
          c,
          'void_perihelia',
          (e.t * 6) % 2,
          e.x + (e.anim === 2 ? sin(e.at * 60) : 0),
          e.y - 5 + sin(e.t * 3) * 2,
          o,
        );
      }
    },
    *brain(e) {
      if (!e.data.hi) {
        e.data.hi = 1;
        yield 1;
      }
      yield* during(e, 1.1, (e, d) => G.ai.strafe(e, d, 80, 130));
      const A = area(e);
      const k = G.R.i(0, 2);
      if (k === 0) {
        for (let i = 0; i < 3; i++) {
          const t = someone(e);
          const a = G.ang(e.x, e.y, t.x, t.y);
          const L = min(260, G.dist(e.x, e.y, t.x, t.y) + 90);
          G.setAnim(e, 2);
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: L,
            w: 18,
            delay: 0.62,
            active: 0.1,
            dmg: 0,
            style: 'slash',
          });
          yield 0.64;
          e.aux = G.r2(a);
          G.setAnim(e, 1);
          G.castSfx('fireball', e.x, e.y);
          let c = 0;
          let go = 0;
          let d = DT;
          let side = 1;
          while (go < L) {
            if (G.ai.go(e, a, 330, d)) break;
            go += 330 * d;
            if ((c += 330 * d) > 26) {
              c = 0;
              side *= -1;
              G.shoot({
                k: 'void_comet',
                x: e.x,
                y: e.y,
                a: a + (side * PI) / 2,
                s: 2,
                acc: 40,
                max: 85,
                delay: 0.5,
                src: "a comet's tail",
              });
            }
            d = yield 0;
          }
          G.setAnim(e, 0);
          yield 0.35;
        }
      } else if (k === 1) {
        G.setAnim(e, 2);
        yield 0.6;
        for (let i = 0; i < 4; i++) {
          const a = G.ai.aim(e);
          for (const w of [0.55, -0.55]) {
            G.pat('fan', {
              n: 7,
              arc: 1.7,
              k: 'void_star',
              x: e.x,
              y: e.y,
              a,
              s: 86,
              w,
              life: 5,
              sfx: 'eshoot2',
              src: 'The Burning Comet',
            });
          }
          yield 0.55;
        }
        G.setAnim(e, 0);
      } else {
        G.setAnim(e, 2);
        yield 0.5;
        const s = G.R.chance(0.5) ? 1 : -1;
        const n = 13;
        for (let i = 0; i < 4; i++) {
          const g = G.R.i(2, n - 5);
          G.pat('wall', {
            n,
            sp: A.h / n,
            k: 'void_comet',
            x: s > 0 ? A.x0 + 6 : A.x1 - 6,
            y: A.cy,
            a: s > 0 ? 0 : PI,
            s: 92,
            gapI: [g, g + 2],
            sfx: 'wind',
            src: 'solar wind',
          });
          yield 0.95;
        }
        G.setAnim(e, 0);
      }
      yield 0.4;
    },
  });
}

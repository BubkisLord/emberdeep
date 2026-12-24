// The Unmade — the miniboss.
'use strict';
{
  const { sin, cos, floor, round } = Math;
  const kit = G.kits.floor6;
  const { area, someone, during, pat, inA, lane, rush, enemy } = kit;
  const shared = G.kits.unmade;
  const { N } = shared;

  // ---------- miniboss: the First Draft, a hero somebody gave up on

  enemy('unmade_draft', {
    name: 'The Discarded',
    hp: 420,
    speed: 66,
    r: 11,
    cost: 8,
    heavy: true,
    color: N.i3,
    light: 50,
    barY: 18,
    sayY: 38,
    draw(c, e, o) {
      if (e.anim === 2) {
        for (let i = 1; i < 4; i++) {
          G.draw(c, 'unmade_draft', 2, e.x - cos(e.aux) * i * 12, e.y - sin(e.aux) * i * 12, {
            alpha: 0.4 - i * 0.1,
            flip: e.face < 0,
          });
        }
      }
      G.draw(c, 'unmade_draft', (e.anim ? 2 : 0) + (floor(e.t * 7) % 2), e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, 0.85, (e, d) => G.ai.strafe(e, d, 70, 120));
      const A = area(e);
      const k = G.R.i(0, 2);
      if (k === 0) {
        for (let i = 0; i < 5; i++) {
          const a = G.ai.aim(e, 0.15);
          G.setAnim(e, 1);
          lane(e, a, 130, 16, 0.44);
          yield 0.46;
          e.aux = G.r2(a);
          G.setAnim(e, 2);
          G.castSfx('heavySlash', e.x, e.y);
          yield* rush(e, a, 130, 420);
          const b = G.ai.aim(e);
          G.strike({
            team: 'e',
            shape: 'cone',
            x: e.x,
            y: e.y,
            ang: G.r2(b),
            len: 52,
            arc: 2,
            delay: 0.46,
            active: 0.12,
            dmg: 1,
            style: 'slash',
            src: 'a rough sword',
            sfx: 'heavySlash',
          });
          G.setAnim(e, 1);
          yield 0.48;
        }
      } else if (k === 1) {
        G.setAnim(e, 1);
        yield 0.5;
        for (let i = 0; i < 4; i++) {
          const a = G.ai.aim(e);
          for (const w of [0.5, -0.5]) {
            G.pat('fan', {
              n: 7,
              arc: 1.8,
              k: i % 2 ? 'unmade_red' : 'unmade_ink',
              x: e.x,
              y: e.y - 5,
              a,
              s: 90,
              w,
              life: 5,
              sfx: 'eshoot2',
              src: 'the Discarded',
            });
          }
          yield 0.5;
        }
      } else {
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        for (let j = 0; j < 2; j++) {
          const t = someone(e);
          const x0 = t.x - 90;
          const y0 = t.y - 40;
          const pts = [];
          for (let i = 0; i < 8; i++) pts.push(inA(A, x0 + i * 26, y0 + (i % 2) * 80, 6).map(round));
          pat('path', { pts, w: 10, delay: 0.72, dt: 0.06, active: 0.2, cols: [N.i2, N.red], src: 'crossing-out' });
          yield 0.75;
        }
        yield 0.5;
      }
      G.setAnim(e, 0);
      yield 0.35;
    },
  });
}

// Prism Dream — the miniboss.
'use strict';
{
  const { sin, cos, abs, round } = Math;
  const kit = G.kits.floor4;
  const { during, RGB, pat, enemy } = kit;
  const shared = G.kits.crystal;
  const { Q } = shared;

  // ---------- miniboss: The Grand Kaleidoscope

  enemy('crystal_kaleido', {
    name: 'The Shattered Eye',
    hp: 410,
    speed: 46,
    r: 18,
    cost: 8,
    fly: true,
    heavy: true,
    color: Q.pk,
    light: 60,
    barY: 14,
    sh: 20,
    sayY: 38,
    draw(c, e, o) {
      const y = e.y - 4 + sin(e.t * 2) * 2;
      G.draw(c, 'crystal_kalei', e.t * (e.anim ? 10 : 4), e.x, y, {
        flash: o.flash,
        rot: e.t * (e.anim === 2 ? 9 : 0.8),
      });
      const t = G.locals()[0];
      const a = t ? G.ang(e.x, y, t.x, t.y) : 0;
      c.fillStyle = '#120e1c';
      const X = round(e.x + cos(a) * 2);
      const Y = round(y + sin(a) * 2);
      G.dot(c, X - 3, Y - 3, 7);
      c.fillStyle = '#c8562e';
      G.dot(c, X - 1, Y - 2, 3);
      c.fillStyle = '#f0c078';
      c.fillRect(X - 1, Y - 2, 1, 2);
    },
    *brain(e) {
      if (!e.data.hi) {
        e.data.hi = 1;
        yield 1;
      }
      yield* during(e, 1.1, (e, d) => G.ai.strafe(e, d, 80, 130));
      const k = G.R.i(0, 2);
      G.setAnim(e, 1);
      yield 0.5;
      if (k === 0) {
        for (let i = 0; i < 3; i++) {
          pat('rose', {
            x: e.x,
            y: e.y,
            n: 6,
            m: 4,
            a: i * 0.26,
            s: 58,
            ds: 10,
            w: 0.5,
            open: 0.3,
            dt: 0.06,
            kinds: RGB,
            by: 1,
            src: 'the Shattered Eye',
            sfx: 'chime',
          });
          yield 1.1;
        }
      } else if (k === 1) {
        let a = G.ai.aim(e);
        G.setAnim(e, 2);
        G.castSfx('laserCharge', e.x, e.y);
        yield 0.3;
        let vx = cos(a);
        let vy = sin(a);
        let c = 0;
        yield* during(e, 3.6, (e, d) => {
          const x = e.x;
          const y = e.y;
          G.ai.go(e, Math.atan2(vy, vx), 150, d);
          if (abs(e.x - x) < abs(vx) * 60 * d) {
            vx = -vx;
            G.castSfx('clink', x, y);
          }
          if (abs(e.y - y) < abs(vy) * 60 * d) {
            vy = -vy;
            G.castSfx('clink', x, y);
          }
          if ((c -= d) < 0) {
            c = 0.42;
            G.pat('ring', {
              n: 6,
              k: 'crystal_petal',
              x: e.x,
              y: e.y,
              a: G.time,
              s: 58,
              src: 'the Shattered Eye',
              sfx: 'eshoot',
            });
          }
        });
      } else {
        for (let i = 0; i < 3; i++) {
          const a = G.ai.aim(e);
          for (let j = 0; j < 3; j++) {
            pat('refract', {
              x: e.x,
              y: e.y,
              a: a + (j - 1) * 0.7,
              s: 110,
              life: 0.7,
              arc: 1.1,
              m: 2,
              s2: 72,
              src: 'the Shattered Eye',
              sfx: j ? '' : 'ice',
            });
          }
          yield 0.95;
        }
      }
      G.setAnim(e, 0);
      yield 0.5;
    },
  });
}

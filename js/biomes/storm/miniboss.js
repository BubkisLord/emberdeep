// The Thunderhead — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, round } = Math;
  const kit = G.kits.floor5;
  const { area, someone, during, glide, dots, lane, rush, enemy } = kit;
  const shared = G.kits.storm;
  const { N } = shared;

  // ---------- miniboss: The Kite That Got Away

  enemy('storm_kite', {
    name: 'The Torn Sail',
    hp: 410,
    speed: 74,
    r: 13,
    cost: 8,
    fly: true,
    heavy: true,
    color: '#ffb02a',
    light: 60,
    barY: 20,
    sh: 24,
    sayY: 36,
    draw(c, e, o) {
      const y = e.y - 10 + sin(e.t * 2.4) * 4;
      const r = sin(e.t * 1.7) * 0.22 + (e.anim === 2 ? cos(e.aux) * 0.5 : 0);
      c.fillStyle = '#8a7c68';
      let px0 = e.x;
      let py0 = y + 20;
      for (let i = 0; i < 11; i++) {
        const q = e.x - e.face * i * 3 + sin(e.t * 5 - i * 0.6) * (3 + i * 0.7);
        const z = y + 20 + i * 3.4;
        dots(c, px0, py0, q, z, 2, 1);
        if (i % 3 === 2) {
          c.fillStyle = i % 2 ? '#7a3226' : '#a8642e';
          c.fillRect(round(q) - 4, round(z) - 1, 3, 1);
          c.fillRect(round(q) - 3, round(z), 6, 1);
          c.fillRect(round(q) + 2, round(z) + 1, 3, 1);
          c.fillRect(round(q) + 1, round(z) + 2, 1, 3);
          c.fillStyle = '#8a7c68';
        }
        px0 = q;
        py0 = z;
      }
      G.draw(c, 'bk_storm_bolt', e.t * 14, px0, py0 + 3, { rot: PI / 2 });
      G.draw(c, 'storm_kite', e.anim ? 2 : (e.t * 2) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), y, {
        flash: o.flash,
        rot: r,
      });
    },
    *brain(e) {
      yield* during(e, 0.9, (e, d) => G.ai.strafe(e, d, 80, 130));
      const A = area(e);
      const k = G.R.i(0, 2);
      if (k === 0) {
        for (let i = 0; i < 4; i++) {
          const t = someone(e);
          const a = G.ang(e.x, e.y, t.x, t.y);
          const L = 230;
          G.setAnim(e, 1);
          lane(e, a, L, 24, 0.55);
          yield 0.57;
          e.aux = G.r2(a);
          G.setAnim(e, 2);
          G.castSfx('wind', e.x, e.y);
          let g = 0;
          yield* rush(e, a, L, 350, d => {
            if ((g += 350 * d) > 42) {
              g = 0;
              G.strike({
                team: 'e',
                shape: 'circle',
                x: round(e.x),
                y: round(e.y),
                r: 18,
                delay: 0.7,
                active: 0.14,
                dmg: 1,
                style: 'shock',
                color: N.yl,
                src: 'an iron key',
              });
            }
          });
          G.setAnim(e, 0);
          yield 0.2;
        }
      } else if (k === 1) {
        G.setAnim(e, 1);
        yield 0.5;
        for (let i = 0; i < 5; i++) {
          const a = G.ai.aim(e, 0.15);
          G.pat('fan', {
            n: 9,
            arc: 1.9,
            k: i % 2 ? 'storm_hail' : 'storm_bolt',
            x: e.x,
            y: e.y,
            a,
            s: i % 2 ? 80 : 106,
            sfx: 'eshoot2',
            src: 'the Torn Sail',
          });
          yield 0.42;
        }
        G.setAnim(e, 0);
      } else {
        const [x, y] = [A.cx, A.cy];
        yield* glide(e, x, y, 0.6);
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        const w = G.R.pick([0.75, -0.75]);
        const a = G.ai.aim(e) + 0.7;
        for (let i = 0; i < 4; i++) {
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a + (i * PI) / 2,
            len: 260,
            w: 11,
            delay: 0.9,
            active: 2.6,
            tick: 0.6,
            spin: w,
            dmg: 1,
            style: 'beam',
            color: N.yl,
            src: 'a live wire',
            sfx: 'laser',
          });
        }
        for (let i = 0; i < 5; i++) {
          yield 0.6;
          G.pat('ring', { n: 9, k: 'storm_hail', x: e.x, y: e.y, a: i * 0.3, s: 70, src: 'the Torn Sail' });
        }
        yield 0.6;
        G.setAnim(e, 0);
      }
      yield 0.35;
    },
  });
}

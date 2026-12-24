// Fungal Hollow — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const kit = G.kits.floor2;
  const { during, room, summon, bag, D, pat, shoot } = kit;
  const shared = G.kits.fungal;
  const { cloud } = shared;

  // ---- miniboss: Grandmother Slow, a snail with a garden ----

  G.enemies.fungal_snail = {
    name: 'The Pale Crawler',
    title: 'It Does Not Hurry',
    floor: 2,
    hp: 430,
    speed: 20,
    r: 16,
    cost: 99,
    heavy: true,
    color: '#d8688a',
    light: 60,
    barY: 26,
    sh: 7,
    draw(c, e, o) {
      if (e.anim === 2) {
        D(c, 'fungal_shell', e.at * 22, e.x, e.y + 7, o, { flip: false });
      } else if (e.anim === 3) {
        D(c, 'fungal_shell', 0, e.x + Math.sin(G.time * 55) * 1.5, e.y + 7, o);
      } else {
        D(c, e.anim ? 'fungal_snail_mad' : 'fungal_snail', e.at * (e.anim ? 7 : 4), e.x, e.y + 7, o);
      }
    },
    onHurt: (e, d) => (e.anim >= 2 ? d * 0.35 : undefined),
    *brain(e) {
      G.setAnim(e, 0);
      let q = 0;
      yield* during(1.7, dt => {
        G.ai.chase(e, dt);
        q -= dt;
        if (q <= 0) {
          q = 0.7;
          cloud(e.x - e.face * 14, e.y + 4, 17, 3.4);
        }
      });
      const at = bag(e, ['spin', 'feelers', 'garden']);
      if (at === 'spin') {
        G.setAnim(e, 3);
        G.castSfx('gear', e.x, e.y);
        yield 0.85;
        G.setAnim(e, 2);
        let a = G.ai.aim(e);
        let t = 0;
        let k = 0;
        yield* during(3.6, dt => {
          const ox = e.x;
          const oy = e.y;
          const vx = Math.cos(a);
          const vy = Math.sin(a);
          if (G.ai.go(e, a, 150, dt)) {
            const hx = Math.abs(e.x - ox) < Math.abs(vx * 150 * dt) * 0.5;
            const hy = Math.abs(e.y - oy) < Math.abs(vy * 150 * dt) * 0.5;
            a = Math.atan2(hy ? -vy : vy, hx ? -vx : vx);
            a = G.turn(a, G.ai.aim(e), 0.3);
            G.castSfx('stomp', e.x, e.y);
            G.castFx('dust', e.x, e.y);
            pat('ring', { k: 'fungal_spore', x: e.x, y: e.y, a: G.R.range(0, 1), n: 8, s: 52, life: 4 });
          } else {
            const A = room(e);
            if ((e.x < A.x0 + 12 && vx < 0) || (e.x > A.x1 - 12 && vx > 0)) a = PI - a;
            if ((e.y < A.y0 + 12 && vy < 0) || (e.y > A.y1 - 12 && vy > 0)) a = -a;
          }
          t -= dt;
          if (t <= 0) {
            t = 0.2;
            k++;
            pat('ring', { k: 'fungal_seed', x: e.x, y: e.y, a: k * 0.55, n: 2, s: 62, w: 0.5, life: 4 });
          }
        });
        G.setAnim(e, 3);
        yield 0.4;
        G.setAnim(e, 0);
        yield 1;
      }
      if (at === 'feelers') {
        G.setAnim(e, 1);
        yield 0.6;
        const a = G.ai.aim(e);
        for (let i = 0; i < 11; i++) {
          for (const s of [-1, 1]) {
            shoot({
              k: 'fungal_seed',
              x: e.x + e.face * 20,
              y: e.y - 14,
              a: a + s * (1 - i * 0.035),
              s: 92,
              w: -s * 0.85,
              life: 5,
              sfx: s > 0 ? 'eshoot' : null,
            });
          }
          yield 0.15;
        }
        yield 0.7;
      }
      if (at === 'garden') {
        G.setAnim(e, 1);
        yield 0.5;
        for (let i = 0; i < 4; i++) {
          shoot({
            k: 'fungal_glob',
            x: e.x,
            y: e.y - 16,
            a: G.ai.aim(e) + (i - 1.5) * 0.55,
            s: 120,
            acc: -80,
            min: 8,
            life: 1.5,
            end: 'ring8',
            sfx: 'eshootBig',
          });
          yield 0.3;
        }
        summon(e, 'fungal_sporeling', 2, 3);
        yield 1;
      }
    },
  };
}

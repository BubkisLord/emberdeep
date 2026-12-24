// Clockwork Foundry — the miniboss.
'use strict';
{
  const kit = G.kits.floor2;
  const { HALF, during, room, face, summon, bag, D, ev, pat } = kit;

  // ---- miniboss: Foreman Grindle ----

  G.enemies.foundry_foreman = {
    name: 'The Foreman',
    title: 'Breaker of Hands',
    floor: 2,
    hp: 420,
    speed: 42,
    r: 15,
    cost: 99,
    heavy: true,
    color: '#e8b04a',
    light: 60,
    barY: 32,
    sh: 9,
    draw(c, e, o) {
      const sp = e.anim === 4;
      if (e.anim === 3 && ev(3)) {
        G.fx('foundry_steam', e.x + e.face * 16, e.y - 18, { n: 1, r: 14, up: 22 });
      }
      D(
        c,
        [
          'foundry_foreman',
          'foundry_foreman_up',
          'foundry_foreman_down',
          'foundry_foreman_whistle',
          'foundry_foreman_down',
        ][e.anim],
        e.at * 7,
        e.x,
        e.y + 6 + (sp ? -2 : 0),
        sp ? { ...o, flip: e.at % 0.28 < 0.14 } : o,
      );
    },
    *brain(e) {
      const walk = function* (t) {
        G.setAnim(e, 0);
        yield* during(t, dt => G.ai.chase(e, dt));
      };
      yield* walk(1.1);
      const at = bag(e, ['wrench', 'whirl', 'whistle', 'wrench']);
      if (at === 'wrench') {
        for (let i = 0; i < 3; i++) {
          G.setAnim(e, 1);
          face(e);
          const a = G.ai.aim(e, 0.2);
          G.strike({
            team: 'e',
            shape: 'cone',
            x: e.x,
            y: e.y,
            len: 58,
            arc: 1.7,
            ang: a,
            delay: 0.6,
            dmg: 1,
            style: 'slash',
            src: 'The Foreman',
            sfx: 'heavySlash',
          });
          yield 0.6;
          G.setAnim(e, 2);
          pat('fan', {
            k: 'foundry_cog',
            x: e.x + Math.cos(a) * 30,
            y: e.y + Math.sin(a) * 30,
            a,
            n: 5 + i * 2,
            arc: 1.5,
            s: 60,
            acc: 50,
            max: 130,
            life: 4,
          });
          yield 0.35;
          yield* walk(0.35);
        }
      }
      if (at === 'whirl') {
        G.setAnim(e, 1);
        yield 0.7;
        G.setAnim(e, 4);
        let q = 0;
        let k = 0;
        yield* during(3.4, dt => {
          G.ai.chase(e, dt, 58);
          q -= dt;
          if (q <= 0) {
            q = 0.24;
            k++;
            pat('ring', {
              k: 'foundry_cog',
              x: e.x,
              y: e.y,
              a: k * 0.33,
              n: 3,
              s: 66,
              w: k % 8 < 4 ? 0.5 : -0.5,
              life: 5,
              sfx: 'slash',
            });
          }
        });
        G.setAnim(e, 0);
        G.castFx('foundry_steam', e.x, e.y, { n: 6 });
        yield 1.1;
      }
      if (at === 'whistle') {
        G.setAnim(e, 3);
        G.castSfx('steam', e.x, e.y);
        yield 0.7;
        summon(e, 'foundry_ticker', 2, 3);
        const A = room(e);
        const dn = G.R.chance(0.5);
        const n = Math.ceil(A.w / 26);
        const g = G.R.i(2, n - 6);
        for (let i = 0; i < 3; i++) {
          const gi = G.clamp(g + (i - 1) * 3, 1, n - 5);
          pat('wall', {
            k: 'foundry_rivet',
            x: A.cx,
            y: dn ? A.y0 + 4 : A.y1 - 4,
            a: dn ? HALF : -HALF,
            n,
            sp: 26,
            gapI: [gi, gi + 3],
            s: 62,
            life: 7,
          });
          yield 0.75;
        }
      }
    },
  };
}

// Sunken Trench — the miniboss.
'use strict';
{
  const { sin, cos, round } = Math;
  const kit = G.kits.floor5;
  const { area, someone, during, dots, inA, rush, enemy } = kit;

  // ---------- miniboss: the Empty Suit

  enemy('abyss_diver', {
    name: 'The Drowned Diver',
    hp: 420,
    speed: 44,
    r: 12,
    cost: 8,
    heavy: true,
    color: '#d8903a',
    light: 60,
    barY: 18,
    sayY: 40,
    draw(c, e, o) {
      G.draw(c, 'abyss_diver', e.anim ? 2 : (e.t * 4) % 2, e.x + (e.anim === 1 ? sin(e.at * 50) : 0), e.y, o);
      if (e.anim === 2) {
        const a = e.aux;
        const L = e.aux2;
        c.fillStyle = '#c8b89a';
        dots(c, e.x, e.y - 6, e.x + cos(a) * L, e.y - 6 + sin(a) * L, 5, 2);
      }
      if (G.frame % 14 === 0) {
        G.part({ x: e.x + 8 * e.face, y: e.y - 30, vy: -24, life: 0.9, col: '#8ae8e0', size: 2 });
      }
    },
    *brain(e) {
      yield* during(e, 1, (e, d) => G.ai.strafe(e, d, 70, 120));
      const A = area(e);
      const k = G.R.i(0, 2);
      if (k === 0) {
        for (let i = 0; i < 3; i++) {
          // harpoon, then he hauls himself along the line
          const t = someone(e);
          const a = G.ang(e.x, e.y, t.x + (t.vx || 0) * 0.2, t.y + (t.vy || 0) * 0.2);
          const L = 210;
          G.setAnim(e, 1);
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y - 6,
            ang: a,
            len: L,
            w: 12,
            delay: 0.58,
            active: 0.16,
            dmg: 1,
            style: 'slash',
            src: 'a harpoon',
            sfx: 'heavySlash',
          });
          yield 0.62;
          e.aux = G.r2(a);
          e.aux2 = L;
          G.setAnim(e, 2);
          yield* rush(e, a, L * 0.75, 360);
          G.pat('ring', { n: 10, k: 'abyss_bub', x: e.x, y: e.y, a, s: 78, sfx: 'eshoot2', src: 'the Drowned Diver' });
          G.setAnim(e, 0);
          yield 0.3;
        }
      } else if (k === 1) {
        G.setAnim(e, 1);
        G.castSfx('laserCharge', e.x, e.y);
        yield 0.5;
        for (let i = 0; i < 9; i++) {
          const t = someone(e);
          const [x, y] = i % 3 ? inA(A, t.x + G.R.range(-70, 70), t.y + G.R.range(-56, 56), 18) : [t.x, t.y];
          G.strike({
            team: 'e',
            shape: 'circle',
            x: round(x),
            y: round(y),
            r: 30,
            delay: 0.85,
            active: 0.14,
            dmg: 1,
            style: 'blast',
            color: '#ffb45a',
            src: 'a depth charge',
            sfx: 'explode',
          });
          yield 0.2;
        }
        yield 0.8;
        G.setAnim(e, 0);
      } else {
        G.setAnim(e, 1);
        yield 0.5;
        const w = G.R.pick([1, -1]);
        for (let i = 0; i < 16; i++) {
          G.pat('ring', {
            n: 4,
            k: i % 2 ? 'abyss_pearl' : 'abyss_bub',
            x: e.x,
            y: e.y - 6,
            a: i * 0.23 * w,
            s: 88,
            sfx: i % 3 ? undefined : 'eshoot',
            src: 'escaping air',
          });
          yield 0.15;
        }
        G.setAnim(e, 0);
        yield 0.3;
      }
      yield 0.35;
    },
  });
}

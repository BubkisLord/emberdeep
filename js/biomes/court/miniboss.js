// The Sleeping Court — miniboss: court_butler.
'use strict';
{
  const { sin, cos, floor, round } = Math;
  const kit = G.kits.floor6;
  const { during, lane, rush, rf, enemy } = kit;
  const { N } = G.kits.court;

  /** the butler is the only one awake. He serves the courses whether anyone wants them or not, and rings for the others */
  enemy('court_butler', {
    name: 'The Butler',
    hp: 460,
    speed: 0,
    r: 12,
    cost: 8,
    heavy: true,
    color: N.sh,
    sh: 14,
    barY: 42,
    draw(c, e, o) {
      // 0-1 walk, 2 the throw, 3-4 the bell, 5 the sweep of the tray
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 + (floor(e.t * 12) % 2) : e.anim === 3 ? 5 : floor(e.t * 4) % 2;
      G.draw(c, 'court_butler', f, e.x, e.y, o);
    },
    *brain(e) {
      const moves = ['serve', 'bell', 'sweep'];
      let last = '';
      for (;;) {
        yield* during(e, rf(0.8, 1.3), (e, d) => G.ai.chase(e, d, 48));
        const m = G.R.pick(moves.filter(k => k !== last));
        last = m;
        const t = G.ai.target(e) || e;
        e.face = t.x < e.x ? -1 : 1;
        if (m === 'serve') {
          // three plates, lobbed: each lands where it was aimed and breaks into four shards
          for (let i = 0; i < 3; i++) {
            const tt = G.ai.target(e) || e;
            const x = round(tt.x + rf(-24, 24));
            const y = round(tt.y + rf(-18, 18));
            G.setAnim(e, 1);
            G.strike({
              team: 'e',
              shape: 'circle',
              x,
              y,
              r: 14,
              delay: 0.7,
              active: 0.1,
              dmg: 1,
              style: 'blast',
              color: N.sh,
              src: 'a dinner plate',
              sfx: 'shatter',
            });
            G.castFx('f4_burst', e.x, e.y - 20, { n: 4, cols: [N.sh, '#fff'], sp: 40, life: 0.3, size: 1 });
            yield 0.35;
            G.setAnim(e, 0);
            yield 0.35;
            G.pat('ring', { n: 4, k: 'court_plate', x, y, a: rf(0, 1.5), s: 70, src: 'a broken plate' });
          }
        } else if (m === 'bell') {
          // he rings for the household: everyone asleep in the room wakes, and he hurries
          G.setAnim(e, 2);
          yield 0.5;
          G.castSfx('bell', e.x, e.y);
          G.emit('court_bell', e);
          yield 0.5;
          G.setAnim(e, 0);
          const a = G.ang(e.x, e.y, t.x, t.y);
          lane(e, a, 90, 22, 0.45);
          yield 0.45;
          yield* rush(e, a, 90, 200);
        } else {
          // the tray swept flat, the full width of him
          const a = G.ang(e.x, e.y, t.x, t.y);
          G.setAnim(e, 3);
          G.strike({
            team: 'e',
            shape: 'cone',
            x: e.x,
            y: e.y - 8,
            ang: a,
            len: 64,
            arc: 2.2,
            delay: 0.6,
            active: 0.12,
            dmg: 1,
            style: 'none',
            src: "the butler's tray",
            sfx: 'heavySlash',
          });
          yield 0.85;
          G.setAnim(e, 0);
        }
        yield 0.5;
      }
    },
  });
  void [sin, cos];
}

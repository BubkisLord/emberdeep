// Shared by the biomes of floors 5 and 6: everything floor4.js offers, plus how every boss down here arrives, circles and turns.
'use strict';
{
  const { enemy, area, during, glide } = G.kits.floor4;

  /** slow circling at arm's length: how every boss here spends its breathing space */
  const stroll = function* (e, t, sp = 74, a = 90, b = 150) {
    yield* during(e, t, (e, d) => G.ai.strafe(e, d, a, b, sp));
  };
  const burst = (e, cols, n = 24, sp = 120) => G.castFx('f4_burst', e.x, e.y, { n, cols, sp, size: 2 });
  const roar = (e, col, b = 150) => {
    G.castSfx('bossRoar', e.x, e.y);
    G.castFx('f4_ring', e.x, e.y, { b, col, size: 3 });
    G.castFx('f4_shake', e.x, e.y, { n: 8 });
  };
  const arrive = function* (e, cols) {
    G.castFx('f4_cam', e.x, e.y, { t: 3 });
    yield 1.4;
    G.castFx('f4_in', e.x, e.y, { n: 40, r: 110, cols });
    yield 0.5;
    roar(e, cols[0]);
    G.setAnim(e, 1);
    yield 1;
    G.setAnim(e, 0);
  };
  const turn = function* (e, cols) {
    G.setAnim(e, 4);
    roar(e, cols[0], 220);
    yield 0.9;
    const A = area(e);
    yield* glide(e, A.cx, A.cy, 0.7);
    burst(e, cols, 40, 170);
    yield 0.35;
    G.setAnim(e, 0);
  };

  for (const floor of [5, 6]) {
    G.kits['floor' + floor] = {
      ...G.kits.floor4,
      stroll,
      burst,
      roar,
      arrive,
      turn,
      enemy: (id, o) => enemy(id, { floor, ...o }),
    };
  }
}

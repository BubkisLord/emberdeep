// The Specimen Hall — the miniboss.
'use strict';
{
  const { sin, cos, abs, floor, round } = Math;
  const kit = G.kits.floor5;
  const { live, nearest, during, say, enemy } = kit;
  const DT = 1 / 60;

  // ---------- miniboss: the bear from the front hall. It was mounted reared up, and it only moves while nobody is looking at it

  /** is anybody aiming at it? Aim is the one thing every machine knows about every player */
  const watched = e =>
    live().some(p => G.dist(p.x, p.y, e.x, e.y) < 300 && abs(G.angDiff(p.aim || 0, G.ang(p.x, p.y, e.x, e.y))) < 0.42);
  /** a swipe of a paw with claws like hay forks */
  const swipe = function* (e) {
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    e.face = cos(a) > 0 ? 1 : -1;
    G.setAnim(e, 2);
    G.strike({
      team: 'e',
      shape: 'cone',
      x: e.x,
      y: e.y - 6,
      ang: a,
      len: 56,
      arc: 1.5,
      delay: 0.48,
      active: 0.12,
      dmg: 1,
      style: 'slash',
      color: '#e8dcc0',
      src: 'a stuffed bear',
      sfx: 'heavySlash',
    });
    yield 0.48;
    G.setAnim(e, 3);
    yield 0.45;
  };

  enemy('museum_bear', {
    name: 'The Bear in the Front Hall',
    hp: 420,
    speed: 0,
    r: 15,
    cost: 8,
    heavy: true,
    color: '#80603a',
    light: 30,
    barY: 54,
    sh: 18,
    sayY: 60,
    touch: e => (e.anim === 0 ? 1 : 0),
    draw(c, e, o) {
      // anim 0 lumbering, 1 frozen in a pose (aux: which), 2 winding up a swipe, 3 the swipe
      const f = e.anim === 1 ? e.aux : e.anim === 2 ? 3 : e.anim === 3 ? 5 : floor(e.t * 6) % 2;
      const sx = e.anim === 0 ? sin(e.t * 40) * 0.8 : 0;
      G.draw(c, 'museum_bear', f, e.x + sx, e.y, o);
      if (e.anim === 1 && G.frame % 40 < 3) G.glow(c, e.x - 3 + e.face, e.y - 41, 6, '#fff2b0', 0.8);
    },
    *brain(e) {
      const D = e.data;
      say(e, 'It only moves while nobody looks at it', 3.2);
      D.held = 0;
      for (;;) {
        if (watched(e)) {
          // still as a stuffed thing: but hold it in your sights too long and it breaks the pose anyway
          if (e.anim !== 1) {
            e.aux = G.R.pick([2, 3, 4]);
            G.setAnim(e, 1);
          }
          D.held += (yield 0) || DT;
          if (D.held > 1.7) {
            D.held = 0;
            yield* swipe(e);
            G.setAnim(e, 0);
          }
          continue;
        }
        D.held = 0;
        if (e.anim === 1) {
          G.castSfx('stomp', e.x, e.y);
          G.setAnim(e, 0);
        }
        const t = nearest(e);
        if (G.dist(e.x, e.y, t.x, t.y) < 46) {
          yield* swipe(e);
          G.setAnim(e, 0);
          continue;
        }
        const d = (yield 0) || DT;
        G.ai.go(e, G.ang(e.x, e.y, t.x, t.y), 128, d);
      }
    },
  });
  Object.assign(kit, { bearWatched: watched });
  void during;
  void round;
}

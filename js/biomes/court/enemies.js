// The Sleeping Court — the enemies.
'use strict';
{
  const PI = Math.PI;
  const { sin, cos, floor, round, min } = Math;
  const kit = G.kits.floor6;
  const { during, glide, lane, rush, rf, enemy } = kit;
  const { N } = G.kits.court;

  /** a courtier asleep on her feet. Awake, she sinks into a curtsy and comes up flinging the pins out of her hair */
  enemy('court_courtier', {
    name: 'Dozing Courtier',
    hp: 30,
    speed: 42,
    r: 7,
    cost: 2,
    color: N.vl,
    sh: 9,
    draw(c, e, o) {
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 : floor(e.t * 3) % 2;
      G.draw(c, 'court_courtier', f, e.x, e.y + (e.anim === 1 ? 2 : 0), o);
    },
    *brain(e) {
      yield* during(e, rf(0.8, 1.4), (e, d) => G.ai.chase(e, d, 30));
      const t = G.ai.target(e) || e;
      e.face = t.x < e.x ? -1 : 1;
      G.setAnim(e, 1);
      yield 0.55;
      G.setAnim(e, 2);
      G.pat('fan', { n: 5, arc: 1.1, k: 'court_pin', x: e.x, y: e.y - 14, a: G.ai.aim(e), s: 120, src: 'a hairpin' });
      G.castSfx('slash', e.x, e.y);
      yield 0.35;
      G.setAnim(e, 0);
      yield 0.6;
    },
  });

  /** a page boy with a candelabrum taller than he is. He runs, and the hot wax drips behind him in a trail */
  enemy('court_page', {
    name: 'Candle Page',
    hp: 18,
    speed: 86,
    r: 6,
    cost: 1,
    color: N.fl,
    light: 22,
    draw(c, e, o) {
      G.draw(c, 'court_page', e.anim ? 2 + (floor(e.t * 8) % 2) : floor(e.t * 8) % 2, e.x, e.y, o);
      G.glow(c, e.x, e.y - 20, 12, N.fl, 0.14);
    },
    *brain(e) {
      const t = G.ai.target(e) || e;
      // a dash past the target, not at it, dripping wax as he goes
      const a = G.ang(e.x, e.y, t.x, t.y) + rf(-0.5, 0.5);
      lane(e, a, 110, 12, 0.45);
      yield 0.45;
      G.setAnim(e, 1);
      let k = 0;
      yield* rush(e, a, 110, 180, () => {
        if (k++ % 6 === 0) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: round(e.x),
            y: round(e.y),
            r: 9,
            delay: 0.15,
            active: 2.2,
            tick: 1,
            dmg: 1,
            style: 'fire',
            color: N.wax,
            src: 'hot wax',
          });
        }
      });
      G.setAnim(e, 0);
      yield rf(0.6, 1);
    },
  });

  /** a lapdog in a ribbon. It yaps at whatever it sees, and the yapping wakes everything that sleeps near it */
  enemy('court_dog', {
    name: 'Royal Lapdog',
    hp: 14,
    speed: 104,
    r: 5,
    cost: 1,
    color: N.dl,
    draw(c, e, o) {
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 : floor(e.t * 10) % 2;
      G.draw(c, 'court_dog', f, e.x, e.y, o);
      if (e.anim === 1 && e.at < 0.4) G.text(c, 'YAP', e.x, e.y - 16 - e.at * 20, N.gl, 'c');
    },
    *brain(e) {
      yield* during(e, rf(0.6, 1), (e, d) => G.ai.chase(e, d));
      G.setAnim(e, 1);
      G.castSfx('speech', e.x, e.y);
      G.emit('court_bark', e);
      yield 0.5;
      const t = G.ai.target(e);
      if (t && G.dist(e.x, e.y, t.x, t.y) < 70) {
        const a = G.ang(e.x, e.y, t.x, t.y);
        lane(e, a, 50, 10, 0.45);
        yield 0.45;
        G.setAnim(e, 2);
        G.strike({ team: 'e', shape: 'circle', x: e.x + cos(a) * 30, y: e.y + sin(a) * 30, r: 12, delay: 0.12, active: 0.1, dmg: 1, style: 'none', src: 'a lapdog' });
        yield* rush(e, a, 40, 220);
      }
      G.setAnim(e, 0);
      yield 0.4;
    },
  });

  /** a guard of the bedchamber, halberd across his chest. He swings it flat in a long half-circle */
  enemy('court_guard', {
    name: 'Bedchamber Guard',
    hp: 56,
    speed: 36,
    r: 9,
    cost: 3,
    heavy: true,
    color: N.sl,
    sh: 11,
    draw(c, e, o) {
      const f = e.anim === 1 ? 2 : e.anim === 2 ? 3 : floor(e.t * 3) % 2;
      G.draw(c, 'court_guard', f, e.x, e.y, o);
    },
    *brain(e) {
      yield* during(e, rf(1, 1.6), (e, d) => G.ai.chase(e, d));
      const t = G.ai.target(e) || e;
      const a = G.ang(e.x, e.y, t.x, t.y);
      e.face = cos(a) < 0 ? -1 : 1;
      G.setAnim(e, 1);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y - 6,
        ang: a,
        len: 58,
        arc: 2.4,
        delay: 0.7,
        active: 0.14,
        dmg: 1,
        style: 'none',
        src: 'a halberd',
        sfx: 'heavySlash',
      });
      yield 0.7;
      G.setAnim(e, 2);
      yield 0.5;
      G.setAnim(e, 0);
      yield 0.5;
    },
  });

  /** a dust sheet off the furniture, up and drifting. It folds itself over you, and you are slow until you shake it off */
  enemy('court_sheet', {
    name: 'Dust Sheet',
    hp: 24,
    speed: 54,
    r: 8,
    cost: 2,
    fly: true,
    color: N.sh,
    draw(c, e, o) {
      const f = e.anim ? 2 + (floor(e.t * 8) % 2) : floor(e.t * 4) % 2;
      G.draw(c, 'court_sheet', f, e.x, e.y - 6 + sin(e.t * 3 + e.id) * 2, o);
    },
    *brain(e) {
      yield* during(e, rf(1, 1.8), (e, d) => G.ai.chase(e, d));
      const t = G.ai.target(e) || e;
      G.setAnim(e, 1);
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(t.x),
        y: round(t.y),
        r: 18,
        delay: 0.6,
        active: 0.2,
        dmg: 1,
        style: 'blast',
        color: N.dl,
        src: 'a dust sheet',
      });
      yield* glide(e, t.x, t.y - 2, 0.6);
      G.castFx('f4_burst', e.x, e.y, { n: 10, cols: [N.dl, N.du], sp: 60, life: 0.6, size: 2 });
      G.setAnim(e, 0);
      yield 0.7;
    },
  });
  void [PI, min];
}

// Sunless Library — the miniboss.
'use strict';
{
  const PI = Math.PI;
  const kit = G.kits.floor2;
  const { during, summon, bag, D, ev, pat, shoot } = kit;
  const shared = G.kits.library;
  const {} = shared;

  // ---- miniboss: Volume Thirteen ----

  G.enemies.library_volume = {
    name: 'The Forbidden Volume',
    title: 'Bound in Its Own Skin',
    floor: 2,
    hp: 420,
    speed: 44,
    r: 17,
    cost: 99,
    heavy: true,
    fly: true,
    color: '#cdb784',
    light: 60,
    barY: 30,
    sh: 24,
    draw(c, e, o) {
      const y = e.y - 6 + Math.sin(e.t * 3) * 3;
      if (e.anim === 2) {
        if (ev(6)) G.fx('library_pages', e.x, e.y, { n: 1 });
        D(c, 'library_vol_shut', e.at * 8, e.x + (e.at < 0.5 ? Math.sin(G.time * 60) * 1.5 : 0), y, o);
      } else {
        D(
          c,
          ['library_vol', 'library_vol_flip', '', 'library_vol_mouth'][e.anim],
          e.at * [6, 14, 0, 8][e.anim],
          e.x,
          y,
          o,
          { flip: false },
        );
      }
    },
    *brain(e) {
      G.setAnim(e, 0);
      yield* during(1.6, dt => G.ai.strafe(e, dt, 80, 120));
      const at = bag(e, ['snap', 'chapter', 'footnotes', 'tear']);
      if (at === 'snap') {
        for (let i = 0; i < 3; i++) {
          G.setAnim(e, 2);
          G.castSfx('stomp', e.x, e.y);
          const a = G.ai.aim(e, 0.3);
          const L = 150;
          G.strike({
            team: 'e',
            shape: 'line',
            x: e.x,
            y: e.y,
            ang: a,
            len: L,
            w: 26,
            delay: 0.6,
            active: 0.05,
            dmg: 0,
            style: 'slash',
          });
          yield 0.6;
          let q = 0;
          const hit = yield* during(0.5, dt => {
            q -= dt;
            if (q <= 0) {
              q = 0.12;
              for (const s of [-1, 1]) {
                shoot({ k: 'library_page', x: e.x, y: e.y, a: a + s * 1.4, s: 40, acc: 18, max: 80, life: 4 });
              }
            }
            return G.ai.go(e, a, 300, dt);
          });
          if (hit) {
            G.castFx('blast', e.x, e.y, { r: 20, color: '#f2e6c0' });
            G.castSfx('stomp', e.x, e.y);
          }
          yield 0.3;
        }
      }
      if (at === 'chapter') {
        G.setAnim(e, 1);
        G.castSfx('page', e.x, e.y);
        yield 0.55;
        G.R.i(2, 9);
        for (let i = 0; i < 6; i++) {
          const a = G.ai.aim(e);
          pat('fan', {
            k: 'library_let' + (i % 4),
            x: e.x + (i % 2 ? 12 : -12),
            y: e.y - 8,
            a: a + (i % 2 ? 0.22 : -0.22),
            n: 9,
            arc: 2.1,
            s: 40,
            acc: 42,
            max: 120,
            w: i % 2 ? 0.16 : -0.16,
            life: 5,
            sfx: 'eshoot2',
          });
          yield 0.42;
        }
        yield 0.6;
      }
      if (at === 'footnotes') {
        G.setAnim(e, 3);
        yield 0.6;
        for (let k = 0; k < 3; k++) {
          pat('ring', {
            k: 'library_blot',
            x: e.x,
            y: e.y,
            a: G.ai.aim(e) + PI,
            n: 7,
            gap: [G.ai.aim(e) + PI, 0.3],
            s: 90,
            acc: -40,
            min: 46,
            home: 0.7,
            life: 3.6,
            sfx: 'eshoot',
          });
          yield 0.85;
        }
        summon(e, 'library_flutter', 2, 3);
        yield 0.6;
      }
      if (at === 'tear') {
        G.setAnim(e, 3);
        G.castSfx('page', e.x, e.y);
        yield 0.6;
        for (let k = 0; k < 3; k++) {
          pat('ring', {
            k: 'library_page',
            x: e.x,
            y: e.y,
            a: k * 0.4,
            n: 7,
            s: 118,
            acc: -90,
            min: 8,
            life: 1.4,
            end: 'ring3',
            sfx: 'page',
          });
          yield 0.7;
        }
        yield 0.9;
      }
    },
  };
}

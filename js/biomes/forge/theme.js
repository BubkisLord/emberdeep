// Emberforge — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, hs, pg, art, stepWind, stepLooks, drawLooks, patch, viewTiles, fights, field, drawWind, drawHaz } = kit;

  // ---------- theme
  const ventT = (x, y) => (G.time + (hs(x >> 2, y >> 2) % 5) * 0.8) % 4; // 0–2.4 idle, 2.4–3.3 glow, 3.3–4 fire
  let erT = 5;
  G.themes.forge = {
    id: 'forge',
    name: 'Emberforge',
    subtitle: 'The fire has no keeper.',
    floor: 3,
    void: '#0a0609',
    edge: '#7a2a18',
    pitEdge: '#130e18',
    dark: 0.44,
    darkCol: '#0d0308',
    sight: 116,
    tiles: {
      floor: 'forge_floor',
      wallTop: 'forge_top',
      wallFace: 'forge_face',
      pit: 'forge_pit',
      haz: 'forge_lava',
      spec: 'forge_vent',
      low: 'forge_low',
      crack: 'forge_crack',
      door: 'forge_door',
    },
    specDir: false,
    decor: ['forge_dec'],
    decorDensity: 8,
    props: [
      { type: 'forge_crate', weight: 3 },
      { type: 'forge_keg', weight: 2 },
      { type: 'forge_brazier', weight: 3 },
    ],
    enemies: ['forge_cinder', 'forge_slinger', 'forge_bellows', 'forge_guard', 'forge_apprentice'],
    boss: 'forge_smith',
    miniboss: 'forge_wyrm',
    hazardStyle: { haz: 1, spec: 0.4, pit: 0.15, low: 0.5 },
    music: { root: 40, scale: 'phrygian', bpm: 132, mood: 'mech' },
    onTile(p, t, m) {
      if (t === T.HAZ) {
        G.damagePlayer(p, 1, 'lava');
      } else if (ventT((p.x / 16) | 0, (p.y / 16) | 0) > 3.3) G.damagePlayer(p, 1, 'a forge vent');
    },
    update(dt) {
      stepWind(dt);
      stepLooks();
      G.f3.stepTrails();
      if (G.frame % 7 === 0) {
        const V = viewTiles(T.HAZ);
        if (V.length) {
          const [x, y] = V[(Math.random() * V.length) | 0];
          G.part({
            x: x * 16 + rnd(2, 14),
            y: y * 16 + rnd(2, 14),
            vx: rnd(-8, 8),
            vy: rnd(-40, -16),
            life: rnd(0.5, 1.2),
            col: ['#ffd84a', '#ff8a1e', '#fff6c0'][(Math.random() * 3) | 0],
            size: Math.random() < 0.3 ? 2 : 1,
          });
        }
      }
      if (!G.isHost()) return;
      const F = fights();
      if (!F.length) return;
      erT -= dt;
      if (erT > 0) return;
      erT = G.R.range(4, 6.5);
      for (const r of F) {
        const p = G.R.pick(G.alive());
        const L = [];
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            if (G.tile(x, y) === T.HAZ) {
              const d = G.dist(x * 16 + 8, y * 16 + 8, p.x, p.y);
              if (d < 190 && d > 30) L.push([x * 16 + 8, y * 16 + 8]);
            }
          }
        }
        if (!L.length) continue;
        const [x, y] = G.R.pick(L);
        G.strike({
          team: 'e',
          shape: 'circle',
          x,
          y,
          r: 16,
          delay: 1.1,
          dmg: 1,
          style: 'fire',
          look: 'erupt',
          src: 'an eruption',
        });
        G.start(
          (function* () {
            yield 1.1;
            const f = { x, y, type: 'forge_slinger' };
            for (let i = 0; i < 3; i++) {
              const a = G.ang(x, y, p.x, p.y) + G.R.range(-0.7, 0.7);
              const d = G.R.range(40, 110);
              const X = x + cos(a) * d;
              const Y = y + sin(a) * d;
              if (G.inRoom(r, X, Y)) G.f3.lob(f, X, Y, 0.9 + i * 0.15, { src: 'an eruption' });
            }
          })(),
        );
      }
    },
    drawTile(c, x, y, t) {
      if (t === T.HAZ) {
        patch(c, x, y, t, 'forge_lava', 'forge_lava_e', (((G.time * 4) | 0) % 8) * 16 + (x & 3) + (y & 3) * 4);
        return true;
      }
      if (t === T.SPEC) {
        const v = ventT(x, y);
        c.drawImage(
          G.sprites.forge_vent.frames[v > 3.3 ? 2 : v > 2.4 ? (G.frame % 10 < 5 ? 1 : 0) : 0],
          x * 16,
          y * 16,
        );
        return true;
      }
      return false;
    },
    lights() {
      const o = [];
      for (const [x, y] of viewTiles(T.HAZ)) {
        if ((x + y * 2) % 3 === 0) o.push({ x: x * 16 + 8, y: y * 16 + 8, r: 40 });
      }
      for (const [x, y] of viewTiles(T.SPEC)) {
        if (ventT(x, y) > 2.4) o.push({ x: x * 16 + 8, y: y * 16 + 8, r: 24 });
      }
      return o;
    },
    drawUnder(c) {
      drawHaz(c, 0);
    },
    drawOver(c, ox, oy) {
      for (const [x, y] of viewTiles(T.HAZ)) {
        const h = hs(x, y);
        if (h % 4 === 0) {
          G.glow(c, x * 16 + 8, y * 16 + 8, 34, '#ff5a1a', 0.16 + 0.05 * sin(G.time * 2 + (h % 7)));
        }
        if (h % 3 === 0) {
          c.fillStyle = '#ffc890';
          for (let i = 0; i < 3; i++) {
            const q = (G.time * 16 + i * 11 + (h % 30)) % 32;
            c.globalAlpha = 0.2 * (1 - q / 32);
            c.fillRect((x * 16 + 8 + sin(q * 0.5 + (h % 9)) * 3) | 0, (y * 16 + 4 - q) | 0, 5, 1);
          }
          c.globalAlpha = 1;
        }
      } // shimmer
      for (const [x, y] of viewTiles(T.SPEC)) {
        if (ventT(x, y) > 3.3) {
          G.draw(c, 'forge_flame', G.time * 14 + x, x * 16 + 8, y * 16 + 12);
        }
      }
      drawLooks(c);
      field(c, ox, oy, 44, 9, -30, 1.1, (x, y, i, u) => {
        c.globalAlpha = 0.25 + 0.55 * Math.abs(sin(G.time * 2 + i));
        c.fillStyle = u > 0.6 ? '#ffb52a' : u > 0.3 ? '#ff6a1a' : '#6e5a66';
        c.fillRect((x + sin(G.time * 1.7 + i) * 6) | 0, y, u > 0.85 ? 2 : 1, u > 0.85 ? 2 : 1);
      });
      c.globalAlpha = 1;
      drawWind(c, ox, oy, '#ffb52a');
    },
  };
  art(
    'forge_flame',
    16,
    24,
    3,
    (px, f, x) => {
      const h = [20, 23, 18][f];
      const w = [0, 2, -2][f];
      pg(
        x,
        [
          [1, 24],
          [3, 24 - h * 0.6],
          [6, 24 - h * 0.4],
          [8 + w, 24 - h],
          [11, 24 - h * 0.5],
          [13, 24 - h * 0.7],
          [15, 24],
        ],
        ['#d83a10', '#ff8a1e', '#ffb52a'],
      );
      pg(
        x,
        [
          [4, 24],
          [8 - w * 0.5, 24 - h * 0.6],
          [12, 24],
        ],
        '#fff6c0',
      );
    },
    { oy: 22, rim: false, outline: '#5e1612' },
  );
}

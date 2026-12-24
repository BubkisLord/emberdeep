// Clockwork Foundry — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const kit = G.kits.floor2;
  const { motes, rug, drawActs, drawGrabs, stepActs } = kit;
  const shared = G.kits.foundry;
  const { drawRails, glows } = shared;

  const vent = (x, y) => {
    const p = (G.time + (((x >> 2) + (y >> 2)) % 3) * 1.1) % 3.3;
    return p < 1.9 ? 0 : p < 2.6 ? 1 : 2;
  }; // idle 1.9s, glow .7s, steam .7s
  G.themes.foundry = {
    id: 'foundry',
    name: 'Clockwork Foundry',
    subtitle: 'The machines never stopped.',
    floor: 2,
    void: '#0b0706',
    edge: 'rgba(232,168,80,.4)',
    pitEdge: '#070404',
    dark: 0.4,
    darkCol: '#0c0806',
    sight: 128,
    tiles: {
      floor: 'foundry_floor',
      wallTop: 'foundry_top',
      wallFace: 'foundry_face',
      pit: 'foundry_pit',
      haz: 'foundry_vent',
      spec: 'foundry_belt',
      low: 'foundry_low',
      crack: 'foundry_crack',
      door: 'foundry_door',
    },
    specDir: true,
    decor: [],
    decorDensity: 9,
    props: [
      { type: 'foundry_crate', weight: 4 },
      { type: 'foundry_boiler', weight: 2 },
      { type: 'foundry_lamp', weight: 2 },
    ],
    enemies: ['foundry_ticker', 'foundry_spitter', 'foundry_sawyer', 'foundry_piston', 'foundry_wasp'],
    boss: 'foundry_boss',
    bosses: ['foundry_boss', 'foundry_nine'],
    miniboss: 'foundry_foreman',
    hazardStyle: { haz: 0.55, spec: 1, pit: 0.4, low: 0.6 },
    music: { root: 45, scale: 'dorian', bpm: 120, mood: 'mech' },
    onTile(p, tile, m) {
      if (tile === T.SPEC) return { x: [46, 0, -46, 0][m & 3], y: [0, 46, 0, -46][m & 3] };
      if (vent(Math.floor(p.x / 16), Math.floor(p.y / 16)) === 2 && p.iframes <= 0) {
        G.damagePlayer(p, 1, 'a steam vent');
      }
    },
    drawTile(c, x, y, t) {
      if (t !== T.HAZ) return false;
      const v = vent(x, y);
      const j = v === 1 ? (G.frame >> 1) % 2 : 0;
      c.drawImage(G.sprites.foundry_vent.frames[v], x * 16 + j, y * 16);
      return true;
    },
    update(dt) {
      stepActs(dt);
      if (G.frame % 4) return;
      const cx = Math.floor(G.cam.x / 16);
      const cy = Math.floor(G.cam.y / 16);
      if (G.parts.length < 420) {
        for (let i = 0; i < 26; i++) {
          const x = cx + Math.floor(Math.random() * 32 - 16);
          const y = cy + Math.floor(Math.random() * 20 - 10);
          if (G.tile(x, y) === T.HAZ && vent(x, y) === 2) {
            G.part({
              x: x * 16 + 3 + Math.random() * 10,
              y: y * 16 + 10,
              vx: Math.random() * 8 - 4,
              vy: -46,
              life: 0.5,
              shape: 'spr',
              spr: 'foundry_puff',
              f: (Math.random() * 3) | 0,
            });
          }
        }
      }
      if (Math.random() < 0.08) {
        G.fx('foundry_steam', G.cam.x + (Math.random() - 0.5) * 440, G.cam.y + (Math.random() - 0.5) * 260, {
          n: 2,
          r: 5,
          up: 20,
        });
      }
    },
    drawUnder(c) {
      rug(c, 'foundry_dial', 0.5);
      drawRails(c);
      drawActs(c, 0);
      const X = Math.floor((G.cam.x - 300) / 230);
      const Y = Math.floor((G.cam.y - 200) / 190);
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 4; i++) {
          const a = X + i;
          const b = Y + j;
          G.draw(c, 'foundry_shadowgear', 0, a * 230 + (b & 1) * 115 + 60, b * 190 + 70, {
            alpha: 0.13,
            rot: G.time * 0.16 * ((a + b) & 1 ? 1 : -1),
          });
        }
      }
    },
    drawOver(c, ox, oy) {
      drawActs(c, 1);
      drawGrabs(c);
      for (const g of glows()) {
        if (g.col !== 'steam') {
          G.glow(c, g.x, g.y, g.r, g.col, g.a + Math.sin(G.time * 9 + (g.h % 7)) * 0.05);
          continue;
        }
        for (const [vx, k] of [
          [g.x, 0],
          [g.x + 16, 1],
        ]) {
          const X = vx >> 4;
          const Y = g.y >> 4;
          if (G.tile(X, Y) !== T.HAZ || vent(X, Y) !== 2) continue;
          for (let i = 0; i < 3; i++) {
            const q = (G.time * 2.6 + i / 3 + k * 0.5) % 1;
            G.draw(c, 'foundry_puff', q * 3, vx + Math.sin(i * 9 + X) * 4, g.y + 4 - q * 20, { alpha: 0.8 * (1 - q) });
          }
        }
      }
      for (const o of G.objs) {
        if (o.type === 'foundry_lamp') G.glow(c, o.dx, o.dy - 14, 30, '#ffa53a', 0.3);
      }
      motes(14, ox, oy, 5, -14, (x, y, i, t) => {
        c.fillStyle = Math.sin(t * 5 + i) > 0 ? '#ffc04a' : '#a5492a';
        c.fillRect(x, y, 1, 1);
      });
    },
    lights: () => glows().filter(g => g.r > 1),
  };
  // decor frames must be separate sprites (render picks by array index)
  G.themes.foundry.decor = [0, 1, 2, 3, 4, 5].map(i => {
    const n = 'foundry_decor' + i;
    const s = G.sprites.foundry_decor;
    G.sprites[n] = { ...s, name: n, frames: [s.frames[i]], white: [null] };
    return n;
  });
}

// Frostbound Vault — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { hs, wind, stepWind, stepLooks, drawLooks, patch, fights, field, drawWind } = kit;

  // ---------- theme
  let gustT = 9;
  let iceT = 5;
  G.themes.frost = {
    id: 'frost',
    name: 'Frostbound Vault',
    subtitle: 'Nothing that froze here is dead.',
    floor: 3,
    void: '#12123a',
    edge: '#eef8ff',
    pitEdge: '#262a66',
    dark: 0.4,
    darkCol: '#0a0c34',
    sight: 128,
    tiles: {
      floor: 'frost_floor',
      wallTop: 'frost_top',
      wallFace: 'frost_face',
      pit: 'frost_pit',
      haz: 'frost_haz',
      spec: 'frost_ice',
      low: 'frost_low',
      crack: 'frost_crack',
      door: 'frost_door',
    },
    specDir: false,
    decor: ['frost_dec'],
    decorDensity: 9,
    props: [
      { type: 'frost_snowman', weight: 3 },
      { type: 'frost_coffin', weight: 2 },
      { type: 'frost_brazier', weight: 3 },
    ],
    enemies: ['frost_mite', 'frost_archer', 'frost_wisp', 'frost_golem', 'frost_abbot'],
    boss: 'frost_sisters',
    miniboss: 'frost_mammoth',
    hazardStyle: { haz: 0.1, spec: 1, pit: 0.4, low: 0.5 },
    music: { root: 57, scale: 'lydian', bpm: 96, mood: 'cosmic' },
    onTile(p, t) {
      if (t === T.HAZ) {
        G.damagePlayer(p, 1, 'rime thorns');
      } else {
        p.slip = 0.955;
      }
    },
    update(dt) {
      stepWind(dt);
      stepLooks();
      if (!G.isHost()) return;
      const F = fights();
      if (!F.length) {
        gustT = Math.max(gustT, 4);
        return;
      }
      gustT -= dt;
      iceT -= dt;
      if (gustT <= 0) {
        gustT = G.R.range(9, 14);
        wind(0, G.R.pick([0, PI, 0.4, PI - 0.4]), 0, 34, 1.3, 2.4);
      }
      if (iceT <= 0) {
        iceT = G.R.range(3.2, 5.5);
        for (const r of F) {
          for (let i = 0; i < 3; i++) {
            const p = G.R.pick(G.alive());
            const s = i ? G.freeSpot(r, 20) : { x: p.x + (p.vx || 0) * 0.4, y: p.y + (p.vy || 0) * 0.4 };
            if (G.inRoom(r, s.x, s.y)) {
              G.strike({
                team: 'e',
                shape: 'circle',
                x: s.x,
                y: s.y,
                r: 13,
                delay: 1 + i * 0.25,
                dmg: 1,
                style: 'ice',
                look: 'icicle',
                src: 'a falling icicle',
              });
            }
          }
        }
      }
    },
    drawTile(c, x, y, t) {
      if (t !== T.SPEC) return false;
      patch(c, x, y, t, 'frost_ice', 'frost_ice_e', hs(x, y) >>> 3);
      const g = (G.time * 9 + x * 3 + y * 5) % 90;
      if (g < 8) {
        c.fillStyle = '#fff';
        G.dot(c, (x * 16 + g + 3) | 0, (y * 16 + 12 - g) | 0, 2);
      }
      return true;
    },
    drawOver(c, ox, oy) {
      drawLooks(c);
      field(c, ox, oy, 70, -26, 34, 1, (x, y, i, u) => {
        c.globalAlpha = 0.5 + u * 0.5;
        c.fillStyle = u > 0.75 ? '#fff' : '#cfe6fb';
        const s = u > 0.8 ? 2 : 1;
        c.fillRect((x + sin(G.time * 1.3 + i) * 5) | 0, y, s, s);
      });
      c.globalAlpha = 1;
      drawWind(c, ox, oy, '#fff');
    },
  };
}

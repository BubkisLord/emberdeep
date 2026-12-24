// dev.js — developer mode (Settings → Developer): damage keys, every room on the map, travel anywhere. Solo or as host only; a guest in somebody else's game gets none of it.
'use strict';
{
  const STEPS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 100, 1000];
  let at = 3;
  const on = () => !!G.settings.dev && G.isHost();
  const D = (G.dev = {
    on,
    /** damage multiplier for this machine's players */
    mult: () => (on() ? STEPS[at] : 1),
    key(c) {
      if (!on()) return false;
      const d = G.input.isKey('dmgUp', c) ? 1 : G.input.isKey('dmgDn', c) ? -1 : 0;
      if (!d) return false;
      const n = G.clamp(at + d, 0, STEPS.length - 1);
      G.sfx(n === at ? 'deny' : 'uiMove');
      at = n;
      return true;
    },
    /** draw the whole floor on the map, corridors and secret rooms included */
    reveal() {
      const f = G.floor;
      const W = G.T.WALL;
      if (!on() || !f || !f.seen) return;
      for (const r of f.rooms) G.revealRoom(r);
      for (let y = 0; y < f.h; y++) {
        for (let x = 0; x < f.w; x++) {
          let open = false;
          for (let j = -1; j < 2 && !open; j++) {
            for (let i = -1; i < 2; i++) {
              const t = G.tile(x + i, y + j);
              if (t && t !== W) {
                open = true;
                break;
              }
            }
          }
          if (open) G.revealTile(x, y);
        }
      }
    },
    sync() {
      if (!G.settings.dev) at = 3;
      D.reveal();
    },
  });
  G.on('floor', () => D.reveal());
}

// Fungal Hollow — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const kit = G.kits.floor2;
  const { hsh, mask, tileDraw, motes, rug, drawActs, drawGrabs, stepActs } = kit;
  const shared = G.kits.fungal;
  const { DEC, drawMarks, glows, squish, isCap } = shared;

  G.themes.fungal = {
    id: 'fungal',
    name: 'Fungal Hollow',
    subtitle: 'It heard you three rooms ago.',
    floor: 2,
    void: '#08040f',
    edge: 'rgba(110,220,220,.28)',
    pitEdge: '#04020a',
    dark: 0.56,
    darkCol: '#0a0420',
    sight: 112,
    tiles: {
      floor: 'fungal_floor',
      wallTop: 'fungal_top',
      wallFace: 'fungal_face',
      pit: 'fungal_pit',
      haz: 'fungal_mire',
      spec: 'fungal_bounce',
      low: 'fungal_low',
      crack: 'fungal_crack',
      door: 'fungal_door',
    },
    decor: DEC.map((_, i) => 'fungal_decor' + i),
    decorDensity: 20,
    props: [
      { type: 'fungal_puff', weight: 3 },
      { type: 'fungal_sac', weight: 3 },
      { type: 'fungal_lantern', weight: 2 },
    ],
    enemies: ['fungal_sporeling', 'fungal_puffer', 'fungal_witch', 'fungal_moth', 'fungal_brute'],
    boss: 'fungal_boss',
    bosses: ['fungal_boss', 'fungal_morel'],
    miniboss: 'fungal_snail',
    hazardStyle: { haz: 0.5, spec: 0.5, pit: 0.4, low: 0.6 },
    music: { root: 50, scale: 'lydian', bpm: 86, mood: 'drip' },
    onTile(p, tile) {
      if (tile === T.HAZ) {
        p.slowMul = 0.7;
        if (p.iframes <= 0) G.damagePlayer(p, 1, 'stinging mire');
        return;
      }
      if (!isCap(Math.floor(p.x / 16), Math.floor(p.y / 16))) return;
      const d = p.data;
      if (d.f2bounce > G.time && d.f2bounce < G.time + 1) return;
      d.f2bounce = G.time + 0.35;
      const a =
        Math.hypot(p.vx, p.vy) > 12
          ? Math.atan2(p.vy, p.vx)
          : G.ang(Math.floor(p.x / 16) * 16 + 8, Math.floor(p.y / 16) * 16 + 8, p.x, p.y + 0.1);
      p.kbx = Math.cos(a) * 430;
      p.kby = Math.sin(a) * 430;
      G.sfx('push', p.x, p.y);
      G.fx('fungal_spores', p.x, p.y, { n: 6, cols: ['#4fe0dc', '#d8fff4'] });
    },
    drawTile(c, x, y, t) {
      if (t === T.HAZ) {
        tileDraw(c, 'fungal_mire', mask(x, y, T.HAZ) + 16 * (Math.floor(G.time * 2.5 + (hsh(x, y) % 3)) % 3), x, y);
        return true;
      }
      if (t === T.SPEC) {
        tileDraw(c, 'fungal_moss', mask(x, y, T.SPEC), x, y);
        if (!isCap(x, y)) return true;
        const q = G.time - (squish.get(y * 4096 + x) || -9);
        const f = q >= 0 && q < 0.1 ? 1 : q >= 0 && q < 0.22 ? 2 : 0;
        c.drawImage(G.sprites.fungal_bounce.frames[f], x * 16 - 1, y * 16 - 3);
        return true;
      }
      return false;
    },
    update(dt) {
      stepActs(dt);
      for (const p of G.players) {
        if (!p.dead && G.tileAt(p.x, p.y) === T.SPEC) {
          const k = Math.floor(p.y / 16) * 4096 + Math.floor(p.x / 16);
          if (!(G.time - squish.get(k) < 0.5)) squish.set(k, G.time);
        }
      }
      if (squish.size > 80) squish.clear();
    },
    drawUnder(c) {
      rug(c, 'fungal_rosette', 0.55);
      drawActs(c, 0);
    },
    drawOver(c, ox, oy) {
      drawActs(c, 1);
      drawGrabs(c);
      drawMarks(c);
      for (const g of glows()) {
        G.glow(c, g.x, g.y, g.r, g.col, g.a * (0.8 + 0.25 * Math.sin(G.time * 1.6 + (g.h % 9))));
      }
      for (const o of G.objs) {
        if (o.type === 'fungal_lantern') {
          G.glow(c, o.dx, o.dy - 14, 46, '#f45ec4', 0.32);
        } else if (o.type === 'fungal_sac') G.glow(c, o.dx, o.dy - 4, 22, '#4fe0dc', 0.3);
      }
      motes(46, ox, oy, 4, -7, (x, y, i, t) => {
        const b = Math.sin(t * 1.3 + i * 2.1);
        if (b < -0.3) return;
        c.globalAlpha = 0.35 + b * 0.5;
        c.fillStyle = i % 3 ? '#4fe0dc' : '#ff8ad8';
        const X = x + Math.round(Math.sin(t * 0.7 + i) * 7);
        c.fillRect(X, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
      });
      c.globalAlpha = 1;
    },
    lights: () => glows(),
  };
}

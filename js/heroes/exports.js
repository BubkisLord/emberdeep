// Heroes — the toolkit as other modules see it: G.heroKit and G.forge.
'use strict';
{
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = G.kits.heroes;
  const {
    PAL,
    COL,
    BODY,
    EXTRA,
    build,
    wp,
    bk,
    mark,
    VIS,
    rate,
    thin,
    reach,
    fired,
    volley,
    R_,
    has,
    mine,
    landing,
    dest,
    self,
    ps,
    ultLock,
    FX,
    fnPart,
    plot,
    hoop,
    along,
    wpn,
    W,
    M,
    C,
    def,
    kindle,
    heatUp,
    song,
    BACK,
    icon,
    VI,
    prim,
    at,
    shade,
    eat,
    port,
  } = kit;

  // per-frame bits the variants need
  for (const [id, fn] of Object.entries({
    cinderwitch(p, dt) {
      const D = p.data;
      if (D.lm > 0) {
        D.lm -= dt;
        if (G.frame % 6 === 0) {
          for (let d = 20; d < 185; d += 30) {
            const x = p.x + cos(p.aim) * d;
            const y = p.y + sin(p.aim) * d;
            if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, x, y) < 18)) G.clearBullets(x, y, 18);
          }
        }
      }
    },
    falconer(p) {
      const D = p.data;
      if (G.time < (D.snatch || 0) && G.time > (D.snT || 0)) {
        let b = null;
        let bd = 46;
        for (const q of G.bullets) {
          if (q.team === 'e' && q.life > 0) {
            const d = G.dist(q.x, q.y, p.x, p.y);
            if (d < bd) {
              bd = d;
              b = q;
            }
          }
        }
        if (b) {
          D.snT = G.time + 0.12;
          G.clearBullets(b.x, b.y, 12);
          G.castFx('spark', b.x, b.y, { color: '#f0e4ba' });
        }
      } else if (D.snatch > G.time + 60) D.snatch = 0;
    },
  })) {
    const u = C[id].update;
    C[id].update = (p, dt) => {
      u(p, dt);
      fn(p, dt);
    };
  }
  G.heroKit = { kindle, heatUp, song, landing, reach, mine };
  /** everything a later file needs to add a hero (newcomers.js) */
  G.forge = {
    hoop,
    along,
    PAL,
    COL,
    BODY,
    EXTRA,
    BACK,
    build,
    W,
    C,
    M,
    VIS,
    FX,
    def,
    icon,
    VI,
    prim,
    at,
    bk,
    wp,
    wpn,
    volley,
    rate,
    thin,
    reach,
    fired,
    mark,
    landing,
    self,
    ps,
    mine,
    has,
    R_,
    ultLock,
    fnPart,
    plot,
    shade,
    eat,
    dest,
  };
  G.forge.port = port;
}

// Puzzle — the vigil (bullet hell, patience)
'use strict';
{
  const TAU = Math.PI * 2;
  const kit = G.kits.puzzles;
  const { set, solve, V, def, puzzle } = kit;

  // ====================================================================== 16 the vigil (bullet hell, patience)
  V.obel = (c, o, x, y) => {
    G.glow(c, x, y - 14, 26, '#ff5ab0', 0.3);
    G.draw(c, 'z_obel', G.time * 4, x, y);
  };
  def('zone', {
    flat: true,
    light: 54,
    tick(o, dt) {
      o.zt = (o.zt || 0) + dt;
      const s = o.s;
      const k = Math.min(1, o.zt / s.d);
      const e = k * k * (3 - 2 * k);
      o.zx = G.lerp(s.x0, s.x1, e);
      o.zy = G.lerp(s.y0, s.y1, e);
      o.dx = o.zx;
      o.dy = o.zy;
    },
    draw(c, o) {
      const s = o.s;
      const x = Math.round(o.zx);
      const y = Math.round(o.zy);
      const r = s.r;
      if (s.done || o.zx == null) return;
      G.glow(c, x, y, r + 8, '#ffe9a8', 0.3);
      c.strokeStyle = '#ffe9a8';
      c.setLineDash([4, 3]);
      c.lineDashOffset = -G.time * 10;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + TAU * s.pr);
      c.stroke();
      c.lineWidth = 1;
    },
  });
  G.objTypes.z_zone.onState = (o, q) => {
    if (q.x1 != null) o.zt = 0;
  };
  puzzle(
    'vigil',
    'The Long Vigil',
    'Stay inside the drifting circle until its rim is full. Keep calm',
    13,
    9,
    1,
    (P, R, lv) => {
      P.area(13, 9, 'none');
      const x0 = P.ax * 16;
      const y0 = P.ay * 16;
      const rr = 32 - lv * 1.5;
      const way = (P.sol = Array.from({ length: 24 }, () => [
        Math.round(R.range(x0 + 34, x0 + 174)),
        Math.round(R.range(y0 + 34, y0 + 110)),
      ]));
      const need = 10 + lv * 2;
      let w = 0;
      let on = false;
      let pr = 0;
      let idle = 0;
      let pt = 1;
      let kind = 0;
      const OB = [
        [0, 0],
        [12, 0],
        [0, 8],
        [12, 8],
      ]
        .slice(0, lv < 3 ? 2 : 4)
        .map(q => P.at('solid', ...(lv < 3 ? [q[0], 4] : q), { v: 'obel', li: 36 }));
      const z = (P.zone = P.add('zone', ...way[0], {
        x0: way[0][0],
        y0: way[0][1],
        x1: way[0][0],
        y1: way[0][1],
        d: 1,
        r: rr,
        pr: 0,
      }));
      z.zx = way[0][0];
      z.zy = way[0][1];
      P.upd = (dt, ps) => {
        const ins = ps.filter(p => G.dist(p.x, p.y, z.zx, z.zy) < rr).length;
        if (ins) {
          idle = 0;
          if (!on) {
            on = true;
            pt = 1;
            G.castSfx('bell', z.x, z.y);
          }
          pr += (dt / need) * Math.min(1.5, 0.75 + ins * 0.25);
        } else {
          idle += dt;
          pr = Math.max(0, pr - dt * 0.03);
          if (idle > 4) on = false;
        }
        set(z, { pr: Math.round(Math.min(1, pr) * 40) / 40 });
        if (pr >= 1) {
          G.clearBullets(...P.mid(), 300);
          return solve(P);
        }
        if (!on) return;
        if (z.zt >= z.s.d + 0.8) {
          const a = way[w % 24];
          const b = way[++w % 24];
          set(z, {
            x0: a[0],
            y0: a[1],
            x1: b[0],
            y1: b[1],
            d: G.r2(Math.max(1.2, G.dist(...a, ...b) / (24 + lv * 3))),
          });
          if (z.zt) z.zt = 0;
        }
        if ((pt -= dt) > 0) return;
        const o = OB[kind % OB.length];
        const a = G.ang(o.x, o.y, z.zx, z.zy);
        const B = { x: o.x, y: o.y - 12, src: 'the Vigil' };
        switch (kind++ % 3) {
          case 0:
            G.pat('ring', { ...B, k: 'orb', n: 14 + lv * 2, a: G.R.range(0, 6), s: 48, sfx: 'eshoot' });
            break;
          case 1:
            G.pat('spiral', {
              ...B,
              k: 'violet',
              n: 14 + lv * 2,
              arms: 2,
              step: 0.31,
              dt: 0.09,
              a,
              s: 52,
              sfx: 'eshoot2',
            });
            break;
          default:
            G.pat('fan', { ...B, k: 'gold', n: 5, arc: 1.3, a, s: 60, sfx: 'eshoot' });
        }
        pt = [1.9, 1.7, 1.5, 1.3][lv - 1];
      };
    },
  );
}

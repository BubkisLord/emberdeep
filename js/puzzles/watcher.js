// Puzzle — the watcher (stand still when the eye opens)
'use strict';
{
  const kit = G.kits.puzzles;
  const { set, key, good, solve, scatter, V, BD, puzzle } = kit;

  // ====================================================================== 15 the watcher (stand still when the eye opens)
  V.watch = (c, o, x, y) => {
    if (o.s.e === 2) G.glow(c, x, y - 16, 46, '#ff3a3a', 0.45 + 0.1 * Math.sin(G.time * 20));
    G.draw(c, 'z_watch', o.s.done ? 0 : o.s.e, x, y);
  };
  V.cand = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 10, 18, '#ffb04a', 0.5);
    G.draw(c, 'z_candle', 0, x, y);
    if (o.s.on) {
      G.draw(c, 'z_fl3', G.time * 9 + x, x, y - 7, { sx: 0.7 });
    } else {
      c.fillStyle = 'rgba(255,240,180,.6)';
      c.fillRect(x - 1, (y - 15 + Math.sin(G.time * 4 + x)) | 0, 2, 2);
    }
  };
  BD.watch = (c, o, x, y, s) => {
    if (s.e === 2) {
      c.fillStyle = 'rgba(255,40,40,' + (0.1 + 0.05 * Math.sin(G.time * 12)) + ')';
      c.fillRect(x, y, s.w * 16, s.h * 16);
    } else if (s.e === 1) {
      c.fillStyle = 'rgba(255,190,80,.08)';
      c.fillRect(x, y, s.w * 16, s.h * 16);
    }
  };
  puzzle(
    'watcher',
    'The Watcher That Naps',
    'Touch every candle. When the eye opens, do not move a muscle',
    13,
    9,
    1,
    (P, R, lv) => {
      P.area(13, 9, 'watch', { e: 0 });
      const n = 4 + lv;
      const no = new Set();
      for (let j = 3; j < 6; j++) {
        for (let i = 5; i < 8; i++) no.add(key(i, j));
      }
      const C = (P.C = scatter(P, R, n, 3, no).map(q => P.at('soft', ...q, { v: 'cand', on: 0, li: 22 })));
      const eye = (P.eye = P.at('solid', 6, 4, { v: 'watch', e: 0, li: 50 }));
      let t = 2.5;
      const at = {};
      P.upd = (dt, ps) => {
        t -= dt;
        const e = eye.s.e;
        if (t <= 0) {
          const v = (e + 1) % 3;
          set(eye, { e: v });
          set(P.board, { e: v });
          t = v === 0 ? G.R.range(1.7, 3.4 - lv * 0.2) : v === 1 ? 0.6 : 1 + lv * 0.15;
          if (v === 1) G.castSfx('laserCharge', eye.x, eye.y);
          if (v === 2) {
            G.castSfx('whisper', eye.x, eye.y);
            for (const k in at) delete at[k];
            P.grace = 0.18;
          }
        }
        if (eye.s.e === 2) {
          P.grace -= dt;
          for (const p of ps) {
            if (P.grace > 0 || !P.inA(Math.floor(p.x / 16 - P.ax), Math.floor(p.y / 16 - P.ay))) {
              at[p.id] = null;
              continue;
            }
            if (!at[p.id]) {
              at[p.id] = { x: p.x, y: p.y };
              continue;
            }
            const q = at[p.id];
            if (!q.hit && G.dist(p.x, p.y, q.x, q.y) > 4) {
              q.hit = 1;
              P.fails++;
              G.pat('fan', {
                n: 3 + (lv >> 1),
                arc: 0.7,
                k: 'orb',
                x: eye.x,
                y: eye.y - 16,
                a: G.ang(eye.x, eye.y - 16, p.x, p.y),
                s: 95,
                src: 'the Watcher',
                sfx: 'eshoot2',
              });
              const lit = C.filter(c => c.s.on);
              if (lit.length) {
                const c = G.R.pick(lit);
                set(c, { on: 0, li: 22 });
                G.castFx('smoke', c.x, c.y - 10, { n: 5 });
              }
            }
          }
          return;
        }
        for (const c of C) {
          if (!c.s.on && ps.some(p => G.dist(p.x, p.y, c.x, c.y) < 12)) {
            set(c, { on: 1, li: 44 });
            good(c, '#ffb04a');
            G.castSfx('fire', c.x, c.y);
          }
        }
        if (C.every(c => c.s.on)) solve(P);
      };
    },
  );
}

// Puzzle — mirrors & beams (use)
'use strict';
{
  const T = G.T;
  const kit = G.kits.puzzles;
  const { ST, HUES, set, key, solve, reachable, V, BD, puzzle } = kit;

  // ====================================================================== 1 mirrors & beams (use)
  V.block = (c, o, x, y) => G.draw(c, 'z_block', o.s.f || 0, x, y);
  V.emit = (c, o, x, y) => {
    G.draw(c, 'z_emit', 0, x, y);
    c.fillStyle = HUES[o.s.c];
    c.fillRect(x - 2, y - 6, 4, 4);
  };
  V.recv = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 6, 18, HUES[o.s.c], 0.6);
    G.draw(c, 'z_recv', o.s.on ? 1 : 0, x, y);
    c.fillStyle = HUES[o.s.c];
    c.fillRect(x - 3, y - 1, 6, 2);
    c.fillRect(x - 1, y - 9, 2, 3);
  };
  V.mirror = (c, o, x, y) => G.draw(c, 'z_mirror', o.s.m, x, y, o.pt < 0.1 ? { flash: true } : null);
  const refl = (m, [a, b]) => (m ? [b, a] : [-b, -a]); // 0 '/', 1 '\'
  puzzle(
    'mirrors',
    "The Lamplighter's Mirrors",
    'Turn the mirrors: carry each light to the crystal of its colour',
    11,
    7,
    1,
    (P, R, lv) => {
      P.area(11, 7, 'grid');
      const two = lv >= 3;
      const T0 = [3, 4, 3, 4][lv - 1];
      let best = null;
      let turns;
      for (let tr = 0; !best; tr++) {
        turns = Math.max(1, T0 - Math.floor(tr / 2500));
        const occ = new Map();
        const beam = new Set();
        const rays = [];
        let ok = true;
        for (let r = 0; r < (two ? 2 : 1) && ok; r++) {
          let i = r ? P.w - 1 : 0;
          let j = R.i(0, P.h - 1);
          let d = r ? [-1, 0] : [1, 0];
          if (occ.has(key(i, j)) || beam.has(key(i, j))) {
            ok = false;
            break;
          }
          occ.set(key(i, j), { t: 'emit', c: r ? 2 : 0 });
          const em = [i, j, d];
          for (let k = 0; k <= turns && ok; k++) {
            const len = R.i(2, 5);
            let ii = i;
            let jj = j;
            const seg = [];
            for (let q = 0; q < len; q++) {
              ii += d[0];
              jj += d[1];
              if (!P.inA(ii, jj) || occ.has(key(ii, jj))) {
                ok = false;
                break;
              }
              seg.push(key(ii, jj));
            }
            if (!ok) break;
            const end = seg.pop();
            if (beam.has(end)) {
              ok = false;
              break;
            }
            seg.forEach(s => beam.add(s));
            i = ii;
            j = jj;
            if (k === turns) {
              occ.set(end, { t: 'recv', c: r ? 2 : 0 });
            } else {
              const m = R.i(0, 1);
              occ.set(end, { t: 'mirror', m });
              d = refl(m, d);
            }
          }
          rays.push(em);
        }
        if (!ok) continue;
        for (let k = 0, g = 0; k < 2 + lv && g < 60; g++) {
          const c = key(R.i(1, P.w - 2), R.i(0, P.h - 1));
          if (occ.has(c) || beam.has(c)) continue;
          occ.set(c, k < 1 + (lv >> 1) ? { t: 'mirror', m: R.i(0, 1), fake: 1 } : { t: 'block' });
          k++;
        }
        if (
          reachable(
            P.w,
            P.h,
            new Set(occ.keys()),
            [...occ].filter(q => q[1].t === 'mirror').map(q => q[0].split(',').map(Number)),
          )
        ) {
          best = { occ, rays };
        }
      }
      const { occ, rays } = best;
      const real = [...occ.values()].filter(q => q.t === 'mirror' && !q.fake);
      P.sol = [];
      for (const [k, q] of occ) {
        const [i, j] = k.split(',').map(Number);
        if (q.t === 'mirror') {
          q.want = q.m;
          if (R.chance(0.6) || q === real[0] || (two && q === real[turns])) q.m ^= 1;
          q.o = P.at('solid', i, j, { v: 'mirror', m: q.m, lab: 'Turn mirror' });
          if (!q.fake) P.sol.push([q.o, q.want]);
        } else {
          q.o = P.at('solid', i, j, { v: q.t, c: q.c || 0, f: R.i(0, 1), li: q.t === 'block' ? 0 : 34 });
        }
      }
      P.beam = P.add('beam', ...P.mid(), { b: [] });
      const trace = () => {
        const b = [];
        let lit = 0;
        for (const o of occ.values()) o.hit = 0;
        for (const [i0, j0, d0] of rays) {
          let i = i0;
          let j = j0;
          let d = d0;
          const col = occ.get(key(i, j)).c;
          const p = [P.X(i), P.Y(j) - 5];
          for (let n = 0; n < 200; n++) {
            i += d[0];
            j += d[1];
            if (!P.inA(i, j)) {
              p.push(P.X(i) - d[0] * 8, P.Y(j) - d[1] * 8 - 5);
              break;
            }
            const q = occ.get(key(i, j));
            if (!q) continue;
            p.push(P.X(i), P.Y(j) - 5);
            if (q.t === 'mirror') {
              d = refl(q.o.s.m, d);
              continue;
            }
            if (q.t === 'recv' && q.c === col) {
              q.hit = 1;
              lit++;
            }
            break;
          }
          b.push({ c: HUES[col], p });
        }
        for (const q of occ.values()) {
          if (q.t === 'recv') set(q.o, { on: q.hit });
        }
        G.setObj(P.beam, { b });
        if (lit === rays.length) solve(P);
        return lit;
      };
      P.onUse = o => {
        set(o, { m: o.s.m ^ 1, p: (o.s.p || 0) + 1 });
        G.castSfx('click', o.x, o.y);
        trace();
      };
      trace();
    },
  );
  BD.grid = (c, o, x, y, s) => {
    c.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 1; i < s.w; i++) c.fillRect(x + i * 16, y, 1, s.h * 16);
    for (let j = 1; j < s.h; j++) c.fillRect(x, y + j * 16, s.w * 16, 1);
    const X = x >> 4;
    const Y = y >> 4;
    const pit = (i, j) => G.tile(X + i, Y + j) === T.PIT;
    for (let j = 0; j < s.h; j++) {
      for (let i = 0; i < s.w; i++) {
        if (pit(i, j)) {
          const u = x + i * 16;
          const v = y + j * 16;
          c.fillStyle = '#050308';
          c.fillRect(u, v, 16, 16);
          if (!pit(i, j - 1)) {
            c.fillStyle = ST[1];
            c.fillRect(u, v, 16, 5);
            c.fillStyle = ST[3];
            c.fillRect(u, v, 16, 1);
          }
          c.fillStyle = ST[2];
          if (!pit(i - 1, j)) c.fillRect(u, v, 1, 16);
          if (!pit(i + 1, j)) c.fillRect(u + 15, v, 1, 16);
          if (!pit(i, j + 1)) c.fillRect(u, v + 15, 16, 1);
        }
      }
    }
  };
}

// Puzzle — riddle of the braziers (think, order)
'use strict';
{
  const kit = G.kits.puzzles;
  const { EM, set, fail, good, solve, perms, V, puzzle } = kit;

  // ====================================================================== 6 riddle of the braziers (think, order)
  V.brz = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 12, 22, '#ff9a3c', 0.5);
    G.draw(c, 'z_bowl', 0, x, y);
    if (o.s.on) G.draw(c, 'z_fl3', G.time * 9 + x, x, y - 5);
    G.draw(c, (o.s.on ? 'z_em' : 'z_eg') + o.s.e, 0, x, y - 26 + (o.s.on ? 0 : Math.sin(G.time * 2 + x) * 1));
  };
  puzzle(
    'riddle',
    'Whom the Fire Obeys',
    'Read the verse on this tablet, then light the braziers in order',
    11,
    7,
    1,
    (P, R, lv) => {
      const n = [3, 4, 4, 5][lv - 1];
      const E = R.shuffle([...EM.keys()]).slice(0, n);
      const nm = a => EM[E[a]][0];
      const order = (P.sol = R.shuffle([...Array(n).keys()]));
      const pos = a => order.indexOf(a);
      P.area(11, 7, 'none');
      const ords = ['first', 'second', 'third', 'fourth', 'fifth'];
      const cl = [];
      for (let a = 0; a < n; a++) {
        if (pos(a) && pos(a) < n - 1) {
          cl.push([`The ${nm(a)} burns neither first nor last.`, q => q.indexOf(a) > 0 && q.indexOf(a) < n - 1]);
        }
        if (lv < 3) cl.push([`The ${nm(a)} burns ${ords[pos(a)]}.`, q => q.indexOf(a) === pos(a)]);
        for (let b = 0; b < n; b++) {
          if (a === b) continue;
          const d = pos(b) - pos(a);
          if (d > 0) {
            cl.push([
              R.pick([`The ${nm(a)} wakes before the ${nm(b)}.`, `The ${nm(b)} waits for the ${nm(a)}.`]),
              q => q.indexOf(a) < q.indexOf(b),
            ]);
          }
          if (d === 1) {
            cl.push([`The ${nm(b)} follows straight after the ${nm(a)}.`, q => q.indexOf(b) === q.indexOf(a) + 1]);
          }
          if (a < b && Math.abs(d) > 1) {
            cl.push([
              `The ${nm(a)} and the ${nm(b)} never burn back to back.`,
              q => Math.abs(q.indexOf(a) - q.indexOf(b)) > 1,
            ]);
          }
        }
      }
      let left = perms([...Array(n).keys()]);
      let use = [];
      for (const c of R.shuffle(cl)) {
        const l = left.filter(c[1]);
        if (l.length < left.length) {
          use.push(c);
          left = l;
        }
        if (left.length === 1) break;
      }
      for (const c of use.slice()) {
        const u = use.filter(q => q !== c);
        if (perms([...Array(n).keys()]).filter(q => u.every(k => k[1](q))).length === 1) use = u;
      }
      P.unique = left.length === 1 && left[0].join() === order.join();
      P.more = use.map(c => c[0]).join(' / ');
      const spots = R.shuffle([
        [1, 1],
        [5, 0],
        [9, 1],
        [1, 5],
        [9, 5],
        [5, 6],
      ]).slice(0, n);
      const B = (P.B = spots.map(([i, j], a) =>
        P.at('solid', i, j, { v: 'brz', e: E[a], on: 0, lab: 'Light the ' + nm(a), li: 26 }),
      ));
      let at = 0;
      P.at('soft', 5, 3, { v: 'verse', li: 40 });
      P.add('text', P.X(5), P.Y(3), { tx: use.map(c => c[0]) });
      P.onUse = (o, p) => {
        const a = B.indexOf(o);
        if (a < 0 || o.s.on) return;
        if (order[at] === a) {
          at++;
          set(o, { on: 1, li: 60, lab: '' });
          G.castSfx('fire', o.x, o.y);
          good(o, '#ff9a3c');
          if (at === n) solve(P);
        } else {
          at = 0;
          for (const q of B) set(q, { on: 0, li: 26, lab: 'Light the ' + EM[q.s.e][0] });
          fail(P, p, 1, o);
        }
      };
    },
  );
  V.verse = (c, o, x, y) => {
    G.draw(c, 'z_rune', 0, x, y);
    G.draw(c, 'z_tablet', G.time * 2, x, y);
  };
}

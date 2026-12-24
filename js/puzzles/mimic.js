// Puzzle — the mimic (statue copies your steps; BFS over both positions)
'use strict';
{
  const kit = G.kits.puzzles;
  const { D4, BR, set, key, solve, V, BD, puzzle } = kit;

  // ====================================================================== 18 the mimic (statue copies your steps; BFS over both positions)
  V.mimic = (c, o, x, y) => {
    if (o.s.on) G.glow(c, x, y - 8, 20, '#b8a8ff', 0.5);
    G.draw(c, 'z_idol', 1, x, y);
  };
  V.pad = (c, o, x, y) => {
    G.draw(c, 'z_plate', o.s.on ? 1 : 0, x, y);
  };
  BD.twin = (c, o, x, y, s) => {
    BD.grid(c, o, x, y, s);
    c.fillStyle = BR[1];
    c.fillRect(x + 80, y, 16, s.h * 16);
    c.fillStyle = BR[2];
    for (let j = 0; j < s.h; j++) c.fillRect(x + 84, y + j * 16 + 3, 8, 10);
    if (s.on) {
      c.fillStyle = '#b8a8ff';
      for (let j = 0; j < s.h; j++) {
        c.fillRect(x + 86, (y + ((j * 16 + G.time * 30) % (s.h * 16))) | 0, 4, 3);
      }
    }
  };
  puzzle(
    'mimic',
    'The Statue That Learned to Walk',
    'Step on the plate and the statue copies you. End with both on seals',
    11,
    6,
    1,
    (P, R, lv) => {
      const H = [5, 5, 6, 6][lv - 1];
      const N = 5;
      const want = [6, 8, 10, 12][lv - 1];
      P.area(11, H, 'twin', { on: 0 });
      const MD = R.pick(
        lv < 2
          ? [[-1, 1]]
          : [
              [-1, 1],
              [1, -1],
              [-1, -1],
            ],
      );
      const names = {
        '-1,1': 'mirrors you left to right',
        '1,-1': 'mirrors you up to down',
        '-1,-1': 'does the opposite of you',
      };
      P.hint = 'Step on the plate: the statue ' + names[MD.join()] + '. End with both of you on seals';
      let best = null;
      for (let tr = 0; !best || (tr < 60 && best.d < want); tr++) {
        const pick = (k, no) => {
          const s = new Set();
          while (s.size < k) {
            const c = key(R.i(0, N - 1), R.i(0, H - 1));
            if (!no.includes(c)) s.add(c);
          }
          return s;
        };
        const ps = key(R.i(0, 4), H - 1);
        const hs = key(R.i(0, 4), R.i(0, H - 1));
        const A = pick(R.i(2, 4), [ps]);
        const B = pick(R.i(3, 5), [hs]);
        const ok = (S, i, j) => i >= 0 && j >= 0 && i < N && j < H && !S.has(key(i, j));
        const q = [{ p: ps.split(',').map(Number), s: hs.split(',').map(Number), d: 0, up: null }];
        const seen = new Set([ps + '|' + hs]);
        for (let h = 0; h < q.length; h++) {
          const n = q[h];
          for (const [a, b] of D4) {
            const i = n.p[0] + a;
            const j = n.p[1] + b;
            if (!ok(A, i, j)) continue;
            let u = n.s[0] + a * MD[0];
            let v = n.s[1] + b * MD[1];
            if (!ok(B, u, v)) [u, v] = n.s;
            const k = key(i, j) + '|' + key(u, v);
            if (seen.has(k)) continue;
            seen.add(k);
            q.push({ p: [i, j], s: [u, v], d: n.d + 1, up: n, mv: [a, b] });
          }
        }
        const c = q.filter(n => n.d <= want + 3 && n.d > 2 && key(...n.s) !== hs && key(...n.p) !== ps).pop();
        if (c && (!best || c.d > best.d)) best = { d: c.d, n: c, A, B, ps: q[0].p, hs: q[0].s, ok };
      }
      const { n: g, A, B, ps, hs, ok } = best;
      P.sol = [];
      for (let n = g; n.up; n = n.up) P.sol.unshift(n.mv);
      for (const c of A) {
        const [i, j] = c.split(',').map(Number);
        P.at('solid', i, j, { v: 'block', f: 0 });
      }
      for (const c of B) {
        const [i, j] = c.split(',').map(Number);
        P.at('solid', i + 6, j, { v: 'block', f: 1 });
      }
      P.start0 = ps;
      const pad = P.at('flat', ...ps, { v: 'pad', on: 0, li: 26 });
      const ga = P.at('flat', ...g.p, { v: 'seal', li: 26 });
      const gb = P.at('flat', g.s[0] + 6, g.s[1], { v: 'seal', li: 26 });
      const M = P.at('soft', hs[0] + 6, hs[1], { v: 'mimic', on: 0, li: 30 });
      let who = null;
      let s = hs;
      P.reset = () => {
        who = null;
        s = hs;
        set(M, { x: P.X(hs[0] + 6), y: P.Y(hs[1]), on: 0 });
        for (const o of [pad, P.board, ga, gb]) set(o, { on: 0 });
      };
      P.onLeave = p => {
        if (p.id === who) {
          P.reset();
          G.castSfx('reset', p.x, p.y);
        }
      };
      P.linked = () => who;
      P.onStep = (i, j, p, pr) => {
        if (who == null) {
          if (i === ps[0] && j === ps[1]) {
            who = p.id;
            for (const o of [pad, P.board, M]) set(o, { on: 1 });
            G.castSfx('plate', p.x, p.y);
          }
          return;
        }
        if (p.id !== who) return;
        if (i > 4 || !pr) return P.reset();
        let a = i - pr[0];
        let b = j - pr[1];
        const st = [];
        const X = () => {
          for (let k = 0; k < Math.abs(a); k++) st.push([Math.sign(a), 0]);
        };
        const Y = () => {
          for (let k = 0; k < Math.abs(b); k++) st.push([0, Math.sign(b)]);
        };
        if (ok(A, pr[0] + Math.sign(a), pr[1])) {
          X();
          Y();
        } else {
          Y();
          X();
        }
        for (const [x, y] of st) {
          const u = s[0] + x * MD[0];
          const v = s[1] + y * MD[1];
          if (ok(B, u, v)) s = [u, v];
        }
        const was = key(M.x, M.y);
        set(M, { x: P.X(s[0] + 6), y: P.Y(s[1]) });
        G.castSfx(was === key(M.x, M.y) ? 'clink' : 'stomp', M.x, M.y);
        const w = i === g.p[0] && j === g.p[1];
        const v = s[0] === g.s[0] && s[1] === g.s[1];
        set(ga, { on: w ? 1 : 0 });
        set(gb, { on: v ? 1 : 0 });
        if (w && v) solve(P);
      };
    },
  );
}

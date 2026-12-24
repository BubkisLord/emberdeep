// Puzzle — constellation (walk, one unbroken line)
'use strict';
{
  const TAU = Math.PI * 2;
  const kit = G.kits.puzzles;
  const { BR, GL, set, fail, good, solve, V, BD, puzzle } = kit;

  // ====================================================================== 12 constellation (walk, one unbroken line)
  BD.sky = (c, o, x, y, s) => {
    const q = k => [x + (k % 4) * 48 + 24, y + ((k / 4) | 0) * 48 + 24];
    const px = G.pen(c);
    c.fillStyle = 'rgba(20,24,70,.45)';
    c.fillRect(x, y, s.w * 16, s.h * 16);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = (i * 7 + ((G.time * 2) | 0)) % 9 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.6)';
      c.fillRect(x + ((i * 67) % (s.w * 16)), y + ((i * 41) % (s.h * 16)), 1, 1);
    }
    s.e.forEach(([a, b], i) => {
      const A = q(a);
      const B = q(b);
      if (s.u[i] === '1') {
        px.line(...A, ...B, s.done ? BR[2] : GL[1], 3);
        px.line(...A, ...B, s.done ? BR[4] : GL[3], 1);
      } else {
        c.fillStyle = '#8d93c8';
        for (let k = 1; k < 9; k++) {
          c.fillRect((G.lerp(A[0], B[0], k / 9) - 1) | 0, (G.lerp(A[1], B[1], k / 9) - 1) | 0, 2, 2);
        }
      }
    });
  };
  V.star = (c, o, x, y) => {
    if (o.s.f) G.glow(c, x, y, 20, o.s.f === 2 ? BR[3] : GL[2], 0.5);
    G.draw(c, 'z_star', o.s.f, x, y);
    if (o.s.f === 2) {
      c.strokeStyle = BR[4];
      c.beginPath();
      c.arc(x, y, 9 + Math.sin(G.time * 6), 0, TAU);
      c.stroke();
    }
  };
  puzzle(
    'stars',
    'The Unbroken Constellation',
    'Walk star to star. Trace every line exactly once, without a break',
    12,
    9,
    1,
    (P, R, lv) => {
      const L = [5, 7, 9, 11][lv - 1];
      let tr, E;
      for (;;) {
        tr = [R.i(0, 11)];
        E = new Set();
        while (E.size < L) {
          const a = tr[tr.length - 1];
          const i = a % 4;
          const j = (a / 4) | 0;
          const o = [];
          for (let y = -1; y < 2; y++) {
            for (let x = -1; x < 2; x++) {
              const u = i + x;
              const v = j + y;
              const b = u + v * 4;
              if ((!x && !y) || u < 0 || v < 0 || u > 3 || v > 2 || E.has(Math.min(a, b) + '-' + Math.max(a, b))) {
                continue;
              }
              if (x && y && E.has(Math.min(i + j * 4 + x, a + y * 4) + '-' + Math.max(i + j * 4 + x, a + y * 4))) {
                continue;
              }
              o.push(b);
            }
          }
          if (!o.length) break;
          const b = R.pick(o);
          E.add(Math.min(a, b) + '-' + Math.max(a, b));
          tr.push(b);
        }
        if (E.size === L && (lv < 2 || new Set(tr).size < tr.length)) break;
      }
      P.sol = tr;
      const e = R.shuffle([...E]).map(s => s.split('-').map(Number));
      const deg = a => e.filter(q => q.includes(a)).length;
      const odd = [...new Set(tr)].filter(a => deg(a) % 2);
      if (lv < 3 && odd.length) P.hint += '. Start where an ODD number of lines meet';
      P.area(12, 9, 'sky', { e, u: '0'.repeat(L) });
      const S = {};
      for (const a of new Set(tr)) {
        S[a] = P.at('flat', (a % 4) * 3 + 1, ((a / 4) | 0) * 3 + 1, { v: 'star', f: 0, li: 24 });
      }
      P.S = S;
      let cur = -1;
      let u = Array(L).fill(0);
      let n = 0;
      P.reset = () => {
        cur = -1;
        u.fill(0);
        n = 0;
        set(P.board, { u: u.join('') });
        for (const a in S) set(S[a], { f: 0 });
      };
      let who = 0;
      P.upd = (dt, ps) => {
        if (P.busy) return;
        const w = cur >= 0 && ps.find(p => p.id === who);
        if (cur >= 0 && (!w || !G.inRoom({ x: P.ax, y: P.ay, w: P.w, h: P.h }, w.x, w.y, -7))) {
          P.reset();
          G.castSfx('reset', ...P.mid());
        }
        for (const p of ps) {
          if (p.dashT > 0 || (cur >= 0 && p.id !== who)) continue;
          for (const a in S) {
            if (+a === cur || G.dist(p.x, p.y, S[a].x, S[a].y) > 9) continue;
            if (cur < 0) {
              cur = +a;
              who = p.id;
              set(S[a], { f: 2 });
              G.castSfx('note1', p.x, p.y);
              continue;
            }
            const k = e.findIndex((q, i) => !u[i] && q.includes(cur) && q.includes(+a));
            if (k < 0) continue;
            u[k] = 1;
            n++;
            set(S[cur], { f: 1 });
            cur = +a;
            set(S[a], { f: 2 });
            set(P.board, { u: u.join('') });
            G.castSfx('note' + (1 + (n % 8)), p.x, p.y);
            good(S[a]);
            if (n === L) return solve(P);
            if (!e.some((q, i) => !u[i] && q.includes(cur))) {
              P.busy = true;
              fail(P, p, 1, S[a]);
              P.after(0.7, () => {
                P.busy = false;
                P.reset();
              });
              return;
            }
          }
        }
      };
    },
  );
}

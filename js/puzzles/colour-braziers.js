// Puzzle — colour braziers (carry, mix)
'use strict';
{
  const kit = G.kits.puzzles;
  const { BR, MIX, set, ambush, good, solve, V, dropSpot, puzzle } = kit;

  // ====================================================================== 13 colour braziers (carry, mix)
  const PRI = { 1: 'red', 2: 'yellow', 4: 'blue' };
  V.font = (c, o, x, y) => {
    G.glow(c, x, y - 10, 20, MIX[o.s.c], 0.5);
    G.draw(c, 'z_bowl', 0, x, y);
    G.draw(c, 'z_fl' + o.s.c, G.time * 9, x, y - 5);
  };
  V.flame = (c, o, x, y) => {
    G.glow(c, x, y - 22, 18, MIX[o.s.c], 0.5);
    if (o.s.li && o.t > o.s.li - 2 && G.frame % 10 < 4) return;
    G.draw(c, 'z_fl' + o.s.c, G.time * 9, x, y - 18);
  };
  V.mix = (c, o, x, y) => {
    const s = o.s;
    G.draw(c, 'z_bowl', 0, x, y);
    if (s.m) {
      G.glow(c, x, y - 10, 20, MIX[s.m], 0.5);
      G.draw(c, 'z_fl' + s.m, G.time * 9 + x, x, y - 5);
    }
    const Y = Math.round(y - 27 + (s.ok ? 0 : Math.sin(G.time * 2 + x)));
    c.fillStyle = '#14121c';
    c.fillRect(x - 8, Y - 7, 16, 13);
    c.fillStyle = s.ok ? BR[4] : BR[2];
    c.fillRect(x - 7, Y - 6, 14, 11);
    c.fillStyle = MIX[s.w];
    c.fillRect(x - 5, Y - 4, 10, 7);
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.fillRect(x - 5, Y - 4, 4, 1);
    if (s.pip) {
      [1, 2, 4]
        .filter(b => s.w & b)
        .forEach((b, i, A) => {
          c.fillStyle = MIX[b];
          c.fillRect(x - A.length * 2 + i * 5, Y - 11, 3, 3);
        });
    }
  };
  puzzle(
    'colours',
    "The Dyer's Braziers",
    'Carry flames and mix them until each brazier burns the colour above it',
    13,
    7,
    1,
    (P, R, lv) => {
      P.area(13, 7, 'none');
      const n = [2, 3, 3, 4][lv - 1];
      const tg = R.shuffle(lv < 3 ? [3, 5, 6] : [3, 5, 6, 7]).slice(0, n);
      const life = [0, 0, 7, 5.5][lv - 1];
      if (life) P.hint = 'Mix flames to match the colour above each brazier. Carried flames burn out!';
      const fs = R.shuffle([
        [0, 0],
        [12, 0],
        [0, 6],
        [12, 6],
      ]);
      const FN = (P.F = R.shuffle([1, 2, 4]).map((c, i) =>
        P.at('solid', ...fs[i], { v: 'font', c, lab: 'Take the ' + PRI[c] + ' flame', li: 40 }),
      ));
      const ms =
        n === 4
          ? [
              [3, 1],
              [5, 5],
              [7, 1],
              [9, 5],
            ]
          : n === 3
            ? [
                [3, 3],
                [6, 3],
                [9, 3],
              ]
            : [
                [4, 3],
                [8, 3],
              ];
      const M = (P.M = ms.map((q, i) =>
        P.at('solid', ...q, { v: 'mix', w: tg[i], m: 0, ok: 0, pip: lv < 3 ? 1 : 0, take: 'Feed the brazier', li: 34 }),
      ));
      P.sol = tg;
      const held = (P.held = new Map());
      P.onUse = (o, p) => {
        if (o.s.v !== 'font') return;
        const h = held.get(p.id);
        if (h) G.delObj(h);
        held.set(p.id, P.add('carry', p.x, p.y, { v: 'flame', c: o.s.c, by: p.id, li: life }));
        G.castSfx('fire', o.x, o.y);
      };
      P.onCarry = (o, p) => {
        const q = dropSpot(o, p.x, p.y);
        if (!q || o.s.by !== p.id) return;
        const t = M.filter(m => !m.s.ok && G.dist(m.x, m.y, p.x, p.y) < 34).sort(
          (a, b) => G.dist(a.x, a.y, p.x, p.y) - G.dist(b.x, b.y, p.x, p.y),
        )[0];
        if (!t) return;
        held.delete(p.id);
        const c = o.s.c;
        G.delObj(o);
        if (!(t.s.w & c)) {
          set(t, { m: 0 });
          P.fails++;
          G.castSfx('steam', t.x, t.y);
          G.castFx('smoke', t.x, t.y - 8, {});
          G.pat('ring', {
            n: 10 + lv,
            k: 'gold',
            x: t.x,
            y: t.y - 4,
            a: G.R.range(0, 6),
            s: 55,
            src: 'a badly mixed flame',
          });
          if (P.fails % 3 === 0) ambush(P, 1);
          return;
        }
        const m = t.s.m | c;
        const ok = m === t.s.w ? 1 : 0;
        set(t, { m, ok });
        G.castSfx(ok ? 'chime' : 'fire', t.x, t.y);
        if (ok) good(t, MIX[m]);
        if (M.every(q => q.s.ok)) solve(P);
      };
      P.upd = () => {
        for (const [id, o] of held) {
          const p = G.player(id);
          if (!p || p.downed || !G.inRoom(P.room, p.x, p.y, -4) || (life && o.t > life)) {
            held.delete(id);
            G.castSfx('steam', o.x, o.y);
            G.delObj(o);
          }
        }
      };
    },
  );
}

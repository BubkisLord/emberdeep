// Puzzle — scales (carry, weigh)
'use strict';
{
  const TAU = Math.PI * 2;
  const kit = G.kits.puzzles;
  const { ST, BR, EM, set, solve, V, puzzle } = kit;

  // ====================================================================== 11 scales (carry, weigh)
  V.stone = (c, o, x, y) => {
    const h = o.s.by ? 20 : 0;
    G.draw(c, 'z_stone', o.s.on ? 1 : 0, x, y - h);
    if (o.s.w) {
      const n = o.s.w;
      for (let i = 0; i < n; i++) {
        c.fillStyle = '#14121c';
        c.fillRect(x - 4 + (i % 3) * 3, y - 6 - h + ((i / 3) | 0) * 3, 2, 2);
      }
    } else {
      G.draw(c, 'z_eg' + o.s.e, 0, x, y - 2 - h, { sx: 0.8 });
    }
  };
  V.scale = (c, o, x, y) => {
    const d = G.clamp(o.s.d, -8, 8);
    const px = G.pen(c);
    o.tl = (o.tl || 0) + (d - (o.tl || 0)) * 0.08;
    const t = o.tl * 1.3;
    px(x - 11, y - 2, 22, 6, ST[1]);
    px(x - 11, y - 2, 22, 1, ST[4]);
    px(x - 2, y - 38, 4, 37, BR[2]);
    px(x - 2, y - 38, 1, 37, BR[4]);
    px.line(x - 34, y - 36 - t, x + 34, y - 36 + t, BR[1], 3);
    px.line(x - 34, y - 37 - t, x + 34, y - 37 + t, BR[3], 1);
    for (const s of [-1, 1]) {
      const X = x + s * 34;
      const Y = y - 36 + s * t;
      px.line(X, Y, X - 9, Y + 16, BR[2]);
      px.line(X, Y, X + 9, Y + 16, BR[2]);
      px.ell(X, Y + 17, 11, 3, BR[1]);
      px.ell(X, Y + 16, 11, 2, BR[3]);
    }
    G.draw(c, 'z_gem', 0, x - 34, y - 21 - t);
    px.disc(x, y - 38, 3, o.s.d === 0 ? '#9be04a' : BR[4]);
  };
  V.pan = (c, o, x, y) => {
    G.draw(c, 'z_pan', 0, x, y);
  };
  puzzle(
    'scales',
    'What an Ember Weighs',
    'Lay stones on the brass ring until the scale hangs level',
    11,
    7,
    1,
    (P, R, lv) => {
      P.area(11, 7, 'none');
      const n = [4, 5, 5, 6][lv - 1];
      const ws = R.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n);
      const k = lv < 3 ? 2 : 3;
      const sub = (P.sol = R.shuffle([...Array(n).keys()]).slice(0, k));
      const target = sub.reduce((s, a) => s + ws[a], 0);
      const blind = lv >= 3;
      if (blind) P.hint = 'The stones are unmarked. Watch how far the scale tips, and make it level';
      const sc = P.at('solid', 5, 1, { v: 'scale', d: -target, li: 60 });
      const pan = (P.pan = P.at('flat', 8, 4, { v: 'pan', take: 'Lay it on the scale', li: 40 }));
      const es = R.shuffle([...EM.keys()]);
      const spots = R.shuffle([
        [0, 4],
        [1, 6],
        [3, 5],
        [4, 6],
        [2, 3],
        [0, 2],
        [5, 4],
      ]).slice(0, n);
      const O = (P.O = ws.map((w, a) => {
        const o = P.at('carry', ...spots[a], { v: 'stone', w: blind ? 0 : w, e: es[a], by: 0, on: 0 });
        o.home = spots[a];
        o.w = w;
        return o;
      }));
      const weigh = () => {
        const d = O.reduce((s, o) => s + (o.s.on ? o.w : 0), 0) - target;
        set(sc, { d });
        G.castSfx('gear', sc.x, sc.y);
        if (d === 0) {
          P.after(0.6, () => {
            if (sc.s.d === 0) solve(P);
          });
        }
      };
      const slots = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU) * 12, Math.sin((i / 6) * TAU) * 9]);
      P.drop = (o, p) => {
        const near = G.dist(p.x, p.y, pan.x, pan.y) < 34;
        if (near) {
          const s = slots.findIndex((_, i) => !O.some(q => q.s.on && q.slot === i));
          o.slot = s;
          set(o, { by: 0, on: 1, x: G.r2(pan.x + slots[s][0]), y: G.r2(pan.y + slots[s][1]) });
          G.castSfx('plate', o.x, o.y);
          weigh();
        } else {
          set(o, { by: 0, x: G.r2(p.x), y: G.r2(p.y) });
          G.castSfx('click', o.x, o.y);
        }
      };
      P.onCarry = (o, p) => {
        if (o.s.by === p.id) return P.drop(o, p);
        if (o.s.by) return;
        const h = O.find(q => q.s.by === p.id);
        if (h) P.drop(h, p);
        const was = o.s.on;
        set(o, { by: p.id, on: 0 });
        G.castSfx('click', p.x, p.y);
        if (was) weigh();
      };
      P.upd = () => {
        for (const o of O) {
          if (o.s.by) {
            const p = G.player(o.s.by);
            if (!p || p.downed || !G.inRoom(P.room, p.x, p.y, -4)) {
              set(o, { by: 0, x: P.X(o.home[0]), y: P.Y(o.home[1]) });
            }
          }
        }
      };
      P.reset = () => {
        for (const o of O) set(o, { by: 0, on: 0, x: P.X(o.home[0]), y: P.Y(o.home[1]) });
        weigh();
      };
    },
  );
}

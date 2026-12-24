// Interface — small pictures for the interface.
'use strict';
{
  const shared = (G.kits.ui = {});

  const PE = G.people;
  const ui = (G.ui = {});
  const inp = G.input;
  const clamp = G.clamp;
  const C = {
    ink: '#0b0814',
    s0: '#15112a',
    s1: '#1f1a3a',
    s2: '#2c2650',
    s3: '#3f3869',
    s4: '#5a5390',
    s5: '#8a83bf',
    parch: '#efe0c8',
    dim: '#a79fc0',
    ember: '#ff9a3c',
    glow: '#ffc861',
    coal: '#c4431f',
    red: '#ff5a5a',
    blue: '#7fc4ff',
    green: '#8be08a',
  };
  const FLOORS = ['', 'The Threshold', 'The Works', 'The Extremes', 'The Beyond', 'The Depths', 'The Last Page'];
  const DIFF = ['Kindled', 'Steady', 'Searing'];
  const RAR = { common: '#efe0c8', rare: '#7fc4ff', epic: '#d79bff', cursed: '#ff7a8a', fused: '#ffb03a' };
  const hero = id => G.classes[id] || Object.values(G.classes)[0] || {};
  const heroIds = () => Object.keys(G.classes);
  const col = s => (G.SLOT_COLS || ['#5ad1ff', '#ff7a7a', '#8dff7a', '#ffd35a'])[(s || 0) % 4];
  const fmt = s => {
    s = Math.floor(s || 0);
    return ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0');
  };
  // ================= sprites =================
  {
    const P = {
      k: '#0b0814',
      r: '#e8404a',
      R: '#ff8a7a',
      d: '#8a1f38',
      e: '#2c2650',
      E: '#3f3869',
      b: '#4a9ae8',
      B: '#bfe6ff',
      D: '#2a4a9a',
      y: '#ffc23a',
      Y: '#fff0b0',
      o: '#c47a1f',
      w: '#efe0c8',
      g: '#8a83bf',
      m: '#5a5390',
      n: '#8a5a34',
      N: '#c48a4a',
      f: '#ff9a3c',
      c: '#7dd8ff',
      v: '#d79bff',
      G: '#8be08a',
      K: '#3f8a58',
    };
    const Z = (n, fr, o = {}) => G.sprite('u_' + n, { pal: P, frames: fr, ox: 0, oy: 0, ...o });
    const hrt = (l, d, i, r, R) =>
      `.${l}${l}.${r}${r}.\n${l}${i}${l}${l}${r}${r}${r}\n${l}${l}${l}${l}${r}${r}${R}\n.${l}${l}${l}${r}${R}.\n..${l}${l}${R}..\n...${d}...`;
    const E0 = ['e', 'e', 'E', 'e', 'e'];
    Z('heart', [hrt(...E0), hrt('r', 'd', 'R', 'e', 'e'), hrt('r', 'd', 'R', 'r', 'd')]);
    Z('shield', [hrt('b', 'D', 'B', 'e', 'e'), hrt('b', 'D', 'B', 'b', 'D')]);
    Z('coin', ['.yyy.\nyYyyo\nyYyyo\nyyyyo\n.ooo.', '..y..\n.Yyo.\n.Yyo.\n.yyo.\n..o..']);
    Z('key', ['.yy....\ny..yyyy\ny..y.y.\n.yy..y.']);
    Z('skull', ['.www.\nwkwkw\nwwwww\n.w.w.']);
    Z('ember', ['...f...\n..ff...\n..fYf..\n.fyYff.\n.fYYyf.\n.fyYyf.\n..fff..']);
    // 5–7px map markers
    Z('m_boss', ['.rrr.\nrkrkr\nrrrrr\n.r.r.']);
    Z('m_miniboss', ['.fff.\nfkfkf\nfffff\n.f.f.']);
    Z('m_shop', ['.yyy.\nyYyyo\nyyyyo\n.ooo.']);
    Z('m_shrine', ['..v..\n.vvv.\nvvwvv\n.vvv.\n..v..']);
    Z('m_treasure', ['NNNNN\nnnynn\nNNyNN\nnnnnn']);
    Z('m_puzzle', ['.cc..\ncccc.\ncccc.\n.cccc\n..cc.']);
    Z('m_elite', ['f.f.f\nf.f.f\nfffff\nfffff']);
    Z('m_rest', ['..f..\n.ff..\n.fYf.\nnnnnn']);
    Z('m_secret', ['.GG.\nG..G\n..G.\n....\n..G.']);
    G.sprites.u_m_supersecret = G.sprites.u_m_secret;
    Z('m_start', ['wwwww\nw...w\nw...w\nw...w']);
    const I = (n, fn) => G.paint('u_' + n, 14, 14, 1, fn);
    I('dash', p => {
      p(1, 3, 5, 1, C.s5);
      p(0, 6, 6, 1, C.s5);
      p(1, 9, 5, 1, C.s5);
      p.line(7, 2, 11, 6, C.parch, 2);
      p.line(11, 7, 7, 11, C.parch, 2);
      p.line(3, 5, 6, 7, C.dim);
    });
    I('use', p => {
      const h = C.parch;
      const d = C.dim;
      p(3, 3, 2, 6, h);
      p(6, 1, 2, 8, h);
      p(9, 2, 2, 7, h);
      p(12, 4, 1, 5, h);
      p(3, 7, 10, 4, h);
      p(4, 11, 8, 2, h);
      p(0, 6, 2, 2, h);
      p(1, 8, 2, 2, h);
      p(5, 9, 6, 1, d);
      p(5, 3, 1, 5, C.s2);
      p(8, 2, 1, 6, C.s2);
      p(11, 4, 1, 4, C.s2);
    });
    I('fire', p => {
      p.line(3, 10, 9, 4, '#7fc4ff', 2);
      p(9, 2, 3, 3, '#fff');
      p(2, 11, 2, 2, '#4a6ab0');
    });
    I('n_warm', p => {
      p.disc(5, 5, 3, P.r);
      p.disc(9, 5, 3, P.r);
      for (let i = 0; i < 6; i++) p(2 + i, 6 + i, 10 - i * 2, 1, P.r);
      p(4, 4, 2, 2, P.R);
      p(6, 6, 2, 4, P.y);
    });
    I('n_boots', p => {
      p(4, 2, 4, 7, P.N);
      p(4, 9, 8, 3, P.n);
      p(3, 12, 10, 1, P.k);
      p(4, 2, 4, 2, P.w);
      p(1, 5, 2, 1, C.s5);
      p(0, 8, 3, 1, C.s5);
    });
    I('n_quick', p => {
      p.line(8, 1, 4, 7, P.y, 2);
      p.line(4, 7, 9, 7, P.y, 2);
      p.line(9, 7, 5, 12, P.y, 2);
    });
    I('n_coals', p => {
      p(2, 2, 10, 6, C.s4);
      p(3, 8, 8, 2, C.s4);
      p(5, 10, 4, 2, C.s4);
      p(3, 3, 4, 5, C.s5);
      p(6, 5, 3, 3, P.f);
      p(6, 5, 2, 1, P.Y);
    });
    I('n_sparks', p => {
      p.disc(7, 8, 4, P.f);
      p.disc(7, 9, 2, P.Y);
      p(6, 1, 2, 5, P.f);
      p(2, 3, 1, 1, P.y);
      p(11, 2, 1, 1, P.y);
      p(12, 6, 1, 1, P.y);
    });
    I('n_bellows', p => {
      p(1, 3, 7, 8, P.n);
      p(2, 4, 5, 1, P.N);
      p(2, 7, 5, 1, P.N);
      p(8, 6, 3, 2, C.s5);
      p(11, 5, 2, 1, P.f);
      p(11, 8, 2, 1, P.f);
      p(12, 6, 2, 2, P.y);
    });
    I('n_keen', p => {
      p.line(11, 1, 5, 7, P.w, 2);
      p.line(12, 2, 6, 8, C.s5, 1);
      p.line(3, 6, 7, 10, P.y, 1);
      p.line(4, 9, 1, 12, P.n, 2);
    });
    I('n_reach', p => {
      p.line(2, 11, 10, 3, P.N, 1);
      p(8, 2, 4, 1, P.w);
      p(11, 2, 1, 4, P.w);
      p(1, 10, 2, 1, P.r);
      p(3, 12, 1, 1, P.r);
    });
    I('n_head', p => {
      p.disc(7, 6, 5, P.c);
      p.disc(7, 6, 3, C.s1);
      p(7, 3, 1, 4, P.w);
      p(7, 6, 3, 1, P.w);
      p(5, 12, 4, 1, P.y);
    });
    I('n_heart', p => {
      p(4, 1, 2, 3, P.f);
      p(7, 0, 2, 4, P.y);
      p(10, 2, 1, 2, P.f);
      p.disc(7, 8, 5, P.coal || '#c4431f');
      p.disc(7, 9, 3, P.f);
      p(6, 8, 2, 2, P.Y);
    });
    I('n_change', p => {
      p.disc(5, 9, 3, P.y);
      p.disc(9, 6, 3, P.o);
      p.disc(9, 5, 3, P.y);
      p(8, 4, 1, 2, P.Y);
      p(4, 8, 1, 2, P.Y);
    });
    I('n_keep', p => {
      p(2, 5, 10, 7, P.n);
      p(2, 5, 10, 2, P.N);
      p(3, 2, 8, 3, P.N);
      p(6, 6, 2, 3, P.y);
      p(6, 0, 2, 2, P.v);
    });
  }
  for (const [k, v] of [
    ['cast', 'confirm'],
    ['cross', 'l'],
    ['crossCol', '#fff6e4'],
  ]) {
    if (G.settings[k] == null) G.settings[k] = v;
  }
  const kit = (p, k) => (G.kit ? G.kit(p, k) : k === 'fire' ? hero(p.cls).primary : hero(p.cls)[k]) || {};
  const spect = () => !!(G.net && G.net.spectating);
  const spr = (c, n, f, x, y, o) => G.draw(c, n, f || 0, x, y, o);
  const iconOf = n => (n && G.sprites[n] ? n : null);
  const cIcon = (c, n, x, y, letter, o) => {
    const s = G.sprites[n];
    if (s) {
      const f = s.frames[0];
      const d = Math.max(f.width, f.height) > 20 ? 0.5 : 1;
      if (o && o.alpha != null) c.globalAlpha = o.alpha;
      c.drawImage(f, Math.round(x - (f.width * d) / 2), Math.round(y - (f.height * d) / 2), f.width * d, f.height * d);
      c.globalAlpha = 1;
    } else {
      G.text(c, letter || '?', x + 1, y - 3, C.parch, 'c');
    }
  };
  // cooldown wipe sprites: 24 steps, disc or square, no antialiasing
  const pies = {};
  function pie(r, sq, k) {
    const key = r + (sq ? 's' : 'c');
    let P = pies[key];
    if (!P) {
      P = pies[key] = [];
      for (let i = 0; i <= 24; i++) {
        const cv = G.canvas(r * 2, r * 2);
        const x = cv.getContext('2d');
        x.fillStyle = 'rgba(8,5,18,.74)';
        for (let yy = 0; yy < r * 2; yy++) {
          for (let xx = 0; xx < r * 2; xx++) {
            const dx = xx - r + 0.5;
            const dy = yy - r + 0.5;
            if (!sq && dx * dx + dy * dy > r * r) continue;
            let a = Math.atan2(dx, -dy);
            if (a < 0) a += TAU;
            if (a >= (1 - i / 24) * TAU) x.fillRect(xx, yy, 1, 1);
          }
        }
        P.push(cv);
      }
    }
    return P[clamp(Math.ceil(k * 24), 0, 24)];
  }
  const discs = {};
  function disc(r, st) {
    const k = r + st;
    if (discs[k]) return discs[k];
    const c = G.canvas(r * 2 + 4, r * 2 + 4);
    const x = c.getContext('2d');
    const p = G.pen(x);
    const m = r + 2;
    const cl = {
      up: ['#5a5390', '#2c2650'],
      hot: ['#ffc861', '#6a3020'],
      on: ['#ff9a3c', '#5a3a50'],
      use: ['#ffe2a0', '#7a4a20'],
    }[st] || ['#3f3869', '#1f1a3a'];
    p.disc(m, m, r + 1, C.ink);
    p.disc(m, m, r, cl[0]);
    x.globalCompositeOperation = 'destination-out';
    p.disc(m, m, r - 2, '#000');
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 0.62;
    p.disc(m, m, r - 2, cl[1]);
    x.globalAlpha = 0.35;
    p(m - r * 0.5, m - r + 3, r, 1, '#fff');
    return (discs[k] = c);
  }
  const plate = (c, x, y, w, h, a = 0.82, edge = C.s4) => {
    c.globalAlpha = a;
    c.fillStyle = C.ink;
    c.fillRect(x + 1, y, w - 2, h);
    c.fillRect(x, y + 1, w, h - 2);
    c.fillStyle = C.s1;
    c.fillRect(x + 1, y + 1, w - 2, h - 2);
    c.globalAlpha = 1;
    c.fillStyle = edge;
    c.fillRect(x + 2, y + 1, w - 4, 1);
    c.fillStyle = C.s0;
    c.fillRect(x + 2, y + h - 2, w - 4, 1);
  };

  // used by the other files of this group
  Object.assign(shared, {
    PE,
    ui,
    inp,
    clamp,
    C,
    FLOORS,
    DIFF,
    RAR,
    hero,
    heroIds,
    col,
    fmt,
    kit,
    spect,
    spr,
    iconOf,
    cIcon,
    pie,
    disc,
    plate,
  });
}

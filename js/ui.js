// ui.js — HUD (canvas), animated menu scene (canvas) and menu screens (DOM). Styling in css/ui.css.
'use strict';
{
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
  // ================= juice: timing, shards, slams =================
  // Rules: nothing here ever holds up input; motion is stepped in whole pixels; reduced motion keeps fades and drops shakes, zooms and flying bits.
  const RMq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const calm = () => RMq.matches;
  const shk = () => (calm() ? 0 : G.settings.shake == null ? 1 : G.settings.shake);
  const J = {
    p: [],
    sh: 0,
    combo: { n: 0, t: 9 },
    boss: null,
    sweep: 9,
    iris: 9,
    down: null,
    slow: 0,
    pop: {},
    hpv: {},
    hb: 0,
    crack: {},
    stag: null,
    tick: 0,
  };
  const back = k => {
    if (k >= 1) return 1;
    if (k <= 0) return 0;
    const s = 2.2;
    const q = k - 1;
    return q * q * ((s + 1) * q + s) + 1;
  };
  const outc = k => (k >= 1 ? 1 : k <= 0 ? 0 : 1 - (1 - k) ** 3);
  const seg01 = (t, a, d) => clamp((t - a) / d, 0, 1);
  /** screen-space debris */
  const shards = (x, y, n, cols, sp = 70, o = {}) => {
    if (calm()) return;
    for (let i = 0; i < n && J.p.length < 260; i++) {
      const a = o.a == null ? Math.random() * 6.28 : o.a + (Math.random() - 0.5) * (o.arc || 1);
      const s = sp * (0.35 + Math.random() * 0.65);
      J.p.push({
        x: x + (Math.random() - 0.5) * (o.w || 0),
        y: y + (Math.random() - 0.5) * (o.h || 0),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        g: o.g == null ? 180 : o.g,
        l: (o.life || 0.5) * (0.6 + Math.random() * 0.4),
        t: 0,
        c: cols[(Math.random() * cols.length) | 0],
        s: Math.random() < 0.35 ? 2 : o.s || 1,
      });
    }
  };
  const stepShards = (c, dt) => {
    let w = 0;
    for (const p of J.p) {
      p.t += dt;
      if (p.t > p.l) continue;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.globalAlpha = p.t > p.l * 0.7 ? 0.5 : 1;
      c.fillStyle = p.c;
      c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
      J.p[w++] = p;
    }
    J.p.length = w;
    c.globalAlpha = 1;
  };
  ui.kick = n => kick(n);
  ui.picH = id => {
    if (!mobC[id]) mob(id);
    return mobC[id] ? mobC[id].height : 60;
  };
  /** css zoom on #ui (large screens): px values handed to css must be divided by it */
  ui.zoom = () => parseFloat(getComputedStyle(document.getElementById('ui')).zoom) || 1;
  const kick = n => {
    J.sh = Math.max(J.sh, n * shk());
  };
  const off = () => (J.sh > 0.3 ? Math.round((Math.random() * 2 - 1) * J.sh) : 0);
  /** letters that land one after another. st: {n} remembers how many have landed. returns seconds it needs */
  /** same, in hand-cut capitals. y = top of the capitals; slope tilts the baseline */
  function slamW(c, str, x, y, s, t, iv, colr, st, o = {}) {
    const F = G.wood;
    const W = F.width(str, s);
    let X = Math.round(x - W / 2);
    let i = 0;
    const x0 = x;
    for (const ch of str) {
      const q = ch === ' ' ? null : F.get(ch, i);
      const w = q ? q.w : F.space;
      const a = t - i * iv;
      if (q && a >= 0) {
        const big = calm() ? 0 : a < 0.035 ? 2 : a < 0.07 ? 1 : 0;
        const S2 = s + big;
        const dy = (o.slope || 0) * (X - x0) + (((i * 7) % 3) - 1) * (o.jit == null ? s * 0.5 : o.jit);
        F.draw(c, ch, X - (w * big) / 2, y - 2 * S2 - 8 * big + dy, a < 0.1 ? '#ffffff' : colr, 'l', S2, {
          i,
          out: o.out,
        });
        if (a >= 0.07 && st && i >= st.n) {
          st.n = i + 1;
          if (o.hit) o.hit(X + (w * s) / 2, y + 17 * s + dy, i);
        }
      }
      X += (w + 1) * s;
      i++;
    }
    return str.length * iv + 0.12;
  }
  const woodFit = (str, max, top = 3) => {
    let s = top;
    while (s > 1 && G.wood.width(str, s) > max) s--;
    return s;
  };
  /** draws a picture leaning, in whole-pixel steps */
  const lean = (c, im, x, y, k) => {
    const st = Math.max(1, Math.round(1 / Math.max(0.001, Math.abs(k))));
    for (let i = 0; i < im.width; i += st) {
      const w = Math.min(st, im.width - i);
      c.drawImage(im, i, 0, w, im.height, Math.round(x) + i, Math.round(y + (i - im.width / 2) * k), w, im.height);
    }
  };
  function slam(c, str, x, y, s, t, iv, colr, st, o = {}) {
    const W = G.textW(str, s);
    let X = Math.round(x - W / 2);
    let i = 0;
    for (const ch of str) {
      const w = G.textW(ch, 1);
      const a = t - i * iv;
      if (ch !== ' ' && a >= 0) {
        const big = calm() ? 0 : a < 0.035 ? 3 : a < 0.07 ? 1 : 0;
        const S2 = s + big;
        const dy = a >= 0.07 && a < 0.12 && !calm() ? 1 : 0;
        G.text(
          c,
          ch,
          Math.round(X - (w * big) / 2),
          Math.round(y - 3.5 * big + dy),
          a < 0.1 ? '#ffffff' : colr,
          'l',
          S2,
        );
        if (a >= 0.07 && st && i >= st.n) {
          st.n = i + 1;
          if (o.hit) o.hit(X + (w * s) / 2, y + 7 * s, i);
        }
      }
      X += (w + 1) * s;
      i++;
    }
    return str.length * iv + 0.12;
  }
  G.on('perfect', p => {
    if (!p.local) return;
    J.combo.n = J.combo.t < 6 ? J.combo.n + 1 : 1;
    J.combo.t = 0;
    if (J.combo.n > 1) G.sfx('tick', null, null, Math.min(2.2, 0.9 + J.combo.n * 0.12));
  });
  G.on('playerHurt', p => {
    if (p.local && J.combo.n > 1 && J.combo.t < 6) {
      J.combo.br = 0.35;
      J.combo.was = J.combo.n;
    }
    if (p.local) {
      J.combo.n = 0;
    }
  });
  G.on('roomClear', r => {
    if (/combat|elite|boss/.test(r.type)) {
      const L = G.locals()[0];
      if (L && G.roomAt(L.x, L.y) === r) {
        J.sweep = 0;
        G.sfx('sweep');
      }
    }
  });
  G.on('floor', () => {
    J.iris = 0;
    J.boss = null;
    J.stag = null;
    J.crack = {};
    J.p.length = 0;
    J.down = null;
    J.slow = 0;
    E = null;
    const L = (G.floor.theme.bosses || []).slice();
    const w = () => {
      const b = L.shift();
      if (b && G.enemies[b]) {
        try {
          ui.bust(b);
        } catch (e) {}
        setTimeout(w, 250);
      }
    };
    setTimeout(w, 900);
  });
  G.on('bossStart', e => {
    const d = G.enemies[e.type];
    J.boss = { t: 0, e, name: d.name || '', title: d.title || '', col: d.color || C.ember, st: { n: 0 }, f: 0 };
  });
  G.on('stagger', t => {
    J.stag = { t: 0, type: t };
    G.sfx('stagger');
    kick(4);
  });
  G.on('kill', k => {
    if (!k.boss) return;
    const B = H.bar;
    if (B) {
      for (let i = 0; i < 26 && !calm(); i++) {
        J.p.push({
          x: B[0] + Math.random() * B[2],
          y: B[1] + Math.random() * 6,
          vx: (Math.random() - 0.5) * 150,
          vy: -30 - Math.random() * 90,
          g: 260,
          l: 0.6 + Math.random() * 0.5,
          t: 0,
          c: ['#ff7a5a', '#c42a3a', '#efe0c8', '#5a5390'][i % 4],
          s: 2 + (i % 3),
        });
      }
      H.bar = null;
    }
    J.stag = null;
    J.white = 0.16;
    kick(6);
    if (!G.online()) {
      G.hitstop = Math.max(G.hitstop || 0, 9);
      J.slow = 1;
    }
  });
  G.on('down', p => {
    if (G.alive().length) {
      J.down = { t: 0, s: p.name + ' down', col: col(p.slot), st: { n: 0 }, me: p.local };
      G.sfx('slam');
    }
  });
  /** 1→0 just after something becomes ready */
  function popOf(p, key, ready) {
    const k = p.id + key;
    const q = J.pop[k] || (J.pop[k] = { r: true, t: 9 });
    if (ready && !q.r) {
      q.t = 0;
      if (key === 'ult') {
        G.sfx('ultReady');
      } else if (key !== 'dash') G.sfx('ready');
      q.fresh = true;
    }
    q.r = ready;
    q.t += J.dt;
    return q;
  }
  function popFx(c, q, x, y, r, sq, ult) {
    if (q.fresh) {
      q.fresh = false;
      if (ult) shards(x, y, 22, ['#ffc861', '#fff4d0', '#ff9a3c'], 90, { g: 60, life: 0.6 });
    }
    if (q.t > 0.3) return;
    const k = q.t / 0.3;
    c.globalAlpha = 1 - k;
    if (k < 0.35) {
      c.fillStyle = '#fff';
      if (sq) {
        c.fillRect(x - r, y - r, r * 2, r * 2);
      } else {
        G.pen(c).disc(x, y, r, '#fff');
      }
    }
    c.globalAlpha = (1 - k) * 0.9;
    c.strokeStyle = ult ? C.glow : '#fff';
    const R = Math.round(r + 1 + k * (ult ? 12 : 6));
    if (sq) {
      c.strokeRect(x - R + 0.5, y - R + 0.5, R * 2 - 1, R * 2 - 1);
    } else {
      c.beginPath();
      c.arc(x, y, R, 0, 6.29);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  /** world layer, under the HUD */
  function juiceUnder(c, dt) {
    const V = G.view;
    J.dt = dt;
    J.sh *= Math.exp(-11 * dt);
    J.combo.t += dt;
    const me = G.locals()[0];
    if (J.slow > 0) {
      J.slow -= dt;
      if (!G.online() && (J.f = (J.f || 0) + 1) % 3) G.hitstop = Math.max(G.hitstop || 0, 1);
    }
    const dn = J.down && J.down.t < 0.3 ? 1 - J.down.t / 0.3 : 0;
    const sat = Math.max(dn, me && me.downed && G.players.length > 1 ? 0.6 : 0);
    if (sat > 0) {
      c.save();
      c.globalCompositeOperation = 'saturation';
      c.globalAlpha = sat;
      c.fillStyle = '#808080';
      c.fillRect(0, 0, V.w, V.h);
      c.restore();
    }
    if (J.white > 0) {
      J.white -= dt;
      if (!calm()) {
        c.globalAlpha = Math.max(0, J.white * 4.5);
        c.fillStyle = '#fff';
        c.fillRect(0, 0, V.w, V.h);
        c.globalAlpha = 1;
      }
    }
    if (J.sweep < 0.55) {
      J.sweep += dt;
      if (!calm()) {
        const k = J.sweep / 0.55;
        const X = -80 + (V.w + 200) * k;
        c.fillStyle = '#ffe2a0';
        for (const [o, w, a] of [
          [0, 26, 0.16],
          [16, 10, 0.3],
          [44, 5, 0.16],
        ]) {
          c.globalAlpha = a * (1 - k * 0.5);
          c.beginPath();
          c.moveTo(X - o, 0);
          c.lineTo(X - o - w, 0);
          c.lineTo(X - o - w - V.h * 0.35, V.h);
          c.lineTo(X - o - V.h * 0.35, V.h);
          c.fill();
        }
        c.globalAlpha = 1;
      }
    }
  }
  /** splash naming the boss: two bars slam together low on the screen, the name lands letter by letter */
  function bossSplash(c, dt) {
    const B = J.boss;
    const V = G.view;
    if (!B) return;
    const D = 1.5;
    B.t += dt;
    const t = B.t;
    if (t > D) {
      J.boss = null;
      return;
    }
    const port = V.w < 330;
    const cy = Math.round(V.h * (port ? 0.665 : 0.775));
    const inn = calm() ? 1 : back(seg01(t, 0, 0.16));
    const outk = seg01(t, D - 0.16, 0.16);
    const sl = Math.round((1 - inn) * V.w + outk * V.w);
    const s0 = Math.min(2, woodFit(B.name.toUpperCase(), V.w - 12, 2));
    const h = 26 + 17 * s0;
    if (t < 0.3 && B.e) B.e.flash = Math.floor(t / 0.07) % 2 ? 0.05 : B.e.flash;
    if (!B.b1 && t > 0.12) {
      B.b1 = 1;
      kick(5);
      G.sfx('slam');
    }
    c.save();
    c.translate(off(), off());
    const bar = (y, hh, dir, cl) => {
      c.fillStyle = cl;
      for (let i = 0; i < hh; i++) {
        for (let X = 0; X < V.w + 8; X += 32) {
          c.fillRect(Math.round(dir * sl - 4 + X), y + i + Math.round((V.w / 2 - X) * 0.03), 32, 1);
        }
      }
    };
    c.globalAlpha = 0.6;
    bar(cy - h / 2, h / 2, -1, '#0b0814');
    bar(cy, h / 2, 1, '#0b0814');
    c.globalAlpha = 1;
    bar(cy - h / 2 - 2, 2, -1, B.col);
    bar(cy + h / 2, 2, 1, B.col);
    if (!outk) {
      const s = Math.min(2, woodFit(B.name.toUpperCase(), V.w - 12, 2));
      slamW(
        c,
        B.name.toUpperCase(),
        V.w / 2,
        cy - Math.round(8.5 * s) - (B.title ? 5 : 0),
        s,
        t - 0.14,
        Math.min(0.034, 0.4 / B.name.length),
        '#fff6e4',
        B.st,
        {
          slope: -0.03,
          hit: (x, y) => {
            kick(1.6);
            shards(x, y, 2, [B.col, '#fff'], 40);
          },
        },
      );
      const tk = outc(seg01(t, 0.55, 0.18));
      if (B.title && tk > 0) {
        G.text(c, B.title, V.w / 2 + Math.round((1 - tk) * 40), cy + Math.round(h / 2) - 11, B.col, 'c');
        const lw = Math.round(tk * Math.min(V.w * 0.42, G.textW(B.title) / 2 + 26));
        c.fillStyle = B.col;
        const yy = cy + Math.round(h / 2) - 8;
        const a = G.textW(B.title) / 2 + 6;
        for (const s2 of [-1, 1]) {
          const x0 = V.w / 2 + s2 * a;
          const w = Math.max(0, lw - a);
          c.fillRect(Math.round(s2 > 0 ? x0 : x0 - w), yy, Math.round(w), 1);
        }
      }
    }
    c.restore();
  }
  function juiceOver(c, dt) {
    const V = G.view;
    bossSplash(c, dt);
    if (J.stag) {
      const S = J.stag;
      S.t += dt;
      const e = G.enemyList.find(q => q.type === S.type && !q.dead);
      if (S.t > 3 || !e) {
        J.stag = null;
      } else {
        const x = clamp(e.x - G.cam.ox, 50, V.w - 50);
        const y = clamp(e.y - G.cam.oy - (e.r || 16) - 40, V.w < 330 ? 120 : 52, V.h - 60);
        const a = S.t;
        const s = calm() ? 2 : a < 0.04 ? 5 : a < 0.08 ? 3 : 2;
        if (a < 2.6 || Math.floor(a * 12) % 2) {
          G.text(c, 'STAGGERED', x + off(), y - s * 3, a < 0.12 ? '#fff' : C.glow, 'c', s);
        }
        const w = 56;
        const k = 1 - a / 3;
        c.fillStyle = C.ink;
        c.fillRect(Math.round(x - w / 2) - 1, Math.round(y) + 11, w + 2, 5);
        c.fillStyle = a % 0.3 < 0.15 ? '#fff4d0' : C.ember;
        c.fillRect(Math.round(x - (w * k) / 2), Math.round(y) + 12, Math.round(w * k), 3);
      }
    }
    if (J.down) {
      const D = J.down;
      D.t += dt;
      if (D.t > 1.5) {
        J.down = null;
      } else {
        const y = Math.round(V.h * 0.3);
        const k = back(seg01(D.t, 0, 0.14));
        const W = G.textW(D.s, 2) + 26;
        const o2 = seg01(D.t, 1.36, 0.14);
        c.fillStyle = C.ink;
        c.globalAlpha = 0.85 * (1 - o2);
        c.fillRect(Math.round(V.w / 2 - (W * k) / 2), y - 6, Math.round(W * k), 26);
        c.globalAlpha = 1 - o2;
        c.fillStyle = D.col;
        c.fillRect(Math.round(V.w / 2 - (W * k) / 2), y - 6, Math.round(W * k), 2);
        slam(c, D.s, V.w / 2 + off(), y + off(), 2, D.t - 0.06, 0.022, '#ffd0c8', D.st, { hit: () => kick(1.5) });
        c.globalAlpha = 1;
      }
    }
    stepShards(c, dt);
    if (J.iris < 0.62) {
      const n = performance.now();
      J.iris += J.iris ? Math.max(dt, Math.min(0.25, (n - J.irisAt) / 1000)) : dt;
      J.irisAt = n;
      // real time: a stutter must not keep the screen black
      const L = G.locals()[0];
      const k = seg01(J.iris, 0.04, 0.56);
      const x = L ? L.x - G.cam.ox : V.w / 2;
      const y = L ? L.y - G.cam.oy : V.h / 2;
      if (calm()) {
        c.globalAlpha = 1 - k;
        c.fillStyle = '#07060b';
        c.fillRect(0, 0, V.w, V.h);
        c.globalAlpha = 1;
      } else {
        burn(c, x, y, Math.pow(k, 1.6) * Math.hypot(V.w, V.h) * 0.72 + 3);
      }
    }
  }
  let burnR = null;
  function burn(c, x, y, r) {
    if (!burnR) {
      const R = G.rng(5);
      burnR = Array.from({ length: 56 }, () => 0.88 + R.f() * 0.24);
    }
    const V = G.view;
    const path = m => {
      c.beginPath();
      c.rect(0, 0, V.w, V.h);
      for (let i = 0; i <= 56; i++) {
        const a = (-i / 56) * 6.2832;
        const q = r * burnR[i % 56] + m;
        c[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q));
      }
      c.fill('evenodd');
    };
    c.fillStyle = '#ffc861';
    path(0);
    c.fillStyle = '#e8762a';
    path(2);
    c.fillStyle = '#7f2c20';
    path(6);
    c.fillStyle = '#07060b';
    path(11);
  }

  // ================= the end of a run =================
  let E = null;
  let lastHit = null;
  G.on('playerHurt', (p, src) => {
    if (!p.local) return;
    let b = null;
    let bd = 24;
    for (const q of G.bullets) {
      if (q.team === 'e') {
        const d = G.dist(q.x, q.y, p.x, p.y - 3);
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
    }
    const e = G.enemyList.find(q => (G.enemies[q.type] || {}).name === src && G.dist(q.x, q.y, p.x, p.y) < 200);
    lastHit = { pid: p.id, src, b: b && { k: b.k, x: b.x, y: b.y, a: b.a, t: b.t }, e };
  });
  const LAT = [0.95, 2.05, 3.0, 4.75]; // title, tiles, embers, the quiet line
  function beginEnd(win) {
    if (E) return;
    const me =
      G.locals().find(p => p.downed) ||
      G.locals()[0] ||
      G.players.find(p => spect() && p.id === G.net.spectate.target) ||
      G.players[0];
    E = {
      win,
      t: 0,
      at: performance.now(),
      me,
      st: { n: 0 },
      tn: 0,
      em: null,
      c: 0,
      hit: !win && lastHit && me && lastHit.pid === me.id ? lastHit : null,
      lights: Array.from({ length: 9 }, (_, i) => [
        0.08 + i * 0.105 + Math.sin(i * 7) * 0.03,
        0.02 + Math.abs(Math.sin(i * 3.7)) * 0.05,
      ]),
    };
    J.p.length = 0;
    if (win) {
      G.sfx('bloom');
    } else {
      G.music(null);
      G.sfx('killblow');
      if (!G.online()) G.hitstop = 15;
    }
  }
  G.on('down', () => {
    if (!G.alive().length && G.locals().length) beginEnd(false);
  });
  ui.seq = () => !!E;
  /** any press: first finishes the show, the next goes again */
  ui.endPress = () => {
    if (!E) return;
    const now = performance.now();
    if (now - E.at < 420) return;
    if (!E.fin) {
      if (!E.end) {
        if (!E.win && G.isHost()) {
          G.endRun(false);
        } else {
          E.want = true;
          return;
        }
      }
      finishEnd();
      E.sk = now;
      return;
    }
    if (now - (E.sk || 0) < 220 || now - E.finAt < 220) return;
    if (!E.win) toTavern();
  };
  function finishEnd() {
    if (!E || E.fin) return;
    E.fin = true;
    E.finAt = performance.now();
    E.t = 99;
    E.c = E.end ? E.end.got : 0;
    J.p.length = 0;
    E.em = [];
    E.tn = 99;
    showEndUi();
    G.sfx('stamp');
  }
  function showEndUi() {
    if (E && !E.dom && E.end) {
      E.dom = true;
      ui.show('end', E.end);
    }
  }
  /** where things sit: portrait stacks, landscape spreads */
  function endLay() {
    const V = G.view;
    const port = V.h > V.w;
    const T = port
      ? E.win
        ? ['THE EMBER', 'WAKES']
        : ['THE DARK', 'CLOSES IN']
      : [E.win ? 'THE EMBER WAKES' : 'THE DARK CLOSES IN'];
    const s = Math.min(...T.map(q => woodFit(q, V.w - 6, port ? 2 : 2)));
    const ty = port ? Math.round(V.h * 0.11) : Math.round(V.h * 0.1);
    const th = T.length * (17 * s + 5);
    const ly = ty + th + (port ? 10 : 9);
    const cols = port ? 3 : 5;
    const tw = port ? Math.floor((V.w - 16) / 3) - 3 : Math.min(78, Math.floor((V.w - 40) / 5) - 4);
    const H2 = 34;
    const tiles = ly + (port ? 30 : 15);
    return { port, T, s, ty, ly, cols, tw, th: H2, tiles, cy: tiles + (port ? 2 : 1) * (H2 + 6) + 13 };
  }
  function drawEnd(c, dt) {
    const V = G.view;
    const x = E;
    const L = endLay();
    const win = x.win;
    x.t += dt;
    J.sh *= Math.exp(-11 * dt);
    if (!x.end && x.t > 1.95) {
      x.t = 1.95;
      if (x.want && !x.fin && x.end) finishEnd();
    }
    const t = x.t;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.globalAlpha = 1;
    // backdrop: the last moment, drained (or gilded)
    c.fillStyle = win ? '#1c0d10' : '#050409';
    c.fillRect(0, 0, V.w, V.h);
    const px2 = Math.round(x.hx);
    const py = Math.round(x.hy);
    const gone = win ? 0 : seg01(t, 0.45, 1.35);
    if (gone < 1) {
      const z = calm() ? 1 : 1 + ((win ? 0.12 : 0.38) * Math.round(back(seg01(t, 0.02, win ? 0.5 : 0.2)) * 8)) / 8;
      const o1 = off();
      const o2 = off();
      c.save();
      c.translate(px2 + o1, py + o2);
      c.scale(z, z);
      c.translate(-px2, -py);
      c.drawImage(x.snap, 0, 0);
      c.globalAlpha = Math.ceil(seg01(t, 0, 0.22) * 4) / 4;
      c.drawImage(x.mono, 0, 0);
      c.globalAlpha = 1;
      if (!win && x.hit) {
        const q = x.hit;
        if (q.e && !q.e.dead) {
          try {
            c.save();
            c.translate(-x.ox, -x.oy);
            const d = G.enemies[q.e.type];
            if (d.draw) {
              d.draw(c, q.e, {});
            } else {
              const a = d.anims && d.anims[q.e.anim];
              G.draw(c, a ? a.spr : d.sprite, 0, q.e.x, q.e.y, { flip: q.e.face < 0 });
            }
            c.restore();
          } catch (e) {
            c.restore();
          }
        }
        if (q.b && t < 1.2) {
          const K = G.bulletKinds[q.b.k];
          if (K) {
            G.draw(c, K.sprite, 0, q.b.x - x.ox, q.b.y - x.oy, {
              rot: K.orient ? q.b.a : 0.0001,
              sx: t < 0.25 ? 2 : 1,
            });
          }
        }
      }
      if (!win) hero2(c, x.me, px2, py, t);
      c.restore();
    }
    if (win) {
      drawWarm(c, t, L);
    } else {
      if (t < 0.07 && !calm()) {
        c.globalAlpha = 0.85;
        c.fillStyle = '#fff';
        c.fillRect(0, 0, V.w, V.h);
        c.globalAlpha = 1;
      }
      if (t > 0.42) {
        const R = Math.max(1.5, Math.hypot(V.w, V.h) * 0.55 * Math.pow(1 - seg01(t, 0.42, 1.3), 2.2));
        const cy2 = py - 6;
        if (gone < 1) {
          for (const [m, a] of [
            [1.35, 0.5],
            [1.15, 0.6],
            [1, 1],
          ]) {
            c.globalAlpha = a;
            c.fillStyle = '#050409';
            c.beginPath();
            c.rect(0, 0, V.w, V.h);
            c.moveTo(px2 + R * m, cy2);
            c.arc(px2, cy2, R * m, 0, 6.29, true);
            c.fill('evenodd');
          }
        }
        c.globalAlpha = 1;
      }
      if (t > 1.5 && t < LAT[2]) {
        const k = outc(seg01(t, 1.9, 0.7));
        const X = Math.round(G.lerp(px2, V.w / 2, k));
        const Y = Math.round(G.lerp(py - 6, L.cy, k));
        G.glow(c, X, Y, 12, '#ff9a3c', 0.5);
        c.fillStyle = '#ffd98a';
        c.fillRect(X - 1, Y - 1, 2, 2);
      } // all that is left of the lantern
      // far above
      x.lights.forEach(([a, b], i) => {
        let k = seg01(t, 1.5, 0.8) * (0.45 + 0.25 * Math.sin(performance.now() / 700 + i * 2));
        if (i === 4) {
          k *=
            t > 98
              ? 0
              : 1 -
                seg01(t, LAT[3] + 0.85, 0.5) +
                (t > LAT[3] + 0.85 && t < LAT[3] + 1.35 && Math.random() < 0.3 ? 0.3 : 0);
        }
        if (k > 0.03) {
          c.globalAlpha = k;
          c.fillStyle = '#c98a4a';
          c.fillRect(Math.round(a * V.w), Math.round(b * V.h) + 2, 1, 1);
          if (i === 4 && t < LAT[3] + 0.85) {
            c.fillStyle = '#ffd98a';
            c.fillRect(Math.round(a * V.w), Math.round(b * V.h) + 2, 1, 1);
          }
        }
      });
      c.globalAlpha = 1;
      if (t > 1 && t < 90 && Math.random() < dt * 12) {
        shards(Math.random() * V.w, -4, 1, ['#4a4458', '#2c2840', '#6a6078'], 14, { a: 1.6, arc: 0.8, g: 6, life: 5 });
      }
    }
    const sx = off();
    const sy = off();
    c.save();
    c.translate(sx, sy);
    // title
    let n0 = 0;
    L.T.forEach((w, i) => {
      slamW(
        c,
        w,
        V.w / 2,
        L.ty + i * (17 * L.s + 5),
        L.s,
        t - LAT[0] - n0 * 0.036,
        0.036,
        win ? '#ffc861' : '#e8dcd0',
        x.fin ? null : x.st[i] || (x.st[i] = { n: 0 }),
        {
          slope: win ? -0.045 : 0.035,
          hit: (X, Y, k) => {
            kick(win ? 2 : 3.2);
            G.sfx('slam', null, null, win ? 1 + k * 0.05 : 1 - k * 0.012);
            shards(
              X,
              Y,
              win ? 5 : 4,
              win ? ['#ffc861', '#fff4d0', '#ff9a3c'] : ['#8a8296', '#4a4458', '#c9bfc8'],
              60,
              win ? { g: -20, life: 0.8 } : { life: 0.6 },
            );
          },
        },
      );
      n0 += w.length + 1;
    });
    const t2 = LAT[0] + n0 * 0.036 + 0.1;
    const lk = outc(seg01(t, t2, 0.14));
    if (lk > 0 && x.end) {
      c.globalAlpha = lk;
      G.textWrap(x.end.say, V.w - 24)
        .slice(0, 2)
        .forEach((q, i) =>
          G.text(
            c,
            q,
            V.w / 2 + Math.round((1 - lk) * (win ? -30 : 30)),
            L.ly + i * 10,
            win ? '#ffe2a8' : '#b8a8a8',
            'c',
          ),
        );
      c.globalAlpha = 1;
    }
    // stat tiles
    if (x.end) {
      const A = x.end.tiles;
      const tw = L.tw;
      const tot = L.cols * (tw + 4) - 4;
      A.forEach(([lb, v], i) => {
        const a = t - LAT[1] - i * 0.13;
        if (a < 0) return;
        const row = L.port ? (i / 3) | 0 : 0;
        const inRow = L.port ? Math.min(3, A.length - row * 3) : A.length;
        const wd = inRow * (tw + 4) - 4;
        const X = Math.round(V.w / 2 - wd / 2 + (L.port ? i % 3 : i) * (tw + 4));
        const Y = L.tiles + row * (L.th + 6);
        const g = calm() ? 0 : a < 0.035 ? -9 : a < 0.07 ? -3 : 0;
        if (a >= 0.07 && x.tn <= i) {
          x.tn = i + 1;
          kick(2);
          G.sfx('stamp', null, null, 0.85 + i * 0.13);
          shards(X + tw / 2, Y + L.th, 5, ['#b99f72', '#e6d4aa'], 50);
        }
        x.tk = x.tk || [];
        const im = x.tk[i] || (x.tk[i] = ticket(tw, L.th, lb, v, win, i));
        lean(c, im, X, Y + g, [-0.06, 0.045, -0.03, 0.06, -0.05][i % 5]);
        if (a < 0.1 && !calm()) {
          c.globalAlpha = 0.7;
          c.fillStyle = '#fff';
          c.fillRect(X, Y + g, tw, L.th);
          c.globalAlpha = 1;
        }
        x.box = x.box || [];
        x.box[i] = [X + tw / 2, Y + L.th / 2];
      });
      // embers fly to the counter
      const got = x.end.got;
      const cx = Math.round(V.w / 2);
      const cy = L.cy;
      if (t > LAT[2] - 0.12) {
        const pop = x.pop > 0 ? 1 : 0;
        x.pop -= dt;
        const s = '+' + x.c;
        const w = G.textW(s, 2) + 14;
        if (win || t > LAT[2]) G.glow(c, cx, cy, 22, '#ff8a2a', 0.3);
        G.draw(c, 'u_ember', 0, cx - w / 2 - 1, cy - 4 - pop);
        G.text(c, s, cx - w / 2 + 12, cy - 7 - pop, pop ? '#fff' : C.glow, 'l', 2);
      }
      if (t >= LAT[2] && !x.em) {
        x.em = [];
        const n = Math.min(20, Math.max(3, got));
        for (let i = 0; i < n; i++) {
          x.em.push({
            b: x.box[i % x.box.length],
            t: -i * 0.035,
            d: 0.3 + Math.random() * 0.12,
            s: (Math.random() - 0.5) * 60,
          });
        }
        x.emN = n;
        if (calm()) {
          x.em = [];
          x.c = got;
        }
      }
      if (x.em && x.em.length) {
        for (const m of x.em) {
          m.t += dt;
          if (m.t < 0) continue;
          const k = m.t / m.d;
          if (k >= 1) {
            if (!m.in) {
              m.in = 1;
              x.arr = (x.arr || 0) + 1;
              x.c = Math.round((got * x.arr) / x.emN);
              x.pop = 0.06;
              G.sfx('tick', null, null, 0.8 + x.arr / x.emN);
            }
            continue;
          }
          const q = k * k;
          const X = G.lerp(m.b[0], cx, q) + Math.sin(k * 3.14) * m.s;
          const Y = G.lerp(m.b[1], cy, q);
          c.fillStyle = '#ff9a3c';
          c.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 3, 3);
          c.fillStyle = '#fff4d0';
          c.fillRect(Math.round(X), Math.round(Y), 1, 1);
        }
      }
      // who did what
      const rk = outc(seg01(t, LAT[2] + 0.7, 0.2));
      let yy = L.cy + 13;
      if (rk > 0) {
        c.globalAlpha = rk;
        if (G.players.length > 1) {
          const two = !L.port;
          const P = x.end.rows;
          const RW = two ? 218 : Math.min(218, V.w - 14);
          P.forEach((r, i) => {
            const X = two ? V.w / 2 + (i % 2 ? 8 : -226) : V.w / 2 - RW / 2 - 1;
            const Y = yy + (two ? i >> 1 : i) * 11;
            c.fillStyle = col(r.slot);
            c.fillRect(Math.round(X), Y - 1, 2, 9);
            G.text(c, r.name, X + 6, Y, '#fff6e4');
            let s = r.s;
            while (/ · /.test(s) && G.textW(r.name) + G.textW(s) > RW - 14) s = s.replace(/ · [^·]*$/, '');
            // a long name costs the last figures, never its own letters
            G.text(c, s, X + RW, Y, C.dim, 'r');
          });
          yy += (two ? Math.ceil(P.length / 2) : P.length) * 11 + 4;
        } else if (x.end.relics.length) {
          const per = L.port ? 13 : 26;
          const R = x.end.relics.slice(-per * 2);
          R.forEach((ic, i) =>
            cIcon(c, ic, V.w / 2 - Math.min(per, R.length) * 8 + 8 + (i % per) * 16, yy + 6 + ((i / per) | 0) * 16),
          );
          yy += Math.ceil(R.length / per) * 16 + 4;
        }
        c.globalAlpha = 1;
      }
      // and, after a silence, the only quiet thing on the screen
    }
    c.restore();
    stepShards(c, dt);
    if (x.end && t > (win ? LAT[2] + 0.8 : LAT[3] + 1.25)) showEndUi();
    if (!x.fin && t > LAT[3] + 1.8 && t < 90) {
      x.fin = true;
      x.finAt = -1e9;
      x.t = 99;
    }
    if (x.fin && !win && !x.mus && performance.now() - Math.max(x.finAt, x.at) > 2600) {
      x.mus = 1;
      G.music('gameover');
    }
  }
  /** a stamped pit ticket */
  function ticket(w, hh, lb, v, win, i) {
    const c = G.canvas(w, hh);
    const x = c.getContext('2d');
    const p = G.pen(x);
    p(0, 0, w, hh, '#0b0711');
    p(1, 1, w - 2, hh - 2, win ? '#f0d49a' : '#d8c69c');
    p(1, hh - 3, w - 2, 2, win ? '#cf9e48' : '#a8906a');
    for (let y = 3; y < hh; y += 5) {
      x.clearRect(0, y, 2, 2);
      x.clearRect(w - 2, y, 2, 2);
    }
    for (let q = 0; q < 26; q++) {
      p(((q * 37 + i * 11) % (w - 6)) + 3, ((q * 23 + i * 7) % (hh - 6)) + 3, 1, 1, win ? '#e0b86a' : '#c0ab80');
    }
    p(5, 11, w - 10, 1, '#8a6a48');
    G.text(x, lb, w / 2, 3, '#5a3628', 'c', 1, true);
    const s2 = String(v);
    if (G.wood.width(s2) < w - 6) {
      G.wood.draw(x, s2, w / 2, 12, win ? '#a8331f' : '#3a1c22', 'c', 1, { plain: true });
    } else {
      G.text(x, s2, w / 2, 18, '#3a1c22', 'c', 1, true);
    }
    return c;
  }
  /** the hero on their knees */
  function hero2(c, p, x, y, t) {
    if (!p) return;
    const kn = t > 0.42 ? 5 : t > 0.3 ? 2 : 0;
    c.save();
    if (kn) {
      c.beginPath();
      c.rect(x - 40, y - 60, 80, 62);
      c.clip();
    }
    const dn = p.downed;
    const mv = p.moving;
    p.downed = false;
    p.moving = false;
    G.pen(c).ell(x, y + 1, 7, 3, 'rgba(0,0,0,.45)');
    try {
      G.drawPlayerSprite(c, p, x, y + kn, { flash: t < 0.1 });
    } catch (e) {}
    p.downed = dn;
    p.moving = mv;
    c.restore();
  }
  function drawWarm(c, t, L) {
    const V = G.view;
    const x = E;
    const k = seg01(t, 0.1, 0.7);
    const cy = L.ty + 14;
    c.globalAlpha = 0.82 * k;
    c.fillStyle = '#2a1016';
    c.fillRect(0, 0, V.w, V.h);
    c.globalAlpha = 1;
    const r = Math.hypot(V.w, V.h);
    const a0 = calm() ? 0 : Math.floor(performance.now() / 90) * 0.012;
    for (let i = 0; i < 12; i++) {
      const a = a0 + (i / 12) * 6.2832;
      const w = i % 2 ? 0.1 : 0.16;
      c.globalAlpha = (i % 2 ? 0.1 : 0.16) * k;
      c.fillStyle = i % 2 ? '#ffc861' : '#ff9a3c';
      c.beginPath();
      c.moveTo(V.w / 2, cy);
      c.lineTo(V.w / 2 + Math.cos(a - w) * r, cy + Math.sin(a - w) * r);
      c.lineTo(V.w / 2 + Math.cos(a + w) * r, cy + Math.sin(a + w) * r);
      c.fill();
    }
    c.globalAlpha = 1;
    G.glow(c, V.w / 2, cy, Math.round(V.w * 0.4), '#ffb84a', 0.32 * k);
    if (t < 0.2 && !calm()) {
      c.globalAlpha = 1 - t / 0.2;
      c.fillStyle = '#fff4d0';
      c.fillRect(0, 0, V.w, V.h);
      c.globalAlpha = 1;
    }
    if (t > 0.4 && Math.random() < 0.5) {
      shards(Math.random() * V.w, V.h + 2, 1, ['#ffc861', '#ff9a3c', '#fff4d0'], 60, {
        a: -1.57,
        arc: 0.5,
        g: -14,
        life: 3,
      });
    }
    const P = G.players;
    const y = V.h - (L.port ? 92 : 38);
    P.forEach((p, i) => {
      const h2 = t < 1.7 ? 0 : Math.abs(Math.sin((t > 90 ? performance.now() / 1000 : t) * 5 + i * 1.1)) * 7;
      const X = Math.round(V.w / 2 + (i - (P.length - 1) / 2) * 30 + (L.port ? 0 : V.w * 0.36));
      const up = outc(seg01(t, 0.6 + i * 0.1, 0.25));
      const dn = p.downed;
      p.downed = false;
      const m = p.moving;
      p.moving = false;
      if (up > 0.6) G.pen(c).ell(X, y + 1, 7, 3, 'rgba(0,0,0,.4)');
      try {
        G.drawPlayerSprite(c, p, X, Math.round(y - (calm() ? 0 : h2) + (1 - up) * 60), {});
      } catch (e) {}
      p.downed = dn;
      p.moving = m;
    });
  }
  G.on('boot', () => {
    const r0 = G.render;
    G.render = (c, dt) => {
      if (E && !G.floor) E = null;
      if (!E) return r0(c, dt);
      if (E.snap && E.snap.width === G.view.w && E.snap.height === G.view.h) return drawEnd(c, dt);
      E.snap = null;
      const D = G.players.map(p => [p, p.downed, p.stealth]);
      const K = Object.values(G.classes).map(d => [d, d.draw]);
      for (const p of G.players) {
        p.downed = false;
        p.stealth = true;
      }
      for (const [d] of K) {
        d.draw = () => {};
      }
      const f0 = G.floats;
      G.floats = [];
      try {
        r0(c, 0);
      } finally {
        for (const [p, d, s] of D) {
          p.downed = d;
          p.stealth = s;
        }
        for (const [d, f] of K) d.draw = f;
        G.floats = f0;
      }
      const V = G.view;
      const S = (E.snap = G.canvas(V.w, V.h));
      const M = (E.mono = G.canvas(V.w, V.h));
      S.getContext('2d').drawImage(c.canvas, 0, 0);
      const m = M.getContext('2d');
      m.drawImage(S, 0, 0);
      m.globalCompositeOperation = 'saturation';
      m.fillStyle = '#808080';
      m.fillRect(0, 0, V.w, V.h);
      m.globalCompositeOperation = 'multiply';
      m.fillStyle = E.win ? '#d8a070' : '#9aa0c4';
      m.fillRect(0, 0, V.w, V.h);
      E.ox = G.cam.ox;
      E.oy = G.cam.oy;
      const p = E.me;
      E.hx = p ? p.x - E.ox : V.w / 2;
      E.hy = p ? p.y - E.oy : V.h / 2;
      drawEnd(c, dt);
    };
    G.fxTypes.perfect = (x, y) => {
      G.part({ x, y: y - 3, shape: 'ring', r0: 5, r1: 34, life: 0.28, col: '#9ff4ff', size: 2 });
      G.burst(x, y - 3, 14, ['#9ff4ff', '#fff'], 130, 0.35);
      G.part({
        x,
        y: y - 40,
        life: 0.55,
        shape: 'fn',
        fn: (c, q) => {
          const a = q.t;
          c.globalAlpha = a > 0.42 ? (0.55 - a) / 0.13 : 1;
          G.wood.draw(c, 'PERFECT', q.x, q.y - (a < 0.06 ? 6 : 0) - a * 10, a < 0.1 ? '#fff' : '#9ff4ff', 'c', 1, {
            slope: -0.08,
            x0: q.x,
          });
        },
      });
    };
    // things you can afford give a little hop
    const hop = (id, ok) => {
      const d = G.objTypes[id];
      if (!d || !d.draw) return;
      const o0 = d.draw;
      d.draw = (c, o) => {
        const y = ok(o);
        if (y && !o.uiOk) o.uiT = o.t;
        o.uiOk = y;
        const a = o.t - (o.uiT == null ? -9 : o.uiT);
        const h2 = calm()
          ? 0
          : y
            ? a < 0.4
              ? Math.abs(Math.sin(a * 15)) * 5 * (1 - a / 0.4)
              : (o.t + o.id * 0.37) % 2.6 < 0.28
                ? Math.sin((((o.t + o.id * 0.37) % 2.6) / 0.28) * 3.14) * 2
                : 0
            : 0;
        if (h2 >= 1) {
          c.save();
          c.translate(0, -Math.round(h2));
          o0(c, o);
          c.restore();
        } else {
          o0(c, o);
        }
      };
    };
    hop('d_ware', o => !o.s.sold && G.locals().some(p => p.gold >= o.s.p));
    hop('d_chest', o => !o.s.o && (o.s.k !== 2 || G.run.keys > 0) && !!(o.room && o.room.state === 'clear'));
  });

  // ================= HUD state =================
  const H = {
    title: null,
    toasts: [],
    bossLag: {},
    hurt: 0,
    goldT: 0,
    gold: 0,
    card: null,
    mini: null,
    miniT: 0,
    tut: 0,
    clearT: 0,
    ph: 0,
  };
  ui.toast = (txt, o = {}) => {
    txt = String(txt);
    if (H.toasts.some(t => t.txt === txt && t.t < 1)) return;
    H.toasts.push({ txt, t: 0, life: o.life || clamp(1.8 + txt.length * 0.035, 2.4, 5.5), ...o });
    if (H.toasts.length > 4) H.toasts.shift();
  };
  G.on('floor', f => {
    H.title = { t: 0, name: f.theme.name || f.theme.id, sub: f.theme.subtitle || '', n: f.n };
    H.mini = null;
    H.toasts = [];
    H.gold = (G.locals()[0] || G.players[0] || { gold: 0 }).gold;
    H.bossLag = {};
    ui.hideAll();
    if (G.sfx) G.sfx('levelTitle');
    G.save.seen['t_' + f.theme.id] = 1;
  });
  G.on('playerHurt', p => {
    if (p.local) H.hurt = 0.5;
  });
  G.on('relic', (p, id) => {
    const r = G.relics[id];
    if (!r) return;
    if (p.local) {
      G.save.codex.relics[id] = (G.save.codex.relics[id] || 0) + 1;
      G.persist();
      const n = G.lvOf(p, id);
      ui.toast(r.name + G.stars(n), {
        desc: n > 1 ? r.stars[n - 2].desc : r.desc,
        icon: r.icon,
        col: RAR[r.rarity],
        life: 4.2,
        flip: 1,
      });
    } else {
      ui.toast(p.name + (r.from ? ' forged ' : ' found ') + r.name + G.stars(G.lvOf(p, id)), { icon: r.icon });
    }
  });
  G.on('kill', k => {
    G.save.codex.enemies[k.type] = (G.save.codex.enemies[k.type] || 0) + 1;
  });
  G.on('phoenix', () => ui.toast('Your last spark catches!', { col: C.glow, icon: 'u_ember' }));
  G.on('secretOpen', () => ui.toast('The wall gives way. A secret!', { col: C.green }));
  G.on('bossStart', () => {
    H.bossT = 0;
  });
  // ================= HUD drawing =================
  function hearts(c, p, x, y, wrap) {
    const n = Math.ceil(p.maxHp / 2);
    const low = p.hp <= Math.max(2, p.maxHp * 0.25);
    let X = x;
    let Y = y;
    const was = J.hpv[p.id];
    const hv = (J.hpv[p.id] = was || { hp: p.hp, t: 9, up: 9 });
    hv.t += J.dt;
    hv.up += J.dt;
    if (p.hp < hv.hp) {
      hv.t = 0;
      for (let q = Math.max(0, p.hp); q < hv.hp; q++) {
        const i = q >> 1;
        const X = x + (i % wrap) * 8 + (q & 1 ? 5 : 2);
        const Y = y + ((i / wrap) | 0) * 8 + 3;
        shards(X, Y, 6, ['#ff8a7a', '#e8404a', '#fff'], 75, { life: 0.5 });
      }
      if (!calm()) G.sfx('crack');
      hv.from = p.hp;
      hv.to = hv.hp;
    } else if (p.hp > hv.hp) hv.up = 0;
    hv.hp = p.hp;
    const put = (s, f, i) => {
      if (i && i % wrap === 0) {
        X = x;
        Y += 8;
      }
      const b = low && p.hp > 0 && s === 'u_heart' ? (Math.sin(H.ph * 9 + i) > 0.4 ? -1 : 0) : 0;
      const jx = hv.t < 0.28 && !calm() ? (Math.floor(hv.t * 40) % 2 ? 1 : -1) : 0;
      const hit = hv.t < 0.14 && s === 'u_heart' && i >= hv.from >> 1 && i <= (hv.to - 1) >> 1;
      const up = hv.up < 0.16 ? -2 : hv.up < 0.24 ? 1 : 0;
      G.draw(c, s, f, X + jx, Y + b + up, hit ? { flash: true } : null);
      X += 8;
    };
    let i = 0;
    for (; i < n; i++) put('u_heart', clamp(p.hp - i * 2, 0, 2), i);
    for (let s = p.shield; s > 0; s -= 2) put('u_shield', s >= 2 ? 1 : 0, i++);
    return Y + 9 - y;
  }
  function ability(c, p, key, x, y, r, sq, scheme) {
    // one square ability tile centred at x,y
    const A = key === 'dash' ? { icon: 'u_dash', name: 'Dash' } : kit(p, key);
    const max = key === 'dash' ? p.stats.dashCd : (A.cd || 1) * ((G.infusionOf(p, key) || {}).cd || 1);
    const cd = key === 'dash' ? p.dashCdT : key === 'ult' ? 0 : p.cd[key];
    const ready = key === 'ult' ? p.ult >= 100 : !(cd > 0);
    const k = key === 'ult' ? 1 - p.ult / 100 : clamp(cd / max, 0, 1);
    const pq = popOf(p, key, ready);
    if (pq.t < 0.16 && !calm()) y -= pq.t < 0.08 ? 3 : 1;
    const x0 = Math.round(x - r);
    const y0 = Math.round(y - r);
    const pulse = key === 'ult' && ready && Math.sin(H.ph * 7) > 0;
    c.fillStyle = C.ink;
    c.fillRect(x0 - 1, y0, r * 2 + 2, r * 2);
    c.fillRect(x0, y0 - 1, r * 2, r * 2 + 2);
    c.fillStyle =
      p.tgt && p.tgt.slot === key
        ? H.ph % 0.3 < 0.15
          ? '#fff'
          : C.glow
        : pulse
          ? C.glow
          : ready
            ? key === 'ult'
              ? C.ember
              : C.s4
            : C.s2;
    c.fillRect(x0, y0, r * 2, r * 2);
    c.fillStyle = C.s1;
    c.fillRect(x0 + 1, y0 + 1, r * 2 - 2, r * 2 - 2);
    cIcon(c, iconOf(A.icon), x, y, (A.name || key)[0]);
    if (k > 0) c.drawImage(pie(r - 1, true, k), x0 + 1, y0 + 1);
    if (key !== 'ult' && cd > 0.95 && r > 7) {
      G.text(c, Math.ceil(cd), x + 1, y - 3, '#fff', 'c');
    } else if (key === 'ult' && !ready && r > 7 && !p.tgt) {
      const pc = clamp(Math.floor(p.ult), 0, 99) + '%';
      c.fillStyle = C.ink;
      c.globalAlpha = 0.7;
      c.fillRect(Math.round(x - G.textW(pc) / 2) - 1, Math.round(y) - 4, G.textW(pc) + 3, 9);
      c.globalAlpha = 1;
      G.text(c, pc, x + 1, y - 3, p.ult >= 75 ? C.glow : '#fff', 'c');
    }
    const IN = G.infusionOf(p, key);
    if (IN) {
      c.fillStyle = C.ink;
      c.fillRect(x0 + r * 2 - 6, y0 - 2, 7, 7);
      c.fillStyle = IN.color;
      c.fillRect(x0 + r * 2 - 5, y0 - 1, 5, 5);
      c.fillStyle = '#fff';
      c.fillRect(x0 + r * 2 - 4, y0, 2, 2);
    }
    popFx(c, pq, Math.round(x), Math.round(y), r, true, key === 'ult');
    const lb = inp.label(key, scheme);
    if (lb && r > 7) G.text(c, lb, x + 0.5, y0 + r * 2 + 1, ready ? C.glow : C.dim, 'c');
  }
  function touchPad(c, p) {
    const Y = inp.touch.lay || inp.layout();
    const T = inp.touch;
    const m = T.move;
    const a = T.aim;
    const tut = G.save.seen.touch !== 1;
    c.globalAlpha = m ? 0.75 : 0.4;
    const mr = Math.round(Y.mv.r);
    const mx = m ? m.ox : Y.mv.x;
    const my = m ? m.oy : Y.mv.y;
    c.drawImage(disc(mr, 'base'), Math.round(mx - mr - 2), Math.round(my - mr - 2));
    const kr = Math.round(mr * 0.45);
    let kx = mx;
    let ky = my;
    if (m) {
      const D = Math.hypot(m.x - m.ox, m.y - m.oy) || 1;
      const q = Math.min(1, mr / D);
      kx += (m.x - m.ox) * q;
      ky += (m.y - m.oy) * q;
    }
    c.globalAlpha = m ? 0.95 : 0.55;
    c.drawImage(disc(kr, m ? 'on' : 'up'), Math.round(kx - kr - 2), Math.round(ky - kr - 2));
    const fr = Math.round(Y.fire.r);
    const fx = a ? a.ox : Y.fire.x;
    const fy = a ? a.oy : Y.fire.y;
    c.globalAlpha = a ? 0.8 : 0.5;
    c.drawImage(disc(fr, 'base'), Math.round(fx - fr - 2), Math.round(fy - fr - 2));
    let ax = fx;
    let ay = fy;
    if (a && a.drag) {
      const D = Math.hypot(a.x - a.ox, a.y - a.oy) || 1;
      const q = Math.min(1, fr / D);
      ax += (a.x - a.ox) * q;
      ay += (a.y - a.oy) * q;
    }
    c.globalAlpha = a ? 1 : 0.75;
    const fk = Math.round(fr * 0.52);
    c.drawImage(disc(fk, a ? 'on' : 'up'), Math.round(ax - fk - 2), Math.round(ay - fk - 2));
    cIcon(c, iconOf(kit(p, 'fire').icon) || 'u_fire', ax, ay);
    c.globalAlpha = 1;
    if (tut) {
      G.text(c, 'Move', Y.mv.x, Y.mv.y - mr - 11, C.glow, 'c');
      G.text(c, 'Hold to fire', Y.fire.x, Y.fire.y + fr + 3, C.glow, 'c');
      if (m && a && G.run.time > 6) {
        G.save.seen.touch = 1;
        G.persist();
      }
    }
    for (const n of ['dash', 'a1', 'a2', 'ult', 'use']) {
      if (n === 'use' && !inp.useVisible) continue;
      const b = Y.btns[n];
      const r = Math.round(b.r);
      const on = T.btn[n];
      const A = n === 'dash' ? { icon: 'u_dash' } : n === 'use' ? { icon: 'u_use' } : kit(p, n);
      const cd = n === 'dash' ? p.dashCdT : n === 'use' ? 0 : n === 'ult' ? 0 : p.cd[n];
      const mx2 = n === 'dash' ? p.stats.dashCd : (A.cd || 1) * ((G.infusionOf(p, n) || {}).cd || 1);
      const rdy = n === 'ult' ? p.ult >= 100 : !(cd > 0);
      const k = n === 'ult' ? 1 - p.ult / 100 : clamp(cd / mx2, 0, 1);
      const pq = n === 'use' ? null : popOf(p, n, rdy);
      c.globalAlpha = on ? 1 : 0.9;
      c.drawImage(
        disc(r, on ? 'on' : n === 'use' ? 'use' : n === 'ult' && rdy ? (Math.sin(H.ph * 7) > 0 ? 'hot' : 'on') : 'up'),
        Math.round(b.x - r - 2),
        Math.round(b.y - r - 2),
      );
      cIcon(c, iconOf(A.icon), b.x, b.y, (A.name || n)[0].toUpperCase());
      if (k > 0) c.drawImage(pie(r - 1, false, k), Math.round(b.x - r + 1), Math.round(b.y - r + 1));
      if (cd > 0.95) G.text(c, Math.ceil(cd), b.x + 1, b.y - 3, '#fff', 'c');
      c.globalAlpha = 1;
      if (pq) popFx(c, pq, Math.round(b.x), Math.round(b.y), r, false, n === 'ult');
    }
    const dg = T.drag;
    const db = dg && Y.btns[dg.n];
    if (dg && dg.on && db && p.tgt) {
      // the button became a little stick; its middle is the way out
      const q = inp.dragOff();
      const R = Math.round(db.r * 2.6);
      const k = Math.min(1, R / (Math.hypot(dg.x - db.x, dg.y - db.y) || 1));
      const X = db.x + (dg.x - db.x) * k;
      const Yy = db.y + (dg.y - db.y) * k;
      c.globalAlpha = 0.5;
      c.strokeStyle = C.ink;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(db.x, db.y, R, 0, 6.29);
      c.stroke();
      c.strokeStyle = C.glow;
      c.lineWidth = 1;
      c.stroke();
      c.globalAlpha = 1;
      c.drawImage(
        disc(Math.round(db.r * 0.62), q ? 'base' : 'hot'),
        Math.round(db.x - db.r * 0.62 - 2),
        Math.round(db.y - db.r * 0.62 - 2),
      );
      G.text(c, '×', db.x + 1, db.y - 4, q ? C.dim : '#fff', 'c');
      if (q) {
        const z = Math.round(db.r * 0.5);
        c.drawImage(disc(z, 'on'), Math.round(X - z - 2), Math.round(Yy - z - 2));
      }
    }
    pauseDisc(c, Y);
  }
  function pauseDisc(c, Y) {
    const b = Y.btns.pause;
    const r = Math.round(b.r * 0.72);
    c.globalAlpha = 0.8;
    c.drawImage(disc(r, 'up'), Math.round(b.x - r - 2), Math.round(b.y - r - 2));
    c.fillStyle = C.parch;
    c.fillRect(Math.round(b.x) - 3, Math.round(b.y) - 3, 2, 7);
    c.fillRect(Math.round(b.x) + 1, Math.round(b.y) - 3, 2, 7);
    c.globalAlpha = 1;
  }
  const ROOMC = {
    boss: '#7a2436',
    miniboss: '#7a4420',
    elite: '#6a4420',
    shop: '#6a5a24',
    treasure: '#6a4a2c',
    shrine: '#5a3a7a',
    puzzle: '#2c5a7a',
    rest: '#7a4a24',
    secret: '#2f6a48',
    supersecret: '#2f6a48',
  };
  const MAPT = G.T;
  function mapImg(S) {
    // repaint explored tiles into a 1px-per-tile canvas (3 times a second)
    const f = G.floor;
    const w = f.w;
    const h = f.h;
    if (!H.mini || H.mini.width !== w || H.mini.height !== h) {
      H.mini = G.canvas(w, h);
      H.id = H.mini.getContext('2d').createImageData(w, h);
      H.miniT = 0;
    }
    if ((H.miniT -= 1) > 0) return H.mini;
    H.miniT = 20;
    const D = H.id.data;
    const L = G.locals()[0];
    const here = L && G.roomAt(L.x, L.y);
    const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const cols = f.rooms.map(r => {
      let q = hex(ROOMC[r.type] || C.s3);
      if (r === here) {
        q = q.map(v => Math.min(255, v * 1.35 + 28));
      } else if (r.state !== 'clear' && r.type === 'combat') q = hex('#4a4478');
      return q;
    });
    const cor = hex('#4a4478');
    for (let i = 0, k = 0; i < w * h; i++, k += 4) {
      const t = f.tiles[i];
      const sn = f.seen && f.seen[i];
      if (!sn || t === 0) {
        D[k + 3] = 0;
        continue;
      }
      const wl = t === MAPT.WALL || t === MAPT.CRACK || t === MAPT.ILLUS;
      if (wl) {
        D[k] = 11;
        D[k + 1] = 8;
        D[k + 2] = 20;
        D[k + 3] = 190;
        continue;
      }
      const r = f.roomAt[i];
      const q = t === MAPT.PIT ? [18, 14, 34] : t === MAPT.SHUT ? [196, 138, 74] : r >= 0 ? cols[r] : cor;
      D[k] = q[0];
      D[k + 1] = q[1];
      D[k + 2] = q[2];
      D[k + 3] = 255;
    }
    H.mini.getContext('2d').putImageData(H.id, 0, 0);
    return H.mini;
  }
  function mapMarks(c, X, Y, s, icons) {
    const f = G.floor;
    if (icons) {
      for (const r of f.rooms) {
        if (r.seen) {
          const n = 'u_m_' + r.type;
          const S = G.sprites[n];
          if (S && !(r.type === 'start' && s < 2)) {
            spr(c, n, 0, Math.round(X + (r.x + r.w / 2) * s - S.w / 2), Math.round(Y + (r.y + r.h / 2) * s - S.h / 2));
          }
        }
      }
    }
    for (const p of G.players) {
      if (!p.dead) {
        const x = Math.round(X + (p.x / 16) * s);
        const y = Math.round(Y + (p.y / 16) * s);
        c.fillStyle = C.ink;
        c.fillRect(x - 2, y - 2, 4, 4);
        c.fillStyle = p.downed ? C.red : G.players.length > 1 ? col(p.slot) : '#fff';
        c.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }
  function minimap(c, x, y, w, h) {
    const im = mapImg();
    const L = G.locals()[0] || G.players[0];
    if (!L) return;
    H.mbox = [x, y, w, h];
    plate(c, x, y, w, h, 0.7);
    c.save();
    c.beginPath();
    c.rect(x + 2, y + 2, w - 4, h - 4);
    c.clip();
    const ox = Math.round(x + w / 2 - L.x / 16);
    const oy = Math.round(y + h / 2 - L.y / 16);
    c.drawImage(im, ox, oy);
    mapMarks(c, ox, oy, 1, true);
    c.restore();
  }
  let vig = null;
  function vignette(c, a) {
    const V = G.view;
    if (!vig || vig.width !== V.w || vig.height !== V.h) {
      vig = G.canvas(V.w, V.h);
      const x = vig.getContext('2d');
      const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      x.fillStyle = '#d0203a';
      const e = Math.round(Math.min(V.w, V.h) * 0.1);
      for (let y = 0; y < V.h; y++) {
        for (let X = 0; X < V.w; X++) {
          const d = Math.min(X, V.w - 1 - X, y, V.h - 1 - y);
          if (d > e) {
            X = Math.max(X, V.w - 1 - e);
            if (Math.min(y, V.h - 1 - y) > e && X < V.w - 1 - e) continue;
          }
          if ((1 - d / e) * 15 > B[(y & 3) * 4 + (X & 3)] + 1) x.fillRect(X, y, 1, 1);
        }
      }
    }
    c.globalAlpha = a;
    c.drawImage(vig, 0, 0);
    c.globalAlpha = 1;
  }
  function prompt(c, p, sch, touch) {
    // floating card over the thing you can use
    const V = G.view;
    const dn = G.players.find(q => q !== p && q.downed && G.dist(p.x, p.y, q.x, q.y) < 24);
    let o = p.near;
    let lab = p.nearLabel;
    if (p.downed) return;
    if (dn) {
      o = dn;
      lab = 'Hold to revive ' + dn.name;
    }
    if (!o || !lab) return;
    let L = String(lab).split('|');
    if (L.length === 1 && G.textW(L[0]) > 120) L = ['', '', L[0]];
    const act = L[0];
    const key = inp.label('use', sch);
    const kw = key ? G.textW(key) + 5 : 0;
    const sx = Math.round((o.dx || o.x) - G.cam.ox);
    const sy = Math.round((o.dy || o.y) - G.cam.oy);
    const lim = touch ? inp.touch.lay.btns.use.y - inp.touch.lay.btns.use.r - 6 : V.h - 40;
    const own = G.locals().length > 1 ? col(p.slot) : C.ember;
    const W = Math.min(V.w - 12, L.length > 1 ? 152 : 1e3);
    const nm = L[1] ? G.textWrap(L[1], W - 12) : [];
    const ds = L[2] ? G.textWrap(L[2], W - 12) : [];
    const aw = G.textW(act) + kw + (kw ? 3 : 0);
    const w = L.length > 1 ? Math.max(aw, ...nm.map(s => G.textW(s)), ...ds.map(s => G.textW(s))) + 12 : aw + 8;
    const h = (act ? 12 : 2) + (nm.length + ds.length) * 10 + (L.length > 1 ? 5 : 0);
    const x = Math.round(clamp(sx - w / 2, 4, V.w - w - 4));
    let y = sy - 24 - h;
    if (y < 52 && L.length > 1) y = sy + 18;
    y = Math.round(clamp(y, 30, Math.max(30, lim - h)));
    plate(c, x, y, w, h, 0.93, own);
    let yy = y + 4;
    if (L.length > 1) {
      for (const s of nm) {
        G.text(c, s, x + 6, yy, C.glow);
        yy += 10;
      }
      for (const s of ds) {
        G.text(c, s, x + 6, yy, C.parch);
        yy += 10;
      }
      yy += 3;
    }
    let X = x + Math.round((w - aw) / 2);
    if (kw && act) {
      c.fillStyle = C.ink;
      c.fillRect(X - 1, yy - 2, kw + 1, 11);
      c.fillStyle = own;
      c.fillRect(X, yy - 1, kw - 1, 9);
      G.text(c, key, X + 2, yy, C.ink, 'l', 1, true);
      X += kw + 3;
    }
    G.text(c, act, X, yy, L.length > 1 ? C.dim : C.parch);
    H.card = [x, y, w, h];
  }
  // ---------- aim ----------
  const CROSS = { s: 1.5, m: 2.2, l: 3, xl: 4.2 };
  const CCOL = [
    ['#fff6e4', 'Chalk'],
    ['#ffb02e', 'Ember'],
    ['#5ff0ff', 'Ice'],
    ['#8dff6a', 'Moss'],
    ['#ff6ad5', 'Pink'],
  ];
  /** four chisel cuts round a dot, each with a heavy dark edge so it reads on snow and on soot alike. sp: how far they have been kicked apart, hit: 0..1 */
  function cross(p, x, y, sp, colr, hit, kill) {
    const g = 4 + sp;
    const put = (q, c1) => {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        for (let i = 0; i < 6; i++) {
          const w = i < 2 ? 1 : 2;
          const a = g + i;
          if (dx) {
            p(x + (dx > 0 ? a : -a - 1) - q, y - w / 2 - q, 1 + q * 2, w + q * 2, c1);
          } else {
            p(x - w / 2 - q, y + (dy > 0 ? a : -a - 1) - q, w + q * 2, 1 + q * 2, c1);
          }
        }
      }
      p(x - 1 - q, y - 1 - q, 2 + q * 2, 2 + q * 2, c1);
    };
    put(1, '#0b0711');
    if (hit > 0) {
      for (const [i, j] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        for (let k = 0; k < 4; k++) p(x + i * (4 + k) - 1.5, y + j * (4 + k) - 1.5, 3, 3, '#0b0711');
      }
    }
    put(0, colr);
    if (hit > 0) {
      for (const [i, j] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        for (let k = 0; k < 4; k++) {
          p(x + i * (4 + k) - 0.5, y + j * (4 + k) - 0.5, 1, 1, kill ? '#ff4a3a' : '#ffffff');
        }
      }
    }
  }
  // the mouse one is its own little element: it moves with the hand, not with the frame
  const XH = { c: G.canvas(38, 38), x: 0, y: 0, sig: '', on: null };
  XH.p = G.pen(XH.c.getContext('2d'));
  XH.c.id = 'cross';
  XH.c.setAttribute('aria-hidden', 'true');
  document.getElementById('stage').append(XH.c);
  const crossUnit = () => (CROSS[G.settings.cross] || 3) * clamp(G.view.scale / 4, 0.75, 1.4);
  const crossMove = () => {
    XH.c.style.transform = `translate(${inp.mouse.cx}px,${inp.mouse.cy}px) translate(-50%,-50%)`;
  };
  addEventListener('mousemove', crossMove);
  /** kick and hit marks are read off the player, so every weapon gets them */
  const aimS = {};
  function aimFx(p, dt) {
    const a = aimS[p.id] || (aimS[p.id] = { sp: 0, hit: 0, cd: 0, d: p.dealt, k: p.kills });
    if (p.cd.fire > a.cd + 0.01) a.sp = Math.min(4, a.sp + 2.4);
    a.cd = p.cd.fire;
    a.sp *= Math.exp(-9 * dt);
    if (p.dealt > a.d) {
      a.hit = 0.13;
      a.kill = p.kills > a.k;
    }
    a.d = p.dealt;
    a.k = p.kills;
    a.hit -= dt;
    return a;
  }
  function crossHud(p, dt) {
    const on = !!(p && inp.hintOf(p) === 'kbm' && !cur && !p.downed && !G.paused && G.state === 'play' && !E);
    if (XH.on !== on) {
      XH.on = on;
      XH.c.style.display = on ? 'block' : 'none';
      document.getElementById('game').style.cursor = on ? 'none' : 'default';
      if (on) crossMove();
    }
    if (!on) return;
    const a = aimS[p.id] || {};
    const sp = calm() ? 0 : Math.round(a.sp || 0);
    const u = crossUnit();
    const sg = [sp, a.hit > 0, a.kill, G.settings.crossCol, u].join();
    if (sg === XH.sig) return;
    XH.sig = sg;
    const x = XH.c.getContext('2d');
    x.clearRect(0, 0, 38, 38);
    cross(XH.p, 19, 19, sp, G.settings.crossCol, a.hit > 0 ? 1 : 0, a.kill);
    XH.c.style.width = XH.c.style.height = 38 * u + 'px';
  }
  /** pad, arrow keys and touch: the same mark hangs in front of the hero, with pips leading to it */
  function reticle(c, p) {
    const sch = inp.hintOf(p);
    if (sch === 'kbm' || sch === 'none' || p.downed || !p.input) return;
    const x = p.x - G.cam.ox;
    const y = p.y - 4 - G.cam.oy;
    const a = aimS[p.id] || {};
    const q = G.players.length > 1 ? col(p.slot) : G.settings.crossCol;
    const D = 52;
    const ca = Math.cos(p.aim);
    const sa = Math.sin(p.aim);
    const P = G.pen(c);
    if (p.tgt) return;
    for (const d of [18, 26, 34]) {
      c.globalAlpha = 0.9;
      P(x + ca * d - 2, y + sa * d - 2, 4, 4, '#0b0711');
      P(x + ca * d - 1, y + sa * d - 1, 2, 2, q);
    }
    c.globalAlpha = 1;
    cross(
      P,
      Math.round(x + ca * D),
      Math.round(y + sa * D),
      Math.round((a.sp || 0) * 0.6) - 1,
      q,
      a.hit > 0 ? 1 : 0,
      a.kill,
    );
  }
  /** a row of key caps and words. L: ['k:Q', 'place', 'k:RMB', 'cancel'] */
  function capRow(c, L, x, y, own = C.ember) {
    const w = L.reduce((n, s) => n + (s.startsWith('k:') ? G.textW(s.slice(2)) + 7 : G.textW(s) + 6), -4);
    let X = Math.round(clamp(x - w / 2, 4, Math.max(4, G.view.w - w - 4)));
    plate(c, X - 5, y - 4, w + 10, 15, 0.93, own);
    for (const s of L) {
      if (s.startsWith('k:')) {
        const t = s.slice(2);
        const W = G.textW(t);
        c.fillStyle = own;
        c.fillRect(X - 1, y - 2, W + 4, 11);
        G.text(c, t, X + 1, y, C.ink, 'l', 1, true);
        X += W + 7;
      } else {
        G.text(c, s, X, y, C.parch);
        X += G.textW(s) + 6;
      }
    }
  }
  /** how to finish or call off the ability being placed, with this player's real keys */
  function placeHint(c, p, x, y) {
    const T = p.tgt;
    if (!T) return;
    const s = inp.hintOf(p);
    const mode = G.settings.cast;
    const lb = a => 'k:' + inp.label(a, s);
    const own = G.locals().length > 1 ? col(p.slot) : C.ember;
    let L;
    if (s === 'touch') {
      const d = inp.touch.drag;
      L =
        d && d.on
          ? [inp.dragOff() ? 'Let go to place' : 'Let go to cancel']
          : d
            ? ['Drag to aim']
            : inp.touch.aim
              ? ['Lift to place']
              : ['Tap again to place'];
    } else {
      L =
        mode === 'release' ? ['Let go', 'k:' + inp.label(T.slot, s), 'place'] : [lb('fire'), 'or', lb(T.slot), 'place'];
    }
    if (s !== 'touch') {
      L.push(
        s === 'kbm' && !inp.binds.kbm.fire.includes('Mouse2') ? 'k:RMB' : s === 'pad' ? 'k:B' : lb('dash'),
        'cancel',
      );
    }
    if (T.ok === false && T.S && T.S.need) {
      L = ['No foe in reach'].concat(s === 'touch' ? [] : L.slice(-2));
    }
    capRow(c, L, x, y, own);
  }
  // ---------- watching ----------
  ui.spectate = d => {
    const S = G.net && G.net.spectate;
    if (!S) return;
    G.sfx('uiMove');
    if (d < 0) {
      S.prev();
    } else {
      S.next();
    }
  };
  function watchBar(c, p, touch) {
    const V = G.view;
    const t = 'Watching ' + p.name;
    const sm = 'You join on the next run';
    const w = Math.max(G.textW(t), G.textW(sm)) + 16;
    const many = G.players.filter(q => !q.dead).length > 1;
    const y = V.h - 68;
    const x = Math.round(V.w / 2 - w / 2);
    plate(c, x, y, w, 27, 0.92, col(p.slot));
    G.text(c, t, V.w / 2, y + 5, col(p.slot), 'c');
    G.text(c, sm, V.w / 2, y + 15, C.dim, 'c');
    H.watch = many
      ? [
          [x - 25, y, 23, 27, -1],
          [x + w + 2, y, 23, 27, 1],
        ]
      : [];
    for (const [X, Y, W, Hh, d] of H.watch) {
      plate(c, X, Y, W, Hh, 0.92, C.ember);
      G.text(c, d < 0 ? '◀' : '▶', X + W / 2 + 1, Y + 6, C.glow, 'c');
      const k = inp.label(d < 0 ? 'lf' : 'rt', inp.scheme);
      if (k && !touch) G.text(c, k.replace('D-pad ', ''), X + W / 2 + 1, Y + 16, C.dim, 'c');
    }
  }
  // ---------- pointers: where the boss went, and the last few foes of a fight ----------
  const ARW = {};
  function arrowSpr(d, r, colr) {
    // d: one of 16 directions; a crisp pixel triangle with a dark rim
    const k = d + '|' + r + '|' + colr;
    if (ARW[k]) return ARW[k];
    const n = r * 2 + 5;
    const o = n / 2;
    const a = (d / 16) * 6.2832;
    const P = [
      [o + Math.cos(a) * r, o + Math.sin(a) * r],
      [o + Math.cos(a + 2.45) * r * 0.85, o + Math.sin(a + 2.45) * r * 0.85],
      [o + Math.cos(a - 2.45) * r * 0.85, o + Math.sin(a - 2.45) * r * 0.85],
    ];
    const side = (x, y, [ax, ay], [bx, by]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const inT = (x, y) => {
      const s1 = side(x, y, P[0], P[1]);
      const s2 = side(x, y, P[1], P[2]);
      const s3 = side(x, y, P[2], P[0]);
      return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
    };
    const m = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) m[y * n + x] = inT(x + 0.5, y + 0.5);
    }
    const cv = G.canvas(n, n);
    const q = cv.getContext('2d');
    const lit = (x, y) =>
      side(x + 0.5, y + 0.5, P[0], P[1]) * side(o, o, P[0], P[1]) > 0 &&
      Math.hypot(x + 0.5 - P[0][0], y + 0.5 - P[0][1]) < r * 1.1;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        if (m[i]) {
          q.fillStyle = colr;
          q.fillRect(x, y, 1, 1);
        } else if ((x && m[i - 1]) || (x < n - 1 && m[i + 1]) || (y && m[i - n]) || (y < n - 1 && m[i + n])) {
          q.fillStyle = C.ink;
          q.fillRect(x, y, 1, 1);
        }
      }
    }
    q.fillStyle = 'rgba(255,255,255,.45)';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (m[y * n + x] && !lit(x, y) && Math.hypot(x + 0.5 - P[0][0], y + 0.5 - P[0][1]) < r * 0.7) {
          q.fillRect(x, y, 1, 1);
        }
      }
    }
    return (ARW[k] = cv);
  }
  /** a screen-edge arrow for each off-screen target: a boss in your room always, foes only when four or fewer are left in your fight */
  function pointers(c, me, V, S) {
    const f = G.floor;
    if (!f || !me || G.state !== 'play') return;
    const here = G.roomAt(me.x, me.y);
    const ins = { l: 10 + S.l, r: V.w - 10 - S.r, t: 34 + S.t, b: V.h - 40 };
    const cx = V.w / 2;
    const cy = V.h / 2;
    const L = [];
    for (const e of G.enemyList) {
      const d = G.enemies[e.type];
      if (!d || e.dead || e.hp <= 0 || d.noCount || e.flags & 32 || e.spawnT > 0) continue;
      const er = G.roomAt(e.x, e.y);
      if (d.boss) {
        if (e.maxHp > 1 && (!here || !er || er === here)) L.push([e, 2]);
        continue;
      }
      if (here && here.state === 'active' && er === here) L.push([e, e.flags & 1 ? 1 : 0]);
    }
    const foes = L.filter(q => q[1] < 2).length;
    for (const [e, kind] of L) {
      if (kind < 2 && foes > 4) continue;
      const x = e.x - G.cam.ox;
      const y = e.y - 6 - G.cam.oy;
      if (x > -4 && y > -4 && x < V.w + 4 && y < V.h + 4) continue;
      const dx = x - cx;
      const dy = y - cy;
      const t = Math.min(
        dx > 0 ? (ins.r - cx) / dx : dx < 0 ? (ins.l - cx) / dx : 1e9,
        dy > 0 ? (ins.b - cy) / dy : dy < 0 ? (ins.t - cy) / dy : 1e9,
      );
      const ax = Math.round(cx + dx * t);
      const ay = Math.round(cy + dy * t);
      const dir = ((Math.round((Math.atan2(dy, dx) / 6.2832) * 16) % 16) + 16) % 16;
      const big = kind === 2;
      const hot = big && Math.sin(H.ph * 8) > 0.3;
      const colr = big ? (hot ? '#ffd0c0' : C.red) : kind ? '#ffd84a' : C.ember;
      const im = arrowSpr(dir, big ? 7 : 5, colr);
      const nudge = calm() ? 0 : Math.round((Math.sin(H.ph * 6) + 1) * (big ? 1.5 : 1));
      c.globalAlpha = big ? 1 : 0.9;
      c.drawImage(
        im,
        Math.round(ax - im.width / 2 - Math.cos((dir / 16) * 6.2832) * nudge),
        Math.round(ay - im.height / 2 - Math.sin((dir / 16) * 6.2832) * nudge),
      );
      c.globalAlpha = 1;
    }
  }
  ui.drawHud = (c, dt) => {
    const V = G.view;
    const run = G.run;
    const f = G.floor;
    if (!run || !f) return crossHud(null);
    if (E) return crossHud(null);
    H.ph += dt;
    H.watch = null;
    liveSheet(dt);
    H.card = null;
    juiceUnder(c, dt);
    const watching = spect();
    const Ls = G.locals();
    const me = watching
      ? G.players.find(p => p.id === (G.net.spectate || {}).target) || G.alive()[0] || G.players[0]
      : Ls[0] || G.players[0];
    if (!me) return;
    for (const p of Ls) aimFx(p, dt);
    crossHud(
      Ls.find(p => inp.hintOf(p) === 'kbm'),
      dt,
    );
    const multi = Ls.length > 1;
    const tp = inp.usesTouch();
    const touch = !!tp;
    const lay = inp.touch.lay || inp.layout();
    const S = lay.safe;
    const port = V.w < 330;
    const sch = inp.hintOf(me);
    // world-space helpers
    for (const p of Ls) reticle(c, p);
    for (const p of G.players) {
      if (p.dead || (p.local && !p.downed)) continue;
      const x = p.x - G.cam.ox;
      const y = p.y - G.cam.oy;
      if (x > 0 && y > 0 && x < V.w && y < V.h) {
        if (!p.local) G.text(c, p.name, x, y - 28, col(p.slot), 'c');
        continue;
      }
      const m = 12;
      const bx = clamp(x, m, V.w - m);
      const by = clamp(y, m + 26, V.h - m);
      const a = Math.atan2(y - V.h / 2, x - V.w / 2);
      c.save();
      c.translate(Math.round(bx), Math.round(by));
      c.fillStyle = C.ink;
      c.fillRect(-5, -5, 10, 10);
      c.fillStyle = p.downed && H.ph % 0.5 < 0.25 ? '#fff' : col(p.slot);
      c.fillRect(-4, -4, 8, 8);
      c.restore();
      G.text(
        c,
        Math.abs(Math.cos(a)) > 0.7 ? (Math.cos(a) > 0 ? '→' : '←') : Math.sin(a) > 0 ? '↓' : '↑',
        bx + 1,
        by - 3,
        C.ink,
        'c',
        1,
        true,
      );
    }
    pointers(c, me, V, S);
    if (H.hurt > 0) H.hurt -= dt;
    const low = Ls.some(p => !p.downed && p.hp > 0 && p.hp <= Math.max(2, p.maxHp * 0.22));
    if (low && G.state === 'play') {
      J.hb += dt;
      if (J.hb > 0.95) {
        J.hb = 0;
        G.sfx('beat');
      }
    } else {
      J.hb = 0.7;
    }
    const bt = J.hb < 0.1 ? 1 : J.hb < 0.2 ? 0.55 : J.hb < 0.3 ? 0.85 : Math.max(0, 0.7 - (J.hb - 0.3) * 1.4);
    if (H.hurt > 0 || low) {
      vignette(c, Math.max(H.hurt * 1.1, low ? (calm() ? 0.24 : 0.12 + 0.22 * bt) : 0));
    }
    // left column
    const x0 = Math.round(4 + S.l);
    const y0 = Math.round(4 + S.t);
    let y = y0;
    if (!multi) y += hearts(c, me, x0, y, 8) + 1;
    let gx = x0;
    if (!multi) {
      spr(c, 'u_coin', H.goldT > 0 ? H.ph * 14 : 0, x0, y);
      if (H.gold !== me.gold) {
        H.gold += Math.sign(me.gold - H.gold) * Math.max(1, Math.ceil(Math.abs(me.gold - H.gold) * 0.15));
        H.goldT = 0.4;
        J.tick -= dt;
        if (J.tick <= 0) {
          J.tick = 0.06;
          G.sfx('tick', null, null, 1.5);
        }
      } else {
        H.goldT -= dt;
      }
      G.text(c, H.gold, x0 + 9, y - (H.goldT > 0.3 && !calm() ? 2 : 0), H.goldT > 0.3 ? '#fff' : C.glow);
      gx = x0 + 15 + G.textW(H.gold);
    }
    spr(c, 'u_key', 0, gx, y);
    G.text(c, run.keys, gx + 11, y, C.parch);
    y += 11;
    if (!multi && me.relics.length) {
      const per = port ? 6 : 8;
      const rows = port ? 1 : 2;
      const mx = per * rows;
      const all = G.shown(me);
      const rl = all.slice(-mx);
      rl.forEach((id, i) => {
        const X = x0 + 7 + (i % per) * 15;
        const Y = y + 7 + ((i / per) | 0) * 15;
        const n = G.lvOf(me, id);
        cIcon(c, iconOf((G.relics[id] || {}).icon), X, Y, '?', { alpha: 0.92 });
        for (let k = 0; n > 1 && k < n; k++) {
          c.fillStyle = C.ink;
          c.fillRect(X - n * 2 + k * 4, Y + 4, 5, 4);
          c.fillStyle = '#ffd860';
          c.fillRect(X - n * 2 + 1 + k * 4, Y + 5, 3, 2);
        }
      });
      if (all.length > mx) G.text(c, '+' + (all.length - mx), x0 + per * 15 + 2, y + 4, C.dim);
      y += Math.ceil(rl.length / per) * 15 + 2;
    }
    if (!multi) {
      let by = y;
      const bs = Object.keys(me.buffs)
        .filter(b => G.buffs[b] && G.buffs[b].name)
        .sort((a, b) => !!G.buffs[b].debuff - !!G.buffs[a].debuff)
        .slice(0, 3);
      const mx = H.bmax || (H.bmax = {});
      for (const k in mx) {
        if (!(k in me.buffs)) delete mx[k];
      }
      for (const b of bs) {
        const q = G.buffs[b];
        const left = me.buffs[b];
        const col2 = q.debuff ? C.red : q.color || C.green;
        if (!(left <= mx[b])) mx[b] = left;
        const sec = Math.ceil(left) + 's';
        const w = G.textW(q.name) + G.textW(sec) + 15;
        const k = clamp(left / (mx[b] || 1), 0, 1);
        const fade = left < 1.5 && !calm() && Math.floor(left * 6) % 2;
        plate(c, x0, by, w, 14, 0.85, q.debuff ? '#8a1f38' : C.s4);
        c.fillStyle = col2;
        c.fillRect(x0 + 2, by + 2, 2, 10);
        G.text(c, q.name, x0 + 7, by + 2, fade ? C.dim : col2);
        G.text(c, sec, x0 + w - 4, by + 2, C.dim, 'r');
        c.fillStyle = C.s3;
        c.fillRect(x0 + 6, by + 11, w - 10, 1);
        c.fillStyle = col2;
        c.fillRect(x0 + 6, by + 11, Math.round((w - 10) * k), 1);
        by += 16;
      }
      y = by;
    }
    if (!multi && G.players.length > 1) {
      for (const p of G.players) {
        if (!p.local && p !== me) {
          const w = Math.max(62, G.textW(String(p.name)) + 9);
          c.fillStyle = C.ink;
          c.fillRect(x0, y, w, 14);
          c.fillStyle = col(p.slot);
          c.fillRect(x0, y, 2, 14);
          G.text(c, String(p.name), x0 + 5, y + 1, p.downed ? C.red : C.parch);
          c.fillStyle = C.s2;
          c.fillRect(x0 + 4, y + 10, w - 6, 3);
          c.fillStyle = p.downed ? '#8a1f38' : '#e8404a';
          c.fillRect(x0 + 4, y + 10, Math.round((w - 6) * clamp(p.hp / p.maxHp, 0, 1)), 3);
          if (p.shield > 0) {
            c.fillStyle = C.blue;
            c.fillRect(x0 + 4, y + 9, Math.min(w - 6, p.shield * 6), 1);
          }
          if (p.ult >= 100) {
            c.fillStyle = C.glow;
            c.fillRect(x0 + w - 4, y + 3, 2, 4);
          }
          y += 16;
        }
      }
    }
    if (!multi) {
      const cb = J.combo;
      const hx = clamp(Math.round(me.x - G.cam.ox) + 20, 4, V.w - 30);
      const hy = clamp(Math.round(me.y - G.cam.oy) - 12, 40, V.h - 60);
      if (cb.br > 0) {
        cb.br -= dt;
        G.text(c, 'x' + cb.was, hx + off(), hy + Math.round((0.35 - cb.br) * 34), '#8a8296');
      } else if (cb.n > 1 && cb.t < 6) {
        const a = cb.t;
        const s2 = !calm() && a < 0.05 ? 3 : a < 0.5 ? 2 : 1;
        if (a < 5 || Math.floor(a * 8) % 2) {
          c.globalAlpha = a < 0.5 ? 1 : 0.8;
          G.text(c, 'x' + cb.n, hx, hy - (s2 - 1) * 4, a < 0.1 ? '#fff' : '#9ff4ff', 'l', s2);
          c.globalAlpha = 1;
        }
      }
    }
    // right: minimap (+ touch pause button)
    let mR = V.w - 4 - S.r;
    let mw = port ? 58 : 70;
    let mh = port ? 46 : 52;
    const wt9 = watching && inp.touchOn;
    if (touch || wt9) mR = lay.btns.pause.x - lay.btns.pause.r * 0.72 - 4;
    if (G.settings.minimap !== false) {
      minimap(c, Math.round(mR - mw), y0, mw, mh);
    } else {
      H.mbox = null;
      mh = 20;
    }
    G.text(
      c,
      (run.loop ? 'L' + (run.loop + 1) + ' ' : '') + 'Floor ' + run.floorN,
      Math.round(mR),
      y0 + mh + 2,
      C.dim,
      'r',
    );
    if (G.dev.on()) G.text(c, 'DEV dmg x' + G.dev.mult(), Math.round(mR), y0 + mh + 12, C.glow, 'r');
    if (H.mbox && !touch && !wt9 && inp.label('map', sch === 'kb2' ? 'kbm' : sch)) {
      G.text(c, inp.label('map', sch === 'kb2' ? 'kbm' : sch), Math.round(mR - mw) + 1, y0 + mh + 2, C.glow);
    }
    // boss bars
    let ty = port ? y0 + mh + 16 : y0 + 2;
    const hereR = G.roomAt(me.x, me.y);
    const bosses = G.enemyList
      .filter(e => {
        const d = G.enemies[e.type];
        return (
          !e.dead &&
          e.maxHp > 1 &&
          (d.boss ||
            (e.flags & 1 && hereR && hereR.state === 'active' && G.roomAt(e.x, e.y) === hereR && !(e.flags & 32)))
        );
      })
      .sort((a, b) => !!G.enemies[b.type].boss - !!G.enemies[a.type].boss)
      .slice(0, 2);
    for (const e of bosses) {
      const d = G.enemies[e.type];
      const L = (H.bossLag[e.id] = H.bossLag[e.id] == null ? 0 : H.bossLag[e.id]);
      const k = clamp(e.hp / e.maxHp, 0, 1);
      if (L < k - 0.001 && Math.floor(L * 14) !== Math.floor(Math.min(k, L + dt * 0.95) * 14)) {
        G.sfx('tick', null, null, 0.7 + L * 0.9);
      }
      const ck = J.crack[e.id] || (J.crack[e.id] = { k, t: 9, n: [] });
      for (const q of [0.66, 0.33]) {
        if (ck.k > q && k <= q) {
          ck.t = 0;
          ck.n.push(q);
          kick(4);
          G.sfx('crack');
        }
      }
      ck.k = k;
      ck.t += dt;
      H.bossLag[e.id] = L < k ? Math.min(k, L + dt * 0.95) : L + (k - L) * Math.min(1, dt * 2.5);
      const jx = ck.t < 0.3 ? off() : 0;
      const lx = port ? 10 : x0 + 128;
      const rx = port ? V.w - 10 : mR - mw - 14;
      const w = Math.min(230, rx - lx);
      const bx = Math.round((lx + rx) / 2 - w / 2) + jx;
      if (w < 60) continue;
      if (port) ty = Math.max(ty, y + 2);
      G.text(c, d.boss ? d.name : 'Elite ' + d.name, bx + w / 2, ty, d.boss ? C.parch : '#ffd84a', 'c');
      let yy = ty + 10;
      if (d.title && bosses.length < 2 && port) {
        G.text(c, d.title, bx + w / 2, yy, C.dim, 'c');
        yy += 10;
      }
      c.fillStyle = C.ink;
      c.fillRect(bx, yy, w, 8);
      c.fillStyle = C.s4;
      c.fillRect(bx + 1, yy + 1, w - 2, 6);
      c.fillStyle = C.s0;
      c.fillRect(bx + 2, yy + 2, w - 4, 4);
      c.fillStyle = '#efe0c8';
      c.fillRect(bx + 2, yy + 2, Math.round((w - 4) * H.bossLag[e.id]), 4);
      const kk = Math.min(k, H.bossLag[e.id]);
      const im = e.flags & 16;
      c.fillStyle = im ? '#6a78a8' : '#c42a3a';
      c.fillRect(bx + 2, yy + 2, Math.round((w - 4) * kk), 4);
      c.fillStyle = im ? '#a8b8e0' : '#ff7a5a';
      c.fillRect(bx + 2, yy + 2, Math.round((w - 4) * kk), 1);
      c.fillStyle = C.ink;
      for (const q of [0.25, 0.5, 0.75]) c.fillRect(Math.round(bx + 2 + (w - 4) * q), yy + 2, 1, 4);
      for (const q of ck.n) {
        const X = Math.round(bx + 2 + (w - 4) * q);
        c.fillStyle = C.ink;
        for (const [a, b] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 2],
          [0, 3],
          [1, 4],
          [2, 5],
          [2, 1],
          [3, 0],
          [-2, 3],
          [-3, 4],
        ]) {
          c.fillRect(X + a, yy + 1 + b, 1, 1);
        }
      }
      if (ck.t < 0.22) {
        c.globalAlpha = 1 - ck.t / 0.22;
        c.fillStyle = '#fff';
        c.fillRect(bx - 1, yy - 1, w + 2, 10);
        c.globalAlpha = 1;
        if (ck.t < 0.03) {
          const X = bx + w * ck.n[ck.n.length - 1];
          shards(X, yy + 4, 14, ['#efe0c8', '#ff7a5a', '#5a5390'], 90);
        }
      }
      if (J.stag && J.stag.type === e.type) {
        c.strokeStyle = Math.floor(J.stag.t * 10) % 2 ? '#fff4d0' : C.ember;
        c.strokeRect(bx - 0.5, yy - 0.5, w + 1, 9);
      }
      if (!H.bar || e === bosses[0]) H.bar = [bx, yy, w];
      ty = yy + 11;
    }
    if (!bosses.length && !port) ty = y0 + 2;
    if (port) ty = Math.max(ty, y + 2);
    // bottom: abilities
    if (multi) {
      const n = Ls.length;
      const two = V.w / n < 92;
      const cols = two ? 2 : n;
      const pw = Math.floor(Math.min(124, (V.w - 6) / cols - 3));
      const ph = 36;
      const tot = cols * (pw + 3) - 3;
      const bx = Math.round((V.w - tot) / 2);
      Ls.forEach((p, i) => {
        const row = two ? (i / 2) | 0 : 0;
        const rows = two ? Math.ceil(n / 2) : 1;
        const X = bx + (i % cols) * (pw + 3);
        const Y = V.h - 3 - (rows - row) * (ph + 2);
        const sc = inp.hintOf(p);
        plate(c, X, Y, pw, ph, p.downed ? 0.95 : 0.72, col(p.slot));
        G.text(c, p.name, X + 4, Y + 4, p.downed ? C.red : col(p.slot));
        if (p.downed) G.text(c, 'DOWN', X + pw - 4, Y + 4, C.red, 'r');
        spr(c, 'u_coin', 0, X + 4, Y + 27);
        G.text(c, p.gold, X + 13, Y + 27, C.glow);
        hearts(c, p, X + 3, Y + 13, Math.max(5, ((pw - 56) / 8) | 0));
        ['a1', 'a2', 'ult'].forEach((k, j) => ability(c, p, k, X + pw - 46 + j * 18, Y + 13, 8, true, null));
        const ls = ['a1', 'a2', 'ult'];
        ls.forEach((k, j) => G.text(c, inp.label(k, sc), X + pw - 46 + j * 18, Y + 24, C.dim, 'c'));
        placeHint(c, p, X + pw / 2, Y - 14);
      });
    } else if (!touch) {
      const by = V.h - 24;
      const sch = watching ? null : inp.hintOf(me);
      const bx = Math.round(V.w / 2 - 33);
      ability(c, me, 'dash', bx, by + 2, 9, true, sch);
      ability(c, me, 'a1', bx + 23, by, 11, true, sch);
      ability(c, me, 'a2', bx + 48, by, 11, true, sch);
      ability(c, me, 'ult', bx + 74, by, 12, true, sch);
      if (!watching) placeHint(c, me, V.w / 2, V.h - 58);
    }
    if (watching) {
      watchBar(c, me, wt9);
      if (wt9) pauseDisc(c, lay);
    }
    if (touch && tp && !ui.blocking()) {
      inp.useVisible =
        !tp.downed && !!(tp.near || G.players.some(q => q !== tp && q.downed && G.dist(tp.x, tp.y, q.x, q.y) < 24));
      touchPad(c, tp);
      if (!multi) {
        placeHint(c, tp, V.w / 2, Math.round(port ? lay.btns.a2.y - lay.btns.a2.r - 46 : V.h - 22));
      }
    }
    if (!ui.blocking()) {
      for (const p of Ls) prompt(c, p, inp.hintOf(p), touch && p === tp);
    }
    if (me.downed && !multi && G.players.length > 1) {
      G.text(c, 'Crawl to a friend', V.w / 2, V.h * 0.36, C.red, 'c');
    }
    // toasts
    let q = ty + 2;
    if (H.title && H.title.t < 3) q = Math.max(q, V.h * 0.3 + 48);
    for (const t of H.toasts.slice()) {
      t.t += dt;
      if (t.t > t.life) {
        H.toasts.splice(H.toasts.indexOf(t), 1);
        continue;
      }
      const W = Math.min(V.w - 24, 196);
      const ic = iconOf(t.icon) ? 18 : 0;
      const l1 = G.textWrap(t.txt, W - 10 - ic);
      const l2 = t.desc ? G.textWrap(t.desc, W - 10 - ic) : [];
      const w = Math.max(...l1.concat(l2).map(s => G.textW(s))) + 10 + ic;
      const h = Math.max(ic ? 20 : 0, (l1.length + l2.length) * 10 + 5);
      const k = Math.min(1, t.t * 12, (t.life - t.t) * 7);
      const x = Math.round(V.w / 2 - w / 2);
      const fx = calm() ? 1 : t.flip ? [0.06, 0.4, 0.8, 1.14, 0.95][Math.floor(t.t / 0.045)] || 1 : 1;
      const y9 = calm() || t.flip ? 0 : Math.round((1 - back(seg01(t.t, 0, 0.18))) * -16);
      if (t.flip && !t.fl && t.t > 0.13) {
        t.fl = 1;
        shards(V.w / 2, q + h / 2, t.col === RAR.common ? 10 : 24, [t.col, '#fff', '#ffc861'], 110, {
          w: w * 0.7,
          g: 40,
          life: 0.7,
        });
      }
      c.save();
      if (fx !== 1) {
        c.translate(V.w / 2, 0);
        c.scale(fx, 1);
        c.translate(-V.w / 2, 0);
      }
      if (y9) c.translate(0, y9);
      c.globalAlpha = Math.max(0, k);
      plate(c, x, Math.round(q), w, h, 0.88 * k, t.col || C.s4);
      c.globalAlpha = Math.max(0, k);
      if (ic) cIcon(c, t.icon, x + 11, q + h / 2, '', { alpha: k });
      c.globalAlpha = Math.max(0, k);
      let yy = Math.round(q) + 4;
      for (const s of l1) {
        G.text(c, s, x + 5 + ic, yy, t.col || C.parch);
        yy += 10;
      }
      for (const s of l2) {
        G.text(c, s, x + 5 + ic, yy, C.parch);
        yy += 10;
      }
      if (t.flip && t.t > 0.13 && t.t < 0.3) {
        c.globalAlpha = 1 - (t.t - 0.13) / 0.17;
        c.fillStyle = '#fff';
        c.fillRect(x, Math.round(q), w, h);
      }
      c.restore();
      c.globalAlpha = 1;
      q += (h + 3) * k;
    }
    // floor title card: the name drops in letter by letter over a slower, larger ghost of itself
    const T = H.title;
    if (T) {
      T.t += dt;
      const D = 3.4;
      const t = T.t;
      if (t > D) {
        H.title = null;
      } else {
        const NM = T.name.toUpperCase();
        const s = woodFit(NM, V.w - 10, 2);
        T.ls = T.ls || G.textWrap(T.sub, V.w - 14);
        T.st = T.st || { n: 0 };
        const h = 17 * s + 32 + T.ls.length * 10;
        const Y = Math.round(V.h * 0.3 - h / 2);
        const i1 = calm() ? 1 : back(seg01(t, 0.18, 0.2));
        const o1 = seg01(t, D - 0.22, 0.22);
        const hh = Math.max(0, Math.round(h * i1 * (1 - o1)));
        if (hh > 2) {
          const y1 = Math.round(Y + h / 2 - hh / 2);
          c.globalAlpha = 0.8;
          c.fillStyle = C.ink;
          c.fillRect(0, y1, V.w, hh);
          c.globalAlpha = 1;
          c.save();
          c.beginPath();
          c.rect(0, y1, V.w, hh);
          c.clip();
          if (!calm()) {
            c.globalAlpha = 0.1;
            G.wood.draw(c, NM, V.w / 2 + Math.round((t - 1.6) * -9), Y + h / 2 - 10 * (s + 1), C.ember, 'c', s + 1, {
              plain: true,
            });
            c.globalAlpha = 1;
          }
          const k1 = outc(seg01(t, 0.32, 0.2));
          G.text(
            c,
            'Floor ' + T.n + ' · ' + (FLOORS[T.n] || ''),
            V.w / 2 - Math.round((1 - k1) * V.w * 0.6),
            Y + 8,
            C.dim,
            'c',
          );
          slamW(c, NM, V.w / 2, Y + 20, s, t - 0.34, Math.min(0.04, 0.5 / T.name.length), C.glow, T.st, {
            slope: -0.02,
            hit: (x, y, i) => {
              if (i % 3 === 0) G.sfx('tick', null, null, 0.5);
              shards(x, y, 1, ['#ff9a3c', '#ffc861'], 30);
            },
          });
          const k2 = outc(seg01(t, 0.85, 0.22));
          T.ls.forEach((q, i) =>
            G.text(c, q, V.w / 2 + Math.round((1 - k2) * V.w * 0.7), Y + 26 + 17 * s + i * 10, C.parch, 'c'),
          );
          c.restore();
          c.fillStyle = C.ember;
          c.fillRect(0, y1, V.w, 1);
          c.fillRect(0, y1 + hh - 1, V.w, 1);
          c.fillStyle = C.coal;
          const lw = Math.round(V.w * 0.4 * outc(seg01(t, 0.3, 0.5)));
          c.fillRect(Math.round(V.w / 2 - lw), y1 + 2, lw * 2, 1);
          c.fillRect(Math.round(V.w / 2 - lw), y1 + hh - 3, lw * 2, 1);
        }
      }
    }
    juiceOver(c, dt);
  };
  ui.toggleMap = () => {
    if (cur === 'map') return resume();
    if (G.state !== 'play' || cur || E || !G.floor) return;
    G.sfx('page');
    mapTab = 'map';
    mapSel = null;
    if (inp.scheme === 'pad') dom.classList.add('nav');
    ui.show('map');
    setPause(true);
  };
  ui.canvasTap = (x, y) => {
    if (ui.walking()) {
      T.tap(x, y);
      return true;
    }
    if (G.state !== 'play') return false;
    const inB = b => b && x >= b[0] - 2 && y >= b[1] - 2 && x <= b[0] + b[2] + 2 && y <= b[1] + b[3] + 2;
    for (const w of H.watch || []) {
      if (inB(w)) {
        ui.spectate(w[4]);
        return true;
      }
    }
    if (spect() && inp.touchOn) {
      const b = (inp.touch.lay || inp.layout()).btns.pause;
      if (Math.hypot(x - b.x, y - b.y) < b.r * 1.2) {
        ui.pause();
        return true;
      }
    }
    if (inB(H.mbox)) {
      ui.toggleMap();
      return true;
    }
    if (inp.touchSeen && inp.touchOn !== false && inp.scheme === 'touch' && inB(H.card)) {
      inp.press('use');
      return true;
    }
    return false;
  };
  // ================= menu scene: the shaft, the bridge, the six, and the dead ember =================
  const scene = { key: '', bg: null, em: [], logo: null, sparks: [], motes: [], t: 0 };
  const rgb = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const COOL = ['#07060b', '#0c0917', '#141026', '#1d1838', '#2a2450', '#3b356a', '#565089', '#7d78b0'].map(rgb);
  const WARM = ['#07060b', '#170a14', '#2d101b', '#50191f', '#7f2c20', '#b8481f', '#ee7d2a', '#ffc861'].map(rgb);
  const vn = (x, y, s) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const f = (a, b) => ((((a * 374761393 + b * 668265263 + s * 1442695) ^ (a * b * 1274126177)) >>> 0) % 1000) / 1000;
    const u = x - xi;
    const v = y - yi;
    const q = t => t * t * (3 - 2 * t);
    return G.lerp(G.lerp(f(xi, yi), f(xi + 1, yi), q(u)), G.lerp(f(xi, yi + 1), f(xi + 1, yi + 1), q(u)), q(v));
  };
  const SIL = {
    // six silhouettes, back-lit
    warden: [
      '......###.......',
      '.....#####......',
      '.....#####......',
      '......###.......',
      '....#######.....',
      '.##.########....',
      '####.#######....',
      '####.######.#...',
      '####.######.#...',
      '####.######.....',
      '####.######.....',
      '.##..######.....',
      '.....######.....',
      '.....##.###.....',
      '.....##..##.....',
      '.....##..##.....',
      '.....##..###....',
    ],
    cinderwitch: [
      '.......##.......',
      '......###....o..',
      '......####..ooo.',
      '.....#####...#..',
      '...#########.#..',
      '.....####....#..',
      '.....####....#..',
      '......##.....#..',
      '....#######..#..',
      '....########.#..',
      '....######.###..',
      '....######...#..',
      '...#######...#..',
      '...########..#..',
      '...########..#..',
      '..##########.#..',
      '..##########.#..',
    ],
    falconer: [
      '..............#.',
      '......###....###',
      '.....#####..####',
      '.....#####..###.',
      '......###....#..',
      '....#######.##..',
      '...###########..',
      '...#########....',
      '...#######......',
      '...#######......',
      '...#######......',
      '..########......',
      '..########......',
      '..###.###.......',
      '.###..###.......',
      '......#.##......',
      '.....##.##......',
    ],
    shade: [
      '................',
      '......###.......',
      '.....#####......',
      '....######......',
      '....######......',
      '.....####.......',
      '....#######.....',
      '...########.....',
      '...########.....',
      '..##.#####.#....',
      '..##.#####.##...',
      '.#...#####..#...',
      '.....#####...#..',
      '....######......',
      '....###.##......',
      '....##..##......',
      '...###..##......',
    ],
    tinker: [
      '................',
      '................',
      '..........##.#..',
      '..####.....###..',
      '.######.....#...',
      '.######....##...',
      '..####....##....',
      '.######..##.....',
      '##########......',
      '#########.......',
      '##########......',
      '##########......',
      '.#########......',
      '..#######.......',
      '..##..##........',
      '..##..##........',
      '..##..###.......',
    ],
    chorister: [
      '............#...',
      '.....###...###..',
      '....#####...#...',
      '....#####...#...',
      '.....###...###..',
      '....#####..#.#..',
      '...#######.###..',
      '...###########..',
      '...########.#...',
      '...#######..#...',
      '...#######..#...',
      '...#######......',
      '..########......',
      '..#########.....',
      '..#########.....',
      '.##########.....',
      '.###########....',
    ],
  };
  function buildScene() {
    const w = G.view.w;
    const h = G.view.h;
    const port = h > w * 1.05;
    const S = scene;
    S.key = w + 'x' + h + G.view.scale;
    S.port = port;
    S.cx = port ? Math.round(w / 2) : Math.round(w * 0.7);
    S.half = port ? w * 0.5 : Math.min(w * 0.29, 170);
    S.r = Math.round(port ? Math.min(w * 0.27, h * 0.13) : Math.min(h * 0.27, w * 0.13));
    S.ey = Math.round(port ? h * 0.555 : h * 0.8);
    S.by = Math.round(port ? h * 0.4 : h * 0.46);
    S.bg = G.canvas(w, h);
    const x = S.bg.getContext('2d');
    const im = x.createImageData(w, h);
    const D = im.data;
    const cx = S.cx;
    const hf = S.half;
    const R = S.r;
    for (let y = 0; y < h; y++) {
      for (let X = 0; X < w; X++) {
        const dx = X - cx;
        const u = Math.abs(dx) / hf;
        const sd = dx < 0 ? 1 : 2;
        const yy = y / h;
        let v = 0;
        let wm = 0;
        const eb = Math.max(0, 1 - Math.hypot(dx, (y - S.ey) * 1.05) / (R * 3.1));
        const e1 = 0.5 + vn(y / 26, sd, 3) * 0.16 + vn(y / 7, sd, 4) * 0.05;
        const e2 = 0.72 + vn(y / 30, sd, 7) * 0.2 + (Math.floor(y / 22 + sd * 0.4) % 3 === 0 ? -0.05 : 0);
        const e3 = 1.0 + vn(y / 40, sd, 11) * 0.3 - yy * 0.1;
        const top = Math.pow(Math.max(0, 1 - yy * 1.35), 1.3);
        const beam = Math.max(0, 1 - u / (0.36 + yy * 0.3)) * top;
        if (u < e1) {
          v = 0.06 + beam * 0.52 + top * 0.12;
          const back = vn(X / 9, y / 13, 5);
          v += (back - 0.5) * 0.07;
          const ms = (y - S.by + 14) / (h * 0.085);
          v += Math.exp(-ms * ms) * (0.34 + (vn(X / 14, y / 5, 6) - 0.5) * 0.2) * (1 - u * 0.8);
          wm = eb * eb * 0.72;
        } // open shaft
        else {
          const L = u < e2 ? 0 : u < e3 ? 1 : 2;
          const bh = [7, 9, 12][L];
          const bw = [13, 17, 24][L];
          const row = Math.floor(y / bh);
          const off = ((row % 2) * bw) / 2;
          const ly = y % bh;
          const lx = (((X + off + (sd === 1 ? 5 : 0)) % bw) + bw) % bw;
          const id = vn(Math.floor((X + off) / bw) * 3.7, row * 2.3, 9 + L);
          const edge = L === 0 ? (u - e1) * hf : L === 1 ? (u - e2) * hf : (u - e3) * hf;
          v = [0.2, 0.165, 0.1][L] + top * [0.3, 0.22, 0.15][L] + (id - 0.5) * 0.13;
          if (ly === 0 || lx < 1) {
            v -= 0.13;
          } else if (ly === 1) v += 0.05;
          if (id > 0.86) v -= 0.1;
          if (edge < 2.2) {
            v += 0.16 + top * 0.12;
          } else if ((L === 1 && edge < 5) || (L === 2 && edge < 7)) v -= 0.02;
          const mo = vn(X / 11, y / 6, 21);
          if (ly < 3 && mo > 0.72 && L < 2) v += 0.1;
          v -= yy * [0.12, 0.1, 0.06][L];
          wm = eb * [0.62, 0.5, 0.28][L] * (edge < 2.2 ? 1.6 : ly === 0 || lx < 1 ? 0.4 : 0.9 + (id - 0.5) * 0.5);
        }
        const b = BAY[(y & 3) * 4 + (X & 3)];
        const cl = wm > v * 0.82 ? WARM : COOL;
        const q = clamp(Math.floor((cl === WARM ? wm : clamp(v, 0, 1)) * 7.2 + b * 0.95), 0, 7);
        const c = cl[q];
        const k = (y * w + X) * 4;
        D[k] = c[0];
        D[k + 1] = c[1];
        D[k + 2] = c[2];
        D[k + 3] = 255;
      }
    }

    x.putImageData(im, 0, 0);
    const p = G.pen(x);
    const R1 = G.rng(7);
    // chains hanging into the dark
    const chain = (X, y0, y1, c1, c2) => {
      for (let y = y0; y < y1; y += 7) {
        p(X - 2, y, 1, 4, c1);
        p(X + 1, y, 1, 4, c2);
        p(X - 1, y - 1, 2, 1, c1);
        p(X - 1, y + 4, 2, 1, c2);
        p(X - 1, y + 3, 1, 4, c2);
      }
    };
    chain(cx - Math.round(hf * 0.34), 0, S.ey - Math.round(R * 0.6), '#3b356a', '#1d1838');
    chain(cx + Math.round(hf * 0.37), 0, S.ey - Math.round(R * 0.5), '#3b356a', '#1d1838');
    chain(cx + Math.round(hf * 0.17), 0, S.by - 34, '#2a2450', '#141026');
    // rubble cradle under the ember
    const ry = S.ey + R;
    for (let i = 0; i < 90; i++) {
      const a = R1.range(-1, 1);
      const X = cx + a * R * 1.75;
      const H1 = R1.i(3, 9);
      const Y = ry - R * 0.24 + Math.abs(a) * 4 + R1.range(0, R * 0.55);
      const hot = Math.abs(a) < 0.75 && Y < ry + R * 0.1;
      p(X, Y, R1.i(5, 14), H1, hot ? '#1a0c18' : '#0c0917');
      p(X, Y, R1.i(4, 9), 1, hot ? R1.pick(['#7f2c20', '#50191f', '#2a2450']) : '#1d1838');
    }
    const g0 = Math.round(ry + R * 0.42);
    for (let y = g0; y < h; y++) {
      const k = Math.min(1, (y - g0) / 26);
      for (let X = 0; X < w; X++) {
        if (BAY[(y & 3) * 4 + (X & 3)] < k) {
          x.fillStyle = '#07060b';
          x.fillRect(X, y, 1, 1);
        }
      }
    }
    // bridge
    const bl = Math.round(cx - hf * 1.05);
    const br = Math.round(cx + hf * 1.05);
    const by = S.by;
    for (let X = bl; X < br; X++) {
      const t = (X - cx) / hf;
      const th = 6 + Math.round(t * t * 20 + vn(X / 5, 1, 31) * 3);
      const up = Math.round(-3 * (1 - t * t));
      p(X, by + up, 1, th, '#171230');
      p(X, by + up, 1, 1, vn(X / 3, 2, 32) > 0.3 ? '#7d78b0' : '#565089');
      p(X, by + up + 1, 1, 1, '#3b356a');
      if ((X + 400) % 9 === 0) p(X, by + up + 1, 1, th - 2, '#0c0917');
      if (vn(X / 4, 3, 33) > 0.35) p(X, by + up + th - 1, 1, 1, Math.abs(t) < 0.6 ? '#b8481f' : '#50191f');
      if (Math.abs(t) < 0.5) p(X, by + up + th, 1, 1, '#2d101b');
    }
    for (const X of [cx - hf * 0.86, cx + hf * 0.84]) {
      p(X - 3, by - 24, 7, 24, '#141026');
      p(X - 4, by - 26, 9, 3, '#2a2450');
      p(X - 4, by - 26, 9, 1, '#7d78b0');
      p(X - 3, by - 23, 1, 22, '#3b356a');
    }
    // silhouettes
    const ids = Object.keys(SIL);
    const step = Math.min(24, (hf * 1.3) / 6);
    S.fig = ids.map((id, i) => {
      const c = G.canvas(18, 19);
      const y = c.getContext('2d');
      const rows = SIL[id];
      const at = (a, b) => (rows[b] || '')[a] && rows[b][a] !== '.';
      rows.forEach((r, j) => {
        for (let q = 0; q < 16; q++) {
          if (at(q, j)) {
            const o = r[q] === 'o';
            y.fillStyle = o
              ? '#ee7d2a'
              : !at(q, j - 1)
                ? '#a9a4d8'
                : !at(q, j + 1) && j > 5
                  ? '#b8481f'
                  : !at(q - 1, j)
                    ? '#1d1838'
                    : '#0a0714';
            y.fillRect(q + 1, j + 1, 1, 1);
          }
        }
      });
      const X = Math.round(cx + (i - 2.5) * step);
      const t = (X - cx) / hf;
      return { c, x: X - 8, y: by - 18 + Math.round(-3 * (1 - t * t)), id };
    });
    // ember: a cracked sphere, crust plates from a voronoi, a few pulse levels
    const n = 34;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.acos(1 - (2 * (i + 0.5)) / n);
      const b = Math.PI * (1 + Math.sqrt(5)) * i;
      pts.push([
        Math.sin(a) * Math.cos(b) + R1.range(-0.18, 0.18),
        Math.cos(a) + R1.range(-0.18, 0.18),
        Math.sin(a) * Math.sin(b),
      ]);
    }
    const z = R * 2 + 2;
    const dat = [];
    for (let y = 0; y < z; y++) {
      for (let X = 0; X < z; X++) {
        const a = (X - R - 0.5) / R;
        const b = (y - R - 0.5) / R;
        const q = a * a + b * b;
        if (q > 1) {
          dat.push(null);
          continue;
        }
        const c = Math.sqrt(1 - q);
        let d1 = 9;
        let d2 = 9;
        let id = 0;
        for (let i = 0; i < n; i++) {
          const P = pts[i];
          const d = (P[0] - a) ** 2 + (P[1] - b) ** 2 + (P[2] - c) ** 2;
          if (d < d1) {
            d2 = d1;
            d1 = d;
            id = i;
          } else if (d < d2) d2 = d;
        }
        dat.push([a, b, c, Math.sqrt(d2) - Math.sqrt(d1), id, vn(X / 4, y / 4, 41)]);
      }
    }
    S.em = [];
    for (let f = 0; f < 7; f++) {
      const c = G.canvas(z, z);
      const y = c.getContext('2d');
      const m = y.createImageData(z, z);
      const pw = f / 6;
      dat.forEach((d, i) => {
        if (!d) return;
        const [a, b, cc, e, id, no] = d;
        const X = i % z;
        const Y = (i / z) | 0;
        const bb = BAY[(Y & 3) * 4 + (X & 3)];
        const deep = 0.5 + 0.5 * Math.sin(id * 2.4);
        const cw = 0.05 + 0.055 * deep;
        const heat =
          e < cw
            ? (1 - e / cw) * (0.42 + pw * 0.5) * (0.55 + 0.5 * deep) * (0.5 + 0.5 * cc) + 0.12
            : e < cw * 2.2
              ? 0.1 + pw * 0.12
              : 0;
        let cl, v;
        if (heat > 0.11) {
          cl = WARM;
          v = heat;
        } else {
          const li = -b * 0.55 - a * 0.25 + cc * 0.28;
          cl = COOL;
          v = 0.1 + Math.max(0, li) * 0.5 + (no - 0.5) * 0.13 + (e < cw * 3.4 ? 0.05 : 0);
          if (b > 0.35 && e > cw * 2) {
            const u2 = (b - 0.35) * 0.5;
            if (u2 * (0.6 + pw * 0.5) > v * 0.6) {
              cl = WARM;
              v = u2 * (0.7 + pw * 0.5);
            }
          }
        }
        const c1 = cl[clamp(Math.floor(v * 7.2 + bb * 0.9), 0, 7)];
        const k = i * 4;
        m.data[k] = c1[0];
        m.data[k + 1] = c1[1];
        m.data[k + 2] = c1[2];
        m.data[k + 3] = 255;
      });
      y.putImageData(m, 0, 0);
      S.em.push(c);
    }
    // glow disc, dithered
    const gr = Math.round(R * 1.9);
    S.gl = G.canvas(gr * 2, gr * 2);
    const gx = S.gl.getContext('2d');
    gx.fillStyle = '#c4431f';
    for (let y = 0; y < gr * 2; y++) {
      for (let X = 0; X < gr * 2; X++) {
        const d = Math.hypot(X - gr, y - gr) / gr;
        if ((1 - d) * 0.55 > BAY[(y & 3) * 4 + (X & 3)]) gx.fillRect(X, y, 1, 1);
      }
    }
    // logo: two words gouged out of the wall, climbing to the right; one letter is on its way out
    {
      const F = G.wood;
      const maxW = port ? w - 14 : w * 0.47;
      const maxH = port ? h * 0.27 : h * 0.37;
      F.build();
      let k2 = 5;
      let k1 = 4;
      while (k2 > 1 && (F.width('DEEP', k2) > maxW || F.width('EMBER', k1) > maxW || 17 * (k1 + k2) + 12 > maxH)) {
        if (k1 >= k2) {
          k1--;
        } else {
          k2--;
        }
        if (k1 < 1) k1 = 1;
      }
      const gap = 5;
      const LW = Math.max(F.width('EMBER', k1), F.width('DEEP', k2)) + 14;
      const slope = -0.085;
      const up = Math.ceil(LW * -slope);
      const LH = 17 * (k1 + k2) + gap + 22;
      const flat = [0, 1].map(() => G.canvas(LW, LH));
      const R2 = G.rng('logo');
      const line = (str, y0, k, off0, die) => {
        let X = off0;
        [...str].forEach((ch, i) => {
          const g = F.get(ch, i);
          const gw = g.w * k;
          const gh = 24 * k;
          const m = new Uint8Array((gw + 2) * (gh + 2));
          const at = (a, b) => a >= 0 && b >= 0 && a < gw && b < gh && m[b * (gw + 2) + a];
          for (let b = 0; b < gh; b++) {
            for (let a = 0; a < gw; a++) {
              if ((g.rows[(b / k) | 0] || '')[(a / k) | 0] === '#') m[b * (gw + 2) + a] = 1;
            }
          }
          const M2 = m.slice();
          for (let b = 0; b < gh; b++) {
            for (let a = 0; a < gw; a++) {
              if (at(a, b)) {
                const ed = !at(a - 1, b) || !at(a + 1, b) || !at(a, b - 1) || !at(a, b + 1);
                if (ed && vn((X + a) / 2.2, (y0 + b) / 2.2, 91) > 0.7) M2[b * (gw + 2) + a] = 0;
              }
            }
          }
          m.set(M2);
          for (const [cv, live] of [
            [flat[0], i !== die],
            [flat[1], true],
          ]) {
            if (cv === flat[1] && i !== die) continue;
            const q = cv.getContext('2d');
            const dot = (a, b, c) => {
              q.fillStyle = c;
              q.fillRect(X + a, y0 + b, 1, 1);
            };
            for (let b = 0; b < gh; b++) {
              for (let a = 0; a < gw; a++) {
                if (at(a, b)) {
                  for (let j = -2; j <= 5; j++) {
                    for (let e = -2; e <= 2; e++) {
                      if (Math.abs(e) + Math.max(0, Math.abs(j - 1.5) - 2) < 3 && !at(a + e, b + j)) {
                        q.fillStyle = '#07060b';
                        q.fillRect(X + a + e, y0 + b + j, 1, 1);
                      }
                    }
                  }
                }
              }
            }
            for (let b = 0; b < gh; b++) {
              for (let a = 0; a < gw; a++) {
                if (at(a, b)) {
                  for (let j = 1; j <= 3; j++) {
                    if (!at(a, b + j)) {
                      dot(
                        a,
                        b + j,
                        live ? ['', '#8f3420', '#50191f', '#2d101b'][j] : ['', '#1d1838', '#141026', '#0c0917'][j],
                      );
                    }
                  }
                }
              }
            }
            const HOT = ['#fff0c0', '#ffd98a', '#ffb84a', '#f58a2c', '#dc6424', '#b8481f', '#8f3420'];
            const COLD = ['#8a83bf', '#6a639f', '#4a4478', '#3b356a', '#2a2450', '#1d1838', '#141026'];
            for (let b = 0; b < gh; b++) {
              for (let a = 0; a < gw; a++) {
                if (at(a, b)) {
                  let v = ((b - 2 * k) / (17 * k)) * 5.6 + (vn((X + a) / 7, (y0 + b) / 5, 51) - 0.5) * 2.2;
                  if (!at(a, b - 1) || !at(a - 1, b)) {
                    v -= 1.8;
                  } else if (!at(a, b + 1) || !at(a + 1, b)) v += 1.8;
                  const cr = Math.abs(vn((X + a) / 11, (y0 + b) / 13, 61) - 0.5) < 0.028;
                  const gr = vn((X + a) / 9, (y0 + b) / 1.3, 77) > 0.86;
                  dot(
                    a,
                    b,
                    cr
                      ? live
                        ? '#6a2320'
                        : '#07060b'
                      : (live ? HOT : COLD)[clamp(Math.floor(v + (gr ? 1 : 0) + BAY[(b & 3) * 4 + (a & 3)]), 0, 6)],
                  );
                }
              }
            }
          }
          X += (g.w + 1) * k;
        });
      };
      line('EMBER', 2, k1, 4, -1);
      line('DEEP', 17 * k1 + gap, k2, Math.max(4, Math.round(port ? LW - F.width('DEEP', k2) - 8 : 14)), 2);
      const tilt = im => {
        const o = G.canvas(LW, LH + up + 2);
        for (let i = 0; i < LW; i++) {
          o.getContext('2d').drawImage(im, i, 0, 1, LH, i, Math.round(up + i * slope), 1, LH);
        }
        return o;
      };
      S.logo = tilt(flat[0]);
      S.logoHot = tilt(flat[1]);
      S.lx = port ? Math.round((w - LW) / 2) : Math.round(Math.max(8, w * 0.04));
      S.ly = port ? Math.round(h * 0.035) : Math.round(Math.max(4, h * 0.035));
      var HH = LH + up - 24;
    }
    S.sparks = [];
    S.motes = Array.from({ length: 26 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.3 + Math.random(),
      p: Math.random() * 6,
    }));
    document.documentElement.style.setProperty(
      '--logo-b',
      Math.round(((S.ly + HH + 20) * G.view.scale) / ui.zoom()) + 'px',
    );
    document.documentElement.style.setProperty(
      '--menu-top',
      Math.round(((S.ey + S.r + 8) * G.view.scale) / ui.zoom()) + 'px',
    );
    if (dom) dom.classList.toggle('land', !port);
  }
  ui.drawMenu = (c, dt) => {
    drawMenu0(c, dt);
    stepShards(c, dt);
  };
  const drawMenu0 = (c, dt) => {
    if (atHome) {
      const V = G.view;
      if (H.bloomK !== atHome) {
        H.bloomK = atHome;
        H.bloom = 0;
      }
      if (!T.men().length) crowd();
      T.step(Math.min(dt, 0.05), ui.walking());
      if (G.online()) {
        const d = T.packet(!ui.walking());
        if (d) G.net.here(d);
      }
      T.draw(c, dt, { dim: cur === 'home' ? 0 : 0.66, talk: !!talk });
      actBtn();
      H.bloom += dt;
      const k = seg01(H.bloom, 0.05, 1.5);
      if (k < 1) {
        const [hx2, hy2] = T.hearthAt();
        const R = Math.pow(k, 1.7) * Math.hypot(V.w, V.h) + 4;
        if (calm()) {
          c.globalAlpha = 1 - k;
          c.fillStyle = '#07060b';
          c.fillRect(0, 0, V.w, V.h);
        } else {
          for (const [m, a] of [
            [1.7, 0.5],
            [1.35, 0.5],
            [1, 0.9],
          ]) {
            c.globalAlpha = a * (1 - k * k);
            c.fillStyle = '#07060b';
            c.beginPath();
            c.rect(0, 0, V.w, V.h);
            c.moveTo(hx2 + R * m, hy2);
            c.arc(hx2, hy2, R * m, 0, 6.29, true);
            c.fill('evenodd');
          }
        }
        c.globalAlpha = 1;
      }
      return;
    }
    H.bloomK = false;
    const S = scene;
    const V = G.view;
    if (S.key !== V.w + 'x' + V.h + V.scale) buildScene();
    S.t += dt;
    H.ph += dt;
    const t = S.t;
    const beat = Math.max(0, Math.sin(t * 1.55)) ** 3 * 0.8 + Math.max(0, Math.sin(t * 1.55 - 0.7)) ** 6 * 0.45;
    const titled = cur === 'title';
    c.drawImage(S.bg, 0, 0);
    c.globalAlpha = 0.1 + beat * 0.2;
    c.drawImage(S.gl, S.cx - S.gl.width / 2, S.ey - S.gl.height / 2);
    c.globalAlpha = 1;
    c.drawImage(S.em[clamp(Math.round(beat * 5.4 + Math.sin(t * 7) * 0.3), 0, 6)], S.cx - S.r - 1, S.ey - S.r - 1);
    for (const m of S.motes) {
      m.y += dt * 0.018 * m.s;
      if (m.y > 0.62) {
        m.y = 0;
        m.x = Math.random();
      }
      c.globalAlpha = 0.25 + 0.3 * Math.sin(t * 1.3 + m.p);
      if (c.globalAlpha > 0.06) {
        c.fillStyle = '#a9a4d8';
        c.fillRect(
          Math.round(S.cx + (m.x - 0.5) * S.half * 0.8 + Math.sin(t * 0.4 + m.p) * 5),
          Math.round(m.y * V.h),
          1,
          1,
        );
      }
    }
    c.globalAlpha = 1;
    if (Math.random() < dt * (3 + beat * 16)) {
      S.sparks.push({
        x: S.cx + (Math.random() - 0.5) * S.r * 1.5,
        y: S.ey - S.r * 0.55 + Math.random() * 10,
        v: 9 + Math.random() * 20,
        t: 0,
        l: 2 + Math.random() * 3,
        p: Math.random() * 6,
      });
    }
    S.sparks = S.sparks.filter(s => (s.t += dt) < s.l);
    for (const s of S.sparks) {
      const k = s.t / s.l;
      c.fillStyle = k < 0.3 ? '#ffc861' : k < 0.6 ? '#ee7d2a' : '#7f2c20';
      c.fillRect(Math.round(s.x + Math.sin(s.t * 2 + s.p) * 5), Math.round(s.y - s.v * s.t), k < 0.15 ? 2 : 1, 1);
    }
    S.fig.forEach((f, i) => {
      const br = Math.sin(t * 1.4 + i * 1.9) > 0.55 ? 1 : 0;
      c.drawImage(f.c, 0, 0, 18, 9, f.x, f.y + br, 18, 9);
      c.drawImage(f.c, 0, 9, 18, 10, f.x, f.y + 9, 18, 10);
      if (f.id === 'cinderwitch') {
        c.fillStyle = Math.sin(t * 13) > 0 ? '#ffc861' : '#ee7d2a';
        c.fillRect(f.x + 14, f.y + 2 + br, 1, 2);
      }
    });
    if (titled) {
      c.drawImage(S.logo, S.lx, S.ly);
      const g = Math.sin(t * 1.1) + Math.sin(t * 2.7) * 0.6 + Math.sin(t * 23) * 0.35;
      c.globalAlpha = calm() ? 0.5 : g > 0.1 ? 0.95 : g > -0.5 ? 0.55 : g > -0.9 ? 0.2 : 0;
      c.drawImage(S.logoHot, S.lx, S.ly);
      c.globalAlpha = 1;
    } else {
      c.fillStyle = 'rgba(9,6,20,.62)';
      c.fillRect(0, 0, V.w, V.h);
    }
  };
  // ================= DOM menus =================
  let cur = null;
  let stack = [];
  let arg = null;
  const dom = document.getElementById('ui');
  const scr = document.createElement('div');
  scr.id = 'scr';
  dom.append(scr);
  /** tiny element builder: h('div.cls', {attrs/on*}, ...children) */
  function h(tag, at, ...ch) {
    const [t, ...cl] = tag.split('.');
    const e = document.createElement(t || 'div');
    if (cl.length) e.className = cl.join(' ');
    if (t === 'button') e.type = 'button';
    if (at && (at.nodeType || typeof at !== 'object' || Array.isArray(at))) {
      ch.unshift(at);
      at = null;
    }
    for (const k in at || {}) {
      const v = at[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) {
        e.addEventListener(k.slice(2), v);
      } else if (k === 'style') {
        e.style.cssText = v;
      } else if (k === 'cls') {
        e.className += ' ' + v;
      } else {
        e.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of ch.flat(3)) {
      if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    }
    return e;
  }
  const btn = (txt, fn, o = {}) =>
    h(
      'button.b' + (o.cls ? '.' + o.cls.split(' ').join('.') : ''),
      {
        onclick: e => {
          if (e.currentTarget.getAttribute('aria-disabled') === 'true') {
            G.sfx('deny');
            return;
          }
          G.sfx(o.sfx || 'uiOk');
          fn(e);
        },
        'data-k': o.k || (typeof txt === 'string' ? txt : null),
        'aria-disabled': o.off ? 'true' : null,
        'aria-pressed': o.on == null ? null : String(!!o.on),
        'aria-label': o.label || (/\bgo\b/.test(o.cls || '') && typeof txt === 'string' ? txt : null),
        title: o.title,
        style: o.style,
      },
      /\bgo\b/.test(o.cls || '') && !/\bw\b/.test(o.cls) ? [h('i.br'), typeof txt === 'string' ? wt(txt) : txt] : txt,
    );
  /** sprite as a crisp element scaled in UI pixels */
  function pic(name, scale = 1, o = {}) {
    const s = G.sprites[name];
    if (!s) return h('span.nopic', o.letter || '?');
    const f = s.frames[o.f || 0];
    const c = G.canvas(f.width, f.height);
    const x = c.getContext('2d');
    if (o.dark) {
      x.drawImage(G.tint(f, '#0d0a1c', 1), 0, 0);
    } else {
      x.drawImage(f, 0, 0);
    }
    c.className = 'px';
    c.style.width = `calc(var(--u)*${f.width * scale})`;
    c.style.height = `calc(var(--u)*${f.height * scale})`;
    return c;
  }
  const anims = [];
  let animOn = false;
  function animate(c, fn) {
    anims.push({ c, fn, x: c.getContext('2d') });
    if (!animOn) {
      animOn = true;
      requestAnimationFrame(tickAnims);
    }
  }
  function tickAnims(now) {
    for (let i = anims.length - 1; i >= 0; i--) {
      if (!anims[i].c.isConnected && anims[i].seen) anims.splice(i, 1);
    }
    if (!anims.length) {
      animOn = false;
      return;
    }
    for (const a of anims) {
      if (!a.c.isConnected) {
        a.seen = true;
        continue;
      }
      a.seen = true;
      a.x.setTransform(1, 0, 0, 1, 0, 0);
      a.x.clearRect(0, 0, a.c.width, a.c.height);
      a.x.imageSmoothingEnabled = false;
      try {
        a.fn(a.x, now / 1000);
      } catch (e) {
        a.fn = () => {};
      }
    }
    requestAnimationFrame(tickAnims);
  }
  /** live hero turntable: walks in place */
  function heroCanvas(id, slot = 0, w = 40, hh = 40, sc = 2) {
    const c = G.canvas(w, hh);
    c.className = 'px';
    c.style.width = `calc(var(--u)*${w * sc})`;
    c.style.height = `calc(var(--u)*${hh * sc})`;
    const p = G.makePlayer({ id: 0, slot, cls: id, local: false });
    animate(c, (x, t) => {
      p.moving = Math.sin(t * 0.7) > -0.3;
      p.at = t;
      p.anim = t;
      p.aim = Math.sin(t * 0.45) * 0.9 + (Math.sin(t * 0.31) > 0 ? 0 : Math.PI);
      p.face = Math.cos(p.aim) >= 0 ? 1 : -1;
      x.fillStyle = 'rgba(6,4,14,.6)';
      G.pen(x).ell(w / 2, hh * 0.7 + 1, 8, 3, x.fillStyle);
      G.drawPlayerSprite(x, p, w / 2, Math.round(hh * 0.7));
    });
    return c;
  }
  const portrait = (id, sc = 1) =>
    G.sprites['h_' + id + '_portrait'] ? pic('h_' + id + '_portrait', sc) : heroCanvas(id, 0, 34, 34, sc);
  const key = k => h('kbd', k);
  // ---------- navigation ----------
  const T = G.tavern;
  let talk = null;
  /** in the tavern with nothing open: the hero walks, the page does not take the keys */ ui.walking = () =>
    cur === 'home' && !talk && !E;
  ui.blocking = () => !!cur && !ui.walking();
  ui.current = () => cur;
  const screens = {};
  const isIn = a => a === 'title' || a === 'pause' || a === 'map' || a === 'end' || a === 'closed';
  ui.show = (name, a) => {
    if (!screens[name]) return;
    if (name === 'title') atHome = false;
    if (name !== 'home') hush();
    if (name === 'home') {
      atHome = true;
      stack = [['title', null]];
    } else if (isIn(name)) {
      stack = [];
    } else if (cur && cur !== name) stack.push([cur, arg]);
    open(name, a);
  };
  function open(name, a) {
    crossHud(null);
    const was = cur;
    cur = name;
    arg = a;
    inp.release();
    draw(true);
    if (was !== name && !G.floor && name !== 'closed') G.music(atHome ? 'tavern' : 'menu');
    if (!G.floor && G.state !== 'menu') G.state = 'menu';
  }
  ui.back = () => {
    const S = screens[cur];
    if (S && S.back && S.back() === false) return;
    const p = stack.pop();
    if (p) {
      const k = p[0];
      if (k === 'title') atHome = false;
      if (k !== 'home') {
      }
      open(k, p[1]);
    } else if (G.floor && G.state === 'play') {
      resume();
    } else if (cur !== 'title' && !G.floor) open('title');
  };
  ui.hideAll = () => {
    cur = null;
    stack = [];
    scr.replaceChildren();
    scr.className = '';
    dom.classList.remove('open');
    setPause(false);
    inp.release();
  };
  const setPause = v => {
    v = v && !G.online();
    if (G.paused !== v) {
      G.paused = v;
      if (G.setVolumes) G.setVolumes();
    }
  };
  let lastK = null;
  function draw(fresh) {
    if (!cur) return;
    if (atHome && !G.floor) crowd();
    const act = document.activeElement;
    const k = act && scr.contains(act) ? act.getAttribute('data-k') : null;
    const bd = scr.querySelector('.body');
    const top = bd ? bd.scrollTop : 0;
    const typed = act && act.tagName === 'INPUT' && scr.contains(act) ? [act.value, act.selectionStart] : null;
    const S = screens[cur];
    scr.className = 's-' + cur + (G.floor ? ' over' : '') + (fresh ? ' fresh' : '');
    dom.classList.add('open');
    scr.replaceChildren(S.view(arg));
    const nb = scr.querySelector('.body');
    if (nb && !fresh) nb.scrollTop = top;
    if (!fresh && k) {
      const e = [...scr.querySelectorAll('[data-k]')].find(e => e.getAttribute('data-k') === k);
      if (e) {
        e.focus({ preventScroll: true });
        if (typed && e.tagName === 'INPUT') {
          e.value = typed[0];
          try {
            e.setSelectionRange(typed[1], typed[1]);
          } catch (x) {}
        }
      }
    } else if (fresh && dom.classList.contains('nav')) {
      const f = firstItem();
      if (f) f.focus();
    }
  }
  const firstItem = () => {
    const L = items();
    const T =
      cur === 'solo'
        ? '.hero[aria-pressed=true]'
        : cur === 'map'
          ? '.mroom.here'
          : cur === 'hearth'
            ? '.node[aria-pressed=true]'
            : '.go:not([aria-disabled])';
    return L.find(e => e.matches(T)) || L.find(e => !e.classList.contains('back')) || L[0];
  };
  ui.redraw = () => draw(false);
  const items = () => [...scr.querySelectorAll('button,input')].filter(e => e.offsetParent && !e.closest('[inert]'));
  function nav(d) {
    dom.classList.add('nav');
    const L = items();
    if (!L.length) return;
    const a = document.activeElement;
    if (!scr.contains(a) || a === document.body) {
      firstItem().focus({ preventScroll: true });
      G.sfx('uiMove');
      return;
    }
    const A = a.getBoundingClientRect();
    const ax = (A.left + A.right) / 2;
    const ay = (A.top + A.bottom) / 2;
    let b = null;
    let bs = 1e9;
    for (const e of L) {
      if (e === a) continue;
      const B = e.getBoundingClientRect();
      const x = (B.left + B.right) / 2;
      const y = (B.top + B.bottom) / 2;
      let m, s;
      if (d === 'left' || d === 'right') {
        m = d === 'left' ? A.left - B.right : B.left - A.right;
        if ((d === 'left' ? ax - x : x - ax) < 4) continue;
        s =
          Math.max(0, m) +
          Math.max(0, Math.max(A.top, B.top) - Math.min(A.bottom, B.bottom)) * 6 +
          Math.abs(y - ay) * 0.3;
        if (Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) < 2) s += 400;
      } else {
        if ((d === 'up' ? ay - y : y - ay) < 4) continue;
        m = d === 'up' ? A.top - B.bottom : B.top - A.bottom;
        if (m < -Math.min(A.height, B.height) * 0.5) continue;
        s =
          Math.max(0, m) * 2 +
          Math.max(0, Math.max(A.left, B.left) - Math.min(A.right, B.right)) +
          Math.abs(x - ax) * 0.3;
      }
      if (s < bs) {
        bs = s;
        b = e;
      }
    }
    if (b) {
      b.focus({ preventScroll: true });
      if (!b.closest('.web')) b.scrollIntoView({ block: 'nearest' });
      G.sfx('uiMove');
    } else {
      const bd = a.closest('.body');
      if (bd && (d === 'up' || d === 'down')) bd.scrollBy({ top: d === 'up' ? -90 : 90 });
    }
  }
  ui.key = (e, typing) => {
    const c = e.code;
    if (E && !typing) {
      if (e.repeat) return;
      const foc = scr.contains(document.activeElement) && document.activeElement !== document.body;
      if (
        cur === 'end' &&
        (/^(Arrow|Tab)/.test(c) || (foc && dom.classList.contains('nav') && /Enter|Space/.test(c)))
      ) {
        if (/^Arrow/.test(c)) {
          nav({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[c]);
          e.preventDefault();
        }
        return;
      }
      e.preventDefault();
      if (c === 'Escape' && cur === 'end') {
        ui.toHome();
        return;
      }
      ui.endPress();
      return;
    }
    if (!cur) {
      if (e.repeat) return;
      if (
        inp.isKey('pause', c) ||
        (c === 'Escape' &&
          !Object.values(inp.binds.kbm)
            .concat(Object.values(inp.binds.kb2))
            .some(l => l.includes(c)))
      ) {
        ui.pause();
      } else if (inp.isKey('map', c)) {
        e.preventDefault();
        ui.toggleMap();
      } else if (G.dev.key(c)) {
        e.preventDefault();
      } else if (spect()) {
        if (inp.isKey('lf', c)) {
          ui.spectate(-1);
        } else if (inp.isKey('rt', c)) ui.spectate(1);
      }
      return;
    }
    if (ui.walking() && !typing) {
      if (e.repeat) return;
      if (c === 'Escape' || inp.isKey('pause', c) || inp.isKey('map', c)) {
        e.preventDefault();
        G.sfx('page');
        ui.show('hall');
      } else if (c === 'Enter') {
        e.preventDefault();
        T.act();
      }
      return;
    }
    if (typing) {
      if (c === 'Escape') {
        e.target.blur();
        e.preventDefault();
      } else if (c === 'ArrowDown' || c === 'ArrowUp') {
        nav(c === 'ArrowUp' ? 'up' : 'down');
        e.preventDefault();
      } else if (c === 'Enter' && e.target.onenter) {
        e.target.onenter();
      }
      return;
    }
    if (
      !e.repeat &&
      ((cur === 'map' && (inp.isKey('map', c) || inp.isKey('pause', c))) || (cur === 'pause' && inp.isKey('pause', c)))
    ) {
      e.preventDefault();
      G.sfx('uiBack');
      resume();
      return;
    }
    const S = screens[cur];
    if (S.key && !e.repeat && S.key(c)) {
      e.preventDefault();
      return;
    }
    const d = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    }[c];
    if (d) {
      nav(d);
      e.preventDefault();
      return;
    }
    if (c === 'Tab') {
      dom.classList.add('nav');
      return;
    }
    if (e.repeat) return;
    if (c === 'Escape' || c === 'Backspace') {
      G.sfx('uiBack');
      if (cur === 'pause') {
        resume();
      } else {
        ui.back();
      }
      e.preventDefault();
    } else if ((c === 'Enter' || c === 'Space') && !scr.contains(document.activeElement)) {
      const f = firstItem();
      if (f) {
        dom.classList.add('nav');
        f.focus();
      }
    }
  };
  ui.padKey = (id, k) => {
    if (E) {
      if (cur !== 'end' || !E.fin) return ui.endPress();
      if (k === 'left' || k === 'right' || k === 'up' || k === 'down') return nav(k);
      const a = document.activeElement;
      if (k === 'back') return ui.toHome();
      if (k === 'ok' && dom.classList.contains('nav') && scr.contains(a) && a.tagName === 'BUTTON') {
        return a.click();
      }
      return ui.endPress();
    }
    if (!cur) {
      if (k === 'start') ui.pause(id);
      return;
    }
    const S = screens[cur];
    if (S.pad && S.pad(id, k)) return;
    if (k === 'start' || k === 'map') {
      if (cur === 'pause' || cur === 'map') resume();
      return;
    }
    if (['up', 'down', 'left', 'right'].includes(k)) return nav(k);
    const a = document.activeElement;
    if (k === 'ok') {
      if (scr.contains(a) && a.tagName === 'BUTTON') {
        a.click();
      } else {
        nav('down');
      }
    } else if (k === 'back') {
      G.sfx('uiBack');
      if (cur === 'pause') {
        resume();
      } else {
        ui.back();
      }
    }
  };
  addEventListener(
    'pointerdown',
    e => {
      dom.classList.remove('nav');
      if (E && !(e.target.closest && e.target.closest('button'))) ui.endPress();
    },
    true,
  );
  let schemeT = 0;
  ui.onScheme = () => {
    clearTimeout(schemeT);
    schemeT = setTimeout(() => {
      if (cur === 'how' || cur === 'map' || cur === 'home') draw();
    }, 50);
  };
  // ================= materials: everything a menu is made of, painted once at load =================
  const wt = s => h('span.wt', { 'aria-hidden': 'true' }, G.woodText(String(s).toUpperCase()));
  const rot = (k, lo = -4, hi = 3) => (lo + ((G.hash('r' + k) % 1000) / 1000) * (hi - lo)).toFixed(2) + 'deg';
  /** ragged outline for paper, as a clip-path */
  const torn = (seed, a = 3, n = 9) => {
    const R = G.rng('torn' + seed);
    const P = [];
    const j = () => (R.f() * a).toFixed(1) + 'px';
    const far = () => 'calc(100% - ' + j() + ')';
    for (let i = 0; i <= n; i++) P.push(((i / n) * 100).toFixed(1) + '% ' + j());
    for (let i = 1; i <= n; i++) P.push(far() + ' ' + ((i / n) * 100).toFixed(1) + '%');
    for (let i = n - 1; i >= 0; i--) P.push(((i / n) * 100).toFixed(1) + '% ' + far());
    for (let i = n - 1; i > 0; i--) P.push(j() + ' ' + ((i / n) * 100).toFixed(1) + '%');
    return 'clip-path:polygon(' + P.join(',') + ')';
  };
  const scrap = (k, cls, ...ch) =>
    h(
      'div.scrapw',
      { style: `--r:${rot(k, -1.6, 1.2)}` },
      h('div.scrap' + (cls ? '.' + cls : ''), { style: torn(k) }, ch),
    );
  function materials() {
    const put = (n, w, hh, fn) => {
      const c = G.canvas(w, hh);
      const x = c.getContext('2d');
      fn(G.pen(x), x, w, hh);
      try {
        document.documentElement.style.setProperty('--tx-' + n, `url(${c.toDataURL()})`);
      } catch (e) {}
      return c;
    };
    const R = G.rng('mats');
    const hx3 = a => a.map(rgb);
    const field = (n, w, hh, cols, f) =>
      put(n, w, hh, (p, x) => {
        const im = x.createImageData(w, hh);
        const C3 = hx3(cols);
        for (let y = 0; y < hh; y++) {
          for (let X = 0; X < w; X++) {
            const v = clamp(Math.floor(f(X, y) * (cols.length - 1) + BAY[(y & 3) * 4 + (X & 3)]), 0, cols.length - 1);
            const c = C3[v];
            const k = (y * w + X) * 4;
            im.data[k] = c[0];
            im.data[k + 1] = c[1];
            im.data[k + 2] = c[2];
            im.data[k + 3] = 255;
          }
        }
        x.putImageData(im, 0, 0);
      });
    const wrapN = (X, Y, w, hh, sx, sy, s) => {
      const a = X / w;
      const b = Y / hh;
      return G.lerp(
        G.lerp(vn(X / sx, Y / sy, s), vn((X - w) / sx + 99, Y / sy, s), a > 0.8 ? (a - 0.8) * 5 : 0),
        vn(X / sx, (Y - hh) / sy + 99, s),
        b > 0.8 ? (b - 0.8) * 5 : 0,
      );
    };
    field(
      'paper',
      220,
      200,
      ['#c2a97c', '#d2bc8e', '#dfcb9f', '#e8d7ae', '#eedfba'],
      (x, y) =>
        0.66 +
        (wrapN(x, y, 220, 200, 37, 23, 3) - 0.5) * 0.42 +
        (wrapN(x, y, 220, 200, 3, 2, 5) - 0.5) * 0.3 -
        (wrapN(x, y, 220, 200, 41, 31, 9) > 0.86 ? 0.22 : 0),
    );
    field('wood', 192, 96, ['#120b12', '#1d1219', '#2a1a20', '#3a2427', '#4c302e'], (x, y) => {
      const row = Math.floor(y / 24);
      const ly = y % 24;
      const jt = (x + row * 71) % 96;
      return ly === 0 || jt < 1
        ? 0
        : ly === 1
          ? 0.8
          : 0.42 +
            (vn(x / 26, y / 2.2, row + 3) - 0.5) * 0.75 +
            (vn(row * 7, Math.floor((x + row * 71) / 96) * 5, 8) - 0.5) * 0.3;
    });
    field('brass', 96, 96, ['#5a3a1c', '#8a6428', '#b98c36', '#d9ae4e', '#f6dc8c'], (x, y) => {
      const d = (x + y) % 96;
      return (
        0.5 +
        (d > 30 && d < 42 ? 0.3 : d > 48 && d < 52 ? 0.2 : 0) +
        (wrapN(x, y, 96, 96, 17, 15, 2) - 0.5) * 0.4 -
        (vn(x / 7, y / 5, 4) > 0.88 ? 0.3 : 0)
      );
    });
    field(
      'slate',
      128,
      128,
      ['#0d0d18', '#141524', '#1c1e30', '#272a40', '#343850'],
      (x, y) => 0.36 + (wrapN(x, y, 128, 128, 34, 21, 6) - 0.5) * 0.4 + (wrapN(x, y, 128, 128, 4, 3, 7) - 0.5) * 0.25,
    );
    const brush = (cols, seed) => (p, x, w, hh) => {
      for (let y = 0; y < hh; y++) {
        const e = Math.sin(((y + 0.5) / hh) * 3.14);
        const a = Math.round((1 - e) * w * 0.09 + vn(y / 2.4, seed, 3) * w * 0.07);
        const b = Math.round(w - (1 - e) * w * 0.1 - vn(y / 2, seed, 4) * w * 0.13);
        if (vn(y / 1.3, seed, 11) > 0.9 && y > 2) continue;
        for (let X = a; X < b; X++) {
          const v = vn(X / 22, y / 1.6, seed) + (X / w) * 0.22;
          const dry = X > w * 0.62 && vn(X / 15, y / 1.1, seed + 5) > 0.92 - (X / w - 0.62) * 1.1;
          if (dry || (y < 1 && v > 0.5)) continue;
          p(
            X,
            y,
            1,
            1,
            cols[clamp(Math.floor(v * cols.length + (BAY[(y & 3) * 4 + (X & 3)] - 0.5)), 0, cols.length - 1)],
          );
        }
      }
    };
    put('brush', 200, 26, brush(['#7f2c20', '#b8481f', '#e0651f', '#f58a2c', '#ffc861'], 21));
    put('slab', 260, 60, brush(['#fff', '#fff', '#fff', '#fff'], 33));
    put('smear', 200, 22, brush(['#2a1620', '#3a2028', '#50281f'], 44));
    put('ring', 120, 44, p => {
      for (let t = -0.3; t < 6.5; t += 0.012) {
        const q = 1 + (t > 5.9 ? 0.09 : 0) + Math.sin(t * 2.3) * 0.03;
        const x = 60 + Math.cos(t - 2) * 55 * q;
        const y = 22 + Math.sin(t - 2) * 18.5 * q;
        p(x, y, 2, 2, t % 0.5 < 0.34 || t > 1 ? '#c4431f' : '#8a2a1c');
      }
    });
    put('tape', 48, 18, p => {
      for (let y = 0; y < 18; y++) {
        p(
          [1, 0, 2, 1, 0][y % 5],
          y,
          46 - [0, 2, 1, 0, 1][y % 5],
          1,
          y % 7 === 3 ? 'rgba(214,190,130,.62)' : 'rgba(232,210,150,.58)',
        );
      }
    });
    put('stain', 90, 90, p => {
      for (let t = 0; t < 6.3; t += 0.01) {
        const q = vn(t * 2, 1, 71);
        const r0 = 38 + q * 2;
        if (vn(t * 3, 4, 72) > 0.3) {
          p(45 + Math.cos(t) * r0, 45 + Math.sin(t) * r0, 1 + (q > 0.5), 1, 'rgba(120,70,40,.42)');
        }
        if (vn(t * 5, 6, 73) > 0.72) {
          p(45 + Math.cos(t) * (r0 - 3), 45 + Math.sin(t) * (r0 - 3), 2, 1, 'rgba(120,70,40,.25)');
        }
      }
    });
    put('nail', 12, 12, p => {
      p.disc(6, 7, 4, 'rgba(0,0,0,.5)');
      p.disc(6, 5, 4, '#3a3444');
      p.disc(6, 5, 3, '#8a8296');
      p(4, 3, 2, 2, '#d8d0e0');
    });
    put('canring', 50, 50, p => {
      for (let t = 0; t < 6.283; t += 0.01) {
        const g = Math.floor((t * 8) / 3.1416) % 2;
        const r = 22 + Math.sin(t * 8) * 1.2;
        if (!g) {
          p(25 + Math.cos(t) * r - 1.5, 25 + Math.sin(t) * r - 1.5, 4, 4, '#07060b');
        }
      }
      for (let t = 0; t < 6.283; t += 0.01) {
        const g = Math.floor((t * 8) / 3.1416) % 2;
        const r = 22 + Math.sin(t * 8) * 1.2;
        if (!g) p(25 + Math.cos(t) * r - 0.5, 25 + Math.sin(t) * r - 0.5, 2, 2, '#ffe2a0');
      }
    });
    put('pick', 58, 52, p => {
      for (const [c1, q] of [
        ['#07060b', 1],
        ['#fff6e4', 0],
      ]) {
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          const X = i ? 56 : 1;
          const Y = j ? 50 : 1;
          const s = i ? -1 : 1;
          const z = j ? -1 : 1;
          for (let k = 0; k < 11; k++) {
            p(X + s * k - q, Y - q, 1 + q * 2, 2 + q, c1);
            p(X - q, Y + z * k - q, 2 + q, 1 + q * 2, c1);
          }
        }
      }
    });
    put('lock', 14, 16, p => {
      p(3, 1, 8, 8, '#07060b');
      p(4, 2, 6, 6, '#a79fc0');
      p(5, 4, 4, 5, '#07060b');
      p(1, 6, 12, 10, '#07060b');
      p(2, 7, 10, 8, '#8a6428');
      p(2, 7, 10, 2, '#d9ae4e');
      p(6, 10, 2, 3, '#2a1620');
    });
    put('pin', 12, 14, p => {
      p(5, 8, 2, 5, '#5a5068');
      p.disc(6, 5, 4, '#6a1c22');
      p.disc(6, 5, 3, '#c4431f');
      p(4, 3, 2, 1, '#ffb08a');
    });
    put('jar', 34, 40, p => {
      p(8, 1, 18, 5, '#6a4430');
      p(8, 1, 18, 1, '#a8744a');
      p(9, 5, 16, 1, '#3a2228');
      p(6, 6, 22, 2, '#5a6a88');
      p(3, 9, 28, 29, '#0b0f1e');
      p(2, 11, 30, 25, '#0b0f1e');
      p(4, 9, 26, 1, '#6a7a9c');
      p(2, 12, 1, 23, '#4a5878');
      p(31, 12, 1, 23, '#2c3650');
      p(4, 38, 26, 1, '#38445f');
      p(5, 13, 2, 14, 'rgba(190,214,240,.5)');
      p(5, 29, 2, 3, 'rgba(190,214,240,.35)');
      p(4, 31, 26, 6, 'rgba(120,150,110,.16)');
    });
    put('log', 44, 44, p => {
      p.disc(22, 23, 21, '#0b0711');
      p.disc(22, 22, 20, '#3a2222');
      p.disc(22, 22, 18, '#8a5a38');
      p.disc(22, 22, 15, '#a8744a');
      p.disc(22, 22, 13, '#8a5a38');
      p.disc(22, 22, 12, '#b98452');
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39;
        const r = 16 + (i % 3);
        p(22 + Math.cos(a) * r, 22 + Math.sin(a) * r, 2, 1, '#5a3628');
      }
    });
    put('loglit', 44, 44, p => {
      p.disc(22, 23, 21, '#0b0711');
      p.disc(22, 22, 20, '#50191f');
      p.disc(22, 22, 18, '#b8481f');
      p.disc(22, 22, 15, '#ee7d2a');
      p.disc(22, 22, 13, '#c4511f');
      p.disc(22, 22, 12, '#f5a04a');
      for (let i = 0; i < 18; i++) {
        const a = i * 2.39;
        const r = 15 + (i % 4);
        p(22 + Math.cos(a) * r, 22 + Math.sin(a) * r, 2, 1, '#ffd98a');
      }
    });
    put('grate', 240, 260, (p, x, w, hh) => {
      p(0, 0, w, hh, '#0a0710');
      const br = (a, b, c1, d, i) => {
        const q = vn(i * 3.1, 2, 81);
        p(a, b, c1, d, '#0b0711');
        p(a, b, c1 - 1, d - 1, q > 0.6 ? '#4a3234' : q > 0.3 ? '#3c282c' : '#30202a');
        p(a, b, c1 - 1, 1, '#7a5244');
      };
      let i = 0;
      for (let y = 0; y < hh; y += 15) {
        for (const s of [0, w - 24]) br(s, y, 24, 15, i++);
      }
      for (let a = 0; a < 15; a++) {
        const t = (Math.PI * (a + 0.5)) / 15;
        const X = w / 2 - Math.cos(t) * 106;
        const Y = 44 - Math.sin(t) * 38;
        br(X - 13, Y - 10, 26, 20, i++);
      }
      for (let y = 0; y < hh; y++) {
        for (let X = 24; X < w - 24; X += 1) {
          const k = Math.max(0, (y - hh * 0.35) / (hh * 0.65)) * (1 - Math.abs(X - w / 2) / 150) * 0.62;
          if (k > BAY[(y & 3) * 4 + (X & 3)] && y > 40) p(X, y, 1, 1, k > 0.45 ? '#6a2a1c' : '#3a1618');
        }
      }
      for (let X = 32; X < w - 24; X += 22) {
        p(X, hh - 30, 5, 30, '#1a1622');
        p(X, hh - 30, 1, 30, '#4a4458');
      }
      p(24, hh - 34, w - 48, 6, '#2a2434');
      p(24, hh - 34, w - 48, 1, '#6a6078');
    });
    // three matches: unlit, lit, roaring
    G.paint(
      'u_match',
      26,
      34,
      3,
      (p, f) => {
        p.line(8, 32, 15, 14, '#c9a878', 2);
        p.line(9, 32, 16, 14, '#8a6a48', 1);
        if (f === 0) {
          p.ell(16, 11, 2.4, 3.4, '#7a2430');
          p(15, 9, 1, 2, '#b8485a');
        } else {
          p.ell(16, 12, 2, 3, '#1c1218');
          const s = f === 1 ? 1 : 1.75;
          const b = 13;
          p.ell(16, b - 4 * s, 3 * s, 5.4 * s, '#b8481f');
          p.ell(16, b - 3 * s, 2.3 * s, 4 * s, '#ee7d2a');
          p.ell(16, b - 2 * s, 1.4 * s, 2.6 * s, '#ffc861');
          p(15, b - 2, 2, 2, '#fff4d0');
          if (f === 2) {
            p(7, 4, 2, 2, '#ee7d2a');
            p(24, 7, 1, 2, '#ffc861');
            p(9, 9, 1, 1, '#ffc861');
            p(22, 1, 2, 2, '#b8481f');
          }
        }
      },
      { outline: false },
    );
  }
  /** a big bare hand-cut word you can press */
  const word = (txt, fn, o = {}) => {
    const b = btn([h('i.br'), wt(txt), o.sub ? h('small.ws', o.sub) : null], fn, {
      ...o,
      cls: 'w' + (o.cls ? ' ' + o.cls : ''),
      k: o.k || txt,
      label: o.label || txt + (o.sub ? ' ' + o.sub : ''),
    });
    b.style.cssText += `;--z:${o.z || 40};--r:${o.r == null ? rot(txt) : o.r + 'deg'};--in:${o.i || 0}`;
    return b;
  };
  const inkBtn = (txt, fn, o = {}) => btn(txt, fn, { ...o, cls: 'ink' + (o.cls ? ' ' + o.cls : '') });
  /** tally strokes: the only way anyone in Mantel ever counted anything */
  const ticks = (n, max) =>
    h(
      'span.ticks',
      { 'aria-hidden': 'true' },
      Array.from({ length: max }, (_, i) => h('i' + (i < n ? '.on' : '') + ((i + 1) % 5 === 0 ? '.x' : ''))),
    );
  const matchesUi = () =>
    h(
      'div.matches',
      { role: 'group', 'aria-label': 'Difficulty' },
      DIFF.map((d, i) =>
        btn(
          [pic('u_match', 1, { f: i }), h('span', d)],
          () => {
            setup.diff = G.save.diff = i;
            G.persist();
            if (i) G.sfx('fire');
            draw();
          },
          {
            cls: 'match',
            on: setup.diff === i,
            k: 'd' + i,
            label: d + '. ' + DBLURB[i],
            sfx: i ? 'page' : 'uiMove',
            title: DBLURB[i],
          },
        ),
      ),
    );
  let soot = 0;
  dom.addEventListener('focusin', e => lurch(e.target));
  dom.addEventListener('pointerover', e => {
    const b = e.target.closest && e.target.closest('.w');
    if (b && b !== soot) lurch(b);
  });
  /** soot kicked off a word as it catches */
  function lurch(b) {
    b = b.closest && b.closest('.w');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    soot = b;
    if (G.floor || calm()) return;
    const r = b.getBoundingClientRect();
    const q = G.view.scale;
    shards(r.left / q + 6, (r.bottom - r.height * 0.3) / q, 9, ['#ffc861', '#ee7d2a', '#4a3a40', '#2a1c24'], 70, {
      a: -0.6,
      arc: 1.8,
      h: (r.height / q) * 0.5,
      w: 14,
      life: 0.6,
    });
  }
  // ---------- shared pieces ----------
  const frame = (title, body, foot, o = {}) =>
    h(
      'div.screen.m-' + cur + (o.cls ? '.' + o.cls.replace(' ', '.') : ''),
      title ? h('div.diag', { 'aria-hidden': 'true' }) : null,
      h(
        'header',
        o.noBack
          ? null
          : btn(
              '←',
              () => {
                G.sfx('uiBack');
                ui.back();
              },
              { cls: 'back', label: 'Back', sfx: 'uiBack', k: 'back' },
            ),
        title ? h('h1', { 'aria-label': title }, wt(title)) : null,
        h('div.xtra', o.extra),
      ),
      h('div.body', o.body || {}, body),
      foot ? h('footer', foot) : null,
    );
  const emberChip = () => h('span.chip', { title: 'Embers' }, pic('u_ember', 1.5), wt(String(G.save.embers)));
  const seg = (opts, val, fn, o = {}) =>
    h(
      'div.seg',
      { role: 'group', 'aria-label': o.label },
      opts.map(([v, t]) =>
        btn(
          t,
          () => {
            fn(v);
            draw();
          },
          { on: v === val, k: (o.k || '') + v, sfx: 'uiMove' },
        ),
      ),
    );
  const plainInput = (o, fn, enter) => {
    const e = h('input', {
      type: 'text',
      autocomplete: 'off',
      autocapitalize: o.caps ? 'characters' : 'off',
      spellcheck: 'false',
      maxlength: o.max || 12,
      placeholder: o.ph,
      value: o.val,
      'data-k': o.k,
      'aria-label': o.label,
      cls: o.cls || '',
      oninput: ev => fn(ev.target.value, ev.target),
    });
    e.onenter = () => {
      e.blur();
      if (enter) enter();
    };
    return e;
  };
  const DBLURB = [
    'Gentler foes, slower shots, fewer embers.',
    'The descent as intended.',
    'Fast shots, double damage, more embers.',
  ];
  // ---------- hearth ----------
  /** the old twelve upgrades, kept so that saves from before the tree still count and the screen works without perks.js */
  const HEARTH = [
    ['warm', 'Warm Blood', 'u_n_warm', 2, [40, 110], 'maxHp', 1, r => `+${r} health`],
    ['sparks', 'Hotter Sparks', 'u_n_sparks', 4, [25, 50, 85, 130], 'dmg', 0.03, r => `+${r * 3}% damage`],
    ['head', 'Clear Head', 'u_n_head', 3, [30, 60, 100], 'cdr', -0.03, r => `Abilities recharge ${r * 3}% faster`],
    [
      'boots',
      'Broken-in Boots',
      'u_n_boots',
      3,
      [25, 50, 80],
      'speed',
      2,
      r => `+${(r * 2.5).toFixed(1).replace('.0', '')}% move speed`,
    ],
    ['bellows', 'Bellows', 'u_n_bellows', 3, [30, 60, 100], 'rate', 0.03, r => `+${r * 3}% attack speed`],
    ['heart', 'Stoked Heart', 'u_n_heart', 3, [30, 55, 90], 'ultGain', 0.06, r => `Ultimate charges ${r * 6}% faster`],
    [
      'quick',
      'Quick Step',
      'u_n_quick',
      3,
      [35, 65, 105],
      'dashCd',
      -0.04,
      r => `Dash ready ${(r * 0.04).toFixed(2)}s sooner`,
    ],
    ['keen', 'Keen Edge', 'u_n_keen', 3, [35, 65, 105], 'crit', 0.02, r => `+${r * 2}% critical chance`],
    ['change', 'Loose Change', 'u_n_change', 3, [25, 45, 75], '$gold', 12, r => `Start with ${r * 12} gold`],
    ['coals', 'Banked Coals', 'u_n_coals', 2, [90, 170], 'armor', 0.04, r => `${r * 4}% chance to shrug off 1 damage`],
    ['reach', 'Long Reach', 'u_n_reach', 2, [60, 120], 'range', 0.06, r => `+${r * 6}% range`],
    ['keep', 'Keepsake', 'u_n_keep', 1, [220], '$relic', 1, () => 'Start each run with a common relic'],
  ];
  const OLDT = HEARTH.map(([id, name, icon, max, cost, , , tx], i) => ({
    id,
    branch: 'hearth',
    kind: 'stat',
    name,
    desc: tx,
    max,
    cost,
    req: i > 2 ? [HEARTH[i - 3][0]] : [],
    x: i % 3,
    y: -((i / 3) | 0),
    icon,
  }));
  const OLDP = {
    buildMeta: s => {
      const m = { stats: {} };
      for (const [id, , , mx, , st, per] of HEARTH) {
        const r = Math.min(s.hearth[id] || 0, mx);
        if (!r) continue;
        if (st[0] === '$') {
          m[st.slice(1)] = r * per;
        } else {
          m.stats[st] = Math.round(per * r * 1000) / 1000;
        }
      }
      return m;
    },
    canBuy: (s, id) => {
      const n = OLDT.find(q => q.id === id);
      const r = s.hearth[id] || 0;
      return r >= n.max
        ? 'Fully kindled'
        : n.req.some(q => !s.hearth[q])
          ? 'Locked'
          : s.embers < n.cost[r]
            ? 'Not enough embers'
            : true;
    },
    buy: (s, id) => {
      if (OLDP.canBuy(s, id) !== true) return false;
      const n = OLDT.find(q => q.id === id);
      s.embers -= n.cost[s.hearth[id] || 0];
      s.hearth[id] = (s.hearth[id] || 0) + 1;
      return true;
    },
  };
  const newTree = () => !!(G.techTree && G.progress);
  const PG = () => (newTree() ? G.progress : OLDP);
  const asL = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const tree = () => (newTree() ? (Array.isArray(G.techTree) ? G.techTree : Object.values(G.techTree)) : OLDT);
  const nodeOf = id => tree().find(n => n.id === id);
  const rankN = n =>
    newTree() && PG().rank
      ? PG().rank(G.save, n.id)
      : Math.min(n.max || 1, +((newTree() ? G.save.tree || {} : G.save.hearth)[n.id] || 0));
  const rank = id => {
    const n = nodeOf(id);
    return n ? rankN(n) : 0;
  };
  const txt = (n, r) => {
    try {
      return String(typeof n.desc === 'function' ? n.desc(r) : n.desc || '');
    } catch (e) {
      return '';
    }
  };
  /** meta object handed to the run config for this machine's players */
  ui.meta = cls => {
    let m;
    try {
      m = PG().buildMeta(G.save, cls || pickDefault()) || {};
    } catch (e) {
      G.err('meta', e);
      m = {};
    }
    m.stats = m.stats || {};
    return m;
  };
  G.on('floor', f => {
    if (f.n !== 1 || G.run.loop || G.run.metaDone) return;
    G.run.metaDone = true;
    setTimeout(() => {
      if (!G.run || G.run.floorN !== 1) return;
      for (const p of G.locals()) {
        if (p.meta && p.meta.relic && G.rollRelic && Object.keys(G.relics).length) {
          try {
            const id = G.rollRelic(G.R, { rarity: 'common', luck: 0, exclude: p.relics, cls: p.cls });
            if (id) G.giveRelic(p, id);
          } catch (e) {
            G.err('keepsake', e);
          }
        }
      }
      if (G.isHost()) {
        for (const p of G.players) {
          if (p.meta && p.meta.gold) G.addGold(p.meta.gold, p);
        }
      }
    }, 3800);
  });
  /** everything the screen needs to know about a node */
  function nodeState(n) {
    const r = rankN(n),
      full = r >= (n.max || 1),
      cost = full ? 0 : asL(n.cost)[Math.min(r, asL(n.cost).length - 1)] || 0,
      need = asL(n.req).some(q => rank(q)) ? [] : asL(n.req) /* any one neighbour will do */,
      rival = asL(n.excl).find(q => q !== n.id && rank(q)),
      short = Math.max(0, cost - G.save.embers);
    let can = true;
    if (!full) {
      try {
        can = PG().canBuy(G.save, n.id);
      } catch (e) {
        can = 'Not yet';
      }
    }
    const st = full
      ? 'full'
      : rival && !r
        ? 'shut'
        : can === true
          ? 'can'
          : short && !(need.length && !r)
            ? 'poor'
            : 'locked';
    return { r, full, cost, need, rival, short, can, st };
  }
  const KIND = { stat: 'Kindling', perk: 'Perk', ability: 'New ability', pact: 'Pact' };
  const pactOn = n => {
    if (PG().pactOn) return PG().pactOn(G.save, n.id);
    const P = G.save.pacts || {};
    const k = n.perk || n.id;
    return Array.isArray(P) ? P.includes(k) || P.includes(n.id) : !!(P[n.id] || P[k]);
  };
  const pactSet = (n, v) => {
    const pg = PG();
    if (pg.toggle) {
      pg.toggle(G.save, n.id, v);
    } else {
      const P = (G.save.pacts = G.save.pacts || {});
      if (v) {
        P[n.id] = 1;
      } else {
        delete P[n.id];
      }
    }
    G.persist();
    pushMe();
  };
  /** a pact's text as [what it gives, what it takes] */
  const pactLines = (n, r = 1) => {
    const k = (G.perks || {})[n.perk || n.id] || {};
    const g = n.gain || k.gain;
    const c = n.price || n.pay || k.cost || k.price;
    if (g || c) return [g, c].map(q => (typeof q === 'function' ? q(r) : q || ''));
    const t = txt(n, r).split(/\s*(?:\||\n|; but |, but |\. But |\. (?=[A-Z−-]))\s*/i);
    return [t[0], t.slice(1).join(' ')];
  };
  let hTab = 'hearth';
  let hSel = {};
  let hSure = null;
  let hView = {};
  let burnt = null;
  const uPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2;
  /** node positions in css px; whatever units the tree is written in, the closest two end up a comfortable distance apart */
  const layC = {};
  function treeLay(b) {
    const u = uPx();
    const L = tree().filter(n => n.branch === b);
    const key = b + u + L.length + newTree();
    if (layC[key]) return layC[key];
    let mdx = 1e9;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    for (const a of L) {
      x0 = Math.min(x0, a.x);
      y0 = Math.min(y0, a.y);
      x1 = Math.max(x1, a.x);
      y1 = Math.max(y1, a.y);
      for (const c of L) {
        if (a !== c) mdx = Math.min(mdx, Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y) * 0.84));
      }
    }
    const k = L.length > 1 && mdx > 0 ? (62 * u) / mdx : 1;
    const pad = 46 * u;
    const P = {};
    for (const n of L) P[n.id] = [Math.round((n.x - x0) * k + pad), Math.round((n.y - y0) * k + pad)];
    if (
      L.filter(n => !asL(n.req).length).length > 1 &&
      x0 < 0 &&
      x1 > 0 &&
      y0 < 0 &&
      y1 > 0 &&
      !L.some(n => !n.x && !n.y)
    ) {
      P[''] = [Math.round(-x0 * k + pad), Math.round(-y0 * k + pad)];
    }
    // several roots round an empty middle: they all start from the fire itself
    return (layC[key] = { L, P, w: Math.round((x1 - x0) * k + pad * 2), h: Math.round((y1 - y0) * k + pad * 2.2), u });
  }
  /** branches: charred until the node above them is lit. t 0..1 = how far a fresh flame has run */
  function drawBranches(c, Y, t) {
    const x = c.getContext('2d');
    const p = G.pen(x);
    const u = Y.u;
    x.clearRect(0, 0, c.width, c.height);
    for (const n of Y.L) {
      for (const q of asL(n.req).length ? asL(n.req) : ['']) {
        const A = Y.P[q];
        const B = Y.P[n.id];
        if (!A || !B) continue;
        const on = rank(n.id) > 0 && (!nodeOf(q) || rank(q) > 0);
        const near = !on && (rank(q) > 0 || rank(n.id) > 0);
        const R = G.rng(q + n.id);
        const ax = A[0] / u;
        const ay = A[1] / u;
        const bx = B[0] / u;
        const by = B[1] / u;
        const len = Math.hypot(bx - ax, by - ay);
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const bow = R.range(-0.1, 0.1) * len;
        const ph = R.f() * 6;
        const run = on && burnt && burnt.id === n.id ? t : 1;
        for (let i = 0; i <= len; i++) {
          const k = i / len;
          const w = Math.sin(k * 3.14) * bow + Math.sin(k * 9 + ph) * 1.4;
          const X = ax + (bx - ax) * k + nx * w;
          const Yy = ay + (by - ay) * k + ny * w;
          const th = 5 - Math.abs(k - 0.1) * 1.6;
          const fire = on && k <= run;
          p(X - th / 2 - 1, Yy - th / 2 - 1, th + 2, th + 2, '#07060b');
          if (i % 13 === 6 && k > 0.15 && k < 0.85) {
            const s = R.f() < 0.5 ? -1 : 1;
            const l = R.i(4, 8);
            for (let j = 0; j < l; j++) {
              p(
                X + nx * s * j + ((bx - ax) / len) * j * 0.7,
                Yy + ny * s * j + ((by - ay) / len) * j * 0.7,
                2,
                2,
                fire ? '#b8481f' : near ? '#5a3628' : '#2c1a20',
              );
            }
          }
        }
        for (let i = 0; i <= len; i++) {
          const k = i / len;
          const w = Math.sin(k * 3.14) * bow + Math.sin(k * 9 + ph) * 1.4;
          const X = ax + (bx - ax) * k + nx * w;
          const Yy = ay + (by - ay) * k + ny * w;
          const th = 5 - Math.abs(k - 0.1) * 1.6;
          const fire = on && k <= run;
          const g = (i * 7 + ((ph * 9) | 0)) % 11;
          p(X - th / 2, Yy - th / 2, th, th, fire ? (g < 3 ? '#e8762a' : '#c4511f') : near ? '#8a5a38' : '#3a2428');
          if (fire) {
            p(X - th / 2 + 1, Yy - th / 2 + 1, th - 2, th - 2, g < 4 ? '#ffd98a' : '#ff9a3c');
          } else {
            p(X - th / 2, Yy - th / 2, th - 1, 1, near ? '#b98452' : '#543840');
          }
        }
      }
    }
  }
  /** fire on what is lit, at a dozen frames a second */
  function flames(Y) {
    const c = G.canvas(Math.ceil(Y.w / Y.u), Math.ceil(Y.h / Y.u));
    c.className = 'px fl';
    const P = [];
    let last = 0;
    const lit = Y.L.filter(n => rank(n.id) > 0);
    const O = Y.P[''];
    const emit = (x, y, big) => {
      if (P.length < 240) {
        P.push({
          x,
          y,
          vx: (Math.random() - 0.5) * (big ? 46 : 8),
          vy: -10 - Math.random() * (big ? 60 : 16),
          t: 0,
          l: 0.4 + Math.random() * (big ? 0.8 : 0.5),
          s: big ? 3 : Math.random() < 0.4 ? 3 : 2,
        });
      }
    };
    animate(c, (x, now) => {
      const dt = Math.min(0.1, now - (last || now));
      last = now;
      if (O && !calm()) {
        for (let i = 0; i < 2; i++) {
          if (Math.random() < dt * 26) {
            emit(O[0] / Y.u + (Math.random() - 0.5) * 22, O[1] / Y.u + 4 - Math.random() * 6);
          }
        }
      }
      if (!calm()) {
        for (const n of lit) {
          if (Math.random() < dt * 9) {
            emit(Y.P[n.id][0] / Y.u + (Math.random() - 0.5) * 26, Y.P[n.id][1] / Y.u - 6 + Math.random() * 8);
          }
        }
      }
      if (burnt && Y.P[burnt.id]) {
        const k = (now - (burnt.t0 = burnt.t0 || now)) / (burnt.run ? 0.45 : 0.01);
        if (k < 1) {
          drawBranches(burnt.br, Y, k);
          for (const q of asL(nodeOf(burnt.id).req).filter(q => rank(q))) {
            const A = Y.P[q];
            const B = Y.P[burnt.id];
            if (A && B) emit((A[0] + (B[0] - A[0]) * k) / Y.u, (A[1] + (B[1] - A[1]) * k) / Y.u, true);
          }
        } else if (!burnt.done) {
          burnt.done = 1;
          drawBranches(burnt.br, Y, 1);
          const [a, b] = Y.P[burnt.id];
          if (!calm()) {
            for (let i = 0; i < 60; i++) emit(a / Y.u, b / Y.u, true);
          }
          G.sfx('fire');
          const e = scr.querySelector('.nd.lighting');
          if (e) {
            e.classList.remove('lighting');
            e.classList.add('burnin');
          }
          burnt = null;
        }
      }
      for (const q of P) {
        q.t += dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        const k = q.t / q.l;
        x.fillStyle = k < 0.25 ? '#fff4d0' : k < 0.5 ? '#ffc861' : k < 0.75 ? '#ff8a2a' : '#a8371c';
        const s = k > 0.6 ? 1 : q.s;
        x.fillRect(Math.round(q.x), Math.round(q.y), s, s);
      }
      for (let i = P.length - 1; i >= 0; i--) {
        if (P[i].t > P[i].l) P.splice(i, 1);
      }
    });
    return c;
  }
  /** a window onto the tree: drag, wheel, pinch. Remembers where it was */
  function web(Y, view, kids) {
    const inn = h('div.webin', { style: `width:${Y.w}px;height:${Y.h}px` }, kids);
    const box = h('div.web', { 'aria-label': 'Upgrades. Drag to look around.' }, inn);
    const V = view;
    const pt = new Map();
    let mv = 0;
    let d0 = 0;
    let z0 = 1;
    const put = () => {
      const W = box.clientWidth;
      const Hh = box.clientHeight;
      const m = 60;
      if (W) {
        const lo = W - Y.w * V.z - m;
        const hi = m;
        V.x = lo > hi ? (W - Y.w * V.z) / 2 : clamp(V.x, lo, hi);
        const l2 = Hh - Y.h * V.z - m;
        V.y = l2 > hi ? (Hh - Y.h * V.z) / 2 : clamp(V.y, l2, hi);
      }
      inn.style.transform = `translate(${Math.round(V.x)}px,${Math.round(V.y)}px) scale(${V.z})`;
      box.classList.toggle('far', V.z < 0.62);
    };
    const zoomAt = (z, cx, cy) => {
      const q = clamp(z, Math.min(0.5, V.min || 0.5), 1.5) / V.z;
      V.x = cx - (cx - V.x) * q;
      V.y = cy - (cy - V.y) * q;
      V.z *= q;
      put();
    };
    const loc = e => {
      const r = box.getBoundingClientRect();
      const k = r.width / (box.clientWidth || 1) || 1;
      return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    };
    box.fit = id => {
      const W = box.clientWidth;
      const Hh = box.clientHeight;
      V.min = Math.min(1, W / Y.w, Hh / Y.h);
      if (V.z == null) {
        V.z = clamp(V.min, 0.72, 1);
        const q = Y.P[id] || [Y.w / 2, Y.h / 2];
        V.x = W / 2 - q[0] * V.z;
        V.y = Hh / 2 - q[1] * V.z;
      }
      put();
    };
    box.show = id => {
      const q = Y.P[id];
      if (!q || V.z == null) return;
      const W = box.clientWidth;
      const Hh = box.clientHeight;
      const m = Math.min(90, W / 4, Hh / 4);
      const X = q[0] * V.z + V.x;
      const Yy = q[1] * V.z + V.y;
      if (X < m) V.x += m - X;
      if (X > W - m) V.x -= X - W + m;
      if (Yy < m) V.y += m - Yy;
      if (Yy > Hh - m) V.y -= Yy - Hh + m;
      put();
    };
    box.zoom = d => zoomAt(V.z * (d > 0 ? 1.25 : 0.8), box.clientWidth / 2, box.clientHeight / 2);
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.zoomer')) return;
      pt.set(e.pointerId, loc(e));
      if (pt.size === 1) mv = 0;
      if (pt.size === 2) {
        const [a, b] = [...pt.values()];
        d0 = G.dist(...a, ...b);
        z0 = V.z;
      }
    });
    const move = e => {
      const o = pt.get(e.pointerId);
      if (!o) return;
      if (e.pointerType === 'mouse' && !e.buttons) {
        pt.delete(e.pointerId);
        return;
      }
      const n = loc(e);
      if (pt.size === 1) {
        mv += G.dist(...o, ...n);
        if (mv > 6) {
          V.x += n[0] - o[0];
          V.y += n[1] - o[1];
          put();
        }
      }
      pt.set(e.pointerId, n);
      if (pt.size === 2) {
        mv = 99;
        const [a, b] = [...pt.values()];
        zoomAt((z0 * G.dist(...a, ...b)) / (d0 || 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
    };
    const up = e => {
      pt.delete(e.pointerId);
    };
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    box.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') up(e);
    });
    box.addEventListener(
      'click',
      e => {
        if (mv > 6 && !e.target.closest('.zoomer')) {
          e.stopPropagation();
          e.preventDefault();
        }
        mv = 0;
      },
      true,
    );
    box.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        const [a, b] = loc(e);
        zoomAt(V.z * (e.deltaY < 0 ? 1.15 : 0.87), a, b);
      },
      { passive: false },
    );
    box.addEventListener('scroll', () => {
      box.scrollLeft = box.scrollTop = 0;
    });
    return box;
  }
  const hTabs = () =>
    [['hearth', 'Hearth']].concat(
      heroIds()
        .filter(id => tree().some(n => n.branch === id) || hero(id).variants)
        .map(id => [id, nick(id)]),
    );
  /** the slip under the tongs: what it is, what it does now, what it would do, and one thing to press */
  function slip(n) {
    if (!n) return scrap('hd', 'detail slip', h('p', 'Pick a branch to read it.'));
    const S = nodeState(n);
    const pact = n.kind === 'pact';
    const lines = [];
    if (pact) {
      const [g, c] = pactLines(n, Math.max(1, S.r));
      lines.push(h('p.gain', h('b', '+'), h('span', g)), c ? h('p.pay', h('b', '−'), h('span', c)) : null);
    } else if ((n.max || 1) === 1) {
      lines.push(h('p', txt(n, 1).replace(/\s*\(Equip as [^)]*\)\s*$/, '')));
    } else {
      lines.push(
        h(
          'dl.nx',
          h('dt', 'Now'),
          h('dd', S.r ? txt(n, S.r) : 'Nothing yet'),
          S.full ? null : [h('dt', S.r ? 'Next' : 'Get'), h('dd.up', txt(n, S.r + 1))],
        ),
      );
    }
    if (asL(n.excl).length && !S.r && !S.rival) {
      lines.push(
        h(
          'p.sm',
          'One or the other: this shuts ' +
            asL(n.excl)
              .filter(q => q !== n.id)
              .map(q => (nodeOf(q) || {}).name)
              .filter(Boolean)
              .join(' and ') +
            '.',
        ),
      );
    }
    const jump = q => {
      const m = nodeOf(q);
      return btn(
        (m || {}).name || q,
        () => {
          if (m.branch !== hTab) hTab = m.branch;
          hSel[hTab] = q;
          draw();
          const w = scr.querySelector('.web');
          if (w) w.show(q);
        },
        { cls: 'ink jump', k: 'j' + q, sfx: 'uiMove' },
      );
    };
    let act;
    const price = S.full
      ? null
      : h(
          'p.price' + (S.short ? '.poor' : ''),
          pic('u_ember', 1.5),
          wt(String(S.cost)),
          h('span', 'You have ' + G.save.embers),
        );
    if (S.st === 'full') {
      act = pact ? null : h('p.done', wt(n.kind === 'ability' ? 'Learned' : 'Fully kindled'));
    } else if (S.st === 'shut') {
      act = h('p.why', 'You chose ', h('b', (nodeOf(S.rival) || {}).name || 'the other'), ' instead.');
    } else if (S.st === 'locked') {
      act = h(
        'div.why',
        S.need.length
          ? [S.need.length > 1 ? 'Kindle one of these first:' : 'Kindle first:', S.need.map(jump)]
          : h('span', typeof S.can === 'string' ? S.can : 'Not yet'),
      );
    } else {
      const sure = hSure === n.id;
      act = btn(
        S.short
          ? `Not enough: ${S.short} more`
          : sure
            ? 'Press again: ' + S.cost
            : pact
              ? 'Sign for ' + S.cost
              : 'Kindle for ' + S.cost,
        () => buyNode(n),
        {
          cls: 'go' + (sure ? ' sure' : ''),
          off: !!S.short,
          k: 'buy',
          sfx: 'uiMove',
          label: S.short ? `Not enough embers. ${S.short} more needed` : 'Kindle for ' + S.cost + ' embers',
        },
      );
    }
    const sw =
      pact && S.r
        ? (() => {
            const on = pactOn(n);
            return btn(
              [h('i.sw' + (on ? '.on' : '')), on ? 'Pact is on' : 'Pact is off'],
              () => {
                pactSet(n, !on);
                G.sfx(on ? 'uiBack' : 'fire');
                draw();
              },
              { cls: 'pactsw' + (on ? ' on' : ''), on, k: 'pact', sfx: 'uiMove' },
            );
          })()
        : null;
    const eq =
      n.ability && S.r
        ? (() => {
            const on = equipped(n.branch, n.ability.slot) === n.ability.id;
            return on
              ? h('p.why', 'In use.')
              : btn(
                  'Use this',
                  () => {
                    equip(n.branch, n.ability.slot, n.ability.id);
                    draw();
                  },
                  { cls: 'ink', k: 'use' },
                );
          })()
        : null;
    const last = asL(n.cost)[S.r - 1];
    const back =
      S.r && PG().canRefund && PG().canRefund(G.save, n.id)
        ? btn(
            `Put ${(n.max || 1) > 1 ? 'one ' : ''}out, get ${last} back`,
            () => {
              PG().refund(G.save, n.id);
              G.persist();
              pushMe();
              G.sfx('steam');
              hSure = null;
              draw();
            },
            { cls: 'ink back2', k: 'refund', sfx: 'uiMove' },
          )
        : null;
    return scrap(
      'hd',
      'detail slip',
      h(
        'div.sc',
        h(
          'p.kind',
          n.ability
            ? `New ${SLOTN[n.ability.slot].toLowerCase()}, in place of ${((n.ability.slot === 'fire' ? hero(n.branch).primary : hero(n.branch)[n.ability.slot]) || {}).name}`
            : KIND[n.kind] || '',
          (n.max || 1) > 1 ? ` · ${S.r} of ${n.max}` : '',
        ),
        h('h2.nm', wt(n.name)),
        lines,
      ),
      h('div.act', price, act, sw, eq, back),
    );
  }
  function buyNode(n) {
    const S = nodeState(n);
    if (S.st !== 'can') return G.sfx('deny');
    if (S.cost > 100 && hSure !== n.id) {
      hSure = n.id;
      draw();
      return;
    }
    hSure = null;
    const was = S.r;
    let ok = false;
    try {
      ok = PG().buy(G.save, n.id);
    } catch (e) {
      G.err('buy', e);
    }
    if (ok === false || typeof ok === 'string') return G.sfx('deny');
    if (n.kind === 'ability' && n.ability && !was) equip(n.branch, n.ability.slot, n.ability.id, true);
    if (n.kind === 'pact' && !was && !pactOn(n)) pactSet(n, true);
    G.persist();
    pushMe();
    G.sfx('buy');
    G.sfx('ember');
    burnt = { id: n.id, run: !was && asL(n.req).length > 0 };
    draw();
  }
  screens.hearth = {
    view(a) {
      if (a && a.tab) {
        hTab = a.tab;
        if (a.id) hSel[hTab] = a.id;
        arg = null;
      }
      const T = hTabs();
      if (!T.some(t => t[0] === hTab)) hTab = 'hearth';
      const Y = treeLay(hTab);
      const first = Y.L.find(n => nodeState(n).st === 'can') || Y.L[0];
      if (!nodeOf(hSel[hTab]) || !Y.P[hSel[hTab]]) hSel[hTab] = first && first.id;
      const sel = nodeOf(hSel[hTab]);
      const node = n => {
        const S = nodeState(n);
        const on = hSel[hTab] === n.id;
        const off = n.kind === 'pact' && S.r && !pactOn(n);
        const light = burnt && burnt.id === n.id && burnt.run;
        const [X, Yy] = Y.P[n.id];
        const say = {
          full: 'fully kindled',
          can: `${S.cost} embers, you can afford it`,
          poor: `${S.cost} embers, ${S.short} short`,
          locked: 'locked',
          shut: 'closed by another choice',
        }[S.st];
        const pick = () => {
          if (hSel[hTab] === n.id) return;
          hSel[hTab] = n.id;
          hSure = null;
          if (loOpen) {
            loOpen = null;
            draw();
            return;
          }
          scr.querySelectorAll('.node[aria-pressed=true]').forEach(e => e.setAttribute('aria-pressed', 'false'));
          b.setAttribute('aria-pressed', 'true');
          const o = scr.querySelector('.slipw');
          if (o) o.replaceChildren(slip(n));
        };
        const b = btn(
          [pic(iconOf(n.icon) || 'u_ember', n.kind === 'ability' ? 1.5 : 1.25)],
          () => {
            pick();
            const w = scr.querySelector('.web');
            if (w) w.show(n.id);
          },
          {
            cls: 'node',
            on,
            k: 'n_' + n.id,
            label: `${n.name}, ${KIND[n.kind] || ''}, rank ${S.r} of ${n.max || 1}, ${say}`,
            sfx: 'uiMove',
          },
        );
        b.addEventListener('focus', () => {
          if (dom.classList.contains('nav')) {
            pick();
            const w = scr.querySelector('.web');
            if (w) w.show(n.id);
          }
        });
        return h(
          `div.nd.k-${n.kind || 'stat'}.s-${S.st}` +
            (S.r ? '.lit' : '') +
            (off ? '.off' : '') +
            (light ? '.lighting' : ''),
          { style: `left:${X}px;top:${Yy}px;--r:${rot(n.id, -9, 9)}` },
          b,
          S.st === 'can' || S.st === 'poor'
            ? h('span.tagp', pic('u_ember', 0.75), String(S.cost))
            : S.st === 'locked'
              ? h('i.lock')
              : S.st === 'full'
                ? h('i.star', '★')
                : null,
          (n.max || 1) > 1
            ? h(
                'span.pips',
                Array.from({ length: n.max }, (_, k) => h('i' + (k < S.r ? '.on' : ''))),
              )
            : null,
          h('span.nn', n.name),
        );
      };
      const br = G.canvas(Math.ceil(Y.w / Y.u), Math.ceil(Y.h / Y.u));
      br.className = 'px fl';
      if (burnt) burnt.br = br;
      drawBranches(br, Y, burnt && burnt.run ? 0 : 1);
      const V = (hView[hTab] = hView[hTab] || {});
      const w = web(Y, V, [
        br,
        flames(Y),
        Y.P[''] ? h('div.core', { style: `left:${Y.P[''][0]}px;top:${Y.P[''][1]}px` }, pic('u_ember', 4)) : null,
        Y.L.map(node),
      ]);
      w.append(
        h(
          'div.zoomer',
          btn('−', () => w.zoom(-1), { cls: 'mini', k: 'z-', label: 'Zoom out', sfx: 'uiMove' }),
          btn('+', () => w.zoom(1), { cls: 'mini', k: 'z+', label: 'Zoom in', sfx: 'uiMove' }),
        ),
        h(
          'div.legend',
          { 'aria-hidden': 'true' },
          h('span.l1', 'Burning'),
          h('span.l2', 'Can kindle'),
          h('span.l3', 'Too dear'),
          h('span.l4', 'Locked'),
        ),
      );
      const id0 = hSel[hTab];
      requestAnimationFrame(() => {
        if (w.isConnected) {
          w.fit(id0);
        }
      });
      setTimeout(() => {
        const o = document.querySelector('.htab[aria-pressed=true]');
        if (o) {
          o.parentElement.scrollLeft = o.offsetLeft - o.parentElement.clientWidth / 2 + o.offsetWidth / 2;
        }
      }, 0);
      return frame(
        'The Hearth',
        [
          h(
            'div.htabs',
            { role: 'group', 'aria-label': 'Branches' },
            T.map(([id, t]) =>
              btn(
                [id === 'hearth' ? pic('u_ember', 2) : portrait(id, 0.75), h('span', t)],
                () => {
                  hTab = id;
                  hSure = null;
                  draw();
                },
                { cls: 'htab', on: id === hTab, k: 'ht_' + id, sfx: 'page', label: t },
              ),
            ),
          ),
          w,
          h(
            'div.hside' + (loOpen && hTab !== 'hearth' ? '.pick' : ''),
            hTab !== 'hearth' && hasVariants(hTab) ? loadBar(hTab) : null,
            h('div.slipw', slip(sel)),
          ),
        ],
        null,
        {
          extra: h(
            'span.chip.purse',
            { title: 'Embers', 'aria-label': G.save.embers + ' embers' },
            pic('u_ember', 2.5),
            wt(String(G.save.embers)),
          ),
        },
      );
    },
    pad(id, k) {
      if (k !== 'l' && k !== 'r' && k !== 'x' && k !== 'y') return false;
      if (k === 'x' || k === 'y') {
        const w = scr.querySelector('.web');
        if (w) w.zoom(k === 'y' ? 1 : -1);
        return true;
      }
      const T = hTabs().map(t => t[0]);
      hTab = T[(T.indexOf(hTab) + (k === 'l' ? T.length - 1 : 1)) % T.length];
      hSure = null;
      G.sfx('page');
      draw();
      const e = scr.querySelector('.node[aria-pressed=true]');
      if (e) e.focus({ preventScroll: true });
      return true;
    },
  };
  G.on('resize', () => {
    if (cur === 'hearth') {
      setTimeout(() => {
        if (cur === 'hearth') {
          hView = {};
          draw();
        }
      }, 60);
    }
  });
  // ---------- loadout ----------
  const SLOTN = { fire: 'Attack', a1: 'Ability 1', a2: 'Ability 2', ult: 'Ultimate' };
  const SLOTS = ['fire', 'a1', 'a2', 'ult'];
  const variantsOf = (cls, k) => (hero(cls).variants || {})[k] || {};
  const hasVariants = cls => SLOTS.some(k => Object.keys(variantsOf(cls, k)).length);
  const loadOf = cls => {
    let L = null;
    try {
      L = (PG().buildMeta(G.save, cls) || {}).load;
    } catch (e) {}
    return L || (G.save.load || {})[cls] || {};
  };
  const equipped = (cls, k) => {
    const v = loadOf(cls)[k];
    return v && variantsOf(cls, k)[v] ? v : null;
  };
  const teaches = (cls, k, v) =>
    tree().find(n => n.branch === cls && n.ability && n.ability.slot === k && n.ability.id === v);
  const knows = (cls, k, v) => {
    const n = teaches(cls, k, v);
    return !n || rankN(n) > 0;
  };
  function equip(cls, k, v, quiet) {
    const pg = PG();
    if (pg.equip) {
      pg.equip(G.save, cls, k, v);
    } else {
      const A = (G.save.load = G.save.load || {});
      const L = (A[cls] = A[cls] || {});
      if (v) {
        L[k] = v;
      } else {
        delete L[k];
      }
    }
    G.persist();
    pushMe();
    if (!quiet) G.sfx('stamp');
  }
  const kitOf = (cls, k) => {
    const v = equipped(cls, k);
    return v ? variantsOf(cls, k)[v] : k === 'fire' ? hero(cls).primary || {} : hero(cls)[k] || {};
  };
  let loOpen = null;
  /** everything one slot could hold: the standard one, what has been learned, and what is still waiting in the hearth */
  function choices(cls, k) {
    const now = equipped(cls, k);
    const std = k === 'fire' ? hero(cls).primary || {} : hero(cls)[k] || {};
    const row = (id, A) => {
      const ok = !id || knows(cls, k, id);
      const n = id && teaches(cls, k, id);
      const on = (id || null) === now;
      return btn(
        [
          iconOf(A.icon) ? pic(A.icon, 1.5) : h('span.nopic', '?'),
          h(
            'span.vt',
            h('b', A.name || id),
            h('span', A.desc || ''),
            ok ? null : h('em', n ? `Waiting at the Hearth, ${asL(n.cost)[0]} embers` : 'Not learned yet'),
          ),
        ],
        () => {
          if (ok) {
            equip(cls, k, id);
            draw();
          } else {
            ui.show('hearth', { tab: cls, id: n && n.id });
          }
        },
        {
          cls: 'variant' + (ok ? '' : ' unk'),
          on,
          k: 'v_' + k + id,
          sfx: ok ? 'uiMove' : 'page',
          label: `${A.name}. ${A.desc || ''} ${on ? 'In use' : ok ? 'Use this' : 'Locked. Open the Hearth'}`,
        },
      );
    };
    return h(
      'div.variants',
      row(null, std),
      Object.entries(variantsOf(cls, k))
        .filter(([id, A]) => A.name !== std.name)
        .map(([id, A]) => row(id, A)),
    );
  }
  const loadBar = cls =>
    h(
      'div.loadbar',
      h(
        'div.lslots',
        { role: 'group', 'aria-label': 'Loadout' },
        SLOTS.map(k => {
          const A = kitOf(cls, k);
          return btn(
            [iconOf(A.icon) ? pic(A.icon, 1.5) : '?', h('small', SLOTN[k])],
            () => {
              loOpen = loOpen === k ? null : k;
              draw();
            },
            {
              cls: 'lslot',
              on: loOpen === k,
              k: 'ls_' + k,
              sfx: 'uiMove',
              label: SLOTN[k] + ': ' + A.name + '. Change',
            },
          );
        }),
      ),
      loOpen ? scrap('lo', 'paper lopick', choices(cls, loOpen)) : null,
    );
  // ---------- hero picking ----------
  const setup = { cls: null, diff: G.save.diff, seed: '' };
  const pickDefault = () => {
    const ids = heroIds();
    if (!ids.includes(setup.cls)) setup.cls = ids.includes(G.save.cls) ? G.save.cls : ids[0];
    return setup.cls;
  };
  const nick = id => PE.heroes[id] || hero(id).name;
  /** who else has this hero ('' if nobody). No two players are ever the same one */
  const taken = (id, seat = 0) => {
    if (G.online()) {
      const L = G.net.lobby;
      const me = L && L.players.find(p => p.isMe);
      const q = L && L.players.find(p => p !== me && p.slot < 4 && p.cls === id);
      return q ? q.name || 'Wanderer' : '';
    }
    if (!couch.on) return '';
    const i = couch.s.findIndex((s, j) => s && j !== seat && s.cls === id);
    return i < 0 ? '' : 'P' + (i + 1);
  };
  const heroIn = seat => (couch.on && couch.s[seat || 0] ? couch.s[seat || 0].cls : pickDefault());
  /** put somebody in a hero's boots; false if they are taken */
  function setHero(id, seat = 0) {
    const by = taken(id, seat);
    if (by) {
      G.sfx('deny');
      ui.say(nick(id) + ' is with ' + by + '.');
      return false;
    }
    if (couch.on && couch.s[seat]) {
      couch.s[seat].cls = id;
    } else {
      setup.cls = G.save.cls = id;
      G.persist();
      if (G.online()) pushMe();
    }
    crowd();
    return true;
  }
  const heroTile = (id, on, fn, by = '') =>
    h(
      'div.post' + (on ? '.gone' : '') + (by ? '.taken' : ''),
      { style: `--r:${rot('p' + id, -5, 5)};--hc:${hero(id).color || C.ember}` },
      btn(
        [portrait(id, 1), wt(nick(id))],
        () => {
          if (!on) G.sfx('ribbon');
          fn(id);
        },
        {
          cls: 'hero',
          on,
          off: !!by,
          k: 'h_' + id,
          sfx: 'stamp',
          label:
            nick(id) +
            ', ' +
            hero(id).name +
            (hero(id).title ? ', ' + hero(id).title : '') +
            (by ? '. Taken by ' + by : ''),
        },
      ),
      by ? h('span.by', by) : null,
    );
  /** what the hero carries down. Slots that can hold something else open on a tap */
  function abil(id) {
    const d = hero(id);
    const S = inp.scheme;
    const tch = inp.touchOn || S === 'touch';
    const row = (a, k, tag, sl) => {
      if (!a || !a.name) return null;
      const can = sl && Object.keys(variantsOf(id, sl)).length;
      const open = can && loOpen === sl;
      return h(
        'li' + (open ? '.open' : ''),
        iconOf(a.icon) ? pic(a.icon, 1.5) : h('span.nopic', a.name[0]),
        h(
          'div',
          h('b', a.name),
          k ? h('small', k) : null,
          h('p', a.desc || ''),
          can
            ? btn(
                open ? 'Keep this' : 'Swap',
                () => {
                  loOpen = open ? null : sl;
                  draw();
                },
                {
                  cls: 'swap',
                  on: open,
                  k: 'sw_' + sl,
                  sfx: 'page',
                  label: (open ? 'Close choices for ' : 'Change ') + SLOTN[sl],
                },
              )
            : null,
          open ? choices(id, sl) : null,
        ),
      );
    };
    const L = k => (tch ? SLOTN[k] : inp.label(k, S) + ' · ' + SLOTN[k]);
    return h(
      'ul.abil',
      SLOTS.map(k => row(kitOf(id, k), L(k), null, k)),
      d.passive ? row({ ...d.passive, icon: d.passive.icon || 'u_ember' }, 'Passive') : null,
    );
  }
  const pace = v => clamp(Math.round((v - 67) / 5), 1, 5);
  function statRow(id) {
    const p = G.makePlayer({ id: 0, slot: 0, cls: id, local: false });
    const s = p.stats;
    const full = Math.ceil(s.maxHp / 2);
    return h(
      'div.stats',
      h(
        'span',
        { title: 'Health' },
        Array.from({ length: full }, (_, i) => pic('u_heart', 1, { f: i * 2 + 1 === s.maxHp ? 1 : 2 })),
      ),
      h(
        'span',
        { 'aria-label': 'Speed ' + pace(s.speed) + ' of 5' },
        'Speed ',
        h(
          'i.pace',
          { 'aria-hidden': 'true' },
          [1, 2, 3, 4, 5].map(i => h('i' + (i <= pace(s.speed) ? '.on' : ''))),
        ),
      ),
      h(
        'span',
        'Reach ',
        h(
          'b',
          { style: '' },
          (hero(id).botRange || 90) < 55 ? 'Close' : (hero(id).botRange || 90) < 100 ? 'Mid' : 'Long',
        ),
      ),
    );
  }
  /** the hero on a small stage, walking up and swinging. Runs the class's own attack inside a sandboxed little world */
  function heroShow(id) {
    const W = 58;
    const Hh = 40;
    const c = G.canvas(W, Hh);
    c.className = 'px';
    c.style.width = 'calc(var(--u)*116)';
    c.style.height = 'calc(var(--u)*80)';
    const p = G.makePlayer({ id: 'show', slot: 0, cls: id, local: false, meta: { load: { ...loadOf(id) } } });
    const d = hero(id);
    const F0 = G.kit(p, 'fire');
    const S = {
      bullets: [],
      strikes: [],
      parts: [],
      floats: [],
      time: 0,
      players: [p],
      net: null,
      sfx: () => {},
      minions: [],
      enemyList: [],
      objs: [],
      coros: [],
    };
    let last = 0;
    let ok = true;
    let t0 = 0;
    animate(c, (x, now) => {
      const dt = Math.min(0.05, now - (last || now));
      last = now;
      t0 += dt;
      const cyc = t0 % 4.6;
      const walk = cyc < 1.1;
      const go = cyc > 1.3 && cyc < 3.9;
      p.x = 18;
      p.y = 28;
      p.at = p.anim = t0;
      p.moving = walk;
      p.aim = -0.12 + Math.sin(t0 * 0.7) * 0.1;
      p.face = 1;
      p.input.fire = go;
      p.input.aim = p.aim;
      if (ok && !G.floor && !calm()) {
        const sv = {};
        for (const k in S) {
          sv[k] = G[k];
          G[k] = S[k];
        }
        p.local = true;
        try {
          S.time = G.time = G.time + dt;
          if (p.cd.fire > 0) p.cd.fire -= dt;
          if (go && p.cd.fire <= 0 && F0 && F0.fire) F0.fire(p);
          if (id === 'falconer' && d.loose && p.data.draw > 0) {
            p.data.draw += dt;
            if (p.data.draw >= 0.62) d.loose(p, false, 1);
          }
          for (const b of G.bullets) {
            b.t += dt;
            b.x += Math.cos(b.a) * b.s * dt;
            b.y += Math.sin(b.a) * b.s * dt;
            b.life -= dt;
          }
          G.bullets = G.bullets.filter(b => b.life > 0 && b.x < W + 20);
          for (const q of G.parts) {
            q.t += dt;
            q.x += (q.vx || 0) * dt;
            q.y += (q.vy || 0) * dt;
          }
          G.parts = G.parts.filter(q => q.t < q.life).slice(-60);
          G.strikes = [];
        } catch (e) {
          ok = false;
        }
        p.local = false;
        for (const k in S) {
          S[k] = G[k];
        }
        S.sfx = () => {};
        S.net = null;
        const T0 = S.time;
        x.fillStyle = 'rgba(6,4,14,.6)';
        G.pen(x).ell(18, 29, 8, 3, x.fillStyle);
        try {
          G.drawPlayerSprite(x, p, 18, 28, { flash: false });
          for (const b of S.bullets) {
            const K = G.bulletKinds[b.k];
            if (K) {
              G.draw(x, K.sprite, b.t * (K.fps || 8), b.x, b.y, {
                rot: K.orient ? b.a : K.spin ? b.t * K.spin : 0.0001,
                sx: b.sx || 1,
              });
            }
          }
          for (const q of S.parts) {
            const k = q.t / q.life;
            x.globalAlpha = 1 - k;
            if (q.shape === 'fn') {
              x.save();
              q.fn(x, q);
              x.restore();
            } else if (q.shape === 'ring') {
              x.strokeStyle = q.col;
              x.lineWidth = q.size || 1;
              x.beginPath();
              x.arc(q.x, q.y, G.lerp(q.r0, q.r1, k), 0, 6.29);
              x.stroke();
            } else if (q.shape === 'spr') {
              G.draw(x, q.spr, q.f || 0, q.x, q.y, { rot: q.rot || 0.0001 });
            } else {
              x.fillStyle = q.col;
              x.fillRect(Math.round(q.x), Math.round(q.y), q.size || 1, q.size || 1);
            }
            x.globalAlpha = 1;
          }
        } catch (e) {
          ok = false;
        }
        for (const k in sv) G[k] = sv[k];
        return;
      }
      x.fillStyle = 'rgba(6,4,14,.6)';
      G.pen(x).ell(18, 29, 8, 3, x.fillStyle);
      G.drawPlayerSprite(x, p, 18, 28);
    });
    return c;
  }
  const heroDetail = id =>
    h(
      'div.hd',
      { style: `--hc:${hero(id).color || C.ember}` },
      h('div.big', h('i.paint'), heroShow(id), h('h2.hname', { 'aria-label': nick(id) }, wt(nick(id)))),
      h('p.htitle', hero(id).name + ', ' + (hero(id).title || '')),
      statRow(id),
      scrap('ab' + id, 'paper', hero(id).blurb ? h('p.blurb', hero(id).blurb) : null, abil(id)),
    );
  const newSeed = () => {
    const A = 'BCDFGHJKLMNPRSTVWXZ';
    const B = 'AEIOU';
    let s = '';
    for (let i = 0; i < 6; i++) {
      const L = i % 2 ? B : A;
      s += L[Math.floor(Math.random() * L.length)];
    }
    return s;
  };
  function begin(cfg, map) {
    G.save.cls = pickDefault();
    inp.setMap(map || {});
    G.sfx('portal');
    G.startRun(cfg);
  }
  const soloGo = () =>
    begin({
      seed: setup.seed.trim().toUpperCase() || newSeed(),
      diff: setup.diff,
      players: [{ id: 1, peer: 'local', slot: 0, name: nick(pickDefault()), cls: setup.cls, meta: ui.meta(setup.cls) }],
    });
  screens.solo = {
    view(a) {
      const seat = (a && a.seat) || 0;
      const id = heroIn(seat);
      return frame(
        'Who goes?',
        [
          h(
            'div.heroes',
            heroIds().map(i =>
              heroTile(
                i,
                i === id,
                q => {
                  setHero(q, seat);
                  draw();
                },
                taken(i, seat),
              ),
            ),
          ),
          heroDetail(id),
        ],
        [btn('Right then', () => ui.back(), { cls: 'go', k: 'go', label: 'Back to the tavern as ' + nick(id) })],
        { cls: 'two' },
      );
    },
  };
  // ---------- shared-screen lobby ----------
  const couch = { s: [null, null, null, null], on: false };
  // on: these people are in the tavern together
  const cCount = () => couch.s.filter(Boolean).length;
  const allReady = () => cCount() > 0 && couch.s.every(s => !s || s.ready);
  function cJoin(dev) {
    if (couch.s.some(s => s && s.dev === dev)) return couch.s.findIndex(s => s && s.dev === dev);
    const i = couch.s.indexOf(null);
    if (i < 0) {
      G.sfx('deny');
      return -1;
    }
    const used = couch.s.filter(Boolean).map(s => s.cls);
    const ids = heroIds();
    couch.s[i] = { dev, cls: ids.find(x => !used.includes(x)) || ids[0], ready: false };
    G.sfx('relic');
    draw();
    return i;
  }
  function cAct(dev, a) {
    const i = couch.s.findIndex(s => s && s.dev === dev);
    if (i < 0) {
      if (a === 'ok') {
        cJoin(dev);
        return true;
      }
      return false;
    }
    const s = couch.s[i];
    const ids = heroIds();
    if ((a === 'left' || a === 'right') && !s.ready) {
      const d = a === 'left' ? ids.length - 1 : 1;
      let n = ids.indexOf(s.cls);
      do {
        n = (n + d) % ids.length;
      } while (couch.s.some(q => q && q !== s && q.cls === ids[n]));
      s.cls = ids[n];
      G.sfx('uiMove');
    } else if (a === 'ok') {
      if (s.ready && allReady()) {
        cStart();
        return true;
      }
      s.ready = true;
      G.sfx('uiOk');
    } else if (a === 'back') {
      G.sfx('uiBack');
      if (s.ready) {
        s.ready = false;
      } else {
        couch.s[i] = null;
      }
    } else {
      return false;
    }
    draw();
    return true;
  }
  /** everybody has a tag: into the tavern together */
  function cStart() {
    if (!allReady()) return G.sfx('deny');
    const L = couch.s.filter(Boolean);
    couch.s = [0, 1, 2, 3].map(i => L[i] || null);
    couch.on = L.length > 1;
    if (!couch.on) {
      setup.cls = G.save.cls = L[0].cls;
      G.persist();
    }
    G.sfx('door');
    ui.show('home');
  }
  const couchGo = () => {
    const map = {};
    const players = couch.s.filter(Boolean).map((s, i) => {
      map[i] = s.dev;
      return { id: i + 1, peer: 'local', slot: i, name: 'P' + (i + 1), cls: s.cls, meta: ui.meta(s.cls) };
    });
    begin({ seed: setup.seed.trim().toUpperCase() || newSeed(), diff: setup.diff, players }, map);
  };
  screens.couch = {
    view() {
      const card = (s, i) => {
        if (!s) {
          return h(
            'button.card.empty',
            {
              type: 'button',
              'data-k': 'c' + i,
              style: `--r:${rot('c' + i, -5, 5)};--n:'${i + 1}'`,
              onclick: () => cJoin(inp.touchOn || inp.scheme === 'touch' ? 'touch' : 'kbm'),
            },
            wt(String(i + 1)),
            h('span', 'Empty nail'),
            i === couch.s.indexOf(null) ? h('span.dim', inp.touchSeen ? 'Tap to join' : 'Click to join') : null,
          );
        }
        const d = hero(s.cls);
        return h(
          'div.card' + (s.ready ? '.ready' : ''),
          { style: `--pc:${col(i)};--r:${rot('c' + i, -4, 4)};--n:'${i + 1}'` },
          h(
            'div.ctop',
            h('b', 'P' + (i + 1)),
            h('small', inp.devName(s.dev)),
            btn(
              '✗',
              () => {
                couch.s[i] = null;
                draw();
              },
              { cls: 'mini', label: 'Leave', sfx: 'uiBack', k: 'x' + i },
            ),
          ),
          h(
            'div.cmid',
            btn('◀', () => cAct(s.dev, 'left'), {
              cls: 'mini',
              label: 'Previous hero',
              k: 'l' + i,
              sfx: 'uiMove',
              off: s.ready,
            }),
            h('div.cp', portrait(s.cls, 1.5)),
            btn('▶', () => cAct(s.dev, 'right'), {
              cls: 'mini',
              label: 'Next hero',
              k: 'r' + i,
              sfx: 'uiMove',
              off: s.ready,
            }),
          ),
          h('h2.nm', wt(nick(s.cls))),
          h('p.dim', d.name),
          h(
            'p.abn',
            ['a1', 'a2', 'ult']
              .map(k => kitOf(s.cls, k))
              .filter(a => a.name)
              .map(a => h('span', iconOf(a.icon) ? pic(a.icon, 1) : null, a.name)),
          ),
          btn(
            s.ready ? 'Ready ✓' : 'Ready up',
            () => {
              s.ready = !s.ready;
              draw();
            },
            { cls: 'rdy', on: s.ready, k: 'ok' + i },
          ),
        );
      };
      const pads = inp.padErr ? 'Gamepads are blocked on this page. Keyboards still work.' : null;
      return frame(
        'One couch',
        [
          h(
            'div.joinhelp',
            h('span', key('Space'), ' keyboard + mouse'),
            h('span', key('Enter'), ' arrow keys'),
            h('span', key('A'), ' each gamepad'),
            inp.touchSeen ? h('span', 'Tap a seat for touch') : null,
            pads ? h('span.dim', pads) : null,
          ),
          h('div.cards', couch.s.map(card)),
        ],
        [
          btn(cCount() ? (allReady() ? 'Go in' : 'Not ready') : 'Hang a tag', cStart, {
            cls: 'go',
            off: !allReady(),
            k: 'go',
          }),
        ],
      );
    },
    key(c) {
      const A = document.activeElement;
      const m = {
        Space: ['kbm', 'ok'],
        KeyA: ['kbm', 'left'],
        KeyD: ['kbm', 'right'],
        KeyQ: ['kbm', 'back'],
        Enter: ['kb2', 'ok'],
        ArrowLeft: ['kb2', 'left'],
        ArrowRight: ['kb2', 'right'],
        Backspace: ['kb2', 'back'],
      }[c];
      if (!m) return false;
      if (m[1] === 'back' && !couch.s.some(s => s && s.dev === m[0])) return false;
      cAct(m[0], m[1]);
      return true;
    },
    pad(id, k) {
      if (k === 'start') {
        if (allReady()) cStart();
        return true;
      }
      if (k === 'back' && !couch.s.some(s => s && s.dev === id)) return false;
      if (k === 'up' || k === 'down') return true;
      return cAct(id, k) || true;
    },
  };
  // ---------- online ----------
  const served = !!document.querySelector('meta[name="ember-server"]');
  const net = { busy: '', err: '', code: '', st: '', ready: false, attempt: 0 };
  const myName = () => (G.save.name || '').trim() || 'Wanderer';
  const pushMe = () => {
    if (G.net && G.net.setMe) {
      G.net.setMe({ name: myName(), cls: pickDefault(), ready: net.ready, meta: ui.meta() });
    }
  };
  async function doNet(role) {
    if (net.busy) return;
    const attempt = ++net.attempt;
    net.busy = role;
    net.err = net.st = '';
    draw();
    try {
      const code = net.code.trim() || (served && JoinCode.encode(location.hostname));
      await G.net[role]({ code, name: myName() });
      if (attempt !== net.attempt) return;
      net.busy = '';
      net.ready = false;
      net.publicIP = '';
      couch.on = false;
      pushMe();
      ui.show('home');
    } catch (e) {
      if (attempt !== net.attempt) return;
      net.busy = '';
      net.err = e.message || 'Could not connect. Check the join code.';
      G.sfx('deny');
      G.net.leave();
      draw();
    }
  }
  screens.online = {
    view() {
      const secure = location.protocol === 'https:';
      const input = plainInput(
        { ph: '7 characters', val: net.code, max: 32, caps: true, k: 'code', label: 'Join code', cls: 'joinCode' },
        v => {
          net.code = v;
        },
        () => doNet('join'),
      );
      input.disabled = !!net.busy;
      input.setAttribute('autocorrect', 'off');
      return frame('Direct connect', [
        h(
          'label.field',
          'Your name',
          plainInput({ ph: 'Wanderer', val: G.save.name, max: 12, k: 'name', label: 'Your name' }, v => {
            G.save.name = v;
            G.persist();
          }),
        ),
        h('label.server', h('span.chalk', 'Join code'), input),
        h(
          'div.connectButtons',
          btn('Host', () => doNet('host'), { cls: 'go', off: !!net.busy, k: 'host' }),
          btn('Join', () => doNet('join'), { cls: 'go', off: !!net.busy, k: 'join' }),
        ),
        net.err ? h('p.err', { role: 'alert' }, net.err) : net.busy ? h('p.dim', { role: 'status' }, net.st) : null,
        h(
          'p.chalk',
          'Choose Host to get a code for your public IP. Friends enter the code and choose Join. If the game is already running they watch, and join on the next run.',
        ),
        served
          ? null
          : h(
              'p.chalk.dim',
              secure
                ? 'Codes use a secure server on port 5000. For LAN play, open the HTTP address printed by the game server.'
                : 'Hosting here? Run node server.cjs in the game folder and leave the code blank. The server uses port 5000.',
            ),
      ]);
    },
    back() {
      net.attempt++;
      net.err = net.busy = '';
      G.net.leave();
    },
  };
  function serverPlate(code) {
    if (code === null) return h('p.chalk.dim', { role: 'status' }, 'Finding the server’s public IP…');
    if (!code) {
      const apply = () => {
        if (!G.net.setPublicIP((net.publicIP || '').trim())) ui.say('Enter a public IPv4 address.');
      };
      const ip = plainInput(
        { ph: 'Public IPv4', val: net.publicIP || '', max: 32, k: 'publicIP', label: 'Public IPv4' },
        v => {
          net.publicIP = v;
        },
        apply,
      );
      return h(
        'div',
        h('p.chalk.dim', 'Enter the server’s public IPv4 to make a code.'),
        h('div.serverPlate', ip, btn('Create', apply, { cls: 'mini', k: 'makeCode' })),
      );
    }
    const value = h('input.joinCode', {
      readonly: true,
      value: code,
      'aria-label': 'Join code',
      onclick: e => e.target.select(),
    });
    return h(
      'div.serverPlate',
      value,
      btn(
        net.copied ? 'Copied' : 'Copy',
        async () => {
          try {
            if (navigator.clipboard) {
              await navigator.clipboard.writeText(code);
            } else {
              value.select();
              if (!document.execCommand('copy')) throw Error();
            }
            net.copied = true;
            if (cur === 'door') draw();
            setTimeout(() => {
              net.copied = false;
              if (cur === 'door') draw();
            }, 1600);
          } catch {
            value.select();
            ui.say('Copy the selected code to share it.');
          }
        },
        { cls: 'mini wide', k: 'copy' },
      ),
    );
  }
  // ---------- the stairs: who is going, and how hard it should be ----------
  screens.door = {
    view() {
      const L = G.online() && G.net.lobby;
      const ps = L
        ? L.players.slice().sort((a, b) => a.slot - b.slot)
        : couch.on
          ? couch.s.filter(Boolean).map((s, i) => ({ slot: i, name: 'P' + (i + 1), cls: s.cls, isMe: false }))
          : [{ slot: 0, name: nick(pickDefault()), cls: pickDefault(), isMe: true }];
      const me = ps.find(p => p.isMe) || {};
      const host = !L || me.isHost;
      const play = ps.filter(p => p.slot < 4);
      const waiting = L ? play.filter(p => !p.isHost && !p.ready).length : 0;
      const row = p =>
        h(
          'li' + (p.isMe ? '.me' : ''),
          { style: `--pc:${col(p.slot)}` },
          h('span.pf', p.cls && G.classes[p.cls] ? portrait(p.cls, 1) : h('span.nopic', '?')),
          h(
            'div',
            h('b', p.name || 'Wanderer'),
            h(
              'small',
              (p.slot > 3 ? 'On the bench' : (L || couch.on ? nick(p.cls) + ', ' : '') + (hero(p.cls).name || '')) +
                (p.isHost ? ' · Host' : p.spectating && p.slot < 4 ? ' · Watching' : '') +
                (L && p.isMe ? ' · You' : ''),
            ),
          ),
          L
            ? h(
                'span.st' + (p.ready || p.isHost ? '.ok' : ''),
                p.isHost ? 'Host' : p.slot > 3 ? 'Watches' : p.ready ? 'Ready' : 'Not yet',
              )
            : null,
          !L || p.isMe || p.isHost ? null : kickBtn(p.peer, p.name || 'Wanderer'),
        );
      const go = () => {
        if (!L) return couch.on ? couchGo() : soloGo();
        inp.setMap({});
        G.net.start({ seed: setup.seed.trim().toUpperCase() || newSeed(), diff: setup.diff });
      };
      return frame(
        L ? 'The party' : 'The stairs',
        h(
          'div.lob',
          L
            ? [
                L.playing && !host
                  ? scrap('below', 'paper note', h('p', 'They are already on the way down. You join on the next run.'))
                  : me.slot > 3
                    ? h(
                        'p.chalk.warnt',
                        'Four are going already. You watch this one, and take the first seat that opens.',
                      )
                    : null,
                h('p.chalk', host ? 'Public join code' : 'Join code'),
                serverPlate(L.code),
              ]
            : null,
          h(
            'ul.plist',
            ps.map(row),
            L
              ? Array.from({ length: Math.max(0, 4 - play.length) }, () => h('li.free', h('span', 'Empty seat')))
              : null,
          ),
          L && net.st ? h('p.dim', net.st) : null,
          L || couch.on
            ? null
            : btn('Somebody else', () => ui.show('solo'), { k: 'who', cls: 'chalkb', label: 'Choose another hero' }),
        ),
        host
          ? [
              h(
                'div.opts',
                matchesUi(),
                plainInput({ ph: 'Seed', val: setup.seed, k: 'seed', label: 'Seed', caps: true, cls: 'seed' }, v => {
                  setup.seed = v;
                }),
              ),
              btn(waiting ? `Wait for ${waiting}` : 'Descend', go, { cls: 'go', off: waiting > 0, k: 'go' }),
            ]
          : me.slot > 3
            ? null
            : [
                btn(
                  net.ready ? 'Ready!' : 'Ready?',
                  () => {
                    net.ready = !net.ready;
                    pushMe();
                    draw();
                  },
                  { cls: 'go', on: net.ready, k: 'go' },
                ),
              ],
        { cls: 'stairs' },
      );
    },
  };
  /** the host has the last word on who is whom: if somebody was quicker, take the boots we were given */
  let netSig = '';
  G.on('net:lobby', L => {
    const me = L && L.players.find(p => p.isMe);
    if (atHome && me && me.slot < 4 && me.cls && me.cls !== pickDefault()) {
      const w = setup.cls;
      setup.cls = me.cls;
      ui.say(nick(w) + ' is taken. You are ' + nick(me.cls) + '.');
      pushMe();
      return;
    }
    if (!atHome || G.floor) return;
    const sig = JSON.stringify([L.code, L.playing, me && [me.slot, me.ready, me.cls]]);
    if (cur === 'door' || cur === 'solo' || cur === 'hall' || (sig !== netSig && cur === 'home')) {
      draw();
    } else {
      crowd();
    }
    netSig = sig;
  });
  G.on('net:here', (peer, d) => T.recv(peer, d));
  G.on('net:status', t => {
    net.st = String(t || '');
    if (cur === 'door' || cur === 'online') {
      draw();
    } else if (cur === 'home' && net.st) {
      ui.say(net.st);
    } else if (!cur && net.st) ui.toast(net.st);
  });
  G.on('net:closed', why => {
    net.busy = '';
    net.ready = false;
    if (cur === 'online' || cur === 'title') {
      if (why) net.err = String(why);
      draw();
      return;
    }
    if (G.floor || atHome) {
      if (G.floor && G.run) settle(false);
      toMenu();
      ui.show('closed', String(why || 'The connection to the room was lost.'));
    }
  });
  G.on('runEnd', () => {
    if (G.online() && !G.isHost() && !spect()) {
      net.ready = false;
      pushMe();
    }
  });
  G.on('floor', () => {
    if (cur && atHome && G.state === 'play' && cur !== 'end' && cur !== 'pause' && cur !== 'map') {
      ui.hideAll();
    }
  });
  screens.closed = {
    view: a =>
      frame(
        'The rope snapped',
        scrap('rope', 'paper note', h('p', a), h('p.dim', 'Embers you earned this run are kept.')),
        btn('Go home', () => ui.show('home'), { cls: 'go', k: 'go' }),
        { noBack: true, cls: 'small fit' },
      ),
    back() {
      ui.show('home');
      return false;
    },
  };
  // ---------- settings ----------
  let sayT = 0;
  ui.say = t => {
    let e = document.getElementById('say');
    if (!e) {
      e = h('div');
      e.id = 'say';
      e.setAttribute('role', 'status');
      dom.append(e);
    }
    e.textContent = t;
    e.className = 'on';
    clearTimeout(sayT);
    sayT = setTimeout(() => {
      e.className = '';
    }, 2600);
  };
  /** the crosshair as it will look, over the brightest and the darkest thing you will meet */
  const crossPrev = () => {
    const c = G.canvas(76, 38);
    const x = c.getContext('2d');
    const p = G.pen(x);
    p(0, 0, 38, 38, '#e8e4d0');
    p(38, 0, 38, 38, '#14101e');
    for (const X of [19, 57]) cross(p, X, 19, 0, G.settings.crossCol, 0);
    c.className = 'px';
    const u = crossUnit() / ui.zoom();
    c.style.width = 76 * u + 'px';
    c.style.height = 38 * u + 'px';
    return h('span.cprev', c);
  };
  screens.settings = {
    view() {
      const S = G.settings;
      const set = (k, v) => {
        S[k] = v;
        G.persist();
        if (G.setVolumes) G.setVolumes();
        if (k === 'zoom') G.resize();
        if (k === 'dev') G.dev.sync();
        inp.layout();
        draw();
      };
      const step = (nm, k, lo, hi, st, show) =>
        h(
          'div.row',
          h('span', nm),
          h(
            'div.step',
            btn('−', () => set(k, Math.max(lo, Math.round((S[k] - st) * 100) / 100)), {
              cls: 'mini',
              k: k + '-',
              label: nm + ' down',
              off: S[k] <= lo + 0.001,
              sfx: 'uiMove',
            }),
            h(
              'span.val',
              ticks(Math.round((S[k] - lo) / st), Math.round((hi - lo) / st)),
              show ? h('small', show(S[k])) : null,
            ),
            btn('+', () => set(k, Math.min(hi, Math.round((S[k] + st) * 100) / 100)), {
              cls: 'mini',
              k: k + '+',
              label: nm + ' up',
              off: S[k] >= hi - 0.001,
              sfx: 'uiMove',
            }),
          ),
        );
      const tog = (nm, k, sub) =>
        h(
          'div.row',
          h('span', nm, sub ? h('small', sub) : null),
          btn(S[k] ? '✓ yes' : 'no', () => set(k, !S[k]), {
            cls: 'tog',
            on: S[k],
            k,
            label: nm + ': ' + (S[k] ? 'on' : 'off'),
          }),
        );
      return frame(
        'Settings',
        scrap('ration', 'paper card2', h('p.stamp', 'Mantel Colliery · Ration Card · back'), [
          h('h2', 'Sound'),
          step('Music', 'music', 0, 1, 0.1),
          step('Effects', 'sfx', 0, 1, 0.1),
          h('h2', 'Picture'),
          step('Zoom', 'zoom', 0.8, 1.6, 0.2, v => Math.round(v * 100) + '%'),
          step('Screen shake', 'shake', 0, 1.5, 0.25),
          tog('Show hit dot', 'hitbox', 'Only this white dot can be hit'),
          tog('Minimap', 'minimap'),
          h('h2', 'Aiming'),
          h(
            'div.row',
            h('span', 'Crosshair', h('small', 'Size')),
            seg(
              [
                ['s', 'S'],
                ['m', 'M'],
                ['l', 'L'],
                ['xl', 'XL'],
              ],
              S.cross || 'l',
              v => {
                S.cross = v;
                G.persist();
              },
              { label: 'Crosshair size', k: 'cr_' },
            ),
          ),
          h(
            'div.row',
            h('span', 'Crosshair colour'),
            crossPrev(),
            h(
              'div.swat',
              { role: 'group', 'aria-label': 'Crosshair colour' },
              CCOL.map(([v, n]) =>
                btn(
                  h('i', { style: `background:${v}` }),
                  () => {
                    S.crossCol = v;
                    G.persist();
                    draw();
                  },
                  { cls: 'sw1', on: S.crossCol === v, k: 'cc' + v, label: n, sfx: 'uiMove', title: n },
                ),
              ),
            ),
          ),
          h(
            'div.row.tall',
            h(
              'span',
              'Placing abilities',
              h(
                'small',
                {
                  confirm: 'Press the key to aim, then click or press it again',
                  release: 'Hold the key to aim, let go to place',
                  quick: 'Goes off at once where you are aiming',
                }[S.cast || 'confirm'],
              ),
            ),
            seg(
              [
                ['confirm', 'Confirm'],
                ['release', 'Hold and release'],
                ['quick', 'Instant'],
              ],
              S.cast || 'confirm',
              v => {
                S.cast = v;
                G.persist();
              },
              { label: 'Placing abilities', k: 'cast_' },
            ),
          ),
          tog('Auto-aim', 'autoaim', 'For touch, gamepad and arrow keys'),
          tog('Auto-fire on touch', 'autofire', 'Shoots whenever a foe is in sight'),
          h('h2', 'Touch controls'),
          tog('Swap sides', 'swap', 'Move with the right thumb'),
          step('Button size', 'touchSize', 0.8, 1.3, 0.1, v => Math.round(v * 100) + '%'),
          h('h2', 'Developer'),
          tog(
            'Developer mode',
            'dev',
            `Press ${inp.label('dmgUp', 'kbm') || '?'} for more damage, ${inp.label('dmgDn', 'kbm') || '?'} for less. The map shows every room; click one to go there. Solo or host only`,
          ),
          h('h2', 'Saved progress'),
          h(
            'div.row',
            h('span', 'Erase embers, upgrades, codex and ledger'),
            btn(
              arg === 'sure' ? 'Really erase?' : 'Erase',
              () => {
                if (arg !== 'sure') {
                  arg = 'sure';
                  draw();
                  return;
                }
                arg = null;
                Object.assign(G.save, {
                  embers: 0,
                  hearth: {},
                  tree: {},
                  load: {},
                  pacts: {},
                  codex: { relics: {}, enemies: {} },
                  stats: { runs: 0, wins: 0, best: 0, kills: 0 },
                  seen: {},
                });
                G.persist();
                ui.say('Progress erased.');
                draw();
              },
              { cls: 'warn', k: 'erase' },
            ),
          ),
        ]),
      );
    },
  };
  // ---------- keys ----------
  let kT = null;
  let kWait = null;
  let kSay = '';
  let kReset = false;
  screens.keys = {
    view() {
      const t = kT || (inp.scheme === 'kb2' || inp.scheme === 'pad' ? inp.scheme : 'kbm');
      const wait = (a, i) => {
        kWait = [t, a, i];
        kReset = false;
        kSay = '';
        inp.capture(
          t === 'pad' ? 'pad' : 'key',
          code => {
            const nm = Object.fromEntries(inp.ACTS);
            const w = kWait;
            kWait = null;
            if (!code) {
              draw();
              return;
            }
            if (code === '!mod' || code === '!fn') {
              kSay =
                code === '!mod'
                  ? 'Ctrl, Alt and the system key belong to the browser. Pick another.'
                  : 'That key belongs to the browser. Pick another.';
              G.sfx('deny');
              draw();
              return;
            }
            const hit = inp.bind(w[0], w[1], w[2], code);
            const left = hit && inp.binds[hit.scheme][hit.act];
            kSay = hit
              ? `${inp.keyName(code, true)} was ${nm[hit.act]}${hit.scheme !== w[0] ? ' for the arrow player' : ''}. ${nm[hit.act]} is now ${left.length ? left.map(q => inp.keyName(q, true)).join(' or ') : 'without a key'}.`
              : `${nm[w[1]]} is now ${inp.binds[w[0]][w[1]].map(q => inp.keyName(q, true)).join(' or ')}.`;
            G.sfx('stamp');
            draw();
          },
          a === 'pause',
        );
        draw();
      };
      const cap = (a, i, c) => {
        const w = kWait && kWait[1] === a && kWait[2] === i;
        return h(
          'span.capw',
          btn(
            w ? 'Press…' : c ? inp.keyName(c, true) : '+',
            () => {
              if (w) {
                kWait = null;
                inp.capture(null);
                draw();
              } else {
                wait(a, i);
              }
            },
            {
              cls: 'cap' + (w ? ' wait' : '') + (c ? '' : ' none'),
              k: 'k' + a + i,
              sfx: 'uiMove',
              label: Object.fromEntries(inp.ACTS)[a] + ': ' + (c ? inp.keyName(c, true) + '. Change' : 'add a key'),
            },
          ),
          c && inp.binds[t][a].length > 1 && !w
            ? btn(
                '×',
                () => {
                  inp.unbind(t, a, i);
                  kSay = '';
                  draw();
                },
                { cls: 'capx', k: 'x' + a + i, label: 'Remove ' + inp.keyName(c, true), sfx: 'uiBack' },
              )
            : null,
        );
      };
      const rows = inp.ACTS.filter(([a]) => inp.binds[t][a] && (G.settings.dev || !/^dmg/.test(a))).map(([a, nm]) => {
        const L = inp.binds[t][a];
        return h(
          'div.krow' + (kWait && kWait[1] === a ? '.on' : '') + (L.length ? '' : '.bare'),
          h('span', nm),
          h(
            'div',
            L.map((c, i) => cap(a, i, c)),
            L.length < 2 ? cap(a, L.length, null) : null,
          ),
        );
      });
      const msg = kWait
        ? (t === 'pad'
            ? inp.pads.length
              ? 'Press a button on the gamepad.'
              : 'No gamepad found yet. Press any button on it.'
            : 'Press a key, a mouse button, or turn the wheel.') +
          (kWait[1] === 'pause' && t !== 'pad' ? '' : ' Esc to leave it.')
        : kSay ||
          (t === 'pad'
            ? 'The left stick always moves, the right stick always aims and attacks.'
            : t === 'kb2'
              ? 'A second player on the same keyboard. Aims by itself.'
              : 'Right click also calls off an ability you are placing.');
      return frame(
        'Keys',
        [
          seg(
            [
              ['kbm', 'Mouse + keys'],
              ['kb2', 'Arrow player'],
              ['pad', 'Gamepad'],
            ],
            t,
            v => {
              kT = v;
              kWait = null;
              kSay = '';
              kReset = false;
              inp.capture(null);
            },
            { label: 'Controls for', k: 'kt' },
          ),
          h('p.ksay' + (kWait ? '.wait' : ''), { role: 'status' }, msg),
          h('div.krows', rows),
        ],
        [
          btn(
            kReset ? 'Really put them all back?' : 'Back to the usual keys',
            () => {
              if (!kReset) {
                kReset = true;
                draw();
                return;
              }
              kReset = false;
              inp.resetBinds(t);
              kSay = 'All as it was.';
              draw();
            },
            { cls: 'chalkb', k: 'kreset', off: inp.isDefault(t) },
          ),
        ],
      );
    },
    back() {
      inp.capture(null);
      kWait = null;
    },
    pad(id, k) {
      if (kWait && k === 'back') {
        inp.capture(null);
        kWait = null;
        draw();
        return true;
      }
      return false;
    },
  };
  // ---------- how to play ----------
  let howT = null;
  screens.how = {
    view() {
      const t = howT || (inp.scheme === 'touch' ? 'touch' : inp.scheme);
      const K1 = (a, q = t) => inp.names(a, q).join(' or ') || '(no key)';
      const mv = q => {
        const L = ['up', 'lf', 'dn', 'rt'].map(a => inp.names(a, q)[0] || '?');
        return L.every(x => x.length === 1) ? L.join('') : L.join() === 'Up,Left,Down,Right' ? 'Arrows' : L.join(' ');
      };
      const put =
        {
          confirm: 'Shows where it will land. Click or press again to place it',
          release: 'Hold to aim, let go to place it',
          quick: 'Goes off where you aim',
        }[G.settings.cast] || '';
      const act = (q, x = {}) =>
        [
          ['fire', x.fire || 'Attack'],
          ['a1', 'First ability. ' + put],
          ['a2', 'Second ability'],
          ['ult', 'Ultimate, when the meter is full'],
          ['dash', 'Dash through danger and over pits'],
          ['use', 'Interact, or hold to revive'],
          ['map', 'Map and travel. Pick a room to go there'],
          ['pause', 'Pause, and what everyone carries'],
        ]
          .filter(([a]) => inp.binds[q][a])
          .map(([a, d]) => [K1(a, q), d]);
      const S = {
        kbm: [
          [mv('kbm'), 'Move'],
          ['Mouse', 'Aim'],
          ...act('kbm'),
          ...(G.settings.cast === 'quick' || inp.binds.kbm.fire.includes('Mouse2')
            ? []
            : [['Right click', 'While placing an ability: never mind']]),
        ],
        kb2: [[mv('kb2'), 'Move'], ...act('kb2', { fire: 'Attack, aims itself' })],
        pad: [
          ['Left stick', 'Move'],
          ['Right stick', 'Aim and attack'],
          ...act('pad', { fire: 'Attack, aims itself' }),
        ],
        touch: [
          ['Left thumb', 'Move. The stick appears where you touch'],
          ['Right thumb', 'Hold to fire at the nearest foe. Drag to aim yourself'],
          ['Buttons', 'Dash, two abilities and the ultimate, around the fire stick'],
          ['Abilities', 'Pull the button towards where it should land and let go. Back to the middle calls it off'],
          ['Hand button', 'Appears near things you can use. Hold it to revive a friend'],
          ['Minimap', 'Tap it for the full map. Pick a room to travel there'],
        ],
      };
      return frame('How it goes', [
        seg(
          [
            ['kbm', 'Mouse'],
            ['kb2', 'Arrows'],
            ['pad', 'Gamepad'],
            ['touch', 'Touch'],
          ],
          t,
          v => {
            howT = v;
          },
          { label: 'Controls for', k: 't' },
        ),
        t !== 'touch'
          ? btn(
              'Change these',
              () => {
                kT = t;
                ui.show('keys');
              },
              { cls: 'chalkb', k: 'chg' },
            )
          : null,
        h(
          'dl.keys',
          S[t].map(([a, b]) => [h('dt', a), h('dd', b)]),
        ),
        h('h2', 'Staying alive'),
        h(
          'ul.tips',
          [
            'Only the white dot on your hero can be hit. Squeeze through gaps.',
            'Dashing makes you untouchable for a moment.',
            'Red ground marks where a blow will land. Leave before it fills.',
            'Doors lock when a fight starts and open when it ends.',
            'Playing alone, your last spark revives you once per run.',
            'With friends, stand by a fallen ally and hold interact.',
          ].map(x => h('li', x)),
        ),
        h('h2', 'Going deeper'),
        h(
          'ul.tips',
          [
            'Four floors, each with a guardian. Themes change every run.',
            'Cracked walls break if you hit them. Some walls are not walls.',
            'Embers from every run buy permanent upgrades at the Hearth.',
            'Bosses may talk first. Answer with 1 or 2, or tap a reply. Attack to skip.',
          ].map(x => h('li', x)),
        ),
      ]);
    },
  };
  // ---------- codex ----------
  let cxT = 'relics';
  let cxS = null;
  const mobC = {};
  /** creature picture: drawn once on a big canvas, then cropped to its ink */
  function mob(id, max = 36) {
    let k = mobC[id];
    if (!k) {
      const d = G.enemies[id];
      const Z = 128;
      const c = G.canvas(Z, Z);
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingEnabled = false;
      const fake = {
        id: 1,
        type: id,
        x: Z / 2,
        y: Z / 2 + 12,
        dx: 0,
        dy: 0,
        hp: d.hp,
        maxHp: d.hp,
        r: d.r || 7,
        face: 1,
        anim: 0,
        at: 0.2,
        t: 0.5,
        aux: 0,
        aux2: 0,
        flags: 0,
        flash: 0,
        spawnT: 0,
        data: {},
        status: {},
      };
      try {
        if (d.draw) {
          x.save();
          d.draw(x, fake, {});
          x.restore();
        }
      } catch (e) {
        x.restore();
      }
      const box = () => {
        const q = x.getImageData(0, 0, Z, Z).data;
        let x0 = Z;
        let y0 = Z;
        let x1 = -1;
        let y1 = -1;
        let ink = 0;
        for (let i = 3, n = 0; i < q.length; i += 4, n++) {
          if (q[i] > 110) {
            ink++;
            const X = n % Z;
            const Y = (n / Z) | 0;
            if (X < x0) x0 = X;
            if (X > x1) x1 = X;
            if (Y < y0) y0 = Y;
            if (Y > y1) y1 = Y;
          }
        }
        return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1, ink / ((x1 - x0 + 1) * (y1 - y0 + 1))];
      };
      const fine = b => b && b[2] > 6 && b[3] > 9 && b[3] < 124 && b[4] > 0.25;
      let b = d.draw ? box() : null;
      if (d.boss && b) {
        let best = [b[4] > 0.28 ? b[2] * b[3] * b[4] : 0, 0, 0.2];
        for (let a = 1; a < 16; a++) {
          x.clearRect(0, 0, Z, Z);
          Object.assign(fake, { anim: a & 7, at: 0.6, t: 2, aux: a >> 3 });
          try {
            x.save();
            d.draw(x, fake, {});
          } catch (e) {}
          x.restore();
          const q = box();
          if (!q) continue;
          const ink = q[2] * q[3] * q[4];
          if (q[4] > 0.28 && q[2] < 112 && q[3] < 104 && ink > best[0] * 1.35) best = [ink, a, 0.6];
        }
        x.clearRect(0, 0, Z, Z);
        Object.assign(fake, { anim: best[1] & 7, at: best[2], t: 2, aux: best[1] >> 3 });
        try {
          x.save();
          d.draw(x, fake, {});
        } catch (e) {}
        x.restore();
        b = box();
        const sp = G.sprites[id];
        if (sp && (!b || sp.h > b[3] * 1.2) && sp.h < Z) {
          x.clearRect(0, 0, Z, Z);
          x.drawImage(sp.frames[0], 2, 2);
          b = box();
        }
      }
      for (let a = 1; a < 5 && d.draw && !fine(b); a++) {
        x.clearRect(0, 0, Z, Z);
        Object.assign(fake, { anim: a, at: 0.6, t: 2, aux: 1 });
        try {
          x.save();
          d.draw(x, fake, {});
        } catch (e) {}
        x.restore();
        b = box();
      }
      if (!b || b[2] < 5) {
        const a = d.anims && d.anims[0];
        if (a || d.sprite) {
          x.clearRect(0, 0, Z, Z);
          G.draw(x, a ? a.spr : d.sprite, 0, Z / 2, Z / 2);
          b = box();
        }
      }
      if (!b) return h('span', (d.name || '?')[0]);
      k = mobC[id] = G.canvas(b[2], b[3]);
      const im = x.getImageData(b[0], b[1], b[2], b[3]);
      for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0;
      k.getContext('2d').putImageData(im, 0, 0);
    }
    const m = Math.max(k.width, k.height);
    const s = m > max ? max / m : 1;
    const o = G.canvas(k.width, k.height);
    o.getContext('2d').drawImage(k, 0, 0);
    o.className = 'px';
    o.style.width = `calc(var(--u)*${k.width * s})`;
    o.style.height = `calc(var(--u)*${k.height * s})`;
    return o;
  }
  /** 30x24 head-and-shoulders cut from a creature's picture, for speech plates */
  const busts = {};
  ui.bust = id => {
    if (busts[id] !== undefined) return busts[id];
    if (!mobC[id]) mob(id);
    const k = mobC[id];
    if (!k) return (busts[id] = null);
    const W = 28;
    const Hh = 24;
    const q = k.getContext('2d').getImageData(0, 0, k.width, k.height).data;
    const row = y => {
      let q0 = 0;
      for (let x = 0; x < k.width; x++) {
        if (q[(y * k.width + x) * 4 + 3] > 0) q0++;
      }
      return q0;
    };
    let y0 = 0;
    while (y0 < k.height - Hh && row(y0) < Math.min(21, k.width * 0.34)) y0++;
    y0 = Math.max(0, y0 - (y0 > 12 ? 2 : y0));
    const lim = Math.min(k.height, y0 + 26);
    let sx = 0;
    let n = 0;
    for (let y = y0; y < lim; y++) {
      for (let x = 0; x < k.width; x++) {
        if (q[(y * k.width + x) * 4 + 3] > 0) {
          sx += x;
          n++;
        }
      }
    }
    const cx = n ? sx / n : k.width / 2;
    const c = G.canvas(W, Hh);
    c.getContext('2d').drawImage(
      k,
      Math.round(clamp(cx - W / 2, Math.min(0, (k.width - W) / 2), Math.max(0, k.width - W))) * -1,
      k.height < Hh ? Hh - k.height : 1 - y0,
    );
    return (busts[id] = c);
  };
  screens.codex = {
    view() {
      const cx = G.save.codex;
      const rel = Object.keys(G.relics).sort(
        (a, b) =>
          ['common', 'rare', 'epic', 'cursed', 'fused'].indexOf(G.relics[a].rarity) -
          ['common', 'rare', 'epic', 'cursed', 'fused'].indexOf(G.relics[b].rarity),
      );
      const en = Object.keys(G.enemies)
        .filter(k => !G.enemies[k].hideCodex)
        .sort(
          (a, b) =>
            (G.enemies[a].floor || 9) - (G.enemies[b].floor || 9) ||
            (G.enemies[a].boss ? 1 : 0) - (G.enemies[b].boss ? 1 : 0),
        );
      const th = Object.values(G.themes).sort((a, b) => a.floor - b.floor);
      let grid;
      let det = null;
      let n, tot;
      if (cxT === 'relics') {
        n = rel.filter(i => cx.relics[i]).length;
        tot = rel.length;
        const s = cx.relics[cxS] && G.relics[cxS];
        grid = h(
          'div.cx',
          rel.map(i =>
            btn(
              pic(G.relics[i].icon, 1.5, { dark: !cx.relics[i] }),
              () => {
                cxS = i;
                draw();
              },
              {
                cls: 'cell pinned' + (cx.relics[i] ? ' r-' + G.relics[i].rarity : ' unk'),
                on: cxS === i,
                k: 'r_' + i,
                sfx: 'uiMove',
                label: cx.relics[i] ? G.relics[i].name : 'Undiscovered relic',
              },
            ),
          ),
        );
        det = s
          ? [
              h(
                'div',
                h('h2.nm', wt(s.name)),
                h('p', s.desc),
                (s.stars || []).map((q, i) => h('p', h('b', '★'.repeat(i + 2) + ' '), q.desc)),
                s.from
                  ? h('p.dim', s.from.map(q => G.relics[q].name).join(' + '))
                  : known(cxS)
                    ? h('p.dim', 'Fuses with ' + G.relics[G.partnerOf(cxS)].name + ' at the forge')
                    : null,
                h('p.dim', (s.rarity || '') + ' · found ' + cx.relics[cxS] + '×'),
              ),
            ]
          : h(
              'p.dim',
              cxS && G.relics[cxS]
                ? G.relics[cxS].from && known(G.relics[cxS].from[0])
                  ? 'A fusion you have not forged yet: ' +
                    G.relics[cxS].from.map(q => G.relics[q].name).join(' + ') +
                    '.'
                  : G.relics[cxS].from
                    ? "A fusion nobody has shown you yet. Mossop's forge makes one relic out of two that belong together."
                    : 'Not found yet.'
                : 'Pick a relic to read about it.',
            );
      } else if (cxT === 'mobs') {
        n = en.filter(i => cx.enemies[i]).length;
        tot = en.length;
        const s = cx.enemies[cxS] && G.enemies[cxS];
        grid = h(
          'div.cx',
          en.map(i =>
            btn(
              cx.enemies[i] ? mob(i) : '?',
              () => {
                cxS = i;
                draw();
              },
              {
                cls: 'cell big jar' + (cx.enemies[i] ? '' : ' unk') + (G.enemies[i].boss ? ' boss' : ''),
                on: cxS === i,
                k: 'e_' + i,
                sfx: 'uiMove',
                label: cx.enemies[i] ? G.enemies[i].name : 'Unknown creature',
              },
            ),
          ),
        );
        det = s
          ? [
              h(
                'div',
                h('h2.nm', wt(s.name)),
                s.title ? h('p', s.title) : null,
                h('p.dim', `Floor ${s.floor || '?'} · bested ${cx.enemies[cxS]}×`),
              ),
            ]
          : h('p.dim', 'Defeat a creature to record it here.');
      } else {
        n = th.filter(t => G.save.seen['t_' + t.id]).length;
        tot = th.length;
        grid = h(
          'div.places',
          [1, 2, 3, 4, 5, 6].map(f => [
            h('h2', FLOORS[f]),
            th
              .filter(t => t.floor === f)
              .map(t =>
                G.save.seen['t_' + t.id]
                  ? h('p', h('b', t.name), h('small', t.subtitle || ''))
                  : h('p.dim', 'Undiscovered'),
              ),
          ]),
        );
      }
      const st = G.save.stats;
      return frame(
        'Specimens',
        [
          seg(
            [
              ['relics', 'Relics'],
              ['mobs', 'Creatures'],
              ['places', 'Places'],
            ],
            cxT,
            v => {
              cxT = v;
              cxS = null;
            },
            { label: 'Codex section', k: 't' },
          ),
          h('p.dim', `${n} of ${tot} discovered`),
          grid,
          cxT === 'places'
            ? h(
                'p.dim',
                `${st.runs} descent${st.runs === 1 ? '' : 's'} · ${st.wins} relit · deepest floor ${st.best || 0} · ${st.kills || 0} foes`,
              )
            : null,
        ],
        det ? scrap('cxd', 'detail', det) : null,
      );
    },
  };
  // ---------- title ----------
  screens.title = {
    view() {
      const go = (f, home) => () => {
        if (home) atHome = true;
        f();
      };
      return h(
        'div.tmenu',
        h('h1.sr', 'Emberdeep'),
        h(
          'div.tb',
          h('p.tagline', 'The Last Ember has gone out. Climb down and relight it.'),
          word('Play', () => ui.show('home'), { cls: 'go', k: 'play', z: 92, r: -5, i: 0 }),
          word(
            'Online co-op',
            go(() => ui.show('online'), 1),
            { k: 'online', z: 38, r: -3, i: 1 },
          ),
          word(
            'Couch co-op',
            go(() => ui.show('couch'), 1),
            { k: 'couch', z: 38, r: -2, i: 2 },
          ),
          h(
            'div.pair',
            btn('How to play', () => ui.show('how'), { k: 'how', cls: 'chalkb', style: '--r:1.5deg' }),
            btn('Settings', () => ui.show('settings'), { k: 'settings', cls: 'chalkb', style: '--r:-2deg' }),
          ),
        ),
      );
    },
  };
  // ---------- Hearthside: Nan's kitchen, between runs ----------
  let atHome = false;
  let tallySeen = false;
  let nanShown = '';
  /** gentle reveal, word by word */
  function nanWords(line) {
    if (nanShown === line || calm()) {
      nanShown = line;
      return line;
    }
    nanShown = line;
    let t = 0.25;
    return line.split(' ').map((w, i) => {
      if (talk) talk.until = performance.now() + t * 1000 + 250;
      const e = h('span.nw', { style: `animation-delay:${t.toFixed(2)}s` }, w + ' ');
      t += 0.07 + w.length * 0.009 + (/[.?!…]$/.test(w) ? 0.32 : /,$/.test(w) ? 0.14 : 0);
      return e;
    });
  }
  // The room itself is js/tavern.js. Here: who is in it, and what they say.
  /** tell the tavern who is about */
  function crowd() {
    const L = G.online() && G.net.lobby;
    const first = !T.men().length;
    T.sync(
      L
        ? L.players.map(p => ({
            key: p.peer,
            cls: p.slot < 4 ? p.cls : null,
            slot: p.slot,
            name: p.name || 'Wanderer',
            local: p.isMe,
            ready: p.ready && !p.isHost && !L.playing,
          }))
        : couch.on
          ? couch.s
              .filter(Boolean)
              .map((s, i) => ({ key: 'c' + i, cls: s.cls, slot: i, name: 'P' + (i + 1), local: true, dev: s.dev }))
          : [{ key: 'me', cls: pickDefault(), slot: 0, name: '', local: true }],
    );
    if (first) {
      T.enter(fromRun ? 'hearth' : 'table');
      fromRun = false;
      H.bloom = 0;
    }
  }
  let fromRun = false;
  G.on('runStart', () => {
    fromRun = true;
    talk = null;
    T.talking = null;
  });
  /** after a run: up the chimney, with the same people */
  function toTavern() {
    if (!G.online() || !G.net.lobby) return ui.toHome();
    E = null;
    G.floor = null;
    G.state = 'menu';
    G.players = [];
    H.title = null;
    net.ready = false;
    pushMe();
    ui.hideAll();
    ui.show('home');
  }
  const hush = () => {
    talk = null;
    T.talking = null;
  };
  /** opts: [label, fn, key, primary?]. A null fn just ends the conversation */
  function speak(who, name, line, opts) {
    talk = { who, name, line, opts, until: 0 };
    T.talking = who;
    inp.release();
    G.sfx('page');
    G.save.seen.tavern = 1;
    if (cur === 'home') {
      draw();
    } else {
      ui.show('home');
    }
  }
  const endTalk = () => {
    if (!talk) return;
    hush();
    inp.release();
    G.sfx('uiBack');
    draw();
  };
  const goTo = (n, a) => () => {
    hush();
    ui.show(n, a);
  };
  /** half-length picture of whoever is talking */
  function face(who) {
    if (G.classes[who]) return portrait(who, 1.5);
    const n = who === 'nan' ? 's_nan' : who === 'mossop' ? 'd_keeper' : 'tv_' + who;
    const s = G.sprites[n];
    if (!s) return null;
    const c = G.canvas(24, 24);
    const x = c.getContext('2d');
    const p = G.pen(x);
    p(0, 0, 24, 24, '#3a2430');
    p.disc(12, 11, 10, '#6a4038');
    x.drawImage(s.frames[0], who === 'mossop' ? 1 : Math.round(12 - s.w / 2), who === 'mossop' ? 2 : 4);
    c.className = 'px';
    c.style.width = c.style.height = 'calc(var(--u)*48)';
    return c;
  }
  function talkNan(more) {
    const l = PE.nan(more);
    T.heardNews();
    speak('nan', 'Nan', l, [
      ['Go on', () => talkNan(true), 'more', 1],
      ['The Hearth', goTo('hearth'), 'hearth'],
      ['Later, Nan', null, 'bye'],
    ]);
  }
  function talkTo(id, seat) {
    const f = PE.folk[id];
    const me = T.locals().find(a => a.slot === seat);
    const by = me && me.cls;
    const l = PE.line(id);
    const more = ['Go on', () => talkTo(id, seat), 'more', 1];
    const bye = ['Never mind', null, 'bye'];
    speak(
      id,
      f ? f.name : nick(id),
      l,
      f
        ? [more, bye]
        : [
            more,
            by
              ? [
                  'Play as ' + nick(id),
                  () => {
                    hush();
                    if (setHero(id, seat)) G.sfx('ribbon');
                    inp.release();
                    draw();
                  },
                  'swap',
                ]
              : null,
            bye,
          ],
    );
  }
  T.doorLabel = () => {
    const L = G.online() && G.net.lobby;
    const me = L && L.players.find(p => p.isMe);
    return me && !me.isHost
      ? me.slot > 3 || L.playing
        ? 'The stairs'
        : net.ready
          ? 'Not ready after all'
          : 'Ready to go down'
      : 'Descend';
  };
  /** somebody (a) used something (o) */
  T.onUse = (o, a) => {
    if (!ui.walking()) return;
    const L = G.online() && G.net.lobby;
    const me = L && L.players.find(p => p.isMe);
    const guest = me && !me.isHost;
    inp.release();
    if (!G.save.seen.tavern) {
      G.save.seen.tavern = 1;
      G.persist();
    }
    if (o.who) return talkTo(o.who, a.slot);
    if (o.id === 'nan') return talkNan();
    if (o.id === 'hearth') return ui.show('hearth');
    if (o.id === 'board') {
      return L
        ? ui.show('door')
        : speak('board', 'The notice board', 'WANTED: company on the stairs. Up to four at a time.', [
            ['Online co-op', goTo('online'), 'online', 1],
            ['Couch co-op', goTo('couch'), 'couch'],
            ['Never mind', null, 'bye'],
          ]);
    }
    if (o.id === 'coats') {
      return a.cls ? ui.show('solo', { seat: a.slot }) : ui.say('You get a coat when a seat opens.');
    }
    if (o.id === 'door') {
      if (!guest || me.slot > 3 || L.playing) {
        G.sfx('door');
        return ui.show('door');
      }
      net.ready = !net.ready;
      G.sfx(net.ready ? 'uiOk' : 'uiBack');
      T.say(a.key, net.ready ? 'Ready!' : 'Wait.', 1.6);
      pushMe();
      draw();
      return;
    }
    ui.show(o.id);
  };
  /** thumb button for whatever is in reach; the label follows you about */
  let actEl = null;
  function actBtn() {
    if (!actEl || !actEl.isConnected) return;
    const s = ui.walking() && inp.scheme === 'touch' ? T.nearLabel() : '';
    if (actEl.dataset.s !== s) {
      actEl.dataset.s = s;
      actEl.textContent = s;
      actEl.style.display = s ? '' : 'none';
    }
  }
  const walkHint = () =>
    inp.scheme === 'touch'
      ? 'Drag to walk. Tap people and things.'
      : inp.scheme === 'pad'
        ? `Stick to walk, ${inp.label('use', 'pad')} to use, ${inp.label('dash', 'pad')} to dash.`
        : `${['up', 'lf', 'dn', 'rt'].map(k => inp.label(k, 'kbm')).join(' ')} to walk, ${inp.label('use', 'kbm')} to use. Or click.`;
  const pickOpt = i => {
    const q = talk && talk.opts.filter(Boolean)[i];
    if (!q) return;
    if (q[3] && performance.now() < talk.until) {
      talk.until = 0;
      draw();
      return;
    }
    if (q[1]) {
      q[1]();
    } else {
      endTalk();
    }
  };
  const advance = () => {
    const a = document.activeElement;
    const i = dom.classList.contains('nav') && scr.contains(a) && a.dataset.o != null ? +a.dataset.o : 0;
    pickOpt(i);
  };
  screens.home = {
    view() {
      const L = G.online() && G.net.lobby;
      const q = talk;
      actEl = h('button.b.tact', { type: 'button', 'data-k': 'act', style: 'display:none', onclick: () => T.act() });
      return h(
        'div.home',
        h(
          'div.htop',
          btn('Menu', () => ui.show('hall'), { cls: 'chalkb', k: 'menu', sfx: 'page', style: '--r:-2deg' }),
          L
            ? btn(L.code ? 'Code ' + L.code : 'The party', () => ui.show('door'), {
                cls: 'chalkb',
                k: 'party',
                sfx: 'page',
                label: 'The party and the join code',
              })
            : null,
          emberChip(),
        ),
        q
          ? h(
              'div.talkw',
              h(
                'div.scrapw.talk',
                { style: '--r:-.5deg' },
                h(
                  'div.scrap',
                  { style: torn('talk', 4, 9) },
                  h('div.tface', { 'aria-hidden': 'true' }, face(q.who)),
                  h(
                    'div.tbody',
                    h('h2.tname', q.name),
                    h('p.sr', { role: 'status' }, q.line),
                    h('p.tline', { 'aria-hidden': 'true' }, nanWords(q.line)),
                    h(
                      'div.topt',
                      q.opts.filter(Boolean).map((o, i) => {
                        const b = btn(o[0], () => pickOpt(i), {
                          k: 't_' + o[2],
                          cls: o[3] ? 'main' : null,
                          sfx: 'uiMove',
                        });
                        b.dataset.o = i;
                        return b;
                      }),
                    ),
                  ),
                ),
              ),
            )
          : [G.save.seen.tavern ? null : h('p.whint.chalk', walkHint()), actEl],
      );
    },
    key(c) {
      if (!talk) return false;
      if (c === 'Escape' || c === 'Backspace') {
        endTalk();
        return true;
      }
      if (inp.isKey('use', c) || c === 'Enter' || c === 'Space') {
        advance();
        return true;
      }
      const d = /^(?:Digit|Numpad)([1-4])$/.exec(c);
      if (d) {
        pickOpt(+d[1] - 1);
        return true;
      }
      return false;
    },
    pad(id, k) {
      if (k === 'start') {
        hush();
        ui.show('hall');
        return true;
      }
      if (!talk) return true;
      if (k === 'ok' || k === 'x') {
        advance();
        return true;
      }
      if (k === 'back') {
        endTalk();
        return true;
      }
      return false;
    },
    back() {
      if (talk) {
        endTalk();
      } else {
        ui.show('hall');
      }
      return false;
    },
  };
  // ---------- the tavern menu: everything in the room for whoever would rather not walk ----------
  const toRoom = () => {
    stack = [['title', null]];
    open('home');
  };
  screens.hall = {
    view() {
      const L = G.online() && G.net.lobby;
      const me = L && L.players.find(p => p.isMe);
      const go = (t, f, k) => btn(t, f, { k, cls: 'chalkb', sfx: 'page' });
      return frame(
        PE.tavern,
        [
          h(
            'div.pbtn',
            word('Resume', toRoom, { cls: 'go', k: 'resume', z: 58, r: -4 }),
            word('Change keys', () => ui.show('keys'), { k: 'keys', z: 34, r: -2, i: 1 }),
            word('How to play', () => ui.show('how'), { k: 'how', z: 28, r: 1.5, i: 2 }),
            word('Settings', () => ui.show('settings'), { k: 'settings', z: 28, r: -1.5, i: 3 }),
            L
              ? btn(
                  'Leave the room',
                  () => {
                    G.net.leave();
                    net.ready = false;
                    toRoom();
                  },
                  { cls: 'warn chalkb', k: 'leave' },
                )
              : couch.on
                ? btn(
                    'Play alone',
                    () => {
                      couch.on = false;
                      toRoom();
                    },
                    { cls: 'warn chalkb', k: 'leave' },
                  )
                : null,
            btn(
              'Title screen',
              () => {
                if (G.online()) G.net.leave();
                net.ready = false;
                ui.show('title');
              },
              { cls: 'chalkb', k: 'title', sfx: 'uiBack' },
            ),
          ),
          h(
            'div',
            h('h2.chalk.ph', 'Straight to'),
            h(
              'div.hgrid',
              go(
                'Nan',
                () => {
                  toRoom();
                  talkNan();
                },
                'nan',
              ),
              go(L ? 'The party' : 'The stairs', () => ui.show('door'), 'door'),
              !me || me.slot < 4 ? go('Heroes', () => ui.show('solo', { seat: 0 }), 'heroes') : null,
              go('The Hearth', () => ui.show('hearth'), 'hearth'),
              go('Specimens', () => ui.show('codex'), 'codex'),
              L ? null : go('Online co-op', () => ui.show('online'), 'online'),
              L ? null : go('Couch co-op', () => ui.show('couch'), 'couch'),
            ),
          ),
        ],
        null,
        { cls: 'two', noBack: true },
      );
    },
    back() {
      toRoom();
      return false;
    },
  };
  ui.toHome = () => {
    toMenu();
    ui.show('home');
  };
  // ---------- the party: who carries what ----------
  const RARN = { common: 'Common', rare: 'Rare', epic: 'Epic', cursed: 'Cursed', fused: 'Fused' };
  const RARI = { common: '#7a2430', rare: '#24548a', epic: '#74349a', cursed: '#a8281f', fused: '#9a5a10' };
  let paSel = null;
  let paRel = {};
  let kickSure = null;
  /** stats against the same hero with nothing on: [key, label, kind]. up = bigger is better, inv = smaller is better, abs = already a chance, n = a plain count */
  const STATS = [
    ['dmg', 'Damage', 'up'],
    ['rate', 'Attack speed', 'up'],
    ['cdr', 'Ability recharge', 'inv'],
    ['ultGain', 'Ultimate charge', 'up'],
    ['crit', 'Critical chance', 'abs'],
    ['critMul', 'Critical damage', 'up'],
    ['speed', 'Move speed', 'up'],
    ['dashCd', 'Dash recharge', 'inv'],
    ['range', 'Range', 'up'],
    ['armor', 'Chance to shrug off a hit', 'abs'],
    ['lifesteal', 'Lifesteal', 'abs'],
    ['extraShots', 'Extra shots', 'n'],
    ['pierce', 'Shots pierce', 'n'],
    ['bounce', 'Shots bounce', 'n'],
    ['luck', 'Luck', 'n'],
  ];
  const baseOf = {};
  function statList(p) {
    const b = baseOf[p.cls] || (baseOf[p.cls] = G.makePlayer({ id: 0, slot: 0, cls: p.cls, local: false }).stats);
    const s = p.stats;
    return h(
      'dl.stt',
      STATS.map(([k, nm, how]) => {
        const a = b[k] || 0;
        const v = s[k] || 0;
        let t, d;
        if (how === 'abs') {
          t = Math.round(v * 100) + '%';
          d = v - a;
          if (!v && !a) return null;
        } else if (how === 'n') {
          if (v === a && !v) return null;
          t = (v > 0 ? '+' : '') + Math.round(v * 10) / 10;
          d = v - a;
        } else {
          d = how === 'inv' ? (v > 0 && a ? a / v - 1 : 0) : a ? v / a - 1 : 0;
          const q = Math.round(d * 100);
          t = q ? (q > 0 ? '+' : '') + q + '%' : '—';
          if (!q) d = 0;
        }
        return h('div' + (d > 0.001 ? '.up' : d < -0.001 ? '.dn' : ''), h('dt', nm), h('dd', t));
      }),
    );
  }
  const heartRow = p =>
    h(
      'span.hrts',
      { 'aria-label': `Health ${Math.ceil(p.hp)} of ${p.maxHp}` },
      Array.from({ length: Math.ceil(p.maxHp / 2) }, (_, i) =>
        pic('u_heart', 1, { f: clamp(Math.ceil(p.hp) - i * 2, 0, 2) }),
      ),
      p.shield > 0 ? Array.from({ length: Math.ceil(p.shield / 2) }, () => pic('u_shield', 1, { f: 1 })) : null,
    );
  /** two-step 'Send home' for hosts */
  const kickBtn = (peer, name) =>
    G.net && G.net.kick && G.isHost() && peer && peer !== G.net.myPeer
      ? btn(
          kickSure === peer ? 'Really?' : 'Send home',
          () => {
            if (kickSure !== peer) {
              kickSure = peer;
              draw();
              return;
            }
            kickSure = null;
            G.net.kick(peer);
            ui.say(name + ' was sent home.');
            draw();
          },
          { cls: 'warn kick', k: 'kick' + peer, label: 'Send ' + name + ' home', sfx: 'uiMove' },
        )
      : null;
  /** a recipe is known once this machine has held both halves (or carries one now, which the forge tells you anyway) */
  const known = id => {
    const cx = G.save.codex.relics;
    const q = G.partnerOf(id);
    return !!(q && cx[id] && cx[q]);
  };
  function relicGrid(p) {
    if (!p.relics.length) return h('p.dim', 'No relics yet.');
    const ids = G.shown(p);
    const lore = (id, n = G.lvOf(p, id)) => {
      const r = G.relics[id] || {};
      return [
        h('p', r.desc || ''),
        (r.stars || []).slice(0, Math.max(0, n - 1)).map((s, i) => h('p', h('b', '★'.repeat(i + 2) + ' '), s.desc)),
      ];
    };
    const out = h('div.rnote');
    const say = id => {
      paRel[p.id] = id;
      const r = G.relics[id] || {};
      out.replaceChildren(
        h(
          'p',
          h('b', { style: `color:${RARI[r.rarity] || ''}` }, r.name || id),
          h('small', RARN[r.rarity] || '', G.stars(G.lvOf(p, id))),
        ),
        ...lore(id).flat(2).filter(Boolean),
        ...(r.from || []).flatMap(q => [h('p', h('b', G.relics[q].name + G.stars(G.lvOf(p, q)))), ...lore(q).flat(2)]),
        ...(!r.from && G.partnerOf(id) && known(id)
          ? [h('p.dim', `Fuses with ${G.relics[G.partnerOf(id)].name}.`)]
          : []),
      );
      cells.forEach((e, i) => e.setAttribute('aria-pressed', String(ids[i] === id)));
    };
    const cells = ids.map(id => {
      const r = G.relics[id] || {};
      const b = btn(pic(r.icon, 1.5), () => say(id), {
        cls: 'cell pinned r-' + r.rarity,
        on: false,
        k: 'pr_' + p.id + id,
        sfx: 'uiMove',
        label: `${r.name}, ${RARN[r.rarity] || ''}. ${r.desc || ''}`,
      });
      b.addEventListener('pointerenter', () => say(id));
      b.addEventListener('focus', () => say(id));
      return b;
    });
    say(ids.includes(paRel[p.id]) ? paRel[p.id] : ids[ids.length - 1]);
    return [h('div.cx', cells), out];
  }
  function memberSheet(p) {
    const row = (k, A) =>
      A && A.name
        ? h(
            'li',
            iconOf(A.icon) ? pic(A.icon, 1.5) : h('span.nopic', A.name[0]),
            h(
              'div',
              h('b', A.name),
              h('small', SLOTN[k]),
              h('p', A.desc || ''),
              G.infusionOf(p, k) ? h('p', h('b', G.infusionOf(p, k).name + '. '), G.infusionOf(p, k).desc) : null,
            ),
          )
        : null;
    const pk = (p.meta && p.meta.perks) || {};
    const all = Object.keys(pk).filter(id => pk[id] > 0);
    const nd = id => tree().find(n => n.perk === id || n.id === id);
    const pacts = all.filter(id => (nd(id) || {}).kind === 'pact' || ((G.perks || {})[id] || {}).pact);
    const perks = all.filter(id => !pacts.includes(id));
    const nameP = id => (nd(id) || {}).name || ((G.perks || {})[id] || {}).name || id;
    const descP = id => {
      const n = nd(id);
      return n ? txt(n, pk[id]) : ((G.perks || {})[id] || {}).desc || '';
    };
    const d = hero(p.cls);
    return [
      h(
        'div.mhead',
        { style: `--pc:${col(p.slot)}` },
        portrait(p.cls, 1),
        h(
          'div',
          h('h2.nm', wt(G.players.length > 1 ? p.name : nick(p.cls))),
          h(
            'p',
            (G.players.length > 1 ? nick(p.cls) + ', ' : '') +
              d.name +
              (p.downed ? ' · down' : p.dead ? ' · fallen' : ''),
          ),
          heartRow(p),
          h('p', p.gold + ' gold'),
        ),
        p.local ? null : kickBtn(p.peer, p.name),
      ),
      h('h2', 'Carries'),
      h(
        'ul.abil',
        SLOTS.map(k => row(k, kit(p, k))),
        d.passive
          ? h(
              'li',
              pic(iconOf(d.passive.icon) || 'u_ember', 1.5),
              h('div', h('b', d.passive.name), h('small', 'Passive'), h('p', d.passive.desc || '')),
            )
          : null,
      ),
      h('h2', 'Relics'),
      relicGrid(p),
      h('h2', 'In numbers'),
      statList(p),
      pacts.length
        ? [
            h('h2', 'Pacts'),
            h(
              'ul.pks',
              pacts.map(id => {
                const n = nd(id);
                const [g, c] = n ? pactLines(n, pk[id]) : [descP(id), ''];
                return h(
                  'li',
                  h('b', nameP(id)),
                  h('p.gain', h('b', '+'), h('span', g)),
                  c ? h('p.pay', h('b', '−'), h('span', c)) : null,
                );
              }),
            ),
          ]
        : null,
      perks.length
        ? [
            h('h2', 'Kindled at the Hearth'),
            h(
              'ul.pks',
              perks.map(id => h('li', h('b', nameP(id), pk[id] > 1 ? ' ×' + pk[id] : ''), h('p', descP(id)))),
            ),
          ]
        : null,
    ];
  }
  function partyView() {
    const P = G.players;
    const me = G.locals()[0] || P[0];
    let p = P.find(q => q.id === paSel) || me;
    if (!p) return h('p', 'Nobody here.');
    return h(
      'div.party',
      P.length > 1
        ? h(
            'div.ptags',
            { role: 'group', 'aria-label': 'Party' },
            P.map(q =>
              btn(
                [h('i.pdot', { style: `background:${col(q.slot)}` }), portrait(q.cls, 0.75), h('span', q.name)],
                () => {
                  paSel = q.id;
                  kickSure = null;
                  draw();
                },
                { cls: 'ptag', on: q === p, k: 'pt' + q.id, sfx: 'page', label: q.name + ', ' + nick(q.cls) },
              ),
            ),
          )
        : null,
      scrap('party' + p.id, 'paper card2 sheet', memberSheet(p)),
    );
  }
  /** an open party sheet keeps up with a dungeon that has not stopped */
  let liveT = 0;
  let liveK = '';
  function liveSheet(dt) {
    if ((cur !== 'pause' && cur !== 'map') || (liveT -= dt) > 0) return;
    liveT = 0.4;
    const k =
      cur +
      mapTab +
      G.players
        .map(p =>
          [
            p.id,
            Math.ceil(p.hp),
            p.maxHp,
            p.shield | 0,
            p.downed,
            p.relics.length,
            p.gold,
            Object.values(p.infuse).join('.'),
          ].join(),
        )
        .join('|') +
      (cur === 'map'
        ? G.floor.rooms
            .map(
              r =>
                (r.seen ? 1 : 0) +
                r.state[0] +
                (r.visited ? 1 : 0) +
                (r.state === 'active'
                  ? G.locals()
                      .map(p => {
                        const q = G.friendIn(p, r);
                        return q ? q.id + (q.downed ? 'd' : '') : '';
                      })
                      .join()
                  : ''),
            )
            .join('') + G.locals().map(p => (G.roomAt(p.x, p.y) || {}).id)
        : '');
    if (liveK && liveK !== k) draw();
    liveK = k;
  }
  // ---------- the map ----------
  let mapTab = 'map';
  let mapSel = null;
  const ROOMN = {
    start: ['Way in', 'Where you came down.'],
    combat: ['Guarded room', 'Foes, and sometimes a chest.'],
    elite: ['Elite', 'A small boss with a big temper.'],
    puzzle: ['Puzzle', 'A reward for whoever works it out.'],
    treasure: ['Treasure', 'A chest nobody is guarding.'],
    shop: ["Mossop's shop", 'Relics and hearts for gold.'],
    shrine: ['Shrine', 'Offers a bargain.'],
    rest: ['Campfire', 'Heal, or sharpen up.'],
    secret: ['Secret room', 'Not on any other map.'],
    supersecret: ['Hidden room', 'Not on any other map.'],
    miniboss: ['Lesser guardian', 'A hard fight with a good prize.'],
    boss: ['The guardian', 'The way down is behind it.'],
  };
  const WASH = {
    boss: '#c4614e',
    miniboss: '#cf8a55',
    elite: '#d19a62',
    shop: '#d8b54a',
    treasure: '#cfa04e',
    shrine: '#a98ac0',
    puzzle: '#7fa6b8',
    rest: '#dc9a4e',
    secret: '#86ac7a',
    supersecret: '#86ac7a',
    start: '#d8c494',
    combat: '#d6bf92',
  };
  /** the floor inked on paper: 5 px to a tile, washes for what a room is, hatching where nobody has been yet */
  function inkMap(B) {
    const f = G.floor;
    const Q = 5;
    const c = G.canvas(B.w * Q, B.h * Q);
    const p = G.pen(c.getContext('2d'));
    const T = G.T;
    const at = (x, y) =>
      x < 0 || y < 0 || x >= f.w || y >= f.h || !(f.seen && f.seen[y * f.w + x]) ? 0 : f.tiles[y * f.w + x];
    const solid = t => !t || t === T.WALL || t === T.CRACK || t === T.ILLUS;
    const ink = '#3a2028';
    for (let y = B.y; y < B.y + B.h; y++) {
      for (let x = B.x; x < B.x + B.w; x++) {
        const t = at(x, y);
        const X = (x - B.x) * Q;
        const Y = (y - B.y) * Q;
        if (solid(t)) continue;
        const ri = f.roomAt[y * f.w + x];
        const r = ri >= 0 ? f.rooms[ri] : null;
        const been = !r || r.visited || r.state !== 'idle' || r.type === 'start';
        p(X, Y, Q, Q, t === T.PIT ? '#8a7258' : r ? WASH[r.type] || WASH.combat : '#c8b083');
        if (!been) {
          for (let i = 0; i < Q; i++) {
            if ((X + Y + i * 2) % 10 < 4) p(X + i, Y + ((X + i + Y) % 5), 1, 1, '#a08458');
          }
        }
        if (t === T.SHUT) p(X + 1, Y + 1, Q - 2, Q - 2, '#7a4a2c');
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (solid(at(x + dx, y + dy))) {
            p(
              X + (dx > 0 ? Q - 1 : dx < 0 ? -1 : 0),
              Y + (dy > 0 ? Q - 1 : dy < 0 ? -1 : 0),
              dx ? 2 : Q,
              dy ? 2 : Q,
              (x * 7 + y * 13) % 9 ? ink : '#6a4a44',
            );
          }
        }
      }
    }
    c.className = 'px mapink';
    return c;
  }
  const mapGo = r => {
    const L = G.locals();
    const a = L[0];
    if (!a) return;
    let ok = 'Not from here';
    const go = L.filter(p => {
      const v = G.canWarp ? G.canWarp(p, r) : 'Not from here';
      if (p === a || v === true) ok = ok === true ? true : v;
      return v === true;
    });
    if (!go.length) {
      G.sfx('deny');
      ui.say(ok);
      return;
    }
    resume();
    for (const p of go) G.warp(p, r);
  };
  function mapSheet() {
    const f = G.floor;
    const R = f.rooms.filter(r => r.seen);
    const me = G.locals()[0];
    const here = me && G.roomAt(me.x, me.y);
    if (!R.length) return h('p', 'Nothing drawn yet.');
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = 0;
    let y1 = 0;
    for (const r of R) {
      x0 = Math.min(x0, r.x - 3);
      y0 = Math.min(y0, r.y - 4);
      x1 = Math.max(x1, r.x + r.w + 3);
      y1 = Math.max(y1, r.y + r.h + 3);
    }
    const B = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    const pc = (v, t) => ((v / t) * 100).toFixed(2) + '%';
    if (!R.some(r => r.id === mapSel)) mapSel = here ? here.id : R[0].id;
    const info = h('div.minfo');
    const why = r => (me && G.canWarp ? G.canWarp(me, r) : 'Only watching');
    const say = r => {
      mapSel = r.id;
      const [nm, ds] = ROOMN[r.type] || ['Room', ''];
      const ok = why(r);
      const fight = /combat|elite|boss/.test(r.type);
      const stt =
        r === here
          ? 'You are here.'
          : r.state === 'active'
            ? r.type !== 'puzzle' && ok === true && G.friendIn(me, r)
              ? G.friendIn(me, r).name + (G.friendIn(me, r).downed ? ' is down in there!' : ' is fighting in there.')
              : 'Something is still going on in there.'
            : r.state === 'clear'
              ? fight
                ? 'Cleared.'
                : r.type === 'puzzle'
                  ? 'Solved.'
                  : 'Visited.'
              : r.visited
                ? 'Visited.'
                : G.dev.on()
                  ? 'Not entered yet.'
                  : 'Seen from the door only.';
      info.replaceChildren(
        h('div', h('h2.nm', pic('u_m_' + r.type, 2), wt(nm)), h('p', stt + ' ' + ds)),
        btn(
          ok === true
            ? r.state === 'active' && r.type !== 'puzzle' && G.friendIn(me, r)
              ? 'Join the fight'
              : 'Go here'
            : r === here
              ? 'You are here'
              : String(ok),
          () => mapGo(r),
          { cls: 'go', off: ok !== true, k: 'warp', sfx: 'uiMove' },
        ),
      );
      btns.forEach((b, i) => b.setAttribute('aria-pressed', String(R[i] === r)));
    };
    let tch = false;
    const btns = R.map(r => {
      const ok = why(r) === true;
      const S = G.sprites['u_m_' + r.type];
      const b = btn(
        S && r.type !== 'combat' ? pic('u_m_' + r.type, 2) : '',
        () => {
          if ((tch && mapSel !== r.id) || r === here) {
            say(r);
            return;
          }
          mapGo(r);
        },
        {
          cls: 'mroom' + (ok ? ' can' : '') + (r === here ? ' here' : ''),
          on: mapSel === r.id,
          k: 'm' + r.id,
          sfx: 'uiMove',
          label:
            (ROOMN[r.type] || ['Room'])[0] + (r === here ? ', you are here' : ok ? ', travel here' : ', ' + why(r)),
          style: `left:${pc(r.x - 1 - B.x, B.w)};top:${pc(r.y - 1 - B.y, B.h)};width:${pc(r.w + 2, B.w)};height:${pc(r.h + 2, B.h)}`,
        },
      );
      b.addEventListener('pointerdown', e => {
        tch = e.pointerType !== 'mouse';
      });
      b.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') say(r);
      });
      b.addEventListener('focus', () => {
        if (dom.classList.contains('nav')) {
          tch = false;
          say(r);
        }
      });
      return b;
    });
    const pl = G.canvas(B.w * 5, B.h * 5);
    pl.className = 'px mapink';
    animate(pl, (x, t) => {
      const p = G.pen(x);
      for (const q of G.players) {
        if (!q.dead) {
          const X = (q.x / 16 - B.x) * 5;
          const Y = (q.y / 16 - B.y) * 5;
          const k = q === me ? 1 + ((t * 2) % 1) * 6 : 0;
          const cl = q.downed ? '#e8404a' : G.players.length > 1 ? col(q.slot) : '#fff6e4';
          if (k && !calm()) {
            x.globalAlpha = 1 - (k - 1) / 6;
            x.strokeStyle = '#a8281f';
            x.lineWidth = 2;
            x.beginPath();
            x.arc(X, Y, 5 + k, 0, 6.29);
            x.stroke();
            x.globalAlpha = 1;
          }
          p.disc(X, Y, 6, '#1c0f14');
          p.disc(X, Y, 4, cl);
        }
      }
    });
    const out = h(
      'div.mapsheet',
      h(
        'div.scrapw.mapw',
        { style: '--r:-.4deg' },
        h(
          'div.scrap.mapp',
          { style: torn('map' + f.n, 5, 16) },
          h(
            'div.mapfit',
            h(
              'div.mapbox',
              {
                style: `aspect-ratio:${B.w}/${B.h};--ar:${(B.w / B.h).toFixed(4)};max-width:calc(var(--u)*${B.w * 5})`,
              },
              inkMap(B),
              pl,
              btns,
            ),
          ),
        ),
      ),
      scrap('minfo', 'detail', info),
    );
    say(R.find(r => r.id === mapSel));
    return out;
  }
  screens.map = {
    view() {
      const s = inp.scheme === 'kb2' ? 'kbm' : inp.scheme;
      const k = inp.names('map', s)[0];
      return frame(
        G.floor.theme.name,
        [
          h(
            'div.mtop',
            seg(
              [
                ['map', 'Map'],
                ['party', G.players.length > 1 || spect() ? 'The party' : 'What you carry'],
              ],
              mapTab,
              v => {
                mapTab = v;
              },
              { label: 'Page', k: 'mt' },
            ),
            G.online() ? h('span.warnt', 'The dungeon does not wait.') : null,
            h('span.dim', inp.touchOn ? '' : k ? k + ' to close' : ''),
          ),
          mapTab === 'map' ? mapSheet() : partyView(),
        ],
        null,
        { cls: mapTab === 'map' ? 'mapscr' : '' },
      );
    },
    pad(id, k) {
      if (k !== 'l' && k !== 'r') return false;
      mapTab = mapTab === 'map' ? 'party' : 'map';
      G.sfx('page');
      draw();
      return true;
    },
  };
  G.on('playerHurt', p => {
    if (p.local && cur === 'map' && G.online()) resume();
  });
  // ---------- pause ----------
  const resume = () => {
    ui.hideAll();
  };
  ui.pause = () => {
    if (cur || G.state !== 'play' || !G.floor) return;
    G.sfx('uiBack');
    ui.show('pause');
    setPause(true);
  };
  ui.autoPause = () => {
    if (!cur && G.state === 'play' && G.floor && !G.online() && !G.manual) ui.pause();
  };
  function toMenu() {
    E = null;
    try {
      if (G.net && G.net.role) G.net.leave();
    } catch (e) {}
    G.state = 'menu';
    G.floor = null;
    G.run = null;
    G.players = [];
    G.enemyList = [];
    G.bullets = [];
    G.objs = [];
    G.strikes = [];
    G.minions = [];
    G.coros = [];
    H.title = null;
    H.toasts = [];
    inp.setMap({});
    ui.hideAll();
    G.music('menu');
  }
  ui.toTitle = () => {
    toMenu();
    ui.show('title');
  };
  screens.pause = {
    view(a) {
      const on = G.online();
      const host = G.isHost();
      const run = G.run;
      return frame(
        'Paused',
        [
          h(
            'div.pbtn',
            word('Resume', resume, { cls: 'go', k: 'resume', z: 58, r: -4 }),
            word('Change keys', () => ui.show('keys'), { k: 'keys', z: 34, r: -2, i: 1 }),
            word('How to play', () => ui.show('how'), { k: 'how', z: 28, r: 1.5, i: 2 }),
            word('Settings', () => ui.show('settings'), { k: 'settings', z: 28, r: -1.5, i: 3 }),
            btn(
              a === 'sure'
                ? host
                  ? 'Really end it?'
                  : 'Really leave?'
                : on
                  ? host
                    ? 'End the run for everybody'
                    : 'Leave the room'
                  : 'Give up this run',
              () => {
                if (arg !== 'sure') {
                  arg = 'sure';
                  draw();
                  return;
                }
                if (host) {
                  setPause(false);
                  G.endRun(false);
                } else {
                  settle(false);
                  ui.toHome();
                }
              },
              { cls: 'warn chalkb', k: 'quit' },
            ),
            h('p.chalk.dim', `Floor ${run.floorN}, ${G.floor.theme.name}. ${fmt(run.time)}. Seed ${run.seed}`),
            on
              ? h(
                  'p.chalk.warnt',
                  spect()
                    ? 'You are watching. You join on the next run.'
                    : 'The dungeon does not wait. Friends are still fighting.',
                )
              : null,
          ),
          h('div', h('h2.chalk.ph', G.players.length > 1 || spect() ? 'The party' : 'What you carry'), partyView()),
        ],
        null,
        { cls: 'two' },
      );
    },
    back() {},
  };
  // ---------- end of run ----------
  /** embers this machine has earned so far this run (minus what was already paid out) */
  function settle(win) {
    const r = G.run;
    if (!r || r.watched) return 0;
    const fl = r.loop * G.FLOORS + (win ? G.FLOORS : r.floorN - 1);
    const tot = Math.round(
      (fl * 14 +
        Math.min(120, r.kills * 0.22) * (1 + r.loop * 0.3) +
        (win ? 40 * (r.loop + 1) : 0) +
        (r.embers || 0) +
        3) *
        [0.75, 1, 1.4][r.diff || 0],
    );
    const got = Math.max(0, tot - (r.paid || 0));
    r.paid = Math.max(tot, r.paid || 0);
    G.save.embers += got;
    const s = G.save.stats;
    s.best = Math.max(s.best, win ? r.loop * 4 + 4 : r.loop * 4 + r.floorN);
    if (win) s.wins++;
    s.kills = (s.kills || 0) + r.kills - (r.killsPaid || 0);
    r.killsPaid = r.kills;
    G.persist();
    return got;
  }
  G.on('runEnd', win => {
    const got = settle(win);
    const r = G.run;
    const P = G.players;
    const src = P.map(p => p.lastSrc)
      .filter(Boolean)
      .pop();
    const sum = k => P.reduce((n, p) => n + (p[k] || 0), 0);
    const want = E && E.want;
    if (cur) ui.hideAll();
    if (win) E = null;
    if (!E) beginEnd(win);
    if (!E) return;
    PE.ended(win, src);
    E.end = {
      win,
      got,
      say: win
        ? 'You relit the Last Ember.'
        : src
          ? 'Felled by ' + src + ' in ' + G.floor.theme.name + '.'
          : 'Lost in ' + G.floor.theme.name + '.',
      tiles: [
        ['Floor', (r.loop ? r.loop + 1 + '-' : '') + r.floorN],
        ['Time', fmt(r.time)],
        ['Foes', String(r.kills)],
        ['Perfect', String(sum('perfects'))],
        ['Grazes', String(sum('grazes'))],
      ],
      rows: P.map(p => ({
        slot: p.slot,
        name: String(p.name),
        s: `${p.kills} foe${p.kills === 1 ? '' : 's'} · ${p.perfects || 0} perfect · ${p.grazes || 0} grazed`,
      })),
      relics:
        P.length === 1
          ? G.shown(P[0])
              .map(id => iconOf((G.relics[id] || {}).icon))
              .filter(Boolean)
          : [],
    };
    if (want) {
      E.at = -1e9;
      ui.endPress();
    }
  });
  screens.end = {
    view(a) {
      const on = G.online() && G.net.lobby;
      return h(
        'div.endui' + (a.win ? '.win' : ''),
        h(
          'p.sr',
          { role: 'status' },
          [a.say, a.tiles.map(q => q.join(' ')).join(', '), a.got + ' embers earned', a.cost]
            .filter(Boolean)
            .join('. '),
        ),
        h(
          'div.endb',
          a.win
            ? G.isHost()
              ? btn(
                  'Go deeper',
                  () => {
                    E = null;
                    ui.hideAll();
                    G.cast('loop');
                  },
                  { cls: 'go', k: 'loop' },
                )
              : h('p.dim', 'The host can lead you deeper.')
            : null,
          btn('Back to the tavern', toTavern, { cls: a.win ? '' : 'go', k: 'home' }),
          on ? btn('Leave', () => ui.toHome(), { k: 'title' }) : null,
        ),
      );
    },
    back() {
      return false;
    },
  };
  G.on('runStart', () => {
    E = null;
    lastHit = null;
    J.combo.n = 0;
    J.hpv = {};
    J.pop = {};
    G.save.stats.runs++;
    G.persist();
    ui.hideAll();
    H.title = null;
  });
  // ---------- css assets drawn here so no files are needed ----------
  {
    materials();
    const nine = (n, f) => {
      const c = G.canvas(12, 12);
      const x = c.getContext('2d');
      f(G.pen(x), x);
      const b = G.canvas(96, 96);
      const y = b.getContext('2d');
      y.imageSmoothingEnabled = false;
      y.drawImage(c, 0, 0, 96, 96);
      try {
        document.documentElement.style.setProperty('--9-' + n, `url(${b.toDataURL()})`);
      } catch (e) {}
    };
    const slab =
      (hi, face, lo, edge = '#07060b', groove) =>
      p => {
        p(1, 0, 10, 12, edge);
        p(0, 1, 12, 10, edge);
        p(1, 1, 10, 10, face);
        p(1, 1, 10, 1, hi);
        p(1, 1, 1, 9, hi);
        p(1, 10, 10, 1, lo);
        p(10, 2, 1, 9, lo);
        if (groove) {
          p(3, 3, 6, 6, groove[0]);
          p(3, 3, 6, 1, groove[1]);
          p(3, 3, 1, 6, groove[1]);
          p(4, 4, 5, 5, groove[2]);
        }
      };
    nine('panel', p => {
      slab('#5a5390', '#2c2650', '#15112a', '#07060b', ['#3f3869', '#0b0814', '#1a1532'])(p);
      p(2, 2, 1, 1, '#8a83bf');
      p(9, 2, 1, 1, '#8a83bf');
      p(2, 9, 1, 1, '#5a5390');
      p(9, 9, 1, 1, '#5a5390');
    });
    nine('btn', slab('#6a639f', '#37305f', '#1d1838'));
    nine('hot', slab('#ffd98a', '#a8431f', '#5a1f1e'));
    nine('go', slab('#ffc861', '#c4511f', '#6a2320'));
    nine('goh', slab('#fff0c0', '#e87428', '#8f3420'));
    nine('on', slab('#1d1838', '#6a3020', '#ff9a3c'));
    nine('off', slab('#2c2650', '#1f1a3a', '#15112a'));
    nine('page', slab('#fff0cc', '#ecd9ac', '#c0a472'));
    nine('in', slab('#07060b', '#0f0b1e', '#3f3869'));
  }
  G.on('boot', () => {
    if (G.state === 'menu' && !G.floor && !cur) ui.show('title');
  });
}

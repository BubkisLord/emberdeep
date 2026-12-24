// Sunless Library — boss: library_errata.
'use strict';
{
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const {
    HALF,
    hsh,
    box,
    during,
    room,
    inside,
    glide,
    face,
    bs,
    bossOver,
    bag,
    inv,
    glowList,
    soft,
    ev,
    pat,
    shoot,
    ACT,
    act,
    lst,
    tellBox,
    tellRing,
    ease,
    inReach,
    hold,
    tally,
    lead,
    stagger,
    daze,
    phase,
  } = kit;
  const RED = '#ff4a5a';
  const shared = G.kits.library;
  const { PG } = shared;

  // ---- second boss: The Errata ----
  const IK = ['#07071a', '#15143c', '#2a2670', '#8a7cff'];
  G.paint(
    'library_sheet',
    112,
    70,
    1,
    px => {
      const R = G.rng(8);
      for (let y = 0; y < 70; y++) {
        const a = 3 + R.i(0, 2) + Math.abs(y - 35) * 0.12;
        const b = 109 - R.i(0, 2) - Math.abs(y - 35) * 0.1;
        px(a, y, b - a, 1, y > 66 ? PG[0] : y > 60 ? PG[1] : '#e6d8ae');
        px(a, y, 1, 1, PG[3]);
      }
      for (let j = 0; j < 9; j++) {
        for (let x = 12; x < 100; ) {
          const w = R.i(4, 12);
          px(x, 6 + j * 7, Math.min(w, 100 - x), 1, '#a08c64');
          x += w + 3;
        }
      }
      for (const [x, y, w] of [
        [14, 13, 22],
        [70, 27, 24],
        [30, 55, 30],
      ])
        px(x, y, w, 1, '#d0384a');
      px(8, 2, 1, 64, '#d88a8a');
    },
    {},
  );

  // ---- rules. truth(): what obeying means; struck words mean the reverse
  const RULES = {
    still: ['STAND STILL', 'STILL', 6],
    move: ['KEEP MOVING', 'MOVING', 5],
    left: ['STAY LEFT', 'LEFT', 5],
    right: ['STAY RIGHT', 'RIGHT', 5],
    dash: ['DO NOT DASH', 'NOT', 3],
    apart: ['STAY APART', 'APART', 5],
  };
  shared.rule = null; /** (key|'' , struck, seconds to write, seconds enforced, centre x, y) */
  G.rpc.f2rule = (k, struck, tw, te, x, y) => {
    shared.rule = k && RULES[k] ? { k, struck, tw, te, x, y, t: 0 } : null;
  };
  const drawRule = (c, ox, oy) => {
    const R = shared.rule;
    if (!R) return;
    const V = G.view;
    const [str, word, wi] = RULES[R.k];
    const on = R.t > R.tw;
    const n = Math.floor(G.clamp(R.t / (R.tw * 0.55), 0, 1) * str.length);
    const txt = str.slice(0, n);
    const px = G.pen(c);
    const fade = Math.min(1, (R.tw + R.te - R.t) * 4);
    const side = R.k === 'left' ? -1 : R.k === 'right' ? 1 : 0;
    const strikeK = R.struck ? G.clamp((R.t - R.tw * 0.62) / (R.tw * 0.2), 0, 1) : 0;
    const good = side * (R.struck ? -1 : 1);
    const hw = 224;
    const hh = 160;
    if (side) {
      c.globalAlpha = 0.7 * fade;
      for (let y = -hh; y < hh; y += 9) px(R.x - 1, R.y + y + ((G.time * 12) % 9), 2, 5, on ? RED : PG[2]);
      if (on) {
        c.globalAlpha = 0.16 * fade;
        c.fillStyle = RED;
        c.fillRect(good < 0 ? R.x : R.x - hw, R.y - hh, hw, hh * 2);
      }
    }
    const big = (X, Y, sc, a, col) => {
      const W = G.textW ? G.textW(str, sc) : str.length * 6 * sc;
      const x0 = Math.round(X - W / 2);
      c.globalAlpha = a * fade;
      G.text(c, txt, x0 + sc, Y + sc, '#0a0716', 'l', sc);
      G.text(c, txt, x0, Y, col, 'l', sc);
      if (strikeK > 0) {
        const at = str.indexOf(word);
        const a0 = G.textW ? G.textW(str.slice(0, at), sc) : at * 6 * sc;
        const w = G.textW ? G.textW(word, sc) : word.length * 6 * sc;
        px(x0 + a0 - sc * 2, Y + sc * 3, (w + sc * 4) * strikeK, sc, RED);
        px(x0 + a0 - sc * 2 + 2, Y + sc * 3 + sc, (w + sc * 4) * strikeK - 2, 1, '#8a1a2a');
      }
    };
    big(R.x, R.y - 14, 4, on ? 0.3 : 0.42, on ? '#ffb0a0' : PG[2]); // across the floor
    const Y = oy + 50;
    const x0 = Math.round(V.w / 2) + ox;
    const w = (G.textW ? G.textW(str, 2) : str.length * 12) + 18;
    c.globalAlpha = 0.82 * fade;
    px(x0 - w / 2, Y - 5, w, 27, PG[2]);
    px(x0 - w / 2, Y - 5, w, 1, '#fff');
    px(x0 - w / 2, Y + 21, w, 1, PG[0]);
    c.globalAlpha = fade; // on the page pinned to the screen
    {
      const Wt = G.textW ? G.textW(str, 2) : str.length * 12;
      const X = Math.round(x0 - Wt / 2);
      G.text(c, txt, X, Y, on ? '#8a1424' : '#1a1430', 'l', 2);
      if (strikeK > 0) {
        const at = str.indexOf(word);
        const a0 = G.textW ? G.textW(str.slice(0, at), 2) : at * 12;
        const ww = G.textW ? G.textW(word, 2) : word.length * 12;
        px(X + a0 - 4, Y + 5, (ww + 8) * strikeK, 3, '#e0203a');
      }
    }
    px(x0 - w / 2 + 3, Y + 17, w - 6, 2, '#b8a478');
    const q = on ? 1 - (R.t - R.tw) / R.te : R.t / R.tw;
    px(x0 - w / 2 + 3, Y + 17, (w - 6) * G.clamp(q, 0, 1), 2, on ? '#e0203a' : '#4a42b8');
    c.globalAlpha = 1;
  };
  /** jaws of torn paper, opening in the ink under you */
  ACT.jaws = {
    init(a) {
      a.dur = a.W + 0.45;
    },
    under(c, a, px) {
      const k = Math.min(1, a.t / a.W);
      px.ell(a.x, a.y, a.r + 6, (a.r + 6) * 0.62, IK[3]);
      px.ell(a.x, a.y, a.r + 4, (a.r + 4) * 0.62, IK[0]);
      if (a.t < a.W) tellRing(c, a.x, a.y, a.r, k, 0.62);
    },
    over(c, a, px) {
      const k = a.t < a.W ? ease(a.t / a.W) * 0.45 : Math.min(1, 0.45 + (a.t - a.W) * 9);
      const n = 11;
      const h = 10 + 26 * k;
      c.globalAlpha = Math.min(1, (a.dur - a.t) * 5);
      for (const [s, j] of [
        [-1, 0],
        [1, 1],
      ]) {
        for (let i = 0; i < n; i++) {
          const g = ((i + 0.5) / n) * PI;
          const x = a.x + Math.cos(g) * a.r * (1 - k * 0.25);
          const y = a.y + s * Math.sin(g) * a.r * 0.62 * (1 - k * 0.55);
          for (let q = 0; q < h; q += 2) {
            const w = 5 * (1 - q / h);
            px(x - w / 2 - 0.5, y - q - 1, w + 2, 2, DARK);
            px(x - w / 2, y - q - 1, w, 2, j ? PG[2] : PG[1]);
          }
        }
      }
    },
  };
  /** a thick stroke of the pen. It dries where it lands and stays until it is rubbed out. */
  ACT.stroke = {
    init(a) {
      a.L = G.dist(a.x0, a.y0, a.x1, a.y1);
      a.g = G.ang(a.x0, a.y0, a.x1, a.y1);
      a.s = lst(a, {
        shape: 'line',
        x: a.x0,
        y: a.y0,
        ang: a.g,
        len: 1,
        w: 13,
        delay: a.W,
        active: 99,
        tick: 0.9,
        dmg: 1,
        src: 'a thick line',
      });
    },
    k: a => G.clamp((a.t - a.W) / a.run, 0, 1),
    gone: a => G.clamp(1 - (a.dur - a.t) / 0.8, 0, 1),
    step(a) {
      const u = ACT.stroke.gone(a) * a.L;
      const L = ACT.stroke.k(a) * a.L;
      a.s.x = a.x0 + Math.cos(a.g) * u;
      a.s.y = a.y0 + Math.sin(a.g) * u;
      a.s.len = Math.max(1, L - u);
      if (u > 0 && G.frame % 2 === 0) {
        G.part({
          x: a.s.x,
          y: a.s.y,
          vx: Math.random() * 60 - 30,
          vy: 20,
          grav: 90,
          life: 0.6,
          col: '#e8a0b0',
          size: 3,
        });
      }
    },
    under(c, a, px) {
      if (a.t < a.W) {
        tellBox(c, a.x0, a.y0, a.g, a.L, 13, a.t / a.W);
        return;
      }
      const u0 = ACT.stroke.gone(a) * a.L;
      const u1 = ACT.stroke.k(a) * a.L;
      const C = Math.cos(a.g);
      const S = Math.sin(a.g);
      const W = u => 8 + Math.sin(u * 0.11 + a.id) * 1.6 + Math.sin(u * 0.31) * 0.8;
      for (const [d, col] of [
        [2.5, RED],
        [1, IK[3]],
        [-1, IK[0]],
      ]) {
        for (let u = u0; u < u1; u += 3) {
          const w = W(u) + d;
          px(a.x0 + C * u - w, a.y0 + S * u - w, w * 2, w * 2, col);
        }
      }
      for (let u = u0 + 6; u < u1; u += 17) {
        const w = W(u);
        px(a.x0 + C * u - w * 0.5, a.y0 + S * u - w * 0.6, 5, 2, IK[2]);
        px(a.x0 + C * u - w * 0.5, a.y0 + S * u - w * 0.6, 2, 1, '#e8e4ff');
      }
    },
    over(c, a) {
      const g = ACT.stroke.gone(a);
      if (g <= 0 || g >= 1) return;
      const x = a.x0 + Math.cos(a.g) * g * a.L;
      const y = a.y0 + Math.sin(a.g) * g * a.L;
      const px = G.pen(c);
      const w = Math.sin(a.t * 40) * 4;
      box(px, x - 9 + w, y - 14, 18, 14, ['#a05a6a', '#e08a9a', '#ffc0c8', '#fff']);
      px(x - 9 + w, y - 6, 18, 3, '#5a4a92');
    },
  };
  /** erased: the floor between the stepping stones simply is not there any more */
  ACT.erase = {
    init(a) {
      a.dur = a.W + a.H + 0.6;
      const cv = (a.cv = G.canvas(a.w, a.h));
      const x = cv.getContext('2d');
      const p = G.pen(x);
      p(0, 0, a.w, a.h, '#06050e');
      for (let i = 0; i < (a.w * a.h) / 420; i++) {
        p(hsh(i, 3) % a.w, hsh(i, 9) % a.h, i % 5 ? 2 : 5, 1, i % 3 ? '#14102a' : '#2a1c3a');
      }
      x.globalCompositeOperation = 'destination-out';
      for (const [X, Y, r] of a.isl) p.disc(X - a.x0, Y - a.y0, r, '#000');
    },
    safe: (a, x, y) => a.isl.some(([X, Y, r]) => G.dist(X, Y, x, y) < r + 3),
    step(a) {
      if (a.t < a.W || a.t > a.W + a.H) return;
      if (!a.z) {
        a.z = 1;
        G.sfx('crumble', a.x0 + a.w / 2, a.y0 + a.h / 2);
        G.shake(6);
      }
      for (const p of G.locals()) {
        if (!(p.iframes > 0) && !(p.dashT > 0) && !p.downed && !p.dead && !ACT.erase.safe(a, p.x, p.y)) {
          G.damagePlayer(p, G.dmgOf(1), 'a blank space');
        }
      }
    },
    under(c, a, px) {
      const k = a.t < a.W ? a.t / a.W : 1;
      const out = a.t > a.W + a.H ? 1 - (a.t - a.W - a.H) / 0.6 : 1;
      if (a.t < a.W) {
        c.globalAlpha = 0.12 + 0.16 * k + 0.05 * Math.sin(G.time * 20);
        const n = Math.ceil((k * a.h) / 10);
        for (let i = 0; i < n; i++) {
          c.drawImage(a.cv, 0, i * 10, a.w, 6 + 4 * k, a.x0, a.y0 + i * 10, a.w, 6 + 4 * k);
        }
      } else {
        c.globalAlpha = 0.93 * out;
        c.drawImage(a.cv, a.x0, a.y0);
      }
      c.globalAlpha = out;
      for (const [X, Y, r] of a.isl) {
        c.globalAlpha = 0.1 * k * out;
        px.disc(X, Y, r, '#fff0c8');
        c.lineWidth = 3;
        c.strokeStyle = a.t < a.W ? '#ffe9a8' : '#cdb784';
        c.globalAlpha = out * (a.t < a.W ? 0.5 + 0.5 * Math.sin(G.time * 12) : 1);
        c.beginPath();
        c.arc(X, Y, r, 0, TAU);
        c.stroke();
        c.lineWidth = 1;
        if (a.t >= a.W) {
          c.strokeStyle = '#ff5a6a';
          c.beginPath();
          c.arc(X, Y, r + 3, 0, TAU);
          c.stroke();
        }
      }
    },
  };
  /** the blot comes apart, goes six ways round you, and is itself again somewhere else */
  ACT.blots = {
    pt(a, i, t = a.t) {
      const k = G.clamp((t - 0.25) / (a.T - 0.25), 0, 1);
      const g = (i / a.n) * TAU + a.rot * k * 4.2;
      const r = Math.sin(k * PI) * a.R;
      return [G.lerp(a.x0, a.x1, ease(k)) + Math.cos(g) * r, G.lerp(a.y0, a.y1, ease(k)) + Math.sin(g) * r * 0.78];
    },
    init(a) {
      a.dur = a.T;
      a.B = Array.from({ length: a.n }, () =>
        lst(a, {
          shape: 'circle',
          x: a.x0,
          y: a.y0,
          r: 11,
          delay: 0.4,
          active: 99,
          tick: 0.9,
          dmg: 1,
          src: 'a loose blot',
        }),
      );
    },
    step(a) {
      a.B.forEach((s, i) => {
        [s.x, s.y] = ACT.blots.pt(a, i);
      });
    },
    under(c, a) {
      if (a.t > a.T - 0.85) tellRing(c, a.x1, a.y1, 40, 1 - (a.T - a.t) / 0.85);
    },
    over(c, a, px) {
      for (let i = 0; i < a.n; i++) {
        for (let g = 4; g > 0; g--) {
          const [x, y] = ACT.blots.pt(a, i, a.t - g * 0.05);
          px.disc(x, y, 9 - g * 1.6, IK[1]);
        }
        const [x, y] = ACT.blots.pt(a, i);
        const w = Math.sin(a.t * 12 + i) * 1.5;
        px.ell(x, y, 15 + w, 14 - w, RED);
        px.ell(x, y, 13 + w, 12 - w, IK[3]);
        px.ell(x, y, 12 + w, 11 - w, IK[0]);
        px(x - 6, y - 7, 5, 2, IK[2]);
        px(x - 5, y - 1, 2, 4, '#f4f0e4');
        px(x + 3, y - 1, 2, 4, '#f4f0e4');
      }
    },
  };
  G.enemies.library_errata = {
    name: 'Errata',
    title: 'The Ink That Eats',
    floor: 2,
    boss: true,
    hp: 1200,
    touch: 0,
    speed: 62,
    r: 24,
    cost: 99,
    heavy: true,
    fly: true,
    color: '#8a7cff',
    drawHidden: true,
    noShadow: true,
    zoff: 6,
    // anim: 0 seeping in 1 oozing 2 writing 3 attacking 4 staggered 5 puddle 6 springing up 7 enforcing 8 scattered (draws nothing) 9 dragging the pen
    draw(c, e, o) {
      const a = e.anim;
      if (a === 8) return;
      const x = e.x;
      const y = e.y;
      const px = G.pen(c);
      const t = e.t;
      const k =
        a === 0 ? G.clamp((e.at - 0.3) / 1.2, 0.1, 1) : a === 5 ? 0.1 : a === 6 ? Math.min(1, 0.1 + e.at * 5) : 1;
      const flat = a === 4 ? Math.min(1, e.at * 4) : 0;
      const oz = a === 1 ? Math.sin(e.at * 7) : 0;
      const spring = a === 6 ? Math.max(0, 0.35 - e.at) * 1.6 : 0;
      const sy =
        (k < 1 ? 0.25 + 0.75 * k : 1) * (1 - flat * 0.45) * (1 + Math.sin(t * 2.2) * 0.03 + oz * 0.13 + spring);
      const sx =
        (k < 1 ? 1.25 - 0.25 * k : 1) * (1 + flat * 0.22) * (1 - Math.sin(t * 2.2) * 0.03 - oz * 0.12 - spring * 0.6);
      const by = y + 12 - 26 * sy;
      const lean = a === 9 ? Math.cos(e.aux) * 0.3 : oz * 0.05;
      if (a === 5) {
        const w = 27 + Math.sin(e.at * 14) * 3;
        px.ell(x, y + 6, w + 2, 14, RED);
        px.ell(x, y + 6, w, 12, IK[3]);
        px.ell(x, y + 6, w - 1.5, 10.5, IK[0]);
        for (let i = 0; i < 4; i++) {
          px.ell(x - e.face * (14 + i * 11), y + 7 + Math.sin(e.at * 10 + i) * 3, 9 - i * 1.7, 4, IK[0]);
        }
        for (const s of [-1, 1]) px(x + s * 7 - 1, y + 3, 3, 5, '#f4f0e4');
        return;
      } else {
        soft(c, 'library_blob', t * (a === 3 || a === 9 ? 12 : 6), x, by, o, { sx, sy, rot: lean, flip: false });
      }
      if (k > 0.8) {
        const ey = by - 4 * sy;
        const col = a === 7 || a === 3 || a === 9 ? RED : '#f4f0e4';
        const bl = t % 3.4 < 0.12;
        const lk = e.face * 3;
        for (const s of [-1, 1]) {
          const X = Math.round(x + s * 11 + lk);
          const Y = Math.round(ey);
          if (a === 4) {
            px.line(X - 3, Y - 3, X + 3, Y + 3, col, 2);
            px.line(X + 3, Y - 3, X - 3, Y + 3, col, 2);
          } else if (bl) {
            px(X - 3, Y, 6, 1, col);
          } else {
            px(X - 1 + s * 2, Y - 5, 2, 10, col);
            px(X - 1 + s, Y - 7, 2, 2, col);
            px(X - 1 + s, Y + 5, 2, 2, col);
            px(X - 1 - s * 2, Y - 1, 2, 3, col);
          }
        }
        px(x - 7 + lk, ey + 12, 14, 2, a === 4 ? '#6a62c0' : col);
        if (a === 7) px(x - 9 + lk, ey + 12 + Math.sin(t * 30), 18, 1, RED);
      }
      const qr =
        a === 2
          ? Math.sin(e.at * 13) * 0.3 + 0.2
          : a === 9
            ? -Math.cos(e.aux) * 0.9
            : a === 3
              ? -0.6 + Math.sin(e.at * 7) * 0.12
              : a === 7
                ? -0.15
                : a === 4
                  ? 1.45
                  : a === 0 || a === 6
                    ? 0.1
                    : 0.32 + Math.sin(t * 1.4) * 0.08;
      const qx = a === 9 ? x : x + 24 + (a === 2 ? Math.sin(e.at * 4) * 14 : 0) + flat * 8;
      const qy = y + (a === 9 ? 2 : a === 2 ? 14 + Math.sin(e.at * 13) * 3 : 4) + flat * 14;
      G.draw(c, 'library_bquill', t * 3, qx, qy, { rot: qr });
      if (a === 2 && ev(5)) G.part({ x: qx, y: qy + 3, vx: -12, life: 0.7, col: IK[3], size: 2 });
      if (k > 0.8) {
        for (let i = 0; i < 4; i++) {
          const A = i * 1.57 + t * 0.35;
          const X = Math.round(x + Math.cos(A) * 47);
          const Y = Math.round(y - 14 + Math.sin(A) * 25 + (flat ? Math.min(20, e.at * 40) * (i % 2) : 0));
          px(X - 6, Y - 4, 13, 10, DARK);
          px(X - 4, Y - 5, 9, 1, DARK);
          px(X - 5, Y - 4, 11, 8, '#9c8c6a');
          px(X - 5, Y - 4, 10, 6, '#b8a880');
          px(X + 4, Y + 3, 2, 1, DARK);
          px(X - 5, Y - 4, 2, 1, DARK);
          px(X - 3, Y - 2, 7, 1, '#8a3a34');
          if (i % 2) {
            px.line(X - 2, Y + 1, X + 3, Y + 4, RED);
            px.line(X + 3, Y + 1, X - 2, Y + 4, RED);
          } else {
            px(X - 3, Y + 1, 6, 1, '#6a5a4a');
            px(X - 3, Y + 3, 4, 1, '#6a5a4a');
          }
        }
      }
      if (a === 4) {
        daze(px, x, by - 22, e.at);
        if (ev(8)) G.fx('library_pages', x, by, { n: 1 });
      }
    },
    onHurt(e, d, pid) {
      tally(e, d, pid);
      return e.anim === 4 ? d * 1.5 : undefined;
    },
    onDeath(e) {
      bossOver(e);
      G.cast('f2rule', '', 0, 0, 0, 0, 0);
    },
    *brain(e) {
      const A = room(e);
      const d = e.data;
      const quillY = () => e.y - 14;
      const W2 = Math.min(224, A.w / 2);
      if (!d.intro) {
        d.intro = 1;
        d.was = 1;
        d.n = 1;
        inv(e, true);
        e.x = A.cx;
        e.y = A.cy - 40;
        G.setAnim(e, 0);
        G.castSfx('splash', e.x, e.y);
        yield 1.6;
        G.setAnim(e, 2);
        G.castSfx('page', e.x, e.y);
        yield 0.8;
        G.castSfx('bossRoar', e.x, e.y);
        inv(e, false);
      }
      const ooze = function* (T, sp = e.speed) {
        G.setAnim(e, 1);
        yield* during(T, dt => {
          const q = lead(e, 0);
          face(e);
          if (G.dist(e.x, e.y, q.x, q.y) > 56) {
            const w = inside(e, q.x, q.y, 36);
            glide(e, w.x, w.y, sp * (0.5 + Math.abs(Math.sin(e.at * 3.5))), dt);
          }
        });
      };
      /** writes a rule, enforces it on every living player, and is lost if there is nothing left to correct */
      const law = function* (p) {
        e.flags &= ~32;
        let K = ['still', 'move', 'left', 'right', 'dash'];
        if (G.alive().length > 1) K.push('apart', 'apart');
        K = K.filter(k => k !== d.lastRule);
        const k = (d.lastRule = G.R.pick(K));
        const struck = p > 1 && G.R.chance(p === 3 ? 0.55 : 0.4) ? 1 : 0;
        const tw = p === 3 ? 1.7 : 2;
        const te = 2.8;
        G.cast('f2end', 0);
        G.setAnim(e, 2);
        G.clearBullets(e.x, e.y, 700);
        G.cast('f2rule', k, struck, tw, te, Math.round(A.cx), Math.round(A.cy));
        G.castSfx('page', e.x, e.y);
        const cx = Math.round(A.cx);
        yield* during(tw, (dt, q) => {
          if (Math.random() < dt * 9) G.castSfx('click', e.x, e.y);
        });
        if (struck) G.castSfx('wrong', e.x, e.y);
        G.setAnim(e, 7);
        G.castSfx('bell', e.x, e.y);
        let broken = 0;
        let vol = 1;
        const off = {};
        const cd = {};
        const dashed = {};
        const punish = q => {
          if (cd[q.id] > 0) return;
          cd[q.id] = 0.75;
          broken++;
          G.castFx('library_say', q.x, q.y - 24, { s: 'ERROR', col: '#ff6a74' });
          G.castSfx('wrong', q.x, q.y);
          const x = e.x;
          const y = quillY();
          pat('fan', {
            k: 'library_let' + G.R.i(0, 3),
            x,
            y,
            a: G.ang(x, y, q.x, q.y),
            n: 3 + p * 2,
            arc: 0.9,
            s: 46,
            acc: 90,
            max: 150,
            life: 4,
            sfx: 'eshoot2',
          });
        };
        yield* during(te, (dt, q) => {
          for (const id in cd) cd[id] -= dt;
          const L = G.alive();
          for (const s of L) {
            if (s.dashT > 0) dashed[s.id] = 1;
            if (q < 0.55) continue;
            const mv = s.moving || s.dashT > 0;
            let bad = false;
            if (k === 'still' || k === 'move') {
              const wantMove = (k === 'move') !== !!struck;
              bad = wantMove !== mv;
            } else if (k === 'left' || k === 'right') {
              const right = (k === 'right') !== !!struck;
              bad = right ? s.x < cx - 3 : s.x > cx + 3;
            } else if (k === 'dash') {
              bad = !struck && s.dashT > 0;
            } else if (L.length > 1) {
              const near = Math.min(...L.filter(o => o !== s).map(o => G.dist(o.x, o.y, s.x, s.y)));
              bad = struck ? near > 70 : near < 58;
            }
            off[s.id] = bad ? (off[s.id] || 0) + dt : 0;
            if (off[s.id] > (k === 'dash' ? 0 : 0.3)) punish(s);
          }
          vol -= dt;
          if (vol <= 0) {
            vol = 1.1;
            const x = e.x;
            const y = quillY();
            if (k === 'left' || k === 'right') {
              const right = (k === 'right') !== !!struck;
              pat('wall', {
                k: 'library_blot',
                x: cx + ((right ? -1 : 1) * W2) / 2,
                y: A.y0 + 5,
                a: HALF,
                n: 8,
                sp: 26,
                s: 80,
                life: 6,
                sfx: 'eshoot',
              });
            } else if ((k === 'move' && !struck) || (k === 'still' && struck)) {
              pat('ring', { k: 'library_blot', x, y, a: q, n: 10, s: 54, life: 6, sfx: 'eshoot' });
            }
          }
        });
        if (k === 'dash' && struck) {
          for (const s of G.alive()) {
            if (!dashed[s.id]) {
              cd[s.id] = 0;
              punish(s);
            }
          }
        }
        G.cast('f2rule', '', 0, 0, 0, 0, 0);
        if (!broken && G.alive().length) {
          yield* stagger(e, 4, 'NO ERRORS', 3.4);
        } else {
          G.setAnim(e, 1);
          yield 0.5;
        }
      };
      const ATK = {
        *slide(p) {
          // flat, fast, and under your feet. Keep turning; jump clear when the teeth show
          for (let k = 0; k < 1 + (p > 1) + (p > 2); k++) {
            inv(e, true);
            G.setAnim(e, 5);
            G.castSfx('splash', e.x, e.y);
            let a = G.ai.aim(e);
            let sp = 70;
            yield* during(k ? 1.4 : 2.1, dt => {
              const t = lead(e, 0.1);
              sp = Math.min(125 + p * 12, sp + 110 * dt);
              a = G.turn(a, G.ang(e.x, e.y, t.x, t.y), 2.6 * dt);
              const q = inside(e, e.x + Math.cos(a) * sp * dt, e.y + Math.sin(a) * sp * dt, 30);
              e.face = Math.cos(a) > 0 ? 1 : -1;
              e.x = q.x;
              e.y = q.y;
              return G.dist(e.x, e.y, t.x, t.y) < 12;
            });
            const W = 0.62;
            act(e, 'jaws', { x: Math.round(e.x), y: Math.round(e.y + 6), r: 30, W });
            G.castSfx('laserCharge', e.x, e.y);
            yield W;
            const v = inReach(e.x, e.y + 4, 29);
            inv(e, false);
            G.setAnim(e, 6);
            G.castSfx('slam', e.x, e.y);
            G.castFx('fungal_spores', e.x, e.y, { n: 24, s: 130, cols: ['#8a7cff', '#0a0a1e', '#f4f0e4'] });
            if (v) {
              yield* hold(e, v, { dur: 1.3, ox: 0, oy: 2, src: 'Errata' });
              G.setAnim(e, 1);
              yield 0.4;
              return;
            }
            pat('ring', {
              k: 'library_blot',
              x: e.x,
              y: e.y - 6,
              a: G.R.range(0, 1),
              n: 9,
              s: 82,
              life: 3,
              sfx: 'eshoot',
            });
            yield k < p - 1 ? 0.5 : 1.3;
          }
        },
        *strokes(p) {
          // crossings-out. They stay
          const n = 2 + p;
          const L0 = lead(e, 0);
          for (let i = 0; i < n; i++) {
            const t = lead(e, 0.3);
            const a = (i % 2 ? HALF : 0) + G.R.range(-0.45, 0.45) + (i > 1 ? 0.75 : 0);
            const off = (i % 2 ? -1 : 1) * G.R.range(14, 34);
            const mx = t.x - Math.sin(a) * off;
            const my = t.y + Math.cos(a) * off;
            const s = G.R.pick([-1, 1]);
            const end = k => {
              let u = 0;
              while (u < 150) {
                const q = inside(e, mx + Math.cos(a) * k * (u + 8), my + Math.sin(a) * k * (u + 8), 20);
                if (
                  Math.abs(q.x - mx - Math.cos(a) * k * (u + 8)) + Math.abs(q.y - my - Math.sin(a) * k * (u + 8)) >
                  0.5
                ) {
                  break;
                }
                u += 8;
              }
              return { x: mx + Math.cos(a) * k * u, y: my + Math.sin(a) * k * u };
            };
            const P = end(-s);
            const Q = end(s);
            const D = G.dist(P.x, P.y, Q.x, Q.y);
            if (D < 60) continue;
            G.setAnim(e, 1);
            yield* during(0.5, dt => glide(e, P.x, P.y, 460, dt));
            e.x = P.x;
            e.y = P.y;
            const run = D / 380;
            e.aux = G.r2(G.ang(P.x, P.y, Q.x, Q.y));
            G.setAnim(e, 9);
            act(e, 'stroke', {
              x0: Math.round(P.x),
              y0: Math.round(P.y),
              x1: Math.round(Q.x),
              y1: Math.round(Q.y),
              W: 0.6,
              run,
              dur: 8 + p,
            });
            yield 0.6;
            G.castSfx('heavySlash', e.x, e.y);
            yield* during(run, (dt, q) => {
              const k = Math.min(1, q / run);
              e.x = G.lerp(P.x, Q.x, k);
              e.y = G.lerp(P.y, Q.y, k);
            });
            yield 0.18;
          }
          G.setAnim(e, 3);
          yield 0.6;
        },
        *erase(p) {
          // stepping stones on a blank page. Dash between them; he crosses out the one you are on
          G.cast('f2end', 0);
          G.clearBullets(e.x, e.y, 700);
          const isl = [];
          const cols = 5;
          const rows = 3;
          const sx = Math.min(82, (A.w - 80) / (cols - 1));
          const sy = Math.min(84, (A.h - 90) / (rows - 1));
          for (let j = 0; j < rows; j++) {
            for (let i = 0; i < cols; i++) {
              isl.push([
                Math.round(A.cx + (i - 2) * sx + (j % 2 ? 18 : -18)),
                Math.round(A.cy + (j - 1) * sy + G.R.range(-6, 6)),
                30 - p,
              ]);
            }
          }
          for (let k = 0; k < 1 + p; k++) {
            const i = G.R.i(0, isl.length - 1);
            if (G.alive().every(q => G.dist(q.x, q.y, isl[i][0], isl[i][1]) > 70)) isl.splice(i, 1);
          }
          G.setAnim(e, 2);
          const H = 5 + p * 0.6;
          act(e, 'erase', { x0: A.x0, y0: A.y0, w: A.w, h: A.h, isl, W: 1.9, H });
          yield 1.9;
          let q0 = 0;
          while (q0 < H - 1.4) {
            const t = G.R.pick(G.alive()) || { x: A.cx, y: A.cy };
            const s = isl.slice().sort((a, b) => G.dist(a[0], a[1], t.x, t.y) - G.dist(b[0], b[1], t.x, t.y))[0];
            G.setAnim(e, 1);
            yield* during(0.45, dt => {
              const w = inside(e, s[0] + (s[0] > A.cx ? -90 : 90), s[1] - 20, 30);
              glide(e, w.x, w.y, 260, dt);
            });
            face(e);
            G.setAnim(e, 3);
            bs(e, {
              shape: 'circle',
              x: s[0],
              y: s[1],
              r: s[2] + 3,
              delay: 0.85,
              dmg: 1,
              style: 'void',
              color: '#8a5aff',
              src: 'an omission',
              sfx: 'heavySlash',
            });
            G.castSfx('page', s[0], s[1]);
            yield 0.95;
            q0 += 1.4;
          }
          yield Math.max(0.3, H - q0 + 0.3);
          G.setAnim(e, 1);
          yield 0.5;
        },
        *split(p) {
          G.setAnim(e, 3);
          G.castSfx('laserCharge', e.x, e.y);
          yield 0.5;
          for (let k = 0; k < 1 + (p > 2); k++) {
            const t = lead(e, 0.5);
            const q = inside(e, t.x, t.y, 44);
            const T = 3.3 - p * 0.15;
            const x0 = Math.round(e.x);
            const y0 = Math.round(e.y);
            act(e, 'blots', {
              x0,
              y0,
              x1: Math.round(q.x),
              y1: Math.round(q.y),
              n: 4 + p,
              R: 92 + p * 6,
              T,
              rot: G.R.pick([-1, 1]),
            });
            e.flags |= 32;
            G.setAnim(e, 8);
            G.castSfx('splash', e.x, e.y);
            yield T - 0.8;
            bs(e, {
              shape: 'circle',
              x: q.x,
              y: q.y,
              r: 40,
              delay: 0.8,
              dmg: 1,
              style: 'void',
              color: '#8a5aff',
              sfx: 'splash',
            });
            yield* during(0.8, (dt, s) => {
              e.x = G.lerp(x0, q.x, Math.min(1, s / 0.7));
              e.y = G.lerp(y0, q.y, Math.min(1, s / 0.7));
            });
            e.x = q.x;
            e.y = q.y;
            e.flags &= ~32;
            G.setAnim(e, 6);
            act(e, 'shock', { x: e.x, y: e.y + 6, max: 140, v: 155, c0: '#8a7cff', c1: '#0a0a1e' });
            yield 0.7;
          }
          G.setAnim(e, 1);
          yield 0.7;
        },
        *stab(p) {
          for (let k = 0; k < 2 + p; k++) {
            yield* ooze(k ? 0.25 : 0.5, 150);
            G.setAnim(e, 3);
            const a = G.ai.aim(e, 0.25);
            bs(e, {
              shape: 'line',
              x: e.x,
              y: e.y,
              ang: a,
              len: 230,
              w: 18,
              delay: 0.7,
              active: 0.16,
              dmg: 1,
              style: 'slash',
              sfx: 'heavySlash',
              src: 'the pen',
            });
            yield 0.73;
            for (let i = 1; i < 5; i++) {
              const x = e.x + Math.cos(a) * i * 46;
              const y = e.y + Math.sin(a) * i * 46;
              if (G.shootable(G.tileAt(x, y))) {
                for (const s of [-1, 1]) {
                  shoot({ k: 'library_blot', x, y, a: a + s * HALF, s: 20, acc: 45, max: 90, life: 3 });
                }
              }
            }
            yield 0.28;
          }
          yield 0.8;
        },
      };
      while (true) {
        const p = phase(e);
        if (p !== d.was) {
          d.was = p;
          G.cast('f2end', 0);
          inv(e, true);
          G.setAnim(e, 3);
          G.clearBullets(e.x, e.y, 500);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('fungal_spores', e.x, e.y - 14, { n: 40, s: 130, cols: ['#8a7cff', '#0a0a1e', '#f4f0e4'] });
          yield 0.9;
          inv(e, false);
          d.n = 0;
          yield* ATK.erase(p);
        }
        yield* ooze(p === 3 ? 0.5 : 0.8);
        if (d.n-- <= 0) {
          d.n = p === 1 ? 1 : 1;
          yield* law(p);
        }
        yield* ATK[
          bag(e, p === 1 ? ['slide', 'strokes', 'split', 'stab'] : ['slide', 'strokes', 'split', 'stab', 'erase'])
        ](p);
      }
    },
  };
  G.fxTypes.library_note = (x, y) =>
    G.part({
      x,
      y,
      life: 0.95,
      shape: 'fn',
      fn: (c, p) => {
        c.globalAlpha = Math.min(1, p.t * 6);
        G.text(c, '*', Math.round(p.x), Math.round(p.y) - 8, '#ffe9a8', 'c', 2);
      },
    });
  // a quiet vignette + countdown drawn by every machine while silence is demanded
  shared.hushT = 0;
  shared.hushMax = 1;
  shared.hushId = 0;
  G.rpc.f2hush = (id, t) => {
    shared.hushT = t;
    shared.hushMax = t || 1;
    shared.hushId = id;
  };
  const glows = glowList('library', { face: { 3: [44, '#ffb02a', 0, 3, 0.42] }, haz: [34, '#ff9a2a', 0, 0, 0.3] });
  // four standing candles at the carpet corners light the boss room (scenery only)
  const posts = () => {
    const r = G.floor.rooms.find(q => q.type === 'boss');
    if (!r || !r.seen) return [];
    const x = (r.x + r.w / 2) * 16;
    const y = (r.y + r.h / 2) * 16;
    return [
      [-150, -96],
      [150, -96],
      [-150, 92],
      [150, 92],
    ].map(([a, b]) => ({ x: x + a, y: y + b, r: 96 }));
  };

  // used by the other files of this group
  Object.assign(shared, { drawRule, glows, posts });
}

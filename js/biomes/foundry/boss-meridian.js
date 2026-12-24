// Clockwork Foundry — boss: foundry_boss.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const {
    HALF,
    ball,
    during,
    room,
    inside,
    glide,
    face,
    bs,
    arena,
    bossOver,
    bag,
    inv,
    D,
    soft,
    ev,
    pat,
    ACT,
    act,
    lst,
    tellBox,
    ease,
    tally,
    leap,
    lead,
    phase,
  } = kit;
  const shared = G.kits.foundry;
  const { BR, HOT } = shared;

  // ---- boss: Old Meridian ----
  const HR = -HALF; // 12 o'clock

  G.paint(
    'foundry_dial',
    300,
    206,
    1,
    px => {
      const ring = (k, col, n) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          px(150 + Math.cos(a) * 146 * k, 103 + Math.sin(a) * 100 * k, 2, 2, col);
        }
      };
      ring(1, '#a87434', 520);
      ring(0.985, '#6e3d18', 520);
      ring(0.72, '#7a5224', 380);
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        const big = i % 5 === 0;
        const q = i % 15 === 0;
        const k0 = q ? 0.74 : big ? 0.8 : 0.93;
        px.line(
          150 + Math.cos(a) * 146 * k0,
          103 + Math.sin(a) * 100 * k0,
          150 + Math.cos(a) * 146 * 0.97,
          103 + Math.sin(a) * 100 * 0.97,
          big ? '#c98a38' : '#6e3d18',
          q ? 5 : big ? 3 : 1,
        );
      }
    },
    { outline: false },
  );
  /** ring that already has a radius, so frozen bullets read as a shape before they move */
  G.rpc.f2ring = ({ n, rad, ...b }) => {
    for (let i = 0; i < n; i++) {
      const a = b.a + (i / n) * TAU;
      G.rpc.shot('e', { ...b, a, x: b.x + Math.cos(a) * rad, y: b.y + Math.sin(a) * rad });
    }
  };
  // ---- Old Meridian: a clock that got up. The floor dial is his real face. ----

  const T450 = [HR + ((4 + 50 / 60) / 12) * TAU, HR + (50 / 60) * TAU];
  /** hands: seq = direction of every tick. The sector between a hand and its ghost is what the tick will hit; everything else is safe, on either side. */
  ACT.hands = {
    init(a) {
      a.i = -1;
      a.A = [[a.h, a.m]];
      for (const d of a.seq) {
        const q = a.A[a.A.length - 1];
        a.A.push([q[0] + d * a.hs, q[1] + d * a.ms]);
      }
      a.T = a.seq.map((_, i) => a.w0 + i * a.P + (a.frz >= 0 && i > a.frz ? 1.5 : 0));
      a.dur = a.T[a.T.length - 1] + 0.9;
      if (a.sec) {
        a.sa = a.h + PI;
        a.ss = lst(a, {
          shape: 'line',
          x: a.x,
          y: a.y,
          ang: a.sa,
          len: 262,
          w: 5,
          delay: a.w0,
          active: 60,
          tick: 0.8,
          dmg: 1,
          src: 'the second hand',
        });
      }
    },
    frozen: a => a.frz >= 0 && a.t > a.T[a.frz] + 0.35 && a.t < a.T[a.frz] + 0.35 + 1.2,
    step(a, dt) {
      const f = ACT.hands.frozen(a);
      if (f && !a.f) {
        a.f = 1;
        G.sfx('bell', a.x, a.y);
        for (const b of G.bullets) {
          if (b.team === 'e') {
            b.delay = 1.2;
            b.hide = 0;
          }
        }
      }
      for (let i = 0; i < a.T.length; i++) {
        if (i > a.i && a.t > a.T[i] - 0.55) {
          a.i = i;
          for (const [k, L, src] of [
            [0, 142, 'the hour hand'],
            [1, 284, 'the minute hand'],
          ]) {
            const p = a.A[i][k];
            const n = a.A[i + 1][k];
            lst(a, {
              shape: 'cone',
              x: a.x,
              y: a.y,
              len: L,
              ang: (p + n) / 2,
              arc: Math.abs(n - p) + 0.04,
              delay: Math.max(0.02, a.T[i] - a.t),
              active: 0.15,
              dmg: 1,
              src,
            });
          }
          if (a.seq[i] < 0) G.sfx('gear', a.x, a.y);
        }
        if (i > (a.done == null ? -1 : a.done) && a.t > a.T[i]) {
          a.done = i;
          G.sfx('stomp', a.x, a.y);
          G.sfx('click', a.x, a.y);
          G.shake(3);
        }
      }
      if (a.ss) {
        if (a.t > a.w0 && !f) a.sa += a.sec * dt;
        a.ss.ang = a.sa;
        a.ss.dmg = f ? 0 : 1;
      }
    },
    pos(a) {
      let i = 0;
      while (i < a.T.length && a.t > a.T[i]) i++;
      let h = a.A[i];
      if (i > 0) {
        const k = ease((a.t - a.T[i - 1]) / 0.14);
        const q = a.A[i - 1];
        h = [G.lerp(q[0], h[0], k), G.lerp(q[1], h[1], k)];
      }
      return [h, i];
    },
    under(c, a, px) {
      const [h, i] = ACT.hands.pos(a);
      const up = Math.min(1, a.t / 0.7);
      const out = Math.min(1, (a.dur - a.t) * 3);
      const f = ACT.hands.frozen(a);
      const next = a.A[i + 1];
      const left = i < a.T.length ? a.T[i] - a.t : 9;
      const x = a.x;
      const y = a.y;
      c.globalAlpha = out;
      if (next && left < a.P * 0.8 + 0.3 && !f) {
        const k = G.clamp(1 - left / (a.P * 0.8), 0, 1);
        const rev = a.seq[i] < 0;
        for (const [n, L, col] of [
          [0, 142, '#ffb04a'],
          [1, 284, '#7af0d0'],
        ]) {
          const p = a.A[i][n];
          const q = next[n];
          const lo = Math.min(p, q);
          const hi = Math.max(p, q);
          c.globalAlpha = (0.1 + 0.16 * k) * out;
          c.fillStyle = rev ? '#ff3a5a' : n ? '#ff5a4a' : '#ff8a2a';
          c.beginPath();
          c.moveTo(x, y);
          c.arc(x, y, L, lo, hi);
          c.closePath();
          c.fill();
          const w = Math.max(0, k * 1.1 - 0.1);
          c.globalAlpha = 0.22 * out * k;
          c.beginPath();
          c.moveTo(x, y);
          c.arc(x, y, L, q > p ? p : p - (p - q) * w, q > p ? p + (q - p) * w : p);
          c.closePath();
          c.fill();
          G.draw(c, n ? 'foundry_minhand' : 'foundry_hourhand', 0, x, y, { rot: q, alpha: 0.2 + 0.22 * k });
          c.globalAlpha = 0.7 * k * out;
          for (let r = 24; r < L; r += 14) {
            px(x + Math.cos(q) * r - 1, y + Math.sin(q) * r - 1, 3, 3, col);
          }
        }
      }
      const g = f ? ease((a.t - a.T[a.frz] - 0.35) * 4) : 0;
      const H = f ? G.lerp(h[0], h[0] + G.angDiff(h[0], T450[0]), g) : h[0];
      const M = f ? G.lerp(h[1], h[1] + G.angDiff(h[1], T450[1]), g) : h[1];
      const hot = i > 0 && a.t - a.T[i - 1] < 0.22;
      for (const [q, s, L, n] of [
        [M, 'foundry_minhand', 284, 1],
        [H, 'foundry_hourhand', 142, 0],
      ]) {
        G.draw(c, s, 0, x + 3, y + 5, { rot: q, alpha: 0.3 * out * up });
        const o = { rot: q, alpha: out };
        if (up < 1) {
          o.sx = up;
          o.sy = 1;
        }
        G.draw(c, s, 0, x, y, o);
        if (hot) {
          const d = a.seq[i - 1];
          const p = a.A[i - 1][n];
          c.globalAlpha = 0.5 * (1 - (a.t - a.T[i - 1]) / 0.22) * out;
          c.fillStyle = '#fff4d0';
          c.beginPath();
          c.moveTo(x, y);
          c.arc(x, y, L, d > 0 ? p : q, d > 0 ? q : p);
          c.closePath();
          c.fill();
          c.globalAlpha = out;
          px.line(x, y, x + Math.cos(q) * L, y + Math.sin(q) * L, '#ffffff', 3);
        }
      }
      if (a.ss && a.t > 0.4) {
        const q = a.sa;
        const live = a.t > a.w0;
        c.globalAlpha = out * (live ? 1 : 0.45);
        px.line(
          x - Math.cos(q) * 26,
          y - Math.sin(q) * 26,
          x + Math.cos(q) * 262,
          y + Math.sin(q) * 262,
          f ? '#8a98a8' : '#d0203a',
          3,
        );
        px.line(x, y, x + Math.cos(q) * 262, y + Math.sin(q) * 262, f ? '#c8d4e0' : '#ff9a8a', 1);
        px.disc(x - Math.cos(q) * 26, y - Math.sin(q) * 26, 4, '#d0203a');
      }
      c.globalAlpha = out;
      G.draw(c, 'foundry_hub', 0, x, y, { rot: H });
    },
    over(c, a) {
      if (!ACT.hands.frozen(a)) return;
      const k = Math.min(1, (a.t - a.T[a.frz] - 0.35) * 5, (a.T[a.frz] + 1.55 - a.t) * 5);
      c.globalAlpha = 0.34 * Math.max(0, k);
      c.fillStyle = '#b8c8e0';
      c.fillRect(G.cam.ox - 8, G.cam.oy - 8, G.view.w + 16, G.view.h + 16);
      c.globalAlpha = Math.max(0, k);
      c.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) {
        c.fillRect(
          Math.round(G.cam.ox + ((i * 97.3) % G.view.w)),
          Math.round(G.cam.oy + ((i * 61.7) % G.view.h)),
          1,
          1,
        );
      }
    },
  };
  /** pendulum: one swing per act, its height chosen at the top of the swing. The dotted path is the path. */
  ACT.pend = {
    init(a) {
      a.W = 0.85;
      a.dur = a.W + a.T + 0.1;
      a.s = lst(a, {
        shape: 'circle',
        x: a.x,
        y: a.y,
        r: 23,
        delay: a.W * 0.8,
        active: 9,
        tick: 0.9,
        dmg: 1,
        src: 'the pendulum',
        kb: 200,
      });
    },
    pt(a, k) {
      const f = Math.cos(k * PI) * a.dir;
      return [a.x - f * a.hw, a.y - f * f * 58];
    },
    step(a) {
      const k = ease2((a.t - a.W) / a.T);
      [a.s.x, a.s.y] = ACT.pend.pt(a, k);
      if (!a.w && a.t > a.W) {
        a.w = 1;
        G.sfx('heavySlash', a.x, a.y);
      }
    },
    under(c, a, px) {
      for (let i = 0; i <= 40; i++) {
        const [x, y] = ACT.pend.pt(a, i / 40);
        const on = (i + ((G.time * 14) | 0)) % 4 < 2;
        if (on) px(x - 1, y - 1, 3, 3, '#ff5a6a');
      }
      const [x, y] = ACT.pend.pt(a, ease2((a.t - a.W) / a.T));
      px.ell(x, y + 10, 22, 8, 'rgba(0,0,0,.45)');
    },
    over(c, a, px) {
      const [x, y] = ACT.pend.pt(a, ease2((a.t - a.W) / a.T));
      const X = a.x;
      const Y = a.y - 330;
      c.globalAlpha = Math.min(1, a.t * 4, (a.dur - a.t) * 6);
      px.line(X, Y, x, y - 14, '#3a2010', 5);
      px.line(X - 1, Y, x - 1, y - 14, '#e8b04a', 2);
      if (a.t > a.W) {
        for (let i = 1; i < 4; i++) {
          const [u, v] = ACT.pend.pt(a, ease2((a.t - a.W - i * 0.035) / a.T));
          px.disc(u, v - 4, 21 - i * 3, 'rgba(255,192,74,.18)');
        }
      }
      px.disc(x, y - 4, 24, DARK);
      ball(px, x, y - 4, 23, 23, BR);
      px.disc(x, y - 4, 13, '#6e3d18');
      ball(px, x, y - 4, 11, 11, HOT);
      px(x - 13, y - 18, 6, 2, '#fff8d8');
    },
  };
  const ease2 = k => {
    k = G.clamp(k, 0, 1);
    return 0.5 - (Math.cos(k * PI) / 2) * 0.55 - (1 - 2 * k) * 0.225;
  }; // quicker at the ends than a real pendulum: less hanging about
  /** the cuckoo on its spring */
  ACT.cuckoo = {
    init(a) {
      a.dur = 1.55;
    },
    step(a) {
      const e = G.enemy(a.eid);
      if (!e) {
        a.dur = 0;
        return;
      }
      if (!a.s) {
        a.s = lst(a, {
          shape: 'line',
          x: e.x,
          y: e.y - 4,
          ang: a.ang,
          len: a.len,
          w: 22,
          delay: 0.7,
          active: 0.2,
          dmg: 2,
          src: 'the clock',
        });
      }
      if (a.t > 0.7 && !a.q) {
        a.q = 1;
        G.sfx('chime', e.x, e.y);
        G.sfx('slash', e.x, e.y);
        G.shake(3);
      }
    },
    ext: a =>
      a.t < 0.7
        ? 0.08 * Math.min(1, a.t * 3)
        : a.t < 0.8
          ? (a.t - 0.7) * 10
          : a.t < 1.25
            ? 1
            : Math.max(0, 1 - (a.t - 1.25) / 0.3),
    under(c, a) {
      const e = G.enemy(a.eid);
      if (e && a.t < 0.7) tellBox(c, e.x, e.y - 4, a.ang, a.len, 22, a.t / 0.7);
    },
    over(c, a, px) {
      const e = G.enemy(a.eid);
      if (!e) return;
      const k = ACT.cuckoo.ext(a);
      const L = k * a.len;
      const C = Math.cos(a.ang);
      const S = Math.sin(a.ang);
      const x0 = e.x;
      const y0 = e.y - 30 + k * 22;
      const X = x0 + C * L;
      const Y = y0 + S * L;
      const n = Math.max(3, (L / 7) | 0);
      for (let i = 0; i < n; i++) {
        const u = (i / n) * L;
        const w = (i % 2 ? 1 : -1) * (7 - k * 3);
        const u1 = ((i + 1) / n) * L;
        px.line(x0 + C * u - S * w, y0 + S * u + C * w, x0 + C * u1 + S * w, y0 + S * u1 - C * w, DARK, 3);
        px.line(x0 + C * u - S * w, y0 + S * u + C * w, x0 + C * u1 + S * w, y0 + S * u1 - C * w, '#b4c8c8', 1);
      }
      G.draw(c, 'foundry_bird', a.t < 0.7 ? 0 : a.t < 0.95 ? 1 : 2, X, Y, {
        rot: a.ang > HALF || a.ang < -HALF ? a.ang - PI : a.ang,
        flip: a.ang > HALF || a.ang < -HALF,
      });
    },
  };

  // body: face without its case, so it can roll

  const perim = (A, s) => {
    const m = 30;
    const R = 72;
    const x0 = A.x0 + m;
    const y0 = A.y0 + m;
    const x1 = A.x1 - m;
    const y1 = A.y1 - m;
    const w = x1 - x0 - 2 * R;
    const h = y1 - y0 - 2 * R;
    const q = R * HALF;
    const L = 2 * (w + h) + 4 * q;
    s = ((s % L) + L) % L;
    const seg = [
      [w, u => [x0 + R + u, y0]],
      [q, u => [x1 - R + Math.sin(u / R) * R, y0 + R - Math.cos(u / R) * R]],
      [h, u => [x1, y0 + R + u]],
      [q, u => [x1 - R + Math.cos(u / R) * R, y1 - R + Math.sin(u / R) * R]],
      [w, u => [x1 - R - u, y1]],
      [q, u => [x0 + R - Math.sin(u / R) * R, y1 - R + Math.cos(u / R) * R]],
      [h, u => [x0, y1 - R - u]],
      [q, u => [x0 + R - Math.cos(u / R) * R, y0 + R - Math.sin(u / R) * R]],
    ];
    for (const [l, f] of seg) {
      if (s <= l) return [...f(s), L];
      s -= l;
    }
    return [x0 + R, y0, L];
  };
  G.enemies.foundry_boss = {
    name: 'Meridian',
    title: 'The Hour That Would Not Pass',
    floor: 2,
    boss: true,
    hp: 1100,
    touch: 0,
    speed: 46,
    r: 24,
    cost: 99,
    heavy: true,
    fly: true,
    color: '#e8b04a',
    noShadow: true,
    zoff: 14,
    // anim 0 drop in, 1 trotting, 2 crouch / winding, 3 fury, 4 airborne (.55s), 5 dizzy, 6 rolling (aux2 = angle), 7 doors open, 8 landed
    draw(c, e, o) {
      const a = e.anim;
      const px = G.pen(c);
      const last = e.hp / e.maxHp < 0.34;
      const mad = a === 2 || a === 3 || a === 7;
      const t = e.t;
      const x = Math.round(e.x + (a === 3 ? Math.sin(G.time * 80) * 2 : 0));
      const roll = a === 6;
      const hop =
        a === 0
          ? (1 - Math.min(1, e.at / 0.55) ** 2) * 200
          : a === 4
            ? Math.sin(Math.min(1, e.at / 0.55) * PI) * 62
            : 0;
      const sq =
        a === 2 ? 0.88 + Math.sin(G.time * 40) * 0.02 : a === 8 ? 0.8 + Math.min(0.2, e.at * 0.9) : a === 4 ? 1.08 : 1;
      const trot = a === 1 ? Math.abs(Math.sin(e.at * 9)) * 4 : 0;
      const y = Math.round(e.y - hop);
      px.ell(e.x, e.y + 10, 30 - hop * 0.1, 9 - hop * 0.03, 'rgba(0,0,0,.45)');
      const cy = roll ? y - 22 : y - 32 * sq - trot + (a === 5 ? 9 : 0);
      const rot = roll
        ? e.aux2
        : a === 5
          ? Math.sin(e.at * 6) * 0.22 * Math.max(0.2, 1 - e.at)
          : a === 4
            ? e.face * 0.12
            : Math.sin(e.at * 9) * (a === 1 ? 0.05 : 0);
      const g = roll ? e.aux2 : t * (mad ? 1.6 : 0.5);
      if (!roll) {
        D(c, 'foundry_bgear2', 0, x - 30, cy + 10, o, { rot: g, flip: false, flash: 0 });
        D(c, 'foundry_bgear2', 0, x + 30, cy + 6, o, { rot: -g, flip: false, flash: 0 });
        for (const s of [-1, 1]) {
          for (const b of [0, 1]) {
            const ph = e.at * 9 + (s > 0 ? PI : 0) + b * 1.8;
            const st = a === 1 ? Math.sin(ph) * 7 : 0;
            const li = a === 1 ? Math.max(0, Math.cos(ph)) * 5 : 0;
            const up = a === 4 || a === 0 ? 8 : 0;
            const fx = x + s * (13 + b * 12) + st;
            const fy = y + 9 - li - (a === 4 ? 4 : 0) + up;
            const hx = x + s * (9 + b * 7);
            const hy = cy + 24;
            const kx = (hx + fx) / 2 + s * 7;
            const ky = (hy + fy) / 2 - 3;
            for (const [col, w] of [
              [DARK, 5],
              [b ? '#5c5450' : '#3a3434', 3],
            ]) {
              px.line(hx, hy, kx, ky, col, w);
              px.line(kx, ky, fx, fy, col, w);
            }
            px(kx - 1, ky - 1, 2, 2, '#a07c48');
            px(fx - 4 + s, fy, 8, 3, DARK);
            px(fx - 3 + s, fy, 6, 2, '#54504e');
            px(fx - 3 + s, fy, 4, 1, '#7c766e');
          }
        }
      }
      soft(c, 'foundry_face3', last ? 2 : mad ? 1 : 0, x, cy, o, { flip: false, rot, sx: 2 - sq, sy: sq });
      c.translate(x, cy);
      c.rotate(rot);
      const q = G.pen(c);
      let tp = null;
      let bd = 1e9;
      for (const p of G.players) {
        const d = G.dist(p.x, p.y, x, y);
        if (!p.dead && d < bd) {
          bd = d;
          tp = p;
        }
      }
      const ea = (tp ? G.ang(x, cy, tp.x, tp.y) : 0) - rot;
      const shut = a === 5 || a === 8 || (a === 0 && e.at < 1.3);
      for (const X of [-9, 9]) {
        if (shut) {
          q(X - 2, -2, 5, 1, '#e8b04a');
        } else {
          q.disc(X + Math.cos(ea) * 1.4, -2.5 + Math.sin(ea) * 1.2, mad ? 2.4 : 2, last ? '#ff4a2a' : '#ffa53a');
          q(X + Math.cos(ea) * 1.4 - 1, -4 + Math.sin(ea), 1, 1, '#fff');
        }
      }
      const H = kit.acts.find(k => k.k === 'hands' && k.eid === e.id);
      const P = H ? ACT.hands.pos(H)[0] : [e.aux + t * 0.1, HR + t * 1.2];
      for (const [b, L, w, col] of [
        [P[0], 15, 4, '#1e2226'],
        [P[1], 24, 2, '#1e2226'],
      ]) {
        q.line(0, 0, Math.cos(b) * L, Math.sin(b) * L, DARK, w + 2);
        q.line(0, 0, Math.cos(b) * L, Math.sin(b) * L, col, w);
      }
      q.disc(0, 0, 3, '#e8b04a');
      if (a === 7) {
        q(-9, -31, 18, 13, DARK);
        q(-13, -31, 4, 13, '#b8782a');
        q(9, -31, 4, 13, '#b8782a');
      }
      if (roll && ev(2)) G.fx('foundry_cogs', e.x, e.y + 8, { n: 2 });
      if (last && ev(6)) G.fx('foundry_steam', x + G.R.range(-26, 26), cy, { n: 1, r: 8, up: 24 });
      if (a === 0 && e.at > 0.5 && e.at < 0.56) {
        G.shake(7);
        G.fx('foundry_steam', x, e.y, { n: 12, r: 60 });
      }
      if (a === 5 && ev(10)) G.fx('foundry_cogs', x, cy - 20, { n: 1 });
    },
    onHurt(e, d, pid) {
      tally(e, d, pid);
    },
    onDeath: bossOver,
    *brain(e) {
      const A = room(e);
      const d = e.data;
      const land = r => {
        G.castFx('foundry_steam', e.x, e.y + 6, { n: 8, r: 40 });
        G.castSfx('stomp', e.x, e.y);
        if (r) act(e, 'shock', { x: e.x, y: e.y + 6, max: r, v: 165 });
      };
      if (!d.intro) {
        d.intro = 1;
        d.was = 1;
        e.x = A.cx;
        e.y = A.cy;
        e.aux = HR;
        inv(e, true);
        G.setAnim(e, 0);
        yield 0.55;
        G.castSfx('stomp', e.x, e.y);
        yield 0.9;
        for (let i = 0; i < 3; i++) {
          G.castSfx('bell', e.x, e.y);
          yield 0.25;
        }
        G.castSfx('bossRoar', e.x, e.y);
        inv(e, false);
      }
      const trot = function* (T, sp = 62) {
        G.setAnim(e, 1);
        yield* during(T, dt => {
          const q = lead(e, 0);
          if (G.dist(e.x, e.y, q.x, q.y) > 60) {
            const p = inside(e, q.x, q.y, 40);
            glide(e, p.x, p.y, sp, dt);
          }
        });
      };
      const hopTo = function* (x, y, shock, tell = 0.4) {
        const p = inside(e, x, y, 40);
        G.setAnim(e, 2);
        bs(e, {
          shape: 'circle',
          x: p.x,
          y: p.y + 4,
          r: 27,
          delay: tell + 0.55,
          dmg: 1,
          style: 'blast',
          quiet: 1,
          color: '#ffc04a',
          src: 'Meridian',
        });
        yield tell;
        yield* leap(e, p.x, p.y, 0.55, 4);
        G.setAnim(e, 8);
        land(shock);
        yield 0.32;
      };
      const belts = function* (dir) {
        const R = arena(e);
        const cx = Math.floor(A.cx / 16);
        const cy = Math.floor(A.cy / 16);
        const hx = Math.min(8, (A.r.w >> 1) - 3);
        const hy = Math.min(5, (A.r.h >> 1) - 2);
        const L = [];
        for (let x = -hx; x < hx; x++) L.push([x, -hy, 0]);
        for (let y = -hy; y < hy; y++) L.push([hx, y, 1]);
        for (let x = hx; x > -hx; x--) L.push([x, hy, 2]);
        for (let y = hy; y > -hy; y--) L.push([-hx, y, 3]);
        let i = 0;
        for (const [x, y, m] of L) {
          const corner = Math.abs(x) === hx && Math.abs(y) === hy;
          R.set(
            cx + x,
            cy + y,
            T.SPEC,
            dir > 0 ? m : corner ? (x > 0 ? (y > 0 ? 3 : 2) : y > 0 ? 0 : 1) : [2, 3, 0, 1][m],
          );
          if (++i % 3 === 0) yield 0.03;
        }
      };
      const ATK = {
        *hands(p) {
          // the centrepiece
          yield* hopTo(A.cx, A.cy, 0, 0.3);
          const n = p === 1 ? 6 : 8;
          const seq = Array.from({ length: n }, (_, i) => (p > 1 && i > 1 && i % 3 === 2 ? -1 : 1));
          const frz = p === 3 ? 4 : -1;
          const t = lead(e, 0);
          const a0 = G.ang(A.cx, A.cy, t.x, t.y);
          const P = [0, 1.25, 1.12, 1.02][p];
          G.setAnim(e, 3);
          const id = act(e, 'hands', {
            x: Math.round(A.cx),
            y: Math.round(A.cy),
            h: a0 + PI * 0.7,
            m: a0 - 1.9,
            hs: 0.5,
            ms: 1.22,
            seq,
            P,
            w0: 1.7,
            frz,
            sec: p > 1 ? (p === 3 ? 0.75 : 0.6) : 0,
          });
          G.castSfx('bell', e.x, e.y);
          yield 1.2;
          for (let i = 0; i < n; i++) {
            if (frz >= 0 && i === frz + 1) {
              G.setAnim(e, 8);
              yield 1.5;
            } // ten to five. He looks at the door.
            if (i % 2 === 1 || p > 1) {
              const q = lead(e, 0);
              const a = G.ang(A.cx, A.cy, q.x, q.y) + (i % 2 ? 0.9 : -0.9);
              const r = i % 2 ? 78 : 46;
              const w = inside(e, A.cx + Math.cos(a) * r, A.cy + Math.sin(a) * r * 0.8, 40);
              const T0 = P - 0.32 - 0.55;
              G.setAnim(e, 2);
              yield Math.max(0.05, T0);
              yield* leap(e, w.x, w.y, 0.55, 4);
              G.setAnim(e, 8);
              G.castSfx('stomp', e.x, e.y);
              G.castFx('dust', e.x, e.y + 8);
              if (p === 3 && i % 3 === 0) {
                pat('fan', {
                  k: 'foundry_cog',
                  x: e.x,
                  y: e.y - 8,
                  a: G.ai.aim(e),
                  n: 3,
                  arc: 0.7,
                  s: 78,
                  life: 4,
                  sfx: 'eshoot',
                });
              }
              yield 0.32;
            } else {
              G.setAnim(e, 3);
              yield P;
            }
          }
          yield 0.5;
          G.setAnim(e, 5);
          G.castFx('foundry_steam', e.x, e.y - 30, { n: 6, r: 16 });
          yield 1.4;
        },
        *roll(p) {
          // folds his legs and bowls along the skirting board, then straight at you
          let s = 0;
          let b = 1e9;
          const L = perim(A, 0)[2];
          for (let i = 0; i < L; i += 16) {
            const q = perim(A, i);
            const k = G.dist(q[0], q[1], e.x, e.y);
            if (k < b) {
              b = k;
              s = i;
            }
          }
          const q = perim(A, s);
          yield* hopTo(q[0], q[1], 0, 0.25);
          G.setAnim(e, 2);
          yield 0.4;
          let dir = G.R.pick([-1, 1]);
          G.setAnim(e, 6);
          const rim = bs(e, {
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 21,
            active: 40,
            tick: 0.9,
            dmg: 1,
            style: 'none',
            follow: e.id,
            kb: 180,
            src: 'Old Meridian, rolling',
          });
          let v = 60;
          let spit = 0.5;
          let turned = 0;
          const far = p === 1 ? 0.8 : 1.15;
          let gone = 0;
          while (gone < L * far) {
            const dt = (yield 0) || 0;
            v = Math.min(200 + p * 25, v + 320 * dt);
            const o = [e.x, e.y];
            s += dir * v * dt;
            gone += v * dt;
            const n = perim(A, s);
            e.x = n[0];
            e.y = n[1];
            e.aux2 = G.r2((e.aux2 + (dir * v * dt) / 26) % TAU);
            spit -= dt;
            if (spit <= 0) {
              spit = 0.42;
              const a = G.ang(e.x, e.y, A.cx, A.cy);
              pat('fan', {
                k: 'foundry_cog',
                x: e.x,
                y: e.y - 6,
                a: a + dir * 0.35,
                n: 2,
                arc: 0.5,
                s: 62,
                life: 4,
                sfx: 'eshoot',
              });
            }
            if (p > 1 && !turned && gone > L * 0.5) {
              turned = 1;
              G.castSfx('gear', e.x, e.y);
              G.castFx('foundry_cogs', e.x, e.y, { n: 14 });
              yield 0.35;
              dir = -dir;
              v = 40;
            }
          }
          for (let k = 0; k < p; k++) {
            const a = G.ai.aim(e, 0.2);
            const D = 460;
            G.setAnim(e, 2);
            bs(e, {
              shape: 'line',
              x: e.x,
              y: e.y,
              ang: a,
              len: 330,
              w: 42,
              delay: 0.6,
              active: 0.04,
              dmg: 0,
              style: 'slash',
            });
            G.castSfx('gear', e.x, e.y);
            yield 0.6;
            G.setAnim(e, 6);
            let g = 0;
            yield* during(1.4, dt => {
              const nx = e.x + Math.cos(a) * 350 * dt;
              const ny = e.y + Math.sin(a) * 350 * dt;
              const w = inside(e, nx, ny, 28);
              g += 350 * dt;
              e.aux2 = G.r2((e.aux2 + (Math.sign(Math.cos(a) || 1) * 350 * dt) / 26) % TAU);
              e.x = w.x;
              e.y = w.y;
              return Math.abs(w.x - nx) + Math.abs(w.y - ny) > 0.5;
            });
            G.castSfx('stomp', e.x, e.y);
            G.castFx('blast', e.x, e.y, { r: 30, color: '#ffc04a' });
            pat('fan', { k: 'foundry_cog', x: e.x, y: e.y - 6, a: a + PI, n: 5 + p, arc: 2, s: 80, life: 4 });
            if (k < p - 1) yield 0.15;
          }
          G.stopStrike(rim);
          G.setAnim(e, 5);
          yield 1.5;
        },
        *stomp(p) {
          for (let i = 0; i < 2 + p; i++) {
            const q = lead(e, 0.35);
            yield* hopTo(q.x, q.y, i === 1 + p ? 210 : 120, i ? 0.22 : 0.4);
          }
          G.setAnim(e, 5);
          yield 1;
        },
        *cuckoo(p) {
          for (let i = 0; i < 1 + p; i++) {
            yield* trot(0.55, 90);
            const q = lead(e, 0.15);
            const a = G.ang(e.x, e.y - 4, q.x, q.y - 3);
            face(e);
            G.setAnim(e, 7);
            act(e, 'cuckoo', { ang: a, len: 150 });
            yield i < p ? 0.98 : 1.55;
          }
          G.setAnim(e, 5);
          yield 0.8;
        },
        *pendulum(p) {
          G.setAnim(e, 3);
          G.castSfx('bell', e.x, e.y);
          yield 0.4;
          let dir = G.R.pick([-1, 1]);
          for (let i = 0; i < 2 + p; i++) {
            const q = lead(e, 0);
            act(e, 'pend', {
              x: Math.round(A.cx),
              y: Math.round(G.clamp(q.y + 6, A.y0 + 50, A.y1 - 24)),
              hw: A.w / 2 - 20,
              dir,
              T: 1.25 - p * 0.08,
            });
            dir = -dir;
            if (i % 2) {
              yield 0.3;
              const z = lead(e, 0.3);
              yield* hopTo(z.x, z.y, 90, 0.35);
              yield 0.35;
            } else {
              yield* trot(1.75);
            }
          }
          yield 0.4;
        },
      };
      while (true) {
        const p = phase(e);
        if (p !== d.was) {
          d.was = p;
          inv(e, true);
          G.cast('f2end', 0);
          G.clearBullets(e.x, e.y, 500);
          G.setAnim(e, 3);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('foundry_steam', e.x, e.y, { n: 24, r: 90 });
          yield 0.9;
          inv(e, false);
          yield* belts(p === 2 ? 1 : -1);
          yield* ATK.hands(p);
        }
        yield* trot(p === 3 ? 0.5 : 0.9);
        yield* ATK[
          bag(e, p === 1 ? ['hands', 'roll', 'cuckoo', 'stomp'] : ['hands', 'roll', 'cuckoo', 'stomp', 'pendulum'])
        ](p);
      }
    },
  };
}

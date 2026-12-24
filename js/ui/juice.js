// Interface — timing, shards, slams: the effects of the interface.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, clamp, C, col } = shared;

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
    if (!shared.mobC[id]) shared.mob(id);
    return shared.mobC[id] ? shared.mobC[id].height : 60;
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
    shared.E = null;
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
    const B = shared.H.bar;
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
      shared.H.bar = null;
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

  // used by the other files of this group
  Object.assign(shared, {
    calm,
    J,
    back,
    outc,
    seg01,
    shards,
    stepShards,
    kick,
    off,
    slamW,
    woodFit,
    lean,
    popOf,
    popFx,
    juiceUnder,
    juiceOver,
  });
}

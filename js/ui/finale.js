// Interface — the scene at the end of a run.
'use strict';
{
  const shared = G.kits.ui;
  const { ui, C, col, spect, cIcon, calm, J, back, outc, seg01, shards, stepShards, kick, off, slamW, woodFit, lean } =
    shared;

  // ================= the end of a run =================
  shared.E = null;
  shared.lastHit = null;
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
    shared.lastHit = { pid: p.id, src, b: b && { k: b.k, x: b.x, y: b.y, a: b.a, t: b.t }, e };
  });
  const LAT = [0.95, 2.05, 3.0, 4.75]; // title, tiles, embers, the quiet line
  function beginEnd(win) {
    if (shared.E) return;
    const me =
      G.locals().find(p => p.downed) ||
      G.locals()[0] ||
      G.players.find(p => spect() && p.id === G.net.spectate.target) ||
      G.players[0];
    shared.E = {
      win,
      t: 0,
      at: performance.now(),
      me,
      st: { n: 0 },
      tn: 0,
      em: null,
      c: 0,
      hit: !win && shared.lastHit && me && shared.lastHit.pid === me.id ? shared.lastHit : null,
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
  ui.seq = () => !!shared.E;
  /** any press: first finishes the show, the next goes again */
  ui.endPress = () => {
    if (!shared.E) return;
    const now = performance.now();
    if (now - shared.E.at < 420) return;
    if (!shared.E.fin) {
      if (!shared.E.end) {
        if (!shared.E.win && G.isHost()) {
          G.endRun(false);
        } else {
          shared.E.want = true;
          return;
        }
      }
      finishEnd();
      shared.E.sk = now;
      return;
    }
    if (now - (shared.E.sk || 0) < 220 || now - shared.E.finAt < 220) return;
    if (!shared.E.win) shared.toTavern();
  };
  function finishEnd() {
    if (!shared.E || shared.E.fin) return;
    shared.E.fin = true;
    shared.E.finAt = performance.now();
    shared.E.t = 99;
    shared.E.c = shared.E.end ? shared.E.end.got : 0;
    J.p.length = 0;
    shared.E.em = [];
    shared.E.tn = 99;
    showEndUi();
    G.sfx('stamp');
  }
  function showEndUi() {
    if (shared.E && !shared.E.dom && shared.E.end) {
      shared.E.dom = true;
      ui.show('end', shared.E.end);
    }
  }
  /** where things sit: portrait stacks, landscape spreads */
  function endLay() {
    const V = G.view;
    const port = V.h > V.w;
    const T = port
      ? shared.E.win
        ? ['THE EMBER', 'WAKES']
        : ['THE DARK', 'CLOSES IN']
      : [shared.E.win ? 'THE EMBER WAKES' : 'THE DARK CLOSES IN'];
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
    const x = shared.E;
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
    const x = shared.E;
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
      if (shared.E && !G.floor) shared.E = null;
      if (!shared.E) return r0(c, dt);
      if (shared.E.snap && shared.E.snap.width === G.view.w && shared.E.snap.height === G.view.h) return drawEnd(c, dt);
      shared.E.snap = null;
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
      const S = (shared.E.snap = G.canvas(V.w, V.h));
      const M = (shared.E.mono = G.canvas(V.w, V.h));
      S.getContext('2d').drawImage(c.canvas, 0, 0);
      const m = M.getContext('2d');
      m.drawImage(S, 0, 0);
      m.globalCompositeOperation = 'saturation';
      m.fillStyle = '#808080';
      m.fillRect(0, 0, V.w, V.h);
      m.globalCompositeOperation = 'multiply';
      m.fillStyle = shared.E.win ? '#d8a070' : '#9aa0c4';
      m.fillRect(0, 0, V.w, V.h);
      shared.E.ox = G.cam.ox;
      shared.E.oy = G.cam.oy;
      const p = shared.E.me;
      shared.E.hx = p ? p.x - shared.E.ox : V.w / 2;
      shared.E.hy = p ? p.y - shared.E.oy : V.h / 2;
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

  // used by the other files of this group
  Object.assign(shared, { beginEnd });
}

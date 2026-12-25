// Interface — aiming marks, watching others, arrows to the boss and to the last foes.
'use strict';
{
  const shared = G.kits.ui;
  const {
    ui,
    inp,
    clamp,
    C,
    FLOORS,
    RAR,
    col,
    spect,
    spr,
    iconOf,
    cIcon,
    plate,
    calm,
    J,
    back,
    outc,
    seg01,
    shards,
    kick,
    off,
    slamW,
    woodFit,
    juiceUnder,
    juiceOver,
    H,
    hearts,
    ability,
    touchPad,
    pauseDisc,
    minimap,
    vignette,
    prompt,
  } = shared;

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
    const on = !!(
      p &&
      inp.hintOf(p) === 'kbm' &&
      !shared.cur &&
      !p.downed &&
      !G.paused &&
      G.state === 'play' &&
      !shared.E
    );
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
    if (shared.E) return crossHud(null);
    H.ph += dt;
    H.watch = null;
    shared.liveSheet(dt);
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
      ability(c, me, 'dash', bx - 22, by + 2, 9, true, sch);
      ability(c, me, 'alt', bx, by + 2, 9, true, sch);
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
    if (shared.cur === 'map') return shared.resume();
    if (G.state !== 'play' || shared.cur || shared.E || !G.floor) return;
    G.sfx('page');
    shared.mapTab = 'map';
    shared.mapSel = null;
    if (inp.scheme === 'pad') shared.dom.classList.add('nav');
    ui.show('map');
    shared.setPause(true);
  };
  ui.canvasTap = (x, y) => {
    if (ui.walking()) {
      shared.T.tap(x, y);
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

  // used by the other files of this group
  Object.assign(shared, { CCOL, cross, crossUnit, crossHud });
}

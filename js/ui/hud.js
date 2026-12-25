// Interface — the display during play: health, abilities, relics, map corner.
'use strict';
{
  const MAPT = G.T;
  const shared = G.kits.ui;
  const { ui, inp, clamp, C, RAR, col, kit, spr, iconOf, cIcon, pie, disc, plate, calm, J, shards, popOf, popFx } =
    shared;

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
    for (const n of ['dash', 'alt', 'a1', 'a2', 'ult', 'use']) {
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

  // used by the other files of this group
  Object.assign(shared, { H, hearts, ability, touchPad, pauseDisc, minimap, vignette, prompt });
}

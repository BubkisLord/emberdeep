// Interface — the display during play: health, abilities, relics, map corner.
'use strict';
{
  const MAPT = G.T;
  const shared = G.kits.ui;
  const { ui, inp, clamp, C, RAR, col, kit, spr, iconOf, cIcon, disc, plate, calm, popOf, popFx } = shared;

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
  // an icon with the life gone out of it, for an ability that is not ready
  const deadIcons = {};
  function deadIcon(name, letter) {
    const key = name || letter;
    if (deadIcons[key]) return deadIcons[key];
    const im = (deadIcons[key] = G.canvas(20, 20));
    const x = im.getContext('2d');
    cIcon(x, name, 10, 10, letter);
    const px = x.getImageData(0, 0, 20, 20);
    const d = px.data;
    for (let i = 0; i < d.length; i += 4) {
      const grey = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.42;
      d[i] = grey * 0.95 + 8;
      d[i + 1] = grey * 0.92 + 7;
      d[i + 2] = grey * 1.1 + 12;
    }
    x.putImageData(px, 0, 0);
    return im;
  }
  /** an ember that burns round a square tile, clockwise from the middle of its top; done: 0..1 */
  function burningRim(c, x, y, size, done, outer, inner) {
    const half = size / 2;
    let left = Math.round(size * 4 * done);
    let tip = null;
    for (const [side, long] of [
      ['top', half],
      ['right', size],
      ['bottom', size],
      ['left', size],
      ['top2', half],
    ]) {
      const n = Math.min(left, long);
      if (n <= 0) break;
      left -= n;
      for (const [depth, colour] of [
        [1, inner],
        [0, outer],
      ]) {
        c.fillStyle = colour;
        if (side === 'top') c.fillRect(x + half, y + depth, n, 1);
        else if (side === 'top2') c.fillRect(x, y + depth, n, 1);
        else if (side === 'right') c.fillRect(x + size - 1 - depth, y, 1, n);
        else if (side === 'bottom') c.fillRect(x + size - n, y + size - 1 - depth, n, 1);
        else c.fillRect(x + depth, y + size - n, 1, n);
      }
      if (side === 'top') tip = [x + half + n - 2, y];
      else if (side === 'top2') tip = [x + n - 2, y];
      else if (side === 'right') tip = [x + size - 2, y + n - 2];
      else if (side === 'bottom') tip = [x + size - n, y + size - 2];
      else tip = [x, y + size - n];
    }
    if (tip && done < 1) {
      c.fillStyle = '#fff2c0';
      c.fillRect(tip[0], tip[1], 2, 2);
    }
  }
  // the same round a touch button: its rim's pixels in the order they catch fire
  const rounds = {};
  function burningRing(c, x, y, r, done, outer, inner) {
    let ring = rounds[r];
    if (!ring) {
      ring = rounds[r] = [];
      for (let dy = -r; dy < r; dy++) {
        for (let dx = -r; dx < r; dx++) {
          const far = Math.hypot(dx + 0.5, dy + 0.5);
          if (far > r || far <= r - 2) continue;
          const turn = Math.atan2(dx + 0.5, -dy - 0.5) / (Math.PI * 2);
          ring.push({ dx, dy, inside: far <= r - 1, at: turn < 0 ? turn + 1 : turn });
        }
      }
    }
    for (const q of ring) {
      if (q.at > done) continue;
      c.fillStyle = done < 1 && q.at > done - 0.03 ? '#fff2c0' : q.inside ? inner : outer;
      c.fillRect(x + q.dx, y + q.dy, 1, 1);
    }
  }
  /** one ability tile centred at x,y: grey while it recharges, with an ember burning round it until it is ready */
  function ability(c, p, key, x, y, r, scheme) {
    const A = key === 'dash' ? { icon: 'u_dash', name: 'Dash' } : kit(p, key);
    const max = key === 'dash' ? p.stats.dashCd : (A.cd || 1) * ((G.infusionOf(p, key) || {}).cd || 1);
    const cd = key === 'dash' ? p.dashCdT : key === 'ult' ? 0 : p.cd[key];
    const ready = key === 'ult' ? p.ult >= 100 : !(cd > 0);
    const done = key === 'ult' ? clamp(p.ult / 100, 0, 1) : 1 - clamp(cd / max, 0, 1);
    const pq = popOf(p, key, ready);
    const placing = p.tgt && p.tgt.slot === key;
    const keyY = Math.round(y - r) + r * 2 + 1;
    if (pq.t < 0.16 && !calm()) y -= pq.t < 0.08 ? 2 : 1;
    const x0 = Math.round(x - r);
    const y0 = Math.round(y - r);
    const size = r * 2;
    const letter = (A.name || key)[0];
    c.fillStyle = C.ink;
    c.fillRect(x0 - 1, y0, size + 2, size);
    c.fillRect(x0, y0 - 1, size, size + 2);
    c.fillStyle = C.s1;
    c.fillRect(x0, y0, size, size);
    c.save();
    c.beginPath();
    c.rect(x0, y0, size, size);
    c.clip();
    if (ready) cIcon(c, iconOf(A.icon), x, y, letter);
    else c.drawImage(deadIcon(iconOf(A.icon), letter), Math.round(x) - 10, Math.round(y) - 10);
    c.restore();
    c.strokeStyle = '#262231';
    c.strokeRect(x0 + 0.5, y0 + 0.5, size - 1, size - 1);
    if (placing) burningRim(c, x0, y0, size, 1, H.ph % 0.3 < 0.15 ? '#fff' : C.glow, C.ember);
    else if (ready && key === 'ult') {
      burningRim(c, x0, y0, size, 1, Math.sin(H.ph * 7) > 0 && !calm() ? '#fff2c0' : C.glow, C.ember);
    } else burningRim(c, x0, y0, size, done, ready ? '#ffd060' : '#ff9a3c', ready ? '#b8862c' : '#a8481f');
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
    if (lb && r > 7) G.text(c, lb, x + 0.5, keyY, ready ? C.glow : C.dim, 'c');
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
      const letter = (A.name || n)[0].toUpperCase();
      if (rdy) cIcon(c, iconOf(A.icon), b.x, b.y, letter);
      else c.drawImage(deadIcon(iconOf(A.icon), letter), Math.round(b.x) - 10, Math.round(b.y) - 10);
      if (n !== 'use') {
        const colours = rdy ? ['#ffd060', '#b8862c'] : ['#ff9a3c', '#a8481f'];
        burningRing(c, Math.round(b.x), Math.round(b.y), r, 1 - k, ...colours);
      }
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
  Object.assign(shared, { H, ability, touchPad, pauseDisc, minimap, vignette, prompt });
}

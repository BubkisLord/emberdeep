// sewers — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const { min, max, floor, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    DX,
    DY,
    B,
    live,
    cx,
    cy,
    sfx,
    rnd,
    blobs,
    ctlOf,
    sx,
    W,
    foes,
    folk,
    ground,
    light,
    hit,
    blast,
    key,
    def,
    slider,
    shade,
    dial,
    since,
    wait,
    P,
    bx,
    WOOD,
    LOWT,
  } = kit;

  // ============================================================ DROWNED SEWERS — the tide comes and goes
  P(
    'valve',
    18,
    22,
    1,
    px => {
      bx(px, 6, 8, 6, 12, ['#4e3f24', '#8a7446', '#c8ac6c']);
      bx(px, 3, 18, 12, 4, ['#3a3020', '#5a4a34', '#a08852']);
    },
    { oy: 18 },
  );
  P('wheel', 15, 15, 1, px => {
    px.disc(7.5, 7.5, 7, '#7a201c');
    px.disc(7.2, 7.2, 6, '#d8503a');
    px.disc(7.5, 7.5, 4, '#0b1a1a');
    px(7, 1, 2, 13, '#ff8a60');
    px(1, 7, 13, 2, '#ff8a60');
    px(6, 6, 4, 4, '#ffd070');
  });
  P(
    'crate',
    16,
    18,
    1,
    px => {
      bx(px, 0, 5, 16, 12, WOOD);
      px(0, 0, 16, 5, '#c89458');
      px(0, 0, 16, 1, '#ecc088');
      for (const x of [5, 10]) px(x, 5, 1, 12, WOOD[0]);
      px(2, 1, 2, 3, WOOD[1]);
      px(12, 1, 2, 3, WOOD[1]);
      px(0, 8, 16, 2, '#7c9a98');
      px(0, 13, 16, 2, '#4a6663');
    },
    { oy: 12 },
  );
  P(
    'spark',
    15,
    24,
    2,
    (px, f) => {
      bx(px, 2, 6, 11, 14, ['#2a3e44', '#4c6a70', '#8ab0b0']);
      px(4, 9, 7, 6, '#14201e');
      px.line(9, 9, 6, 12, f ? '#fff' : '#ffe95a');
      px.line(6, 12, 9, 14, f ? '#fff' : '#ffe95a');
      px(5, 0, 1, 6, '#1c2a2c');
      px(9, 1, 1, 5, '#1c2a2c');
      px(4, 17, 7, 1, '#ffe95a');
      px(4, 20, 2, 3, '#2a3e44');
      px(9, 20, 2, 3, '#2a3e44');
    },
    { oy: 20, fps: 5 },
  );
  const wetOf = r => r.data.wetS || (r.data.wetS = new Set(r.data.wet || []));
  const wetAt = (r, x, y) => wetOf(r).has(key(x, y));
  function zap(r, pid, fair = 1) {
    const o = ctlOf(r);
    if (!o || o.s.hi !== 1 || o.s.zap) return false;
    G.setObj(o, { zap: 1 });
    sfx('laserCharge', { x: cx(r), y: cy(r) });
    G.start(
      (function* () {
        if (!(yield* wait(r, fair ? 0.9 : 0.3))) return;
        G.setObj(o, { zap: 2 });
        G.cast('bm_shake', 3);
        sfx('zap', { x: cx(r), y: cy(r) });
        for (const e of foes(r, e => ground(e) && wetAt(r, e.x, e.y))) {
          hit(e, 30, { st: { stun: 1.2 }, pid });
        }
        if (fair) {
          for (const p of folk(r)) {
            if (wetAt(r, p.x, p.y) && !(p.dashT > 0)) G.damagePlayer(p, 1, 'electrified water');
          }
        }
        yield 0.45;
        if (live(r)) G.setObj(o, { zap: 0 });
      })(),
    );
    return true;
  }
  G.rpc.bm_shake = n => G.shake(n);
  def('valve', {
    nm: 'Tide Valve',
    tip: 'Turn it: the water rises or drains at once',
    r: 7,
    solid: true,
    block: true,
    light: 34,
    verb: 'Turn',
    cd: 6,
    go(o) {
      const q = ctlOf(o.room);
      if (!q) return false;
      q.tide = min(q.tide, 0.9);
      if (q.s.hi !== 0.5) G.setObj(q, { hi: q.s.hi ? 0.4 : 0.5 });
      sfx('splash', o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 3, 9);
      G.draw(c, 'bm_valve', 0, x, y);
      G.draw(c, 'bm_wheel', 0, x, y - 12, { rot: k < 0.8 ? k * 6 : 0.001 });
      dial(c, o, x, y + 6, 6, '#7ad8cc');
    },
  });
  slider('crate', {
    nm: 'Floating Crate',
    tip: 'Push or shoot it: it skims off and flattens foes',
    hp: 14,
    dmg: 26,
    src: 'a runaway crate',
    brk(o) {
      G.castFx('bm_puff', o.x, o.y, { c: WOOD, s: 80 });
      sfx('crumble', o);
    },
    draw(c, o, x, y, k) {
      const r = o.room;
      const w = ctlOf(r);
      const f = w && w.s.hi === 1 && wetAt(r, o.x, o.y);
      shade(c, x, y + 4, 9);
      G.draw(c, 'bm_crate', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y - (f ? 2 + sin(o.t * 3) * 1.5 : 0));
    },
  });
  def('spark', {
    nm: 'Frayed Junction',
    tip: 'Shoot it: a shock that runs through all high water',
    r: 7,
    solid: true,
    block: true,
    light: 36,
    cd: 8,
    go(o, a) {
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 38,
        delay: 0.7,
        dmg: 1,
        foe: 24,
        st: { stun: 1 },
        pid: a.pid,
        style: 'shock',
        sfx: 'zap',
        src: 'exposed wiring',
        el: 'shock',
      });
      zap(o.room, a.pid);
    },
    draw(c, o, x, y) {
      shade(c, x, y + 2, 8);
      G.draw(c, 'bm_spark', o.s.cd ? 0 : o.t * 6, x, y);
      if (!o.s.cd && G.frame % 23 === 0) {
        G.part({ x: x + rnd(-5, 5), y: y - 16, vx: rnd(-30, 30), vy: -20, life: 0.3, col: '#ffe95a' });
      }
      dial(c, o, x, y + 5, 8, '#ffe95a');
    },
  });
  B.sewers = {
    rule: 'The tide comes and goes',
    tip: 'High water drags at everyone in it, and carries electricity',
    col: '#a8f0e0',
    warn: 'FLUSH! Get behind something solid',
    snd: 'steam',
    items: [
      ['valve', 1, 1],
      ['crate', 2, 3],
      ['spark', 1, 2, { gap: 5 }],
    ],
    data(r, R, f) {
      const L = [];
      if (r.data.layout === 'bm_sewers') {
        const mx = r.x + (r.w >> 1);
        const my = r.y + (r.h >> 1);
        for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
          for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
            if ((abs(x - mx) < 3 || abs(y - my) < 3) && f.tiles[y * f.w + x] === T.FLOOR) L.push(y * f.w + x);
          }
        }
      }
      r.data.wet = L.length ? L : blobs(f, r, R, 0.38, 3);
    },
    start: () => ({ hi: 0, d: 0, zap: 0, fl: 0, fz: 0 }),
    begin(o) {
      o.tide = 5;
    },
    host(o, dt) {
      const r = o.room;
      if ((o.tide -= dt) <= 0) {
        const h = o.s.hi;
        if (h === 0) {
          G.setObj(o, { hi: 0.5, d: R.i(0, 3) });
          o.tide = 1.2;
          sfx('splash', { x: cx(r), y: cy(r) });
        } else if (h === 0.5) {
          G.setObj(o, { hi: 1 });
          o.tide = 9;
        } else if (h === 1) {
          G.setObj(o, { hi: 0.4 });
          o.tide = 1;
        } else {
          G.setObj(o, { hi: 0, fz: 0 });
          o.tide = 8;
        }
      }
      if (o.fzT > 0 && (o.fzT -= dt) <= 0) G.setObj(o, { fz: 0 });
      if (o.s.hi === 1) {
        for (const e of foes(r, light)) {
          if (wetAt(r, e.x, e.y)) {
            if (!o.s.fz) G.move(e, DX[o.s.d] * 22 * dt, DY[o.s.d] * 22 * dt, min(7, e.r), false);
            if (G.frame % 20 === 0) G.addStatus(e, 'slow', 0.5);
          }
        }
        if (G.frame % 8 === 0) {
          for (const q of kit.SRC) {
            if (q.el === 'shot' || q.el === 'fire') continue;
            const x = q.s ? q.s.x + cos(q.s.ang || 0) * (q.s.len || 0) * 0.5 : q.x;
            const y = q.s ? q.s.y + sin(q.s.ang || 0) * (q.s.len || 0) * 0.5 : q.y;
            if (!wetAt(r, x, y)) continue;
            if (q.el === 'shock' && !(q.s && q.s.team === 'e')) {
              zap(r, q.pid, 0);
              break;
            }
            if (q.el === 'ice' && !o.s.fz) {
              o.fzT = 5;
              G.setObj(o, { fz: 1 });
              sfx('ice', { x, y });
              for (const e of foes(r, e => ground(e) && wetAt(r, e.x, e.y))) {
                hit(e, 10, { st: { stun: 1.5, slow: 4 }, pid: q.pid });
              }
              break;
            }
          }
        }
      }
      if (o.s.fl) {
        const d = o.s.fl - 1;
        for (const e of foes(r, light)) {
          if (!lee(e.x, e.y, d)) {
            G.move(e, DX[d] * 105 * dt, DY[d] * 105 * dt, min(7, e.r), false);
            if (!o.hitF.has(e.id)) {
              o.hitF.add(e.id);
              hit(e, 12, { st: { slow: 2 } });
            }
          }
        }
      }
    },
    all(o, dt) {
      const r = o.room;
      if (o.s.hi === 1) {
        for (const p of G.locals()) {
          if (!p.downed && !p.dead && !(p.dashT > 0) && wetAt(r, p.x, p.y)) {
            if (o.s.fz) {
              p.slip = 0.94;
              continue;
            }
            p.slowMul = 0.74;
            G.move(p, DX[o.s.d] * 20 * dt, DY[o.s.d] * 20 * dt, 4, false);
            if (p.moving && G.frame % 9 === 0) G.fx('bm_splash', p.x, p.y + 2, { r: 8 });
          }
        }
      }
      if (o.s.fl) {
        const d = o.s.fl - 1;
        for (const p of G.locals()) {
          if (!p.downed && !p.dead && !(p.dashT > 0) && G.inRoom(r, p.x, p.y) && !lee(p.x, p.y, d)) {
            G.move(p, DX[d] * 98 * dt, DY[d] * 98 * dt, 4, false);
          }
        }
      }
    },
    *event(o, r) {
      const d = r.w > r.h ? R.pick([0, 2]) : R.pick([1, 3]);
      o.hitF = new Set();
      G.setObj(o, { fw: d + 1 });
      if (!(yield* wait(r, 1.7))) return;
      G.setObj(o, { fw: 0, fl: d + 1 });
      sfx('splash', { x: cx(r), y: cy(r) });
      G.cast('bm_shake', 5);
      yield* wait(r, 1.9);
      if (live(r)) G.setObj(o, { fl: 0 });
    },
    under(c, o, r) {
      const h = o.s.hi;
      const u = since(o, 'hi');
      const k = h === 1 ? 1 : h === 0.5 ? min(1, u / 1.2) * 0.6 : h === 0.4 ? max(0, 1 - u) : 0;
      const S = wetOf(r);
      const z = o.s.zap;
      const w = G.floor.w;
      for (const q of S) {
        const X = (q % w) * 16;
        const Y = floor(q / w) * 16;
        if (abs(X - G.cam.x) > G.view.w / 2 + 16 || abs(Y - G.cam.y) > G.view.h / 2 + 16) continue;
        const e = !S.has(q - w);
        const l = !S.has(q - 1);
        const ri = !S.has(q + 1);
        const bt = !S.has(q + w);
        if (k <= 0) {
          c.globalAlpha = 0.22;
          c.fillStyle = '#0a2a2e';
          c.fillRect(X, Y, 16, 16);
          c.globalAlpha = 0.5;
          c.fillStyle = '#3a7a78';
          if (e) c.fillRect(X, Y, 16, 1);
          if (l) c.fillRect(X, Y, 1, 16);
          if (ri) c.fillRect(X + 15, Y, 1, 16);
          if (bt) c.fillRect(X, Y + 15, 16, 1);
          continue;
        }
        c.globalAlpha = 0.72 * k;
        c.fillStyle = o.s.fz ? '#a8dcf4' : z === 2 ? '#fff6a0' : z && G.frame % 10 < 5 ? '#c8b83a' : '#1f8a90';
        c.fillRect(X, Y, 16, 16);
        c.globalAlpha = k;
        const t = G.time * 2 + (q % w) * 0.8 + floor(q / w) * 1.7;
        const a = floor((sin(t) * 0.5 + 0.5) * 9);
        c.fillStyle = o.s.fz ? '#fff' : '#7ae0d4';
        c.fillRect(X + a, Y + 4, 5, 1);
        c.fillRect(X + ((a + 7) % 11), Y + 11, 4, 1);
        c.fillStyle = '#c8fff4';
        const f = h === 1 ? floor(G.time * 5 + q) % 2 : 0;
        if (e) c.fillRect(X, Y + f, 16, 1);
        if (l) c.fillRect(X + f, Y, 1, 16);
        if (ri) c.fillRect(X + 15 - f, Y, 1, 16);
        if (bt) c.fillRect(X, Y + 15 - f, 16, 1);
      }
      c.globalAlpha = 1;
    },
    over(c, o, r) {
      const d = (o.s.fw || o.s.fl) - 1;
      if (d < 0) return;
      const on = !!o.s.fl;
      const x0 = r.x * 16;
      const y0 = r.y * 16;
      const w = W(r);
      const h = sx(r);
      if (!on) {
        c.fillStyle = '#c8fff4';
        for (let i = 0; i < 12; i++) {
          const X = x0 + ((i * 97 + 30) % w);
          const Y = y0 + ((i * 61 + 20) % h);
          const q = (G.time * 2 + i * 0.3) % 1;
          c.globalAlpha = 0.75 * (1 - q);
          const a = X + DX[d] * q * 20;
          const b = Y + DY[d] * q * 20;
          for (let j = 0; j < 4; j++) {
            if (d % 2) {
              c.fillRect(a - j, b - DY[d] * j, 2, 2);
              c.fillRect(a + j, b - DY[d] * j, 2, 2);
            } else {
              c.fillRect(a - DX[d] * j, b - j, 2, 2);
              c.fillRect(a - DX[d] * j, b + j, 2, 2);
            }
          }
        }
      } else {
        for (let i = 0; i < 46; i++) {
          const q = (G.time * (0.9 + (i % 5) * 0.12) + i * 0.137) % 1;
          const v = ((i * 53) % 100) / 100;
          const L = 14 + (i % 4) * 6;
          const X = d % 2 ? x0 + v * w : x0 + (d ? 1 - q : q) * w;
          const Y = d % 2 ? y0 + (d === 3 ? 1 - q : q) * h : y0 + v * h;
          c.globalAlpha = 0.55;
          c.fillStyle = i % 3 ? '#7ae0d4' : '#fff';
          if (d % 2) {
            c.fillRect(X, Y, 2, min(L, y0 + h - Y));
          } else {
            c.fillRect(X, Y, min(L, x0 + w - X), 2);
          }
        }
      }
      c.globalAlpha = 1;
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.s4(4, 2, 3, 2, WALLT);
        c.s4(mx - 4, my - 3, 1, 1, LOWT);
        c.mark('valve', mx, 2);
        c.mark('crate', mx - 6, my);
        c.mark('crate', mx + 6, my);
        c.mark('crate', mx, c.h - 4);
        c.mark('spark', 3, my - 3);
        c.mark('spark', c.w - 4, my + 3);
      },
    },
  };
  const WALLT = T.WALL;
  /** sheltered from something coming along direction d by a wall, block or solid object just upstream */
  function lee(x, y, d) {
    for (let q = 10; q < 40; q += 6) {
      const X = x - DX[d] * q;
      const Y = y - DY[d] * q;
      const t = G.tileAt(X, Y);
      if (t === T.WALL || t === T.LOW || t === T.SHUT) return true;
      for (const o of G.objs) {
        const D = G.objTypes[o.type];
        if (D && D.solid && abs(o.x - X) < 12 && abs(o.y - Y) < 12) return true;
      }
    }
    return false;
  }

  // used by the other files of this group
  Object.assign(kit, { WALLT, lee });
}

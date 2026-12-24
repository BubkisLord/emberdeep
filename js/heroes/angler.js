// The Angler — kit, icons, ability variants, portrait.
'use strict';
{
  const {
    W,
    M,
    VIS,
    FX,
    def,
    icon,
    VI,
    prim,
    at,
    wpn,
    port,
    volley,
    rate,
    reach,
    fired,
    landing,
    self,
    ps,
    mine,
    has,
    R_,
    ultLock,
    fnPart,
    plot,
    shade,
    eat,
  } = G.forge;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const kit = G.kits.newcomers;
  const { more } = kit;

  const seg = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const L = dx * dx + dy * dy || 1;
    const k = G.clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1);
    return Math.hypot(px - ax - dx * k, py - ay - dy * k);
  };

  // ═════════ the Angler: hook one, throw it at the others ═════════
  const boatless = e => {
    const d = G.enemies[e.type];
    return d.boss || d.heavy;
  };
  const liveFoe = e => e && !e.dead && !(e.flags & 32) && !(e.spawnT > 0);
  const lineLen = p => (R_(p, 'l_line') ? 1.2 : 1) * reach(p);
  const rodTip = p => [p.x + cos(p.aim || 0) * 17, p.y - 9 + sin(p.aim || 0) * 12];
  /** shove a foe about d pixels (foes slow by .86 a frame, so a push of v carries .119 v) */
  const haul = (p, e, d, a, dmg = 0, o = {}) =>
    G.damageEnemy(e, dmg, { p, noHook: !dmg, silent: !dmg, ang: a, kb: (d * 8.4) / (p.stats.knock || 1), ...o });
  const sag = (c, x0, y0, x1, y1, drop, col) => {
    const q = G.pen(c);
    const n = Math.max(3, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10));
    let X = x0;
    let Y = y0;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const a = x0 + (x1 - x0) * u;
      const b = y0 + (y1 - y0) * u + sin(u * Math.PI) * drop;
      q.line(X, Y, a, b, col, 1);
      X = a;
      Y = b;
    }
  };
  const splash = (x, y, n = 10, v = 60) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      G.part({
        x: x + cos(a) * 4,
        y,
        vx: cos(a) * v,
        vy: -40 - Math.random() * v,
        grav: 260,
        life: 0.5,
        size: 1 + (i & 1),
        col: ['#dff8ff', '#6fd0e8', '#3a86b8'][i % 3],
      });
    }
    G.part({ x, y, shape: 'ring', r0: 3, r1: 8 + n, life: 0.3, col: '#bfeefa', size: 1 });
  };
  FX.h_splash = (x, y, o) => splash(x, y, o.n, o.v);
  VIS.cast = s =>
    fnPart(0.3, (c, q) => {
      const k = q.t / q.life;
      const u = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
      const d = 14 + (s.len - 14) * u;
      const X = s.x + cos(s.ang) * d;
      const Y = s.y - 4 + sin(s.ang) * d;
      sag(c, s.x + cos(s.ang) * 17, s.y - 9 + sin(s.ang) * 12, X, Y, k < 0.35 ? -14 * (1 - u) : 6 * u, '#e8f4f8');
      G.draw(c, s.big ? 'h_b_harpoon' : 'h_lure', 0, X, Y, s.big ? { rot: s.ang || 0.001 } : null);
    });
  VIS.plop = s => splash(s.x, s.y, 7, 40);
  VIS.net = s =>
    fnPart(1.3, (c, q) => {
      const k = Math.min(1, q.t * 5);
      const shut = q.t > 0.3 ? Math.max(0.35, 1 - (q.t - 0.3) * 2) : 1;
      const R = s.r * k * shut;
      const p = G.pen(c);
      c.globalAlpha = Math.min(1, (q.life - q.t) * 3);
      for (let i = -3; i <= 3; i++) {
        const o = i / 3.5;
        const h = Math.sqrt(1 - o * o) * R;
        p.line(s.x + o * R, s.y - h * 0.85, s.x + o * R, s.y + h * 0.85, '#d8c49a', 1);
        p.line(s.x - h, s.y + o * R * 0.85, s.x + h, s.y + o * R * 0.85, '#d8c49a', 1);
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        plot(c, s.x + cos(a) * R - 1, s.y + sin(a) * R * 0.85 - 1, 3, i & 1 ? '#ff6a5a' : '#fff4e4');
      }
      c.globalAlpha = 1;
    });
  VIS.whirl = s =>
    fnPart(0.42, (c, q) => {
      const k = q.t / q.life;
      const a = s.ang + k * 7.4;
      const R = s.r * Math.min(1, k * 4);
      for (let i = 0; i < 26; i++) {
        const b = a - i * 0.07;
        plot(c, s.x + cos(b) * R, s.y + sin(b) * R * 0.92, i < 8 ? 2 : 1, i < 5 ? '#fff' : '#6fd0e8');
      }
      sag(c, s.x, s.y - 8, s.x + cos(a) * R, s.y + sin(a) * R * 0.92, 0, '#e8f4f8');
      G.draw(c, 'h_lure', 0, s.x + cos(a) * R, s.y + sin(a) * R * 0.92, null);
    });
  VIS.wavewall = s =>
    fnPart(0.5, (c, q) => {
      const k = q.t / q.life;
      const D = s.len * Math.min(1, k * 1.5);
      const n = Math.ceil(D * s.arc * 1.3) + 4;
      const p = G.pen(c);
      c.globalAlpha = Math.min(1, (1 - k) * 2.5);
      for (let i = 0; i <= n; i++) {
        const a = s.ang + (i / n - 0.5) * s.arc;
        const e = Math.min(1, i / 9, (n - i) / 9);
        const h = Math.round((8 + sin(i * 0.17 + q.t * 20) * 2.4 + sin(i * 0.51 - q.t * 13) * 1.2) * e);
        const X = Math.round(s.x + cos(a) * D);
        const Y = Math.round(s.y + sin(a) * D);
        if (h < 1) continue;
        p(X, Y - h, 3, h + 2, '#3a86b8');
        p(X + 1, Y - h, 2, h - 3, '#6fd0e8');
        if ((i * 7) % 11 < 2) p(X + 1, Y - h * 0.45, 1, 2, '#a8ecf8');
        p(X, Y - h - 1 - (i % 5 === 0 ? 1 : 0), 2, 2, '#f0fcff');
      }
      c.globalAlpha = 1;
    });
  /** the fish comes up at one end (ang, len: where from, seen from the landing) and goes in at the other */
  VIS.bigfish = s => {
    splash(s.x + cos(s.ang) * s.len, s.y + sin(s.ang) * s.len, 14, 90);
    fnPart(s.delay + 0.12, (c, q) => {
      const u = Math.min(1, q.t / s.delay);
      const d = s.len * (1 - u);
      const h = sin(u * Math.PI) * (40 + s.len * 0.25);
      const X = s.x + cos(s.ang) * d;
      const Y = s.y + sin(s.ang) * d;
      const left = cos(s.ang) > 0;
      const tilt = cos(u * Math.PI) * 1;
      c.globalAlpha = 0.35;
      G.pen(c).ell(X, Y, 24 - h * 0.12, 9 - h * 0.05, '#0b0910');
      c.globalAlpha = 1;
      if (u < 1) {
        G.draw(c, 'h_bigfish', q.t * 9, X, Y - h - 6, { flip: left, rot: (left ? tilt : -tilt) || 0.001 });
      }
    });
  };
  VIS.kraken = s => {
    splash(s.x, s.y, 24, 110);
    fnPart(s.active, (c, q) => {
      const g = Math.min(1, q.t * 3, (q.life - q.t) * 3);
      const p = G.pen(c);
      c.globalAlpha = 0.4 * g;
      p.ell(s.x, s.y, s.r, s.r * 0.8, '#173a5c');
      p.ell(s.x, s.y, s.r * 0.7, s.r * 0.55, '#0c1e38');
      c.globalAlpha = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        const R = s.r * (i & 1 ? 0.45 : 0.82);
        const x = s.x + cos(a) * R;
        const y = s.y + sin(a) * R * 0.8;
        const sw = sin(q.t * 7 + i * 1.7);
        for (let j = 0; j < 49; j++) {
          const u = j / 48;
          const w = Math.max(1, Math.round(9 * (1 - u)));
          const X = Math.round(x + sw * u * u * 24);
          const Y = Math.round(y - u * 40 * g + abs(sw) * u * u * 14);
          const L = X - (w >> 1);
          p(L - 1, Y, w + 2, 1, '#3a1430');
          p(L, Y, w, 2, '#8a3a6a');
          p(L, Y, Math.ceil(w * 0.6), 2, '#d0608a');
          if (w > 4) p(L + 1, Y, 1, 1, '#f08cb0');
          if (j % 6 === 2 && w > 2) p(L + w - 2, Y, 1, 2, '#ffd0d8');
        }
      }
    });
  };
  VIS.trawl = s =>
    fnPart(0.7, (c, q) => {
      const R = s.r * (1 - q.t / q.life);
      const p = G.pen(c);
      const n = 24;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const b = ((i + 1) / n) * TAU;
        p.line(s.x + cos(a) * R, s.y + sin(a) * R * 0.9, s.x + cos(b) * R, s.y + sin(b) * R * 0.9, '#d8c49a', 2);
        p.line(s.x + cos(a) * R, s.y + sin(a) * R * 0.9, s.x + cos(b) * R * 0.7, s.y + sin(b) * R * 0.63, '#a88a5c', 1);
        if (i % 2) plot(c, s.x + cos(a) * R - 2, s.y + sin(a) * R * 0.9 - 2, 4, '#ff6a5a');
      }
    });
  /** the line itself: it hangs from the rod to whoever is on the hook, and it is what remembers that somebody is */
  const fullCd = p => 5 * (((G.infusionOf && G.infusionOf(p, 'a1')) || {}).cd || 1);
  const onHook = p => mine(p, 'h_line')[0];
  M.h_line = {
    r: 3,
    update(m, p, dt) {
      const e = G.enemy(m.data.e);
      if (!p || p.dead || p.downed || !liveFoe(e)) {
        m.life = 0;
        return;
      }
      m.x = e.x;
      m.y = e.y;
      const d = G.dist(p.x, p.y, e.x, e.y);
      if (d > 230) {
        m.life = 0;
        return;
      }
      m.tug = (m.tug == null ? 0.3 : m.tug) - dt;
      if (m.tug <= 0 && d > 40) {
        m.tug = 0.2;
        haul(p, e, Math.min(50, d - 30), G.ang(e.x, e.y, p.x, p.y));
      }
    },
    draw(c, m) {
      const p = G.player(m.pid);
      if (!p || p.dead) return;
      const [x, y] = rodTip(p);
      const low = m.life < 0.6 && (m.t * 14) & 1;
      sag(c, x, y, m.x, m.y - 6, 2 + sin(m.t * 40), low ? '#ff6a5a' : '#fff');
      G.draw(c, 'h_lure', 0, m.x, m.y - 6, null);
    },
    end(m, p) {
      if (p && !m.thrown) p.cd.a1 = Math.max(p.cd.a1, fullCd(p));
    },
  };
  /** a foe on its way through the air into its friends */
  const flight = (p, dt) => {
    const D = p.data;
    if (!D.flung || !D.flung.length) return;
    D.flung = D.flung.filter(f => {
      const e = G.enemy(f.id);
      f.t -= dt;
      if (!e || e.dead) return false;
      const m = R_(p, 'l_bowl') ? 1.4 : 1;
      const smash = (x, y) => {
        G.castFx('blast', x, y, { r: 20, color: '#6fd0e8' });
        G.castSfx('slam', x, y);
        G.shake(4);
        if (R_(p, 'l_wall')) {
          p.ult = Math.min(100, p.ult + 4);
          p.cd.a2 -= 1;
        }
      };
      for (const o of G.enemiesIn(e.x, e.y, e.r + 22)) {
        if (o.id !== e.id && liveFoe(o) && !f.hit.includes(o.id) && G.dist(e.x, e.y, o.x, o.y) < e.r + o.r + 8) {
          f.hit.push(o.id);
          G.damageEnemy(o, 36 * m, { p, kb: 190, ang: G.ang(e.x, e.y, o.x, o.y), status: { stun: 0.6 } });
          if (f.hit.length < 3) G.damageEnemy(e, 26 * m, { p });
          smash(o.x, o.y);
        }
      }
      if (f.t < 0.42 && G.blocked(e.x + cos(f.a) * 9, e.y + sin(f.a) * 9, 5, false)) {
        G.damageEnemy(e, 30 * m, { p, status: { stun: 1 } });
        smash(e.x, e.y);
        return false;
      }
      return f.t > 0 && f.hit.length < 4;
    });
  };
  const reelTo = (p, x, y, t, fn) => {
    const q = landing(p, x, y);
    p.iframes = Math.max(p.iframes, t + 0.25);
    p.slide = { x: q.x, y: q.y, t };
    G.later(p, t, fn);
  };
  const firstOn = (p, L, w) => {
    let b = null;
    let bd = L;
    const X = p.x + cos(p.aim) * L;
    const Y = p.y + sin(p.aim) * L;
    for (const e of G.enemyList) {
      if (liveFoe(e) && seg(e.x, e.y, p.x, p.y, X, Y) < e.r + w) {
        const d = G.dist(p.x, p.y, e.x, e.y);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
    }
    return b;
  };
  const patient = p => {
    const D = p.data;
    const on = R_(p, 'l_calm') && D.calm >= 0.9;
    D.calm = 0;
    return on ? 1.7 : 1;
  };
  const castLine = (p, o) => {
    const L = 116 * lineLen(p);
    const t = G.aimPoint(p, L, 90);
    const d = G.clamp(G.dist(p.x, p.y, t.x, t.y), 34, L);
    const q = at(p, o);
    const m = o.mul * more(p);
    const hv = R_(p, 'l_heavy');
    ps(p, {
      shape: 'line',
      ...q,
      ang: p.aim,
      len: d,
      w: 12,
      dmg: 7 * m * (hv ? 0.5 : 1),
      kb: 15,
      vis: 'cast',
      sfx: 'shoot',
    });
    ps(p, {
      shape: 'circle',
      x: q.x + cos(p.aim) * d,
      y: q.y + sin(p.aim) * d,
      r: 17 * reach(p),
      delay: 0.09,
      dmg: 13.5 * m * (hv ? 1.6 : 1),
      kb: 45,
      vis: 'plop',
    });
  };
  W.angler = (c, p, x, y, a, s, age, o) => {
    if (s === 'under') return;
    const k = Math.max(0, 1 - age / 0.22);
    const f = cos(a) < 0 ? 1 : -1;
    const held = p.id && G.minions.some(m => m.type === 'h_line' && m.pid === p.id);
    const r = a + f * (held ? 0.55 + sin(G.time * 30) * 0.05 : 0.3 - k * 0.7);
    wpn(c, 'rod', 0, x + cos(a) * 5, y + 2 + sin(a) * 4, r || 0.001, { flash: o.flash });
  };
  def('angler', {
    name: 'Angler',
    title: 'You Should Have Seen It',
    botRange: 78,
    stats: { maxHp: 9, ultGain: 0.46, speed: 75 },
    blurb:
      'Has been fishing the same hole in the ice for eleven years. Last week something in it pulled back, so he came down to have a word.',
    primary: {
      name: 'Cast Off',
      desc: 'Flick the line to where you point. The lure at the end of it hits far harder than the line does.',
      pace: 0.5,
    },
    passive: { name: 'Two Birds', desc: 'A thrown foe hurts everyone it hits, and itself. Walls count too.' },
    dashDur: 0.24,
    dashDesc: 'Wet Boots: a long, quick slide.',
    dashMul: 1.1,
    volley: castLine,
    fire(p) {
      p.cd.fire = 0.5 / rate(p);
      castLine(p, { mul: patient(p) });
      fired(p);
    },
    a1: {
      name: 'Hook',
      desc: 'Hook the first foe in line and reel it in. For 2.2s it is on your line: press again to throw it where you aim. If it is too big to pull, it pulls you, and you land boots first.',
      cd: 5,
      minor: true,
      aim: p =>
        onHook(p)
          ? { shape: 'line', len: 130, w: 24, range: 0 }
          : { shape: 'line', len: 170 * lineLen(p), w: 18, range: 0 },
      use(p) {
        const held = onHook(p);
        if (held) {
          const e = G.enemy(held.data.e);
          held.thrown = true;
          G.delMinion(held);
          if (!liveFoe(e)) return false;
          haul(p, e, 150, p.aim, 14, { status: { stun: 0.7 } });
          (p.data.flung = p.data.flung || []).push({ id: e.id, a: p.aim, t: 0.5, hit: [] });
          G.castFx('h_splash', e.x, e.y, { n: 8, v: 50 });
          G.castSfx('sweep', p.x, p.y);
          if (has(p, 'luckylure')) {
            const n = G.lvOf(p, 'luckylure') > 1 ? 0.45 : 0.6;
            G.later(p, 0.02, () => {
              p.cd.a1 = Math.min(p.cd.a1, fullCd(p) * n);
            });
          }
          return;
        }
        const L = 170 * lineLen(p);
        const e = firstOn(p, L, 10);
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: p.aim,
          len: e ? G.dist(p.x, p.y, e.x, e.y) : L,
          w: 4,
          dmg: 0,
          vis: 'cast',
        });
        G.castSfx('arrow', p.x, p.y);
        if (!e) {
          G.later(p, 0.02, () => {
            p.cd.a1 = Math.min(p.cd.a1, 1);
          });
          return;
        }
        p.data.hk = { id: e.id, t: G.time + 5 };
        G.hook(p, 'onAbility', 'a1');
        const a = G.ang(e.x, e.y, p.x, p.y);
        const d = G.dist(p.x, p.y, e.x, e.y);
        if (boatless(e)) {
          G.damageEnemy(e, 16, { p });
          reelTo(p, e.x + cos(a) * (e.r + 14), e.y + sin(a) * (e.r + 14), 0.22, () => {
            G.nova(p, p.x, p.y, 36 * reach(p), 34, { color: '#6fd0e8', kb: 120, status: { stun: 0.5 }, sfx: 'slam' });
            G.clearBullets(p.x, p.y, 34);
          });
          return;
        }
        haul(p, e, Math.max(0, d - 28), a, 16, { status: { stun: 2.2, slow: 2.2 } });
        for (const m of mine(p, 'h_line')) G.delMinion(m);
        G.addMinion(p, 'h_line', e.x, e.y, 2.2, { e: e.id });
        G.later(p, 0.02, () => {
          if (onHook(p)) p.cd.a1 = 0.2;
        });
      },
    },
    a2: {
      name: 'Cast Net',
      desc: 'Throw a weighted net. It closes on everyone under it, drags them into one heap, and holds them for 1.2s.',
      cd: 8,
      aim: p => ({ shape: 'circle', r: 46 * reach(p), range: 125, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 125, 60);
        const r = 46 * reach(p);
        const x = t.x;
        const y = t.y;
        ps(p, {
          shape: 'circle',
          x,
          y,
          r,
          delay: 0.22,
          dmg: 24,
          status: { stun: 1.2, slow: 2 },
          vis: 'net',
          sfx: 'sweep',
        });
        G.later(p, 0.26, () => {
          for (const e of G.enemiesIn(x, y, r + 6)) {
            if (liveFoe(e)) haul(p, e, G.dist(e.x, e.y, x, y) * 0.75, G.ang(e.x, e.y, x, y));
          }
        });
      },
    },
    ult: {
      name: 'The One That Got Away',
      desc: 'It is here, and it is as big as he said. A giant fish leaps through your foes three times, swallowing bullets.',
      use(p) {
        let x = p.x;
        let y = p.y;
        for (let i = 0; i < 3; i++) {
          G.later(p, i * 0.75, () => {
            const L = G.enemiesIn(p.x, p.y, 230)
              .filter(liveFoe)
              .sort((a, b) => G.dist(x, y, a.x, a.y) - G.dist(x, y, b.x, b.y));
            const e = L[i % Math.min(3, L.length || 1)];
            const a = p.aim + (i - 1) * 0.8;
            const X = e ? e.x : p.x + cos(a) * 80;
            const Y = e ? e.y : p.y + sin(a) * 80;
            const far = G.dist(x, y, X, Y) < 30;
            if (far) {
              x = X + (i & 1 ? 60 : -60);
              y = Y + 12;
            }
            ps(p, {
              shape: 'circle',
              x: X,
              y: Y,
              r: 54,
              delay: 0.5,
              dmg: 68,
              kb: 190,
              status: { stun: 0.7 },
              vis: 'bigfish',
              ang: G.ang(X, Y, x, y),
              len: G.dist(x, y, X, Y),
              isUlt: 1,
            });
            G.castSfx('teleport', x, y);
            G.later(p, 0.5, () => {
              G.castFx('h_splash', X, Y, { n: 26, v: 110 });
              G.castSfx('slam', X, Y);
              G.clearBullets(X, Y, 62);
              G.shake(7);
            });
            x = X;
            y = Y;
          });
        }
        ultLock(p, 4);
      },
    },
    update(p, dt) {
      const D = p.data;
      flight(p, dt);
      if (!p.input.fire) D.calm = Math.min(2, (D.calm || 0) + dt);
    },
    onHit(p, d, e) {
      const h = p.data.hk;
      return R_(p, 'l_barb') && h && h.id === e.id && G.time < h.t ? d * 1.15 : d;
    },
    onKill(p, k) {
      const D = p.data;
      if (R_(p, 'l_creel') && D.hk && D.hk.id === k.id && G.time < D.hk.t && G.R.chance(0.4)) {
        G.toHost('r_gold', 2, p.id);
        G.float(k.x, k.y - 14, '+2', '#ffd84a');
      }
    },
    onDash(p) {
      G.castFx('h_splash', p.x, p.y, { n: 6, v: 30 });
      if (R_(p, 'l_wet')) {
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r: 30,
          active: 3,
          tick: 0.4,
          dmg: 4,
          status: { slow: 1 },
          vis: 'pool',
        });
      }
    },
  });
  VIS.pool = s =>
    fnPart(s.active, (c, q) => {
      const k = Math.min(1, q.t * 6, (q.life - q.t) * 3);
      const p = G.pen(c);
      c.globalAlpha = 0.5;
      p.ell(s.x, s.y, s.r * k, s.r * 0.75 * k, '#2f78a8');
      p.ell(s.x - 2, s.y - 1, s.r * 0.75 * k, s.r * 0.5 * k, '#5ab8d8');
      c.globalAlpha = 1;
      const u = (q.t * 1.2) % 1;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        plot(c, s.x + cos(a) * s.r * k * u, s.y + sin(a) * s.r * 0.75 * k * u, 1, '#dff8ff');
      }
    });
  const lure = (px, x, y) => {
    px(x, y, 3, 4, '#ff6a5a');
    px(x, y + 2, 3, 2, '#fff4e4');
    px(x + 1, y + 4, 1, 2, '#a4adba');
    px(x + 2, y + 5, 1, 1, '#dfe6f0');
  };
  icon('angler', 'primary', px => {
    px.line(1, 12, 8, 2, '#c08048', 2);
    px.line(9, 2, 11, 6, '#e8f4f8');
    lure(px, 10, 6);
  });
  icon('angler', 'a1', px => {
    px(8, 1, 2, 8, '#dfe6f0');
    px(4, 9, 5, 2, '#a4adba');
    px(3, 6, 2, 4, '#a4adba');
    px(2, 6, 2, 1, '#dfe6f0');
    px(4, 5, 1, 2, '#dfe6f0');
    px(7, 0, 4, 2, '#ff6a5a');
  });
  icon('angler', 'a2', px => {
    for (let i = 0; i < 4; i++) {
      px(2 + i * 3, 2, 1, 9, '#d8c49a');
      px(2, 2 + i * 3, 10, 1, '#a88a5c');
    }
    for (const [x, y] of [
      [1, 1],
      [10, 1],
      [1, 10],
      [10, 10],
    ])
      px(x, y, 3, 3, '#ff6a5a');
  });
  icon('angler', 'ult', px => {
    px.ell(6, 7, 5, 3.4, '#2f7a8a');
    px.ell(6, 8, 4.4, 2, '#f0ecd0');
    px(11, 4, 2, 2, '#2f7a8a');
    px(11, 9, 2, 2, '#2f7a8a');
    px(10, 6, 2, 3, '#2f7a8a');
    px(3, 5, 2, 2, '#fff');
    px(3, 6, 1, 1, '#10202a');
    px(5, 2, 3, 2, '#57b0a8');
  });
  VI(
    'angler',
    'fire',
    'harpoon',
    {
      name: 'Harpoon',
      desc: 'Swap the rod for something with less conversation in it. Slow, heavy, and it goes through everyone in the way.',
      ...prim(0.8, (p, o) => {
        volley(
          p,
          {
            k: 'h_harpoon',
            s: 360,
            life: 0.46 * lineLen(p),
            dmg: 30 * (o.x == null ? patient(p) : 1),
            pierce: 5,
            kb: 90,
            sfx: 'heavySlash',
          },
          { ...o, m: 14 },
        );
      }),
    },
    px => {
      px.line(2, 12, 9, 5, '#a87444', 2);
      px(9, 2, 3, 3, '#dfe6f0');
      px(8, 4, 2, 3, '#a4adba');
      px(11, 1, 2, 2, '#fff');
    },
  );
  VI(
    'angler',
    'fire',
    'fly',
    {
      name: 'Fly Fishing',
      desc: 'Quick little flicks of a feathered fly that turns towards foes. Weak, but it hardly ever misses.',
      ...prim(0.24, (p, o) => {
        volley(
          p,
          {
            k: 'h_fly',
            s: 230,
            life: 0.62 * lineLen(p),
            dmg: 9 * (o.x == null ? patient(p) : 1),
            home: 6,
            kb: 8,
            sfx: 'shoot',
          },
          { ...o, m: 13 },
        );
      }),
    },
    px => {
      px(5, 6, 4, 3, '#57b0a8');
      px(3, 4, 3, 2, '#ff6a5a');
      px(8, 3, 3, 3, '#ffd84a');
      px(9, 8, 3, 1, '#dfe6f0');
      px(11, 6, 1, 3, '#dfe6f0');
      px.line(1, 12, 5, 8, '#e8f4f8');
    },
  );
  M.h_chum = {
    taunt: true,
    r: 7,
    update(m) {
      eat(m, 12);
    },
    draw(c, m) {
      shade(c, m, 14);
      G.draw(c, 'h_chum', m.t * 4, m.x, m.y - (m.t < 0.25 ? sin((m.t / 0.25) * Math.PI) * 18 : 0), {
        alpha: m.life < 1 && (m.t * 12) & 1 ? 0.6 : 1,
      });
    },
    end(m, p) {
      if (p) {
        G.nova(p, m.x, m.y, 50 * reach(p), 46, { color: '#ff6a5a', kb: 140, sfx: 'shatter', status: { slow: 2 } });
        G.castFx('h_splash', m.x, m.y, { n: 18, v: 80 });
      }
    },
  };
  VI(
    'angler',
    'a1',
    'chum',
    {
      name: 'Chum Bucket',
      desc: 'Lob a bucket of something regrettable. Foes go for it instead of you for 3s, it soaks up bullets, and then it goes off.',
      cd: 9,
      aim: { shape: 'circle', r: 50, range: 130 },
      use(p) {
        const t = G.aimPoint(p, 130, 60);
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_chum', q.x, q.y, 3);
        G.castFx('h_splash', q.x, q.y, { n: 8, v: 40 });
        G.castSfx('click', q.x, q.y);
      },
    },
    px => {
      px(3, 5, 8, 7, '#8a93a4');
      px(3, 5, 3, 7, '#c2cad6');
      px(3, 4, 8, 2, '#a8443c');
      px(4, 2, 2, 3, '#57b0a8');
      px(8, 1, 2, 4, '#f0ecd0');
    },
  );
  VI(
    'angler',
    'a1',
    'swing',
    {
      name: 'Big Swing',
      desc: 'Swing the hook around your head once. It hits everyone near you and sends them away. For when they are all very close.',
      cd: 5.5,
      aim: self(72),
      use(p) {
        const r = 72 * reach(p);
        ps(p, {
          shape: 'circle',
          x: p.x,
          y: p.y,
          r,
          delay: 0.06,
          dmg: 36,
          kb: 280,
          status: { stun: 0.4 },
          vis: 'whirl',
          ang: p.aim,
          sfx: 'sweep',
        });
        G.clearBullets(p.x, p.y, r * 0.7);
      },
    },
    px => {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 5.2;
        px(6 + cos(a) * 5, 6 + sin(a) * 5, 2, 1, i > 8 ? '#fff' : '#6fd0e8');
      }
      px(6, 6, 2, 2, '#ffd84a');
      lure(px, 8, 1);
    },
  );
  VI(
    'angler',
    'a2',
    'wave',
    {
      name: 'Bow Wave',
      desc: 'Kick up a wall of water in front of you. It washes foes away and bullets with them.',
      cd: 7.5,
      aim: p => ({ shape: 'cone', len: 105 * reach(p), arc: 1.5, range: 0 }),
      use(p) {
        const L = 105 * reach(p);
        const a = p.aim;
        ps(p, {
          shape: 'cone',
          x: p.x,
          y: p.y,
          ang: a,
          len: L,
          arc: 1.5,
          dmg: 32,
          kb: 420,
          status: { slow: 2 },
          vis: 'wavewall',
          sfx: 'sweep',
        });
        for (const d of [30, 62, 90]) G.clearBullets(p.x + cos(a) * d, p.y + sin(a) * d, 20 + d * 0.35);
      },
    },
    px => {
      px(2, 8, 11, 4, '#3a86b8');
      px(3, 5, 6, 4, '#6fd0e8');
      px(4, 3, 5, 2, '#f0fcff');
      px(8, 5, 3, 1, '#f0fcff');
      px(2, 11, 11, 1, '#2a5a88');
    },
  );
  VI(
    'angler',
    'a2',
    'zip',
    {
      name: 'Gone Fishing',
      desc: 'Hook a spot on the floor and pull yourself to it. Nothing can touch you on the way, and you arrive with a splash.',
      cd: 6,
      aim: p => ({ shape: 'circle', r: 38 * reach(p), range: 160 }),
      use(p) {
        const t = p.aimPt || G.aimPoint(p, 160, 100);
        const a = G.ang(p.x, p.y, t.x, t.y);
        ps(p, {
          shape: 'line',
          x: p.x,
          y: p.y,
          ang: a,
          len: Math.max(20, G.dist(p.x, p.y, t.x, t.y)),
          w: 18,
          dmg: 16,
          kb: 40,
          vis: 'cast',
        });
        reelTo(p, t.x, t.y, 0.24, () => {
          G.nova(p, p.x, p.y, 38 * reach(p), 30, { color: '#6fd0e8', kb: 170, status: { stun: 0.4 }, sfx: 'slam' });
          G.clearBullets(p.x, p.y, 40);
          G.castFx('h_splash', p.x, p.y, { n: 16, v: 80 });
        });
      },
    },
    px => {
      px.line(1, 12, 9, 4, '#e8f4f8');
      lure(px, 9, 1);
      px(2, 8, 4, 2, '#ff6a5a');
      px(2, 5, 2, 4, '#ff6a5a');
      px(1, 11, 7, 1, '#6fd0e8');
    },
  );
  VI(
    'angler',
    'ult',
    'kraken',
    {
      name: 'Something Bigger',
      desc: 'He hooked it by accident. For 5s its arms come up through the floor and flatten whoever is standing there.',
      aim: { shape: 'circle', r: 76, range: 130, snap: true },
      use(p) {
        const t = G.aimPoint(p, 130, 70);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 76,
          active: 5,
          tick: 0.4,
          dmg: 19,
          kb: 0,
          status: { slow: 1 },
          vis: 'kraken',
          isUlt: 1,
        });
        for (let i = 0; i < 10; i++) {
          G.later(p, i * 0.5, () => {
            G.clearBullets(t.x, t.y, 60);
            G.castSfx('stomp', t.x, t.y);
          });
        }
        G.shake(5);
        ultLock(p, 5);
      },
    },
    px => {
      for (const [x, h] of [
        [1, 6],
        [5, 10],
        [10, 7],
      ]) {
        px(x, 12 - h, 3, h, '#8a3a6a');
        px(x, 12 - h, 2, h, '#d0608a');
        px(x + 2, 11 - h, 2, 2, '#d0608a');
      }
      px(0, 12, 14, 1, '#3a86b8');
    },
  );
  VI(
    'angler',
    'ult',
    'trawl',
    {
      name: 'The Whole Catch',
      desc: 'Drag every foe around you into one big heap at your feet, stun them, and drop the anchor on it.',
      aim: self(170),
      use(p) {
        const x = p.x + cos(p.aim) * 34;
        const y = p.y + sin(p.aim) * 34;
        const r = 170;
        ps(p, { shape: 'circle', x, y, r, dmg: 24, status: { stun: 2 }, vis: 'trawl', isUlt: 1, sfx: 'sweep' });
        G.clearBullets(p.x, p.y, r);
        G.later(p, 0.05, () => {
          for (const e of G.enemiesIn(x, y, r)) {
            if (liveFoe(e)) haul(p, e, Math.max(0, G.dist(e.x, e.y, x, y) - 8), G.ang(e.x, e.y, x, y));
          }
        });
        ps(p, {
          shape: 'circle',
          x,
          y,
          r: 50,
          delay: 1,
          dmg: 120,
          kb: 160,
          status: { stun: 1 },
          vis: 'anchor',
          isUlt: 1,
          sfx: 'slam',
        });
        G.later(p, 1, () => {
          G.shake(8);
          G.castFx('h_splash', x, y, { n: 24, v: 110 });
        });
        ultLock(p, 3);
      },
    },
    px => {
      px(6, 1, 2, 11, '#8a93a4');
      px(4, 3, 6, 1, '#8a93a4');
      px(2, 8, 1, 3, '#8a93a4');
      px(11, 8, 1, 3, '#8a93a4');
      px(3, 10, 8, 2, '#c2cad6');
      px(5, 0, 4, 2, '#c2cad6');
    },
  );
  VIS.anchor = s =>
    fnPart(s.delay + 0.5, (c, q) => {
      const h = Math.max(0, 1 - q.t / s.delay) ** 1.6 * 210;
      c.globalAlpha = 0.35;
      G.pen(c).ell(s.x, s.y, 18, 8, '#0b0910');
      c.globalAlpha = Math.min(1, (q.life - q.t) * 4);
      G.draw(c, 'h_anchor', 0, s.x, s.y - h, null);
      c.globalAlpha = 1;
    });
  port('angler', ['#14283c', '#24506c', '#3f86a0'], (px, P) => {
    for (let i = 0; i < 9; i++) px(2 + ((i * 7) % 29), (i * 11) % 26, 1, 2, '#9fd8e8');
    px.ell(16, 36, 15, 10, P.Y);
    px.ell(13, 36, 12, 9, P.y);
    px(5, 29, 2, 3, P.l);
    px(11, 26, 10, 6, P.w);
    px(11, 28, 10, 1, P.n);
    px(11, 30, 10, 1, P.n);
    px(9, 23, 14, 4, P.S);
    px(9, 23, 12, 3, P.s);
    px(18, 26, 4, 5, P.s);
    px(21, 26, 1, 5, P.S);
    px.ell(16, 16, 8.4, 8, P.F);
    px.ell(15, 16, 8, 8, P.f);
    px(7, 12, 3, 8, P.h);
    px(6, 19, 3, 4, P.h);
    px(7, 22, 2, 2, P.H);
    px(22, 12, 2, 6, P.H);
    px(10, 12, 5, 1, P.H);
    px(17, 12, 5, 1, P.H);
    px(10, 14, 4, 4, '#fff');
    px(17, 14, 4, 4, '#fff');
    px(12, 14, 2, 3, '#2f7a8a');
    px(19, 14, 2, 3, '#2f7a8a');
    px(13, 15, 1, 2, P.e);
    px(20, 15, 1, 2, P.e);
    px(10, 13, 4, 1, P.e);
    px(17, 13, 4, 1, P.e);
    px(15, 17, 2, 2, P.r);
    px(9, 19, 3, 1, P.r);
    px(20, 19, 3, 1, P.r);
    px(10, 18, 1, 1, P.F);
    px(12, 18, 1, 1, P.F);
    px(21, 18, 1, 1, P.F);
    px(13, 21, 6, 1, '#7a3a34');
    px(18, 20, 2, 1, '#7a3a34');
    px(14, 21, 3, 1, '#fff');
    px.ell(15, 7, 10, 7, P.Y);
    px.ell(14, 6, 9.4, 6.4, P.y);
    px(8, 2, 5, 2, P.l);
    px(6, 4, 3, 3, P.l);
    px.ell(15, 11, 14.5, 2.8, P.o);
    px.ell(14, 10, 14, 2.4, P.Y);
    px.ell(13, 9.4, 13, 1.8, P.y);
    px(3, 9, 8, 1, P.l);
    px(19, 5, 4, 3, P.s);
    px(20, 5, 1, 3, '#fff');
    px(22, 8, 1, 2, '#dfe6f0');
    px(19, 0, 6, 1, P.o);
    px(25, 1, 3, 1, P.o);
    px(28, 2, 1, 5, P.o);
    px.disc(28, 9, 5, '#2f8a98');
    px.disc(28, 9, 3.4, '#5fe0d0');
    px(26, 7, 3, 3, P.g);
    px(27, 7, 1, 1, '#fff');
  });

  // used by the other files of this group
  Object.assign(kit, { onHook });
}

// crystal — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, round, sin, cos } = Math;
  const kit = G.kits.rules;
  const { R, B, live, cx, cy, sfx, sx, W, blast, def, shade, dial, since, wait, P, colLane, WALLT, SPECT } = kit;

  // ============================================================ PRISM DREAM — everything reflects
  const HUES = ['#ff7ac0', '#ffd84a', '#5ae0ff'];
  const HNAM = ['ROSE', 'GOLD', 'AZURE'];
  P(
    'prism',
    20,
    30,
    1,
    (px, f, x) => {
      px(5, 24, 10, 5, '#5a4aa0');
      px(5, 24, 10, 1, '#a89af0');
      for (let j = 0; j < 22; j++) {
        const w = j < 6 ? 1 + j * 1.2 : 8 - (j - 6) * 0.22;
        px(10 - w, 2 + j, w, 1, '#ffb0e0');
        px(10, 2 + j, w, 1, '#8ad8ff');
        px(10 - w, 2 + j, 2, 1, '#fff');
      }
      px(9, 3, 2, 20, '#fff6c8');
      px(5, 12, 2, 6, '#fff');
    },
    { oy: 25 },
  );
  P(
    'echo',
    22,
    34,
    1,
    px => {
      px.ell(11, 14, 10, 14, '#6a52b8');
      px.ell(10.6, 13.6, 9, 13, '#c8b0ff');
      px.ell(11, 14, 7.4, 11, '#5ab8e0');
      px.ell(10.4, 13, 6.6, 10, '#c8f4ff');
      px.line(7, 18, 14, 6, '#fff', 2);
      px.line(11, 20, 15, 13, '#fff');
      px(6, 27, 10, 5, '#6a52b8');
      px(4, 30, 14, 3, '#8a72d8');
      px(4, 30, 14, 1, '#d8c8ff');
    },
    { oy: 29 },
  );
  P(
    'geode',
    24,
    22,
    2,
    (px, f) => {
      px.ell(12, 14, 11, 7, '#4a3a8a');
      px.ell(11.6, 13, 10, 6, '#7a6ac0');
      if (f) {
        px.ell(12, 13, 7, 4, '#2a1a5a');
        return;
      }
      for (const [x, h, c0, c1] of [
        [4, 8, '#ff7ac0', '#ffd0ec'],
        [9, 13, '#5ae0ff', '#e0fbff'],
        [14, 10, '#ffd84a', '#fff6c8'],
        [18, 6, '#a88aff', '#e4d8ff'],
      ]) {
        px(x, 14 - h, 4, h, c0);
        px(x, 14 - h, 1, h, c1);
        px(x + 1, 13 - h, 2, 1, c1);
      }
    },
    { oy: 15 },
  );
  G.paint(
    'bk_bm_echo',
    11,
    7,
    1,
    px => {
      px(0, 2, 10, 3, '#3a4a9a');
      px(2, 2, 8, 3, '#8ae0ff');
      px(4, 3, 6, 1, '#fff');
    },
    { outline: false },
  );
  G.bulletKinds.bm_echo = { sprite: 'bk_bm_echo', r: 2.5, orient: true };
  const beam = (r, pid, x, y, a, dmg, col, el, len = 150) => {
    let n = 0;
    while (n < len && G.shootable(G.tileAt(x + cos(a) * n, y + sin(a) * n))) n += 6;
    if (n > 12) {
      G.strike({
        team: 'p',
        pid,
        shape: 'line',
        x: round(x + cos(a) * 12),
        y: round(y + sin(a) * 12),
        ang: a,
        len: n - 12,
        w: 7,
        active: 0.16,
        dmg: G.r2(dmg),
        style: el === 'fire' ? 'fire' : 'beam',
        color: col,
        kb: 20,
        ...(el === 'fire' ? { status: { burn: 1.5 } } : {}),
      });
    }
  };
  {
    const t = def('prism', {
      nm: 'Turning Prism',
      tip: 'Shoot it: the shot splits three ways. Use it to turn it',
      r: 8,
      solid: true,
      block: true,
      light: 40,
      verb: 'Turn',
      init(o) {
        if (o.s.d == null) o.s.d = 0;
      },
      go(o, a) {
        if (a.use) {
          G.setObj(o, { d: (o.s.d + 1) % 8 });
          sfx('clink', o);
          return false;
        }
        if (o.t < (o.nx || 0) || !a.pid) return false;
        o.nx = o.t + 0.28;
        const A = (o.s.d * PI) / 4;
        const D = G.clamp((a.dmg || 6) * 0.95, 4, 16);
        G.setObj(o, { k: ((o.s.k || 0) + 1) % 99 });
        sfx('laser', o);
        [-0.4, 0, 0.4].forEach((q, i) => beam(o.room, a.pid, o.x, o.y - 4, A + q, D, HUES[i], a.el));
        return false;
      },
      draw(c, o, x, y, k) {
        const A = (o.s.d * PI) / 4;
        for (let i = 0; i < 3; i++) {
          const a = A + (i - 1) * 0.4;
          c.fillStyle = HUES[i];
          for (let q = 14; q < 34; q += 3) {
            c.globalAlpha = 0.8 * (1 - (q - 14) / 24);
            G.dot(c, round(x + cos(a) * q), round(y - 4 + sin(a) * q), 2);
          }
        }
        c.globalAlpha = 1;
        shade(c, x, y + 3, 9);
        G.draw(c, 'bm_prism', 0, x, y, k < 0.08 ? { flash: true, sx: 1.001 } : null);
        G.glow(c, x, y - 10, 18, '#ffd0f0', 0.25);
      },
    });
  }
  def('echo', {
    nm: 'Echo Glass',
    tip: 'Look into it: your reflection fights beside you',
    r: 8,
    solid: true,
    block: true,
    light: 44,
    verb: 'Wake',
    shot: false,
    cd: 16,
    go(o, a) {
      sfx('chime', o);
      G.cast('bm_echo', a.pid, round(o.x), round(o.y));
    },
    draw(c, o, x, y) {
      shade(c, x, y + 3, 10);
      G.draw(c, 'bm_echo', 0, x, y, o.s.cd ? { alpha: 0.55 } : null);
      if (!o.s.cd) {
        const k = (o.t * 0.6) % 1;
        c.fillStyle = '#fff';
        c.globalAlpha = sin(k * PI);
        c.fillRect(x - 4 + round(k * 8), y - 22 + round(k * 6), 2, 2);
        c.globalAlpha = 1;
      }
      dial(c, o, x, y + 6, 16, '#8ad8ff');
    },
  });
  G.rpc.bm_echo = (pid, x, y) => {
    const p = G.player(pid);
    if (p && p.local && !p.downed && !p.dead) {
      const m = G.addMinion(p, 'bm_echo', 2 * x - p.x, p.y, 9, { x });
      if (m) G.castFx('bm_puff', m.x, m.y, { c: ['#8ad8ff', '#fff'] });
    }
  };
  G.minionTypes.bm_echo = {
    taunt: true,
    r: 6,
    update(m, p, dt) {
      const r = G.roomAt(p.x, p.y);
      const X = 2 * m.data.x - p.x;
      const Y = p.y;
      if (!r || p.downed) {
        m.life = 0;
        return;
      }
      const x = G.clamp(X, r.x * 16 + 10, (r.x + r.w) * 16 - 10);
      if (!G.blocked(x, Y, 5, true)) {
        m.x += (x - m.x) * 0.3;
        m.y += (Y - m.y) * 0.3;
      }
      const e = G.nearEnemy(m.x, m.y, 170);
      m.aim = e ? G.ang(m.x, m.y, e.x, e.y) : PI - p.aim;
      m.cdS = (m.cdS || 0.3) - dt;
      if (e && m.cdS <= 0) {
        m.cdS = 0.42;
        G.fire({ p, k: 'bm_echo', x: m.x, y: m.y - 4, a: m.aim, s: 230, dmg: 7, life: 0.9 });
        G.sfx('shoot', m.x, m.y);
      }
    },
    end(m) {
      G.castFx('bm_puff', m.x, m.y, { c: ['#8ad8ff', '#fff'] });
    },
    draw(c, m) {
      const p = G.player(m.pid);
      if (!p) return;
      c.globalAlpha = m.life < 1.5 && G.frame % 10 < 5 ? 0.3 : 0.62;
      G.drawPlayerSprite(
        c,
        { ...p, x: m.x, y: m.y, aim: m.aim, face: cos(m.aim) >= 0 ? 1 : -1, flash: 0 },
        round(m.x),
        round(m.y),
        {},
      );
      c.globalAlpha = 1;
      G.glow(c, m.x, m.y - 4, 16, '#8ad8ff', 0.3);
    },
  };
  def('geode', {
    nm: 'Singing Geode',
    tip: 'Shoot it: it hums, then bursts into beams',
    r: 9,
    solid: true,
    block: true,
    light: 36,
    cd: 11,
    go(o, a) {
      const r = o.room;
      sfx('note5', o);
      blast(r, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 34,
        delay: 0.75,
        dmg: 1,
        foe: 30,
        kb: 140,
        pid: a.pid,
        style: 'ice',
        color: '#ffb0e8',
        src: 'a geode',
        sfx: 'shatter',
      });
      G.start(
        (function* () {
          yield 0.76;
          if (!live(r)) return;
          if (a.pid) {
            for (let i = 0; i < 6; i++) {
              beam(r, a.pid, o.x, o.y, (i * TAU) / 6 + 0.26, 13, HUES[i % 3], a.el, 110);
            }
          }
        })(),
      );
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 11);
      const h = o.s.cd && k < 0.75;
      G.draw(c, 'bm_geode', o.s.cd && !h ? 1 : 0, x + (h ? sin(o.t * 70) : 0), y);
      if (h) G.glow(c, x, y - 4, 26, '#ffb0e8', 0.4);
    },
  });
  B.crystal = {
    rule: 'Everything reflects',
    tip: 'Every shot bounces once off the walls. Theirs too',
    col: '#ffd0f0',
    warn: 'The dream picks a colour',
    snd: 'chime',
    items: [
      [
        'prism',
        2,
        3,
        {
          gap: 4,
          s: (R, r, x, y) => ({
            d: ((round(Math.atan2(r.y + r.h / 2 - y, r.x + r.w / 2 - x) / (PI / 4)) % 8) + 8) % 8,
          }),
        },
      ],
      ['echo', 1, 1],
      ['geode', 1, 2],
    ],
    all(o) {
      for (const b of G.bullets) {
        if (!b.bmB && b.life > 0 && G.inRoom(o.room, b.x, b.y)) {
          b.bmB = 1;
          if (!b.ghost) {
            b.bounce += 1;
            if (b.team === 'e') b.life = min(b.life, 4.5);
          }
        }
      }
    },
    *event(o, r) {
      const n = 6;
      let last = -1;
      for (let b = 0; b < 3 && live(r); b++) {
        const h = R.pick([0, 1, 2].filter(q => q !== last));
        last = h;
        G.setObj(o, { hue: h + 1 });
        sfx('note' + (2 + h * 2), { x: cx(r), y: cy(r) });
        for (let i = 0; i < n; i++) {
          if (i % 3 !== h) {
            blast(r, {
              shape: 'rect',
              ...colLane(r, i, n),
              delay: 2.2,
              active: 0.2,
              dmg: 1,
              foe: 20,
              st: { stun: 0.4 },
              style: 'none',
              bm: 'hue',
              h: i % 3,
              src: 'the wrong colour',
            });
          }
        }
        if (!(yield* wait(r, 2.6))) return;
      }
      if (live(r)) G.setObj(o, { hue: 0 });
    },
    under(c, o, r) {
      const h = o.s.hue;
      if (!h) return;
      const n = 6;
      const x0 = r.x * 16;
      const w = W(r) / n;
      const y = r.y * 16;
      const H = sx(r);
      const k = min(1, since(o, 'hue') / 2.2);
      const hot = G.strikes.some(s => s.bm === 'hue' && s.t > s.delay);
      for (let i = 0; i < n; i++) {
        const q = i % 3;
        const ok = q === h - 1;
        const X = x0 + i * w;
        c.globalAlpha = ok ? 0.5 : hot ? 0.85 : 0.26;
        c.fillStyle = hot && !ok ? '#fff' : HUES[q];
        c.fillRect(X + 1, y, w - 2, H);
        if (ok) {
          c.globalAlpha = 0.95;
          c.strokeStyle = '#fff';
          c.lineWidth = 2;
          c.strokeRect(X + 3, y + 2, w - 6, H - 4);
          c.lineWidth = 1;
        } else if (!hot) {
          c.globalAlpha = 0.3 + 0.06 * sin(G.time * 20);
          c.fillStyle = '#e01038';
          c.fillRect(X + 1, y, w - 2, H);
          c.globalAlpha = 0.4;
          c.fillRect(X + 1, y + H * (1 - k), w - 2, H * k);
        }
      }
      c.globalAlpha = 1;
    },
    over(c, o, r) {
      const h = o.s.hue;
      if (!h) return;
      const L = G.locals()[0];
      if (L && since(o, 'hue') < 2.2) {
        const x = round(G.cam.x);
        const y = round(G.cam.y - G.view.h * 0.3);
        G.text(c, HNAM[h - 1], x, y, HUES[h - 1], 'c', 3);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.s4(mx - 5, my - 4 > 1 ? my - 4 : 2, 1, 1, WALLT);
        c.blob(mx, my, 3, SPECT);
        c.mark('prism', mx - 6, my, { d: 0 });
        c.mark('prism', mx + 6, my, { d: 4 });
        c.mark('prism', mx, 2, { d: 2 });
        c.mark('prism', mx, c.h - 3, { d: 6 });
        c.mark('echo', 3, my - 3);
        c.mark('geode', c.w - 5, my + 3);
      },
    },
  };
}

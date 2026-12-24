// rootruin — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const { min, max, round, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    ctlOf,
    sx,
    W,
    foes,
    folk,
    ground,
    light,
    hit,
    blast,
    fling,
    def,
    shade,
    since,
    again,
    P,
    WALLT,
  } = kit;

  // ============================================================ ROOTBOUND RUINS — by day it blooms, by night it closes in
  P(
    'vine',
    18,
    24,
    3,
    (px, f) => {
      const h = [0, 12, 20][f];
      if (!f) {
        px(6, 19, 6, 3, '#3a5a1c');
        px(8, 17, 2, 3, '#7ba63a');
        return;
      }
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 4;
        for (let j = 0; j < h; j++) {
          px(x + sin(j * 0.5 + i * 2) * 1.6, 22 - j, 3, 1, ['#2c4a18', '#4a7a28', '#6a9a34', '#3a6420'][i]);
        }
      }
      for (let i = 0; i < 6; i++) px(3 + ((i * 7) % 13), 21 - ((i * 5) % h), 2, 1, '#d8e48a');
      if (f > 1) {
        px(4, 3, 3, 3, '#c04a6a');
        px(11, 6, 3, 3, '#e87a8a');
      }
    },
    { oy: 19 },
  );
  P(
    'pod',
    22,
    14,
    2,
    (px, f) => {
      px.ell(11, 8 + f, 10, 5 - f, '#3a5a1c');
      px.ell(11, 7 + f, 9, 4.4 - f, '#8ab83a');
      px.ell(10, 6 + f, 6, 2.6 - f * 0.5, '#d0ec7a');
      px.ell(11, 6 + f, 2.4, 1.4, '#ff8a4a');
      for (let i = 0; i < 5; i++) px(2 + i * 4, 9 + f, 2, 1, '#5f8a2e');
    },
    { oy: 8 },
  );
  P(
    'bramble',
    44,
    34,
    2,
    (px, f) => {
      const Q = G.rng(9);
      for (let i = 0; i < 16; i++) {
        const a = Q.range(0, TAU);
        const d = Q.range(0, 14);
        const x = 22 + cos(a) * d * 1.2;
        const y = 18 + sin(a) * d * 0.8;
        const a2 = Q.range(0, TAU);
        const l = Q.range(6, 11);
        if (f && i % 2) continue;
        px.line(x, y, x + cos(a2) * l, y + sin(a2) * l * 0.7, f ? '#3a2a20' : i % 3 ? '#4a3a24' : '#6a7a2c', 2);
        if (!f) {
          px(x + 1, y - 2, 1, 2, '#e8d8a0');
          px(x + cos(a2) * l * 0.6, y + sin(a2) * l * 0.4 - 2, 1, 2, '#e8d8a0');
          if (i % 4 === 0) px.disc(x, y, 2, '#d8405a');
        }
      }
    },
    { oy: 18 },
  );
  P(
    'sunbulb',
    20,
    26,
    2,
    (px, f) => {
      px.line(10, 24, 10, 12, '#4a7a28', 2);
      px.line(9, 23, 3, 20, '#5f8a2e', 2);
      px.line(11, 22, 17, 19, '#355a1c', 2);
      if (f) {
        px.ell(10, 9, 4, 6, '#7a5a1e');
        px.ell(9.5, 9, 3, 5, '#a8862e');
      } else {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          px.disc(10 + cos(a) * 5.4, 8 + sin(a) * 5, 2.4, i % 2 ? '#ffb02a' : '#ffd84a');
        }
        px.disc(10, 8, 4.4, '#fff0a0');
        px.disc(9.4, 7.4, 2.4, '#fff');
      }
    },
    { oy: 22 },
  );
  P(
    'acorn',
    14,
    17,
    1,
    px => {
      px.ell(7, 10, 5, 6, '#6a3a1a');
      px.ell(6, 9.4, 4, 5, '#b8702e');
      px(4, 7, 1, 5, '#e8a85a');
      px.ell(7, 5, 6, 3, '#4a3018');
      px.ell(6.6, 4.4, 5, 2.2, '#8a6432');
      px(6, 0, 2, 3, '#4a3018');
    },
    { oy: 14 },
  );
  def('vine', {
    nm: 'Night Vine',
    tip: 'A wall after dark. Cut it, burn it, or wait for dawn',
    r: 8,
    solid: o => o.s.g === 1,
    may: 1,
    block: o => o.s.g === 1,
    init(o) {
      if (o.s.g == null) o.s.g = 0;
      o.hp = 3;
    },
    el(o, el, q) {
      if (el === 'fire' && o.s.g === 1) burnVine(o, q.pid);
    },
    go(o, a) {
      if (o.s.g !== 1) return false;
      if (a.el === 'fire') {
        burnVine(o, a.pid);
        return;
      }
      o.hp--;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      sfx('hit', o);
      if (o.hp <= 0) {
        G.setObj(o, { g: 0 });
        G.castFx('bm_puff', o.x, o.y, { c: ['#4a7a28', '#8ab83a'] });
      }
      return false;
    },
    upd(o) {
      const q = ctlOf(o.room);
      const n = q && q.s.n;
      if (n === 1 && !o.nt) {
        o.nt = o.want = 1;
        o.hp = 3;
      } else if (n === 0) {
        o.nt = o.want = 0;
        if (o.s.g) G.setObj(o, { g: 0 });
      }
      if (o.want === 1 && o.s.g === 0 && ![...folk(o.room), ...foes(o.room)].some(p => near(p, o, 17))) {
        o.want = 2;
        G.setObj(o, { g: 1 });
      }
    },
    on(o, q) {
      if (q.g != null) o.gT0 = o.t;
    },
    draw(c, o, x, y, k) {
      const u = o.t - (o.gT0 == null ? -9 : o.gT0);
      const f = o.s.g ? (u < 0.12 ? 1 : 2) : u < 0.12 ? 1 : 0;
      if (f) shade(c, x, y + 4, 8);
      G.draw(c, 'bm_vine', f, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  function burnVine(o, pid) {
    if (o.s.g !== 1) return;
    G.setObj(o, { g: 0 });
    sfx('fire', o);
    blast(o.room, {
      shape: 'circle',
      x: o.x,
      y: o.y,
      r: 20,
      delay: 0.02,
      active: 1.2,
      foe: 12,
      st: { burn: 2 },
      pid,
      style: 'fire',
      el: 'fire',
      pal: 1,
      color: '#ff8a2a',
      every: 0.6,
    });
  }
  def('pod', {
    nm: 'Bounce-Pod',
    tip: 'Step on it: flings you clean across. Foes too',
    r: 8,
    flat: true,
    touch(o, p) {
      if (p.dashT > 0 || !again('p' + p.id, 0.7)) return;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      fling(p, G.ang(p.x, p.y, o.x, o.y), 640, 0.4);
      sfx('push', o);
    },
    upd(o) {
      if (o.t < (o.fT || 0)) return;
      for (const e of foes(o.room, light)) {
        if (near(e, o, 11)) {
          o.fT = o.t + 0.6;
          G.setObj(o, { k: (o.s.k || 0) + 1 });
          const a = e.kbx || e.kby ? Math.atan2(e.kby, e.kbx) : G.ang(e.x, e.y, o.x, o.y + 0.1);
          hit(e, 12, { kb: 420, a, st: { stun: 0.5 } });
          sfx('push', o);
          break;
        }
      }
    },
    draw(c, o, x, y, k) {
      G.draw(c, 'bm_pod', k < 0.12 ? 1 : 0, x, y);
      if (k > 0.12 && k < 0.3) G.draw(c, 'bm_pod', 0, x, y - 3);
    },
  });
  def('bramble', {
    nm: 'Dry Brambles',
    tip: 'Slows everyone, pricks foes. Goes up in flames beautifully',
    r: 18,
    er: 16,
    flat: true,
    cd: 12,
    shot: false,
    go(o, a) {
      sfx('fire', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 28,
        delay: 0.6,
        active: 2.2,
        dmg: 1,
        foe: 16,
        st: { burn: 3 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'a shrubbery fire',
      });
    },
    el(o, el, q) {
      if (el === 'fire') G.objTypes.bm_bramble.goNow(o, { pid: q.pid });
    },
    upd(o) {
      if (!o.s.cd && (G.frame + o.id) % 30 === 0) {
        for (const e of foes(o.room, ground)) {
          if (near(e, o, 20)) {
            G.addStatus(e, 'slow', 0.8);
            if (G.frame % 60 < 30) hit(e, 3);
          }
        }
      }
    },
    all(o) {
      if (!o.s.cd) {
        for (const p of G.locals()) {
          if (near(p, o, 18) && !(p.dashT > 0)) p.slowMul = 0.62;
        }
      }
    },
    draw(c, o, x, y) {
      G.draw(c, 'bm_bramble', o.s.cd ? 1 : 0, x, y);
    },
  });
  def('sunbulb', {
    nm: 'Sunbulb',
    tip: 'Shoot it: a burst of noon. Stuns foes, withers vines',
    r: 6,
    solid: true,
    block: true,
    verb: 'Tap',
    light: o => (o.s.cd ? 20 : 74),
    cd: 14,
    go(o, a) {
      const q = ctlOf(o.room);
      if (q && q.s.n) {
        G.setObj(q, { n: 0 });
        q.day = 11;
      }
      G.castFx('bm_ring', o.x, o.y - 12, { r: 90, c: '#ffe89a' });
      sfx('chime', o);
      for (const e of foes(o.room, e => G.dist(e.x, e.y, o.x, o.y) < 90)) {
        hit(e, 10, { st: { stun: 1.2 }, pid: a.pid });
      }
    },
    draw(c, o, x, y) {
      shade(c, x, y + 2, 7);
      G.draw(c, 'bm_sunbulb', o.s.cd ? 1 : 0, x, y);
      if (!o.s.cd) G.glow(c, x, y - 14, 26, '#ffd84a', 0.3);
    },
  });
  B.rootruin = {
    rule: 'Dawn blooms, dusk closes in',
    tip: 'At night the vines grow into walls. They burn',
    col: '#ffe89a',
    warn: 'The old oak is shedding. Look up!',
    snd: 'crumble',
    items: [
      ['vine', 2, 2, { line: 3, gap: 3 }],
      ['pod', 2, 3],
      ['bramble', 1, 2, { gap: 4 }],
      ['sunbulb', 1, 1],
    ],
    start: () => ({ n: 0 }),
    begin(o) {
      o.day = 7;
    },
    host(o, dt) {
      if ((o.day -= dt) > 0) return;
      const n = o.s.n;
      if (n === 0) {
        G.setObj(o, { n: 0.5 });
        o.day = 1.4;
        sfx('wind', { x: cx(o.room), y: cy(o.room) });
      } else if (n === 0.5) {
        G.setObj(o, { n: 1 });
        o.day = 10;
      } else {
        G.setObj(o, { n: 0 });
        o.day = 10;
        sfx('chime', { x: cx(o.room), y: cy(o.room) });
      }
    },
    *event(o, r) {
      for (let w = 0; w < 4 && live(r); w++) {
        const L = folk(r);
        for (let i = 0; i < 3 + L.length; i++) {
          const p = L[i];
          const s = p ? { x: p.x, y: p.y } : G.freeSpot(r, 0);
          blast(r, {
            shape: 'circle',
            x: s.x,
            y: s.y,
            r: 19,
            delay: 1.05 + i * 0.07,
            dmg: 1,
            foe: 24,
            kb: 90,
            st: { stun: 0.6 },
            style: 'blast',
            color: '#d89a4a',
            bm: 'acorn',
            src: 'an acorn with ambitions',
            sfx: 'stomp',
          });
        }
        yield 1;
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'acorn' && s.t < s.delay) {
          const k = s.t / s.delay;
          if (k > 0.4) {
            G.draw(c, 'bm_acorn', 0, s.x, s.y - 170 * (1 - (k - 0.4) / 0.6) ** 1.4, { rot: s.t * 5 });
          }
        }
      }
    },
    veil(c, o, r) {
      const n = o.s.n;
      const u = since(o, 'n');
      const k = n === 0.5 ? min(1, u / 1.4) * 0.6 : n === 1 ? min(1, 0.6 + u) : max(0, 1 - u);
      if (k <= 0) return;
      c.globalAlpha = 0.3 * k;
      c.fillStyle = '#141a5a';
      c.fillRect(r.x * 16, r.y * 16 - 32, W(r), sx(r) + 32);
      c.globalAlpha = 1;
      for (let i = 0; i < 22; i++) {
        const x = r.x * 16 + ((i * 89) % W(r)) + sin(G.time * 0.8 + i) * 12;
        const y = r.y * 16 + ((i * 57) % sx(r)) + cos(G.time * 0.6 + i * 2) * 9;
        const b = sin(G.time * 2.4 + i * 1.9);
        if (b > 0) {
          c.globalAlpha = b * k;
          c.fillStyle = '#e8ff8a';
          c.fillRect(round(x), round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
        }
      }
      c.globalAlpha = 1;
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        for (let x = 5, k = 0; x < c.w - 4; x += 6, k++) {
          const y = k % 2 ? c.h - 6 : 4;
          c.rect(x, k % 2 ? c.h - 2 : 0, 2, 2, WALLT);
          c.group(['vine', 'vine', 'vine'].map((t, i) => ({ t, x, y: y - 1 + i, s: { i, v: 1 } })));
          c.mark('pod', x, k % 2 ? 3 : c.h - 4);
        }
        c.mark('sunbulb', c.w >> 1, (c.h >> 1) + 2);
        c.mark('bramble', 4, c.h >> 1);
      },
    },
  };
}

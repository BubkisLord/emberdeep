// unmade — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const { min, max, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    sfx,
    rnd,
    whole,
    doorNear,
    foes,
    ground,
    blast,
    tiles,
    restore,
    key,
    dunk,
    def,
    slider,
    toppler,
    shade,
    ringD,
    disc,
    dial,
    since,
    P,
    bx,
    colLane,
    LOWT,
    laneWarn,
  } = kit;

  // ============================================================ THE UNMADE — parts of the floor are still being decided
  const GRAPH = ['#8a5a14', '#f0b02a', '#ffe08a'];
  const RUB = ['#a04a5a', '#f08aa0', '#ffc8d4'];
  P(
    'pencil',
    14,
    46,
    2,
    (px, f) => {
      px(5, 0, 4, 3, '#1c1a2a');
      px(4, 3, 6, 6, '#f8e0b8');
      px(3, 6, 8, 3, '#f8e0b8');
      px(3, 9, 8, 28, GRAPH[1]);
      px(3, 9, 3, 28, GRAPH[2]);
      px(9, 9, 2, 28, GRAPH[0]);
      px(3, 37, 8, 3, '#a8a8b8');
      px(3, 40, 8, 5, RUB[1]);
      px(3, 40, 3, 5, RUB[2]);
      if (f) px(2, 20, 10, 2, '#fff');
    },
    { oy: 42 },
  );
  P(
    'inkwell',
    20,
    18,
    1,
    px => {
      bx(px, 2, 6, 16, 11, ['#1a2a5a', '#3a5aa8', '#a8c8ff']);
      px(6, 2, 8, 4, '#1a2a5a');
      px(7, 3, 6, 2, '#12102a');
      px(5, 10, 10, 4, '#fffcf0');
      px(7, 11, 6, 1, '#1c1a2a');
    },
    { oy: 13 },
  );
  P(
    'block',
    24,
    18,
    1,
    px => {
      bx(px, 0, 2, 24, 15, RUB);
      px(0, 2, 9, 15, '#4a7ad8');
      px(0, 2, 9, 4, '#9ac0f8');
      px(9, 2, 15, 4, RUB[2]);
      px(12, 9, 8, 1, RUB[0]);
      px(14, 12, 5, 1, RUB[0]);
    },
    { oy: 11 },
  );
  toppler('pencil', {
    nm: 'Giant Pencil',
    tip: 'Push it over. It falls away from you',
    r: 7,
    spr: 'bm_pencil',
    len: 58,
    w: 22,
    dmg: 46,
    src: 'a giant pencil',
  });
  def('inkwell', {
    nm: 'Inkwell',
    tip: 'Knock it over: the ink holds foes fast',
    r: 8,
    solid: true,
    block: true,
    verb: 'Tip',
    cd: 10,
    go(o, a) {
      sfx('splash', o);
      blast(o.room, {
        shape: 'cone',
        x: o.x,
        y: o.y,
        ang: G.r2(a.ang),
        len: 84,
        arc: 1.2,
        delay: 0.5,
        active: 2.4,
        foe: 9,
        st: { slow: 2.5 },
        every: 0.6,
        pal: 1,
        pid: a.pid,
        style: 'none',
        bm: 'inkp',
        src: 'ink',
      });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 10);
      G.draw(c, 'bm_inkwell', 0, x, y, { rot: o.s.cd && k < 3 ? (cos(o.t) > 2 ? 1 : 0.35) : 0.001 });
      dial(c, o, x, y + 7, 10, '#6a8ae8');
    },
  });
  slider('block', {
    nm: 'Big Rubber',
    tip: 'Shove it: rubs out foes and every shot it passes',
    hp: 14,
    dmg: 34,
    jabs: 1,
    jabFar: 200,
    src: 'a big rubber',
    all(o) {
      const g = o.s.g;
      if (g && o.gt != null && o.gt < g[4]) {
        for (const b of G.bullets) {
          if (b.team === 'e' && abs(b.x - o.x) < 26 && abs(b.y - o.y) < 26) b.life = 0;
        }
        if (G.frame % 2) {
          G.part({ x: o.x + rnd(-10, 10), y: o.y + rnd(-6, 6), life: 0.7, col: RUB[1], size: 2 });
        }
      }
    },
    brk(o) {
      G.castFx('bm_puff', o.x, o.y, { c: RUB, s: 80 });
      sfx('crumble', o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 12);
      G.draw(c, 'bm_block', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  /** a round patch of floor that can be missing without cutting the room in two */
  function patch(r, had) {
    const f = G.floor;
    const taken = new Set(G.objs.filter(o => o.room === r && !o.gone).map(o => key(o.x, o.y)));
    for (const o of G.props || []) {
      if (!o.dead) taken.add(key(o.x, o.y));
    }
    for (let t = 0; t < 30; t++) {
      const x = R.i(r.x + 4, r.x + r.w - 5);
      const y = R.i(r.y + 4, r.y + r.h - 5);
      const L = [];
      for (let j = -2; j <= 2; j++) {
        for (let i = -2; i <= 2; i++) {
          if (i * i + j * j < 7) L.push((y + j) * f.w + x + i);
        }
      }
      if (L.some(k => f.tiles[k] !== T.FLOOR || taken.has(k) || had.has(k)) || doorNear(r, x, y, 5)) {
        continue;
      }
      if (!whole(f, r, new Set([...had, ...L, ...taken]))) continue;
      return { c: [x * 16 + 8, y * 16 + 8], L };
    }
    return null;
  }
  B.unmade = {
    rule: 'Not all of this is finished',
    tip: 'Patches of floor get rubbed out and drawn back in. Watch the red rings, and push foes into them',
    col: '#ffd0da',
    warn: 'Someone is turning the page',
    snd: 'page',
    items: [
      ['pencil', 2, 3],
      ['inkwell', 1, 2, { gap: 4 }],
      ['block', 1, 2],
    ],
    start: () => ({ w: 0 }),
    begin(o) {
      o.nx = 4;
      o.ph = 0;
      o.now = [];
    },
    host(o, dt) {
      const r = o.room;
      if ((o.nx -= dt) > 0) return;
      if (o.ph === 0) {
        const n = r.w * r.h > 380 ? 3 : 2;
        const had = new Set();
        o.now = [];
        for (let i = 0; i < n; i++) {
          const p = patch(r, had);
          if (p) {
            p.L.forEach(k => had.add(k));
            o.now.push(p);
          }
        }
        if (!o.now.length) {
          o.nx = 4;
          return;
        }
        G.setObj(o, { w: o.now.map(p => p.c) });
        sfx('page', { x: cx(r), y: cy(r) });
        o.ph = 1;
        o.nx = 1.7;
      } else if (o.ph === 1) {
        const L = o.now.flatMap(p => p.L).filter(k => G.floor.tiles[k] === T.FLOOR);
        tiles(r, L, T.PIT);
        G.setObj(o, { w: 0 });
        const S = new Set(L);
        for (const e of foes(r, ground)) {
          if (S.has(key(e.x, e.y))) dunk(r, e, 46);
        }
        for (const p of o.now) {
          G.castFx('bm_puff', p.c[0], p.c[1], { c: ['#fffcf0', RUB[1]], n: 22, s: 70 });
        }
        sfx('wind', { x: cx(r), y: cy(r) });
        o.pit = S;
        o.ph = 2;
        o.nx = 7;
      } else {
        restore(
          r,
          o.now.flatMap(p => p.L),
        );
        o.pit = null;
        o.ph = 0;
        o.nx = 5;
        sfx('chime', { x: cx(r), y: cy(r) });
      }
    },
    *event(o, r) {
      const n = 8;
      const d = R.i(0, 1);
      for (let b = 0; b < 2 && live(r); b++) {
        for (let i = 0; i < n && live(r); i++) {
          blast(r, {
            shape: 'rect',
            ...colLane(r, (d + b) % 2 ? n - 1 - i : i, n),
            delay: 1.05,
            active: 0.16,
            dmg: 1,
            foe: 22,
            kb: 80,
            style: 'none',
            bm: 'page',
            src: 'a turning page',
            sfx: i % 3 ? undefined : 'page',
          });
          yield 0.17;
        }
        yield 1.7;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'page') laneWarn(c, s, '#ff6a8a');
        if (s.bm === 'inkp') {
          const k = min(1, max(0, s.t - s.delay) * 5);
          const L = s.len;
          const px = G.pen(c);
          if (s.t < s.delay) continue;
          c.globalAlpha = min(1, (s.delay + s.active - s.t) * 2) * 0.9;
          for (let i = 0; i < 22; i++) {
            const d = (0.15 + ((i * 37) % 100) / 118) * L * k;
            const a = s.ang + (((i * 53) % 100) / 100 - 0.5) * s.arc;
            px.disc(s.x + cos(a) * d, s.y + sin(a) * d, 4 + d * 0.07 + (i % 3), i % 5 ? '#1a1a3a' : '#2a3a9a');
          }
          c.globalAlpha = 1;
        }
      }
      if (o.s.w) {
        const k = min(1, since(o, 'w') / 1.7);
        for (const [x, y] of o.s.w) {
          disc(c, x, y, 42, '#ff2a4a', 0.14);
          disc(c, x, y, 42 * k, '#fffcf0', 0.55);
          ringD(c, x, y, 42, '#e0304a', 1);
        }
      }
    },
    over(c, o, r) {
      if (o.s.w) {
        for (const [x, y] of o.s.w) {
          const a = G.time * 13;
          G.draw(c, 'unmade_eraser', 0, x + cos(a) * 20, y + sin(a * 0.5) * 20 - 10);
        }
      }
      for (const s of G.strikes) {
        if (s.bm === 'page' && s.t > s.delay - 0.1) {
          c.globalAlpha = 0.85;
          c.fillStyle = '#fffcf0';
          c.fillRect(round(s.x - s.w / 2), round(s.y - s.len / 2) - 8, round(s.w), s.len + 8);
          c.fillStyle = '#c8bc9c';
          for (let y = 8; y < s.len; y += 10) {
            c.fillRect(round(s.x - s.w / 2) + 4, round(s.y - s.len / 2 + y), round(s.w) - 8, 1);
          }
          c.fillStyle = '#8a8270';
          c.fillRect(round(s.x + s.w / 2) - 2, round(s.y - s.len / 2) - 8, 2, s.len + 8);
          c.globalAlpha = 1;
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        for (const s of [-1, 1]) {
          c.rect(mx + s * 9 - 1, 3, 3, 1, LOWT);
          c.rect(mx + s * 9 - 1, c.h - 4, 3, 1, LOWT);
          c.mark('pencil', mx + s * 6, my);
          c.mark('block', mx + s * 3, 3);
        }
        c.mark('inkwell', mx, my);
      },
    },
  };
}

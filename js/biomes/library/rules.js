// library — the rule of the biome, its usable objects and its events.
'use strict';
{
  const T = G.T;
  const TAU = Math.PI * 2;
  const { min, max, floor, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    W,
    foes,
    folk,
    ground,
    hit,
    blast,
    tiles,
    restore,
    kx,
    ky,
    def,
    glide,
    toppler,
    shade,
    ringD,
    disc,
    dial,
    P,
    bx,
    PITT,
  } = kit;

  // ============================================================ SUNLESS LIBRARY — mind the silence, use your words
  const NAVY = ['#1c1a3a', '#3a3a6e', '#6a6cae'];
  const OAK = ['#3a2018', '#6e4428', '#a87848'];
  P(
    'shelf',
    28,
    36,
    2,
    (px, f) => {
      bx(px, 0, 0, 28, 35, OAK);
      const Q = G.rng(4 + f);
      const C = ['#a83a4a', '#3a6aa8', '#c89a3a', '#3a8a6a', '#7a4a9a', '#e0d0a8'];
      for (let j = 0; j < 3; j++) {
        px(2, 3 + j * 11, 24, 9, '#1a1018');
        for (let x = 3; x < 24; ) {
          const w = Q.i(2, 3);
          const h = Q.i(5, 8);
          if (!f || Q.chance(0.5)) {
            px(x, 12 + j * 11 - h, w, h, Q.pick(C));
            px(x, 12 + j * 11 - h, 1, h, 'rgba(255,255,255,.3)');
          }
          x += w + (Q.chance(0.2) ? 1 : 0);
        }
        px(1, 12 + j * 11, 26, 2, OAK[2]);
      }
      px(0, 0, 28, 2, OAK[2]);
    },
    { oy: 30 },
  );
  P(
    'lectern',
    20,
    26,
    1,
    px => {
      bx(px, 8, 12, 4, 10, OAK);
      bx(px, 4, 21, 12, 4, OAK);
      px(2, 8, 16, 5, OAK[1]);
      px(2, 8, 16, 1, OAK[2]);
      px(1, 4, 9, 6, '#f4e8c8');
      px(10, 4, 9, 6, '#d8c8a0');
      px(9, 4, 1, 7, '#8a7a5a');
      for (let i = 0; i < 2; i++) {
        px(3, 6 + i * 2, 5, 1, '#6a5a8a');
        px(12, 6 + i * 2, 5, 1, '#6a5a8a');
      }
      px(15, 1, 1, 4, '#fff');
      px(16, 0, 2, 2, '#c0d0ff');
    },
    { oy: 21 },
  );
  P(
    'inkpot',
    18,
    18,
    2,
    (px, f) => {
      px.ell(9, 12, 7, 5, NAVY[0]);
      px.ell(8.6, 11.4, 6, 4.2, NAVY[1]);
      px(5, 9, 2, 4, NAVY[2]);
      bx(px, 6, 3, 6, 5, ['#8a6a2a', '#c8a04a', '#ffe49a']);
      if (!f) {
        px(7, 2, 4, 2, '#0a0a1e');
        px.line(10, 3, 15, -2, '#e8e0ff', 1);
      }
    },
    { oy: 13 },
  );
  toppler('shelf', {
    nm: 'Tall Bookcase',
    tip: 'Tip it onto someone. Burns well',
    r: 10,
    spr: 'bm_shelf',
    len: 50,
    w: 30,
    dmg: 46,
    burns: 1,
    src: 'a heavy reading list',
  });
  const WORDS = ['HUSH', 'FALL', 'BIND', 'WALK'];
  const WDESC = {
    HUSH: 'every enemy shot vanishes',
    FALL: 'books drop on the foes',
    BIND: 'foes are held fast',
    WALK: 'words bridge the gap',
  };
  const WCOL = { HUSH: '#9fd8ff', FALL: '#ff9a7a', BIND: '#c8a0ff', WALK: '#ffe49a' };
  const wordOf = o => {
    const n = o.room.data.bridge ? 4 : 3;
    return WORDS[floor((o.t + (o.id % 3)) / 2.2) % n];
  };
  {
    const t = def('lectern', {
      nm: 'Speaking Lectern',
      tip: 'Read out the word it is showing',
      r: 7,
      solid: true,
      block: true,
      light: 56,
      verb: 'Read',
      shot: false,
      cd: 11,
      go(o, a) {
        const w = wordOf(o);
        const r = o.room;
        sfx('page', o);
        G.cast('bm_word', round(o.x), round(o.y - 34), w);
        if (w === 'HUSH') {
          G.clearBullets(cx(r), cy(r), 420);
          sfx('whisper', o);
        } else if (w === 'BIND') {
          for (const e of foes(r)) hit(e, 4, { st: { stun: 1.8 }, pid: a.pid });
        } else if (w === 'FALL') {
          for (const e of R.shuffle(foes(r)).slice(0, 5)) {
            blast(r, {
              shape: 'circle',
              x: e.x,
              y: e.y,
              r: 20,
              delay: 0.6,
              foe: 18,
              st: { slow: 1 },
              pid: a.pid,
              pal: 1,
              style: 'blast',
              color: '#ff9a7a',
              bm: 'book',
              sfx: 'stomp',
            });
          }
        } else {
          bridge(r);
        }
      },
      draw(c, o, x, y) {
        shade(c, x, y + 4, 8);
        G.draw(c, 'bm_lectern', 0, x, y);
        if (!o.s.cd && live(o.room)) {
          const w = wordOf(o);
          G.glow(c, x, y - 12, 20, WCOL[w], 0.3);
          G.text(c, w, x, y - 36 + round(sin(o.t * 3)), WCOL[w], 'c');
        }
        dial(c, o, x, y + 6, 11, '#ffe49a');
      },
    });
    t.label = o => {
      if (!live(o.room) || o.s.cd) return false;
      const w = wordOf(o);
      return `Read|"${w}"|${WDESC[w][0].toUpperCase() + WDESC[w].slice(1)}`;
    };
  }
  G.rpc.bm_word = (x, y, w) => {
    G.part({
      x,
      y,
      vy: -16,
      life: 1.3,
      shape: 'fn',
      fn: (c, p) => {
        c.globalAlpha = min(1, (p.life - p.t) * 2);
        G.text(c, w, round(p.x), round(p.y), WCOL[w] || '#fff', 'c', 2);
        c.globalAlpha = 1;
      },
    });
  };
  function bridge(r) {
    const L = (r.data.bridge || []).filter(k => G.floor.tiles[k] === T.PIT);
    if (!L.length) return;
    tiles(r, L, T.FLOOR);
    const o = G.addObj('bm_wordway', cx(r), cy(r), { l: L }, r);
    if (o) o.life = 15;
  }
  def('wordway', {
    nm: 'Written Way',
    r: 1,
    flat: true,
    temp: true,
    upd(o) {
      if (o.t > 13 && !o.s.w) G.setObj(o, { w: 1 });
      if (o.t > 15) {
        o.gone = 1;
        restore(o.room, o.s.l);
        G.delObj(o);
      }
    },
    all(o) {
      o.dx = G.cam.x;
      o.dy = G.cam.y;
    },
    draw(c, o) {
      const S = 'ONCE UPON A TIME THERE WAS A WAY ACROSS ';
      if (o.s.w && G.frame % 14 < 6) return;
      for (let i = 0; i < o.s.l.length; i++) {
        const k = o.s.l[i];
        const x = kx(k);
        const y = ky(k);
        const u = min(1, max(0, o.t * 3 - i * 0.06));
        if (u <= 0) continue;
        c.globalAlpha = u;
        c.fillStyle = '#2a2450';
        c.fillRect(x - 8, y - 8, 16, 16);
        c.fillStyle = '#f4e8c8';
        c.fillRect(x - 7, y - 7, 14, 14);
        c.fillStyle = '#c8b888';
        c.fillRect(x - 7, y + 5, 14, 2);
        G.text(c, S[i % S.length], x, y - 4, '#3a2a5a', 'c');
      }
      c.globalAlpha = 1;
    },
  });
  def('inkpot', {
    nm: 'Great Inkwell',
    tip: 'Shoot it: ink slows all and marks foes. Ink burns',
    r: 7,
    solid: true,
    block: true,
    cd: 12,
    go(o, a) {
      sfx('splash', o);
      G.addObj('bm_ink', o.x, o.y, { r: 34 }, o.room);
      if (a.el === 'fire') o.lightIt = a.pid;
    },
    draw(c, o, x, y) {
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_inkpot', o.s.cd ? 1 : 0, x, y);
      dial(c, o, x, y + 6, 12, '#6a6cae');
    },
  });
  P(
    'inkpool',
    72,
    50,
    1,
    px => {
      const Q = G.rng(8);
      px.ell(36, 25, 30, 20, '#0a0a26');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        px.disc(36 + cos(a) * 28, 25 + sin(a) * 18, Q.range(3, 7), '#0a0a26');
      }
      px.ell(36, 25, 27, 17, '#1a1a4a');
      px.ell(30, 19, 12, 5, '#3a3a8a');
      px(24, 16, 8, 1, '#8a8ae0');
    },
    { outline: false },
  );
  def('ink', {
    nm: 'Spilt Ink',
    r: 20,
    er: 26,
    flat: true,
    temp: true,
    shot: false,
    go(o, a) {
      if (o.lit) return false;
      o.lit = 1;
      G.setObj(o, { lit: 1 });
      sfx('fire', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: o.s.r,
        delay: 0.6,
        active: 3,
        dmg: 1,
        foe: 14,
        st: { burn: 2 },
        pid: a.pid,
        style: 'fire',
        el: 'fire',
        src: 'burning ink',
      });
      o.end = o.t + 3.6;
    },
    el(o, el, q) {
      if (el === 'fire') G.objTypes.bm_ink.goNow(o, { pid: q.pid });
    },
    upd(o) {
      if (o.t > (o.end || 9)) {
        o.gone = 1;
        G.delObj(o);
        return;
      }
      if ((G.frame + o.id) % 20 === 0) {
        for (const e of foes(o.room, e => near(e, o, o.s.r))) {
          G.addStatus(e, 'mark', 0.6);
          if (ground(e)) G.addStatus(e, 'slow', 0.6);
        }
      }
    },
    all(o) {
      for (const p of G.locals()) {
        if (near(p, o, o.s.r) && !(p.dashT > 0)) p.slowMul = 0.7;
      }
    },
    draw(c, o, x, y) {
      const k = (min(1, o.t * 4) * o.s.r) / 32;
      G.draw(c, 'bm_inkpool', 0, x, y, { sx: k, sy: k, alpha: o.t > 7.5 ? max(0.05, 9 - o.t) / 1.5 : 0.95 });
    },
  });
  def('quiet', {
    nm: 'Pocket of Silence',
    tip: 'No shot survives in here. Not theirs, not yours',
    r: 6,
    flat: true,
    temp: true,
    upd(o, dt) {
      if (o.gT > 0) {
        o.gT -= dt;
        return;
      }
      const s = G.freeSpot(o.room, 0);
      glide(o, s.x, s.y, max(3, G.dist(o.x, o.y, s.x, s.y) / 17), { ge: 1 });
    },
    all(o) {
      for (const b of G.bullets) {
        if (b.life > 0 && !(b.delay > 0) && (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < 1600) {
          b.life = 0;
          b.end = null;
          if (G.R.chance(0.3)) G.fx('pop', b.x, b.y);
        }
      }
    },
    draw(c, o, x, y) {
      const a = min(1, o.t);
      disc(c, x, y, 40, '#0c1450', 0.34 * a);
      ringD(c, x, y, 40, '#9fd8ff', 0.85 * a);
      ringD(c, x, y, 26 + sin(o.t * 2) * 4, '#9fd8ff', 0.25 * a, 0);
      c.globalAlpha = 0.8 * a;
      G.text(c, 'shh', x, y - 4, '#c8e8ff', 'c');
      c.globalAlpha = 1;
    },
  });
  const LINES = [
    ['THE', 'FLOOR', 'IS', 'TEMPORARY'],
    ['PLEASE', 'DO', 'NOT', 'STAND', 'HERE'],
    ['OVERDUE', 'FINES', 'ARE', 'PHYSICAL'],
    ['AND', 'THEN', 'EVERYBODY', 'DUCKED'],
  ];
  B.library = {
    rule: 'Silence, please',
    tip: 'Shots die inside the drifting pockets of silence. Theirs and yours',
    col: '#9fd8ff',
    warn: 'Somebody is writing on the floor',
    snd: 'page',
    items: [
      ['shelf', 2, 3],
      ['lectern', 1, 1, { gap: 4 }],
      ['inkpot', 1, 2],
    ],
    begin(o, r) {
      for (let i = 0; i < (r.w * r.h > 330 ? 2 : 1); i++) {
        const s = G.freeSpot(r, 70);
        G.addObj('bm_quiet', s.x, s.y, {}, r);
      }
    },
    data(r, R, f) {
      if (r.data.layout !== 'bm_library') return;
      const L = [];
      const my = r.y + (r.h >> 1);
      for (let y = my - 3; y <= my + 3; y++) {
        for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
          if (f.tiles[y * f.w + x] === T.PIT && abs(abs(x + 0.5 - r.x - r.w / 2) - r.w / 4) < 2) {
            L.push(y * f.w + x);
          }
        }
      }
      r.data.bridge = L.length ? L : null;
    },
    *event(o, r) {
      const S = R.pick(LINES);
      for (const w of S) {
        if (!live(r)) return;
        const p = R.pick(folk(r));
        if (!p) return;
        const v = false;
        const y = G.clamp(p.y, r.y * 16 + 22, (r.y + r.h) * 16 - 22);
        blast(r, {
          shape: 'rect',
          x: cx(r),
          y,
          len: W(r) - 8,
          w: 34,
          ang: 0,
          delay: 1.15,
          dmg: 1,
          foe: 20,
          st: { stun: 0.5 },
          style: 'slash',
          color: '#c8a0ff',
          bm: 'word',
          word: w,
          src: 'strong language',
          sfx: 'heavySlash',
        });
        sfx('page', p);
        yield 0.95;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'word') {
          const k = min(1, s.t / (s.delay * 0.7));
          const n = s.word.length;
          const sp = s.len / (n + 1);
          for (let i = 0; i < Math.ceil(n * k); i++) {
            G.text(
              c,
              s.word[i],
              round(s.x - s.len / 2 + sp * (i + 1)),
              round(s.y - 11),
              s.t > s.delay ? '#fff' : '#f0d8ff',
              'c',
              3,
            );
          }
        }
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'book' && s.t < s.delay) {
          const k = s.t / s.delay;
          G.draw(c, 'library_books', 0, s.x, s.y - 130 * (1 - k), { rot: s.t * 7 });
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        c.rect(1, my - 1, c.w - 2, 3, PITT);
        c.rect(mx - 1, my - 1, 3, 3, T.FLOOR);
        c.mark('lectern', mx - 3, my - 3);
        c.mark('lectern', mx + 3, my + 3);
        for (const x of [4, c.w - 5]) {
          c.mark('shelf', x, 3);
          c.mark('shelf', x, c.h - 4);
        }
        c.mark('inkpot', mx + 4, my - 4);
      },
    },
  };
}

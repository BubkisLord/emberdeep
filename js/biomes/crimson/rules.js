// crimson — the rule of the biome, its usable objects and its events.
'use strict';
{
  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const { min, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    cx,
    cy,
    near,
    sfx,
    rnd,
    foes,
    folk,
    hit,
    blast,
    def,
    glide,
    dropper,
    shade,
    ringD,
    disc,
    dial,
    P,
    bx,
    flameP,
    FIRE,
    colLane,
    LOWT,
    laneWarn,
    GOLD,
  } = kit;

  // ============================================================ CRIMSON CATHEDRAL — stand in the right light
  P(
    'chand',
    38,
    22,
    4,
    (px, f) => {
      px(18, 0, 2, 8, GOLD[1]);
      px.ell(19, 13, 17, 5, GOLD[0]);
      px.ell(19, 12, 16, 4, GOLD[1]);
      px.ell(19, 11.6, 11, 2.4, '#3a1020');
      for (let i = 0; i < 6; i++) {
        const x = 4 + i * 6;
        px(x, 7, 3, 6, '#fff0d8');
        px(x, 7, 1, 6, '#fff');
        flameP(px, x + 1, 7, f + i, FIRE, 0.55);
      }
      px.ell(19, 19, 2, 2, '#c8303a');
    },
    { oy: 19 },
  );
  P('chandb', 40, 16, 1, px => {
    px.ell(20, 9, 18, 5, GOLD[0]);
    px.ell(20, 8, 16, 4, '#5a2030');
    for (let i = 0; i < 6; i++) px(5 + i * 6, 5 + (i % 3) * 2, 4, 2, i % 2 ? GOLD[1] : '#fff0d8');
  });
  P(
    'pipes',
    30,
    40,
    1,
    px => {
      bx(px, 2, 28, 26, 10, ['#3a1018', '#6e2430', '#a8404a']);
      for (const [x, h] of [
        [3, 20],
        [8, 25],
        [13, 29],
        [18, 25],
        [23, 20],
      ]) {
        bx(px, x, 30 - h, 5, h, GOLD);
        px(x + 1, 24, 3, 3, '#2a0c14');
        px(x, 30 - h, 5, 1, '#fff');
      }
      px(2, 28, 26, 2, GOLD[1]);
    },
    { oy: 34 },
  );
  P(
    'cpost',
    16,
    38,
    1,
    px => {
      bx(px, 5, 34, 7, 4, GOLD);
      px(7, 2, 2, 33, GOLD[1]);
      px(7, 2, 1, 33, GOLD[2]);
      px(7, 0, 8, 2, GOLD[1]);
      px(14, 1, 1, 4, GOLD[0]);
    },
    { oy: 34 },
  );
  P(
    'thur',
    14,
    16,
    2,
    (px, f) => {
      px(6, 0, 2, 3, GOLD[0]);
      px.ell(7, 8, 6, 5, GOLD[0]);
      px.ell(6.6, 7.4, 5, 4.2, GOLD[1]);
      px(3, 6, 8, 2, f ? '#ff8a3a' : '#c8303a');
      px(4, 9, 6, 2, f ? '#ffd84a' : '#ff8a3a');
      px(4, 4, 2, 2, GOLD[2]);
      px(5, 13, 4, 2, GOLD[0]);
    },
    { fps: 6 },
  );
  G.buffs.bm_wrath = { name: 'Red Light', mul: { dmg: 1.25 }, color: '#ff5a5a' };
  const LCOL = ['#ff3a4a', '#ffc83a', '#4a8aff'];
  const LNAM = ['wrath', 'mercy', 'sorrow'];
  def('pool', {
    nm: 'Coloured Light',
    tip: 'Red: hit harder. Gold: shots fade, foes mend. Blue: slow foes, quick skills',
    r: 10,
    flat: true,
    temp: true,
    light: 46,
    upd(o, dt) {
      if (o.gT > 0) {
        o.gT -= dt;
      } else if ((o.stay = (o.stay == null ? 5 : o.stay) - dt) <= 0) {
        o.stay = R.range(6, 9);
        const s = G.freeSpot(o.room, 0);
        glide(o, s.x, s.y, 3.2, { ge: 1 });
      }
      if ((G.frame + o.id) % 20) return;
      const c = o.s.c;
      if (c === 0) {
        for (const p of folk(o.room)) {
          if (near(p, o, 46)) G.buffPlayer(p, 'bm_wrath', 0.6);
        }
      }
      for (const e of foes(o.room, e => near(e, o, 46))) {
        if (c === 0) {
          G.addStatus(e, 'mark', 0.5);
        } else if (c === 1) {
          if (e.hp < e.maxHp) e.hp = min(e.maxHp, e.hp + e.maxHp * 0.012);
        } else {
          G.addStatus(e, 'slow', 0.6);
        }
      }
    },
    all(o, dt) {
      if (o.s.c === 1) {
        for (const b of G.bullets) {
          if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < 1764) {
            b.life = 0;
            b.end = null;
            G.fx('pop', b.x, b.y);
          }
        }
      } else if (o.s.c === 2) {
        for (const p of G.locals()) {
          if (near(p, o, 46)) {
            for (const k of ['a1', 'a2']) {
              if (p.cd[k] > 0) p.cd[k] -= dt;
            }
          }
        }
      }
    },
    draw(c, o, x, y) {
      const C = LCOL[o.s.c];
      const a = min(1, o.t);
      disc(c, x, y, 46, C, 0.2 * a);
      disc(c, x, y, 34, C, 0.1 * a);
      c.save();
      c.translate(x, y);
      c.rotate(o.t * 0.12);
      c.globalAlpha = 0.6 * a;
      c.strokeStyle = C;
      c.beginPath();
      c.arc(0, 0, 46, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, 15, 0, TAU);
      c.stroke();
      for (let i = 0; i < 8; i++) {
        c.rotate(PI / 4);
        c.beginPath();
        c.moveTo(15, 0);
        c.lineTo(46, 0);
        c.stroke();
      }
      c.restore();
      c.globalAlpha = 0.9 * a;
      const w = '#fff';
      c.fillStyle = w;
      if (o.s.c === 0) {
        c.fillRect(x - 1, y - 6, 2, 9);
        c.fillRect(x - 3, y + 2, 6, 1);
        c.fillRect(x - 1, y + 3, 2, 3);
      } else if (o.s.c === 1) {
        c.fillRect(x - 4, y - 4, 8, 4);
        c.fillRect(x - 3, y, 6, 2);
        c.fillRect(x - 1, y + 2, 2, 2);
      } else {
        c.fillRect(x - 1, y - 5, 2, 2);
        c.fillRect(x - 2, y - 3, 4, 2);
        c.fillRect(x - 3, y - 1, 6, 4);
        c.fillRect(x - 2, y + 3, 4, 1);
      }
      c.globalAlpha = 1;
    },
  });
  dropper('chand', {
    nm: 'Great Chandelier',
    tip: 'Shoot it down. It lands on fire',
    spr: 'bm_chand',
    rub: 'bm_chandb',
    fps: 7,
    chain: '#d8a83a',
    top: 18,
    h: 40,
    r: 10,
    light: o => (o.s.d === 2 ? 20 : 70),
    cd: 14,
    rad: 34,
    dmg: 52,
    st: { stun: 0.8, burn: 3 },
    col: '#ff9a3a',
    elm: 'fire',
    src: 'a chandelier',
  });
  def('pipes', {
    nm: 'Organ Pipes',
    tip: 'Strike a chord: rings of sound shake the floor',
    r: 10,
    solid: true,
    block: true,
    light: 40,
    verb: 'Play',
    cd: 11,
    go(o, a) {
      [0, 1, 2].forEach(i => {
        blast(o.room, {
          shape: 'ring',
          x: o.x,
          y: o.y,
          r: 42 + i * 36,
          r2: 20 + i * 36,
          delay: 0.7 + i * 0.45,
          dmg: 1,
          foe: 15,
          st: { stun: 0.9 },
          kb: 80,
          pid: a.pid,
          style: 'holy',
          color: '#ffb0a0',
          src: 'a wrong chord',
          sfx: 'note' + (2 + i * 2),
        });
      });
      sfx('note1', o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 14);
      G.draw(c, 'bm_pipes', 0, x + (k < 0.7 ? sin(o.t * 60) : 0), y);
      if (k < 1.8 && G.frame % 9 === 0) {
        G.part({ x: x + rnd(-10, 10), y: y - 30, vy: -26, vx: rnd(-10, 10), life: 0.8, col: '#ffe49a', size: 2 });
      }
      dial(c, o, x, y + 7, 11, '#ffb0a0');
    },
  });
  def('thur', {
    nm: 'Swinging Censer',
    tip: 'Hit it: it whirls round and flattens all comers',
    r: 6,
    solid: true,
    block: true,
    light: 40,
    cd: 11,
    go(o, a) {
      o.spin = 5;
      o.pid = a.pid;
      o.hitT = new Map();
      sfx('heavySlash', o);
    },
    upd(o, dt) {
      if (!(o.spin > 0)) return;
      o.spin -= dt;
      const k = o.t - o.kt;
      if (k < 0.6) return;
      const b = ballAt(o, k);
      for (const e of foes(o.room, e => G.dist(e.x, e.y, b.x, b.y) < 11 + e.r)) {
        if (!(o.hitT.get(e.id) > o.t)) {
          o.hitT.set(e.id, o.t + 0.55);
          hit(e, 20, { kb: 200, a: G.ang(o.x, o.y, e.x, e.y), st: { burn: 1 }, pid: o.pid });
        }
      }
      for (const p of folk(o.room)) {
        if (!(p.dashT > 0) && G.dist(p.x, p.y, b.x, b.y) < 11) {
          G.damagePlayer(p, 1, 'incense, at speed', G.ang(o.x, o.y, p.x, p.y));
        }
      }
    },
    draw(c, o, x, y, k) {
      const on = o.s.cd && k < 5;
      const b = on ? ballAt(o, k) : { x: x + 5, y: y + 2 };
      if (on) {
        ringD(c, x, y, 40, k < 0.6 && G.frame % 8 < 4 ? '#fff' : '#ff5a6a', 0.8);
        if (k < 0.6) disc(c, x, y, 40, '#ff2a4a', 0.14);
      }
      shade(c, x, y + 3, 6);
      if (!on || b.y < y) {
        chainTo(c, x, y - 34, b);
        G.draw(c, 'bm_thur', o.t * 6, b.x, b.y - 6);
      }
      G.draw(c, 'bm_cpost', 0, x, y);
      if (on && b.y >= y) {
        chainTo(c, x, y - 34, b);
        G.draw(c, 'bm_thur', o.t * 6, b.x, b.y - 6);
      }
      if (on && G.frame % 3 === 0) {
        G.part({ x: b.x, y: b.y - 6, vy: -8, life: 0.6, col: '#e8b0a0', size: 2 });
      }
    },
  });
  const ballAt = (o, k) => {
    const a = k * k * 0.5 + k * 3;
    const r = 40 * min(1, k * 1.6) * min(1, (5.2 - k) * 2);
    return { x: o.x + cos(a) * r, y: o.y + sin(a) * r };
  };
  const chainTo = (c, x, y, b) => {
    c.fillStyle = GOLD[1];
    for (let i = 0; i < 12; i++) {
      c.fillRect(round(G.lerp(x + 7, b.x, i / 12)), round(G.lerp(y, b.y - 12, i / 12)), 1, 1);
    }
  };
  B.crimson = {
    rule: 'Stand in the right light',
    tip: 'Red hits harder. Gold swallows shots but mends foes. Blue slows them and speeds your skills',
    col: '#ffb0a0',
    warn: 'The organ is playing the floor',
    snd: 'note1',
    items: [
      ['chand', 2, 2, { gap: 4 }],
      ['pipes', 1, 1, { gap: 4 }],
      ['thur', 1, 1, { gap: 4 }],
    ],
    begin(o, r) {
      for (let c = 0; c < 3; c++) {
        const s = G.freeSpot(r, 0);
        G.addObj('bm_pool', s.x, s.y, { c }, r);
      }
    },
    *event(o, r) {
      const n = 8;
      for (let b = 0; b < 5 && live(r); b++) {
        const L = R.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, b < 2 ? 3 : 4);
        for (const i of L) {
          blast(r, {
            shape: 'rect',
            ...colLane(r, i, n),
            delay: 1.05,
            active: 0.22,
            dmg: 1,
            foe: 18,
            st: { stun: 0.3 },
            style: 'none',
            bm: 'key',
            src: 'the organ',
            kn: i,
          });
        }
        const q = L[0];
        G.start(
          (function* () {
            yield 1.05;
            if (live(r)) {
              for (const i of L.slice(0, 2)) G.castSfx('note' + (i + 1), cx(r), cy(r));
            }
          })(),
        );
        yield 1.0;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'key') {
          laneWarn(c, s, '#ffb0a0');
          const x = s.x - s.w / 2;
          const y = s.y - s.len / 2;
          if (s.t > s.delay) {
            c.globalAlpha = 0.85;
            c.fillStyle = '#fff4e0';
            c.fillRect(x + 1, y, s.w - 2, s.len);
            c.fillStyle = '#ff7a6a';
            c.fillRect(x + 1, y, s.w - 2, 4);
            c.globalAlpha = 1;
          } else {
            c.globalAlpha = 0.55;
            c.fillStyle = '#fff';
            const Y = s.y - 6;
            c.fillRect(s.x + 2, Y, 1, 11);
            c.fillRect(s.x + 2, Y, 4, 2);
            c.fillRect(s.x - 2, Y + 9, 5, 3);
            c.globalAlpha = 1;
          }
        }
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        for (let y = 4; y < c.h - 3; y += 3) {
          for (const s of [-1, 1]) {
            for (let i = 3; i < 8; i++) {
              const x = mx + s * i;
              if (x > 3 && x < c.w - 4 && abs(y - (c.h >> 1)) > 1) c.set(x, y, LOWT);
            }
          }
        }
        c.mark('pipes', mx, 2);
        c.mark('chand', mx, (c.h >> 1) - 2);
        c.mark('chand', mx, (c.h >> 1) + 3);
        c.mark('thur', 4, c.h >> 1);
      },
    },
  };
}

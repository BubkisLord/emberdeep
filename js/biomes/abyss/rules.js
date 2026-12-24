// abyss — the rule of the biome, its usable objects and its events.
'use strict';
{
  const PI = Math.PI;
  const { min, max, round, abs, sin, cos } = Math;
  const kit = G.kits.rules;
  const {
    R,
    B,
    live,
    near,
    sfx,
    rnd,
    foes,
    folk,
    light,
    hit,
    blast,
    def,
    slider,
    shade,
    ringD,
    dial,
    P,
    rowLane,
    LOWT,
    PITT,
    laneWarn,
  } = kit;

  // ============================================================ SUNKEN TRENCH — the water is thick down here
  const SHEL = ['#7a4a6a', '#c88aa8', '#ffd8e4'];
  const DEEP = ['#1c2436', '#3c4a66', '#7a8cae'];
  const KELP = ['#125a4a', '#2a9a6a', '#8af0b0'];
  P(
    'clam',
    26,
    20,
    2,
    (px, f) => {
      if (f) {
        px.ell(13, 15, 12, 4, SHEL[0]);
        px.ell(13, 12, 11, 5, SHEL[1]);
        for (let i = 0; i < 6; i++) px(3 + i * 4, 8 + abs(i - 2.5), 1, 7, SHEL[0]);
        px.ell(12, 10, 8, 2, SHEL[2]);
      } else {
        px.ell(13, 6, 11, 6, SHEL[0]);
        px.ell(13, 6, 10, 5, SHEL[1]);
        for (let i = 0; i < 5; i++) px(5 + i * 4, 2, 1, 7, SHEL[2]);
        px.ell(13, 12, 10, 3.4, '#4a1a3a');
        px.ell(13, 15, 12, 4, SHEL[0]);
        px.ell(13, 15, 11, 3, SHEL[1]);
        px.ell(13, 13, 8, 2, '#ff9ab8');
        px.disc(13, 11, 3, '#bfe8f0');
        px.disc(12.6, 10.6, 2, '#fff');
      }
    },
    { oy: 14 },
  );
  P(
    'mine',
    18,
    18,
    1,
    px => {
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        px.line(9, 9, 9 + cos(a) * 8, 9 + sin(a) * 8, DEEP[2], 2);
      }
      px.disc(9, 9, 6, DEEP[0]);
      px.disc(8.6, 8.6, 5, DEEP[1]);
      px.disc(7, 7, 1.8, DEEP[2]);
      px(9, 9, 3, 3, '#ff4a5a');
      px(9, 9, 1, 1, '#ffd0d0');
    },
    { oy: 11 },
  );
  P(
    'vent',
    20,
    14,
    1,
    px => {
      px.ell(10, 8, 9, 5, '#1c3a48');
      px.ell(10, 7, 8, 4, '#3a6a78');
      px.ell(10, 7, 5, 2.4, '#061620');
      px(4, 5, 3, 1, '#7ab0b8');
      px(14, 9, 2, 1, KELP[2]);
      px(2, 8, 2, 2, KELP[1]);
    },
    { oy: 8 },
  );
  def('clam', {
    nm: 'Giant Clam',
    tip: 'Shoot it: snaps shut on whatever is beside it',
    r: 9,
    solid: true,
    block: true,
    light: 34,
    cd: 8,
    go(o, a) {
      sfx('click', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 40,
        delay: 0.65,
        dmg: 1,
        foe: 42,
        st: { stun: 1.4 },
        pid: a.pid,
        style: 'slash',
        color: '#ff9ab8',
        src: 'a giant clam',
        sfx: 'stomp',
      });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 12);
      G.draw(c, 'bm_clam', o.s.cd && k > 0.6 ? 1 : 0, x + (o.s.cd && k < 0.6 ? sin(o.t * 60) : 0), y);
      dial(c, o, x, y + 9, 8, '#ff9ab8');
    },
  });
  slider('mine', {
    nm: 'Old Sea Mine',
    tip: 'Shove it: it goes off where it stops',
    hp: 9,
    dmg: 20,
    sp: 170,
    src: 'a sea mine',
    brk(o) {
      boom(o);
    },
    stop(o) {
      if (o.gone) return;
      o.gone = 1;
      boom(o);
      G.delObj(o);
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 6, 8);
      if (o.s.g || (G.frame + o.id * 9) % 50 < 8) G.glow(c, x, y, 14, '#ff4a5a', 0.4);
      G.draw(c, 'bm_mine', 0, x + (k < 0.15 ? sin(o.t * 70) : 0), y - 2 + sin(o.t * 2 + o.id) * 1.5);
    },
  });
  const boom = o =>
    blast(o.room, {
      shape: 'circle',
      x: o.x,
      y: o.y,
      r: 48,
      delay: 0.5,
      dmg: 1,
      foe: 58,
      kb: 220,
      st: { stun: 0.6 },
      pid: o.by || 0,
      style: 'blast',
      color: '#ff8a5a',
      src: 'a sea mine',
      sfx: 'explode',
    });
  def('vent', {
    nm: 'Air Vent',
    tip: 'Every few seconds it blows: bursts shots and readies your dash',
    r: 9,
    flat: true,
    light: 24,
    upd(o, dt) {
      if ((o.b = (o.b == null ? R.range(2, 5) : o.b) - dt) > 0) return;
      o.b = 6;
      G.setObj(o, { k: (o.s.k || 0) + 1 });
      sfx('splash', o);
      G.start(
        (function* () {
          yield 0.7;
          if (!live(o.room)) return;
          G.clearBullets(o.x, o.y, 62);
          for (const p of folk(o.room)) {
            if (near(p, o, 62)) G.toOwner(p, 'bm_air', p.id);
          }
          for (const e of foes(o.room, light)) {
            if (near(e, o, 40)) hit(e, 8, { kb: 200, a: G.ang(o.x, o.y, e.x, e.y) });
          }
        })(),
      );
    },
    draw(c, o, x, y, k) {
      G.draw(c, 'bm_vent', 0, x, y);
      ringD(c, x, y, 62, '#8af8ff', k < 0.7 ? 0.9 : 0.22);
      if (k > 0.7 && k < 1.5) {
        const u = (k - 0.7) / 0.8;
        for (let i = 0; i < 18; i++) {
          const a = i * 2.4;
          const d = 60 * u * (0.4 + (i % 5) * 0.15);
          c.globalAlpha = 1 - u;
          G.pen(c).disc(x + cos(a) * d, y + sin(a) * d * 0.8 - u * 14, 1 + (i % 3), i % 2 ? '#bff8ff' : '#5ad8e8');
        }
        c.globalAlpha = 1;
      } else if (G.frame % 9 === 0) {
        G.part({ x: x + rnd(-3, 3), y: y - 2, vy: -22, life: 0.7, col: '#8af8ff', size: k < 0.7 ? 2 : 1 });
      }
    },
  });
  G.rpc.bm_air = id => {
    const p = G.player(id);
    if (!p || !p.local || p.downed || p.dead) return;
    p.dashCdT = 0;
    G.float(p.x, p.y - 14, 'breath', '#8af8ff');
  };
  B.abyss = {
    rule: 'The water is thick',
    tip: 'Shots slow down and hang. Dash through them and they burst',
    col: '#8af8ff',
    warn: 'Something enormous is swimming past',
    snd: 'bossRoar',
    items: [
      ['clam', 2, 2, { gap: 4 }],
      ['mine', 2, 3],
      ['vent', 1, 2, { gap: 5 }],
    ],
    all(o, dt) {
      const D = G.players.filter(p => p.dashT > 0 && !p.dead && G.inRoom(o.room, p.x, p.y));
      for (const b of G.bullets) {
        if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && G.inRoom(o.room, b.x, b.y)) {
          if (b.t > 0.75) {
            const k = 0.62 * min(1, (b.t - 0.75) * 1.3);
            b.x -= cos(b.a) * b.s * dt * k;
            b.y -= sin(b.a) * b.s * dt * k;
            if (!b.bmH || b.bmH < 1.6) {
              b.bmH = (b.bmH || 0) + dt * k;
              b.life += dt * k;
            }
          }
          for (const p of D) {
            if (abs(p.x - b.x) < 17 && abs(p.y - 4 - b.y) < 17) {
              b.life = 0;
              G.part({ x: b.x, y: b.y, shape: 'ring', r0: 2, r1: 8, life: 0.25, col: '#8af8ff', size: 1 });
            }
          }
        }
      }
    },
    *event(o, r) {
      const up = R.i(0, 1);
      for (let i = 0; i < 3 && live(r); i++) {
        blast(r, {
          shape: 'rect',
          ...rowLane(r, [up ? 0 : 2, up ? 2 : 0, 1][i], 3),
          delay: 1.7,
          active: 0.55,
          dmg: 1,
          foe: 34,
          kb: 200,
          st: { stun: 0.6 },
          style: 'none',
          bm: 'fish',
          every: 0.7,
          src: 'something enormous',
        });
        yield 1.9;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'fish') laneWarn(c, s, '#8af8ff');
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'fish' && s.t > s.delay - 0.5) {
          const k = (s.t - s.delay + 0.5) / 1.05;
          const L = s.len + 260;
          const x = s.x - L / 2 + L * k;
          const y = s.y;
          const px = G.pen(c);
          const h = s.w * 0.46;
          c.globalAlpha = 0.9;
          px.ell(x, y, 92, h, '#03121c');
          px.ell(x + 10, y - h * 0.2, 74, h * 0.66, '#0c3444');
          poly3(c, x - 80, y, x - 124, y - h, x - 116, y + h, '#03121c');
          poly3(c, x - 6, y - h + 3, x + 26, y - h + 3, x - 14, y - h - 13, '#03121c');
          px.disc(x + 62, y - h * 0.25, 4, '#8af8ff');
          px.disc(x + 63, y - h * 0.25, 2, '#fff');
          for (let i = 0; i < 6; i++) px(round(x + 46 + i * 7), round(y + h * 0.3 - i), 3, 5, '#d8f8f0');
          for (let i = 0; i < 5; i++) px.disc(x - 40 + i * 16, y + h * 0.4, 2, '#2ab8c8');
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
          c.blob(mx + s * 8, my, 2, PITT);
          c.set(mx + s * 4, 3, LOWT);
          c.set(mx + s * 4, c.h - 4, LOWT);
          c.mark('mine', mx + s * 5, my);
        }
        c.mark('vent', mx, my);
        c.mark('clam', mx, 3);
        c.mark('clam', mx, c.h - 4);
      },
    },
  };
  function poly3(c, a, b, d, e, f, g, col) {
    c.fillStyle = col;
    const y0 = round(min(b, e, g));
    const y1 = round(max(b, e, g));
    for (let y = y0; y <= y1; y++) {
      const X = [];
      for (const [p, q, u, v] of [
        [a, b, d, e],
        [d, e, f, g],
        [f, g, a, b],
      ]) {
        if (q !== v && y >= min(q, v) && y <= max(q, v)) X.push(p + ((u - p) * (y - q)) / (v - q));
      }
      if (X.length > 1) c.fillRect(round(min(...X)), y, round(max(...X) - min(...X)) + 1, 1);
    }
  }

  // used by the other files of this group
  Object.assign(kit, { DEEP });
}

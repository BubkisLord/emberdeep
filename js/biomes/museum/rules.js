// museum — the rule of the biome, its usable objects and its events.
'use strict';
{
  const { max, floor, round, abs, sin, cos, hypot, atan2 } = Math;
  const kit = G.kits.rules;
  const { R, B, live, sfx, foes, folk, hit, blast, def, shade, ringD, disc, dial, P, bx, rowLane, LOWT, laneWarn } =
    kit;

  // ============================================================ SPECIMEN HALL — study a foe long enough and it is catalogued: pinned with a label, and it takes more harm
  const BRASS = ['#5a3e18', '#c49a44', '#f0d07a'];
  const GLASS = ['#36505a', '#9cc4c8', '#e4f6f2'];
  const FL = ['#3a4410', '#8c9a2e', '#c8d466'];
  P(
    'vat',
    16,
    22,
    2,
    (px, f) => {
      bx(px, 2, 4, 12, 15, GLASS);
      px(3, 8 + f, 10, 10 - f, FL[1]);
      px(3, 8 + f, 10, 1, FL[2]);
      px.ell(8, 13, 2.5, 3, '#c2b29a');
      px(9, 12, 1, 1, '#ffb02a');
      px(3, 5, 1, 13, GLASS[2]);
      bx(px, 1, 1, 14, 3, BRASS);
      bx(px, 1, 19, 14, 3, BRASS);
    },
    { oy: 18 },
  );
  P(
    'bell',
    14,
    28,
    2,
    (px, f) => {
      px(6, 6, 2, 18, BRASS[0]);
      px(6, 6, 1, 18, BRASS[1]);
      bx(px, 2, 23, 10, 4, ['#24140e', '#4a2a1a', '#7a4a2c']);
      px.ell(7, 6, 5, 4, BRASS[1]);
      px.ell(6.4, 5.4, 3.6, 3, BRASS[2]);
      px(5 + f, 10, 3, 2, BRASS[0]);
      px(2, 9, 10, 1, BRASS[0]);
    },
    { oy: 25 },
  );
  // a catalogued foe wears a little paper label on a pin
  const labelled = new Set();
  G.rpc.bm_label = id => labelled.add(id);
  G.on('floor', () => labelled.clear());

  def('vat', {
    nm: 'Formalin Vat',
    tip: 'Burst it: foes in the splash are slowed, and catalogued on the spot',
    r: 7,
    solid: true,
    block: true,
    light: 20,
    hp: 3,
    brk(o) {
      sfx('shatter', o);
      blast(o.room, {
        shape: 'circle',
        x: o.x,
        y: o.y,
        r: 62,
        delay: 0.05,
        active: 0.2,
        pal: 1,
        foe: 14,
        st: { slow: 3, mark: 6 },
        style: 'none',
        src: 'formalin',
        onFoe: e => G.cast('bm_label', e.id),
      });
      G.castFx('bm_puff', o.x, o.y, { c: FL, s: 110 });
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 8);
      G.draw(c, 'bm_vat', floor(o.t * 1.5 + o.id) % 2, x + (k < 0.15 ? sin(o.t * 70) : 0), y);
    },
  });
  def('bell', {
    nm: "Curator's Bell",
    tip: 'Ring it: every catalogued foe is pinned where it stands',
    r: 7,
    solid: true,
    block: true,
    verb: 'Ring',
    cd: 10,
    go(o) {
      sfx('bell', o);
      for (const e of foes(o.room, e => labelled.has(e.id))) {
        hit(e, 6, { st: { stun: 2.2 } });
        G.castFx('bm_puff', e.x, e.y - 8, { c: ['#d8283a', '#e8dcc0'], s: 40 });
      }
    },
    draw(c, o, x, y, k) {
      shade(c, x, y + 4, 7);
      G.draw(c, 'bm_bell', k < 0.6 ? floor(o.t * 16) % 2 : 0, x, y);
      if (k < 0.8) ringD(c, x, y - 20, 8 + k * 40, '#f0d07a', 1 - k / 0.8, 0);
      dial(c, o, x, y + 6, 7, '#f0d07a');
    },
  });

  /** is any player aiming at this foe? */
  const studied = (r, e) =>
    folk(r).some(p => {
      const d = G.dist(p.x, p.y, e.x, e.y);
      if (d > 220) return false;
      return abs(G.angDiff(p.aim || 0, G.ang(p.x, p.y, e.x, e.y))) < atan2(e.r + 6, d) + 0.08;
    });
  B.museum = {
    rule: 'Study your specimens',
    tip: 'Keep a foe in your sights and it is catalogued: pinned with a label, it takes more harm',
    col: '#f0d07a',
    warn: 'The upper gallery is giving way',
    snd: 'crack',
    items: [
      ['vat', 2, 3],
      ['bell', 1, 1, { gap: 4 }],
    ],
    host(o, dt) {
      if ((o.stT = (o.stT || 0) - dt) > 0) return;
      o.stT = 0.1;
      for (const e of foes(o.room)) {
        const D = e.data;
        if (labelled.has(e.id)) {
          G.addStatus(e, 'mark', 0.4);
          continue;
        }
        D.bmStudy = studied(o.room, e) ? (D.bmStudy || 0) + 0.1 : max(0, (D.bmStudy || 0) - 0.05);
        if (D.bmStudy >= 1.2) {
          G.cast('bm_label', e.id);
          G.castSfx('stamp', e.x, e.y);
        }
      }
    },
    *event(o, r) {
      // rows of display glass come down from the gallery, front to back, with a row left standing each pass
      const n = max(5, round(r.h / 2.5));
      for (let pass = 0; pass < 2 && live(r); pass++) {
        const gap = R.i(1, n - 2);
        for (let i = 0; i < n; i++) {
          const j = pass ? n - 1 - i : i;
          if (abs(j - gap) < 1) continue;
          blast(r, {
            shape: 'rect',
            ...rowLane(r, j, n),
            delay: 1.0,
            active: 0.16,
            dmg: 1,
            foe: 22,
            st: { stun: 0.4 },
            style: 'none',
            bm: 'shelf',
            src: 'a falling shelf',
            sfx: i % 2 ? null : 'shatter',
          });
          yield 0.28;
        }
        yield 0.9;
      }
    },
    under(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm === 'shelf') laneWarn(c, s, '#9cc4c8');
      }
    },
    over(c, o, r) {
      for (const s of G.strikes) {
        if (s.bm !== 'shelf') continue;
        const x0 = s.x - s.len / 2;
        if (s.t < s.delay) {
          // the shelf's shadow, and glass already raining off it
          const k = s.t / s.delay;
          c.globalAlpha = 0.25 * k;
          c.fillStyle = '#000';
          c.fillRect(round(x0), round(s.y - s.w / 2), round(s.len), round(s.w));
          c.globalAlpha = 1;
          if (G.frame % 4 === 0) {
            G.part({ x: x0 + Math.random() * s.len, y: s.y - 60, vy: 260, life: 0.25, col: GLASS[1], size: 1 });
          }
        } else if (s.t < s.delay + 0.25) {
          c.fillStyle = GLASS[2];
          for (let x = x0; x < x0 + s.len; x += 7) c.fillRect(round(x), round(s.y - 2 + ((x * 3) % 5)), 4, 1);
        }
      }
      // labels on everything catalogued
      for (const e of foes(r, e => labelled.has(e.id))) {
        const d = G.enemies[e.type];
        const x = round(e.x);
        const y = round(e.y - (d.barY || e.r + 14));
        c.fillStyle = '#9aa0ac';
        c.fillRect(x, y - 2, 1, 6);
        c.fillStyle = '#d8283a';
        c.fillRect(x - 1, y - 3, 3, 2);
        c.fillStyle = '#e8dcc0';
        c.fillRect(x + 1, y + 1, 7, 4);
        c.fillStyle = '#5a4a3a';
        c.fillRect(x + 2, y + 2, 4, 1);
      }
      // a foe being studied: a ring that closes as the label gets nearer
      for (const e of foes(r)) {
        const k = (e.data && e.data.bmStudy) || 0;
        if (k > 0.1 && !labelled.has(e.id) && G.isHost())
          ringD(c, e.x, e.y - 4, e.r + 10 - k * 4, '#f0d07a', k * 0.6, 0);
      }
    },
    layout: {
      w: 1.6,
      elite: 1,
      f(c) {
        const mx = c.w >> 1;
        const my = c.h >> 1;
        // two long display cases down the middle of the hall
        for (const s of [-1, 1]) {
          for (let i = -3; i <= 3; i++) {
            if (abs(i) > 0) c.set(mx + s * 5, my + i, LOWT);
          }
          c.mark('vat', mx + s * 8, my);
          c.mark('vat', mx + s * 2, 3);
        }
        c.mark('bell', mx, my);
      },
    },
  };
  void [disc, hypot, cos];
}

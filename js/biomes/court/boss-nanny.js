// The Sleeping Court — boss: court_nanny.
'use strict';
{
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor6;
  const { area, live, during, SET, put, nearest, lane, boss, rf, arrive, turn, stroll, dizzy, phase, ringLine, say } = kit;
  const { N } = G.kits.court;
  const COLS = [N.milk, N.sh, N.vl];
  // frames: 0-1 walking, 2 pushing the pram, 3-4 singing, 5 throwing the blanket, 6-7 the rattle (up, down), 8 dazed

  // a player who has been put to sleep: on their own machine they cannot move for a moment
  const asleep = p => p._hush && p._hush > G.time;
  const hush = (p, t) => {
    if (asleep(p) || p.iframes > 0) return;
    p._hush = G.time + t;
    G.sfx('bell', p.x, p.y);
    G.float && G.float(p.x, p.y - 20, 'Zz', N.milk, false, 'hush' + p.id);
  };
  const doze = () => {
    for (const p of G.players) if (p.local && asleep(p) && !p.dead && !p.downed) p.slowMul = 0.04;
  };
  G.on('floor', () => {
    for (const p of G.players) p._hush = 0;
  });

  // ============ set pieces
  /** the pram, at time t: it rolls in a straight line and comes back off the walls of the nursery */
  const fold = (v, a, b) => {
    const w = b - a;
    const m = (((v - a) % (2 * w)) + 2 * w) % (2 * w);
    return a + (m < w ? m : 2 * w - m);
  };
  const pramAt = (q, t = q.t) => {
    const k = max(0, t - q.wait);
    return { x: fold(q.x + q.vx * k, q.x0, q.x1), y: fold(q.y + q.vy * k, q.y0, q.y1) };
  };
  SET.nanPram = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const P = pramAt(q);
      return abs(p.x - P.x) < 15 && abs(p.y - 4 - P.y) < 10 ? 1 : 0;
    },
    draw(c, q) {
      const P = pramAt(q);
      if (q.t < q.wait) {
        // where it is going first: a dotted line off the end of the handle
        const k = q.t / q.wait;
        kit.dots(c, P.x, P.y, P.x + q.vx * 0.8, P.y + q.vy * 0.8, 7, 2, q.t * 30);
        c.globalAlpha = k;
      }
      G.pen(c).ell(P.x, P.y + 2, 14, 4, 'rgba(0,0,0,.4)');
      G.draw(c, 'court_pram', floor(q.t * 10) % 2, P.x, P.y, { flip: q.vx < 0 });
      c.globalAlpha = 1;
    },
  };
  /** her lullaby: bubbles that drift towards you. Touch one and you fall asleep where you stand; shoot them and they burst */
  const bubAt = (q, b) => {
    const k = min(1, q.t / q.life);
    const x = b.x + (b.tx - b.x) * k + sin(q.t * 2 + b.ph) * 10;
    const y = b.y + (b.ty - b.y) * k + cos(q.t * 1.7 + b.ph) * 6;
    return { x, y };
  };
  SET.nanBubbles = {
    init(q) {
      q.gone = {};
    },
    step(q) {
      doze();
      if (!q.gone) q.gone = {};
      // a player's shot bursts any bubble it passes through (every machine sees the same shots)
      for (const s of G.bullets) {
        if (s.team !== 'p' && s.team !== 'a') continue;
        q.bub.forEach((b, i) => {
          if (q.gone[i]) return;
          const B = bubAt(q, b);
          if (hypot(s.x - B.x, s.y - B.y) < 9) {
            q.gone[i] = 1;
            G.burst(B.x, B.y, 6, [N.milk, '#ffffff'], 50, 0.3);
          }
        });
      }
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed) continue;
        q.bub.forEach((b, i) => {
          if (q.gone[i]) return;
          const B = bubAt(q, b);
          if (hypot(p.x - B.x, p.y - 6 - B.y) < 10) {
            q.gone[i] = 1;
            G.burst(B.x, B.y, 6, [N.milk, '#ffffff'], 50, 0.3);
            hush(p, 1.3);
          }
        });
      }
    },
    draw(c, q) {
      const P = G.pen(c);
      q.bub.forEach((b, i) => {
        if (q.gone && q.gone[i]) return;
        const B = bubAt(q, b);
        const x = round(B.x);
        const y = round(B.y);
        const w = floor(q.t * 6 + i) % 2;
        P.ell(x, y + 14, 4, 1, 'rgba(0,0,0,.25)');
        P.disc(x, y, 6, N.st);
        P.disc(x, y, 5 + w * 0, N.milk);
        P.disc(x, y, 4, '#8aa8c8');
        P(x - 3, y - 3, 2, 2, '#ffffff');
        P(x + 1 + w, y + 2, 1, 1, N.milk);
      });
    },
    light: q => [q.cx, q.cy, 0],
  };
  /** a blanket, thrown: where it lands, whoever is under it is tucked in and held fast */
  SET.nanTuck = {
    step(q) {
      doze();
      if (q.t < q.wait || q.done) return;
      q.done = 1;
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed) continue;
        if (hypot(p.x - q.x, p.y - q.y) < q.r) hush(p, 1.0);
      }
    },
    hit: (q, p) => (q.t >= q.wait && q.t < q.wait + 0.1 && hypot(p.x - q.x, p.y - q.y) < q.r ? 1 : 0),
    draw(c, q) {
      const P = G.pen(c);
      if (q.t < q.wait) {
        const k = q.t / q.wait;
        ringLine(c, q.x, q.y, q.r, N.milk, 0.4 + 0.5 * k, 1);
        c.globalAlpha = 0.25 * k;
        P.ell(q.x, q.y, q.r, q.r * 0.7, '#000');
        c.globalAlpha = 1;
        // the blanket in the air, coming down on its shadow
        const h = (1 - k) * 60;
        G.draw(c, 'court_tuck', floor(q.t * 8) % 2, q.x, q.y - h);
        return;
      }
      c.globalAlpha = min(1, (q.life - q.t) / 0.4);
      G.draw(c, 'court_tuck', 2, q.x, q.y);
      c.globalAlpha = 1;
    },
  };
  /** the nursery rocks like a cradle: everyone slides one way, then back */
  SET.nanRock = {
    step(q) {
      doze();
      const s = sin(q.t * q.w);
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed || p._held) continue;
        p.kbx = (p.kbx || 0) + s * q.f * 0.15;
      }
    },
    draw(c, q) {
      // the rocking shows in the dust on the floor, all leaning one way
      const s = sin(q.t * q.w);
      c.globalAlpha = 0.5;
      for (let i = 0; i < 18; i++) {
        const x = q.x0 + ((i * 53 + q.t * s * 80) % (q.x1 - q.x0) + (q.x1 - q.x0)) % (q.x1 - q.x0);
        const y = q.y0 + ((i * 37) % (q.y1 - q.y0));
        c.fillStyle = i % 2 ? N.du : N.dl;
        c.fillRect(round(x), round(y), s > 0 ? 3 : -3, 1);
      }
      c.globalAlpha = 1;
    },
  };

  // ============ moves
  /** the pram: she sends it rolling, it rebounds off the walls, and she walks behind it singing */
  const nPram = function* (e) {
    const A = area(e);
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    const sp = 170 + e.data.ph * 30;
    G.setAnim(e, 2);
    say(e, 'Out for some air, my lambs.', 2);
    const wait = 0.7;
    const life = wait + 3.2 + e.data.ph * 0.6;
    const q = {
      x: round(e.x + cos(a) * 18),
      y: round(e.y + sin(a) * 18),
      vx: G.r2(cos(a) * sp),
      vy: G.r2(sin(a) * sp),
      x0: A.x0 + 22,
      x1: A.x1 - 22,
      y0: A.y0 + 20,
      y1: A.y1 - 16,
      wait,
      life,
      src: 'a runaway pram',
    };
    put('nanPram', q);
    G.castSfx('dash', e.x, e.y);
    // she follows it at a stroll, which is the only time she comes in close
    yield wait;
    yield* during(e, life - wait, (e, d, u) => {
      G.setAnim(e, 3 + (floor(u * 2) % 2));
      const P = pramAt({ ...q, t: wait + max(0, u - 0.8) });
      G.ai.go(e, G.ang(e.x, e.y, P.x, P.y), 60, d);
    });
  };
  /** the lullaby: a ring of bubbles comes off her, drifting towards whoever is nearest */
  const nBubbles = function* (e) {
    G.setAnim(e, 3);
    say(e, 'Hush now... hush...', 2);
    const L = live();
    const n = 7 + e.data.ph * 2;
    const bub = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const t = L.length ? L[i % L.length] : e;
      bub.push({
        x: round(e.x + cos(a) * 26),
        y: round(e.y - 20 + sin(a) * 18),
        tx: round(t.x + rf(-50, 50)),
        ty: round(t.y + rf(-40, 40)),
        ph: G.r2(rf(0, 6)),
      });
    }
    put('nanBubbles', { bub, life: 5.5, cx: round(e.x), cy: round(e.y) });
    G.castSfx('chime', e.x, e.y);
    yield* during(e, 1.6, (e, d, u) => G.setAnim(e, 3 + (floor(u * 3) % 2)));
  };
  /** the blanket, thrown over whoever is nearest, or over somebody she has already put to sleep */
  const nTuck = function* (e) {
    const L = live();
    const t = L.find(asleep) || nearest(e);
    for (let i = 0; i < 1 + e.data.ph; i++) {
      G.setAnim(e, 5);
      const tt = i ? nearest(e) : t;
      e.face = tt.x < e.x ? -1 : 1;
      put('nanTuck', { x: round(tt.x), y: round(tt.y), r: 22, wait: 0.75, life: 2, src: 'a thrown blanket' });
      G.castSfx('slash', e.x, e.y);
      yield 0.6;
      G.setAnim(e, 0);
      yield 0.35;
    }
  };
  /** the rattle: she shakes it over her head and the beads fly off it */
  const nRattle = function* (e) {
    const t = nearest(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    e.face = cos(a) < 0 ? -1 : 1;
    lane(e, a, 50, 30, 0.5);
    for (let i = 0; i < 6; i++) {
      G.setAnim(e, 6 + (i % 2));
      if (i % 2) G.castSfx('clink', e.x, e.y);
      yield 0.09;
    }
    G.strike({
      team: 'e',
      shape: 'cone',
      x: e.x,
      y: e.y - 10,
      ang: a,
      len: 50,
      arc: 1.8,
      delay: 0.02,
      active: 0.12,
      dmg: 1,
      style: 'none',
      src: 'a silver rattle',
      sfx: 'heavySlash',
    });
    G.pat('rand', { n: 10 + e.data.ph * 3, arc: 2.6, k: 'court_bead', x: e.x, y: e.y - 18, a, s: 70, s2: 130, src: 'a rattle bead' });
    yield 0.6;
  };
  /** the rocking: the floor sways the whole nursery from side to side while she sings and the pram goes round */
  const nRock = function* (e) {
    const A = area(e);
    G.setAnim(e, 3);
    say(e, 'Rock-a-bye...', 2);
    put('nanRock', { x0: A.x0, y0: A.y0, x1: A.x1, y1: A.y1, w: 1.6, f: 70, life: 5 });
    G.castSfx('wind', e.x, e.y);
    yield 0.6;
    yield* nBubbles(e);
    yield* during(e, 2.6, (e, d, u) => {
      G.setAnim(e, 3 + (floor(u * 2) % 2));
      G.ai.strafe(e, d, 90, 140, 50);
    });
  };

  boss('court_nanny', {
    floor: 6,
    name: 'Nurse Hush',
    title: 'Who Keeps the Nursery',
    hp: 2200,
    speed: 64,
    r: 13,
    color: N.milk,
    sh: 17,
    sayY: 72,
    light: 50,
    gaps: [0.85, 0.65, 0.5],
    *prowl(e, t) {
      G.setAnim(e, 0);
      yield* stroll(e, t, 60, 90, 150);
    },
    draw(c, e, o) {
      G.pen(c).ell(e.x, e.y + 2, 16, 4, 'rgba(0,0,0,.35)');
      const f = e.anim === 9 ? 8 : e.anim >= 2 && e.anim <= 7 ? e.anim : floor(e.t * 4) % 2;
      G.draw(c, 'court_nanny', f, e.x, e.y, o);
      // she is always humming: notes come off her
      if ((e.anim === 3 || e.anim === 4) && G.frame % 18 === 0) {
        G.part({ x: e.x + rf(-8, 8), y: e.y - 60, vx: rf(-8, 8), vy: -20, life: 1, col: G.R.pick([N.milk, N.gl]), size: 2 });
      }
      dizzy(c, e, 66);
    },
    intro: e => arrive(e, COLS),
    *shift(e, ph) {
      yield* turn(e, COLS);
      say(e, ph === 1 ? 'Somebody is out of bed.' : 'ALL OF YOU. BACK TO SLEEP.', 2.6);
    },
    phases: [
      [nPram, nTuck, nRattle],
      [nBubbles, nPram, nTuck, nRattle],
      [nRock, nBubbles, nPram, nTuck],
    ],
  });
  // the first time a player is put to sleep on this floor, they see why they cannot move
  void [phase];
}

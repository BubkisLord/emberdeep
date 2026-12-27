// The Unmade — boss: unmade_figure.
'use strict';
{
  const PI = Math.PI;
  const HID = 32;
  const INV = 16;
  const { sin, cos, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor6;
  const {
    area,
    live,
    during,
    phase,
    SET,
    put,
    unput,
    dots,
    ringLine,
    nearest,
    inA,
    lane,
    rush,
    stomp,
    stagger,
    dizzy,
    boss,
    rf,
    burst,
    roar,
    arrive,
    turn,
    stroll,
  } = kit;
  const { N } = G.kits.unmade;

  // ---------- BOSS: The Lay Figure. The jointed wooden model every drawing here was made from, grown as tall as a door.
  // It holds poses, and the poses get drawn. Later it comes apart at the joints, and at the end it is only half drawn itself.

  const COLS = [N.red, N.ink, N.pp];
  // anims: 0 walk, 1 arms raised (roar), 2 lunge, 3 arms raised, 4 slam / turning, 5 sighting along its arm, 6 gone (being redrawn),
  // 9 staggered. aux2 > .5: its arms are off
  const POSE = { raise: 'unmade_figure_raise', lunge: 'unmade_figure_lunge', measure: 'unmade_figure_measure' };

  /** a sketch of the figure in a pose, drawn in around the room by nobody */
  SET.figGhost = {
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      const out = max(0, min(1, (q.life - q.t) / 0.4));
      const j = q.t < q.wait ? ((G.frame >> 1) % 3) - 1 : 0;
      // construction lines first: the oval of the body and a line of action
      c.globalAlpha = 0.4 * out * (1 - k * 0.5);
      ringLine(c, q.x, q.y - 14, 10 + 14 * (1 - k), N.i3, 1, 1);
      c.fillStyle = N.i3;
      dots(c, q.x - 2, q.y - 44, q.x + 4 * q.f, q.y + 22, 5, 1);
      c.globalAlpha = (0.25 + 0.55 * k) * out;
      G.draw(c, q.spr, 0, q.x + j, q.y, { flip: q.f < 0 });
      c.globalAlpha = 0.5 * k * out;
      G.draw(c, q.spr, 0, q.x - j + 1, q.y - 1, { flip: q.f < 0 });
      c.globalAlpha = 1;
    },
  };
  /** a thrown arm, flung out along a curve through its target and back to the shoulder */
  const armAt = (q, u) => {
    const v = 1 - u;
    return [v * v * q.x + 2 * u * v * q.cx + u * u * q.x, v * v * q.y + 2 * u * v * q.cy + u * u * q.y];
  };
  SET.figArm = {
    hit: (q, p) => {
      if (q.t < q.wait) return 0;
      const [x, y] = armAt(q, min(1, (q.t - q.wait) / q.dur));
      return hypot(p.x - x, p.y - 3 - y) < q.r ? 1 : 0;
    },
    draw(c, q) {
      if (q.t < q.wait) {
        c.fillStyle = N.red;
        c.globalAlpha = 0.2 + 0.5 * (q.t / q.wait);
        for (let u = 0.04; u < 0.96; u += 0.035) {
          const [x, y] = armAt(q, u);
          G.dot(c, round(x) - 1, round(y) - 1, 2);
        }
        c.globalAlpha = 1;
        return;
      }
      const u = min(1, (q.t - q.wait) / q.dur);
      const [x, y] = armAt(q, u);
      G.pen(c).ell(x, y + 16, 8, 3, 'rgba(0,0,0,.3)');
      G.draw(c, 'unmade_figure_arm', floor(q.t * 18) % 8, x, y);
    },
  };

  const ghostAt = (A, x, y, spr, f, wait, life) =>
    put('figGhost', { ...(([a, b]) => ({ x: round(a), y: round(b) }))(inA(A, x, y, 40)), spr, f, wait, life });
  const armsOff = e => e.aux2 > 0.5;

  /** three long jointed strides, each ending in a sweep of the arm (or, with no arms, a kick) */
  const fLunge = function* (e) {
    const D = e.data;
    for (let i = 0; i < 3 + D.ph; i++) {
      const t = nearest(e);
      const a = G.ang(e.x, e.y, t.x, t.y);
      const L = min(160, G.dist(e.x, e.y, t.x, t.y));
      e.face = cos(a) > 0 ? 1 : -1;
      lane(e, a, L + 20, 30, i ? 0.45 : 0.6);
      yield i ? 0.45 : 0.6;
      G.setAnim(e, 2);
      yield* rush(e, a, max(10, L - 40), 330 + D.ph * 20);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y,
        ang: a,
        len: armsOff(e) ? 52 : 74,
        arc: armsOff(e) ? 0.9 : 1.3,
        delay: 0.45,
        active: 0.12,
        dmg: 1,
        style: 'slash',
        color: N.red,
        src: armsOff(e) ? 'a wooden heel' : 'a jointed arm',
        sfx: 'heavySlash',
      });
      yield 0.55;
      G.setAnim(e, 0);
    }
  };
  /** SIGNATURE. Life drawing: it holds a pose, and sketches of it in the same pose are drawn in around the room.
   *  Then every one of them does what the pose was for. Hurt it while it is holding still and it breaks the pose */
  const fPose = function* (e) {
    const D = e.data;
    const A = area(e);
    const kind = G.R.pick(armsOff(e) ? ['lunge'] : ['raise', 'lunge']);
    const spr = POSE[kind];
    const n = [3, 4, 5][D.ph];
    const wait = 0.95;
    const hold = wait + 0.75;
    const ps = live().length ? live() : [nearest(e)];
    G.setAnim(e, kind === 'raise' ? 3 : 2);
    G.castSfx('page', e.x, e.y);
    const spots = [];
    for (let i = 0; i < n; i++) {
      const p = ps[i % ps.length];
      const a = rf(0, TAU);
      const d = rf(70, 120);
      spots.push([p.x + cos(a) * d, p.y + sin(a) * d]);
    }
    const ids = spots.map(([x, y]) => {
      const f = x < A.cx ? 1 : -1;
      return ghostAt(A, x, y, spr, f, wait, hold + 0.4);
    });
    D.wound = 0;
    yield wait - 0.6;
    // the pose's deed, from it and from every sketch
    const from = [[e.x, e.y], ...spots.map(([x, y]) => inA(A, x, y, 40))];
    for (const [x, y] of from) {
      if (kind === 'raise') {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: round(x),
          y: round(y + 8),
          r: 40,
          delay: 0.6 + 0.6,
          active: 0.12,
          dmg: 1,
          style: 'blast',
          color: N.red,
          src: 'a drawn blow',
          sfx: 'stomp',
        });
      } else {
        const t = ps.reduce((b, p) => (G.dist(x, y, p.x, p.y) < G.dist(x, y, b.x, b.y) ? p : b));
        G.strike({
          team: 'e',
          shape: 'line',
          x: round(x),
          y: round(y - 10),
          ang: G.ang(x, y - 10, t.x, t.y),
          len: 170,
          w: 16,
          delay: 0.6 + 0.6,
          active: 0.12,
          dmg: 1,
          style: 'slash',
          color: N.red,
          src: 'a drawn thrust',
          sfx: 'heavySlash',
        });
      }
    }
    // it has to hold still for the sketches to be finished: knock it out of the pose and they are rubbed out
    let broke = false;
    yield* during(e, 1.2, () => {
      if (!broke && D.wound > e.maxHp * 0.04) broke = true;
    });
    if (broke) {
      for (const id of ids) unput(id);
      G.castSfx('wrong', e.x, e.y);
      stagger.unmade_figure(e, 2.6);
      yield 0;
      return;
    }
    G.setAnim(e, 0);
    yield 0.5;
  };
  /** SIGNATURE. Sighting: it holds out an arm and squints along it. Lines of perspective run out from its hand, twice, the second set between the first */
  const fMeasure = function* (e) {
    const D = e.data;
    const t = nearest(e);
    let a = G.ang(e.x, e.y - 20, t.x, t.y);
    e.face = cos(a) > 0 ? 1 : -1;
    G.setAnim(e, armsOff(e) ? 0 : 5);
    G.castSfx('laserCharge', e.x, e.y);
    const n = 5;
    const fan = 1.2;
    const hx = e.x + e.face * 24;
    const hy = e.y - 30;
    for (let k = 0; k < (D.ph ? 3 : 2); k++) {
      for (let i = 0; i < n; i++) {
        const b = a - fan / 2 + (fan * (i + (k % 2) * 0.5)) / (n - 1);
        G.strike({
          team: 'e',
          shape: 'line',
          x: round(hx),
          y: round(hy),
          ang: b,
          len: 420,
          w: 10,
          delay: 0.7,
          active: 0.1,
          dmg: 1,
          style: 'slash',
          color: N.i2,
          src: 'a line of perspective',
          sfx: i ? null : 'laser',
        });
      }
      yield 0.85;
      a = G.ang(hx, hy, nearest(e).x, nearest(e).y);
    }
    G.setAnim(e, 0);
    yield 0.4;
  };
  /** arms up, then both fists down: a heavy blow, and ink thrown off the floor in a ring */
  const fSlam = function* (e) {
    const D = e.data;
    if (armsOff(e)) return yield* fLunge(e);
    yield* during(e, 0.7, (e, d) => G.ai.chase(e, d, 120));
    G.setAnim(e, 3);
    const t = nearest(e);
    e.face = t.x > e.x ? 1 : -1;
    const [x, y] = [e.x + e.face * 22, e.y + 6];
    G.strike({
      team: 'e',
      shape: 'circle',
      x: round(x),
      y: round(y),
      r: 46,
      delay: 0.75,
      active: 0.14,
      dmg: 2,
      style: 'blast',
      color: N.red,
      src: 'two wooden fists',
    });
    yield 0.75;
    G.setAnim(e, 4);
    stomp(e, 8);
    const gapA = G.ang(x, y, t.x, t.y) + PI;
    G.pat('ring', {
      n: 14 + D.ph * 2,
      k: 'unmade_ink',
      x,
      y,
      a: rf(0, 1),
      s: 80,
      gap: [gapA, 0.45],
      sfx: 'eshoot2',
      src: 'flung ink',
    });
    yield 0.8;
    G.setAnim(e, 0);
  };
  /** SIGNATURE (second phase). It throws its own arms. They swing out round you and come back to the shoulder */
  const fArms = function* (e) {
    const A = area(e);
    e.aux2 = 1;
    G.setAnim(e, 0);
    const ps = live().length ? live() : [nearest(e)];
    for (let k = 0; k < 3; k++) {
      for (const s of [-1, 1]) {
        const p = ps[(k + (s > 0 ? 1 : 0)) % ps.length];
        const [tx, ty] = inA(A, p.x, p.y, 20);
        const bx = e.x + s * 7;
        const by = e.y - 28;
        const a = G.ang(bx, by, tx, ty);
        const cx = 2 * tx - bx + cos(a + PI / 2) * 70 * s;
        const cy = 2 * ty - by + sin(a + PI / 2) * 70 * s;
        const dur = 1.1 + hypot(tx - bx, ty - by) / 400;
        put('figArm', {
          x: round(bx),
          y: round(by),
          cx: round(cx),
          cy: round(cy),
          r: 12,
          wait: 0.6,
          dur,
          life: 0.6 + dur,
          src: 'a thrown arm',
        });
        G.castSfx('whip', bx, by);
        yield 0.35;
      }
      yield 1.2;
    }
    // stand still, armless, while they come back
    yield 0.9;
    e.aux2 = 0;
    G.castSfx('clink', e.x, e.y);
    yield 0.3;
  };
  /** SIGNATURE (third phase). It is only half drawn now: it rubs itself out and is sketched back in where you are standing */
  const fRedraw = function* (e) {
    const D = e.data;
    const A = area(e);
    for (let i = 0; i < 3; i++) {
      const t = G.R.pick(live().length ? live() : [nearest(e)]);
      const [x, y] = inA(A, t.x + (t.vx || 0) * 0.3, t.y + (t.vy || 0) * 0.3, 34);
      const id = ghostAt(A, x, y, 'unmade_figure_raise', t.x > x ? 1 : -1, 0.8, 1.2);
      G.castSfx('page', x, y);
      G.setAnim(e, 6);
      e.flags |= HID | INV;
      G.strike({
        team: 'e',
        shape: 'circle',
        x: round(x),
        y: round(y + 8),
        r: 38,
        delay: 0.8,
        active: 0.14,
        dmg: 1,
        style: 'blast',
        color: N.red,
        src: 'the Lay Figure, drawn on top of you',
        sfx: 'stomp',
      });
      yield 0.8;
      unput(id);
      e.x = x;
      e.y = y;
      e.flags &= ~(HID | INV);
      G.setAnim(e, 4);
      stomp(e, 6);
      if (D.ph >= 2) {
        G.pat('ring', { n: 10, k: 'unmade_ink', x, y, a: rf(0, 1), s: 70, sfx: 'eshoot2', src: 'flung ink' });
      }
      yield 0.55;
    }
    G.setAnim(e, 0);
    yield 0.4;
  };

  boss('unmade_figure', {
    floor: 6,
    name: 'The Lay Figure',
    title: 'Model for Every Drawing',
    hp: 2600,
    speed: 80,
    gaps: [0.6, 0.45, 0.35],
    r: 18,
    color: N.red,
    sh: 22,
    sayY: 66,
    light: 70,
    touch: e => ([0, 2].includes(e.anim) ? 1 : 0),
    hurt: (e, dmg) => (armsOff(e) ? dmg * 1.3 : dmg),
    reset(e) {
      e.aux2 = 0;
    },
    *prowl(e, t) {
      G.setAnim(e, 0);
      yield* stroll(e, t, 80 + e.data.ph * 10, 100, 170);
    },
    draw(c, e, o) {
      if (e.anim === 6) return;
      const ph = phase(e);
      G.pen(c).ell(e.x, e.y + 22, 16, 4, 'rgba(0,0,0,.35)');
      let spr = 'unmade_figure';
      let f = floor(e.t * 7) % 4;
      if (armsOff(e)) {
        spr = 'unmade_figure_broken';
        f = floor(e.t * 7) % 2;
      } else if (e.anim === 2) {
        spr = 'unmade_figure_lunge';
      } else if ([1, 3].includes(e.anim)) {
        spr = 'unmade_figure_raise';
        f = floor(e.t * 6) % 2;
      } else if (e.anim === 4) {
        spr = 'unmade_figure_slam';
      } else if (e.anim === 5) {
        spr = 'unmade_figure_measure';
      }
      if (e.anim !== 0 && !armsOff(e)) f = Math.min(f, 1);
      if (e.anim === 9) f = 0;
      if (ph >= 2) {
        // half rubbed out: it flickers between drawn and erased
        c.globalAlpha = 0.55 + 0.45 * ((G.frame >> 2) % 3 ? 1 : 0);
        G.draw(c, spr, f, e.x + ((G.frame >> 3) % 2), e.y, o);
        c.globalAlpha = 1;
        if (G.frame % 4 === 0) {
          G.part({ x: e.x + rf(-10, 10), y: e.y - rf(0, 50), vy: -18, life: 0.5, col: N.pp, size: 2 });
        }
      } else {
        G.draw(c, spr, f, e.x, e.y, o);
      }
      if (e.anim === 1) ringLine(c, e.x, e.y - 50, 12 + ((e.at * 30) % 12), N.red, 0.6);
      dizzy(c, e, 66);
    },
    intro: e => arrive(e, COLS),
    *shift(e, ph) {
      yield* turn(e, COLS);
      if (ph === 1) {
        // the pins at its shoulders give: from now on its arms come off
        G.castSfx('clink', e.x, e.y);
        burst(e, [N.pd, N.pp, N.ink], 24, 120);
        yield 0.4;
        return;
      }
      // someone starts rubbing it out
      G.castSfx('wrong', e.x, e.y);
      burst(e, [N.pp, N.pl, N.wh], 50, 170);
      roar(e, N.red, 220);
      yield 0.8;
    },
    phases: [
      [fLunge, fPose, fMeasure, fSlam],
      [fArms, fPose, fMeasure, fLunge, fSlam],
      [fRedraw, fArms, fPose, fMeasure],
    ],
  });
}

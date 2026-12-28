// The Sleeping Court — boss: court_king.
'use strict';
{
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor6;
  const { area, live, during, SET, put, nearest, lane, rush, boss, rf, arrive, turn, stroll, dizzy, phase, ringLine, say } =
    kit;
  const { N } = G.kits.court;
  const COLS = [N.gl, N.gd, N.vl];
  // frames: 0-1 sleepwalking (eyes shut), 2 arms closing, 3 rolled over, 4 drawing breath, 5 the snore, 6 throwing the crown,
  // 7 the blanket over his head, 8 lying dazed, 9-10 walking awake, 11 rolled over the other way
  const FR = { sleep: 0, hug: 2, roll: 3, inhale: 4, snore: 5, toss: 6, cover: 7, daze: 8, wake: 9 };

  /** whoever woke him last: he goes for them, arms out */
  const culprit = e => {
    const p = e.lastPid && G.player(e.lastPid);
    return p && !p.dead && !p.downed ? p : nearest(e);
  };

  // ============ set pieces
  /** his snore: first it draws everyone in towards him, then it blows them back off their feet */
  SET.kingSnore = {
    step(q) {
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed || p._held) continue;
        const d = hypot(p.x - q.x, p.y - q.y);
        if (d > q.R || d < 12) continue;
        const a = G.ang(p.x, p.y, q.x, q.y);
        if (q.t < q.wait) {
          // a steady pull: you can walk against it, and a dash breaks free
          const f = 34 * (1 - d / q.R) + 10;
          p.kbx = (p.kbx || 0) + cos(a) * f * 0.12;
          p.kby = (p.kby || 0) + sin(a) * f * 0.12;
        } else if (!q.blown) {
          p.kbx = (p.kbx || 0) - cos(a) * 420 * (1 - d / q.R);
          p.kby = (p.kby || 0) - sin(a) * 420 * (1 - d / q.R);
        }
      }
      if (q.t >= q.wait) q.blown = 1;
    },
    draw(c, q) {
      if (q.t < q.wait) {
        // dust being drawn in, in thin streaks
        for (let i = 0; i < 10; i++) {
          const a = i * 0.628 + q.t * 0.4;
          const r = q.R * (1 - ((q.t * 1.3 + i * 0.1) % 1));
          c.fillStyle = i % 2 ? N.dl : N.du;
          c.fillRect(round(q.x + cos(a) * r), round(q.y - 20 + sin(a) * r * 0.7), 3, 1);
        }
      } else {
        const k = (q.t - q.wait) / (q.life - q.wait);
        ringLine(c, q.x, q.y - 10, 20 + k * q.R, N.dl, 0.6 * (1 - k), 2);
      }
    },
  };
  /** his crown, thrown: it spins out along a line and comes back to his head */
  const crownAt = q => {
    const k = min(1, q.t / q.life);
    const u = sin(k * Math.PI);
    return { x: q.x + cos(q.a) * q.L * u, y: q.y + sin(q.a) * q.L * u - 30 };
  };
  SET.kingCrown = {
    hit: (q, p) => {
      const c = crownAt(q);
      return hypot(p.x - c.x, p.y - 4 - (c.y + 26)) < 13 ? 1 : 0;
    },
    draw(c, q) {
      const k = crownAt(q);
      G.pen(c).ell(k.x, k.y + 30, 6, 2, 'rgba(0,0,0,.35)');
      G.draw(c, 'court_crown', floor(q.t * 14) % 2, k.x, k.y + 26);
      if (G.frame % 2 === 0) G.part({ x: k.x, y: k.y + 20, life: 0.25, col: N.gl, size: 1 });
    },
    light: q => {
      const k = crownAt(q);
      return [k.x, k.y + 20, 22];
    },
  };
  /** the great blanket: it comes down over one half of the hall, and whoever is under it is smothered and slowed */
  SET.kingBlanket = {
    step(q) {
      if (q.t < q.wait) return;
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed) continue;
        if (p.x > q.x0 && p.x < q.x1 && p.y > q.y0 && p.y < q.y1) p.slowMul = min(p.slowMul == null ? 1 : p.slowMul, 0.55);
      }
    },
    hit: (q, p) =>
      q.t >= q.wait && q.t < q.wait + 0.15 && p.x > q.x0 && p.x < q.x1 && p.y > q.y0 && p.y < q.y1 ? 1 : 0,
    draw(c, q) {
      const P = G.pen(c);
      if (q.t < q.wait) {
        // its shadow, darkening as it comes down; the edge is bright so you can see where it ends
        const k = q.t / q.wait;
        c.globalAlpha = 0.15 + 0.3 * k;
        P(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0, '#000');
        c.globalAlpha = 0.5 + 0.5 * k;
        P(q.x0, q.y0, q.x1 - q.x0, 1, N.gl);
        P(q.x0, q.y1 - 1, q.x1 - q.x0, 1, N.gl);
        P(q.x0, q.y0, 1, q.y1 - q.y0, N.gl);
        P(q.x1 - 1, q.y0, 1, q.y1 - q.y0, N.gl);
        c.globalAlpha = 1;
        return;
      }
      const fade = min(1, (q.life - q.t) / 0.5);
      c.globalAlpha = 0.82 * fade;
      // a quilt: diamonds of velvet and gold thread
      for (let y = q.y0; y < q.y1; y += 16) {
        for (let x = q.x0; x < q.x1; x += 16) {
          const odd = ((x - q.x0) / 16 + (y - q.y0) / 16) % 2;
          P(x, y, min(16, q.x1 - x), min(16, q.y1 - y), odd ? N.vel : N.vl);
          P(x + 7, y + 7, 2, 2, N.gd);
        }
      }
      c.globalAlpha = fade;
      P(q.x0, q.y0, q.x1 - q.x0, 2, N.gl);
      c.globalAlpha = 1;
    },
  };

  // ============ moves
  /** sleepwalking: he shambles after whoever woke him, arms out, and closes them every so often */
  const kWalk = function* (e) {
    const D = e.data;
    const sp = D.ph === 2 ? 70 : D.ph === 1 ? 56 : 44;
    for (let i = 0; i < 2 + D.ph; i++) {
      G.setAnim(e, 0);
      const t = culprit(e);
      yield* during(e, 0.8, (e, d) => {
        const a = G.ang(e.x, e.y, t.x, t.y);
        G.ai.go(e, a, sp, d);
        e.face = cos(a) < 0 ? -1 : 1;
      });
      const a = G.ang(e.x, e.y, t.x, t.y);
      G.setAnim(e, 2);
      G.strike({
        team: 'e',
        shape: 'cone',
        x: e.x,
        y: e.y - 10,
        ang: a,
        len: 52,
        arc: 1.7,
        delay: 0.55,
        active: 0.12,
        dmg: 2,
        style: 'none',
        src: 'a royal embrace',
        sfx: 'stomp',
      });
      yield 0.75;
    }
  };
  /** toss and turn: he rolls over, clear across the hall, and lies there a moment after */
  const kRoll = function* (e) {
    const A = area(e);
    const t = culprit(e);
    // roll along a row through the target, from the side he is on
    const a = t.x > e.x ? 0 : Math.PI;
    const ty = G.clamp(t.y, A.y0 + 30, A.y1 - 30);
    yield* kit.glide(e, e.x, ty, 0.5);
    const L = a === 0 ? A.x1 - 30 - e.x : e.x - (A.x0 + 30);
    if (L < 40) return;
    G.setAnim(e, 3);
    lane(e, a, L, 40, 0.75);
    say(e, 'Mmmh... five more minutes...', 2);
    yield 0.75;
    G.castSfx('stomp', e.x, e.y);
    e.data.rolling = 1;
    yield* rush(e, a, L, 250 + e.data.ph * 30);
    e.data.rolling = 0;
    G.castFx('f4_burst', e.x, e.y, { n: 16, cols: [N.du, N.dl], sp: 90, size: 2 });
    G.setAnim(e, 8);
    yield 0.9;
  };
  /** the snore: a long breath in that drags everyone towards him, then out it all comes */
  const kSnore = function* (e) {
    G.setAnim(e, 4);
    const wait = 1.3;
    put('kingSnore', { x: round(e.x), y: round(e.y), R: 170, wait, life: wait + 0.5 });
    G.castSfx('wind', e.x, e.y);
    yield wait;
    G.setAnim(e, 5);
    const t = nearest(e);
    G.strike({
      team: 'e',
      shape: 'circle',
      x: e.x,
      y: e.y - 6,
      r: 46,
      delay: 0.02,
      active: 0.12,
      dmg: 1,
      style: 'none',
      src: 'a snore',
      sfx: 'bossRoar',
    });
    void t;
    yield 0.8;
  };
  /** he takes his crown off and flings it: it comes back. Without it on his head he is only a man, and takes more */
  const kCrown = function* (e) {
    const t = culprit(e);
    const a = G.ang(e.x, e.y, t.x, t.y);
    e.face = cos(a) < 0 ? -1 : 1;
    G.setAnim(e, 6);
    lane(e, a, 210, 18, 0.6);
    yield 0.6;
    e.aux2 = 1;
    const life = 1.6;
    put('kingCrown', { x: round(e.x), y: round(e.y), a: G.r2(a), L: 210, life });
    G.castSfx('slash', e.x, e.y);
    // while it flies he walks, bare-headed, in the other direction: he wants it back where he stands
    yield* during(e, life, (e, d) => G.ai.go(e, a + Math.PI / 2, 30, d));
    e.aux2 = 0;
    G.castSfx('clink', e.x, e.y);
    G.setAnim(e, 0);
  };
  /** the blanket: he pulls it over the half of the hall where most of you stand */
  const kBlanket = function* (e) {
    const A = area(e);
    const L = live();
    const left = L.filter(p => p.x < A.cx).length;
    const top = L.filter(p => p.y < A.cy).length;
    const n = L.length || 1;
    const byX = abs(left - n / 2) >= abs(top - n / 2);
    let r;
    if (byX) r = left >= n / 2 ? [A.x0, A.y0, A.cx, A.y1] : [A.cx, A.y0, A.x1, A.y1];
    else r = top >= n / 2 ? [A.x0, A.y0, A.x1, A.cy] : [A.x0, A.cy, A.x1, A.y1];
    G.setAnim(e, 7);
    say(e, 'Too cold. Far too cold.', 2);
    const wait = 1.1;
    put('kingBlanket', { x0: r[0], y0: r[1], x1: r[2], y1: r[3], wait, life: wait + 2.6, src: 'the royal blanket' });
    yield wait;
    G.castSfx('wind', e.x, e.y);
    G.shake && G.castFx('f4_shake', e.x, e.y, { n: 5 });
    yield 0.9;
  };

  boss('court_king', {
    floor: 6,
    name: 'King Dormant',
    title: 'The Sleeping King',
    hp: 2400,
    speed: 50,
    r: 16,
    color: N.gd,
    sh: 20,
    sayY: 84,
    light: 60,
    gaps: [0.9, 0.7, 0.5],
    touch: e => (e.data && e.data.rolling ? 1 : e.anim === 3 ? 1 : 0),
    hurt(e, d) {
      // without his crown he is only a man
      return e.aux2 ? d * 1.5 : d;
    },
    reset(e) {
      e.aux2 = 0;
      e.data.rolling = 0;
    },
    *prowl(e, t) {
      G.setAnim(e, 0);
      yield* stroll(e, t, 40, 70, 130);
    },
    draw(c, e, o) {
      const ph = phase(e);
      G.pen(c).ell(e.x, e.y + 2, 22, 5, 'rgba(0,0,0,.35)');
      const walk = ph === 0 ? FR.sleep : FR.wake;
      const f =
        e.anim === 2
          ? FR.hug
          : e.anim === 3 || e.anim === 8
            ? e.anim === 3
              ? FR.roll
              : FR.daze
            : e.anim === 4
              ? FR.inhale
              : e.anim === 5
                ? FR.snore
                : e.anim === 6
                  ? FR.toss
                  : e.anim === 7
                    ? FR.cover
                    : e.anim === 9
                      ? FR.daze
                      : walk + (floor(e.t * 3) % 2);
      // rolling: he turns over and over, front, back, front
      const rolling = e.anim === 3 && e.data && e.data.rolling;
      G.draw(c, 'court_king', rolling && floor(e.t * 8) % 2 ? 11 : f, e.x, e.y, o);
      if (!e.aux2 && e.anim !== 3 && e.anim !== 8 && e.anim !== 9 && e.anim !== 7) {
        G.draw(c, 'court_crown', 0, e.x + (e.face || 1) * 2, e.y - 70 + (f === FR.inhale ? -2 : 0), { flip: (e.face || 1) < 0 });
      }
      // a sleeper's breath
      if (ph === 0 && G.frame % 40 === 0) G.part({ x: e.x + (e.face || 1) * 10, y: e.y - 70, vy: -14, vx: 8, life: 1.4, col: N.dl, size: 2 });
      dizzy(c, e, 80);
    },
    intro: e => arrive(e, COLS),
    *shift(e, ph) {
      yield* turn(e, COLS);
      say(e, ph === 1 ? 'Who... who is in my hall?' : 'NOBODY WAKES THE KING.', 2.6);
    },
    phases: [
      [kWalk, kRoll, kSnore],
      [kCrown, kWalk, kSnore, kRoll],
      [kBlanket, kCrown, kRoll, kWalk],
    ],
  });
  void [rf, max];
}

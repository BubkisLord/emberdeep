// The Specimen Hall — boss: museum_lace.
'use strict';
{
  const PI = Math.PI;
  const TAU = PI * 2;
  const DT = 1 / 60;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor5;
  const {
    area,
    live,
    during,
    glide,
    phase,
    SET,
    put,
    unput,
    dots,
    ringLine,
    nearest,
    inA,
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
  const { N } = G.kits.museum;

  // ---------- BOSS: Lacewing, the Last Exhibit. A moth the size of a carriage, pinned through the middle in the great hall.
  // First she can only beat her wings round the pin. Then she tears free and comes to whoever shoots her, like a moth to a lamp.
  // In the end she pulls the pin out and throws it: wherever it lands is how far she can go.

  const COLS = ['#d43a3a', '#e6dede', '#ffb02a'];
  // anims: 0 flying, 1 wings spread, 3 circling a lamp, 4 eyes open and looking, 5 the blink, 6 in her cocoon, 7 a wingbeat, 9 staggered
  const GAZE = 175;

  // ---------- the set pieces

  /** the pin she was mounted on. While she is on it, it is drawn through her; once she has thrown it, a silk line ties her to it */
  SET.lacePin = {
    draw(c, q) {
      if (q.through) return;
      G.pen(c).ell(q.x, q.y + 2, 6, 2, 'rgba(0,0,0,.45)');
      G.draw(c, 'museum_bigpin', 0, q.x, q.y);
      const b = G.enemy(q.bid);
      if (q.tied && b && !b.dead) {
        c.globalAlpha = 0.8;
        c.fillStyle = '#e6dede';
        dots(c, q.x, q.y - 62, b.x, b.y - 18, 2, 1, G.time * 6);
        c.globalAlpha = 1;
      }
    },
    over(c, q) {
      if (q.through) G.draw(c, 'museum_bigpin', 0, q.x, q.y + 8);
    },
  };
  /** pins that come up round the edge of the hall before she beats her wings: the gust throws you onto them */
  const nearEdge = (q, p) => p.x < q.x0 + q.m || p.x > q.x1 - q.m || p.y < q.y0 + q.m || p.y > q.y1 - q.m;
  SET.laceEdge = {
    hit: (q, p) => (q.t >= q.wait && q.t < q.life - 0.3 && nearEdge(q, p) ? 1 : 0),
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      const h = round(2 + 8 * k);
      const fade = min(1, (q.life - q.t) / 0.4);
      c.globalAlpha = fade;
      if (q.t < q.wait) {
        c.globalAlpha = 0.2 + 0.25 * k;
        c.fillStyle = '#ff2a4a';
        c.fillRect(q.x0, q.y0, q.x1 - q.x0, q.m);
        c.fillRect(q.x0, q.y1 - q.m, q.x1 - q.x0, q.m);
        c.fillRect(q.x0, q.y0 + q.m, q.m, q.y1 - q.y0 - q.m * 2);
        c.fillRect(q.x1 - q.m, q.y0 + q.m, q.m, q.y1 - q.y0 - q.m * 2);
        c.globalAlpha = fade;
      }
      const pin = (x, y) => {
        c.fillStyle = '#9aa0ac';
        c.fillRect(x, y - h, 1, h);
        c.fillStyle = N.pin;
        c.fillRect(x - 1, y - h - 2, 3, 2);
      };
      for (let x = q.x0 + 6; x < q.x1 - 4; x += 9) {
        pin(x, q.y0 + 8 + ((x >> 3) % 2) * 3);
        pin(x, q.y1 - 2 - ((x >> 3) % 2) * 3);
      }
      for (let y = q.y0 + 14; y < q.y1 - 4; y += 9) {
        pin(q.x0 + 4 + ((y >> 3) % 2) * 3, y);
        pin(q.x1 - 5 - ((y >> 3) % 2) * 3, y);
      }
      c.globalAlpha = 1;
    },
  };
  /** one wingbeat: everybody near is thrown back from her, once, on every machine */
  SET.laceGust = {
    step(q) {
      if (q.done) return;
      q.done = 1;
      for (const p of G.players) {
        if (!p.local || p.dead || p.downed || p._held) continue;
        const d = hypot(p.x - q.x, p.y - q.y);
        if (d > q.R || d < 1) continue;
        const a = G.ang(q.x, q.y, p.x, p.y);
        const f = q.s * (1 - (d / q.R) * 0.4);
        p.kbx = (p.kbx || 0) + cos(a) * f;
        p.kby = (p.kby || 0) + sin(a) * f;
      }
    },
    draw(c, q) {
      const k = q.t / q.life;
      ringLine(c, q.x, q.y, 20 + k * q.R, '#e6dede', 0.5 * (1 - k), 1);
    },
  };
  /** scales shaken off her wings: they drift down, the floor is slippery under them, and then they catch the light all at once */
  SET.laceScales = {
    step(q) {
      if (q.t < q.wait || q.t > q.flash) return;
      for (const p of G.players) {
        if (p.local && !p.dead && hypot(p.x - q.x, p.y - q.y) < q.r) p.slip = max(p.slip || 0, 0.93);
      }
    },
    hit: (q, p) => (q.t >= q.flash && q.t < q.flash + 0.16 && hypot(p.x - q.x, p.y - q.y) < q.r ? 1 : 0),
    draw(c, q) {
      const k = min(1, q.t / q.wait);
      const hot = q.t > q.flash - 0.55;
      c.globalAlpha = q.t < q.wait ? 0.3 * k : hot ? 0.35 + 0.3 * sin(q.t * 40) : 0.32;
      G.pen(c).ell(q.x, q.y, q.r * k, q.r * 0.55 * k, hot ? '#fff2c8' : '#8a7e90');
      c.globalAlpha = 1;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.39;
        const r = q.r * (0.2 + ((i * 0.31) % 0.8));
        const fall = q.t < q.wait ? (1 - k) * 30 : 0;
        const x = q.x + cos(a) * r;
        const y = q.y + sin(a) * r * 0.55 - fall;
        c.fillStyle = q.t >= q.flash ? '#fff' : hot && (G.frame + i) % 4 < 2 ? '#fff2c8' : '#beb4bc';
        c.fillRect(round(x), round(y), 2, 1);
      }
      if (q.t >= q.flash && q.t < q.flash + 0.2) G.glow(c, q.x, q.y, q.r * 1.3, '#fff2c8', 0.6);
    },
    light: q => [q.x, q.y, q.t >= q.flash && q.t < q.flash + 0.3 ? 50 : 0],
  };
  /** where she will circle: a ring round the lamp she has picked, closing in */
  SET.laceRing = {
    draw(c, q) {
      const k = min(1, q.t / q.dur);
      const r = q.r0 + (q.r1 - q.r0) * k;
      c.globalAlpha = 0.5;
      c.fillStyle = '#e6dede';
      const n = max(16, round(r / 4));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + q.t * 0.6;
        c.fillRect(round(q.x + cos(a) * r), round(q.y + sin(a) * r * 0.8), 2, 1);
      }
      c.globalAlpha = 1;
      G.glow(c, q.x, q.y, 18, '#ffe9a8', 0.35 + 0.1 * sin(q.t * 9));
    },
    light: q => [q.x, q.y, 36],
  };

  // ---------- the moves

  const setPin = (e, x, y, through, tied) => {
    const D = e.data;
    if (D.pinId) unput(D.pinId);
    D.px = round(x);
    D.py = round(y);
    D.pinId = put('lacePin', { x: D.px, y: D.py, through: through ? 1 : 0, tied: tied ? 1 : 0, bid: e.id, life: 9999 });
  };
  /** SIGNATURE. The eyespots on her hindwings open and look for you. Whoever is in their sight when they blink is struck */
  const lEyes = function* (e) {
    const D = e.data;
    const n = 2 + min(1, D.ph);
    for (let i = 0; i < n; i++) {
      const ps = live().length ? live() : [nearest(e)];
      const t = ps[i % ps.length];
      e.aux = G.r2(G.ang(e.x, e.y, t.x, t.y) + G.R.range(-0.8, 0.8));
      G.setAnim(e, 4);
      G.castSfx('whisper', e.x, e.y);
      // the stare follows you, slower than you can walk round it
      yield* during(e, 1.05, (e, d) => {
        e.aux = G.r2(G.turn(e.aux, G.ang(e.x, e.y, t.x, t.y), 1.15 * d));
      });
      const arcs = D.ph >= 2 ? [e.aux, e.aux + PI] : [e.aux];
      for (const a of arcs) {
        G.strike({
          team: 'e',
          shape: 'cone',
          x: e.x,
          y: e.y - 10,
          ang: a,
          len: GAZE,
          arc: 0.75,
          delay: 0.55,
          active: 0.12,
          dmg: 1,
          style: 'beam',
          color: '#d43a3a',
          src: "an eyespot's stare",
          sfx: 'laser',
        });
      }
      G.setAnim(e, 1);
      yield 0.55;
      G.setAnim(e, 5);
      yield 0.35;
    }
    G.setAnim(e, 0);
  };
  /** SIGNATURE. Wingbeats: pins come up round the walls, then every beat throws you back toward them */
  const lGale = function* (e) {
    const D = e.data;
    const A = area(e);
    const beats = 3 + min(2, D.ph);
    const wait = 0.9;
    put('laceEdge', {
      x0: A.x0,
      y0: A.y0,
      x1: A.x1,
      y1: A.y1,
      m: 18,
      wait,
      life: wait + beats * 0.6 + 0.6,
      src: 'a display pin',
    });
    G.setAnim(e, 1);
    G.castSfx('laserCharge', e.x, e.y);
    yield wait;
    for (let i = 0; i < beats; i++) {
      G.setAnim(e, 1);
      yield 0.3;
      G.setAnim(e, 7);
      G.castSfx('wind', e.x, e.y);
      put('laceGust', { x: round(e.x), y: round(e.y), R: 260, s: 330, life: 0.3 });
      yield 0.3;
    }
    G.setAnim(e, 0);
    yield 0.4;
  };
  /** SIGNATURE. She shakes the scales off her wings. They make the floor slippery under them, then catch the light all at once */
  const lDust = function* (e) {
    const D = e.data;
    const A = area(e);
    G.setAnim(e, 7);
    G.castSfx('wind', e.x, e.y);
    const ps = live().length ? live() : [nearest(e)];
    const n = 4 + D.ph;
    for (let i = 0; i < n; i++) {
      const p = ps[i % ps.length];
      const a = rf(0, TAU);
      const d = i < ps.length ? 0 : G.R.range(30, 70);
      const [x, y] = inA(A, p.x + cos(a) * d, p.y + sin(a) * d, 24);
      put('laceScales', {
        x: round(x),
        y: round(y),
        r: 26,
        wait: 0.6,
        flash: 2.9,
        life: 3.3,
        src: 'scales catching the light',
      });
      yield 0.12;
    }
    G.setAnim(e, 0);
    // a beat later she follows up from where she is: scales, then wind or eyes
    yield 0.5;
    if (D.ph >= 1) {
      G.setAnim(e, 1);
      yield 0.3;
      G.setAnim(e, 7);
      G.castSfx('wind', e.x, e.y);
      put('laceGust', { x: round(e.x), y: round(e.y), R: 230, s: 260, life: 0.3 });
      yield 0.4;
    }
    G.setAnim(e, 0);
    yield 0.8;
  };
  /** SIGNATURE (torn free). A moth to a lamp: whoever hurt her last is the lamp. She circles them, closer and closer */
  const lOrbit = function* (e) {
    const D = e.data;
    const tied = D.ph >= 2;
    const lamp = (tied ? null : G.player(e.lastPid)) || nearest(e);
    const cx = round(tied ? D.px : lamp.x);
    const cy = round(tied ? D.py : lamp.y);
    const r0 = tied ? 110 : 120;
    const r1 = 26;
    const dur = 3.4 - D.ph * 0.2;
    put('laceRing', { x: cx, y: cy, r0, r1, dur: dur + 0.6, life: dur + 0.6 });
    G.setAnim(e, 1);
    G.castSfx('whisper', cx, cy);
    let th = G.ang(cx, cy, e.x, e.y);
    yield* glide(e, cx + cos(th) * r0, cy + sin(th) * r0 * 0.8, 0.6);
    G.setAnim(e, 3);
    const dir = G.R.pick([1, -1]);
    for (let u = 0; u < dur;) {
      const d = (yield 0) || DT;
      u += d;
      const r = r0 + (r1 - r0) * min(1, u / dur);
      th += (dir * (110 + D.ph * 20) * d) / max(40, r);
      e.x = cx + cos(th) * r;
      e.y = cy + sin(th) * r * 0.8;
      e.face = cos(th + (dir * PI) / 2) > 0 ? 1 : -1;
    }
    // at the middle she burns herself on the lamp and flutters back, dazed for a moment
    G.setAnim(e, 9);
    burst(e, COLS, 20, 90);
    yield 0.9;
    G.setAnim(e, 0);
  };
  /** SIGNATURE (the third phase). She pulls the pin and throws it at you. Wherever it lands, she is tied to it */
  const lThrow = function* (e) {
    const D = e.data;
    const A = area(e);
    const t = G.R.pick(live().length ? live() : [nearest(e)]);
    const [x, y] = inA(A, t.x, t.y, 60);
    G.setAnim(e, 1);
    G.castSfx('laserCharge', e.x, e.y);
    G.strike({
      team: 'e',
      shape: 'circle',
      x: round(x),
      y: round(y),
      r: 26,
      delay: 0.8,
      active: 0.14,
      dmg: 1,
      style: 'blast',
      color: '#d43a3a',
      src: 'a thrown pin',
      sfx: 'stamp',
    });
    if (D.pinId) unput(D.pinId);
    D.pinId = 0;
    D.leash = 0;
    yield 0.8;
    setPin(e, x, y, 0, 1);
    G.castFx('f4_shake', x, y, { n: 6 });
    D.leash = 105;
    G.setAnim(e, 0);
    yield 0.5;
  };
  /** SIGNATURE (once, near the end). She wraps herself in silk on her pin. Break it open before she hatches, or she comes out mended */
  const lCocoon = function* (e) {
    const D = e.data;
    if (D.cocooned || e.hp > e.maxHp * 0.21) {
      yield* lDust(e);
      return;
    }
    D.cocooned = 1;
    yield* glide(e, D.px, D.py + 6, 0.7);
    G.setAnim(e, 6);
    G.castSfx('summon', e.x, e.y);
    D.shell = e.maxHp * 0.075;
    for (let u = 0; u < 6.5 && D.shell > 0;) u += (yield 0) || DT;
    if (D.shell <= 0) {
      G.castSfx('shatter', e.x, e.y);
      burst(e, ['#d8d0c8', '#8a7e88'], 30, 140);
      stagger.museum_lace(e, 3.2);
      yield 0;
      return;
    }
    D.shell = 0;
    // she hatches mended, and furious
    e.hp = min(e.maxHp * 0.3, e.hp + e.maxHp * 0.06);
    roar(e, '#d43a3a', 220);
    burst(e, COLS, 40, 170);
    G.setAnim(e, 0);
    yield 0.4;
    yield* lGale(e);
  };

  boss('museum_lace', {
    floor: 5,
    name: 'Lacewing',
    title: 'The Last Exhibit',
    hp: 1950,
    speed: 76,
    r: 20,
    color: '#d43a3a',
    sh: 26,
    sayY: 58,
    light: 80,
    gaps: [0.75, 0.6, 0.5],
    touch: e => (e.anim === 3 ? 1 : 0),
    hurt: (e, dmg) => {
      const D = e.data;
      if (D.shell > 0) {
        D.shell -= dmg;
        return 0;
      }
      return dmg;
    },
    reset(e) {
      e.data.shell = 0;
    },
    tick(e) {
      // pinned, or tied to the pin by silk: she can only get so far from it
      const D = e.data;
      const L = D.ph === 0 ? 10 : D.ph >= 2 ? D.leash || 0 : 0;
      if (L && D.pinId) {
        const d = G.dist(e.x, e.y, D.px, D.py);
        if (d > L) {
          const a = G.ang(D.px, D.py, e.x, e.y);
          e.x = D.px + cos(a) * L;
          e.y = D.py + sin(a) * L;
        }
      }
    },
    *prowl(e, t) {
      G.setAnim(e, 0);
      if (e.data.ph === 0) {
        // on her pin, all she can do is beat round it
        const D = e.data;
        const a0 = G.ang(D.px, D.py, e.x, e.y);
        yield* during(e, t, (e, d) => {
          const a = a0 + e.at * 1.3;
          G.ai.go(e, G.ang(e.x, e.y, D.px + cos(a) * 8, D.py + sin(a) * 6), 40, d);
        });
        return;
      }
      yield* stroll(e, t, 90, 90, 170);
    },
    draw(c, e, o) {
      const ph = phase(e);
      const fly = e.anim !== 6 && e.anim !== 9;
      const lift = fly ? 14 + sin(e.t * 3) * 2 : 4;
      G.pen(c).ell(e.x, e.y + 4, 30, 6, 'rgba(0,0,0,.3)');
      G.glow(c, e.x, e.y - lift, 60, '#d43a3a', ph >= 2 ? 0.14 : 0.07);
      // her stare: a pale cone from the eyespots while they look for you
      if (e.anim === 4) {
        c.globalAlpha = 0.12 + 0.06 * sin(e.t * 14);
        c.fillStyle = '#ffd0c8';
        c.beginPath();
        c.moveTo(e.x, e.y - 10);
        c.arc(e.x, e.y - 10, GAZE, e.aux - 0.375, e.aux + 0.375);
        c.closePath();
        c.fill();
        c.globalAlpha = 1;
      }
      if (e.anim === 6) {
        G.draw(
          c,
          'museum_cocoon',
          e.at > 4.5 ? floor(e.t * 10) % 2 : 0,
          e.x + (e.at > 4.5 ? sin(e.t * 50) : 0),
          e.y,
          o,
        );
      } else if ([1, 4].includes(e.anim)) {
        G.draw(c, 'museum_lace', 4, e.x, e.y - lift, o);
      } else if (e.anim === 5) {
        G.draw(c, 'museum_lace', 5, e.x, e.y - lift, o);
      } else if (e.anim === 9) {
        G.draw(c, 'museum_lace', 2, e.x, e.y - lift, o);
      } else {
        G.draw(c, 'museum_lace', floor(e.t * ([3, 7].includes(e.anim) ? 18 : 9)) % 4, e.x, e.y - lift, o);
      }
      if (fly && G.frame % 4 === 0)
        G.part({ x: e.x + rf(-40, 40), y: e.y - lift + rf(-4, 14), vy: 18, life: 0.9, col: '#beb4bc', size: 1 });
      dizzy(c, e, 60);
    },
    *intro(e) {
      const A = area(e);
      setPin(e, A.cx, A.cy - 10, 1, 0);
      e.x = A.cx;
      e.y = A.cy - 4;
      yield* arrive(e, COLS);
    },
    *shift(e, ph) {
      const D = e.data;
      yield* turn(e, COLS);
      if (ph === 1) {
        // she tears herself off the pin. It stays in the floor where it was
        G.castSfx('crack', e.x, e.y);
        setPin(e, D.px, D.py + 10, 0, 0);
        burst(e, ['#e6dede', '#8a7e90'], 30, 120);
        yield* glide(e, e.x, e.y - 40, 0.5);
        return;
      }
      yield* lThrow(e);
    },
    phases: [
      [lEyes, lGale, lDust],
      [lOrbit, lEyes, lGale, lDust],
      [lThrow, lOrbit, lEyes, lGale, lCocoon],
    ],
  });
  void [ringLine, abs];
}

// Sandglass Tomb — boss: sands_sphinx.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const {
    rnd,
    art,
    box,
    smooth,
    P,
    near,
    glide,
    during,
    arena,
    restore,
    wind,
    phase,
    bossEnd,
    pickAtk,
    boostHurt,
    staggered,
    dazed,
    wipe,
    HK,
    GOT,
    haz,
    hzSet,
    hzGet,
    HOLD,
    hold,
    steer,
    leanOf,
    speedOf,
  } = kit;

  // ---------- BOSS: Anaxet, the Sphinx of Spent Hours

  const SA = ['#6e4426', '#a06a38', '#cf9c54', '#ecc985', '#fff0c4'];
  const GO = ['#8a5210', '#d08a1a', '#ffc53a', '#ffef9a'];
  const TQ = ['#0e4a5c', '#148a8e', '#2fd0bc', '#a8ffe4'];
  const S = G.draw;

  art(
    'sands_frozen',
    11,
    11,
    1,
    px => {
      px.disc(5.5, 5.5, 5, '#0e7a80');
      px.disc(5.5, 5.5, 3.6, '#6ff0d8');
      px.disc(5, 5, 1.6, '#fff');
    },
    { rim: false },
  );
  /** everything hostile in the air stops for d seconds; turn is added to its heading when it resumes (PI = rewind) */
  G.rpc.f3_halt = (d, turn) => {
    for (const b of G.bullets) {
      if (b.team === 'e' && b.life > 0 && !(b.delay > 0)) {
        b.delay = d;
        b.halt = 1;
        b.hide = 0;
        b.a += turn;
        b.w = turn ? -b.w : b.w;
        b.life = Math.max(b.life, 3);
        if (b.s < 50) b.s = 50;
      }
    }
    G.sfx('reset', G.cam.x, G.cam.y);
    G.f3.haltT = d;
  };
  G.on('floor', () => {
    G.f3.haltT = 0;
  });
  const Q = { src: 'Anaxet' };

  art(
    'sands_plinth',
    92,
    34,
    1,
    (px, f, x) => {
      px(4, 0, 84, 9, SA[3]);
      px(4, 0, 84, 2, SA[4]);
      px(4, 8, 84, 2, SA[1]);
      px(8, 10, 76, 18, SA[2]);
      px(8, 10, 76, 2, TQ[1]);
      for (let i = 0; i < 7; i++) {
        px(14 + i * 10, 14, 5, 9, i % 2 ? SA[1] : TQ[1]);
        px(15 + i * 10, 15, 3, 1, SA[4]);
      }
      px(0, 27, 92, 7, SA[1]);
      px(0, 27, 92, 2, SA[3]);
    },
    { oy: 10 },
  );
  G.objTypes.sands_plinth = {
    r: 1,
    flat: true,
    draw(c, o) {
      S(c, 'sands_plinth', 0, o.dx, o.dy);
    },
  };
  function cat(c, e, A, t, F) {
    const v = speedOf(e);
    const walk = (A === 0 || (A === 1 && t < 0.05)) && v > 14;
    const q = e.t * (v > 120 ? 13 : 7.5);
    const g = walk ? Math.min(1, v / 70) : 0;
    let y = 0;
    let rot = 0;
    let hy = -31;
    let hx = 27;
    let hr = sin(e.t * 1.4) * 0.03;
    let hd = 0;
    let L = [sin(q) * 0.5 * g, sin(q + PI) * 0.5 * g, sin(q + PI) * 0.5 * g, sin(q) * 0.5 * g];
    let wr = 0.1 + sin(e.t * 1.7) * 0.06;
    let tail = sin(e.t * 1.6) * 0.15;
    let sy = 1;
    let paw = 0;
    if (walk) {
      y = -Math.abs(sin(q)) * 2;
      hy -= sin(q * 2) * 1;
    }
    if (A === 1) {
      rot = 0.1;
      y = 6;
      hy = -22;
      hx = 30;
      L = [0.3, 0.2, -0.4, -0.5];
      tail = sin(t * 16) * 0.4;
      rot += sin(t * 22) * 0.03;
      hd = 1;
    } else if (A === 2) {
      rot = -0.16;
      L = [1, 0.9, -1.2, -1.1];
      wr = -0.7;
      tail = 0.5;
      hd = 1;
    } else if (A === 3) {
      const k = t < 0.5 ? smooth(t / 0.5) : 0;
      L[3] = t < 0.5 ? -1.9 * k : -0.55;
      rot = t < 0.5 ? -0.12 * k : 0.1;
      hd = 1;
      hx = 27 + (t < 0.5 ? -3 * k : 4);
    } else if (A === 4) {
      hd = 1;
      wr = -0.5 + sin(t * 10) * 0.05;
      hy -= 3;
    } else if (A === 5) {
      hd = 3;
      hr = G.frame % 4 < 2 ? 0.05 : -0.05;
      wr = -0.55 + sin(t * 30) * 0.08;
      L[2] = L[3] = -0.2;
      hy -= 2;
    } else if (A === 6) {
      L = [1.3, 1.2, -1.35, -1.4];
      y = 13;
      hy = -28;
      hd = t < 1.2 ? 2 : 0;
      tail = -0.3;
    } else if (A === 9) {
      rot = -0.4;
      y = 7;
      L = [-0.95, -0.8, 0.4, 0.5];
      hd = 2;
      hx = 23;
      hy = -36;
      hr = 0.22 + sin(t * 2.4) * 0.08;
      tail = -0.5;
      wr = 0.5;
    } else if (A === 12) {
      y = 7;
      sy = 0.9;
      L = [0.5, 0.4, -0.5, -0.6];
      hy = -23;
    }
    const lg = (i, X, Y) => S(c, 'sands_cleg', 0, X, Y - 5, { ...F, rot: L[i] });
    c.save();
    c.translate(0, y + 5);
    c.rotate(rot);
    c.scale(1, sy);
    S(c, 'sands_ctail', e.t * 4, -34, -10, { ...F, rot: tail });
    S(c, 'sands_swing', e.t * 3, 6, -12, { ...F, flip: true, sx: 0.8, sy: 0.8, rot: -wr + 0.25 });
    lg(0, -20, 4);
    lg(2, 28, 4);
    S(c, 'sands_cbody', 0, 0, -8, F);
    lg(1, -28, 7);
    lg(3, 20, 7);
    S(c, 'sands_swing', e.t * 3 + 1, 12, -14, { ...F, flip: true, rot: -wr });
    c.rotate(-rot);
    S(c, 'sands_shead', hd, hx, hy, { ...F, rot: hr });
    c.restore();
  }
  G.enemies.sands_sphinx = {
    name: 'Anaxet',
    title: 'Sphinx of the Buried Kings',
    floor: 3,
    boss: true,
    hp: 980,
    speed: 60,
    r: 20,
    color: '#ffc53a',
    heavy: true,
    anchored: true,
    fly: true,
    drawHidden: true,
    sh: 18,
    light: 90,
    immune: ['poison'],
    onHurt: boostHurt,
    init(e) {
      e.anim = 6;
      e.flags |= 16;
    },
    think(e) {
      phase(e, [0.67, 0.34], sphPhase);
    },
    draw(c, e, o) {
      const A = e.anim;
      const t = e.at;
      const F = { flash: o.flash };
      const x = Math.round(e.x);
      const z = A === 2 ? sin(Math.min(1, t / 0.8) * PI) * 62 : 0;
      if (A === 10) {
        const w = sin(e.t * 9) * 2;
        G.pen(c).ell(x, e.y + 10, 30 + w, 11, SA[1]);
        G.pen(c).ell(x - 2, e.y + 6, 24, 9, SA[2]);
        G.pen(c).ell(x - 5, e.y + 3, 13, 4, SA[3]);
        c.save();
        c.beginPath();
        c.rect(x - 40, e.y - 60, 80, 63);
        c.clip();
        S(c, 'sands_shead', 1, x, e.y + 2 + w * 0.5, { ...F, rot: leanOf(e, 0.03, 0.25) });
        c.restore();
        if (G.frame % 2) {
          G.part({
            x: x + rnd(-26, 26),
            y: e.y + 8,
            vx: rnd(-20, 20),
            vy: rnd(-50, -14),
            grav: 140,
            life: 0.5,
            col: SA[(1 + Math.random() * 4) | 0],
            size: 2,
          });
        }
        return;
      }
      if (A === 11) return;
      c.save();
      c.translate(x, Math.round(e.y - z));
      c.scale(e.face, 1);
      cat(c, e, A, t, F);
      c.restore();
      if (A === 9) dazed(c, e, e.y - 62);
      if (A === 6 && t < 1.2 && G.frame % 5 === 0) {
        G.part({ x: x + rnd(-34, 34), y: e.y - rnd(0, 40), vy: 30, life: 0.7, col: SA[3], size: 2 });
      }
      if (e.aux > 0) {
        G.pen(c).disc(e.x, e.y + 8, 17, '#0b0910');
        G.pen(c).disc(e.x, e.y + 8, 16, '#38203e');
      }
    },
    *brain(e) {
      if (!e.data.go) {
        const b = box(e);
        G.addObj('sands_plinth', b.cx, b.y0 + 48, {}, e.room && e.room.w ? e.room : null);
        e.x = b.cx;
        e.y = b.y0 + 34;
        G.castSfx('wind', e.x, e.y);
        yield 1.5;
        G.castFx('f3_break', e.x, e.y, { c: ['#ecc985', '#cf9c54'] });
        G.setAnim(e, 5);
        G.castSfx('bossRoar', e.x, e.y);
        G.castFx('f3_ring', e.x, e.y - 20, { b: 150, c: '#ffef9a', l: 0.7 });
        yield 1;
        G.setAnim(e, 0);
        e.flags &= ~16;
        e.data.go = true;
      }
      while (true) {
        const ph = e.data.ph || 0;
        const L =
          ph === 0
            ? [swipes, pounces, dune, riddle]
            : ph === 1
              ? [swipes, pounces, dune, riddle, flip, pyramid]
              : [swipes, pounces, dune, flip, pyramid, riddle];
        yield* pickAtk(e, L)(e);
        e.aux = 0;
        yield* prowlS(e, ph ? 0.9 : 1.4);
      }
    },
    onDeath(e) {
      wipe('sands_plinth');
      bossEnd(e);
    },
  };
  /** she walks you round like a mouse */
  function* prowlS(e, D) {
    const w = G.R.pick([-1, 1]);
    G.setAnim(e, 0);
    yield* during(D, dt => {
      const p = near(e);
      const b = box(e);
      const a = G.ang(e.x, e.y, p.x, p.y);
      const d = G.dist(e.x, e.y, p.x, p.y);
      const q = a + w * (d < 80 ? 2.1 : d < 130 ? 1.4 : 0.5);
      e.x = G.clamp(e.x + cos(q) * 70 * dt, b.x0 + 40, b.x1 - 40);
      e.y = G.clamp(e.y + sin(q) * 60 * dt, b.y0 + 46, b.y1 - 26);
      e.face = p.x > e.x ? 1 : -1;
    });
  }
  function* padTo(e, x, y, v = 130) {
    const b = box(e);
    x = G.clamp(x, b.x0 + 40, b.x1 - 40);
    y = G.clamp(y, b.y0 + 46, b.y1 - 26);
    const d = G.dist(e.x, e.y, x, y);
    if (d < 8) return;
    G.setAnim(e, 0);
    yield* glide(e, x, y, Math.max(0.3, d / v), 26);
  }
  /** a paw the size of a cart rakes the room, lane by lane. The lanes it skipped are next */
  HK.paw = {
    step(h) {
      const k = G.clamp((h.t - h.arm) / h.T, 0, 1);
      h.pg = k;
      const q = h.p0 + (h.p1 - h.p0) * k;
      h.x = h.v ? h.l : q;
      h.y = h.v ? q : h.l;
    },
    hit(h, p) {
      return (
        h.pg < 1 && Math.abs(h.v ? p.y - h.y : p.x - h.x) < 30 && Math.abs(h.v ? p.x - h.l : p.y - h.l) < h.w / 2 - 2
      );
    },
    draw(h, c, L) {
      const D = h.p1 > h.p0 ? 1 : -1;
      const a = Math.min(h.p0, h.p1);
      const n = Math.abs(h.p1 - h.p0);
      const on = h.t >= h.arm - 0.85;
      if (!L) {
        c.globalAlpha = on ? 0.2 + 0.28 * G.clamp(1 - (h.arm - h.t) / 0.85, 0, 1) : 0.1;
        c.fillStyle = on ? '#e01a4a' : '#5a1030';
        const w = h.w - 4;
        if (h.v) {
          c.fillRect(h.l - w / 2, a, w, n);
        } else {
          c.fillRect(a, h.l - w / 2, n, w);
        }
        c.globalAlpha = on ? 0.8 : 0.25;
        c.strokeStyle = '#ff7ab0';
        c.setLineDash(on ? [] : [3, 5]);
        if (h.v) {
          c.strokeRect(h.l - w / 2, a, w, n);
        } else {
          c.strokeRect(a, h.l - w / 2, n, w);
        }
        return;
      }
      if (h.t < h.arm - 0.3 || h.pg >= 1) return;
      const X = h.t < h.arm ? (h.v ? h.l : h.p0) : h.x;
      const Y = h.t < h.arm ? (h.v ? h.p0 : h.l) : h.y;
      for (let i = 0; i < 4; i++) {
        const o = (i - 1.5) * h.w * 0.22;
        c.fillStyle = '#fff6d0';
        c.globalAlpha = 0.75;
        const len = Math.min(110, n * h.pg);
        if (h.v) {
          c.fillRect(X + o - 1, Y - (D > 0 ? len : 0), 3, len);
        } else {
          c.fillRect(X - (D > 0 ? len : 0), Y + o - 1, len, 3);
        }
      }
      c.globalAlpha = 1;
      S(c, 'sands_spaw', 0, X, Y, { sx: h.w / 21, sy: h.w / 21, rot: h.v ? (D > 0 ? 0 : PI) : (-D * PI) / 2 });
      for (let i = 0; i < 3; i++) {
        G.part({
          x: X + rnd(-14, 14),
          y: Y + rnd(-h.w / 2, h.w / 2),
          vx: -D * 60,
          vy: rnd(-40, 0),
          grav: 80,
          life: 0.6,
          col: SA[(2 + Math.random() * 3) | 0],
          size: 3,
        });
      }
    },
  };
  function* swipes(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    const side = e.x < b.cx ? 1 : -1;
    const n = 5;
    const w = b.h / n;
    yield* padTo(e, side > 0 ? b.x0 + 40 : b.x1 - 40, b.cy, 170);
    e.face = side;
    let odd = G.R.i(0, 1);
    const N = 4 + ph;
    const gap = 1.12 - ph * 0.08;
    const set = (i, arm) => {
      const v = ph === 2 && i % 2 === 1;
      const m = v ? 7 : n;
      const W = v ? b.w / m : w;
      for (let k = (odd + (v ? i >> 1 : i)) % 2; k < m; k += 2) {
        haz('paw', {
          v: v ? 1 : 0,
          l: v ? b.x0 + (k + 0.5) * W : b.y0 + (k + 0.5) * W,
          w: W,
          p0: v ? b.y0 : side > 0 ? b.x0 : b.x1,
          p1: v ? b.y1 : side > 0 ? b.x1 : b.x0,
          arm,
          T: 0.36,
          life: arm + 0.4,
          dmg: 1,
          src: 'a stone paw',
        });
      }
    };
    set(0, 0.95);
    yield 0.1;
    for (let i = 0; i < N; i++) {
      if (i < N - 1) set(i + 1, gap + 0.85);
      G.setAnim(e, 0);
      const y = b.y0 + (((i * 2 + odd) % n) + 0.5) * w;
      yield* glide(e, e.x, y, 0.34, 40);
      G.setAnim(e, 3);
      yield 0.51;
      G.castSfx('heavySlash', e.x, e.y);
      G.shake(5);
      yield Math.max(0.1, gap - 0.85);
    }
    yield 0.7;
  }
  /** crouch, wriggle, leap: off the plinth, off the walls, onto you, and the claws come through after her */
  function* pounces(e) {
    const ph = e.data.ph || 0;
    const b = box(e);
    for (let i = 0; i < 3; i++) {
      if (i === 0 && G.dist(e.x, e.y, b.cx, b.y0 + 34) < 170) yield* padTo(e, b.cx, b.y0 + 34, 200);
      const t = near(e);
      e.face = t.x > e.x ? 1 : -1;
      G.setAnim(e, 1);
      yield i ? 0.4 : 0.62;
      const x = G.clamp(t.x + (t.vx || 0) * 0.4, b.x0 + 36, b.x1 - 36);
      const y = G.clamp(t.y + (t.vy || 0) * 0.4, b.y0 + 34, b.y1 - 24);
      const a = G.ang(e.x, e.y, x, y);
      G.setAnim(e, 2);
      G.castSfx('dash', e.x, e.y);
      G.strike({
        team: 'e',
        shape: 'circle',
        x,
        y,
        r: 34,
        delay: 0.8,
        dmg: 2,
        kb: 150,
        style: 'blast',
        color: '#ecc985',
        sfx: 'stomp',
        ...Q,
      });
      for (const o of [-1, 0, 1]) {
        const X = x - sin(a) * o * 24 + cos(a) * 30;
        const Y = y + cos(a) * o * 24 + sin(a) * 30;
        G.strike({
          team: 'e',
          shape: 'line',
          x: X,
          y: Y,
          ang: a + o * 0.1,
          len: 92 + ph * 14,
          w: 10,
          delay: 1.02,
          dmg: 1,
          style: 'slash',
          sfx: o ? undefined : 'slash',
          ...Q,
        });
      }
      yield* glide(e, x, y, 0.8, 30);
      G.shake(6);
      G.castFx('f3_puff', x, y + 12, { n: 34, c: ['#ecc985', '#cf9c54'], s: 90 });
      G.setAnim(e, 12);
      yield 0.22;
      G.setAnim(e, 3);
      yield 0.35;
    }
    G.setAnim(e, 12);
    yield 0.75;
    G.setAnim(e, 0);
  }
  /** she goes under. Only the headdress shows. It circles; then it is not circling */
  HK.maw = {
    hit(h, p) {
      return G.dist(h.x, h.y, p.x, p.y) < h.r;
    },
    on(h, p) {
      if (h.got) return;
      h.got = 1;
      G.toHost('f3_got', h.id, p.id);
    },
    draw(h, c, L) {
      if (L) return;
      const k = Math.min(1, h.t / h.arm);
      for (let i = 0; i < 3; i++) {
        const r = h.r * (1 - ((h.t * 1.6 + i / 3) % 1));
        c.globalAlpha = 0.6;
        c.strokeStyle = i ? '#6e4426' : '#ff7ab0';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(h.x, h.y, Math.max(1, r), 0, TAU);
        c.stroke();
      }
      c.globalAlpha = 0.5 * k;
      c.fillStyle = '#38203e';
      c.beginPath();
      c.arc(h.x, h.y, h.r * k, 0, TAU);
      c.fill();
    },
  };
  function* dune(e) {
    const ph = e.data.ph || 0;
    G.setAnim(e, 5);
    G.castSfx('whisper', e.x, e.y);
    yield 0.4;
    G.castFx('f3_puff', e.x, e.y + 8, { n: 40, c: ['#ecc985', '#cf9c54'], s: 80 });
    G.castSfx('crumble', e.x, e.y);
    G.setAnim(e, 10);
    for (let j = 0; j < 2 + (ph > 1); j++) {
      haz('trail', {
        eid: e.id,
        dur: 2.7,
        life: 5,
        keep: 1.5,
        c: '#cf9c54',
        c2: '#ecc985',
        w: 5,
        oy: 10,
        src: 'the wake of something swimming',
      });
      const w = G.R.pick([-1, 1]);
      let q = G.ang(near(e).x, near(e).y, e.x, e.y);
      e.vx = e.vy = 0;
      yield* during(2.7, (dt, t) => {
        const p = near(e);
        const R = 100 - t * 14;
        q += w * 2.1 * dt;
        steer(e, dt, p.x + cos(q) * R, p.y + sin(q) * R * 0.85, 205 + ph * 12, 760, 24);
      });
      const t = near(e);
      e.flags |= 32;
      yield* glide(e, t.x + (t.vx || 0) * 0.2, t.y + (t.vy || 0) * 0.2, 0.3, 26);
      G.setAnim(e, 11);
      const id = haz('maw', { x: e.x, y: e.y, r: 30, arm: 0.72, life: 0.84, src: 'Anaxet' });
      GOT[id] = 0;
      G.strike({ team: 'e', shape: 'circle', x: e.x, y: e.y, r: 30, delay: 0.72, dmg: 0, style: 'none' });
      G.castSfx('crumble', e.x, e.y);
      yield 0.8;
      e.flags &= ~32;
      const v = GOT[id] && G.player(GOT[id]);
      G.setAnim(e, v ? 5 : 2);
      G.castSfx('explode', e.x, e.y);
      G.castFx('f3_break', e.x, e.y, { c: SA.slice(1) });
      G.shake(6);
      if (v && !v.downed) {
        hold(v, e, 'reel', 1.1, 2);
        let tm = 0;
        while (tm < 1.15 && HOLD[v.id]) tm += (yield 0) || G.DT;
      } else {
        const g = G.ai.aim(e) + G.R.pick([-0.8, 0.8]);
        haz('wave', {
          x: e.x,
          y: e.y,
          v: 122,
          max: 150 + ph * 50,
          g,
          gw: 0.36,
          c: '#ecc985',
          c2: '#6e4426',
          src: 'a wave of sand',
        });
        yield 0.4;
      }
      G.setAnim(e, 12);
      yield 0.8;
      if (j < 1 + (ph > 1)) G.setAnim(e, 10);
    }
    G.setAnim(e, 0);
  }
  /** she turns the great glass. The room pours that way, furniture and all; then she turns it again */
  HK.glass = {
    draw(h, c, L) {
      if (L) return;
      const k = h.fl == null ? 0 : smooth(G.clamp((h.t - h.fl) / 0.7, 0, 1));
      c.globalAlpha = 0.3 * Math.min(1, h.t * 2, (h.life - h.t) * 2);
      S(c, 'sands_ihg', (h.t * 1.6) % 8, h.x, h.y, { sx: 4, sy: 4, rot: h.a + k * PI });
    },
  };
  HK.slab = {
    step(h, dt) {
      h.pg = G.clamp((h.t - h.arm) * 2.5, 0, 1);
      h.x += h.vx * h.pg * dt;
      h.y += h.vy * h.pg * dt;
      if (h.t > h.arm + 1 && (h.x < h.bx0 - 20 || h.x > h.bx1 + 20)) h.dead = 1;
    },
    hit(h, p) {
      return h.pg > 0.2 && Math.abs(p.x - h.x) < 14 && Math.abs(p.y - 2 - h.y) < 12;
    },
    draw(h, c, L) {
      if (L) {
        if (h.t < h.arm) {
          c.globalAlpha = 0.9;
          G.text(
            c,
            h.vx > 0 ? '>' : '<',
            h.x + (h.vx > 0 ? 18 : -18),
            h.y - 4,
            G.frame % 16 < 8 ? '#ff7ab0' : '#fff',
            'c',
          );
        }
        return;
      }
      G.pen(c).ell(h.x, h.y + 12, 15, 5, 'rgba(30,10,20,.45)');
      S(c, 'sands_block', 0, h.x + (h.t < h.arm ? (G.frame % 4 < 2 ? 1 : 0) : 0), h.y + 9);
      c.fillStyle = '#ff7ab0';
      c.globalAlpha = 0.9;
      c.fillRect(h.x + (h.vx > 0 ? 12 : -14), h.y - 10, 2, 20);
      if (h.pg > 0) {
        G.part({
          x: h.x - Math.sign(h.vx) * 12,
          y: h.y + 10,
          vx: -Math.sign(h.vx) * 30,
          vy: rnd(-20, 0),
          life: 0.4,
          col: '#ecc985',
          size: 2,
        });
      }
    },
  };
  function* flip(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    yield* padTo(e, b.cx, b.y0 + 50, 180);
    let d = G.R.pick([-1, 1]);
    const gl = haz('glass', { x: b.cx, y: b.cy, a: d > 0 ? PI / 2 : -PI / 2, life: 11 });
    for (let r = 0; r < 2; r++) {
      G.setAnim(e, 5);
      G.castSfx('reset', e.x, e.y);
      if (r) {
        const h = hzGet(gl);
        hzSet(gl, { fl: h ? h.t : 0 });
        d = -d;
      }
      yield 0.55;
      G.setAnim(e, 4);
      wind(0, d > 0 ? 0 : PI, 0, 40, 0.5, 3.9);
      const rows = 6;
      const H1 = (b.h - 20) / rows;
      let hole = G.R.i(1, rows - 2);
      for (let i = 0; i < 4; i++) {
        for (let k = 0; k < rows; k++) {
          if (k === hole || k === hole + (i % 2 ? 1 : -1)) continue;
          haz('slab', {
            x: d > 0 ? b.x0 + 16 : b.x1 - 16,
            y: b.y0 + 18 + (k + 0.5) * H1,
            vx: d * (112 + ph * 8),
            vy: 0,
            arm: 0.75,
            life: 9,
            bx0: b.x0,
            bx1: b.x1,
            src: 'the furnace',
          });
        }
        hole = G.clamp(hole + G.R.pick([-1, 1]), 1, rows - 2);
        G.castSfx('crumble', b.cx, b.cy);
        yield* prowlLine(e, b, 1.02);
      }
      yield 0.7;
    }
    yield 0.8;
  }
  function* prowlLine(e, b, D) {
    G.setAnim(e, 0);
    const t = near(e);
    e.face = t.x > e.x ? 1 : -1;
    const x0 = e.x;
    const x = G.clamp(t.x, b.x0 + 60, b.x1 - 60);
    yield* during(D, dt => {
      e.x += G.clamp(x - e.x, -90 * dt, 90 * dt);
    });
  }
  /** walls go up round you and come in. There is one door, and it walks. Or go through the wall like you mean it (dash) */
  HK.pyr = {
    step(h) {
      const k = G.clamp((h.t - h.arm) / h.T, 0, 1);
      h.R = G.lerp(h.r0, h.r1, k);
      h.f = h.f0 + h.w * Math.max(0, h.t - h.arm);
      const u = ((h.f % 4) + 4) % 4;
      const s = u | 0;
      const q = (u - s) * 2 - 1;
      [h.dx, h.dy] = [
        [q, -1],
        [1, q],
        [-q, 1],
        [-1, -q],
      ][s];
    },
    door(h, x, y) {
      return Math.hypot(x - h.x - h.dx * h.R, y - h.y - h.dy * h.R) < h.dw;
    },
    hit(h, p) {
      const x = Math.abs(p.x - h.x);
      const y = Math.abs(p.y - h.y);
      const m = Math.max(x, y);
      return Math.abs(m - h.R) < 7 && !HK.pyr.door(h, p.x, p.y);
    },
    draw(h, c, L) {
      const up = Math.min(1, h.t / h.arm);
      const R = h.R;
      if (!L) {
        c.globalAlpha = 0.2;
        c.fillStyle = '#5a1030';
        c.fillRect(h.x - R, h.y - R, R * 2, R * 2);
        c.globalAlpha = 0.5;
        c.strokeStyle = '#ff7ab0';
        c.setLineDash([3, 4]);
        c.strokeRect(h.x - h.r1, h.y - h.r1, h.r1 * 2, h.r1 * 2);
        return;
      }
      const n = Math.max(3, Math.round((R * 2) / 13));
      for (let s = 0; s < 4; s++) {
        for (let i = 0; i < n; i++) {
          const q = -1 + ((i + 0.5) * 2) / n;
          const [ux, uy] = [
            [q, -1],
            [1, q],
            [-q, 1],
            [-1, -q],
          ][s];
          const X = h.x + ux * R;
          const Y = h.y + uy * R;
          if (HK.pyr.door(h, X, Y)) continue;
          const z = 15 * up;
          c.globalAlpha = h.t < h.arm ? 0.55 : 1;
          c.fillStyle = '#17061c';
          c.fillRect((X - 8) | 0, (Y - z - 1) | 0, 15, (z + 8) | 0);
          c.fillStyle = (i + s) % 2 ? '#cf9c54' : '#c08a48';
          c.fillRect((X - 7) | 0, (Y - z) | 0, 13, (z + 6) | 0);
          c.fillStyle = '#fff0c4';
          c.fillRect((X - 7) | 0, (Y - z) | 0, 13, 2);
          c.fillStyle = '#148a8e';
          c.fillRect((X - 7) | 0, (Y - z + 4) | 0, 13, 2);
          c.fillStyle = '#ff7ab0';
          c.fillRect((X - 7) | 0, (Y + 5) | 0, 13, 1);
        }
      }
      c.globalAlpha = 1;
      const X = h.x + h.dx * R;
      const Y = h.y + h.dy * R;
      c.strokeStyle = '#a8ffe4';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(X, Y, h.dw - 6, 0, TAU);
      c.stroke();
      c.fillStyle = '#a8ffe4';
      const sg = Math.sign(h.w);
      const sd = Math.floor(((h.f % 4) + 4) % 4);
      const [vx, vy] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ][sd];
      for (let i = 1; i < 4; i++) {
        G.dot(c, (X + vx * sg * (h.dw + i * 6) - 1) | 0, (Y + vy * sg * (h.dw + i * 6) - 1) | 0, 3);
      }
    },
  };
  function* pyramid(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    for (let j = 0; j < 2; j++) {
      const t = near(e);
      const r0 = 104;
      const x = G.clamp(t.x, b.x0 + r0 * 0.8, b.x1 - r0 * 0.8);
      const y = G.clamp(t.y, b.y0 + r0 * 0.8, b.y1 - r0 * 0.8);
      G.setAnim(e, 5);
      G.castSfx('gear', x, y);
      G.castSfx('bossRoar', e.x, e.y);
      const T1 = 3.6 - ph * 0.2;
      haz('pyr', {
        x,
        y,
        r0,
        r1: 27,
        arm: 0.8,
        T: T1,
        life: 0.8 + T1 + 0.1,
        dw: 25,
        f0: G.R.range(0, 4),
        w: G.R.pick([-1, 1]) * (0.5 + ph * 0.12),
        src: 'a moving wall',
      });
      G.strike({
        team: 'e',
        shape: 'rect',
        x,
        y,
        ang: 0,
        len: 60,
        w: 60,
        delay: 0.8 + T1,
        dmg: 2,
        style: 'blast',
        color: '#ecc985',
        sfx: 'explode',
        src: 'the point of the pyramid',
      });
      yield 0.5;
      G.setAnim(e, 0);
      const side = e.x < x ? -1 : 1;
      yield* during(0.3 + T1, (dt, q) => {
        const a = G.ang(x, y, e.x, e.y) + side * 0.9 * dt;
        const R = Math.max(66, 150 - q * 16);
        const X = x + cos(a) * R;
        const Y = y + sin(a) * R * 0.9;
        e.face = X > e.x ? 1 : -1;
        e.x = G.clamp(e.x + (X - e.x) * 4 * dt, b.x0 + 40, b.x1 - 40);
        e.y = G.clamp(e.y + (Y - e.y) * 4 * dt, b.y0 + 40, b.y1 - 26);
      });
      G.shake(6);
      yield 0.5;
    }
    G.setAnim(e, 12);
    yield 0.7;
    G.setAnim(e, 0);
  }
  /** answer with your feet: only the sigil matching the one she holds to her chest survives */
  function* riddle(e) {
    const b = box(e);
    const ph = e.data.ph || 0;
    yield* padTo(e, b.cx, Math.max(b.y0 + 56, b.cy - 46), 190);
    G.setAnim(e, 5);
    G.castSfx('whisper', e.x, e.y);
    const syms = G.R.shuffle([0, 1, 2, 3]).slice(0, 3);
    const dx = Math.min(120, b.w * 0.3);
    const O = [];
    syms.forEach((s, i) => {
      let x = b.cx + (i - 1) * dx;
      let y = b.cy + 34 + (i === 1 ? 26 : -8) + G.R.range(-10, 10);
      y = Math.min(y, b.y1 - 34);
      O.push(G.addObj('sands_sigil', x, y, { sym: s }, e.room && e.room.w ? e.room : null));
    });
    yield 0.5;
    let w = G.R.i(0, 2);
    e.aux = syms[w] + 1;
    G.setAnim(e, 1);
    G.castSfx('note3', e.x, e.y);
    const slow = ph === 2;
    if (slow) {
      yield 1.1;
      w = (w + G.R.i(1, 2)) % 3;
      e.aux = syms[w] + 1;
      G.castSfx('note6', e.x, e.y);
    }
    const D = 3.2;
    G.strike({
      team: 'e',
      shape: 'ring',
      x: O[w].x,
      y: O[w].y,
      r: 700,
      r2: 30,
      delay: D,
      active: 0.22,
      dmg: 2,
      style: 'none',
      look: 'riddle',
      sfx: 'explode',
      src: 'a wrong answer',
    });
    const sg = G.R.pick([-1, 1]);
    G.setAnim(e, 0);
    let k = 0;
    yield* during(D, (dt, t) => {
      e.x = b.cx + sin(t * 1.5) * 62 * sg;
      e.face = cos(t * 1.5) * sg > 0 ? 1 : -1;
      if (t > 0.7 + k * 0.85) {
        k++;
        G.castSfx('stomp', e.x, e.y);
        P(e, 'fan', { y: e.y + 16, k: 'sands_orb', n: 3 + ph, arc: 0.9, a: G.ai.aim(e), s: 78 });
      }
    });
    const right = G.alive().every(p => G.dist(p.x, p.y, O[w].x, O[w].y) < 31);
    G.setAnim(e, 5);
    yield 0.4;
    e.aux = 0;
    for (const o of O) G.delObj(o);
    G.castFx('f3_ring', e.x, e.y, { b: 120, c: '#ffef9a' });
    if (right && G.alive().length) {
      yield* staggered(e, 9);
      return;
    }
    yield 0.5;
  } // everyone answered correctly: she is, briefly, speechless
  /** the floor remembers it is a desert: quicksand pools, then one great funnel */
  function* sphPhase(e, ph) {
    e.flags &= ~32;
    G.clearBullets(e.x, e.y, 700);
    G.cast('f3_end');
    for (const o of G.objs.filter(o => o.type === 'sands_sigil')) G.delObj(o);
    e.aux = 0;
    e.flags |= 16;
    const b = box(e);
    yield* padTo(e, b.cx, b.y0 + b.h * 0.3, 240);
    G.setAnim(e, 5);
    G.castSfx('bossRoar', e.x, e.y);
    G.castFx('f3_ring', e.x, e.y, { b: 200, c: '#ffef9a', l: 0.8 });
    yield 0.5;
    const r = e.room;
    const L = [];
    if (r.w) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          const u = (x + 0.5 - r.x) / r.w;
          const v = (y + 0.5 - r.y) / r.h;
          const C =
            ph === 1
              ? [
                  [0.2, 0.3],
                  [0.8, 0.3],
                  [0.2, 0.78],
                  [0.8, 0.78],
                ]
              : [[0.5, 0.62]];
          const R = ph === 1 ? 2.3 : 3.6;
          if (C.some(([a, q]) => Math.hypot((u - a) * r.w, (v - q) * r.h) < R)) L.push([x, y]);
        }
      }
    }
    if (ph === 2) restore(e);
    arena(e, T.SPEC, L);
    G.castSfx('crumble', e.x, e.y);
    yield 0.7;
    e.flags &= ~16;
    e.data.busy = false;
    G.setAnim(e, 0);
  }
  G.f3.atk.sphinx = { swipes, pounces, dune, flip, pyramid, riddle };
}

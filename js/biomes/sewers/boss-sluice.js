// Drowned Sewers — the second boss: the Drowned Dame.
'use strict';
{
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, floor, PI } = Math;
  const INV = 16;
  const kit = G.kits.floor1;
  const {
    enemyBullet,
    rm,
    keep,
    hold,
    tgt,
    lookAt,
    st,
    sh,
    arena,
    bossDef,
    stagger,
    dizzy,
    AK,
    HOLDS,
    act,
    clearActs,
    segD,
    quake,
    lane,
    runTo,
    wave,
    boxOf,
    RP,
    ease,
    objsOf,
    dropObs,
  } = kit;

  // ============================================================ BOSS: DAME SLUICE
  // anim: 0 turning a wheel that isn't there, 1 winding the anchor, 2 anchor swing (aux radius), 3 heave, 4 lamp, 5 intro, 6 calling the tide, 7 venting, 20 staggered. aux2 = phase + pressure (0-.98)
  // COUNTER: attacks fill her gauge. Past the red her suit hardens and one valve glows: open it.
  enemyBullet(
    'sewers_surf',
    11,
    11,
    2,
    (px, f) => {
      px.disc(5, 5, 5, '#58c8ff');
      px.disc(5, 5, 3.6, '#d8fbff');
      px(3, 3, 3, 2, '#fff');
      px(f ? 7 : 6, 7, 2, 1, '#58c8ff');
    },
    { r: 3.8 },
  );
  enemyBullet(
    'sewers_mine',
    17,
    17,
    2,
    (px, f) => {
      for (let i = 0; i < 8; i++) {
        px.line(8, 8, 8 + cos((i * PI) / 4) * 7.5, 8 + sin((i * PI) / 4) * 7.5, '#ffb52a', 2);
      }
      px.disc(8, 8, 5.6, '#8a5a20');
      px.disc(8, 8, 4.8, '#e0a040');
      px.disc(7, 7, 2.4, f ? '#ff4a3a' : '#fff0b0');
      px(6, 6, 1, 1, '#fff');
    },
    { r: 6, fps: 7 },
  );
  G.paint(
    'sewers_sluicevalve',
    25,
    30,
    4,
    (px, f) => {
      px(8, 12, 9, 15, '#7e6a46');
      px(8, 12, 3, 15, '#c0a468');
      px(15, 12, 2, 15, '#4e4230');
      px(5, 25, 15, 4, '#5a4a34');
      px(5, 25, 15, 1, '#a08852');
      const hot = f > 1;
      const a0 = ((f % 2) * PI) / 8;
      px.disc(12, 10, 9.4, hot ? '#e88a1a' : '#6a4a20');
      px.disc(12, 10, 8, hot ? '#ffe48a' : '#d09a3c');
      px.disc(12, 10, 5.6, hot ? '#a8481a' : '#14302e');
      for (let i = 0; i < 4; i++) {
        px.line(
          12 - cos(a0 + (i * PI) / 4) * 7,
          10 - sin(a0 + (i * PI) / 4) * 7,
          12 + cos(a0 + (i * PI) / 4) * 7,
          10 + sin(a0 + (i * PI) / 4) * 7,
          hot ? '#fff6c0' : '#e8b84c',
          2,
        );
      }
      px.disc(12, 10, 2.6, hot ? '#ffffff' : '#fff0a8');
    },
    { oy: 25 },
  );
  G.objTypes.sewers_sluicevalve = {
    r: 9,
    solid: true,
    blockShot: true,
    light: o => (o.s.g ? 70 : 34),
    init(o) {
      o.kt = -9;
    },
    onState(o, p) {
      if (p.tn != null) {
        o.kt = o.t;
        G.fx('f1_puff', o.x, o.y - 8, { n: 10 });
      }
    },
    draw(c, o) {
      const k = o.t - o.kt;
      const sp = k < 0.6 ? o.t * 24 : o.s.g ? o.t * 3 : 0;
      if (o.s.g) G.glow(c, o.dx, o.dy - 14, 34, '#ffc84a', 0.5 + 0.2 * sin(o.t * 10));
      if (o.s.w) {
        const q = G.pen(c);
        q(o.dx - 5, o.dy - 14, 11, 16, '#0b0910');
        q(o.dx - 4, o.dy - 13, 9, 15, '#7e6a46');
        q(o.dx - 4, o.dy - 13, 3, 15, '#c0a468');
        q(o.dx - 8, o.dy, 17, 4, '#5a4a34');
        return;
      }
      G.draw(c, 'sewers_sluicevalve', (o.s.g ? 2 : 0) + (floor(sp) & 1), o.dx + (o.s.g ? sin(o.t * 40) : 0), o.dy);
      const p = G.pen(c);
      const a = (o.s.d * PI) / 2;
      const x = o.dx;
      const y = o.dy - 32 + sin(o.t * 3);
      const cx = cos(a);
      const sy = sin(a);
      const col = o.s.on ? '#8ffff0' : '#5a9a94';
      const ar = (q, w) => {
        p.line(x - cx * 5, y - sy * 5, x + cx * 5, y + sy * 5, q, w);
        p.line(x + cx * 5, y + sy * 5, x + cx - sy * 4, y + sy + cx * 4, q, w);
        p.line(x + cx * 5, y + sy * 5, x + cx + sy * 4, y + sy - cx * 4, q, w);
      };
      ar('#0b0910', 4);
      ar(col, 2);
      if (o.s.g && G.frame % 4 === 0) {
        G.part({ x: x + Math.random() * 14 - 7, y: o.dy - 18, vy: -34, life: 0.6, col: '#fff6c0', size: 2 });
      }
    },
    onShot(o) {
      const e = o.own;
      if (!e || e.dead || o.s.w || G.time < (o.cd || 0)) return;
      o.cd = G.time + 0.9;
      const k = e.data;
      G.castSfx('gear', o.x, o.y);
      G.setObj(o, { tn: (o.s.tn || 0) + 1 });
      setFlow(e, o.s.d);
      if (o.s.g && k.pr >= 0.7 && stagger(e, 3.4, '#8ffff0')) {
        e.aux2 = k.phase;
        G.castSfx('steam', e.x, e.y);
        G.castFx('f1_puff', e.x, e.y - 20, { n: 40, s: 160, c: ['#fff', '#c8fff0'] });
      }
    },
  };
  /** point every current tile in a room the same way: one tiny message */
  G.rpc.f1_flow = (rid, d) => {
    const f = G.floor;
    const r = f.rooms[rid];
    if (r) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (f.tiles[y * f.w + x] === T.SPEC) f.meta[y * f.w + x] = d;
        }
      }
    }
  };
  const setFlow = (e, d) => {
    e.data.dir = d;
    if (e.room && e.room.id != null) G.cast('f1_flow', e.room.id, d);
    for (const o of objsOf(e)) {
      if (!!o.s.on !== (o.s.d === d)) G.setObj(o, { on: o.s.d === d ? 1 : 0 });
    }
  };
  const glowValve = (e, v) => {
    for (const o of objsOf(e)) {
      if (!!o.s.g !== (o === v)) G.setObj(o, { g: o === v ? 1 : 0 });
    }
  };

  const chain = (c, x0, y0, x1, y1, sag = 0) => {
    const p = G.pen(c);
    const n = max(2, floor(G.dist(x0, y0, x1, y1) / 6));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const x = G.lerp(x0, x1, k);
      const y = G.lerp(y0, y1, k) + sin(k * PI) * sag;
      p(x - 2, y - 2, 5, 5, '#0b0910');
      p(x - 1, y - 1, i & 1 ? 3 : 2, i & 1 ? 2 : 3, i & 1 ? '#8e9299' : '#5c5f66');
    }
  };
  const drawDame = (c, e, o) => {
    const ph = floor(e.aux2 + 0.001);
    const pr = e.aux2 - ph;
    const a = e.anim;
    const hot = pr >= 0.7;
    const arm = (X, Y, side) =>
      G.limb(c, x + side * 15, y - 11, X, Y, RP.canvas, RP.lead, {
        w: 12,
        w1: 9,
        hw: 4.4,
        side,
        bend: 6,
        cuff: RP.brass,
        flash: o.flash,
      });
    let x = e.x + (hot ? sin(e.t * 45) * (pr - 0.5) * 2 : 0);
    let y = e.y + (a === 0 ? -max(0, sin(e.t * 5)) * 4 : 0);
    let L = [-24, 4];
    let Rr = [24, 4];
    let anc = [e.x - 30, e.y + 16, 0];
    let sag = 6;
    let k = ease(min(1, e.at / 0.3));
    let rot = 0;
    if (a === 0) {
      const q = e.t % 4.4;
      const th = q < 1.6 ? ease(q / 1.6) * 1.4 : q < 3 ? 1.4 : 1.4 * (1 - (q - 3) / 1.4);
      L = [cos(PI + th) * 17, sin(PI + th) * 13 + 2];
      Rr = [cos(th) * 17, sin(th) * 13 + 2];
    }
    if (a === 1) {
      const q = e.at * (3 + e.at * 5);
      Rr = [18, -26];
      anc = [x + 18 + cos(q) * 20, y - 34 + sin(q) * 9, q];
      sag = 0;
    }
    if (a === 2) {
      const q = (e.at / 0.6) * TAU * 1.25 + PI;
      Rr = [cos(q) * 22, sin(q) * 12 - 6];
      anc = [x + cos(q) * e.aux, y + 4 + sin(q) * e.aux, q - PI / 2];
      sag = 0;
    }
    if (a === 3) {
      L = [-16, -26 * k];
      Rr = [16, -26 * k];
    }
    if (a === 6 || a === 5) {
      L = [-28, -14 * k];
      Rr = [28, -14 * k];
    }
    if (a === 8 || a === 9) {
      L = [cos(e.aux) * 18 - 8, sin(e.aux) * 14];
      Rr = [cos(e.aux) * 22 + 6, sin(e.aux) * 16];
    }
    if (a === 10) {
      Rr = [cos(e.aux) * 26, sin(e.aux) * 20 - 6];
      L = [-22, 8];
    }
    if (a === 7) {
      L = [-26, 10];
      Rr = [26, 10];
    }
    if (a === 20) {
      y += 5;
      rot = sin(e.t * 2.5) * 0.06 + 0.08;
      L = [-18, 22];
      Rr = [20, 22];
    }
    if (a !== 1 && a !== 2 && a !== 10) {
      chain(c, x + L[0], y + L[1], anc[0], anc[1], sag);
      G.draw(c, 'sewers_anchor', 0, anc[0], anc[1], { rot: 1.1 });
    }
    if (a) arm(x + L[0], y + L[1], -1);
    G.draw(c, 'sewers_dame', a === 0 || a === 5 ? e.t * 4 : 0, x, y, { flash: o.flash, rot: rot || 0 });
    const p = G.pen(c);
    const hx = x + rot * 20;
    const hy = y - 27;
    if (!o.flash) {
      const g = a === 20 ? '#3a5a58' : hot ? '#d8602c' : ph === 2 ? '#d89a3c' : '#8ab8a4';
      const b = a === 20 ? 1 : 2;
      for (const q of [-4, 3]) {
        p(hx + q - 1, hy - 1, 4, b + 2, '#1a1a20');
        p(hx + q, hy, 2, b, g);
      }
      if (ph === 2) {
        p.line(hx - 6, hy - 6, hx - 1, hy - 2, '#8e9299');
        p.line(hx - 1, hy - 2, hx + 1, hy + 4, '#8e9299');
      }
      if (hot && a !== 20) G.glow(c, hx, hy, a === 4 ? 40 : 22, g, a === 4 ? 0.5 : 0.25);
    }
    // chest gauge: the tell
    const gy = y - 6;
    const an = PI * 0.85 + pr * PI * 1.3;
    p.disc(x, gy, 6, '#0b0910');
    p.disc(x, gy, 5, '#8a6a30');
    p.disc(x, gy, 4, hot && G.frame % 10 < 5 ? '#d8703c' : '#b8a884');
    p(x + 2, gy - 2, 1, 4, '#8a2e2a');
    p.line(x, gy, x + cos(an) * 4, gy + sin(an) * 4, '#1a0a14');
    p(x - 1, gy - 1, 2, 2, '#1a0a14');
    if (!a) arm(x + L[0], y + L[1], -1);
    arm(x + Rr[0], y + Rr[1], 1);
    if (a === 1 || a === 2) {
      chain(c, x + Rr[0], y + Rr[1], anc[0], anc[1]);
      G.draw(c, 'sewers_anchor', 0, anc[0], anc[1], { rot: anc[2] });
    }
    if (hot && a !== 20) {
      c.strokeStyle = '#ffd0a0';
      c.globalAlpha = 0.4 + 0.25 * sin(e.t * 12);
      c.beginPath();
      c.ellipse(x + 0.5, y - 9.5, 32, 37, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
      if (G.frame % 4 === 0) {
        G.part({
          x: x + (Math.random() < 0.5 ? -1 : 1) * 18,
          y: y - 22,
          vx: Math.random() * 50 - 25,
          vy: -30,
          life: 0.5,
          col: '#fff',
          size: 2,
        });
      }
    }
    if (a === 8 || a === 9) {
      const X = x + cos(e.aux) * 20;
      const Y = y + sin(e.aux) * 15;
      const q = G.pen(c);
      q.line(X - cos(e.aux) * 10, Y - sin(e.aux) * 10, X + cos(e.aux) * 12, Y + sin(e.aux) * 12, '#0b0910', 9);
      q.line(X - cos(e.aux) * 10, Y - sin(e.aux) * 10, X + cos(e.aux) * 11, Y + sin(e.aux) * 11, '#e8b84c', 6);
      q.line(X + cos(e.aux) * 8, Y + sin(e.aux) * 8, X + cos(e.aux) * 11, Y + sin(e.aux) * 11, '#fff0a8', 7);
    }
    if (a === 20) dizzy(c, e, y - 48, 18);
  };

  // anim (new): 8/9 hosing (aux angle), 10 hauling the anchor (aux angle)
  // hose: a jet from her nozzle that shoves you along it. It only hurts if it pins you against something
  AK.hose = {
    ends(a) {
      const e = G.enemy(a.e);
      if (!e) return null;
      const c = cos(e.aux);
      const s = sin(e.aux);
      const x = e.x + c * 30;
      const y = e.y + 2 + s * 24;
      let L = 0;
      while (
        L < a.len &&
        G.shootable(G.tileAt(x + c * L, y + s * L)) &&
        !G.objs.some(o => o.type === 'sewers_sluicevalve' && G.dist(o.x, o.y - 6, x + c * L, y + s * L) < 11)
      ) {
        L += 8;
      }
      return [x, y, x + c * L, y + s * L, e.aux, L];
    },
    push(a, p, dt) {
      if (a.t < a.tw) return;
      const q = AK.hose.ends(a);
      if (!q || segD(p.x, p.y - 3, q[0], q[1], q[2], q[3]) > 11) {
        a.pin = max(0, (a.pin || 0) - dt);
        return;
      }
      const x = p.x;
      const y = p.y;
      G.move(p, cos(q[4]) * 150 * dt, sin(q[4]) * 150 * dt, 4, false);
      if (G.dist(x, y, p.x, p.y) < 60 * dt) {
        a.pin = (a.pin || 0) + dt;
        if (a.pin > 0.4) {
          a.pin = 0;
          if (!(p.iframes > 0)) G.damagePlayer(p, G.dmgOf(1), 'a torrent', q[4]);
        }
      }
    },
    over(c, a) {
      const q = AK.hose.ends(a);
      if (!q) return;
      const [x, y, X, Y, an, L] = q;
      const P = G.pen(c);
      if (a.t < a.tw) {
        c.globalAlpha = 0.3 + 0.2 * sin(a.t * 24);
        P.line(x, y, X, Y, '#ff5a6a', 2);
        c.globalAlpha = 1;
        for (let i = 0; i < 3; i++) {
          P(x + cos(an) * (((a.t * 40) % 20) + i * 5), y + sin(an) * 8 + i * 4, 2, 3, '#a8f0e0');
        }
        return;
      }
      const nx = -sin(an);
      const ny = cos(an);
      P.line(x, y, X, Y, '#0c3a4a', 17);
      P.line(x, y, X, Y, '#2f98a4', 14);
      P.line(x + nx * 2, y + ny * 2 - 2, X + nx * 2, Y + ny * 2 - 2, '#7ae0dc', 7);
      for (let d = (a.t * 420) % 22; d < L; d += 22) {
        P.line(
          x + cos(an) * d,
          y + sin(an) * d - 2,
          x + cos(an) * min(L, d + 11),
          y + sin(an) * min(L, d + 11) - 2,
          '#fff',
          3,
        );
      }
      for (let i = 0; i < 7; i++) {
        const u = a.t * 9 + i * 2.3;
        const r = 7 + 9 * abs(sin(u));
        P.disc(X + cos(u * 1.3) * r, Y + sin(u) * r, 3 + (i % 3), i & 1 ? '#7ae0dc' : '#ffffff');
      }
      if (G.frame % 2 === 0) {
        G.part({
          x: X,
          y: Y,
          vx: -cos(an) * 60 + Math.random() * 80 - 40,
          vy: -40 - Math.random() * 40,
          life: 0.5,
          col: '#c8fff0',
          size: 2,
          grav: 160,
        });
      }
    },
  };
  const SL = {
    *walk(e, s) {
      G.setAnim(e, 0);
      yield s;
    },
    // 1. Anchor away. The chain hurts too; it comes back the way it went — or sweeps
    *hurl(e, ph) {
      for (let i = 0; i < 2; i++) {
        yield* SL.walk(e, 0.8);
        lookAt(e);
        const a = G.r2(G.ai.aim(e, 0.25));
        const D = i ? 0.7 : 0.95;
        const sw = ph ? (G.R.chance(0.5) ? 1 : -1) * 1.5 : 0;
        const q = rm(e);
        let L = 60;
        while (L < 230 && G.inRoom(q.r, e.x + cos(a) * (L + 14), e.y + sin(a) * (L + 14), 4)) L += 6;
        G.setAnim(e, 1);
        lane(e, a, L + 12, 22, D, { y: e.y - 4 });
        yield D;
        e.aux = a;
        G.setAnim(e, 10);
        const T0 = 0.22;
        const S = sw ? 1.25 : 0.55;
        const B = ph === 2 && i ? 0.5 : 0.95;
        act(e, 'lash', {
          x: e.x,
          y: e.y - 4,
          a,
          len: L,
          out: T0,
          stay: S,
          back: B,
          sw,
          st: 0.95,
          w: 6,
          head: 14,
          skin: 'anchor',
          dur: T0 + S + B,
          sfx: 'heavySlash',
        });
        yield T0;
        const hx = e.x + cos(a) * L;
        const hy = e.y + sin(a) * L;
        G.castFx('f1_quake', hx, hy, { n: 7, c: ['#7ad8cc', '#fff'] });
        G.castSfx('stomp', hx, hy);
        yield S;
        if (ph === 2 && i) {
          const b = a + sw;
          const z = keep(e, e.x + cos(b) * (L - 30), e.y + sin(b) * (L - 30), 34);
          act(e, 'body', { r: 27, dur: B, oy: 4 });
          G.castSfx('gear', e.x, e.y);
          yield* runTo(e, z.x, z.y, B);
          quake(e, { c: ['#7ad8cc', '#fff'], n: 9 });
          wave(e, { r0: 34, v: 130, dur: 0.9 });
          yield 1.3;
        } else {
          yield B;
          if (!i) yield* SL.walk(e, 0.7);
        }
      }
      yield 0.7;
    },
    // 2. The hose: leans into it and turns slowly. Charges bob about for it to push you into
    *hose(e, ph) {
      yield* SL.toss(e, 3 + ph);
      lookAt(e);
      const k = e.data;
      k.ha = e.aux = G.r2(G.ai.aim(e));
      G.setAnim(e, 8);
      const D = 3 + ph * 0.5;
      act(e, 'hose', { len: 330, tw: 0.8, dur: 0.8 + D, sfx: 'steam' });
      yield 0.8;
      G.setAnim(e, 9);
      G.castSfx('splash', e.x, e.y);
      let c = 0;
      yield* hold(D, dt => {
        const w = 0.4 + ph * 0.06;
        k.ha = G.turn(k.ha, G.ai.aim(e), w * dt);
        e.aux = G.r2(k.ha);
        const q = keep(e, e.x - cos(e.aux) * 20 * dt, e.y - sin(e.aux) * 20 * dt, 32);
        e.x = q.x;
        e.y = q.y;
        c += dt;
        if (c > 0.5) {
          c = 0;
          G.castSfx('steam', e.x, e.y);
          G.castFx('f1_step', e.x, e.y + 16, { c: '#7ad8cc' });
        }
      });
      G.setAnim(e, 20);
      yield 1.4;
    },
    *toss(e, n) {
      G.setAnim(e, 3);
      yield 0.45;
      const a = G.ai.aim(e);
      for (let i = 0; i < n; i++) {
        sh(e, {
          k: 'sewers_mine',
          y: e.y - 10,
          a: a + (i - (n - 1) / 2) * 0.62 + G.R.range(-0.1, 0.1),
          s: 124 + (i % 2) * 34,
          acc: -72,
          min: 0,
          life: 2.9 + i * 0.2,
          end: 'ring6',
        });
      }
      G.castSfx('eshootBig', e.x, e.y);
      yield 0.3;
    },
    // 3. The gate gives: one wall of water, one way through. The valves choose which way it comes
    *tide(e, ph) {
      const q = rm(e);
      G.setAnim(e, 6);
      G.castSfx('wind', e.x, e.y);
      yield 0.4;
      for (let i = 0; i < 2 + (ph > 0); i++) {
        const d = ((e.data.dir || 0) + (ph === 2 && i % 2 ? 1 : 0)) % 4;
        const h = d % 2 === 0;
        const lo = h ? q.y0 : q.x0;
        const hi = h ? q.y1 : q.x1;
        const p = tgt(e);
        const near = h ? p.y : p.x;
        const v = 92 + ph * 8;
        const gap = G.clamp(near + G.R.pick([-1, 1]) * G.R.range(50, 100), lo + 62, hi - 62);
        G.setAnim(e, 6);
        act(e, 'tide', {
          d,
          box: boxOf(e),
          v,
          gaps: [gap],
          gw: 25,
          tw: 1.2,
          dur: 1.2 + (h ? q.w : q.h) / v,
          sfx: 'splash',
        });
        yield 0.9;
        yield* SL.stomps(e, ph, 1 + (ph > 0));
        yield* SL.walk(e, 0.9);
      }
      yield 1.2;
    },
    // 4. Boots
    *stomps(e, ph, n = 3 + ph) {
      for (let i = 0; i < n; i++) {
        const t = tgt(e);
        const a = G.ang(e.x, e.y, t.x, t.y);
        const D = min(52, G.dist(e.x, e.y, t.x, t.y));
        const p = keep(e, e.x + cos(a) * D, e.y + sin(a) * D, 32);
        const W1 = i ? 0.52 : 0.7;
        e.face = cos(a) > 0 ? 1 : -1;
        G.setAnim(e, 3);
        st(e, {
          shape: 'circle',
          x: p.x,
          y: p.y + 10,
          r: 37,
          delay: W1,
          style: 'blast',
          color: '#7ad8cc',
          quiet: 1,
          kb: 140,
        });
        yield W1 - 0.24;
        yield* runTo(e, p.x, p.y, 0.24);
        G.setAnim(e, 0);
        quake(e, { n: 8, c: ['#7ad8cc', '#fff'] });
        if (i === n - 1) wave(e, { r0: 34, v: 125, dur: 1.1 });
        yield 0.16;
      }
      yield n > 2 ? 1.2 : 0.2;
    },
    // 5. Tears the wheel off its valve and bowls it
    *wheel(e, ph) {
      const q = rm(e);
      const o = objsOf(e)
        .filter(v => !v.s.g)
        .sort((a, b) => G.dist(a.x, a.y, e.x, e.y) - G.dist(b.x, b.y, e.x, e.y))[0];
      if (!o) return;
      const z = keep(e, o.x + (o.x < q.cx ? 34 : o.x > q.cx + 20 ? -34 : 0), o.y + (abs(o.x - q.cx) < 20 ? 30 : 4), 30);
      e.data.tx = null;
      G.setAnim(e, 0);
      yield* runTo(e, z.x, z.y, G.clamp(G.dist(e.x, e.y, z.x, z.y) / 105, 0.3, 2.4));
      G.setAnim(e, 3);
      G.castSfx('gear', o.x, o.y);
      yield 0.45;
      G.setObj(o, { w: 1 });
      for (let i = 0; i < 2 + (ph > 1); i++) {
        G.setAnim(e, 1);
        const a = G.r2(G.ai.aim(e, 0.25));
        lane(e, a, 170, 28, 0.7);
        yield 0.7;
        e.aux = a;
        G.setAnim(e, 10);
        act(e, 'roller', {
          spr: 'sewers_wheel',
          x: e.x + cos(a) * 24,
          y: e.y + sin(a) * 20,
          a,
          v: 172,
          dur: 4,
          box: boxOf(e),
          sfx: 'gear',
        });
        yield 0.4;
        yield* SL.walk(e, 1);
      }
      yield* SL.stomps(e, ph, 2);
      yield 0.8;
      if (G.obj(o.id)) {
        G.setObj(o, { w: 0 });
        G.castSfx('gear', o.x, o.y);
      }
    },
  };
  G.rpc.f1_spin = (sid, w) => {
    const s = G.strikes.find(q => q.sid === sid);
    if (s) s.spin = w;
  };
  G.paint('sewers_wheel', 33, 33, 1, px => {
    px.disc(16, 16, 15.6, '#6a4418');
    px.disc(16, 16, 14.4, '#e8b84c');
    px.disc(15, 15, 13, '#ffe08a');
    px.disc(16, 16, 11, '#a8481a');
    px.disc(16, 16, 10, '#14302e');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      px.line(16, 16, 16 + cos(a) * 12, 16 + sin(a) * 12, '#b07a2c', 4);
      px.line(16, 15, 16 + cos(a) * 12, 15 + sin(a) * 12, '#ffd86a', 2);
    }
    px.disc(16, 16, 4, '#b07a2c');
    px.disc(15, 15, 2.6, '#fff0a8');
  });
  bossDef('sewers_sluice', {
    name: 'The Drowned Warden',
    title: 'Who Shut the Gate',
    hp: 1300,
    speed: 30,
    r: 20,
    sh: 18,
    color: '#e8b84c',
    phases: [0.66, 0.33],
    rest: [1.6, 1.2, 0.9],
    draw: drawDame,
    prowl: (e, s) => SL.walk(e, s),
    attacks: [
      [SL.hurl, SL.tide, SL.stomps, SL.wheel],
      [SL.hose, SL.hurl, SL.wheel, SL.tide, SL.stomps],
      [SL.hurl, SL.hose, SL.tide, SL.wheel, SL.stomps],
    ],
    setup(e) {
      e.anim = 5;
      e.data.pr = 0;
    },
    tick(e, dt) {
      const k = e.data;
      if (!k.ready || k.stag || e.flags & INV) return;
      const was = k.pr;
      if (e.anim !== 0 && e.anim !== 20 && !k.blowing) k.pr += dt * (0.07 + k.phase * 0.012);
      if (was < 0.7 && k.pr >= 0.7) {
        glowValve(e, G.R.pick(objsOf(e).filter(o => o.s.d !== k.dir && !o.s.w)));
        G.castSfx('steam', e.x, e.y);
      }
      k.pr = min(1, k.pr);
      e.aux2 = k.phase + min(0.98, G.r2(k.pr));
      if (e.anim === 0) {
        const s = max(0, sin(e.t * 5));
        const p = tgt(e);
        const D = G.ai.dist(e);
        const a = G.ang(e.x, e.y, p.x, p.y - 14);
        if (D > 46) {
          e.x += cos(a) * s * 86 * dt;
          e.y += sin(a) * s * 86 * dt;
          const q = keep(e, e.x, e.y, 30);
          e.x = q.x;
          e.y = q.y;
          if (abs(cos(a)) > 0.2) e.face = cos(a) > 0 ? 1 : -1;
        }
        if (s === 0 && k.st) {
          k.st = 0;
          G.castFx('f1_step', e.x, e.y + 16, { c: '#7ad8cc' });
          G.castSfx('push', e.x, e.y);
        } else if (s > 0.5) k.st = 1;
      }
      if (k.pr >= 1 && !k.blowing && !Object.values(HOLDS).length) {
        k.blowing = true;
        clearActs(e);
        G.strikes.filter(s => s.team === 'e').forEach(s => G.stopStrike(s.sid));
        for (const o of objsOf(e)) {
          if (o.s.w) G.setObj(o, { w: 0 });
        }
        G.setBrain(
          e,
          (function* () {
            G.setAnim(e, 7);
            G.castSfx('laserCharge', e.x, e.y);
            yield 0.8;
            for (let i = 0; i < 3; i++) {
              G.castSfx('steam', e.x, e.y);
              G.castFx('f1_puff', e.x, e.y - 10, { n: 30, s: 140, c: ['#fff', '#c8fff0'] });
              wave(e, { r0: 26, v: 128, dur: 1.5, gw: 0.42 });
              k.pr = max(0.02, 0.66 - i * 0.3);
              if (!i) glowValve(e, null);
              yield 0.75;
            }
            k.pr = 0;
            k.blowing = false;
            yield 0.8;
          })(),
        );
      }
    },
    reset(e) {
      const k = e.data;
      k.pr = 0;
      k.blowing = false;
      e.aux2 = floor(e.aux2 + 0.001);
      glowValve(e, null);
      for (const o of objsOf(e)) {
        if (o.s.w) G.setObj(o, { w: 0 });
      }
    },
    onHurt(e, dmg) {
      if (!e.data.stag && e.data.pr >= 0.7) {
        if (G.R.chance(0.35)) G.castSfx('clink', e.x, e.y);
        return dmg * 0.6;
      }
    },
    *intro(e) {
      const q = rm(e);
      e.data.obs = [];
      yield 0.7;
      for (const [x, y, d] of [
        [q.x0 + 44, q.cy, 0],
        [q.x1 - 44, q.cy, 2],
        [q.cx, q.y0 + 46, 1],
      ]) {
        const o = G.addObj('sewers_sluicevalve', x, y, { d, on: 0, g: 0 }, e.room);
        o.own = e;
        e.data.obs.push(o.id);
        G.castFx('f1_puff', x, y);
        G.castSfx('gear', x, y);
        yield 0.3;
      }
      G.setAnim(e, 6);
      yield 1.4;
      G.castSfx('bossRoar', e.x, e.y);
      flood(e, 0);
      setFlow(e, 0);
      yield 0.9;
    },
    *trans(e, ph) {
      G.setAnim(e, 5);
      yield 1.2;
      G.setAnim(e, 6);
      G.castSfx('bossRoar', e.x, e.y);
      quake(e, { n: 10, c: ['#7ad8cc', '#fff'] });
      e.aux2 = ph;
      arena.undo(e);
      flood(e, ph);
      setFlow(e, e.data.dir || 0);
      G.castFx('f1_ring', e.x, e.y, { r: 180, l: 0.7, c: '#8ffff0', w: 3 });
      yield 0.9;
    },
    fin(e) {
      dropObs(e, ['#e8b84c', '#7e6a46', '#8ffff0']);
    },
  });
  function flood(e, ph) {
    const q = rm(e);
    const l = [];
    const cy = floor(q.cy / 16);
    const cx = floor(q.cx / 16);
    for (let y = q.r.y; y < q.r.y + q.r.h; y++) {
      for (let x = q.r.x; x < q.r.x + q.r.w; x++) {
        const dy = abs(y + 0.5 - cy);
        const dx = abs(x + 0.5 - cx);
        if (
          ph === 0
            ? dy > 3 && dy < 6
            : ph === 1
              ? (dy > 3 && dy < 6) || (dx > 5 && dx < 8)
              : dy < 3 || (dx > 8 && dx < 11)
        ) {
          l.push([x, y]);
        }
      }
    }
    arena.set(e, l, T.SPEC);
  }

  // used by the other files of this group
  Object.assign(kit, { chain });
}

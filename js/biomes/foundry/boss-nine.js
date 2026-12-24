// Clockwork Foundry — boss: foundry_nine.
'use strict';
{
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const {
    HALF,
    ball,
    box,
    during,
    room,
    inside,
    bs,
    bossOver,
    bag,
    inv,
    kind,
    glowList,
    soft,
    ev,
    SRC,
    shoot,
    ACT,
    act,
    endAct,
    lst,
    tellRing,
    inReach,
    hold,
    tally,
    lead,
    stagger,
    daze,
    phase,
  } = kit;
  const shared = G.kits.foundry;
  const { BR } = shared;

  const IR = ['#1e2226', '#3b444a', '#66757a', '#b4c8c8'];

  // ---- second boss: Engine Nine ----
  const BK = ['#12141a', '#282c38', '#495266', '#93a2ba'];
  const CR = ['#3c0f18', '#7c2230', '#b83c44', '#f09080'];
  const NINE9 = (px, x, y) => {
    px.disc(x, y, 5, '#6e3d18');
    px.disc(x, y, 4, '#e8b04a');
    px(x - 2, y - 3, 4, 1, '#4a1a10');
    px(x - 2, y - 2, 1, 2, '#4a1a10');
    px(x + 1, y - 3, 1, 6, '#4a1a10');
    px(x - 2, y, 4, 1, '#4a1a10');
    px(x - 2, y + 2, 4, 1, '#4a1a10');
  };
  const lampEye = (px, x, y, r, lid) => {
    px.disc(x, y, r + 1.4, '#6e3d18');
    px.disc(x, y, r, lid > 1 ? '#5a4030' : '#ffd77a');
    if (lid < 2) px.disc(x - 1, y, r * 0.5, '#fffbe0');
    if (lid) {
      px(x - r, y - r, r * 2, lid > 1 ? r * 1.6 : r * 0.9, '#3b444a');
      px(x - r, y - r + (lid > 1 ? r * 1.6 : r * 0.9), r * 2, 1, '#66757a');
    }
  };
  const loco = (px, o) => {
    const f = o.f || 0;
    const b = o.b || 0;
    px(8, 41, 86, 5, BK[0]);
    px(8, 41, 86, 1, BK[2]);
    for (let y = 0; y < 24; y++) {
      px(32, 18 + y + b, 56, 1, y < 2 ? BK[2] : y < 5 ? BK[3] : y < 9 ? BK[2] : y < 17 ? BK[1] : BK[0]);
    }
    for (const x of [46, 60, 74]) {
      px(x, 18 + b, 3, 24, '#b8782a');
      px(x, 20 + b, 3, 5, '#fff0b0');
      px(x, 36 + b, 3, 6, '#6e3d18');
    }
    px.ell(89, 30 + b, 6, 12, BK[0]);
    px.ell(88, 29 + b, 5, 11, BK[1]);
    px(80, 3 + b, 9, 16, BK[1]);
    px(80, 3 + b, 3, 16, BK[2]);
    px(77, 1 + b, 15, 4, BK[1]);
    px(77, 1 + b, 15, 1, BK[3]);
    ball(px, 66, 15 + b, 6, 6, BR);
    px(52, 11 + b, 2, 7, '#e8b04a');
    px(50, 10 + b, 6, 2, '#fff0b0');
    box(px, 5, 8 + b, 28, 35, CR);
    px(1, 4 + b, 36, 5, BK[1]);
    px(1, 4 + b, 36, 1, BK[3]);
    px(6, 24 + b, 26, 2, '#e8b04a');
    for (const x of [9, 21]) {
      px(x - 1, 11 + b, 10, 12, '#3c0f18');
      px(x, 12 + b, 8, 10, '#ffb84a');
      px(x, 12 + b, 8, 3, '#ffe0a0');
      px(x + 3, 12 + b, 1, 10, '#3c0f18');
    } // lit cab, nobody in it
    if (o.door) {
      px(12, 26 + b, 14, 17, '#3c0f18');
      px(14, 27 + b, 10, 16, '#ffcf70');
      px(14, 27 + b, 10, 5, '#fff4c8');
      px(10, 26 + b, 3, 17, CR[1]);
      px(25, 26 + b, 3, 17, CR[1]);
      px(12, 44, 14, 2, '#e8b04a');
      px(13, 48, 12, 2, '#b8782a');
    } else {
      NINE9(px, 19, 33 + b);
    }
    if (o.hatch) {
      px(36, 21 + b, 9, 4, '#e8b04a');
      px(34, 26 + b, 13, 14, '#3a0c06');
      px(35, 27 + b, 11, 12, '#ff6a1a');
      px(37, 29 + b, 7, 9, '#ffc04a');
      px(38, 31 + b, 2, 2, '#fff8d0');
      px(41, 31 + b, 2, 2, '#fff8d0');
      px(39, 33 + b, 3, 3, '#fff8d0');
    } else {
      box(px, 35, 27 + b, 10, 12, IR);
      for (let i = 0; i < 3; i++) px(37, 29 + i * 3 + b, 6, 1, '#ff8a2a');
    }
    const wheel = (x, y, r) => {
      px.disc(x, y, r, BK[0]);
      px.disc(x, y, r - 1, CR[1]);
      px.disc(x, y, r - 2.6, BK[0]);
      for (let i = 0; i < 3; i++) {
        const a = (f / 4) * HALF * 1.33 + (i * PI) / 3;
        px.line(
          x - Math.cos(a) * (r - 2),
          y - Math.sin(a) * (r - 2),
          x + Math.cos(a) * (r - 2),
          y + Math.sin(a) * (r - 2),
          CR[2],
        );
      }
      px.disc(x, y, 1.6, '#e8b04a');
    };
    for (const x of [20, 38, 56]) wheel(x, 48, 8);
    wheel(74, 51, 5);
    wheel(86, 51, 5);
    const ra = (f / 4) * TAU;
    const rx = Math.cos(ra) * 4;
    const ry = Math.sin(ra) * 4;
    px(18 + rx, 47 + ry, 42, 2, '#b4c8c8');
    px(56 + rx, 45 + ry * 0.5, 20, 2, '#66757a');
    for (let i = 0; i < 9; i++) px(92 + i * 1.1, 44 + i, 2, 12 - i, i % 2 ? '#b8782a' : '#6e3d18');
    lampEye(px, 93, 21 + b, 4, o.lid);
  };

  const LO = { ox: 53, oy: 45 };
  G.paint('foundry_nine_door', 104, 58, 1, px => loco(px, { lid: 1, door: 1 }), LO);

  G.paint(
    'foundry_railspr',
    480,
    22,
    1,
    px => {
      for (let x = 2; x < 480; x += 12) {
        px(x, 1, 6, 20, '#3a2416');
        px(x, 1, 6, 1, '#5e3c22');
        px(x + 5, 1, 1, 20, '#22140c');
      }
      for (const y of [4, 15]) {
        px(0, y, 480, 3, '#4a565c');
        px(0, y, 480, 1, '#9ab0b4');
        px(0, y + 2, 480, 1, '#1e2226');
      }
    },
    { outline: false },
  );
  G.paint('foundry_bufferspr', 24, 34, 2, (px, f) => {
    box(px, 8, 2, 12, 30, IR);
    for (let i = 0; i < 5; i++) px(8, 3 + i * 6, 12, 3, i % 2 ? '#ffc04a' : '#d8402a');
    for (const y of [7, 25]) {
      px(2, y - 2, 7, 5, '#66757a');
      px(1, y - 3, 3, 7, '#b4c8c8');
    }
    px.disc(14, 16, 4, '#3a0c06');
    px.disc(14, 16, 3, f ? '#ff5a3a' : '#8a2018');
    if (f) px(13, 14, 2, 1, '#fff');
  });
  G.objTypes.foundry_rail = { r: 1, draw() {}, flat: true }; // drawn by drawRails: one object per track. s: {v, len, hot, buf(-1|0|1 end)}
  const drawRails = c => {
    for (const o of G.objs) {
      if (o.type !== 'foundry_rail') continue;
      const s = o.s;
      const L = s.len;
      const im = G.sprites.foundry_railspr.frames[0];
      const k = Math.min(1, o.t / 0.6);
      c.save();
      c.translate(Math.round(o.x), Math.round(o.y));
      if (s.v) c.rotate(HALF);
      const w = Math.round(L * k);
      c.drawImage(im, 0, 0, w, 22, -L / 2, -11, w, 22);
      if (s.hot) {
        c.globalAlpha = 0.55 + 0.35 * Math.sin(G.time * 18);
        c.fillStyle = '#ffb02a';
        c.fillRect(-L / 2, -7, L, 3);
        c.fillRect(-L / 2, 4, L, 3);
        c.globalAlpha = 0.9;
        c.fillStyle = '#fff0b0';
        for (let i = 0; i < L / 32; i++) {
          const q = ((i * 32 + G.time * 120) % L) * s.hot - (L / 2) * s.hot;
          for (let j = 0; j < 4; j++) {
            c.fillRect(Math.round(q - j * s.hot), -1 - j, 2, 1);
            c.fillRect(Math.round(q - j * s.hot), j, 2, 1);
          }
        }
      }
      c.restore();
      if (s.buf) {
        const bx = s.v ? 0 : s.buf * (L / 2 - 9);
        const by = s.v ? s.buf * (L / 2 - 9) : 0;
        G.draw(c, 'foundry_bufferspr', G.time * 3, o.x + bx, o.y + by, {
          rot: s.v ? s.buf * HALF : s.buf < 0 ? PI : 0,
        });
      }
    }
  };
  kind(
    'foundry_ember',
    11,
    11,
    2,
    (px, f) => {
      px.disc(5.5, 5.5, 5, DARK);
      px.disc(5.5, 5.5, 4, '#ff4a1a');
      px.disc(5.5 - f * 0.5, 5, 2.6, '#ffb03a');
      px(4, 3 + f, 2, 2, '#fff8d0');
    },
    { r: 3, fps: 9 },
  );
  SRC.foundry_ember = 'a spark from the wheels';
  // rolling stock
  G.paint(
    'foundry_wagon_h',
    66,
    42,
    2,
    (px, f) => {
      for (let i = 0; i < 9; i++) ball(px, 9 + i * 6, 9 + (i % 3), 5, 5, BK);
      for (let i = 0; i < 5; i++) px(12 + i * 10, 6 + (i % 2) * 2, 2, 1, '#ff8a2a');
      for (let y = 0; y < 20; y++) {
        const w = 31 - Math.max(0, y - 9) * 0.6;
        px(33 - w, 11 + y, w * 2, 1, y < 2 ? IR[3] : y < 9 ? CR[1] : y < 15 ? CR[1] : CR[0]);
      }
      px(4, 18, 58, 2, '#e8b04a');
      for (const x of [14, 32, 50]) px(x, 13, 2, 17, CR[2]);
      px(28, 21, 10, 6, '#e8d4a0');
      px(30, 23, 6, 1, '#7a2230');
      px(5, 31, 56, 3, BK[2]);
      px(0, 31, 5, 3, '#66757a');
      px(61, 31, 5, 3, '#66757a');
      for (const x of [16, 50]) {
        px.disc(x, 36, 5, BK[0]);
        px.disc(x, 36, 4, CR[1]);
        if (f) {
          px.line(x - 3, 36, x + 3, 36, CR[3]);
        } else {
          px.line(x, 33, x, 39, CR[3]);
        }
        px.disc(x, 36, 1.4, '#e8b04a');
      }
    },
    { ox: 34, oy: 32 },
  );
  G.paint(
    'foundry_wagon_v',
    42,
    50,
    2,
    (px, f) => {
      for (let i = 0; i < 6; i++) ball(px, 9 + i * 5, 9 + (i % 2) * 2, 5, 5, BK);
      px(16, 7, 2, 1, '#ff8a2a');
      box(px, 3, 12, 36, 24, CR);
      px(3, 20, 36, 2, '#e8b04a');
      px(12, 13, 2, 22, CR[2]);
      px(28, 13, 2, 22, CR[2]);
      px(16, 24, 10, 7, '#e8d4a0');
      px(18, 26, 6, 1, '#7a2230');
      px(2, 36, 38, 4, BK[2]);
      for (const x of [6, 30]) {
        px(x, 39, 6, 9, BK[0]);
        px(x, 40 + f * 4, 6, 2, CR[2]);
      }
    },
    { ox: 22, oy: 38 },
  );
  /** a loose wagon trundling up and down one track: a wall with somewhere to be */
  const wagPos = a => {
    const L = a.hi - a.lo;
    let q = (a.p0 - a.lo + a.t * a.sp * a.dir) % (2 * L);
    if (q < 0) q += 2 * L;
    return [a.lo + (q > L ? 2 * L - q : q), q > L ? -1 : 1];
  };
  ACT.wagon = {
    init(a) {
      a.s = lst(a, {
        shape: 'rect',
        x: 0,
        y: 0,
        ang: 0,
        len: a.v ? 32 : 58,
        w: a.v ? 34 : 20,
        active: 99,
        tick: 0.9,
        kb: 220,
        src: 'a loose wagon',
      });
    },
    step(a) {
      const [q] = wagPos(a);
      a.s.x = a.x = a.v ? a.c : q;
      a.s.y = a.y = a.v ? q : a.c;
    },
    end(a) {
      G.fx('foundry_steam', a.x, a.y, { n: 8, r: 30 });
      G.fx('foundry_cogs', a.x, a.y);
    },
    over(c, a, px) {
      const blink = a.dur - a.t < 1.2 && G.frame % 8 < 4;
      px.ell(a.x, a.y + 7, a.v ? 20 : 33, 7, 'rgba(0,0,0,.4)');
      G.draw(c, a.v ? 'foundry_wagon_v' : 'foundry_wagon_h', a.t * 5, a.x, a.y, blink ? { alpha: 0.5 } : null);
    },
  };
  ACT.freight = {
    step(a) {
      const e = G.enemy(a.eid);
      if (!e || e.flags & 32) return;
      a.on = 1;
      if (!a.C) {
        a.C = Array.from({ length: a.n }, () =>
          lst(a, {
            shape: 'rect',
            x: -99,
            y: -99,
            ang: 0,
            len: a.v ? 40 : 60,
            w: a.v ? 34 : 22,
            active: 99,
            tick: 0.9,
            kb: 200,
            src: 'a coal wagon',
          }),
        );
      }
      a.C.forEach((s, i) => {
        const g = (a.v ? 56 : 82) + i * (a.v ? 46 : 66);
        s.x = e.x - (a.v ? 0 : a.dir * g);
        s.y = e.y - (a.v ? a.dir * g : 0);
      });
    },
    over(c, a, px) {
      if (!a.C || !a.on) return;
      const e = G.enemy(a.eid);
      const r = e && e.room && e.room.w ? e.room : G.roomAt(G.cam.x, G.cam.y);
      if (r) {
        c.beginPath();
        c.rect(r.x * 16, r.y * 16 - 20, r.w * 16, r.h * 16 + 20);
        c.clip();
      }
      for (const s of a.C) {
        px.ell(s.x, s.y + 7, a.v ? 20 : 33, 7, 'rgba(0,0,0,.4)');
        G.draw(c, a.v ? 'foundry_wagon_v' : 'foundry_wagon_h', a.t * 14, s.x, s.y + Math.sin(a.t * 30 + s.x) * 0.6);
      }
    },
  };
  /** whistle: it breathes in, then a wall of steam shoves everyone away from it. Harmless by itself; mind what is behind you */
  ACT.steam = {
    dur: 2,
    step(a, dt) {
      const e = G.enemy(a.eid);
      if (!e) return;
      if (a.t > 0.8 && !a.q) {
        a.q = 1;
        G.sfx('steam', e.x, e.y);
        G.shake(6);
      }
      if (a.t < 0.8 || a.t > 1.75) return;
      for (const p of G.locals()) {
        const d = G.dist(p.x, p.y, e.x, e.y);
        if (d < a.r && !p.downed && !(p.dashT > 0)) {
          const g = G.ang(e.x, e.y, p.x, p.y);
          const v = 90 + 170 * (1 - d / a.r);
          G.move(p, Math.cos(g) * v * dt, Math.sin(g) * v * dt, 4, false);
        }
      }
      if (G.frame % 2 === 0) {
        const g = Math.random() * TAU;
        G.part({
          x: e.x + Math.cos(g) * 30,
          y: e.y - 6 + Math.sin(g) * 18,
          vx: Math.cos(g) * 260,
          vy: Math.sin(g) * 260,
          life: 0.7,
          shape: 'spr',
          spr: 'foundry_puff',
          f: (Math.random() * 3) | 0,
          drag: 1,
        });
      }
    },
    under(c, a, px) {
      const e = G.enemy(a.eid);
      if (!e) return;
      if (a.t < 0.8) {
        c.globalAlpha = 0.5;
        c.strokeStyle = '#eaf4f4';
        for (let i = 0; i < 3; i++) {
          const k = 1 - ((a.t * 1.6 + i / 3) % 1);
          c.beginPath();
          c.arc(e.x, e.y, 20 + k * (a.r - 20), 0, TAU);
          c.stroke();
        }
      } else {
        for (let i = 0; i < 26; i++) {
          const g = (i / 26) * TAU + Math.floor(a.t * 10) * 0.3;
          const k = (a.t * 2.4 + i * 0.37) % 1;
          const r0 = 30 + k * a.r * 0.8;
          c.globalAlpha = 0.6 * (1 - k);
          px.line(
            e.x + Math.cos(g) * r0,
            e.y + Math.sin(g) * r0,
            e.x + Math.cos(g) * (r0 + 18),
            e.y + Math.sin(g) * (r0 + 18),
            '#ffffff',
            2,
          );
        }
      }
    },
  };
  const doorOf = e => ({ x: e.x - e.face * 34, y: e.y + 9 });
  /** ALL ABOARD: a kind yellow light and a gentle pull toward the open door */
  ACT.board = {
    step(a, dt) {
      const e = G.enemy(a.eid);
      if (!e || a.t < 0.5) return;
      const d0 = doorOf(e);
      for (const p of G.locals()) {
        const d = G.dist(p.x, p.y, d0.x, d0.y);
        if (d < a.r && d > 6 && !p.downed && !(p.dashT > 0) && !p.rooted) {
          const v = 34 + 40 * Math.min(1, a.t / 2);
          G.move(p, ((d0.x - p.x) / d) * v * dt, ((d0.y - p.y) / d) * v * dt, 4, false);
        }
      }
    },
    under(c, a, px) {
      const e = G.enemy(a.eid);
      if (!e) return;
      const d = doorOf(e);
      const k = Math.min(1, a.t * 2, (a.dur - a.t) * 3);
      c.fillStyle = '#ffd77a';
      for (let i = 0; i < a.r; i += 2) {
        c.globalAlpha = 0.26 * k * (1 - i / a.r);
        const w = 16 + i * 1.25;
        c.fillRect(Math.round(d.x - w / 2), Math.round(d.y + i * 0.8), Math.round(w), 2);
      }
      c.globalAlpha = 0.8 * k;
      for (let i = 0; i < 16; i++) {
        const g = i * 2.4;
        const q = 1 - ((a.t * 0.7 + i / 16) % 1);
        const x = d.x + Math.cos(g) * q * a.r;
        const y = d.y + Math.abs(Math.sin(g)) * q * a.r * 0.8;
        px(x, y, 2, 2, '#fff0b0');
      }
      c.globalAlpha = k;
      tellRing(c, d.x, d.y, 17, 0.5 + 0.5 * Math.sin(G.time * 6), 0.6);
    },
  };
  G.enemies.foundry_nine = {
    name: 'Engine Nine',
    title: 'The Iron That Will Not Stop',
    floor: 2,
    boss: true,
    hp: 700,
    touch: 0,
    speed: 0,
    r: 23,
    cost: 99,
    anchored: true,
    heavy: true,
    fly: true,
    color: '#b83c44',
    noShadow: true,
    zoff: 8,
    // anim 0/5 standing, 1 running, 2 doors open, 3 whistle, 4 staggered, 6 running backwards, 7 shovelling run. aux 0 side-on, 1 toward you, 2 away
    draw(c, e, o) {
      const a = e.anim;
      const px = G.pen(c);
      const v = e.aux;
      const run = a === 1 || a === 6 || a === 7;
      const swell = a === 3 ? Math.min(1, e.at / 0.8) * (e.at < 0.8 ? 1 : 0.2) : 0;
      const x = e.x + (a === 4 && e.at < 0.4 ? Math.sin(e.at * 90) * 3 : swell ? Math.sin(G.time * 70) * swell * 2 : 0);
      const y = e.y;
      const r = e.room && e.room.w ? e.room : G.roomAt(e.x, e.y);
      c.save();
      if (r && r.w) {
        c.beginPath();
        c.rect(r.x * 16, r.y * 16 - 24, r.w * 16, r.h * 16 + 24);
        c.clip();
      }
      if (v) {
        px.ell(x, y + 8, 24, 9, 'rgba(0,0,0,.45)');
      } else {
        px.ell(x, y + 9, 52, 8, 'rgba(0,0,0,.45)');
      }
      const m = {
        sx: 1 + swell * 0.07,
        sy: 1 + swell * 0.1,
        rot: a === 4 && !v ? e.face * 0.1 * Math.min(1, e.at * 5) : 0,
      };
      const up = a === 6 ? (v === 1 ? 2 : 1) : v;
      if (v) {
        soft(
          c,
          up === 2 ? 'foundry_nine_u' : a === 4 ? 'foundry_nine_dopen' : 'foundry_nine_d',
          e.at * (run ? 16 : 3),
          x,
          y,
          o,
          { ...m, rot: 0, flip: false },
        );
      } else {
        soft(
          c,
          a === 4 || a === 7
            ? 'foundry_nine_open'
            : a === 2
              ? 'foundry_nine_door'
              : run
                ? 'foundry_nine_h'
                : 'foundry_nine_stop',
          a === 7 ? e.at * 14 : (a === 6 ? -1 : 1) * e.at * (run ? 26 : 4) + 400,
          x,
          y,
          o,
          m,
        );
      }
      c.restore();
      const fx = v ? x : x + e.face * 31;
      const fy = y - (v ? 48 : 46);
      if (ev(run ? 2 : 14)) G.fx('foundry_steam', fx, fy, { n: 1, r: run ? 10 : 4, up: run ? 20 : 26 });
      if (a === 6 && ev(2)) G.fx('foundry_cogs', x, y + 8, { n: 2 });
      if (a === 4) {
        daze(px, x, y - 52, e.at);
        if (ev(5)) G.fx('foundry_cogs', x - e.face * 13, y - 8, { n: 2 });
      }
      if (a === 2 && e.at > 1.1 && !kit.grabs.length) {
        G.text(c, '. . .'.slice(0, 1 + Math.floor((e.at - 1.1) * 4)), x - e.face * 34, y - 58, '#ffe0a0', 'c');
      } // holds the door. No one ever boards.
    },
    onHurt(e, d, pid) {
      tally(e, d, pid);
      return e.anim === 4 ? d * 1.5 : undefined;
    },
    onDeath(e) {
      bossOver(e);
      for (const o of G.objs.filter(o => o.type === 'foundry_rail')) G.delObj(o);
    },
    *brain(e) {
      const A = room(e);
      const d = e.data;
      const OX = Math.min(150, A.w / 2 - 70);
      const OY = Math.min(104, A.h / 2 - 52);
      const R = () => G.objs.filter(o => o.type === 'foundry_rail');
      const hide = on => {
        if (on) {
          e.flags |= 32;
        } else {
          e.flags &= ~32;
        }
      };
      const pose = (v, dir) => {
        e.aux = v ? (dir > 0 ? 1 : 2) : 0;
        if (!v) e.face = dir;
      };
      const at = (rail, q) => {
        e.x = G.clamp(rail.s.v ? rail.x : rail.x + q, A.x0 - 12, A.x1 + 12);
        e.y = G.clamp(rail.s.v ? rail.y + q : rail.y, A.y0 - 12, A.y1 + 12);
      };
      const busy = o => (d.wag || []).some(w => w.id === o.id && w.until > e.t);
      const hot = (o, h, off) => {
        G.setObj(o, { hot: h });
        if (off)
          G.start(
            (function* () {
              yield off;
              if (G.obj(o.id)) G.setObj(o, { hot: 0 });
            })(),
          );
      };
      const buffers = () => {
        G.R.shuffle(R().filter(o => !busy(o))).forEach((o, i) => {
          const buf = i < 2 ? G.R.pick([-1, 1]) : 0;
          if (o.s.buf !== buf) G.setObj(o, { buf });
        });
        G.castSfx('doorLock', A.cx, A.cy);
      };
      const body = (v, T = 99) =>
        bs(e, {
          shape: 'rect',
          x: e.x,
          y: e.y,
          ang: v ? HALF : 0,
          len: v ? 46 : 92,
          w: v ? 38 : 28,
          delay: 0,
          active: T,
          tick: 0.9,
          dmg: 1,
          style: 'none',
          follow: e.id,
          kb: 200,
          src: 'Engine Nine',
        });
      /** one crossing at speed; the points for the next track are thrown while it is still running. true = met a buffer stop */
      const cross = function* (rail, dir, o = {}) {
        const L = rail.s.len;
        const sp = o.sp || 330;
        const buf = rail.s.buf === dir;
        const end = L / 2 - (buf ? 52 : -40);
        const v = rail.s.v;
        const h = v ? HALF : 0;
        if (!o.lit) {
          hot(rail, dir);
          G.castSfx('steam', rail.x, rail.y);
        }
        bs(e, {
          shape: 'line',
          x: v ? rail.x : rail.x - (dir * L) / 2,
          y: v ? rail.y - (dir * L) / 2 : rail.y,
          ang: dir > 0 ? h : h + PI,
          len: L,
          w: v ? 40 : 34,
          delay: o.warn || 1,
          active: 0.05,
          dmg: 0,
          style: 'slash',
        });
        yield o.warn || 1;
        let q = -L / 2 - 30;
        pose(v, dir);
        at(rail, dir * q);
        hide(false);
        G.setAnim(e, 1);
        G.castSfx('bossRoar', rail.x, rail.y);
        const b = body(v);
        let n = 0;
        let k = 0;
        let fr = o.cars ? act(e, 'freight', { v, dir, n: o.cars, dur: 9 }) : 0;
        let thrown = !o.next;
        while (q < end) {
          const dt = (yield 0) || 0;
          q += sp * dt;
          at(rail, dir * Math.min(q, end));
          if (!thrown && q > -L * 0.1) {
            thrown = 1;
            o.next();
          }
          n -= sp * dt;
          if (!o.cars && n <= 0 && Math.abs(q) < L / 2 - 20) {
            n = 64;
            k++;
            for (const s of [-1, 1]) {
              shoot({
                k: 'foundry_ember',
                x: e.x,
                y: e.y - 2,
                a: (v ? 0 : HALF) + (s > 0 ? 0 : PI) + ((k % 3) - 1) * 0.22,
                s: 45,
                acc: 60,
                max: 104,
                life: 3.4,
              });
            }
          }
          if (fr && q > L * 0.16) {
            // uncoupled: the wagons keep the momentum and the grudge
            endAct(fr);
            fr = 0;
            G.castSfx('clink', e.x, e.y);
            G.castFx('foundry_cogs', e.x, e.y, { n: 16 });
            const g0 = v ? 56 : 82;
            const g = v ? 46 : 66;
            const c0 = v ? rail.y : rail.x;
            for (let i = 0; i < o.cars; i++) {
              act(e, 'wagon', {
                v,
                c: v ? rail.x : rail.y,
                p0: G.clamp((v ? e.y : e.x) - dir * (g0 + i * g), c0 - L / 2 + 30, c0 + L / 2 - 30),
                lo: c0 - L / 2 + 30,
                hi: c0 + L / 2 - 30,
                dir: i % 2 ? -dir : dir,
                sp: 58 + i * 10,
                dur: o.keep || 11,
              });
            }
            (d.wag = d.wag || []).push({ id: rail.id, until: e.t + (o.keep || 11) + 1 });
            if (rail.s.buf) G.setObj(rail, { buf: 0 });
          }
        }
        G.stopStrike(b);
        hot(rail, 0);
        if (buf && rail.s.buf === dir) {
          G.castFx('blast', e.x + (v ? 0 : dir * 44), e.y + (v ? dir * 30 : 0), { r: 34, color: '#ffc04a' });
          G.castFx('foundry_cogs', e.x, e.y, { n: 24 });
          G.castSfx('explode', e.x, e.y);
          for (const u of R()) {
            if (u.s.buf || u.s.hot) G.setObj(u, { buf: 0, hot: 0 });
          }
          yield* stagger(e, 4, 'DERAILED!', 3.6);
          d.wag = [];
          return true;
        }
        hide(true);
        return false;
      };
      const pick = skip => {
        const t = G.R.pick(G.alive()) || { x: A.cx, y: A.cy };
        const L = R()
          .filter(o => o !== skip && !busy(o))
          .sort((a, b) => Math.abs(a.s.v ? t.x - a.x : t.y - a.y) - Math.abs(b.s.v ? t.x - b.x : t.y - b.y));
        const o = L[0];
        if (!o) return null;
        const u = o.s.v ? t.y - o.y : t.x - o.x;
        return [o, o.s.buf || (u > 0 ? 1 : -1)];
      };
      const arrive = function* () {
        const L = R().filter(o => !o.s.v && !busy(o));
        const t = lead(e, 0);
        const rail = L.sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y))[0] || R().find(o => !o.s.v);
        const dir = t.x > A.cx ? 1 : -1;
        const stop = G.clamp((t.x - A.cx) * 0.7, -110, 110) * dir;
        hot(rail, dir);
        G.castSfx('bell', rail.x, rail.y);
        yield 0.9;
        pose(0, dir);
        let q = -rail.s.len / 2 - 40;
        at(rail, dir * q);
        hide(false);
        G.setAnim(e, 1);
        const b = body(0);
        while (q < stop - 3) {
          const dt = (yield 0) || 0;
          q += Math.max(18, Math.min(260, (stop - q) * 2.6)) * dt;
          at(rail, dir * q);
        }
        G.stopStrike(b);
        hot(rail, 0);
        G.castFx('foundry_steam', e.x, e.y + 6, { n: 10, r: 50 });
        G.castSfx('steam', e.x, e.y);
        G.setAnim(e, 5);
      };
      const leave = function* () {
        if (e.flags & 32) return;
        if (e.aux) {
          const dir = e.aux === 1 ? -1 : 1;
          G.setAnim(e, 6);
          let v = 20;
          const b = body(1);
          while (e.y > A.y0 - 11 && e.y < A.y1 + 11) {
            const dt = (yield 0) || 0;
            v += 260 * dt;
            e.y += dir * v * dt;
          }
          G.stopStrike(b);
          hide(true);
          return;
        }
        G.setAnim(e, 5);
        G.castSfx('bell', e.x, e.y);
        yield 0.45;
        G.setAnim(e, 1);
        const dir = e.face;
        let v = 20;
        const b = body(0);
        while (e.x > A.x0 - 11 && e.x < A.x1 + 11) {
          const dt = (yield 0) || 0;
          v += 420 * dt;
          e.x += dir * v * dt;
        }
        G.stopStrike(b);
        hide(true);
      };
      if (!d.intro) {
        d.intro = 1;
        d.was = 1;
        d.wag = [];
        inv(e, true);
        hide(true);
        G.setAnim(e, 5);
        e.x = A.x0 - 12;
        e.y = A.cy;
        for (const [v, o] of [
          [0, 0],
          [0, -OY],
          [0, OY],
          [1, -OX],
          [1, OX],
          [1, 0],
        ]) {
          G.addObj(
            'foundry_rail',
            A.cx + (v ? o : 0),
            A.cy + (v ? 0 : o),
            { v, len: v ? A.h : A.w, hot: 0, buf: 0 },
            e.room && e.room.w ? e.room : null,
          );
          G.castSfx('clink', A.cx, A.cy);
          yield 0.13;
        }
        G.castSfx('steam', A.x0, A.cy);
        yield 0.3;
        yield* arrive();
        G.castSfx('bossRoar', e.x, e.y);
        G.setAnim(e, 2);
        yield 1.2;
        inv(e, false);
        buffers();
        yield* leave();
      }
      const lob = (n, sp) => {
        for (let i = 0; i < n; i++) {
          const t = G.R.pick(G.alive());
          if (!t) return;
          const q =
            i % 2
              ? inside(e, A.cx + G.R.range(-120, 120), A.cy + G.R.range(-80, 80), 14)
              : inside(e, t.x + (t.vx || 0) * 0.5, t.y + (t.vy || 0) * 0.5, 14);
          act(e, 'lob', {
            x0: Math.round(e.x - e.face * 13),
            y0: Math.round(e.y - 14),
            x: Math.round(q.x),
            y: Math.round(q.y),
            T: sp || 1,
          });
        }
      };
      const ATK = {
        *express(p) {
          let nx = null;
          let last = null;
          for (let i = 0; i < 2 + p; i++) {
            const c = nx || pick(last);
            if (!c) break;
            const lit = !!nx;
            nx = null;
            const more = i < 1 + p;
            if (
              yield* cross(c[0], c[1], {
                lit,
                warn: lit ? 0.55 : 1.05,
                sp: 320 + p * 20,
                next:
                  more &&
                  (() => {
                    nx = pick(c[0]);
                    if (nx) {
                      G.castSfx('doorLock', nx[0].x, nx[0].y);
                      hot(nx[0], nx[1]);
                    }
                  }),
              })
            ) {
              return;
            }
            last = c[0];
          }
        },
        *freight(p) {
          for (let i = 0; i < Math.min(2, p); i++) {
            const L = R().filter(o => !busy(o) && !o.s.buf);
            const t = lead(e, 0);
            const o = L.sort(
              (a, b) => Math.abs(a.s.v ? t.x - a.x : t.y - a.y) - Math.abs(b.s.v ? t.x - b.x : t.y - b.y),
            )[i ? L.length - 1 : 0];
            if (o) {
              yield* cross(o, G.R.pick([-1, 1]), { cars: o.s.v ? 2 : 3, sp: 225, warn: 1.15, keep: 10 + p * 2 });
            }
          }
        },
        *lap(p) {
          // round the outside, stoking as it goes; then the brakes, and back the way it came
          const top = R().find(o => !o.s.v && o.y < A.cy - 9);
          const loop = [
            [OX, -OY, 1, 1],
            [OX, OY, 0, -1],
            [-OX, OY, 1, -1],
            [-OX, -OY, 0, 1],
          ];
          const outer = R().filter(o => (o.s.v ? Math.abs(o.x - A.cx) > 9 : Math.abs(o.y - A.cy) > 9));
          for (const o of outer) {
            hot(o, 1);
            if (o.s.buf) G.setObj(o, { buf: 0 });
          }
          G.castSfx('bell', A.cx, A.cy);
          yield 1.1;
          e.x = A.x0 - 12;
          e.y = A.cy - OY;
          pose(0, 1);
          hide(false);
          G.setAnim(e, 7);
          let b = body(0);
          let bv = 0;
          let sp = 150;
          let i = 0;
          let coal = 0.4;
          let legs = p === 1 ? 6 : 5;
          let back = false;
          const P = [];
          P.push([A.x0 - 12, A.cy - OY]);
          const run = function* (tx, ty, vert, dir, face) {
            pose(vert, face);
            if (vert !== bv) {
              G.stopStrike(b);
              b = body(vert);
              bv = vert;
            }
            while (true) {
              const dt = (yield 0) || 0;
              sp = Math.min(205 + p * 22, sp + 60 * dt);
              const D = G.dist(e.x, e.y, tx, ty);
              const m = sp * dt;
              coal -= dt;
              if (coal <= 0) {
                coal = back ? 0.5 : 0.62 - p * 0.06;
                lob(1);
                G.castSfx('fire', e.x, e.y);
              }
              if (D <= m) {
                e.x = tx;
                e.y = ty;
                break;
              }
              e.x += ((tx - e.x) / D) * m;
              e.y += ((ty - e.y) / D) * m;
            }
            G.castFx('foundry_cogs', e.x, e.y + 6, { n: 6 });
            G.castSfx('clink', e.x, e.y);
          };
          yield* run(A.cx + OX, A.cy - OY, 0, 1, 1);
          for (; i < legs; i++) {
            const [x, y, vert, dir] = [
              [OX, OY, 1, 1],
              [-OX, OY, 0, -1],
              [-OX, -OY, 1, -1],
              [OX, -OY, 0, 1],
            ][i % 4];
            P.push([e.x, e.y]);
            yield* run(A.cx + x, A.cy + y, vert, dir, dir);
          }
          if (p > 1) {
            G.setAnim(e, 5);
            G.castSfx('gear', e.x, e.y);
            G.castFx('foundry_cogs', e.x, e.y + 8, { n: 26 });
            yield 0.7;
            back = true;
            sp = 90;
            G.setAnim(e, 6);
            for (let k = 0; k < 2 + p; k++) {
              i--;
              const [x, y] = [
                [OX, -OY],
                [OX, OY],
                [-OX, OY],
                [-OX, -OY],
              ][((i % 4) + 4) % 4];
              const tx = A.cx + x;
              const ty = A.cy + y;
              const vert = Math.abs(tx - e.x) < 3 ? 1 : 0;
              yield* run(tx, ty, vert, 0, vert ? (ty > e.y ? -1 : 1) : tx > e.x ? -1 : 1);
            }
          }
          for (const o of outer) hot(o, 0); // out through the nearest tunnel
          const vx = e.x > A.cx ? 1 : -1;
          pose(0, back ? -vx : vx);
          G.stopStrike(b);
          b = body(0);
          while (e.x > A.x0 - 11 && e.x < A.x1 + 11) {
            const dt = (yield 0) || 0;
            e.x += vx * sp * dt;
          }
          G.stopStrike(b);
          hide(true);
        },
        *station(p) {
          // it stops where you are, opens its doors, and waits
          yield* arrive();
          yield 0.25;
          G.setAnim(e, 2);
          G.castSfx('door', e.x, e.y);
          const T = 2.9;
          const id = act(e, 'board', { r: 130 + p * 12, dur: T });
          let v = null;
          yield* during(T, (dt, q) => {
            const D = doorOf(e);
            if (q > 0.8) v = inReach(D.x, D.y, 13);
            return !!v;
          });
          endAct(id);
          if (v) {
            yield* hold(e, v, { dur: 1.4, ox: -34, oy: 2, src: 'a train' });
          }
          G.setAnim(e, 3);
          act(e, 'steam', { r: 170 });
          const L = G.R.shuffle(R().filter(o => !busy(o) && (o.s.v || Math.abs(o.y - e.y) > 9))).slice(0, 1 + p);
          L.forEach((o, i) => {
            const h = o.s.v ? HALF : 0;
            const w = 0.9 + i * 0.28;
            hot(o, 1, w + 0.5);
            bs(e, {
              shape: 'line',
              x: o.s.v ? o.x : o.x - o.s.len / 2,
              y: o.s.v ? o.y - o.s.len / 2 : o.y,
              ang: h,
              len: o.s.len,
              w: 26,
              delay: w + 0.25,
              active: 0.4,
              dmg: 1,
              style: 'beam',
              color: '#ffc04a',
              src: 'a train',
            });
          });
          yield 1.9;
          G.setAnim(e, 5);
          yield 0.8;
          if (!R().some(o => o.s.buf) && e.t - (d.lastStag || -99) > 8) buffers();
          yield* leave();
        },
      };
      while (true) {
        const p = phase(e);
        if (p !== d.was) {
          d.was = p;
          G.clearBullets(A.cx, A.cy, 500);
          G.castSfx('bossRoar', A.cx, A.cy);
          G.castFx('foundry_steam', e.x, e.y, { n: 24, r: 90 });
          buffers();
        }
        yield* leave();
        if (!R().some(o => o.s.buf) && e.t - (d.lastStag || -99) > 14) buffers();
        yield 0.25;
        yield* ATK[bag(e, ['express', 'lap', 'station', 'freight'])](p);
        if (e.anim === 4) {
          G.setAnim(e, 5);
          yield 0.4;
        }
      }
    },
  };
  /** a shovelful of burning coal, lobbed. Lands exactly in its ring and smoulders. */
  ACT.lob = {
    init(a) {
      a.dur = a.T + 1.7;
      lst(a, { shape: 'circle', x: a.x, y: a.y, r: 18, delay: a.T, active: 1.6, tick: 0.9, src: 'a shovel of coal' });
    },
    step(a) {
      if (a.t > a.T && !a.q) {
        a.q = 1;
        G.fx('blast', a.x, a.y, { r: 18, color: '#ff8a2a' });
        G.sfx('fire', a.x, a.y);
      }
    },
    under(c, a, px) {
      if (a.t < a.T) {
        tellRing(c, a.x, a.y, 18, a.t / a.T);
        return;
      }
      const k = Math.min(1, (a.dur - a.t) * 3);
      c.globalAlpha = 0.5 * k;
      px.disc(a.x, a.y, 17, '#5a1408');
      c.globalAlpha = k;
      for (let i = 0; i < 9; i++) {
        const g = i * 2.4;
        const r = Math.sqrt(i / 9) * 15;
        const x = a.x + Math.cos(g) * r;
        const y = a.y + Math.sin(g) * r;
        const h = 3 + (((G.frame >> 2) + i) % 4);
        px(x - 2, y - 1, 4, 3, '#2a1410');
        px(x - 1, y - h, 2, h, '#ff8a2a');
        px(x, y - h + 2, 1, 2, '#fff0b0');
      }
    },
    over(c, a, px) {
      if (a.t > a.T) return;
      const k = a.t / a.T;
      const x = G.lerp(a.x0, a.x, k);
      const y = G.lerp(a.y0, a.y, k) - Math.sin(k * PI) * 60;
      px.disc(x, y, 6, DARK);
      px.disc(x, y, 5, '#3a1c14');
      px.disc(x - 1, y - 1, 3, '#ff6a1a');
      px(x - 2, y - 2, 2, 2, '#ffe0a0');
    },
  };

  const glows = glowList('foundry', { face: { 3: [34, '#ff9a3a', 0, 4, 0.4] }, haz: [1, 'steam'] });

  // used by the other files of this group
  Object.assign(shared, { drawRails, glows });
}

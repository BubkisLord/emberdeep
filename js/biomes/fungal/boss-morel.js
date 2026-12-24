// Fungal Hollow — boss: fungal_morel.
'use strict';
{
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const {
    HALF,
    during,
    room,
    inside,
    glide,
    face,
    bs,
    bossOver,
    bag,
    inv,
    kind,
    glowList,
    pool,
    soft,
    ev,
    SRC,
    pat,
    ACT,
    act,
    endAct,
    lst,
    tellBox,
    ease,
    tie,
    inReach,
    hold,
    tally,
    lead,
    stagger,
    daze,
    phase,
  } = kit;
  const MARK_T = 5.5;
  const shared = G.kits.fungal;

  // ---- second boss: Doctor Morel ----
  const HN = ['#4a2410', '#96582a', '#d89a4c', '#ffe0a0'];

  // his patients: bandaged growths in little beds. They open toward anyone carrying the spore.

  const marked = () => G.players.some(p => p.buffs && p.buffs.fungal_mark > 0 && !p.downed);
  G.objTypes.fungal_patient = {
    r: 9,
    solid: false,
    light: 44,
    draw(c, o) {
      const m = marked();
      G.draw(c, 'fungal_patient', (o.s.well ? 4 : m ? 2 : 0) + ((G.time * (m ? 5 : 1.5) + o.id) & 1), o.dx, o.dy);
      if (!o.s.well && m) {
        const k = (G.time * 1.6) % 1;
        c.strokeStyle = '#ffd04a';
        c.globalAlpha = 1 - k;
        c.beginPath();
        c.ellipse(o.dx, o.dy + 2, 12 + k * 16, 7 + k * 9, 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
    },
  };
  G.buffs.fungal_mark = { name: 'Blooming', color: '#ffd04a', debuff: true };
  G.paint('fungal_bloom', 17, 17, 4, (px, f) => {
    const r = 2 + f * 1.3;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      px.disc(8.5 + Math.cos(a) * r, 8.5 + Math.sin(a) * r, 1.6 + f * 0.4, i % 2 ? '#ffd04a' : '#ff8a1a');
    }
    px.disc(8.5, 8.5, 2.2, '#fff8c0');
  });
  const drawMarks = c => {
    const px = G.pen(c);
    for (const p of G.players) {
      const t = p.buffs && p.buffs.fungal_mark;
      if (!(t > 0) || p.downed || p.dead) continue;
      const hot = t < 2;
      const x = Math.round(p.x);
      const y = Math.round(p.y - 32 - Math.abs(Math.sin(G.time * (hot ? 14 : 5))) * 2);
      const k = G.clamp(t / MARK_T, 0, 1);
      for (let i = 0; i < 24 * k; i++) {
        const a = -HALF + (i / 24) * TAU;
        px(x + Math.cos(a) * 12 - 1, y + Math.sin(a) * 12 - 1, 2, 2, hot ? '#ff5a2a' : '#ffd04a');
      }
      G.draw(c, 'fungal_bloom', 3.9 * (1 - k), x, y);
      G.text(c, String(Math.ceil(t)), x, y - 24, hot ? '#ff8a5a' : '#fff8c0', 'c');
      let b = null;
      let bd = 1e9;
      for (const o of G.objs) {
        if (o.type === 'fungal_patient' && !o.s.well) {
          const d = G.dist(o.x, o.y, p.x, p.y);
          if (d < bd) {
            bd = d;
            b = o;
          }
        }
      }
      c.globalAlpha = 0.6;
      if (b) {
        for (let q = ((G.time * 40) % 12) + 10; q < bd - 12; q += 12) {
          px(p.x + ((b.x - p.x) * q) / bd, p.y + ((b.y - p.y) * q) / bd, 2, 2, '#ffd04a');
        }
      }
      c.globalAlpha = 1;
    }
  };
  const pillKind = (id, a, a2, b, b2) =>
    kind(
      id,
      14,
      9,
      1,
      px => {
        px(1, 0, 12, 9, DARK);
        px(0, 1, 14, 7, DARK);
        px(1, 2, 6, 5, a);
        px(2, 1, 5, 7, a);
        px(7, 1, 5, 7, b);
        px(12, 2, 1, 5, b);
        px(3, 2, 4, 1, a2);
        px(7, 2, 4, 1, b2);
      },
      { r: 3.2, orient: true },
    );
  pillKind('fungal_pill', '#ff3a4a', '#ffb0a8', '#fff0d8', '#ffffff');
  pillKind('fungal_pill2', '#ff8a1a', '#ffe0a0', '#ffee5a', '#ffffff');
  SRC.fungal_pill = 'the red ones, twice daily';
  SRC.fungal_pill2 = 'the yellow ones, with food';

  /** the giant syringe: levelled, then driven home. If it finds a wall it stays there a moment. */
  ACT.syringe = {
    step(a) {
      const e = G.enemy(a.eid);
      if (!e) {
        a.dur = 0;
        return;
      }
      if (a.t > a.W && !a.s) {
        a.s = lst(a, {
          shape: 'line',
          x: e.x,
          y: e.y - 6,
          ang: a.ang,
          len: 104,
          w: 9,
          active: a.run,
          dmg: 1,
          src: 'a sharp scratch',
        });
        G.sfx('heavySlash', e.x, e.y);
      }
      if (a.s) {
        a.s.x = e.x;
        a.s.y = e.y - 6;
      }
    },
    under(c, a) {
      const e = G.enemy(a.eid);
      if (e && a.t < a.W) tellBox(c, e.x, e.y - 6, a.ang, a.len, 16, a.t / a.W);
    },
    over(c, a, px) {
      const e = G.enemy(a.eid);
      if (!e) return;
      const k = Math.min(1, a.t / 0.25);
      const b = a.t < a.W ? -14 * ease(a.t / a.W) : a.t < a.W + a.run ? 6 : 8 + Math.sin(a.t * 70) * 1.5;
      G.draw(c, 'fungal_syringe', a.t * 10, e.x + Math.cos(a.ang) * b, e.y - 6 + Math.sin(a.ang) * b, {
        rot: a.ang,
        sx: k,
        sy: Math.abs(a.ang) > HALF ? -1 : 1,
      });
      if (a.t > a.W && a.t < a.W + a.run) {
        for (let i = 0; i < 5; i++) {
          px.line(
            e.x - Math.cos(a.ang) * (10 + i * 8) - Math.sin(a.ang) * (i - 2) * 6,
            e.y - 6 - Math.sin(a.ang) * (10 + i * 8) + Math.cos(a.ang) * (i - 2) * 6,
            e.x - Math.cos(a.ang) * (34 + i * 8) - Math.sin(a.ang) * (i - 2) * 6,
            e.y - 6 - Math.sin(a.ang) * (34 + i * 8) + Math.cos(a.ang) * (i - 2) * 6,
            'rgba(255,255,255,.4)',
            1,
          );
        }
      }
    },
  };
  /** a bandage bowled across the ward */
  ACT.bandage = {
    pos: a => {
      const q = Math.min(a.len, Math.max(0, a.t - 0.45) * a.sp);
      return [a.x + Math.cos(a.ang) * q, a.y + Math.sin(a.ang) * q];
    },
    init(a) {
      a.dur = 0.45 + a.len / a.sp + 0.5;
    },
    under(c, a, px) {
      if (a.t < 0.45) {
        tellBox(c, a.x, a.y, a.ang, a.len, 16, a.t / 0.45);
        return;
      }
      const [x, y] = ACT.bandage.pos(a);
      const D = G.dist(a.x, a.y, x, y);
      c.globalAlpha = Math.min(1, (a.dur - a.t) * 3);
      for (let u = 0; u < D; u += 4) {
        px(a.x + Math.cos(a.ang) * u - 3, a.y + Math.sin(a.ang) * u - 2, 6, 6, u % 12 ? '#e8dcc0' : '#cdb784');
      }
    },
    over(c, a, px) {
      if (a.t < 0.45) return;
      const [x, y] = ACT.bandage.pos(a);
      px.disc(x, y - 3, 9, DARK);
      px.disc(x, y - 3, 8, '#cdb784');
      px.disc(x - 1, y - 4, 6, '#fff8e8');
      px.disc(x, y - 3, 3, '#cdb784');
      const g = a.t * 14;
      px.line(x, y - 3, x + Math.cos(g) * 7, y - 3 + Math.sin(g) * 7, '#8a7450');
    },
  };
  /** the bag: swallows whatever the players throw, and gives it back. Hold your fire, or get close and use your hands. */
  ACT.bag = {
    init(a) {
      a.dur = a.open + 0.5;
      a.got = 0;
    },
    step(a, dt) {
      const e = G.enemy(a.eid);
      if (!e) {
        a.dur = 0;
        return;
      }
      const x = e.x + e.face * 22;
      const y = e.y - 8;
      if (a.t < 0.35 || a.t > a.open) return;
      for (const b of G.bullets) {
        if (b.team !== 'p' || b.life <= 0) continue;
        const d = G.dist(b.x, b.y, x, y);
        if (d > 125) continue;
        b.home = 0;
        b.a = G.turn(b.a, G.ang(b.x, b.y, x, y), 11 * dt);
        if (d < 24) {
          b.life = 0;
          b.on = null;
          a.got++;
          G.fx('fungal_spores', x, y - 6, { n: 3, s: 40, cols: ['#fff', '#ffd04a'] });
        }
      }
    },
    under(c, a, px) {
      const e = G.enemy(a.eid);
      if (!e || a.t < 0.3 || a.t > a.open) return;
      const x = e.x + e.face * 22;
      const y = e.y - 8;
      for (let i = 0; i < 20; i++) {
        const g = i * 2.4 + a.t * 1.5;
        const k = 1 - ((a.t * 1.5 + i / 20) % 1);
        const r = 16 + k * 100;
        c.globalAlpha = 0.5 * (1 - k);
        px.line(
          x + Math.cos(g) * r,
          y + Math.sin(g) * r * 0.8,
          x + Math.cos(g + 0.25) * (r - 9),
          y + Math.sin(g + 0.25) * (r - 9) * 0.8,
          '#bfeee8',
          1,
        );
      }
    },
    over(c, a) {
      const e = G.enemy(a.eid);
      if (!e) return;
      const fat = 1 + Math.min(0.35, a.got * 0.02);
      const f = a.t < 0.2 || a.t > a.open + 0.1 ? 0 : a.t < 0.35 ? 1 : 2;
      G.draw(c, 'fungal_bigbag', f, e.x + e.face * 22, e.y + 4, {
        sx: fat + (f === 2 ? Math.sin(a.t * 24) * 0.03 : 0),
        sy: fat - (f === 2 ? Math.sin(a.t * 24) * 0.03 : 0),
      });
    },
  };
  G.enemies.fungal_morel = {
    name: 'The Plague Doctor',
    title: 'Twice Buried',
    floor: 2,
    boss: true,
    hp: 1150,
    touch: 0,
    speed: 78,
    r: 16,
    cost: 99,
    heavy: true,
    fly: true,
    color: '#d89a4c',
    drawHidden: true,
    noShadow: true,
    zoff: 8,
    // anim 0 rising 1 house-call steps 2 dosing 3 knocking 4 sinking 5 underground 6 up 7 staggered 8 lunging 9 bag open 10 ether chase 11 needle stuck
    draw(c, e, o) {
      const a = e.anim;
      const x = e.x;
      const y = e.y;
      const px = G.pen(c);
      if (a === 5) {
        px.ell(x, y + 6, 20 + Math.sin(e.at * 12) * 2, 7, '#1a1236');
        px.ell(x, y + 5, 14, 5, '#33245e');
        px.disc(x + 3, y + 1, 5, HN[1]);
        px.disc(x + 2, y, 3, HN[2]);
        if (ev(4)) G.fx('fungal_spores', x + G.R.range(-14, 14), y + 4, { n: 1, s: 26 });
        return;
      }
      const k =
        a === 0
          ? G.clamp(e.at / 1.3, 0, 1)
          : a === 4
            ? 1 - Math.min(1, e.at / 0.7)
            : a === 6
              ? Math.min(1, e.at / 0.4)
              : 1;
      const h = e.hp / e.maxHp;
      const H = h > 0.66 ? 0 : h > 0.33 ? 1 : 2;
      const st = e.at % 0.62;
      const step = a === 1 || a === 10;
      const hop = step && st < 0.4 ? Math.sin((st / 0.4) * PI) * 3 : 0;
      px.ell(x, y + 5, 18 * (0.4 + 0.6 * k), 6, 'rgba(0,0,0,.45)');
      const f = step
        ? st < 0.4
          ? 1 + (Math.floor(e.at / 0.62) % 2) * 2
          : 0
        : a === 3
          ? (e.at * 7) % 4 < 2
            ? 1
            : 0
          : a === 2 || a === 7
            ? e.at * 2.4
            : a === 8 || a === 11
              ? e.at * 14
              : 0;
      c.save();
      if (a !== 8) {
        c.beginPath();
        c.rect(x - 50, y - 84, 100, 91);
        c.clip();
      }
      soft(
        c,
        'fungal_doc_' +
          (a === 2 || a === 8 || a === 11
            ? 'cast'
            : a === 3 || a === 10 || a === 9
              ? 'knock'
              : a === 7
                ? 'flop'
                : 'walk') +
          H,
        f,
        x + (a === 11 ? Math.sin(e.at * 60) * 1.5 : 0),
        y + 5 - hop + (1 - k) * 66,
        o,
        { rot: a === 8 ? e.face * 0.22 : a === 11 ? -e.face * 0.12 : 0 },
      );
      c.restore();
      if (a === 7) {
        daze(px, x + e.face * 6, y - 40, e.at);
        if (ev(9)) G.part({ x: x + e.face * 11, y: y - 30, vy: 26, life: 0.9, col: '#bfeee8', size: 2 });
      }
      if (a === 10) {
        const mx = x + e.face * 27;
        const my = y - 14 + Math.sin(e.at * 5) * 2;
        for (let i = 0; i < 9; i++) {
          const g = i * 0.7 + e.at * 1.4;
          c.globalAlpha = 0.16;
          px.disc(mx + Math.cos(g) * (8 + i), my + Math.sin(g * 1.3) * 9, 9 - (i % 4), '#a8ffd8');
        }
        c.globalAlpha = 0.5 + 0.3 * Math.sin(G.time * 8);
        c.strokeStyle = '#a8ffd8';
        c.beginPath();
        c.arc(mx, my + 8, 19, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
        G.draw(c, 'fungal_mask', e.at * 5, mx, my, { flip: e.face < 0 });
        if (ev(6)) {
          G.part({ x: mx + G.R.range(-14, 14), y: my + 8, vy: -14, life: 0.8, col: '#c8ffe0', size: 2 });
        }
      }
    },
    onHurt(e, d, pid) {
      tally(e, d, pid);
      return e.anim === 7 ? d * 1.5 : undefined;
    },
    onDeath(e) {
      bossOver(e);
      for (const m of e.data.marks || []) G.cast('f2unmark', m.pid);
      for (const o of G.objs.filter(o => o.type === 'fungal_patient')) G.setObj(o, { well: 1 });
    },
    *brain(e) {
      const A = room(e);
      const d = e.data;
      const wards = () => G.objs.filter(o => o.type === 'fungal_patient');
      const X = Math.min(140, A.w / 2 - 60);
      const Y = Math.min(78, A.h / 2 - 50);
      if (!d.intro) {
        d.intro = 1;
        d.was = 1;
        d.marks = [];
        d.markAt = e.t + 9;
        inv(e, true);
        e.x = A.cx;
        e.y = A.cy - 30;
        G.setAnim(e, 5);
        G.castSfx('crumble', e.x, e.y);
        yield 0.9;
        G.setAnim(e, 0);
        yield 1.4;
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const p = inside(e, A.cx + i * X, A.cy + j * Y, 20);
          G.addObj('fungal_patient', p.x, p.y, { well: 0 }, e.room && e.room.w ? e.room : null);
          G.castFx('spawn', p.x, p.y, { color: '#ffd04a' });
          G.castSfx('chime', p.x, p.y);
          yield 0.15;
        }
        G.setAnim(e, 3);
        G.castSfx('click', e.x, e.y);
        yield 0.5;
        G.castSfx('click', e.x, e.y);
        yield 0.5;
        inv(e, false);
        G.start(
          (function* () {
            // marks live outside his own routine, so a cure can interrupt anything he is doing
            while (!e.dead && G.enemyList.includes(e)) {
              yield 0.05;
              for (const m of d.marks.slice()) {
                m.t -= 0.05;
                const p = G.player(m.pid);
                const end = () => {
                  d.marks.splice(d.marks.indexOf(m), 1);
                  G.cast('f2unmark', m.pid);
                };
                if (!p || p.downed || p.dead) {
                  end();
                  continue;
                }
                if (m.t > 0) {
                  const w = m.t < MARK_T - 0.8 && wards().find(o => !o.s.well && G.dist(o.x, o.y, p.x, p.y) < 24);
                  const him = m.t < 2 && !(e.flags & (32 | 16)) && !d.hold && G.dist(e.x, e.y - 6, p.x, p.y) < 32;
                  if (!w && !him) continue;
                  end();
                  if (w) {
                    G.setObj(w, { well: 1 });
                    G.castFx('fungal_spores', w.x, w.y, { n: 26, s: 90 });
                    G.start(
                      (function* () {
                        yield 14;
                        if (!e.dead && G.obj(w.id)) G.setObj(w, { well: 0 });
                      })(),
                    );
                  }
                  d.back = 1;
                  G.setBrain(e, stagger(e, 7, 'CURED!', 3.4));
                  continue;
                }
                end();
                G.strike({
                  team: 'e',
                  shape: 'circle',
                  x: p.x,
                  y: p.y,
                  r: 26,
                  delay: 0.6,
                  dmg: 1,
                  style: 'poison',
                  color: '#ffb02a',
                  src: 'a bloom',
                  sfx: 'poison',
                });
                G.cast('f2ring', {
                  k: 'fungal_spore',
                  x: Math.round(p.x),
                  y: Math.round(p.y),
                  a: 0,
                  n: 14,
                  rad: 18,
                  s: 74,
                  life: 5,
                  delay: 0.6,
                  src: SRC.fungal_spore,
                });
              }
            }
          })(),
        );
      }
      const step = function* (T, near = 74, sp = e.speed) {
        // step, pause. The way you walk down a corridor at night, only quicker than you remember
        G.setAnim(e, 1);
        e.at = 0;
        let last = -1;
        yield* during(T, dt => {
          const t = lead(e, 0);
          const D = G.dist(e.x, e.y, t.x, t.y);
          const a = G.ang(e.x, e.y, t.x, t.y);
          face(e);
          const s = e.at % 0.62;
          const n = Math.floor(e.at / 0.62);
          if (n !== last) {
            last = n;
            G.castSfx('click', e.x, e.y);
          }
          if (s < 0.4 && Math.abs(D - near) > 8) {
            const v = sp * 1.45 * (D > near ? 1 : -0.7);
            const q = inside(e, e.x + Math.cos(a) * v * dt, e.y + Math.sin(a) * v * dt, 26);
            e.x = q.x;
            e.y = q.y;
          }
        });
      };
      const ATK = {
        *lunge(p) {
          // levels it, runs it home. Sidestep; if it hits the wall it sticks
          for (let k = 0; k < 1 + p; k++) {
            yield* step(k ? 0.45 : 0.7, 110, 95);
            face(e);
            const W = k ? 0.55 : 0.75;
            const q = lead(e, 0.3);
            const a = G.ang(e.x, e.y - 6, q.x, q.y);
            const sp = 400;
            let L = 0;
            while (L < 250) {
              const w = inside(e, e.x + Math.cos(a) * (L + 8), e.y + Math.sin(a) * (L + 8), 30);
              if (Math.abs(w.x - e.x - Math.cos(a) * (L + 8)) + Math.abs(w.y - e.y - Math.sin(a) * (L + 8)) > 1) {
                break;
              }
              L += 8;
            }
            const wall = L < 250;
            const run = Math.max(0.15, L / sp);
            const last = k === p;
            e.face = Math.cos(a) > 0 ? 1 : -1;
            G.setAnim(e, 2);
            const stick = last || wall ? (wall ? 1.5 : 0.5) : 0.15;
            act(e, 'syringe', { ang: a, W, run, len: L + 104, dur: W + run + stick });
            G.castSfx('laserCharge', e.x, e.y);
            yield W;
            G.setAnim(e, 8);
            yield* during(run, dt => {
              e.x += Math.cos(a) * sp * dt;
              e.y += Math.sin(a) * sp * dt;
            });
            const c = inside(e, e.x, e.y, 28);
            e.x = c.x;
            e.y = c.y;
            if (wall) {
              G.castSfx('stomp', e.x, e.y);
              G.castFx('crumb', e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90);
              pat('fan', {
                k: 'fungal_pill2',
                x: c.x + Math.cos(a) * 20,
                y: c.y - 6,
                a: a + PI,
                n: 3 + p,
                arc: 1.6,
                s: 80,
                life: 3,
                sfx: 'eshoot',
              });
            }
            if (stick > 0.2) {
              G.setAnim(e, 11);
              yield stick;
              if (wall && last) return;
            }
          }
        },
        *bandage(p) {
          // you are tied to a bed (or to each other). Dash when it is taut
          for (let k = 0; k < 1 + p; k++) {
            yield* step(0.5, 100);
            face(e);
            G.setAnim(e, 2);
            const q = lead(e, 0.35);
            const x = Math.round(e.x + e.face * 14);
            const y = Math.round(e.y - 8);
            const a = G.ang(x, y, q.x, q.y);
            const sp = 270;
            const id = act(e, 'bandage', { x, y, ang: a, sp, len: 250 });
            yield 0.45;
            let v = null;
            yield* during(250 / sp, (dt, t) => {
              const u = t * sp;
              v = inReach(x + Math.cos(a) * u, y + Math.sin(a) * u, 12);
              return !!v;
            });
            if (!v) {
              yield 0.15;
              continue;
            }
            endAct(id);
            G.castSfx('page', v.x, v.y);
            const mate = G.alive().find(o => o !== v && G.dist(o.x, o.y, v.x, v.y) < 200);
            const bed = wards().sort((m, n) => G.dist(m.x, m.y, v.x, v.y) - G.dist(n.x, n.y, v.x, v.y))[0];
            if (mate || bed) {
              tie(e, 'p' + v.id, mate ? 'p' + mate.id : 'o' + bed.id, { len: 62, dur: 6, kind: 'bandage' });
            }
            yield 0.3;
            yield* ATK.lunge(Math.min(p, 1));
            return;
          }
          yield 0.4;
        },
        *bag(p) {
          yield* step(0.5, 130);
          face(e);
          G.setAnim(e, 9);
          const T = 2.6;
          const id = act(e, 'bag', { open: T });
          G.castSfx('wind', e.x, e.y);
          yield 0.35;
          yield* during(T - 0.35, dt => {
            const t = lead(e, 0);
            const a = G.ang(e.x, e.y, t.x, t.y);
            const q = inside(e, e.x + Math.cos(a) * 34 * dt, e.y + Math.sin(a) * 34 * dt, 40);
            e.x = q.x;
            e.y = q.y;
          });
          const m = kit.acts.find(o => o.id === id);
          const got = G.clamp(m ? m.got : 0, 0, 40);
          const n = Math.round(3 + got * 0.32);
          yield 0.45; // indigestion
          G.setAnim(e, 3);
          for (let i = 0; i < 3; i++) {
            face(e);
            pat('fan', {
              k: i % 2 ? 'fungal_pill2' : 'fungal_pill',
              x: e.x + e.face * 24,
              y: e.y - 12,
              a: G.ai.aim(e, 0.2),
              n: n + (i % 2),
              arc: Math.min(2.6, 0.22 * n),
              s: 40,
              acc: 90,
              max: 150,
              life: 4,
              sfx: 'eshootBig',
            });
            G.castFx('fungal_spores', e.x + e.face * 24, e.y - 12, { n: 8 });
            yield 0.42;
          }
          yield got < 3 ? 1.6 : 0.7;
        },
        *ether(p) {
          // very gently, he would like you to lie down
          G.setAnim(e, 10);
          G.castSfx('whisper', e.x, e.y);
          yield 0.55;
          let v = null;
          yield* during(4.6 + p * 0.5, (dt, q) => {
            const t = lead(e, 0);
            const a = G.ang(e.x + e.face * 27, e.y - 4, t.x, t.y);
            const sp = 62 + p * 8 + q * 3;
            const w = inside(e, e.x + Math.cos(a) * sp * dt, e.y + Math.sin(a) * sp * dt, 24);
            if (Math.abs(t.x - e.x) > 20) e.face = t.x > e.x ? 1 : -1;
            e.x = w.x;
            e.y = w.y;
            v = inReach(e.x + e.face * 27, e.y - 5, 15);
            return !!v;
          });
          if (v) {
            yield* hold(e, v, { dur: 1.5, ox: 27, oy: 2, sfx: 'whisper', src: 'sleeping spores' });
            G.setAnim(e, 1);
            yield 0.7;
          } else {
            G.setAnim(e, 11);
            G.castSfx('wrong', e.x, e.y);
            yield 1.6;
          }
        }, // breathed his own ether
        *burial(p) {
          for (let k = 0; k < p; k++) {
            inv(e, true);
            G.setAnim(e, 4);
            G.castSfx('crumble', e.x, e.y);
            yield 0.6;
            e.flags |= 32;
            G.setAnim(e, 5);
            const t = lead(e, 0.3);
            const q = inside(e, t.x, t.y, 34);
            yield* during(1.1, dt => glide(e, q.x, q.y, 250, dt));
            bs(e, {
              shape: 'circle',
              x: e.x,
              y: e.y,
              r: 34,
              delay: 0.7,
              dmg: 1,
              style: 'blast',
              color: '#ffb02a',
              sfx: 'crumble',
            });
            yield 0.7;
            e.flags &= ~32;
            inv(e, false);
            G.setAnim(e, 6);
            act(e, 'shock', { x: e.x, y: e.y + 4, max: 130, v: 150, c0: '#a894b0', c1: '#33245e' });
            yield 0.7;
          }
        },
      };
      if (d.back) {
        d.back = 0;
        d.markAt = e.t + 9;
        G.setAnim(e, 1);
        yield 0.3;
      }
      while (true) {
        const p = phase(e);
        if (p !== d.was) {
          d.was = p;
          G.cast('f2end', 0);
          inv(e, true);
          G.clearBullets(e.x, e.y, 500);
          G.setAnim(e, 3);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('fungal_spores', e.x, e.y - 40, { n: 40, s: 120 });
          yield 0.9;
          inv(e, false);
          yield* ATK.burial(p);
        }
        if (e.t > d.markAt && !d.marks.length && wards().some(o => !o.s.well)) {
          yield* step(0.6, 80);
          d.markAt = e.t + (p === 1 ? 17 : 14);
          G.setAnim(e, 2);
          face(e);
          for (const t of G.R.shuffle(G.alive()).slice(0, p === 3 && G.players.length > 2 ? 2 : 1)) {
            G.castSfx('poison', t.x, t.y);
            G.castFx('fungal_spores', t.x, t.y - 8, { n: 14 });
            G.buffPlayer(t, 'fungal_mark', MARK_T);
            d.marks.push({ pid: t.id, t: MARK_T });
          }
          yield 0.6;
        }
        yield* step(p === 3 ? 0.5 : 0.9);
        yield* ATK[bag(e, ['lunge', 'bandage', 'bag', 'ether', ...(p > 1 ? ['burial'] : [])])](p);
      }
    },
  };
  G.rpc.f2unmark = id => {
    const p = G.player(id);
    if (p && p.local && p.buffs.fungal_mark) {
      delete p.buffs.fungal_mark;
      G.recalc(p);
    }
  };

  const glows = glowList('fungal', {
    face: {
      1: [30, '#f45ec4', 0, 2, 0.3],
      2: [30, '#4fe0dc', 0, 0, 0.3],
      3: [26, '#4fe0dc', 0, 0, 0.35],
      5: [30, '#f45ec4', 0, 2, 0.3],
    },
    decor: { 0: [24, '#f45ec4', 0, 0, 0.28], 1: [26, '#4fe0dc', 0, 0, 0.32], 2: [18, '#4fe0dc', 0, 0, 0.2] },
    haz: [24, '#ff9a1a', 0, 0, 0.22],
    spec: [24, '#4fe0dc', 0, 0, 0.25],
  });
  const squish = new Map();
  const isCap = (x, y) => (x + y * 2) % 3 === 0; // SPEC patches are glowing moss with a cap on every third tile, so there is always a calm way through
  pool(
    'fungal_moss',
    1,
    ['rgba(22,92,106,.55)', '', 'rgba(30,142,160,.6)', 'rgba(79,224,220,.55)'],
    (px, f, ins, m) => {
      const R = G.rng(41 + m * 9);
      for (let i = 0; i < 15; i++) {
        const x = R.i(1, 14);
        const y = R.i(1, 12);
        if (!ins(x, y) || !ins(x, y + 2)) continue;
        px(x, y, 1, 2, '#1e8ea0');
        if (i % 3 === 0) px(x, y, 1, 1, '#4fe0dc');
      }
    },
  );

  // used by the other files of this group
  Object.assign(shared, { drawMarks, glows, squish, isCap });
}

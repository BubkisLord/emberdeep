// Fungal Hollow — boss: fungal_boss.
'use strict';
{
  const PI = Math.PI;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const {
    during,
    room,
    inside,
    glide,
    summon,
    bs,
    bossOver,
    bag,
    inv,
    D,
    soft,
    ev,
    pat,
    ACT,
    act,
    tellBox,
    tie,
    hold,
    tally,
    leap,
    lead,
    daze,
    phase,
  } = kit;

  // ---- boss: Queen Hyphae ----

  G.enemies.fungal_pod = {
    name: 'Listening Pod',
    floor: 2,
    hp: 46,
    speed: 0,
    r: 10,
    cost: 99,
    anchored: true,
    heavy: true,
    fly: true,
    color: '#f45ec4',
    light: 40,
    barY: 14,
    onDeath(e) {
      const q = G.enemy(e.parent);
      if (q && !q.dead && !pods(q).some(o => o !== e)) {
        G.stagger(q);
        G.castFx('f2_stagger', q.x, q.y, { s: 'UNROOTED!' });
      }
    },
    draw(c, e, o) {
      D(c, 'fungal_podspr', 1 + Math.sin(e.t * 4 + e.id) * 1.4, e.x, e.y + 5, o);
    },
  };

  const Q = { ox: 39, oy: 58 };
  G.paint(
    'fungal_rosette',
    280,
    190,
    1,
    px => {
      const R = G.rng(12);
      for (let i = 0; i < 18; i++) {
        let a = (i / 18) * TAU;
        let x = 140;
        let y = 95;
        for (let j = 0; j < 14; j++) {
          a += R.range(-0.35, 0.35);
          const nx = x + Math.cos(a) * 9.5;
          const ny = y + Math.sin(a) * 6.4;
          px.line(x, y, nx, ny, j < 5 ? '#8a74c4' : '#54408c', j < 4 ? 2 : 1);
          if (j % 5 === 3) px(nx, ny, 2, 2, '#4fe0dc');
          x = nx;
          y = ny;
        }
      }
    },
    { outline: false },
  );
  const pods = e => G.enemyList.filter(o => o.type === 'fungal_pod' && !o.dead);
  const thread = (c, x0, y0, x1, y1, k, hot) => {
    const n = Math.ceil(G.dist(x0, y0, x1, y1) / 5);
    const nx = -(y1 - y0) / (n * 5);
    const ny = (x1 - x0) / (n * 5);
    for (let i = 0; i <= n; i++) {
      const q = i / n;
      const w = Math.sin(q * PI) * Math.sin(G.time * 2 + i * 0.5 + k) * 5;
      c.fillStyle = ((G.time * 9 - i + 400) | 0) % 9 === 0 ? '#ffd04a' : hot ? '#f45ec4' : '#8a4aa8';
      G.dot(c, Math.round(x0 + (x1 - x0) * q + nx * w), Math.round(y0 + (y1 - y0) * q + ny * w), 2);
    }
  };
  /** skipping rope: a live thread swung between two pods. It sweeps the floor: jump it with a dash, or stand beyond the pods. Dies with either pod. */
  ACT.rope = {
    init(a) {
      a.dur = a.W + a.n * a.T + 0.25;
    },
    ends(a) {
      const A = G.enemy(a.a);
      const B = G.enemy(a.b);
      return A && B ? [A.x, A.y, B.x, B.y] : null;
    },
    off(a, t = a.t) {
      const k = t - a.W;
      return a.amp * (k < 0 ? Math.min(1, t * 2) : Math.cos(G.clamp(k / a.T, 0, a.n) * PI)) * a.dir;
    },
    step(a) {
      const E = ACT.rope.ends(a);
      if (!E) {
        a.dur = 0;
        G.sfx('slash', 0, 0);
        return;
      }
      if (a.t < a.W) return;
      const s = Math.floor((a.t - a.W) / a.T);
      if (s !== a.sw && s < a.n) {
        a.sw = s;
        G.sfx('slash', E[0], E[1]);
      }
      const [x0, y0, x1, y1] = E;
      const L = G.dist(x0, y0, x1, y1);
      const C = (x1 - x0) / L;
      const S = (y1 - y0) / L;
      const o = ACT.rope.off(a);
      for (const p of G.locals()) {
        if (p.iframes > 0 || p.downed || p.dead) continue;
        const dx = p.x - x0;
        const dy = p.y - y0;
        const u = dx * C + dy * S;
        const v = -dx * S + dy * C;
        if (u > 6 && u < L - 6 && Math.abs(v - o * Math.sin((u / L) * PI)) < 7) {
          G.damagePlayer(p, G.dmgOf(1), 'a skipping thread', G.ang(0, 0, -S, C));
        }
      }
    },
    under(c, a, px) {
      const E = ACT.rope.ends(a);
      if (!E) return;
      const [x0, y0, x1, y1] = E;
      const L = G.dist(x0, y0, x1, y1);
      const C = (x1 - x0) / L;
      const S = (y1 - y0) / L;
      const live = a.t >= a.W;
      const n = Math.ceil(L / 4);
      const at = (o, u) => {
        const v = o * Math.sin((u / L) * PI);
        return [x0 + C * u - S * v, y0 + S * u + C * v];
      };
      c.globalAlpha = 0.1 + (live ? 0 : 0.08 * Math.sin(G.time * 20));
      c.fillStyle = '#ff2a4a';
      c.beginPath();
      for (let i = 0; i <= 20; i++) {
        const [x, y] = at(a.amp, (i / 20) * L);
        if (i) {
          c.lineTo(x, y);
        } else {
          c.moveTo(x, y);
        }
      }
      for (let i = 20; i >= 0; i--) {
        const [x, y] = at(-a.amp, (i / 20) * L);
        c.lineTo(x, y);
      }
      c.fill();
      c.globalAlpha = 1;
      const o = ACT.rope.off(a);
      if (live) {
        for (let g = 3; g > 0; g--) {
          c.globalAlpha = 0.12 * (4 - g);
          for (let i = 0; i <= n; i += 2) {
            const [x, y] = at(ACT.rope.off(a, a.t - g * 0.025), (i / n) * L);
            px(x - 1, y - 1, 3, 3, '#ffd04a');
          }
        }
      }
      c.globalAlpha = 1;
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(o, (i / n) * L);
        px(x - 2, y + 4, 4, 2, 'rgba(0,0,0,.35)');
        px(x - 2, y - 2, 5, 5, DARK);
      }
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(o, (i / n) * L);
        px(x - 1, y - 1, 3, 3, live ? (i % 3 ? '#ffd04a' : '#fffbe0') : (G.frame >> 2) % 2 ? '#ffd04a' : '#b87ad0');
      }
    },
  };
  /** thread cast like a fishing line */
  ACT.cast = {
    init(a) {
      a.dur = 1.15;
    },
    under(c, a) {
      if (a.t < 0.7) tellBox(c, a.x, a.y, a.ang, a.len, 12, a.t / 0.7);
    },
    over(c, a, px) {
      if (a.t < 0.7) return;
      const k = a.t < 0.82 ? (a.t - 0.7) / 0.12 : 1 - (a.t - 0.82) / 0.33;
      for (let u = 0; u < a.len * k; u += 4) {
        const w = Math.sin(u * 0.12 + a.t * 40) * 3;
        px(
          a.x + Math.cos(a.ang) * u - Math.sin(a.ang) * w - 1,
          a.y + Math.sin(a.ang) * u + Math.cos(a.ang) * w - 1,
          3,
          3,
          u % 12 ? '#ff8ad8' : '#fffbe0',
        );
      }
    },
  };
  G.enemies.fungal_boss = {
    name: 'Hyphae',
    title: 'Queen Under the Rot',
    floor: 2,
    boss: true,
    hp: 600,
    touch: 0,
    speed: 60,
    r: 20,
    cost: 99,
    heavy: true,
    fly: true,
    color: '#f45ec4',
    drawHidden: true,
    noShadow: true,
    zoff: 10,
    // anim 0 rising 1 gliding 2 casting 3 fury 4 sinking 5 moving bulge 6 erupting 7 airborne (.9s) 8 cap stuck in the ground
    draw(c, e, o) {
      const L = pods(e);
      const x = e.x;
      const y = e.y;
      const a = e.anim;
      const px = G.pen(c);
      const up = a === 7 ? Math.sin(Math.min(1, e.at / 0.9) * PI) * 120 : 0;
      if (a !== 5 && a !== 7) L.forEach((p, i) => thread(c, x, y, p.x, p.y - 4, i * 2, a === 2));
      if (a === 5) {
        for (let i = 0; i < 7; i++) {
          const g = (i / 7) * TAU + e.at * 3;
          px.ell(x + Math.cos(g) * 20, y + 5 + Math.sin(g) * 8, 6, 4, '#1a1236');
        }
        px.ell(x, y + 3, 26 + Math.sin(e.at * 18) * 2, 15, '#b82a94');
        px.ell(x, y + 3, 24 + Math.sin(e.at * 18) * 2, 13, '#33245e');
        px.ell(x - 2, y, 18, 9, '#54408c');
        px.ell(x - 5, y - 3, 9, 4, '#8a74c4');
        for (let i = 0; i < 6; i++) {
          const g = (i / 6) * TAU + 0.4;
          const k = 14 + Math.sin(e.at * 20 + i) * 2;
          px.line(x, y - 2, x + Math.cos(g) * k, y + 1 + Math.sin(g) * k * 0.5, i % 2 ? '#ffd04a' : '#f45ec4', 2);
        }
        if (ev(2)) {
          G.part({
            x: x + G.R.range(-16, 16),
            y: y + 6,
            vy: -40,
            vx: G.R.range(-30, 30),
            grav: 160,
            life: 0.6,
            col: G.R.pick(['#54408c', '#33245e', '#f45ec4']),
            size: 3,
          });
        }
        return;
      }
      const rise =
        a === 0
          ? Math.min(1, e.at / 1.1)
          : a === 4
            ? 1 - Math.min(1, e.at / 0.4)
            : a === 6
              ? Math.min(1, e.at / 0.16)
              : 1;
      const wob = a === 8 ? Math.sin(e.at * 22) * Math.max(0, 0.12 - e.at * 0.1) : 0;
      const sway = a === 1 ? Math.sin(e.at * 5) * 0.06 : 0;
      px.ell(x, y + 7, (27 - up * 0.08) * (0.4 + 0.6 * rise), 9 - up * 0.03, 'rgba(0,0,0,.4)');
      c.save();
      if (a !== 7) {
        c.beginPath();
        c.rect(x - 64, y - 96, 128, 110);
        c.clip();
      }
      const spr =
        a === 0 && e.at < 1.7
          ? 'fungal_queen_shut'
          : a === 2
            ? 'fungal_queen_cast'
            : a === 3 || a === 6 || a === 7
              ? 'fungal_queen_mad'
              : a === 8
                ? 'fungal_queen_shut'
                : 'fungal_queen';
      const st = a === 7 ? 1 + Math.cos(Math.min(1, e.at / 0.9) * PI) * 0.14 : 1 + Math.sin(e.t * 3) * 0.015;
      soft(
        c,
        spr,
        e.at * (a === 2 ? 6 : 4),
        x + (a === 3 ? Math.sin(G.time * 70) * 1.5 : 0),
        y - up + (1 - rise) * 78 + (a === 8 ? 34 : 0),
        o,
        { sx: 2 - st, sy: st, rot: sway + wob, flip: false },
      );
      c.restore();
      if (a === 8) {
        daze(px, x, y - 34, e.at);
        for (let i = 0; i < 6; i++) px.ell(x - 26 + i * 10, y + 11, 6, 3, i % 2 ? '#33245e' : '#54408c');
      }
      if (L.length && rise >= 1 && a !== 7) {
        const k = 0.3 + 0.12 * Math.sin(G.time * 5);
        c.strokeStyle = '#ffd0f0';
        c.globalAlpha = k;
        c.beginPath();
        c.ellipse(x, y - 20, 42, 46, 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
    },
    onHurt(e, d, pid) {
      tally(e, d, pid);
      return pods(e).length ? d * 0.5 : undefined;
    },
    onDeath: bossOver,
    *brain(e) {
      const A = room(e);
      const d = e.data;
      const X = Math.min(140, A.w / 2 - 60);
      const Y = Math.min(96, A.h / 2 - 40);
      let sown = 0;
      const sow = function* (n) {
        G.setAnim(e, 2);
        G.castSfx('summon', e.x, e.y);
        yield 0.35;
        const have = pods(e);
        const S = [
          [-1, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
        ];
        for (const [i, j] of S.slice(0, n)) {
          const p = inside(e, A.cx + i * X, A.cy + j * Y, 24);
          if (have.some(o => G.dist(o.x, o.y, p.x, p.y) < 40)) continue;
          G.spawnEnemy('fungal_pod', p.x, p.y, { room: e.room, owner: e.id });
          G.castFx('spawn', p.x, p.y, { color: '#f45ec4' });
          yield 0.12;
        }
        yield 0.3;
        sown = e.t;
      };
      if (!d.intro) {
        d.intro = 1;
        d.was = 1;
        e.x = A.cx;
        e.y = A.cy;
        inv(e, true);
        G.setAnim(e, 0);
        G.castSfx('crumble', e.x, e.y);
        yield 1.1;
        G.castFx('fungal_spores', e.x, e.y, { n: 40, s: 110 });
        yield 0.6;
        G.castSfx('bossRoar', e.x, e.y);
        yield 0.4;
        yield* sow(3);
        inv(e, false);
      }
      const waltz = function* (t, sp = e.speed) {
        G.setAnim(e, 1);
        const s = G.R.pick([-1, 1]);
        yield* during(t, dt => {
          const q = lead(e, 0);
          const a = G.ang(q.x, q.y, e.x, e.y) + s * 0.9;
          const p = inside(e, q.x + Math.cos(a) * 84, q.y + Math.sin(a) * 70, 46);
          glide(e, p.x, p.y, sp, dt);
        });
      };
      const dive = function* () {
        inv(e, true);
        G.setAnim(e, 4);
        G.castSfx('crumble', e.x, e.y);
        yield 0.4;
        e.flags |= 32;
        G.setAnim(e, 5);
      };
      const erupt = function* (r, dmg) {
        bs(e, {
          shape: 'circle',
          x: e.x,
          y: e.y,
          r,
          delay: 0.6,
          dmg,
          style: 'blast',
          quiet: 1,
          color: '#ffb02a',
          src: 'Hyphae',
        });
        yield 0.6;
        e.flags &= ~32;
        inv(e, false);
        G.setAnim(e, 6);
        G.castSfx('explode', e.x, e.y);
        G.castFx('fungal_spores', e.x, e.y, { n: 30, s: 150 });
        G.castFx('rubble', e.x, e.y);
      };
      const link = (x0, y0, x1, y1, dl) =>
        bs(e, {
          shape: 'line',
          x: x0,
          y: y0,
          ang: G.ang(x0, y0, x1, y1),
          len: G.dist(x0, y0, x1, y1),
          w: 9,
          delay: dl,
          active: 0.35,
          dmg: 1,
          style: 'beam',
          color: '#ffb02a',
          sfx: 'zap',
        });
      const ATK = {
        *bulge(p) {
          // she hears you walking. Turn sharply: the mound corners badly
          yield* dive();
          for (let k = 0; k < 1 + p; k++) {
            let a = G.ai.aim(e);
            let sp = 60;
            yield* during(k ? 1.3 : 1.9, dt => {
              const t = lead(e, 0);
              sp = Math.min(118 + p * 10, sp + 130 * dt);
              a = G.turn(a, G.ang(e.x, e.y, t.x, t.y), (2.3 + p * 0.3) * dt);
              const q = inside(e, e.x + Math.cos(a) * sp * dt, e.y + Math.sin(a) * sp * dt, 30);
              e.x = q.x;
              e.y = q.y;
              return G.dist(e.x, e.y, t.x, t.y) < 14;
            });
            yield* erupt(38, 1);
            pat('ring', { k: 'fungal_seed', x: e.x, y: e.y, a: G.R.range(0, 1), n: 12, s: 104, life: 2.6 });
            if (k < p) {
              yield 0.3;
              yield* dive();
            }
          }
          yield 0.9;
        },
        *ropes(p) {
          // dash through on the beat. Cut a pod to drop its rope
          if (pods(e).length < 2) yield* sow(p > 1 ? 4 : 3);
          const L = pods(e);
          if (L.length < 2) return;
          G.setAnim(e, 2);
          const T = 1.15 - p * 0.1;
          const n = 5 + p;
          const pr =
            L.length > 3 && p > 1
              ? [
                  [0, 2],
                  [3, 1],
                ]
              : [[0, 1], ...(p > 2 && L.length > 2 ? [[2, 0]] : [])];
          pr.forEach(([i, j], k) => {
            if (L[i] && L[j]) {
              act(e, 'rope', { a: L[i].id, b: L[j].id, amp: 88, W: 1 + (k * T) / 2, T, n, dir: k ? -1 : 1 });
            }
          });
          G.castSfx('laserCharge', e.x, e.y);
          yield 0.9;
          yield* waltz(T * n * 0.55, 74);
          G.setAnim(e, 2);
          yield 0.3;
          yield* waltz(T * n * 0.4, 74);
          yield 0.3;
        },
        *slam(p) {
          for (let k = 0; k < p; k++) {
            const q = lead(e, 0.45);
            const t = inside(e, q.x, q.y, 34);
            G.setAnim(e, 3);
            yield k ? 0.2 : 0.45;
            bs(e, {
              shape: 'circle',
              x: t.x,
              y: t.y + 4,
              r: 44,
              delay: 0.9,
              dmg: 2,
              style: 'blast',
              color: '#ffb02a',
              src: 'a falling cap',
            });
            yield* leap(e, t.x, t.y, 0.9, 7);
            G.setAnim(e, 8);
            G.castSfx('stomp', e.x, e.y);
            act(e, 'shock', { x: e.x, y: e.y + 6, max: 150 + p * 25, v: 150, c0: '#ffd04a', c1: '#8a3a08' });
            yield k < p - 1 ? 0.55 : 1.7;
          }
        },
        *drag(p) {
          // a line cast at you. Dash to snap it, or she reels you in for a listen
          for (let k = 0; k < 1 + (p > 1); k++) {
            yield* waltz(0.5, 90);
            G.setAnim(e, 2);
            const q = lead(e, 0.15);
            const y0 = e.y - 10;
            const a = G.ang(e.x, y0, q.x, q.y);
            act(e, 'cast', { x: Math.round(e.x), y: Math.round(y0), ang: a, len: 230 });
            yield 0.78;
            const v = G.alive().find(t => {
              const dx = t.x - e.x;
              const dy = t.y - y0;
              const u = dx * Math.cos(a) + dy * Math.sin(a);
              const w = -dx * Math.sin(a) + dy * Math.cos(a);
              return u > 0 && u < 234 && Math.abs(w) < 9 && !(t.iframes > 0) && !(t.dashT > 0);
            });
            if (!v) {
              yield 0.3;
              continue;
            }
            G.castSfx('zap', v.x, v.y);
            const id = tie(e, 'p' + v.id, 'e' + e.id, {
              len: Math.max(40, G.dist(e.x, e.y, v.x, v.y)),
              reel: 58 + p * 8,
              dur: 5,
            });
            G.setAnim(e, 3);
            let got = false;
            yield* during(5, () => {
              if (!kit.ties.some(t => t.id === id)) return true;
              if (G.dist(v.x, v.y, e.x, e.y) < 34) {
                got = true;
                return true;
              }
            });
            G.cast('f2untie', id, 0);
            if (got) {
              yield* hold(e, v, { dur: 1.4, ox: 24, oy: -4, src: 'Hyphae' });
              G.setAnim(e, 1);
              yield 0.5;
              return;
            }
          }
          G.setAnim(e, 1);
          yield 0.8;
        },
        *network(p) {
          if (pods(e).length < 2) {
            yield* ATK.slam(p);
            return;
          }
          for (let k = 0; k < 2 + p; k++) {
            const L = pods(e);
            if (!L.length) break;
            G.setAnim(e, 1);
            const s = k;
            yield* during(0.35, dt => {
              const q = inside(e, A.cx + Math.cos(s * 2.2) * 80, A.cy + Math.sin(s * 2.2) * 50, 46);
              glide(e, q.x, q.y, 220, dt);
            });
            G.setAnim(e, 2);
            G.castSfx('laserCharge', e.x, e.y);
            for (const q of L) link(e.x, e.y - 4, q.x, q.y - 4, 0.8);
            if (p > 1 && k % 2) {
              L.forEach((q, i) => {
                const n = L[(i + 1) % L.length];
                if (L.length > 2 || !i) link(q.x, q.y - 4, n.x, n.y - 4, 0.8);
              });
            }
            yield 0.8;
          }
          yield 0.45;
        },
        *orbit(p) {
          // the pods waltz round her, and she waltzes round the room
          yield* sow(3);
          G.setAnim(e, 3);
          const L = pods(e).slice(0, 4);
          const w = G.R.pick([-1, 1]) * 0.62;
          const a0 = G.R.range(0, TAU);
          const Rr = 98;
          const at = L.map(q => ({ x: q.x, y: q.y }));
          const pos = (i, q) => {
            const a = a0 + (i / L.length) * TAU + w * q;
            return [e.x + Math.cos(a) * Rr, e.y + Math.sin(a) * Rr];
          };
          yield* during(0.9, (dt, q) => {
            glide(e, A.cx, A.cy, 200, dt);
            const k = Math.min(1, q / 0.85);
            L.forEach((o, i) => {
              const [x, y] = pos(i, 0);
              o.x = G.lerp(at[i].x, x, k);
              o.y = G.lerp(at[i].y, y, k);
            });
          });
          const S = L.map((o, i) =>
            bs(e, {
              shape: 'line',
              x: e.x,
              y: e.y,
              ang: a0 + (i / L.length) * TAU,
              len: Rr,
              w: 8,
              delay: 0.8,
              active: 6,
              tick: 0.8,
              spin: w,
              dmg: 1,
              style: 'beam',
              color: '#ffb02a',
              follow: e.id,
              sfx: 'laser',
            }),
          );
          const off = L.map(() => 0);
          G.setAnim(e, 1);
          yield* during(6.6, (dt, q) => {
            if (q > 0.8) glide(e, A.cx + Math.sin(q * 0.8) * 90, A.cy + Math.sin(q * 1.6) * 34, 70, dt);
            L.forEach((o, i) => {
              if (o.dead) {
                if (!off[i]) {
                  off[i] = 1;
                  G.stopStrike(S[i]);
                }
                return;
              }
              [o.x, o.y] = pos(i, q);
            });
            return off.every(k => k);
          });
          for (const s of S) G.stopStrike(s);
          L.forEach((o, i) => {
            if (!o.dead) {
              const p1 = inside(e, o.x, o.y, 20);
              o.x = p1.x;
              o.y = p1.y;
            }
          });
          yield 0.8;
        },
      };
      while (true) {
        const p = phase(e);
        if (p !== d.was) {
          d.was = p;
          G.cast('f2end', 0);
          inv(e, true);
          G.setAnim(e, 3);
          G.clearBullets(e.x, e.y, 500);
          G.castSfx('bossRoar', e.x, e.y);
          G.castFx('fungal_spores', e.x, e.y - 20, { n: 50, s: 140 });
          yield 0.9;
          inv(e, false);
          summon(e, 'fungal_sporeling', p, 5, 70);
          if (p === 3) {
            yield* ATK.orbit(3);
            continue;
          }
        }
        if (!pods(e).length && e.t - sown > 15) yield* sow(p === 1 ? 3 : 4);
        yield* waltz(p === 3 ? 0.5 : 0.9);
        yield* ATK[
          bag(
            e,
            [
              ['bulge', 'ropes', 'slam', 'drag'],
              ['bulge', 'ropes', 'slam', 'drag', 'network'],
              ['bulge', 'ropes', 'slam', 'drag', 'orbit'],
            ][p - 1],
          )
        ](p);
      }
    },
  };
}

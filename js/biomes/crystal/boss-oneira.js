// Prism Dream — boss: crystal_oneira.
'use strict';
{
  const HID = 32;
  const { sin, cos, abs, floor, round, min, max, hypot } = Math;
  const kit = G.kits.floor4;
  const {
    paint,
    poly,
    area,
    live,
    someone,
    find,
    during,
    glide,
    RGB,
    phase,
    SET,
    put,
    segD,
    refl,
    dots,
    beamLine,
    ringLine,
    upright,
    nearest,
    inA,
    lane,
    rush,
    stagger,
    dizzy,
    boss,
    enemy,
    rf,
  } = kit;
  const shared = G.kits.crystal;
  const { Q, RAIN } = shared;

  // ---------- BOSS: Oneira, the Dreaming Prism

  // She plays off her own reflections. BEAMS: she fires into a twin; the twin throws it out along the way it is FACING, in one ray, then three, and any
  // other twin it touches throws it on again. Twins turn to look at you, and every hit you land on one shoves its face along your shot.
  // COUNTER: get Oneira between a twin and where it is looking, and her own light comes back. Also: strike the true one in the hall of mirrors.

  paint(
    'crystal_pillar',
    14,
    34,
    1,
    px => {
      for (const [p, c] of [
        [
          [
            [7, 0],
            [1, 7],
            [1, 28],
            [7, 33],
          ],
          '#ffd0f0',
        ],
        [
          [
            [7, 0],
            [13, 7],
            [13, 28],
            [7, 33],
          ],
          '#e060b0',
        ],
        [
          [
            [7, 0],
            [4, 8],
            [4, 28],
            [7, 33],
            [10, 28],
            [10, 8],
          ],
          '#ff9ad8',
        ],
      ]) {
        poly(px.x, p, c);
      }
      px(4, 9, 1, 16, '#fff');
    },
    { oy: 24, outline: '#5a1a58' },
  );

  const twins = () => G.enemyList.filter(q => q.type === 'crystal_twin' && !q.dead).sort((a, b) => a.id - b.id);
  const RAYC = ['#ff3a6a', '#ffffff', '#3a8aff', '#2ae07a', '#ffd84a'];
  enemy('crystal_twin', {
    name: 'A Twin',
    hp: 9999,
    speed: 0,
    r: 12,
    cost: 9,
    fly: true,
    heavy: true,
    anchored: true,
    touch: 0,
    barY: 9000,
    color: '#8ad0ff',
    light: 40,
    sh: 22,
    immune: ['burn', 'poison', 'stun', 'slow'],
    draw(c, e, o) {
      const y = e.y + sin(e.t * 1.9 + e.id) * 2;
      const b = find('crystal_oneira');
      const hot = b && (b.anim === 5 || b.anim === 6 || b.anim === 7);
      G.glow(c, e.x, y - 6, hot ? 34 : 22, '#a8e4ff', hot ? 0.45 : 0.25);
      G.draw(c, 'crystal_twin', 0, e.x, y, o);
      const a = e.aux;
      G.draw(c, 'crystal_lens', 0, e.x + cos(a) * 19, y - 6 + sin(a) * 17, { rot: a, sx: hot ? 1.25 : 1 });
    },
    onHurt(e, dmg, pid, ang) {
      const b = find('crystal_oneira');
      if (!b || b.anim !== 9) e.aux = G.r2(G.turn(e.aux, ang, b && b.anim === 6 ? 0.05 : 0.15));
      if (!(e.data.ck > G.time)) {
        e.data.ck = G.time + 0.15;
        G.castSfx('clink', e.x, e.y);
        G.castFx('spark', e.x, e.y - 6, { color: '#fff' });
      }
      return 0;
    },
  });
  let netF = -1;
  let netL = [];
  /** the light network, traced from replicated positions and facings: [{x0,y0,x1,y1,c,g}] g=0 is the shot into the first twin */
  const network = e => {
    if (netF === G.frame) return netL;
    netF = G.frame;
    const W = twins();
    const out = (netL = []);
    if (!W.length) return out;
    const first = W[abs(round(e.aux2)) % W.length];
    const n = phase(e) ? 3 : 1;
    const seen = new Set([first]);
    const q = [first];
    out.push({ x0: e.x, y0: e.y - 8, x1: first.x, y1: first.y - 6, c: '#ffffff', g: 0 });
    while (q.length && out.length < 14) {
      const w = q.shift();
      for (let k = 0; k < n; k++) {
        const a = w.aux + (k - (n - 1) / 2) * 0.4;
        const ca = cos(a);
        const sa = sin(a);
        const x = w.x;
        const y = w.y - 6;
        let L = 12;
        let hit = null;
        for (; L < 470 && G.shootable(G.tileAt(x + ca * L, y + sa * L)); L += 5) {
          hit = W.find(v => v !== w && hypot(v.x - x - ca * L, v.y - 6 - y - sa * L) < 11);
          if (hit) break;
        }
        out.push({
          x0: x,
          y0: y,
          x1: hit ? hit.x : x + ca * L,
          y1: hit ? hit.y - 6 : y + sa * L,
          c: n > 1 ? RAYC[k * 1] : '#ffffff',
          g: 1,
        });
        if (hit && !seen.has(hit)) {
          seen.add(hit);
          q.push(hit);
        }
      }
    }
    return out;
  };
  const drawNet = c => {
    const e = find('crystal_oneira');
    if (!e || (e.anim !== 5 && e.anim !== 6 && e.anim !== 7)) return;
    c.save();
    for (const s of network(e)) {
      const L = hypot(s.x1 - s.x0, s.y1 - s.y0);
      if (e.anim === 6) {
        beamLine(c, s.x0, s.y0, s.x1, s.y1, 6 + sin(e.t * 55), s.g ? (s.c === '#ffffff' ? '#ff9ad8' : s.c) : '#ffc0f0');
        G.glow(c, s.x1, s.y1, 16, s.c, 0.6);
      } else {
        const k = e.anim === 7;
        c.globalAlpha = k ? 1 : 0.85;
        if (k) {
          c.strokeStyle = '#ff2a5a';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(s.x0, s.y0);
          c.lineTo(s.x1, s.y1);
          c.stroke();
        }
        c.fillStyle = k ? '#ff2a5a' : s.g && s.c !== '#ffffff' ? s.c : '#ff3a8a';
        dots(c, s.x0, s.y0, s.x1, s.y1, k ? 5 : 9, k ? 3 : 2, e.t * 60);
      }
    }
    c.restore();
  };
  const netHurt = () => {
    const e = find('crystal_oneira');
    if (!e || e.anim !== 6 || e.at < 0.05) return;
    const L = network(e);
    for (const p of G.locals()) {
      if (upright(p) && p.iframes <= 0 && !(p.dashT > 0)) {
        for (const s of L) {
          if (segD(p.x, p.y - 3, s.x0, s.y0, s.x1, s.y1) < 5.5) {
            G.damagePlayer(p, G.dmgOf(1), s.g ? 'refracted light' : 'a beam of light');
            break;
          }
        }
      }
    }
  };
  kit.netHurtRef = netHurt;
  kit.drawNetRef = drawNet;
  /** host: twins skate. mode idle = orbit her · aim = flank the player and stare · lock/fire = hold (slow turn) */
  const twinStep = (e, dt) => {
    const D = e.data;
    const W = twins();
    const want = D.on === 2 ? 1 + D.ph : 0;
    if (W.length < want && !(D.tw > G.time)) {
      D.tw = G.time + 0.4;
      const k = G.spawnEnemy('crystal_twin', e.x + G.R.range(-30, 30), e.y, { room: e.room, owner: e.id });
      if (k) {
        k.spawnT = 0;
        k.aux = G.R.range(0, 6);
        G.castFx('f4_burst', k.x, k.y, { n: 18, cols: ['#fff', '#8ad0ff'], sp: 90 });
      }
    }
    const A = area(e);
    const t = nearest(e);
    const a0 = G.ang(e.x, e.y, t.x, t.y);
    const M = e.anim;
    W.forEach((w, i) => {
      let x, y;
      let sp = 95;
      let tn = 1.5;
      if (M === 5) {
        const a = a0 + [1.25, -1.25, 2.7][i % 3] * (D.flip || 1);
        x = t.x + cos(a) * 98;
        y = t.y + sin(a) * 80;
        sp = 105;
      } else if (M === 6 || M === 7) {
        x = w.x;
        y = w.y;
        tn = M === 7 ? 0 : 0.34 + 0.1 * D.ph;
      } else {
        const a = e.t * 0.9 + (i * TAU) / W.length;
        x = e.x + cos(a) * 82;
        y = e.y + sin(a) * 60;
      }
      [x, y] = inA(A, x, y, 24);
      const d = hypot(x - w.x, y - w.y);
      const s = min(d, sp * min(1, d / 30) * dt);
      if (d > 1) {
        w.x += ((x - w.x) / d) * s;
        w.y += ((y - w.y) / d) * s;
      }
      const q = nearest(w);
      if (tn) {
        w.aux = G.r2(G.turn(w.aux, G.ang(w.x, w.y - 6, q.x, q.y - 3), tn * dt * (M === 5 ? 1.7 : 1)));
      }
    });
    if (M === 6) {
      const back = network(e).some(s => s.g && segD(e.x, e.y - 8, s.x0, s.y0, s.x1, s.y1) < 15);
      D.burn = back ? (D.burn || 0) + dt : 0;
      if (back && G.frame % 6 === 0) G.castFx('spark', e.x, e.y - 8, { color: '#ff9ad8' });
      if (D.burn > 0.3) {
        D.burn = 0;
        G.castFx('f4_burst', e.x, e.y, { n: 40, cols: RAIN, sp: 160, size: 2 });
        stagger.crystal_oneira(e, 3.4);
      }
    }
  };
  /** glass shards skating off every wall, then racing home to where she will re-form */
  const shardAt = (q, i) => {
    const R = G.rng(q.seed + i * 7);
    const a = R.range(0, TAU);
    const s = R.range(120, 175);
    const u = min(q.t, q.back);
    const x = refl(q.x + cos(a) * s * u, q.A[0], q.A[2]);
    const y = refl(q.y + sin(a) * s * u, q.A[1], q.A[3]);
    const k = G.clamp((q.t - q.back) / (q.life - q.back), 0, 1);
    const e = k * k;
    return [x + (q.tx - x) * e, y + (q.ty - y) * e, a + q.t * 7];
  };
  SET.shards = {
    init(q) {
      q.P = [];
    },
    step(q) {
      q.P = Array.from({ length: q.n }, (_, i) => shardAt(q, i));
    },
    hit: (q, p) => (q.t > 0.4 && q.P.some(s => hypot(p.x - s[0], p.y - 3 - s[1]) < 8) ? 1 : 0),
    draw(c, q) {
      ringLine(c, q.tx, q.ty, 34 * min(1, q.t / q.back), '#ff5a8a', 0.9, 2);
      G.glow(c, q.tx, q.ty, 40, '#ff9ad8', 0.15 + (0.3 * q.t) / q.life);
    },
    over(c, q) {
      q.P.forEach((s, i) => {
        G.draw(c, 'crystal_sh' + (i % 6), 0, s[0], s[1], { rot: s[2], sx: 1.15 });
        if ((G.frame + i) % 4 === 0) G.part({ x: s[0], y: s[1], life: 0.4, col: RAIN[i % 6], size: 2 });
      });
    },
  };
  /** prism cage: pillars joined by light, closing and turning. One side is always open, and the open side moves */
  SET.cage = {
    at(q) {
      const u = max(0, q.t - q.wait);
      const k = min(1, u / (q.life - q.wait));
      const r = q.t < q.wait ? q.r0 : G.lerp(q.r0, q.r1, k);
      const a = q.a + q.w * q.t;
      const st = u / q.step;
      const g = floor(st) * q.d;
      return {
        r,
        g: ((g % q.n) + q.n) % q.n,
        nx: (((g + q.d) % q.n) + q.n) % q.n,
        f: st % 1,
        P: Array.from({ length: q.n }, (_, i) => [
          q.x + cos(a + (i / q.n) * TAU) * r,
          q.y + sin(a + (i / q.n) * TAU) * r * 0.86,
        ]),
      };
    },
    hit(q, p) {
      if (q.t < q.wait) return 0;
      const s = SET.cage.at(q);
      return s.P.some((v, i) => i !== s.g && segD(p.x, p.y - 3, ...v, ...s.P[(i + 1) % q.n]) < 5) ? 1 : 0;
    },
    over(c, q) {
      const s = SET.cage.at(q);
      const on = q.t > q.wait;
      s.P.forEach((v, i) => {
        const w = s.P[(i + 1) % q.n];
        if (i === s.g) {
          c.fillStyle = '#7dffe0';
          c.globalAlpha = 0.7;
          dots(c, ...v, ...w, 9, 2, q.t * 20);
        } else if (on) {
          const soon = i === s.nx && s.f > 0.55;
          if (soon && G.frame % 6 < 3) {
            c.fillStyle = '#7dffe0';
            dots(c, ...v, ...w, 6, 2);
          } else {
            beamLine(c, ...v, ...w, 4, RAIN[i % 6]);
          }
        } else {
          c.fillStyle = '#ff4a8a';
          c.globalAlpha = 0.8;
          dots(c, ...v, ...w, 7, 2, q.t * 40);
        }
      });
      c.globalAlpha = 1;
      const z = max(0, 1 - q.t * 3) * 60;
      s.P.forEach(v => G.draw(c, 'crystal_pillar', 0, v[0], v[1] - z));
    },
  };
  const oGlide = function* (e, t, sp = 82) {
    yield* during(e, t, (e, d, u) => {
      const q = nearest(e);
      const a = G.ang(e.x, e.y, q.x, q.y);
      const D = G.dist(e.x, e.y, q.x, q.y);
      G.ai.go(e, a + (D < 95 ? 2.4 : D > 160 ? 0.4 : 1.45) * (e.data.side || 1), sp * (0.8 + 0.35 * sin(u * 4)), d);
    });
    e.data.side = G.R.pick([1, -1]);
  };
  const oBeam = function* (e) {
    const D = e.data;
    const n = D.ph ? 2 : 1;
    for (let i = 0; i < n; i++) {
      if (!twins().length) yield 0.5;
      D.flip = G.R.pick([1, -1]);
      e.aux2 = G.R.i(0, max(0, twins().length - 1));
      G.setAnim(e, 5);
      G.castSfx('laserCharge', e.x, e.y);
      yield* oGlide(e, 1.25 - 0.1 * D.ph, 60);
      G.setAnim(e, 7);
      yield 0.5;
      G.setAnim(e, 6);
      G.castSfx('laser', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 5 });
      yield* oGlide(e, 2.1 + 0.3 * D.ph, 26);
      G.setAnim(e, 0);
      yield* oGlide(e, 0.35);
    }
    yield 0.4;
  };
  const oShatter = function* (e) {
    const D = e.data;
    const A = area(e);
    const box = [A.x0 + 8, A.y0 + 8, A.x1 - 8, A.y1 - 8].map(round);
    for (let i = 0; i < 1 + (D.ph > 0); i++) {
      G.setAnim(e, 3);
      yield 0.55;
      const W = twins();
      const t = someone(e);
      const at = i || !W.length ? inA(A, t.x + G.R.pick([-60, 60]), t.y + G.R.range(-40, 40), 34) : [W[0].x, W[0].y];
      const life = 2.9 - 0.2 * D.ph;
      e.flags |= HID;
      G.castSfx('shatter', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y, { n: 40, cols: RAIN, sp: 180, size: 2 });
      put('shards', {
        x: e.x,
        y: e.y,
        tx: round(at[0]),
        ty: round(at[1]),
        n: 9 + D.ph * 2,
        seed: G.R.i(1, 9999),
        A: box,
        back: life - 0.75,
        life,
        src: 'a glass shard',
      });
      G.strike({
        team: 'e',
        shape: 'circle',
        x: at[0],
        y: at[1],
        r: 34,
        delay: life,
        style: 'blast',
        color: '#ff9ad8',
        src: 'a dream re-forming',
        sfx: 'ice',
      });
      if (W[0] && !i) {
        W[0].x = e.x;
        W[0].y = e.y;
      }
      yield life;
      [e.x, e.y] = at;
      e.flags &= ~HID;
      G.setAnim(e, 8);
      G.castFx('f4_burst', e.x, e.y, { n: 30, cols: RAIN, sp: 130, size: 2 });
      yield i || !D.ph ? 1.1 : 0.4;
    }
    G.setAnim(e, 0);
  };
  const oCage = function* (e) {
    const D = e.data;
    const n = 5 + (D.ph > 1 ? 1 : 0);
    const L = D.ph === 2 ? live() : [someone(e)];
    const life = 4.6;
    G.setAnim(e, 2);
    yield 0.4;
    for (const p of L) {
      put('cage', {
        x: p.x,
        y: p.y,
        n,
        a: G.R.range(0, 6),
        w: (G.R.chance(0.5) ? 1 : -1) * (0.32 + 0.1 * D.ph),
        r0: 82,
        r1: 34,
        d: G.R.pick([1, -1]),
        step: 1.25,
        wait: 0.95,
        life,
        src: 'a prism cage',
      });
    }
    G.castSfx('ice', L[0].x, L[0].y);
    G.setAnim(e, 0);
    yield* oGlide(e, life - 0.75);
    for (const p of L) {
    }
    const cs = kit.sets.filter(q => q.k === 'cage');
    for (const q of cs) {
      G.strike({
        team: 'e',
        shape: 'circle',
        x: q.x,
        y: q.y,
        r: 40,
        delay: 0.7,
        style: 'blast',
        color: '#ff9ad8',
        src: 'a prism cage',
        sfx: 'shatter',
      });
    }
    yield* oGlide(e, 1);
  };
  /** tips onto her point and skates a zig-zag, throwing up splinters */
  const oSkate = function* (e) {
    const D = e.data;
    const n = 3 + D.ph;
    for (let i = 0; i < n; i++) {
      const t = someone(e);
      const a = G.ang(e.x, e.y, t.x, t.y) + G.R.range(-0.12, 0.12);
      const L = min(290, G.dist(e.x, e.y, t.x, t.y) + 110);
      const w = i ? 0.42 : 0.7;
      G.setAnim(e, 3);
      e.face = cos(a) > 0 ? 1 : -1;
      lane(e, a, L, 26, w);
      yield w;
      G.setAnim(e, 10);
      G.castSfx('ice', e.x, e.y);
      let c = 0;
      let s = 1;
      yield* rush(e, a, L, 310, d => {
        if ((c += d) > 0.11) {
          c = 0;
          s = -s;
          G.shoot({
            k: RGB[i % 3],
            x: e.x,
            y: e.y + 8,
            a: a + s * 1.35,
            s: 2,
            acc: 48,
            max: 84,
            delay: 0.35,
            src: 'a splinter',
          });
          G.castFx('f4_burst', e.x, e.y + 20, { n: 4, cols: ['#fff', '#d8f4ff'], sp: 60, life: 0.4 });
        }
      });
    }
    G.setAnim(e, 8);
    yield 1.15;
    G.setAnim(e, 0);
  };
  const echoes = () => G.enemyList.filter(q => q.type === 'crystal_echo' && !q.dead);
  const gather = () => {
    const b = find('crystal_oneira');
    if (b) b.data.tell = 0;
    for (const q of echoes()) {
      G.castFx('f4_burst', q.x, q.y, { n: 16, cols: ['#fff', '#8ab8ff'], sp: 80 });
      G.killEnemy(q, 0, true);
    }
  };
  enemy('crystal_echo', {
    name: 'A Reflection',
    hp: 26,
    speed: 0,
    r: 15,
    cost: 1,
    fly: true,
    heavy: true,
    anchored: true,
    noShadow: true,
    color: '#8ab8ff',
    draw(c, e, o) {
      const b = find('crystal_oneira');
      const y = e.y + sin(e.t * 1.6 + 2) * 3;
      G.draw(c, 'crystal_echo', b ? phase(b) : 0, e.x, y, { flash: o.flash, alpha: 0.8 + 0.12 * sin(e.t * 5 + e.id) });
      const k = floor(e.t * 40) % 90;
      c.globalAlpha = 0.5;
      c.fillStyle = '#d8f0ff';
      if (k < 66) c.fillRect(round(e.x - 14), round(y - 40 + k), 28, 1);
      c.globalAlpha = 1;
    },
    *brain(e) {
      yield 60;
    },
    onDeath(e) {
      const b = find('crystal_oneira');
      if (b) b.data.tell = 0;
      G.castSfx('shatter', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y, { n: 26, cols: ['#fff', '#8ab8ff', '#d8f0ff'], sp: 120, size: 2 });
      G.pat('ring', {
        n: 9,
        k: 'crystal_b',
        x: e.x,
        y: e.y,
        a: G.R.range(0, 1),
        s: 60,
        delay: 0.3,
        src: 'a broken reflection',
      });
    },
  });
  /** hall of mirrors: she and her images surround someone and lunge through, one after another. Only she has shards, a glow and a shadow */
  const oMirrors = function* (e) {
    const D = e.data;
    const A = area(e);
    const n = 3 + D.ph;
    const t = someone(e);
    G.castSfx('teleport', e.x, e.y);
    G.setAnim(e, 2);
    yield 0.4;
    e.flags |= HID;
    G.castFx('f4_burst', e.x, e.y, { n: 40, cols: RAIN, sp: 160, size: 2 });
    yield 0.3;
    const a0 = G.R.range(0, TAU);
    const at = i => inA(A, t.x + cos(a0 + (i / (n + 1)) * TAU) * 112, t.y + sin(a0 + (i / (n + 1)) * TAU) * 92, 26);
    const me = G.R.i(0, n);
    const all = [];
    for (let i = 0; i <= n; i++) {
      const [x, y] = at(i);
      G.castFx('f4_in', x, y, { n: 12, r: 36, cols: RAIN });
      if (i === me) {
        e.x = x;
        e.y = y;
        all.push(e);
      } else {
        const k = G.spawnEnemy('crystal_echo', x, y, { room: e.room, owner: e.id });
        if (k) {
          k.spawnT = 0.3;
          all.push(k);
        }
      }
    }
    yield 0.3;
    e.flags &= ~HID;
    G.setAnim(e, 0);
    D.tell = e.maxHp * 0.012;
    G.castSfx('chime', e.x, e.y);
    yield 1.1 - 0.15 * D.ph;
    const order = G.R.shuffle(all.filter(q => q !== e));
    order.push(e);
    for (const q of order) {
      if (q.dead) continue;
      const v = nearest(q);
      const a = G.ang(q.x, q.y, v.x, v.y);
      lane(q, a, 230, 24, 0.5);
      if (q === e) G.setAnim(e, 3);
      G.castSfx('dash', q.x, q.y);
      yield 0.5;
      if (q.dead) continue;
      if (q === e) G.setAnim(e, 10);
      yield* rush(q, a, 225, 430);
      yield 0.08;
    }
    gather();
    G.setAnim(e, 8);
    yield 1.2;
    G.setAnim(e, 0);
  };
  boss('crystal_oneira', {
    name: 'Oneira',
    title: 'The Sleeper in the Glass',
    hp: 1150,
    speed: 40,
    r: 17,
    color: Q.pk,
    sh: 26,
    sayY: 56,
    kids: ['crystal_echo', 'crystal_twin'],
    tick(e, dt) {
      twinStep(e, dt);
    },
    *prowl(e, t) {
      yield* oGlide(e, t);
    },
    reset(e) {
      gather();
    },
    hurt(e, dmg) {
      const D = e.data;
      if (D.tell > 0 && echoes().length && (D.tell -= dmg) <= 0) {
        D.tell = 0;
        stagger.crystal_oneira(e, 3.2);
      }
      return dmg;
    },
    draw(c, e, o) {
      const ph = phase(e);
      const y = e.y + sin(e.t * 1.6) * 3;
      const hid = e.flags & HID;
      if (hid) return;
      G.glow(c, e.x, y - 10, 60, ph === 2 ? '#ff4aa0' : '#ffb8ff', 0.32);
      const sh = i => {
        const a = e.t * (e.anim ? 2.6 : 1.1) + (i * TAU) / 6;
        const R = 31 + (e.anim ? sin(e.at * 6) * 5 : 0);
        return [e.x + cos(a) * R, y - 8 + sin(a) * R * 0.42, sin(a)];
      };
      for (let i = 0; i < 6; i++) {
        const s = sh(i);
        if (s[2] < 0) G.draw(c, 'crystal_sh' + i, 0, s[0], s[1]);
      }
      const sp = e.anim === 2 ? max(0.15, 1 - e.at * 1.9) : e.anim === 3 ? 1 + sin(e.at * 40) * 0.04 : 1;
      G.draw(c, 'crystal_oneira', ph, e.x, y, {
        flash: o.flash,
        sx: sp,
        sy: 1 + (1 - sp) * 0.3,
        rot:
          e.anim === 9
            ? 0.2 + sin(e.at * 2) * 0.05
            : e.anim === 8
              ? 0.16 * sin(e.at * 7) * max(0, 1 - e.at)
              : e.anim === 10
                ? e.face * 0.55
                : e.anim === 0
                  ? sin(e.t * 1.3) * 0.07
                  : 0,
      });
      dizzy(c, e, 52);
      for (let i = 0; i < 6; i++) {
        const s = sh(i);
        if (s[2] >= 0) G.draw(c, 'crystal_sh' + i, 0, s[0], s[1]);
      }
      if (ph < 2 && G.frame % 70 === 0) {
        G.part({
          x: e.x + 12,
          y: y - 34,
          vx: 7,
          vy: -11,
          life: 1.6,
          shape: 'fn',
          fn: (q, p) => {
            q.globalAlpha = 1 - p.t / p.life;
            G.text(q, 'z', round(p.x + sin(p.t * 3) * 3), round(p.y), '#fff', 'c', 2);
          },
        });
      }
      if (G.frame % 7 === 0) {
        G.part({ x: e.x + rf(-24, 24), y: y + rf(-40, 24), vy: -8, life: 0.8, col: G.R.pick(RAIN), size: 2 });
      }
    },
    *intro(e) {
      G.castFx('f4_cam', e.x, e.y, { t: 3.6 });
      yield 1.7;
      G.castSfx('chime', e.x, e.y);
      RAIN.forEach((col, i) =>
        G.castFx('f4_ring', e.x, e.y - 8, { a: 6 + i * 6, b: 60 + i * 26, col, size: 3, life: 0.6 + i * 0.12 }),
      );
      G.setAnim(e, 3);
      G.castSfx('bossRoar', e.x, e.y);
      G.castFx('f4_shake', e.x, e.y, { n: 6 });
      yield 1.6;
      G.setAnim(e, 0);
    },
    *shift(e, p) {
      G.setAnim(e, 3);
      0;
      G.castSfx('bossRoar', e.x, e.y);
      G.castSfx('shatter', e.x, e.y);
      G.castFx('f4_burst', e.x, e.y, { n: 50, cols: RAIN, sp: 180, size: 2 });
      G.castFx('f4_shake', e.x, e.y, { n: 9 });
      yield 1.1;
      const A = area(e);
      yield* glide(e, A.cx, A.cy, 0.8);
      RAIN.forEach((col, i) =>
        G.castFx('f4_ring', e.x, e.y - 8, { a: 6, b: 90 + i * 30, col, size: 3, life: 0.7 + i * 0.1 }),
      );
      yield 0.5;
      G.setAnim(e, 0);
    },
    phases: [
      [oBeam, oShatter, oSkate, oBeam, oCage],
      [oBeam, oMirrors, oSkate, oCage, oShatter],
      [
        oBeam,
        function* (e) {
          yield* oSkate(e);
          yield* oBeam(e);
        },
        oMirrors,
        oShatter,
        oCage,
      ],
    ],
  });
}

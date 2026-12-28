// deeprelics.js — the third set of relics, with their stars and fusions. Same rules as relics.js and build.js (see DESIGN.md).
// Builds they serve: slowing and zoning, burning, standing your ground, long shots, and a few from the Sunken Trench.
'use strict';
{
  const { st, every, count, proc, hit, add, def, S, F } = G.rx;
  const { round, min, max, hypot, cos, sin } = Math;
  const TAU = Math.PI * 2;
  const soon = (p, fn, t = 0.05) => G.later(p, t, fn);
  const near = (p, r = 150) => G.enemiesIn(p.x, p.y, r);
  const gap = (p, e) => G.dist(p.x, p.y, e.x, e.y) - e.r;
  const lv = (p, id) => G.lvOf(p, id);
  const PAL = {
    k: '#1a1620',
    s: '#5e6880',
    S: '#a8b4c8',
    W: '#e6ecf4',
    b: '#4a2f22',
    B: '#8a5c36',
    L: '#c49a6c',
    g: '#8a5f26',
    G: '#d0983a',
    Y: '#f6d88a',
    r: '#5e1826',
    R: '#a83a38',
    P: '#dc7c6a',
    t: '#1d454e',
    T: '#3a7f84',
    C: '#9cd8d8',
    u: '#33294c',
    U: '#64558c',
    V: '#aa9cd4',
    o: '#8c7e64',
    O: '#d4c8a4',
    e: '#465030',
    E: '#84934e',
  };
  const art = s => {
    const L = s.trim().split(/\s+/);
    return px =>
      L.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          if (PAL[r[x]]) px(x, y, 1, 1, PAL[r[x]]);
        }
      });
  };
  const relic = (rarity, id, name, desc, o, pic, d2, o2, d3, o3) => {
    def(rarity, id, name, desc, o, art(pic));
    S(id, d2, o2, d3, o3);
  };
  /** distance from a point to a segment */
  const segD = (x, y, x0, y0, x1, y1) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const L = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L));
    return hypot(x - x0 - dx * u, y - y0 - dy * u);
  };

  // ═════════ drawn on every machine ═════════
  Object.assign(G.fxTypes, {
    /** a chalk line on the floor, fading at the end */
    r_chalk: (x, y, o) =>
      G.part({
        x,
        y,
        life: o.life,
        ground: true,
        fn(c, q) {
          const k = q.t > q.life - 0.6 ? (q.life - q.t) / 0.6 : 1;
          const L = hypot(o.x2 - x, o.y2 - y);
          c.globalAlpha = 0.85 * k;
          for (let d = 0; d <= L; d += 2) {
            const u = d / (L || 1);
            const px = round(x + (o.x2 - x) * u);
            const py = round(y + (o.y2 - y) * u);
            c.fillStyle = (px * 7 + py * 3) % 5 ? '#e6ecf4' : '#a8b4c8';
            c.fillRect(px, py, 2, 1);
          }
          c.globalAlpha = 1;
        },
      }),
    /** a drowned lantern left where a foe died: a little cage of teal light */
    r_lantern: (x, y, o) =>
      G.part({
        x,
        y,
        life: o.life,
        ground: true,
        fn(c, q) {
          const k = q.t > q.life - 0.5 ? (q.life - q.t) / 0.5 : min(1, q.t * 4);
          const bob = round(sin(q.t * 3) * 1.5);
          c.globalAlpha = 0.22 * k;
          c.strokeStyle = '#9cd8d8';
          c.beginPath();
          c.arc(x, y, 46, 0, TAU);
          c.stroke();
          c.globalAlpha = k;
          c.fillStyle = '#5e6880';
          c.fillRect(x - 3, y - 9 + bob, 6, 1);
          c.fillRect(x - 3, y - 2 + bob, 6, 1);
          c.fillStyle = '#9cd8d8';
          c.fillRect(x - 2, y - 8 + bob, 4, 6);
          c.fillStyle = '#e6ecf4';
          c.fillRect(x - 1, y - 6 + bob, 2, 2);
          if (Math.random() < 0.08)
            G.part({ x: x + (Math.random() - 0.5) * 30, y: y + 4, vy: -14, life: 1, col: '#9cd8d8' });
          c.globalAlpha = 1;
        },
      }),
    /** the phantom bell's toll */
    r_toll: (x, y, o) => {
      G.part({ x, y, shape: 'ring', r0: 6, r1: o.r || 120, life: 0.45, col: '#f6d88a', size: 2 });
      G.part({ x, y, shape: 'ring', r0: 4, r1: (o.r || 120) * 0.7, life: 0.5, col: '#d0983a', size: 1 });
    },
  });

  // ═════════ common ═════════
  relic(
    'common',
    'chalkline',
    'Chalk Line',
    'Dashing draws a chalk line behind you for 3s. Foes that cross it are slowed.',
    {
      onDash(p) {
        const s = st(p);
        s.clx = p.x;
        s.cly = p.y;
      },
      onDashEnd(p) {
        const s = st(p);
        if (s.clx == null || hypot(p.x - s.clx, p.y - s.cly) < 10) return;
        const life = lv(p, 'chalkline') >= 3 ? 5 : 3;
        (s.chalk = s.chalk || []).push({ x0: s.clx, y0: s.cly, x1: p.x, y1: p.y, u: G.time + life, hit: {} });
        s.chalk = s.chalk.slice(-16);
        G.castFx('r_chalk', round(s.clx), round(s.cly), { x2: round(p.x), y2: round(p.y), life });
        s.clx = null;
      },
      update(p) {
        const s = st(p);
        if (!s.chalk || !s.chalk.length || G.frame % 3) return;
        s.chalk = s.chalk.filter(q => q.u > G.time);
        const L = lv(p, 'chalkline');
        for (const q of s.chalk) {
          const cx = (q.x0 + q.x1) / 2;
          const cy = (q.y0 + q.y1) / 2;
          for (const e of G.enemiesIn(cx, cy, hypot(q.x1 - q.x0, q.y1 - q.y0) / 2 + 14)) {
            if (segD(e.x, e.y, q.x0, q.y0, q.x1, q.y1) > e.r + 5 || G.time < (q.hit[e.id] || 0)) continue;
            q.hit[e.id] = G.time + 0.6;
            add(e, L >= 3 ? { slow: 1.6, mark: 2 } : { slow: 1.6 });
            if (L >= 2) hit(p, e, 14);
          }
        }
      },
    },
    `
  ..........WW  .........WSW  ........WSs.  .......WSs..  ......WSs...  .....WSs....  ....kSs.....  ...k.s......  ............  .W.W.W.W....  W.W.W.W.....  ............`,
    'Foes crossing it also take 14 damage.',
    {},
    'The line lasts 5s, and foes crossing it are Marked.',
    {},
  );
  relic(
    'common',
    'wetmatches',
    'Damp Matches',
    'Your first hit on each foe sets it alight. Burning foes take +8% damage from you.',
    {
      onHit(p, d, e, o) {
        if (!proc(o)) return;
        if (e.flags & 2) return d * 1.08;
        const s = st(p);
        s.wm = s.wm || {};
        if (s.wm[e.id]) return;
        s.wm[e.id] = 1;
        add(e, { burn: 4 });
      },
      onFloor(p) {
        st(p).wm = {};
      },
    },
    `
  ........RP..  ..C....RPPR.  .CTC...rRRr.  ..C.....BL..  .......BL...  ......BL....  ..RP.BL.....  .RPPBL......  .rRBL.......  ..BL........  .BL.........  bB..........`,
    'The bonus grows to +18%.',
    { onHit: (p, d, e) => (e.flags & 2 ? d * 1.09 : d) },
    'Every 12th hit on a burning foe bursts, setting its neighbours alight.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && e.flags & 2 && count(p, 'wm3', 12)) {
          soon(p, () => G.nova(p, e.x, e.y, 46, 18, { status: { burn: 4 }, color: '#dc7c6a', sfx: 'fire' }));
        }
      },
    },
  );
  relic(
    'common',
    'sparewick',
    'Spare Wick',
    'Using an ability lights your next 3 basic attacks: they deal +15% damage and set what they hit alight.',
    {
      onAbility(p) {
        st(p).sw = lv(p, 'sparewick') >= 2 ? 5 : 3;
      },
      onFire(p) {
        const s = st(p);
        if (s.sw > 0) {
          s.sw--;
          s.swu = G.time + 0.5;
        }
      },
      onHit(p, d, e, o) {
        if (!proc(o) || G.time > (st(p).swu || 0)) return;
        add(e, { burn: 3 });
        return d * (lv(p, 'sparewick') >= 3 ? 1.3 : 1.15);
      },
    },
    `
  .....Y......  ....YGY.....  ....GRG.....  .....k......  ...oOOOo....  ..oO...Oo...  ..O.oOo.O...  ..O.O.O.O...  ..O.oOo.O...  ..oO...Oo...  ...oOOOo....  ............`,
    'Five attacks instead of three.',
    {},
    'Lit attacks deal +30% damage.',
    {},
  );

  // ═════════ rare ═════════
  /** the clapper's toll: three rings out from where you dashed, shoving, hurting and silencing bullets */
  const toll = (p, x, y, stun) => {
    G.castSfx('bell', x, y);
    G.emit('r_tolled', p, x, y);
    for (let i = 0; i < 3; i++) {
      soon(
        p,
        () => {
          const r = 44 + i * 40;
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'ring',
            x,
            y,
            r,
            r2: r - 44,
            delay: 0,
            active: 0.1,
            dmg: 24,
            kb: 170,
            status: stun ? { stun: 0.6 } : undefined,
            style: 'none',
          });
          G.clearBullets(x, y, r);
          G.castFx('r_toll', x, y, { r });
        },
        0.01 + i * 0.09,
      );
    }
  };
  relic(
    'rare',
    'bellclapper',
    'Bell Clapper',
    'Every 3rd dash tolls: three rings of sound roll out, shoving and hurting foes and silencing bullets.',
    {
      onDash(p) {
        if (count(p, 'bcl', lv(p, 'bellclapper') >= 2 ? 2 : 3)) toll(p, p.x, p.y, lv(p, 'bellclapper') >= 3);
      },
    },
    `
  .....kk.....  ....kGGk....  .....gG.....  .....gG.....  .....gG.....  .....gG.....  .....gG.....  ....gGGg....  ...gGYYGg...  ...gGYGGg...  ...ggGGgg...  ....gggg....`,
    'It tolls every 2nd dash.',
    {},
    'The toll also stuns.',
    {},
  );
  relic(
    'rare',
    'hermitshell',
    "Hermit's Shell",
    'Hold still for a second and you draw in: the next blow while you are still is blocked. Once every 12s.',
    {
      update(p, dt) {
        const s = st(p);
        s.still = p.moving || p.dashT > 0 ? 0 : (s.still || 0) + dt;
      },
      onHurt(p, d) {
        const s = st(p);
        if (!(d > 0) || !(s.still >= 1) || !every(p, 'hsh', lv(p, 'hermitshell') >= 2 ? 8 : 12)) return d;
        G.float(p.x, p.y - 16, 'SHELL', '#d4c8a4');
        G.castSfx('clink', p.x, p.y);
        G.castFx('blast', p.x, p.y, { r: 20, color: '#d4c8a4' });
        p.iframes = max(p.iframes || 0, 0.6);
        G.emit('r_shell', p);
        if (lv(p, 'hermitshell') >= 3) {
          for (let i = 0; i < 10; i++) {
            G.rx.shot(p, {
              k: 'r_needle',
              x: p.x,
              y: p.y - 4,
              a: (i / 10) * TAU,
              s: 220,
              dmg: 16,
              life: 0.6,
              pierce: 1,
            });
          }
        }
        return 0;
      },
    },
    `
  ............  ....oOOOo...  ...oOWOOOo..  ..oOOkkoOOo.  ..oOk..koOo.  ..oOk.Ok.Oo.  ..oOOkkk.Oo.  ...oOOOOOo..  .RRooooooo..  RPPR........  rRRr........  ............`,
    'Once every 8s.',
    {},
    'A blocked blow throws ten spines back out.',
    {},
  );
  relic(
    'rare',
    'soundingline',
    'Sounding Line',
    'Hitting a distant foe also strikes the foe nearest it, for 40% of the damage.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || gap(p, e) < 95) return;
        const n = lv(p, 'soundingline') >= 3 ? 2 : 1;
        const k = lv(p, 'soundingline') >= 2 ? 0.6 : 0.4;
        const L = G.enemiesIn(e.x, e.y, 90)
          .filter(q => q !== e)
          .sort((a, b) => G.dist(a.x, a.y, e.x, e.y) - G.dist(b.x, b.y, e.x, e.y))
          .slice(0, n);
        for (const q of L) {
          soon(p, () => {
            G.castFx('h_bolt', round(e.x), round(e.y), { x: round(q.x), y: round(q.y) });
            hit(p, q, d * k);
          });
        }
      },
    },
    `
  .....o......  .....O......  .....o......  ...R.O......  .....o......  ...R.O......  .....o......  ....sSs.....  ...sSWSs....  ...sSSSs....  ....sSs.....  .....s......`,
    'It strikes for 60%.',
    {},
    'It reaches the two foes nearest.',
    {},
  );
  relic(
    'rare',
    'drownedlantern',
    'Drowned Lantern',
    'Kills leave a lantern for 4s. Foes near a lantern take +20% damage from you.',
    {
      onKill(p, k) {
        const s = st(p);
        const life = lv(p, 'drownedlantern') >= 3 ? 6 : 4;
        s.lan = (s.lan || []).filter(q => q.u > G.time).slice(-5);
        s.lan.push({ x: k.x, y: k.y, u: G.time + life });
        G.castFx('r_lantern', round(k.x), round(k.y), { life });
      },
      onHit(p, d, e) {
        const s = st(p);
        if (!s.lan || !s.lan.some(q => q.u > G.time && G.dist(q.x, q.y, e.x, e.y) < 46 + e.r)) return;
        return d * (lv(p, 'drownedlantern') >= 2 ? 1.32 : 1.2);
      },
    },
    `
  .....kk.....  ....k..k....  ...ssssss...  ...sCCCCs...  ...sCWWCs...  ...sCWWCs...  ...sCCCCs...  ...ssssss...  ....tTTt....  .....tt.....  ............  ............`,
    'The bonus grows to +32%.',
    {},
    'Lanterns last 6s.',
    {},
  );

  relic(
    'rare',
    'lampoil',
    'Can of Lamp Oil',
    "Your lamps' wires also slow what they burn, and lamps burn 4s longer.",
    { classes: ['lamplighter'] },
    `
  ....ss......  ...sSSs.....  ...ssss.....  ..sSSSSs..ss  .sSWSSSSsSs.  .sSWSSSSSs..  .sSSSSSSs...  .sSSSSSSs...  .sSSSSSSs...  .ssssssss...  ..GGGGGG....  ............`,
    'The wires burn 30% hotter.',
    {},
    'Planting a lamp grows 1 shield, at most every 10s.',
    {
      onAbility(p, k) {
        if (k === 'a1' && p.shield < 2 && every(p, 'lo3', 10)) G.shieldPlayer(p, 1, 2);
      },
    },
  );

  // ═════════ epic ═════════
  /** a phantom bell drops on a foe: a second of warning, then a heavy blow and a stun */
  const bellDrop = (p, e, n) => {
    for (let i = 0; i < n; i++) {
      G.strike({
        team: 'p',
        pid: p.id,
        shape: 'circle',
        x: round(e.x),
        y: round(e.y),
        r: 34,
        delay: 1 + i * 0.5,
        active: 0.12,
        dmg: i ? 50 : 85,
        status: { stun: 1 },
        style: 'holy',
        color: '#aa9cd4',
        sfx: 'bell',
      });
    }
  };
  relic(
    'epic',
    'secondbell',
    'The Second Bell',
    'Every 8s while foes are near, a phantom bell falls on the toughest of them: a second of warning, then a heavy blow and a stun.',
    {
      update(p) {
        if (G.frame % 6 !== 3) return;
        const L = near(p, 220);
        if (!L.length || !every(p, 'sbl', lv(p, 'secondbell') >= 2 ? 6 : 8)) return;
        bellDrop(p, L.sort((a, b) => b.hp - a.hp)[0], lv(p, 'secondbell') >= 3 ? 2 : 1);
      },
    },
    `
  .....UU.....  ....UVVU....  ...UVVVVU...  ...UVWVVU...  ..UVVWVVVU..  ..UVVVVVVU..  ..UVVVVVVU..  .UVVVVVVVVU.  .UUUUUUUUUU.  ......U.....  .....UVU....  ......U.....`,
    'Every 6s.',
    {},
    'It falls twice.',
    {},
  );

  // ═════════ cursed ═════════
  relic(
    'cursed',
    'tideidol',
    'Tide-Worn Idol',
    '+50% damage. Every 20s while foes are near, the tide takes 1 shield, or 1 health if you have none (never your last).',
    {
      mul: { dmg: 1.5 },
      onLock(p) {
        st(p).tid = G.time + (lv(p, 'tideidol') >= 2 ? 30 : 20);
      },
      update(p) {
        const s = st(p);
        if (G.frame % 10) return;
        if (!near(p, 200).length) {
          s.tid = max(s.tid || 0, G.time + 6);
          return;
        }
        if (G.time < (s.tid || 0)) return;
        s.tid = G.time + (lv(p, 'tideidol') >= 2 ? 30 : 20);
        G.castFx('r_toll', round(p.x), round(p.y), { r: 40 });
        G.sfx('splash', p.x, p.y);
        if (p.shield > 0) {
          p.shield -= 1;
        } else if (p.hp > 1) {
          p.hp -= 1;
          G.fx('hurt', p.x, p.y);
          G.float(p.x, p.y - 14, '-1', '#ff4a5a');
        }
      },
    },
    `
  ....oooo....  ...oOOOOo...  ..oOkOOkOo..  ..oOCOOCOo..  ..oOCOOCOo..  ...oOkkOo...  ...ooOOoo...  ..oOOOOOOo..  ..oOoOOoOo..  ..oOOOOOOo..  .ooooooooooo  .TTTTTTTTTTT`,
    'It only takes every 30s.',
    {},
    '+15% more damage.',
    { mul: { dmg: 1.15 } },
  );

  relic(
    'rare',
    'wolfsbane',
    'Sprig of Wolfsbane',
    'Biting a torn foe takes 1s off Howl and Pounce.',
    { classes: ['werewolf'] },
    `
  ............  ....VV......  ...VUUV.....  ...UUUU.VV..  ....UU.VUUV.  ....eE.UUUU.  .....E..UU..  .....E.eE...  .....EeE....  .....EE.....  ....eEE.....  ............`,
    'It takes 1.5s off instead.',
    {},
    'Those bites also fill the moon a little more.',
    {},
  );

  relic(
    'rare',
    'silverchalice',
    'Silver Chalice',
    'Each foe your bite drains fills 6% of your ultimate.',
    { classes: ['vampire'] },
    `
  ............  ..kSSSSSSk..  ..kWrRRrSk..  ..kSrRRrSk..  ...kSrrSk...  ....kSSk....  .....kk.....  .....SS.....  .....SS.....  ....kSSk....  ...kSSSSk...  ...kkkkkk...`,
    'It fills 10% instead.',
    {},
    'Each drain also takes 1s off Bat Form.',
    {},
  );

  relic(
    'rare',
    'powderhorn',
    'Powder Horn',
    'Fast Hands gives allies near you Haste for 2s.',
    { classes: ['pirate'] },
    `
  ............  .........kk.  ........kGGk  .......kGGk.  .kkkk.kGGk..  kgGGGkGGk...  kgGYGGGk....  kggGGGk.....  .kggGk......  ..kkk.......  ............  ............`,
    'The Haste lasts 3s.',
    {},
    'You get the Haste as well.',
    {},
  );

  // ═════════ fusions ═════════
  F('f_curfew', 'bellclapper', 'chalkline', 'Curfew', 'Every toll also draws a ring of chalk around you for 4s.', {});
  G.on('r_tolled', (p, x, y) => {
    if (!p.local || !G.lvOf(p, 'f_curfew')) return;
    const s = st(p);
    s.chalk = s.chalk || [];
    for (let i = 0; i < 12; i++) {
      const [x0, y0] = [x + cos((i / 12) * TAU) * 56, y + sin((i / 12) * TAU) * 56];
      const [x1, y1] = [x + cos(((i + 1) / 12) * TAU) * 56, y + sin(((i + 1) / 12) * TAU) * 56];
      s.chalk.push({ x0, y0, x1, y1, u: G.time + 4, hit: {} });
      G.castFx('r_chalk', round(x0), round(y0), { x2: round(x1), y2: round(y1), life: 4 });
    }
    s.chalk = s.chalk.slice(-16);
  });
  F(
    'f_lamplighter',
    'wetmatches',
    'drownedlantern',
    'Lamplighter',
    'Every lantern sets the foes around it alight as it is lit.',
    {
      onKill(p, k) {
        soon(p, () => G.nova(p, k.x, k.y, 46, 10, { status: { burn: 4 }, color: '#9cd8d8', sfx: 'fire' }), 0.1);
      },
    },
  );
  F(
    'f_vigil',
    'hermitshell',
    'secondbell',
    'Vigil',
    'A blow blocked by the shell brings the phantom bell down on the nearest foe.',
    {},
  );
  G.on('r_shell', p => {
    if (!p.local || !G.lvOf(p, 'f_vigil')) return;
    const e = near(p, 220).sort((a, b) => gap(p, a) - gap(p, b))[0];
    if (e) bellDrop(p, e, 1);
  });
}

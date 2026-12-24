// morerelics.js — the second set of relics, with their stars and fusions. Same rules as relics.js and build.js (see DESIGN.md).
// Builds they serve: shields, stuns, close-up and long-range fighting, perfect dodges, near misses, abilities, long runs.
'use strict';
{
  const { st, every, count, proc, chance, hit, shot, ring, add, bolt, chain, def, S, F } = G.rx;
  const TAU = Math.PI * 2;
  const nova = (p, e, r, d, o) => G.nova(p, e.x, e.y, r, d, o);
  const soon = (p, fn, t = 0.05) => G.later(p, t, fn);
  const near = (p, r = 150) => G.enemiesIn(p.x, p.y, r);
  const gap = (p, e) => G.dist(p.x, p.y, e.x, e.y) - e.r;
  const up = (p, n = 1, max = 2) => {
    if (p.shield < max) G.shieldPlayer(p, n, max);
  };
  const ult = (p, n) => {
    p.ult = Math.min(100, p.ult + n);
  };
  const buff = (p, b, s) => G.buffPlayer(p, b, s);
  const big = e => G.enemies[e.type].boss || e.flags & 1;
  const closest = (p, n, r = 170) =>
    near(p, r)
      .sort((a, b) => gap(p, a) - gap(p, b))
      .slice(0, n);
  const sky = (p, L, dmg, o) => {
    for (const e of L) bolt(p, e.x + 10, e.y - 130, e, dmg, o);
    if (L.length) G.castSfx('zap', p.x, p.y);
  };
  // ═════════ art: twelve rows of twelve letters ═════════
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
    n: '#7a4128',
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
  const bk = (id, w, h, n, fn, o) => {
    G.paint('r_b_' + id, w, h, n, fn, { outline: false });
    G.bulletKinds['r_' + id] = { sprite: 'r_b_' + id, ...o };
  };
  bk(
    'knife',
    9,
    3,
    1,
    px => {
      px(0, 1, 3, 1, '#6e4528');
      px(3, 0, 1, 3, '#8a5f26');
      px(4, 1, 5, 1, '#c8d2e0');
      px(4, 0, 3, 1, '#8d99ae');
    },
    { r: 2.5, orient: true },
  );
  bk(
    'soul',
    7,
    7,
    2,
    (px, f) => {
      px(2, 0, 3, 1, '#7fa8a4');
      px(1, 1, 5, 4, '#7fa8a4');
      px(2, 1, 2, 2, '#cfe6dc');
      px(2, 3, 1, 1, '#1d2c30');
      px(4, 3, 1, 1, '#1d2c30');
      px(1 + f, 5, 1, 2, '#4d7674');
      px(4 - f, 5, 1, 1, '#4d7674');
    },
    { r: 3, fps: 8, trail: '#3d5c5e' },
  );
  const fan = (p, n, dmg, a, w = 0.2, o) => {
    for (let i = 0; i < n; i++) {
      shot(p, {
        k: 'r_knife',
        x: p.x,
        y: p.y - 4,
        a: a + (i - (n - 1) / 2) * w,
        s: 270,
        dmg,
        life: 0.7,
        pierce: 1,
        ...o,
      });
    }
  };
  const soul = (p, k, n, o) => {
    for (let i = 0; i < n; i++) {
      shot(p, {
        k: 'r_soul',
        x: k.x,
        y: k.y - 4,
        a: G.R.range(0, TAU),
        s: 130,
        acc: 90,
        max: 230,
        dmg: 20,
        life: 2.2,
        home: 7,
        ...o,
      });
    }
  };
  const tide = (p, r, dmg, o) => {
    G.clearBullets(p.x, p.y, r * 0.55);
    nova(p, p, r, dmg, { kb: 210, color: '#4a9aa0', sfx: 'splash', ...o });
  };

  // ═════════ common ═════════
  relic(
    'common',
    'whetstone',
    'Whetstone',
    'Staying on one foe sharpens you: up to +30% damage to it, until you leave it alone for a second.',
    {
      onHit(p, d, e, o) {
        const s = st(p);
        if (!proc(o)) return;
        if (s.wsi !== e.id) {
          if (G.time < (s.wsu || 0)) return;
          s.wsi = e.id;
          s.wsn = 0;
        } else if (s.wsn < 10 && every(p, 'wst', 0.2)) s.wsn++;
        s.wsu = G.time + 1;
        return d * (1 + 0.03 * s.wsn);
      },
    },
    `
  .........WW.  ........WSW.  .......WSs..  ......WSs...  .....WSs....  ....WSs.....  .g.WSs......  ..GSs.......  .bBg........  bB.g........  .ssssssssss.  .kSSSSSSsk..`,
    'The edge grows to +50%.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && st(p).wsi === e.id) return d * (1 + 0.015 * (st(p).wsn || 0));
      },
    },
    'At its sharpest, every 8th hit throws three knives.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && st(p).wsn >= 10 && count(p, 'ws3', 8)) fan(p, 3, 18, p.aim);
      },
    },
  );
  relic(
    'common',
    'rustynail',
    'Rusty Nail',
    'Dashing poisons the foes you leave and the foes you land beside.',
    {
      onDash(p) {
        for (const e of near(p, 44)) add(e, { poison: 5 });
      },
      onDashEnd(p) {
        for (const e of near(p, 44)) add(e, { poison: 5 });
      },
    },
    `
  ..nnn.......  .nLPnn......  .nnnnnn.....  ..knnk......  ....nLn.....  .....nLn....  .....knLn...  ......knLn..  .......knLn.  ........knn.  E........kn.  eEe........k`,
    'It also cuts for a little damage.',
    {
      onDash(p) {
        for (const e of near(p, 44)) hit(p, e, 16);
      },
      onDashEnd(p) {
        for (const e of near(p, 44)) hit(p, e, 16);
      },
    },
    'Poisoned foes take +15% damage from you.',
    { onHit: (p, d, e) => (e.flags & 128 ? d * 1.15 : d) },
  );
  relic(
    'common',
    'coffinlid',
    'Coffin Lid',
    'Enter a fight at full health and you start it with 1 shield.',
    {
      onLock(p) {
        if (p.hp >= p.maxHp) up(p);
      },
    },
    `
  ...bBBBb....  ..bBLLLBb...  .bBLBBBLBb..  bBLBBGBBLBb.  bBLBGGGBLBb.  bBLBBGBBLBb.  .bBLBGBLBb..  .bBLBGBLBb..  .bBLBBBLBb..  ..bBLBLBb...  ..bBLLLBb...  ...bbbbb....`,
    'Three quarters of your health is enough.',
    {
      onLock(p) {
        if (p.hp < p.maxHp && p.hp >= p.maxHp * 0.75) up(p);
      },
    },
    'It is 2 shields, whatever your health.',
    {
      onLock(p) {
        up(p, 2, 2);
      },
    },
  );
  relic(
    'common',
    'knuckleduster',
    'Knuckleduster',
    "+22% damage to foes within arm's reach.",
    { onHit: (p, d, e) => (gap(p, e) < 38 ? d * 1.22 : d) },
    `
  ............  .gGg.gGg....  gGkGgGkGgGg.  Gk.kGk.kGkGg  Gk.kGk.kGk.G  gGkGgGkGgGkG  YGGGGGGGGGGg  gYGGGGGGGGg.  .gG......Gg.  .gYGGGGGGGg.  ..gggggggg..  ............`,
    'The bonus grows to +38%.',
    { onHit: (p, d, e) => (gap(p, e) < 38 ? d * 1.13 : d) },
    'Every 10th blow up close stuns everything around it.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && gap(p, e) < 38 && count(p, 'kd3', 10)) {
          soon(p, () => nova(p, e, 46, 22, { kb: 150, status: { stun: 0.7 }, color: '#d0983a', sfx: 'stomp' }));
        }
      },
    },
  );
  relic(
    'common',
    'fareye',
    'Far Eye',
    '+22% damage to distant foes. Shots fly 15% further.',
    { stats: { range: 0.15 }, onHit: (p, d, e) => (gap(p, e) > 95 ? d * 1.22 : d) },
    `
  .........gG.  .......gGYGg  ......sgGCWG  ....kSSsgTCg  ...sSWSs.gg.  ..kSWSs.....  .bBSSs......  bBLBs.......  BLBb........  bBb.........  .b..........  ............`,
    'The bonus grows to +38%.',
    { onHit: (p, d, e) => (gap(p, e) > 95 ? d * 1.13 : d) },
    'Distant foes are also Marked, once every 4s.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && gap(p, e) > 95 && every(p, 'fe3', 4)) add(e, { mark: 3 });
      },
    },
  );
  relic(
    'common',
    'divershelm',
    "Diver's Collar",
    'Losing health leaves you untouchable for half a second longer.',
    {
      onWound(p) {
        p.iframes = Math.max(p.iframes, 1.2);
      },
    },
    `
  ....gGGg....  ..gGYGGGg...  .gGYkkkGGg..  .GYktTTkGg..  gGGkTCTkGGg.  gGGktTTkGGg.  .gGGkkkGGg..  ..gGGGGGg...  .bBBBBBBBb..  gBGBBGBBGBg.  bBBBBBBBBBb.  .bbbbbbbbb..`,
    'It also sweeps nearby bullets away.',
    {
      onWound(p) {
        G.clearBullets(p.x, p.y, 66);
      },
    },
    'And leaves you with Haste and Might for 3s.',
    {
      onWound(p) {
        buff(p, 'haste', 3);
        buff(p, 'might', 3);
      },
    },
  );
  relic(
    'common',
    'loadeddie',
    'Loaded Die',
    'Every hit rolls for its damage: anywhere from −30% to +60%.',
    {
      onHit(p, d) {
        const r = (st(p).die = G.R.range(0.7, 1.6));
        return d * r;
      },
    },
    `
  ....oOOo....  ..oOWWWOOo..  oOWWkkWWWOOo  oOWWWWWWOOOo  oooOWWOOoooo  oOOoooooOkOo  oOkOOOooOOOo  oOOOOOoOOOOo  oOOkOOoOkOOo  ooOOOOoOOOo.  ..ooOOoOo...  ....oooo....`,
    'It never rolls below your normal damage.',
    { onHit: (p, d) => (st(p).die < 1 ? d / st(p).die : d) },
    'The best rolls stun.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && st(p).die > 1.45) add(e, { stun: 0.6 });
      },
    },
  );
  relic(
    'common',
    'graphite',
    'Graphite Stub',
    'Each near miss adds +4% damage for 4s, up to +32%.',
    {
      onGraze(p) {
        const s = st(p);
        s.gp = Math.min(8, (G.time < (s.gpt || 0) ? s.gp || 0 : 0) + 1);
        s.gpt = G.time + 4;
      },
      onHit: (p, d) => (G.time < (st(p).gpt || 0) ? d * (1 + 0.04 * st(p).gp) : d),
    },
    `
  ........PP..  .......RPPr.  ......sSRr..  .....GYsr...  ....gGGg....  ...gGGg.....  ..gGGg......  .LGGg.......  .OLg........  kOo.........  kk..........  ...sss.ss.s.`,
    'Near misses also grant Haste for 2s.',
    {
      onGraze(p) {
        buff(p, 'haste', 2);
      },
    },
    'Every 4th near miss sends a seeking spark back.',
    {
      onGraze(p) {
        if (count(p, 'gp3', 4)) {
          shot(p, { k: 'r_spark', x: p.x, y: p.y - 4, a: p.aim, s: 200, dmg: 22, life: 1.4, home: 7 });
        }
      },
    },
  );

  // ═════════ rare ═════════
  relic(
    'rare',
    'lightningrod',
    'Lightning Rod',
    'A perfect dodge calls lightning down on the three nearest foes.',
    {
      onPerfect(p) {
        sky(p, closest(p, 3), 30);
      },
    },
    `
  .....WY.....  .....WG.....  .....Ss..Y..  ..Y..Ss.Y...  ...Y.SsYY...  ..YY.Ss.Y...  ...Y.Ss..Y..  .....Ss.....  ....sSss....  ...bBBBBb...  ..bBLBBBBb..  ..bbbbbbbb..`,
    'Those foes are stunned.',
    {
      onPerfect(p) {
        for (const e of closest(p, 3)) add(e, { stun: 1 });
      },
    },
    'It strikes three more, and charges your ultimate by 5%.',
    {
      onPerfect(p) {
        ult(p, 5);
        G.later(p, 0.15, () => sky(p, closest(p, 6).slice(-3), 30));
      },
    },
  );
  relic(
    'rare',
    'knifebelt',
    'Knife Belt',
    'Dashing throws five piercing knives where you are aiming.',
    {
      onDash(p) {
        fan(p, 5, 15, p.aim);
      },
    },
    `
  ............  .W...W...W..  .WS..WS..WS.  .WS..WS..WS.  .WS..WS..WS.  bbbbbbbbbbbb  BLBBLBBLBBLB  bggbbggbbggb  .Bb..Bb..Bb.  .Bb..Bb..Bb.  .kk..kk..kk.  ............`,
    'Four more knives, straight behind you.',
    {
      onDash(p) {
        fan(p, 4, 15, p.aim + Math.PI);
      },
    },
    'You throw the first five again when you land.',
    {
      onDashEnd(p) {
        fan(p, 5, 15, p.aim);
      },
    },
  );
  relic(
    'rare',
    'grudge',
    'Lingering Grudge',
    'The dead hold it against the living: each kill sends a soul after another foe.',
    {
      onKill(p, k) {
        soon(p, () => soul(p, k, 1), 0.1);
      },
    },
    `
  ....TTTT....  ..TTCCCTT...  .TCCWCCCTT..  .TCkkCkkCT..  .TCkkCkkCT..  .TCCCCCCCT..  .tTCkkkCTt..  .tTCkkkCTt..  ..tTCCCTt.t.  ..tTTTTt.tt.  ...tTTttt...  ....ttt.....`,
    'Two souls instead of one.',
    {
      onKill(p, k) {
        soon(p, () => soul(p, k, 1), 0.16);
      },
    },
    'Souls Mark whoever they reach.',
    {
      onKill(p, k) {
        soon(p, () => soul(p, k, 1, { status: { mark: 3 } }), 0.22);
      },
    },
  );
  relic(
    'rare',
    'crowbar',
    'Crowbar',
    'Stunned foes take +45% damage. Hits have a 7% chance to stun.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.07)) add(e, { stun: 0.7 });
        return e.flags & 8 ? d * 1.45 : d;
      },
    },
    `
  .......RRR..  ......RPrRR.  ......Rr..R.  .....RRr..r.  .....Rr.....  ....RRr.....  ....Rr......  ...RRr......  ...Rr.......  ..RRr.......  rRRr........  rr.r........`,
    'Another 7% chance.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.07)) add(e, { stun: 0.7 });
      },
    },
    'Hitting a stunned foe cracks the floor around it, once a second.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && e.flags & 8 && every(p, 'cb3', 1)) {
          soon(p, () => nova(p, e, 48, 30, { kb: 90, color: '#a83a38', sfx: 'stomp' }));
        }
      },
    },
  );
  relic(
    'rare',
    'boilerplate',
    'Boiler Plate',
    '+25% damage while you hold a shield. Clearing a room grows 1 if you have none.',
    {
      onClear(p) {
        up(p, 1, 1);
      },
      onHit: (p, d) => (p.shield > 0 ? d * 1.25 : d),
    },
    `
  ssssssssssss  sWSSSSSSSSSk  sSkSSSSSSkSk  sSSSSSSSSSSk  sSSnnSSSSSSk  sSSSnnSSSSsk  sSSSSnSSSssk  sSSSSSSSSssk  sSSSSSSSssnk  sSkSSSsssksk  sSSSssssnnsk  kkkkkkkkkkkk`,
    'The bonus grows to +40%.',
    { onHit: (p, d) => (p.shield > 0 ? d * 1.12 : d) },
    'A blow that lands on your shield blows back.',
    {
      onHurt(p, d) {
        if (d > 0 && p.shield > 0) {
          nova(p, p, 72, 40, { kb: 220, status: { stun: 1 }, color: '#a8b4c8', sfx: 'stomp' });
        }
      },
    },
  );
  relic(
    'rare',
    'mirrorshard',
    'Mirror Shard',
    'A perfect dodge grants +55% damage for 4s.',
    {
      onPerfect(p) {
        buff(p, 'm_mirror', 4);
      },
    },
    `
  .......CW...  ......CWWs..  .....CWWCs..  ....CWWCTs..  ...CWWCCTs..  ..CWWCCTTs..  .sCWCCTTs...  ..sCCTTs....  ...sTTTs....  ....sTs.....  .....ss.....  ............`,
    'It lasts 6s and quickens your attacks.',
    {
      onPerfect(p) {
        buff(p, 'm_mirror', 6);
        buff(p, 'm_quick', 6);
      },
    },
    'The shard flares: nearby bullets vanish and foes are cut.',
    {
      onPerfect(p) {
        G.clearBullets(p.x, p.y, 80);
        nova(p, p, 80, 30, { color: '#9cd8d8', sfx: 'shatter' });
      },
    },
  );
  relic(
    'rare',
    'anchorchain',
    'Anchor Chain',
    'Abilities drag nearby foes towards you, battering and slowing them.',
    {
      onAbility(p) {
        for (const e of near(p, 130)) {
          hit(p, e, 18, { kb: 190, ang: G.ang(e.x, e.y, p.x, p.y) });
          add(e, { slow: 2.5 });
        }
        G.castSfx('clink', p.x, p.y);
        G.castFx('blast', p.x, p.y, { r: 60, color: '#3a7f84' });
      },
    },
    `
  ....sSs.....  ....S.S.....  ....sSs.....  ..kssSssk...  ....sS.....s  ....sS....ss  S...sS...sSs  sS..sS..sSk.  sSs.sS.sSk..  .sSssSsSk...  ..ksSSsk....  ....kk......`,
    'It reaches further and hits much harder.',
    {
      onAbility(p) {
        for (const e of near(p, 170)) hit(p, e, 20, { kb: 60, ang: G.ang(e.x, e.y, p.x, p.y) });
      },
    },
    'Dragged foes take +20% damage while slowed.',
    { onHit: (p, d, e) => (e.flags & 4 ? d * 1.2 : d) },
  );
  relic(
    'rare',
    'blackpearl',
    'Black Pearl',
    '+5% damage for every floor you have reached.',
    { onHit: (p, d) => d * (1 + 0.05 * Math.min(8, G.run.floorN)) },
    `
  ............  ...ooooo....  .ooOOOOOoo..  oOOOOOOOOOo.  oOkkuuukOOo.  .okuUUukko..  .okuVUuuko..  oOkuUuuukOo.  oOOkuuukOOo.  .oOOkkkOOo..  ..ooOOOoo...  ....ooo.....`,
    '+3% more for every floor.',
    { onHit: (p, d) => d * (1 + 0.03 * Math.min(8, G.run.floorN)) },
    'Reaching a new floor heals 2 and grows 2 shields.',
    {
      onFloor(p) {
        G.healPlayer(p, 2);
        up(p, 2);
      },
    },
  );
  relic(
    'rare',
    'thunderbottle',
    'Bottled Thunder',
    '+7% crit chance. Every 4th critical hit arcs through five foes.',
    {
      stats: { crit: 0.07 },
      onHit(p, d, e, o) {
        if (o && o.crit && proc(o) && count(p, 'tb', 4)) {
          soon(p, () => {
            const t = e.dead ? G.nearEnemy(e.x, e.y, 100) : e;
            if (t) chain(p, p.x, p.y - 8, t, 5, 24);
          });
        }
      },
    },
    `
  ....bBBb....  ....bLBb....  ....TCTt....  ....TCTt....  ..tTCWTTTt..  .tTCuuuuTt..  .tTuUUUuuT..  .tTuuYUuuT..  .tTuYYuuuT..  .tTuuYuuuT..  .tTTuuuuTt..  ..tttttttt..`,
    '+8% crit chance.',
    { stats: { crit: 0.08 } },
    'Critical hits stun, once every 3s.',
    {
      onHit(p, d, e, o) {
        if (o && o.crit && proc(o) && every(p, 'tb3', 3)) add(e, { stun: 1 });
      },
    },
  );

  // ═════════ epic ═════════
  relic(
    'epic',
    'leviathaneye',
    "Leviathan's Eye",
    'Every 7s in a fight the tide comes in, hurling foes back and drowning bullets.',
    {
      update(p) {
        if (G.frame % 6 === 1 && near(p, 140).length && every(p, 'lev', 7)) tide(p, 125, 58);
      },
    },
    `
  ............  ...tttttt...  .ttTTTTTTtt.  tTTGGGGGTTTt  TTGYGkkGGGTT  TGYGGkkGGgGT  TGGGGkkGGgGT  TTGGGkkGgGTT  tTTGGGGgTTTt  .ttTTTTTTtt.  ...tttttt...  ............`,
    'It comes every 5s and leaves foes slowed.',
    {
      update(p) {
        if (G.frame % 6 === 1 && (st(p).lev || 0) > G.time + 5) st(p).lev = G.time + 5;
        if (G.frame % 6 === 2 && near(p, 125).length && every(p, 'lev2', 5)) {
          for (const e of near(p, 125)) add(e, { slow: 3 });
        }
      },
    },
    'A second wave follows the first.',
    {
      update(p) {
        if (G.frame % 6 === 3 && near(p, 140).length && every(p, 'lev3', 5)) {
          G.later(p, 0.5, () => tide(p, 105, 40));
        }
      },
    },
  );
  relic(
    'epic',
    'stormheart',
    'Heart of the Storm',
    'Your ultimate charges itself in a fight. Using it strikes every foe nearby with lightning.',
    {
      update(p, dt) {
        if (p.ult < 100 && G.frame % 10 === 0 && near(p, 230).length) ult(p, dt * 15);
      },
      onAbility(p, k) {
        if (k === 'ult') soon(p, () => sky(p, near(p, 220).slice(0, 10), 60), 0.1);
      },
    },
    `
  ..uUu..uUu..  .uUVUuUUUUu.  uUVUUUUYUUUu  uUUUUUYYUUUu  uUUUUYYUUUUu  uUUUYYYYUUUu  .uUUUUYYUUu.  ..uUUYYUUu..  ...uUYUUu...  ....uYUu....  .....uu.....  ............`,
    'It charges twice as fast.',
    {
      update(p, dt) {
        if (p.ult < 100 && G.frame % 10 === 0 && near(p, 230).length) ult(p, dt * 15);
      },
    },
    'The lightning comes back three more times.',
    {
      onAbility(p, k) {
        if (k === 'ult') {
          for (let i = 1; i < 4; i++) G.later(p, i * 0.9, () => sky(p, near(p, 220).slice(0, 10), 34));
        }
      },
    },
  );
  const blank = p => {
    p.iframes = Math.max(p.iframes, 0.8);
    G.float(p.x, p.y - 14, 'ERASED', '#d4c8a4');
    G.castSfx('page', p.x, p.y);
  };
  relic(
    'epic',
    'blankpage',
    'Blank Page',
    'The first hit of every fight never happened.',
    {
      onGet(p) {
        st(p).bp = 1;
      },
      onLock(p) {
        st(p).bp = 1;
      },
      onHurt(p, d) {
        const s = st(p);
        if (d > 0 && s.bp > 0) {
          s.bp--;
          s.bpT = G.time;
          blank(p);
          return 0;
        }
      },
    },
    `
  oooooooooo..  oOWWWWWWOoo.  oWWWWWWWoOOo  oWWWWWWWoooo  oWWWWWWWWWOo  oWWWsWWWWWOo  oWWsWWWWWWOo  oWWWWWWWWOOo  oWWWWWWWWOOo  oWWWWWWWOOOo  oOOOOOOOOOOo  oooooooooooo`,
    'What tried to hit you is stunned, along with everything close by.',
    {
      onHurt(p) {
        if (st(p).bpT === G.time) nova(p, p, 90, 40, { status: { stun: 1.2 }, color: '#d4c8a4' });
      },
    },
    'So did the second.',
    {
      onLock(p) {
        st(p).bp = 2;
      },
    },
  );
  relic(
    'epic',
    'ringmasterwhip',
    "Ringmaster's Whip",
    'For 3s after an ability, your basic attacks land twice, the second at 65%.',
    {
      onAbility(p) {
        st(p).wh = G.time + 3;
      },
      onFire(p) {
        if (G.time < (st(p).wh || 0)) G.later(p, 0.08, () => G.heroVolley(p, { mul: 0.65 }));
      },
    },
    `
  ...rRRRr....  ..rR...Rr...  .rR.....R...  .R..rRr..R..  .R.rR.Rr.R..  .R.R...R.R..  .rRr..rR.R..  ......Rr.r..  ....bBr.....  ...bLBb.....  ..gGbb......  .bbg........`,
    'It lasts 5s.',
    {
      onAbility(p) {
        st(p).wh = G.time + 5;
      },
    },
    'And your attacks are 25% faster while it does.',
    {
      onAbility(p) {
        buff(p, 'm_quick', 5);
      },
    },
  );

  // ═════════ cursed ═════════
  relic(
    'cursed',
    'snappedleash',
    'Snapped Leash',
    '+15% damage, or +90% while at a third of your health or less. −2 max health.',
    { stats: { maxHp: -2 }, onHit: (p, d) => d * (p.hp <= p.maxHp / 3 ? 1.9 : 1.15) },
    `
  ...bBBBBb...  ..bBRRRRBb..  .bBRGRRGRBb.  .BRb....bRB.  bRR......RRb  bGR......RGb  bRR......RRb  .BRb....bRB.  .bBRRSSRRBb.  ..bBRsSRBb..  ....sS......  .......Ss...`,
    'It takes hold at half health.',
    { onHit: (p, d) => (p.hp > p.maxHp / 3 && p.hp <= p.maxHp / 2 ? d * 1.65 : d) },
    'While it has hold of you, your attacks are 25% faster.',
    { rateMod: (p, v) => (p.hp <= p.maxHp / 2 ? v * 1.25 : v) },
  );
  relic(
    'cursed',
    'headsmanhood',
    "Headsman's Hood",
    '+50% damage to bosses and elites. −20% to everything else.',
    { onHit: (p, d, e) => d * (big(e) ? 1.5 : 0.8) },
    `
  .....kk.....  ....kuuk....  ...kuuuuk...  ..kuUuuuuk..  ..kuUuuuuk..  .kuURRuRRuk.  .kuukkukkuk.  .kuUuuuuuuk.  .kuuuuuuuuk.  kuUuuuuuuuuk  kuukuuukuuuk  .kk.kkk.kkk.`,
    '+65% to bosses and elites.',
    { onHit: (p, d, e) => (big(e) ? d * 1.1 : d) },
    'No longer any weaker against the rest.',
    { onHit: (p, d, e) => (big(e) ? d : d * 1.25) },
  );
  relic(
    'cursed',
    'butcherbill',
    "Butcher's Bill",
    '−10% damage. Each kill adds +4%, up to +100%. Losing health wipes the bill.',
    {
      mul: { dmg: 0.9 },
      onKill(p, k) {
        const s = st(p);
        s.bb = Math.min(25, (s.bb || 0) + (big(k) ? 4 : 1));
      },
      onHit: (p, d) => d * (1 + 0.04 * (st(p).bb || 0)),
      onWound(p) {
        const s = st(p);
        s.bbw = s.bb || 0;
        s.bb = 0;
        if (s.bbw > 4) G.float(p.x, p.y - 22, 'BILL WIPED', '#dc7c6a');
      },
    },
    `
  ......ss....  .......s....  oOOOOkOOOo..  oWRWWWWRWo..  oWWkkkkWWo..  oWWWWWWWWo..  oWkkkWkkWo..  oWWWWWWWRo..  oWkkWWWRRo..  oWWWWkRRro..  oOWOOWOrOo..  .o.oo.oro...`,
    'Losing health only halves it.',
    {
      onWound(p) {
        const s = st(p);
        s.bb = Math.floor((s.bbw || 0) / 2);
      },
    },
    'Every fight starts with at least +40%.',
    {
      onLock(p) {
        const s = st(p);
        s.bb = Math.max(s.bb || 0, 10);
      },
    },
  );
  relic(
    'cursed',
    'openwound',
    'Open Wound',
    '+60% damage and +10% speed. Everything that hurts you hurts 1 more.',
    { mul: { dmg: 1.6, speed: 1.1 }, onHurt: (p, d) => (d > 0 ? d + 1 : d) },
    `
  ..OO....OO..  .OWOo..OOoo.  .OWOoRrOOoo.  ..OORPrRoo..  ..OoRPRroo..  ...oRPRro...  ...ORPRro...  ..OORPRroo..  ..OOrPRroo..  .OWOorRrOoo.  .OOoo.r.Ooo.  ..oo..r..oo.`,
    'One blow in eight glances off.',
    { stats: { armor: 0.125 } },
    '+15% attack speed.',
    { mul: { rate: 1.15 } },
  );
  Object.assign(G.buffs, {
    m_mirror: { name: 'Mirrored', mul: { dmg: 1.55 }, color: '#9cd8d8' },
    m_quick: { name: 'Quickened', mul: { rate: 1.25 }, color: '#d4c8a4' },
  });

  // ═════════ fusions ═════════
  F(
    'f_siege',
    'knuckleduster',
    'boilerplate',
    'Siege Engine',
    'While you hold a shield, every 2.5s you slam the ground around you.',
    {
      update(p) {
        if (p.shield > 0 && G.frame % 6 === 2 && near(p, 80).length && every(p, 'sge', 2.5)) {
          nova(p, p, 78, 36, { kb: 150, color: '#d0983a', sfx: 'stomp' });
        }
      },
    },
  );
  F(
    'f_weathereye',
    'fareye',
    'thunderbottle',
    'Weather Eye',
    'Every 3s in a fight, lightning finds the two foes furthest from you.',
    {
      update(p) {
        if (G.frame % 6 !== 4) return;
        const L = near(p, 260);
        if (L.length && every(p, 'wey', 3)) {
          sky(p, L.sort((a, b) => gap(p, b) - gap(p, a)).slice(0, 2), 46);
        }
      },
    },
  );
  F(
    'f_haunting',
    'rustynail',
    'grudge',
    'The Haunting',
    'Poisoned foes let go three more souls when they die, and the souls carry the poison.',
    {
      onKill(p, k) {
        if (k.flags & 128) soon(p, () => soul(p, k, 3, { status: { poison: 5 } }), 0.3);
      },
    },
  );
  F(
    'f_house',
    'loadeddie',
    'ringmasterwhip',
    'The House Always Wins',
    'One hit in twenty deals four times its damage.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || !G.R.chance(0.05)) return;
        G.castFx('blast', e.x, e.y, { r: 18, color: '#d0983a' });
        G.castSfx('crit', e.x, e.y);
        return d * 4;
      },
    },
  );
  F('f_roughdraft', 'graphite', 'blankpage', 'Rough Draft', 'Every 18 near misses, Blank Page is ready again.', {
    onGraze(p) {
      const s = st(p);
      if (count(p, 'rdf', 18) && !(s.bp > 0)) {
        s.bp = 1;
        G.float(p.x, p.y - 14, 'REDRAWN', '#d4c8a4');
        G.castSfx('page', p.x, p.y);
      }
    },
  });
  F('f_cutlery', 'whetstone', 'knifebelt', 'The Good Cutlery', 'Every few basic attacks also throw four knives.', {
    onFire(p) {
      if (count(p, 'ctl', G.pace(p) < 0.2 ? 14 : 5)) fan(p, 4, 17, p.aim, 0.16);
    },
  });
  F(
    'f_undertow',
    'divershelm',
    'leviathaneye',
    'Undertow',
    'Losing health brings the tide in at once, and slows whatever it touches.',
    {
      onWound(p) {
        tide(p, 140, 70, { status: { slow: 4 } });
      },
    },
  );
  F(
    'f_groundzero',
    'lightningrod',
    'stormheart',
    'Ground Zero',
    'A perfect dodge charges your ultimate by 12% and shocks everything around you.',
    {
      onPerfect(p) {
        ult(p, 12);
        nova(p, p, 90, 44, { status: { stun: 0.8 }, color: '#aa9cd4', sfx: 'zap' });
      },
    },
  );
  F('f_opencasket', 'coffinlid', 'mirrorshard', 'Open Casket', 'A perfect dodge grows 1 shield, at most every 5s.', {
    onPerfect(p) {
      if (p.shield < 2 && every(p, 'ock', 5)) up(p);
    },
  });
  F('f_pressgang', 'crowbar', 'anchorchain', 'Press Gang', 'Abilities stun everything near you.', {
    onAbility(p) {
      nova(p, p, 90, 24, { status: { stun: 1.2 }, color: '#3a7f84', sfx: 'stomp' });
    },
  });
  F(
    'f_lastrites',
    'snappedleash',
    'openwound',
    'Last Rites',
    'Once a floor, dropping to a third of your health heals 3 and sweeps the air clear of bullets.',
    {
      onWound(p) {
        const s = st(p);
        const k = G.run.floorN + ':' + G.run.loop;
        if (p.hp > 0 && p.hp <= p.maxHp / 3 && s.lrt !== k) {
          s.lrt = k;
          soon(p, () => G.healPlayer(p, 3));
          G.clearBullets(p.x, p.y, 200);
          G.castFx('blast', p.x, p.y, { r: 120, color: '#dc7c6a' });
          G.castSfx('bell', p.x, p.y);
        }
      },
    },
  );
  F(
    'f_crownjewels',
    'blackpearl',
    'headsmanhood',
    'Crown Jewels',
    '+10% damage. Each boss or elite you kill heals 1 and pays 10 gold.',
    {
      mul: { dmg: 1.1 },
      onKill(p, k) {
        if (big(k)) {
          G.healPlayer(p, 1);
          G.toHost('r_gold', 10, p.id);
        }
      },
    },
  );
}

// build.js — what turns a pile of relics into a build: stars (relic levels), fusions (two relics into one, at the forge) and infusions (a twist for one ability, after each guardian).
// Stars and fusions are ordinary relic layers: same fields and hooks as relics.js, plus onLock(p), onClear(p), onFloor(p), onGraze(p), onPerfect(p). All of it runs on the owner's machine.
'use strict';
{
  const { st, every, count, proc, chance, hit, shot, ring, add, chain, def, mapOut } = G.rx;
  const RL = G.relics;
  const TAU = Math.PI * 2;
  const cos = Math.cos;
  const sin = Math.sin;
  const nova = (p, e, r, d, o) => G.nova(p, e.x, e.y, r, d, o);
  const soon = (p, fn, t = 0.05) => G.later(p, t, fn);
  const half = p => p.hp <= p.maxHp / 2;
  const up = (p, n = 1, max = 2) => {
    if (p.shield < max) G.shieldPlayer(p, n, max);
  };
  const might = (p, s = 2.5) => G.buffPlayer(p, 'might', s);
  const haste = (p, s = 2) => G.buffPlayer(p, 'haste', s);
  const ult = (p, n) => {
    p.ult = Math.min(100, p.ult + n);
  };
  const needles = (p, n, dmg, o) => ring(p, n, { k: 'r_needle', s: 220, dmg, life: 0.8, ...o });
  const comet = (p, e, t, dmg, r = 28) => {
    const x = e.x;
    const y = e.y;
    G.strike({ team: 'p', pid: p.id, shape: 'circle', x, y, r, delay: t, dmg: 0, style: 'none', vis: 'meteor' });
    G.later(p, t, () => G.nova(p, x, y, r, dmg, { color: '#a8c0ff', sfx: 'explode', kb: 60 }));
  };
  const foesNear = (p, r = 150) => G.enemiesIn(p.x, p.y, r);
  Object.assign(G.buffs, { b_feast: { name: 'Second Helping', mul: { dmg: 1.25 }, color: '#ffb45a' } });

  // ═════════ stars: id, ★★ text, ★★ layer, ★★★ text, ★★★ layer ═════════
  const S = (id, d2, o2, d3, o3) => {
    RL[id].stars = [
      { id: id + '★★', desc: d2, ...o2 },
      { id: id + '★★★', desc: d3, ...o3 },
    ];
  };
  // ───────── common ─────────
  S(
    'letteropener',
    'The bonus grows to +100%.',
    { onHit: (p, d, e) => (e.hp > e.maxHp * 0.85 ? d * 1.25 : d) },
    'That first hit also Marks for 3s.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && e.hp > e.maxHp * 0.85 && !(e.flags & 64)) add(e, { mark: 3 });
      },
    },
  );
  S(
    'pocketgravel',
    'Five more stones, and heavier ones.',
    {
      onDash(p) {
        ring(p, 5, { k: 'r_stone', s: 230, dmg: 14, life: 0.5, kb: 90 }, (p.dashAng || 0) + 0.4);
      },
    },
    'Landing kicks up another eight.',
    {
      onDashEnd(p) {
        ring(p, 8, { k: 'r_stone', s: 190, dmg: 11, life: 0.45, kb: 60 });
      },
    },
  );
  S(
    'luckythimble',
    'Grows a second shield, every 18s.',
    {
      update(p) {
        if (p.shield < 2 && every(p, 'th2', 18)) up(p);
      },
    },
    'When you are hit with a shield up, it bursts and stuns.',
    {
      onHurt(p, d) {
        if (d > 0 && p.shield > 0) {
          nova(p, p, 56, 24, { kb: 160, status: { stun: 0.8 }, color: '#9cf', sfx: 'shatter' });
        }
      },
    },
  );
  S(
    'stubbycandle',
    'Another 14% chance to burn.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.14)) add(e, { burn: 4 });
      },
    },
    'Burning foes take +18% damage from you.',
    { onHit: (p, d, e) => (e.flags & 2 ? d * 1.18 : d) },
  );
  S(
    'frostedmonocle',
    'Another 12% chance to chill.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.12)) add(e, { slow: 3 });
      },
    },
    'Hits on slowed foes have a 10% chance to freeze them solid.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && e.flags & 4 && chance(p, 0.1)) add(e, { stun: 1 });
      },
    },
  );
  S(
    'marchingboots',
    '+6 speed. Dash recovers another 10% sooner.',
    { stats: { speed: 6 }, mul: { dashCd: 0.9 } },
    'Dashing grants Haste for 2s.',
    {
      onDashEnd(p) {
        haste(p);
      },
    },
  );
  S(
    'rubberslug',
    '+8% damage and one more bounce.',
    { stats: { bounce: 1 }, mul: { dmg: 1.08 } },
    'Every 8th hit flings three bouncing stones.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && count(p, 'slug', 8)) {
          for (let i = -1; i < 2; i++) {
            shot(p, { k: 'r_stone', x: p.x, y: p.y - 4, a: p.aim + i * 0.35, s: 230, dmg: 13, life: 1.6, bounce: 3 });
          }
        }
      },
    },
  );
  S(
    'darningneedle',
    '+6% damage and one more pierce.',
    { stats: { pierce: 1 }, mul: { dmg: 1.06 } },
    'Every 6th hit threads a needle on to another foe.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || !count(p, 'thr', 6)) return;
        const n = G.nearEnemy(e.x, e.y, 130, e);
        if (n) {
          shot(p, {
            k: 'r_needle',
            x: e.x,
            y: e.y,
            a: G.ang(e.x, e.y, n.x, n.y),
            s: 260,
            dmg: 20,
            life: 0.8,
            home: 5,
            pierce: 1,
          });
        }
      },
    },
  );
  S(
    'horseshoemagnet',
    'Reaches further. +6% damage.',
    { stats: { magnet: 40 }, mul: { dmg: 1.06 } },
    'Collecting gold also grants Might.',
    {
      update(p) {
        const s = st(p);
        const g = p.gold;
        if (s.g3 != null && g > s.g3) might(p);
        s.g3 = g;
      },
    },
  );
  S('heelofbread', '+2 max health, filled.', { stats: { maxHp: 2 } }, '+2 more, and heal 2 on reaching a new floor.', {
    stats: { maxHp: 2 },
    onFloor(p) {
      G.healPlayer(p, 2);
    },
  });
  S(
    'pressedclover',
    '+6% crit chance, +1 luck.',
    { stats: { crit: 0.06, luck: 1 } },
    'Critical hits deal half as much again.',
    { stats: { critMul: 0.5 } },
  );
  S(
    'matchbox',
    'The burst is wider and hits harder.',
    {
      onKill(p, k) {
        if (k.flags & 2) soon(p, () => nova(p, k, 48, 14, { fx: 'h_erupt', status: { burn: 4 } }), 0.08);
      },
    },
    'It also throws five sparks.',
    {
      onKill(p, k) {
        if (k.flags & 2) {
          soon(p, () => {
            for (let i = 0; i < 5; i++) {
              shot(p, {
                k: 'r_spark',
                x: k.x,
                y: k.y,
                a: (i / 5) * TAU,
                s: 160,
                dmg: 13,
                life: 0.9,
                home: 2,
                status: { burn: 2 },
              });
            }
          });
        }
      },
    },
  );
  S(
    'dinnerbell',
    'Also +25% damage while it rings.',
    {
      onLock(p) {
        G.buffPlayer(p, 'b_feast', 7);
      },
    },
    'And 1 shield.',
    {
      onLock(p) {
        up(p, 1, 3);
      },
    },
  );
  S(
    'mattressspring',
    'The bonus grows to +180%.',
    {
      onDashEnd(p) {
        st(p).sp2 = 1;
      },
      onHit(p, d, e, o) {
        const s = st(p);
        if (s.sp2 && proc(o)) {
          s.sp2 = 0;
          return d * 1.4;
        }
      },
    },
    'The blow lands so hard it shakes everything around it.',
    {
      onDashEnd(p) {
        st(p).sp3 = 1;
      },
      onHit(p, d, e, o) {
        const s = st(p);
        if (s.sp3 && proc(o)) {
          s.sp3 = 0;
          soon(p, () => nova(p, e, 44, 24, { kb: 180, color: '#dfe6f0', sfx: 'stomp' }));
        }
      },
    },
  );
  S(
    'overdueledger',
    'Another +1% per 12 gold, up to +15%.',
    { onHit: (p, d) => d * (1 + Math.min(0.15, p.gold / 1200)) },
    'One kill in four pays 1 gold.',
    {
      onKill(p) {
        if (chance(p, 0.25)) G.toHost('r_gold', 1, p.id);
      },
    },
  );
  S(
    'sourcandy',
    'A further +20% attack speed.',
    {
      onAbility(p) {
        st(p).sour2 = G.time + 3.5;
      },
      rateMod: (p, v) => (G.time < (st(p).sour2 || 0) ? v * 1.2 : v),
    },
    'Abilities recharge 15% faster.',
    { mul: { cdr: 0.85 } },
  );
  S(
    'racingsnail',
    'The bonus grows to +60%.',
    { onHit: (p, d) => ((st(p).still || 0) > 0.5 ? d * 1.185 : d) },
    'Standing still in a fight grows 1 shield every 7s.',
    {
      update(p) {
        if ((st(p).still || 0) > 0.5 && p.shield < 2 && foesNear(p, 240).length && every(p, 'snl', 7)) {
          up(p);
        }
      },
    },
  );
  S(
    'motheatenmap',
    'Reveals the other half, too. +5 speed.',
    {
      stats: { speed: 5 },
      onGet(p) {
        mapOut(p);
      },
      onFloor(p) {
        mapOut(p);
      },
    },
    'Knowing the way: +12% damage.',
    { mul: { dmg: 1.12 } },
  );
  S(
    'pincushion',
    'Ten more needles, barbed.',
    {
      onHurt(p, d) {
        if (d > 0) needles(p, 10, 18, { pierce: 2 });
      },
    },
    'The burst also clears nearby bullets.',
    {
      onHurt(p, d) {
        if (d > 0) G.clearBullets(p.x, p.y, 70);
      },
    },
  );
  S(
    'friendshipbracelet',
    '+10% damage, friends or no friends.',
    { mul: { dmg: 1.1 } },
    'When the doors lock, you and nearby allies are Guarded for 6s.',
    {
      onLock(p) {
        for (const q of G.alive()) {
          if (q === p || G.dist(q.x, q.y, p.x, p.y) < 160) G.buffPlayer(q, 'guard', 6);
        }
      },
    },
  );
  S(
    'flattonic',
    'Charges faster still, and starts each floor at least 60% full.',
    {
      stats: { ultGain: 0.14 },
      onGet(p) {
        p.ult = Math.max(p.ult, 60);
      },
      onFloor(p) {
        p.ult = Math.max(p.ult, 60);
      },
    },
    'Using your ultimate heals 1.',
    {
      onAbility(p, k) {
        if (k === 'ult') G.healPlayer(p, 1);
      },
    },
  );
  S(
    'eggtimer',
    'A second egg: +150% damage every 7s.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && every(p, 'egg2', 7)) return d * 2.5;
      },
    },
    'Every 6s a hit also rings out and stuns whatever is near.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && every(p, 'egg3', 6)) {
          soon(p, () => nova(p, e, 46, 14, { status: { stun: 0.8 }, color: '#f8f0de', sfx: 'bell' }));
        }
      },
    },
  );
  S(
    'grubbybandage',
    'Heals 2 when a room leaves you at a quarter health.',
    {
      onClear(p) {
        if (p.hp <= p.maxHp / 4) G.healPlayer(p, 1);
      },
    },
    'Clearing any room grants 1 shield.',
    {
      onClear(p) {
        up(p);
      },
    },
  );
  S(
    'barofsoap',
    'You slip through another 7% of attacks.',
    {
      onHurt(p, d) {
        if (d > 0 && chance(p, 0.07)) {
          p.iframes = 0.6;
          G.float(p.x, p.y - 14, 'SLIP', '#ffc4dc');
          return 0;
        }
      },
    },
    'Dashing leaves suds that slow and sting.',
    {
      onDash(p) {
        nova(p, p, 42, 9, { color: '#ffc4dc', status: { slow: 2.5 } });
      },
    },
  );
  S('dowsingtwig', '+2 luck.', { stats: { luck: 2 } }, '+10% crit chance.', { stats: { crit: 0.1 } });
  // ───────── rare ─────────
  S(
    'stormjar',
    'Every 11th hit uncorks a second bolt.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && count(p, 'jar2', 11)) {
          soon(p, () => {
            const t = e.dead ? G.nearEnemy(e.x, e.y, 90) : e;
            if (t) chain(p, p.x, p.y - 8, t, 4, 16);
          });
        }
      },
    },
    'Every 16th calls one that stuns.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && count(p, 'jar3', 16)) {
          soon(p, () => {
            const t = e.dead ? G.nearEnemy(e.x, e.y, 90) : e;
            if (t) chain(p, p.x, p.y - 8, t, 5, 18, { status: { stun: 0.6 } });
          });
        }
      },
    },
  );
  S(
    'echoshell',
    'Another 13% chance.',
    {
      onFire(p) {
        if (chance(p, 0.13)) G.later(p, 0.12, () => G.heroVolley(p, { mul: 0.9 }));
      },
    },
    'Now and then (7%) it answers three times.',
    {
      onFire(p) {
        if (chance(p, 0.07)) {
          for (let i = 0; i < 3; i++) G.later(p, 0.14 + i * 0.08, () => G.heroVolley(p, { mul: 0.8 }));
        }
      },
    },
  );
  S('extraquill', 'No longer costs any damage.', { mul: { dmg: 1.137 } }, 'One more projectile.', {
    stats: { extraShots: 1 },
  });
  S('hedgehogcoat', 'Another 10% chance to blunt a hit.', { stats: { armor: 0.1 } }, 'A perfect dodge bristles too.', {
    onPerfect(p) {
      nova(p, p, 62, 26, { kb: 180, status: { stun: 1 }, color: '#c49a6c', sfx: 'stomp' });
    },
  });
  S(
    'kettledrum',
    'A second, wider beat follows.',
    {
      onAbility(p) {
        G.later(p, 0.28, () => nova(p, p, 84, 16, { kb: 160, color: '#e8a860', sfx: 'stomp' }));
      },
    },
    'A third one stuns.',
    {
      onAbility(p) {
        G.later(p, 0.56, () => nova(p, p, 70, 12, { status: { stun: 0.9 }, color: '#ffd860', sfx: 'stomp' }));
      },
    },
  );
  S(
    'twinmoons',
    'Their pull bruises everything inside the orbit.',
    {
      update(p) {
        if (every(p, 'mn2', 0.6)) {
          for (const e of foesNear(p, 34)) hit(p, e, 8);
        }
      },
    },
    'The moons swallow bullets that come close.',
    {
      update(p) {
        if (every(p, 'mn3', 1.1) && G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < 34)) {
          G.clearBullets(p.x, p.y, 34);
        }
      },
    },
  );
  S('leechjar', '+2 max health.', { stats: { maxHp: 2 } }, 'Every 10 kills also grow 1 shield.', {
    onKill(p, k) {
      const s = st(p);
      s.lj3 = (s.lj3 || 0) + (k.boss || k.flags & 1 ? 4 : 1);
      if (s.lj3 >= 10) {
        s.lj3 -= 10;
        up(p);
      }
    },
  });
  S(
    'coldsnap',
    'Another 10% chance to chill.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.1)) add(e, { slow: 3 });
      },
    },
    'Shattering foes leave a killing frost.',
    {
      onKill(p, k) {
        if (k.flags & 4) {
          soon(p, () => nova(p, k, 50, 16, { status: { slow: 3 }, color: '#8ae0ff', sfx: 'ice' }));
        }
      },
    },
  );
  S(
    'doctorsposy',
    'Another 15% chance to poison.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.15)) add(e, { poison: 6 });
      },
    },
    'Poisoned foes take +20% damage from you.',
    { onHit: (p, d, e) => (e.flags & 128 ? d * 1.2 : d) },
  );
  S('crackedlens', '+8% crit chance.', { stats: { crit: 0.08 } }, 'Critical hits deal much more.', {
    stats: { critMul: 0.6 },
  });
  S(
    'papercrane',
    'Dash recovers another 12% sooner.',
    { mul: { dashCd: 0.88 } },
    'Each dash folds four cranes that seek out foes.',
    {
      onDash(p) {
        if (foesNear(p, 190).length) needles(p, 4, 15, { home: 7, life: 1.3, s: 170 });
      },
    },
  );
  S(
    'ticketstub',
    'Another 12% chance.',
    {
      onAbility(p, k) {
        if (k !== 'ult' && chance(p, 0.12)) {
          G.later(p, 0.01, () => {
            p.cd[k] = Math.min(p.cd[k], 0.25);
          });
        }
      },
    },
    'Abilities charge your ultimate by 5%.',
    {
      onAbility(p, k) {
        if (k !== 'ult') ult(p, 5);
      },
    },
  );
  S(
    'compassneedle',
    '+8% damage, and shots turn harder.',
    { stats: { home: 1.6 }, mul: { dmg: 1.08 } },
    '+7% crit chance, and shots reach further.',
    { stats: { crit: 0.07, range: 0.2 } },
  );
  S(
    'fullstop',
    'Foes below half health take +20% damage.',
    { onHit: (p, d, e) => (e.hp < e.maxHp / 2 ? d * 1.2 : d) },
    'Each kill charges your ultimate by 2%.',
    {
      onKill(p) {
        ult(p, 2);
      },
    },
  );
  S(
    'wardrum',
    'Each beat is worth +4% more.',
    { rateMod: (p, v) => (G.time < (st(p).wdt || 0) ? v * (1 + 0.04 * st(p).wd) : v) },
    'At full tempo, kills also grant Haste.',
    {
      onKill(p) {
        if ((st(p).wd || 0) >= 6) haste(p, 3);
      },
    },
  );
  S(
    'partypopper',
    'Six fireworks more, every 7th kill.',
    {
      onKill(p, k) {
        if (count(p, 'pop2', 7)) {
          soon(p, () => {
            for (let i = 0; i < 6; i++) {
              shot(p, {
                k: 'r_rocket',
                x: k.x,
                y: k.y,
                a: (i / 6) * TAU,
                s: 120,
                acc: 200,
                max: 280,
                life: 1.4,
                dmg: 16,
                home: 6,
              });
            }
          });
        }
      },
    },
    'Every 12th kill is the grand finale.',
    {
      onKill(p, k) {
        if (count(p, 'pop3', 12)) {
          soon(
            p,
            () => {
              nova(p, k, 74, 42, { color: '#ffd860', sfx: 'explode', kb: 140 });
              G.castFx('blast', k.x, k.y, { r: 50, color: '#ee4ca4' });
            },
            0.12,
          );
        }
      },
    },
  );
  S(
    'grumpyowl',
    'It shoots half as often again.',
    {
      update(p) {
        const m = G.minions.find(q => q.type === 'r_owl' && q.pid === p.id);
        const e = m && G.nearEnemy(m.x, m.y, 160);
        if (e && every(p, 'ow2', 1.6)) {
          shot(p, {
            k: 'r_needle',
            x: m.x,
            y: m.y - 12,
            a: G.ang(m.x, m.y - 12, e.x, e.y),
            s: 240,
            dmg: 9,
            life: 0.9,
            home: 2,
          });
        }
      },
    },
    'Its glare Marks a foe every 5s.',
    {
      update(p) {
        const e = G.frame % 10 === 0 && G.nearEnemy(p.x, p.y, 170);
        if (e && every(p, 'ow3', 5)) {
          add(e, { mark: 3 });
          G.castFx('blast', e.x, e.y, { r: 12, color: '#f0b03a' });
        }
      },
    },
  );
  S(
    'sundial',
    'High Noon lasts 16s.',
    {
      onAbility(p, k) {
        if (k === 'ult') G.buffPlayer(p, 'r_noon', 16);
      },
    },
    'Using your ultimate burns away every bullet nearby.',
    {
      onAbility(p, k) {
        if (k === 'ult') {
          G.clearBullets(p.x, p.y, 140);
          nova(p, p, 90, 40, { fx: 'h_erupt', status: { burn: 4 } });
        }
      },
    },
  );
  S(
    'sharedumbrella',
    'The Guard lasts longer, and always covers you.',
    {
      onWound(p) {
        G.buffPlayer(p, 'guard', 6);
      },
    },
    'Opening it knocks foes flat.',
    {
      onWound(p) {
        nova(p, p, 84, 20, { kb: 220, status: { stun: 1 }, color: '#d0404a', sfx: 'stomp' });
      },
    },
  );
  S('hinges', '10% chance to blunt a hit.', { stats: { armor: 0.1 } }, 'Your first ability also grants 1 shield.', {
    onAbility(p, k) {
      if (k === 'a1') up(p);
    },
  });
  S(
    'blueflame',
    'Burning foes take +12% damage.',
    { onHit: (p, d, e) => (e.flags & 2 ? d * 1.12 : d) },
    'Burning foes erupt when they die.',
    {
      onKill(p, k) {
        if (k.flags & 2) {
          soon(p, () => nova(p, k, 40, 20, { fx: 'h_erupt', sfx: 'fire', status: { burn: 3 } }));
        }
      },
    },
  );
  S('secondegg', '+10% damage.', { mul: { dmg: 1.1 } }, 'Marked foes take +15% damage from you.', {
    onHit: (p, d, e) => (e.flags & 64 ? d * 1.15 : d),
  });
  S('thirdshadow', 'Abilities recharge 10% faster.', { mul: { cdr: 0.9 } }, 'Your first ability grants Might.', {
    onAbility(p, k) {
      if (k === 'a1') might(p, 3);
    },
  });
  S('unioncard', 'Gadgets recharge 12% faster.', { mul: { cdr: 0.88 } }, '+10% attack speed and damage.', {
    mul: { rate: 1.1, dmg: 1.1 },
  });
  S('metronome', '+8% attack speed.', { mul: { rate: 1.08 } }, 'Your ultimate charges a quarter faster.', {
    stats: { ultGain: 0.25 },
  });
  S('fifthace', 'It works every 9s.', {}, 'Exactly 21 also Marks everyone near you for 4s.', {
    onTwentyOne(p) {
      for (const e of foesNear(p, 140)) add(e, { mark: 4 });
    },
  });
  S('luckylure', 'It is ready again in less than half the time.', {}, 'Hooking a foe also grants Haste for 2s.', {
    onAbility(p, k) {
      if (k === 'a1') G.buffPlayer(p, 'haste', 2);
    },
  });
  S('graveboots', 'The dead last 3s longer and hit 20% harder.', {}, 'Your first ability also grants 1 shield.', {
    onAbility(p, k) {
      if (k === 'a1') up(p);
    },
  });
  // ───────── epic ─────────
  S(
    'cometjar',
    'Two more comets.',
    {
      onAbility(p) {
        const L = foesNear(p, 210);
        if (L.length) {
          for (let i = 0; i < 2; i++) comet(p, G.R.pick(L), 0.9 + i * 0.18, 30);
        }
      },
    },
    'And a great one, on the strongest foe.',
    {
      onAbility(p) {
        const e = foesNear(p, 210).sort((a, b) => b.hp - a.hp)[0];
        if (e) comet(p, e, 1.3, 60, 38);
      },
    },
  );
  S(
    'understudy',
    'The copy hits half as hard again.',
    {
      onFire(p, i) {
        const m = G.minions.find(q => q.type === 'r_ghost' && q.pid === p.id);
        if (m) G.later(p, 0.16, () => G.heroVolley(p, { mul: 0.2, x: m.x, y: m.y - 5, perf: i.perf }));
      },
    },
    'It takes a bow when you use an ability: Might for 3s.',
    {
      onAbility(p) {
        might(p, 3);
      },
    },
  );
  S(
    'spiralnotebook',
    'Abilities doodle a ring of 10 sparks.',
    {
      onAbility(p) {
        ring(p, 10, { k: 'r_spark', s: 150, w: 1.2, dmg: 14, life: 1.2, pierce: 1 });
      },
    },
    'Every 5s, a second spiral turns the other way.',
    {
      onFire(p) {
        if (every(p, 'sp3', 5)) {
          for (let i = 0; i < 12; i++) {
            G.later(p, i * 0.025, () =>
              shot(p, {
                k: 'r_spark',
                x: p.x,
                y: p.y - 4,
                a: p.aim - ((i * TAU) / 12) * 2.15,
                s: 150,
                w: -1.4,
                dmg: 13,
                life: 1.3,
                pierce: 1,
              }),
            );
          }
        }
      },
    },
  );
  S('emberegg', '+2 max health.', { stats: { maxHp: 2 } }, 'Hatching leaves you blazing: +40% damage for 20s.', {
    onFatal(p, v) {
      if (v === false) G.buffPlayer(p, 'r_noon', 20);
      return v;
    },
  });
  S(
    'blackcandle',
    'Each affliction is worth +7% more.',
    {
      onHit(p, d, e) {
        let n = 0;
        for (const b of [2, 4, 8, 64, 128]) {
          if (e.flags & b) n++;
        }
        return d * (1 + 0.07 * n);
      },
    },
    'Another 12% chance to inflict two at once.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.12)) {
          add(
            e,
            G.R.pick([
              { burn: 3, poison: 4 },
              { slow: 2, mark: 3 },
              { burn: 3, mark: 3 },
              { poison: 4, slow: 2 },
            ]),
          );
        }
      },
    },
  );
  S(
    'hungrymask',
    'Every 12 near misses grow 1 shield.',
    {
      onGraze(p) {
        if (count(p, 'gz2', 12)) up(p);
      },
    },
    'Every 5 grant Might.',
    {
      onGraze(p) {
        if (count(p, 'gz3', 5)) might(p);
      },
    },
  );
  S(
    'ninthnail',
    'The bonus grows to +400%.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && st(p).nn === 0) return d * 1.67;
      },
    },
    'And splits the ground around it.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && st(p).nn === 0) {
          soon(p, () => nova(p, e, 42, 26, { kb: 90, color: '#dfe6f0', sfx: 'stomp' }));
        }
      },
    },
  );
  S(
    'giantsthimble',
    '+10% damage, and 20% larger attacks.',
    { stats: { size: 0.2 }, mul: { dmg: 1.1 } },
    'Every 10th hit lands like a fist.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && count(p, 'gt3', 10)) {
          soon(p, () => nova(p, e, 50, 32, { kb: 200, color: '#ffd860', sfx: 'stomp' }));
        }
      },
    },
  );
  S(
    'perpetualmotion',
    'Abilities recharge another 12% faster.',
    { mul: { cdr: 0.88 } },
    'Hits also wind your ultimate.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && every(p, 'pm3', 0.3)) ult(p, 0.8);
      },
    },
  );
  S(
    'stormcrown',
    'A second bolt every 2s.',
    {
      update(p) {
        if (G.frame % 6 === 3 && foesNear(p, 135).length && every(p, 'sc2', 2)) {
          const e = G.R.pick(foesNear(p, 135));
          chain(p, e.x - 14, e.y - 130, e, 2, 20);
        }
      },
    },
    'Every 5s, one that stuns.',
    {
      update(p) {
        if (G.frame % 6 === 1 && foesNear(p, 135).length && every(p, 'sc3', 5)) {
          const e = G.R.pick(foesNear(p, 135));
          chain(p, e.x, e.y - 130, e, 4, 24, { status: { stun: 0.7 } });
        }
      },
    },
  );
  // ───────── cursed ─────────
  S('glassheart', '+15% damage. No further cost.', { mul: { dmg: 1.15 } }, 'A perfect dodge grows 1 shield.', {
    onPerfect(p) {
      up(p);
    },
  });
  S('loansharktooth', '+10% damage. No further cost.', { mul: { dmg: 1.1 } }, 'Kills pay 1 gold more.', {
    onKill(p) {
      G.toHost('r_gold', 1, p.id);
    },
  });
  S('crackedhourglass', '+10% attack speed.', { mul: { rate: 1.1 } }, 'Your dash recovers a third sooner.', {
    mul: { dashCd: 0.67 },
  });
  S('bloodink', '+8% damage.', { mul: { dmg: 1.08 } }, 'Abilities have a 7% chance to give 1 health back.', {
    onAbility(p, k) {
      if (k !== 'ult' && chance(p, 0.07)) G.healPlayer(p, 1);
    },
  });
  S('leadenhalo', 'Wears lighter: +12% move speed.', { mul: { speed: 1.12 } }, 'One more projectile.', {
    stats: { extraShots: 1 },
  });
  S('hollowcrown', '+10% damage.', { mul: { dmg: 1.1 } }, 'Using your ultimate leaves 25% of it behind.', {
    onAbility(p, k) {
      if (k === 'ult') {
        G.later(p, 0.02, () => {
          p.ult = Math.max(p.ult, 25);
        });
      }
    },
  });

  // ═════════ fusions: every relic belongs to at most one recipe. Both halves (and their stars) keep working; the fusion adds something neither could do ═════════
  const PARTNER = {};
  const FUSED = (G.fusions = {});
  const F = (id, a, b, name, desc, o) => {
    const A = RL[a].art;
    const B = RL[b].art;
    def('fused', id, name, desc, { from: [a, b], ...o }, (px, f, x) => {
      for (const [art, lo] of [
        [A, 1],
        [B, 0],
      ]) {
        x.save();
        x.beginPath();
        for (let y = 0; y < 12; y++) {
          if (lo) {
            x.rect(0, y, 12 - y, 1);
          } else {
            x.rect(12 - y, y, y, 1);
          }
        }
        x.clip();
        art(px, 0, x);
        x.restore();
      }
      for (let y = 0; y < 12; y += 1) px(11 - y, y, 1, 1, y % 3 ? '#ffb03a' : '#fff0b0');
    });
    PARTNER[a] = b;
    PARTNER[b] = a;
    FUSED[id] = RL[id];
  };
  F(
    'f_steam',
    'matchbox',
    'coldsnap',
    'Boiler Room',
    'Hit a foe that is both burning and chilled and it bursts in scalding steam, stunning what it touches.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || !(e.flags & 2) || !(e.flags & 4)) return;
        const k = (st(p).stm = st(p).stm || {});
        if (G.time < k[e.id]) return;
        k[e.id] = G.time + 1.6;
        soon(p, () => nova(p, e, 46, 34, { fx: 'h_puff', kb: 80, status: { stun: 0.6 }, sfx: 'steam' }));
        G.castFx('blast', e.x, e.y, { r: 46, color: '#dff0ff' });
      },
    },
  );
  F(
    'f_troupe',
    'understudy',
    'echoshell',
    'The Whole Troupe',
    'Every 6th basic attack, three more copies of you walk on and attack too.',
    {
      onFire(p) {
        if (count(p, 'trp', G.pace(p) < 0.2 ? 16 : 6)) {
          for (let i = 0; i < 3; i++) {
            const a = p.aim + 1.6 + i * 1.57;
            const x = p.x + cos(a) * 30;
            const y = p.y - 5 + sin(a) * 24;
            G.later(p, 0.1 + i * 0.07, () => {
              G.castFx('d_poof', x, y, { color: '#b8c0f0' });
              G.heroVolley(p, { mul: 0.6, x, y });
            });
          }
        }
      },
    },
  );
  F(
    'f_tempest',
    'stormjar',
    'stormcrown',
    'Eye of the Storm',
    'Every 5s in a fight, lightning strikes every foe near you at once.',
    {
      update(p) {
        if (G.frame % 6) return;
        const L = foesNear(p, 150);
        if (!L.length || !every(p, 'tmp', 5)) return;
        for (const e of L.slice(0, 8)) G.rx.bolt(p, e.x + 10, e.y - 130, e, 30);
        G.castSfx('zap', p.x, p.y);
      },
    },
  );
  F(
    'f_hail',
    'frostedmonocle',
    'spiralnotebook',
    'Weather Report',
    'Hits on slowed foes have an 18% chance to burst into six shards of ice.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && e.flags & 4 && chance(p, 0.18)) {
          soon(p, () => {
            const a = G.R.range(0, 1);
            for (let i = 0; i < 6; i++) {
              shot(p, {
                k: 'r_ice',
                x: e.x,
                y: e.y,
                a: a + (i / 6) * TAU,
                s: 210,
                dmg: 13,
                life: 0.6,
                status: { slow: 2 },
              });
            }
          });
        }
      },
    },
  );
  F(
    'f_hearth',
    'stubbycandle',
    'emberegg',
    'Walking Hearth',
    'You burn: foes close to you catch fire, and burning foes take +15% damage.',
    {
      onHit: (p, d, e) => (e.flags & 2 ? d * 1.15 : d),
      update(p) {
        if (G.frame % 5 === 0) {
          G.part({ x: p.x + G.R.range(-8, 8), y: p.y + G.R.range(-4, 4), vy: -26, life: 0.5, col: '#ff9a3c' });
        }
        if (every(p, 'hth', 0.5)) {
          for (const e of foesNear(p, 46)) {
            hit(p, e, 7);
            add(e, { burn: 2 });
          }
        }
      },
    },
  );
  F(
    'f_plague',
    'doctorsposy',
    'blackcandle',
    'House Call',
    'Poisoned foes erupt every few hits, passing on every affliction they carry.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || !(e.flags & 128) || !count(p, 'plg', G.pace(p) < 0.2 ? 14 : 6)) return;
        const s = { poison: 5 };
        if (e.flags & 2) s.burn = 3;
        if (e.flags & 4) s.slow = 3;
        if (e.flags & 64) s.mark = 3;
        soon(p, () => {
          G.castFx('h_puff', e.x, e.y, { cols: ['#9be04a', '#5a8a3a', '#c8f08a'] });
          nova(p, e, 58, 26, { status: s, color: '#9be04a', sfx: 'poison' });
        });
      },
    },
  );
  F(
    'f_orrery',
    'twinmoons',
    'cometjar',
    'Clockwork Orrery',
    'Every 4s one of your moons drops onto a foe as a comet.',
    {
      update(p) {
        if (G.frame % 6) return;
        const L = foesNear(p, 190);
        if (L.length && every(p, 'orr', 4)) comet(p, G.R.pick(L), 0.5, 44, 32);
      },
    },
  );
  F(
    'f_parliament',
    'grumpyowl',
    'friendshipbracelet',
    'Parliament',
    'The owl brings colleagues. Every 2s they deliver three seeking feathers.',
    {
      update(p) {
        const e = G.frame % 6 === 2 && G.nearEnemy(p.x, p.y, 170);
        if (e && every(p, 'prl', 2)) {
          for (let i = 0; i < 3; i++) {
            shot(p, {
              k: 'r_needle',
              x: p.x + (i - 1) * 16,
              y: p.y - 24,
              a: G.ang(p.x, p.y - 20, e.x, e.y) + (i - 1) * 0.3,
              s: 210,
              dmg: 13,
              life: 1.2,
              home: 6,
            });
          }
        }
      },
    },
  );
  F(
    'f_midnight',
    'eggtimer',
    'ninthnail',
    'Stroke of Midnight',
    'Every 9s in a fight, time stops for the foes around you.',
    {
      update(p) {
        if (G.frame % 6 === 4 && foesNear(p, 100).length && every(p, 'mid', 9)) {
          nova(p, p, 104, 26, { status: { stun: 1.4 }, color: '#f8f0de', sfx: 'bell' });
        }
      },
    },
  );
  F(
    'f_noon',
    'sundial',
    'flattonic',
    'Long Afternoon',
    'For 8s after your ultimate, rays burst from you every second.',
    {
      onAbility(p, k) {
        if (k === 'ult') {
          for (let i = 1; i <= 8; i++) {
            G.later(p, i, () => ring(p, 10, { k: 'r_spark', s: 170, dmg: 20, life: 1, pierce: 2 }, i * 0.3));
          }
        }
      },
    },
  );
  F(
    'f_slip',
    'papercrane',
    'mattressspring',
    'Paper Tiger',
    'Landing from a dash hits everything around you and sweeps bullets away.',
    {
      onDashEnd(p) {
        nova(p, p, 46, 26, { kb: 170, color: '#f8f6ff', sfx: 'page' });
        G.clearBullets(p.x, p.y, 42);
      },
    },
  );
  F(
    'f_quarry',
    'pocketgravel',
    'rubberslug',
    'Rolling Quarry',
    'Dashing also sends out six boulders that bounce around the room.',
    {
      onDash(p) {
        ring(p, 6, { k: 'r_stone', s: 200, dmg: 20, life: 2.4, bounce: 4, pierce: 2, kb: 80 }, p.dashAng || 0);
      },
    },
  );
  F(
    'f_porcupine',
    'pincushion',
    'hedgehogcoat',
    'Bad Neighbour',
    'You no longer wait to be hurt: every 4s in a fight, 14 needles.',
    {
      update(p) {
        if (G.frame % 6 === 5 && foesNear(p, 130).length && every(p, 'por', 4)) {
          needles(p, 14, 17, { pierce: 1 });
          G.castSfx('arrow', p.x, p.y);
        }
      },
    },
  );
  F(
    'f_loom',
    'extraquill',
    'darningneedle',
    'The Loom',
    'Every 5th basic attack looses a fan of seven piercing needles.',
    {
      onFire(p) {
        if (count(p, 'lom', G.pace(p) < 0.2 ? 14 : 5)) {
          for (let i = -3; i <= 3; i++) {
            shot(p, { k: 'r_needle', x: p.x, y: p.y - 4, a: p.aim + i * 0.13, s: 270, dmg: 15, life: 0.9, pierce: 3 });
          }
        }
      },
    },
  );
  F(
    'f_usury',
    'overdueledger',
    'loansharktooth',
    'Compound Interest',
    'Rich or not, +12% damage, and each kill has a chance to pay 5 gold.',
    {
      mul: { dmg: 1.12 },
      onKill(p) {
        if (chance(p, 0.12)) {
          G.toHost('r_gold', 5, p.id);
          G.float(p.x, p.y - 22, '+5', '#ffd84a');
        }
      },
    },
  );
  F(
    'f_lastword',
    'fullstop',
    'crackedlens',
    'The Last Word',
    'Marked foes explode when they die, and the blast Marks others.',
    {
      onKill(p, k) {
        if (k.flags & 64) {
          soon(p, () => nova(p, k, 50, 36, { status: { mark: 3 }, kb: 80, color: '#ff6a8a', sfx: 'explode' }));
        }
      },
    },
  );
  F('f_bigtop', 'partypopper', 'kettledrum', 'Opening Night', 'Abilities also launch five homing fireworks.', {
    onAbility(p) {
      for (let i = 0; i < 5; i++) {
        shot(p, {
          k: 'r_rocket',
          x: p.x,
          y: p.y - 6,
          a: (i / 5) * TAU,
          s: 120,
          acc: 200,
          max: 280,
          life: 1.5,
          dmg: 18,
          home: 6,
        });
      }
      G.castSfx('explode', p.x, p.y);
    },
  });
  F('f_season', 'ticketstub', 'perpetualmotion', 'Season Pass', 'Every 5th ability readies the other one at once.', {
    onAbility(p, k) {
      if (k !== 'ult' && count(p, 'sea', 5)) {
        p.cd[k === 'a1' ? 'a2' : 'a1'] = 0;
        G.float(p.x, p.y - 20, 'READY', '#ffd860');
        G.sfx('buff', p.x, p.y);
      }
    },
  });
  F('f_glutton', 'leechjar', 'hungrymask', 'Bottomless', 'Every 12 kills grow 2 shields, up to 4.', {
    onKill(p, k) {
      const s = st(p);
      s.glt = (s.glt || 0) + (k.boss || k.flags & 1 ? 4 : 1);
      if (s.glt >= 12) {
        s.glt -= 12;
        up(p, 2, 4);
        G.sfx('shield', p.x, p.y);
      }
    },
  });
  F('f_warpath', 'wardrum', 'dinnerbell', 'Dinner and a Show', 'Kills ring the bell again for 3s.', {
    onKill(p) {
      G.buffPlayer(p, 'r_dinner', 3);
    },
  });
  F(
    'f_fortune',
    'pressedclover',
    'luckythimble',
    "Beginner's Luck",
    'Critical hits can grow 1 shield, at most every 8s.',
    {
      onHit(p, d, e, o) {
        if (o.crit && proc(o) && p.shield < 2 && every(p, 'ftn', 8)) up(p);
      },
    },
  );
  F('f_atlas', 'motheatenmap', 'dowsingtwig', 'The Real Map', 'Secret rooms show themselves on arrival. +12% damage.', {
    mul: { dmg: 1.12 },
    onGet() {
      secrets();
    },
    onFloor() {
      secrets();
    },
  });
  F(
    'f_perch',
    'racingsnail',
    'compassneedle',
    "Sniper's Perch",
    'While you stand still, two seeking needles join in every second.',
    {
      update(p) {
        if ((st(p).still || 0) < 0.5 || G.frame % 6) return;
        const e = G.nearEnemy(p.x, p.y, 230);
        if (e && every(p, 'prc', 1)) {
          for (const i of [-1, 1]) {
            shot(p, {
              k: 'r_needle',
              x: p.x,
              y: p.y - 6,
              a: G.ang(p.x, p.y, e.x, e.y) + i * 0.2,
              s: 300,
              dmg: 19,
              life: 1.1,
              home: 6,
              pierce: 1,
            });
          }
        }
      },
    },
  );
  F('f_picnic', 'heelofbread', 'grubbybandage', 'Packed Lunch', 'Every third fight you finish heals 1.', {
    onClear(p) {
      if (count(p, 'pic', 3)) G.healPlayer(p, 1);
    },
  });
  F(
    'f_ballet',
    'barofsoap',
    'sharedumbrella',
    'Singing in the Rain',
    'A perfect dodge Guards you for 3s and grants Haste.',
    {
      onPerfect(p) {
        G.buffPlayer(p, 'guard', 3);
        haste(p, 3);
      },
    },
  );
  F(
    'f_post',
    'letteropener',
    'horseshoemagnet',
    'Dead Letter Office',
    'The first time you hit a foe, it is yanked towards you and stunned.',
    {
      onHit(p, d, e, o) {
        if (!proc(o)) return;
        const k = (st(p).pst = st(p).pst || new Set());
        if (k.has(e.id)) return;
        k.add(e.id);
        soon(p, () => hit(p, e, 12, { kb: 200, ang: G.ang(e.x, e.y, p.x, p.y), status: { stun: 0.5 } }));
      },
    },
  );
  const secrets = () => {
    if (G.floor && G.floor.seen) {
      for (const r of G.floor.rooms) {
        if (/secret/.test(r.type)) G.revealRoom(r);
      }
    }
  };
  F(
    'f_colossus',
    'giantsthimble',
    'marchingboots',
    'Colossus',
    'Your footsteps shake the ground: walking near foes sends out tremors.',
    {
      update(p) {
        if (p.moving && G.frame % 6 === 1 && foesNear(p, 70).length && every(p, 'col', 1.4)) {
          nova(p, p, 66, 20, { kb: 90, color: '#c8942c', sfx: 'stomp' });
        }
      },
    },
  );
  F(
    'f_sherbet',
    'sourcandy',
    'bloodink',
    'Sugar Rush',
    'Every ability also throws a ring of eight sour sparks and grants Haste.',
    {
      onAbility(p) {
        haste(p, 3);
        ring(p, 8, { k: 'r_spark', s: 190, dmg: 16, life: 1, pierce: 1, status: { poison: 3 } });
      },
    },
  );

  G.on('sealIn', p => {
    if (G.run) G.hook(p, 'onLock');
  });
  for (const [ev, h] of [
    ['roomClear', 'onClear'],
    ['floor', 'onFloor'],
  ]) {
    G.on(ev, () => {
      if (G.run) {
        for (const p of G.locals()) {
          if (!p.dead && !p.downed) G.hook(p, h);
        }
      }
    });
  }
  G.on('graze', p => {
    if (p.local) G.hook(p, 'onGraze');
  });

  Object.assign(G.rx, { S, F }); // for morerelics.js

  // ═════════ what a player carries, and what an offer means to them ═════════
  G.partnerOf = id => PARTNER[id] || null;
  const recipe = id => Object.values(FUSED).find(f => f.from.includes(id));
  /** relics as shown: one of each, halves of a finished fusion tucked away under it */
  G.shown = p => {
    const bound = new Set(p.relics.flatMap(id => (FUSED[id] || { from: [] }).from));
    return [...new Set(p.relics)].filter(id => !bound.has(id));
  };
  /** relics that may be taken away: neither fused nor half of a fusion */
  G.loose = p => G.shown(p).filter(id => !FUSED[id]);
  G.stars = n => (n > 1 ? ' ' + '★'.repeat(n) : '');
  /** 'Name|description' for this player: a relic they own is offered as its next star */
  G.relicOffer = (p, id) => {
    const r = RL[id];
    if (!r) return '?|';
    const n = G.lvOf(p, id);
    const q = PARTNER[id];
    if (n && n < G.maxLv(id)) return `${r.name}${G.stars(n + 1)}|Yours grows. ${r.stars[n - 1].desc}`;
    if (n) return `${r.name}${G.stars(n)}|Yours cannot grow further. Melts down for 40 gold.`;
    return `${r.name}|${r.desc}${q && p.relics.includes(q) ? ` Fuses with your ${RL[q].name}.` : ''}`;
  };
  /** small sign over an offered relic: gold stars if it would level one of yours, an ember if it completes a fusion */
  G.drawOfferMark = (c, id, x, y) => {
    const p = G.locals()[0];
    if (!p) return;
    const n = G.lvOf(p, id);
    const q = PARTNER[id];
    if (n && n < G.maxLv(id)) {
      G.text(c, '★'.repeat(n + 1), Math.round(x) + 1, Math.round(y) - 3, '#ffd860', 'c');
    } else if (!n && q && p.relics.includes(q)) {
      G.glow(c, x, y, 9, '#ffb03a', 0.5);
      G.text(c, '◆', Math.round(x) + 1, Math.round(y) - 3, G.frame % 40 < 20 ? '#ffb03a' : '#fff0b0', 'c');
    }
  };
  /** a relic that builds on what somebody already carries: a copy that would add a star, or the other half of a fusion. null if there is none. Host only. */
  G.steer = (used, tier, one) => {
    const L = [];
    const P = one ? [one] : G.players;
    const ok = id => !used.includes(id) && (tier < 3 || tier === 'cursed' || RL[id].rarity !== 'common');
    for (const p of P) {
      for (const id of G.shown(p)) {
        if (FUSED[id]) continue;
        if (G.lvOf(p, id) < G.maxLv(id) && ok(id)) L.push([id, 1]);
        const q = PARTNER[id];
        if (q && !p.relics.includes(q) && ok(q)) L.push([q, RL[q].rarity === 'cursed' ? 0.5 : 1.2]);
      }
    }
    return L.length ? G.R.weighted(L, x => x[1])[0] : null;
  };
  /** fusions this player could make right now */
  const ready = p =>
    Object.values(FUSED).filter(f => !p.relics.includes(f.id) && f.from.every(q => p.relics.includes(q)));

  // ═════════ the forge (one in every shop) ═════════
  G.paint(
    'd_forge',
    26,
    26,
    2,
    (px, f) => {
      px(3, 20, 20, 5, '#3a3448');
      px(3, 20, 20, 1, '#6a6080');
      px(5, 9, 16, 11, '#564c66');
      px(5, 9, 16, 2, '#8a7ea0');
      px(5, 11, 2, 9, '#6f6484');
      px(19, 11, 2, 9, '#3a3448');
      px(8, 12, 10, 7, '#1a0e14');
      px(9, 14, 8, 5, '#c8482a');
      px(10, 15 - f, 3, 4, '#ff9a3c');
      px(13 + f, 14, 3, 5, '#ff9a3c');
      px(11 + f, 16, 3, 3, '#ffe08a');
      px(3, 6, 20, 3, '#8d93a6');
      px(3, 6, 20, 1, '#dfe6f0');
      px(7, 3, 12, 3, '#5e6272');
      px(9, 3, 8, 2, f ? '#ffb03a' : '#ff8a3c');
      px(10, 3, 5, 1, '#fff0b0');
    },
    { oy: 21, fps: 5 },
  );
  const cost = () => Math.round(35 * (1 + 0.25 * (Math.min(5, G.run.floorN + G.run.loop * G.FLOORS) - 1)));
  G.objTypes.d_forge = {
    r: 11,
    solid: true,
    blockShot: true,
    light: 60,
    label(o, p) {
      const f = ready(p)[0];
      if (f) {
        return `Fuse ${cost()}g|${f.name}|${f.from.map(q => RL[q].name).join(' + ')}. You keep what both of them do. ${f.desc}`;
      }
      const w = G.shown(p)
        .filter(id => PARTNER[id] && !p.relics.includes(PARTNER[id]))
        .slice(-2);
      return `Look|The Forge|Two relics that belong together can be made one here.${w.map(id => ` Your ${RL[id].name} wants a ${RL[PARTNER[id]].name}.`).join('')}`;
    },
    use(o, p) {
      const f = ready(p)[0];
      if (!f || p.gold < cost()) {
        G.castSfx('deny', o.x, o.y);
        if (f) G.cast('d_say', `The forge wants ${cost()} gold`, '#ff9a9a');
        return;
      }
      G.addGold(-cost(), p);
      G.giveRelic(p, f.id);
      G.castSfx('relic', o.x, o.y);
      G.castSfx('explode', o.x, o.y);
      G.castFx('h_erupt', o.x, o.y - 14, { r: 34 });
      G.castFx('d_ray', p.x, p.y, { color: '#ffb03a' });
      G.shake(4);
    },
    draw(c, o) {
      const on = G.locals().some(p => ready(p).length);
      const x = Math.round(o.dx);
      const y = Math.round(o.dy);
      G.glow(c, x, y - 8, on ? 40 : 24, '#ff8a3c', on ? 0.5 + 0.15 * sin(o.t * 5) : 0.3);
      G.draw(c, 'd_forge', o.t * 5, x, y);
      if (on) {
        G.text(c, '◆', x + 1, y - 34 + Math.round(sin(o.t * 4)), '#ffb03a', 'c');
        if (G.frame % 5 === 0) {
          G.part({ x: x + G.R.range(-8, 8), y: y - 18, vy: -34, life: 0.7, col: '#ffb45a' });
        }
      }
    },
  };
  G.on('relic', (p, id) => {
    const f = p.local && !FUSED[id] && G.lvOf(p, id) === 1 && ready(p).find(q => q.from.includes(id));
    if (f && G.ui && G.ui.toast) {
      setTimeout(() => {
        if (G.run) {
          G.ui.toast(`${RL[f.from[0]].name} and ${RL[f.from[1]].name} belong together`, {
            desc: 'Take them to the forge in a shop.',
            icon: f.icon,
            col: '#ffb03a',
            life: 4.5,
          });
        }
      }, 900);
    }
  });

  // ═════════ infusions: one twist per ability ═════════
  /** {name, desc, color, cd? (cooldown factor), slots?, cast(p, slot, at, k, A)}: `at` is where the ability was aimed (or the hero), k is 1, or 2 for an ultimate */
  const ground = (p, at, r, sec, o) =>
    G.strike({
      team: 'p',
      pid: p.id,
      shape: 'circle',
      x: Math.round(at.x),
      y: Math.round(at.y),
      r,
      delay: 0.05,
      active: sec,
      tick: 0.5,
      quiet: 1,
      ...o,
    });
  const INF = (G.infusions = {
    ember: {
      name: 'Cinder-Soaked',
      desc: 'Leaves the ground burning for 3s.',
      color: '#ff9a3c',
      cast(p, s, at, k) {
        ground(p, at, 36 + 12 * (k - 1), 3 * k, { dmg: 7, status: { burn: 2 }, style: 'fire' });
        G.castSfx('fire', at.x, at.y);
      },
    },
    rime: {
      name: 'Frostbitten',
      desc: 'Freezes the air: foes there are hurt and slowed for 4s.',
      color: '#8ae0ff',
      cast(p, s, at, k) {
        nova(p, at, 48 + 16 * (k - 1), 18 * k, { status: { slow: 4 }, color: '#8ae0ff', sfx: 'ice' });
      },
    },
    storm: {
      name: 'Storm-Touched',
      desc: 'Lightning jumps between four foes.',
      color: '#ffe95a',
      cast(p, s, at, k) {
        const e = G.nearEnemy(at.x, at.y, 120);
        if (e) chain(p, at.x, at.y - 110, e, 4 * k, 20);
      },
    },
    venom: {
      name: 'Envenomed',
      desc: 'Leaves a cloud that poisons.',
      color: '#9be04a',
      cast(p, s, at, k) {
        ground(p, at, 42 + 12 * (k - 1), 3.5 * k, { dmg: 4, status: { poison: 5 }, style: 'poison' });
        G.castSfx('poison', at.x, at.y);
      },
    },
    tide: {
      name: 'Undertow',
      desc: 'Drags foes in, then slams them.',
      color: '#b07aff',
      cast(p, s, at, k) {
        const x = at.x;
        const y = at.y;
        const R = 92 + 24 * (k - 1);
        G.castFx('blast', x, y, { r: R, color: '#b07aff' });
        for (const e of G.enemiesIn(x, y, R)) {
          hit(p, e, 3, { kb: 60 + G.dist(x, y, e.x, e.y) * 2.6, ang: G.ang(e.x, e.y, x, y) });
        }
        G.later(p, 0.35, () => G.nova(p, x, y, 46, 24 * k, { color: '#b07aff', sfx: 'stomp' }));
      },
    },
    echo: {
      name: 'Twice-Told',
      desc: 'Happens again a moment later. Takes 50% longer to recharge.',
      color: '#f4b4c4',
      cd: 1.5,
      slots: ['a1', 'a2'],
      cast(p, s, at, k, A) {
        G.later(p, 0.55, () => {
          if (p.downed || p.dead || !p.local) return;
          p.aimPt = null;
          try {
            A.use(p);
          } catch (e) {
            G.err('infuse.echo', e);
          }
        });
      },
    },
    quick: { name: 'Featherlight', desc: 'Recharges a third faster.', color: '#f8f6ff', cd: 0.67, slots: ['a1', 'a2'] },
    iron: {
      name: 'Ironbound',
      desc: 'Shatters bullets around you and grants 1 shield, at most every 10s.',
      color: '#8fb4d8',
      cast(p, s, at, k) {
        G.clearBullets(p.x, p.y, 46 * k);
        if (every(p, 'inf_iron' + s, 10)) up(p, k, 1 + k);
      },
    },
    hound: {
      name: 'Bloodhound',
      desc: 'Kills in the next 5s each take 1.5s off its recharge.',
      color: '#ff5a6a',
      slots: ['a1', 'a2'],
      cast(p, s) {
        st(p)['inf_h' + s] = G.time + 5;
      },
    },
    spur: {
      name: 'Spring-Heeled',
      desc: 'Readies your dash and grants Haste for 3s.',
      color: '#8dff7a',
      cast(p) {
        p.dashCdT = 0;
        haste(p, 3);
      },
    },
    fury: {
      name: 'Overcharged',
      desc: 'Grants Might for 4s. Takes 15% longer to recharge.',
      color: '#ff8a5a',
      cd: 1.15,
      cast(p, s, at, k) {
        might(p, 4 * k);
      },
    },
  });
  for (const id in INF) INF[id].id = id;
  G.on('kill', q => {
    const p = G.player(q.pid);
    if (p && p.local) {
      for (const s of ['a1', 'a2']) {
        if (p.infuse[s] === 'hound' && G.time < (st(p)['inf_h' + s] || 0) && p.cd[s] > 0) p.cd[s] -= 1.5;
      }
    }
  });
  G.infusionOf = (p, slot) => (p.infuse && INF[p.infuse[slot]]) || null;
  /** abilities that would gain nothing from happening twice */
  const once = (p, s) => {
    const v = ((p.meta || {}).load || {})[s];
    return (
      (p.cls === 'warden' && s === 'a1' && !v) ||
      (p.cls === 'shade' && ((s === 'a1' && v === 'shadow') || (s === 'a2' && !v))) ||
      (p.cls === 'chorister' && s === 'a1') ||
      (p.cls === 'gambler' && s === 'a2') ||
      (p.cls === 'angler' && s === 'a2' && v === 'zip') ||
      (p.cls === 'gravedigger' && s === 'a2' && v === 'play')
    );
  };
  const fits = (p, s, id) =>
    !((G.kit(p, s) || {}).minor && !['quick', 'hound'].includes(id)) &&
    p.infuse[s] !== id &&
    (!INF[id].slots || INF[id].slots.includes(s)) &&
    !(id === 'echo' && once(p, s));
  /** where an ability is about to happen */
  G.castSpot = (p, A, pt) => {
    const Z = G.aimSpec(p, A);
    if (pt) return { x: pt.x, y: pt.y };
    if (!Z) return { x: p.x, y: p.y };
    if (Z.range) {
      const q = G.aimPoint(p, Z.range, Z.range * 0.6);
      return { x: q.x, y: q.y };
    }
    let d = 0;
    const L = (Z.len || 0) * 0.55;
    for (; d < L; d += 6) {
      if (!G.shootable(G.tileAt(p.x + cos(p.aim) * (d + 6), p.y + sin(p.aim) * (d + 6)))) break;
    }
    return { x: p.x + cos(p.aim) * d, y: p.y + sin(p.aim) * d };
  };
  G.rpc.infuse = (pid, slot, id, quiet) => {
    const p = G.player(pid);
    if (!p || !['a1', 'a2', 'ult'].includes(slot) || !Object.prototype.hasOwnProperty.call(INF, id)) {
      return;
    }
    p.infuse = { ...p.infuse, [slot]: id };
    if (!quiet) G.emit('infuse', p, slot, id);
  };
  G.on('infuse', (p, s, id) => {
    const I = INF[id];
    const A = G.kit(p, s) || {};
    if (p.local && G.ui && G.ui.toast) {
      G.ui.toast(`${I.name} ${A.name}`, { desc: I.desc, icon: A.icon, col: I.color, life: 4.2, flip: 1 });
    }
  });
  /** three abilities, three twists, one choice each. Host only */
  G.infuseOffer = (r, x, y, place) => {
    const g = G.newId();
    const used = [];
    G.R.shuffle(['a1', 'a2', 'ult']).forEach((s, i) => {
      const L = Object.keys(INF).filter(id => !used.includes(id) && G.players.every(p => fits(p, s, id)));
      if (!L.length) return;
      const id = G.R.pick(L);
      used.push(id);
      const q = place(r, x + (i - 1) * 44, y);
      G.castFx('d_ray', q.x, q.y, { color: INF[id].color });
      G.addObj('d_infuse', q.x, q.y, { s, i: id, g, got: ',' }, r);
    });
  };
  G.paint(
    'd_brazier',
    16,
    18,
    1,
    px => {
      px(6, 8, 4, 8, '#4e4860');
      px(6, 8, 1, 8, '#847e98');
      px(3, 15, 10, 2, '#3a3448');
      px(3, 15, 10, 1, '#6a6080');
      px(1, 4, 14, 4, '#8a6a3a');
      px(1, 4, 14, 1, '#ffd88a');
      px(3, 8, 10, 1, '#5a4224');
      px(3, 3, 10, 1, '#2a1c20');
    },
    { oy: 15 },
  );
  G.objTypes.d_infuse = {
    r: 7,
    solid: true,
    light: 40,
    label(o, p) {
      if (o.s.end || o.s.got.includes(',' + p.id + ',')) return false;
      const I = INF[o.s.i];
      const A = G.kit(p, o.s.s) || {};
      const was = G.infusionOf(p, o.s.s);
      return `Infuse|${I.name} ${A.name}|${I.desc}${was ? ` Replaces ${was.name}.` : ''}`;
    },
    use(o, p) {
      if (o.s.end || o.s.got.includes(',' + p.id + ',')) return;
      G.cast('infuse', p.id, o.s.s, o.s.i);
      G.castFx('d_ray', p.x, p.y, { color: INF[o.s.i].color });
      G.castSfx('relic', p.x, p.y);
      const got = o.s.got + p.id + ',';
      const end = G.players.every(q => q.dead || got.includes(',' + q.id + ','));
      for (const q of G.objs.slice()) {
        if (q.type === 'd_infuse' && q.s.g === o.s.g) G.setObj(q, end ? { got, end: 1 } : { got });
      }
    },
    onState(o, s) {
      if (s.end) o.endT = o.t;
    },
    update(o) {
      if (o.s.end && o.t - o.endT > 0.7) {
        G.castFx('d_poof', o.x, o.y, { color: INF[o.s.i].color });
        G.delObj(o);
      }
    },
    draw(c, o) {
      const I = INF[o.s.i];
      const p = G.locals().find(q => !o.s.got.includes(',' + q.id + ','));
      const x = Math.round(o.dx);
      const y = Math.round(o.dy);
      G.draw(c, 'd_brazier', 0, x, y);
      if (!p || o.s.end) return;
      const by = y - 21 + Math.round(sin(o.t * 2.6 + o.id) * 1.5);
      const A = G.kit(p, o.s.s) || {};
      G.glow(c, x, by, 20, I.color, 0.5);
      if (G.sprites[A.icon]) G.draw(c, A.icon, 0, x, by);
      if (G.frame % 5 === o.id % 5) {
        G.part({ x: x + (Math.random() - 0.5) * 16, y: by + 8, vy: -24, life: 0.7, col: I.color });
      }
    },
  };
}

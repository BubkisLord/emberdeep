// relics.js — items that bend a build, plus G.rollRelic.
// Relic-made damage always uses G.nova / noHook / bullet.noProc so procs can never trigger procs.
// Counters live in p.data.r (owner machine only). Extra hooks from js/heroes: onFire(p,info), rateMod(p,v)->v.
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const st = p => p.data.r || (p.data.r = {});
  const every = (p, k, sec) => {
    const s = st(p);
    if (G.time >= (s[k] || 0) || (s[k] || 0) > G.time + 600) {
      s[k] = G.time + sec;
      return true;
    }
    return false;
  };
  const count = (p, k, n) => {
    const s = st(p);
    s[k] = (s[k] || 0) + 1;
    if (s[k] >= n) {
      s[k] = 0;
      return true;
    }
    return false;
  };
  const proc = o => !o || !(o.noHook || (o.bullet && o.bullet.noProc)); // hits allowed to trigger relics
  const chance = (p, c) => G.R.chance(c * (1 + Math.min(1, (p.stats.luck || 0) * 0.1)));
  const hit = (p, e, dmg, o = {}) => G.damageEnemy(e, dmg, { p, noHook: true, ...o });
  const shot = (p, b, cb) => {
    const s = st(p);
    if (s.sf !== G.frame) {
      s.sf = G.frame;
      s.sn = 0;
    }
    if (++s.sn > 24) return null;
    const q = G.fire({ ...b, p }, cb);
    if (q) q.noProc = true;
    return q;
  }; // capped per frame
  const ring = (p, n, b, a0 = 0) => {
    for (let i = 0; i < n; i++) shot(p, { x: p.x, y: p.y - 4, ...b, a: a0 + (i / n) * TAU });
  };
  const add = (e, status) => status && G.toHost('r_status', e.id, status);
  G.rpc.r_status = (id, s) => {
    const e = G.enemy(id);
    if (e && !e.dead) {
      for (const k in s) G.addStatus(e, k, s[k]);
    }
  };
  G.rpc.r_gold = (n, pid) => {
    const p = G.player(pid);
    if (p) G.addGold(n, p);
  };
  const bolt = (p, x, y, e, dmg, o) => {
    G.castFx('h_bolt', x, y, { x: Math.round(e.x), y: Math.round(e.y) });
    hit(p, e, dmg, o);
  };
  const chain = (p, x, y, first, n, dmg, o) => {
    const seen = new Set();
    let e = first;
    while (e && n-- > 0) {
      seen.add(e.id);
      bolt(p, x, y, e, dmg, o);
      x = e.x;
      y = e.y;
      e = G.nearEnemy(x, y, 90, seen);
    }
    G.castSfx('zap', x, y);
  };
  // ═════════ projectile art ═════════
  const bk = (id, w, h, n, fn, o) => {
    G.paint('r_b_' + id, w, h, n, fn, { outline: false });
    G.bulletKinds['r_' + id] = { sprite: 'r_b_' + id, ...o };
  };
  bk(
    'stone',
    6,
    6,
    2,
    (px, f) => {
      px(1, 0, 4, 6, '#5e6272');
      px(0, 1, 6, 4, '#5e6272');
      px(1, 1, 3, 3, '#8d93a6');
      px(1 + f, 1, 2, 1, '#b8bece');
    },
    { r: 3, spin: 8 },
  );
  bk(
    'needle',
    9,
    3,
    1,
    px => {
      px(0, 1, 7, 1, '#9aa6bc');
      px(5, 1, 4, 1, '#e4ecf6');
      px(0, 0, 1, 3, '#c25a78');
    },
    { r: 2.5, orient: true },
  );
  bk(
    'ice',
    9,
    5,
    1,
    px => {
      px(0, 2, 9, 1, '#a8dcf0');
      px(2, 1, 5, 3, '#5a9cc4');
      px(3, 2, 5, 1, '#e8f8ff');
    },
    { r: 3, orient: true, trail: '#4a86ac' },
  );
  bk(
    'rocket',
    9,
    5,
    2,
    (px, f) => {
      px(0, 2, 3, 1, f ? '#d8a860' : '#b06a40');
      px(2, 1, 5, 3, '#8a4a78');
      px(3, 1, 4, 1, '#c07aae');
      px(7, 2, 2, 1, '#f0d8a0');
    },
    { r: 3.5, orient: true, trail: '#8a7a98' },
  );
  bk(
    'spark',
    7,
    7,
    2,
    (px, f) => {
      if (f) {
        px(3, 0, 1, 7, '#7a86d8');
        px(0, 3, 7, 1, '#7a86d8');
      } else {
        px(1, 1, 5, 5, '#4a56a0');
      }
      px(2, 2, 3, 3, '#b0b8f4');
      px(3, 3, 1, 1, '#fff');
    },
    { r: 3, fps: 10 },
  );
  G.paint(
    'r_moon',
    11,
    11,
    1,
    px => {
      px.disc(5, 5, 4.6, '#8a94c8');
      px.disc(4, 4, 3.4, '#d4dcff');
      px(6, 5, 2, 2, '#8a94c8');
      px(3, 6, 1, 1, '#8a94c8');
    },
    {},
  );
  G.paint(
    'r_owl',
    13,
    14,
    2,
    (px, f) => {
      px.ell(6, 8, 5, 5, '#6a5a78');
      px.ell(6, 9, 3, 4, '#c8b8a8');
      px(1, 1, 2, 3, '#6a5a78');
      px(9, 1, 2, 3, '#6a5a78');
      px(1, 3, 10, 5, '#84728f');
      px(2, 4, 4, 3, '#f2e6c8');
      px(6, 4, 4, 3, '#f2e6c8');
      px(3, 4, 2, 2, '#2a1c30');
      px(7, 4, 2, 2, '#2a1c30');
      px(2, 3, 4, 1, '#3e3048');
      px(6, 3, 4, 1, '#3e3048');
      px(5, 6, 2, 2, '#f0b03a');
      const y = f ? 4 : 8;
      px(0, y, 1, 4, '#4e4058');
      px(11, y, 1, 4, '#4e4058');
    },
    {},
  );
  G.minionTypes.r_moons = {
    update(m, p, dt) {
      if (!p || !p.relics.includes('twinmoons')) {
        m.life = 0;
        return;
      }
      m.life = 99;
      m.x = p.x;
      m.y = p.y;
      if (p.downed || p.dead) return;
      m.h = m.h || {};
      for (let i = 0; i < 2; i++) {
        const a = m.t * 2.6 + i * Math.PI;
        const x = p.x + cos(a) * 30;
        const y = p.y - 4 + sin(a) * 26;
        for (const e of G.enemiesIn(x, y, 6)) {
          if (!(G.time < m.h[e.id])) {
            m.h[e.id] = G.time + 0.5;
            hit(p, e, 11, { kb: 70, ang: G.ang(p.x, p.y, e.x, e.y) });
          }
        }
      }
    },
    draw(c, m) {
      const p = G.player(m.pid);
      if (!p || p.downed || p.dead) return;
      for (let i = 0; i < 2; i++) {
        const a = m.t * 2.6 + i * Math.PI;
        for (let j = 1; j < 4; j++) {
          const b = a - j * 0.16;
          c.fillStyle = '#6a76b4';
          c.fillRect(Math.round(p.x + cos(b) * 30), Math.round(p.y - 4 + sin(b) * 26), 4 - j, 4 - j);
        }
        G.draw(c, 'r_moon', 0, p.x + cos(a) * 30, p.y - 4 + sin(a) * 26, null);
      }
    },
  };
  G.minionTypes.r_owl = {
    update(m, p, dt) {
      if (!p || !p.relics.includes('grumpyowl')) {
        m.life = 0;
        return;
      }
      m.life = 99;
      const k = 1 - Math.exp(-4 * dt);
      const tx = p.x - p.face * 16;
      const ty = p.y - 4;
      m.x += (tx - m.x) * k;
      m.y += (ty - m.y) * k;
      m.cd = (m.cd || 1) - dt;
      if (m.cd > 0 || p.downed) return;
      const e = G.nearEnemy(m.x, m.y, 150);
      if (!e) return;
      m.cd = 0.8;
      m.aim = G.ang(m.x, m.y - 12, e.x, e.y);
      shot(p, { k: 'r_needle', x: m.x, y: m.y - 12, a: m.aim, s: 240, dmg: 8, life: 0.9, home: 2 });
    },
    draw(c, m) {
      G.draw(c, 'r_owl', m.t * 5, m.x, m.y - 13 + sin(m.t * 3) * 2, { flip: cos(m.aim || 0) < 0 });
    },
  };
  G.minionTypes.r_ghost = {
    update(m, p, dt) {
      if (!p || !p.relics.includes('understudy')) {
        m.life = 0;
        return;
      }
      m.life = 99;
      const a = p.aim + Math.PI - 0.7;
      const k = 1 - Math.exp(-7 * dt);
      m.x += (p.x + cos(a) * 20 - m.x) * k;
      m.y += (p.y + sin(a) * 16 - m.y) * k;
      m.aim = p.aim;
    },
    draw(c, m) {
      const p = G.player(m.pid);
      if (!p || p.downed || p.dead) return;
      G.draw(c, 'h_' + p.cls + (p.moving ? '_run' : '_idle'), (p.at || 0) * (p.moving ? 12 : 2), m.x, m.y, {
        flip: p.face < 0,
        alpha: 0.42,
      });
    },
  };
  const pet = (type, dataFn) => p => {
    if (G.frame % 30 === 7 && !G.minions.some(m => m.type === type && m.pid === p.id)) {
      G.addMinion(p, type, p.x, p.y, 99, {});
    }
  };
  // ═════════ registry ═════════
  const RL = G.relics;
  let order = 0;
  const def = (rarity, id, name, desc, o, paint) => {
    G.paint('r_' + id, 12, 12, 1, paint, { ox: 7, oy: 7 });
    RL[id] = { id, name, desc, rarity, icon: 'r_' + id, order: order++, art: paint, ...o };
  };
  /** for build.js, which gives relics their stars and fuses them */
  G.rx = { st, every, count, proc, chance, hit, shot, ring, add, bolt, chain, def };
  // ───────── common ─────────
  def(
    'common',
    'letteropener',
    'Letter Opener',
    'First impressions count: +60% damage to foes above 85% health.',
    { onHit: (p, d, e) => (e.hp > e.maxHp * 0.85 ? d * 1.6 : d) },
    px => {
      px.line(1, 10, 4, 7, '#8a3a4a', 2);
      px.line(4, 7, 10, 1, '#c8d2e0', 2);
      px.line(5, 6, 10, 1, '#fff');
      px(3, 6, 1, 3, '#f0c255');
      px(4, 8, 3, 1, '#f0c255');
    },
  );
  def(
    'common',
    'pocketgravel',
    'Pocket Gravel',
    'Dashing kicks up seven stones.',
    {
      onDash(p) {
        ring(p, 7, { k: 'r_stone', s: 190, dmg: 9, life: 0.45, kb: 60 }, p.dashAng || 0);
      },
    },
    px => {
      px.ell(4, 8, 4, 3, '#5e6272');
      px.ell(3, 7, 3, 2, '#8d93a6');
      px.ell(9, 8, 3, 3, '#4c4f5e');
      px.ell(9, 7, 2, 2, '#7a8092');
      px.ell(6, 3, 3, 3, '#6e7384');
      px.ell(6, 3, 2, 2, '#a4aabb');
      px(5, 2, 2, 1, '#d8dce8');
    },
  );
  def(
    'common',
    'luckythimble',
    'Lucky Thimble',
    'Every 18s, grow 1 shield if you have none.',
    {
      update(p) {
        if (p.shield >= 1) {
          st(p).th = G.time + 18;
        } else if (every(p, 'th', 18) && G.time > (st(p).th0 = st(p).th0 || G.time + 3)) {
          G.shieldPlayer(p, 1);
          G.fx('spark', p.x, p.y - 8, { color: '#9cf' });
        }
      },
    },
    px => {
      px(3, 1, 6, 2, '#dfe6f0');
      px(2, 3, 8, 6, '#a8b4c8');
      px(2, 3, 3, 6, '#dfe6f0');
      px(8, 3, 2, 6, '#7a86a0');
      px(1, 9, 10, 2, '#f0c255');
      px(1, 10, 10, 1, '#a8762a');
      for (const [x, y] of [
        [5, 2],
        [7, 4],
        [5, 5],
        [7, 7],
        [4, 7],
      ])
        px(x, y, 1, 1, '#5e6880');
    },
  );
  def(
    'common',
    'stubbycandle',
    'Stubby Candle',
    'Hits have a 18% chance to set foes alight.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.18)) add(e, { burn: 3 });
      },
    },
    px => {
      px(3, 6, 6, 5, '#f0e4c4');
      px(3, 6, 2, 5, '#fff8e4');
      px(8, 6, 1, 5, '#c4ae88');
      px(2, 10, 8, 2, '#a8762a');
      px(9, 7, 1, 3, '#f0e4c4');
      px(5, 4, 1, 2, '#3a2a20');
      px(4, 1, 3, 4, '#ff9a3c');
      px(5, 0, 1, 4, '#ffe08a');
    },
  );
  def(
    'common',
    'frostedmonocle',
    'Frosted Monocle',
    'Hits have a 16% chance to chill. Slowed foes take +18% damage.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.16)) add(e, { slow: 2.5 });
        return e.flags & 4 ? d * 1.18 : d;
      },
    },
    px => {
      px.disc(5, 5, 5, '#f0c255');
      px.disc(5, 5, 3.6, '#5a9cc4');
      px.disc(4, 4, 2.6, '#c8f0ff');
      px(3, 3, 2, 1, '#fff');
      px(9, 7, 1, 2, '#f0c255');
      px(10, 9, 1, 2, '#a8762a');
    },
  );
  def(
    'common',
    'marchingboots',
    'Marching Boots',
    '+7 speed. Dash recovers 15% sooner.',
    { stats: { speed: 7 }, mul: { dashCd: 0.85 } },
    px => {
      px(1, 1, 4, 7, '#8a5c36');
      px(1, 1, 2, 7, '#b07c4c');
      px(1, 8, 6, 2, '#8a5c36');
      px(1, 10, 6, 1, '#3e2820');
      px(6, 2, 4, 6, '#6e4528');
      px(6, 2, 1, 6, '#a87444');
      px(6, 8, 6, 2, '#6e4528');
      px(6, 10, 6, 1, '#2c1a14');
      px(1, 2, 4, 1, '#f0e4ba');
      px(6, 3, 4, 1, '#f0e4ba');
    },
  );
  def(
    'common',
    'rubberslug',
    'Rubber Slug',
    '+8% damage. Shots bounce off walls once more.',
    { stats: { bounce: 1 }, mul: { dmg: 1.08 } },
    px => {
      px.ell(5, 9, 5, 2, '#c85a8a');
      px(1, 7, 9, 2, '#e88ab4');
      px(3, 5, 5, 2, '#e88ab4');
      px(4, 5, 3, 1, '#ffc4dc');
      px(9, 5, 3, 4, '#e88ab4');
      px(9, 2, 1, 3, '#d86a9a');
      px(11, 2, 1, 3, '#d86a9a');
      px(9, 1, 1, 1, '#fff');
      px(11, 1, 1, 1, '#fff');
      px(11, 7, 1, 1, '#7a2a50');
      px(1, 10, 10, 1, '#a04470');
      px(0, 9, 2, 1, '#e88ab4');
    },
  );
  def(
    'common',
    'darningneedle',
    'Darning Needle',
    '+5% damage. Shots pierce one extra foe. (Melee: heavy-swing shockwaves do.)',
    { stats: { pierce: 1 }, mul: { dmg: 1.05 } },
    px => {
      px.line(1, 10, 10, 1, '#a8b4c8', 2);
      px.line(1, 10, 9, 2, '#fff');
      px(9, 1, 1, 1, '#2a2438');
      px.line(10, 2, 8, 6, '#ee4c6a');
      px.line(8, 6, 10, 9, '#ee4c6a');
      px(9, 10, 2, 1, '#ee4c6a');
    },
  );
  def(
    'common',
    'horseshoemagnet',
    'Horseshoe Magnet',
    'Pickups fly to you from further away. Collecting gold grants Haste.',
    {
      stats: { magnet: 44 },
      update(p) {
        const s = st(p);
        const g = p.gold;
        if (s.g != null && g > s.g) G.buffPlayer(p, 'haste', 2.5);
        s.g = g;
      },
    },
    px => {
      px(1, 1, 3, 8, '#d0404a');
      px(8, 1, 3, 8, '#9c2c38');
      px(2, 8, 8, 3, '#d0404a');
      px(3, 10, 7, 1, '#9c2c38');
      px(1, 1, 3, 3, '#dfe6f0');
      px(8, 1, 3, 3, '#a8b4c8');
      px(1, 4, 1, 5, '#f0787a');
    },
  );
  def(
    'common',
    'heelofbread',
    'Heel of Bread',
    '+2 max health, and heals 2 now.',
    {
      stats: { maxHp: 2 },
      onGet(p) {
        G.healPlayer(p, 2);
      },
    },
    px => {
      px.ell(6, 6, 5, 4, '#8a5428');
      px.ell(6, 5, 5, 3, '#c4843e');
      px.ell(5, 4, 3, 2, '#e8b468');
      px(3, 4, 1, 3, '#f6dca0');
      px(6, 3, 1, 3, '#f6dca0');
      px(9, 4, 1, 3, '#f6dca0');
      px(1, 9, 1, 1, '#e8b468');
      px(10, 10, 1, 1, '#e8b468');
    },
  );
  def(
    'common',
    'pressedclover',
    'Pressed Clover',
    '+6% crit chance, +1 luck (better relics, better odds).',
    { stats: { crit: 0.06, luck: 1 } },
    px => {
      for (const [x, y] of [
        [3, 3],
        [8, 3],
        [3, 7],
        [8, 7],
      ]) {
        px.disc(x, y, 2.6, '#3a8a48');
        px.disc(x, y, 1.6, '#6ac85e');
      }
      px(5, 5, 2, 2, '#2a6a3a');
      px.line(6, 7, 8, 11, '#2a6a3a');
      px(3, 2, 1, 1, '#c0f0a0');
    },
  );
  def(
    'common',
    'matchbox',
    'Matchbox',
    'Burning foes burst when they die, igniting the neighbours.',
    {
      onKill(p, k) {
        if (k.flags & 2) {
          G.later(p, 0.06, () => G.nova(p, k.x, k.y, 32, 16, { fx: 'h_erupt', sfx: 'fire', status: { burn: 3 } }));
        }
      },
    },
    px => {
      px(1, 5, 10, 6, '#b8443a');
      px(1, 5, 10, 2, '#e06a4a');
      px(1, 10, 10, 1, '#6e2430');
      px(3, 7, 5, 2, '#f6dca0');
      for (const x of [2, 5, 8]) {
        px(x, 2, 1, 4, '#e8c890');
        px(x, 0, 2, 2, '#ff9a3c');
      }
    },
  );
  def('common', 'dinnerbell', 'Dinner Bell', 'When the doors lock, gain +40% attack speed for 7s.', {}, px => {
    px(5, 0, 2, 2, '#8a5c36');
    px(4, 2, 4, 2, '#ffd860');
    px(3, 4, 6, 4, '#ffd860');
    px(2, 8, 8, 2, '#ffd860');
    px(3, 3, 2, 6, '#fff2b0');
    px(8, 4, 1, 4, '#bf8a32');
    px(1, 9, 10, 1, '#bf8a32');
    px(5, 10, 2, 2, '#a8b4c8');
  });
  def(
    'common',
    'mattressspring',
    'Mattress Spring',
    'After a dash, your next hit deals +100% damage and sends its target flying.',
    {
      onDashEnd(p) {
        st(p).sp = 1;
      },
      onHit(p, d, e, o) {
        const s = st(p);
        if (!s.sp || !proc(o)) return d;
        s.sp = 0;
        G.later(p, 0.01, () => hit(p, e, 1, { kb: 260, ang: G.ang(p.x, p.y, e.x, e.y), silent: true }));
        G.castFx('h_thud', e.x, e.y);
        return d * 2;
      },
    },
    px => {
      for (let i = 0; i < 4; i++) {
        px.line(2, 9 - i * 2, 9, 8 - i * 2, '#dfe6f0');
        px.line(9, 8 - i * 2, 2, 7 - i * 2, '#7a86a0');
      }
      px(1, 10, 10, 1, '#a8b4c8');
      px(1, 0, 10, 1, '#fff');
    },
  );
  def(
    'common',
    'overdueledger',
    'Overdue Ledger',
    '+1% damage per 8 gold carried, up to +30%.',
    { onHit: (p, d) => d * (1 + Math.min(0.3, p.gold / 800)) },
    px => {
      px(1, 1, 9, 10, '#3e5a8a');
      px(1, 1, 2, 10, '#28406a');
      px(4, 2, 6, 3, '#f0e4c4');
      px(5, 3, 4, 1, '#8a6a4a');
      px(3, 10, 8, 1, '#f0e4c4');
      px(9, 5, 3, 5, '#d0404a');
      px.disc(7, 8, 1.6, '#ffd860');
    },
  );
  def(
    'common',
    'sourcandy',
    'Sour Candy',
    'Using an ability grants +30% attack speed for 3.5s.',
    {
      onAbility(p) {
        st(p).sour = G.time + 3.5;
      },
      rateMod: (p, v) => (G.time < (st(p).sour || 0) ? v * 1.3 : v),
    },
    px => {
      px.disc(6, 6, 3.6, '#5aa838');
      px.disc(5, 5, 2.6, '#a8e04a');
      px(4, 4, 2, 1, '#f0ffb0');
      px(1, 1, 2, 2, '#e8f8c0');
      px(2, 2, 2, 2, '#a8e04a');
      px(9, 9, 2, 2, '#5aa838');
      px(10, 10, 2, 2, '#e8f8c0');
      px(5, 7, 3, 1, '#3a7a28');
    },
  );
  def(
    'common',
    'racingsnail',
    'Racing Snail',
    'Stand still for a moment: +35% damage until you move.',
    {
      update(p, dt) {
        const s = st(p);
        s.still = p.moving || p.dashT > 0 ? 0 : (s.still || 0) + dt;
        if (s.still > 0.5 && G.frame % 14 === 0) {
          G.part({ x: p.x + G.R.range(-7, 7), y: p.y, vy: -14, life: 0.5, col: '#ffd860' });
        }
      },
      onHit: (p, d) => ((st(p).still || 0) > 0.5 ? d * 1.35 : d),
    },
    px => {
      px(1, 8, 9, 2, '#d8c088');
      px(8, 5, 3, 4, '#d8c088');
      px(8, 3, 1, 2, '#d8c088');
      px(10, 3, 1, 2, '#d8c088');
      px.disc(5, 6, 3.6, '#c8483a');
      px.disc(5, 6, 2.2, '#f0e4c4');
      px.disc(5, 6, 1.2, '#c8483a');
      px(0, 10, 11, 1, '#a08850');
      px(3, 3, 2, 1, '#f0787a');
    },
  );
  def(
    'common',
    'motheatenmap',
    'Moth-Eaten Map',
    "Reveals half of every floor's rooms on arrival. +5 speed.",
    {
      stats: { speed: 5 },
      onGet(p) {
        mapOut(p);
      },
    },
    px => {
      px(1, 2, 10, 8, '#e4cf9c');
      px(1, 2, 3, 8, '#f4e6c0');
      px(8, 2, 3, 8, '#c4a870');
      px(3, 4, 2, 2, '#8a6a4a');
      px(6, 6, 2, 2, '#8a6a4a');
      px(5, 5, 1, 1, '#8a6a4a');
      px(9, 3, 1, 1, '#d0404a');
      px(8, 4, 1, 1, '#d0404a');
      px(9, 5, 1, 1, '#d0404a');
      px(1, 9, 1, 1, '#0b0910');
      px(5, 9, 2, 1, '#0b0910');
    },
  );
  def(
    'common',
    'pincushion',
    'Pincushion',
    'When hurt, burst into 12 needles.',
    {
      onHurt(p, d) {
        ring(p, 12, { k: 'r_needle', s: 230, dmg: 13, life: 0.7, pierce: 1 });
        return d;
      },
    },
    px => {
      px.ell(6, 7, 5, 4, '#a83a4a');
      px.ell(5, 6, 4, 3, '#e0586a');
      px(3, 5, 2, 1, '#ff9aa4');
      for (const [x, y, a, b] of [
        [3, 4, 1, 1],
        [6, 4, 6, 0],
        [9, 4, 11, 1],
      ]) {
        px.line(x, y, a, b, '#dfe6f0');
        px(a, b, 1, 1, '#ffd860');
      }
      px(2, 10, 8, 1, '#5aa838');
    },
  );
  def(
    'common',
    'friendshipbracelet',
    'Friendship Bracelet',
    '+12% damage per ally, pet or gadget nearby (max +36%). Alone? +12% for believing in yourself.',
    {
      onHit(p, d) {
        const s = st(p);
        if (s.ff !== G.frame) {
          s.ff = G.frame;
          let n = 0;
          for (const q of G.players) {
            if (q !== p && !q.downed && !q.dead && G.dist(q.x, q.y, p.x, p.y) < 110) n++;
          }
          for (const m of G.minions) {
            if (m.pid === p.id && m.type !== 'h_mine') n++;
          }
          s.fn = 1 + 0.12 * Math.min(3, Math.max(1, n));
        }
        return d * s.fn;
      },
    },
    px => {
      const C = ['#ee4ca4', '#62dfe4', '#ffd860', '#8dff7a'];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        px(5 + cos(a) * 4.5, 5 + sin(a) * 4, 2, 2, C[i % 4]);
      }
      px(5, 9, 1, 3, '#ee4ca4');
      px(7, 9, 1, 2, '#62dfe4');
    },
  );
  def(
    'common',
    'flattonic',
    'Flat Tonic',
    'Ultimate charges 25% faster, and starts each floor at least 30% full.',
    {
      stats: { ultGain: 0.14 },
      onGet(p) {
        p.ult = Math.max(p.ult, 30);
      },
    },
    px => {
      px(4, 0, 4, 2, '#8a5c36');
      px(4, 2, 4, 2, '#8ac0a0');
      px(3, 4, 6, 7, '#4a9a7a');
      px(3, 4, 2, 7, '#a0e0c0');
      px(3, 6, 6, 3, '#f0e4c4');
      px(4, 7, 4, 1, '#d0404a');
      px(3, 11, 6, 1, '#2a6a5a');
    },
  );
  def(
    'common',
    'eggtimer',
    'Egg Timer',
    'Every 6s, your next hit deals +200% damage. Ding.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || !every(p, 'egg', 6)) return d;
        G.castSfx('chime', e.x, e.y);
        G.castFx('blast', e.x, e.y, { r: 14, color: '#f8f0de' });
        return d * 3;
      },
    },
    px => {
      px.ell(6, 7, 4, 4, '#d8c8b0');
      px.ell(5, 6, 3, 4, '#fff8ec');
      px(4, 3, 4, 1, '#fff8ec');
      px(2, 7, 8, 1, '#d0404a');
      px(6, 5, 1, 3, '#2a2438');
      px(5, 0, 2, 3, '#d0404a');
      px(4, 2, 1, 1, '#fff');
    },
  );
  def('common', 'grubbybandage', 'Grubby Bandage', 'Clearing a room while at half health or less heals 1.', {}, px => {
    px.disc(5, 6, 4.6, '#c8b898');
    px.disc(5, 6, 3.4, '#f0e4cc');
    px.disc(5, 6, 1.8, '#a89878');
    px.disc(5, 6, 0.9, '#4a3a30');
    px(8, 9, 4, 2, '#f0e4cc');
    px(8, 10, 4, 1, '#c8b898');
    px(3, 3, 2, 1, '#d0404a');
  });
  def(
    'common',
    'barofsoap',
    'Bar of Soap',
    'Slippery: dash invulnerability lasts longer, and you slip through one attack in ten.',
    {
      onDash(p) {
        p.iframes += 0.16;
      },
      onHurt(p, d) {
        if (chance(p, 0.1)) {
          p.iframes = 0.6;
          G.float(p.x, p.y - 14, 'SLIP', '#ffc4dc');
          return 0;
        }
        return d;
      },
    },
    px => {
      px(1, 5, 10, 5, '#d87aa8');
      px(1, 5, 10, 2, '#ffc4dc');
      px(1, 9, 10, 1, '#a04a78');
      px(4, 6, 4, 2, '#e89ac0');
      px.disc(3, 2, 1.8, '#a8e0f0');
      px.disc(8, 2, 1.4, '#d8f4ff');
      px(2, 1, 1, 1, '#fff');
    },
  );
  def(
    'common',
    'dowsingtwig',
    'Dowsing Twig',
    'Sparkles near hidden walls. +2 luck.',
    {
      stats: { luck: 2 },
      update(p) {
        if (G.frame % 36 !== 0) return;
        const X = Math.floor(p.x / 16);
        const Y = Math.floor(p.y / 16);
        for (let j = -8; j <= 8; j++) {
          for (let i = -8; i <= 8; i++) {
            const t = G.tile(X + i, Y + j);
            if (t === G.T.CRACK || t === G.T.ILLUS) {
              for (let k = 0; k < 2; k++) {
                G.part({
                  x: (X + i) * 16 + G.R.range(2, 14),
                  y: (Y + j) * 16 + G.R.range(2, 14),
                  vy: -10,
                  life: 0.8,
                  col: '#ffe9a0',
                  size: 2,
                });
              }
            }
          }
        }
      },
    },
    px => {
      px.line(6, 6, 6, 11, '#8a5c36', 2);
      px.line(6, 6, 2, 1, '#a87444', 2);
      px.line(6, 6, 10, 1, '#6e4528', 2);
      px(1, 0, 2, 2, '#ffe9a0');
      px(10, 0, 2, 2, '#ffe9a0');
      px(8, 5, 2, 1, '#6ac85e');
    },
  );
  // ───────── rare ─────────
  def(
    'rare',
    'stormjar',
    'Storm Jar',
    'Every 7th hit uncorks lightning that chains through 4 foes.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && count(p, 'jar', 7)) {
          G.later(p, 0.02, () => {
            const t = e.dead ? G.nearEnemy(e.x, e.y, 90) : e;
            if (t) chain(p, p.x, p.y - 8, t, 4, 15);
          });
        }
      },
    },
    px => {
      px(3, 0, 6, 2, '#8a5c36');
      px(2, 2, 8, 9, '#4a6aa0');
      px(3, 2, 6, 9, '#2a3a68');
      px(2, 3, 1, 7, '#c8e0ff');
      px.line(7, 3, 4, 6, '#ffe95a', 1);
      px.line(4, 6, 7, 6, '#fff');
      px.line(7, 6, 5, 10, '#ffe95a');
    },
  );
  def(
    'rare',
    'echoshell',
    'Echo Shell',
    '25% chance for your basic attack to repeat itself at 90% strength. A True Shot always does.',
    {
      onFire(p, i) {
        if (i.perf || chance(p, 0.25)) G.later(p, 0.09, () => G.heroVolley(p, { mul: 0.9 }));
      },
    },
    px => {
      px.ell(6, 6, 5, 5, '#c87a9a');
      px.ell(5, 5, 4, 4, '#f4b4c4');
      px.ell(6, 7, 3, 3, '#c87a9a');
      px.ell(6, 7, 2, 2, '#ffe4e8');
      px(6, 7, 1, 1, '#8a3a5a');
      px(1, 10, 3, 1, '#c87a9a');
      px(3, 3, 2, 1, '#fff');
    },
  );
  def(
    'rare',
    'extraquill',
    'Extra Quill',
    'Your basic attack fires one more projectile. −12% damage, and extra shots are lighter.',
    { stats: { extraShots: 1 }, mul: { dmg: 0.88 } },
    px => {
      for (const [o, a, b] of [
        [0, '#dfe6f0', '#a8b4c8'],
        [4, '#ffe08a', '#c8942c'],
      ]) {
        px.line(1 + o, 10, 6 + o, 1, a, 2);
        px.line(2 + o, 10, 7 + o, 2, b);
        px(1 + o, 10, 1, 2, '#2a2438');
      }
    },
  );
  def(
    'rare',
    'hedgehogcoat',
    'Hedgehog Coat',
    '20% chance to blunt a hit. When hurt, stun everything nearby.',
    {
      stats: { armor: 0.2 },
      onHurt(p, d) {
        G.nova(p, p.x, p.y, 62, 22, { kb: 180, status: { stun: 1.3 }, color: '#c49a6c', sfx: 'stomp' });
        return d;
      },
    },
    px => {
      px.ell(6, 7, 5, 4, '#5a4032');
      for (let i = 0; i < 7; i++) {
        px.line(6, 8, 6 + cos(3.3 + i * 0.45) * 6, 7 + sin(3.3 + i * 0.45) * 6, i & 1 ? '#8a6448' : '#b88a60');
      }
      px(8, 7, 3, 3, '#e8c4a0');
      px(11, 8, 1, 1, '#1a1018');
      px(9, 7, 1, 1, '#1a1018');
      px(2, 10, 8, 1, '#3a2820');
    },
  );
  def(
    'rare',
    'kettledrum',
    'Kettle Drum',
    'Abilities beat out a shockwave that shoves foes and shatters nearby bullets.',
    {
      onAbility(p) {
        G.clearBullets(p.x, p.y, 52);
        G.nova(p, p.x, p.y, 58, 20, { kb: 220, color: '#e8a860', sfx: 'stomp' });
      },
    },
    px => {
      px.ell(6, 7, 5, 4, '#a8582c');
      px(1, 3, 10, 4, '#c8743a');
      px(2, 4, 2, 5, '#e89a5a');
      px.ell(6, 3, 5, 2, '#f0e4cc');
      px(1, 5, 10, 1, '#ffd860');
      px.line(8, 0, 11, 3, '#8a5c36');
    },
  );
  def(
    'rare',
    'twinmoons',
    'Twin Moons',
    'Two small moons orbit you, bruising whatever they meet.',
    { update: pet('r_moons') },
    px => {
      px.disc(4, 4, 3.8, '#8a94c8');
      px.disc(3, 3, 2.8, '#d4dcff');
      px(4, 4, 2, 1, '#8a94c8');
      px.disc(9, 9, 2.6, '#c89a5a');
      px.disc(8, 8, 1.8, '#ffe0a0');
    },
  );
  def(
    'rare',
    'leechjar',
    'Leech Jar',
    'Every 14 kills heals 1. Bosses and elites count for five.',
    {
      onKill(p, k) {
        const s = st(p);
        s.lj = (s.lj || 0) + (k.boss || k.flags & 1 ? 5 : 1);
        if (s.lj >= 14) {
          s.lj -= 14;
          G.healPlayer(p, 1);
        }
      },
    },
    px => {
      px(3, 0, 6, 2, '#c8b898');
      px(2, 2, 8, 9, '#7ab088');
      px(3, 3, 6, 7, '#b04a5a');
      px(2, 3, 1, 7, '#e0ffe8');
      px(4, 5, 3, 1, '#3a1a2a');
      px(6, 6, 2, 1, '#3a1a2a');
      px(4, 8, 4, 1, '#3a1a2a');
      px(4, 7, 1, 1, '#3a1a2a');
    },
  );
  def(
    'rare',
    'coldsnap',
    'Cold Snap',
    'Hits have a 12% chance to chill. Slowed foes shatter into 8 ice shards when killed.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.12)) add(e, { slow: 3 });
      },
      onKill(p, k) {
        if (k.flags & 4) {
          G.later(p, 0.03, () => {
            G.castSfx('shatter', k.x, k.y);
            const a = G.R.range(0, 1);
            for (let i = 0; i < 8; i++) {
              shot(p, {
                k: 'r_ice',
                x: k.x,
                y: k.y,
                a: a + (i / 8) * TAU,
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
    px => {
      px(5, 0, 2, 12, '#8ae0ff');
      px(0, 5, 12, 2, '#8ae0ff');
      px.line(2, 2, 9, 9, '#4a9ac8', 1);
      px.line(9, 2, 2, 9, '#4a9ac8', 1);
      px(5, 4, 2, 4, '#fff');
      px(4, 5, 4, 2, '#fff');
      px(4, 1, 1, 1, '#c8f4ff');
      px(7, 1, 1, 1, '#c8f4ff');
      px(4, 10, 1, 1, '#c8f4ff');
      px(7, 10, 1, 1, '#c8f4ff');
    },
  );
  def(
    'rare',
    'doctorsposy',
    "Doctor's Posy",
    'Hits have a 22% chance to poison. Poison spreads when its host dies.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.22)) add(e, { poison: 5 });
      },
      onKill(p, k) {
        if (k.flags & 128) {
          G.castFx('h_puff', k.x, k.y, { cols: ['#9be04a', '#5a8a3a', '#c8f08a'] });
          for (const e of G.enemiesIn(k.x, k.y, 60)) add(e, { poison: 5 });
        }
      },
    },
    px => {
      px.line(6, 6, 6, 11, '#3a7a38', 2);
      px.disc(3, 4, 2.4, '#8a4ab0');
      px.disc(8, 4, 2.4, '#c87ae0');
      px.disc(6, 2, 2, '#e8b4f4');
      px(3, 4, 1, 1, '#ffd860');
      px(8, 4, 1, 1, '#ffd860');
      px(5, 2, 1, 1, '#ffd860');
      px(3, 8, 3, 1, '#6ac85e');
      px(7, 9, 3, 1, '#6ac85e');
    },
  );
  def(
    'rare',
    'crackedlens',
    'Cracked Lens',
    '+10% crit chance. Crits Mark foes for 3s (+25% damage from everyone).',
    {
      stats: { crit: 0.1 },
      onHit(p, d, e, o) {
        if (o.crit && proc(o)) add(e, { mark: 3 });
      },
    },
    px => {
      px.line(7, 7, 11, 11, '#8a5c36', 2);
      px.disc(5, 5, 4.6, '#c8942c');
      px.disc(5, 5, 3.4, '#a8d8e8');
      px.line(3, 3, 5, 5, '#fff');
      px.line(5, 5, 4, 8, '#3a5a78');
      px.line(5, 5, 8, 4, '#3a5a78');
    },
  );
  def(
    'rare',
    'papercrane',
    'Paper Crane',
    'Dash recovers 30% sooner. Dashing folds nearby bullets out of existence.',
    {
      mul: { dashCd: 0.7 },
      onDash(p) {
        if (G.bullets.some(b => b.team === 'e' && G.dist(b.x, b.y, p.x, p.y) < 30)) {
          G.clearBullets(p.x, p.y, 30);
          p.ult = Math.min(100, p.ult + 2);
          G.castSfx('page', p.x, p.y);
        }
      },
    },
    px => {
      px.line(1, 2, 6, 7, '#f8f6ff', 2);
      px.line(11, 1, 6, 6, '#c8cce8', 2);
      px(4, 6, 5, 3, '#f8f6ff');
      px(6, 8, 3, 2, '#a8aed0');
      px.line(3, 8, 1, 11, '#c8cce8');
      px(9, 7, 2, 1, '#f8f6ff');
      px(11, 7, 1, 1, '#ee4c6a');
    },
  );
  def(
    'rare',
    'ticketstub',
    'Ticket Stub',
    'Abilities have a 30% chance not to go on cooldown.',
    {
      onAbility(p, k) {
        if (k !== 'ult' && chance(p, 0.3)) {
          G.later(p, 0.01, () => {
            p.cd[k] = Math.min(p.cd[k], 0.25);
          });
          G.float(p.x, p.y - 20, 'ADMIT ONE MORE', '#ffd860');
          G.sfx('buy', p.x, p.y);
        }
      },
    },
    px => {
      px(0, 3, 12, 6, '#e0a83c');
      px(0, 3, 12, 1, '#ffe08a');
      px(0, 8, 12, 1, '#a8702a');
      px(3, 3, 1, 6, '#a8702a');
      px(5, 5, 5, 1, '#6e4020');
      px(5, 7, 3, 1, '#6e4020');
      px(0, 5, 1, 2, '#0b0910');
      px(11, 5, 1, 2, '#0b0910');
    },
  );
  def(
    'rare',
    'compassneedle',
    'Homesick Compass',
    'Your shots curve toward the nearest foe. +10% damage.',
    { stats: { home: 3.2 }, mul: { dmg: 1.1 } },
    px => {
      px.disc(6, 6, 5.6, '#c8942c');
      px.disc(6, 6, 4.2, '#f4ecd4');
      px.line(6, 6, 9, 3, '#d0404a', 2);
      px.line(6, 6, 3, 9, '#5e6880', 2);
      px(5, 5, 2, 2, '#2a2438');
      px(4, 1, 3, 1, '#ffe08a');
    },
  );
  def(
    'rare',
    'fullstop',
    'Full Stop',
    'Hits finish off foes below 20% health. Bosses that low take +35% damage instead.',
    {
      onHit(p, d, e, o) {
        if (e.hp / e.maxHp > 0.2) return d;
        if (G.enemies[e.type].boss) return d * 1.35;
        if (!proc(o)) return d;
        G.castFx('h_puff', e.x, e.y, { cols: ['#fff', '#2a2438'] });
        return Math.max(d, e.hp * 1.5 + 5);
      },
    },
    px => {
      px(1, 1, 10, 9, '#f4ecd4');
      px(1, 9, 10, 2, '#c4b48c');
      px(2, 3, 7, 1, '#8a8098');
      px(2, 5, 5, 1, '#8a8098');
      px.disc(8, 7, 2.2, '#1a1428');
      px(7, 6, 1, 1, '#6a5a88');
    },
  );
  def(
    'rare',
    'wardrum',
    'War Drum',
    'Each kill grants +6% attack speed for 5s, stacking to +36%.',
    {
      onKill(p) {
        const s = st(p);
        s.wd = Math.min(6, (G.time < (s.wdt || 0) ? s.wd || 0 : 0) + 1);
        s.wdt = G.time + 5;
      },
      rateMod: (p, v) => (G.time < (st(p).wdt || 0) ? v * (1 + 0.06 * st(p).wd) : v),
    },
    px => {
      px(2, 3, 8, 7, '#a83a3a');
      px(2, 3, 2, 7, '#e06a5a');
      px.ell(6, 3, 4, 2, '#f0e4cc');
      px.ell(6, 10, 4, 1, '#6e2430');
      px.line(2, 5, 5, 9, '#f0c255');
      px.line(5, 9, 9, 5, '#f0c255');
      px.line(0, 0, 4, 3, '#8a5c36', 1);
      px.line(11, 0, 8, 3, '#8a5c36', 1);
    },
  );
  def(
    'rare',
    'partypopper',
    'Party Popper',
    'Every 5th kill launches four homing fireworks.',
    {
      onKill(p, k) {
        if (!count(p, 'pop', 5)) return;
        G.later(p, 0.05, () => {
          G.castSfx('explode', k.x, k.y);
          for (let i = 0; i < 4; i++) {
            shot(
              p,
              {
                k: 'r_rocket',
                x: k.x,
                y: k.y,
                a: (i / 4) * TAU + 0.4,
                s: 120,
                acc: 200,
                max: 280,
                life: 1.4,
                dmg: 14,
                home: 6,
              },
              { end: b => G.nova(p, b.x, b.y, 22, 10, { color: '#ee7ac4' }) },
            );
          }
        });
      },
    },
    px => {
      px.line(1, 11, 5, 7, '#c8483a', 3);
      px.line(4, 8, 6, 6, '#ffd860', 3);
      for (const [x, y, c] of [
        [8, 5, '#62dfe4'],
        [7, 2, '#ee4ca4'],
        [10, 3, '#8dff7a'],
        [11, 6, '#ffd860'],
        [9, 0, '#fff'],
        [4, 1, '#ffd860'],
        [10, 9, '#ee4ca4'],
      ]) {
        px(x, y, 1, 2, c);
      }
    },
  );
  def(
    'rare',
    'grumpyowl',
    'Grumpy Owl',
    'An owl follows you, disapproving of everyone. Shoots things.',
    { update: pet('r_owl') },
    px => {
      px.ell(6, 7, 5, 5, '#6a5a78');
      px(1, 1, 2, 3, '#6a5a78');
      px(9, 1, 2, 3, '#6a5a78');
      px(1, 3, 5, 4, '#f2e6c8');
      px(6, 3, 5, 4, '#f2e6c8');
      px(3, 4, 2, 2, '#2a1c30');
      px(7, 4, 2, 2, '#2a1c30');
      px(1, 3, 10, 1, '#3e3048');
      px(5, 6, 2, 2, '#f0b03a');
      px(4, 9, 4, 2, '#c8b8a8');
    },
  );
  def(
    'rare',
    'sundial',
    'Sundial',
    'Using your ultimate grants 3 shield and +40% damage for 10s.',
    {
      onAbility(p, k) {
        if (k !== 'ult') return;
        G.shieldPlayer(p, 3);
        G.buffPlayer(p, 'r_noon', 10);
        G.castSfx('buff', p.x, p.y);
      },
    },
    px => {
      px.ell(6, 8, 5, 3, '#8d93a6');
      px.ell(6, 7, 5, 3, '#c8ccd8');
      px(5, 2, 2, 6, '#c8942c');
      px.line(6, 2, 9, 7, '#ffd860');
      px(2, 7, 1, 1, '#5e6272');
      px(10, 7, 1, 1, '#5e6272');
      px(6, 9, 1, 1, '#5e6272');
      px(1, 0, 3, 3, '#ffe95a');
    },
  );
  def(
    'rare',
    'sharedumbrella',
    'Shared Umbrella',
    'Losing health sweeps away nearby bullets and gives nearby allies Guard for 4s. Alone, the Guard is yours.',
    {
      onWound(p, d) {
        G.clearBullets(p.x, p.y, 84);
        G.castFx('blast', p.x, p.y, { r: 84, color: '#8fb4d8' });
        const L = G.alive().filter(q => q !== p);
        if (!L.length) {
          G.buffPlayer(p, 'guard', 4);
        } else {
          for (const q of L) {
            if (G.dist(q.x, q.y, p.x, p.y) < 110) G.buffPlayer(q, 'guard', 4);
          }
        }
      },
    },
    px => {
      px(4, 1, 4, 1, '#f07a6a');
      px(2, 2, 8, 1, '#d0404a');
      px(1, 3, 10, 1, '#d0404a');
      px(0, 4, 12, 2, '#d0404a');
      px(4, 2, 1, 4, '#f4ecd4');
      px(3, 3, 1, 3, '#f4ecd4');
      px(8, 2, 1, 4, '#f4ecd4');
      px(9, 3, 1, 3, '#e0d0b0');
      px(0, 5, 12, 1, '#9a2c3c');
      px(6, 0, 1, 1, '#ffd860');
      px(6, 6, 1, 4, '#a87444');
      px(6, 10, 1, 1, '#8a5c36');
      px(7, 11, 2, 1, '#8a5c36');
      px(9, 9, 1, 2, '#8a5c36');
    },
  );
  // class relics
  def(
    'rare',
    'hinges',
    'Brass Hinges',
    'Bulwark lasts 0.9s longer. Reflected bullets deal +120% damage.',
    { classes: ['warden'] },
    px => {
      px(1, 1, 5, 10, '#c8942c');
      px(1, 1, 4, 9, '#ffd860');
      px(7, 1, 4, 10, '#a8702a');
      px(7, 1, 3, 9, '#e0a83c');
      for (let i = 0; i < 3; i++) px(5, 1 + i * 4, 2, 3, i & 1 ? '#8d93a6' : '#dfe6f0');
      for (const [x, y] of [
        [2, 3],
        [2, 8],
        [9, 3],
        [9, 8],
      ])
        px(x, y, 1, 1, '#4a2f1a');
    },
  );
  def(
    'rare',
    'blueflame',
    'Blue Flame',
    'Kindling erupts at 4 stacks instead of 6, in a wider blast.',
    { classes: ['cinderwitch'] },
    px => {
      px.disc(6, 8, 3.8, '#2a5ad0');
      px(5, 1, 2, 7, '#2a5ad0');
      px(7, 3, 2, 5, '#4a9aff');
      px(3, 5, 2, 4, '#4a9aff');
      px.disc(6, 9, 2.4, '#8ae0ff');
      px(5, 8, 2, 3, '#fff');
    },
  );
  def('rare', 'secondegg', 'Second Egg', 'Biscuit has a sibling. Crumpet dives too.', { classes: ['falconer'] }, px => {
    px.ell(6, 9, 6, 2, '#8a5c36');
    px.ell(6, 6, 3, 5, '#d8c8a0');
    px.ell(5, 5, 3, 4, '#f8f0d8');
    px(4, 5, 1, 1, '#a87444');
    px(6, 3, 1, 1, '#a87444');
    px(6, 7, 2, 1, '#a87444');
    px(0, 8, 12, 1, '#b88a50');
    px(2, 10, 8, 1, '#5a3a24');
  });
  def(
    'rare',
    'thirdshadow',
    'Third Shadow',
    'Your first ability can be used twice in a row.',
    {
      classes: ['shade'],
      onAbility(p, k) {
        const v = (p.meta.load || {}).a1;
        if (
          k !== 'a1' ||
          (v === 'shadow' && p.cd.a1 > 0 && G.minions.some(m => m.type === 'h_shadow' && m.pid === p.id))
        ) {
          return;
        }
        const s = st(p);
        s.g2 = !s.g2;
        if (s.g2) {
          G.later(p, 0.015, () => {
            p.cd.a1 = Math.min(p.cd.a1, 0.35);
          });
        }
      },
    },
    px => {
      for (const [x, y, c, d] of [
        [5, 0, '#463d78', '#5a4e94'],
        [0, 3, '#5a4e94', '#7166b8'],
      ]) {
        px(x, y, 1, 3, c);
        px(x + 5, y, 1, 3, c);
        px(x, y + 1, 6, 8, c);
        px(x, y + 1, 1, 7, d);
        px(x + 1, y + 3, 4, 2, '#151026');
        px(x + 1, y + 3, 1, 1, '#ffe45a');
        px(x + 4, y + 3, 1, 1, '#ffe45a');
        px(x, y + 6, 6, 1, '#ee4ca4');
      }
    },
  );
  def(
    'rare',
    'unioncard',
    'Union Card',
    'Field one more sentry than you should. Every fifth sentry shot stuns.',
    { classes: ['tinker'] },
    px => {
      px(0, 2, 12, 8, '#f4ecd4');
      px(0, 2, 12, 2, '#d0523e');
      px(1, 5, 4, 4, '#5a88a8');
      px(2, 6, 2, 2, '#df9f6e');
      px(6, 5, 5, 1, '#8a8098');
      px(6, 7, 4, 1, '#8a8098');
      px(9, 8, 2, 1, '#c8942c');
      px(0, 9, 12, 1, '#c4b48c');
    },
  );
  def(
    'rare',
    'metronome',
    'Metronome',
    'Notes leap two foes further, and every third note is a heavy chord.',
    { classes: ['chorister'] },
    px => {
      for (let i = 0; i < 9; i++) {
        const w = 4 + Math.round(i * 0.6);
        px(6 - (w >> 1), 1 + i, w, 1, '#a87444');
        px(6 - (w >> 1), 1 + i, 1, 1, '#d09a60');
      }
      px(1, 10, 10, 2, '#6e4528');
      px(5, 3, 2, 5, '#f0e4ba');
      px.line(6, 8, 10, 0, '#dfe6f0');
      px(8, 2, 3, 2, '#ffd860');
      px(3, 9, 6, 1, '#543622');
    },
  );
  def(
    'rare',
    'fifthace',
    'Fifth Ace',
    'Once every 15s, a hand that would bust is exactly 21 instead.',
    { classes: ['gambler'] },
    px => {
      px(1, 0, 9, 12, '#c2baac');
      px(1, 0, 8, 11, '#f6f2e6');
      px(2, 1, 1, 2, '#46c98a');
      px(8, 8, 1, 2, '#46c98a');
      px(4, 3, 3, 2, '#46c98a');
      px(3, 4, 5, 3, '#46c98a');
      px(5, 7, 1, 2, '#46c98a');
      px(9, 3, 2, 8, '#d8405a');
    },
  );
  def(
    'rare',
    'luckylure',
    'Lucky Lure',
    'After a throw, Hook is ready again in 60% of the time.',
    { classes: ['angler'] },
    px => {
      px(4, 0, 3, 2, '#a4adba');
      px.ell(5, 5, 4, 4, '#b83a40');
      px.ell(5, 4.6, 3.4, 3.2, '#ff6a5a');
      px(2, 6, 7, 3, '#fff4e4');
      px(3, 3, 2, 1, '#ffd0c8');
      px(5, 9, 1, 2, '#a4adba');
      px(6, 11, 2, 1, '#dfe6f0');
      px(8, 9, 1, 2, '#dfe6f0');
      px(9, 1, 2, 3, '#57b0a8');
    },
  );
  def(
    'rare',
    'graveboots',
    "Dead Man's Boots",
    'Up to one more of the dead, and +5 speed while any of them walk.',
    {
      classes: ['gravedigger'],
      update(p) {
        if (G.minions.some(m => m.pid === p.id && m.type === 'h_zomb')) {
          p.slowMul = Math.max(p.slowMul || 0, 1.07);
        }
      },
    },
    px => {
      px(1, 1, 4, 7, '#4a5a48');
      px(1, 1, 2, 7, '#7fae8a');
      px(1, 8, 6, 2, '#4a5a48');
      px(6, 2, 4, 6, '#3a4a3a');
      px(6, 2, 1, 6, '#6a9a78');
      px(6, 8, 6, 2, '#3a4a3a');
      px(3, 0, 1, 2, '#d6d6c8');
      px(8, 0, 1, 3, '#d6d6c8');
      px(1, 10, 11, 1, '#2a211b');
    },
  );
  // ───────── epic ─────────
  def(
    'epic',
    'cometjar',
    'Comet in a Jar',
    'Abilities call three comets down on random foes nearby.',
    {
      onAbility(p) {
        const L = G.enemiesIn(p.x, p.y, 210);
        const n = Math.min(L.length ? 3 : 0, 3);
        for (let i = 0; i < n; i++) {
          const e = G.R.pick(L);
          const d = 0.4 + i * 0.18;
          const x = e.x + G.R.range(-8, 8);
          const y = e.y + G.R.range(-8, 8);
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x,
            y,
            r: 26,
            delay: d,
            dmg: 0,
            style: 'none',
            vis: 'meteor',
          });
          G.later(p, d, () => G.nova(p, x, y, 28, 32, { color: '#a8c0ff', sfx: 'explode', kb: 60 }));
        }
      },
    },
    px => {
      px(2, 2, 8, 9, '#4a5a9a');
      px(3, 2, 6, 9, '#1a1c40');
      px(3, 0, 6, 2, '#c8942c');
      px(2, 3, 1, 7, '#c8d8ff');
      px.line(8, 3, 5, 7, '#7a9aff', 2);
      px.disc(5, 8, 1.6, '#fff');
      px(4, 4, 1, 1, '#ffe95a');
      px(7, 9, 1, 1, '#ffe95a');
    },
  );
  def(
    'epic',
    'understudy',
    'Phantom Understudy',
    'A pale copy of you repeats every basic attack at 40% strength.',
    {
      update: pet('r_ghost'),
      onFire(p, i) {
        const m = G.minions.find(m => m.type === 'r_ghost' && m.pid === p.id);
        if (m) G.later(p, 0.12, () => G.heroVolley(p, { mul: 0.4, x: m.x, y: m.y - 5, perf: i.perf }));
      },
    },
    px => {
      px.ell(6, 5, 4, 5, '#b8c0f0');
      px.ell(5, 4, 3, 4, '#e8ecff');
      px(2, 5, 8, 5, '#b8c0f0');
      px(2, 5, 3, 5, '#e8ecff');
      for (const x of [2, 5, 8]) px(x, 10, 2, 1, '#8a94d8');
      px(3, 4, 2, 2, '#2a2850');
      px(7, 4, 2, 2, '#2a2850');
      px(5, 7, 2, 1, '#2a2850');
    },
  );
  def(
    'epic',
    'spiralnotebook',
    'Spiral Notebook',
    'Every 3 seconds of basic attacks, doodle a spiral of 14 sparks.',
    {
      onFire(p) {
        if (!count(p, 'spn', Math.max(4, Math.round(3 / G.pace(p))))) return;
        const a = p.aim;
        for (let i = 0; i < 14; i++) {
          G.later(p, i * 0.025, () =>
            shot(p, {
              k: 'r_spark',
              x: p.x,
              y: p.y - 4,
              a: a + ((i * TAU) / 14) * 2.15,
              s: 150,
              w: 1.4,
              dmg: 13,
              life: 1.3,
              pierce: 1,
            }),
          );
        }
        G.castSfx('page', p.x, p.y);
      },
    },
    px => {
      px(2, 1, 9, 10, '#7a4ad0');
      px(3, 1, 8, 9, '#a87aff');
      px(2, 1, 1, 10, '#4a2a90');
      for (let i = 0; i < 5; i++) px(0, 1 + i * 2, 3, 1, '#dfe6f0');
      px.disc(7, 5, 2.8, '#f0e8ff');
      px.disc(7, 5, 1.6, '#a87aff');
      px(7, 5, 2, 1, '#f0e8ff');
    },
  );
  def(
    'epic',
    'emberegg',
    'Ember Egg',
    'Once per floor, a fatal blow hatches instead: revive at half health in a burst of flame.',
    {
      onFatal(p, v) {
        const s = st(p);
        if (v === false || s.egg0 === G.run.floorN + ':' + G.run.loop) return v;
        s.egg0 = G.run.floorN + ':' + G.run.loop;
        p.hp = Math.ceil(p.maxHp / 2);
        p.iframes = 2.5;
        G.clearBullets(p.x, p.y, 150);
        G.castFx('phoenix', p.x, p.y);
        G.castSfx('revive', p.x, p.y);
        G.nova(p, p.x, p.y, 110, 60, { fx: 'h_erupt', kb: 260, status: { burn: 5 } });
        return false;
      },
    },
    px => {
      px.ell(6, 7, 4, 5, '#c84a2a');
      px.ell(5, 6, 3.4, 4.4, '#ff8a3c');
      px.ell(5, 5, 2, 2.5, '#ffd08a');
      px.line(3, 7, 5, 8, '#ffe95a');
      px.line(5, 8, 7, 6, '#ffe95a');
      px.line(7, 6, 9, 8, '#ffe95a');
      px(6, 0, 1, 2, '#ffe95a');
      px(3, 1, 1, 1, '#ff9a3c');
    },
  );
  def(
    'epic',
    'blackcandle',
    'Black Candle',
    '+22% damage for every affliction on a foe (burn, chill, stun, mark, poison). 10% chance to inflict a random one.',
    {
      onHit(p, d, e, o) {
        if (proc(o) && chance(p, 0.1)) {
          add(e, G.R.pick([{ burn: 3 }, { slow: 2 }, { mark: 3 }, { poison: 4 }]));
        }
        let n = 0;
        for (const b of [2, 4, 8, 64, 128]) {
          if (e.flags & b) n++;
        }
        return d * (1 + 0.22 * n);
      },
    },
    px => {
      px(3, 5, 6, 6, '#2a2438');
      px(3, 5, 2, 6, '#5a4e78');
      px(2, 7, 1, 3, '#2a2438');
      px(1, 11, 10, 1, '#c8942c');
      px(5, 3, 1, 2, '#8a8098');
      px(4, 0, 3, 4, '#a04aff');
      px(5, 1, 1, 3, '#f0d0ff');
    },
  );
  def(
    'epic',
    'hungrymask',
    'Hungry Mask',
    'Letting bullets graze you feeds it. Every 12 grazes it spits 10 homing teeth.',
    {
      update(p) {
        const s = st(p);
        s.gz = s.gz || new WeakSet();
        if (p.iframes > 0) return;
        for (const b of G.bullets) {
          if (b.team === 'e' && b.life > 0 && !(b.delay > 0) && !s.gz.has(b)) {
            const dx = b.x - p.x;
            const dy = b.y - p.y + 3;
            if (dx * dx + dy * dy < 400) {
              s.gz.add(b);
              G.part({ x: b.x, y: b.y, vx: -dx * 3, vy: -dy * 3, life: 0.3, col: '#e8b4f4', size: 2 });
              p.ult = Math.min(100, p.ult + 0.4);
              if (count(p, 'gr', 12)) {
                G.castSfx('shatter', p.x, p.y);
                ring(p, 10, { k: 'r_needle', s: 140, acc: 160, max: 300, dmg: 20, home: 7, life: 1.5 });
              }
            }
          }
        }
      },
    },
    px => {
      px.ell(6, 5, 5, 5, '#c8b898');
      px.ell(5, 4, 4, 4, '#f4ecd4');
      px(2, 3, 3, 2, '#1a1428');
      px(7, 3, 3, 2, '#1a1428');
      px(3, 4, 1, 1, '#ee4c6a');
      px(8, 4, 1, 1, '#ee4c6a');
      px(3, 7, 6, 3, '#5a1a2a');
      for (const x of [3, 5, 7]) {
        px(x, 7, 1, 1, '#fff');
        px(x + 1, 9, 1, 1, '#fff');
      }
    },
  );
  def(
    'epic',
    'ninthnail',
    'Ninth Nail',
    'Every ninth hit deals +200% damage and stuns.',
    {
      onHit(p, d, e, o) {
        if (!proc(o) || !count(p, 'nn', 9)) return d;
        add(e, { stun: 0.7 });
        G.castFx('blast', e.x, e.y, { r: 16, color: '#dfe6f0' });
        G.castSfx('crit', e.x, e.y);
        return d * 3;
      },
    },
    px => {
      px.line(2, 10, 8, 4, '#5e6880', 2);
      px.line(2, 9, 8, 3, '#c8d2e0');
      px.line(6, 1, 10, 5, '#a8b4c8', 2);
      px(1, 10, 1, 2, '#fff');
      px(9, 8, 2, 1, '#ffd860');
      px(10, 9, 1, 2, '#ffd860');
      px(9, 9, 1, 1, '#ffd860');
    },
  );
  def(
    'epic',
    'giantsthimble',
    "Giant's Signet",
    '+25% damage. Attacks are 55% larger and shove 60% further.',
    { stats: { size: 0.55, knock: 0.6 }, mul: { dmg: 1.25 } },
    px => {
      px.ell(6, 8, 5, 4, '#c8942c');
      px.ell(6, 8, 3, 2, '#1a1428');
      px.ell(6, 3, 4, 3, '#ffd860');
      px.ell(6, 3, 2.6, 2, '#d0404a');
      px(4, 2, 2, 1, '#ff9aa4');
      px(1, 7, 1, 3, '#ffe9a0');
    },
  );
  def(
    'epic',
    'perpetualmotion',
    'Perpetual Motion',
    'Abilities recharge 25% faster, and every hit shaves a little more off.',
    {
      mul: { cdr: 0.75 },
      onHit(p, d, e, o) {
        if (!proc(o)) return;
        const k = G.pace(p) < 0.2 ? 0.03 : 0.08;
        p.cd.a1 -= k;
        p.cd.a2 -= k;
      },
    },
    px => {
      px.disc(6, 6, 5.4, '#8a5c36');
      px.disc(6, 6, 4, '#1a1428');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px.line(6, 6, 6 + cos(a) * 4, 6 + sin(a) * 4, '#c8942c');
        px(5 + cos(a + 0.3) * 4, 5 + sin(a + 0.3) * 4, 2, 2, '#dfe6f0');
      }
      px(5, 5, 2, 2, '#ffd860');
    },
  );
  def(
    'epic',
    'stormcrown',
    'Storm Crown',
    'Every 1.1s, lightning strikes a foe near you and leaps to another.',
    {
      update(p) {
        if (G.frame % 6 || G.time < (st(p).sc || 0)) return;
        const L = G.enemiesIn(p.x, p.y, 135);
        if (!L.length) return;
        st(p).sc = G.time + 1.1;
        const e = G.R.pick(L);
        chain(p, e.x + 14, e.y - 130, e, 2, 20);
      },
    },
    px => {
      px(1, 5, 10, 5, '#6a7ad8');
      px(1, 5, 10, 2, '#a0b0ff');
      px(1, 9, 10, 1, '#3a4690');
      px(1, 2, 2, 4, '#a0b0ff');
      px(5, 1, 2, 5, '#a0b0ff');
      px(9, 2, 2, 4, '#6a7ad8');
      px(5, 0, 2, 1, '#ffe95a');
      px(1, 1, 2, 1, '#ffe95a');
      px(9, 1, 2, 1, '#ffe95a');
      px(5, 7, 2, 2, '#ffe95a');
    },
  );
  // ───────── cursed ─────────
  def(
    'cursed',
    'glassheart',
    'Glass Heart',
    '+80% damage. Half your max health.',
    { mul: { dmg: 1.8, maxHp: 0.5 } },
    px => {
      px.disc(3, 4, 2.8, '#c86a9a');
      px.disc(8, 4, 2.8, '#c86a9a');
      for (let i = 0; i < 6; i++) px(1 + i, 5 + i, 10 - i * 2, 1, '#c86a9a');
      px(2, 2, 2, 3, '#ffe0f0');
      px(6, 3, 3, 3, '#f0a8c8');
      px.line(6, 2, 5, 5, '#fff');
      px.line(5, 5, 7, 7, '#fff');
      px.line(7, 7, 5, 10, '#fff');
    },
  );
  def(
    'cursed',
    'loansharktooth',
    "Loan Shark's Tooth",
    '+45% damage and kills pay 1 gold. Every hit you take costs a quarter of your gold.',
    {
      mul: { dmg: 1.45 },
      onKill(p) {
        G.toHost('r_gold', 1, p.id);
      },
      onHurt(p, d) {
        const n = Math.floor(p.gold / 4);
        if (n > 0) {
          G.toHost('r_gold', -n, p.id);
          G.float(p.x, p.y - 22, '-' + n + ' GOLD', '#ffd84a');
        }
        return d;
      },
    },
    px => {
      px(3, 0, 6, 4, '#b8a888');
      for (let i = 0; i < 7; i++) px(3 + (i >> 1), 4 + i, 6 - i + (i > 5 ? 1 : 0), 1, '#f8f4e8');
      px(7, 3, 2, 4, '#c8bca0');
      px(2, 1, 8, 2, '#8a7a60');
      px(5, 1, 2, 2, '#ffd860');
      px(4, 9, 1, 2, '#d0404a');
    },
  );
  def(
    'cursed',
    'crackedhourglass',
    'Cracked Hourglass',
    '+45% attack speed, abilities recharge 20% faster. Your dash takes twice as long to recover.',
    { mul: { rate: 1.45, cdr: 0.8, dashCd: 2 } },
    px => {
      px(1, 0, 10, 2, '#8a5c36');
      px(1, 10, 10, 2, '#8a5c36');
      for (let i = 0; i < 4; i++) {
        px(2 + i, 2 + i, 8 - i * 2, 1, '#a8d8e8');
        px(2 + i, 9 - i, 8 - i * 2, 1, '#a8d8e8');
      }
      px(4, 3, 4, 1, '#ffd860');
      px(3, 8, 6, 2, '#ffd860');
      px(5, 5, 2, 2, '#ffd860');
      px.line(8, 2, 9, 5, '#2a2438');
      px(1, 0, 10, 1, '#c08048');
    },
  );
  def(
    'cursed',
    'bloodink',
    'Blood Ink',
    'Abilities recharge twice as fast and grant Might. Every 4th use costs 1 health (never your last).',
    {
      mul: { cdr: 0.5 },
      onAbility(p, k) {
        if (k === 'ult') return;
        G.buffPlayer(p, 'might', 3);
        if (count(p, 'ink', 4) && p.hp > 1) {
          p.hp -= 1;
          G.fx('hurt', p.x, p.y);
          G.float(p.x, p.y - 14, '-1', '#ff4a5a');
        }
      },
    },
    px => {
      px(2, 5, 8, 6, '#6e1a2a');
      px(2, 5, 3, 6, '#c8344a');
      px(3, 4, 6, 1, '#dfe6f0');
      px(3, 7, 6, 2, '#f4ecd4');
      px(5, 7, 2, 2, '#c8344a');
      px.line(7, 4, 11, 0, '#f4ecd4', 2);
      px(6, 4, 1, 1, '#1a1428');
    },
  );
  def(
    'cursed',
    'leadenhalo',
    'Leaden Halo',
    '+2 projectiles and +20% attack size. −10% damage, extra shots are lighter, and −22% move speed.',
    { stats: { extraShots: 2, size: 0.2 }, mul: { speed: 0.78, dmg: 0.9 } },
    px => {
      px.ell(6, 5, 6, 4, '#5e6880');
      px.ell(6, 4, 5.6, 3.4, '#a8b4c8');
      px.ell(6, 5, 3.4, 2, '#1a1428');
      px(2, 2, 4, 1, '#fff');
      px(3, 9, 1, 3, '#7a86a0');
      px(8, 9, 1, 3, '#7a86a0');
      px(5, 9, 2, 2, '#5e6880');
    },
  );
  def(
    'cursed',
    'cuckooegg',
    'Cuckoo Egg',
    'Hatches at once into two random rare relics. −3 max health; it was hungry.',
    {
      stats: { maxHp: -3 },
      onGet(p) {
        for (let i = 0; i < 2; i++) {
          const id = G.rollRelic(G.R, { rarity: 'rare', luck: 0, exclude: p.relics, cls: p.cls });
          if (id) G.giveRelic(p, id);
        }
      },
    },
    px => {
      px.ell(6, 7, 4.4, 5, '#3a5a78');
      px.ell(5, 6, 3.6, 4.4, '#6a9ac0');
      px(3, 4, 2, 2, '#c8e8ff');
      px(6, 4, 3, 2, '#1a1428');
      px(7, 4, 1, 1, '#ffe95a');
      px.line(4, 8, 6, 7, '#1a1428');
      px.line(6, 7, 8, 9, '#1a1428');
      for (const [x, y] of [
        [3, 7],
        [8, 7],
        [5, 10],
      ])
        px(x, y, 1, 1, '#2a3a58');
    },
  );
  def(
    'cursed',
    'hollowcrown',
    'Hollow Crown',
    '+25% damage, and ultimate charges twice as fast. You cannot hold shields and lose 2 max health.',
    {
      stats: { ultGain: 0.6, maxHp: -2 },
      mul: { dmg: 1.25 },
      update(p) {
        if (p.shield > 0) p.shield = 0;
      },
    },
    px => {
      px(1, 5, 10, 5, '#4a3a5a');
      px(1, 5, 10, 1, '#8a70a8');
      px(1, 1, 2, 5, '#6a5480');
      px(5, 0, 2, 6, '#8a70a8');
      px(9, 1, 2, 5, '#4a3a5a');
      px(3, 7, 2, 2, '#0b0910');
      px(7, 7, 2, 2, '#0b0910');
      px(1, 0, 2, 1, '#ee4c6a');
      px(5, 0, 2, 1, '#ee4c6a');
      px(9, 0, 2, 1, '#ee4c6a');
      px(1, 9, 10, 1, '#2a2038');
    },
  );
  // ═════════ buffs & events ═════════
  Object.assign(G.buffs, {
    r_noon: { name: 'High Noon', mul: { dmg: 1.4 }, color: '#ffe95a' },
    r_dinner: { name: 'Dinner Time', mul: { rate: 1.4 }, color: '#ffd860' },
  });
  const has = (id, f) => {
    for (const p of G.locals()) {
      if (!p.dead && p.relics.includes(id)) f(p);
    }
  };
  G.rx.mapOut = p => mapOut(p, 1);
  function mapOut(p, all) {
    const f = G.floor;
    if (!f || !f.seen || !G.revealRoom) return;
    const R = G.rng(G.run.seed + ':map' + G.run.floorN + ':' + G.run.loop);
    R.shuffle(f.rooms.filter(r => !/secret/.test(r.type) && r.id !== f.start)).forEach((r, i, a) => {
      if (all || i < a.length / 2) G.revealRoom(r);
    });
  }
  G.on('sealIn', p => {
    if (p.relics.includes('dinnerbell')) {
      G.buffPlayer(p, 'r_dinner', 7);
      G.sfx('bell', p.x, p.y);
    }
  });
  G.on('roomClear', () =>
    has('grubbybandage', p => {
      if (!p.downed && p.hp <= p.maxHp / 2) G.healPlayer(p, 1);
    }),
  );
  G.on('floor', () => {
    has('motheatenmap', mapOut);
    has('flattonic', p => {
      p.ult = Math.max(p.ult, 30);
    });
  });
  // ═════════ rolling ═════════
  const W = { common: 58, rare: 30, epic: 8, cursed: 4 };
  const LADDER = {
    epic: ['epic', 'rare', 'common', 'cursed'],
    rare: ['rare', 'common', 'epic', 'cursed'],
    common: ['common', 'rare', 'epic', 'cursed'],
    cursed: ['cursed', 'epic', 'rare', 'common'],
  };
  /** pick a relic id. R: G.rng object. opts {rarity, luck, exclude:[ids], cls: class id or array}. Class relics need a matching cls. Falls back through rarities when a pool runs dry; null only if everything is excluded. */
  G.rollRelic = (R, { rarity, luck = 0, exclude = [], cls } = {}) => {
    R = R || G.R;
    const k = Math.min(10, Math.max(0, luck));
    const ex = new Set(exclude);
    const cs = cls ? [].concat(cls) : [];
    const w = { common: W.common - k * 3, rare: W.rare + k * 2, epic: W.epic + k, cursed: W.cursed };
    const ok = r => !ex.has(r.id) && (!r.classes || r.classes.some(c => cs.includes(c)));
    const all = Object.values(RL).sort((a, b) => a.order - b.order);
    if (!rarity || !LADDER[rarity]) rarity = R.weighted(Object.keys(w), x => w[x]);
    for (const q of LADDER[rarity]) {
      const pool = all.filter(r => r.rarity === q && ok(r));
      if (pool.length) return R.weighted(pool, r => (r.classes ? 1.6 : 1)).id;
    }
    return null;
  };
}

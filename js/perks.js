// perks.js — permanent progress: the tree (G.techTree), its perks and pacts (G.perks), and G.progress, which turns a save into a hero's run setup.
// Rules: tree power (pacts aside) stays under about +35%; anything that boosts damage is a percentage. A perk's node id is its perk id.
// Save fields: hearth{id:rank} (the twelve original upgrades, unchanged), tree{id:rank}, load{hero:{slot:variantId}}, pacts{id:bool}.
'use strict';
{
  const PK = G.perks;
  const TREE = (G.techTree = []);
  const BY = {};
  const sin = Math.sin;
  const cos = Math.cos;
  const TAU = Math.PI * 2;
  const D = p => p.data.pk || (p.data.pk = {});
  const cool = (p, k, s) => {
    const d = D(p);
    if (G.time < (d[k] || 0) && d[k] < G.time + 900) return false;
    d[k] = G.time + s;
    return true;
  };
  const tag = (p, t, c) => G.float(p.x, p.y - 20, t, c || '#ffd86a');
  const K = () => G.heroKit;
  const less = (p, s) => {
    p.cd.a1 -= s;
    p.cd.a2 -= s;
  };
  const noproc = o => o && (o.noHook || (o.bullet && o.bullet.noProc));
  Object.assign(G.buffs, { firebrand: { name: 'Firebrand', mul: { dmg: 1.2 }, color: '#ff9a3c' } });
  // ═════════ icons: a frame that says what kind of node it is, and a glyph ═════════
  const GL = {
    sword: (p, a, b) => {
      p.line(4, 10, 10, 3, a, 2);
      p.line(3, 8, 6, 11, b);
    },
    fist: (p, a, b) => {
      for (let i = 0; i < 4; i++) {
        p(3 + i * 2, 3 + (i === 0 || i === 3 ? 1 : 0), 1, 4, a);
        p(4 + i * 2, 4, 1, 3, b);
      }
      p(3, 6, 8, 4, a);
      p(3, 9, 8, 1, b);
      p(10, 6, 2, 3, b);
      p(5, 10, 4, 2, b);
    },
    heart: (p, a, b) => {
      p(3, 4, 3, 3, a);
      p(8, 4, 3, 3, a);
      p(3, 6, 8, 2, a);
      p(4, 8, 6, 1, b);
      p(5, 9, 4, 1, b);
      p(6, 10, 2, 1, b);
      p(4, 5, 1, 1, '#fff');
    },
    half: (p, a, b) => {
      p(3, 4, 3, 3, a);
      p(3, 6, 4, 2, a);
      p(4, 8, 3, 1, a);
      p(5, 9, 2, 1, a);
      p(8, 4, 3, 1, b);
      p(10, 5, 1, 3, b);
      p(7, 9, 2, 1, b);
    },
    boot: (p, a, b) => {
      p(4, 3, 4, 6, a);
      p(4, 8, 7, 2, a);
      p(4, 10, 7, 1, b);
    },
    wing: (p, a, b) => {
      p.line(2, 10, 9, 3, a, 2);
      p.line(4, 10, 10, 5, b, 2);
      p.line(6, 11, 11, 7, a, 2);
      p(9, 2, 3, 2, '#fff');
      p(11, 4, 1, 2, a);
    },
    coin: (p, a, b) => {
      p.disc(7, 7, 3.6, b);
      p.disc(6.5, 6.5, 2.8, a);
      p(6, 5, 1, 4, '#fff');
    },
    shield: (p, a, b) => {
      p(4, 3, 6, 5, a);
      p(5, 8, 4, 2, b);
      p(6, 10, 2, 1, b);
      p(4, 3, 1, 5, '#fff');
    },
    eye: (p, a, b) => {
      p.ell(7, 7, 4, 2.4, a);
      p(6, 6, 2, 3, b);
      p(6, 6, 1, 1, '#fff');
    },
    clock: (p, a, b) => {
      p.disc(7, 7, 4, a);
      p.disc(7, 7, 3, b);
      p(7, 5, 1, 3, '#fff');
      p(7, 7, 2, 1, '#fff');
    },
    flame: (p, a, b) => {
      p.disc(7, 9, 2.6, b);
      p(6, 3, 2, 6, a);
      p(4, 6, 2, 3, b);
      p(9, 5, 1, 4, b);
      p(6, 8, 2, 2, '#fff2b0');
    },
    star: (p, a, b) => {
      p(6, 2, 2, 10, a);
      p(2, 6, 10, 2, a);
      p(5, 5, 4, 4, b);
      p(6, 6, 2, 2, '#fff');
    },
    two: (p, a, b) => {
      p.disc(5, 5, 2.4, a);
      p.disc(9, 9, 2.4, b);
      p(4, 4, 1, 1, '#fff');
      p(8, 8, 1, 1, '#fff');
    },
    bread: (p, a, b) => {
      p.ell(7, 7, 4, 3, b);
      p.ell(6, 6, 4, 2.4, a);
      p(5, 5, 1, 2, '#fff2d0');
      p(8, 5, 1, 2, '#fff2d0');
    },
    hands: (p, a, b) => {
      p(5, 2, 1, 5, a);
      p(7, 2, 1, 5, a);
      p(9, 3, 1, 4, a);
      p(3, 6, 1, 3, a);
      p(4, 7, 6, 4, a);
      p(5, 10, 4, 2, b);
      p(9, 7, 1, 3, b);
    },
    skull: (p, a, b) => {
      p.disc(7, 6, 3.4, a);
      p(5, 9, 4, 2, a);
      p(5, 6, 1, 2, b);
      p(8, 6, 1, 2, b);
      p(7, 9, 1, 2, b);
    },
    dice: (p, a, b) => {
      p(4, 4, 7, 7, a);
      p(5, 5, 1, 1, b);
      p(9, 5, 1, 1, b);
      p(7, 7, 1, 1, b);
      p(5, 9, 1, 1, b);
      p(9, 9, 1, 1, b);
    },
    lantern: (p, a, b) => {
      p(5, 3, 4, 1, b);
      p(4, 4, 6, 6, b);
      p(5, 5, 4, 4, a);
      p(6, 6, 2, 2, '#fff');
      p(4, 10, 6, 1, b);
      p(9, 5, 1, 4, '#fff');
    },
    bolt: (p, a, b) => {
      p.line(8, 2, 5, 7, a, 2);
      p(5, 6, 5, 2, a);
      p.line(9, 7, 6, 11, b, 2);
    },
    ring: (p, a, b) => {
      for (let i = 0; i < 20; i++) {
        const q = (i / 20) * TAU;
        p(6.5 + cos(q) * 4.2, 6.5 + sin(q) * 4.2, 1, 1, i & 1 ? a : b);
      }
      p(6, 6, 2, 2, '#fff');
    },
    door: (p, a, b) => {
      p(4, 3, 6, 9, a);
      p(4, 5, 6, 1, b);
      p(4, 9, 6, 1, b);
      p(8, 7, 1, 1, '#ffd860');
    },
    bird: (p, a, b) => {
      p(3, 5, 5, 2, a);
      p(6, 6, 4, 3, b);
      p(9, 7, 2, 1, '#f2c044');
      p(5, 3, 2, 3, a);
    },
    arrow: (p, a, b) => {
      p.line(3, 11, 9, 5, b);
      p(8, 3, 3, 1, a);
      p(10, 3, 1, 3, a);
      p(9, 4, 1, 1, a);
      p(3, 9, 1, 2, a);
      p(4, 11, 1, 1, a);
    },
    spikes: (p, a, b) => {
      for (const [x, y] of [
        [4, 5],
        [9, 4],
        [7, 9],
      ]) {
        p(x, y - 1, 1, 3, a);
        p(x - 1, y + 1, 3, 1, b);
      }
    },
    mask: (p, a, b) => {
      p(3, 5, 8, 4, a);
      p(4, 6, 2, 1, b);
      p(8, 6, 2, 1, b);
      p(5, 9, 4, 1, a);
    },
    drop: (p, a, b) => {
      p(6, 3, 2, 3, a);
      p.disc(7, 8, 2.6, a);
      p(5, 8, 1, 2, '#fff');
      p(8, 9, 1, 1, b);
    },
    cloud: (p, a, b) => {
      p.disc(5, 8, 2.4, b);
      p.disc(9, 8, 2.4, b);
      p.disc(7, 6, 2.6, a);
    },
    gear: (p, a, b) => {
      p.disc(7, 7, 3, a);
      p(6, 2, 2, 10, a);
      p(2, 6, 10, 2, a);
      p(6, 6, 2, 2, b);
    },
    wrench: (p, a, b) => {
      p.line(4, 10, 8, 6, b, 2);
      p(8, 3, 1, 3, a);
      p(10, 4, 1, 3, a);
      p(8, 5, 3, 2, a);
    },
    note: (p, a, b) => {
      p(8, 3, 1, 7, a);
      p(9, 3, 2, 2, a);
      p(5, 9, 4, 2, b);
    },
    notes: (p, a, b) => {
      p(4, 3, 7, 2, a);
      p(4, 3, 1, 7, a);
      p(10, 3, 1, 6, a);
      p(3, 9, 2, 2, b);
      p(9, 8, 2, 2, b);
    },
    ear: (p, a, b) => {
      p.disc(7, 6, 3.2, a);
      p(6, 8, 3, 3, a);
      p(6, 5, 2, 3, b);
    },
    crown: (p, a, b) => {
      p(3, 8, 8, 3, a);
      p(3, 4, 1, 4, a);
      p(6, 3, 2, 5, a);
      p(10, 4, 1, 4, a);
      p(3, 10, 8, 1, b);
      p(6, 8, 2, 1, '#fff');
    },
  };
  const paintIcon = (id, kind, col, g, a, b, key) => {
    const n = 'k_' + id;
    G.paint(
      n,
      14,
      14,
      1,
      px => {
        const dark = { stat: '#2a2430', perk: '#241f36', pact: '#3a1420' }[kind] || '#241f36';
        if (key) {
          px.disc(7, 7, 7, '#ffd86a');
          px.disc(7, 7, 6, '#3a2a1a');
        } else if (kind === 'pact') {
          px(0, 0, 14, 14, col);
          px(1, 1, 12, 12, dark);
          px(0, 0, 2, 2, '#e0524a');
          px(12, 0, 2, 2, '#e0524a');
          px(0, 12, 2, 2, '#e0524a');
          px(12, 12, 2, 2, '#e0524a');
        } else {
          px(1, 0, 12, 14, col);
          px(0, 1, 14, 12, col);
          px(1, 1, 12, 12, dark);
        }
        GL[g](px, a, b);
      },
      { outline: false },
    );
    return n;
  };
  const COLS = {
    hearth: '#a8762a',
    warden: '#5f7fa8',
    cinderwitch: '#b0562c',
    falconer: '#4f8a40',
    shade: '#8a4aa0',
    tinker: '#b08428',
    chorister: '#2c8aa4',
    gambler: '#2f7a56',
    angler: '#b0504a',
    gravedigger: '#7c6a48',
    lamplighter: '#a86a28',
    werewolf: '#7a6a58',
    vampire: '#8a2838',
    pirate: '#a86a20',
  };
  const add = n => {
    n = { max: 1, req: [], ...n };
    if (!Array.isArray(n.cost)) n.cost = [n.cost];
    TREE.push(n);
    BY[n.id] = n;
    return n;
  };
  const words = d => (typeof d === 'function' ? d : () => d);
  /** a node that grants G.perks[id] */
  const perk = (branch, kind, id, x, y, req, cost, name, desc, look, hooks = {}, o = {}) => {
    PK[id] = { name, ...hooks };
    const c = Array.isArray(cost) ? cost : [cost];
    add({
      id,
      branch,
      kind,
      name,
      desc: words(desc),
      max: c.length,
      cost: c,
      req,
      x,
      y,
      perk: id,
      icon: paintIcon(id, kind, COLS[branch], look[0], look[1] || '#ffd86a', look[2] || '#a8762a', o.key),
      ...o,
    });
  };
  // ═════════ the Hearth: the twelve original upgrades (ranks stay in save.hearth) ═════════
  const HE = {
    warm: ['Warm Blood', [40, 110], 'maxHp', 1, r => `+${r} max health`, -1, 1, []],
    sparks: ['Hotter Sparks', [25, 50, 85, 130], 'dmg', 0.02, r => `+${r * 2}% damage`, 0, -1, []],
    head: ['Clear Head', [30, 60, 100], 'cdr', -0.02, r => `Abilities recharge ${r * 2}% faster`, 1, 1, []],
    boots: ['Broken-in Boots', [25, 50, 80], 'speed', 2, r => `+${r * 2.5}% move speed`, -2, 0, ['warm', 'bellows']],
    bellows: ['Bellows', [30, 60, 100], 'rate', 0.02, r => `+${r * 2}% attack speed`, -1, -2, ['sparks']],
    heart: [
      'Stoked Heart',
      [30, 55, 90],
      'ultGain',
      0.02,
      r => `Ultimate charges ${r * 4}% faster`,
      2,
      0,
      ['head', 'keen'],
    ],
    quick: [
      'Quick Step',
      [35, 65, 105],
      'dashCd',
      -0.04,
      r => `Dash ready ${(r * 0.04).toFixed(2)}s sooner`,
      -3,
      -1,
      ['boots'],
    ],
    keen: ['Keen Edge', [35, 65, 105], 'crit', 0.01, r => `+${r}% critical chance`, 1, -2, ['sparks']],
    change: ['Loose Change', [25, 45, 75], '$gold', 12, r => `Start with ${r * 12} gold`, 2, 2, ['head']],
    coals: ['Banked Coals', [90, 170], 'armor', 0.04, r => `${r * 4}% chance to shrug off 1 damage`, -2, 2, ['warm']],
    reach: ['Long Reach', [60, 120], 'range', 0.04, r => `+${r * 4}% range`, -2, -3, ['bellows']],
    keep: ['Keepsake', [220], '$relic', 1, () => 'Start each run with a common relic', 4, 2, ['luck', 'opener']],
  };
  for (const id in HE) {
    const [name, cost, , , desc, x, y, req] = HE[id];
    add({
      id,
      branch: 'hearth',
      kind: 'stat',
      name,
      desc,
      max: cost.length,
      cost,
      req,
      x,
      y,
      icon: 'u_n_' + id,
      hearth: true,
    });
  }
  // ───────── the rest of the trunk ─────────
  const h = (kind, ...a) => perk('hearth', kind, ...a);
  h(
    'stat',
    'crush',
    2,
    -3,
    ['keen'],
    [70, 130],
    'Follow-Through',
    r => `Critical hits deal ${(r * 3.5).toFixed(1).replace('.0', '')}% more`,
    ['fist', '#ffb04a', '#c8602c'],
    { stats: { critMul: 0.07 } },
  );
  h(
    'perk',
    'steady',
    -1,
    -4,
    ['bellows', 'reach'],
    120,
    'Slow and Steady',
    '+3% damage while above three quarters health. Shuts out Back to the Wall.',
    ['shield', '#c6d4e0', '#8599b0'],
    { onHit: (p, d) => (p.hp > p.maxHp * 0.75 ? d * 1.03 : d) },
    { excl: ['desperate'] },
  );
  h(
    'perk',
    'desperate',
    1,
    -4,
    ['keen', 'crush'],
    120,
    'Back to the Wall',
    '+15% damage while at 40% health or less. Shuts out Slow and Steady.',
    ['half', '#e0524a', '#7a2538'],
    { onHit: (p, d) => (p.hp <= p.maxHp * 0.4 ? d * 1.15 : d) },
    { excl: ['steady'] },
  );
  h(
    'perk',
    'k_spark',
    0,
    -5,
    ['steady', 'desperate'],
    320,
    'Firebrand',
    'KEYSTONE. Every 10th kill sets you alight: +20% damage for 6s. Only one keystone can be held.',
    ['flame', '#ffb04a', '#e0524a'],
    {
      onKill(p) {
        const d = D(p);
        if ((d.fb = (d.fb || 0) + 1) >= 10) {
          d.fb = 0;
          G.buffPlayer(p, 'firebrand', 6);
          tag(p, 'FIREBRAND', '#ff9a3c');
          G.castSfx('fire', p.x, p.y);
        }
      },
    },
    { key: true, excl: ['k_ash', 'k_hearth'] },
  );
  h(
    'perk',
    'nimble',
    -3,
    1,
    ['boots', 'coals'],
    [60, 110],
    'Flinch',
    r => `Untouchable for ${(r * 0.2).toFixed(1)}s longer after losing health`,
    ['wing', '#dfe6f0', '#8599b0'],
    {
      onWound(p) {
        p.iframes += 0.2 * G.rank(p, 'nimble');
      },
    },
  );
  h(
    'perk',
    'timing',
    -4,
    -2,
    ['quick'],
    90,
    'Good Timing',
    'A perfect dodge grants Haste for 2s.',
    ['clock', '#9ff4ff', '#28405a'],
    {
      onPerfect(p) {
        G.buffPlayer(p, 'haste', 2);
      },
    },
  );
  h(
    'perk',
    'reading',
    -4,
    0,
    ['quick', 'nimble'],
    [60, 100],
    'Close Reading',
    r => `A perfect dodge gives ${r * 3}% more ultimate charge`,
    ['eye', '#dfe6f0', '#2c5a80'],
    {
      onPerfect(p) {
        p.ult = Math.min(100, p.ult + 3 * G.rank(p, 'reading'));
      },
    },
  );
  h(
    'perk',
    'k_ash',
    -5,
    -1,
    ['timing', 'reading'],
    320,
    'Ashwalker',
    'KEYSTONE. A perfect dodge also grants a shield, once every 10s. Only one keystone can be held.',
    ['wing', '#ffd86a', '#c8602c'],
    {
      onPerfect(p) {
        if (cool(p, 'ash', 10)) {
          G.shieldPlayer(p, 1, 2);
          tag(p, 'ASHWALKER');
        }
      },
    },
    { key: true, excl: ['k_spark', 'k_hearth'] },
  );
  h('perk', 'lunch', -3, 3, ['coals'], [70, 140], 'Packed Lunch', r => `Heal ${r} on reaching each new floor`, [
    'bread',
    '#e8b468',
    '#8a5428',
  ]);
  h('perk', 'coat', -4, 2, ['nimble', 'coals'], [80, 150], 'Good Coat', r => `Start each floor with ${r} shield`, [
    'shield',
    '#8fb4d8',
    '#55678a',
  ]);
  h(
    'perk',
    'stubborn',
    -5,
    3,
    ['lunch', 'coat'],
    260,
    'Stubborn',
    'Once a run, a blow that would drop you leaves you at 1 health instead.',
    ['skull', '#f0e4c4', '#2a2430'],
    {
      onFatal(p, v) {
        const d = D(p);
        if (v === false || d.stub) return v;
        d.stub = 1;
        p.hp = 1;
        p.iframes = 2;
        tag(p, 'NOT YET', '#ff8a7a');
        G.castSfx('revive', p.x, p.y);
        return false;
      },
    },
  );
  h('perk', 'swift', -1, 3, ['warm', 'pockets'], 70, 'Running Start', 'Haste for 4s when the doors lock.', [
    'boot',
    '#8dff7a',
    '#326039',
  ]);
  h(
    'perk',
    'friend',
    -2,
    4,
    ['swift', 'lunch'],
    60,
    'Strong Grip',
    'You pull fallen friends up 50% faster.',
    ['hands', '#eab98c', '#8a5c36'],
    {
      update(p, dt) {
        if (!p.input.use) return;
        for (const q of G.players) {
          if (q !== p && q.downed && q.reviveLocal > 0 && G.dist(p.x, p.y, q.x, q.y) < 22) {
            q.reviveLocal += dt * 0.5;
          }
        }
      },
    },
  );
  h(
    'perk',
    'k_hearth',
    0,
    4,
    ['swift', 'pockets'],
    320,
    'Hearthkeeper',
    'KEYSTONE. Once a floor, clearing a room at a third of your health or less heals 3. Only one keystone can be held.',
    ['heart', '#ffb04a', '#c8602c'],
    {},
    { key: true, excl: ['k_spark', 'k_ash'] },
  );
  h(
    'stat',
    'pockets',
    1,
    3,
    ['change', 'head'],
    [25, 45],
    'Deep Pockets',
    r => `Pickups fly to you from ${r * 30}% further`,
    ['hands', '#ffd86a', '#a8762a'],
    { stats: { magnet: 11 } },
  );
  h(
    'stat',
    'luck',
    3,
    3,
    ['change'],
    [60, 120],
    'Lucky Penny',
    r => `+${r} luck: better relics, better odds`,
    ['coin', '#e0a05a', '#8a5428'],
    { stats: { luck: 1 } },
  );
  h(
    'perk',
    'eyes',
    2,
    4,
    ['pockets', 'luck'],
    [50, 90],
    'Sharp Eyes',
    r => `Kills have a ${r * 6}% chance to turn up a coin`,
    ['eye', '#ffd86a', '#6e4020'],
    {
      onKill(p) {
        if (G.R.chance(0.06 * G.rank(p, 'eyes'))) G.toHost('r_gold', 1, p.id);
      },
    },
  );
  h(
    'perk',
    'bounty',
    4,
    4,
    ['luck', 'eyes'],
    [80, 140, 220],
    'Ember Sense',
    r => `+${r * 5}% embers from every run`,
    ['flame', '#ffd86a', '#ff9a3c'],
    {},
    { embers: 0.05 },
  );
  h(
    'perk',
    'cold',
    3,
    -1,
    ['heart'],
    [60, 110],
    'Cold Open',
    r => `When the doors lock, abilities recover ${r}.5s at once`,
    ['door', '#8fb4d8', '#dfe6f0'],
  );
  h(
    'perk',
    'pilot',
    4,
    -2,
    ['cold', 'heart'],
    [70, 130],
    'Pilot Light',
    r => `Start each floor with at least ${r * 15}% ultimate`,
    ['flame', '#8ae0ff', '#2a5ad0'],
  );
  h(
    'perk',
    'opener',
    3,
    1,
    ['heart', 'change'],
    130,
    'Opening Night',
    'Your first ability in each room recharges in half the time. Shuts out Last Word.',
    ['star', '#ffd86a', '#c8602c'],
    {
      onAbility(p, k) {
        const r = D(p);
        if (k === 'ult' || !r.open) return;
        r.open = false;
        G.later(p, 0.02, () => {
          p.cd[k] *= 0.5;
        });
      },
    },
    { excl: ['closer'] },
  );
  h(
    'perk',
    'closer',
    4,
    0,
    ['cold', 'opener', 'heart'],
    130,
    'Last Word',
    '+10% damage to foes below 30% health. Shuts out Opening Night.',
    ['sword', '#dfe6f0', '#a8762a'],
    { onHit: (p, d, e) => (e.hp < e.maxHp * 0.3 ? d * 1.1 : d) },
    { excl: ['opener'] },
  );
  // ═════════ pacts: a price for every present. Buy once, then switch on or off before a run ═════════
  const pact = (branch, id, x, y, req, cost, name, desc, look, hooks, o) =>
    perk(branch, 'pact', id, x, y, req, cost, name, desc, look, hooks, o);
  const ht = (...a) => pact('hearth', ...a);
  ht(
    'glass',
    2,
    -5,
    ['crush', 'desperate'],
    60,
    'Glass Lantern',
    '+40% damage. Half your max health.',
    ['lantern', '#ffe08a', '#a8b4c8'],
    { mul: { dmg: 1.4, maxHp: 0.5 } },
  );
  ht(
    'frenzy',
    -2,
    -5,
    ['reach', 'steady'],
    60,
    'Short Fuse',
    '+25% attack speed. Abilities recharge 35% slower.',
    ['bolt', '#ffb04a', '#e0524a'],
    { mul: { rate: 1.25, cdr: 1.35 } },
  );
  ht(
    'dice',
    3,
    -4,
    ['crush'],
    60,
    'Loaded Dice',
    '+20% critical chance. Ordinary hits deal 15% less.',
    ['dice', '#f0e4c4', '#e0524a'],
    { stats: { crit: 0.2 }, onHit: (p, d, e, o) => (o.crit ? d : d * 0.85) },
  );
  ht(
    'talk',
    5,
    -1,
    ['pilot', 'closer', 'cold'],
    60,
    'All Talk',
    'Abilities recharge 35% faster. −22% attack speed.',
    ['star', '#c9a0ff', '#5a2c6e'],
    { mul: { cdr: 0.65, rate: 0.78 } },
  );
  ht(
    'wick',
    5,
    -3,
    ['pilot'],
    60,
    'Long Wick',
    'Ultimate charges 60% faster. −14% damage.',
    ['flame', '#ffe08a', '#8a5c36'],
    { mul: { ultGain: 1.6, dmg: 0.86 } },
  );
  ht(
    'light',
    -6,
    0,
    ['k_ash', 'reading'],
    60,
    'Travelling Light',
    '+15% move speed and dash returns 25% sooner. You can never hold a shield.',
    ['boot', '#9ff4ff', '#e0524a'],
    {
      mul: { speed: 1.15, dashCd: 0.75 },
      update(p) {
        if (p.shield > 0) p.shield = 0;
      },
    },
  );
  ht(
    'iron',
    -4,
    4,
    ['lunch'],
    60,
    'Iron Boots',
    '+4 max health. −14% move speed and a slower dash.',
    ['boot', '#a4adba', '#3c4454'],
    { stats: { maxHp: 4 }, mul: { speed: 0.86, dashCd: 1.25 } },
  );
  ht(
    'red',
    -6,
    2,
    ['coat', 'stubborn'],
    80,
    'Red Candle',
    'Every 22 kills heals 1. −3 max health.',
    ['drop', '#e0524a', '#7a2538'],
    {
      stats: { maxHp: -3 },
      onKill(p, k) {
        const d = D(p);
        if ((d.rc = (d.rc || 0) + (k.boss ? 8 : 1)) >= 22) {
          d.rc -= 22;
          G.healPlayer(p, 1);
        }
      },
    },
  );
  ht(
    'lean',
    5,
    3,
    ['bounty', 'keep', 'luck'],
    50,
    'Lean Times',
    '+50% embers. −25% damage.',
    ['bread', '#8a8098', '#4e4058'],
    { mul: { dmg: 0.75 } },
    { embers: 0.5 },
  );
  ht(
    'thin',
    5,
    5,
    ['bounty'],
    50,
    'Thin Coat',
    '+45% embers. Every wound costs 1 more health.',
    ['half', '#ffb04a', '#e0524a'],
    {
      onWound(p) {
        p.hp -= 1;
      },
    },
    { embers: 0.45 },
  );
  ht(
    'nosecond',
    -1,
    5,
    ['k_hearth', 'friend'],
    50,
    'No Second Chances',
    '+35% embers. You never get back up on your own, and have 2 less max health.',
    ['skull', '#ffd86a', '#3a1420'],
    { stats: { maxHp: -2 } },
    { embers: 0.35 },
  );
  // ═════════ hero branches ═════════
  // 16 places per hero. each hero lists what sits in them: 'slot:variant' (ability), a perk or pact spec, and a capstone last.
  const FLIP = L => L.map(([x, y, r]) => [-x, y, r]);
  const W1 = [
    [0, 0, []],
    [-1, 1, [0]],
    [1, 1, [0]],
    [-2, 2, [1]],
    [0, 2, [1, 2]],
    [2, 2, [2]],
    [-1, 3, [3, 4]],
    [1, 3, [4, 5]],
    [3, 3, [5]],
    [-3, 3, [3]],
    [-2, 4, [6, 9]],
    [0, 4, [6, 7]],
    [2, 4, [7, 8]],
    [-1, 5, [10, 11]],
    [1, 5, [11, 12]],
    [0, 6, [13, 14, 11]],
  ];
  const W2 = [
    [0, 0, []],
    [-2, 1, [0]],
    [1, 1, [0]],
    [-3, 2, [1]],
    [-1, 2, [1, 2]],
    [3, 1, [2]],
    [-2, 3, [3, 4]],
    [1, 3, [4, 2]],
    [4, 2, [5]],
    [-4, 3, [3]],
    [-3, 4, [6, 9]],
    [0, 4, [6, 7]],
    [3, 3, [7, 8]],
    [-1, 5, [10, 11]],
    [2, 5, [11, 12]],
    [1, 6, [13, 14]],
  ];
  const W3 = [
    [0, 0, []],
    [0, 1, [0]],
    [2, 1, [0]],
    [-2, 1, [1, 0]],
    [1, 2, [1, 2]],
    [3, 2, [2]],
    [-1, 2, [3, 1]],
    [2, 3, [4, 5]],
    [4, 3, [5]],
    [-3, 2, [3]],
    [-2, 3, [6, 9]],
    [0, 3, [6, 4]],
    [3, 4, [7, 8]],
    [-1, 4, [10, 11]],
    [1, 4, [11, 7]],
    [0, 5, [13, 14]],
  ];
  const COST = [25, 35, 45, 60, 60, 60, 90, 90, 100, 90, 150, 120, 150, 140, 60, 340];
  const SLOTN = { fire: 'primary attack', a1: 'first ability', a2: 'second ability', ult: 'ultimate' };
  const hero = (id, lay, list) => {
    const ids = list.map((q, i) => (typeof q === 'string' ? id + '_' + q.replace(':', '_') : q[1]));
    list.forEach((q, i) => {
      const [x, y, r] = lay[i];
      const req = r.map(k => ids[k]);
      if (typeof q === 'string') {
        const [slot, v] = q.split(':');
        const V = G.classes[id].variants[slot][v];
        const was = slot === 'fire' ? G.classes[id].primary : G.classes[id][slot];
        add({
          id: ids[i],
          branch: id,
          kind: 'ability',
          name: V.name,
          desc: () => `${V.desc} (Equip as your ${SLOTN[slot]}, in place of ${was.name}.)`,
          cost: COST[i],
          req,
          x,
          y,
          icon: V.icon,
          ability: { slot, id: v },
        });
      } else {
        const [kind, pid, name, desc, look, hooks, o] = q;
        perk(id, kind, pid, x, y, req, COST[i], name, desc, look, hooks, {
          ...o,
          ...(i === 15 ? { key: true, capstone: true } : {}),
        });
      }
    });
  };
  hero('warden', W1, [
    'a1:throw',
    ['perk', 'w_barge', 'Shoulder In', 'Your barge stuns whoever it lands on.', ['fist', '#c6d4e0', '#55678a']],
    'a2:leap',
    'a1:stop',
    [
      'perk',
      'w_latch',
      'Quick Latch',
      'Every bullet Bulwark hurls back takes 0.15s off your first ability.',
      ['door', '#a87444', '#c6d4e0'],
    ],
    [
      'perk',
      'w_later',
      'Come Back Later',
      'When the door swallows a blow, it slams outward and stuns everyone near.',
      ['ring', '#8fb4d8', '#ffe9a0'],
    ],
    'fire:knocker',
    'a2:hook',
    [
      'perk',
      'w_doorman',
      'Doorman',
      'The first wound you take in each room gives you Guard for 4s.',
      ['shield', '#ffd86a', '#a8762a'],
      {
        onWound(p) {
          const d = D(p);
          if (d.dm) return;
          d.dm = 1;
          G.buffPlayer(p, 'guard', 4);
        },
      },
    ],
    [
      'perk',
      'w_wide',
      'Full Circle',
      'Gate Maul: the heavy swing goes all the way round.',
      ['ring', '#ffe9a0', '#c6d4e0'],
    ],
    'ult:gates',
    [
      'perk',
      'w_change',
      'Change of Guard',
      'Shoving off with a dash also takes a second off your second ability.',
      ['clock', '#c6d4e0', '#28344e'],
      {
        onDash(p) {
          p.cd.a2 -= 1;
        },
      },
    ],
    'ult:overtime',
    'fire:bell',
    [
      'pact',
      'w_unhinged',
      'Unhinged',
      '+25% damage and +8% move speed. The door no longer swallows blows and you lose your natural armour.',
      ['door', '#e0524a', '#3a1420'],
      { stats: { armor: -0.22 }, mul: { dmg: 1.25, speed: 1.08 } },
    ],
    [
      'perk',
      'w_keeper',
      'Keeper of the Last Gate',
      'CAPSTONE. Your ultimate also readies both abilities and gives you and nearby allies 1 shield.',
      ['crown', '#ffd86a', '#a8762a'],
      {
        onAbility(p, k) {
          if (k !== 'ult') return;
          p.cd.a1 = p.cd.a2 = 0;
          for (const q of G.alive()) {
            if (G.dist(q.x, q.y, p.x, p.y) < 90) G.shieldPlayer(q, 1);
          }
        },
      },
    ],
  ]);
  hero('cinderwitch', W2, [
    'a1:snuff',
    [
      'perk',
      'c_hem',
      'Long Hem',
      'The footprints of your cinder step are wider and burn twice as long.',
      ['boot', '#ff9a3c', '#c8602c'],
    ],
    'a2:flue',
    'a1:fuse',
    [
      'perk',
      'c_twin',
      'Twin Stars',
      'Falling Star brings a smaller sister down beside it.',
      ['two', '#ff9a3c', '#c8602c'],
    ],
    [
      'perk',
      'c_breath',
      'Second Breath',
      'Killing a burning foe takes 0.4s off both abilities.',
      ['cloud', '#ffae45', '#8c3a44'],
      {
        onKill(p, k) {
          if (k.flags & 2) less(p, 0.4);
        },
      },
    ],
    'fire:cough',
    'a2:cat',
    [
      'perk',
      'c_screen',
      'Smoke Screen',
      'Kindling eruptions burn enemy bullets out of the air.',
      ['ring', '#ff9a3c', '#8a93a4'],
    ],
    [
      'perk',
      'c_catch',
      'Catching',
      'An eruption leaves 1 Kindling on the nearest other foe.',
      ['flame', '#ff9a3c', '#c8602c'],
    ],
    'ult:match',
    [
      'perk',
      'c_warm',
      'Well Done',
      '+5% damage to burning foes above half health.',
      ['fist', '#ff9a3c', '#8c3a44'],
      { onHit: (p, d, e) => (e.flags & 2 && e.hp > e.maxHp / 2 ? d * 1.05 : d) },
    ],
    'ult:stars',
    'fire:coal',
    [
      'pact',
      'c_overfed',
      'Overfed Flame',
      'Eruptions are a third wider and 50% stronger. −2 max health.',
      ['flame', '#ffe08a', '#e0524a'],
      { stats: { maxHp: -2 } },
    ],
    [
      'perk',
      'c_blue',
      'Blue Heart of the Flame',
      'CAPSTONE. Every fifteenth attack burns blue: whoever it hits erupts at once.',
      ['flame', '#8ae0ff', '#2a5ad0'],
      {
        onFire(p) {
          const d = D(p);
          const n = (p.meta.load || {}).fire === 'cough' ? 45 : 15;
          if ((d.bl = (d.bl || 0) + 1) >= n) {
            d.bl = 0;
            d.blue = 1;
          }
        },
        onHit(p, d, e, o) {
          const q = D(p);
          if (!q.blue || noproc(o) || !(o.status && o.status.burn)) return;
          q.blue = 0;
          G.castFx('blast', e.x, e.y, { r: 18, color: '#8ae0ff' });
          K().kindle(p, e, 6);
        },
      },
    ],
  ]);
  hero('falconer', FLIP(W2), [
    'a2:grapnel',
    [
      'perk',
      'f_steady',
      'Steady Hand',
      'The white glint comes sooner: the True Shot window is half as long again.',
      ['eye', '#e6ffd0', '#326039'],
    ],
    'a1:circle',
    'fire:crossbow',
    [
      'perk',
      'f_bird',
      'Good Bird',
      "A Marked foe's death takes 2s off your first ability.",
      ['bird', '#a87444', '#f0e4ba'],
      {
        onKill(p, k) {
          if (k.flags & 64) p.cd.a1 -= 2;
        },
      },
    ],
    [
      'perk',
      'f_feather',
      'Loose Feathers',
      'Your tumble scatters a few caltrops where it ends.',
      ['spikes', '#dfe8f0', '#c9b083'],
      {
        onDashEnd(p) {
          G.strike({
            team: 'p',
            pid: p.id,
            shape: 'circle',
            x: p.x,
            y: p.y,
            r: 22,
            active: 2.5,
            tick: 0.5,
            dmg: 2,
            status: { slow: 1 },
            style: 'none',
            vis: 'caltrops',
          });
        },
      },
    ],
    'a2:wire',
    'a1:home',
    [
      'perk',
      'f_vantage',
      'Vantage',
      'Killing from far away readies your dash.',
      ['wing', '#93c95f', '#326039'],
      {
        onKill(p, k) {
          if (G.dist(k.x, k.y, p.x, p.y) > 110) p.dashCdT = 0;
        },
      },
    ],
    ['perk', 'f_split', 'Splinter', 'True Shots split on the first foe they strike.', ['arrow', '#e6ffd0', '#c9b083']],
    'ult:long',
    [
      'perk',
      'f_quarry',
      'Quarry',
      'Marking a foe slows it as well.',
      ['eye', '#ffd86a', '#9c2c38'],
      {
        onHit(p, d, e) {
          if (e.flags & 64 && !(e.flags & 4) && cool(p, 'qu', 0.5)) G.toHost('r_status', e.id, { slow: 2 });
        },
      },
    ],
    'ult:flock',
    'fire:fan',
    [
      'pact',
      'f_hungry',
      'Hungry Bird',
      'Biscuit strikes twice as hard and no longer waits for a Mark. Your own shots deal 15% less.',
      ['bird', '#e0524a', '#f0e4ba'],
      { onHit: (p, d, e, o) => (o.bullet ? d * 0.85 : d) },
    ],
    [
      'perk',
      'f_insist',
      'The Falcon Insists',
      'CAPSTONE. A True Shot sends Biscuit diving at whoever you aimed at, once every 5s.',
      ['bird', '#ffd86a', '#a87444'],
      {
        onTrueShot(p) {
          if (G.time < (D(p).ins || 0) || p.data.bis) return;
          const t = G.aimPoint(p, 230, 80, 0.5).e;
          const m = t && K().mine(p, 'h_falcon')[0];
          if (!m) return;
          D(p).ins = G.time + 5;
          m.tgt = t.id;
          m.dive = true;
        },
      },
    ],
  ]);
  hero('shade', FLIP(W1), [
    'a1:swap',
    [
      'perk',
      's_after',
      'Afterimage',
      'Flicker leaves an echo that foes attack for a moment.',
      ['mask', '#7166b8', '#ffe45a'],
      {
        onDash(p) {
          if (cool(p, 'af', 1.2)) {
            G.addMinion(p, 'h_decoy', p.x, p.y, 1, { f: p.face, faint: 1, cls: 'shade' });
          }
        },
      },
    ],
    'a2:standin',
    'fire:stiletto',
    [
      'perk',
      's_closer',
      'Closer Shave',
      'Close Shave triggers from further off and lasts for two attacks.',
      ['sword', '#ee4ca4', '#ffe45a'],
    ],
    [
      'perk',
      's_fog',
      'Bottled Fog',
      'Your second ability also grants Haste for 3s.',
      ['cloud', '#8f86d0', '#463d78'],
      {
        onAbility(p, k) {
          if (k === 'a2') G.buffPlayer(p, 'haste', 3);
        },
      },
    ],
    'a1:shadow',
    'a2:wine',
    [
      'perk',
      's_exit',
      'Exit Strategy',
      'A backstab that kills hides you for 1s.',
      ['mask', '#ee4ca4', '#ffe45a'],
      {
        onKill(p) {
          if (G.time - (p.data.stabT || -9) < 0.12 && cool(p, 'ex', 2.5)) G.buffPlayer(p, 'veil', 1);
        },
      },
    ],
    ['perk', 's_gift', 'Rude Gift', 'Backstabs leave poison behind.', ['drop', '#9be04a', '#3a7a28']],
    'ult:dark',
    [
      'perk',
      's_pocket',
      'Light Fingers',
      'Backstabs shave a little off your first ability.',
      ['hands', '#ee4ca4', '#7166b8'],
      {
        onHit(p, d, e, o) {
          if (!noproc(o) && G.time - (p.data.stabT || -9) < 0.02 && cool(p, 'lf', 0.25)) p.cd.a1 -= 0.07;
        },
      },
    ],
    'ult:drawer',
    'fire:cards',
    [
      'pact',
      's_only',
      "Coward's Bargain",
      'Backstabs deal +95% instead of +50%. Every other hit deals 30% less.',
      ['sword', '#e0524a', '#7166b8'],
    ],
    [
      'perk',
      's_never',
      'Never Here',
      'CAPSTONE. Once a room, a blow that would land passes through you, and you vanish for 1.2s.',
      ['mask', '#ffd86a', '#241f36'],
      {
        onHurt(p, d) {
          const q = D(p);
          if (q.nv || !(d > 0)) return;
          q.nv = 1;
          p.iframes = Math.max(p.iframes, 0.8);
          G.buffPlayer(p, 'veil', 1.2);
          tag(p, 'NOT HERE', '#ee4ca4');
          G.castFx('h_puff', p.x, p.y);
          return 0;
        },
      },
    ],
  ]);
  hero('tinker', W3, [
    'a2:magnet',
    ['perk', 't_cool', 'Bigger Radiator', 'Heat builds 15% slower.', ['gear', '#74e6f0', '#2c7f9e']],
    'a1:walker',
    'a2:spring',
    [
      'perk',
      't_scrap',
      'Scrap Value',
      'Kills take 0.8s off your gadgets instead of 0.5s.',
      ['gear', '#f2c044', '#6e4020'],
    ],
    [
      'perk',
      't_bearing',
      'Load-Bearing',
      'Sentries that run out, or are replaced, blow up.',
      ['star', '#ff9a3c', '#d0523e'],
    ],
    'fire:rivet',
    'a1:trolley',
    [
      'perk',
      't_two',
      'Buy One, Get One',
      'Tesla Mines come in pairs. The spare is weaker.',
      ['two', '#74e6f0', '#5e6778'],
    ],
    [
      'perk',
      't_vent',
      'Pressure Release',
      'Overheating vents half as wide again, and blows bullets away.',
      ['cloud', '#e8eef4', '#8a93a4'],
    ],
    'ult:crate',
    [
      'perk',
      't_oil',
      'Fresh Oil',
      'Deploying a gadget grants +5% attack speed for 4s.',
      ['drop', '#f2c044', '#6e4020'],
      {
        onAbility(p, k) {
          if (k !== 'ult') D(p).oil = G.time + 4;
        },
        rateMod: (p, v) => (G.time < (D(p).oil || 0) ? v * 1.05 : v),
      },
    ],
    'ult:clock',
    'fire:weld',
    [
      'pact',
      't_catch',
      'No Safety Catch',
      'Red-hot shots deal 65% more. Heat builds 60% faster.',
      ['wrench', '#e0524a', '#a4adba'],
    ],
    [
      'perk',
      't_renew',
      'Warranty Renewed',
      'CAPSTONE. Overheating shakes loose a free Nail Sentry for 8s, once every 20s.',
      ['wrench', '#ffd86a', '#5e6778'],
      {
        onOverheat(p) {
          if (!cool(p, 'rn', 20)) return;
          const q = K().landing(p, p.x + cos(p.aim) * 16, p.y + sin(p.aim) * 16);
          G.addMinion(p, 'h_turret', q.x, q.y, 8, {});
          tag(p, 'UNDER WARRANTY');
        },
      },
    ],
  ]);
  hero('chorister', FLIP(W3), [
    'a2:highc',
    ['perk', 'o_ear', 'Perfect Ear', 'Harmony builds 25% faster.', ['ear', '#f0b080', '#7e4a2a']],
    'a1:lullaby',
    'a2:fork',
    [
      'perk',
      'o_slide',
      'Portamento',
      'The haste from your glissando lasts twice as long.',
      ['wing', '#62dfe4', '#2c9ab4'],
    ],
    ['perk', 'o_fourth', 'Fourth Part', 'Hold up to 4 Harmony.', ['notes', '#7dff9a', '#2c7f5e']],
    'fire:solo',
    'a1:march',
    [
      'perk',
      'o_breath',
      'Breath Mark',
      'After two seconds of rest, your next note hits 50% harder.',
      ['clock', '#c8fff4', '#1c3450'],
    ],
    [
      'perk',
      'o_echo',
      'Standing Wave',
      'Heavy chords slow whoever they strike.',
      ['ring', '#62dfe4', '#8088c8'],
      {
        onHit(p, d, e, o) {
          if (p.data.big && !noproc(o) && !(e.flags & 4)) G.toHost('r_status', e.id, { slow: 1.5 });
        },
      },
    ],
    'ult:requiem',
    [
      'perk',
      'o_groove',
      'Full Voice',
      'Heavy chords leap one foe further and shatter bullets close to you.',
      ['notes', '#ffd86a', '#ff9fc4'],
      {
        onChord(p) {
          G.clearBullets(p.x, p.y, 24);
        },
      },
    ],
    'ult:choir',
    'fire:hymn',
    [
      'pact',
      'o_strict',
      'Strict Tempo',
      'Heavy chords deal 60% more. Every other note deals 25% less.',
      ['clock', '#e0524a', '#3a1420'],
    ],
    [
      'perk',
      'o_cadence',
      'Perfect Cadence',
      'CAPSTONE. Every tenth heavy chord heals whoever is worst hurt by 1.',
      ['note', '#ffd86a', '#bf8a32'],
      {
        onChord(p) {
          if ((p.data.chords || 0) < 10) return;
          const q = G.alive()
            .filter(a => a.hp < a.maxHp)
            .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (!q) return;
          p.data.chords = 0;
          G.healPlayer(q, 1);
          K().song(p, G.inKey('e'));
          tag(p, 'CADENCE');
        },
      },
    ],
  ]);
  // the newcomers: most of these perks are read where they matter, in newcomers.js
  hero('gambler', W2, [
    'a1:marked',
    [
      'perk',
      'b_insured',
      'Insurance',
      'A bust lasts half as long, brings Hit back sooner, and gives you 1 shield.',
      ['shield', '#46c98a', '#1f6a4a'],
    ],
    'a2:split',
    'a1:double',
    [
      'perk',
      'b_ace',
      'Ace in the Hole',
      'A perfect dodge puts an ace on top of the deck.',
      ['star', '#ffd86a', '#46c98a'],
      {
        onPerfect(p) {
          G.later(p, 0.02, () => {
            p.data.next = 1;
          });
        },
      },
    ],
    ['perk', 'b_push', 'Quick Shuffle', 'Standing readies Hit at once.', ['clock', '#f6f2e6', '#1f6a4a']],
    'fire:dice',
    'a2:cashout',
    [
      'perk',
      'b_tip',
      'Big Tipper',
      'Standing on 17 or more has a 35% chance to pay 2 gold.',
      ['coin', '#ffd86a', '#a8762a'],
    ],
    ['perk', 'b_count', 'Card Counter', 'See exactly what the next card is.', ['eye', '#f6f2e6', '#1f6a4a']],
    'ult:dealer',
    [
      'perk',
      'b_hot',
      'Hot Streak',
      'Each time in a row you stand on 17 or more, the next hand pays 6% more, up to 30%. A bust or a low hand ends it.',
      ['flame', '#ffb04a', '#d8405a'],
    ],
    'ult:slots',
    'fire:coin',
    [
      'pact',
      'b_high',
      'High Stakes',
      'Exactly 21 hits 60% harder. A bust costs you 1 health.',
      ['dice', '#f6f2e6', '#e0524a'],
    ],
    [
      'perk',
      'b_house',
      'Beat the House',
      'CAPSTONE. Reaching 21 readies your dash, gives 1 shield and charges 8% of your ultimate.',
      ['crown', '#ffd86a', '#a8762a'],
    ],
  ]);
  hero('angler', W3, [
    'a1:swing',
    ['perk', 'l_line', 'Longer Line', 'Your line and your hook reach 20% further.', ['arrow', '#e8f4f8', '#2f7a8a']],
    'a2:wave',
    'a1:chum',
    [
      'perk',
      'l_wet',
      'Wet Boots',
      'Dashing leaves a puddle that slows foes and nips at them for 3s.',
      ['drop', '#6fd0e8', '#2f5fa8'],
    ],
    [
      'perk',
      'l_barb',
      'Barbed Hook',
      'A foe you have hooked takes 15% more damage from you for 5s.',
      ['spikes', '#dfe6f0', '#ff6a5a'],
    ],
    'fire:fly',
    'a2:zip',
    [
      'perk',
      'l_creel',
      'Full Creel',
      'A foe that dies within 5s of being hooked has a 40% chance to drop 2 gold.',
      ['coin', '#ffd86a', '#a8762a'],
    ],
    [
      'perk',
      'l_calm',
      'Patience',
      'Hold your attack for a second and the next one hits 70% harder.',
      ['clock', '#9dfff0', '#28405a'],
    ],
    'ult:kraken',
    [
      'perk',
      'l_bowl',
      'Heavy Sinker',
      'Thrown foes do 40% more damage to whatever they hit, and to themselves.',
      ['skull', '#6fd0e8', '#1f3a5a'],
    ],
    'ult:trawl',
    'fire:harpoon',
    [
      'pact',
      'l_heavy',
      'All in the Wrist',
      'The lure hits 60% harder. The line itself does half.',
      ['eye', '#e0524a', '#241f36'],
    ],
    [
      'perk',
      'l_wall',
      'Like Fish in a Barrel',
      'CAPSTONE. Every time a thrown foe hits something, gain 4% ultimate charge and 1s off your second ability.',
      ['crown', '#ffd86a', '#2f7a8a'],
    ],
  ]);
  hero('gravedigger', FLIP(W1), [
    'a2:coffin',
    ['perk', 'd_deep', 'Plenty of Room', 'Two more of the dead can walk at once.', ['two', '#a8d4a4', '#524332']],
    'a1:grasp',
    'a1:bones',
    ['perk', 'd_wake', 'Light Sleepers', 'The dead stay up 5s longer.', ['clock', '#8dffcf', '#28405a']],
    [
      'perk',
      'd_over',
      'Overtime Pay',
      'Each of the dead you raise takes 0.8s off your second ability.',
      ['hands', '#dcae86', '#7c6a50'],
    ],
    'fire:mattock',
    'a2:play',
    [
      'perk',
      'd_rob',
      'Finders Keepers',
      'Every grave you open has a 25% chance to hold 2 gold.',
      ['coin', '#ffd86a', '#a8762a'],
    ],
    ['perk', 'd_spite', 'Parting Shot', 'The dead burst when they go back down.', ['skull', '#8dffcf', '#1f5a4a']],
    'ult:wake',
    [
      'perk',
      'd_soil',
      'Home Turf',
      '+10% damage while you stand near one of your graves.',
      ['door', '#8a93a4', '#4a5262'],
      {
        onHit: (p, d) =>
          G.minions.some(m => m.type === 'h_grave' && m.pid === p.id && G.dist(m.x, m.y, p.x, p.y) < 60) ? d * 1.1 : d,
      },
    ],
    'ult:tom',
    'fire:lantern',
    [
      'pact',
      'd_work',
      'Unpaid Labour',
      'The dead hit 70% harder. You hit 20% less.',
      ['skull', '#e0524a', '#3a1420'],
      { onHit: (p, d) => d * 0.8 },
    ],
    [
      'perk',
      'd_bell',
      'Not on the List',
      'CAPSTONE. Once a floor, a blow that would drop you takes one of your dead or a grave instead, and leaves you at 2 health.',
      ['crown', '#ffd86a', '#a8762a'],
      {
        onFatal(p, v) {
          const d = D(p);
          const k = G.run.loop + ':' + G.run.floorN;
          if (v === false || d.lst === k) return v;
          const m = K().mine(p, 'h_zomb')[0] || K().mine(p, 'h_grave')[0];
          if (!m) return v;
          d.lst = k;
          G.delMinion(m);
          p.hp = 2;
          p.iframes = 2;
          tag(p, 'NOT ON THE LIST', '#8dffcf');
          G.castFx('h_dirt', p.x, p.y, { n: 20 });
          G.castSfx('revive', p.x, p.y);
          return false;
        },
      },
    ],
  ]);
  hero('lamplighter', FLIP(W2), [
    'a2:vault',
    ['perk', 'n_four', 'One More Post', 'One more lamp can burn at a time.', ['two', '#ffd27a', '#5a4a30']],
    'a1:lantern',
    'a1:beacon',
    ['perk', 'n_wick', 'Long Wick', 'Lamps burn 6s longer.', ['clock', '#ffd27a', '#28405a']],
    [
      'perk',
      'n_spark',
      'Spark Gap',
      'Wires reach further: up to 190 px instead of 150.',
      ['bolt', '#fff0a0', '#7a5a20'],
    ],
    'fire:oil',
    'a2:snuff',
    [
      'perk',
      'n_glow',
      'Warm Glow',
      "Standing in a lamp's light during a fight heals 1, at most every 15s.",
      ['heart', '#ffd27a', '#8a3a20'],
    ],
    [
      'perk',
      'n_bang',
      'Bad Wiring',
      'Lamp posts burst into flame when they go out, or when a new lamp puts them out.',
      ['flame', '#ff9a3c', '#5a2410'],
    ],
    'ult:dawn',
    ['perk', 'n_oil', 'Good Oil', 'The wires burn 50% hotter.', ['drop', '#ffd27a', '#6a4a20']],
    'ult:gasworks',
    'fire:flint',
    [
      'pact',
      'n_dark',
      'Lights Out',
      'In the light you hit 45% harder instead of 20%. Out of it, you hit 20% less.',
      ['skull', '#e0524a', '#3a1420'],
    ],
    [
      'perk',
      'n_street',
      "The Lamplighter's Round",
      'CAPSTONE. Every fifth lamp you light sets every wire white-hot for 2s: they hit far harder and burn bullets out of the air.',
      ['crown', '#ffd86a', '#a8762a'],
    ],
  ]);
  hero('werewolf', W1, [
    'a2:hamstring',
    [
      'perk',
      'g_rake',
      'Deep Rake',
      'The lunge, your third swing, tears what it hits as well as Rend does.',
      ['spikes', '#e8604a', '#5a4a3a'],
    ],
    'a1:hackles',
    'a1:scent',
    ['perk', 'g_teeth', 'Sharp Teeth', 'Every bite hits 30% harder.', ['skull', '#fff8e0', '#8a1e26']],
    [
      'perk',
      'g_moon',
      'Moonstruck',
      'Your streak holds for 1.8s between hits instead of 1.2s.',
      ['clock', '#e8e0c4', '#3a3448'],
    ],
    'fire:crook',
    'a2:scruff',
    [
      'perk',
      'g_hide',
      'Thick Hide',
      'As the wolf, half of all blows glance off you instead of three in ten.',
      ['shield', '#c8a880', '#5a4a3a'],
    ],
    [
      'perk',
      'g_pounce',
      'From Above',
      "Pounce's landing tears everything it lands among.",
      ['boot', '#e8e0c4', '#8a1e26'],
    ],
    'ult:bloodmoon',
    [
      'perk',
      'g_long',
      'Long Night',
      'Full Moon lasts 3s longer, and each kill as the wolf adds 1s instead of 0.6s.',
      ['star', '#fff8e0', '#3a3448'],
    ],
    'ult:pack',
    'fire:frenzy',
    [
      'pact',
      'g_feral',
      'Gone Feral',
      'As the wolf you hit 30% harder, and your streak fills the moon half as fast again. As a man you hit 20% less.',
      ['skull', '#e0524a', '#3a1420'],
    ],
    [
      'perk',
      'g_alpha',
      'Leader of the Pack',
      'CAPSTONE. Turning into the wolf gives allies near you Might for 6s, and every bite on a torn foe tears everything around it.',
      ['crown', '#ffd86a', '#a8762a'],
    ],
  ]);
  hero('vampire', W3, [
    'a1:mist',
    ['perk', 'v_fangs', 'Long Fangs', 'Bite reaches half as far again.', ['skull', '#fff', '#8a1428']],
    'a2:chill',
    'a1:coffin',
    [
      'perk',
      'v_taste',
      'Acquired Taste',
      'Foes are marked for supper after three tastes instead of four.',
      ['drop', '#ff6a6a', '#4a0a18'],
    ],
    ['perk', 'v_wings', 'Night Wings', 'Bat Form lasts 0.6s longer.', ['wing', '#ff6a6a', '#2a1a2e']],
    'fire:rapier',
    'a2:price',
    ['perk', 'v_heart', 'Cold Heart', '+1 max health.', ['heart', '#c8b8d0', '#4a0a18'], { stats: { maxHp: 1 } }],
    [
      'perk',
      'v_hunger',
      'Bottomless',
      'Your hunger starts at 3 health instead of 2: bites heal twice as much and bite twice as hard.',
      ['drop', '#d0303e', '#2a1a2e'],
    ],
    'ult:feast',
    [
      'perk',
      'v_noble',
      'Noblesse Oblige',
      'Every foe you drain takes 2s off Bat Form.',
      ['crown', '#ff6a6a', '#4a0a18'],
    ],
    'ult:bond',
    'fire:fan',
    [
      'pact',
      'v_curse',
      'The Old Curse',
      'Your max health drops by 2, but every bite gives back 1 more.',
      ['skull', '#e0524a', '#3a1420'],
      { stats: { maxHp: -2 } },
    ],
    [
      'perk',
      'v_elder',
      'The Elder',
      'CAPSTONE. Bite drains any foe but a boss below half its health, not a third. Bites on bosses go 50% deeper, and draining a foe leaves you untouchable for 1s.',
      ['crown', '#ffd86a', '#a8762a'],
    ],
  ]);
  hero('pirate', FLIP(W3), [
    'a1:boot',
    [
      'perk',
      'c_steady',
      'Steady Hands',
      'The gold notch is wider, and a fumble costs you half as long.',
      ['hands', '#ffd060', '#5a3a14'],
    ],
    'a2:chain',
    'a1:grog',
    ['perk', 'c_seventh', 'Seventh Chamber', 'Your revolver holds seven rounds.', ['ring', '#ffd060', '#3a2a18']],
    [
      'perk',
      'c_roll',
      'Load on the Roll',
      'Every dash slips a round into the cylinder.',
      ['boot', '#ffd060', '#28344e'],
    ],
    'fire:blunderbuss',
    'a2:overboard',
    [
      'perk',
      'c_spin',
      'Cutlass Spin',
      'The cutlass loads one more round, and Fast Hands takes 1.5s off it.',
      ['sword', '#e8e0d0', '#5a3a14'],
    ],
    ['perk', 'c_powder', 'Dry Powder', 'Powder kegs blow a quarter wider.', ['flame', '#ff9a3c', '#5a2410']],
    'ult:colours',
    [
      'perk',
      'c_deadman',
      "Dead Man's Aim",
      "The dead man's round hits more than three times as hard instead of two and a half.",
      ['skull', '#ff6a3a', '#3a1420'],
    ],
    'ult:fan',
    'fire:pepperbox',
    [
      'pact',
      'c_spot',
      'The Black Spot',
      "Your revolver holds only four rounds, but the dead man's round hits four times as hard.",
      ['skull', '#e0524a', '#3a1420'],
    ],
    [
      'perk',
      'c_captain',
      "Captain's Hands",
      "CAPSTONE. Fast Hands fills every chamber with a dead man's round.",
      ['crown', '#ffd86a', '#a8762a'],
    ],
  ]);
  // the Angler took the Puppeteer's place: upgrades bought for one carry over to the same spot on the other's tree
  {
    const T = (G.save || {}).tree;
    const O =
      'puppeteer_a1_cradle m_wax puppeteer_a2_loose puppeteer_a1_reel m_spin m_long puppeteer_fire_heavy puppeteer_a2_bow m_catch m_tight puppeteer_ult_everyone m_cradle puppeteer_ult_giant puppeteer_fire_needle m_solo m_master'.split(
        ' ',
      );
    const N =
      'angler_a1_swing l_line angler_a2_wave angler_a1_chum l_wet l_barb angler_fire_fly angler_a2_zip l_creel l_calm angler_ult_kraken l_bowl angler_ult_trawl angler_fire_harpoon l_heavy l_wall'.split(
        ' ',
      );
    if (T) {
      O.forEach((o, i) => {
        if (T[o]) {
          T[N[i]] = Math.max(T[N[i]] || 0, T[o]);
          delete T[o];
        }
      });
    }
    if (G.save && G.save.cls === 'puppeteer') G.save.cls = 'angler';
  }
  // ═════════ things that happen per room, per floor, per run ═════════
  const each = f => {
    for (const p of G.locals()) {
      if (!p.dead) f(p, id => G.rank(p, id));
    }
  };
  G.on('sealIn', p => {
    const r = id => G.rank(p, id);
    const d = D(p);
    d.open = true;
    d.dm = d.nv = 0;
    if (r('swift')) G.buffPlayer(p, 'haste', 4);
    if (r('cold')) less(p, r('cold') + 0.5);
  });
  G.on('roomClear', () =>
    each((p, r) => {
      const d = D(p);
      const k = G.run.loop + ':' + G.run.floorN;
      if (r('k_hearth') && !p.downed && p.hp <= p.maxHp / 3 && d.kh !== k) {
        d.kh = k;
        G.healPlayer(p, 3);
        tag(p, 'HEARTHKEEPER');
      }
    }),
  );
  G.on('floor', f =>
    each((p, r) => {
      if (r('lunch') && (f.n > 1 || G.run.loop)) p.hp = Math.min(p.maxHp, p.hp + r('lunch'));
      if (r('coat')) p.shield = Math.max(p.shield, r('coat'));
      if (r('pilot')) p.ult = Math.max(p.ult, 15 * r('pilot'));
      if (r('nosecond')) p.phoenix = 0;
    }),
  );
  // ember income: mirrors what js/ui pays (14 a floor, .22 a kill up to 120, 40 for a win), as extra embers on this machine's run
  const bonus = () => Math.max(0, ...G.locals().map(p => G.progress.emberBonus(p.meta)));
  const pay = n => {
    const b = bonus();
    if (b && G.run) G.run.embers = (G.run.embers || 0) + n * b;
  };
  G.on('kill', () => {
    if (G.run && G.run.kills * 0.22 < 120) pay(0.22);
  });
  G.on('floor', f => {
    if (f.n > 1 || G.run.loop) pay(14);
  });
  G.on('runEnd', w => {
    if (w) pay(54);
  });
  // ═════════ progress API ═════════
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
  const fix = s => {
    for (const k of ['hearth', 'tree', 'load', 'pacts']) {
      if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    }
    return s;
  };
  fix(G.save);
  const rank = (s, id) => {
    const n = BY[id];
    return n ? G.clamp(Math.floor(+fix(s)[n.hearth ? 'hearth' : 'tree'][id] || 0), 0, n.max) : 0;
  };
  const reach = n => !n.req.length;
  const open = (s, n) => reach(n) || n.req.some(q => rank(s, q) > 0);
  const clash = (s, n) => (n.excl || []).find(q => rank(s, q) > 0) || null;
  /** owned nodes that hang in the air (not joined to a root through owned nodes) */
  const loose = s => {
    const ok = new Set(TREE.filter(n => reach(n) && rank(s, n.id)).map(n => n.id));
    for (let go = true; go;) {
      go = false;
      for (const n of TREE) {
        if (!ok.has(n.id) && rank(s, n.id) && n.req.some(q => ok.has(q))) {
          ok.add(n.id);
          go = true;
        }
      }
    }
    return TREE.filter(n => rank(s, n.id) && !ok.has(n.id)).length;
  };
  const P = (G.progress = {
    node: id => BY[id],
    rank,
    /** nodes of a branch: 'hearth' or a hero id. x,y are local to the branch; an edge runs from every id in req */ branch:
      b => TREE.filter(n => n.branch === b),
    /** 'full' | 'locked' (nothing next to it owned) | 'shut' (excluded by an owned rival) | 'poor' | 'ready' */
    state(s, id) {
      const n = BY[id];
      const r = rank(s, id);
      if (!n) return 'locked';
      return r >= n.max
        ? 'full'
        : !r && clash(s, n)
          ? 'shut'
          : !r && !open(s, n)
            ? 'locked'
            : (s.embers || 0) < n.cost[r]
              ? 'poor'
              : 'ready';
    },
    /** one plain sentence for a disabled button, or '' */
    why(s, id) {
      const n = BY[id];
      const q = P.state(s, id);
      return q === 'locked'
        ? 'Kindle ' + n.req.map(r => BY[r].name).join(' or ') + ' first.'
        : q === 'shut'
          ? 'Shut out by ' + BY[clash(s, n)].name + '.'
          : q === 'poor'
            ? 'Not enough embers.'
            : '';
    },
    canBuy: (s, id) => P.state(s, id) === 'ready',
    buy(s, id) {
      if (!P.canBuy(s, id)) return false;
      const n = BY[id];
      const r = rank(s, id);
      s.embers -= n.cost[r];
      s[n.hearth ? 'hearth' : 'tree'][id] = r + 1;
      if (n.kind === 'pact') s.pacts[id] = false;
      if (s === G.save && G.persist) G.persist();
      return true;
    },
    /** take one rank back for its full price; refused if something further out would be cut off */
    canRefund(s, id) {
      const n = BY[id];
      const r = rank(s, id);
      if (!r) return false;
      const o = s[n.hearth ? 'hearth' : 'tree'];
      const b = loose(s);
      o[id] = r - 1;
      const a = loose(s);
      o[id] = r;
      return a <= b;
    },
    refund(s, id) {
      if (!P.canRefund(s, id)) return false;
      const n = BY[id];
      const r = rank(s, id);
      const o = s[n.hearth ? 'hearth' : 'tree'];
      s.embers = (s.embers || 0) + n.cost[r - 1];
      o[id] = r - 1;
      if (r === 1) {
        delete o[id];
        if (n.kind === 'pact') delete s.pacts[id];
        if (n.ability && (s.load[n.branch] || {})[n.ability.slot] === n.ability.id) {
          delete s.load[n.branch][n.ability.slot];
        }
      }
      if (s === G.save && G.persist) G.persist();
      return true;
    },
    /** variants of a slot: [{id:null,…default}, …] with owned / on flags */
    options(s, hero, slot) {
      const c = G.classes[hero];
      const on = P.equipped(s, hero, slot);
      const base = slot === 'fire' ? c.primary : c[slot];
      return [
        { ...base, id: null, owned: true, on: !on },
        ...TREE.filter(n => n.branch === hero && n.ability && n.ability.slot === slot).map(n => ({
          ...c.variants[slot][n.ability.id],
          id: n.ability.id,
          node: n.id,
          owned: rank(s, n.id) > 0,
          on: on === n.ability.id,
        })),
      ];
    },
    equipped(s, hero, slot) {
      const v = (fix(s).load[hero] || {})[slot];
      return v && own(G.classes[hero].variants[slot], v) && rank(s, hero + '_' + slot + '_' + v) ? v : null;
    },
    equip(s, hero, slot, v) {
      if (v && !rank(s, hero + '_' + slot + '_' + v)) return false;
      const L = (fix(s).load[hero] = s.load[hero] || {});
      if (v) {
        L[slot] = v;
      } else {
        delete L[slot];
      }
      if (s === G.save && G.persist) G.persist();
      return true;
    },
    pactOn: (s, id) => !!(rank(s, id) && fix(s).pacts[id]),
    toggle(s, id, on) {
      if (!rank(s, id) || BY[id].kind !== 'pact') return false;
      s.pacts[id] = on == null ? !s.pacts[id] : !!on;
      if (s === G.save && G.persist) G.persist();
      return true;
    },
    /** extra share of embers this setup earns (.45 = +45%) */
    emberBonus(meta) {
      let b = 0;
      const o = (meta && meta.perks) || {};
      for (const id in o) {
        if (BY[id] && BY[id].embers) b += BY[id].embers * o[id];
      }
      return b;
    },
    /** everything a run needs to know about this player: {stats, load, perks, gold?, relic?}. Only what is unlocked, equipped and switched on, for this hero */
    buildMeta(s, hero) {
      const m = { stats: {}, load: {}, perks: {} };
      for (const id in HE) {
        const r = rank(s, id);
        const [, , st, per] = HE[id];
        if (!r) continue;
        if (st[0] === '$') {
          m[st.slice(1)] = r * per;
        } else {
          m.stats[st] = Math.round(per * r * 1000) / 1000;
        }
      }
      if (G.classes[hero]) {
        for (const k of ['fire', 'a1', 'a2', 'ult']) {
          const v = P.equipped(s, hero, k);
          if (v) m.load[k] = v;
        }
      }
      for (const n of TREE) {
        if (n.perk && (n.branch === 'hearth' || n.branch === hero)) {
          const r = rank(s, n.id);
          if (r && (n.kind !== 'pact' || P.pactOn(s, n.id)) && !(n.excl || []).some(q => m.perks[q])) {
            m.perks[n.perk] = r;
          }
        }
      }
      return m;
    },
  });
}

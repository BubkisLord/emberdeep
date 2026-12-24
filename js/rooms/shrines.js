// Rooms — shrines and rest rooms.
'use strict';
{
  const kit = G.kits.rooms;
  const { R, N, NP, say, has, seal, open, RAR, rollRelic, offer, until, elite, price } = kit;

  // ============================================================ SHRINES
  Object.assign(G.buffs, {
    d_glass: { name: 'Glass Oath', mul: { dmg: 1.35 }, stats: { maxHp: -3 }, color: '#9fe8ff' },
    d_edge: { name: 'Honed Edge', mul: { dmg: 1.2 }, color: '#dfe8f4' },
    d_stone: { name: 'Stoneskin', stats: { armor: 0.4 }, mul: { speed: 0.92 }, color: '#b0a898' },
    d_quick: { name: 'Borrowed Time', mul: { speed: 1.15, rate: 1.2 }, color: '#ffd86a' },
  });
  const need = (n, p) => (p.hp > n ? '' : 'You are too weak to pay');
  const gold = (n, p) => (p.gold >= n ? '' : 'Not enough gold');
  const pay = (p, n) => (p.local ? G.rpc.d_pay(p.id, n) : G.toOwner(p, 'd_pay', p.id, n));
  const gift = (p, tier) => {
    const id = (R.chance(0.25) && G.steer([], tier, p)) || rollRelic(tier);
    if (id) {
      G.giveRelic(p, id);
      G.castSfx('relic', p.x, p.y);
      G.castFx('d_ray', p.x, p.y, { color: RAR[G.relics[id].rarity] });
      say(`${p.name} receives ${G.relics[id].name}`);
    } else {
      G.dropLoot(p.x, p.y, { gold: 30 });
    }
  };
  // per:1 = once per player, else total uses for the party. can(p,o) returns a refusal line or ''
  const SH = (G.shrines = {
    blood: {
      name: 'Shrine of the Pinprick',
      desc: 'Pay 3 health for a relic',
      col: '#ff4a6a',
      per: 1,
      can: p => need(3, p),
      use(p) {
        pay(p, 3);
        gift(p, 2);
      },
    },
    greed: {
      name: 'Shrine of the Open Palm',
      desc: () => `Offer ${price(25)} gold. It might give something back`,
      col: '#ffc83a',
      n: 3,
      can: p => gold(price(25), p),
      use(p, o) {
        G.addGold(-price(25), p);
        const w = R.f();
        if (w < 0.3) {
          gift(p, 2);
          return;
        }
        if (w < 0.6) {
          G.dropLoot(o.x, o.y + 20, { heart: 2, key: 1 });
          say('The palm offers small comforts');
        } else {
          G.castSfx('wrong', o.x, o.y);
          say('The palm closes. How rude', '#a89ab0');
        }
      },
    },
    war: {
      name: 'Shrine of the Clenched Fist',
      desc: 'Fight an elite here and now for a gilded chest',
      col: '#ff8a2a',
      n: 1,
      use(p, o) {
        const r = o.room;
        G.start(
          (function* () {
            yield* seal(r);
            elite(r, Math.min(2, 1 + (N() > 1)), 0.55);
            if (NP() > 1) elite(r, 1, 0.4);
            yield 1;
            yield* until(r);
            open(r);
            G.spawnReward(r, o.x, o.y + 44, 2);
          })(),
        );
      },
    },
    coin: {
      name: 'Shrine of the Flipped Coin',
      desc: 'Double your gold (up to +60), or lose half',
      col: '#ffe07a',
      n: 1,
      can: p => (p.gold >= 10 ? '' : 'The coin wants higher stakes'),
      use(p, o) {
        if (R.chance(0.52)) {
          G.addGold(Math.min(60, p.gold), p);
          G.castSfx('coin', o.x, o.y);
          G.castFx('d_ray', o.x, o.y);
          say('Heads! Your purse swells');
        } else {
          G.addGold(-Math.floor(p.gold / 2), p);
          G.castSfx('wrong', o.x, o.y);
          say('Tails. The house thanks you', '#a89ab0');
        }
      },
    },
    glass: {
      name: 'Shrine of the Glass Oath',
      desc: '+35% damage but -3 max health for 4 minutes',
      col: '#9fe8ff',
      per: 1,
      can: p => need(3, p),
      use(p) {
        G.buffPlayer(p, 'd_glass', 240);
        G.castSfx('buff', p.x, p.y);
      },
    },
    stone: {
      name: 'Shrine of the Slow Stone',
      desc: 'Shield and 40% chance to blunt hits, but 8% slower, 4 minutes',
      col: '#c8bca8',
      per: 1,
      use(p) {
        G.buffPlayer(p, 'd_stone', 240);
        G.shieldPlayer(p, 4);
        G.castSfx('shield', p.x, p.y);
      },
    },
    swap: {
      name: 'Shrine of the Fair Trade',
      desc: 'Give up a random relic for a stronger one',
      col: '#c98aff',
      per: 1,
      can: p => (G.loose(p).length ? '' : 'You have nothing it wants'),
      use(p) {
        const id = R.pick(G.loose(p));
        G.cast('d_unrelic', p.id, id);
        say(`${p.name} gives up ${G.relics[id].name}…`, '#c98aff');
        gift(p, 3);
      },
    },
    eye: {
      name: 'Shrine of the Lidless Eye',
      desc: 'Pay 1 health to see the whole floor, secrets too',
      col: '#6af0b0',
      n: 1,
      can: p => need(1, p),
      use(p) {
        pay(p, 1);
        G.cast('d_reveal');
        G.castSfx('secret', p.x, p.y);
      },
    },
    wrath: {
      name: 'Shrine of the Loud Bell',
      desc: 'Everyone is fully healed. The next fight hears about it',
      col: '#ff9ad0',
      n: 1,
      use(p, o) {
        for (const q of G.alive()) G.healPlayer(q, 99);
        G.floor.data.wrath = 1;
        G.castSfx('bell', o.x, o.y);
        G.shake(6);
        say('Something heard that', '#ff9ad0');
      },
    },
    key: {
      name: 'Shrine of the Hungry Lock',
      desc: 'Feed it a key for two relics to choose from',
      col: '#e0b05a',
      n: 1,
      can: () => (G.run.keys > 0 ? '' : 'It only eats keys'),
      use(p, o) {
        G.addKeys(-1);
        offer(o.room, o.x, o.y + 42, 2, 2);
      },
    },
    haste: {
      name: 'Shrine of Borrowed Time',
      desc: 'Pay 2 health: faster feet and hands for 4 minutes',
      col: '#ffd86a',
      per: 1,
      can: p => need(2, p),
      use(p) {
        pay(p, 2);
        G.buffPlayer(p, 'd_quick', 240);
        G.castSfx('buff', p.x, p.y);
      },
    },
  });
  const GLYPH = {
    blood: [
      [3, 1, 2, 2],
      [2, 3, 4, 3],
      [3, 6, 2, 1],
    ],
    greed: [
      [1, 3, 6, 4],
      [1, 1, 1, 2],
      [3, 0, 1, 3],
      [5, 0, 1, 3],
      [7, 2, 1, 2],
    ],
    war: [
      [1, 1, 6, 4],
      [2, 5, 4, 2],
    ],
    coin: [
      [2, 0, 4, 1],
      [1, 1, 6, 5],
      [2, 6, 4, 1],
    ],
    glass: [
      [1, 0, 6, 1],
      [2, 1, 4, 2],
      [3, 3, 2, 3],
      [1, 6, 6, 1],
    ],
    stone: [
      [2, 1, 4, 1],
      [1, 2, 6, 4],
      [0, 6, 8, 1],
    ],
    swap: [
      [1, 1, 5, 1],
      [5, 0, 1, 3],
      [2, 5, 5, 1],
      [2, 4, 1, 3],
    ],
    eye: [
      [2, 1, 4, 1],
      [0, 2, 3, 2],
      [5, 2, 3, 2],
      [2, 4, 4, 1],
      [3, 2, 2, 2],
    ],
    wrath: [
      [3, 0, 2, 1],
      [2, 1, 4, 3],
      [1, 4, 6, 1],
      [3, 6, 2, 1],
    ],
    key: [
      [1, 1, 3, 3],
      [3, 3, 4, 1],
      [6, 4, 1, 2],
      [4, 4, 1, 1],
    ],
    haste: [
      [3, 0, 3, 2],
      [2, 2, 3, 1],
      [3, 3, 3, 1],
      [2, 4, 2, 3],
    ],
  };
  const spent = (o, p) => (SH[o.s.k].per ? has(o.s.by, p) : o.s.n >= SH[o.s.k].n);
  G.objTypes.d_shrine = {
    r: 11,
    solid: true,
    blockShot: true,
    light: 52,
    label: (o, p) => {
      const k = SH[o.s.k];
      if (spent(o, p) || (o.room && o.room.state === 'active')) return false;
      return `Pray|${k.name}|${typeof k.desc === 'function' ? k.desc() : k.desc}`;
    },
    use(o, p) {
      const k = SH[o.s.k];
      if (spent(o, p) || o.room.state === 'active') return;
      const no = k.can ? k.can(p, o) : '';
      if (no) {
        G.castSfx('deny', o.x, o.y);
        say(no, '#ff9a9a');
        return;
      }
      G.setObj(o, { by: o.s.by + p.id + ',', n: o.s.n + 1 });
      G.castFx('d_ray', o.x, o.y - 6, { color: k.col });
      k.use(p, o);
    },
    draw(c, o) {
      const k = SH[o.s.k];
      const on = !G.locals().every(p => spent(o, p));
      const x = Math.round(o.dx);
      const y = Math.round(o.dy);
      if (on) G.glow(c, x, y - 12, 26, k.col, 0.3 + 0.08 * Math.sin(o.t * 3));
      G.draw(c, 'd_shrine', on ? 0 : 1, x, y);
      c.fillStyle = on ? k.col : '#4a4458';
      const b = on ? Math.round(Math.sin(o.t * 2.4)) : 0;
      for (const [a, q, w, h] of GLYPH[o.s.k]) c.fillRect(x - 4 + a, y - 16 + q + b, w, h);
      if (on && G.frame % 14 === 0) {
        G.part({ x: x + (Math.random() - 0.5) * 18, y: y - 4, vy: -20, life: 0.9, col: k.col });
      }
    },
  };
  // ---------- rest
  const party = (o, p, extra) => {
    for (const q of G.objs.slice()) {
      if (q.s.g === o.s.g) G.setObj(q, { by: q.s.by + p.id + ',' });
    }
  };
  G.objTypes.d_fire = {
    r: 9,
    solid: true,
    light: 110,
    label: (o, p) => (has(o.s.by, p) ? false : 'Rest|Campfire|Recover half your health (or use the whetstone instead)'),
    use(o, p) {
      if (has(o.s.by, p)) return;
      party(o, p);
      G.healPlayer(p, Math.ceil(p.maxHp / 2));
      G.castSfx('heal', p.x, p.y);
      G.castFx('d_ray', o.x, o.y, { color: '#ff9a34' });
    },
    draw(c, o) {
      G.glow(c, o.dx, o.dy - 6, 40, '#ff9a34', 0.3 + 0.05 * Math.sin(o.t * 9));
      G.draw(c, 'd_fire', o.t * 8, o.dx, o.dy);
      if (G.frame % 9 === 0) {
        G.part({
          x: o.dx + (Math.random() - 0.5) * 8,
          y: o.dy - 12,
          vy: -34,
          vx: (Math.random() - 0.5) * 10,
          life: 1,
          col: '#ffb45a',
        });
      }
    },
  };
  G.objTypes.d_whet = {
    r: 8,
    solid: true,
    light: 24,
    label: (o, p) =>
      has(o.s.by, p) ? false : 'Sharpen|Whetstone|+20% damage for 5 minutes (or rest at the fire instead)',
    use(o, p) {
      if (has(o.s.by, p)) return;
      party(o, p);
      G.buffPlayer(p, 'd_edge', 300);
      G.castSfx('buff', p.x, p.y);
      G.castFx('spark', o.x, o.y - 6);
      G.castFx('d_ray', p.x, p.y, { color: '#dfe8f4' });
    },
    draw(c, o) {
      G.draw(c, 'd_whet', 0, o.dx, o.dy);
      if (G.frame % 70 < 4) {
        c.fillStyle = '#fff';
        c.fillRect((o.dx + 7) | 0, (o.dy - 12) | 0, 3, 1);
        c.fillRect((o.dx + 8) | 0, (o.dy - 13) | 0, 1, 3);
      }
    },
  };
  G.objTypes.d_spring = {
    r: 12,
    solid: true,
    light: 50,
    label: (o, p) => (has(o.s.by, p) ? false : 'Drink|Heartspring|Restore all health and gain a shield'),
    use(o, p) {
      if (has(o.s.by, p)) return;
      G.setObj(o, { by: o.s.by + p.id + ',' });
      G.healPlayer(p, 99);
      G.shieldPlayer(p, 2);
      G.castSfx('splash', o.x, o.y);
      G.castFx('d_ray', p.x, p.y, { color: '#ff7a9a' });
    },
    draw(c, o) {
      G.glow(c, o.dx, o.dy - 2, 26, '#ff5a8a', 0.28);
      G.draw(c, 'd_spring', o.t * 5, o.dx, o.dy);
    },
  };
  /** drifting mote that betrays an illusory wall (all machines, visual only) */
  G.objTypes.d_mote = {
    r: 1,
    flat: true,
    tick(o, dt) {
      if (G.frame % 170 === o.id % 170 && G.locals().some(p => G.dist(p.x, p.y, o.x, o.y) < 110)) {
        for (let i = 0; i < 3; i++) {
          G.part({
            x: o.x + (Math.random() - 0.5) * 20,
            y: o.y + (Math.random() - 0.5) * 20,
            vx: o.s.vx * 12,
            vy: o.s.vy * 12 - 3,
            life: 1.4,
            col: '#b7a8e8',
          });
        }
      }
    },
    draw() {},
  };

  // used by the other files of this group
  Object.assign(kit, { SH });
}

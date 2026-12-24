// Rooms — relic pedestals, chests, breakables, the mimic.
'use strict';
{
  const kit = G.kits.rooms;
  const { R, N, NP, say, place, has, everyone } = kit;

  // ---------- relic pedestals: one pick per player per group
  const RAR = { common: '#c8d0dc', rare: '#5ab4ff', epic: '#c98aff', cursed: '#ff5a6a', fused: '#ffb03a' };
  const ODDS = { 1: [66, 30, 4], 2: [46, 45, 9], 3: [16, 59, 25] };
  function rollRelic(tier, extra = []) {
    const ids = Object.keys(G.relics);
    if (!ids.length || !G.rollRelic) return null;
    const luck = Math.max(...G.players.map(p => p.stats.luck || 0));
    const own = [...new Set(G.players.flatMap(p => p.relics))];
    const maxed = own.filter(id => G.players.some(p => G.lvOf(p, id) >= G.maxLv(id)));
    const fits = id => {
      const r = G.relics[id];
      return r && (!r.classes || G.players.every(p => r.classes.includes(p.cls)));
    };
    let last = null;
    const cls = G.players.length === 1 ? G.players[0].cls : undefined;
    for (let i = 0; i < 24; i++) {
      const o = ODDS[Math.min(3, tier)];
      const w = R.range(0, 100) - Math.min(25, luck * 5);
      const rarity = tier === 'cursed' ? 'cursed' : w < o[2] ? 'epic' : w < o[2] + o[1] ? 'rare' : 'common';
      const id = G.rollRelic(R, {
        ...(i < 14 ? { rarity } : {}),
        luck,
        exclude: i < 20 ? [...own, ...extra] : [...maxed, ...extra],
        cls,
      });
      if (!id || extra.includes(id)) continue;
      last = id;
      if (fits(id)) return id;
    }
    return last;
  }
  function offer(r, x, y, n, tier, o = {}) {
    const ids = [];
    for (let i = 0; i < n; i++) {
      const id = rollRelic(o.cursed && i === n - 1 ? 'cursed' : tier, ids);
      if (id) ids.push(id);
    }
    const lean = ids.length > 1 && R.chance(0.55) && G.steer(ids, tier);
    if (lean) ids[R.i(0, ids.length - (o.cursed ? 2 : 1))] = lean; // now and then one of them builds on what somebody already carries
    if (!ids.length) {
      G.dropLoot(x, y, { gold: 20 + tier * 10 });
      return [];
    }
    const g = G.newId();
    return ids.map((rel, i) => {
      const q = o.exact
        ? { x: x + (i - (ids.length - 1) / 2) * 40, y }
        : place(r, x + (i - (ids.length - 1) / 2) * 36, y);
      G.castFx('d_ray', q.x, q.y, { color: RAR[G.relics[rel].rarity] });
      return G.addObj('d_ped', q.x, q.y, { rel, g, got: ',' }, r);
    });
  }
  const drawRelic = (c, o, y, dim) => {
    const d = G.relics[o.s.rel];
    if (!d) return;
    const col = RAR[d.rarity] || '#fff';
    const b = Math.sin(o.t * 2.6 + o.id) * 1.6;
    if (!dim) G.glow(c, o.dx, y + b, 17, col, 0.4);
    G.draw(c, d.icon, 0, o.dx, y + b, dim ? { alpha: 0.3 } : null);
    if (!dim && (G.frame + o.id * 11) % 26 === 0) {
      G.part({ x: o.dx + (Math.random() - 0.5) * 14, y: y + 8, vy: -16, life: 0.7, col });
    }
  };
  G.objTypes.d_ped = {
    r: 7,
    solid: true,
    light: 34,
    label: (o, p) => {
      const d = G.relics[o.s.rel];
      return !d || o.s.end || has(o.s.got, p) ? false : `Take|${G.relicOffer(p, o.s.rel)}`;
    },
    use(o, p) {
      if (o.s.end || has(o.s.got, p)) return;
      G.giveRelic(p, o.s.rel);
      G.castFx('d_ray', p.x, p.y, { color: RAR[G.relics[o.s.rel].rarity] });
      G.castSfx('relic', p.x, p.y);
      const got = o.s.got + p.id + ',';
      const done = everyone(got);
      for (const q of G.objs.slice()) {
        if (q.type === 'd_ped' && q.s.g === o.s.g) {
          G.setObj(q, done ? { got, end: 1 } : { got });
        }
      }
    },
    onState(o, s) {
      if (s.end) o.endT = o.t;
    },
    update(o) {
      if (o.s.end && o.t - o.endT > 0.7) {
        G.castFx('d_poof', o.x, o.y);
        G.delObj(o);
      }
    },
    draw(c, o) {
      const mine = G.locals().some(p => !has(o.s.got, p));
      G.draw(c, 'd_ped', 0, o.dx, o.dy);
      if (!o.s.end) {
        drawRelic(c, o, o.dy - 17, !mine);
        if (mine) G.drawOfferMark(c, o.s.rel, o.dx, o.dy - 31);
      }
    },
  };

  // ---------- chests
  const goldMul = () => (1 + 0.35 * (NP() - 1)) * (1 + 0.15 * (N() - 1));
  function* spill(o, tier) {
    const r = o.room;
    const x = o.x;
    const y = o.y;
    yield 0.35;
    const L = {
      gold: R.i(10, 16) * tier * goldMul(),
      heart: R.chance(0.08) ? 1 : 0,
      key: R.chance(0.22) ? 1 : 0,
      ward: R.chance(0.15) ? 1 : 0,
    };
    G.dropLoot(x, y + 14, L);
    if (tier > 1) offer(r, x, y + 34, tier > 1 ? 2 : 1, tier);
  }
  G.objTypes.d_chest = {
    r: 8,
    solid: true,
    light: o => (o.s.k === 1 && !o.s.o ? 30 : 18),
    label: o =>
      o.s.o
        ? false
        : o.s.k === 2
          ? G.run.keys > 0
            ? 'Unlock|Iron Chest|Costs 1 key'
            : 'Locked|Iron Chest|You need a key'
          : o.s.k === 1
            ? 'Open|Gilded Chest|Something good hums inside'
            : 'Open|Wooden Chest|Probably just a chest',
    use(o, p) {
      if (o.s.o) return;
      if (o.s.k === 2) {
        if (G.run.keys < 1) {
          G.castSfx('deny', o.x, o.y);
          return;
        }
        G.addKeys(-1);
        G.castSfx('unlock', o.x, o.y);
      }
      if (o.s.m) {
        const x = o.x;
        const y = o.y;
        const r = o.room;
        G.delObj(o);
        G.castFx('d_poof', x, y, { color: '#ff6a8a' });
        G.castSfx('bossRoar', x, y);
        say('The chest has opinions!', '#ff8a9a');
        const e = G.spawnEnemy('d_mimic', x, y, { room: r });
        if (e) e.spawnT = 0.3;
        return;
      }
      G.setObj(o, { o: 1 });
      G.castSfx('chest', o.x, o.y);
      G.start(spill(o, o.s.t || 1));
    },
    onState(o, s) {
      if (s.o) o.oT = o.t;
    },
    draw(c, o) {
      const n = 'd_chest' + o.s.k;
      const f = !o.s.o ? 0 : o.oT != null && o.t - o.oT < 0.15 ? 1 : 2;
      const tw = o.s.m && (G.time * 1.1 + o.id) % 5 < 0.12 ? 1 : 0;
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.fillRect(Math.round(o.dx) - 9, Math.round(o.dy) + 3, 18, 3);
      if (o.s.k === 1 && !f) G.glow(c, o.dx, o.dy - 2, 20, '#ffd86a', 0.3);
      G.draw(c, n, f, o.dx + tw, o.dy - tw);
    },
  };
  /** G.spawnReward(room,x,y,tier): 1 chest (may be locked or a mimic), 2 gilded chest with a relic choice, 3 three strong relics */
  G.spawnReward = (room, x, y, tier = 1) => {
    if (!G.isHost()) return;
    if (!room) room = G.roomAt(x, y);
    if (tier >= 3) {
      offer(room, x, y, 3, 3);
      G.dropLoot(x, y + 20, { gold: 26 * goldMul(), heart: NP(), key: 1 });
      G.castSfx('chime', x, y);
      return;
    }
    const q = place(room, x, y);
    const k = tier === 2 ? 1 : 0;
    G.castFx('d_ray', q.x, q.y);
    G.castSfx('chime', q.x, q.y);
    return G.addObj('d_chest', q.x, q.y, { k, t: tier }, room);
  };
  function roomChest(r, x, y) {
    const w = R.range(0, 100);
    const q = place(r, x, y);
    G.castFx('d_ray', q.x, q.y);
    G.addObj(
      'd_chest',
      q.x,
      q.y,
      w < 6 ? { k: 2, t: 2 } : w < 11 && G.run.floorN + r.depth > 2 ? { k: 0, t: 2, m: 1 } : { k: 0, t: 1 },
      r,
    );
  }

  // ---------- breakables & hidden lever
  G.objTypes.d_pot = {
    r: 6,
    solid: true,
    blockShot: true,
    onShot(o, dmg, ang, pid) {
      if (o.gone) return;
      o.gone = true;
      const { x, y, room } = o;
      G.castFx('d_shards', x, y, { v: o.s.v || 0 });
      G.castSfx('shatter', x, y);
      G.delObj(o);
      if (o.s.lev) {
        G.addObj('d_lever', x, y, { on: 0 }, room);
        G.castSfx('click', x, y);
        return;
      }
      const w = R.f();
      if (w < 0.24) {
        G.dropLoot(x, y, { gold: R.i(1, 3) });
      } else if (w < 0.248) {
        G.dropLoot(x, y, { heart: 1 });
      } else if (w < 0.263) G.dropLoot(x, y, { key: 1 });
    },
    draw(c, o) {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(Math.round(o.dx) - 6, Math.round(o.dy) + 3, 12, 2);
      G.draw(c, 'd_pot', o.s.v || 0, o.dx, o.dy);
      if (o.s.lev && G.frame % 100 < 10) {
        c.fillStyle = '#e9d27a';
        c.fillRect(Math.round(o.dx) - 1, Math.round(o.dy) - 2, 2, 1);
      }
    },
  };
  G.objTypes.d_lever = {
    r: 6,
    label: o =>
      o.s.on || (o.room && o.room.state === 'active') ? false : 'Pull|Hidden Lever|Who hides a lever under a pot?',
    use(o) {
      if (o.s.on) return;
      G.setObj(o, { on: 1 });
      G.castSfx('click', o.x, o.y);
      G.start(
        (function* () {
          yield 0.5;
          const c = G.roomCenter(o.room);
          G.castSfx('secret', o.x, o.y);
          say('A stash rises from the floor');
          const q = place(o.room, (c.x + o.x) / 2, (c.y + o.y) / 2);
          G.castFx('rubble', q.x, q.y);
          G.addObj('d_chest', q.x, q.y, { k: R.chance(0.4) ? 1 : 0, t: R.chance(0.4) ? 2 : 1 }, o.room);
          G.dropLoot(q.x, q.y, { gold: 14 * goldMul(), ward: 1 });
        })(),
      );
    },
    draw(c, o) {
      G.draw(c, 'd_lever', o.s.on, o.dx, o.dy);
    },
  };

  // ============================================================ MIMIC (registered at boot so stub detection still works)
  G.on('boot', () => {
    G.enemies.d_mimic = {
      name: 'Mimic',
      floor: 1,
      hp: 95,
      speed: 60,
      r: 9,
      cost: 4,
      color: '#b57a45',
      heavy: true,
      *brain(e) {
        for (let k = 0; ; k++) {
          for (let j = 0; j < 3; j++) {
            G.setAnim(e, 1);
            yield 0.22;
            G.setAnim(e, 2);
            G.castSfx('stomp', e.x, e.y);
            for (let t = 0; t < 0.32; t += G.DT) {
              G.ai.chase(e, G.DT, 150);
              yield 0;
            }
            G.setAnim(e, 0);
            yield 0.2;
          }
          G.setAnim(e, 3);
          e.aux = 1;
          yield 0.5;
          const a = G.ai.aim(e);
          if (k % 2) {
            G.pat('ring', { k: 'gold', n: 14, x: e.x, y: e.y, a, s: 75, sfx: 'eshootBig', src: 'a mimic' });
          } else {
            for (let i = 0; i < 3; i++) {
              G.pat('fan', {
                k: 'gold',
                n: 5,
                arc: 0.9,
                x: e.x,
                y: e.y,
                a: G.ai.aim(e),
                s: 95,
                sfx: 'eshoot',
                src: 'a mimic',
              });
              yield 0.28;
            }
          }
          e.aux = 0;
          yield 0.5;
        }
      },
      onDeath(e) {
        G.dropLoot(e.x, e.y, { gold: 30 * goldMul(), heart: 1, key: 1 });
        const r = e.room && e.room.w ? e.room : G.roomAt(e.x, e.y);
        if (r) offer(r, e.x, e.y, 2, 2);
      },
      draw(c, e, o) {
        const f = [e.spawnT > 0 ? 0 : 1, 0, 2, 3][e.anim] || 0;
        G.draw(
          c,
          'd_mimic',
          f,
          e.x + (e.aux ? (G.frame % 4 < 2 ? 1 : -1) : 0),
          e.y - (e.anim === 2 ? Math.sin(Math.min(1, e.at / 0.32) * Math.PI) * 9 : 0),
          o,
        );
      },
    };
  });

  // used by the other files of this group
  Object.assign(kit, { RAR, rollRelic, offer, drawRelic, goldMul, roomChest });
}

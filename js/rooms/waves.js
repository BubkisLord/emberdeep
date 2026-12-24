// Rooms — fights: waves, special combat rooms, bosses.
'use strict';
{
  const kit = G.kits.rooms;
  const { R, N, NP, say, place, spot, alive, seal, open, offer, goldMul, roomChest, rollAffixes } = kit;

  // ============================================================ WAVES
  const pool = () => {
    const L = (G.floor.theme.enemies || []).filter(id => G.enemies[id] && !G.enemies[id].boss);
    return L.length
      ? L
      : Object.keys(G.enemies)
          .filter(id => !G.enemies[id].boss && id !== 'd_mimic')
          .slice(0, 4);
  };
  const cost = id => G.enemies[id].cost || 1;
  function budget(r) {
    let b =
      (19 + Math.min(8, r.depth) * 2.1 + Math.min(6, N()) * 3.5 + (N() > 2 ? (Math.min(5, N()) - 2) * 4 : 0)) *
      (1 + 0.45 * (NP() - 1)) *
      [0.85, 1, 1.15][G.run.diff];
    if (G.floor.data.wrath) {
      b *= 1.5;
      G.floor.data.wrath = 0;
    }
    return b * (r.data.mul || 1);
  } // N(): floor, counts loops
  function compose(b, r) {
    // choose 2-3 kinds and fill the budget, heavy ones first
    const early = N() === 1 && r.depth <= 1;
    const L = R.shuffle(pool().filter(id => cost(id) <= (early ? 2 : 4) && cost(id) <= b * 0.7 + 0.5));
    if (!L.length) L.push(pool().sort((a, c) => cost(a) - cost(c))[0]);
    const kinds = L.slice(0, R.i(2, 3));
    if (!kinds.some(k => cost(k) <= 1)) {
      const c1 = L.find(k => cost(k) <= 1);
      if (c1) kinds.push(c1);
    }
    const out = [];
    const cap = 11 + NP() * 2;
    let heavy = 0;
    for (let g = 0; g < 60 && b >= 0.9 && out.length < cap; g++) {
      const id = R.pick(kinds);
      const c = cost(id);
      if (c > b + 0.5) {
        if (kinds.every(k => cost(k) > b + 0.5)) break;
        continue;
      }
      if (c >= 3 && heavy >= 1 + Math.floor(N() / 2) + (NP() > 2 ? 1 : 0)) {
        if (kinds.every(k => cost(k) >= 3)) break;
        continue;
      }
      if (c >= 3) heavy++;
      b -= c;
      out.push(id);
    }
    if (!out.length) out.push(kinds[0]);
    return out;
  }
  function* spawnAll(r, ids, o = {}) {
    for (const id of ids) {
      const s = spot(r, 72, Math.min(8, G.enemies[id].r || 7));
      G.spawnEnemy(id, s.x, s.y, { room: r, ...o });
      yield 0.09;
    }
    G.castSfx('summon', ...Object.values(G.roomCenter(r)));
  }
  /** wait until at most `left` foes remain; rescues anything stuck where nobody can reach it */
  function* until(r, left = 0, maxT = 1e9) {
    let t = 0;
    let stuck = 0;
    let last = -1;
    while (t < maxT) {
      const L = alive(r);
      if (L.length <= left) return;
      const hp = L.reduce((s, e) => s + e.hp, 0);
      stuck = hp === last ? stuck + 0.2 : 0;
      last = hp;
      for (const e of L) {
        const tl = G.tileAt(e.x, e.y);
        const out = !G.inRoom(r, e.x, e.y, -4) || !(G.walkable(tl) || (G.enemies[e.type].fly && G.shootable(tl)));
        e.data.lost = out ? (e.data.lost || 0) + 0.2 : 0;
        if ((e.data.lost > 1.2 || (stuck > 15 && !G.enemies[e.type].boss)) && !(e.flags & 32)) {
          const s = spot(r, 40);
          G.castFx('d_poof', e.x, e.y);
          e.x = s.x;
          e.y = s.y;
          e.data.lost = 0;
          G.castFx('d_poof', e.x, e.y);
        }
      }
      if (stuck > 15) stuck = 0;
      yield 0.2;
      t += 0.2;
    }
  }
  function* waves(r, b) {
    const n = b < 20 ? 2 : b < 34 ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const ids = compose((b / n) * (i === n - 1 ? 1.15 : 1), r);
      yield* spawnAll(r, ids);
      if (i < n - 1) {
        yield 0.8;
        yield* until(r, Math.max(1, (ids.length * 0.4) | 0), 13);
        yield 0.4;
      }
    }
    yield 0.8;
    yield* until(r);
  }

  // ---------- special combat rooms
  const V = {
    *survive(r) {
      const d = 20 + Math.min(4, N()) * 2;
      const c = G.roomCenter(r);
      const q = place(r, c.x, c.y);
      say(`Hold out for ${d} seconds!`, '#ffd86a');
      const h = G.addObj('d_hour', q.x, q.y, { d }, r);
      const cap = 4 + Math.min(5, N()) + (NP() - 1) * 2;
      let t = 0;
      while (t < d) {
        const L = alive(r);
        if (L.length < cap) {
          yield* spawnAll(r, compose(Math.min(4, 1.5 + N() * 0.5 + NP() * 0.5), r).slice(0, 4), { hpMul: 0.85 });
        }
        yield 1;
        t = h.t;
      }
      G.castSfx('bell', q.x, q.y);
      G.delObj(h);
      for (let i = 0; i < 6 && alive(r).length; i++) {
        for (const e of alive(r)) G.killEnemy(e, 0);
        yield 0.3;
      }
      yield* until(r);
      r.data.bonus = 1;
    },
    *brazier(r) {
      const c = G.roomCenter(r);
      const q = place(r, c.x, c.y);
      say('Keep the flame alive! Kills feed it, foes smother it', '#ffb45a');
      const o = G.addObj('d_braz', q.x, q.y, { f: 100 }, r);
      const ctx = { on: true };
      r.data.braz = o;
      let f = 100;
      r.data.feed = () => {
        f = Math.min(100, f + 11);
      };
      G.start(
        (function* () {
          while (ctx.on && f > 0) {
            yield 0.5;
            const n = G.enemyList.filter(e => !e.dead && G.dist(e.x, e.y, o.x, o.y) < 52).length;
            f = Math.max(0, f - 1.5 - Math.min(5, n) * 2.4);
            if (Math.round(f) !== o.s.f) G.setObj(o, { f: Math.round(f) });
            if (f <= 0) {
              say('The flame gutters out…', '#8a88a0');
              G.castSfx('fall', o.x, o.y);
              G.castFx('smoke', o.x, o.y - 8);
            }
          }
        })(),
      );
      yield* waves(r, budget(r));
      ctx.on = false;
      r.data.feed = null;
      if (f > 0) {
        r.data.bonus = 2;
        G.setObj(o, { f: 100 });
        say('The flame holds. It is grateful', '#ffb45a');
      }
    },
    *dark(r) {
      const c = G.roomCenter(r);
      say('The dark is hungry. Stay in the light!', '#c9a0ff');
      const o = G.addObj('d_dark', c.x, c.y, { lx: Math.round(c.x), ly: Math.round(c.y), r: 84 + NP() * 8 }, r);
      const ctx = { on: true };
      const out = {};
      G.start(
        (function* () {
          let x = c.x;
          let y = c.y;
          let g = { x, y };
          while (ctx.on) {
            yield 0.2;
            if (G.dist(x, y, g.x, g.y) < 8) {
              g = { x: R.range(r.x + 5, r.x + r.w - 5) * 16, y: R.range(r.y + 4, r.y + r.h - 4) * 16 };
            }
            const a = G.ang(x, y, g.x, g.y);
            const s = 4 + Math.min(4, N()) * 0.5;
            x += Math.cos(a) * s;
            y += Math.sin(a) * s;
            G.setObj(o, { lx: Math.round(x), ly: Math.round(y) });
            for (const p of G.alive()) {
              if (G.roomAt(p.x, p.y) !== r) continue;
              out[p.id] = G.dist(p.x, p.y, x, y) > o.s.r ? (out[p.id] || 0) + 0.2 : 0;
              if (out[p.id] > 1.8) {
                out[p.id] = 0;
                G.damagePlayer(p, 1, 'the hungry dark');
              }
            }
          }
          G.delObj(o);
        })(),
      );
      yield* waves(r, budget(r) * 0.85);
      ctx.on = false;
      r.data.bonus = 1;
    },
    *goldrush(r) {
      say('Cursed gold! Grab it before it sours', '#ffc83a');
      const ctx = { on: true };
      G.start(
        (function* () {
          for (let t = 0; ctx.on && t < 22; t += 0.42) {
            const s = spot(r, 0, 4);
            G.strike({
              team: 'e',
              shape: 'circle',
              x: s.x,
              y: s.y,
              r: 15,
              delay: 0.95,
              dmg: 1,
              style: 'blast',
              color: '#ffc83a',
              quiet: 1,
              src: 'greed',
            });
            G.start(
              (function* () {
                yield 1;
                if (ctx.on) {
                  G.castFx('coin', s.x, s.y);
                  G.dropLoot(s.x, s.y, { gold: R.i(1, 3) * (NP() > 2 ? 2 : 1), life: 5 });
                }
              })(),
            );
            yield 0.42;
          }
        })(),
      );
      yield* waves(r, budget(r) * 0.7);
      ctx.on = false;
    },
    *horde(r) {
      say('Here they come. All of them', '#ff8a7a');
      const ids = pool().sort((a, b) => cost(a) - cost(b));
      const k = ids.filter(i => cost(i) <= 1);
      const L = k.length ? k : ids.slice(0, 1);
      const b = budget(r) * 1.55;
      const n = 3;
      for (let i = 0; i < n; i++) {
        const m = Math.min(11 + NP() * 2, Math.ceil(b / n));
        const kind = [R.pick(L), R.pick(L)];
        yield* spawnAll(
          r,
          Array.from({ length: m }, () => R.pick(kind)),
          { hpMul: 0.5 },
        );
        yield 0.8;
        if (i < n - 1) yield* until(r, 3, 14);
      }
      yield* until(r);
      r.data.bonus = 1;
    },
    *bombard(r) {
      say('Incoming! Watch your feet', '#ff9a5a');
      const ctx = { on: true };
      G.start(
        (function* () {
          yield 2;
          while (ctx.on) {
            for (const p of G.alive()) {
              if (G.roomAt(p.x, p.y) === r) {
                for (let i = 0; i < 3; i++) {
                  G.strike({
                    team: 'e',
                    shape: 'circle',
                    x: p.x + (i ? R.range(-60, 60) : 0),
                    y: p.y + (i ? R.range(-50, 50) : 0),
                    r: 24,
                    delay: 1.05 + i * 0.16,
                    dmg: 1,
                    style: 'blast',
                    src: 'artillery with no manners',
                    sfx: 'explode',
                  });
                }
              }
            }
            yield R.range(2.6, 3.6);
          }
        })(),
      );
      yield* waves(r, budget(r) * 0.78);
      ctx.on = false;
      r.data.bonus = 1;
    },
    *captain(r) {
      const b = budget(r);
      yield* spawnAll(r, compose(b * 0.33, r));
      yield 1;
      yield* until(r, 1, 12);
      elite(r, 1, 0.3, { captain: true });
      say('A captain joins the fray', '#ffd86a');
      yield* spawnAll(r, compose(b * 0.33, r));
      yield 0.8;
      yield* until(r);
      r.data.bonus = 1;
    },
  };
  G.on('kill', k => {
    if (!G.isHost() || G.state !== 'play') return;
    const r = (k.e && k.e.room) || G.roomAt(k.x, k.y);
    if (r && r.data && r.data.feed) r.data.feed();
    if (k.boss) return;
    if (k.flags & 1) {
      G.dropLoot(k.x, k.y, { gold: 9 * goldMul(), heart: R.chance(0.05) ? 1 : 0 });
    } else if (k.pid && R.chance(0.3)) G.dropLoot(k.x, k.y, { gold: R.i(1, 2) });
  });
  G.objTypes.d_hour = {
    r: 8,
    solid: true,
    light: 50,
    draw(c, o) {
      const left = Math.max(0, o.s.d - o.t);
      G.draw(c, 'd_hour', o.t * 5, o.dx, o.dy + Math.sin(o.t * 3));
      G.text(
        c,
        String(Math.ceil(left)),
        Math.round(o.dx),
        Math.round(o.dy) - 34,
        left < 5 ? '#ff7a6a' : '#ffe9a8',
        'c',
        2,
      );
    },
  };
  G.objTypes.d_braz = {
    r: 8,
    solid: true,
    light: o => 20 + o.s.f * 0.7,
    draw(c, o) {
      const on = o.s.f > 0;
      if (on) {
        c.strokeStyle = 'rgba(255,180,90,.35)';
        c.beginPath();
        c.arc(o.dx, o.dy, 52, 0, 6.283);
        c.stroke();
        G.glow(c, o.dx, o.dy - 10, 26, '#ff9a34', 0.2 + o.s.f * 0.003);
      }
      G.draw(c, 'd_braz', on ? Math.floor(o.t * 8) % 4 : 4, o.dx, o.dy);
      if (on) {
        const x = Math.round(o.dx) - 13;
        const y = Math.round(o.dy) + 7;
        c.fillStyle = '#0b0910';
        c.fillRect(x, y, 26, 4);
        c.fillStyle = o.s.f < 30 ? '#ff5a4a' : '#ffb04a';
        c.fillRect(x + 1, y + 1, Math.ceil((24 * o.s.f) / 100), 2);
      }
    },
  };
  G.objTypes.d_dark = {
    top: true,
    r: 1,
    light: 0,
    tick(o, dt) {
      const k = Math.min(1, dt * 6);
      o.vx = o.vx == null ? o.s.lx : o.vx + (o.s.lx - o.vx) * k;
      o.vy = o.vy == null ? o.s.ly : o.vy + (o.s.ly - o.vy) * k;
      o.dx = G.cam.x;
      o.dy = G.cam.y;
    },
    draw(c, o) {
      if (o.vx == null) return;
      const r = o.room;
      const a = Math.min(1, o.t);
      c.fillStyle = '#07030f';
      c.globalAlpha = 0.66 * a;
      c.beginPath();
      c.rect(r.x * 16, r.y * 16, r.w * 16, r.h * 16);
      c.arc(o.vx, o.vy, o.s.r + Math.sin(o.t * 5), 0, 6.283);
      c.fill('evenodd');
      c.globalAlpha = a;
      c.strokeStyle = '#ffb45a';
      c.setLineDash([6, 4]);
      c.lineDashOffset = -o.t * 14;
      c.beginPath();
      c.arc(o.vx, o.vy, o.s.r, 0, 6.283);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      G.draw(c, 'd_wisp', o.t * 6, o.vx, o.vy - 20 + Math.sin(o.t * 4) * 3);
    },
  };

  /** an elite's health does not depend on what it was: 'part' of the pool for this floor, about a third of what the guardian has.
   *  captain: it fights among other enemies, so it is slower to act and never does two things at once (see champion in elites.js) */
  const POOL = [0, 680, 900, 1250, 1600, 1600, 1650];
  function elite(r, nAff, part = 1, { captain = false } = {}) {
    const L = pool().filter(i => !G.enemies[i].noElite);
    const big = L.filter(i => cost(i) >= 2 && cost(i) <= 3);
    const id = R.pick(big.length ? big : L);
    const s = spot(r, 90);
    const e = G.spawnEnemy(id, s.x, s.y, {
      room: r,
      elite: rollAffixes(nAff).concat('champion'),
      hpMul: (POOL[Math.min(6, N())] * part) / G.enemies[id].hp,
      data: { captain },
    });
    if (e && !captain) e.speed *= 1.25;
    return e;
  }
  /** relics stay special (about 4 a floor): treasure room, boss, and the first champion (elite or miniboss) of each floor pay one; later champions pay supplies.
   *  The first puzzle of each floor grows everyone's heart instead: +1 max health for the run. */
  G.rpc.d_vital = () => {
    for (const p of G.players) {
      p.meta = { ...p.meta, stats: { ...(p.meta.stats || {}), maxHp: ((p.meta.stats || {}).maxHp || 0) + 1 } };
      G.recalc(p);
      if (p.local && !p.downed && !p.dead) {
        G.float(p.x, p.y - 18, '+1 MAX HEALTH', '#ff9ab0');
        G.fx('heal', p.x, p.y);
      }
    }
  };
  const hurt = () => G.alive().some(p => p.hp <= p.maxHp * 0.5);
  const first = k => {
    const D = G.floor.data;
    const n = (D['n_' + k] = (D['n_' + k] || 0) + 1);
    return n === 1;
  };
  const cache = c => G.dropLoot(c.x, c.y, { gold: 30 * goldMul(), heart: hurt() ? 1 : 0, ward: NP(), key: 1 });
  function* combat(r, p0) {
    yield* seal(r);
    const v = r.data.variant;
    yield* V[v] ? V[v](r) : waves(r, budget(r));
    if (!r.data.done) finish(r);
  }
  function finish(r) {
    r.data.done = 1;
    open(r);
    const c = G.roomCenter(r);
    const hurt = G.alive().some(p => p.hp <= p.maxHp * 0.5);
    const b = r.data.bonus || 0;
    G.dropLoot(c.x, c.y, {
      gold: R.i(7, 11) * goldMul(),
      heart: R.chance(hurt ? 0.07 : 0) ? 1 : 0,
      key: R.chance(0.13) ? 1 : 0,
      ward: R.chance(0.08) ? 1 : 0,
    });
    if (b >= 2) {
      cache(c);
    } else if (R.chance(b === 1 ? 0.6 : 0.24)) roomChest(r, c.x, c.y);
  }
  /** the escort of the elite room: only this biome's heavier kinds, tougher and quicker than anywhere else */
  function* guards(r, n) {
    const heavy = pool().filter(id => cost(id) >= 2 && cost(id) <= 4);
    const kinds = heavy.length ? heavy : pool();
    const brutes = kinds.filter(id => cost(id) >= 3);
    const ids = Array.from({ length: n }, (_, i) => R.pick(i === 0 && brutes.length ? brutes : kinds));
    for (const id of ids) {
      const s = spot(r, 72, Math.min(8, G.enemies[id].r || 7));
      const e = G.spawnEnemy(id, s.x, s.y, { room: r, hpMul: 1.5 });
      if (e) e.speed *= 1.15;
      yield 0.09;
    }
    G.castSfx('summon', ...Object.values(G.roomCenter(r)));
  }
  function* eliteRoom(r, p0) {
    yield* seal(r);
    const n = N() >= 3 || NP() >= 3 ? 2 : 1;
    const af = N() >= 3 || (N() === 2 && R.chance(0.5)) ? 2 : 1;
    const lords = [];
    for (let i = 0; i < n; i++) lords.push(elite(r, af, n > 1 ? 0.55 : 1));
    G.castSfx('bossRoar', ...Object.values(G.roomCenter(r)));
    const escort = 1 + (N() > 1) + (N() > 3) + (NP() > 1) + (NP() > 2);
    yield* guards(r, escort);
    yield 1;
    // the second half of the escort comes when the elites are half beaten
    const left = () => lords.reduce((sum, e) => sum + (e && !e.dead ? e.hp / e.maxHp : 0), 0) / n;
    while (left() > 0.5) yield 0.2;
    if (left() > 0) yield* guards(r, escort);
    yield 0.8;
    yield* until(r);
    open(r);
    const c = G.roomCenter(r);
    G.dropLoot(c.x, c.y + 20, { gold: 34 * goldMul(), heart: hurt() ? 1 + NP() : 0, key: 1 });
    offer(r, c.x, c.y, first('champ') ? 3 : 2, 2);
    cache({ x: c.x, y: c.y + 34 });
    G.castSfx('chime', c.x, c.y);
  } // an elite is a small boss: it always pays a relic choice, a key and a cache

  // ---------- bosses
  G.rpc.d_boss = (id, type, tries) => {
    const e = G.enemy(id);
    if (e) return G.emit('bossStart', e);
    tries = tries || 0;
    if (tries < 30) setTimeout(() => G.rpc.d_boss(id, type, tries + 1), 100);
  };
  const bossy = r =>
    G.enemyList.some(
      e => !e.dead && (G.enemies[e.type].boss || e.data.champ) && (e.room === r || G.inRoom(r, e.x, e.y)),
    );
  function summonBoss(r, id, champMul) {
    const c = G.roomCenter(r);
    let e;
    G.castFx('d_ray', c.x, c.y - 30, { color: '#ff7a5a' });
    G.castSfx('bossRoar', c.x, c.y);
    if (id && G.enemies[id]) {
      e = G.spawnEnemy(id, c.x, c.y - 34, { room: r });
    } else {
      const L = pool().sort((a, b) => cost(b) - cost(a));
      e = G.spawnEnemy(L[0], c.x, c.y - 34, { room: r, elite: rollAffixes(3), hpMul: champMul, data: { champ: 1 } });
      say(`Champion: ${G.enemies[L[0]].name}`, '#ffd86a');
    }
    if (e && G.enemies[e.type].boss) G.cast('d_boss', e.id, e.type, 0);
    return e;
  }
  /** host picks among the theme's bosses, favouring ones this player has met least */
  G.pickBoss = th => {
    const L = (th.bosses || [th.boss]).filter(b => G.enemies[b]);
    if (G.run.forceBoss && G.enemies[G.run.forceBoss]) return G.run.forceBoss;
    if (!L.length) return th.boss;
    const met = b => G.save.codex.enemies[b] || 0;
    const m = Math.min(...L.map(met));
    return G.R.weighted(L, b => (met(b) === m ? 4 : 1));
  };
  function* bossRoom(r, p0) {
    yield* seal(r);
    yield 0.5;
    summonBoss(r, G.pickBoss(G.floor.theme), 9);
    yield 1;
    let gone = 0;
    while (gone < 1) {
      gone = bossy(r) ? 0 : gone + 0.2;
      if (!gone) {
        for (const e of alive(r)) {
          if (!G.inRoom(r, e.x, e.y, -20)) {
            const c = G.roomCenter(r);
            e.x = c.x;
            e.y = c.y;
          }
        }
      }
      yield 0.2;
    }
    open(r);
    const c = G.roomCenter(r);
    yield 1.2;
    G.dropLoot(c.x, c.y + 24, { gold: 45 * goldMul(), heart: hurt() ? NP() : 0, key: 1 });
    if (!(G.run.floorN >= G.FLOORS)) {
      offer(r, c.x, c.y + 46, 3, 3);
      G.infuseOffer(r, c.x, c.y + 4, place);
    }
    G.castFx('d_ray', c.x, c.y - 48, { color: '#9fd8ff' });
    G.castSfx('portal', c.x, c.y);
    G.addObj('d_portal', c.x, c.y - 48, { c: -1, n: 0, f: G.run.floorN >= G.FLOORS ? 1 : 0 }, r);
  }
  function* miniRoom(r, p0) {
    yield* seal(r);
    yield 0.3;
    summonBoss(r, G.floor.theme.miniboss, 4);
    yield 1;
    while (bossy(r)) yield 0.2;
    yield* until(r, 0, 12);
    open(r);
    const c = G.roomCenter(r);
    yield 0.6;
    if (first('champ')) {
      G.spawnReward(r, c.x, c.y, 3);
    } else {
      cache(c);
    }
  }
  kit.goNext = null;
  G.on('floor', () => {
    kit.goNext = null;
  });
  /** takes the party down only once everybody still standing is in it */
  G.objTypes.d_portal = {
    r: 18,
    flat: true,
    light: 70,
    update(o, dt) {
      if (o.t < 1 || kit.goNext) return;
      const L = G.alive();
      const near = L.filter(p => G.dist(p.x, p.y, o.x, o.y) < 24);
      o.hold = L.length && near.length === L.length ? (o.hold || 0) + dt : 0;
      if (near.length !== o.s.n) G.setObj(o, { n: near.length });
      if (o.hold > 0.7) {
        kit.goNext = G.floor;
        G.castSfx('portal', o.x, o.y);
      }
    },
    draw(c, o) {
      const k = Math.min(1, o.t * 1.5);
      const n = o.s.f ? 'd_portalw' : 'd_portal';
      G.glow(c, o.dx, o.dy, 44, o.s.f ? '#ff9a34' : '#6a5cf0', 0.4 * k);
      G.draw(c, n, o.t * 10, o.dx, o.dy, k < 1 ? { sx: k || 0.01 } : null);
      if (G.frame % 6 === 0) {
        const a = Math.random() * 6.28;
        G.part({
          x: o.dx + Math.cos(a) * 22,
          y: o.dy + Math.sin(a) * 19,
          vx: -Math.cos(a) * 24,
          vy: -Math.sin(a) * 22,
          life: 0.7,
          col: o.s.f ? '#ffd86a' : '#9fd8ff',
        });
      }
      const all = G.alive().length;
      G.text(
        c,
        o.s.n > 0 && o.s.n < all ? `${o.s.n}/${all} in. Waiting for everyone` : o.s.f ? 'Relight the Ember' : 'Descend',
        Math.round(o.dx),
        Math.round(o.dy) - 33,
        o.s.f ? '#ffd86a' : '#cfe8ff',
        'c',
      );
    },
  };

  // used by the other files of this group
  Object.assign(kit, { pool, budget, until, waves, elite, first, cache, combat, eliteRoom, bossRoom, miniRoom });
}

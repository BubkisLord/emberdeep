// Rooms — filling a new floor, and what happens on entering a room.
'use strict';
{
  const T = G.T;
  const kit = G.kits.rooms;
  const {
    R,
    say,
    setState,
    place,
    offer,
    goldMul,
    combat,
    eliteRoom,
    bossRoom,
    miniRoom,
    puzzleRoom,
    price,
    CHAT,
    chat,
    ware,
    SH,
  } = kit;

  // ============================================================ SETUP (floor populated by host) & ENTRY
  const S = (G.roomSetup = {
    treasure(r) {
      const c = G.roomCenter(r);
      offer(r, c.x, c.y - 6, 3, 2, { exact: 1, cursed: R.chance(0.12) });
    },
    shop(r) {
      const c = G.roomCenter(r);
      const top = r.y * 16;
      G.addObj('d_rug', c.x, c.y + 14, {}, r);
      G.addObj('d_keeper', c.x, top + 26, { say: '' }, r);
      G.addObj('d_counter', c.x, top + 42, {}, r);
      for (const k of [-27, -9, 9, 27]) G.addObj('d_post', c.x + k, top + 40, {}, r);
      const used = [];
      const W = [];
      for (let i = 0; i < 1; i++) {
        const w = ware(used);
        if (w) {
          used.push(w.rel);
          W.push(w);
        }
      }
      if (!W.length) W.push({ k: 'ward', p: price(30) });
      W.push({ k: R.chance(0.25) ? 'ward' : 'heart', p: price(42) }, { k: 'key', p: price(20) });
      if (used.length) W.push({ k: 'roll', p: price(12) });
      W.forEach((w, i) => G.addObj('d_ware', c.x + (i - (W.length - 1) / 2) * 31, c.y + 12, w, r));
      const q = place(r, c.x + (R.chance(0.5) ? 1 : -1) * Math.min(86, r.w * 8 - 26), c.y - 8, 13);
      G.addObj('d_forge', q.x, q.y, {}, r);
    },
    shrine(r) {
      const c = G.roomCenter(r);
      const PAY = ['blood', 'greed', 'key'];
      const L = R.shuffle(Object.keys(SH).filter(k => k !== 'swap' || G.players.some(p => p.relics.length > 1)));
      const k = [L[0], L.slice(1).find(q => !(PAY.includes(q) && PAY.includes(L[0])))];
      for (const [i, s] of [
        [0, -1],
        [1, 1],
      ]) {
        G.addObj('d_shrine', c.x + s * 38, c.y - 14, { k: k[i], by: ',', n: 0 }, r);
      }
    },
    rest(r) {
      const c = G.roomCenter(r);
      const g = G.newId();
      G.addObj('d_fire', c.x, c.y, { g, by: ',' }, r);
      G.addObj('d_whet', c.x + 46, c.y - 12, { g, by: ',' }, r);
    },
    secret(r) {
      const c = G.roomCenter(r);
      const w = R.i(0, 4);
      const at = (t, s, dx = 0) => G.addObj(t, c.x + dx, c.y - 4, s, r);
      if (w === 0) {
        at('d_chest', { k: 1, t: 2 });
      } else if (w === 1) {
        at('d_chest', { k: 0, t: 1 });
        G.dropLoot(c.x, c.y + 14, { gold: 26 * goldMul(), key: 1 });
      } else if (w === 2) {
        at('d_spring', { by: ',' });
      } else if (w === 3) {
        offer(r, c.x, c.y - 4, 2, 2, { cursed: true, exact: 1 });
      } else {
        at('d_shrine', { k: R.pick(['blood', 'greed', 'glass', 'eye', 'key', 'haste']), by: ',', n: 0 });
      }
    },
    supersecret(r) {
      const c = G.roomCenter(r);
      offer(r, c.x, c.y - 4, 2, 3, { exact: 1 });
      G.dropLoot(c.x, c.y + 14, { gold: 20 * goldMul(), heart: 1, key: 1 });
      for (const d of r.doors) {
        const h = G.floor.rooms[d.to];
        const q = h.doors.find(k => k.to === r.id);
        if (q) {
          G.addObj(
            'd_mote',
            q.x * 16 + (q.dir % 2 ? 16 : 8),
            q.y * 16 + (q.dir % 2 ? 8 : 16),
            { vx: [-1, 0, 1, 0][q.dir], vy: [0, -1, 0, 1][q.dir] },
            h,
          );
        }
      }
    },
    boss() {
      // last setup call hides the floor's lever
      if (!R.chance(0.6)) return;
      const L = G.objs.filter(o => o.type === 'd_pot' && o.room && o.room.type === 'combat');
      if (L.length) {
        const o = R.pick(L);
        G.setObj(o, { lev: 1, v: 3 });
      }
    },
  });
  const ENTER = { combat, elite: eliteRoom, miniboss: miniRoom, boss: bossRoom, puzzle: puzzleRoom };
  const HELLO = { secret: 'You found a secret room!', supersecret: 'That wall was lying to you!' };
  function enter(r, p) {
    r.entered = true;
    const f = ENTER[r.type];
    setState(r, f ? r.state : 'clear', 'roomEnter');
    if (HELLO[r.type]) {
      say(HELLO[r.type]);
      G.castSfx('secret', p.x, p.y);
    }
    if (r.type === 'shop') {
      chat(r, CHAT);
    }
    if (f && r.state !== 'clear') G.start(f(r, p));
  }
  G.on('secretOpen', (x, y) => {
    if (G.isHost()) {
      G.castSfx('secret', x * 16, y * 16);
    }
  });
  /** loitering is noticed: anyone who stays on one spot in a live fight gets a marked, dodgeable strike */
  function loiter(dt) {
    for (const p of G.alive()) {
      const r = G.roomAt(p.x, p.y);
      const o = p.camp || (p.camp = { x: p.x, y: p.y, t: 0 });
      if (
        !r ||
        r.state !== 'active' ||
        r.type === 'puzzle' ||
        G.dist(p.x, p.y, o.x, o.y) > 20 ||
        !G.enemyList.some(e => e.room === r && !(e.spawnT > 0))
      ) {
        o.x = p.x;
        o.y = p.y;
        o.t = 0;
        continue;
      }
      if ((o.t += dt) > 2.4) {
        o.t = 1;
        G.strike({
          team: 'e',
          shape: 'circle',
          x: Math.round(p.x),
          y: Math.round(p.y),
          r: 24,
          delay: 0.85,
          dmg: 1,
          style: 'void',
          color: '#c08aff',
          src: 'standing still',
          sfx: 'explode',
        });
      }
    }
  }
  /** a friend who is in a room that is under way: whoever is outside may travel in to join them, as they may walk in through its shut doors. The one nearest its middle, standing if possible */
  G.friendIn = (p, r) => {
    const m = G.roomCenter(r);
    const k = q => (q.downed ? 1e4 : 0) + G.dist(q.x, q.y, m.x, m.y);
    return G.players.filter(q => q !== p && !q.dead && G.inRoom(r, q.x, q.y, 5)).sort((a, b) => k(a) - k(b))[0] || null;
  };
  /** quick travel from the map: any room somebody has visited, unless you are in a fight; into a fight only if a friend is in it. G.canWarp(p, room) -> true | reason. Call G.warp(p, room) on the player's machine. */
  G.canWarp = (p, r) => {
    if (r && p.local && G.dev.on()) {
      return p.downed || p.dead ? 'Not while down' : G.roomAt(p.x, p.y) === r ? 'You are here' : true;
    }
    if (!r || !r.seen || !(r.visited || r.entered || r.state === 'clear' || r.type === 'start')) {
      return 'Not found yet';
    }
    if (p.downed || p.dead) return 'Not while down';
    const h = G.roomAt(p.x, p.y);
    if (h && h.state === 'active' && h.type !== 'puzzle') return 'Not during a fight';
    if (r.state === 'active' && r.type !== 'puzzle' && h !== r && !G.friendIn(p, r)) {
      return 'That room is sealed';
    }
    if (G.tileAt(p.x, p.y) === T.PIT) return 'Not from here';
    return h === r ? 'You are here' : true;
  };
  G.warp = (p, r) => {
    if (G.canWarp(p, r) === true) G.toHost('warp', p.id, r.id);
  };
  G.rpc.warp = (pid, rid) => {
    const p = G.player(pid);
    const r = G.floor && G.floor.rooms[rid];
    if (!G.isHost() || !p || !r || G.canWarp(p, r) !== true) return;
    const m = G.roomCenter(r);
    const w = r.state === 'active' && r.type !== 'puzzle' && G.friendIn(p, r);
    const q = (w && place(r, w.x, w.y, 6)) || place(r, m.x, m.y + 18, 6);
    if (!q) return;
    const x = Math.round(q.x);
    const y = Math.round(q.y);
    G.castFx('d_poof', p.x, p.y);
    if (p.local) {
      G.rpc.d_tp(p.id, x, y, w ? 1.5 : 0);
    } else {
      G.toOwner(p, 'd_tp', p.id, x, y, w ? 1.5 : 0);
    }
    G.castFx('d_poof', x, y);
    G.castSfx('teleport', x, y);
  };
  G.rpc.warp.guest = (a, pid) => a[0] === pid;
  G.on('roomEnter', r => {
    r.visited = true;
    if (G.floor.seen) G.revealRoom(r);
  }); // found by one, on everybody's map
  G.updateRooms = dt => {
    loiter(dt);
    if (kit.goNext) {
      const f = kit.goNext;
      kit.goNext = null;
      if (f === G.floor && G.state === 'play') {
        G.nextFloor();
        return;
      }
    }
    if (G.state !== 'play') return;
    for (const p of G.alive()) {
      const r = G.roomAt(p.x, p.y);
      if (
        r &&
        !r.entered &&
        ((G.inRoom(r, p.x, p.y, 15) && !(p.dashT > 0)) ||
          (r.data && (r.lin = (r.lin || 0) + dt) > 1.2 && G.inRoom(r, p.x, p.y, 9)))
      ) {
        enter(r, p);
      }
    }
  };
}

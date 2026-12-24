// Rooms — helpers, doors, the party, loot.
// The host drives everything in js/rooms through casts.
'use strict';
{
  const T = G.T;
  const kit = G.kits.rooms;
  const { R } = kit;

  // ============================================================ HELPERS
  const say = (txt, col = '#ffe9a8') => G.cast('d_say', txt, col);
  G.rpc.d_say = (txt, col) => {
    if (G.ui && G.ui.toast) {
      G.ui.toast(txt);
    } else {
      for (const p of G.locals()) G.float(p.x, p.y - 30, txt, col);
    }
  };
  G.rpc.d_state = (rid, st, ev) => {
    const r = G.floor && G.floor.rooms[rid];
    if (!r) return;
    r.state = st;
    if (ev) G.emit(ev, r);
  };
  const setState = (r, st, ev) => G.cast('d_state', r.id, st, ev || 0);
  G.rpc.d_tp = (pid, x, y, safe) => {
    const p = G.player(pid);
    if (!p) return;
    if (p.local) {
      p.x = p.safeX = x;
      p.y = p.safeY = y;
      p.dashT = 0;
      p.kbx = p.kby = 0;
      p.iframes = Math.max(p.iframes, safe || 0.8);
    }
  };
  G.rpc.d_pay = (pid, n) => {
    const p = G.player(pid);
    if (p && p.local) {
      p.hp = Math.max(1, p.hp - n);
      p.flash = 0.2;
      G.fx('hurt', p.x, p.y);
      G.sfx('hurt', p.x, p.y);
    }
  };
  G.rpc.d_unrelic = (pid, id) => {
    const p = G.player(pid);
    if (!p) return;
    const i = p.relics.indexOf(id);
    if (i >= 0) {
      p.relics.splice(i, 1);
      G.recalc(p);
    }
  };
  G.rpc.d_reveal = () => {
    for (const r of G.floor.rooms) G.revealRoom(r);
  };
  G.fxTypes.d_poof = (x, y, o) => {
    G.burst(x, y, 12, [o.color || '#c9a0ff', '#fff'], 60, 0.5);
    G.part({ x, y, shape: 'ring', r0: 2, r1: 18, life: 0.3, col: o.color || '#c9a0ff', size: 2 });
  };
  G.fxTypes.d_shards = (x, y, o) =>
    G.burst(
      x,
      y,
      12,
      [
        ['#c9683f', '#ea9a62', '#8c3f34'],
        ['#4d7f95', '#7fb8c4', '#305270'],
        ['#94633a', '#c08a52', '#5c3622'],
        ['#8a6fa8', '#b9a0d0', '#5a4480'],
      ][o.v || 0],
      75,
      0.55,
      { grav: 150, size: 2 },
    );
  G.fxTypes.d_ray = (x, y, o) => {
    for (let i = 0; i < 20; i++) {
      G.part({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 8,
        vy: -40 - Math.random() * 50,
        life: 0.9,
        col: Math.random() < 0.5 ? '#fff' : o.color || '#ffd86a',
        size: 1 + (Math.random() < 0.3),
      });
    }
    G.part({ x, y, shape: 'ring', r0: 4, r1: 34, life: 0.45, col: o.color || '#ffd86a', size: 2 });
  };
  G.fxTypes.d_drain = (x, y, o) => {
    for (let i = 0; i < 10; i++) {
      const k = i / 10;
      G.part({
        x: G.lerp(x, o.x, k),
        y: G.lerp(y, o.y, k),
        vx: (o.x - x) * 0.6,
        vy: (o.y - y) * 0.6,
        life: 0.35,
        col: '#ff4a6a',
        size: 2,
      });
    }
  };

  const stand = (x, y) => {
    const t = G.tileAt(x, y);
    return t === T.FLOOR || t === T.SPEC || t === T.DOOR;
  };
  /** nearest safe floor to a point (loot never lands in a pit) */
  function ground(x, y) {
    if (stand(x, y)) return { x, y };
    for (let r = 8; r < 200; r += 8) {
      for (let a = 0; a < 12; a++) {
        const X = x + Math.cos(a * 0.5236) * r;
        const Y = y + Math.sin(a * 0.5236) * r;
        if (stand(X, Y)) {
          const q = { x: Math.floor(X / 16) * 16 + 8, y: Math.floor(Y / 16) * 16 + 8 };
          return q;
        }
      }
    }
    return { x, y };
  }
  /** would a solid thing here wall something off? Floods the room with a player-sized body (4px grid), once as it is and once with the thing in place: every door and nearly all the floor must stay connected */
  function sealer(r) {
    const x0 = (r.x - 1) * 16;
    const y0 = (r.y - 1) * 16;
    const W = (r.w + 2) * 4;
    const H = (r.h + 2) * 4;
    const B = 5;
    const free = new Uint8Array(W * H);
    const ok = (x, y) => {
      const t = G.tileAt(x, y);
      return G.walkable(t) || t === T.SHUT;
    };
    const px = i => x0 + (i % W) * 4 + 2;
    const py = i => y0 + ((i / W) | 0) * 4 + 2;
    for (let i = 0; i < W * H; i++) {
      const x = px(i);
      const y = py(i);
      if (ok(x - B, y - B) && ok(x + B, y - B) && ok(x - B, y + B) && ok(x + B, y + B)) free[i] = 1;
    }
    for (const o of G.objs) {
      const d = G.objTypes[o.type];
      if (!d || !d.solid || (typeof d.solid === 'function' && !d.solid(o))) continue;
      const q = (d.r || 8) + B;
      for (let y = Math.max(0, Math.floor((o.y - q - y0) / 4)); y < H && y0 + y * 4 < o.y + q; y++) {
        for (let x = Math.max(0, Math.floor((o.x - q - x0) / 4)); x < W && x0 + x * 4 < o.x + q; x++) {
          if (Math.abs(px(x) - o.x) < q && Math.abs(y0 + y * 4 + 2 - o.y) < q) free[y * W + x] = 0;
        }
      }
    }
    const size = (from, X, Y, q) => {
      const D = new Uint8Array(W * H);
      const Q = [from];
      const cut = i => Math.abs(px(i) - X) < q && Math.abs(py(i) - Y) < q;
      D[from] = 1;
      for (let i = 0; i < Q.length; i++) {
        const k = Q[i];
        const c = k % W;
        for (const n of [c < W - 1 ? k + 1 : -1, c ? k - 1 : -1, k + W, k - W]) {
          if (n >= 0 && n < W * H && free[n] && !D[n] && !cut(n)) {
            D[n] = 1;
            Q.push(n);
          }
        }
      }
      last = D;
      return Q.length;
    };
    let last;
    let main = null;
    let all = 0;
    const base = () => {
      const seen = [];
      for (let i = 0; i < W * H; i += 7) {
        if (free[i] && !seen.some(D => D[i])) {
          const n = size(i, -1e6, 0, 0);
          seen.push(last);
          if (n > all) {
            all = n;
            main = last;
          }
          if (n > W * H * 0.3) break;
        }
      }
    };
    return (X, Y, R) => {
      const q = R + B;
      const cx = Math.floor((X - x0) / 4);
      const cy = Math.floor((Y - y0) / 4);
      const m = Math.ceil(q / 4) + 1;
      let open = true;
      for (let j = -m; j <= m && open; j++) {
        for (let i = -m; i <= m; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) === m && !(cx + i >= 0 && cx + i < W && free[(cy + j) * W + cx + i])) {
            open = false;
            break;
          }
        }
      }
      if (open) return false;
      if (!main) base();
      if (!main || !main[cy * W + cx]) return true; // a clear ring all round can seal nothing
      let own = 0;
      let s = -1;
      const cut = i => Math.abs(px(i) - X) < q && Math.abs(py(i) - Y) < q;
      for (let i = 0; i < W * H; i++) {
        if (main[i]) {
          if (cut(i)) {
            own++;
          } else if (s < 0) s = i;
        }
      }
      if (s < 0) return true;
      const n = size(s, X, Y, q);
      return Math.min(n, all - own - n) > 40;
    };
  }
  /** free place for a solid object inside a room near x,y, off doors and off players, never plugging a way through */
  function place(r, x, y, rad = 9) {
    let seals = null;
    for (let d = 0; d < 260; d += 8) {
      for (let a = 0; a < 16; a++) {
        const X = x + Math.cos(a * 0.3927) * d;
        const Y = y + Math.sin(a * 0.3927) * d;
        if (!G.inRoom(r, X, Y, 14) || G.blocked(X, Y, rad, false) || G.tileAt(X, Y) !== T.FLOOR) continue;
        if (
          r.doors.some(q => G.dist(q.x * 16 + 8, q.y * 16 + 8, X, Y) < 36) ||
          G.players.some(p => !p.dead && G.dist(p.x, p.y, X, Y) < 17) ||
          G.objs.some(o => o.room === r && G.dist(o.x, o.y, X, Y) < 20)
        ) {
          continue;
        }
        if ((seals = seals || sealer(r))(X, Y, rad)) continue;
        return { x: X, y: Y };
      }
    }
    return ground(x, y);
  }
  /** random spawn point: safe floor, away from players */
  function spot(r, minD = 70, rad = 8) {
    let s;
    for (let i = 0; i < 24; i++) {
      s = G.freeSpot(r, minD, rad);
      if (stand(s.x, s.y)) return s;
    }
    return ground(s.x, s.y);
  }
  const alive = r =>
    G.enemyList.filter(e => !e.dead && !(G.enemies[e.type] || {}).noCount && (e.room === r || G.inRoom(r, e.x, e.y)));
  const has = (s, p) => s.indexOf(',' + p.id + ',') >= 0;
  const everyone = s => G.players.every(p => p.dead || has(s, p));

  // ---------- doors & party
  function lock(r) {
    for (const d of r.doors) {
      for (const [x, y] of G.doorTiles(d)) {
        const t = G.tile(x, y);
        if (t === T.DOOR || (d.secret && t === T.FLOOR)) G.setTile(x, y, T.SHUT);
      }
    }
    G.castSfx('doorLock', (r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16);
  }
  function unlock(r) {
    for (const d of r.doors) {
      for (const [x, y] of G.doorTiles(d)) {
        if (G.tile(x, y) === T.SHUT) G.setTile(x, y, T.DOOR);
      }
    }
    G.castSfx('door', (r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16);
  }
  /** whoever has stepped in is walked clear of the closing door; anyone still outside is left where they are, and may come in when they like (G.heldIn) */
  function clearDoors(r) {
    for (const p of G.players) {
      if (p.dead || !G.inRoom(r, p.x, p.y)) continue;
      for (const d of r.doors) {
        const X = d.x * 16 + 8;
        const Y = d.y * 16 + 8;
        if (Math.abs(p.x - X) > 30 || Math.abs(p.y - Y) > 30 || G.inRoom(r, p.x, p.y, 7)) continue;
        const q = {
          x: G.clamp(p.x, r.x * 16 + 12, (r.x + r.w) * 16 - 12),
          y: G.clamp(p.y, r.y * 16 + 12, (r.y + r.h) * 16 - 12),
        };
        if (p.local) {
          G.rpc.d_slide(p.id, q.x, q.y);
        } else {
          G.toOwner(p, 'd_slide', p.id, Math.round(q.x), Math.round(q.y));
        }
        break;
      }
    }
  }
  G.rpc.d_slide = (id, x, y) => {
    const p = G.player(id);
    if (p && p.local) p.slide = { x, y, t: 0.22 };
  };
  /** the doors only ever close on somebody: step back out while they swing and they wait, open, until someone comes in again */
  const someIn = (r, m) => G.players.some(p => !p.dead && !p.downed && G.inRoom(r, p.x, p.y, m));
  function* seal(r) {
    setState(r, 'active', 'roomLock');
    do {
      while (!someIn(r, 9)) yield 0.05;
      clearDoors(r);
      yield 0.24;
    } while (!someIn(r, 5));
    lock(r);
    yield 0.3;
  }
  function open(r) {
    G.cast('clr', Math.round((r.x + r.w / 2) * 16), Math.round((r.y + r.h / 2) * 16), 420);
    for (const e of G.enemyList.slice()) {
      if (e.room === r && !e.dead) G.killEnemy(e, 0);
    }
    unlock(r);
    setState(r, 'clear', 'roomClear');
    G.castSfx('unlock', (r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16);
  }

  // ============================================================ LOOT
  /** scatter pickups: {gold, heart, key, ward, life(s, coins vanish)} */
  G.dropLoot = (x, y, { gold = 0, heart = 0, key = 0, ward = 0, life = 0 } = {}) => {
    if (!G.isHost()) return;
    const g = ground(x, y);
    const out = (t, s) => {
      let q = g;
      for (let i = 0; i < 8; i++) {
        const a = R.range(0, 6.283);
        const d = R.range(8, 24);
        const X = g.x + Math.cos(a) * d;
        const Y = g.y + Math.sin(a) * d;
        if (stand(X, Y) && !G.blocked(X, Y, 3, false)) {
          q = { x: X, y: Y };
          break;
        }
      }
      G.addObj(t, q.x, q.y, { ...s, fx: Math.round(g.x), fy: Math.round(g.y) }, G.roomAt(q.x, q.y));
    };
    gold = Math.round(gold);
    let n = 0;
    while (gold > 0 && n++ < 14) {
      const v = gold >= 40 ? 10 : gold >= 8 ? 5 : 1;
      gold -= v;
      out('d_coin', life ? { v, l: life } : { v });
    }
    if (gold > 0) out('d_coin', { v: gold });
    for (let i = 0; i < heart; i++) out('d_heart', {});
    for (let i = 0; i < key; i++) out('d_key', {});
    for (let i = 0; i < ward; i++) out('d_ward', {});
  };
  G.rpc.d_pick = (id, pid, k, v) => {
    const o = G.obj(id);
    const p = G.player(pid);
    if (o && p) {
      const x = o.dx;
      const y = o.dy;
      G.part({
        x,
        y,
        life: 0.22,
        shape: 'fn',
        fn: (c, q) => {
          const t = q.t / q.life;
          G.draw(
            c,
            k === 'd_coin' && v >= 5 ? 'd_coin5' : k,
            q.t * 10,
            G.lerp(x, p.x, t * t),
            G.lerp(y - 4, p.y - 6, t * t),
          );
        },
      });
    }
    G.objs = G.objs.filter(q => q.id !== id);
    if (k === 'd_coin') G.rpc.gold(v, pid);
    if (k === 'd_key') G.rpc.keys(1);
    if (p) {
      G.sfx({ d_coin: 'coin', d_key: 'key', d_heart: 'heart', d_ward: 'shield' }[k], p.x, p.y);
      if (p.local) {
        if (k === 'd_coin') {
          if (v > 1) G.float(p.x, p.y - 16, '+' + v, '#ffd84a');
        } else if (k === 'd_key') G.float(p.x, p.y - 16, '+KEY', '#ffe07a');
      }
    }
  };
  const pickup = (type, o) =>
    (G.objTypes[type] = {
      r: 7,
      ...o,
      init(q) {
        if (q.s.fx != null) {
          q.dx = q.s.fx;
          q.dy = q.s.fy;
        }
      },
      update(q) {
        if (q.s.l && q.t > q.s.l) return G.delObj(q);
        if (q.t < 0.45) return;
        let b = null;
        let bd = 1e9;
        const vac = type === 'd_coin' && q.t > 0.9 && q.room && q.room.state === 'clear';
        for (const p of G.players) {
          if (p.downed || p.dead || !o.want(p)) continue;
          const d = G.dist(p.x, p.y, q.x, q.y);
          const m = type === 'd_coin' || type === 'd_key' ? p.stats.magnet || 36 : 14;
          if ((d < m || (vac && G.roomAt(p.x, p.y) === q.room)) && d < bd) {
            bd = d;
            b = p;
          }
        }
        if (b) {
          if (o.got) o.got(b, q);
          G.cast('d_pick', q.id, b.id, type, q.s.v || 0);
        }
      },
      draw(c, q) {
        const hop = Math.max(0, Math.sin(Math.min(1, q.t / 0.45) * Math.PI)) * 12;
        const bob = q.t > 0.45 ? Math.sin(q.t * 4) * 1.5 : 0;
        if (q.s.l && q.t > q.s.l - 1.6 && G.frame % 8 < 4) return;
        c.fillStyle = 'rgba(0,0,0,.35)';
        c.fillRect(Math.round(q.dx) - 3, Math.round(q.dy) + 3, 6, 2);
        const n = type === 'd_coin' && q.s.v >= 5 ? 'd_coin5' : type;
        G.draw(c, n, type === 'd_coin' ? q.t * 8 + q.id : 0, q.dx, q.dy - 3 - hop - bob);
        if (type !== 'd_coin' && (G.frame + q.id * 7) % 90 < 6) {
          c.fillStyle = '#fff';
          c.fillRect(Math.round(q.dx) - 2, Math.round(q.dy) - 7, 1, 3);
          c.fillRect(Math.round(q.dx) - 3, Math.round(q.dy) - 6, 3, 1);
        }
      },
      light: 14,
    });
  pickup('d_coin', { want: () => true });
  pickup('d_key', { want: () => true });
  pickup('d_heart', { want: p => p.hp < p.maxHp, got: p => G.healPlayer(p, 2) });
  pickup('d_ward', { want: p => (p.shield || 0) < 4, got: p => G.shieldPlayer(p, 2) });

  // used by the other files of this group
  Object.assign(kit, { say, setState, stand, ground, place, spot, alive, has, everyone, unlock, seal, open });
}

// playbot.js — injected into the page by tools/playtest.mjs. A navigating, imperfect bot that plays whole runs in fast-forward.
'use strict';
{
  const SK = {
    // react: s before a new bullet/strike is noticed; miss: share of bullets never noticed; aim: rad error; think: s between decisions; slip: chance a decision is wasted; dash: chance to dash out of trouble
    walk: { react: 0.22, miss: 0.03, aim: 0.05, think: 0.1, slip: 0.06, dash: 0, hor: 0.7, att: 7, err: 0.08 },
    stroll: { react: 9, miss: 1, aim: 0.05, think: 0.1, slip: 0, dash: 0, hor: 0.3, att: 0, err: 0 }, // never dash; stroll ignores attacks altogether
    sloppy: { react: 0.42, miss: 0.22, aim: 0.14, think: 0.27, slip: 0.38, dash: 0.3, hor: 0.45, att: 3, err: 0.26 },
    decent: { react: 0.26, miss: 0.06, aim: 0.08, think: 0.15, slip: 0.15, dash: 0.6, hor: 0.6, att: 5, err: 0.13 },
    expert: { react: 0.13, miss: 0, aim: 0.03, think: 0.06, slip: 0, dash: 0, hor: 0.85, att: 40, err: 0 },
    good: { react: 0.19, miss: 0.02, aim: 0.05, think: 0.1, slip: 0.06, dash: 0.8, hor: 0.75, att: 9, err: 0.07 },
  };
  let C, L, F, R;
  let ST = {};
  let prog;
  let B = {};
  let T, cur;
  let hist = [];
  let goalT = 0;
  let plan = null;
  let bossT = null;
  let roomT = {};
  let prevHp = {};
  const has = (s, p) => (s || '').includes(',' + p.id + ',');
  const log = (...a) => {
    if (L.log.length < 200) {
      L.log.push('[' + G.run.time.toFixed(0) + 's f' + G.run.floorN + '] ' + a.join(' '));
    }
  };
  function newFloor(f) {
    if (!L) return;
    F = {
      earned: 0,
      n: f.n,
      theme: f.theme.id,
      t0: G.run.time,
      t: 0,
      dmg: {},
      taken: 0,
      heals: 0,
      rooms: {},
      relics: 0,
      gold: 0,
      boss: null,
      bossT: 0,
      bossHp: 0,
      down: 0,
      phx: 0,
      maxB: 0,
      stuck: 0,
    };
    L.floors.push(F);
    plan = null;
    ST = { done: new Set(), skip: new Set(), roomsT: G.run.time };
    prog = null;
    bossT = null;
  }
  G.on('floor', newFloor);
  G.on('playerHurt', (p, src) => {
    if (!F) return;
    const h = prevHp[p.id];
    const d = h == null ? 1 : Math.max(0, h - (p.hp + (p.shield || 0)));
    prevHp[p.id] = p.hp + (p.shield || 0);
    if (!d) return;
    src = String(src);
    F.dmg[src] = Math.round(((F.dmg[src] || 0) + d) * 10) / 10;
    F.taken += d;
  });
  G.on('down', p => {
    if (F) {
      F.down++;
      L.lastSrc = p.lastSrc;
    }
  });
  G.on('phoenix', () => {
    if (F) F.phx++;
  });
  G.on('relic', (p, id) => {
    if (F) {
      F.relics++;
      const r = G.roomAt(p.x, p.y);
      const k = (r ? r.type : 'corr') + (r && r.data.variant ? '*' : '');
      F.src = F.src || {};
      F.src[k] = (F.src[k] || 0) + 1;
      (L.relics[p.id] = L.relics[p.id] || []).push(id);
    }
  });
  G.on('roomLock', r => {
    if (F) roomT[r.id] = G.run.time;
    roomT['t' + r.id] = F ? F.taken : 0;
  });
  G.on('roomClear', r => {
    if (F && roomT[r.id] != null && r.type !== 'boss') {
      (F.rooms[r.type] = F.rooms[r.type] || []).push(
        Math.round(G.run.time - roomT[r.id]) +
          (r.data.variant ? r.data.variant[0] : '') +
          (r.type === 'elite' ? '(-' + (F.taken - (roomT['t' + r.id] || 0)) + ')' : ''),
      );
      delete roomT[r.id];
    }
  });
  G.on('bossStart', e => {
    if (F) {
      F.boss = e.type;
      F.bossHp = e.maxHp;
      bossT = G.run.time;
      F.hpIn = G.players.map(p => p.hp + '/' + p.maxHp).join(' ');
      F.relicsIn = G.players.map(p => p.relics.length).join(',');
      L.dealt0 = G.players.reduce((s, p) => s + p.dealt, 0);
    }
  });
  G.on('kill', k => {
    if (F && k.boss && bossT != null && k.type === F.boss) {
      F.bossT = Math.round(G.run.time - bossT);
      F.bossDmg = Math.round(F.taken - (F.takenAtBoss || 0));
    }
  });
  // ---------- navigation
  const DX = [1, 0, -1, 0, 1, -1, -1, 1];
  const DY = [0, 1, 0, -1, 1, 1, -1, -1];
  const HOT = { forge: 1 };
  let gridAt = -1;
  let grid = null;
  function buildGrid() {
    const f = G.floor;
    const n = f.w * f.h;
    grid = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const t = f.tiles[i];
      const il =
        t === 7 && !(G.locals()[0] && (G.roomAt(G.locals()[0].x, G.locals()[0].y) || {}).type === 'supersecret');
      if (il) {
        grid[i] = 0;
        continue;
      }
      grid[i] = t === 5 || (t === 10 && HOT[f.theme.id]) ? 2 : t === 9 ? 3 : G.walkable(t) ? 1 : 0;
    }
    for (const o of G.objs) {
      const d = G.objTypes[o.type];
      if (!d || !d.solid || (typeof d.solid === 'function' && !d.solid(o))) continue;
      const q = (d.r || 8) + 4.5;
      for (let y = Math.floor((o.y - q) / 16); y <= Math.floor((o.y + q) / 16); y++) {
        for (let x = Math.floor((o.x - q) / 16); x <= Math.floor((o.x + q) / 16); x++) {
          if (
            Math.abs(x * 16 + 8 - o.x) < q &&
            Math.abs(y * 16 + 8 - o.y) < q &&
            x >= 0 &&
            y >= 0 &&
            x < f.w &&
            y < f.h
          ) {
            grid[y * f.w + x] = 0;
          }
        }
      }
    }
    gridAt = G.frame;
  }
  function field(x, y, near = 1, haz = false, inn = false) {
    // inn: also through shut doors, which let you in but not out
    // distance field towards a world point; near: accept tiles within this many tiles of it as goals
    if (G.frame - gridAt > 20 || !grid) buildGrid();
    const f = G.floor;
    const D = new Int32Array(f.w * f.h).fill(-1);
    const Q = [];
    const tx = Math.floor(x / 16);
    const ty = Math.floor(y / 16);
    let k = ty * f.w + tx;
    if (grid[k]) {
      D[k] = 0;
      Q.push(k);
    } else {
      for (let r = 1; r <= near + 1 && !Q.length; r++) {
        for (let j = -r; j <= r; j++) {
          for (let i = -r; i <= r; i++) {
            const q = (ty + j) * f.w + tx + i;
            if (grid[q] === 1 && D[q] < 0) {
              D[q] = 0;
              Q.push(q);
            }
          }
        }
      }
    }
    for (let i = 0; i < Q.length; i++) {
      const c = Q[i];
      for (let d = 0; d < 4; d++) {
        const n = c + DX[d] + DY[d] * f.w;
        if (D[n] < 0 && (grid[n] === 1 || (haz && grid[n] === 2) || (inn && grid[n]))) {
          D[n] = D[c] + 1;
          Q.push(n);
        }
      }
    }
    return D;
  }
  function follow(p, D) {
    const f = G.floor;
    const x = Math.floor(p.x / 16);
    const y = Math.floor(p.y / 16);
    let b = null;
    let bv = 1e9;
    const at = (i, j) => {
      const v = D[(y + j) * f.w + x + i];
      return v == null ? -1 : v;
    };
    for (let d = 0; d < 8; d++) {
      const v = at(DX[d], DY[d]);
      if (v < 0 || (d > 3 && (at(DX[d], 0) < 0 || at(0, DY[d]) < 0))) continue;
      if (v + (d > 3 ? 0.3 : 0) < bv) {
        bv = v + (d > 3 ? 0.3 : 0);
        b = d;
      }
    }
    const here = at(0, 0);
    if (here === 0) return null;
    if (b == null) return undefined;
    if (here > 0 && bv > here) return null;
    return Math.atan2((y + DY[b]) * 16 + 8 - p.y, (x + DX[b]) * 16 + 8 - p.x);
  }
  const reach = (p, D) => {
    const f = G.floor;
    const x = Math.floor(p.x / 16);
    const y = Math.floor(p.y / 16);
    let b = 1e9;
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        const v = D[(y + j) * f.w + x + i];
        if (v >= 0 && v < b) b = v;
      }
    }
    return b;
  };
  // ---------- fighting
  const unseen = (b, s) => {
    if (b._u == null) b._u = R.f();
    return b._u < s.miss;
  };
  const enemyVel = new Map();
  function danger(p, dir, s, look) {
    // cost of walking in dir for ~hor seconds
    const K = G.tempo ? G.tempo() : 1;
    const sp = p.stats.speed * (p.slowMul || 1);
    let c = 0;
    const vx = dir == null ? 0 : Math.cos(dir) * sp;
    const vy = dir == null ? 0 : Math.sin(dir) * sp;
    for (let t = 0.1; t <= s.hor; t += 0.1) {
      const x = p.x + vx * Math.min(t, 0.45);
      const y = p.y + vy * Math.min(t, 0.45);
      const w = 1.2 - t;
      if (t < 0.32 && dir != null) {
        const tl = G.tileAt(x, y);
        if (G.blocked(x, y, 4, false)) {
          c += 4 * w;
        } else if (tl === 5 || (tl === 10 && HOT[G.floor.theme.id])) c += 6 * w;
      }
      for (const b of look.b) {
        const bx = b.x + b.vx * t * K;
        const by = b.y + b.vy * t * K;
        const d = Math.hypot(bx - x, by - y + 3);
        const r = b.r + p.hitR + 2.5;
        if (d < r) {
          c += 12 * w;
        } else if (d < r + 7) c += 1.6 * w;
      }
      for (const q of look.s) {
        const t1 = (q.delay - q.t) / (q.dmg > 1 || q.delay >= 1 ? 1 : K);
        if (t >= t1 - 0.15 && t <= t1 + q.active + 0.1 && G.inStrike(q, x, y, 5)) {
          c += (q.dmg ? 11 : 2) * w;
        } else if (t1 > 0 && t1 < 1.2 && t > s.hor - 0.1 && G.inStrike(q, x, y, 5)) c += 4;
      }
      if (G.threats && (t < 0.35 || t > 0.45)) {
        for (const T of G.threats) {
          if (
            T(
              { x, y, id: p.id, hitR: p.hitR, iframes: 0, dashT: 0, local: true, r: 5, _dsh: 1, safeX: x, safeY: y },
              t,
              s.react,
            )
          ) {
            c += 13 * w;
            break;
          }
        }
      }
      for (const e of look.e) {
        const d = Math.hypot(e.x + e.vx * t - x, e.y + e.vy * t - y);
        if (d < e.tr + (look.m ? 3 : 6)) {
          c += 8 * w;
        } else if (!look.m && d < e.tr + 16) c += 1.2 * w;
      }
    }
    return c;
  }
  function pickTarget(p, b, room) {
    let best = null;
    let bs = 1e9;
    for (const e of G.enemyList) {
      if (e.dead || e.flags & 32 || e.spawnT > 0) continue;
      if (room && e.room !== room && !G.inRoom(room, e.x, e.y, -30)) continue;
      const d = G.dist(p.x, p.y, e.x, e.y);
      let s = d;
      if (e.flags & 16) s += 400;
      if (G.enemies[e.type].hp >= 900 && !G.enemies[e.type].boss && e.type !== 'storm_fist') s += 300;
      if (!G.los(p.x, p.y, e.x, e.y)) s += 90;
      if (e.id === b.tgt) s -= 35;
      if (s < bs) {
        bs = s;
        best = e;
      }
    }
    if (best) b.tgt = best.id;
    return best;
  }
  function fight(p, b, s, dt, room, want) {
    const I = p.input;
    const e = pickTarget(p, b, room);
    const cls = G.classes[p.cls];
    I.use = false;
    // aim: chases the true angle with lag and wobble
    b.wob = (b.wob || 0) + (R.f() - 0.5) * s.aim * 0.9;
    b.wob *= 0.955;
    if (e) {
      const a = G.ang(p.x, p.y - 4, e.x, e.y) + b.wob;
      b.aim = b.aim == null ? a : G.turn(b.aim, a, 9 * dt);
      I.aim = b.aim;
    }
    const D = e ? G.dist(p.x, p.y, e.x, e.y) - e.r * 0.6 : 999;
    const sight = e && G.los(p.x, p.y, e.x, e.y);
    const rg = cls.botRange || 90;
    const aimOk = e && Math.abs(G.angDiff(I.aim, G.ang(p.x, p.y - 4, e.x, e.y))) < 0.5;
    I.fire = !!e && sight && aimOk && D < Math.max(rg * 1.9, 50);
    if (p.cls === 'warden' || p.cls === 'gravedigger') I.fire = !!e && D < 46;
    if (p.cls === 'shade' && !(p.meta.load || {}).fire) I.fire = !!e && D < 40;
    I.alt = !!e && sight && (aimOk || p.charge > 0) && G.wantAlt(p, D);
    if (p.cls === 'falconer' && I.fire && p.data.draw >= 0.46 && b.tshot == null) {
      b.tshot = R.f() < (s === SK.good ? 0.7 : 0.4) ? 1 : 0;
    }
    if (p.cls === 'falconer') {
      if (b.tshot === 1) {
        I.fire = false;
        b.tshot = null;
      } else if (!(p.data.draw >= 0.4)) b.tshot = null;
    }
    // abilities: noticed a moment after they come up
    for (const k of ['a1', 'a2', 'ult']) {
      I[k] = false;
      const rdy = k === 'ult' ? p.ult >= 100 : p.cd[k] <= 0;
      if (!rdy) {
        b['w' + k] = R.range(0.25, G.kit(p, k).minor ? 0.7 : 1.6);
        continue;
      }
      if (cls.botOk && !cls.botOk(p, k)) continue;
      if (!e || !sight) continue;
      b['w' + k] -= dt;
      const close =
        p.cls === 'tinker' || p.cls === 'falconer' || p.cls === 'gravedigger'
          ? D < 150
          : p.cls === 'warden' && k === 'a2'
            ? D < 80
            : D < Math.max(60, rg + 25);
      if (k === 'ult' ? !(G.enemies[e.type].boss || G.enemyList.length > 2 || p.hp < p.maxHp * 0.4) : false) {
        continue;
      }
      if (b['w' + k] <= 0 && close) {
        I[k] = true;
        b['w' + k] = 0.3;
      }
    }
    I.dash = false;
    if (p.rooted) {
      b.mash = (b.mash || 0) - dt;
      I.dash = b.mash <= 0;
      if (I.dash) b.mash = s.think * 1.6;
      return;
    }
    b.th -= dt;
    if (b.th > 0) {
      return;
    }
    b.th = s.think * R.range(0.8, 1.3);
    if (R.f() < s.slip) return;
    const look = { b: [], s: [], e: [], m: rg < 45 };
    for (const q of G.bullets) {
      if (q.team === 'e' && q.life > 0) {
        if (
          q.delay > 0.6 ||
          (q.t + (q.delay > 0 ? 0.3 : 0) < s.react && !(q.t > 0 && G.dist(q.x, q.y, p.x, p.y) < 14))
        ) {
          if (q.t < s.react) continue;
        }
        const d = G.dist(q.x, q.y, p.x, p.y);
        if (d > 130 || unseen(q, s)) continue;
        if (q._e == null) q._e = (R.f() + R.f() - 1) * s.err * 1.6;
        look.b.push({ d, x: q.x, y: q.y, vx: Math.cos(q.a + q._e) * q.s, vy: Math.sin(q.a + q._e) * q.s, r: q.r });
      }
    } // attention: only the few nearest are really tracked
    look.b.sort((a, c) => a.d - c.d);
    look.b.length = Math.min(look.b.length, s.att);
    for (const q of G.strikes) {
      if (
        q.team === 'e' &&
        (q.dmg || q.slowMul) &&
        q.t > s.react &&
        q.t < q.delay + q.active &&
        !unseen(q, { miss: s.miss * 0.4 })
      ) {
        look.s.push(q);
      }
    }
    for (const q of G.enemyList) {
      const d = G.enemies[q.type];
      if (q.dead || (typeof d.touch === 'function' ? d.touch(q) : d.touch) === 0 || q.flags & 32 || q.spawnT > 0) {
        continue;
      }
      const v = enemyVel.get(q.id) || { vx: 0, vy: 0 };
      if (G.dist(q.x, q.y, p.x, p.y) < 110) {
        look.e.push({ x: q.x, y: q.y, vx: v.vx, vy: v.vy, tr: q.r * 0.75 + p.hitR + 1 });
      }
    }
    // where we would like to be
    let wx = 0;
    let wy = 0;
    if (want) {
      const a =
        G.dist(p.x, p.y, want.x, want.y) > 14
          ? (follow(p, field(want.x, want.y)) ?? G.ang(p.x, p.y, want.x, want.y))
          : null;
      if (a != null) {
        wx = Math.cos(a) * 1.6;
        wy = Math.sin(a) * 1.6;
      }
    } else if (e) {
      b.sd = b.sd || (R.f() < 0.5 ? 1 : -1);
      if (R.f() < 0.06) b.sd *= -1;
      const a = G.ang(p.x, p.y, e.x, e.y);
      if (!sight || D > rg * 1.35) {
        let q = follow(p, field(e.x, e.y, 2));
        if (q == null) q = a;
        wx = Math.cos(q);
        wy = Math.sin(q);
      } else {
        const k = D < rg * 0.7 ? -1 : D > rg * 1.05 ? 0.6 : 0;
        wx = Math.cos(a) * k + Math.cos(a + 1.57) * b.sd * 0.7;
        wy = Math.sin(a) * k + Math.sin(a + 1.57) * b.sd * 0.7;
      }
    }
    let best = null;
    let bc = 1e9;
    let stay = 0;
    for (let i = -1; i < 12; i++) {
      const d = i < 0 ? null : (i * Math.PI) / 6;
      let c = danger(p, d, s, look);
      if (i < 0) stay = c;
      c -= d == null ? 0 : (Math.cos(d) * wx + Math.sin(d) * wy) * 1.5;
      c += R.f() * 0.5;
      if (c < bc) {
        bc = c;
        best = d;
      }
    }
    I.mx = best == null ? 0 : Math.cos(best);
    I.my = best == null ? 0 : Math.sin(best);
    if (Math.min(bc, stay) > 9 && p.dashCdT <= 0 && R.f() < s.dash) I.dash = true;
  }
  // ---------- what to do next (leader)
  const okObj = (o, p) => {
    const s = o.s;
    switch (o.type) {
      case 'd_infuse':
        return !s.end && !has(s.got, p);
      case 'd_forge':
        return (
          Object.values(G.fusions).some(f => !p.relics.includes(f.id) && f.from.every(q => p.relics.includes(q))) &&
          p.gold > 90
        );
      case 'd_ped':
        return !s.end && !has(s.got, p);
      case 'd_chest':
        return !s.o && (s.k !== 2 || G.run.keys > 0);
      case 'd_heart':
        return p.hp < p.maxHp;
      case 'd_ward':
        return p.shield < 4;
      case 'd_key':
        return true;
      case 'd_coin':
        return o.t > 1;
      case 'd_fire':
        return p.hp < p.maxHp * 0.65 && !has(s.by, p);
      case 'd_whet':
        return p.hp >= p.maxHp * 0.65 && !has(s.by, p);
      case 'd_spring':
        return !has(s.by, p);
      case 's_echo':
        return false;
      case 'd_lever':
        return !s.on;
      case 'd_shrine': {
        const k = G.shrines[s.k];
        if (k.per ? has(s.by, p) : s.n >= k.n) return false;
        if (k.can && k.can(p, o)) return false;
        const h = p.hp / p.maxHp;
        return {
          blood: p.hp > 5,
          greed: p.gold > 60,
          war: h > 0.7,
          coin: false,
          glass: h > 0.8 && p.maxHp > 9,
          stone: true,
          swap: false,
          eye: false,
          wrath: h < 0.5,
          key: true,
          haste: h > 0.7,
        }[s.k];
      }
      case 'd_ware':
        return (
          !s.sold &&
          p.gold >= s.p &&
          (s.k === 'heart' ? p.hp <= p.maxHp - 3 : s.k === 'relic' ? true : s.k === 'ward' ? p.shield < 1 : false)
        );
    }
    return false;
  };
  const RANK = { common: 1, rare: 2, epic: 3, cursed: 1.2 };
  function objGoal(p) {
    const r = G.roomAt(p.x, p.y);
    let b = null;
    let bs = 1e9;
    for (const o of G.objs) {
      if (B[p.id].skip.has(o.id) || !okObj(o, p)) continue;
      const hr = G.roomAt(o.x, o.y);
      if (hr && hr.state !== 'clear') continue;
      let s = G.dist(p.x, p.y, o.x, o.y);
      if (hr !== r) {
        if (/^d_(coin|key)$/.test(o.type) || (s > 400 && !/chest|heart|ped|infuse|forge/.test(o.type))) {
          continue;
        }
        s += 250;
      }
      if (o.type === 'd_ped' || o.s.k === 'relic') {
        if (o.pr == null) o.pr = R.f();
        s += 200 - 60 * (RANK[(G.relics[o.s.rel] || {}).rarity] || 0) - 30 * o.pr;
      }
      if (s < bs) {
        bs = s;
        b = o;
      }
    }
    return b;
  }
  function nextRoom(p) {
    const f = G.floor;
    let D = field(p.x, p.y, 1);
    const late = { shop: 1, rest: 1, boss: 2 };
    let b = null;
    let bs = 1e9;
    for (let pass = 0; pass < 2 && !b; pass++) {
      if (pass) D = field(p.x, p.y, 1, true);
      for (const r of f.rooms) {
        if (r.entered || ST.skip.has(r.id)) continue;
        let d = -1;
        for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
          for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
            const v = D[y * f.w + x];
            if (v >= 0 && (d < 0 || v < d)) d = v;
          }
        }
        if (d < 0) {
          if (!/secret/.test(r.type) && !ST.un) ST.un = r;
          continue;
        }
        const s = d + (late[r.type] || 0) * 2000;
        if (s < bs) {
          bs = s;
          b = r;
        }
      }
    }
    return b;
  }
  function explore(p, b, s, dt) {
    const I = p.input;
    I.fire = I.alt = I.a1 = I.a2 = I.ult = I.dash = I.use = false;
    I.mx = I.my = 0;
    const r = G.roomAt(p.x, p.y);
    if (r && r.type === 'puzzle' && r.state === 'active' && !r.data.sealed && !r.data.solved) {
      b.pz = (b.pz || 0) + dt;
      ST.wait = true;
      if (b.pz > C.puzzle) {
        b.pz = 0;
        (F.puz = F.puz || []).push(r.data.puzzle);
        G.puzzleSolved(r);
      }
      return;
    }
    b.pz = 0;
    b.th -= dt;
    if (b.th > 0 && b.keep) {
      Object.assign(I, b.keep);
    } else {
      b.th = 0.1;
      const o = objGoal(p);
      let g = null;
      let use = false;
      if (o) {
        g = o;
        if (b.go !== o.id) {
          b.go = o.id;
          b.goT = G.time;
        }
        if (G.time - b.goT > 14) {
          b.skip.add(o.id);
          log('gave up on object', o.type, JSON.stringify(o.s).slice(0, 80), 'room', G.roomAt(o.x, o.y)?.type);
        }
        use = !!G.objTypes[o.type].use;
      } else {
        const q = nextRoom(p);
        if (q) {
          g = G.roomCenter(q);
          g.room = q;
          if (ST.q !== q) {
            ST.q = q;
            ST.qT = G.time;
          }
          ST.un = null;
        } else {
          const po = G.objs.find(o => o.type === 'd_portal');
          if (po) {
            g = po;
          } else {
            ST.none = (ST.none || 0) + 0.1;
          }
        }
      }
      if (g) {
        const d = G.dist(p.x, p.y, g.x, g.y);
        if (use && p.near && p.near.id === g.id) {
          I.use = !p.prev.use;
          if (I.use) b.used = (b.used || 0) + 1;
        } else if (o && d <= 5) {
          // standing on it and nothing happens: it is not for us
          b.idle = (b.idle || 0) + 0.1;
          if (b.idle > 2) {
            b.idle = 0;
            b.skip.add(o.id);
          }
        } else if (d > (g.type === 'd_portal' ? 8 : 5)) {
          b.idle = 0;
          let a = follow(p, field(g.x, g.y, g.room ? 14 : use ? 2 : 1));
          if (a === undefined) a = follow(p, field(g.x, g.y, g.room ? 14 : 2, true));
          if (a == null) a = G.ang(p.x, p.y, g.x, g.y);
          I.mx = Math.cos(a);
          I.my = Math.sin(a);
        }
        b.keep = { mx: I.mx, my: I.my };
      } else {
        b.keep = null;
      }
    }
    if (I.mx || I.my) I.aim = Math.atan2(I.my, I.mx); // un-wedge
    b.mv = (b.mv || 0) + dt;
    if (b.mv > 0.5) {
      const d = G.dist(p.x, p.y, b.lx || 0, b.ly || 0);
      b.lx = p.x;
      b.ly = p.y;
      b.mv = 0;
      if (d < 4 && (I.mx || I.my)) {
        b.wedge = (b.wedge || 0) + 1;
        if (b.wedge > 2) {
          b.th = 0.4;
          const a = R.f() * 6.28;
          b.keep = { mx: Math.cos(a), my: Math.sin(a) };
          if (b.wedge > 5) I.dash = true;
        }
      } else {
        b.wedge = 0;
      }
    }
  }
  function brain(p, dt) {
    const b = B[p.id] || (B[p.id] = { th: 0, skip: new Set() });
    const I = p.input;
    const s = C.sk;
    if (p.downed || p.dead) {
      I.mx = I.my = 0;
      I.fire = I.alt = false;
      return;
    }
    // the others are locked in a fight: go and join them
    const mate = !G.heldIn(p) && G.alive().find(q => G.heldIn(q));
    if (mate) {
      I.fire = I.alt = I.a1 = I.a2 = I.ult = I.dash = I.use = false;
      const a = follow(p, field(mate.x, mate.y, 2, false, true)) ?? G.ang(p.x, p.y, mate.x, mate.y);
      I.mx = Math.cos(a);
      I.my = Math.sin(a);
      return;
    }
    const r = G.roomAt(p.x, p.y);
    const lead = G.alive()[0];
    const hot =
      (r && r.state === 'active' && (r.type !== 'puzzle' || r.data.sealed)) ||
      G.enemyList.some(e => !e.dead && G.dist(e.x, e.y, p.x, p.y) < 200);
    if (hot) {
      const hurt = G.players.find(q => q !== p && q.downed && !q.dead);
      let want = null;
      if (hurt) {
        const near = G.alive().reduce(
          (a, q) => (G.dist(q.x, q.y, hurt.x, hurt.y) < G.dist(a.x, a.y, hurt.x, hurt.y) ? q : a),
          p,
        );
        if (near === p) want = hurt;
      }
      if (!want && r) {
        let bd = 70;
        for (const o of G.objs) {
          if (o.type === 'd_heart' && p.hp < p.maxHp - 1) {
            const d = G.dist(o.x, o.y, p.x, p.y);
            if (d < bd) {
              bd = d;
              want = o;
            }
          }
        }
        if (!want) {
          const dk = G.objs.find(o => o.type === 'd_dark' && o.room === r);
          if (dk && G.dist(p.x, p.y, dk.s.lx, dk.s.ly) > dk.s.r * 0.7) want = { x: dk.s.lx, y: dk.s.ly };
        }
      }
      fight(p, b, s, dt, r && r.state === 'active' ? r : null, want);
      if (want === hurt && hurt && G.dist(p.x, p.y, hurt.x, hurt.y) < 20) I.use = true;
      return;
    }
    const hurt = G.players.find(q => q !== p && q.downed && !q.dead);
    if (hurt) {
      I.fire = false;
      const d = G.dist(p.x, p.y, hurt.x, hurt.y);
      I.use = d < 20;
      const a =
        d > 14 ? (follow(p, field(hurt.x, hurt.y, 1, false, !G.heldIn(p))) ?? G.ang(p.x, p.y, hurt.x, hurt.y)) : null;
      I.mx = a == null ? 0 : Math.cos(a);
      I.my = a == null ? 0 : Math.sin(a);
      return;
    }
    if (p === lead) return explore(p, b, s, dt);
    // followers: loot their own things, then trail the leader
    const o = objGoal(p);
    if (o && G.roomAt(o.x, o.y) === r) return explore(p, b, s, dt);
    b.pz = 0;
    I.fire = I.dash = I.use = false;
    const d = G.dist(p.x, p.y, lead.x, lead.y);
    b.th -= dt;
    if (b.th <= 0) {
      b.th = 0.15;
      const a =
        d > (G.objs.some(o => o.type === 'd_portal') ? 6 : 26)
          ? (follow(p, field(lead.x, lead.y)) ?? G.ang(p.x, p.y, lead.x, lead.y))
          : null;
      I.mx = a == null ? 0 : Math.cos(a);
      I.my = a == null ? 0 : Math.sin(a);
    }
  }
  // ---------- stuck detection
  function ascii(r, p) {
    const f = G.floor;
    const ch = ' .#+o~%?=X>';
    const rows = [];
    for (let y = r.y - 2; y <= r.y + r.h; y++) {
      let s = '';
      for (let x = r.x - 1; x <= r.x + r.w; x++) {
        let c = ch[G.tile(x, y)];
        for (const o of G.objs) {
          const d = G.objTypes[o.type];
          if (
            d &&
            d.solid &&
            (typeof d.solid !== 'function' || d.solid(o)) &&
            Math.floor(o.x / 16) === x &&
            Math.floor(o.y / 16) === y
          ) {
            c = 'O';
          }
        }
        for (const e of G.enemyList) {
          if (Math.floor(e.x / 16) === x && Math.floor(e.y / 16) === y) c = 'E';
        }
        if (Math.floor(p.x / 16) === x && Math.floor(p.y / 16) === y) c = 'P';
        s += c;
      }
      rows.push(s);
    }
    return rows.join('\n');
  }
  function watch() {
    const p = G.alive()[0];
    if (!p) return;
    const r = G.roomAt(p.x, p.y);
    const sig = [
      G.floor.rooms.filter(q => q.entered).length,
      G.floor.rooms.filter(q => q.state === 'clear').length,
      G.run.kills,
      Math.round(G.enemyList.reduce((s, e) => s + e.hp, 0)),
      r ? r.id : 'c' + Math.floor(p.x / 160) + ',' + Math.floor(p.y / 160),
      p.relics.length,
      p.gold,
    ].join('|');
    if (!prog || prog.sig !== sig || ST.wait) {
      prog = { sig, t: G.run.time };
      ST.wait = false;
      return;
    }
    if (G.run.time - prog.t > 25) {
      F.stuck++;
      const hr = r || { x: Math.floor(p.x / 16) - 12, y: Math.floor(p.y / 16) - 7, w: 24, h: 14, type: 'corridor' };
      const info = {
        seed: C.seed,
        floor: F.n,
        theme: F.theme,
        room: r
          ? r.id +
            ':' +
            r.type +
            ':' +
            r.state +
            ':' +
            (r.data.layout || '') +
            ':' +
            (r.data.variant || r.data.puzzle || '')
          : 'corridor',
        enemies: G.enemyList
          .map(
            e =>
              `${e.type}@${Math.round(e.x / 16 - hr.x)},${Math.round(e.y / 16 - hr.y)} hp${Math.round(e.hp)} fl${e.flags}`,
          )
          .slice(0, 8),
        goal: ST.q && ST.q.type,
        unreach: ST.un && ST.un.type,
        near: p.near && p.near.type,
        hp: p.hp,
        want: (o => o && o.type + JSON.stringify(o.s).slice(0, 90) + ' ' + Math.round(G.dist(p.x, p.y, o.x, o.y)))(
          objGoal(p),
        ),
        next: (q => q && q.id + q.type)(nextRoom(p)),
        map: ascii(hr, p),
      };
      L.stuck.push(info);
      if (L.stuck.length > 3) {
        L.end = 'stuck';
        BOT.over = true;
      }
      if (G.enemyList.length) {
        for (const e of G.enemyList.slice()) G.killEnemy(e, 0);
      } else if (ST.q) {
        const c = G.freeSpot(ST.q, 0, 6);
        for (const q of G.players) {
          q.x = c.x;
          q.y = c.y;
        }
      } else {
        const po = G.objs.find(o => o.type === 'd_portal');
        const bo = G.floor.rooms.find(q => q.type === 'boss');
        const c = po || G.roomCenter(bo);
        for (const q of G.players) {
          q.x = c.x;
          q.y = c.y;
        }
      }
      prog = null;
    }
  }
  {
    const h0 = G.healPlayer;
    G.healPlayer = (p, n) => {
      const b = p.hp;
      h0(p, n);
      if (F && p.hp > b) {
        const r = G.roomAt(p.x, p.y);
        const k =
          (r ? r.type : 'x') +
          '<' +
          (
            new Error().stack
              .split('\n')
              .slice(2)
              .find(l => !/healPlayer|playbot/.test(l)) || ''
          ).replace(/.*at (\S+).*\/([a-z0-9]+)\.js:(\d+).*/, '$2:$3');
        F.heals += p.hp - b;
        F.hs = F.hs || {};
        F.hs[k] = (F.hs[k] || 0) + p.hp - b;
      }
    };
  }
  {
    const g0 = G.rpc.gold;
    G.rpc.gold = (n, pid) => {
      if (F && n > 0) F.earned += n;
      g0(n, pid);
    };
  }
  {
    const k0 = G.rpc.strike;
    G.rpc.strike = s => {
      if (L && s.team === 'e' && s.dmg && (s.delay || 0) < 0.4) {
        const k = (s.src || '?') + ' ' + (s.delay || 0) + ' ' + s.shape;
        L.fast[k] = (L.fast[k] || 0) + 1;
      }
      k0(s);
    };
  }
  {
    const e0 = G.err;
    G.err = (w, e) => {
      if (L && L.stacks.length < 6 && !(e && L.stacks.some(s => s[0] === w))) {
        L.stacks.push([
          w,
          String(e && e.stack)
            .split('\n')
            .slice(0, 5)
            .join(' | ')
            .replace(/http:\/\/localhost:\d+/g, ''),
        ]);
      }
      e0(w, e);
    };
  }
  window.BOT = {
    SK,
    src: () => L.floors[0].dmg,
    start(cfg) {
      C = { cls: 'warden', n: 1, diff: 1, seed: 1, skill: 'decent', puzzle: 25, ...cfg };
      C.sk = SK[C.skill];
      R = G.rng('bot' + C.seed);
      G.manual = true;
      for (const k in B) delete B[k];
      L = { cfg, floors: [], log: [], relics: {}, stuck: [], errors: [], stacks: [], fast: {} };
      F = null;
      roomT = {};
      if (!C.fx) {
        G.part = G.burst = G.float = G.fx = G.sfx = () => {};
        G.shake = () => {};
      }
      G.errors.length = 0;
      if (C.simSeed) G.R = G.rng('sim' + C.seed);
      const ids = Object.keys(G.classes);
      const cls = C.party || [C.cls, ...ids.filter(i => i !== C.cls)];
      if (C.boss) {
        G.run = null;
      }
      const run0 = G.rpc.run;
      const players = Array.from({ length: C.n }, (_, i) => ({
        id: i + 1,
        peer: 'local',
        slot: i,
        name: 'P' + (i + 1),
        cls: cls[i % cls.length],
      }));
      G.rpc.run({ seed: C.seed, diff: C.diff, players });
      if (G.ui && G.ui.hideAll) G.ui.hideAll();
      G.state = 'play';
      if (C.theme) {
        G.run.forceTheme = C.theme;
        const f = G.themes[C.theme].floor;
        L.floors = [];
        G.rpc.floor(f);
        G.run.forceTheme = null;
      }
      if (C.relicsN) {
        const RR = G.rng('rel' + C.seed);
        for (const p of G.players) {
          for (let i = 0; i < C.relicsN; i++) {
            const id = G.rollRelic(RR, {
              exclude: p.relics,
              cls: p.cls,
              rarity: RR.weighted(
                [
                  ['common', 35],
                  ['rare', 40],
                  ['epic', 20],
                  ['cursed', 5],
                ],
                x => x[1],
              )[0],
            });
            if (id && id !== 'cuckooegg') G.giveRelic(p, id);
          }
        }
        for (const p of G.players) p.hp = p.maxHp;
      }
      if (C.boss) {
        G.run.forceBoss = C.boss;
        const r = G.floor.rooms.find(q => q.type === 'boss');
        const c = G.roomCenter(r);
        G.players.forEach((p, i) => {
          p.x = c.x + i * 12 - 10;
          p.y = c.y + 60;
        });
      }
      G.bot = brain;
      this.over = false;
      return 1;
    },
    step(ms) {
      const t0 = performance.now();
      let n = 0;
      while (!this.over && performance.now() - t0 < ms) {
        for (let k = 0; k < 30 && !this.over; k++) {
          n++;
          if (G.frame % 6 === 0) {
            for (const e of G.enemyList) {
              const o = enemyVel.get(e.id);
              if (o) {
                o.vx = (e.x - o.x) * 10;
                o.vy = (e.y - o.y) * 10;
                o.x = e.x;
                o.y = e.y;
              } else {
                enemyVel.set(e.id, { x: e.x, y: e.y, vx: 0, vy: 0 });
              }
            }
          }
          if (enemyVel.size > 400) enemyVel.clear();
          for (const p of G.players) {
            const now = p.hp;
            const was = this.hpWas && this.hpWas[p.id];
            if (C.trace && was != null && now > was) {
              log('hp', was, '->', now, 'max', p.maxHp, 'room', G.roomAt(p.x, p.y)?.type, p.near && p.near.type);
            }
            (this.hpWas = this.hpWas || {})[p.id] = now;
            prevHp[p.id] = p.hp + (p.shield || 0);
          }
          const T0 = C.prof ? performance.now() : 0;
          try {
            G.update(G.DT);
          } catch (e) {
            G.err('update', e);
          }
          if (F) {
            if (bossT == null) F.takenAtBoss = F.taken;
            if (G.bullets.length > F.maxB) F.maxB = G.bullets.length;
            F.t = Math.round(G.run.time - F.t0);
            F.gold = G.players.reduce((s, q) => s + q.gold, 0);
          }
          if (G.frame % 30 === 0) watch();
          if (C.boss && F && F.bossT) {
            L.end = 'bosskill';
            this.over = true;
          }
          if (G.state === 'victory') {
            L.end = 'win';
            this.over = true;
          } else if (G.state === 'gameover' || !G.alive().length) {
            L.end = 'dead';
            this.over = true;
          } else if (G.run.time > (C.max || 5400)) {
            L.end = 'timeout';
            this.over = true;
          } else if (C.floors && G.run.floorN > C.floors) {
            L.end = 'floors';
            this.over = true;
          }
        }
      }
      L.time = Math.round(G.run.time);
      L.floorN = G.run.floorN;
      L.errors = [...new Set(G.errors)];
      L.hp = G.players.map(p => p.hp);
      L.dealt = G.players.map(p => Math.round(p.dealt));
      return { over: this.over, n, t: L.time, f: G.run.floorN };
    },
    result() {
      return L;
    },
  };
}

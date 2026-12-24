// Rooms — what makes an elite: affixes and their attacks.
'use strict';
{
  const ES = 'an elite';
  const kit = G.kits.rooms;
  const { R, N, stand, ground, goldMul } = kit;

  // ============================================================ ELITE AFFIXES
  const A = G.affixes;
  const tm = (e, k, dt, every) => {
    const D = e.data;
    if (D[k] == null) D[k] = every * R.range(0.4, 0.8);
    D[k] -= dt;
    if (D[k] <= 0) {
      D[k] = every;
      return true;
    }
    return false;
  };
  const D = e => G.enemies[e.type];
  const aimAt = e => {
    const t = G.ai.target(e) || e;
    return { x: t.x, y: t.y, a: G.ang(e.x, e.y, t.x, t.y) };
  };
  const hue = e => (A[e.elite[0]] || {}).color || '#ffd84a';
  const blow = (e, o) => G.strike({ team: 'e', dmg: 1, src: ES, color: hue(e), ...o });
  const KIT = {
    /** a string of slams that walks after you, the last one the size of a cart */
    *slams(e, n) {
      const m = 2 + Math.min(4, n);
      for (let i = 0; i < m; i++) {
        const t = aimAt(e);
        blow(e, { shape: 'circle', x: t.x, y: t.y, r: 32, delay: 0.62, sfx: 'stomp' });
        yield 0.24;
      }
      const t = aimAt(e);
      blow(e, { shape: 'circle', x: t.x, y: t.y, r: 62, delay: 0.85, dmg: n > 2 ? 2 : 1, sfx: 'slam' });
      G.pat('ring', { k: 'orb', n: 12 + n * 2, x: t.x, y: t.y, a: R.range(0, 6.28), s: 80, delay: 0.85, src: ES });
      yield 0.95;
    },
    /** lunges, each along a marked lane */
    *charge(e, n) {
      for (let i = 0; i < 2 + (n > 2) + (n > 3); i++) {
        const t = aimAt(e);
        const a = t.a;
        const L = 175;
        const w = e.r * 2 + 16;
        blow(e, { shape: 'line', x: e.x, y: e.y, ang: a, len: L, w, delay: 0.48, active: 0.16, sfx: 'dash' });
        G.castSfx('dash', e.x, e.y);
        yield 0.48;
        let d = 0;
        while (d < L - 12) {
          const dt = (yield 0) || 0;
          const v = Math.min(780 * dt, L - 12 - d);
          if (G.move(e, Math.cos(a) * v, Math.sin(a) * v, Math.min(e.r, 7), D(e).fly)) break;
          d += v || 0.5;
        }
        G.pat('fan', {
          k: 'orb',
          n: 5 + (n >> 1),
          arc: 2.2,
          x: e.x,
          y: e.y,
          a: aimAt(e).a,
          s: 92,
          delay: 0.1,
          src: ES,
        });
        yield 0.14;
      }
      yield 0.2;
    },
    /** a star of beams, then the same star turned into its own gaps */
    *star(e, n) {
      const m = 5 + Math.min(3, n);
      const a = aimAt(e).a;
      const x = e.x;
      const y = e.y;
      for (let k = 0; k < 2 + (n > 2 ? 1 : 0); k++) {
        for (let i = 0; i < m; i++) {
          blow(e, {
            shape: 'line',
            x,
            y,
            ang: a + ((i + k * 0.5) / m) * 6.2832,
            len: 280,
            w: 20,
            delay: 0.7,
            active: 0.16,
            style: 'beam',
            sfx: i ? null : 'zap',
          });
        }
        yield 0.58;
      }
      yield 0.2;
    },
    /** out from its feet: get away, then get back in */
    *nova(e, n) {
      const x = e.x;
      const y = e.y;
      blow(e, { shape: 'circle', x, y, r: 78, delay: 0.72, dmg: n > 2 ? 2 : 1, sfx: 'slam' });
      yield 0.62;
      blow(e, { shape: 'ring', x, y, r: 150, r2: 82, delay: 0.72, sfx: 'explode' });
      yield 0.62;
      if (n > 1) blow(e, { shape: 'ring', x, y, r: 222, r2: 154, delay: 0.72, sfx: 'explode' });
      G.pat('ring', { k: 'big', n: 10 + n * 2, x, y, a: R.range(0, 6.28), s: 74, delay: 0.2, src: ES });
      yield 0.6;
    },
    /** quick wide fans, thrown one on the heels of another */
    *fans(e, n) {
      for (let i = 0; i < 2 + Math.min(4, n); i++) {
        const t = aimAt(e);
        G.pat('fan', {
          k: i % 2 ? 'needle' : 'orb',
          n: 4 + (n >> 1) + (i % 2),
          arc: 1.25,
          x: e.x,
          y: e.y,
          a: t.a,
          s: 108 + i * 6,
          delay: 0.3,
          src: ES,
          sfx: 'eshootBig',
        });
        yield 0.27;
      }
      yield 0.25;
    },
    /** a pinwheel that turns round and comes back the other way */
    *wheel(e, n) {
      const a = R.range(0, 6.28);
      const m = 13 + n;
      for (const s of [1, -1]) {
        G.pat('spiral', {
          k: 'orb',
          n: m,
          arms: 2 + Math.min(2, n - 1),
          step: 0.2 * s,
          dt: 0.07,
          x: e.x,
          y: e.y,
          a: a + (s < 0 ? 0.5 : 0),
          s: 84,
          delay: 0,
          src: ES,
          sfx: 'eshootBig',
        });
        yield m * 0.07 + 0.12;
      }
    },
    /** thick rings with one way through each */
    *rings(e, n) {
      let g = aimAt(e).a;
      for (let i = 0; i < 1 + Math.min(3, n); i++) {
        g += R.pick([-1, 1]) * R.range(0.5, 1);
        G.pat('ring', {
          k: 'big',
          n: 20 + n * 2,
          x: e.x,
          y: e.y,
          a: R.range(0, 6.28),
          s: 78,
          delay: 0.4,
          gap: [g, 0.4],
          src: ES,
          sfx: 'eshootBig',
        });
        yield 0.55;
      }
      yield 0.2;
    },
    /** the floor you are on is quartered: rows, then columns */
    *lattice(e, n) {
      for (const v of [0, 1]) {
        const t = aimAt(e);
        const a = v * 1.5708;
        for (let i = -2; i <= 2; i++) {
          blow(e, {
            shape: 'rect',
            x: t.x - Math.sin(a) * i * 46,
            y: t.y + Math.cos(a) * i * 46,
            ang: a,
            len: 330,
            w: 22,
            delay: 0.68,
            active: 0.14,
            sfx: i ? null : 'slam',
          });
        }
        yield 0.62;
      }
      if (n > 1) {
        G.pat('fan', { k: 'big', n: 5, arc: 1, x: e.x, y: e.y, a: aimAt(e).a, s: 98, delay: 0.3, src: ES });
      }
      yield 0.3;
    },
  };
  /** two moves at a time */
  function* both(a, b) {
    const L = [
      [a, 0],
      [b, 0.45],
    ];
    let dt = 0;
    while (L.some(q => q[0])) {
      for (const q of L) {
        if (q[0]) {
          q[1] -= dt;
          let g = 0;
          while (q[0] && q[1] <= 0 && g++ < 6) {
            const r = q[0].next(dt);
            if (r.done) {
              q[0] = null;
            } else {
              q[1] = r.value || 0;
              if (!r.value) break;
            }
          }
        }
      }
      dt = (yield 0) || 0;
    }
  }
  Object.assign(A, {
    splitting: {
      name: 'Splitting',
      color: '#8de05a',
      onDeath(e) {
        for (const s of [-1, 1]) {
          const q = ground(e.x + s * 14, e.y);
          const n = G.spawnEnemy(e.type, q.x, q.y, { hpMul: 1.6, room: e.room });
          if (n) n.spawnT = 0.5;
        }
      },
    },
    shielded: {
      name: 'Shielded',
      color: '#6ac8ff',
      init(e) {
        e.data.sh = e.data.shM = e.maxHp * 0.22;
      },
      onHurt(e, dmg) {
        const q = e.data;
        q.shT = 6;
        if (q.sh > 0) {
          const a = Math.min(q.sh, dmg);
          q.sh -= a;
          aura(e, { sh: Math.ceil((q.sh / q.shM) * 5) });
          if (q.sh <= 0) {
            G.castFx('blast', e.x, e.y, { r: 22, color: '#6ac8ff' });
            G.castSfx('shatter', e.x, e.y);
          }
          return dmg - a;
        }
      },
      think(e, dt) {
        const q = e.data;
        if (q.sh <= 0 && !(q.shN > 1) && (q.shT -= dt) <= 0) {
          q.shN = (q.shN || 0) + 1;
          q.sh = q.shM;
          aura(e, { sh: 5 });
          G.castSfx('shield', e.x, e.y);
        }
      },
    },
    vampiric: {
      name: 'Vampiric',
      color: '#ff4a6a',
      think(e, dt) {
        const q = e.data;
        if (tm(e, 'vt', dt, 3)) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 62,
            delay: 0.8,
            dmg: 1,
            follow: e.id,
            style: 'void',
            color: '#ff4a6a',
            src: 'a thirsty elite',
          });
          q.vh = 0.85;
        }
        if (q.vh > 0 && (q.vh -= dt) <= 0) {
          const t = G.alive().find(p => G.dist(p.x, p.y, e.x, e.y) < 66);
          if (t) {
            e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.02);
            G.castFx('d_drain', t.x, t.y, { x: Math.round(e.x), y: Math.round(e.y) });
          }
        }
      },
    },
    frenzied: {
      name: 'Frenzied',
      color: '#ff8a2a',
      think(e, dt) {
        if (e.hp > e.maxHp * 0.55) return;
        if (!e.data.fz) {
          e.data.fz = 1;
          e.speed *= 1.45;
          G.castFx('blast', e.x, e.y, { r: 20, color: '#ff8a2a' });
          aura(e, { fz: 1 });
        }
        e.wait -= dt * 0.45;
      },
    },
    volatile: {
      name: 'Volatile',
      color: '#ffd23a',
      onDeath(e) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 66,
          delay: 1,
          dmg: 1,
          style: 'blast',
          color: '#ffd23a',
          src: 'a volatile corpse',
          sfx: 'explode',
        });
        G.pat('ring', {
          k: 'gold',
          n: 16,
          x: e.x,
          y: e.y,
          a: R.range(0, 6),
          s: 78,
          delay: 1,
          src: 'a volatile corpse',
        });
      },
    },
    frost: {
      name: 'Frostbound',
      color: '#a0f0ff',
      init(e) {
        G.strike({
          team: 'e',
          shape: 'circle',
          x: e.x,
          y: e.y,
          r: 54,
          delay: 0.7,
          active: 900,
          follow: e.id,
          slowMul: 0.58,
          style: 'ice',
          quiet: 1,
        });
      },
    },
    warping: {
      name: 'Warping',
      color: '#c07aff',
      think(e, dt) {
        const q = e.data;
        if (D(e).anchored) return;
        if (tm(e, 'wt', dt, 3.4)) {
          const t = G.ai.target(e);
          if (!t || !e.room || !e.room.w) return;
          for (let i = 0; i < 14; i++) {
            const a = R.range(0, 6.283);
            const X = t.x + Math.cos(a) * 74;
            const Y = t.y + Math.sin(a) * 74;
            if (G.inRoom(e.room, X, Y, 14) && stand(X, Y) && !G.blocked(X, Y, 8, false)) {
              q.wx = X;
              q.wy = Y;
              q.ww = 0.65;
              G.castFx('spawn', X, Y, { color: '#c07aff' });
              G.castFx('d_poof', X, Y);
              break;
            }
          }
        }
        if (q.ww > 0 && (q.ww -= dt) <= 0) {
          G.castFx('d_poof', e.x, e.y);
          e.x = q.wx;
          e.y = q.wy;
          G.castFx('d_poof', e.x, e.y);
          G.castSfx('teleport', e.x, e.y);
          G.pat('ring', { k: 'violet', n: 14, x: e.x, y: e.y, a: G.ai.aim(e) + 0.22, s: 82, src: 'a warping elite' });
        }
      },
    },
    gilded: {
      name: 'Gilded',
      color: '#ffc83a',
      onHurt(e, dmg) {
        const q = e.data;
        q.gd = (q.gd || 0) + dmg;
        if (q.gd > e.maxHp * 0.14) {
          q.gd = 0;
          G.dropLoot(e.x, e.y, { gold: 2 });
        }
        return dmg * 0.75;
      },
      onDeath(e) {
        G.dropLoot(e.x, e.y, { gold: 16 * goldMul() });
      },
    },
    mirrored: {
      name: 'Mirrored',
      color: '#d8e4f8',
      onHurt(e, dmg, pid) {
        if (e.data.mr > 0) return;
        e.data.mr = 1.6;
        const p = G.player(pid);
        if (p) {
          const a = G.ang(e.x, e.y, p.x, p.y);
          G.pat('fan', {
            k: 'needle',
            n: 3,
            arc: 0.5,
            x: e.x + Math.cos(a) * 10,
            y: e.y + Math.sin(a) * 10,
            a,
            s: 105,
            delay: 0.35,
            sfx: 'clink',
            src: 'your own reflection',
          });
        }
      },
      think(e, dt) {
        if (e.data.mr > 0) e.data.mr -= dt;
      },
    },
    summoner: {
      name: 'Summoning',
      color: '#6af0b0',
      think(e, dt) {
        if (tm(e, 'su', dt, 6.5) && G.enemyList.filter(q => q.data.sumBy === e.id).length < 4) {
          const ids = kit.pool().filter(id => (G.enemies[id].cost || 1) <= 1);
          const id = ids.length ? R.pick(ids) : e.type;
          G.castSfx('summon', e.x, e.y);
          for (const s of [-1, 1]) {
            const q = ground(e.x + s * 22, e.y + 6);
            G.spawnEnemy(id, q.x, q.y, { hpMul: 0.6, room: e.room, data: { sumBy: e.id } });
          }
        }
      },
    },
    storm: {
      name: 'Stormtouched',
      color: '#ffef5a',
      think(e, dt) {
        if (tm(e, 'st', dt, 2.2)) {
          for (const p of G.alive()) {
            if (G.dist(p.x, p.y, e.x, e.y) < 260) {
              G.strike({
                team: 'e',
                shape: 'circle',
                x: p.x,
                y: p.y,
                r: 32,
                delay: 0.75,
                dmg: 1,
                style: 'shock',
                src: 'a grudge of lightning',
                sfx: 'zap',
              });
            }
          }
        }
      },
    },
    /** every elite carries this hidden kit on top of its own moves, and plays like a small boss: one signature move after another out of KIT, barely a breath between them,
     *  two at once when it is down to its last quarter. At half health it blows its top. A captain (data.captain) has other enemies around it:
     *  it uses the small versions of the moves, takes its time between them and keeps its temper. */
    champion: {
      hidden: true,
      think(e, dt) {
        const q = e.data;
        const t = G.ai.target(e);
        if (!t || e.spawnT > 0) return;
        const n = q.captain ? 1 : Math.min(5, N());
        const h = q.captain ? 1 : e.hp / e.maxHp;
        if ((q.rage || 0) < (h < 0.25 && n > 2 ? 2 : h < 0.55 ? 1 : 0)) {
          q.rage = (q.rage || 0) + 1;
          q.ck = 0.7;
          G.castFx('blast', e.x, e.y, { r: 40, color: '#ff5a3a' });
          G.castSfx('bossRoar', e.x, e.y);
          for (const i of n > 1 ? [0, 1] : [0]) {
            G.pat('ring', {
              k: 'orb',
              n: 14 + n * 2,
              x: e.x,
              y: e.y,
              a: R.range(0, 6.28),
              s: 72 + i * 26,
              delay: 0.3,
              src: 'an enraged elite',
            });
          }
        }
        if (q.go) {
          q.gw -= dt;
          let g = 0;
          while (q.go && q.gw <= 0 && g++ < 6) {
            const r = q.go.next(dt);
            if (r.done) {
              q.go = null;
            } else {
              q.gw = r.value || 0;
              if (!r.value) break;
            }
          }
          return;
        }
        if (q.ck == null) q.ck = 0.8;
        if ((q.ck -= dt) > 0) return;
        q.ck =
          [2, 2, 1.8, 1.45, 1.15, 0.85][n] *
          (G.enemyList.some(o => o !== e && !o.dead && o.elite && o.room === e.room) ? 1.5 : 1) *
          [1, 0.7, 0.5][q.rage || 0] *
          [1.35, 1, 0.8][G.run.diff] *
          (q.captain ? 1.6 : 1);
        if (!q.bag || !q.bag.length) {
          q.bag = R.shuffle(Object.keys(KIT).filter(k => k !== 'charge' || !D(e).anchored));
        }
        const k = q.bag.pop();
        q.gw = 0;
        q.go =
          q.rage > 1 && q.bag.length && k !== 'charge'
            ? both(KIT[k](e, n), KIT[q.bag[0] === 'charge' ? 'fans' : q.bag.shift()](e, n))
            : KIT[k](e, n);
      },
    },
    toxic: {
      name: 'Toxic',
      color: '#a8d83a',
      think(e, dt) {
        if (tm(e, 'tx', dt, 0.7)) {
          G.strike({
            team: 'e',
            shape: 'circle',
            x: e.x,
            y: e.y + 3,
            r: 18,
            delay: 0.55,
            active: 3,
            tick: 1.1,
            dmg: 1,
            style: 'poison',
            src: 'something regrettable on the floor',
          });
        }
      },
    },
  });
  // badge/aura object that shadows each elite on every machine
  const aura = (e, s) => {
    const o = e.data.aura && G.obj(e.data.aura);
    if (o && Object.keys(s).some(k => o.s[k] !== s[k])) G.setObj(o, s);
  };
  G.on('spawn', e => {
    if (e.elite && e.elite.length && G.isHost()) {
      const o = G.addObj('d_aura', e.x, e.y, {
        e: e.id,
        a: e.elite.filter(q => !(A[q] || {}).hidden),
        sh: e.elite.includes('shielded') ? 5 : 0,
      });
      if (o) e.data.aura = o.id;
    }
  });
  G.objTypes.d_aura = {
    top: true,
    r: 1,
    update(o) {
      if (!G.enemy(o.s.e)) G.delObj(o);
    },
    tick(o) {
      const e = G.enemy(o.s.e);
      if (e) {
        o.x = o.dx = e.x;
        o.y = o.dy = e.y;
      }
    },
    draw(c, o) {
      const e = G.enemy(o.s.e);
      if (!e || e.flags & 32 || e.spawnT > 0.3) return;
      const x = Math.round(e.x);
      const y = Math.round(e.y);
      const w = o.s.a.length * 10;
      const top = y - e.r - 17;
      o.s.a.forEach((a, i) => {
        G.draw(c, 'd_af_' + a, 0, x - w / 2 + i * 10 + 5, top);
      });
      if (o.s.sh > 0) {
        c.strokeStyle = '#6ac8ff';
        c.globalAlpha = 0.35 + o.s.sh * 0.11;
        c.beginPath();
        c.arc(x, y - 2, e.r + 6 + Math.sin(G.time * 4), 0, 6.283);
        c.stroke();
        c.globalAlpha = 0.1;
        c.fillStyle = '#6ac8ff';
        c.fill();
        c.globalAlpha = 1;
      }
      if (o.s.fz && G.frame % 3 === 0) {
        G.part({ x: x + (Math.random() - 0.5) * e.r * 2, y, vy: -35, life: 0.4, col: '#ff8a2a', size: 2 });
      }
      const near = G.locals().some(p => G.dist(p.x, p.y, e.x, e.y) < 130);
      if (near) {
        G.text(
          c,
          o.s.a.map(a => (A[a] || {}).name || a).join(' '),
          x,
          top - 13,
          (A[o.s.a[0]] || {}).color || '#fff',
          'c',
        );
      }
    },
  };
  function rollAffixes(n) {
    const k = Object.keys(A).filter(q => !A[q].hidden);
    const out = [];
    while (out.length < n) {
      const a = R.pick(k);
      if (out.includes(a) || (a === 'frost' && out.includes('toxic')) || (a === 'toxic' && out.includes('frost'))) {
        continue;
      }
      out.push(a);
    }
    return out;
  }

  // used by the other files of this group
  Object.assign(kit, { rollAffixes });
}

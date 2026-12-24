// The Shade — kit, icons, ability variants, portrait.
'use strict';
{
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const abs = Math.abs;
  const kit = G.kits.heroes;
  const {
    rate,
    reach,
    fired,
    volley,
    R_,
    mine,
    landing,
    dest,
    self,
    ps,
    ultLock,
    M,
    C,
    def,
    icon,
    VI,
    prim,
    at,
    shade,
    port,
  } = kit;

  /** how far a blink along the aim really goes */
  const blinkLen = (p, max) => {
    let b = 0;
    for (let d = 4; d <= max; d += 4) {
      const x = p.x + cos(p.aim) * d;
      const y = p.y + sin(p.aim) * d;
      if (!G.shootable(G.tileAt(x, y))) break;
      if (!G.blocked(x, y, 4, false)) b = d;
    }
    return b;
  };

  def('shade', {
    name: 'Shade',
    title: 'Technically Not Here',
    botRange: 38,
    stats: { maxHp: 8, speed: 90, ultGain: 0.5, crit: 0.12, dashCd: 0.85 },
    blurb: 'Faked their own death to get out of a dinner party. Has not found a good moment to mention it.',
    primary: { name: 'Knife Fan', desc: 'A short-range fan of knives. Devastating up close.' },
    passive: {
      name: 'Bad Manners',
      desc: 'Backstab: +50% damage to foes hit from behind, stunned, or while you are veiled.',
    },
    dashDur: 0.11,
    dashMul: 2.1,
    dashDesc: 'Flicker: dash close past a bullet and your next fan is doubled and always backstabs.',
    volley(p, o) {
      const sh = p.data.shave && !(o.mul < 1);
      if (sh) {
        if (!(--p.data.shaveN > 0)) p.data.shave = false;
        p.data.shv = G.time + 0.5;
      }
      volley(
        p,
        { k: 'h_dagger', s: 270, life: 0.4, dmg: 4.7, kb: 18, sfx: 'slash' },
        { ...o, n: sh ? 6 : 3, spread: sh ? 0.13 : 0.17, m: 8 },
      );
    },
    fire(p) {
      p.cd.fire = 0.31 / rate(p);
      this.volley(p, { mul: 1 });
      fired(p);
    },
    a1: {
      name: 'Cut Through',
      desc: 'Blink through your target and out the other side. A kill returns most of the cooldown.',
      cd: 4.5,
      aim: p => ({ shape: 'line', len: blinkLen(p, 80) + 12, w: 20, range: 0 }),
      use(p) {
        const t = p.aimPt ? { e: null } : G.aimPoint(p, 105, 78);
        const x = p.x;
        const y = p.y;
        const a = t.e ? G.ang(x, y, t.x, t.y) : p.aim;
        G.castFx('h_puff', x, y);
        G.blinkTo(p, a, t.e ? G.dist(x, y, t.x, t.y) + t.e.r + 14 : 80);
        const len = Math.max(14, G.dist(x, y, p.x, p.y)) + 12;
        p.iframes = Math.max(p.iframes, 0.3);
        p.data.cutT = G.time;
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'line',
          x,
          y: y - 4,
          len,
          w: 20,
          ang: a,
          dmg: 27,
          kb: 0,
          style: 'none',
          vis: 'cut',
          sfx: 'heavySlash',
        });
      },
    },
    a2: {
      name: 'Smoke Break',
      desc: 'A cloud that hides everyone inside. Foes in it stumble; you backstab freely.',
      cd: 11,
      aim: self(44),
      use(p) {
        const b = { pid: p.id, shape: 'circle', x: p.x, y: p.y, r: 44 * reach(p), active: 3.8, style: 'none' };
        G.strike({ ...b, team: 'a', tick: 0.15, buff: ['veil', 0.35], vis: 'smoke', sfx: 'steam' });
        G.strike({ ...b, team: 'p', tick: 0.5, dmg: 1.5, status: { slow: 0.8 } });
      },
    },
    ult: {
      name: 'Guest List',
      desc: 'Step from foe to foe, seven cuts in a heartbeat, untouchable. The marks then burst.',
      aim: { shape: 'circle', r: 210, range: 0 },
      use(p) {
        if (!G.nearEnemy(p.x, p.y, 210)) return false;
        p.data.chain = { n: 7, t: 0, x: p.x, y: p.y, seen: new Set(), all: new Set() };
        p.iframes = Math.max(p.iframes, 1.5);
        G.castSfx('teleport', p.x, p.y);
        ultLock(p, 1.6);
      },
    },
    update(p, dt) {
      const D = p.data;
      if (p.dashT > 0 && !D.shave) {
        for (const b of G.bullets) {
          if (b.team === 'e' && G.dist(b.x, b.y, p.x, p.y - 3) < (R_(p, 's_closer') ? 26 : 17) + b.r) {
            D.shave = true;
            D.shaveN = R_(p, 's_closer') ? 2 : 1;
            G.float(p.x, p.y - 18, 'CLOSE SHAVE', '#ee4ca4');
            G.sfx('chime', p.x, p.y);
            break;
          }
        }
      }
      if (D.shave && G.frame % 6 === 0) {
        G.part({ x: p.x + G.R.range(-5, 5), y: p.y - 6, vy: -16, life: 0.4, col: '#ee4ca4', size: 2 });
      }
      const H = D.chain;
      if (H) {
        H.t -= dt;
        p.iframes = Math.max(p.iframes, 0.3);
        if (H.t <= 0) {
          H.t = 0.13;
          let e = H.n > 0 ? G.nearEnemy(p.x, p.y, 200, H.seen) : null;
          if (!e && H.n > 0) {
            H.seen.clear();
            e = G.nearEnemy(p.x, p.y, 200);
          }
          if (e) {
            H.n--;
            H.seen.add(e.id);
            H.all.add(e.id);
            const ox = p.x;
            const oy = p.y;
            const s = H.n & 1 ? 1 : -1;
            for (const [dx, dy] of [
              [s, 0],
              [-s, 0],
              [0, 1],
              [0, -1],
            ]) {
              const x = e.x + dx * (e.r + 9);
              const y = e.y + dy * (e.r + 9);
              if (!G.blocked(x, y, 4, false)) {
                p.x = x;
                p.y = y;
                break;
              }
            }
            const a = G.ang(ox, oy, p.x, p.y);
            G.damageEnemy(e, 30, { p, ang: a, ult: false, status: { mark: 3 } });
            G.castFx('h_cut', ox, oy - 4, { x: Math.round(p.x), y: Math.round(p.y - 4) });
            G.castSfx('slash', p.x, p.y);
          } else {
            p.x = H.x;
            p.y = H.y;
            const all = [...H.all];
            D.chain = null;
            G.castFx('h_puff', p.x, p.y);
            p.iframes = Math.max(p.iframes, 0.6);
            G.later(p, 0.35, () => {
              for (const id of all) {
                const q = G.enemy(id);
                if (q) {
                  G.damageEnemy(q, 26, { p, ult: false, noHook: true });
                  G.castFx('blast', q.x, q.y, { r: 14, color: '#ee4ca4' });
                }
              }
              G.castSfx('shatter', p.x, p.y);
            });
          }
        }
      }
    },
    onHit(p, d, e, o) {
      const only = R_(p, 's_only');
      if (
        p.stealth ||
        p.buffs.lightsout ||
        G.time < (p.data.bstab || 0) ||
        e.flags & 8 ||
        (o.bullet && G.time < (p.data.shv || 0)) ||
        (o.ang != null && abs(cos(o.ang)) > 0.3 && cos(o.ang) * e.face > 0)
      ) {
        if (G.R.chance(0.3)) G.castFx('spark', e.x, e.y, { color: '#ee4ca4' });
        p.data.stabT = G.time;
        if (R_(p, 's_gift') && !o.noHook && G.time > (p.data.giftT || 0)) {
          p.data.giftT = G.time + 3;
          G.toHost('r_status', e.id, { poison: 2 });
        }
        return d * (only ? 1.95 : 1.5);
      }
      return only ? d * 0.7 : undefined;
    },
    onKill(p) {
      if (G.time - (p.data.cutT || -9) < 0.6) p.cd.a1 = Math.min(p.cd.a1, 1);
    },
  });
  icon('shade', 'primary', px => {
    for (const [x, y] of [
      [11, 3],
      [12, 7],
      [11, 11],
    ]) {
      px.line(4, 7, x, y, '#a5abcc');
      px(x - 1, y, 2, 1, '#fff');
    }
    px(2, 6, 3, 3, '#ee4ca4');
  });
  icon('shade', 'a1', px => {
    px.line(2, 11, 12, 2, '#ee4ca4', 2);
    px.line(3, 10, 11, 3, '#fff');
    px(3, 3, 2, 3, '#7166b8');
    px(9, 9, 2, 3, '#a5abcc');
  });
  icon('shade', 'a2', px => {
    px.disc(5, 8, 3, '#7166b8');
    px.disc(9, 8, 3, '#7166b8');
    px.disc(7, 5, 3, '#8f86d0');
    px(5, 7, 2, 1, '#ffe45a');
    px(8, 7, 2, 1, '#ffe45a');
  });
  icon('shade', 'ult', px => {
    px.disc(7, 7, 4.5, '#ee4ca4');
    px.disc(7, 7, 3, '#231c42');
    px(7, 1, 1, 12, '#fff');
    px(1, 7, 12, 1, '#fff');
    px(6, 6, 3, 3, '#ee4ca4');
  });

  // ───────── Shade ─────────
  M.h_decoy = {
    taunt: true,
    r: 7,
    update() {},
    draw(c, m) {
      shade(c, m, 10);
      if (m.life < 1 && (m.t * 12) & 1) c.globalAlpha = 0.5;
      G.draw(c, 'h_' + (m.data.cls || 'shade') + '_idle', m.t * 2, m.x, m.y, {
        flip: m.data.f < 0,
        alpha: m.data.faint ? 0.5 : 0.85,
      });
    },
    end(m, p) {
      if (!p || m.data.faint) {
        G.castFx('h_puff', m.x, m.y);
        return;
      }
      G.nova(p, m.x, m.y, 38, 34, { color: '#ee4ca4', sfx: 'shatter', kb: 90, status: { slow: 2 } });
      G.castFx('h_puff', m.x, m.y);
    },
  };
  M.h_shadow = {
    r: 6,
    draw(c, m) {
      c.globalAlpha = 0.55 + 0.2 * sin(m.t * 6);
      G.pen(c).ell(m.x, m.y, 9, 4, '#1a1230');
      G.draw(c, 'h_shade_idle', m.t * 2, m.x, m.y, { alpha: 0.4 });
      c.globalAlpha = 1;
    },
  };
  G.rpc.h_swap = (id, x, y) => {
    if (!G.isHost()) return;
    const e = G.enemy(id);
    const d = e && G.enemies[e.type];
    if (!e || e.dead || d.boss || d.heavy || d.anchored) return;
    e.x = x;
    e.y = y;
    e.kbx = e.kby = 0;
    if (e.room) G.clampRoom(e);
  };
  G.rpc.h_swap.guest = (a, pid) => {
    const p = G.player(pid);
    const n = v => typeof v === 'number' && isFinite(v);
    return Number.isInteger(a[0]) && n(a[1]) && n(a[2]) && !!p && G.dist(p.x, p.y, a[1], a[2]) < 260;
  };
  VI(
    'shade',
    'fire',
    'stiletto',
    {
      name: 'Stiletto',
      desc: 'One long, precise thrust that passes through everyone in a line. Every third slows.',
      ...prim(0.27, (p, o) => {
        const n = (p.data.stl = ((p.data.stl || 0) + 1) % 3);
        ps(p, {
          shape: 'line',
          ...at(p, o),
          ang: p.aim,
          len: 50 * reach(p),
          w: 9,
          dmg: 11.5 * o.mul,
          kb: 12,
          status: n ? undefined : { slow: 1.5 },
          vis: 'cut',
          sfx: 'slash',
        });
      }),
    },
    px => {
      px.line(2, 12, 11, 3, '#dfe4ff', 1);
      px.line(3, 12, 12, 3, '#7a80a8');
      px(12, 1, 1, 2, '#fff');
      px(2, 9, 3, 1, '#f0c255');
      px(4, 11, 1, 2, '#f0c255');
      px(1, 12, 2, 1, '#ee4ca4');
    },
  );
  VI(
    'shade',
    'fire',
    'cards',
    {
      name: 'Calling Cards',
      desc: 'Flick two cards that cut through foes, turn round, and cut them again on the way back.',
      ...prim(0.44, (p, o) => {
        const L = [];
        for (const s of [-1, 1]) {
          const q = volley(
            p,
            {
              k: 'h_card',
              s: 270,
              acc: -560,
              min: -270,
              life: 0.92,
              dmg: 5.2,
              kb: 6,
              pierce: 9,
              sfx: s < 0 ? 'page' : undefined,
            },
            { ...o, off: s * 0.1, m: 8 },
          );
          if (q) L.push(q);
        }
        G.later(p, 0.46, () => {
          for (const q of L) {
            if (q.hit) q.hit.clear();
          }
        });
      }),
    },
    px => {
      px(2, 5, 5, 7, '#dfe4ff');
      px(3, 6, 3, 5, '#5a2c6e');
      px(7, 2, 5, 7, '#f8f6ff');
      px(9, 4, 1, 3, '#ee4ca4');
      px(8, 5, 3, 1, '#ee4ca4');
    },
  );
  VI(
    'shade',
    'a1',
    'swap',
    {
      name: 'Change Places',
      desc: 'Trade places with a foe, who arrives confused. For 2s everything you do counts as a backstab.',
      cd: 5.5,
      aim: { shape: 'circle', r: 12, range: 150, need: true },
      use(p) {
        const e = G.aimPoint(p, 150, 80, 0.8).e;
        if (!e) return false;
        const x = p.x;
        const y = p.y;
        const d = G.enemies[e.type];
        const big = d.boss || d.heavy || d.anchored;
        const a = G.ang(x, y, e.x, e.y);
        const q = big ? landing(p, e.x + cos(a) * (e.r + 14), e.y + sin(a) * (e.r + 14)) : landing(p, e.x, e.y);
        G.castFx('h_puff', x, y);
        if (!big) G.toHost('h_swap', e.id, G.r2(x), G.r2(y));
        p.x = q.x;
        p.y = q.y;
        p.iframes = Math.max(p.iframes, 0.35);
        p.data.bstab = G.time + 2;
        p.data.cutT = G.time;
        G.damageEnemy(e, 24, { p, ang: a, status: { stun: 1 } });
        G.castFx('h_puff', q.x, q.y);
        G.castSfx('teleport', p.x, p.y);
      },
    },
    px => {
      px(2, 3, 3, 4, '#7166b8');
      px(9, 7, 3, 4, '#ee4ca4');
      px(6, 3, 5, 1, '#fff');
      px(10, 4, 1, 2, '#fff');
      px(3, 10, 5, 1, '#fff');
      px(3, 8, 1, 2, '#fff');
    },
  );
  VI(
    'shade',
    'a1',
    'shadow',
    {
      name: 'Leave a Shadow',
      desc: 'Throw your shadow somewhere. Press again within 5s to be where it is, slashing everything between.',
      cd: 5,
      aim: p => (mine(p, 'h_shadow').length ? null : { shape: 'circle', r: 8, range: 150 }),
      use(p) {
        const m = mine(p, 'h_shadow')[0];
        if (!m) {
          const t = dest(p, 150, 100);
          const q = landing(p, t.x, t.y);
          G.addMinion(p, 'h_shadow', q.x, q.y, 5);
          G.castSfx('teleport', q.x, q.y);
          G.later(p, 0.01, () => {
            p.cd.a1 = 0.2;
          });
          return;
        }
        const x = p.x;
        const y = p.y;
        const a = G.ang(x, y, m.x, m.y);
        const len = G.dist(x, y, m.x, m.y);
        p.x = m.x;
        p.y = m.y;
        G.delMinion(m);
        p.iframes = Math.max(p.iframes, 0.35);
        p.data.cutT = G.time;
        ps(p, { shape: 'line', x, y: y - 4, len: len + 10, w: 22, ang: a, dmg: 38, vis: 'cut', sfx: 'heavySlash' });
      },
    },
    px => {
      px(2, 3, 3, 6, '#7166b8');
      px(2, 5, 3, 1, '#ffe45a');
      px(9, 6, 3, 6, '#2a234e');
      px(9, 8, 3, 1, '#ee4ca4');
      for (let i = 0; i < 3; i++) px(5 + i * 1.4, 4 + i, 1, 1, '#fff');
    },
  );
  VI(
    'shade',
    'a2',
    'standin',
    {
      name: 'Stand-In',
      desc: 'Leave a convincing double behind and slip away veiled. Foes attack it for 4s; then it goes off.',
      cd: 10,
      aim: { shape: 'circle', r: 38, range: 70 },
      use(p) {
        const t = p.aimPt || p;
        const q = landing(p, t.x, t.y);
        G.addMinion(p, 'h_decoy', q.x, q.y, 4, { f: p.face, cls: 'shade' });
        G.buffPlayer(p, 'veil', 1.6);
        G.castFx('h_puff', p.x, p.y);
        G.castSfx('steam', p.x, p.y);
      },
    },
    px => {
      px(3, 2, 1, 2, '#7166b8');
      px(9, 2, 1, 2, '#7166b8');
      px(3, 4, 7, 5, '#7166b8');
      px(4, 6, 1, 1, '#ffe45a');
      px(8, 6, 1, 1, '#ffe45a');
      px(5, 9, 3, 3, '#ee4ca4');
      px(1, 6, 1, 1, '#fff');
      px(11, 6, 1, 1, '#fff');
      px(6, 0, 1, 2, '#fff');
    },
  );
  VI(
    'shade',
    'a2',
    'wine',
    {
      name: 'House Red',
      desc: 'Throw a bottle. The puddle poisons and slows for 5s, and poisoned foes make easy targets.',
      cd: 9,
      aim: p => ({ shape: 'circle', r: 34 * reach(p), range: 140, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 140, 70);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 34 * reach(p),
          delay: 0.2,
          active: 5,
          tick: 0.5,
          dmg: 5,
          status: { poison: 4, slow: 0.8 },
          vis: 'puddle',
          sfx: 'splash',
        });
      },
    },
    px => {
      px(6, 1, 2, 4, '#5aa838');
      px(5, 5, 4, 6, '#3a7a28');
      px(5, 6, 4, 3, '#9e2874');
      px(5, 5, 1, 6, '#a8e04a');
      px.ell(7, 12, 6, 1, '#9e2874');
      px(11, 9, 1, 1, '#c8f08a');
    },
  );
  VI(
    'shade',
    'ult',
    'dark',
    {
      name: 'Lights Out',
      desc: 'Everyone loses track of you for 6s. You are quicker, and every hit is a backstab. Kills buy half a second more.',
      use(p) {
        G.buffPlayer(p, 'lightsout', 6);
        p.data.loCap = G.time + 10;
        G.castFx('h_puff', p.x, p.y);
        G.castSfx('whisper', p.x, p.y);
        G.clearBullets(p.x, p.y, 60);
        G.nova(p, p.x, p.y, 60, 60, { fx: 'h_puff', status: { stun: 1 }, ult: false });
        ultLock(p, 6);
      },
    },
    px => {
      px.disc(7, 7, 5, '#0e0a1c');
      px.disc(9, 5, 4, '#231c42');
      px(4, 6, 1, 1, '#ffe45a');
      px(4, 9, 2, 1, '#ee4ca4');
      px(10, 3, 1, 1, '#fff');
      px(11, 8, 1, 1, '#a5abcc');
    },
  );
  VI(
    'shade',
    'ult',
    'drawer',
    {
      name: 'The Cutlery Drawer',
      desc: 'Every knife you have ever left in someone gathers over one spot and closes in.',
      aim: p => ({ shape: 'circle', r: 54 * reach(p), range: 190, snap: true }),
      use(p) {
        const t = G.aimPoint(p, 190, 80);
        const r = 54 * reach(p);
        ps(p, {
          shape: 'circle',
          x: t.x,
          y: t.y,
          r,
          active: 2.6,
          tick: 0.2,
          dmg: 13,
          kb: -30,
          status: { slow: 1 },
          vis: 'knives',
          follow: t.e ? t.e.id : 0,
          isUlt: 1,
          sfx: 'slash',
        });
        G.later(p, 2.6, () => {
          const e = t.e && G.enemy(t.e.id);
          const q = e || t;
          G.nova(p, q.x, q.y, r * 0.8, 45, { color: '#ee4ca4', sfx: 'shatter', ult: false });
        });
        ultLock(p, 2.6);
      },
    },
    px => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        px.line(6.5 + cos(a) * 6, 6.5 + sin(a) * 6, 6.5 + cos(a) * 3, 6.5 + sin(a) * 3, '#dfe4ff');
      }
      px(6, 6, 2, 2, '#ee4ca4');
    },
  );
  {
    const k = C.shade.onKill;
    C.shade.onKill = (p, i) => {
      k(p, i);
      if (p.buffs.lightsout > 0 && G.time < p.data.loCap) p.buffs.lightsout += 0.5;
    };
  }
  port('shade', ['#120d22', '#221a42', '#3a2a5e'], (px, P) => {
    px.ell(16, 35, 11, 10, P.P);
    px.ell(14, 35, 8, 9, P.p);
    px(5, 1, 3, 9, P.l);
    px(6, 3, 4, 8, P.p);
    px(24, 1, 3, 9, P.P);
    px(22, 3, 4, 8, P.p);
    px(7, 5, 2, 5, P.S);
    px(24, 5, 1, 5, P.S);
    px.ell(16, 15, 11, 10, P.P);
    px.ell(15, 14, 10.4, 9.6, P.p);
    px.ell(12, 8, 5, 2, P.l);
    px.ell(16, 17, 8.4, 7, P.k);
    px(10, 15, 5, 3, P.e);
    px(18, 15, 5, 3, P.e);
    px(10, 14, 2, 1, P.k);
    px(9, 15, 1, 1, P.k);
    px(14, 15, 1, 1, P.k);
    px(18, 15, 1, 1, P.k);
    px(12, 15, 1, 3, '#7a4a10');
    px(20, 15, 1, 3, '#7a4a10');
    px(10, 17, 1, 1, '#ffb03a');
    px(22, 17, 1, 1, '#ffb03a');
    px.ell(16, 24, 11, 4, P.S);
    px.ell(15, 23, 10.5, 3, P.s);
    px(8, 22, 9, 1, '#ff8ac6');
    px(0, 23, 7, 3, P.s);
    px(0, 25, 6, 1, P.S);
    px(0, 28, 5, 2, P.S);
    px(4, 26, 4, 3, P.S);
    px.line(21, 31, 28, 22, '#dfe4ff', 2);
    px(20, 29, 4, 1, '#f0c255');
  });
}

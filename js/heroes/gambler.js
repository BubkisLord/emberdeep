// The Gambler — kit, icons, ability variants, portrait.
'use strict';
{
  const { W, VIS, FX, def, icon, VI, wpn, port, volley, rate, reach, fired, self, ps, has, R_, ultLock, fnPart, plot } =
    G.forge;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const kit = G.kits.newcomers;

  const say = (p, s, col = '#ffd860') => {
    G.float(p.x, p.y - 24, s, col, true);
  };

  // ═════════ the Gambler: Hit, Stand, twenty-one ═════════
  const FACE = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const pull = () => G.R.i(1, 13);
  const sum = H => {
    let t = 0;
    let a = 0;
    for (const r of H || []) {
      t += Math.min(10, r);
      if (r === 1) a++;
    }
    return a && t + 10 <= 21 ? t + 10 : t;
  };
  const hand = p => p.data.hand || (p.data.hand = []);
  const total = p => sum(p.data.hand);
  const luck = p => 1 + total(p) * 0.02;
  Object.assign(G.buffs, {
    busted: { name: 'Busted', mul: { speed: 0.6 }, color: '#d8405a', debuff: true },
    allin: {
      name: 'All In',
      mul: { speed: 1.1 },
      color: '#ffd860',
      tick(p) {
        p.cd.a1 = Math.min(p.cd.a1, 0.3);
        p.cd.a2 = Math.min(p.cd.a2, 1.5);
        if (G.frame % 4 === 0) {
          G.part({ x: p.x + G.R.range(-8, 8), y: p.y, vy: -30, life: 0.6, col: '#ffd860' });
        }
      },
    },
  });
  const cards = (x, y, n, sp = 90) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random();
      G.part({
        x,
        y: y - 6,
        vx: cos(a) * sp,
        vy: sin(a) * sp - 20,
        drag: 2.5,
        life: 0.7,
        shape: 'spr',
        spr: 'h_b_gcard',
        f: i & 1,
      });
    }
  };
  FX.h_bust = (x, y) => {
    cards(x, y, 7, 60);
    G.part({ x, y, shape: 'ring', r0: 14, r1: 3, life: 0.25, col: '#d8405a', size: 2 });
  };
  FX.h_21 = (x, y) => {
    cards(x, y, 14, 130);
    G.part({ x, y, shape: 'ring', r0: 6, r1: 46, life: 0.35, col: '#ffd860', size: 3 });
  };
  const bust = p => {
    const D = p.data;
    const ins = R_(p, 'b_insured');
    const t = ins ? 1 : 2;
    D.hand = [];
    D.streak = 0;
    G.buffPlayer(p, 'busted', t);
    p.cd.fire = t;
    G.later(p, 0.02, () => {
      p.cd.a1 = Math.max(p.cd.a1, ins ? 3 : 5);
    });
    if (ins) G.shieldPlayer(p, 1, 2);
    if (R_(p, 'b_high')) p.hp = Math.max(1, p.hp - 1);
    say(p, 'BUST', '#ff6a7a');
    G.castFx('h_bust', p.x, p.y);
    G.castSfx('wrong', p.x, p.y);
    G.hook(p, 'onBust');
  };
  const settle = p => {
    const D = p.data;
    const t = total(p);
    if (t > 21) {
      const st = D.fifth || -99;
      const save = p.buffs.allin || (has(p, 'fifthace') && G.time > st);
      if (!save) return bust(p);
      if (!p.buffs.allin) {
        D.fifth = G.time + (G.lvOf && G.lvOf(p, 'fifthace') > 1 ? 9 : 15);
        say(p, 'UP THE SLEEVE');
      }
      D.hand = [1, 13];
    }
    if (total(p) === 21) {
      say(p, D.hand.length === 2 && !p.buffs.allin ? 'BLACKJACK' : 'TWENTY-ONE');
      G.castFx('h_21', p.x, p.y);
      G.castSfx('relic', p.x, p.y);
      if (R_(p, 'b_house')) {
        p.dashCdT = 0;
        p.ult = Math.min(100, p.ult + 8);
        G.shieldPlayer(p, 1, 2);
      }
      G.hook(p, 'onTwentyOne');
    }
  };
  const deal = (p, get, n) => {
    const D = p.data;
    if (total(p) >= 21) return false;
    for (let i = 0; i < n; i++) {
      D.hand = [...hand(p), D.next || get()];
      D.next = get();
    }
    D.cardT = G.time;
    G.sfx('page', p.x, p.y);
    G.castFx('spark', p.x, p.y - 14, { color: '#f6f2e6' });
    settle(p);
  };
  /** cash a hand in. Returns its total, or 0 if there is nothing to stand on */
  const cash = p => {
    const D = p.data;
    const t = total(p);
    if (!t) return 0;
    D.hand = [];
    D.pay = 1 + 0.06 * (R_(p, 'b_hot') ? D.streak || 0 : 0) + (t === 21 && R_(p, 'b_high') ? 0.6 : 0);
    D.streak = t >= 17 ? Math.min(5, (D.streak || 0) + 1) : 0;
    if (t >= 17 && R_(p, 'b_tip') && G.R.chance(0.35)) {
      G.toHost('r_gold', 2, p.id);
      G.float(p.x, p.y - 30, '+2', '#ffd84a');
    }
    if (R_(p, 'b_push')) {
      G.later(p, 0.02, () => {
        p.cd.a1 = 0;
      });
    }
    return t;
  };
  const stake = t => ({ dmg: t >= 21 ? 110 : 8 + t * t * 0.13, len: 46 + t * 5 });
  VIS.fan21 = s => {
    const n = Math.round(6 + s.len / 9);
    for (let i = 0; i < n; i++) {
      const a = s.ang + (i / (n - 1) - 0.5) * s.arc;
      const v = s.len * 3.4 * (0.8 + (i % 3) * 0.1);
      G.part({
        x: s.x + cos(a) * 8,
        y: s.y - 4 + sin(a) * 8,
        vx: cos(a) * v,
        vy: sin(a) * v,
        drag: 3,
        life: 0.42,
        shape: 'spr',
        spr: 'h_b_gcard',
        f: i & 1,
      });
    }
    fnPart(0.2, (c, q) => {
      const k = q.t / q.life;
      const R = s.len * Math.min(1, k * 1.8);
      const m = Math.ceil((R * s.arc) / 4);
      c.globalAlpha = 1 - k;
      for (let i = 0; i <= m; i++) {
        const a = s.ang + (i / m - 0.5) * s.arc;
        plot(c, s.x + cos(a) * R, s.y + sin(a) * R, 2, i & 1 ? '#f6f2e6' : s.big ? '#ffd860' : '#46c98a');
      }
      c.globalAlpha = 1;
    });
  };
  VIS.bigcard = s =>
    fnPart(s.delay + 0.55, (c, q) => {
      const h = Math.max(0, 1 - q.t / s.delay) ** 2 * 150;
      const a = Math.min(1, (q.life - q.t) * 4);
      const X = Math.round(s.x);
      const Y = Math.round(s.y - h);
      const p = G.pen(c);
      if (h > 1) {
        c.globalAlpha = 0.3;
        p.ell(X, s.y, 22 * (1 - h / 170), 14 * (1 - h / 170), '#0b0910');
      }
      c.globalAlpha = a;
      p(X - 18, Y - 25, 36, 50, '#0b0910');
      p(X - 17, Y - 24, 34, 48, '#f6f2e6');
      p(X - 17, Y + 20, 34, 4, '#c2baac');
      p.disc(X - 5, Y - 3, 6, '#d8405a');
      p.disc(X + 5, Y - 3, 6, '#d8405a');
      for (let i = 0; i < 9; i++) p(X - 9 + i, Y + 1 + i, 19 - i * 2, 1, '#d8405a');
      G.text(c, FACE[s.big] || '', X - 11, Y - 22, '#1c1630', 'c', 1, true);
      c.globalAlpha = 1;
    });
  VIS.jackpot = s =>
    fnPart(s.active, (c, q) => {
      for (let i = 0; i < 20; i++) {
        const u = (q.t * 2.2 + i * 0.618) % 1;
        const k = Math.floor(q.t * 2.2 + i * 0.618) * 37 + i * 91;
        const a = (k % 628) / 100;
        const r = s.r * Math.sqrt(((k * 13) % 100) / 100);
        G.draw(c, 'h_b_coin', q.t * 18 + i, s.x + cos(a) * r, s.y + sin(a) * r - (1 - u) * 110, null);
      }
    });
  W.gambler = (c, p, x, y, a, s, age, o) => {
    if (s !== 'under') {
      const k = Math.max(0, 1 - age / 0.14);
      wpn(c, 'hand', 0, x + cos(a) * (8 + k * 4), y + 2 + sin(a) * (6 + k * 3), a, { flash: o.flash });
    }
    const D = p.data;
    if (!p.local || !D || o.alpha || o.dash || s === 'under') return;
    const H = D.hand || [];
    const t = sum(H);
    const up = y - 25;
    const X = Math.round(x);
    const px = G.pen(c);
    const pop = G.time - (D.cardT || -9) < 0.15 ? 1 : 0;
    if (p.buffs && p.buffs.busted > 0) {
      G.text(c, 'BUST', X, up - 1, '#ff6a7a', 'c');
      return;
    }
    if (D.next == null && !H.length) return;
    const col = t === 21 ? (G.frame & 8 ? '#fff' : '#ffd860') : t >= 17 ? '#7dff9a' : '#f6f2e6';
    if (t) G.text(c, String(t), X - 3, up - 2 - pop, col, 'c');
    if (t < 21) {
      const n = D.next || 0;
      const know = R_(p, 'b_count');
      const v = Math.min(10, n);
      const bc = n === 1 ? '#ffd860' : v <= 5 ? '#46c98a' : v <= 8 ? '#ffb04a' : '#d8405a';
      const w = know ? 9 : 5;
      px(X + 6, up - 2, w + 2, 9, '#0b0910');
      px(X + 7, up - 1, w, 7, bc);
      if (know) {
        G.text(c, n === 10 ? 'X' : FACE[n], X + 12, up - 1, '#1c1630', 'c', 1, true);
      } else {
        px(X + 9, up + 2, 1, 1, '#fff');
      }
    } // the next card: green low, amber middling, red high, gold an ace
  };
  const toss = (p, o) => {
    const k = luck(p);
    volley(
      p,
      { k: 'h_gcard', s: 290, life: 0.42 + total(p) * 0.012, dmg: 6.2 * k, kb: 22, sfx: 'shoot' },
      { ...o, n: 2, spread: 0.13, m: 13 },
    );
  };
  const guard = fn =>
    function (p) {
      if (p.buffs.busted > 0) {
        p.cd.fire = 0.1;
        return;
      }
      fn.call(this, p);
    };
  def('gambler', {
    name: 'Gambler',
    title: 'Never Knowingly Ahead',
    botRange: 78,
    stats: { maxHp: 9, ultGain: 0.5, speed: 78 },
    blurb:
      'Lost a house, a horse and a surname at cards, and won two of them back. Came in out of the snow to ask if anybody fancied a hand.',
    primary: {
      name: 'Quick Deal',
      desc: 'Flick two cards at a time. The higher the hand you are holding, the further they fly and the harder they cut.',
      pace: 0.34,
    },
    passive: {
      name: 'Marked Backs',
      desc: 'You can tell what is on top of the deck: green is low, amber middling, red high, gold an ace. Dashing shuffles it.',
    },
    dashDur: 0.2,
    dashMul: 1.05,
    dashDesc: 'Cut the deck: a quick slide that swaps the next card for another.',
    volley: toss,
    fire: guard(p => {
      p.cd.fire = 0.34 / rate(p);
      toss(p, { mul: 1 });
      fired(p);
    }),
    a1: {
      name: 'Hit',
      desc: 'Draw a card, or two to start a hand. Over 21 is a bust: for 2s you are slow and cannot attack, and Hit is gone for 5s.',
      cd: 0.9,
      minor: true,
      use(p) {
        return deal(p, pull, hand(p).length ? 1 : 2);
      },
    },
    a2: {
      name: 'Stand',
      desc: 'Throw the whole hand. Range and damage climb with the total. Exactly 21 hits everything around you far harder, stuns, and clears bullets.',
      cd: 4,
      aim: p => {
        const t = total(p);
        const S = stake(t);
        return t >= 21
          ? { shape: 'circle', r: 128 * reach(p), range: 0 }
          : { shape: 'cone', len: S.len * reach(p), arc: 1.15, range: 0 };
      },
      use(p) {
        const t = cash(p);
        if (!t) return false;
        const S = stake(t);
        const m = p.data.pay;
        const q = { x: p.x, y: p.y, ang: p.aim };
        if (t >= 21) {
          const r = 128 * reach(p);
          ps(p, { shape: 'circle', ...q, r, dmg: S.dmg * m, kb: 170, status: { stun: 1.4 } });
          ps(p, { shape: 'cone', ...q, len: r, arc: 6.28, dmg: 0, vis: 'fan21', big: 1 });
          G.clearBullets(p.x, p.y, r);
          G.shake(6);
          G.castSfx('explode', p.x, p.y);
        } else {
          ps(p, {
            shape: 'cone',
            ...q,
            len: S.len * reach(p),
            arc: 1.15,
            dmg: S.dmg * m,
            kb: 60 + t * 4,
            vis: 'fan21',
          });
          G.castSfx('heavySlash', p.x, p.y);
          if (t > 16) G.shake(2);
        }
      },
    },
    ult: {
      name: 'All In',
      desc: 'For 7s you cannot bust: anything over 21 counts as 21. Hit and Stand come back almost at once.',
      use(p) {
        G.buffPlayer(p, 'allin', 7);
        delete p.buffs.busted;
        G.recalc(p);
        p.cd.a1 = p.cd.a2 = 0;
        p.cd.fire = 0;
        ultLock(p, 7);
        G.castFx('h_21', p.x, p.y);
        G.castSfx('levelTitle', p.x, p.y);
        G.nova(p, p.x, p.y, 60, 30, { kb: 180, color: '#ffd860', ult: false });
      },
    },
    update(p) {
      const D = p.data;
      if (D.next == null) D.next = pull();
    },
    onDash(p) {
      const D = p.data;
      D.next = D.get ? D.get() : pull();
      G.sfx('page', p.x, p.y);
      G.castFx('spark', p.x, p.y - 10, { color: '#46c98a' });
    },
    /** practice bots play like a cautious uncle */
    botOk(p, k) {
      const t = total(p);
      if (k === 'a1') return !!p.buffs.allin || t < 15 || t + Math.min(10, p.data.next || 10) <= 21;
      if (k === 'a2') {
        return t >= 17 || (t > 0 && !p.buffs.allin && t + Math.min(10, p.data.next || 10) > 21);
      }
      return true;
    },
  });
  icon('gambler', 'primary', px => {
    px.line(2, 11, 6, 8, '#f6f2e6');
    px(5, 3, 6, 8, '#f6f2e6');
    px(7, 5, 2, 3, '#d8405a');
    px(2, 4, 3, 1, '#46c98a');
    px(1, 7, 3, 1, '#46c98a');
  });
  icon('gambler', 'a1', px => {
    px(2, 3, 6, 8, '#c2baac');
    px(5, 2, 6, 9, '#f6f2e6');
    px(7, 4, 2, 5, '#46c98a');
    px(6, 6, 4, 1, '#46c98a');
  });
  icon('gambler', 'a2', px => {
    for (let i = 0; i < 4; i++) {
      px.line(6, 12, 2 + i * 3, 3 + (i === 0 || i === 3 ? 1 : 0), i & 1 ? '#c2baac' : '#f6f2e6', 3);
    }
    px(5, 5, 1, 2, '#d8405a');
    px(8, 5, 1, 2, '#d8405a');
    px(5, 11, 4, 2, '#ecc6a0');
  });
  icon('gambler', 'ult', px => {
    for (const [x, y, c] of [
      [2, 9, '#d8405a'],
      [2, 6, '#46c98a'],
      [8, 9, '#ffd860'],
      [8, 6, '#d8405a'],
      [8, 3, '#5ab8e8'],
    ]) {
      px(x, y, 5, 3, c);
      px(x, y, 5, 1, '#fff');
      px(x, y + 2, 5, 1, '#1c1630');
    }
  });
  VI(
    'gambler',
    'fire',
    'dice',
    {
      name: 'Loaded Bones',
      desc: 'Roll two dice that bounce off walls. They hit for what they show, and a double goes off with a bang.',
      pace: 0.44,
      volley(p, o) {
        const a = G.R.i(1, 6);
        const b = G.R.i(1, 6);
        const k = luck(p);
        volley(
          p,
          {
            k: 'h_die',
            s: 230,
            life: 0.62 + total(p) * 0.012,
            bounce: 1,
            kb: 40,
            sfx: 'click',
            dmg: (a + b) * 1.15 * k,
          },
          { ...o, n: 2, spread: 0.16, m: 12 },
          a === b ? { end: q => G.nova(p, q.x, q.y, 26, 5 + a * 1.6, { color: '#f6f2e6', kb: 60 }) } : undefined,
        );
      },
      fire: guard(function (p) {
        p.cd.fire = 0.44 / rate(p);
        this.volley(p, { mul: 1 });
        fired(p);
      }),
    },
    px => {
      px(2, 5, 6, 6, '#f6f2e6');
      px(3, 6, 1, 1, '#d8405a');
      px(6, 9, 1, 1, '#d8405a');
      px(8, 2, 5, 5, '#f6f2e6');
      px(10, 4, 1, 1, '#d8405a');
    },
  );
  VI(
    'gambler',
    'fire',
    'coin',
    {
      name: 'Double or Nothing',
      desc: 'Flip one gold piece straight through everyone. Heads it hits hard; tails it barely does.',
      pace: 0.48,
      volley(p, o) {
        const heads = G.R.chance(0.55);
        volley(
          p,
          {
            k: heads ? 'h_coin' : 'h_coin',
            s: heads ? 330 : 220,
            life: 0.55 + total(p) * 0.012,
            pierce: 4,
            dmg: (heads ? 26 : 7) * luck(p),
            sx: heads ? 1.25 : 0.8,
            kb: heads ? 90 : 10,
            sfx: 'coin',
          },
          { ...o, m: 12, spread: 0.2 },
        );
      },
      fire: guard(function (p) {
        p.cd.fire = 0.48 / rate(p);
        this.volley(p, { mul: 1 });
        fired(p);
      }),
    },
    px => {
      px.disc(7, 7, 5, '#a8762a');
      px.disc(6.5, 6.5, 4.2, '#ffd860');
      px(6, 4, 2, 5, '#fff2b0');
    },
  );
  VI(
    'gambler',
    'a1',
    'double',
    {
      name: 'Double Down',
      desc: 'Draw one card and count it twice. You get there in half the time, or go over in half the time.',
      cd: 1.3,
      minor: true,
      use(p) {
        const D = p.data;
        if (total(p) >= 21) return false;
        const c = D.next || pull();
        D.hand = [...hand(p), c, c];
        D.next = pull();
        D.cardT = G.time;
        G.sfx('page', p.x, p.y);
        settle(p);
      },
    },
    px => {
      for (const [x, y] of [
        [2, 4],
        [7, 2],
      ]) {
        px(x, y, 5, 8, '#f6f2e6');
        px(x + 1, y + 2, 3, 3, '#d8405a');
      }
    },
  );
  const low = () => G.R.i(2, 6);
  VI(
    'gambler',
    'a1',
    'marked',
    {
      name: 'Shaved Deck',
      desc: 'Only twos to sixes. You will hardly ever bust, but it takes far longer to get anywhere.',
      cd: 1.25,
      minor: true,
      use(p) {
        p.data.get = low;
        if ((p.data.next || 9) > 6) p.data.next = low();
        return deal(p, low, hand(p).length ? 1 : 2);
      },
    },
    px => {
      px(4, 2, 7, 9, '#f6f2e6');
      for (const [x, y] of [
        [5, 3],
        [8, 3],
        [5, 7],
        [8, 7],
      ])
        px(x, y, 2, 2, '#46c98a');
      px(2, 11, 10, 1, '#c2baac');
    },
  );
  VI(
    'gambler',
    'a2',
    'split',
    {
      name: 'Fifty-Two Pickup',
      desc: 'Throw the hand in the air: one seeking card for every two points. Exactly 21 lets go of twenty-one of them.',
      cd: 4,
      use(p) {
        const t = cash(p);
        if (!t) return false;
        const n = t >= 21 ? 21 : Math.ceil(t / 2);
        const m = p.data.pay;
        for (let i = 0; i < n; i++) {
          const q = G.fire({
            p,
            k: 'h_gcard',
            x: p.x,
            y: p.y - 6,
            a: p.aim + (t >= 21 ? (i / n) * TAU : (i - (n - 1) / 2) * 0.24),
            s: 200,
            life: 1.3,
            dmg: 9 * m,
            pierce: 1,
            home: 7,
            kb: 20,
            sfx: i ? undefined : 'page',
          });
          if (q) q.noProc = i > 5;
        }
        if (t >= 21) {
          G.clearBullets(p.x, p.y, 70);
          G.shake(4);
        }
      },
    },
    px => {
      for (const [x, y] of [
        [2, 2],
        [8, 1],
        [5, 6],
        [1, 9],
        [9, 9],
      ]) {
        px(x, y, 4, 4, '#f6f2e6');
        px(x + 1, y + 1, 2, 2, x & 1 ? '#d8405a' : '#46c98a');
      }
    },
  );
  VI(
    'gambler',
    'a2',
    'cashout',
    {
      name: 'Cash Out',
      desc: 'Take the money and leave. 12 or more is 1 shield, 17 is 2 and Haste, and 21 is 3 and heals you 1. Shoves foes away.',
      cd: 9,
      aim: self(48),
      use(p) {
        const t = cash(p);
        if (!t) return false;
        const n = t >= 21 ? 3 : t >= 17 ? 2 : t >= 12 ? 1 : 0;
        if (n) G.shieldPlayer(p, n);
        if (n > 1) G.buffPlayer(p, 'haste', 3);
        if (n > 2) G.healPlayer(p, 1);
        G.nova(p, p.x, p.y, 48 * reach(p), 6 + t, { kb: 220, color: '#ffd860', sfx: 'coin' });
        G.clearBullets(p.x, p.y, 48);
      },
    },
    px => {
      px.ell(7, 9, 5, 4, '#a8762a');
      px.ell(6, 8, 4.4, 3.4, '#c8a04a');
      px(5, 2, 4, 3, '#a8762a');
      px(6, 6, 1, 5, '#fff2b0');
      px(5, 7, 3, 1, '#fff2b0');
    },
  );
  VI(
    'gambler',
    'ult',
    'dealer',
    {
      name: 'The House Wins',
      desc: 'Five cards the size of doors come down on whoever is nearest. Face cards and aces hit hardest.',
      use(p) {
        for (let i = 0; i < 5; i++) {
          G.later(p, i * 0.32, () => {
            const t = G.nearEnemy(p.x, p.y, 210);
            const n = pull();
            const v = n === 1 ? 11 : Math.min(10, n);
            const x = t ? t.x + G.R.range(-6, 6) : p.x + G.R.range(-60, 60);
            const y = t ? t.y + G.R.range(-6, 6) : p.y + G.R.range(-40, 40);
            ps(p, {
              shape: 'circle',
              x,
              y,
              r: 38,
              delay: 0.32,
              dmg: 26 + v * 6,
              kb: 120,
              status: { stun: 0.5 },
              vis: 'bigcard',
              big: n,
              isUlt: 1,
              sfx: 'slam',
            });
            G.later(p, 0.32, () => G.clearBullets(x, y, 38));
          });
        }
        G.castSfx('page', p.x, p.y);
        ultLock(p, 4);
      },
    },
    px => {
      px(3, 1, 8, 12, '#f6f2e6');
      px(5, 5, 2, 2, '#d8405a');
      px(7, 5, 2, 2, '#d8405a');
      px(5, 6, 4, 2, '#d8405a');
      px(6, 8, 2, 1, '#d8405a');
      px(4, 2, 1, 2, '#1c1630');
    },
  );
  VI(
    'gambler',
    'ult',
    'slots',
    {
      name: 'One-Armed Bandit',
      desc: 'Pull the lever. Coins rain on your foes for 5s, or you win 3 shields and 2 health, or everyone is stunned and your ability is ready. Sometimes it is all three.',
      aim: { shape: 'circle', r: 88, range: 0 },
      use(p) {
        const w = G.R.f();
        const all = w < 0.12;
        const k = all ? -1 : G.R.i(0, 2);
        const x = p.x;
        const y = p.y;
        if (all || k === 0) {
          ps(p, {
            shape: 'circle',
            x,
            y,
            r: 96,
            active: 5,
            tick: 0.4,
            dmg: 17,
            follow: 'p' + p.id,
            vis: 'jackpot',
            isUlt: 1,
          });
        }
        if (all || k === 1) {
          G.shieldPlayer(p, 3);
          G.healPlayer(p, 2);
        }
        if (all || k === 2) {
          G.nova(p, x, y, 170, 70, { status: { stun: 2.6 }, color: '#ffd860', ult: false });
          G.clearBullets(x, y, 170);
          p.cd.a2 = 0;
        } else {
          G.nova(p, x, y, 70, 30, { kb: 160, color: '#ffd860', ult: false });
        }
        say(p, all ? 'JACKPOT' : ['COINS', 'CHERRIES', 'BELLS'][k]);
        G.castFx('h_21', x, y);
        G.castSfx(k === 2 ? 'bell' : 'coin', x, y);
        ultLock(p, 5);
      },
    },
    px => {
      px(2, 3, 9, 8, '#d8405a');
      px(3, 5, 7, 4, '#f6f2e6');
      for (let i = 0; i < 3; i++) px(3 + i * 2 + (i ? 1 : 0), 6, 1, 2, '#1c1630');
      px(12, 3, 1, 6, '#c2baac');
      px(11, 2, 3, 2, '#ffd860');
    },
  );

  // ═════════ portraits ═════════
  port('gambler', ['#0e2620', '#1b4636', '#2c6a50'], (px, P) => {
    px.ell(16, 35, 14, 10, P.C);
    px.ell(13, 35, 11, 9, P.c);
    px(12, 25, 8, 7, P.w);
    px(15, 26, 2, 6, P.r);
    px(13, 25, 6, 2, P.r);
    px(9, 27, 3, 5, P.d);
    px(20, 27, 3, 5, P.d);
    px.ell(16, 17, 8, 8, P.F);
    px.ell(15, 17, 7.6, 8, P.f);
    px(8, 13, 2, 7, P.h);
    px(22, 13, 2, 6, P.h);
    px(11, 16, 3, 2, '#fff');
    px(18, 16, 3, 2, '#fff');
    px(12, 16, 2, 2, '#1f6a4a');
    px(18, 16, 2, 2, '#1f6a4a');
    px(10, 14, 4, 1, P.h);
    px(18, 13, 4, 1, P.h);
    px(15, 18, 2, 2, P.F);
    px(11, 21, 9, 1, P.h);
    px(10, 20, 2, 1, P.h);
    px(19, 20, 2, 1, P.h);
    px(13, 22, 6, 1, '#fff');
    px(18, 22, 1, 1, P.g);
    px(9, 0, 14, 10, P.K);
    px(9, 0, 12, 10, P.k);
    px(10, 0, 2, 9, '#5a4e78');
    px(9, 7, 14, 3, P.R);
    px(9, 7, 12, 2, P.r);
    px(4, 10, 24, 2, P.K);
    px(5, 10, 20, 1, P.k);
    px(20, 2, 4, 6, P.w);
    px(21, 4, 2, 2, P.r);
    for (const [x, y, c] of [
      [23, 24, '#c2baac'],
      [26, 22, '#f6f2e6'],
    ]) {
      px(x, y, 6, 9, P.K);
      px(x, y, 5, 8, c);
    }
    px(28, 24, 2, 3, P.r);
  });

  // used by the other files of this group
  Object.assign(kit, { FACE, sum, total });
}

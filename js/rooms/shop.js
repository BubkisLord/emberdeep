// Rooms — the shop.
'use strict';
{
  const kit = G.kits.rooms;
  const { R, N, RAR, rollRelic, drawRelic } = kit;

  // ============================================================ SHOP
  const price = b => Math.round(b * (1 + 0.4 * (Math.min(5, N()) - 1)) * [0.9, 1, 1.1][G.run.diff]);
  const CHAT = [
    'Welcome, warm-blooded customer!',
    'No refunds. No returns. No fire.',
    'I had legs like yours once. Sold them.',
    'Everything here fell off a skeleton.',
    'The Ember? Bad for business, the dark is.',
    'Lick nothing. Trust me.',
    'My cousin is a prince. Allegedly.',
    'Buy something before I get attached.',
    'Cracked walls hide things. So do I.',
    'I accept gold, and gold.',
  ];
  const THX = ['A pleasure! Mind the drip.', 'It suits you. Probably.', 'Sold! Ribbit. Pardon me.'];
  const NOPE = ['Your purse is croaking.', 'Come back heavier.', 'I am a toad, not a charity.'];
  G.objTypes.d_rug = {
    r: 1,
    flat: true,
    draw(c, o) {
      G.draw(c, 'd_rug', 0, o.dx, o.dy);
    },
  };
  G.objTypes.d_counter = {
    r: 1,
    draw(c, o) {
      G.draw(c, 'd_counter', 0, o.dx, o.dy);
    },
  };
  G.objTypes.d_post = { r: 9, solid: true, blockShot: true, draw() {} };
  const chat = (r, L) => {
    const k = G.objs.find(o => o.type === 'd_keeper' && o.room === r);
    if (k) G.setObj(k, { say: R.pick(L) });
  };
  G.objTypes.d_keeper = {
    r: 14,
    light: 60,
    label: 'Chat|Mossop|Peddler of the down-below',
    use(o) {
      chat(o.room, CHAT);
      G.castSfx('click', o.x, o.y);
    },
    onState(o, s) {
      if (s.say) o.sayT = o.t;
    },
    draw(c, o) {
      const b = o.t % 4.3;
      G.draw(c, 'd_keeper', b < 0.14 ? 3 : Math.floor(o.t * 2.5) % 3, o.dx, o.dy);
      if (o.sayT != null && o.t - o.sayT < 3.4) {
        const mx = Math.min(200, G.view.w - 24);
        const ls = G.textWrap ? G.textWrap(o.s.say, mx) : [o.s.say];
        const w = Math.max(...ls.map(s => (G.textW ? G.textW(s) : s.length * 5))) + 8;
        const h = ls.length * 10 + 3;
        const x = Math.round(o.dx);
        const y = Math.round(o.dy) - 29 - h;
        const ox = G.cam.ox || 0;
        const bx = Math.round(G.clamp(x - w / 2, ox + 4, Math.max(ox + 4, ox + G.view.w - w - 4)));
        const tx = G.clamp(x, bx + 4, bx + w - 4);
        c.fillStyle = '#0b0910';
        c.fillRect(bx - 1, y - 1, w + 2, h + 2);
        c.fillStyle = '#f6ecd2';
        c.fillRect(bx, y, w, h);
        c.fillRect(tx - 2, y + h, 5, 2);
        c.fillRect(tx - 1, y + h + 2, 2, 2);
        ls.forEach((s, i) => G.text(c, s, bx + (w >> 1), y + 3 + i * 10, '#3a2430', 'c'));
      }
    },
  };
  const WARE = {
    heart: ['Bottled Heart', 'Restore 3 health', 'd_heart'],
    key: ['Spare Key', 'Opens one iron chest', 'd_key'],
    ward: ['Ward Charm', 'Gain a 3-point shield', 'd_ward'],
    roll: ['Loaded Die', 'Swap the relic on the stall for another', 'd_die'],
  };
  G.objTypes.d_ware = {
    r: 7,
    solid: true,
    light: 26,
    label: (o, p) => {
      if (o.s.sold) return false;
      const w = WARE[o.s.k];
      return `Buy ${o.s.p}g|${o.s.k === 'relic' ? G.relicOffer(p, o.s.rel) : w[0] + '|' + w[1]}`;
    },
    use(o, p) {
      const s = o.s;
      if (s.sold) return;
      if (p.gold < s.p) {
        G.castSfx('deny', o.x, o.y);
        chat(o.room, NOPE);
        return;
      }
      if (s.k === 'heart' && p.hp >= p.maxHp) {
        G.castSfx('deny', o.x, o.y);
        chat(o.room, ['You look fine. Unfortunately.']);
        return;
      }
      G.addGold(-s.p, p);
      G.castSfx('buy', o.x, o.y);
      G.castFx('coin', o.x, o.y - 8);
      chat(o.room, THX);
      if (s.k === 'relic') {
        G.setObj(o, { sold: 1 });
        G.giveRelic(p, s.rel);
        G.castSfx('relic', p.x, p.y);
        G.castFx('d_ray', p.x, p.y, { color: RAR[G.relics[s.rel].rarity] });
      } else if (s.k === 'heart') {
        G.healPlayer(p, 3);
        G.setObj(o, { p: Math.round(s.p * 1.5) });
      } else if (s.k === 'key') {
        G.addKeys(1);
        G.setObj(o, { p: Math.round(s.p * 1.4) });
      } else if (s.k === 'ward') {
        G.shieldPlayer(p, 3);
        G.setObj(o, { p: Math.round(s.p * 1.5) });
      } else {
        G.setObj(o, { p: s.p + 10 });
        const used = [];
        for (const q of G.objs.slice()) {
          if (q.type === 'd_ware' && q.s.k === 'relic' && q.room === o.room) {
            const w = ware(used);
            if (w) {
              used.push(w.rel);
              G.setObj(q, { ...w, sold: 0 });
              G.castFx('d_poof', q.x, q.y - 8);
            }
          }
        }
      }
    },
    draw(c, o) {
      G.draw(c, 'd_stand', 0, o.dx, o.dy);
      if (o.s.sold) {
        G.text(c, 'SOLD', Math.round(o.dx), Math.round(o.dy) - 14, '#8a7a80', 'c');
        return;
      }
      if (o.s.k === 'relic') {
        drawRelic(c, o, o.dy - 16);
        G.drawOfferMark(c, o.s.rel, o.dx, o.dy - 30);
      } else {
        G.draw(c, WARE[o.s.k][2], 0, o.dx, o.dy - 14 + Math.sin(o.t * 2.6 + o.id) * 1.4);
      }
      const x = Math.round(o.dx);
      const y = Math.round(o.dy) + 13;
      const ok = G.locals().some(p => p.gold >= o.s.p);
      G.draw(c, 'd_tag', 0, x, y);
      G.draw(c, 'd_coin', 0, x - 8, y);
      G.text(c, String(o.s.p), x + 4, y - 4, ok ? '#ffd86a' : '#c85a5a', 'c');
    },
  };
  const ware = used => {
    const rel = (R.chance(0.35) && G.steer(used, 2)) || rollRelic(R.chance(0.12) ? 'cursed' : 2, used);
    return rel
      ? { k: 'relic', rel, p: price({ common: 140, rare: 200, epic: 280, cursed: 120 }[G.relics[rel].rarity] || 180) }
      : null;
  };

  // used by the other files of this group
  Object.assign(kit, { price, CHAT, chat, ware });
}

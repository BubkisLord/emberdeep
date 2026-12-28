// classrelics.js — a second relic for every hero, found only by that hero. Same rules as relics.js and build.js (see DESIGN.md).
// Each one leans on something the hero already does: Bulwark, burning, the Mark, kills, overheating, chords, busts, the dead, the light.
'use strict';
{
  const { st, every, chance, proc, ring, add, def, S } = G.rx;
  const { round, min, max, cos, sin } = Math;
  const lv = (p, id) => G.lvOf(p, id);
  const near = (x, y, r) => G.enemiesIn(x, y, r);
  // bright and chunky, like the rest of the relic shelf
  const PAL = {
    k: '#120e14',
    i: '#3e3a4c',
    I: '#6e6880',
    s: '#a8a2b8',
    W: '#f0ecf4',
    b: '#5a3420',
    B: '#9a6438',
    L: '#d8a060',
    g: '#9a6a20',
    G: '#e0a830',
    Y: '#ffe070',
    r: '#6a1820',
    R: '#c83a3a',
    P: '#ff7a6a',
    o: '#a89a78',
    O: '#e8dcb8',
    w: '#fff8e8',
    t: '#1e5a54',
    T: '#4ac0a8',
    u: '#3a2a5a',
    U: '#8a6ac8',
    f: '#ff7a2a',
    F: '#ffd060',
  };
  const art = s => {
    const L = s.trim().split(/\s+/);
    return px =>
      L.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          if (PAL[r[x]]) px(x, y, 1, 1, PAL[r[x]]);
        }
      });
  };
  const relic = (id, name, desc, o, pic, d2, d3) => {
    def('rare', id, name, desc, o, art(pic));
    S(id, d2, {}, d3, {});
  };

  // ───────── Warden ─────────
  relic(
    'knocker',
    'Iron Knocker',
    'Raising Bulwark knocks: foes right in front of you are shoved back and stunned for 1s.',
    {
      classes: ['warden'],
      onAbility(p, k) {
        if (k !== 'a1') return;
        const x = p.x + cos(p.aim) * 30;
        const y = p.y - 4 + sin(p.aim) * 30;
        const n = lv(p, 'knocker');
        G.nova(p, x, y, 40, n >= 2 ? 40 : 20, { kb: 240, status: { stun: 1 }, color: '#a07a2a', sfx: 'stomp' });
        if (n >= 3) G.clearBullets(x, y, 46);
      },
    },
    `
  ....kkkk....  ...kIssIk...  ..kIk..kIk..  ..ks....sk..  ..kIk..kIk..  ...kIssIk...  ....kGGk....  ...kGYYGk...  ..kgGkkGgk..  ..kgGk.kGk..  ...kggggk...  ....kkkk....`,
    'The knock hits twice as hard.',
    'It also knocks bullets out of the air in front of you.',
  );

  // ───────── Cinderwitch ─────────
  relic(
    'tinderbox',
    'Tinderbox',
    'Hitting a burning foe has a 15% chance to set every foe near it alight.',
    {
      classes: ['cinderwitch'],
      onHit(p, d, e, o) {
        if (!(e.flags & 2) || !proc(o)) return;
        if (!chance(p, lv(p, 'tinderbox') >= 2 ? 0.25 : 0.15)) return;
        const t = lv(p, 'tinderbox') >= 3 ? 5 : 3;
        for (const f of near(e.x, e.y, 64)) if (f !== e) add(f, { burn: t });
        G.castFx('r_tinder', round(e.x), round(e.y), {});
      },
    },
    `
  ............  ..kkkkkkkk..  .kBLLLLLLBk.  .kBbbbbbbBk.  .kkkkkkkkkk.  .kIssssssIk.  .kIs.fF.sIk.  .kIs.Ff.sIk.  .kIssssssIk.  .kIIIIIIIIk.  ..kkkkkkkk..  ............`,
    'The chance rises to 25%.',
    'What it sets alight burns 5s.',
  );

  // ───────── Falconer ─────────
  relic(
    'gauntlet',
    "Falconer's Gauntlet",
    'Killing a Marked foe readies Biscuit, Fetch! 4s sooner.',
    {
      classes: ['falconer'],
      onKill(p, k) {
        if (!(k.flags & 64)) return;
        p.cd.a1 = max(0, (p.cd.a1 || 0) - (lv(p, 'gauntlet') >= 2 ? 6 : 4));
        if (lv(p, 'gauntlet') >= 3) G.buffPlayer(p, 'haste', 2);
      },
    },
    `
  ............  ....kkk.....  ...kBLBk....  ..kBLLBBk...  ..kBLLLBkk..  ..kBBLLBBBk.  ..kbBBBBBBk.  ...kbBBBBk..  ...kRRRRRk..  ...krRrRrk..  ...kbbbbbk..  ....kkkkk...`,
    'It readies 6s sooner.',
    'It also gives you Haste for 2s.',
  );

  // ───────── Shade ─────────
  relic(
    'velvet',
    'Black Velvet Gloves',
    "Every kill takes 1.5s off Smoke Break's cooldown.",
    {
      classes: ['shade'],
      onKill(p) {
        p.cd.a2 = max(0, (p.cd.a2 || 0) - (lv(p, 'velvet') >= 2 ? 2.5 : 1.5));
        if (lv(p, 'velvet') >= 3) G.buffPlayer(p, 'haste', 1);
      },
    },
    `
  ............  .k.k.k......  kuku.uk.....  kukukuk.....  kuuuuuk.k...  kuUuuuukuk..  kuUuuuuuuk..  .kuuuuuuk...  .kuuuuuk....  ..kRRRRk....  ..krrrrk....  ...kkkk.....`,
    'Each kill takes off 2.5s.',
    'Each kill also gives you Haste for 1s.',
  );

  // ───────── Tinker ─────────
  relic(
    'mitts',
    'Asbestos Mitts',
    'Overheating grants 1 shield, at most every 8s, and every nail burns for 2s after.',
    {
      classes: ['tinker'],
      onOverheat(p) {
        st(p).hot = G.time + 2;
        if (p.shield < 2 && every(p, 'mit', lv(p, 'mitts') >= 2 ? 6 : 8)) G.shieldPlayer(p, 1, 2);
        if (lv(p, 'mitts') >= 3) G.nova(p, p.x, p.y, 60, 15, { status: { stun: 1 }, color: '#c8641e', sfx: 'steam' });
      },
      onHit(p, d, e, o) {
        if (proc(o) && G.time < (st(p).hot || 0)) add(e, { burn: 2 });
      },
    },
    `
  ............  ..kkk.......  .kOoOk.kk...  .kOoOOkOOk..  .kOOoOOoOk..  .kOOOoOOOk..  .kOOOOOOOk..  ..kOOOOOk...  ..kooooook..  ..kssssssk..  ...kkkkkk...  ............`,
    'A shield at most every 6s.',
    'Overheating also stuns everyone right next to you.',
  );

  // ───────── Chorister ─────────
  relic(
    'pitchpipe',
    'Pitch Pipe',
    'Every heavy chord gives you Haste for 1.5s and breaks bullets close to you.',
    {
      classes: ['chorister'],
      onChord(p) {
        const n = lv(p, 'pitchpipe');
        G.buffPlayer(p, 'haste', n >= 2 ? 2.5 : 1.5);
        if (n >= 3) G.buffPlayer(p, 'might', 1.5);
        G.clearBullets(p.x, p.y, 40);
      },
    },
    `
  ............  ....kkkk....  ...kGYYGk...  ..kGkGGkGk..  ..kGYGGYGk..  ..kGkGGkGk..  ...kGGGGk...  ....kGGk....  ....kggk....  ....kggk....  .....kk.....  ............`,
    'Haste lasts 2.5s.',
    'Each chord also gives you Might for 1.5s.',
  );

  // ───────── Gambler ─────────
  relic(
    'soreloser',
    "Sore Loser's Sleeve",
    'Going bust flings your whole hand out around you: a ring of cards that cuts every foe close by.',
    {
      classes: ['gambler'],
      onBust(p) {
        const n = lv(p, 'soreloser');
        ring(p, 12, { k: 'h_gcard', s: 260, life: 0.45, dmg: n >= 2 ? 30 : 20, kb: 30, sfx: 'shoot' }, G.R.f() * 6);
        if (n >= 3 && p.shield < 2) G.shieldPlayer(p, 1, 2);
      },
    },
    `
  ............  ............  ..kkkkkkk...  ..kwwwwwk...  ..kwRwRwk...  ..kwRRRwk...  ..kwwRwwk...  ..kkwwkwk...  ...kwkwwk...  ..kwwwkwk...  ..kwwwwwk...  ..kkkkkkk...  ............`,
    'The cards cut 50% deeper.',
    'Busting also grants 1 shield.',
  );

  // ───────── Angler ─────────
  relic(
    'talltale',
    'Tall Tale',
    'Every kill makes the fish bigger in the telling: +4% charge to The One That Got Away.',
    {
      classes: ['angler'],
      onKill(p) {
        p.ult = min(100, p.ult + (lv(p, 'talltale') >= 2 ? 6 : 4));
      },
      onAbility(p, k) {
        if (k === 'a1' && lv(p, 'talltale') >= 3) p.ult = min(100, p.ult + 5);
      },
    },
    `
  ............  ............  .k......kkk.  kOk.k.k.kOOk  .kOkOkOkOwOk  kOOOOOOOOOOk  .kOkOkOkOOOk  kOk.k.k.kOOk  .k......kkk.  ............  ............  ............`,
    'Each kill adds 6%.',
    'Hooking a foe adds 5% too.',
  );

  // ───────── Gravedigger ─────────
  const dead = p => G.minions.filter(m => m.pid === p.id && m.type === 'h_zomb');
  relic(
    'coffinnails',
    'Coffin Nails',
    'When one of your risen dead falls, it bursts in grave dirt: foes around it are hurt and slowed.',
    {
      classes: ['gravedigger'],
      update(p) {
        const s = st(p);
        const was = s.cn || new Map();
        const now = new Map(dead(p).map(m => [m.id, [m.x, m.y]]));
        const n = lv(p, 'coffinnails');
        for (const [id, [x, y]] of was) {
          if (now.has(id)) continue;
          G.nova(p, x, y, n >= 2 ? 64 : 48, 22, { status: { slow: 2.5 }, color: '#6a4428', sfx: 'crumble' });
          if (n >= 3 && p.shield < 2 && every(p, 'cn3', 10)) G.shieldPlayer(p, 1, 2);
        }
        s.cn = now;
      },
    },
    `
  ............  ....kkkk....  ...kBLLBk...  ..kBLsLLBk..  ..kBLsLLBk..  ..kBsssLBk..  ..kBLsLLBk..  ..kBLsLLBk..  ..kBLLLLBk..  ...kBLLBk...  ....kkkk....  ............`,
    'The burst is wider.',
    'Each burst grows 1 shield, at most every 10s.',
  );

  // ───────── Lamplighter ─────────
  const lit = (p, x, y) => G.lamplighter && G.lamplighter.lit(p, x, y);
  relic(
    'matchbox',
    'Box of Matches',
    'Killing a foe in your light lights a spare lamp where it fell, for 6s. Two spares burn at most.',
    {
      classes: ['lamplighter'],
      onKill(p, k) {
        if (!lit(p, k.x, k.y) || !G.lamplighter) return;
        const n = lv(p, 'matchbox');
        // spares do not count against her three lamps, so a run of kills spreads the street on its own
        const spares = G.lamplighter.lamps(p).filter(m => m.data.match);
        if (spares.length >= (n >= 2 ? 3 : 2)) G.delMinion(spares.sort((a, b) => a.life - b.life)[0]);
        G.lamplighter.plant(p, k.x, k.y, n >= 2 ? 10 : 6, { free: 1, tag: { match: 1 } });
        if (n >= 3) for (const f of near(k.x, k.y, 56)) add(f, { burn: 3 });
      },
    },
    `
  ............  ............  ..kkkkkkkkk.  ..kRRRRRRRk.  ..kRPPPPPRk.  ..kRRRRRRRk.  ..kBBBBBBBk.  ..kLkLkLkLk.  ..kLkLkLkLk.  ..kRkRkRkRk.  ..kkkkkkkkk.  ............`,
    'Spares burn 10s, and three can burn at once.',
    'The kill also sets foes around it alight.',
  );

  // ───────── Werewolf ─────────
  relic(
    'moonlocket',
    'Moon Locket',
    'Turning into the wolf starts your streak full.',
    { classes: ['werewolf'] },
    `
  .....kk.....  ....kGGk....  ....k..k....  ...kkkkkk...  ..kGGGGGGk..  .kGuuuuuuGk.  .kGuWWuuuGk.  .kGWWuuuuGk.  .kGWWuuuuGk.  ..kGWWuuGk..  ...kGGGGk...  ....kkkk....`,
    "The turn's burst reaches further.",
    'Each kill as the wolf adds twice as much time.',
  );

  // ───────── Vampire ─────────
  relic(
    'batwing',
    'Dried Bat Wing',
    'Leaving Bat Form, you come down in a burst of bats that nips every foe around you and tastes each.',
    { classes: ['vampire'] },
    `
  ............  .k........k.  .kk......kk.  .kuk....kuk.  .kuuk..kuuk.  .kuuukkuuuk.  ..kuuRRuuk..  ...kuRRuk...  ....kkkk....  ............  ............  ............`,
    'The burst reaches further.',
    'It also stuns for 0.6s.',
  );

  // ───────── Pirate ─────────
  relic(
    'deadmanscoin',
    "Dead Man's Coin",
    "Every dead man's round you fire takes 2s off Powder Keg.",
    { classes: ['pirate'] },
    `
  ............  ....kkkk....  ...kGGGGk...  ..kGYkkYGk..  ..kGkGGkGk..  ..kGGkkGGk..  ..kGkGGkGk..  ..kGYkkYGk..  ...kGGGGk...  ....kkkk....  ............  ............`,
    'It takes 3s off instead.',
    "Your first shot after Powder Keg goes off is a dead man's round too.",
  );

  Object.assign(G.fxTypes, {
    r_tinder(x, y) {
      G.part({ x, y, shape: 'ring', r0: 6, r1: 60, life: 0.35, col: '#c8641e', size: 2 });
      G.burst(x, y, 10, ['#ffb048', '#c8641e', '#3a1a10'], 90, 0.5, { size: 2 });
    },
  });
}

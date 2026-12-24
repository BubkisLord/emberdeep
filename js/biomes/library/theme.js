// Sunless Library — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const DARK = '#150c14';
  const kit = G.kits.floor2;
  const { hsh, mask, tileDraw, motes, rug, ev, drawActs, drawGrabs, stepActs } = kit;
  const BASE_DARK = 0.54;
  const BASE_SIGHT = 108;
  const shared = G.kits.library;
  const { DEC, drawRule, glows, posts } = shared;

  G.themes.library = {
    id: 'library',
    name: 'Sunless Library',
    subtitle: 'Do not read aloud.',
    floor: 2,
    void: '#05060f',
    edge: 'rgba(214,164,96,.55)',
    pitEdge: '#030409',
    dark: BASE_DARK,
    darkCol: '#04061c',
    sight: BASE_SIGHT,
    tiles: {
      floor: 'library_floor',
      wallTop: 'library_top',
      wallFace: 'library_face',
      pit: 'library_pit',
      haz: 'library_wax',
      spec: 'library_ink',
      low: 'library_low',
      crack: 'library_crack',
      door: 'library_door',
    },
    decor: DEC.map((_, i) => 'library_decor' + i),
    decorDensity: 10,
    props: [
      { type: 'library_candle', weight: 3 },
      { type: 'library_books', weight: 4 },
      { type: 'library_desk', weight: 2 },
    ],
    enemies: ['library_flutter', 'library_inkling', 'library_quill', 'library_scholar', 'library_tome'],
    boss: 'library_boss',
    bosses: ['library_boss', 'library_errata'],
    miniboss: 'library_volume',
    hazardStyle: { haz: 0.3, spec: 0.55, pit: 0.3, low: 1 },
    music: { root: 47, scale: 'harmonic', bpm: 94, mood: 'crypt' },
    onTile(p, tile) {
      if (tile === T.HAZ) {
        if (p.iframes <= 0) G.damagePlayer(p, 1, 'a candle');
        return;
      }
      p.slowMul = 0.55;
      p.data.f2ink = G.time;
      if (p.moving && ev(12)) {
        G.fx('fungal_spores', p.x, p.y + 2, { n: 2, s: 24, cols: ['#4a42b8', '#0a0a1e'] });
      }
    },
    drawTile(c, x, y, t) {
      if (t === T.SPEC) {
        tileDraw(c, 'library_ink', mask(x, y, T.SPEC) + 16 * (Math.floor(G.time * 1.6 + (hsh(x, y) % 2)) % 2), x, y);
        return true;
      }
      return false;
    },
    update(dt) {
      stepActs(dt);
      const th = G.themes.library;
      const b = G.enemyList.find(e => e.type === 'library_boss');
      const ink = G.locals().some(p => G.time - p.data.f2ink < 0.15 && G.time >= p.data.f2ink);
      th.dark = G.lerp(th.dark, b && b.anim === 6 ? 0.9 : BASE_DARK, 1 - Math.exp(-2.5 * dt));
      th.sight = G.lerp(th.sight, ink ? 62 : BASE_SIGHT, 1 - Math.exp(-4 * dt));
      if (shared.hushT > 0) {
        shared.hushT -= dt;
        if (!b) shared.hushT = 0;
      }
      if (shared.rule) {
        shared.rule.t += dt;
        if (shared.rule.t > shared.rule.tw + shared.rule.te + 0.3) shared.rule = null;
      }
      if (ev(40) && G.parts.length < 300 && Math.random() < 0.6) {
        G.part({
          x: G.cam.x + (Math.random() - 0.5) * 420,
          y: G.cam.y - 60 + (Math.random() - 0.5) * 180,
          vx: 8 - Math.random() * 16,
          vy: 14,
          life: 3.4,
          shape: 'fn',
          fn: (c, p) =>
            G.draw(c, 'library_leaf', p.t * 4, p.x + Math.sin(p.t * 2.4) * 10, p.y, {
              alpha: Math.min(0.7, p.t * 2, (p.life - p.t) * 1.5),
            }),
        });
      }
    },
    drawUnder(c) {
      rug(c, 'library_carpet', 0.7);
      for (const e of G.enemyList) {
        if (e.type === 'library_errata') G.draw(c, 'library_sheet', 0, e.x, e.y + 14);
      }
      drawActs(c, 0);
      for (const q of posts()) G.draw(c, 'library_candle', G.time * 7 + q.x, q.x, q.y + 12);
    },
    drawOver(c, ox, oy) {
      drawActs(c, 1);
      drawGrabs(c);
      drawRule(c, ox, oy);
      const dim = G.themes.library.dark > 0.75 ? 0.35 : 1;
      for (const g of glows()) {
        G.glow(c, g.x, g.y, g.r, g.col, (g.a + Math.sin(G.time * 11 + (g.h % 7)) * 0.04) * dim);
      }
      for (const o of G.objs) {
        if (o.type === 'library_candle') {
          G.glow(c, o.dx, o.dy - 18, 52, '#ffa53a', (0.34 + Math.sin(G.time * 10 + o.id) * 0.04) * dim);
        }
      }
      for (const q of posts()) {
        G.glow(c, q.x, q.y - 8, 60, '#ffa53a', (0.34 + Math.sin(G.time * 10 + q.x) * 0.04) * dim);
      }
      motes(26, ox, oy, 3, 3, (x, y, i, t) => {
        c.globalAlpha = 0.25 + 0.2 * Math.sin(t + i * 1.7);
        c.fillStyle = '#ffdc9a';
        c.fillRect(x + Math.round(Math.sin(t * 0.5 + i) * 5), y, 1, 1);
      });
      c.globalAlpha = 1;
      if (shared.hushT > 0) {
        const V = G.view;
        const a = Math.min(1, (shared.hushMax - shared.hushT) * 3, shared.hushT * 4);
        const b = G.enemy(shared.hushId);
        c.globalAlpha = 0.5 * a;
        c.fillStyle = '#04061c';
        for (const [x, y, w, h] of [
          [ox, oy, V.w, 12],
          [ox, oy + V.h - 12, V.w, 12],
          [ox, oy, 12, V.h],
          [ox + V.w - 12, oy, 12, V.h],
        ]) {
          c.fillRect(x, y, w, h);
        }
        c.globalAlpha = a;
        if (b) {
          const w = Math.round(Math.sin(G.time * 9));
          G.text(c, 'SHHH!', b.x + w, b.y - 92, '#fff4c0', 'c', 2);
          G.text(c, 'hold your fire', b.x, b.y - 74, '#ffb0a0', 'c');
          c.strokeStyle = '#ffd04a';
          for (let i = 0; i < 3; i++) {
            const R = ((G.time * 40 + i * 30) % 90) + 10;
            c.globalAlpha = a * (1 - R / 100) * 0.8;
            c.beginPath();
            c.arc(b.x, b.y - 24, R, 0, TAU);
            c.stroke();
          }
          c.globalAlpha = a;
          const k = Math.max(0, shared.hushT / shared.hushMax);
          c.fillStyle = DARK;
          c.fillRect(b.x - 27, b.y + 18, 54, 5);
          c.fillStyle = '#ffd04a';
          c.fillRect(b.x - 26, b.y + 19, 52 * k, 3);
        }
        c.globalAlpha = 1;
      }
    },
    lights: () => {
      const L = G.themes.library.dark > 0.75 ? glows() : [...glows(), ...posts()];
      const z = kit.acts.find(a => a.k === 'erase');
      return z ? [...L, ...z.isl.map(([x, y]) => ({ x, y, r: 40 }))] : L;
    },
  };
}

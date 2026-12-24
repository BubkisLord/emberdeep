// Sandglass Tomb — the biome itself: which tiles, props, enemies and bosses it uses.
'use strict';
{
  const T = G.T;
  const PI = Math.PI;
  const cos = Math.cos;
  const sin = Math.sin;
  const kit = G.kits.floor3;
  const { rnd, wind, stepWind, stepLooks, drawLooks, patch, fights, field, drawWind } = kit;

  // ---------- theme
  let centers = null;
  const dirty = () => {
    centers = null;
  };
  G.on('floor', dirty);
  G.on('tile', dirty);
  /** centre of the quicksand patch a tile belongs to (flood fill, cached until tiles change) */
  function sink(tx, ty) {
    const f = G.floor;
    if (!centers || centers.f !== f) centers = { f, m: new Map() };
    const k = ty * f.w + tx;
    const c = centers.m.get(k);
    if (c) return c;
    const q = [[tx, ty]];
    const seen = new Set([k]);
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < q.length && i < 400; i++) {
      const [x, y] = q[i];
      sx += x;
      sy += y;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const n = (y + b) * f.w + x + a;
        if (!seen.has(n) && G.tile(x + a, y + b) === T.SPEC) {
          seen.add(n);
          q.push([x + a, y + b]);
        }
      }
    }
    const o = { x: (sx / q.length + 0.5) * 16, y: (sy / q.length + 0.5) * 16, n: q.length };
    for (const n of seen) centers.m.set(n, o);
    return o;
  }
  let stormT = 11;
  G.themes.sands = {
    id: 'sands',
    name: 'Sandglass Tomb',
    subtitle: 'The kings are still inside.',
    floor: 3,
    void: '#1c0e14',
    edge: '#e8c07a',
    pitEdge: '#5c3a24',
    dark: 0.32,
    darkCol: '#1e0a1c',
    sight: 140,
    tiles: {
      floor: 'sands_floor',
      wallTop: 'sands_top',
      wallFace: 'sands_face',
      pit: 'sands_pit',
      haz: 'sands_haz',
      spec: 'sands_qs',
      low: 'sands_low',
      crack: 'sands_crack',
      door: 'sands_door',
    },
    specDir: false,
    decor: ['sands_dec'],
    decorDensity: 9,
    props: [
      { type: 'sands_jar', weight: 4 },
      { type: 'sands_hourglass', weight: 2 },
      { type: 'sands_brazier', weight: 3 },
    ],
    enemies: ['sands_scarab', 'sands_mummy', 'sands_djinn', 'sands_acolyte', 'sands_ushabti'],
    boss: 'sands_sphinx',
    miniboss: 'sands_scorpion',
    hazardStyle: { haz: 0.1, spec: 1, pit: 0.35, low: 0.6 },
    music: { root: 45, scale: 'harmonic', bpm: 108, mood: 'crypt' },
    onTile(p, t) {
      if (t === T.HAZ) {
        G.damagePlayer(p, 1, 'broken glass');
        return;
      }
      p.slowMul = 0.56;
      const s = sink(Math.floor(p.x / 16), Math.floor(p.y / 16));
      const d = G.dist(p.x, p.y, s.x, s.y);
      if (G.frame % 9 === 0) {
        G.part({ x: p.x + rnd(-6, 6), y: p.y + rnd(-1, 3), vy: -10, life: 0.4, col: '#f2d58e', size: 2 });
      }
      if (d < 5) return;
      const a = G.ang(p.x, p.y, s.x, s.y);
      const k = 21;
      return { x: cos(a) * k, y: sin(a) * k };
    },
    update(dt) {
      stepWind(dt);
      stepLooks();
      if (G.f3.haltT > 0) G.f3.haltT -= dt;
      if (!G.isHost()) return;
      if (!fights().length) return;
      stormT -= dt;
      if (stormT <= 0) {
        stormT = G.R.range(12, 18);
        wind(0, G.R.pick([0, PI, PI / 2]), 0, 26, 1.4, 2);
      }
    },
    drawTile(c, x, y, t) {
      if (t !== T.SPEC) return false;
      patch(c, x, y, t, 'sands_qs', 'sands_qs_e', (((G.time * 5) | 0) % 8) * 16 + (x & 3) + (y & 3) * 4);
      return true;
    },
    drawOver(c, ox, oy) {
      const V = G.view;
      c.save();
      c.fillStyle = '#ffe9a0';
      for (let i = 0; i < 4; i++) {
        const w = 26 + ((i * 9) % 23);
        const x = ((((i * 173 - ox * 1.0) % (V.w + 220)) + V.w + 220) % (V.w + 220)) - 60 + ox;
        c.globalAlpha = 0.06 + 0.025 * sin(G.time * 0.6 + i * 2);
        c.beginPath();
        c.moveTo(x, oy);
        c.lineTo(x + w, oy);
        c.lineTo(x + w - V.h * 0.45, oy + V.h);
        c.lineTo(x - V.h * 0.45, oy + V.h);
        c.fill();
      }
      c.restore();
      drawLooks(c);
      field(c, ox, oy, 46, 22, 5, 1.05, (x, y, i, u) => {
        c.globalAlpha = 0.3 + 0.5 * Math.abs(sin(G.time * 1.1 + i * 2));
        c.fillStyle = u > 0.7 ? '#fff6d0' : '#ffe09a';
        const s = u > 0.85 ? 2 : 1;
        c.fillRect(x, (y + sin(G.time * 0.9 + i) * 5) | 0, s, s);
      });
      c.globalAlpha = 1;
      drawWind(c, ox, oy, '#ffe9b0');
      for (const e of G.enemyList) {
        if (e.type === 'sands_sphinx' && e.aux > 0) {
          const X = Math.round(e.x);
          const Y = Math.round(e.y + 8 + sin(e.t * 1.7) * 2.5);
          const R = 16 + ((G.time * 2) % 1 < 0.5 ? 1 : 0);
          c.strokeStyle = '#ffef9a';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(X, Y, R, 0, TAU);
          c.stroke();
          c.lineWidth = 1;
          G.draw(c, 'sands_sym', e.aux - 1, X, Y, { sx: 1.35 });
        }
      } // the question, always above the gloom
      if (G.f3.haltT > 0) {
        c.globalAlpha = 0.13;
        c.fillStyle = '#2fd0bc';
        c.fillRect(ox, oy, V.w, V.h);
        c.globalAlpha = 1;
        for (const b of G.bullets) {
          if (b.halt && b.delay > 0) {
            G.draw(c, 'sands_frozen', 0, b.x, b.y);
            c.fillStyle = '#ff7ab0';
            for (let q = 7; q < 12; q += 2) c.fillRect((b.x + cos(b.a) * q) | 0, (b.y + sin(b.a) * q) | 0, 1, 1);
          }
        }
      }
    },
  };
}

// ground.js — how a floor is laid: ground, walls, pits, barriers and the big pieces that lie across several tiles.
// The pictures are js/art/ground_<biome>.png (see ground-art.js). Everything here follows from the map alone, so it looks the same on every machine.
'use strict';
{
  const T = G.T;
  const RAISE = 5; // a barrier stands this much higher than its tile, over the one behind it
  const DARK = '#0b0810';
  /** sizes a group of barrier tiles is made of, biggest first */
  const LOW_SIZES = [
    [2, 2],
    [3, 1],
    [1, 3],
    [2, 1],
    [1, 2],
    [1, 1],
  ];
  const isWall = t => t === T.WALL || t === T.CRACK || t === T.ILLUS || t === T.VOID;
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const isFace = (x, y) => isWall(G.tile(x, y)) && !isWall(G.tile(x, y + 1));
  /** floor, or the front of a wall: what a wall top ends against */
  const isOpen = (x, y) => !isWall(G.tile(x, y)) || isFace(x, y);

  let barriers = new Map(); // tile index -> {name, frame, cx, cy}: which drawing, and which of its tiles
  let pieces = new Map(); // the same for the big floor pieces

  const picture = name => G.sprites['ground_' + G.floor.theme.id + '_' + name];
  const part = (ctx, name, frame, sx, sy, w, h, x, y) => {
    const sprite = picture(name);
    if (!sprite) return false;
    ctx.drawImage(sprite.frames[frame % sprite.frames.length], sx, sy, w, h, x, y, w, h);
    return true;
  };
  /** one tile of a picture that repeats */
  const repeating = (ctx, name, x, y, color) => {
    const sprite = picture(name);
    if (sprite) part(ctx, name, 0, (x * 16) % sprite.w, (y * 16) % sprite.h, 16, 16, x * 16, y * 16);
    else {
      ctx.fillStyle = color;
      ctx.fillRect(x * 16, y * 16, 16, 16);
    }
  };

  /** Puts neighbouring barrier tiles together into as few and as big ones as possible */
  function joinBarriers() {
    const { w, tiles } = G.floor;
    const joined = new Map();
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] !== T.LOW || joined.has(i)) continue;
      const free = ([wide, deep]) => {
        for (let cy = 0; cy < deep; cy++) {
          for (let cx = 0; cx < wide; cx++) {
            const k = i + cy * w + cx;
            if (tiles[k] !== T.LOW || joined.has(k)) return false;
          }
        }
        return true;
      };
      const [wide, deep] = LOW_SIZES.find(free);
      const name = `low_${wide}x${deep}`;
      const frame = (hash(i % w, (i / w) | 0) >>> 4) & 1;
      for (let cy = 0; cy < deep; cy++) {
        for (let cx = 0; cx < wide; cx++) joined.set(i + cy * w + cx, { name, frame, cx, cy });
      }
    }
    return joined;
  }

  /** Lays a few big pieces in every room: never on top of each other, only on plain floor */
  function layPieces() {
    const f = G.floor;
    const laid = new Map();
    const names = [];
    while (picture('piece' + names.length)) names.push('piece' + names.length);
    for (const room of f.rooms) {
      if (!names.length || room.type === 'boss') continue;
      const R = G.rng(`ground ${f.seed} ${room.x} ${room.y}`);
      let left = Math.min(8, Math.round((room.w * room.h) / 45));
      const order = [];
      while (order.length < left) order.push(...R.shuffle(names.slice()));
      for (const name of order) {
        if (!left--) break;
        const sprite = picture(name);
        const wide = sprite.w / 16;
        const deep = sprite.h / 16;
        if (wide > room.w || deep > room.h) continue;
        for (let tries = 0; tries < 12; tries++) {
          const x = R.i(room.x, room.x + room.w - wide);
          const y = R.i(room.y, room.y + room.h - deep);
          const cells = [];
          for (let cy = 0; cy < deep; cy++) {
            for (let cx = 0; cx < wide; cx++) cells.push([(y + cy) * f.w + x + cx, { name, frame: 0, cx, cy }]);
          }
          if (cells.some(([k]) => f.tiles[k] !== T.FLOOR || laid.has(k))) continue;
          for (const [k, cell] of cells) laid.set(k, cell);
          break;
        }
      }
    }
    return laid;
  }

  function paintWall(ctx, x, y) {
    const X = x * 16;
    const Y = y * 16;
    if (isFace(x, y)) {
      const sprite = picture('face');
      if (sprite) part(ctx, 'face', y, X % sprite.w, 0, 16, 16, X, Y);
      else {
        ctx.fillStyle = '#5a5470';
        ctx.fillRect(X, Y, 16, 16);
      }
      const hung = G.ground.hung(x, y);
      if (hung >= 0) part(ctx, 'orn', hung, 0, 0, 16, 16, X, Y);
      return;
    }
    repeating(ctx, 'top', x, y, '#1c1828');
    const nearFloor = [-1, 0, 1].some(i => [-1, 0, 1].some(j => isOpen(x + i, y + j)));
    if (nearFloor) {
      // the rim of a wall catches some light, solid rock behind it does not
      ctx.fillStyle = 'rgba(255,255,255,.09)';
      ctx.fillRect(X, Y, 16, 16);
    }
    if (isOpen(x + 1, y)) part(ctx, 'rim', 0, 4, Y % 96, 4, 16, X + 12, Y);
    if (isOpen(x - 1, y)) part(ctx, 'rim', 0, 0, Y % 96, 4, 16, X, Y);
    if (!isWall(G.tile(x, y - 1))) part(ctx, 'face', y, X % 240, 0, 16, 3, X, Y);
  }

  function paintPit(ctx, x, y) {
    const sprite = G.sprites[G.floor.theme.tiles.pit];
    if (sprite) ctx.drawImage(sprite.frames[hash(x, y) % sprite.frames.length], x * 16, y * 16);
    else {
      ctx.fillStyle = '#050308';
      ctx.fillRect(x * 16, y * 16, 16, 16);
    }
    G.ground.pitSides(ctx, x, y);
  }

  function paintFloor(ctx, x, y, t) {
    const X = x * 16;
    const Y = y * 16;
    repeating(ctx, 'floor', x, y, '#3a3648');
    const piece = t === T.FLOOR && pieces.get(y * G.floor.w + x);
    if (piece) part(ctx, piece.name, 0, piece.cx * 16, piece.cy * 16, 16, 16, X, Y);
    if (t === T.HAZ) return;
    // shade below a wall and to the right of one
    if (isWall(G.tile(x, y - 1))) {
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.fillRect(X, Y, 16, 4);
      ctx.fillStyle = 'rgba(0,0,0,.15)';
      ctx.fillRect(X, Y + 4, 16, 3);
    }
    if (isWall(G.tile(x - 1, y))) {
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.fillRect(X, Y, 3, 16);
    }
  }

  /** a barrier stands out from the floor: a dark line round it, and its shadow to the right and below */
  function paintBarrierShade(ctx, x, y) {
    const { w } = G.floor;
    const X = x * 16;
    const Y = y * 16;
    const at = (cx, cy) => barriers.has(cy * w + cx);
    if (at(x, y)) return;
    const shade = (color, ...box) => {
      ctx.fillStyle = color;
      ctx.fillRect(...box);
    };
    if (at(x, y - 1)) {
      shade('rgba(0,0,0,.4)', X, Y, 16, 3);
      shade('rgba(0,0,0,.2)', X, Y + 3, 16, 2);
    }
    // beside one, or beside the part of the one in front that stands higher than its tile
    for (const [dx, line, shadow] of [
      [-1, X, X + 1],
      [1, X + 15, null],
    ]) {
      const beside = at(x + dx, y);
      if (!beside && !at(x + dx, y + 1)) continue;
      const from = beside ? 0 : 16 - RAISE;
      shade(DARK, line, Y + from, 1, 16 - from);
      if (shadow != null) shade('rgba(0,0,0,.28)', shadow, Y + from, 3, 16 - from);
    }
    if (at(x, y + 1)) shade(DARK, X, Y + 15 - RAISE, 16, 1);
  }

  function paintBarrier(ctx, x, y) {
    paintBarrierShade(ctx, x, y);
    const it = barriers.get(y * G.floor.w + x);
    if (it && !part(ctx, it.name, it.frame, it.cx * 16, RAISE + it.cy * 16, 16, 16, x * 16, y * 16)) {
      ctx.fillStyle = '#667';
      ctx.fillRect(x * 16, y * 16, 16, 16);
    }
    const below = barriers.get((y + 1) * G.floor.w + x);
    if (below && below.cy === 0) {
      part(ctx, below.name, below.frame, below.cx * 16, 0, 16, RAISE, x * 16, y * 16 + 16 - RAISE);
    }
  }

  G.ground = {
    /** a new floor: decide where everything lies, before the first tile is painted */
    lay() {
      barriers = joinBarriers();
      pieces = layPieces();
    },
    /** a tile changed. Returns the other tiles that look different now, as [x, y] */
    changed(x, y) {
      const { w, tiles } = G.floor;
      const i = y * w + x;
      if ((tiles[i] === T.LOW) === barriers.has(i)) return [];
      const old = barriers;
      barriers = joinBarriers();
      const differs = k => {
        const a = old.get(k);
        const b = barriers.get(k);
        return !a || !b || a.name !== b.name || a.frame !== b.frame || a.cx !== b.cx || a.cy !== b.cy;
      };
      const tilesToPaint = [];
      for (const k of new Set([...old.keys(), ...barriers.keys()])) {
        if (differs(k)) tilesToPaint.push([k % w, (k / w) | 0], [k % w, ((k / w) | 0) - 1]);
      }
      return tilesToPaint;
    },
    paint(ctx, x, y) {
      const t = G.tile(x, y);
      if (t === T.VOID) return;
      if (isWall(t)) {
        paintWall(ctx, x, y);
        const crack = t === T.CRACK && G.sprites[G.floor.theme.tiles.crack];
        if (crack) ctx.drawImage(crack.frames[0], x * 16, y * 16);
        if (t === T.ILLUS) {
          // the faint sign of a wall that is not there
          ctx.fillStyle = 'rgba(255,255,255,.05)';
          ctx.fillRect(x * 16 + 3, y * 16 + 5, 10, 1);
        }
      } else if (t === T.PIT) paintPit(ctx, x, y);
      else paintFloor(ctx, x, y, t);
      paintBarrier(ctx, x, y);
    },
    /** the sides of a hole, drawn over whatever is seen in it */
    pitSides(ctx, x, y) {
      if (G.tile(x, y - 1) !== T.PIT) part(ctx, 'lip', 0, (x * 16) % 240, 0, 16, 14, x * 16, y * 16);
      if (G.tile(x, y + 1) !== T.PIT) part(ctx, 'lip', 0, (x * 16) % 240, 0, 16, 1, x * 16, y * 16 + 15);
    },
    /** what hangs on the wall here: a frame of the biome's 'orn' picture, or -1 */
    hung(x, y) {
      const sprite = picture('orn');
      const h = hash(x, y);
      return sprite && G.tile(x, y) === T.WALL && isFace(x, y) && h % 7 === 0 ? (h >>> 8) % sprite.frames.length : -1;
    },
  };
}

// Interface — your health on a wide screen: blood in a vial that hangs from a chain at the bottom right, block as quicksilver on top of it.
// The glass, the iron and both liquids are pictures (js/art/vial.png); this file says how high they stand and how they move.
'use strict';
{
  const shared = G.kits.ui;
  const { clamp, H, J, calm, healthMemory, isLow, lossOf, near, seeThrough } = shared;

  // The picture holds the vial at seven leans, STEP degrees apart; in every one the ring is at RING.
  const RING = { x: 55, y: 10 };
  const LEAN = 20.5;
  const STEP = 1.3;
  const MIDDLE = 3;
  // along the vial, measured from the ring: where the liquid is full, and where it is empty
  const FULL = 27;
  const EMPTY = 100;
  // half the width of the glass, at distances from the ring
  const GLASS = [
    [24, 5.2],
    [31, 6.9],
    [50, 7.6],
    [72, 7.2],
    [90, 5.8],
    [102, 4],
  ];
  // the columns of the picture that have glass in them
  const FIRST = 12;
  const LAST = 58;
  const WIDTH = 72;

  const halfWidth = t => {
    for (let i = 1; i < GLASS.length; i++) {
      const [from, a] = GLASS[i - 1];
      const [to, b] = GLASS[i];
      if (t <= to) return a + ((b - a) * (t - from)) / (to - from);
    }
    return GLASS[GLASS.length - 1][1];
  };
  /** something that swings back to rest: `stiff` how fast, `drag` how soon it is still */
  const swingBack = (o, stiff, drag, dt) => {
    o.speed += (-stiff * stiff * o.at - drag * o.speed) * dt;
    o.at += o.speed * dt;
  };

  /** how the vial hangs and how its liquids stand, carried on from the last frame */
  function motionOf(p, m, lost) {
    const dt = Math.min(J.dt, 0.05);
    let v = H.vial;
    if (!v || v.id !== p.id) {
      v = H.vial = { id: p.id, blood: p.hp, block: p.shield, swing: { at: 0, speed: 0 }, tilt: { at: 0, speed: 0 } };
      v.most = Math.max(p.maxHp, p.hp + p.shield);
      v.x = p.x;
      v.pace = 0;
    }
    const ease = Math.min(1, dt * 12);
    // a loss shows at once (the pale piece drains after it), a gain rises
    v.blood = p.hp < v.blood ? p.hp : v.blood + (p.hp - v.blood) * ease;
    v.block += (p.shield - v.block) * ease;
    if (Math.abs(v.block - p.shield) < 0.02) v.block = p.shield;
    // more than fits: the scale shrinks until it does
    v.most += (Math.max(p.maxHp, p.hp + p.shield) - v.most) * ease;
    if (calm() || !dt) {
      v.swing.at = v.tilt.at = v.swing.speed = v.tilt.speed = 0;
      v.x = p.x;
      return v;
    }
    // it lags behind when you start, stop and turn; a jump to another place is not a walk
    const pace = Math.abs(p.x - v.x) > 30 ? v.pace : clamp((p.x - v.x) / dt, -260, 260);
    const push = clamp(pace - v.pace, -60, 60);
    v.x = p.x;
    v.pace = pace;
    v.swing.speed += push * 0.05;
    v.tilt.speed += push * 0.012;
    if (lost > 0) {
      v.swing.speed += 16;
      v.tilt.speed += 3.2;
    }
    swingBack(v.swing, 5.5, 1.7, dt);
    swingBack(v.tilt, 11, 2.6, dt);
    v.swing.at = clamp(v.swing.at, -MIDDLE * STEP, MIDDLE * STEP);
    v.tilt.at = clamp(v.tilt.at, -0.4, 0.4);
    return v;
  }

  /** Lines engraved in the glass, one for every second health, square to its side: a shallow groove with light on its lower edge. */
  function engraving(c, p, v, sin, cos) {
    let every = 2;
    while (p.maxHp / every > 12) every += every === 2 ? 3 : 5;
    // Every line is the same two steps of three pixels, which is the lean of the glass; only its place is rounded.
    const run = 3;
    for (let hp = every; hp < p.maxHp; hp += every) {
      const along = EMPTY - ((EMPTY - FULL) * hp) / v.most;
      // the middle of the line lies where the blood stands with that much health
      const across = halfWidth(along) - 1.5 - run;
      const t = along - (across * sin) / cos;
      const x = Math.round(RING.x - sin * t + cos * across) - run;
      const y = Math.round(RING.y + cos * t + sin * across) - 1;
      for (const step of [0, 1]) {
        c.fillStyle = 'rgba(8,6,16,.42)';
        c.fillRect(x + step * run, y + step, run, 1);
        c.fillStyle = 'rgba(226,236,246,.2)';
        c.fillRect(x + step * run, y + step + 1, run, 1);
      }
    }
  }

  function drawVial(c, p, x, y) {
    const { m, lost } = healthMemory(p);
    const v = motionOf(p, m, lost);
    const lean = clamp(MIDDLE + Math.round(v.swing.at / STEP), 0, MIDDLE * 2);
    const angle = ((LEAN + (lean - MIDDLE) * STEP) * Math.PI) / 180;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const picture = name => G.sprites['vial_' + name].frames[lean];
    const alongOf = amount => EMPTY - (EMPTY - FULL) * clamp(amount / v.most, 0, 1);
    const ripple = calm() ? 0 : 0.5 + 1.6 * Math.max(0, 1 - Math.min(m.hit, m.broke, m.healed) / 0.8);
    /** the y of a surface in one column of the picture: level, but for the sloshing */
    const surface = (amount, column) => {
      const along = alongOf(amount);
      const off = column - (RING.x - sin * along);
      return Math.round(RING.y + cos * along + v.tilt.at * off + ripple * Math.sin(H.ph * 3.2 + column * 0.55));
    };
    c.save();
    c.translate(x, y);
    c.drawImage(G.sprites.vial_chain.frames[0], 51, -8);
    c.drawImage(picture('glass'), 0, 0);
    const pour = (name, column, from, to) => {
      if (to > from) c.drawImage(picture(name), column, from, 1, to - from, column, from, 1, to - from);
    };
    const bottom = picture('glass').height;
    const shown = Math.max(m.shown, v.blood);
    const glows = isLow(p) && Math.sin(H.ph * 9) > 0.4;
    const flash = (m.hit < 0.08 || m.healed < 0.08) && !calm();
    for (let column = FIRST; column <= LAST; column++) {
      const blood = v.blood > 0 ? surface(v.blood, column) : bottom;
      let top = blood;
      if (shown > v.blood) {
        top = surface(shown, column);
        pour('pale', column, top, blood);
      }
      if (v.blood > 0) {
        pour(flash ? 'bloodtop' : 'blood', column, blood, bottom);
        if (glows) {
          c.globalAlpha = 0.35;
          pour('bloodtop', column, blood, bottom);
          c.globalAlpha = 1;
        }
        pour('bloodtop', column, blood, blood + 1);
      }
      if (v.block > 0.05) {
        const block = Math.min(surface(shown + v.block, column), top);
        pour(m.broke < 0.08 && !calm() ? 'silvertop' : 'silver', column, block, top);
        pour('silvertop', column, block, Math.min(block + 1, top));
      }
    }
    if (!calm() && v.blood > 0) {
      const high = alongOf(v.blood);
      for (let i = 0; i < 4; i++) {
        const age = (H.ph * (0.16 + i * 0.03) + i * 0.29) % 1;
        const along = EMPTY - 6 - age * (EMPTY - 10 - high);
        if (along < high + 3) continue;
        const across = (i - 1.5) * 1.6 + Math.sin(H.ph * 2 + i) * 0.8;
        c.fillStyle = '#ec6a62';
        c.fillRect(Math.floor(RING.x - sin * along + cos * across), Math.floor(RING.y + cos * along), 1, 1);
      }
    }
    engraving(c, p, v, sin, cos);
    c.restore();
    if (lost > 0) {
      const along = alongOf(p.hp + lost / 2);
      lossOf(lost, x + RING.x - sin * along, y + RING.y + cos * along);
    }
  }
  /** your health in the bottom right corner; right and bottom are the edges of what may be used */
  function healthVial(c, p, right, bottom) {
    const x = right - WIDTH - 5;
    const y = bottom - 134;
    const behind = near(p, x + 10, y + 10, WIDTH - 14, 110);
    seeThrough(c, 'vial', behind, [x, y - 8, WIDTH + 5, 142], to => drawVial(to, p, x, y));
  }

  // used by the other files of this group
  Object.assign(shared, { healthVial, VIAL_W: WIDTH });
}

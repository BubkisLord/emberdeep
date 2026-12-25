// Interface — the iron plates on the left: your health, block, statuses and abilities, and smaller plates for friends.
'use strict';
{
  const shared = G.kits.ui;
  const { clamp, C, H, J, col, iconOf, cIcon, calm, shards, ability } = shared;

  const IRON = { dark: '#17141f', line: '#3a3546', edge: '#575064', rivet: '#857c90', well: '#262231' };
  // from the lit top edge of a bar down to its shaded underside
  const BLOOD = ['#ee5a4a', '#c42a3a', '#8f1f2c', '#5c1420'];
  const STEEL = ['#b4d6ee', '#6a9cc8', '#3a6690', '#24405e'];
  // what was just lost, before it drains away
  const PALE = '#efe0c8';
  const DOWN = '#8f1f2c';
  const WIDTH = 172;
  const HEIGHT = 54;
  const FRIEND_W = 92;

  const box = (c, x, y, w, h, edge) => {
    c.fillStyle = C.ink;
    c.fillRect(x - 1, y, w + 2, h);
    c.fillRect(x, y - 1, w, h + 2);
    c.fillStyle = edge;
    c.fillRect(x, y, w, h);
    c.fillStyle = IRON.dark;
    c.fillRect(x + 1, y + 1, w - 2, h - 2);
  };
  const ironBox = (c, x, y, w, h) => {
    box(c, x, y, w, h, IRON.line);
    c.fillStyle = IRON.edge;
    c.fillRect(x + 1, y + 1, w - 2, 1);
    for (const [rx, ry] of [
      [x, y],
      [x + w - 3, y],
      [x, y + h - 3],
      [x + w - 3, y + h - 3],
    ]) {
      c.fillStyle = IRON.edge;
      c.fillRect(rx, ry, 3, 3);
      c.fillStyle = IRON.rivet;
      c.fillRect(rx + 1, ry + 1, 1, 1);
    }
  };
  const face = (c, p, x, y, w, h, drop = 0) => {
    const portrait = G.sprites['h_' + p.cls + '_portrait'];
    if (!portrait) return;
    const im = portrait.frames[0];
    const sx = Math.max(0, Math.round((im.width - w) / 2));
    const sy = Math.max(0, Math.round((im.height - h) / 2) - drop);
    const sw = Math.min(w, im.width);
    const sh = Math.min(h, im.height - sy);
    const alpha = c.globalAlpha;
    if (p.downed) c.globalAlpha = 0.45;
    c.drawImage(
      im,
      sx,
      sy,
      sw,
      sh,
      x + Math.round((w - sw) / 2),
      y + Math.max(0, Math.round((h - im.height) / 2)),
      sw,
      sh,
    );
    c.globalAlpha = alpha;
  };
  const shaded = (c, x, y, w, h, tones) => {
    if (w <= 0) return;
    for (let row = 0; row < h; row++) {
      const depth = row / (h - 1);
      c.fillStyle = tones[depth < 0.2 ? 0 : depth < 0.55 ? 1 : depth < 0.85 ? 2 : 3];
      c.fillRect(x, y + row, w, 1);
    }
  };

  /** What the bar shows of somebody's health: remembers the last hit, for the pale piece that drains after it. */
  function healthMemory(p) {
    const m = J.hpv[p.id] || (J.hpv[p.id] = { hp: p.hp, block: p.shield, shown: p.hp, hit: 9, healed: 9, broke: 9 });
    m.hit += J.dt;
    m.healed += J.dt;
    m.broke += J.dt;
    if (p.hp < m.hp) m.hit = 0;
    if (p.hp > m.hp) m.healed = 0;
    if (p.shield < m.block) {
      m.broke = 0;
      m.had = m.block;
    }
    const lost = m.hp - p.hp;
    m.hp = p.hp;
    m.block = p.shield;
    if (m.shown < p.hp) m.shown = p.hp;
    if (m.hit > 0.3) m.shown = Math.max(p.hp, m.shown - J.dt * p.maxHp * 0.9);
    return { m, lost };
  }
  const isLow = p => p.hp > 0 && p.hp <= Math.max(2, p.maxHp * 0.25);
  /** a friend's health; block lies over it from the start */
  function lifeBar(c, p, x, y, w, h) {
    const { m } = healthMemory(p);
    const at = hp => Math.round((w * clamp(hp, 0, p.maxHp)) / p.maxHp);
    c.fillStyle = C.ink;
    c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#1c1824';
    c.fillRect(x, y, w, h);
    c.fillStyle = PALE;
    c.fillRect(x, y, at(m.shown), h);
    shaded(c, x, y, at(p.hp), h, BLOOD);
    if (p.shield > 0 && !p.downed) {
      shaded(c, x, y, at(p.shield), h, STEEL);
      c.fillStyle = C.ink;
      c.fillRect(x + at(p.shield), y, 1, h);
    }
  }

  // ---------- the vial ----------
  // How tall each column of the fittings is, against the full height of the vial.
  // The foot is turned iron with a point; the neck is glass, then cork, then a cap of sealing wax.
  const FOOT = [-12, -10, -8, -10, -12, -8, -4, 0, 0, -2];
  const NECK = [
    [-2, 'iron'],
    [0, 'iron'],
    [0, 'iron'],
    [-6, 'glass'],
    [-6, 'glass'],
    [-7, 'cork'],
    [-7, 'cork'],
    [-5, 'wax'],
    [-4, 'wax'],
    [-5, 'wax'],
  ];
  const STUFF = {
    iron: ['#a39bb0', '#6f667f', '#4a4358', '#2e2938'],
    glass: ['#9fb2c4', '#46566a', '#2c3646', '#1c232e'],
    cork: ['#b98d5e', '#8f6540', '#6b482e', '#46301f'],
    wax: ['#c8505a', '#8f1f2c', '#66141f', '#420c15'],
  };
  /** one upright column, round like a turned rod: lit a little below its top, dark underneath */
  const rod = (c, x, mid, tall, stuff) => {
    const tones = STUFF[stuff];
    const top = mid - (tall >> 1);
    for (let row = 0; row < tall; row++) {
      const depth = tall < 3 ? 0.4 : row / (tall - 1);
      c.fillStyle = tones[depth < 0.12 ? 1 : depth < 0.32 ? 0 : depth < 0.6 ? 1 : depth < 0.85 ? 2 : 3];
      c.fillRect(x, top + row, 1, 1);
    }
  };
  const fitting = (c, x, mid, h, columns) => {
    const heights = columns.map(([less]) => Math.max(1, h + less));
    c.fillStyle = C.ink;
    heights.forEach((tall, i) => c.fillRect(x + i - 1, mid - (tall >> 1) - 1, 3, tall + 2));
    heights.forEach((tall, i) => rod(c, x + i, mid, tall, columns[i][1]));
  };
  const VIAL_ENDS = FOOT.length + NECK.length;
  // the blood from the top of the glass to the bottom
  const BLOOD_ROWS = [
    '#7d1a28',
    '#b52a38',
    '#d8424a',
    '#cc3642',
    '#bb2c3a',
    '#a62534',
    '#8f1f2c',
    '#741826',
    '#54101c',
  ];
  const BLOOD_BRIGHT = [
    '#b83a44',
    '#e8606a',
    '#ff8a80',
    '#f56a62',
    '#e8554f',
    '#d04444',
    '#b53640',
    '#962a34',
    '#6e1a26',
  ];
  const STEEL_ROWS = [
    '#6d8096',
    '#a9bccd',
    '#c6d6e2',
    '#9fb3c6',
    '#8298ae',
    '#6d8399',
    '#586d84',
    '#44576c',
    '#303f51',
  ];
  const rowOf = (rows, row, tall) => rows[Math.min(rows.length - 1, Math.floor((row / tall) * rows.length))];
  /** Somebody at this machine: their health as blood in a lying vial, block as steel round its start. `h` is odd. */
  function vial(c, p, x, y, w, h) {
    const { m, lost } = healthMemory(p);
    if (m.hit < 0.28 && !calm()) x += Math.floor(m.hit * 40) % 2 ? 1 : -1;
    const mid = y + (h >> 1);
    const left = x + FOOT.length;
    const wide = w - VIAL_ENDS;
    const top = y + 2;
    const tall = h - 4;
    const at = hp => Math.round((wide * clamp(hp, 0, p.maxHp)) / p.maxHp);
    // glass
    c.fillStyle = C.ink;
    c.fillRect(left, y, wide, h);
    c.fillStyle = '#56667a';
    c.fillRect(left, y + 1, wide, 1);
    c.fillStyle = '#2b3442';
    c.fillRect(left, y + h - 2, wide, 1);
    c.fillStyle = '#15131d';
    c.fillRect(left, top, wide, tall);
    c.fillStyle = '#1e1c29';
    c.fillRect(left, top + 1, wide, Math.floor(tall / 2));
    // blood: its face swells and leans, harder after a hit
    const unrest = calm() ? 0 : 0.7 + 2.6 * Math.max(0, 1 - m.hit / 0.8) + 1.4 * Math.max(0, 1 - m.healed / 0.8);
    const reach = (hp, row) => {
      const end = at(hp);
      if (hp <= 0 || hp >= p.maxHp) return end;
      const bulge = 1.6 * Math.sin((Math.PI * (row + 0.5)) / tall);
      return clamp(Math.round(end - 1 + bulge + unrest * Math.sin(H.ph * 3.2 + row * 0.55)), 1, wide);
    };
    const pulse = isLow(p) && Math.sin(H.ph * 9) > 0.4;
    for (let row = 0; row < tall; row++) {
      const end = reach(p.hp, row);
      const ghost = reach(m.shown, row);
      if (ghost > end) {
        c.fillStyle = m.hit < 0.1 ? '#ffffff' : PALE;
        c.fillRect(left, top + row, ghost, 1);
      }
      if (!end) continue;
      c.fillStyle = rowOf(pulse ? BLOOD_BRIGHT : BLOOD_ROWS, row, tall);
      c.fillRect(left, top + row, end, 1);
      if (p.hp < p.maxHp) {
        c.fillStyle = '#f0766a';
        c.fillRect(left + end - 1, top + row, 1, 1);
      }
    }
    // a few bubbles on their way up
    const full = at(p.hp);
    if (!calm() && tall > 6) {
      for (let i = 0; i < 5; i++) {
        const age = (H.ph * (0.35 + i * 0.05) + i * 0.37) % 1;
        const bx = Math.round((0.12 + i * 0.19) * wide + Math.sin(H.ph * 2 + i) * 1.2);
        if (bx > full - 4) continue;
        c.fillStyle = age > 0.85 ? '#f0a098' : '#e0626a';
        c.fillRect(left + bx, top + Math.round((1 - age) * (tall - 2)), 1, 1);
      }
    }
    // every second point of health is scratched into the glass
    c.fillStyle = 'rgba(11,8,20,.75)';
    for (let hp = 2; hp < p.maxHp; hp += 2) c.fillRect(left + at(hp), top + tall - 3, 1, 3);
    if (p.shield > 0 && p.hp > 0)
      blockSleeve(c, p, left, top, wide, tall, Math.max(at(p.shield), G.textW(p.shield) + 4));
    if ((m.broke < 0.09 || m.healed < 0.09) && !calm()) {
      const struck = m.broke < 0.09;
      c.fillStyle = struck ? '#e6f4ff' : '#ffd0c0';
      c.fillRect(left, top, struck ? Math.max(at(m.had), 9) : full, tall);
    }
    // light on the glass
    const alpha = c.globalAlpha;
    c.globalAlpha = alpha * 0.4;
    c.fillStyle = '#ffffff';
    c.fillRect(left + 3, top + 1, Math.round(wide * 0.42), 1);
    c.fillRect(left + 6 + Math.round(wide * 0.42), top + 1, 5, 1);
    c.fillRect(left + wide - 9, top + 1, 5, 1);
    c.globalAlpha = alpha;
    fitting(
      c,
      x,
      mid,
      h,
      FOOT.map(less => [less, 'iron']),
    );
    fitting(c, left + wide, mid, h, NECK);
    // iron points that hold the glass
    for (const [px, dir] of [
      [left, 1],
      [left + wide - 1, -1],
    ]) {
      for (const [n, long] of [
        [0, 5],
        [1, 3],
        [2, 1],
      ]) {
        const from = dir > 0 ? px : px - long + 1;
        c.fillStyle = n ? STUFF.iron[1] : STUFF.iron[0];
        c.fillRect(from, y + 1 + n, long, 1);
        c.fillStyle = n ? STUFF.iron[2] : STUFF.iron[3];
        c.fillRect(from, y + h - 2 - n, long, 1);
      }
    }
    if (lost > 0) {
      shards(left + full + at(lost) / 2, mid, 6 * lost, ['#ff8a7a', '#e8404a', '#fff'], 75, { life: 0.5 });
      if (!calm()) G.sfx('crack');
    }
    G.text(c, Math.max(0, p.hp) + '/' + p.maxHp, left + wide - 4, mid - 4, '#fff', 'r');
  }
  function blockSleeve(c, p, x, y, wide, tall, long) {
    long = Math.min(long, wide);
    const thick = p.shield >= p.hp ? tall - 2 : tall;
    if (thick < tall) {
      // it would hide the health altogether: let the last of the blood show under it
      c.fillStyle = '#e8424a';
      c.fillRect(x, y + thick, Math.round((wide * p.hp) / p.maxHp), 2);
    }
    for (let row = 0; row < thick; row++) {
      c.fillStyle = rowOf(STEEL_ROWS, row, thick);
      c.fillRect(x, y + row, long, 1);
    }
    c.fillStyle = C.ink;
    c.fillRect(x + long, y, 1, thick);
    c.fillStyle = '#dce8f0';
    c.fillRect(x + long - 1, y, 1, thick - 2);
    G.text(c, p.shield, x + Math.round(long / 2), y + (tall >> 1) - 4, '#fff', 'c');
  }

  // ---------- statuses ----------
  const GLYPHS = {
    cold: ['#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#'],
    worse: ['..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
    power: ['...#...', '..###..', '.#####.', '...#...', '...#...', '..###..', '...#...'],
    speed: ['##.##..', '.##.##.', '..##.##', '...##.#', '..##.##', '.##.##.', '##.##..'],
    ward: ['#######', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
    hidden: ['.......', '..###..', '.#...#.', '#..#..#', '.#...#.', '..###..', '.......'],
  };
  const GLYPH_OF = { chill: 'cold', veil: 'hidden', lightsout: 'hidden' };
  for (const id of ['haste', 'overtime', 'd_quick', 'm_quick', 'r_dinner']) GLYPH_OF[id] = 'speed';
  for (const id of ['guard', 'bulwark', 'grace', 'harmony', 'd_stone', 'm_mirror', 'b_feast']) GLYPH_OF[id] = 'ward';

  /** what is on somebody, the bad things first */
  const statusesOf = p =>
    Object.keys(p.buffs)
      .filter(id => G.buffs[id] && G.buffs[id].name)
      .sort((a, b) => !!G.buffs[b].debuff - !!G.buffs[a].debuff);
  const tagWidth = id => G.textW(G.buffs[id].name) + 14;
  /** one named status; the line under it runs down with its time */
  function statusTag(c, p, id, x, y) {
    const status = G.buffs[id];
    const left = p.buffs[id];
    const longest = H.bmax || (H.bmax = {});
    const key = p.id + id;
    // the longest time seen since it began: the full length of the line
    if (!(left <= longest[key])) longest[key] = left;
    const w = tagWidth(id);
    const tint = status.color || (status.debuff ? C.red : C.green);
    const fading = left < 1.5 && !calm() && Math.floor(left * 6) % 2;
    const alpha = c.globalAlpha;
    c.globalAlpha = alpha * 0.85;
    c.fillStyle = status.debuff ? '#2a0c16' : C.ink;
    c.fillRect(x, y, w, 12);
    c.globalAlpha = alpha;
    c.fillStyle = status.debuff ? C.red : tint;
    c.fillRect(x, y, 1, 12);
    c.fillStyle = fading ? C.dim : tint;
    GLYPHS[GLYPH_OF[id] || (status.debuff ? 'worse' : 'power')].forEach((line, row) => {
      for (let i = 0; i < 7; i++) if (line[i] === '#') c.fillRect(x + 3 + i, y + 2 + row, 1, 1);
    });
    G.text(c, status.name, x + 12, y + 1, fading ? C.dim : tint);
    c.fillStyle = IRON.well;
    c.fillRect(x + 1, y + 11, w - 1, 1);
    c.fillStyle = tint;
    c.fillRect(x + 1, y + 11, Math.round((w - 1) * clamp(left / (longest[key] || 1), 0, 1)), 1);
  }
  /** rows of statuses no wider than `w`, stacked away from y in the direction `step`; gives the y behind them */
  function statusRows(c, p, x, y, w, step, most) {
    const ids = statusesOf(p);
    for (const key in H.bmax)
      if (key.startsWith(p.id) && !(key.slice(String(p.id).length) in p.buffs)) delete H.bmax[key];
    let at = 0;
    let rows = 0;
    for (const id of ids.slice(0, most)) {
      if (at && at + tagWidth(id) > w) {
        at = 0;
        rows++;
      }
      statusTag(c, p, id, x + at, y + rows * step);
      at += tagWidth(id) + 3;
    }
    return ids.length ? y + (rows + 1) * step : y;
  }

  // ---------- plates ----------
  /** your own plate with everything in it, for screens with room */
  function heroPlate(c, p, x, y, scheme) {
    ironBox(c, x, y, WIDTH, HEIGHT);
    c.fillStyle = IRON.line;
    c.fillRect(x + 42, y + 2, 1, HEIGHT - 4);
    face(c, p, x + 3, y + 3, 38, 36);
    c.fillStyle = IRON.well;
    c.fillRect(x + 3, y + 40, 38, 11);
    G.text(c, G.people.heroes[p.cls] || '', x + 23, y + 41, C.parch, 'c');
    vial(c, p, x + 46, y + 3, 123, 15);
    ['dash', 'alt', 'a1', 'a2', 'ult'].forEach((slot, i) => ability(c, p, slot, x + 59 + i * 23, y + 30, 10, scheme));
  }
  /** a friend's plate */
  function smallPlate(c, p, x, y) {
    box(c, x, y, FRIEND_W, 20, p.downed ? DOWN : IRON.line);
    c.fillStyle = col(p.slot);
    c.fillRect(x + 1, y + 1, 2, 18);
    face(c, p, x + 3, y + 1, 18, 18, 2);
    c.save();
    c.beginPath();
    c.rect(x, y, FRIEND_W - (p.downed ? 30 : 8), 20);
    c.clip();
    G.text(c, p.name, x + 25, y + 1, p.downed ? C.red : C.parch);
    c.restore();
    if (p.downed) G.text(c, 'Down', x + FRIEND_W - 3, y + 1, C.red, 'r');
    else if (p.ult >= 100) {
      c.fillStyle = C.glow;
      c.fillRect(x + FRIEND_W - 6, y + 3, 3, 5);
    }
    lifeBar(c, p, x + 25, y + 13, FRIEND_W - 29, 4);
  }
  /** your own plate where the abilities are elsewhere */
  function ownSmallPlate(c, p, x, y, w) {
    box(c, x, y, w, 20, p.downed ? DOWN : IRON.line);
    face(c, p, x + 1, y + 1, 18, 18, 2);
    vial(c, p, x + 21, y + 3, w - 23, 13);
  }
  const friendsOf = me => G.players.filter(p => p !== me && !p.local);
  const near = (p, x, y, w, h) => {
    const px = p.x - G.cam.ox;
    const py = p.y - G.cam.oy;
    return px > x - 8 && px < x + w + 8 && py > y - 4 && py < y + h + 22;
  };
  /** the left side of a wide screen, from the bottom up; it goes faint while you walk behind it */
  function leftSide(c, me, x, bottom, scheme) {
    const y = bottom - HEIGHT;
    const friends = friendsOf(me);
    const high = friends.length * 24 + 18;
    const behind = near(me, x, y, WIDTH, HEIGHT) || near(me, x, y - high, friends.length ? FRIEND_W : 0, high);
    H.sideA = clamp((H.sideA == null ? 1 : H.sideA) + (behind ? -4 : 4) * J.dt, 0.4, 1);
    let to = c;
    if (H.sideA < 1) {
      // drawn whole on its own sheet first, so what lies on top of each other fades as one
      if (!H.side || H.side.height !== G.view.h) H.side = G.canvas(260, G.view.h);
      to = H.side.getContext('2d');
      to.clearRect(0, 0, 260, G.view.h);
    }
    heroPlate(to, me, x, y, scheme);
    let top = statusRows(to, me, x, y - 16, WIDTH, -14, 6);
    top = Math.min(top, y - 16) - 11;
    for (const p of friends) {
      smallPlate(to, p, x, top);
      top -= 24;
    }
    if (to === c) return;
    c.globalAlpha = H.sideA;
    c.drawImage(H.side, 0, 0);
    c.globalAlpha = 1;
  }
  /** friends under each other, for narrow and touch screens; gives the y behind them */
  function friendList(c, me, x, y) {
    for (const p of friendsOf(me)) {
      smallPlate(c, p, x + 1, y + 1);
      y += 24;
    }
    return y;
  }

  // ---------- what you carry ----------
  function purse(c, p, keys, x, y) {
    shared.spr(c, 'u_coin', H.goldT > 0 ? H.ph * 14 : 0, x, y);
    if (H.gold !== p.gold) {
      H.gold += Math.sign(p.gold - H.gold) * Math.max(1, Math.ceil(Math.abs(p.gold - H.gold) * 0.15));
      H.goldT = 0.4;
      J.tick -= J.dt;
      if (J.tick <= 0) {
        J.tick = 0.06;
        G.sfx('tick', null, null, 1.5);
      }
    } else {
      H.goldT -= J.dt;
    }
    G.text(c, H.gold, x + 9, y - (H.goldT > 0.3 && !calm() ? 2 : 0), H.goldT > 0.3 ? '#fff' : C.glow);
    keyCount(c, keys, x + 15 + G.textW(H.gold), y);
  }
  const purseWidth = keys => 26 + G.textW(H.gold) + G.textW(keys);
  function keyCount(c, keys, x, y) {
    shared.spr(c, 'u_key', 0, x, y);
    G.text(c, keys, x + 11, y, C.parch);
  }
  /** the newest `most` relics; `place(i)` gives the middle of the i-th */
  function relicIcons(c, p, most, place) {
    const all = G.shown(p);
    const seen = all.slice(-most);
    seen.forEach((id, i) => {
      const [x, y] = place(i);
      const stars = G.lvOf(p, id);
      cIcon(c, iconOf((G.relics[id] || {}).icon), x, y, '?', { alpha: 0.92 });
      for (let k = 0; stars > 1 && k < stars; k++) {
        c.fillStyle = C.ink;
        c.fillRect(x - stars * 2 + k * 4, y + 4, 5, 4);
        c.fillStyle = '#ffd860';
        c.fillRect(x - stars * 2 + 1 + k * 4, y + 5, 3, 2);
      }
    });
    if (all.length > most) {
      const [x, y] = place(most);
      G.text(c, '+' + (all.length - most), x, y - 4, C.dim, 'c');
    }
    return seen.length;
  }

  // used by the other files of this group
  Object.assign(shared, {
    vial,
    ownSmallPlate,
    leftSide,
    friendList,
    statusRows,
    purse,
    purseWidth,
    keyCount,
    relicIcons,
    PLATE_W: WIDTH,
  });
}

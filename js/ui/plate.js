// Interface — the iron plates on the left: your health, block, statuses and abilities, and smaller plates for friends.
'use strict';
{
  const shared = G.kits.ui;
  const { clamp, C, H, J, col, iconOf, cIcon, calm, shards, ability } = shared;

  const IRON = { dark: '#17141f', line: '#3a3546', edge: '#575064', rivet: '#857c90', well: '#262231' };
  // from the lit top edge of a bar down to its shaded underside
  const BLOOD = ['#ee5a4a', '#c42a3a', '#8f1f2c', '#5c1420'];
  const STEEL = ['#b4d6ee', '#6a9cc8', '#3a6690', '#24405e'];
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
    if (p.shield < m.block) m.broke = 0;
    const lost = m.hp - p.hp;
    m.hp = p.hp;
    m.block = p.shield;
    if (m.shown < p.hp) m.shown = p.hp;
    if (m.hit > 0.3) m.shown = Math.max(p.hp, m.shown - J.dt * p.maxHp * 0.9);
    return { m, lost };
  }
  /** Block lies over the last part of the health: that part breaks first. `own`: the bar of somebody at this machine. */
  function lifeBar(c, p, x, y, w, h, own) {
    const { m, lost } = healthMemory(p);
    const at = hp => Math.round((w * clamp(hp, 0, p.maxHp)) / p.maxHp);
    if (own && m.hit < 0.28 && !calm()) x += Math.floor(m.hit * 40) % 2 ? 1 : -1;
    c.fillStyle = C.ink;
    c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#1c1824';
    c.fillRect(x, y, w, h);
    if (m.shown > p.hp) {
      c.fillStyle = m.hit < 0.1 ? '#ffffff' : '#efe0c8';
      c.fillRect(x + at(p.hp), y, at(m.shown) - at(p.hp), h);
    }
    shaded(c, x, y, at(p.hp), h, BLOOD);
    const low = own && p.hp > 0 && p.hp <= Math.max(2, p.maxHp * 0.25);
    if (low && Math.sin(H.ph * 9) > 0.4) {
      c.fillStyle = '#ff9a8a';
      c.fillRect(x, y, at(p.hp), Math.ceil(h / 3));
    }
    if (p.shield > 0 && p.hp > 0) {
      const from = at(p.hp - p.shield);
      const to = at(p.hp);
      shaded(c, x + from, y, to - from, h, STEEL);
      c.fillStyle = C.ink;
      if (from > 0) c.fillRect(x + from - 1, y, 1, h);
      c.fillStyle = '#e6f4ff';
      c.fillRect(x + to - 1, y, 1, h);
      if (h > 6) {
        c.fillStyle = STEEL[0];
        for (let rivet = from + 2; rivet < to - 2; rivet += 6) c.fillRect(x + rivet, y + h - 3, 1, 1);
      }
    }
    if (own && (m.broke < 0.09 || m.healed < 0.09) && !calm()) {
      c.fillStyle = m.broke < 0.09 ? '#e6f4ff' : '#ffd0c0';
      c.fillRect(x, y, at(p.hp), h);
    }
    if (h > 6) {
      const alpha = c.globalAlpha;
      c.globalAlpha = alpha * 0.65;
      c.fillStyle = C.ink;
      for (let hp = 2; hp < p.maxHp; hp += 2) c.fillRect(x + at(hp), y + 1, 1, h - 2);
      c.globalAlpha = alpha;
    }
    if (own && lost > 0) {
      shards(x + at(p.hp) + at(lost) / 2, y + h / 2, 6 * lost, ['#ff8a7a', '#e8404a', '#fff'], 75, { life: 0.5 });
      if (!calm()) G.sfx('crack');
    }
  }
  const lifeText = (c, p, x, y) => {
    // more block than health cannot be laid over it: say how much
    const more = p.shield > p.hp ? '+' + p.shield : '';
    G.text(c, Math.max(0, p.hp) + '/' + p.maxHp, x - (more ? G.textW(more) + 2 : 0), y, '#fff', 'r');
    if (more) G.text(c, more, x, y, STEEL[0], 'r');
  };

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
    lifeBar(c, p, x + 47, y + 6, 120, 10, true);
    lifeText(c, p, x + 165, y + 7);
    ['dash', 'alt', 'a1', 'a2', 'ult'].forEach((slot, i) => ability(c, p, slot, x + 59 + i * 23, y + 30, 10, scheme));
  }
  /** a small plate: a friend's, or your own where the abilities are elsewhere */
  function smallPlate(c, p, x, y, w, own) {
    box(c, x, y, w, 20, p.downed ? DOWN : IRON.line);
    c.fillStyle = own ? C.ember : col(p.slot);
    c.fillRect(x + 1, y + 1, 2, 18);
    face(c, p, x + 3, y + 1, 18, 18, 2);
    const name = own ? G.people.heroes[p.cls] || p.name : p.name;
    c.save();
    c.beginPath();
    c.rect(x, y, w - (p.downed || own ? 30 : 8), 20);
    c.clip();
    G.text(c, name, x + 25, y + 1, p.downed ? C.red : C.parch);
    c.restore();
    if (p.downed) G.text(c, 'Down', x + w - 3, y + 1, C.red, 'r');
    else if (own) lifeText(c, p, x + w - 3, y + 1);
    else if (p.ult >= 100) {
      c.fillStyle = C.glow;
      c.fillRect(x + w - 6, y + 3, 3, 5);
    }
    lifeBar(c, p, x + 25, y + (own ? 12 : 13), w - 29, own ? 5 : 4, own);
  }
  const friendsOf = me => G.players.filter(p => p !== me && !p.local);
  const friendRow = (c, p, x, y) => {
    smallPlate(c, p, x, y, FRIEND_W, false);
    const worst = p.downed ? null : statusesOf(p)[0];
    if (worst) statusTag(c, p, worst, x + FRIEND_W + 4, y + 4);
  };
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
      friendRow(to, p, x, top);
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
      friendRow(c, p, x + 1, y + 1);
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
    lifeBar,
    smallPlate,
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

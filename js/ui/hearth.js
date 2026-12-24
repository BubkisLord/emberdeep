// Interface — the hearth: permanent upgrades.
'use strict';
{
  const shared = G.kits.ui;
  const {
    ui,
    clamp,
    hero,
    heroIds,
    iconOf,
    calm,
    dom,
    scr,
    h,
    btn,
    pic,
    animate,
    portrait,
    screens,
    draw,
    wt,
    rot,
    scrap,
    frame,
  } = shared;

  // ---------- hearth ----------
  /** the old twelve upgrades, kept so that saves from before the tree still count and the screen works without perks.js */
  const HEARTH = [
    ['warm', 'Warm Blood', 'u_n_warm', 2, [40, 110], 'maxHp', 1, r => `+${r} health`],
    ['sparks', 'Hotter Sparks', 'u_n_sparks', 4, [25, 50, 85, 130], 'dmg', 0.03, r => `+${r * 3}% damage`],
    ['head', 'Clear Head', 'u_n_head', 3, [30, 60, 100], 'cdr', -0.03, r => `Abilities recharge ${r * 3}% faster`],
    [
      'boots',
      'Broken-in Boots',
      'u_n_boots',
      3,
      [25, 50, 80],
      'speed',
      2,
      r => `+${(r * 2.5).toFixed(1).replace('.0', '')}% move speed`,
    ],
    ['bellows', 'Bellows', 'u_n_bellows', 3, [30, 60, 100], 'rate', 0.03, r => `+${r * 3}% attack speed`],
    ['heart', 'Stoked Heart', 'u_n_heart', 3, [30, 55, 90], 'ultGain', 0.06, r => `Ultimate charges ${r * 6}% faster`],
    [
      'quick',
      'Quick Step',
      'u_n_quick',
      3,
      [35, 65, 105],
      'dashCd',
      -0.04,
      r => `Dash ready ${(r * 0.04).toFixed(2)}s sooner`,
    ],
    ['keen', 'Keen Edge', 'u_n_keen', 3, [35, 65, 105], 'crit', 0.02, r => `+${r * 2}% critical chance`],
    ['change', 'Loose Change', 'u_n_change', 3, [25, 45, 75], '$gold', 12, r => `Start with ${r * 12} gold`],
    ['coals', 'Banked Coals', 'u_n_coals', 2, [90, 170], 'armor', 0.04, r => `${r * 4}% chance to shrug off 1 damage`],
    ['reach', 'Long Reach', 'u_n_reach', 2, [60, 120], 'range', 0.06, r => `+${r * 6}% range`],
    ['keep', 'Keepsake', 'u_n_keep', 1, [220], '$relic', 1, () => 'Start each run with a common relic'],
  ];
  const OLDT = HEARTH.map(([id, name, icon, max, cost, , , tx], i) => ({
    id,
    branch: 'hearth',
    kind: 'stat',
    name,
    desc: tx,
    max,
    cost,
    req: i > 2 ? [HEARTH[i - 3][0]] : [],
    x: i % 3,
    y: -((i / 3) | 0),
    icon,
  }));
  const OLDP = {
    buildMeta: s => {
      const m = { stats: {} };
      for (const [id, , , mx, , st, per] of HEARTH) {
        const r = Math.min(s.hearth[id] || 0, mx);
        if (!r) continue;
        if (st[0] === '$') {
          m[st.slice(1)] = r * per;
        } else {
          m.stats[st] = Math.round(per * r * 1000) / 1000;
        }
      }
      return m;
    },
    canBuy: (s, id) => {
      const n = OLDT.find(q => q.id === id);
      const r = s.hearth[id] || 0;
      return r >= n.max
        ? 'Fully kindled'
        : n.req.some(q => !s.hearth[q])
          ? 'Locked'
          : s.embers < n.cost[r]
            ? 'Not enough embers'
            : true;
    },
    buy: (s, id) => {
      if (OLDP.canBuy(s, id) !== true) return false;
      const n = OLDT.find(q => q.id === id);
      s.embers -= n.cost[s.hearth[id] || 0];
      s.hearth[id] = (s.hearth[id] || 0) + 1;
      return true;
    },
  };
  const newTree = () => !!(G.techTree && G.progress);
  const PG = () => (newTree() ? G.progress : OLDP);
  const asL = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const tree = () => (newTree() ? (Array.isArray(G.techTree) ? G.techTree : Object.values(G.techTree)) : OLDT);
  const nodeOf = id => tree().find(n => n.id === id);
  const rankN = n =>
    newTree() && PG().rank
      ? PG().rank(G.save, n.id)
      : Math.min(n.max || 1, +((newTree() ? G.save.tree || {} : G.save.hearth)[n.id] || 0));
  const rank = id => {
    const n = nodeOf(id);
    return n ? rankN(n) : 0;
  };
  const txt = (n, r) => {
    try {
      return String(typeof n.desc === 'function' ? n.desc(r) : n.desc || '');
    } catch (e) {
      return '';
    }
  };
  /** meta object handed to the run config for this machine's players */
  ui.meta = cls => {
    let m;
    try {
      m = PG().buildMeta(G.save, cls || shared.pickDefault()) || {};
    } catch (e) {
      G.err('meta', e);
      m = {};
    }
    m.stats = m.stats || {};
    return m;
  };
  G.on('floor', f => {
    if (f.n !== 1 || G.run.loop || G.run.metaDone) return;
    G.run.metaDone = true;
    setTimeout(() => {
      if (!G.run || G.run.floorN !== 1) return;
      for (const p of G.locals()) {
        if (p.meta && p.meta.relic && G.rollRelic && Object.keys(G.relics).length) {
          try {
            const id = G.rollRelic(G.R, { rarity: 'common', luck: 0, exclude: p.relics, cls: p.cls });
            if (id) G.giveRelic(p, id);
          } catch (e) {
            G.err('keepsake', e);
          }
        }
      }
      if (G.isHost()) {
        for (const p of G.players) {
          if (p.meta && p.meta.gold) G.addGold(p.meta.gold, p);
        }
      }
    }, 3800);
  });
  /** everything the screen needs to know about a node */
  function nodeState(n) {
    const r = rankN(n),
      full = r >= (n.max || 1),
      cost = full ? 0 : asL(n.cost)[Math.min(r, asL(n.cost).length - 1)] || 0,
      need = asL(n.req).some(q => rank(q)) ? [] : asL(n.req) /* any one neighbour will do */,
      rival = asL(n.excl).find(q => q !== n.id && rank(q)),
      short = Math.max(0, cost - G.save.embers);
    let can = true;
    if (!full) {
      try {
        can = PG().canBuy(G.save, n.id);
      } catch (e) {
        can = 'Not yet';
      }
    }
    const st = full
      ? 'full'
      : rival && !r
        ? 'shut'
        : can === true
          ? 'can'
          : short && !(need.length && !r)
            ? 'poor'
            : 'locked';
    return { r, full, cost, need, rival, short, can, st };
  }
  const KIND = { stat: 'Kindling', perk: 'Perk', ability: 'New ability', pact: 'Pact' };
  const pactOn = n => {
    if (PG().pactOn) return PG().pactOn(G.save, n.id);
    const P = G.save.pacts || {};
    const k = n.perk || n.id;
    return Array.isArray(P) ? P.includes(k) || P.includes(n.id) : !!(P[n.id] || P[k]);
  };
  const pactSet = (n, v) => {
    const pg = PG();
    if (pg.toggle) {
      pg.toggle(G.save, n.id, v);
    } else {
      const P = (G.save.pacts = G.save.pacts || {});
      if (v) {
        P[n.id] = 1;
      } else {
        delete P[n.id];
      }
    }
    G.persist();
    shared.pushMe();
  };
  /** a pact's text as [what it gives, what it takes] */
  const pactLines = (n, r = 1) => {
    const k = (G.perks || {})[n.perk || n.id] || {};
    const g = n.gain || k.gain;
    const c = n.price || n.pay || k.cost || k.price;
    if (g || c) return [g, c].map(q => (typeof q === 'function' ? q(r) : q || ''));
    const t = txt(n, r).split(/\s*(?:\||\n|; but |, but |\. But |\. (?=[A-Z−-]))\s*/i);
    return [t[0], t.slice(1).join(' ')];
  };
  let hTab = 'hearth';
  let hSel = {};
  let hSure = null;
  let hView = {};
  let burnt = null;
  const uPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2;
  /** node positions in css px; whatever units the tree is written in, the closest two end up a comfortable distance apart */
  const layC = {};
  function treeLay(b) {
    const u = uPx();
    const L = tree().filter(n => n.branch === b);
    const key = b + u + L.length + newTree();
    if (layC[key]) return layC[key];
    let mdx = 1e9;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    for (const a of L) {
      x0 = Math.min(x0, a.x);
      y0 = Math.min(y0, a.y);
      x1 = Math.max(x1, a.x);
      y1 = Math.max(y1, a.y);
      for (const c of L) {
        if (a !== c) mdx = Math.min(mdx, Math.max(Math.abs(a.x - c.x), Math.abs(a.y - c.y) * 0.84));
      }
    }
    const k = L.length > 1 && mdx > 0 ? (62 * u) / mdx : 1;
    const pad = 46 * u;
    const P = {};
    for (const n of L) P[n.id] = [Math.round((n.x - x0) * k + pad), Math.round((n.y - y0) * k + pad)];
    if (
      L.filter(n => !asL(n.req).length).length > 1 &&
      x0 < 0 &&
      x1 > 0 &&
      y0 < 0 &&
      y1 > 0 &&
      !L.some(n => !n.x && !n.y)
    ) {
      P[''] = [Math.round(-x0 * k + pad), Math.round(-y0 * k + pad)];
    }
    // several roots round an empty middle: they all start from the fire itself
    return (layC[key] = { L, P, w: Math.round((x1 - x0) * k + pad * 2), h: Math.round((y1 - y0) * k + pad * 2.2), u });
  }
  /** branches: charred until the node above them is lit. t 0..1 = how far a fresh flame has run */
  function drawBranches(c, Y, t) {
    const x = c.getContext('2d');
    const p = G.pen(x);
    const u = Y.u;
    x.clearRect(0, 0, c.width, c.height);
    for (const n of Y.L) {
      for (const q of asL(n.req).length ? asL(n.req) : ['']) {
        const A = Y.P[q];
        const B = Y.P[n.id];
        if (!A || !B) continue;
        const on = rank(n.id) > 0 && (!nodeOf(q) || rank(q) > 0);
        const near = !on && (rank(q) > 0 || rank(n.id) > 0);
        const R = G.rng(q + n.id);
        const ax = A[0] / u;
        const ay = A[1] / u;
        const bx = B[0] / u;
        const by = B[1] / u;
        const len = Math.hypot(bx - ax, by - ay);
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const bow = R.range(-0.1, 0.1) * len;
        const ph = R.f() * 6;
        const run = on && burnt && burnt.id === n.id ? t : 1;
        for (let i = 0; i <= len; i++) {
          const k = i / len;
          const w = Math.sin(k * 3.14) * bow + Math.sin(k * 9 + ph) * 1.4;
          const X = ax + (bx - ax) * k + nx * w;
          const Yy = ay + (by - ay) * k + ny * w;
          const th = 5 - Math.abs(k - 0.1) * 1.6;
          const fire = on && k <= run;
          p(X - th / 2 - 1, Yy - th / 2 - 1, th + 2, th + 2, '#07060b');
          if (i % 13 === 6 && k > 0.15 && k < 0.85) {
            const s = R.f() < 0.5 ? -1 : 1;
            const l = R.i(4, 8);
            for (let j = 0; j < l; j++) {
              p(
                X + nx * s * j + ((bx - ax) / len) * j * 0.7,
                Yy + ny * s * j + ((by - ay) / len) * j * 0.7,
                2,
                2,
                fire ? '#b8481f' : near ? '#5a3628' : '#2c1a20',
              );
            }
          }
        }
        for (let i = 0; i <= len; i++) {
          const k = i / len;
          const w = Math.sin(k * 3.14) * bow + Math.sin(k * 9 + ph) * 1.4;
          const X = ax + (bx - ax) * k + nx * w;
          const Yy = ay + (by - ay) * k + ny * w;
          const th = 5 - Math.abs(k - 0.1) * 1.6;
          const fire = on && k <= run;
          const g = (i * 7 + ((ph * 9) | 0)) % 11;
          p(X - th / 2, Yy - th / 2, th, th, fire ? (g < 3 ? '#e8762a' : '#c4511f') : near ? '#8a5a38' : '#3a2428');
          if (fire) {
            p(X - th / 2 + 1, Yy - th / 2 + 1, th - 2, th - 2, g < 4 ? '#ffd98a' : '#ff9a3c');
          } else {
            p(X - th / 2, Yy - th / 2, th - 1, 1, near ? '#b98452' : '#543840');
          }
        }
      }
    }
  }
  /** fire on what is lit, at a dozen frames a second */
  function flames(Y) {
    const c = G.canvas(Math.ceil(Y.w / Y.u), Math.ceil(Y.h / Y.u));
    c.className = 'px fl';
    const P = [];
    let last = 0;
    const lit = Y.L.filter(n => rank(n.id) > 0);
    const O = Y.P[''];
    const emit = (x, y, big) => {
      if (P.length < 240) {
        P.push({
          x,
          y,
          vx: (Math.random() - 0.5) * (big ? 46 : 8),
          vy: -10 - Math.random() * (big ? 60 : 16),
          t: 0,
          l: 0.4 + Math.random() * (big ? 0.8 : 0.5),
          s: big ? 3 : Math.random() < 0.4 ? 3 : 2,
        });
      }
    };
    animate(c, (x, now) => {
      const dt = Math.min(0.1, now - (last || now));
      last = now;
      if (O && !calm()) {
        for (let i = 0; i < 2; i++) {
          if (Math.random() < dt * 26) {
            emit(O[0] / Y.u + (Math.random() - 0.5) * 22, O[1] / Y.u + 4 - Math.random() * 6);
          }
        }
      }
      if (!calm()) {
        for (const n of lit) {
          if (Math.random() < dt * 9) {
            emit(Y.P[n.id][0] / Y.u + (Math.random() - 0.5) * 26, Y.P[n.id][1] / Y.u - 6 + Math.random() * 8);
          }
        }
      }
      if (burnt && Y.P[burnt.id]) {
        const k = (now - (burnt.t0 = burnt.t0 || now)) / (burnt.run ? 0.45 : 0.01);
        if (k < 1) {
          drawBranches(burnt.br, Y, k);
          for (const q of asL(nodeOf(burnt.id).req).filter(q => rank(q))) {
            const A = Y.P[q];
            const B = Y.P[burnt.id];
            if (A && B) emit((A[0] + (B[0] - A[0]) * k) / Y.u, (A[1] + (B[1] - A[1]) * k) / Y.u, true);
          }
        } else if (!burnt.done) {
          burnt.done = 1;
          drawBranches(burnt.br, Y, 1);
          const [a, b] = Y.P[burnt.id];
          if (!calm()) {
            for (let i = 0; i < 60; i++) emit(a / Y.u, b / Y.u, true);
          }
          G.sfx('fire');
          const e = scr.querySelector('.nd.lighting');
          if (e) {
            e.classList.remove('lighting');
            e.classList.add('burnin');
          }
          burnt = null;
        }
      }
      for (const q of P) {
        q.t += dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        const k = q.t / q.l;
        x.fillStyle = k < 0.25 ? '#fff4d0' : k < 0.5 ? '#ffc861' : k < 0.75 ? '#ff8a2a' : '#a8371c';
        const s = k > 0.6 ? 1 : q.s;
        x.fillRect(Math.round(q.x), Math.round(q.y), s, s);
      }
      for (let i = P.length - 1; i >= 0; i--) {
        if (P[i].t > P[i].l) P.splice(i, 1);
      }
    });
    return c;
  }
  /** a window onto the tree: drag, wheel, pinch. Remembers where it was */
  function web(Y, view, kids) {
    const inn = h('div.webin', { style: `width:${Y.w}px;height:${Y.h}px` }, kids);
    const box = h('div.web', { 'aria-label': 'Upgrades. Drag to look around.' }, inn);
    const V = view;
    const pt = new Map();
    let mv = 0;
    let d0 = 0;
    let z0 = 1;
    const put = () => {
      const W = box.clientWidth;
      const Hh = box.clientHeight;
      const m = 60;
      if (W) {
        const lo = W - Y.w * V.z - m;
        const hi = m;
        V.x = lo > hi ? (W - Y.w * V.z) / 2 : clamp(V.x, lo, hi);
        const l2 = Hh - Y.h * V.z - m;
        V.y = l2 > hi ? (Hh - Y.h * V.z) / 2 : clamp(V.y, l2, hi);
      }
      inn.style.transform = `translate(${Math.round(V.x)}px,${Math.round(V.y)}px) scale(${V.z})`;
      box.classList.toggle('far', V.z < 0.62);
    };
    const zoomAt = (z, cx, cy) => {
      const q = clamp(z, Math.min(0.5, V.min || 0.5), 1.5) / V.z;
      V.x = cx - (cx - V.x) * q;
      V.y = cy - (cy - V.y) * q;
      V.z *= q;
      put();
    };
    const loc = e => {
      const r = box.getBoundingClientRect();
      const k = r.width / (box.clientWidth || 1) || 1;
      return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    };
    box.fit = id => {
      const W = box.clientWidth;
      const Hh = box.clientHeight;
      V.min = Math.min(1, W / Y.w, Hh / Y.h);
      if (V.z == null) {
        V.z = clamp(V.min, 0.72, 1);
        const q = Y.P[id] || [Y.w / 2, Y.h / 2];
        V.x = W / 2 - q[0] * V.z;
        V.y = Hh / 2 - q[1] * V.z;
      }
      put();
    };
    box.show = id => {
      const q = Y.P[id];
      if (!q || V.z == null) return;
      const W = box.clientWidth;
      const Hh = box.clientHeight;
      const m = Math.min(90, W / 4, Hh / 4);
      const X = q[0] * V.z + V.x;
      const Yy = q[1] * V.z + V.y;
      if (X < m) V.x += m - X;
      if (X > W - m) V.x -= X - W + m;
      if (Yy < m) V.y += m - Yy;
      if (Yy > Hh - m) V.y -= Yy - Hh + m;
      put();
    };
    box.zoom = d => zoomAt(V.z * (d > 0 ? 1.25 : 0.8), box.clientWidth / 2, box.clientHeight / 2);
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('.zoomer')) return;
      pt.set(e.pointerId, loc(e));
      if (pt.size === 1) mv = 0;
      if (pt.size === 2) {
        const [a, b] = [...pt.values()];
        d0 = G.dist(...a, ...b);
        z0 = V.z;
      }
    });
    const move = e => {
      const o = pt.get(e.pointerId);
      if (!o) return;
      if (e.pointerType === 'mouse' && !e.buttons) {
        pt.delete(e.pointerId);
        return;
      }
      const n = loc(e);
      if (pt.size === 1) {
        mv += G.dist(...o, ...n);
        if (mv > 6) {
          V.x += n[0] - o[0];
          V.y += n[1] - o[1];
          put();
        }
      }
      pt.set(e.pointerId, n);
      if (pt.size === 2) {
        mv = 99;
        const [a, b] = [...pt.values()];
        zoomAt((z0 * G.dist(...a, ...b)) / (d0 || 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      }
    };
    const up = e => {
      pt.delete(e.pointerId);
    };
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    box.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') up(e);
    });
    box.addEventListener(
      'click',
      e => {
        if (mv > 6 && !e.target.closest('.zoomer')) {
          e.stopPropagation();
          e.preventDefault();
        }
        mv = 0;
      },
      true,
    );
    box.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        const [a, b] = loc(e);
        zoomAt(V.z * (e.deltaY < 0 ? 1.15 : 0.87), a, b);
      },
      { passive: false },
    );
    box.addEventListener('scroll', () => {
      box.scrollLeft = box.scrollTop = 0;
    });
    return box;
  }
  const hTabs = () =>
    [['hearth', 'Hearth']].concat(
      heroIds()
        .filter(id => tree().some(n => n.branch === id) || hero(id).variants)
        .map(id => [id, shared.nick(id)]),
    );
  /** the slip under the tongs: what it is, what it does now, what it would do, and one thing to press */
  function slip(n) {
    if (!n) return scrap('hd', 'detail slip', h('p', 'Pick a branch to read it.'));
    const S = nodeState(n);
    const pact = n.kind === 'pact';
    const lines = [];
    if (pact) {
      const [g, c] = pactLines(n, Math.max(1, S.r));
      lines.push(h('p.gain', h('b', '+'), h('span', g)), c ? h('p.pay', h('b', '−'), h('span', c)) : null);
    } else if ((n.max || 1) === 1) {
      lines.push(h('p', txt(n, 1).replace(/\s*\(Equip as [^)]*\)\s*$/, '')));
    } else {
      lines.push(
        h(
          'dl.nx',
          h('dt', 'Now'),
          h('dd', S.r ? txt(n, S.r) : 'Nothing yet'),
          S.full ? null : [h('dt', S.r ? 'Next' : 'Get'), h('dd.up', txt(n, S.r + 1))],
        ),
      );
    }
    if (asL(n.excl).length && !S.r && !S.rival) {
      lines.push(
        h(
          'p.sm',
          'One or the other: this shuts ' +
            asL(n.excl)
              .filter(q => q !== n.id)
              .map(q => (nodeOf(q) || {}).name)
              .filter(Boolean)
              .join(' and ') +
            '.',
        ),
      );
    }
    const jump = q => {
      const m = nodeOf(q);
      return btn(
        (m || {}).name || q,
        () => {
          if (m.branch !== hTab) hTab = m.branch;
          hSel[hTab] = q;
          draw();
          const w = scr.querySelector('.web');
          if (w) w.show(q);
        },
        { cls: 'ink jump', k: 'j' + q, sfx: 'uiMove' },
      );
    };
    let act;
    const price = S.full
      ? null
      : h(
          'p.price' + (S.short ? '.poor' : ''),
          pic('u_ember', 1.5),
          wt(String(S.cost)),
          h('span', 'You have ' + G.save.embers),
        );
    if (S.st === 'full') {
      act = pact ? null : h('p.done', wt(n.kind === 'ability' ? 'Learned' : 'Fully kindled'));
    } else if (S.st === 'shut') {
      act = h('p.why', 'You chose ', h('b', (nodeOf(S.rival) || {}).name || 'the other'), ' instead.');
    } else if (S.st === 'locked') {
      act = h(
        'div.why',
        S.need.length
          ? [S.need.length > 1 ? 'Kindle one of these first:' : 'Kindle first:', S.need.map(jump)]
          : h('span', typeof S.can === 'string' ? S.can : 'Not yet'),
      );
    } else {
      const sure = hSure === n.id;
      act = btn(
        S.short
          ? `Not enough: ${S.short} more`
          : sure
            ? 'Press again: ' + S.cost
            : pact
              ? 'Sign for ' + S.cost
              : 'Kindle for ' + S.cost,
        () => buyNode(n),
        {
          cls: 'go' + (sure ? ' sure' : ''),
          off: !!S.short,
          k: 'buy',
          sfx: 'uiMove',
          label: S.short ? `Not enough embers. ${S.short} more needed` : 'Kindle for ' + S.cost + ' embers',
        },
      );
    }
    const sw =
      pact && S.r
        ? (() => {
            const on = pactOn(n);
            return btn(
              [h('i.sw' + (on ? '.on' : '')), on ? 'Pact is on' : 'Pact is off'],
              () => {
                pactSet(n, !on);
                G.sfx(on ? 'uiBack' : 'fire');
                draw();
              },
              { cls: 'pactsw' + (on ? ' on' : ''), on, k: 'pact', sfx: 'uiMove' },
            );
          })()
        : null;
    const eq =
      n.ability && S.r
        ? (() => {
            const on = shared.equipped(n.branch, n.ability.slot) === n.ability.id;
            return on
              ? h('p.why', 'In use.')
              : btn(
                  'Use this',
                  () => {
                    shared.equip(n.branch, n.ability.slot, n.ability.id);
                    draw();
                  },
                  { cls: 'ink', k: 'use' },
                );
          })()
        : null;
    const last = asL(n.cost)[S.r - 1];
    const back =
      S.r && PG().canRefund && PG().canRefund(G.save, n.id)
        ? btn(
            `Put ${(n.max || 1) > 1 ? 'one ' : ''}out, get ${last} back`,
            () => {
              PG().refund(G.save, n.id);
              G.persist();
              shared.pushMe();
              G.sfx('steam');
              hSure = null;
              draw();
            },
            { cls: 'ink back2', k: 'refund', sfx: 'uiMove' },
          )
        : null;
    return scrap(
      'hd',
      'detail slip',
      h(
        'div.sc',
        h(
          'p.kind',
          n.ability
            ? `New ${shared.SLOTN[n.ability.slot].toLowerCase()}, in place of ${((n.ability.slot === 'fire' ? hero(n.branch).primary : hero(n.branch)[n.ability.slot]) || {}).name}`
            : KIND[n.kind] || '',
          (n.max || 1) > 1 ? ` · ${S.r} of ${n.max}` : '',
        ),
        h('h2.nm', wt(n.name)),
        lines,
      ),
      h('div.act', price, act, sw, eq, back),
    );
  }
  function buyNode(n) {
    const S = nodeState(n);
    if (S.st !== 'can') return G.sfx('deny');
    if (S.cost > 100 && hSure !== n.id) {
      hSure = n.id;
      draw();
      return;
    }
    hSure = null;
    const was = S.r;
    let ok = false;
    try {
      ok = PG().buy(G.save, n.id);
    } catch (e) {
      G.err('buy', e);
    }
    if (ok === false || typeof ok === 'string') return G.sfx('deny');
    if (n.kind === 'ability' && n.ability && !was) shared.equip(n.branch, n.ability.slot, n.ability.id, true);
    if (n.kind === 'pact' && !was && !pactOn(n)) pactSet(n, true);
    G.persist();
    shared.pushMe();
    G.sfx('buy');
    G.sfx('ember');
    burnt = { id: n.id, run: !was && asL(n.req).length > 0 };
    draw();
  }
  screens.hearth = {
    view(a) {
      if (a && a.tab) {
        hTab = a.tab;
        if (a.id) hSel[hTab] = a.id;
        shared.arg = null;
      }
      const T = hTabs();
      if (!T.some(t => t[0] === hTab)) hTab = 'hearth';
      const Y = treeLay(hTab);
      const first = Y.L.find(n => nodeState(n).st === 'can') || Y.L[0];
      if (!nodeOf(hSel[hTab]) || !Y.P[hSel[hTab]]) hSel[hTab] = first && first.id;
      const sel = nodeOf(hSel[hTab]);
      const node = n => {
        const S = nodeState(n);
        const on = hSel[hTab] === n.id;
        const off = n.kind === 'pact' && S.r && !pactOn(n);
        const light = burnt && burnt.id === n.id && burnt.run;
        const [X, Yy] = Y.P[n.id];
        const say = {
          full: 'fully kindled',
          can: `${S.cost} embers, you can afford it`,
          poor: `${S.cost} embers, ${S.short} short`,
          locked: 'locked',
          shut: 'closed by another choice',
        }[S.st];
        const pick = () => {
          if (hSel[hTab] === n.id) return;
          hSel[hTab] = n.id;
          hSure = null;
          if (shared.loOpen) {
            shared.loOpen = null;
            draw();
            return;
          }
          scr.querySelectorAll('.node[aria-pressed=true]').forEach(e => e.setAttribute('aria-pressed', 'false'));
          b.setAttribute('aria-pressed', 'true');
          const o = scr.querySelector('.slipw');
          if (o) o.replaceChildren(slip(n));
        };
        const b = btn(
          [pic(iconOf(n.icon) || 'u_ember', n.kind === 'ability' ? 1.5 : 1.25)],
          () => {
            pick();
            const w = scr.querySelector('.web');
            if (w) w.show(n.id);
          },
          {
            cls: 'node',
            on,
            k: 'n_' + n.id,
            label: `${n.name}, ${KIND[n.kind] || ''}, rank ${S.r} of ${n.max || 1}, ${say}`,
            sfx: 'uiMove',
          },
        );
        b.addEventListener('focus', () => {
          if (dom.classList.contains('nav')) {
            pick();
            const w = scr.querySelector('.web');
            if (w) w.show(n.id);
          }
        });
        return h(
          `div.nd.k-${n.kind || 'stat'}.s-${S.st}` +
            (S.r ? '.lit' : '') +
            (off ? '.off' : '') +
            (light ? '.lighting' : ''),
          { style: `left:${X}px;top:${Yy}px;--r:${rot(n.id, -9, 9)}` },
          b,
          S.st === 'can' || S.st === 'poor'
            ? h('span.tagp', pic('u_ember', 0.75), String(S.cost))
            : S.st === 'locked'
              ? h('i.lock')
              : S.st === 'full'
                ? h('i.star', '★')
                : null,
          (n.max || 1) > 1
            ? h(
                'span.pips',
                Array.from({ length: n.max }, (_, k) => h('i' + (k < S.r ? '.on' : ''))),
              )
            : null,
          h('span.nn', n.name),
        );
      };
      const br = G.canvas(Math.ceil(Y.w / Y.u), Math.ceil(Y.h / Y.u));
      br.className = 'px fl';
      if (burnt) burnt.br = br;
      drawBranches(br, Y, burnt && burnt.run ? 0 : 1);
      const V = (hView[hTab] = hView[hTab] || {});
      const w = web(Y, V, [
        br,
        flames(Y),
        Y.P[''] ? h('div.core', { style: `left:${Y.P[''][0]}px;top:${Y.P[''][1]}px` }, pic('u_ember', 4)) : null,
        Y.L.map(node),
      ]);
      w.append(
        h(
          'div.zoomer',
          btn('−', () => w.zoom(-1), { cls: 'mini', k: 'z-', label: 'Zoom out', sfx: 'uiMove' }),
          btn('+', () => w.zoom(1), { cls: 'mini', k: 'z+', label: 'Zoom in', sfx: 'uiMove' }),
        ),
        h(
          'div.legend',
          { 'aria-hidden': 'true' },
          h('span.l1', 'Burning'),
          h('span.l2', 'Can kindle'),
          h('span.l3', 'Too dear'),
          h('span.l4', 'Locked'),
        ),
      );
      const id0 = hSel[hTab];
      requestAnimationFrame(() => {
        if (w.isConnected) {
          w.fit(id0);
        }
      });
      setTimeout(() => {
        const o = document.querySelector('.htab[aria-pressed=true]');
        if (o) {
          o.parentElement.scrollLeft = o.offsetLeft - o.parentElement.clientWidth / 2 + o.offsetWidth / 2;
        }
      }, 0);
      return frame(
        'The Hearth',
        [
          h(
            'div.htabs',
            { role: 'group', 'aria-label': 'Branches' },
            T.map(([id, t]) =>
              btn(
                [id === 'hearth' ? pic('u_ember', 2) : portrait(id, 0.75), h('span', t)],
                () => {
                  hTab = id;
                  hSure = null;
                  draw();
                },
                { cls: 'htab', on: id === hTab, k: 'ht_' + id, sfx: 'page', label: t },
              ),
            ),
          ),
          w,
          h(
            'div.hside' + (shared.loOpen && hTab !== 'hearth' ? '.pick' : ''),
            hTab !== 'hearth' && shared.hasVariants(hTab) ? shared.loadBar(hTab) : null,
            h('div.slipw', slip(sel)),
          ),
        ],
        null,
        {
          extra: h(
            'span.chip.purse',
            { title: 'Embers', 'aria-label': G.save.embers + ' embers' },
            pic('u_ember', 2.5),
            wt(String(G.save.embers)),
          ),
        },
      );
    },
    pad(id, k) {
      if (k !== 'l' && k !== 'r' && k !== 'x' && k !== 'y') return false;
      if (k === 'x' || k === 'y') {
        const w = scr.querySelector('.web');
        if (w) w.zoom(k === 'y' ? 1 : -1);
        return true;
      }
      const T = hTabs().map(t => t[0]);
      hTab = T[(T.indexOf(hTab) + (k === 'l' ? T.length - 1 : 1)) % T.length];
      hSure = null;
      G.sfx('page');
      draw();
      const e = scr.querySelector('.node[aria-pressed=true]');
      if (e) e.focus({ preventScroll: true });
      return true;
    },
  };
  G.on('resize', () => {
    if (shared.cur === 'hearth') {
      setTimeout(() => {
        if (shared.cur === 'hearth') {
          hView = {};
          draw();
        }
      }, 60);
    }
  });

  // used by the other files of this group
  Object.assign(shared, { PG, asL, tree, rankN, txt, pactLines });
}

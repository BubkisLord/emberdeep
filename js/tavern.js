// tavern.js — The Sixth Bowl: Nan's tavern, the room between runs. A little world of its own (no floor, no run): it walks, collides, draws and remembers
// who is in it. js/ui decides who that is (G.tavern.sync) and what happens when somebody uses something (G.tavern.onUse); net.js carries where everybody stands.
'use strict';
{
  const T = (G.tavern = {});
  const LO = G.people;
  const { RAMP, B4, nz, mix, outside } = LO.kit;
  const W = 480;
  const H = 292;
  const FY = 104;
  const HX = 96;
  const clamp = G.clamp;
  const ink = '#0b0910';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BAR = { x: 282, x1: 422, y: 122, y1: 152 };
  const NAN = { x: 378, y: 122 };
  /** the round tables. who: left seat, right seat */
  const TABLES = [
    [74, 178, 'warden', 'cinderwitch'],
    [186, 170, 'falconer', 'shade'],
    [240, 240, 'tinker', 'chorister'],
    [118, 246, 'pell', 'baker'],
    [362, 226, 'council', 'mossop'],
  ].map(([x, y, a, b]) => ({ x, y, who: [a, b] }));
  const SEAT = {};
  for (const t of TABLES) {
    t.who.forEach((id, i) => {
      const s = i ? 1 : -1;
      SEAT[id] = { id, x: t.x + s * 33, y: t.y + 4, face: -s, out: [t.x + s * 34, t.y + 20], t };
    });
  }
  const STOOLS = [312, 338, 412].map(x => [x, 160]);
  // the ones who are not Nan's sit up at the bar
  ['gambler', 'angler', 'gravedigger'].forEach((id, i) => {
    const [x, y] = STOOLS[i];
    SEAT[id] = { id, x, y, face: i > 1 ? -1 : 1, out: [x, y + 15], bar: 1 };
  });
  T.folk = Object.keys(LO.folk);
  // ================= walking about =================
  const inEll = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  const solid = (x, y) =>
    x < 14 ||
    x > W - 14 ||
    y < FY + 7 ||
    y > H - 11 ||
    (x > BAR.x - 6 &&
      x < BAR.x1 + 6 &&
      y > BAR.y + 2 &&
      y < BAR.y1 + 4) /* the counter alone: there is room to walk behind it, round either end */ ||
    (x < 46 && y > 256) ||
    TABLES.some(
      t =>
        inEll(x, y, t.x, t.y + 3, 30, 16) ||
        inEll(x, y, t.x - 33, t.y + 5, 11, 8) ||
        inEll(x, y, t.x + 33, t.y + 5, 11, 8),
    ) ||
    STOOLS.some(s => inEll(x, y, s[0], s[1], 10, 7));
  const Q = 8;
  const GW = W / Q;
  const GH = Math.ceil(H / Q);
  const cx = i => (i % GW) * Q + 4;
  const cy = i => Math.floor(i / GW) * Q + 4;
  const open = new Uint8Array(GW * GH);
  for (let i = 0; i < open.length; i++) open[i] = solid(cx(i), cy(i)) ? 0 : 1;
  const nearest = (x, y) => {
    let b = 0;
    let bd = 1e9;
    for (let i = 0; i < open.length; i++) {
      if (open[i]) {
        const d = (cx(i) - x) ** 2 + (cy(i) - y) ** 2;
        if (d < bd) {
          bd = d;
          b = i;
        }
      }
    }
    return b;
  };
  const clear = (x0, y0, x1, y1) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let i = 1; i < n; i++) {
      if (solid(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
    }
    return true;
  };
  /** a way across the room as a list of corners, last one first; null if there is none */
  function route(x0, y0, x1, y1) {
    if (!solid(x1, y1) && clear(x0, y0, x1, y1)) return [[x1, y1]];
    const a = nearest(x0, y0);
    const b = nearest(x1, y1);
    const D = new Int16Array(open.length).fill(-1);
    const q = [b];
    D[b] = 0;
    for (let h = 0; h < q.length && D[a] < 0; h++) {
      const i = q[h];
      for (const n of [i - 1, i + 1, i - GW, i + GW]) {
        if (n >= 0 && n < open.length && open[n] && D[n] < 0) {
          D[n] = D[i] + 1;
          q.push(n);
        }
      }
    }
    if (D[a] < 0) return null;
    const P = [];
    for (let i = a; i !== b; ) {
      i = [i - 1, i + 1, i - GW, i + GW].reduce((m, n) => (open[n] && D[n] >= 0 && D[n] < D[m] ? n : m), i);
      P.push([cx(i), cy(i)]);
    }
    P.push(solid(x1, y1) ? [cx(b), cy(b)] : [x1, y1]);
    const R = [];
    let x = x0;
    let y = y0;
    for (let i = 0; i < P.length; ) {
      let j = P.length - 1;
      while (j > i && !clear(x, y, P[j][0], P[j][1])) j--;
      R.push(P[j]);
      [x, y] = P[j];
      i = j + 1;
    }
    return R.reverse();
  }
  /** one step, sliding round whatever is in the way */
  function step(a, mx, my, d) {
    const m = Math.hypot(mx, my);
    if (!m) return false;
    const an = Math.atan2(my, mx);
    for (const o of [0, 0.5, -0.5, 1, -1, 1.35, -1.35]) {
      const k = d * Math.min(1, m) * (o ? Math.cos(o) * 0.9 + 0.1 : 1);
      const x = a.x + Math.cos(an + o) * k;
      const y = a.y + Math.sin(an + o) * k;
      if (!solid(x, y)) {
        a.x = x;
        a.y = y;
        return true;
      }
    }
    return false;
  }
  /** follow a.path; true once there */
  function follow(a, d) {
    const P = a.path;
    const p = P && P[P.length - 1];
    if (!p) return true;
    const dx = p[0] - a.x;
    const dy = p[1] - a.y;
    const m = Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.5) a.face = dx > 0 ? 1 : -1;
    if (m <= d + 0.5) {
      a.x = p[0];
      a.y = p[1];
      P.pop();
      return !P.length;
    }
    a.x += (dx / m) * d;
    a.y += (dy / m) * d;
    return false;
  }
  // ================= who is here =================
  let men = [];
  let t = 0;
  let call = null;
  let news = false;
  let cam = { x: 0, y: 0 };
  let fresh = false;
  const npc = {};
  const bubs = [];
  const ids = () => Object.keys(G.classes);
  const seatOf = id => SEAT[id] || { x: 240, y: 200, face: 1, out: [240, 200] };
  /** a hero nobody is playing: at their table, or on the way back to it */
  const npcOf = id =>
    npc[id] ||
    (npc[id] = { id, x: seatOf(id).x, y: seatOf(id).y, face: seatOf(id).face, sit: true, at: Math.random() * 9 });
  function release(id, x, y) {
    const s = seatOf(id);
    const n = npcOf(id);
    n.x = x;
    n.y = y;
    n.sit = false;
    n.path = route(x, y, ...s.out);
    if (!n.path) {
      n.x = s.x;
      n.y = s.y;
      n.sit = true;
    }
  }
  /** list: [{key, cls (null: a stranger waiting for a seat), slot, name, local, dev, ready}]. Heroes that nobody holds any more walk back to their table */
  T.sync = list => {
    const out = [];
    for (const q of list) {
      let a = men.find(m => m.key === q.key);
      if (!a) {
        a = {
          key: q.key,
          id: 'tv' + q.key,
          input: {},
          x: 0,
          y: 0,
          face: 1,
          at: Math.random() * 9,
          dash: 0,
          cd: 0,
          path: null,
          goal: null,
          near: null,
          heard: q.local ? 1 : -99,
          was: undefined,
        };
      }
      if (a.was !== q.cls || a.was === undefined) {
        if (a.was && a.y) release(a.was, a.x, a.y);
        a.was = q.cls;
        const n = q.cls && npcOf(q.cls);
        const s = q.cls ? seatOf(q.cls) : { out: [446 - (q.slot % 4) * 12, 132 + (q.slot % 2) * 10] };
        [a.x, a.y] = n && !n.sit ? [n.x, n.y] : s.out;
        a.tx = a.x;
        a.ty = a.y;
        a.path = a.goal = null;
        a.pop = t;
        if (n) {
          n.sit = true;
          n.x = s.x;
          n.y = s.y;
        }
      }
      Object.assign(a, {
        cls: q.cls,
        slot: q.slot,
        name: q.name,
        local: !!q.local,
        dev: q.dev || null,
        ready: !!q.ready,
      });
      out.push(a);
    }
    for (const m of men) {
      if (!out.includes(m) && m.was) {
        if (!out.some(o => o.cls === m.was)) release(m.was, m.x, m.y);
      }
    }
    men = out;
  };
  /** everybody on this machine arrives. how: 'hearth' (spat out of the fire after a run) or 'table' (gets up) */
  T.enter = how => {
    fresh = true;
    bubs.length = 0;
    const L = men.filter(m => m.local);
    L.forEach((a, i) => {
      if (how === 'hearth') {
        a.x = HX + (i - (L.length - 1) / 2) * 16;
        a.y = 124;
        a.face = 1;
      }
      a.path = a.goal = null;
      a.pop = t;
    });
    news = !!LO.news();
    if (how === 'hearth') {
      const n = LO.news();
      call = { at: t + 1.5, s: LO.call[n || 'first'] };
      G.sfx('fire');
    } else {
      call = null;
    }
  };
  T.reset = () => {
    men = [];
    for (const k in npc) delete npc[k];
    bubs.length = 0;
  };
  T.men = () => men;
  T.locals = () => men.filter(m => m.local);
  T.held = id => men.find(m => m.cls === id);
  T.heardNews = () => {
    news = false;
    call = null;
  };
  T.say = (who, s, life = 3.4) => {
    const i = bubs.findIndex(b => b.who === who);
    if (i >= 0) bubs.splice(i, 1);
    bubs.push({ who, s, t: 0, life });
  };
  /** somebody else's position off the wire: [x, y, face, moving, dashing, busy] */
  T.recv = (key, d) => {
    const a = men.find(m => m.key === key);
    if (!a || a.local) return;
    const x = clamp(+d[0] || 0, 14, W - 14);
    const y = clamp(+d[1] || 0, FY + 7, H - 11);
    if (t - a.heard > 4 || Math.hypot(x - a.x, y - a.y) > 90) {
      a.x = x;
      a.y = y;
      a.pop = t;
    }
    a.heard = t;
    a.tx = x;
    a.ty = y;
    a.nf = d[2] < 0 ? -1 : 1;
    a.go = !!d[3];
    if (d[4] && a.dash <= 0) {
      a.dash = 0.2;
      G.sfx('dash', null, null, 0.5);
    }
    a.busy = !!d[5];
  };
  /** where I am, for the others; null while there is nothing new to say */
  let sent = '';
  let sentT = -9;
  T.packet = busy => {
    const a = men.find(m => m.local);
    if (!a) return null;
    const d = [Math.round(a.x), Math.round(a.y), a.face, a.moving ? 1 : 0, a.dash > 0 ? 1 : 0, busy ? 1 : 0];
    const k = d.join();
    if (k === sent ? t - sentT < 1 : t - sentT < 0.08) return null;
    sent = k;
    sentT = t;
    return d;
  };
  // ================= things to use =================
  /** at: where you stand; back: or here, behind the bar; box: what you can click; tip: where the label floats */
  const THINGS = [
    {
      id: 'nan',
      at: [NAN.x, 160],
      back: [NAN.x, 119],
      box: [NAN.x - 16, 98, 32, 54],
      tip: [NAN.x, 104],
      label: 'Talk to Nan',
    },
    { id: 'ledger', at: [290, 160], back: [291, 119], box: [283, 108, 17, 44], tip: [291, 108], label: 'The Ledger' },
    { id: 'hearth', at: [HX, 116], box: [66, 60, 60, 60], tip: [HX, 74], label: () => 'The Hearth' },
    { id: 'codex', at: [31, 114], box: [10, 38, 42, 70], tip: [31, 40], label: 'Specimens' },
    {
      id: 'board',
      at: [210, 114],
      box: [191, 42, 40, 40],
      tip: [210, 44],
      label: () => (G.online() ? 'The notice board' : 'Play with friends'),
    },
    { id: 'coats', at: [254, 114], box: [235, 52, 42, 40], tip: [254, 54], label: 'Six coats' },
    {
      id: 'door',
      at: [446, 116],
      box: [426, 44, 42, 70],
      tip: [446, 60],
      label: () => (T.doorLabel ? T.doorLabel() : 'Descend'),
    },
  ];
  const people = () =>
    [...ids(), ...T.folk]
      .filter(id => !T.held(id))
      .map(id => {
        const n = T.folk.includes(id) ? null : npcOf(id);
        const s = seatOf(id);
        const p = n && !n.sit ? n : s;
        return {
          id,
          who: id,
          sit: p === s,
          at: p === s ? s.out : [p.x, p.y + 6],
          px: p.x,
          py: p.y,
          box: [p.x - 12, p.y - 24, 24, 34],
          tip: [p.x, p.y - 22],
          label:
            'Talk to ' +
            (LO.folk[id] ? LO.folk[id].name.replace(/^The /, 'the ') : LO.heroes[id] || G.classes[id].name),
        };
      });
  T.things = () => [...THINGS, ...people()];
  T.thing = id => T.things().find(q => q.id === id);
  const lab = o => (typeof o.label === 'function' ? o.label() : o.label);
  const off = (a, q) => (q ? Math.hypot(a.x - q[0], (a.y - q[1]) * 1.2) : 1e9);
  const spotOf = (a, o) => (off(a, o.back) < off(a, o.at) ? o.back : o.at);
  const reach = (a, o) =>
    Math.min(off(a, o.at), off(a, o.back), o.who ? Math.hypot(a.x - o.px, (a.y - o.py) * 1.2) - 12 : 1e9);
  const use = (a, o) => {
    a.path = a.goal = null;
    const x = o.who ? o.px : o.tip[0];
    if (Math.abs(x - a.x) > 3) a.face = x > a.x ? 1 : -1;
    if (T.onUse) T.onUse(o, a);
  };
  /** a click or a tap: use it if it is near, walk over to it if it is not */
  T.tap = (vx, vy) => {
    const a = men.find(m => m.local && (!m.dev || m.dev === 'kbm' || m.dev === 'touch')) || men.find(m => m.local);
    if (!a) return;
    const x = vx + cam.x;
    const y = vy + cam.y;
    const L = T.things()
      .filter(o => x >= o.box[0] && y >= o.box[1] && x <= o.box[0] + o.box[2] && y <= o.box[1] + o.box[3])
      .sort((p, q) => Math.abs(x - p.box[0] - p.box[2] / 2) - Math.abs(x - q.box[0] - q.box[2] / 2));
    const o = L[0];
    if (o) return T.go(a, o);
    a.goal = null;
    a.path = route(a.x, a.y, x, clamp(y, FY + 8, H - 12));
    a.mark = a.path && [...a.path[0], t];
  };
  T.go = (a, o) => {
    if (reach(a, o) < 14) return use(a, o);
    a.goal = o.id;
    a.path = route(a.x, a.y, ...spotOf(a, o));
    a.mark = null;
  };
  /** use whatever this one is standing at */
  T.act = a => {
    a = a || men.find(m => m.local && m.near) || null;
    if (!a || !a.near) return false;
    use(a, a.near);
    return true;
  };
  // ================= every frame =================
  /** free: nobody here has a menu or a conversation open */
  T.step = (dt, free) => {
    t += dt;
    const TH = free ? T.things() : null;
    for (const a of men) {
      a.at += dt;
      a.cd -= dt;
      const x0 = a.x;
      const y0 = a.y;
      if (a.dash > 0) a.dash -= dt;
      if (a.local) {
        const I = a.input;
        G.input.poll(a, dt);
        let mx = I.mx || 0;
        let my = I.my || 0;
        const push = Math.hypot(mx, my) > 0.1;
        const hit = I.use && !a.pu;
        const jump = I.dash && !a.pd;
        a.pu = free ? I.use : true;
        a.pd = free ? I.dash : true;
        if (!free) {
          a.near = null;
          a.moving = false;
          if (a.dash <= 0) continue;
        }
        if (free && (hit || (jump && a.near && !push))) {
          if (a.near) {
            use(a, a.near);
            continue;
          }
        } else if (free && jump && a.cd <= 0) {
          a.dash = 0.2;
          a.cd = 0.7;
          a.da = push ? Math.atan2(my, mx) : a.face > 0 ? 0 : Math.PI;
          a.path = a.goal = null;
          G.sfx('dash');
        }
        if (a.dash > 0) {
          step(a, Math.cos(a.da || 0), Math.sin(a.da || 0), 215 * dt);
        } else if (push) {
          a.path = a.goal = a.mark = null;
          if (Math.abs(mx) > 0.15) a.face = mx > 0 ? 1 : -1;
          step(a, mx, my, 88 * dt);
        } else if (a.path) {
          if (follow(a, 92 * dt)) {
            a.path = a.mark = null;
            const o = a.goal && T.thing(a.goal);
            a.goal = null;
            if (o && free && reach(a, o) < 26) {
              use(a, o);
              continue;
            }
          }
        }
        if (TH) {
          let b = null;
          let bd = 19;
          for (const o of TH) {
            const d = reach(a, o);
            if (d < bd) {
              bd = d;
              b = o;
            }
          }
          if (b && (!a.near || a.near.id !== b.id)) G.sfx('tick', null, null, 0.35);
          a.near = b;
        }
        a.moving = Math.hypot(a.x - x0, a.y - y0) > 0.15;
      } else {
        a.away = t - a.heard > 4 && !!a.cls;
        if (a.away) {
          const s = seatOf(a.cls);
          a.x = s.x;
          a.y = s.y;
          a.face = s.face;
          a.moving = false;
          continue;
        }
        const k = 1 - Math.exp(-13 * dt);
        a.x += ((a.tx || a.x) - a.x) * k;
        a.y += ((a.ty || a.y) - a.y) * k;
        a.moving = a.go || Math.hypot(a.tx - a.x, a.ty - a.y) > 2;
        if (a.nf) a.face = a.nf;
      }
    }
    for (const id in npc) {
      const n = npc[id];
      n.at += dt;
      if (!n.sit && !T.held(id) && follow(n, 62 * dt)) {
        const s = seatOf(id);
        n.sit = true;
        n.x = s.x;
        n.y = s.y;
        n.face = s.face;
      }
    }
    if (call && t > call.at) {
      T.say('nan', call.s, 6);
      call = null;
    }
    for (let i = bubs.length - 1; i >= 0; i--) {
      if ((bubs[i].t += dt) > bubs[i].life) bubs.splice(i, 1);
    }
  };
  // ================= people, painted =================
  const folk = (n, c, hat) =>
    G.paint(
      'tv_' + n,
      16,
      21,
      2,
      (p, f) => {
        const b = f;
        p(4, 18, 3, 3, '#2c1a26');
        p(9, 18, 3, 3, '#2c1a26');
        p(3, 10 + b, 10, 9 - b, c.top);
        p(3, 16, 10, 3, c.low);
        p(2, 11 + b, 2, 5, c.top);
        p(12, 11 + b, 2, 5, c.low);
        p(2, 15 + b, 2, 2, c.skin);
        p(12, 15 + b, 2, 2, c.skin);
        if (c.apron) {
          p(5, 10 + b, 6, 8 - b, c.apron);
          p(9, 11 + b, 2, 7 - b, mix(c.apron, '#3a2a3a', 0.25));
        }
        p(4, 3 + b, 8, 8, c.skin);
        p(11, 4 + b, 1, 6, mix(c.skin, '#6a2a2a', 0.3));
        p(6, 6 + b, 1, 2, '#241626');
        p(9, 6 + b, 1, 2, '#241626');
        p(5, 8 + b, 1, 1, '#e58b78');
        p(10, 8 + b, 1, 1, '#e58b78');
        hat(p, b);
      },
      { ox: 8, oy: 20 },
    );
  folk('pell', { skin: '#eab88e', top: '#4a7a8a', low: '#345a6a', apron: '#e2dcc8' }, (p, b) => {
    p(3, 1 + b, 10, 4, '#c8534a');
    p(4, b, 8, 1, '#c8534a');
    p(3, 4 + b, 1, 6, '#c8534a');
    p(12, 4 + b, 1, 6, '#9a3a3a');
    p(4, 1 + b, 5, 1, '#e88a72');
    p(5, 4 + b, 6, 1, '#8a5a3a');
    p(6, 10 + b, 4, 2, '#c8534a');
  });
  folk('baker', { skin: '#c98a5c', top: '#e8e2d4', low: '#bcb2a8', apron: '#f6f1e4' }, (p, b) => {
    p(3, b, 10, 3, '#f6f1e4');
    p(4, 3 + b, 8, 1, '#c8bcae');
    p(3, b, 3, 1, '#ffffff');
    p(5, 8 + b, 6, 2, '#4a2c22');
    p(5, 9 + b, 1, 1, '#c98a5c');
    p(10, 9 + b, 1, 1, '#c98a5c');
  });
  folk('council', { skin: '#e8c0a0', top: '#3a3450', low: '#28233c' }, (p, b) => {
    p(4, -3 + b + 1, 8, 5, '#1c1828');
    p(2, 2 + b, 12, 2, '#1c1828');
    p(4, 1 + b, 8, 1, '#8a2f3c');
    p(5, b - 1, 2, 3, '#3a3450');
    p(4, 4 + b, 1, 4, '#b8b0b8');
    p(11, 4 + b, 1, 4, '#b8b0b8');
    p(5, 11 + b, 1, 2, '#e8b84a');
    p(10, 11 + b, 1, 2, '#e8b84a');
    p(6, 13 + b, 4, 1, '#e8b84a');
    p(7, 14 + b, 2, 2, '#ffe08a');
  });
  G.paint(
    'tv_hood',
    16,
    20,
    4,
    (p, f) => {
      const b = f % 2;
      const r = f > 1;
      p(5, 17 - (r && b ? 1 : 0), 2, 3, '#1c1620');
      p(9, 17 - (r && !b ? 1 : 0), 2, 3, '#1c1620');
      p(3, 8 + b, 10, 10 - b, '#5a5064');
      p(3, 14, 10, 4, '#463e52');
      p(4, 2 + b, 8, 8, '#6a6076');
      p(5, 1 + b, 6, 1, '#6a6076');
      p(6, 4 + b, 6, 5, '#1a1420');
      p(7, 6 + b, 1, 1, '#c8c0d8');
      p(10, 6 + b, 1, 1, '#c8c0d8');
    },
    { ox: 8, oy: 19 },
  );
  /** the same sprite cut off at the lap, for sitting down */
  const sitting = n => {
    const k = n + '_sit';
    const s = G.sprites[n];
    if (G.sprites[k] || !s) return k;
    const cut = 4;
    G.sprites[k] = {
      ...s,
      name: k,
      raw: null,
      frames: s.frames.map(f => {
        const c = G.canvas(f.width, f.height);
        c.getContext('2d').drawImage(f, 0, 0, f.width, f.height - cut, 0, 0, f.width, f.height - cut);
        return c;
      }),
      white: s.frames.map(() => null),
    };
    return k;
  };
  // ================= the room, baked once =================
  const BG = {};
  const SPR = {};
  const LAMPS = [
    [306, 92],
    [404, 92],
  ];
  function bake() {
    if (BG.c) return BG.c;
    const c = G.canvas(W, H);
    const x = c.getContext('2d');
    const im = x.createImageData(W, H);
    const D = im.data;
    const R = RAMP.night;
    for (let Y = 0; Y < H; Y++) {
      for (let X = 0; X < W; X++) {
        const wall = Y < FY;
        const sp = (lx, ly, r, e = 1.4) =>
          Math.pow(Math.max(0, 1 - Math.hypot(X - lx, (Y - ly) * (wall ? 1 : 1.35)) / r), e);
        let v = 0.19;
        let cool = Math.max(0, 1 - Math.hypot(X - 165, (Y - 60) * 1.1) / 84) * 0.34;
        v += sp(HX, 92, 250) * 0.86;
        for (const [a, b] of LAMPS) v += sp(a, b, 128) * 0.42;
        for (const q of TABLES) v += sp(q.x, q.y, 74, 1.2) * 0.32;
        v += sp(446, 90, 40) * 0.1;
        if (wall) {
          const br = X > 56 && X < 136;
          if (br) {
            const row = Math.floor((Y + 220) / 11);
            const of = (row % 2) * 9;
            const lx = (X + of) % 18;
            const ly = (Y + 220) % 11;
            v += (nz(Math.floor((X + of) / 18) * 3.1, row * 2.7, 3) - 0.5) * 0.16;
            if (!ly || lx < 1) {
              v -= 0.16;
            } else if (ly === 1) v += 0.06;
            if (X < 58 || X > 133) v -= 0.12;
          } else {
            v += (nz(X / 9, Y / 7, 5) - 0.5) * 0.09;
            if (Y > 80) {
              v -= 0.06;
              if (Y === 81) v += 0.16;
              if (X % 9 === 0) v -= 0.06;
            }
            if (X === 140 || X === 141 || X === 278 || X === 279) v -= 0.12;
          }
          if (Y > FY - 5) v -= 0.1;
          if (X < 6 || X > W - 7) v -= 0.16;
        } else {
          const row = Math.floor((Y - FY) / 9);
          const jt = (X + row * 47 + 600) % 74;
          v = v * 0.92 + (nz(X / 26, row * 3.3, 8) - 0.5) * 0.12;
          if ((Y - FY) % 9 === 0 || jt < 1) v -= 0.12;
          if (Y < FY + 5) v -= 0.12;
          const rg = ((X - HX) / 46) ** 2 + ((Y - 123) / 11) ** 2;
          if (rg < 1) v += rg > 0.74 ? 0.12 : (Math.floor(X / 5) + Math.floor(Y / 3)) % 2 ? 0.02 : -0.05;
          if (X < 7 || X > W - 8) v -= 0.24;
          if (Y > H - 9) v -= 0.3;
        }
        const ck = cool > v * 0.85;
        const P = ck ? RAMP.moon : R;
        const q = clamp(Math.floor((ck ? Math.max(cool, v) : v) * 7 + B4[(Y & 3) * 4 + (X & 3)] * 0.95 + 0.4), 0, 7);
        const o = P[q];
        const k = (Y * W + X) * 4;
        D[k] = o[0];
        D[k + 1] = o[1];
        D[k + 2] = o[2];
        D[k + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    const p0 = G.pen(x);
    const lit = X => clamp(1.02 - Math.min(Math.abs(X - HX) / 190, Math.abs(X - 354) / 130) * 0.5, 0.5, 1);
    const TT = (col, l) => mix(col, '#150e1c', 1 - l);
    const p = Object.assign((a, b, w, h, col) => p0(a, b, w, h, TT(col, lit(a + w / 2))), p0);
    const d = (a, b, r, col) => p0.disc(a, b, r, TT(col, lit(a)));
    // beam, with herbs and pans
    p0(0, 0, W, 9, TT('#3a2430', 0.85));
    p0(0, 0, W, 1, TT('#7a5038', 0.85));
    p0(0, 8, W, 1, TT('#170e18', 1));
    for (const [a, l, k] of [
      [18, 9, 1],
      [46, 13, 0],
      [142, 12, 1],
      [192, 8, 0],
      [234, 14, 1],
      [272, 9, 1],
      [424, 12, 0],
    ]) {
      p(a, 9, 1, l, '#6a4a34');
      if (k) {
        p(a - 3, 9 + l, 7, 5, '#5a7a4a');
        p(a - 2, 13 + l, 5, 3, '#41603c');
        p(a - 1, 9 + l, 2, 1, '#84a45e');
      } else {
        d(a + 0.5, 13 + l, 4, '#8a5a3a');
        d(a + 0.5, 13 + l, 3, '#5a3828');
        p(a - 1, 11 + l, 2, 1, '#e0a868');
      }
    }
    // the cabinet of specimens
    p(10, 38, 42, 68, '#2a1820');
    p(11, 39, 40, 66, '#6a4430');
    p(11, 39, 40, 1, '#b07a4a');
    p(13, 42, 36, 60, '#1c1220');
    for (let r = 0; r < 4; r++) {
      const y = 55 + r * 15;
      p(13, y, 36, 2, '#7a5038');
      p(13, y, 36, 1, '#a87048');
      [
        ['#7fb8b0', '#d8f0e0'],
        ['#a83a5a', '#f0a0a8'],
        ['#c8a24a', '#fff0b0'],
      ].forEach(([a, b], i) => {
        const q = 16 + i * 11 + (r % 2) * 2;
        const hh = 7 + ((i * 3 + r * 5) % 4);
        p(q, y - hh, 7, hh, '#38445f');
        p(q + 1, y - hh + 2, 5, hh - 2, (i + r) % 3 ? a : '#5a7a4a');
        p(q + 1, y - hh + 2, 1, hh - 3, b);
        p(q, y - hh - 1, 7, 1, '#c8b48a');
      });
    }
    // chimney: mantel, arch, mouth
    p(54, 40, 84, 5, '#8a5a38');
    p(54, 40, 84, 1, '#d69a5a');
    p(56, 45, 80, 2, '#3a2228');
    p0(75, 64, 42, 40, TT('#171019', 1));
    p0(78, 60, 36, 4, TT('#171019', 1));
    p0(83, 58, 26, 2, TT('#171019', 1));
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * (i + 0.5)) / 9;
      const X = HX - Math.cos(a) * 23;
      const Y = 73 - Math.sin(a) * 16;
      p(X - 2, Y - 2, 5, 5, i % 2 ? '#8d6a5c' : '#7a5a54');
      p(X - 2, Y - 2, 5, 1, '#c0937a');
    }
    for (let y = 74; y < 102; y += 7) {
      p(71, y, 5, 6, '#7f5e56');
      p(116, y, 5, 6, '#7f5e56');
      p(71, y, 5, 1, '#b98b72');
      p(116, y, 5, 1, '#b98b72');
    }
    p(66, 101, 60, 5, '#6a4e4c');
    p(66, 101, 60, 1, '#c59676');
    p0(82, 66, 28, 34, '#3c1a1a');
    p0(85, 74, 22, 24, '#6a2a1c');
    p0(88, 80, 16, 16, '#8f3c1f');
    d(66, 34, 5, '#4a7ab8');
    d(66, 34, 3, '#8ab4e0');
    p(80, 34, 5, 6, '#8a4a6a');
    p(80, 33, 5, 1, '#e8d8b8');
    p(87, 35, 4, 5, '#8a4a6a');
    p(87, 34, 4, 1, '#e8d8b8');
    p(100, 37, 11, 2, '#9a6a44');
    p(105, 30, 1, 7, '#c09a68');
    p(106, 31, 4, 5, '#efe0c8');
    p(122, 32, 2, 7, '#f3ead2');
    p(121, 39, 4, 1, '#b08a48');
    // log pile by the fire, window
    for (const [a, b] of [
      [146, 100],
      [155, 100],
      [164, 100],
      [150, 93],
      [159, 93],
    ]) {
      d(a, b, 4, '#3a2222');
      d(a, b, 3, '#a8744a');
      d(a, b, 1, '#6a4430');
    }
    p(142, 34, 46, 44, '#6a4430');
    p(142, 34, 46, 1, '#b07a4a');
    p0(145, 37, 40, 36, '#0c1026');
    p(140, 75, 50, 4, '#8a5a3a');
    p(140, 75, 50, 1, '#c8d6ea');
    // the notice board
    p(191, 42, 38, 36, '#2a1820');
    p(192, 43, 36, 34, '#6a4430');
    p(192, 43, 36, 1, '#b07a4a');
    p(194, 46, 32, 28, '#8a5c3c');
    [
      [196, 47, 13, 15, '#e8d7ae'],
      [211, 49, 12, 10, '#d8c49a'],
      [198, 64, 10, 9, '#cdb98c'],
      [211, 61, 13, 12, '#efe0bc'],
    ].forEach(([a, b, w, h, q], i) => {
      p(a, b, w, h, q);
      for (let y = b + 3; y < b + h - 1; y += 2) p(a + 2, y, w - 4 - ((y * 7 + i) % 4), 1, '#7a5a4a');
      p(a + (w >> 1), b, 1, 1, '#c4431f');
    });
    // five hooks, six coats
    p(235, 52, 40, 4, '#6a4430');
    p(235, 52, 40, 1, '#a06c42');
    [
      ['#8a93a8', 239, 26],
      ['#a83a3a', 246, 22],
      ['#4a7a44', 253, 24],
      ['#5a3a7a', 260, 19],
      ['#b8883a', 267, 23],
      ['#c87a9a', 270, 20],
    ].forEach(([q, a, l]) => {
      p(a, 56, 1, 2, '#c9b48c');
      p(a - 4, 58, 8, l, mix(q, '#1c1220', 0.3));
      p(a - 4, 58, 2, l, q);
      p(a - 2, 57, 4, 2, mix(q, '#ffffff', 0.2));
      p(a, 60, 1, l - 4, mix(q, '#000000', 0.45));
    });
    p(243, 60, 7, 3, '#4a7ab8');
    p(248, 63, 2, 9, '#4a7ab8');
    // bottles behind the bar
    p(284, 38, 138, 62, '#1c1220');
    p(284, 38, 138, 1, '#8a5a3a');
    p(284, 38, 2, 62, '#5a3a2c');
    p(420, 38, 2, 62, '#5a3a2c');
    const Rn = G.rng('bottles');
    for (const y of [61, 80, 99]) {
      p(286, y, 134, 3, '#7a5038');
      p(286, y, 134, 1, '#c0834e');
      for (let a = 289; a < 414; ) {
        const k = Rn.i(0, 5);
        const q = Rn.pick(['#4a7a5a', '#7a2f4a', '#a8743a', '#3a5a8a', '#8a8a5a', '#a8502f', '#6a4a7a']);
        const hh = k < 3 ? Rn.i(9, 13) : Rn.i(5, 8);
        const w = k < 3 ? 4 : Rn.i(5, 7);
        if (k === 5) {
          p(a, y - 5, 7, 5, '#c9b28a');
          p(a, y - 5, 7, 1, '#efe0c0');
          a += 9;
          continue;
        }
        p(a, y - hh, w, hh, q);
        p(a, y - hh, 1, hh, mix(q, '#ffffff', 0.4));
        if (k < 3) {
          p(a, y - hh, w, 3, '#1c1220');
          p(a + 1, y - hh, 2, 4, q);
          p(a + 1, y - hh - 1, 2, 1, '#c9a878');
          if (k) p(a, y - 5, w, 2, '#e8d8b0');
        } else {
          p(a, y - hh, w, 1, '#e8d8b8');
        }
        a += w + Rn.i(1, 4);
      }
    }
    // the sign over it
    const nm = LO.tavern;
    const sw = G.textW(nm) + 18;
    const sx = Math.round(353 - sw / 2);
    for (const a of [sx + 6, sx + sw - 7]) p(a, 9, 1, 8, '#8a8296');
    p(sx - 1, 16, sw + 2, 16, '#170e18');
    p(sx, 17, sw, 14, '#6a4430');
    p(sx, 17, sw, 1, '#c0834e');
    p(sx, 24, sw, 1, '#5a3828');
    G.text(x, nm, 353, 20, '#ffd890', 'c', 1);
    // the way down
    p(424, 40, 44, 65, '#5a4448');
    for (let i = 0; i < 9; i++) {
      p(424, 41 + i * 7, 5, 6, i % 2 ? '#7f5e56' : '#6a4e4c');
      p(463, 41 + i * 7, 5, 6, i % 2 ? '#6a4e4c' : '#7f5e56');
    }
    p0(429, 50, 34, 54, '#07050b');
    p0(432, 46, 28, 4, '#07050b');
    for (let i = 0; i < 6; i++) {
      const y = 103 - i * 7;
      const k = 1 - i / 6.5;
      p0(430 + i, y - 4, 32 - i * 2, 4, mix('#07050b', '#54434e', k));
      p0(430 + i, y - 4, 32 - i * 2, 1, mix('#07050b', '#8f7278', k));
    }
    p(430, 28, 32, 14, '#170e18');
    p(431, 29, 30, 12, '#7a5038');
    p(431, 29, 30, 1, '#c0834e');
    G.text(x, 'DOWN', 446, 32, '#ffd890', 'c', 1);
    // barrels in the corner, front boards
    for (const [a, b] of [
      [22, 276],
      [38, 280],
    ]) {
      p0.ell(a, b + 7, 11, 4, 'rgba(6,3,10,.5)');
      p(a - 9, b - 16, 18, 24, '#2a1820');
      p(a - 8, b - 15, 16, 22, '#7a4e34');
      p(a - 8, b - 15, 4, 22, '#a8744a');
      p(a - 9, b - 11, 18, 2, '#8a8090');
      p(a - 9, b + 1, 18, 2, '#8a8090');
      p0.ell(a, b - 16, 9, 3, TT('#5a3828', 0.8));
    }
    for (const q of TABLES) p0.ell(q.x, q.y + 15, 30, 8, 'rgba(6,3,10,.42)');
    p0.ell(352, 153, 74, 4, 'rgba(6,3,10,.4)');
    return (BG.c = c);
  }
  /** a cut-out with the same heavy outline as everything that moves */
  function piece(n, w, h, fn) {
    const k = n;
    if (SPR[k]) return SPR[k];
    const s = G.paint(
      'tv_' + k,
      w,
      h,
      1,
      p =>
        fn(
          Object.assign((a, b, c, d, col) => p(a, b, c, d, col), { ell: (a, b, c, d, col) => p.ell(a, b, c, d, col) }),
        ),
      { outline: ink },
    );
    return (SPR[k] = s.frames[0]);
  }
  const stool = () =>
    piece('stool', 16, 13, p => {
      p(2, 4, 2, 9, '#4a2c26');
      p(12, 4, 2, 9, '#4a2c26');
      p(6, 5, 3, 8, '#5a3628');
      p(2, 9, 12, 1, '#4a2c26');
      p.ell(8, 3, 8, 3, '#8a5a3a');
      p.ell(8, 2, 7, 2, '#b87c4c');
    });
  const table = () =>
    piece('table', 58, 42, p => {
      p(25, 22, 8, 16, '#5a3628');
      p(25, 22, 2, 16, '#85573a');
      p.ell(29, 38, 13, 3, '#4a2c26');
      p.ell(29, 37, 12, 2, '#6e4430');
      p.ell(29, 15, 28, 13, '#6e4430');
      p.ell(29, 14, 28, 13, '#8a5a3a');
      p.ell(29, 12, 28, 12, '#a56e44');
      p.ell(29, 12, 25, 10, '#b67c4c');
      for (const y of [6, 11, 17]) {
        p(29 - 22 + Math.abs(y - 12) * 1.4, y, 44 - Math.abs(y - 12) * 2.8, 1, '#a06a42');
      }
      p(14, 1, 26, 1, '#d69a5a');
    });
  /** what stands on each table */
  const CLUT = [
    ['mug', 'mug'],
    ['bread', 'mug'],
    ['cards', 'mug'],
    ['mug', 'pie'],
    ['mug', 'coins'],
  ];
  const bits = {
    mug: (p, x, y) => {
      p(x, y, 6, 7, ink);
      p(x + 1, y + 1, 4, 5, '#8a6a4a');
      p(x + 1, y + 1, 1, 5, '#c09a6a');
      p(x + 1, y, 4, 2, '#fff0d0');
      p(x + 6, y + 2, 2, 3, ink);
    },
    bread: (p, x, y) => {
      p(x, y + 1, 11, 6, ink);
      p(x + 1, y + 1, 9, 4, '#c8843e');
      p(x + 2, y + 1, 7, 1, '#f0bc70');
      p(x + 3, y + 2, 1, 2, '#8a5228');
      p(x + 6, y + 2, 1, 2, '#8a5228');
    },
    cards: (p, x, y) => {
      for (const [a, b, q] of [
        [0, 2, '#efe0c8'],
        [5, 0, '#fff6e4'],
        [9, 3, '#efe0c8'],
      ]) {
        p(x + a - 1, y + b - 1, 6, 6, ink);
        p(x + a, y + b, 4, 4, q);
        p(x + a + 1, y + b + 1, 2, 2, '#c4431f');
      }
    },
    pie: (p, x, y) => {
      p(x, y + 1, 12, 6, ink);
      p(x + 1, y + 2, 10, 4, '#d8a050');
      p(x + 2, y + 2, 8, 1, '#f8d890');
      p(x + 5, y + 3, 2, 2, '#7a2f4a');
    },
    coins: (p, x, y) => {
      p(x, y, 9, 7, ink);
      p(x + 1, y + 3, 3, 3, '#e8b84a');
      p(x + 1, y + 1, 3, 1, '#ffe89a');
      p(x + 5, y + 4, 3, 2, '#e8b84a');
      p(x + 5, y + 3, 3, 1, '#ffe89a');
    },
  };
  const setTable = i =>
    piece('set' + i, 58, 42, () => {}) &&
    (SPR['full' + i] ||
      (() => {
        const b = table();
        const c = G.canvas(b.width, b.height);
        const x = c.getContext('2d');
        x.drawImage(b, 0, 0);
        const p = G.pen(x);
        const q = (a, b2, w, h, col) => p(a, b2, w, h, col);
        bits[CLUT[i][0]](q, 10, 8);
        bits[CLUT[i][1]](q, 39, 9);
        q(27, 11, 5, 6, ink);
        q(28, 6, 3, 9, '#f3ead2');
        q(28, 6, 1, 9, '#ffffff');
        q(26, 14, 7, 2, '#b08a48');
        return (SPR['full' + i] = c);
      })());
  const counter = () =>
    piece('bar', 142, 34, p => {
      p(0, 2, 142, 11, '#a56e44');
      p(0, 2, 142, 1, '#e0a868');
      p(0, 6, 142, 1, '#935f3c');
      p(0, 13, 142, 3, '#6e4430');
      p(0, 13, 142, 1, '#c98a54');
      p(2, 16, 138, 17, '#5a3628');
      for (let x = 2; x < 140; x += 23) {
        p(x, 16, 2, 17, '#7a4c36');
        p(x + 5, 19, 14, 11, '#4a2c26');
        p(x + 5, 19, 14, 1, '#321c1c');
        p(x + 5, 29, 14, 1, '#7a4c36');
      }
      p(2, 32, 138, 2, '#7a4c36');
    });
  const bowl = (p, x, y) => {
    p(x, y, 10, 5, ink);
    p(x + 1, y, 8, 2, '#e9dcc4');
    p(x + 2, y + 1, 6, 1, '#c8783a');
    p(x + 1, y + 2, 8, 1, '#cbb89a');
    p(x + 2, y + 3, 6, 1, '#9a8468');
  };
  // ================= drawing =================
  const paper = (c, x, y, w, h) => {
    c.fillStyle = ink;
    c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#f6ecd2';
    c.fillRect(x, y, w, h);
  };
  function bubble(c, b) {
    const o =
      b.who === 'nan'
        ? [NAN.x, 104]
        : (() => {
            const m = men.find(m => m.key === b.who);
            return m ? [m.x, m.y - 25] : (T.thing(b.who) || {}).tip;
          })();
    if (!o) return;
    const V = G.view;
    const ls = G.textWrap(b.s, Math.min(150, V.w - 20));
    const w = Math.max(...ls.map(s => G.textW(s))) + 8;
    const h = ls.length * 10 + 3;
    const k = still() ? 1 : Math.min(1, b.t / 0.12);
    const x = Math.round(clamp(o[0] - w / 2, cam.x + 3, cam.x + V.w - w - 3));
    const y = Math.round(o[1] - h - 5 + (1 - k) * 4);
    c.globalAlpha = Math.min(k, (b.life - b.t) * 4);
    paper(c, x, y, w, h);
    const tx = Math.round(clamp(o[0], x + 4, x + w - 4));
    c.fillStyle = '#f6ecd2';
    c.fillRect(tx - 2, y + h, 5, 2);
    c.fillRect(tx - 1, y + h + 2, 2, 2);
    ls.forEach((s, i) => G.text(c, s, x + (w >> 1), y + 3 + i * 10, '#3a2430', 'c', 1, true));
    c.globalAlpha = 1;
  }
  const shadow = (p, x, y, r = 7) => p.ell(x, y, r, 2.4, 'rgba(8,4,12,.5)');
  function hero(c, p, a) {
    // somebody on their feet
    const x = Math.round(a.x);
    const y = Math.round(a.y);
    const n = a.cls || a.id;
    const mv = a.moving || (a.path && !a.local && a.sit === false);
    const op = { flip: a.face < 0 };
    if (!a.cls && a.key) {
      shadow(p, x, y);
      G.draw(c, 'tv_hood', mv ? 2 + a.at * 7 : a.at * 1.6, x, y, op);
      return;
    }
    shadow(p, x, y + 1);
    if (a.dash > 0) {
      G.draw(c, 'h_' + n + (n === 'falconer' ? '_roll' : '_dash'), a.at * 16, x, y - 4, op);
    } else {
      G.draw(c, 'h_' + n + (mv ? '_run' : '_idle'), mv ? a.at * 9 : a.at * 2, x, y - 4, op);
    }
  }
  function seated(c, p, id, s, a) {
    const st = stool();
    c.drawImage(st, s.x - 9, s.y - 5);
    if (!id) return;
    if (id === 'mossop') {
      G.draw(c, 'd_keeper', t % 4.3 < 0.14 ? 3 : Math.floor(t * 2) % 3, s.x + 2, s.y + 1);
      return;
    }
    const f = LO.folk[id];
    if (f) {
      G.draw(c, sitting('tv_' + id), Math.sin(t * 1.3 + s.x) > 0.4 ? 1 : 0, s.x, s.y + 2, { flip: s.face < 0 });
    } else {
      G.draw(c, sitting('h_' + id + '_idle'), (a ? a.at : npcOf(id).at) * 2, s.x, s.y - 3, { flip: s.face < 0 });
    }
  }
  const flame = (c, p, x, y, i) => {
    const f = Math.sin(t * 9 + i * 2.1) + Math.sin(t * 13.7 + i);
    p(x - 1, y - 3, 3, 4, '#ee7d2a');
    p(x, y - 4 - (f > 0.6 ? 1 : 0), 1, 4, '#ffc861');
    p(x, y - 1, 1, 1, '#fff4d0');
  };
  let nx = NAN.x;
  let nt = NAN.x;
  let nw = 4;
  let nact = 'wipe';
  let nface = -1;
  function nan(c, p, dt) {
    const busy = T.talking === 'nan';
    let f = Math.sin(t * 1.9) > 0.3 ? 1 : 0;
    if (busy || news) nt = NAN.x;
    if (Math.abs(nt - nx) > 1) {
      nface = Math.sign(nt - nx);
      nx += nface * dt * 18;
      f = 2 + (Math.floor(t * 5) % 2);
    } else if (!busy && !news) {
      if (nact === 'wipe') f = 4 + (Math.floor(t * 2.6) % 2);
      if ((nw -= dt) < 0) {
        nw = 3 + Math.random() * 4;
        nact = Math.random() < 0.6 ? 'wipe' : 'look';
        nt = NAN.x + Math.round((Math.random() - 0.5) * 34);
      }
    } else {
      const a = men.find(m => m.local);
      if (a) nface = a.x > nx ? 1 : -1;
    }
    G.draw(c, 's_nan', f, nx, NAN.y, { flip: nface < 0 });
  }
  /** where the light comes from, on the canvas: the menu opens and closes on it */
  T.hearthAt = () => [HX - cam.x, 84 - cam.y];
  T.at = (x, y) => [x - cam.x, y - cam.y];
  T.draw = (c, dt, o = {}) => {
    const V = G.view;
    const L = men.filter(m => m.local);
    const bg = bake();
    // camera: the whole room if it fits, otherwise after whoever is playing here
    const who = o.talk && T.talking && T.thing(T.talking);
    const lift = who && who.tip[1] > 150 ? V.h * (V.h > V.w ? 0.18 : 0.2) : 0;
    let fx = W / 2;
    let fy = H / 2;
    if (L.length) {
      fx = L.reduce((s, a) => s + a.x, 0) / L.length;
      fy = L.reduce((s, a) => s + a.y, 0) / L.length - 8;
    }
    if (who) {
      fx = (fx + who.tip[0]) / 2;
      fy = (fy + who.tip[1]) / 2;
    }
    const ax = V.w >= W ? (W - V.w) / 2 : clamp(fx - V.w / 2, 0, W - V.w);
    const ay =
      V.h >= H
        ? (H - V.h) / 2 + (V.h > H * 1.3 ? V.h * 0.06 : 0) + lift
        : (H - V.h < 44 ? (H - V.h) * clamp((fy - 190) / 60, 0, 1) : clamp(fy - V.h / 2, 0, H - V.h)) + lift;
    const k = fresh || still() ? 1 : 1 - Math.exp(-6 * dt);
    fresh = false;
    cam.fx = cam.fx == null ? ax : cam.fx + (ax - cam.fx) * k;
    cam.fy = cam.fy == null ? ay : cam.fy + (ay - cam.fy) * k;
    cam.x = Math.round(cam.fx);
    cam.y = Math.round(cam.fy);
    c.fillStyle = '#07060b';
    c.fillRect(0, 0, V.w, V.h);
    c.save();
    c.translate(-cam.x, -cam.y);
    c.drawImage(bg, 0, 0);
    const p = T.pc === c ? T.pn : ((T.pc = c), (T.pn = G.pen(c)));
    // window
    c.drawImage(outside(), 145, 37);
    {
      const S =
        T.snow ||
        (T.snow = Array.from({ length: 30 }, () => [Math.random() * 40, Math.random() * 36, 0.5 + Math.random()]));
      for (const s of S) {
        s[1] += dt * 7 * s[2];
        s[0] += Math.sin(t * 0.8 + s[2] * 9) * dt * 3;
        if (s[1] > 35) {
          s[1] = 0;
          s[0] = Math.random() * 40;
        }
        if (s[0] > 0 && s[0] < 40) {
          p(145 + (s[0] | 0), 37 + (s[1] | 0), 1, 1, s[2] > 1 ? '#e6eefb' : '#8ea0cc');
        }
      }
    }
    const fr = '#7a5038';
    const cu = ['#7a2c34', '#a8443c'];
    p(164, 37, 2, 36, fr);
    p(145, 53, 40, 2, fr);
    for (const a of [141, 180]) {
      p(a, 35, 9, 30, cu[0]);
      p(a + 1, 35, 2, 30, cu[1]);
      p(a + 5, 35, 2, 28, cu[1]);
    }
    p(139, 33, 52, 2, '#5a3a30');
    // fire and pot
    const fl = Math.sin(t * 6.3) * 0.5 + Math.sin(t * 9.7) * 0.5;
    G.glow(c, HX, 84, 62, '#ff8a2a', 0.36 + fl * 0.04);
    G.glow(c, HX, 108, 110, '#c4511f', 0.16 + fl * 0.02);
    p(83, 101, 26, 1, '#15101a');
    p.ell(HX, 93, 14, 9, '#14101e');
    p.ell(HX, 92, 13, 8, '#332b40');
    p.ell(94, 91, 9, 6, '#453b54');
    p(84, 83, 24, 3, '#574c66');
    p(84, 83, 24, 1, '#8a7a92');
    p(81, 87, 2, 5, '#453b54');
    p(109, 87, 2, 5, '#453b54');
    p(86, 83, 20, 2, '#e8762a');
    p(88 + (fl > 0 ? 1 : 0), 83, 15, 1, '#ffc861');
    p(92 + (fl > 0.4 ? 1 : 0), 83, 7, 1, '#fff4d0');
    for (let i = 0; i < 7; i++) {
      const q = (t * 0.42 + i * 0.143) % 1;
      if (q < 0.85) {
        p(
          HX + Math.sin(i * 2.7 + t * 1.3) * (3 + q * 7),
          82 - q * 22,
          q < 0.3 ? 2 : 1,
          1,
          q < 0.35 ? '#ffc861' : q < 0.6 ? '#e8762a' : '#8f3c1f',
        );
      }
    }
    for (const [i, [a, b]] of LAMPS.entries()) {
      p(a, 9, 1, b - 48, '#5a5068');
      p(a - 3, b - 40, 7, 9, ink);
      p(a - 2, b - 39, 5, 7, fl > (i ? 0.5 : -0.5) ? '#ffc861' : '#ffb04a');
      p(a - 1, b - 37, 3, 4, '#fff4d0');
      G.glow(c, a, b - 36, 34, '#ffa040', 0.3 + fl * 0.03);
      p(a - 3, b - 41, 7, 1, '#8a8296');
    }
    // where I am walking to
    for (const a of L) {
      if (a.mark && t - a.mark[2] < 0.7) {
        const q = (t - a.mark[2]) / 0.7;
        c.globalAlpha = 1 - q;
        c.strokeStyle = '#ffd890';
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(Math.round(a.mark[0]) + 0.5, Math.round(a.mark[1]) + 0.5, 4 + q * 5, 2 + q * 2.5, 0, 0, 6.3);
        c.stroke();
        c.globalAlpha = 1;
      }
    }
    // everybody and everything, back to front
    const A = [
      [NAN.y, () => nan(c, p, dt)],
      [
        BAR.y1,
        () => {
          c.drawImage(counter(), 281, 119);
          p(285, 112, 12, 3, ink);
          p(286, 109, 11, 6, ink);
          p(287, 110, 9, 4, '#7a2430');
          p(287, 110, 9, 1, '#b8485a');
          p(287, 113, 9, 1, '#e8d8b0');
          const n = 6;
          for (let i = 0; i < n; i++) bowl(p, 302 + i * 10, 117);
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < 2; j++) {
              const q = (t * 0.3 + i * 0.37 + j * 0.5) % 1;
              c.globalAlpha = 0.45 * (1 - q);
              p(306 + i * 10 + Math.sin(q * 6 + i) * 2, 115 - q * 13, 2, 2, '#e8dccc');
            }
          }
          c.globalAlpha = 1;
          bits.mug(p, 408, 115);
        },
      ],
    ];
    for (const s of STOOLS) A.push([s[1], () => c.drawImage(stool(), s[0] - 9, s[1] - 9)]);
    for (const id in SEAT) {
      if (SEAT[id].bar) {
        const s = SEAT[id];
        const m = men.find(a => a.cls === id);
        if (m ? m.away : npcOf(id).sit) {
          A.push([
            s.y + 0.1,
            () =>
              G.draw(c, sitting('h_' + id + '_idle'), (m ? m.at : npcOf(id).at) * 2, s.x, s.y - 7, {
                flip: s.face < 0,
              }),
          ]);
        }
      }
    }
    TABLES.forEach((q, i) => {
      A.push([
        q.y + 10,
        () => {
          c.drawImage(setTable(i), q.x - 30, q.y - 14);
          flame(c, p, q.x, q.y - 9, i);
          G.glow(c, q.x, q.y - 9, 30, '#ffa040', 0.26 + 0.02 * Math.sin(t * 8 + i));
        },
      ]);
      q.who.forEach(id => {
        const s = SEAT[id];
        const f = !!LO.folk[id];
        const m = !f && men.find(a => a.cls === id);
        const n = f ? null : npcOf(id);
        const in_ = f || m ? m.away : n.sit;
        A.push([s.y, () => seated(c, p, in_ ? id : null, s, m)]);
      });
    });
    for (const id in npc) {
      if (!npc[id].sit && !T.held(id)) A.push([npc[id].y, () => hero(c, p, npc[id])]);
    }
    for (const a of men) {
      if (!a.away) {
        A.push([
          a.y + (a.local ? 0.1 : 0),
          () => {
            const r = a.pop != null ? t - a.pop : 9;
            if ((men.length > 1 || r < 2.2) && a.cls) {
              c.strokeStyle = men.length > 1 ? G.SLOT_COLS[a.slot % 4] : '#ffc861';
              c.globalAlpha = men.length > 1 ? 0.8 : 1 - r / 2.2;
              c.lineWidth = 1;
              c.beginPath();
              c.ellipse(Math.round(a.x) + 0.5, Math.round(a.y) + 1.5, 10, 4, 0, 0, 6.3);
              c.stroke();
              c.globalAlpha = 1;
            }
            hero(c, p, a);
          },
        ]);
      }
    }
    A.sort((a, b) => a[0] - b[0]);
    for (const q of A) q[1]();

    // names, bubbles, what the thing in front of you is
    if (!o.dim) {
      if (men.length > 1) {
        for (const a of men) {
          const y = Math.round(a.y - (a.away ? 30 : 29));
          const col = a.cls ? G.SLOT_COLS[a.slot % 4] : '#b8b0c8';
          const s = (a.name || '') + (a.ready ? ' ✓' : '');
          c.globalAlpha = a.away ? 0.6 : 1;
          G.text(
            c,
            s,
            Math.round(clamp(a.x, cam.x + G.textW(s) / 2 + 2, cam.x + V.w - G.textW(s) / 2 - 2)),
            y,
            col,
            'c',
          );
          c.globalAlpha = 1;
          if (a.busy && !a.away) {
            paper(c, Math.round(a.x) - 5, y - 9, 11, 6);
            for (let i = 0; i < 3; i++) {
              p(Math.round(a.x) - 3 + i * 3, y - 7, 2, 2, Math.floor(t * 3) % 3 === i ? '#c4431f' : '#8a6a5a');
            }
          }
        }
      }
      if (news && !bubs.some(b => b.who === 'nan') && !o.talk) {
        const y = Math.round(96 + (still() ? 0 : Math.sin(t * 4) * 2));
        p(nx - 3, y - 11, 6, 13, ink);
        p(nx - 2, y - 10, 4, 7, '#ffc861');
        p(nx - 2, y - 2, 4, 3, '#ffc861');
        p(nx - 1, y - 10, 1, 6, '#fff4d0');
      }
      if (!o.talk) {
        for (const b of bubs) bubble(c, b);
      }
      if (!o.talk) {
        for (const a of L) {
          if (a.near) card(c, a, L.length > 1 ? G.SLOT_COLS[a.slot % 4] : '#ff9a3c');
        }
      }
    }
    c.restore();
    if (o.dim) {
      c.fillStyle = 'rgba(9,6,20,' + o.dim + ')';
      c.fillRect(0, 0, V.w, V.h);
    }
  };
  /** key + what it does, floating over whatever is in reach */
  function card(c, a, col) {
    const o = a.near;
    const inp = G.input;
    const V = G.view;
    const sch = inp.hintOf(a);
    const key = sch === 'none' ? '' : inp.label('use', sch);
    const s = lab(o);
    const kw = key ? G.textW(key) + 5 : 0;
    const w = G.textW(s) + kw + (kw ? 3 : 0) + 8;
    const x = Math.round(clamp(o.tip[0] - w / 2, cam.x + 3, cam.x + V.w - w - 3));
    const y = Math.round(clamp(o.tip[1] - 17, cam.y + 24, cam.y + V.h - 20));
    const q = G.pen(c);
    q(x, y, w, 13, ink);
    q(x + 1, y + 1, w - 2, 11, '#241a2c');
    q(x + 2, y + 1, w - 4, 1, col);
    if (kw) {
      q(x + 3, y + 2, kw, 9, col);
      G.text(c, key, x + 6, y + 3, ink, 'l', 1, true);
    }
    G.text(c, s, x + 5 + (kw ? kw + 2 : 0), y + 3, '#f2e6d0');
  }
  T.nearLabel = () => {
    const a = men.find(m => m.local && m.near);
    return a ? lab(a.near) : '';
  };
  G.on('runStart', () => {
    T.reset();
    T.pot = false;
  });
}

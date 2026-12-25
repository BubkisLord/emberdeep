// main.js — canvas sizing, loop, input fallback, debug helpers. Loaded after everything.
'use strict';
{
  const cv = document.getElementById('game');
  const c = cv.getContext('2d', { alpha: false });
  function size() {
    const d = window.devicePixelRatio || 1;
    const W = cv.parentElement.clientWidth * d;
    const H = cv.parentElement.clientHeight * d;
    let zoom = (G.settings && G.settings.zoom) || 1;
    const s = Math.max(1, Math.round(Math.sqrt((W * H) / 129600) * zoom));
    G.view.scale = s / d;
    G.view.w = Math.ceil(W / s);
    G.view.h = Math.ceil(H / s);
    cv.width = G.view.w;
    cv.height = G.view.h;
    cv.style.width = (G.view.w * s) / d + 'px';
    cv.style.height = (G.view.h * s) / d + 'px';
    G.emit('resize');
  }
  G.pixelCtx(c);
  G.resize = size;
  addEventListener('resize', size);
  size();
  if (!G.input) {
    const K = {};
    const M = { x: 240, y: 135, d: 0 };
    addEventListener('keydown', e => (K[e.code] = 1));
    addEventListener('keyup', e => (K[e.code] = 0));
    cv.addEventListener('mousemove', e => {
      M.x = e.offsetX / G.view.scale;
      M.y = e.offsetY / G.view.scale;
    });
    cv.addEventListener('mousedown', e => (M['b' + e.button] = 1));
    addEventListener('mouseup', e => (M['b' + e.button] = 0));
    cv.addEventListener('contextmenu', e => e.preventDefault());
    G.input = {
      poll(p) {
        const I = p.input;
        I.mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0);
        I.my = (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0);
        I.aim = G.ang(p.x, p.y - 4, M.x + (G.cam.ox || 0), M.y + (G.cam.oy || 0));
        I.fire = !!M.b0;
        I.alt = !!M.b2;
        I.a1 = !!K.KeyQ;
        I.a2 = !!K.KeyE;
        I.ult = !!K.KeyR;
        I.dash = !!K.Space;
        I.use = !!K.KeyF;
      },
    };
  }
  let last = performance.now();
  let acc = 0;
  G.update = dt => {
    if (G.bot) {
      G.locals().forEach(p => G.bot(p, dt));
    } else if (G.state === 'play') {
      for (const p of G.locals()) G.input.poll(p, dt);
    }
    if (G.floor && !G.paused && (G.state === 'play' || G.state === 'gameover' || G.state === 'victory')) {
      G.step(dt);
    }
  };
  function tick(now) {
    requestAnimationFrame(tick);
    if (G.manual) return;
    let el = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += el;
    let n = 0;
    if (G.input && G.input.frame) G.input.frame(el);
    while (acc >= G.DT && n < 5) {
      acc -= G.DT;
      n++;
      if (G.hitstop > 0) {
        G.hitstop--;
        continue;
      }
      try {
        G.update(G.DT);
      } catch (e) {
        G.err('update', e);
      }
    }
    if (n >= 5) acc = 0;
    if (G.net && G.net.tick) {
      try {
        G.net.tick(el);
      } catch (e) {
        G.err('net', e);
      }
    }
    try {
      G.render(c, el);
    } catch (e) {
      G.err('render', e);
    }
  }
  requestAnimationFrame(tick);
  // ---------- debug / test helpers ----------
  G.debug = {
    /** G.debug.start({cls, theme, floor, n, seed}) → starts a solo/local run directly on a theme/floor */
    start({ cls, theme, floor = 1, n = 1, seed = 1, diff = 1 } = {}) {
      const ids = Object.keys(G.classes);
      G.rpc.run({
        seed,
        diff,
        players: Array.from({ length: n }, (_, i) => ({
          id: i + 1,
          peer: 'local',
          slot: i,
          name: 'P' + (i + 1),
          cls: (i ? null : cls) || ids[i % ids.length],
        })),
      });
      if (theme) {
        G.run.forceTheme = theme;
        floor = G.themes[theme].floor;
      }
      if (theme || floor !== 1) G.rpc.floor(floor);
      G.run.forceTheme = null;
      if (G.ui && G.ui.hideAll) G.ui.hideAll();
      return G.floor.rooms.map(r => r.type).join(',');
    },
    /** teleport party to first room of a type (or room id) */
    room(t) {
      const r = typeof t === 'number' ? G.floor.rooms[t] : G.floor.rooms.find(r => r.type === t && r.state !== 'clear');
      if (!r) return false;
      const q = G.roomCenter(r);
      G.players.forEach((p, i) => {
        p.x = q.x + i * 10;
        p.y = q.y + 30;
      });
      return r.id;
    },
    spawn(t, dx = 60, dy = 0, o) {
      const p = G.players[0];
      return G.spawnEnemy(t, p.x + dx, p.y + dy, o);
    },
    /** advance n seconds synchronously, no real time (set G.manual=true first to stop the live loop); then render once */
    run(sec, bot) {
      const b = G.bot;
      if (bot) G.bot = bot;
      for (let i = 0; i < sec * 60; i++) {
        G.update(G.DT);
        if (G.debug.until && G.debug.until()) break;
      }
      G.bot = b;
      const L = G.locals()[0];
      if (L) {
        G.cam.x = L.x;
        G.cam.y = L.y;
      }
      G.floor.fogged = false;
      G.render(c, G.DT);
      return {
        errors: G.errors.slice(-5),
        enemies: G.enemyList.length,
        bullets: G.bullets.length,
        hp: G.players.map(p => p.hp),
      };
    },
    /** simple combat bot: strafes, dashes bullets, shoots nearest enemy, uses abilities */
    bot(p) {
      const I = p.input;
      const e = G.nearEnemy(p.x, p.y, 400);
      I.use = false;
      let mx = 0;
      let my = 0;
      if (e) {
        I.aim = G.ang(p.x, p.y, e.x, e.y);
        I.fire = true;
        const d = G.dist(p.x, p.y, e.x, e.y);
        const a = I.aim;
        const rg = G.classes[p.cls].botRange || 90;
        mx = Math.cos(a) * (d > rg ? 1 : -1) + Math.cos(a + 1.57) * 0.8 * (Math.sin(G.time * 0.7) > 0 ? 1 : -1);
        my = Math.sin(a) * (d > rg ? 1 : -1) + Math.sin(a + 1.57) * 0.8 * (Math.sin(G.time * 0.7) > 0 ? 1 : -1);
      } else {
        I.fire = false;
      }
      let th = 0;
      for (const b of G.bullets) {
        if (b.team === 'e') {
          const d = G.dist(b.x, b.y, p.x, p.y);
          if (d < 40) {
            const a = G.ang(b.x, b.y, p.x, p.y);
            const s = Math.sign(G.angDiff(b.a, a)) || 1;
            mx += (Math.cos(b.a + s * 1.57) * 40) / (d + 5);
            my += (Math.sin(b.a + s * 1.57) * 40) / (d + 5);
            if (d < 14) th++;
          }
        }
      }
      const m = Math.hypot(mx, my) || 1;
      I.mx = mx / m;
      I.my = my / m;
      I.dash = th > 0 && G.frame % 7 === 0;
      I.alt = !!e && G.wantAlt(p, G.dist(p.x, p.y, e.x, e.y));
      I.a1 = !!e && G.frame % 40 === 0;
      I.a2 = !!e && G.frame % 40 === 20;
      I.ult = !!e && G.frame % 60 === 0;
    },
  };
  G.emit('boot');
  G.warmSprites();
}

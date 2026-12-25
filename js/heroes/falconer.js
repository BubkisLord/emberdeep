// The Falconer — kit, icons, ability variants, portrait.
'use strict';
{
  const sin = Math.sin;
  const cos = Math.cos;
  const FULL = 0.62;
  const PERF = 0.44;
  const kit = G.kits.heroes;
  const { rate, reach, fired, volley, R_, leap, dest, spot, ps, ultLock, def, VI, prim } = kit;

  def('falconer', {
    name: 'Falconer',
    title: 'And Biscuit',
    botRange: 130,
    stats: { maxHp: 9, ultGain: 0.5, range: 1.15 },
    blurb: 'Came down to find a lost falcon. Found the falcon. Stayed, because the falcon insisted.',
    primary: {
      name: 'Longbow',
      desc: 'Hold to draw; looses by itself at full draw. Let go on the white glint for a piercing True Shot.',
    },
    passive: {
      name: 'Long View',
      desc: 'Arrows hit up to 40% harder at range. Biscuit worries anything that is Marked.',
    },
    dashDur: 0.22,
    dashMul: 1.05,
    dashDesc: 'Tumble: comes up with an arrow fully drawn.',
    volley(p, o) {
      const perf = o.perf;
      const q = volley(
        p,
        {
          k: perf ? 'h_arrow2' : 'h_arrow',
          s: perf ? 430 : 340,
          life: 0.75,
          dmg: 21 * (o.pow || 1) * (perf ? 1.4 : 1),
          pierce: perf ? 2 : 0,
          kb: perf ? 90 : 50,
          sfx: 'arrow',
        },
        { ...o, spread: 0.11, m: 10 },
        perf && !(o.mul < 1) && R_(p, 'f_split')
          ? {
              hit(e, b) {
                if (b.spl) return;
                b.spl = true;
                for (const s of [-0.5, 0.5]) {
                  const z = G.fire({
                    p,
                    k: 'h_arrow',
                    x: e.x,
                    y: e.y,
                    a: b.a + s,
                    s: 300,
                    life: 0.4,
                    dmg: b.dmg * 0.25,
                  });
                  if (z) {
                    z.noProc = true;
                    z.hit = new Set([e.id]);
                  }
                }
              },
            }
          : undefined,
      );
      return q;
    },
    fire(p) {
      const D = p.data;
      if (!(D.draw > 0)) {
        D.draw = D.quick ? PERF + 0.02 : 0.001;
        D.quick = false;
      }
      p.cd.fire = 0.02;
    },
    loose(p, perf, pow) {
      p.data.draw = 0;
      p.cd.fire = 0.08 / rate(p);
      this.volley(p, { mul: 1, perf, pow });
      if (perf) {
        G.hook(p, 'onTrueShot');
        G.sfx('chime', p.x, p.y);
        G.fx('h_perfect', p.x + cos(p.aim) * 14, p.y - 5 + sin(p.aim) * 14);
      }
      fired(p, { perf });
    },
    alt: {
      name: 'Parting Shot',
      desc: 'Hop backwards and loose three arrows at whatever was too close. Your next draw is instant.',
      cd: 2.4,
      when: (p, d) => d < 46,
      free: true,
      use(p) {
        let hop = 0;
        while (hop < 40 && !G.blocked(p.x - cos(p.aim) * (hop + 4), p.y - sin(p.aim) * (hop + 4), 4, false)) hop += 4;
        volley(p, { k: 'h_arrow', s: 330, life: 0.4, dmg: 13, kb: 90, sfx: 'arrow' }, { n: 3, spread: 0.2, m: 12 });
        G.castFx('h_thud', p.x, p.y, {});
        p.slide = { x: p.x - cos(p.aim) * hop, y: p.y - sin(p.aim) * hop, t: 0.15 };
        p.data.draw = 0;
        p.data.quick = true;
        fired(p);
      },
    },
    a1: {
      name: 'Biscuit, Fetch!',
      desc: 'Biscuit dives on your target: damage, a brief stun, and a 5s Mark (+25% damage from everyone).',
      cd: 5,
      aim: { shape: 'circle', r: 12, range: 230, need: true },
      use(p) {
        const t = G.aimPoint(p, 230, 80, 0.7).e || G.nearEnemy(p.x, p.y, 230);
        if (!t) return false;
        let L = G.minions.filter(m => m.type === 'h_falcon' && m.pid === p.id);
        if (!L.length) return false;
        const seen = new Set();
        let e = t;
        for (const m of L) {
          m.tgt = e.id;
          m.dive = true;
          seen.add(e.id);
          e = G.nearEnemy(p.x, p.y, 230, seen) || t;
        }
        G.castSfx('arrow', p.x, p.y);
      },
    },
    a2: {
      name: 'Caltrops',
      desc: 'Scatter spikes: the first step roots, every step after slows and stings.',
      cd: 9,
      aim: spot(32, 130),
      use(p) {
        const t = G.aimPoint(p, 130, 60);
        const r = 32 * reach(p);
        const b = { team: 'p', pid: p.id, shape: 'circle', x: t.x, y: t.y, r, active: 5 };
        G.strike({
          ...b,
          tick: 0.5,
          dmg: 3.5,
          status: { slow: 1 },
          style: 'slash',
          color: '#c9b083',
          vis: 'caltrops',
          sfx: 'clink',
        });
        G.strike({ ...b, dmg: 5, status: { stun: 1 }, style: 'none' });
      },
    },
    ult: {
      name: 'Arrow Storm',
      desc: 'Every arrow you ever lost comes back down at once. 3.5s, marks everything under it.',
      aim: spot(60, 220, { snap: true }),
      use(p) {
        const t = G.aimPoint(p, 220, 90);
        G.strike({
          team: 'p',
          pid: p.id,
          shape: 'circle',
          x: t.x,
          y: t.y,
          r: 60 * reach(p),
          active: 3.5,
          tick: 0.22,
          dmg: 12,
          status: { mark: 2 },
          style: 'slash',
          color: '#93c95f',
          follow: t.e ? t.e.id : 0,
          vis: 'rain',
          isUlt: 1,
          sfx: 'arrow',
        });
        ultLock(p, 2);
      },
    },
    update(p, dt) {
      const D = p.data;
      const want = p.relics.includes('secondegg') ? 2 : 1;
      if (G.frame % 20 === 0) {
        const n = G.minions.filter(m => m.type === 'h_falcon' && m.pid === p.id).length;
        if (n < want) G.addMinion(p, 'h_falcon', p.x, p.y, 99, { i: n });
      }
      if (D.draw > 0 && !p.dashT) {
        if (p.input.fire) {
          D.draw += dt * rate(p);
          if (D.draw >= FULL) this.loose(p, false, 1);
        } else if (D.draw >= (R_(p, 'f_steady') ? 0.34 : PERF)) {
          this.loose(p, true, 1);
        } else if (D.draw > 0.16) {
          this.loose(p, false, 0.35 + (0.5 * D.draw) / PERF);
        } else {
          D.draw = 0;
        }
      }
    },
    onHit(p, d, e, o) {
      if (o.bullet && /arrow/.test(o.bullet.k)) {
        return d * (1 + 0.4 * G.clamp((G.dist(p.x, p.y, e.x, e.y) - 50) / 120, 0, 1));
      }
    },
    onDashEnd(p) {
      p.data.quick = true;
      p.data.draw = 0;
    },
  });

  // ───────── Falconer ─────────
  VI('falconer', 'fire', 'crossbow', {
    name: 'Hand Crossbow',
    desc: 'No drawing, no patience: quick quarrels for as long as you hold. No True Shots, no bonus at range.',
    ...prim(0.23, (p, o) =>
      volley(
        p,
        { k: 'h_quarrel', s: 330, life: 0.6, dmg: 9.4, kb: 22, sfx: 'arrow' },
        { ...o, spread: 0.1, m: 12, off: (G.R.f() - 0.5) * 0.07 },
      ),
    ),
  });
  VI('falconer', 'fire', 'fan', {
    name: 'Split Shaft',
    desc: 'Looses five short arrows at once. Best from two steps away.',
    ...prim(0.66, (p, o) =>
      volley(
        p,
        { k: 'h_arrow', s: 320, life: 0.42, dmg: 6.6, kb: 45, sfx: 'arrow' },
        { ...o, n: 5, spread: 0.13, m: 10 },
      ),
    ),
  });
  VI('falconer', 'a1', 'circle', {
    name: 'Biscuit, Circle!',
    desc: 'Biscuit wheels over a patch of floor for 5s, raking and slowing everything in it.',
    cd: 9,
    aim: { shape: 'circle', r: 42, range: 160 },
    use(p) {
      const t = G.aimPoint(p, 160, 80);
      p.data.bis = { x: t.x, y: t.y, r: 42, t: G.time + 5 };
      ps(p, {
        shape: 'circle',
        x: t.x,
        y: t.y,
        r: 42,
        delay: 0.25,
        active: 5,
        tick: 0.5,
        dmg: 8,
        status: { slow: 0.8 },
        style: 'slash',
        color: '#f0e4ba',
        vis: 'birdring',
        sfx: 'arrow',
      });
    },
  });
  VI('falconer', 'a1', 'home', {
    name: 'Biscuit, Home!',
    desc: 'For 5s Biscuit circles you, snatching nearby bullets out of the air. Casts at once.',
    cd: 11,
    use(p) {
      p.data.bis = { p: 1, t: G.time + 5 };
      p.data.snatch = G.time + 5;
      G.buffPlayer(p, 'haste', 2);
      G.castSfx('arrow', p.x, p.y);
    },
  });
  VI('falconer', 'a2', 'grapnel', {
    name: 'Grapnel Arrow',
    desc: 'Shoot a line across the room and go with it. You land with an arrow already drawn.',
    cd: 6,
    aim: { shape: 'circle', r: 8, range: 150 },
    use(p) {
      const t = dest(p, 150, -90);
      const x = p.x;
      const y = p.y;
      const q = leap(p, t.x, t.y, 0.3, () => {
        p.data.quick = true;
        p.data.draw = 0;
        G.castFx('h_thud', p.x, p.y);
      });
      G.castFx('h_bolt', x, y - 4, { x: Math.round(q.x), y: Math.round(q.y), color: '#8a5c36' });
      G.castSfx('arrow', x, y);
    },
  });
  VI('falconer', 'a2', 'wire', {
    name: 'Tripwire',
    desc: 'String a wire along the floor for 9s. Everyone who crosses it is tripped, stung and Marked, once.',
    cd: 9,
    aim: { shape: 'line', len: 120, w: 12, range: 0 },
    use(p) {
      ps(p, {
        shape: 'line',
        x: p.x,
        y: p.y,
        ang: p.aim,
        len: 120,
        w: 12,
        active: 9,
        dmg: 22,
        status: { stun: 1.2, mark: 5, slow: 2.5 },
        vis: 'wire',
        sfx: 'click',
      });
    },
  });
  VI('falconer', 'ult', 'long', {
    name: 'The Long Shot',
    desc: 'Hold your breath. One arrow down the length of the room, through everything.',
    aim: { shape: 'line', len: 320, w: 22, range: 0 },
    use(p) {
      ps(p, {
        shape: 'line',
        x: p.x,
        y: p.y - 3,
        ang: p.aim,
        len: 320,
        w: 22,
        delay: 0.45,
        dmg: 205,
        kb: 200,
        status: { mark: 4, stun: 0.8 },
        vis: 'longshot',
        isUlt: 1,
        sfx: 'arrow',
      });
      p.casting = 0.45;
      G.castSfx('laserCharge', p.x, p.y);
      G.shake(4);
      ultLock(p, 2);
    },
  });
  VI('falconer', 'ult', 'flock', {
    name: "Everyone's Birds",
    desc: 'Whistle. For 4s every lost falcon in the dark comes back and picks its own target.',
    use(p) {
      for (let i = 0; i < 28; i++) {
        G.later(p, i * 0.14, () => {
          if (p.downed) return;
          const a = i * 2.4;
          const q = G.fire({
            p,
            k: 'h_bird',
            x: p.x + cos(a) * 20,
            y: p.y - 6 + sin(a) * 16,
            a,
            s: 130,
            acc: 260,
            max: 330,
            life: 2.2,
            dmg: 15,
            home: 7,
            kb: 30,
            status: { mark: 1.5 },
            sfx: i % 4 ? undefined : 'arrow',
          });
          if (q) q.noProc = true;
        });
      }
      G.castSfx('whisper', p.x, p.y);
      ultLock(p, 4);
    },
  });
}

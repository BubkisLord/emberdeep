// Rooms — puzzle rooms: building, solving, rewards.
'use strict';
{
  const kit = G.kits.rooms;
  const { say, setState, place, unlock, seal, goldMul, budget, waves, first, cache } = kit;

  // ============================================================ PUZZLES
  G.puzzleSolved = r => {
    if (!G.isHost() || !r || r.data.solved) return;
    r.data.solved = true;
    if (r.data.sealed) unlock(r);
    setState(r, 'clear', 'roomClear');
    const c = G.roomCenter(r);
    G.castSfx('solve', c.x, c.y);
    G.castFx('d_ray', c.x, c.y, { color: '#7de8ff' });
    G.start(
      (function* () {
        yield 0.7;
        const q = place(r, c.x, c.y);
        G.castFx('d_ray', q.x, q.y);
        if (first('puzzle')) {
          G.cast('d_vital');
          G.castSfx('heart', q.x, q.y);
          say('Clever. Your hearts grow by one', '#ff9ab0');
          G.dropLoot(q.x, q.y, { gold: 24 * goldMul(), key: 1 });
        } else {
          cache(q);
        }
      })(),
    );
  };
  function* puzzleRoom(r, p0) {
    const id = r.data.puzzle;
    const z = id && G.puzzles[id];
    if (!z) {
      setState(r, 'active');
      yield 0.4;
      G.puzzleSolved(r);
      return;
    }
    setState(r, 'active');
    const build = () => {
      try {
        z.build(
          r,
          G.rng(G.run.seed + ':pz' + G.run.floorN + ':' + G.run.loop + ':' + r.id),
          G.clamp(G.run.floorN, 1, 4),
        );
      } catch (e) {
        G.err('puzzle.' + id, e);
        G.puzzleSolved(r);
      }
    };
    if (z.needsClear) {
      r.data.sealed = 1;
      yield* seal(r);
      yield* waves(r, budget(r) * 0.5);
      unlock(r);
      r.data.sealed = 0;
      build();
    } else {
      build();
    }
    if (r.data.solved) return;
    say(z.name, '#9fe8ff'); // puzzles bring their own hint tablet and reset lever
  }

  // used by the other files of this group
  Object.assign(kit, { puzzleRoom });
}

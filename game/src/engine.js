// LUMENFALL rules: the falling sky, the sloop, the scoring.
// One rule: catch the falling star shards, dodge the void mines.
// Risk pays three ways: dashing through a mine smashes it for bonus points,
// grazing a mine earns a near-miss bonus, and chaining catches to combo x8
// ignites FEVER — eight seconds of double points. Rounds escalate the fall
// speed and the spawn rate; a round clears after its catch target, paying a
// bonus. Every 4th round opens with a meteor storm.
import {
  COMBO_MAX, DROP_CHANCES, FALL, FEVER_LEN, FIELD, HUD_HEIGHT, MAX_LIVES,
  PALETTE, SCORE, SHIP, START_LIVES, roundGoal, roundPrize,
} from './tuning.js';

export const DROP_STAR = 'star';
export const DROP_MINE = 'mine';
export const DROP_COMET = 'comet';
export const DROP_HEART = 'heart';
export const DROP_SHIELD = 'shield';

export const SIG_CATCH = 'caught';
export const SIG_COMET = 'comet';
export const SIG_GRAZE = 'grazed';
export const SIG_HIT = 'struck';
export const SIG_SMASH = 'smashed';
export const SIG_HEART = 'life';
export const SIG_SHIELD = 'guard';
export const SIG_FEVER = 'fever';
export const SIG_ROUND = 'round';
export const SIG_OVER = 'over';

function makeBackdrop(rng, count) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push({
      x: rng.span(0, FIELD.width),
      y: rng.span(0, FIELD.height),
      size: rng.span(0.6, 2.4),
      phase: rng.span(0, Math.PI * 2),
      fall: rng.span(4, 20),
      band: rng.whole(0, 1),
    });
  }
  return out;
}

export function makeGame(rng) {
  const w = {
    rng,
    phase: 'title',
    points: 0,
    record: 0,
    streak: 0,
    peakStreak: 0,
    feverLeft: 0,
    hearts: START_LIVES,
    round: 1,
    roundCaught: 0,
    totalCaught: 0,
    totalMissed: 0,
    totalComets: 0,
    totalGrazes: 0,
    totalDashes: 0,
    totalSmashed: 0,
    clock: 0,
    nextDrop: 0.6,
    stormLeft: 0,
    notice: null,
    noticeLeft: 0,
    jolt: 0,
    glare: 0,
    finished: false,
    isRecord: false,
    vessel: {
      x: FIELD.width / 2 - SHIP.width / 2,
      vx: 0,
      dashLeft: 0,
      dashReadyIn: 0,
      grace: 0,
      guard: false,
      lean: 0,
      ghosts: [],
    },
    drops: [],
    embers: [],
    labels: [],
    backdrop: makeBackdrop(rng, 140),
    signals: [],
  };

  function signal(type, data = {}) {
    w.signals.push({ type, ...data });
  }

  function embersAt(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng.span(0, Math.PI * 2);
      const v = rng.span(speed * 0.3, speed);
      w.embers.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: rng.span(0.35, 0.8),
        maxLife: 0.8,
        size: rng.span(2, 5),
        color,
      });
    }
  }

  function labelAt(x, y, text, color) {
    w.labels.push({ x, y, text, color, life: 1 });
  }

  function rollKind() {
    const r = rng.float();
    let acc = 0;
    const table = [
      [DROP_STAR, DROP_CHANCES.star],
      [DROP_MINE, DROP_CHANCES.mine],
      [DROP_COMET, DROP_CHANCES.comet],
      [DROP_SHIELD, DROP_CHANCES.shield],
      [DROP_HEART, DROP_CHANCES.heart],
    ];
    for (const [kind, chance] of table) {
      acc += chance;
      if (r < acc) return kind;
    }
    return DROP_STAR;
  }

  function dropSpeed(kind) {
    if (kind === DROP_COMET) return FALL.cometSpeed + w.round * 8;
    if (kind === DROP_MINE) return FALL.mineSpeed + w.round * 6;
    return FALL.starSpeed + w.round * FALL.speedStep;
  }

  function spawnDrop(forceKind) {
    const kind = forceKind || rollKind();
    if (kind === DROP_HEART && w.hearts >= MAX_LIVES) return;
    w.drops.push({
      kind,
      x: rng.span(30, FIELD.width - 30),
      y: HUD_HEIGHT - 20,
      vy: dropSpeed(kind) * rng.span(0.85, 1.2),
      phase: rng.span(0, Math.PI * 2),
      drift: kind === DROP_MINE ? rng.span(-FALL.mineDrift, FALL.mineDrift) : 0,
      radius: kind === DROP_MINE ? 20 : kind === DROP_COMET ? 15 : 13,
      spin: rng.span(-2.4, 2.4),
      angle: rng.span(0, Math.PI * 2),
      grazed: false,
      alive: true,
    });
  }

  function tickSpawning(dt) {
    w.nextDrop -= dt;
    if (w.nextDrop > 0) return;
    const gap = Math.max(
      FALL.minDelay,
      FALL.firstDelay - (w.round - 1) * FALL.delayStep,
    );
    w.nextDrop = gap * rng.span(0.7, 1.3);
    spawnDrop();
    // Every fourth round opens with a meteor storm: a burst of mines.
    if (w.round % 4 === 0 && w.stormLeft <= 0 && rng.float() < 0.3) {
      w.stormLeft = 2.2;
    }
    if (w.stormLeft > 0) {
      w.stormLeft -= dt;
      spawnDrop(DROP_MINE);
      spawnDrop(DROP_MINE);
    }
  }

  function vesselBox() {
    return { x: w.vessel.x, y: SHIP.y, w: SHIP.width, h: SHIP.height };
  }

  function pointsFor(base) {
    return base * w.streak * (w.feverLeft > 0 ? 2 : 1);
  }

  function gainStreak() {
    const alreadyMaxed = w.streak >= COMBO_MAX;
    w.streak = Math.min(w.streak + 1, COMBO_MAX);
    w.peakStreak = Math.max(w.peakStreak, w.streak);
    if (!alreadyMaxed && w.streak >= COMBO_MAX && w.feverLeft <= 0) {
      w.feverLeft = FEVER_LEN;
      labelAt(FIELD.width / 2, 260, 'FEVER! DOUBLE POINTS', PALETTE.gold);
      signal(SIG_FEVER, {});
    }
  }

  function maybeClearRound() {
    if (w.roundCaught < roundGoal(w.round)) return;
    const prize = roundPrize(w.round);
    w.points += prize;
    w.round += 1;
    w.roundCaught = 0;
    w.notice = `WAVE ${w.round}  —  BONUS +${prize}`;
    w.noticeLeft = 2.2;
    signal(SIG_ROUND, { round: w.round, prize });
  }

  function collect(drop) {
    drop.alive = false;
    w.totalCaught += 1;
    if (drop.kind === DROP_STAR || drop.kind === DROP_COMET) {
      gainStreak();
      const isComet = drop.kind === DROP_COMET;
      const base = isComet ? SCORE.comet : SCORE.star;
      const pts = pointsFor(base);
      w.points += pts;
      labelAt(drop.x, drop.y, `+${pts}`, isComet ? PALETTE.gold : PALETTE.cyan);
      embersAt(drop.x, drop.y, isComet ? PALETTE.gold : PALETTE.cyan, isComet ? 18 : 10, 190);
      if (isComet) {
        w.totalComets += 1;
        signal(SIG_COMET, {});
      } else {
        signal(SIG_CATCH, { streak: w.streak });
      }
      w.roundCaught += 1;
      maybeClearRound();
    } else if (drop.kind === DROP_HEART) {
      w.hearts = Math.min(w.hearts + 1, MAX_LIVES);
      labelAt(drop.x, drop.y, '+1 LIFE', PALETTE.pink);
      embersAt(drop.x, drop.y, PALETTE.pink, 14, 160);
      signal(SIG_HEART, {});
    } else if (drop.kind === DROP_SHIELD) {
      w.vessel.guard = true;
      labelAt(drop.x, drop.y, 'SHIELD UP', PALETTE.mint);
      embersAt(drop.x, drop.y, PALETTE.mint, 14, 160);
      signal(SIG_SHIELD, {});
    }
  }

  function endRun() {
    w.finished = true;
    w.isRecord = w.points > w.record;
    if (w.isRecord) w.record = w.points;
    w.phase = 'over';
    // Clear floating labels so the game-over panel reads clean.
    w.labels = [];
    w.embers = [];
    signal(SIG_OVER, { points: w.points, isRecord: w.isRecord });
  }

  function hurt(drop) {
    drop.alive = false;
    w.jolt = 14;
    w.glare = 0.35;
    embersAt(drop.x, drop.y, PALETTE.danger, 26, 320);
    if (w.vessel.guard) {
      w.vessel.guard = false;
      w.vessel.grace = 1.2;
      labelAt(w.vessel.x + SHIP.width / 2, SHIP.y - 20, 'SHIELD SAVED YOU', PALETTE.mint);
      signal(SIG_HIT, { guarded: true });
      return;
    }
    w.hearts -= 1;
    w.streak = 0;
    w.feverLeft = 0;
    w.vessel.grace = SHIP.hurtGrace;
    labelAt(w.vessel.x + SHIP.width / 2, SHIP.y - 20, 'HIT!', PALETTE.danger);
    signal(SIG_HIT, { guarded: false, hearts: w.hearts });
    if (w.hearts <= 0) endRun();
  }

  function tickDrops(dt) {
    const box = vesselBox();
    const dashing = w.vessel.dashLeft > 0;
    for (const drop of w.drops) {
      if (!drop.alive) continue;
      drop.y += drop.vy * dt;
      drop.x += Math.sin(w.clock * 1.7 + drop.phase) * drop.drift * dt;
      drop.angle += drop.spin * dt;
      if (drop.y > FIELD.height + 40) {
        drop.alive = false;
        if (drop.kind === DROP_STAR || drop.kind === DROP_COMET) {
          w.totalMissed += 1;
          w.streak = 0;
        }
        continue;
      }
      const cx = Math.max(box.x, Math.min(drop.x, box.x + box.w));
      const cy = Math.max(box.y, Math.min(drop.y, box.y + box.h));
      const dx = drop.x - cx;
      const dy = drop.y - cy;
      const dist2 = dx * dx + dy * dy;
      const hitR = drop.radius + 6;
      if (dist2 >= hitR * hitR) {
        // Graze: a mine that brushes the hull — inside a tight band just
        // outside a collision — pays for the nerve. The band is narrow on
        // purpose: only a genuine brush counts, not a fly-by.
        const grazeR = drop.radius + 18;
        if (drop.kind === DROP_MINE && !drop.grazed && w.vessel.grace <= 0
          && drop.y > SHIP.y - 30 && drop.y < SHIP.y + SHIP.height + 30
          && dist2 < grazeR * grazeR) {
          drop.grazed = true;
          w.totalGrazes += 1;
          const pts = SCORE.graze;
          w.points += pts;
          labelAt(drop.x, drop.y - 24, `CLOSE! +${pts}`, PALETTE.gold);
          signal(SIG_GRAZE, {});
        }
        continue;
      }
      if (drop.kind === DROP_MINE) {
        if (dashing) {
          drop.alive = false;
          w.totalSmashed += 1;
          const pts = SCORE.smash * Math.max(1, w.streak);
          w.points += pts;
          labelAt(drop.x, drop.y, `RISK +${pts}`, PALETTE.gold);
          embersAt(drop.x, drop.y, PALETTE.gold, 20, 300);
          signal(SIG_SMASH, { points: pts });
        } else if (w.vessel.grace <= 0) {
          hurt(drop);
        }
      } else {
        collect(drop);
      }
    }
    w.drops = w.drops.filter((drop) => drop.alive);
  }

  function tickFx(dt) {
    for (const p of w.embers) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    w.embers = w.embers.filter((p) => p.life > 0);
    for (const p of w.labels) {
      p.y -= 46 * dt;
      p.life -= dt * 0.9;
    }
    w.labels = w.labels.filter((p) => p.life > 0);
  }

  function steerVessel(dt, steer, targetX) {
    const v = w.vessel;
    const cap = v.dashLeft > 0 ? SHIP.dashSpeed : SHIP.topSpeed;
    if (targetX !== null && steer === 0) {
      // Pointer steering: chase the pointer with the same speed cap.
      const goal = targetX - SHIP.width / 2;
      const diff = goal - v.x;
      const want = Math.max(-cap, Math.min(cap, diff * 9));
      v.vx += (want - v.vx) * Math.min(1, dt * 14);
    } else {
      v.vx += steer * SHIP.thrust * dt;
      v.vx *= Math.max(0, 1 - SHIP.friction * dt);
      v.vx = Math.max(-cap, Math.min(cap, v.vx));
    }
    v.x += v.vx * dt;
    v.x = Math.max(8, Math.min(FIELD.width - SHIP.width - 8, v.x));
    if (v.x === 8 || v.x === FIELD.width - SHIP.width - 8) v.vx = 0;
    v.lean = Math.max(-0.24, Math.min(0.24, v.vx * 0.0004));
    if (v.dashLeft > 0) {
      v.dashLeft -= dt;
      v.ghosts.push({ x: v.x, life: 0.25 });
    }
    for (const ghost of v.ghosts) ghost.life -= dt;
    v.ghosts = v.ghosts.filter((ghost) => ghost.life > 0);
    if (v.dashReadyIn > 0) v.dashReadyIn -= dt;
    if (v.grace > 0) v.grace -= dt;
  }

  function resetRun(record) {
    w.record = record;
    w.points = 0;
    w.streak = 0;
    w.peakStreak = 0;
    w.feverLeft = 0;
    w.hearts = START_LIVES;
    w.round = 1;
    w.roundCaught = 0;
    w.totalCaught = 0;
    w.totalMissed = 0;
    w.totalComets = 0;
    w.totalGrazes = 0;
    w.totalDashes = 0;
    w.totalSmashed = 0;
    w.clock = 0;
    w.nextDrop = 0.5;
    w.stormLeft = 0;
    w.notice = 'CATCH THE STARS — DODGE THE MINES';
    w.noticeLeft = 2;
    w.jolt = 0;
    w.glare = 0;
    w.finished = false;
    w.isRecord = false;
    w.drops = [];
    w.embers = [];
    w.labels = [];
    w.vessel.x = FIELD.width / 2 - SHIP.width / 2;
    w.vessel.vx = 0;
    w.vessel.dashLeft = 0;
    w.vessel.dashReadyIn = 0;
    w.vessel.grace = 0;
    w.vessel.guard = false;
    w.vessel.ghosts = [];
    w.phase = 'play';
  }

  return {
    state: w,
    start(record) {
      resetRun(record);
    },
    dash() {
      const v = w.vessel;
      if (w.phase !== 'play' || v.dashReadyIn > 0) return false;
      v.dashLeft = SHIP.dashLength;
      v.dashReadyIn = SHIP.dashWait;
      v.grace = Math.max(v.grace, SHIP.dashGrace);
      w.totalDashes += 1;
      return true;
    },
    update(dt, steer, targetX) {
      w.clock += dt;
      w.signals = [];
      for (const star of w.backdrop) {
        star.phase += dt * 2;
        star.y += star.fall * dt;
        if (star.y > FIELD.height) {
          star.y = 0;
          star.x = w.rng.span(0, FIELD.width);
        }
      }
      if (w.noticeLeft > 0) w.noticeLeft -= dt;
      if (w.feverLeft > 0) w.feverLeft -= dt;
      if (w.jolt > 0) w.jolt = Math.max(0, w.jolt - dt * 30);
      if (w.glare > 0) w.glare = Math.max(0, w.glare - dt * 1.4);
      if (w.phase !== 'play') {
        tickFx(dt);
        return w.signals;
      }
      steerVessel(dt, steer, targetX);
      tickSpawning(dt);
      tickDrops(dt);
      tickFx(dt);
      return w.signals;
    },
    // Ambient drift for the title screen: shards fall, nothing can hurt you.
    driftTitle(dt) {
      w.clock += dt;
      w.signals = [];
      if (w.nextDrop > 0) {
        w.nextDrop -= dt;
      } else {
        w.nextDrop = 0.5;
        spawnDrop(w.rng.float() < 0.8 ? DROP_STAR : DROP_COMET);
      }
      for (const drop of w.drops) {
        drop.y += drop.vy * 0.55 * dt;
        drop.angle += drop.spin * dt;
        if (drop.y > FIELD.height + 40) drop.alive = false;
      }
      w.drops = w.drops.filter((drop) => drop.alive);
      tickFx(dt);
      return w.signals;
    },
  };
}

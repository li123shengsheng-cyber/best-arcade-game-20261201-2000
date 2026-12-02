// Screenshot scenes for ?shot=title|play|action|over (with &seed=N).
// Each scene plays the real rules forward from a fresh game for a fixed
// number of steps, steered by a simple autopilot, so every frame is what
// a short game really looks like — and the same seed always gives the same
// frame. Once staged it paints twice and sets window.__shotReady, which
// the screenshot run waits for.
import { FIELD, SHIP, STEP } from './tuning.js';
import { DROP_MINE } from './engine.js';

const SAMPLE = 1 / 30;

/** How soon steering in `dir` runs the sloop into a mine, if ever. */
function mineInPath(game, dir, horizon) {
  const w = game.state;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(
      FIELD.width - SHIP.width - 8,
      Math.max(8, w.vessel.x + dir * SHIP.topSpeed * t),
    );
    for (const drop of w.drops) {
      if (!drop.alive || drop.kind !== DROP_MINE) continue;
      const y = drop.y + drop.vy * t;
      const nearY = y + 20 > SHIP.y && y - 20 < SHIP.y + SHIP.height;
      const nearX = drop.x + 20 > x - 6 && drop.x - 20 < x + SHIP.width + 6;
      if (nearY && nearX) return t;
    }
  }
  return Infinity;
}

/**
 * Chase the lowest catchable drop whose lane looks safe; if no lane is
 * safe, take the direction hit last. A short horizon plays recklessly
 * (the game-over scene); a long one plays well.
 */
function autopilot(game, horizon) {
  const w = game.state;
  let target = null;
  for (const drop of w.drops) {
    if (!drop.alive || drop.kind === DROP_MINE) continue;
    if (target === null || drop.y > target.y) target = drop;
  }
  const centre = w.vessel.x + SHIP.width / 2;
  const wanted = target === null
    ? 0
    : target.x > centre + 10 ? 1 : target.x < centre - 10 ? -1 : 0;
  let choice = wanted;
  let safest = mineInPath(game, wanted, horizon);
  for (const dir of [0, -1, 1]) {
    if (safest === Infinity) break;
    const t = mineInPath(game, dir, horizon);
    if (t > safest) {
      safest = t;
      choice = dir;
    }
  }
  return choice;
}

function runSteps(game, seconds, horizon) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (game.state.finished) break;
    game.update(STEP, autopilot(game, horizon), null);
  }
}

/** Fill the sky with a dense storm: real mines and stars at staggered heights. */
function fillStorm(game, mines, stars) {
  const w = game.state;
  const rng = w.rng;
  const mineSpeed = 122 + w.round * 6;
  const starSpeed = 155 + w.round * 14;
  for (let i = 0; i < mines; i += 1) {
    w.drops.push({
      kind: DROP_MINE,
      x: rng.span(40, FIELD.width - 40),
      y: rng.span(120, 520),
      vy: mineSpeed,
      phase: rng.span(0, Math.PI * 2),
      drift: rng.span(-52, 52),
      radius: 20,
      spin: rng.span(-2.4, 2.4),
      angle: rng.span(0, Math.PI * 2),
      grazed: false,
      alive: true,
    });
  }
  for (let i = 0; i < stars; i += 1) {
    w.drops.push({
      kind: 'star',
      x: rng.span(40, FIELD.width - 40),
      y: rng.span(120, 480),
      vy: starSpeed,
      phase: rng.span(0, Math.PI * 2),
      drift: 0,
      radius: 13,
      spin: rng.span(-2.4, 2.4),
      angle: rng.span(0, Math.PI * 2),
      grazed: false,
      alive: true,
    });
  }
}

/**
 * Top the sky up to a readable density for the gameplay shot: the play
 * scene ends wherever 24 seconds of real play lands, which can be a thin
 * moment, so real stars, a comet and a mine are added at staggered
 * heights when the sky is sparse. They are live game items, not props.
 */
function topUpSky(game) {
  const w = game.state;
  const rng = w.rng;
  const alive = w.drops.filter((drop) => drop.alive).length;
  const want = Math.max(0, 9 - alive);
  for (let i = 0; i < want; i += 1) {
    const kind = i === 0 ? DROP_MINE : i === 1 ? 'comet' : 'star';
    const vy = kind === DROP_MINE
      ? 122 + w.round * 6
      : kind === 'comet' ? 340 : 155 + w.round * 14;
    w.drops.push({
      kind,
      x: rng.span(60, FIELD.width - 60),
      y: rng.span(130, 480),
      vy,
      phase: rng.span(0, Math.PI * 2),
      drift: kind === DROP_MINE ? rng.span(-52, 52) : 0,
      radius: kind === DROP_MINE ? 20 : kind === 'comet' ? 15 : 13,
      spin: rng.span(-2.4, 2.4),
      angle: rng.span(0, Math.PI * 2),
      grazed: false,
      alive: true,
    });
  }
}

export function stageScene(shot, game, painter) {
  const w = game.state;
  if (shot === 'title') {
    w.phase = 'title';
    for (let i = 0; i < Math.round(4 / STEP); i += 1) game.driftTitle(STEP);
  } else if (shot === 'play') {
    game.start(w.record);
    runSteps(game, 24, 0.8);
    topUpSky(game);
  } else if (shot === 'action') {
    game.start(w.record);
    // Play well for a while, then dive into a storm mid-dash.
    runSteps(game, 52, 0.8);
    w.round = 4;
    fillStorm(game, 12, 10);
    game.dash();
    runSteps(game, 0.5, 0.8);
    w.notice = 'METEOR STORM!';
    w.noticeLeft = 1.8;
  } else if (shot === 'over') {
    game.start(w.record);
    // Reckless pilot, fast sky: the run ends in a real game over.
    for (let i = 0; i < Math.round(600 / STEP); i += 1) {
      if (game.state.finished) break;
      game.update(STEP, autopilot(game, 0.22), null);
    }
    if (!game.state.finished) {
      // A stubborn seed that survived: let mines through until it ends.
      w.vessel.grace = 0;
      w.hearts = 1;
      for (let i = 0; i < Math.round(120 / STEP) && !game.state.finished; i += 1) {
        game.update(STEP, 0, null);
      }
    }
  } else {
    return false;
  }
  painter.paint(w);
  painter.paint(w);
  window.__shotReady = true;
  return true;
}

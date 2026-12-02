// LUMENFALL boot: the one loop. Input is read every frame, the game
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the painter draws what is there. Four screens: title, play,
// paused, game over.
//
// ?seed=N fixes the falling pattern. ?shot=title|play|action|over (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { SAVE_KEY, STEP } from './tuning.js';
import { seededRandom } from './rng.js';
import {
  SIG_CATCH, SIG_COMET, SIG_FEVER, SIG_GRAZE, SIG_HEART, SIG_HIT,
  SIG_OVER, SIG_ROUND, SIG_SHIELD, SIG_SMASH, makeGame,
} from './engine.js';
import { ACT_AGAIN, ACT_BEGIN, ACT_DASH, ACT_PAUSE, ACT_SOUND, makeControls } from './controls.js';
import { makeAudio } from './sfx.js';
import { makePainter } from './paint.js';
import { stageScene } from './scenes.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = makeGame(seededRandom(seed));
const painter = makePainter(canvas);
const controls = makeControls(canvas);
const audio = makeAudio();
const w = game.state;

function readRecord() {
  try {
    return Number.parseInt(window.localStorage.getItem(SAVE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveRecord(value) {
  try {
    window.localStorage.setItem(SAVE_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit.
  }
}

w.record = readRecord();

function announce() {
  const lines = {
    title: 'LUMENFALL title screen. Press Enter to play.',
    play: `Score ${w.points}, ${w.hearts} lives, wave ${w.round}, combo times ${w.streak}.`,
    paused: 'Paused.',
    over: `Game over. Final score ${w.points}. Press R to play again.`,
  };
  status.textContent = lines[w.phase] || '';
}

function routeSignals(signals) {
  for (const sig of signals) {
    if (sig.type === SIG_CATCH) audio.star(sig.streak);
    else if (sig.type === SIG_COMET) audio.comet();
    else if (sig.type === SIG_GRAZE) audio.graze();
    else if (sig.type === SIG_SMASH) audio.smash();
    else if (sig.type === SIG_HEART) audio.life();
    else if (sig.type === SIG_SHIELD) audio.guard();
    else if (sig.type === SIG_FEVER) audio.fever();
    else if (sig.type === SIG_ROUND) audio.clear();
    else if (sig.type === SIG_HIT) audio.crash();
    else if (sig.type === SIG_OVER) {
      audio.over();
      saveRecord(w.record);
    }
  }
  if (signals.length > 0) announce();
}

function beginRun() {
  audio.unlock();
  audio.tap();
  game.start(w.record);
  announce();
}

function tick(dt) {
  if (controls.pressed(ACT_SOUND)) audio.toggleMute();
  if (w.phase === 'title') {
    game.driftTitle(dt);
    if (controls.pressed(ACT_BEGIN) || controls.pressed(ACT_DASH)) beginRun();
    return;
  }
  if (w.phase === 'over') {
    game.update(dt, 0, null);
    if (controls.pressed(ACT_AGAIN) || controls.pressed(ACT_BEGIN) || controls.pressed(ACT_DASH)) {
      beginRun();
    }
    return;
  }
  if (controls.pressed(ACT_PAUSE)) {
    w.phase = w.phase === 'paused' ? 'play' : 'paused';
    announce();
    return;
  }
  if (w.phase === 'paused') return;
  if (controls.pressed(ACT_DASH) && game.dash()) {
    audio.unlock();
    audio.dash();
  }
  const signals = game.update(dt, controls.steer(), controls.targetX());
  audio.setFever(w.feverLeft > 0);
  audio.music(dt, true);
  routeSignals(signals);
}

let last = performance.now();
function frame(now) {
  const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  let left = elapsed;
  while (left > 0) {
    const dt = Math.min(left, STEP);
    tick(dt);
    left -= dt;
  }
  painter.paint(w);
  controls.endFrame();
  requestAnimationFrame(frame);
}

if (shot) {
  const staged = stageScene(shot, game, painter);
  if (staged) announce();
} else {
  announce();
  requestAnimationFrame(frame);
}

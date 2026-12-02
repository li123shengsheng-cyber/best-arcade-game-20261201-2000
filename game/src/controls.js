// Keyboard + mouse + touch controls for LUMENFALL.
// Arrows / A D steer, Space or click dashes, P pauses, R restarts,
// M mutes, Enter confirms. The mouse steers the ship toward the pointer;
// touch drags it. State is read fresh every frame, so controls answer
// in the same frame the player presses them.
export const ACT_BEGIN = 'begin';
export const ACT_PAUSE = 'pause';
export const ACT_AGAIN = 'again';
export const ACT_SOUND = 'sound';
export const ACT_DASH = 'dash';

const KEY_ACTIONS = {
  Enter: ACT_BEGIN,
  ' ': ACT_DASH,
  Spacebar: ACT_DASH,
  p: ACT_PAUSE,
  P: ACT_PAUSE,
  Escape: ACT_PAUSE,
  r: ACT_AGAIN,
  R: ACT_AGAIN,
  m: ACT_SOUND,
  M: ACT_SOUND,
};

const SCROLL_KEYS = ['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp', 'ArrowDown'];

export function makeControls(canvas) {
  const down = new Set();
  const queued = new Set();
  let pointerX = null;
  let pointerLive = false;
  let fingerX = null;

  function keyDown(event) {
    if (SCROLL_KEYS.includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    down.add(event.key);
    queued.add(event.key);
    const action = KEY_ACTIONS[event.key] ?? KEY_ACTIONS[event.code];
    if (action) queued.add(`act:${action}`);
  }

  function keyUp(event) {
    down.delete(event.key);
  }

  function canvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * canvas.width;
  }

  function mouseMove(event) {
    pointerX = canvasX(event.clientX);
    pointerLive = true;
  }

  function mouseDown(event) {
    pointerX = canvasX(event.clientX);
    pointerLive = true;
    queued.add(`act:${ACT_DASH}`);
  }

  function touch(event) {
    event.preventDefault();
    fingerX = canvasX(event.touches[0].clientX);
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('mousemove', mouseMove);
  canvas.addEventListener('mousedown', mouseDown);
  canvas.addEventListener('touchmove', touch, { passive: false });
  canvas.addEventListener('touchstart', touch, { passive: false });

  return {
    // -1 left, 0 still, +1 right, from the keys; mouse/touch steer by target.
    steer() {
      const left = down.has('ArrowLeft') || down.has('a') || down.has('A');
      const right = down.has('ArrowRight') || down.has('d') || down.has('D');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    targetX() {
      if (fingerX !== null) return fingerX;
      return pointerLive ? pointerX : null;
    },
    clearPointer() {
      fingerX = null;
      pointerLive = false;
    },
    // True once, for the frame the action key went down; spent by endFrame().
    pressed(action) {
      return queued.has(`act:${action}`);
    },
    endFrame() {
      queued.clear();
    },
  };
}

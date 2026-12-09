// input.js — keyboard, mouse and touch, reduced to one plain state object.
// The game reads this each frame; it never touches DOM events itself.
//
// Keys: Z / Left Shift = left flipper, Slash / Right Shift = right flipper,
// Space / Arrow Down = charge the plunger (release to launch),
// Enter = start / restart, M = mute.
// Mouse / touch: press the left half for the left flipper, the right half for
// the right flipper; press and hold inside the plunger lane to charge it.

export function createInput(canvas, callbacks) {
  const state = {
    leftFlipper: false,
    rightFlipper: false,
    plungerHeld: false,
  };

  const onKey = (down) => (event) => {
    const code = event.code;
    if (code === 'KeyZ' || code === 'ShiftLeft') {
      state.leftFlipper = down;
      event.preventDefault();
    } else if (code === 'Slash' || code === 'ShiftRight') {
      state.rightFlipper = down;
      event.preventDefault();
    } else if (code === 'Space' || code === 'ArrowDown') {
      state.plungerHeld = down;
      if (down) callbacks.onAction();
      event.preventDefault();
    } else if (code === 'Enter' && down) {
      callbacks.onAction();
    } else if (code === 'KeyM' && down) {
      callbacks.onMute();
    }
  };

  const pointer = (down) => (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 480;
    const inLane = x > 400;
    if (down) {
      if (inLane && callbacks.inPlungerLane()) {
        state.plungerHeld = true;
      } else if (x < 240) {
        state.leftFlipper = true;
      } else {
        state.rightFlipper = true;
      }
      callbacks.onAction();
    } else {
      state.leftFlipper = false;
      state.rightFlipper = false;
      state.plungerHeld = false;
    }
    event.preventDefault();
  };

  const keyDown = onKey(true);
  const keyUp = onKey(false);
  const pointerDown = pointer(true);
  const pointerUp = pointer(false);

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return state;
}

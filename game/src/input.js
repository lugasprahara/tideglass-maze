// input.js — keyboard and mouse, translated into plain intentions.
// Held keys are exposed as a set the main loop polls each frame; one-shot
// actions (pause, restart, confirm, mute) go through callbacks.

const SAIL_KEYS = new Set([
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
  'w', 'a', 's', 'd', 'shift',
]);

export function attachInput(canvas, handlers) {
  const held = new Set();

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (SAIL_KEYS.has(key)) {
      held.add(key);
      event.preventDefault();
      handlers.onAnyKey?.();
      return;
    }
    if (event.repeat) return;
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      handlers.onConfirm?.();
    } else if (key === 'p' || key === 'escape') {
      handlers.onPause?.();
    } else if (key === 'r') {
      handlers.onRestart?.();
    } else if (key === 'm') {
      handlers.onMute?.();
    } else if (key === 'e') {
      handlers.onLever?.();
    }
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
  });

  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onPointer?.(x, y);
  });

  return {
    /** Current sailing direction from held keys, normalised, plus brisk flag. */
    sailVector() {
      let dx = 0;
      let dy = 0;
      if (held.has('arrowleft') || held.has('a')) dx -= 1;
      if (held.has('arrowright') || held.has('d')) dx += 1;
      if (held.has('arrowup') || held.has('w')) dy -= 1;
      if (held.has('arrowdown') || held.has('s')) dy += 1;
      const length = Math.hypot(dx, dy);
      if (length > 0) {
        dx /= length;
        dy /= length;
      }
      return { dx, dy, brisk: held.has('shift'), active: length > 0 };
    },
  };
}

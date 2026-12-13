// input.js — keyboard and mouse, translated into game intents.
// Held keys are polled each frame; presses and clicks are queued as
// one-shot actions the main loop drains.

export function createInput(canvas, view) {
  const held = new Set();
  const actions = [];
  const mouse = { x: view.width / 2, y: 128, down: false, inside: false };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * view.width,
      y: ((event.clientY - rect.top) / rect.height) * view.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) actions.push({ type: 'key', key });
    held.add(key);
  });
  window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    mouse.x = p.x; mouse.y = p.y; mouse.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(event);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true;
    actions.push({ type: 'click', x: p.x, y: p.y });
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('pointerleave', () => { mouse.inside = false; });

  return {
    mouse,
    held: (key) => held.has(key),
    steer() {
      let s = 0;
      if (held.has('a') || held.has('arrowleft')) s -= 1;
      if (held.has('d') || held.has('arrowright')) s += 1;
      return s;
    },
    pace() {
      if (held.has('s') || held.has('arrowdown')) return 1;
      if (held.has('w') || held.has('arrowup')) return -1;
      return 0;
    },
    reeling() {
      return held.has(' ') || mouse.down;
    },
    drainActions() {
      return actions.splice(0, actions.length);
    },
  };
}

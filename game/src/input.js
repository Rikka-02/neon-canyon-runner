// input.js — keyboard and mouse, translated into pilot intent.
// One job: turn raw events into steer / climb / throttle / boost values
// the flight model can read without knowing where they came from.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    steer: 0,        // -1 left .. 1 right
    climb: 0,        // -1 descend .. 1 climb
    throttleDelta: 0,
    boost: false,
    mouseActive: false,
    mouseX: 0,       // -1 .. 1 across the canvas
    mouseY: 0,       // -1 top .. 1 bottom
    pressed: new Set(), // one-shot keys, cleared each frame by main
  };

  const tracked = [
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ShiftLeft', 'ShiftRight',
  ];

  window.addEventListener('keydown', (event) => {
    if (tracked.includes(event.code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', () => {
    input.mouseActive = true;
    input.pressed.add('Pointer');
    keys.add('PointerBoost');
  });
  window.addEventListener('pointerup', () => keys.delete('PointerBoost'));

  input.poll = () => {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp');
    const down = keys.has('ArrowDown');
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    input.climb = (up ? 1 : 0) - (down ? 1 : 0);
    input.throttleDelta =
      (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    input.boost =
      keys.has('Space') || keys.has('ShiftLeft') ||
      keys.has('ShiftRight') || keys.has('PointerBoost');
    return input;
  };

  input.consumePressed = () => {
    const pressed = new Set(input.pressed);
    input.pressed.clear();
    return pressed;
  };

  return input;
}

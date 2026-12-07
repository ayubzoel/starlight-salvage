// Starlight Salvage — input: keyboard and mouse, desktop only.
// Keys are read as a live state object; edges (pressed this frame) are
// consumed by the game loop so one keypress means one action.

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    scan: false, jump: false,
    pressed: new Set(), // edge-triggered keys, cleared each frame
    click: null, // {x, y} in canvas coordinates, consumed by the game loop
    anyKey: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyQ: 'scan',
    Space: 'jump',
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    const mapped = KEYMAP[e.code];
    if (mapped) {
      input[mapped] = true;
      e.preventDefault();
    }
    if (['KeyE', 'KeyR', 'KeyM', 'KeyP', 'Enter'].includes(e.code)) {
      input.pressed.add(e.code);
    }
    input.anyKey = true;
  }

  function onKeyUp(e) {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
    input.anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  input.endFrame = () => {
    input.pressed.clear();
    input.click = null;
  };

  input.wasPressed = (code) => input.pressed.has(code);

  return input;
}

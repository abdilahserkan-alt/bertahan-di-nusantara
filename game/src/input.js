// Bertahan di Nusantara — keyboard + mouse.
// WASD/panah bergerak, E kumpul, F makan, 1–5 bangun, Spasi serang,
// C kartu pilihan, M peta, P jeda, R ulang. Klik juga berfungsi.
export function createInput(canvas) {
  const keys = {};
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseClicked = false;

  function key(e) { return e.code; }

  window.addEventListener('keydown', (event) => {
    if (!event.repeat) pressed.add(key(event));
    keys[key(event)] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key(event))) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys[key(event)] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    mouseClicked = true;
    const rect = canvas.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    isDown(code) { return !!keys[code]; },
    // Tombol yang ditekan sekali sejak frame lalu (tidak berulang).
    wasPressed(code) { return pressed.has(code); },
    endFrame() { pressed.clear(); mouseClicked = false; },
    moveX() {
      return ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
    },
    moveY() {
      return ((keys.ArrowDown || keys.KeyS) ? 1 : 0) - ((keys.ArrowUp || keys.KeyW) ? 1 : 0);
    },
    get mouseX() { return mouseX; },
    get mouseY() { return mouseY; },
    get mouseDown() { return mouseDown; },
    get mouseClicked() { return mouseClicked; },
  };
}

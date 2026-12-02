// Input: keyboard + mouse state, read once per frame by the game loop.
// Arrow keys / WASD thrust the skiff, mouse aims, Space or click fires,
// Shift or right-click dashes, P pauses, M mutes, Enter / R starts and restarts.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = canvas.width / 2;
    this.mouseY = canvas.height / 2 - 120;
    this.mouseDown = false;
    this.mousePressed = false;
    this.rightPressed = false;
    this.mouseInside = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouseInside = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouseDown = true;
        this.mousePressed = true;
      } else if (e.button === 2) {
        this.rightPressed = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** True while a key is held down. */
  down(code) {
    return this.keys.has(code);
  }

  /** True only on the frame the key went down; consumed at end of frame. */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Thrust vector from WASD / arrows, normalized. */
  thrustVector() {
    let x = 0;
    let y = 0;
    if (this.down('KeyA') || this.down('ArrowLeft')) x -= 1;
    if (this.down('KeyD') || this.down('ArrowRight')) x += 1;
    if (this.down('KeyW') || this.down('ArrowUp')) y -= 1;
    if (this.down('KeyS') || this.down('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  firing() {
    return this.down('Space') || this.mouseDown;
  }

  firePressed() {
    return this.wasPressed('Space') || this.mousePressed;
  }

  dashPressed() {
    return this.wasPressed('ShiftLeft') || this.wasPressed('ShiftRight') || this.rightPressed;
  }

  /** Clear the one-frame edge triggers; called once per frame by the loop. */
  endFrame() {
    this.pressed.clear();
    this.mousePressed = false;
    this.rightPressed = false;
  }
}

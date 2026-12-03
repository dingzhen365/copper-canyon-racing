export class Input {
  constructor(canvas, action) {
    this.keys = new Set();
    this.canvas = canvas;
    this.action = action;
    window.addEventListener('keydown', event => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      this.keys.add(event.code);
      if (!event.repeat && ['Enter', 'KeyR', 'KeyP', 'Escape', 'KeyM'].includes(event.code)) action(event.code);
    });
    window.addEventListener('keyup', event => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointerdown', event => {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(rect.width / 1280, rect.height / 720);
      const x = (event.clientX - rect.left - (rect.width - 1280 * scale) / 2) / scale;
      const y = (event.clientY - rect.top - (rect.height - 720 * scale) / 2) / scale;
      action('Pointer', { x, y });
    });
  }
  read() {
    const k = this.keys;
    return {
      throttle: k.has('ArrowUp') || k.has('KeyW') ? 1 : 0,
      brake: k.has('ArrowDown') || k.has('KeyS') ? 1 : 0,
      steer: (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0),
      handbrake: k.has('Space')
    };
  }
}

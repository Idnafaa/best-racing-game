// Keyboard input: arrows or WASD to drive, Space as handbrake, R to restart,
// Enter to start. Also exposes a one-shot "pressed" edge for menus.

export class Input {
  constructor() {
    this.keys = new Set();
    this.edges = new Set();
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.edges.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  get up() { return this.keys.has('ArrowUp') || this.keys.has('KeyW'); }
  get down() { return this.keys.has('ArrowDown') || this.keys.has('KeyS'); }
  get left() { return this.keys.has('ArrowLeft') || this.keys.has('KeyA'); }
  get right() { return this.keys.has('ArrowRight') || this.keys.has('KeyD'); }
  get handbrake() { return this.keys.has('Space'); }

  /** The player's control frame for the physics step. */
  controls() {
    return {
      throttle: this.up ? 1 : 0,
      brake: this.down ? 1 : 0,
      steer: (this.left ? -1 : 0) + (this.right ? 1 : 0),
      handbrake: this.handbrake,
    };
  }

  pressed(code) {
    const hit = this.edges.has(code);
    this.edges.delete(code);
    return hit;
  }

  endFrame() { this.edges.clear(); }
}

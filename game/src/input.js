// input.js -- keyboard AND mouse, both working. Z / Left-arrow = left flipper,
// slash / Right-arrow = right flipper, Space = plunger hold-and-release,
// N = nudge. Mouse: click the left/right half of the table to flip, drag the
// plunger down and release to launch. Controls are printed on the frame.
export class Input {
  constructor(game, canvas, audio) {
    this.game = game;
    this.canvas = canvas;
    this.audio = audio;
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousedown', this.onMouseDown);
    canvas.addEventListener('mouseup', this.onMouseUp);
  }

  flipperFor(x) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = (x - rect.left) * (this.canvas.width / rect.width);
    return cx < 640 ? 'left' : 'right';
  }

  pressFlipper(side) {
    const f = this.game.flippers[side];
    if (f.snap()) this.audio.flipper();
  }

  onKeyDown(e) {
    if (e.repeat) return;
    const g = this.game;
    if (g.state === 'attract' && (e.key === ' ' || e.key === 'Enter')) {
      g.newGame();
      return;
    }
    switch (e.key) {
      case 'z': case 'Z': case 'ArrowLeft':
        this.pressFlipper('left');
        break;
      case '/': case 'ArrowRight':
        this.pressFlipper('right');
        break;
      case ' ':
        if (g.state === 'serve') g.plunger.startCharge();
        e.preventDefault();
        break;
      case 'n': case 'N':
        g.nudge(e.key === 'n' ? -1 : 1, 0);
        break;
      default:
        break;
    }
  }

  onKeyUp(e) {
    const g = this.game;
    switch (e.key) {
      case 'z': case 'Z': case 'ArrowLeft':
        g.flippers.left.release();
        break;
      case '/': case 'ArrowRight':
        g.flippers.right.release();
        break;
      case ' ':
        if (g.state === 'serve') g.launch();
        break;
      default:
        break;
    }
  }

  onMouseDown(e) {
    const g = this.game;
    if (g.state === 'attract') { g.newGame(); return; }
    const rect = this.canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
    const cy = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    // Dragging the plunger lane charges the plunger.
    if (cx > 620 && cx < 700 && cy > 700) {
      if (g.state === 'serve') g.plunger.startCharge();
      return;
    }
    this.pressFlipper(this.flipperFor(e.clientX));
  }

  onMouseUp(e) {
    const g = this.game;
    if (g.plunger.charging) { g.launch(); return; }
    const side = this.flipperFor(e.clientX);
    g.flippers[side].release();
  }
}

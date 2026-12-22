export const GAME_STATES = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  WIN: "WIN",
  LOSE: "LOSE",
};

export class Game {
  constructor(canvas, ui = {}) {
    this.canvas = canvas;
    this.ui = ui;

    this.width = canvas.clientWidth || 800;
    this.height = canvas.clientHeight || 500;

    this.state = GAME_STATES.MENU;
    this.level = 1;
    this.score = 0;
    this.timer = 60.0;

    // Placeholder bolometer rig state
    this.rig = {
      x: this.width * 0.5,
      y: this.height * 0.5,
      radius: 18,
      angle: -Math.PI / 4,
    };

    this._bindEvents();
    this._syncUI();
  }

  _bindEvents() {
    if (this.ui.startBtn) {
      this.ui.startBtn.addEventListener("click", () => this.startGame());
    }
  }

  startGame() {
    this.level = 1;
    this.score = 0;
    this.timer = 60.0;
    this.state = GAME_STATES.PLAYING;
    this.rig.x = this.width * 0.5;
    this.rig.y = this.height * 0.5;
    this._syncUI();
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.rig.x = Math.min(Math.max(this.rig.x, 40), Math.max(40, width - 40));
    this.rig.y = Math.min(Math.max(this.rig.y, 40), Math.max(40, height - 40));
  }

  update(dt) {
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }

    this.timer = Math.max(0, this.timer - dt);
    this.rig.angle += dt * 0.6;

    if (this.timer <= 0) {
      this.state = GAME_STATES.LOSE;
    }

    this._syncUI();
  }

  render(ctx) {
    this._renderWorkshopBench(ctx);
    this._renderPlaceholderRig(ctx);
  }

  _renderWorkshopBench(ctx) {
    const { width, height } = this;

    // Base wooden bench surface
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, "#3b281c");
    grad.addColorStop(0.5, "#4a3222");
    grad.addColorStop(1, "#2b1d14");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle wood grain / fret lines
    ctx.strokeStyle = "rgba(229, 154, 60, 0.08)";
    ctx.lineWidth = 1;
    const fretSpacing = 64;
    for (let x = fretSpacing; x < width; x += fretSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, height - 24);
      ctx.stroke();
    }

    // Bench border frame
    ctx.strokeStyle = "rgba(229, 154, 60, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, Math.max(0, width - 36), Math.max(0, height - 36));
  }

  _renderPlaceholderRig(ctx) {
    const { x, y, radius, angle } = this.rig;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Radiant sensor cone preview
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 90, -0.25, 0.25);
    ctx.closePath();
    ctx.fillStyle = "rgba(229, 154, 60, 0.16)";
    ctx.fill();

    // Rig chassis
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#221c18";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#e59a3c";
    ctx.stroke();

    // Aiming pointer
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(radius + 10, 0);
    ctx.strokeStyle = "#ffbe66";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();
  }

  _syncUI() {
    if (this.ui.levelEl) {
      this.ui.levelEl.textContent = String(this.level);
    }
    if (this.ui.scoreEl) {
      this.ui.scoreEl.textContent = String(this.score);
    }
    if (this.ui.timerEl) {
      this.ui.timerEl.textContent = `${this.timer.toFixed(1)}s`;
    }
    if (this.ui.menuOverlay) {
      this.ui.menuOverlay.classList.toggle("hidden", this.state !== GAME_STATES.MENU);
    }
  }
}

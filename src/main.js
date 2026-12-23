import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const game = new Game(canvas, {
  scanEl: document.getElementById("hud-scan"),
  sourcesEl: document.getElementById("hud-sources"),
  conditionEl: document.getElementById("hud-condition"),
  tempValueEl: document.getElementById("hud-temp-value"),
  tempStateEl: document.getElementById("hud-temp-state"),
  tempBarEl: document.getElementById("hud-temp-bar"),
  notificationEl: document.getElementById("hud-notification"),
  levelEl: document.getElementById("hud-level"),
  scoreEl: document.getElementById("hud-score"),
  timerEl: document.getElementById("hud-timer"),
  menuOverlay: document.getElementById("menu-overlay"),
  startBtn: document.getElementById("start-btn"),
  startLevel2Btn: document.getElementById("start-level2-btn"),
});

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(240, Math.floor(rect.height));

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  game.resize(width, height);
}

let lastTime = 0;

function gameLoop(timestamp) {
  if (!lastTime) {
    lastTime = timestamp;
  }

  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  game.update(dt);
  game.render(ctx);

  requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(gameLoop);

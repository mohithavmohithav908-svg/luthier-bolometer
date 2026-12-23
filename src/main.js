import { Game } from "./game.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const game = new Game(canvas, {
  scanEl: document.getElementById("hud-scan"),
  signalEl: document.getElementById("hud-signal"),
  energyValueEl: document.getElementById("hud-energy-value"),
  energyBarEl: document.getElementById("hud-energy-bar"),
  sourcesEl: document.getElementById("hud-sources"),
  conditionEl: document.getElementById("hud-condition"),
  tempValueEl: document.getElementById("hud-temp-value"),
  tempStateEl: document.getElementById("hud-temp-state"),
  tempBarEl: document.getElementById("hud-temp-bar"),
  effectsEl: document.getElementById("hud-effects"),
  objectivesEl: document.getElementById("hud-objectives"),
  notificationEl: document.getElementById("hud-notification"),
  levelEl: document.getElementById("hud-level"),
  difficultyEl: document.getElementById("hud-difficulty"),
  difficultyGroup: document.getElementById("difficulty-group"),
  difficultyDescEl: document.getElementById("difficulty-desc"),
  scoreEl: document.getElementById("hud-score"),
  timerEl: document.getElementById("hud-timer"),
  menuOverlay: document.getElementById("menu-overlay"),
  levelSelectList: document.getElementById("level-select-list"),
  achievementsBtn: document.getElementById("achievements-btn"),
  achievementsOverlay: document.getElementById("achievements-overlay"),
  achievementsProgressEl: document.getElementById("achievements-progress"),
  achievementsListEl: document.getElementById("achievements-list"),
  achievementsCloseBtn: document.getElementById("achievements-close-btn"),
  audioBtn: document.getElementById("audio-btn"),
  audioOverlay: document.getElementById("audio-overlay"),
  audioCloseBtn: document.getElementById("audio-close-btn"),
  audioMasterEl: document.getElementById("audio-master"),
  audioMusicEl: document.getElementById("audio-music"),
  audioSfxEl: document.getElementById("audio-sfx"),
  audioMuteEl: document.getElementById("audio-mute"),
  audioMusicOnEl: document.getElementById("audio-music-on"),
  audioSfxOnEl: document.getElementById("audio-sfx-on"),
  levelCompleteOverlay: document.getElementById("level-complete-overlay"),
  completeTitleEl: document.getElementById("complete-title"),
  completeScoreEl: document.getElementById("complete-score"),
  completeDetailsEl: document.getElementById("complete-details"),
  completeObjectivesEl: document.getElementById("complete-objectives"),
  continueBtn: document.getElementById("continue-btn"),
  backMenuBtn: document.getElementById("back-menu-btn"),
  gameOverOverlay: document.getElementById("game-over-overlay"),
  gameOverReasonEl: document.getElementById("gameover-reason"),
  gameOverScoreEl: document.getElementById("gameover-score"),
  retryBtn: document.getElementById("retry-btn"),
  gameOverMenuBtn: document.getElementById("gameover-menu-btn"),
  pauseBtn: document.getElementById("pause-btn"),
  pauseOverlay: document.getElementById("pause-overlay"),
  resumeBtn: document.getElementById("resume-btn"),
  restartBtn: document.getElementById("restart-btn"),
  pauseMenuBtn: document.getElementById("pause-menu-btn"),
  touchControlsEl: document.getElementById("touch-controls"),
  touchScanBtn: document.getElementById("touch-scan-btn"),
  settingsBtn: document.getElementById("settings-btn"),
  pauseSettingsBtn: document.getElementById("pause-settings-btn"),
  settingsOverlay: document.getElementById("settings-overlay"),
  settingsAudioBtn: document.getElementById("settings-audio-btn"),
  settingsCloseBtn: document.getElementById("settings-close-btn"),
  setGraphicsEl: document.getElementById("set-graphics"),
  setTouchEl: document.getElementById("set-touch"),
  setTextSizeEl: document.getElementById("set-text-size"),
  setParticlesEl: document.getElementById("set-particles"),
  setNotifsEl: document.getElementById("set-notifs"),
  setReducedMotionEl: document.getElementById("set-reduced-motion"),
  setHighContrastEl: document.getElementById("set-high-contrast"),
  statsBtn: document.getElementById("stats-btn"),
  statsOverlay: document.getElementById("stats-overlay"),
  statsListEl: document.getElementById("stats-list"),
  saveStatusMsgEl: document.getElementById("save-status-msg"),
  manualSaveBtn: document.getElementById("manual-save-btn"),
  manualLoadBtn: document.getElementById("manual-load-btn"),
  statsCloseBtn: document.getElementById("stats-close-btn"),
});

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(240, Math.floor(rect.height));
  const targetW = Math.floor(width * dpr);
  const targetH = Math.floor(height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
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

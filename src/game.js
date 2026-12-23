import { resolveCircleRectCollision, segmentIntersectsRect } from "./systems/collision.js";
import { ThermalCycle, TEMPERATURE_STATES } from "./systems/thermal.js";
import { ProgressionManager } from "./systems/progression.js";
import { AchievementManager, ACHIEVEMENTS } from "./systems/achievements.js";
import { AudioManager } from "./systems/audio.js";
import { SettingsManager } from "./systems/settings.js";
import { SaveManager } from "./systems/save.js";
import { getLevelConfig, DIFFICULTY_SETTINGS } from "./levels.js";

export const GAME_STATES = {
  MENU: "MENU",
  LEVEL_SELECT: "LEVEL_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  CAMPAIGN_COMPLETE: "CAMPAIGN_COMPLETE",
  WIN: "WIN",
  LOSE: "LOSE",
  GAME_OVER: "GAME_OVER",
};

export class Game {
  constructor(canvas, ui = {}) {
    this.canvas = canvas;
    this.ui = ui;

    this.width = canvas.clientWidth || 800;
    this.height = canvas.clientHeight || 500;

    this.state = GAME_STATES.MENU;
    this.progression = new ProgressionManager(2);
    this.achievements = new AchievementManager();
    this.audio = new AudioManager();
    this.settingsManager = new SettingsManager();
    this.saveManager = new SaveManager();
    this.showAchievements = false;
    this.showAudio = false;
    this.showSettings = false;
    this.showStats = false;
    this.prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    this.ambientDust = Array.from({ length: 24 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 1 + Math.random() * 1.6,
      vx: 8 + Math.random() * 12,
      vy: -4 + Math.random() * 8,
      alpha: 0.08 + Math.random() * 0.14,
    }));
    this.runStats = {
      powerUpsCollected: 0,
      tookDamage: false,
      exhaustedEnergy: false,
      elapsed: 0,
      bonusAwarded: false,
    };
    this.difficulty = "NORMAL";
    this.difficultyConfig = DIFFICULTY_SETTINGS.NORMAL;
    this.level = 1;
    this.levelConfig = getLevelConfig(1, this.width, this.height);
    this.score = 0;
    this.timer = Math.round(this.levelConfig.timer * (this.difficultyConfig.timeMultiplier ?? 1));
    this.lowConditionWarned = false;

    // Controllable bolometer rig state
    this.rig = {
      x: this.width * 0.5,
      y: this.height * 0.5,
      vx: 0,
      vy: 0,
      speed: 250,
      radius: 18,
      angle: -Math.PI / 4,
      isScanning: false,
      collisionFlash: 0,
      condition: 100,
      maxEnergy: 100,
      energy: 100,
      energyDrainRate: 22,
      energyRegenRate: 18,
      energyRegenDelay: 0.7,
      energyRegenTimer: 0,
    };

    // Thermal scanning & heat sources
    this.scanRange = 175;
    this.scanHalfAngle = 0.32;
    this.signalStrength = 0;
    this.heatSources = [];
    this.obstacles = [];
    this.dynamicObstacles = [];
    this.hazards = [];
    this.powerUps = [];
    this.activeEffects = { stabilizer: 0, booster: 0 };
    this.hazardScanMultiplier = 1.0;
    this.inSteamZone = false;
    this.hazardNotifCooldown = 0;

    // Workshop temperature & player feedback
    this.thermalCycle = new ThermalCycle({
      baseTemp: this.levelConfig.baseTemp,
      amplitude: this.levelConfig.tempAmplitude,
      cycleDuration: (Math.PI * 2) / Math.max(0.1, this.levelConfig.tempSpeed),
    });
    this.collisionDamage = 20;
    this.collisionCooldownDuration = 1.2;
    this.collisionNotifCooldown = 0;
    this.gameOverReason = "";
    this.notification = { text: "", type: "info", timer: 0 };

    // Input state
    this.input = {
      keys: new Set(),
      touchDirs: new Set(),
      touchScanning: false,
      mouse: {
        x: this.width * 0.6,
        y: this.height * 0.4,
        isDown: false,
      },
    };

    this._onKeyDown = (e) => this._handleKeyDown(e);
    this._onKeyUp = (e) => this._handleKeyUp(e);
    this._onMouseMove = (e) => this._handleMouseMove(e);
    this._onMouseDown = (e) => this._handleMouseDown(e);
    this._onMouseUp = () => this._handleMouseUp();
    this._onMouseLeave = () => this._handleMouseUp();

    this._bindEvents();
    this._syncUI();
  }

  _bindEvents() {
    if (this.ui.continueBtn) {
      this.ui.continueBtn.addEventListener("click", () => {
        const nextLevel = this.level + 1;
        if (this.progression.isUnlocked(nextLevel)) {
          this.startGame(nextLevel);
        }
      });
    }
    if (this.ui.backMenuBtn) {
      this.ui.backMenuBtn.addEventListener("click", () => {
        this.state = GAME_STATES.MENU;
        this._syncUI();
      });
    }
    if (this.ui.retryBtn) {
      this.ui.retryBtn.addEventListener("click", () => this.startGame(this.level));
    }
    if (this.ui.gameOverMenuBtn) {
      this.ui.gameOverMenuBtn.addEventListener("click", () => this._setState(GAME_STATES.MENU));
    }
    if (this.ui.pauseBtn) {
      this.ui.pauseBtn.addEventListener("click", () => this.togglePause());
    }
    if (this.ui.resumeBtn) {
      this.ui.resumeBtn.addEventListener("click", () => this.resumeGame());
    }
    if (this.ui.restartBtn) {
      this.ui.restartBtn.addEventListener("click", () => this.restartLevel());
    }
    if (this.ui.pauseMenuBtn) {
      this.ui.pauseMenuBtn.addEventListener("click", () => this._setState(GAME_STATES.MENU));
    }
    if (this.ui.achievementsBtn) {
      this.ui.achievementsBtn.addEventListener("click", () => {
        this.showAchievements = true;
        this._syncUI();
      });
    }
    if (this.ui.achievementsCloseBtn) {
      this.ui.achievementsCloseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showAchievements = false;
        this._syncUI();
      });
    }
    if (this.ui.audioBtn) {
      this.ui.audioBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showAudio = true;
        this._syncAudioUI();
        this._syncUI();
      });
    }
    if (this.ui.audioCloseBtn) {
      this.ui.audioCloseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    this.ambientDust = Array.from({ length: 24 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 1 + Math.random() * 1.6,
      vx: 8 + Math.random() * 12,
      vy: -4 + Math.random() * 8,
      alpha: 0.08 + Math.random() * 0.14,
    }));
        this._syncUI();
      });
    }
    if (this.ui.audioMasterEl) {
      this.ui.audioMasterEl.addEventListener("input", (e) => {
        this.audio.updateSettings({ masterVolume: parseFloat(e.target.value) });
      });
    }
    if (this.ui.audioMusicEl) {
      this.ui.audioMusicEl.addEventListener("input", (e) => {
        this.audio.updateSettings({ musicVolume: parseFloat(e.target.value) });
      });
    }
    if (this.ui.audioSfxEl) {
      this.ui.audioSfxEl.addEventListener("input", (e) => {
        this.audio.updateSettings({ sfxVolume: parseFloat(e.target.value) });
      });
    }
    if (this.ui.settingsBtn) {
      this.ui.settingsBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showSettings = true;
        this._syncSettingsUI();
        this._syncUI();
      });
    }
    if (this.ui.pauseSettingsBtn) {
      this.ui.pauseSettingsBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showSettings = true;
        this._syncSettingsUI();
        this._syncUI();
      });
    }
    if (this.ui.settingsAudioBtn) {
      this.ui.settingsAudioBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showSettings = false;
        this.showAudio = true;
        this._syncAudioUI();
        this._syncUI();
      });
    }
    if (this.ui.settingsCloseBtn) {
      this.ui.settingsCloseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showSettings = false;
        this._syncUI();
      });
    }
    if (this.ui.setGraphicsEl) {
      this.ui.setGraphicsEl.addEventListener("change", (e) => {
        this.settingsManager.update({ graphicsQuality: e.target.value });
      });
    }
    if (this.ui.setTouchEl) {
      this.ui.setTouchEl.addEventListener("change", (e) => {
        this.settingsManager.update({ touchVisibility: e.target.value });
        this._syncUI();
      });
    }
    if (this.ui.setTextSizeEl) {
      this.ui.setTextSizeEl.addEventListener("change", (e) => {
        this.settingsManager.update({ textSize: e.target.value });
        this._applyGlobalSettings();
      });
    }
    if (this.ui.setParticlesEl) {
      this.ui.setParticlesEl.addEventListener("change", (e) => {
        this.settingsManager.update({ particles: e.target.checked });
      });
    }
    if (this.ui.setNotifsEl) {
      this.ui.setNotifsEl.addEventListener("change", (e) => {
        this.settingsManager.update({ notifications: e.target.checked });
        this._syncUI();
      });
    }
    if (this.ui.setReducedMotionEl) {
      this.ui.setReducedMotionEl.addEventListener("change", (e) => {
        this.settingsManager.update({ reducedMotion: e.target.checked });
      });
    }
    if (this.ui.setHighContrastEl) {
      this.ui.setHighContrastEl.addEventListener("change", (e) => {
        this.settingsManager.update({ highContrast: e.target.checked });
        this._applyGlobalSettings();
      });
    }
    if (this.ui.statsBtn) {
      this.ui.statsBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showStats = true;
        if (this.ui.saveStatusMsgEl) this.ui.saveStatusMsgEl.textContent = "";
        this._renderStats();
        this._syncUI();
      });
    }
    if (this.ui.statsCloseBtn) {
      this.ui.statsCloseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.showStats = false;
        this._syncUI();
      });
    }
    if (this.ui.manualSaveBtn) {
      this.ui.manualSaveBtn.addEventListener("click", () => {
        this.audio.playClick();
        const ok = this.saveManager.save({ difficulty: this.difficulty });
        if (this.ui.saveStatusMsgEl) {
          this.ui.saveStatusMsgEl.textContent = ok
            ? "Progress saved successfully."
            : "Unable to save progress.";
        }
      });
    }
    if (this.ui.manualLoadBtn) {
      this.ui.manualLoadBtn.addEventListener("click", () => {
        this.audio.playClick();
        const data = this.saveManager.load();
        this.progression.load();
        this.achievements.load();
        this._renderStats();
        if (this.ui.saveStatusMsgEl) {
          this.ui.saveStatusMsgEl.textContent = data
            ? "Saved progress loaded."
            : "No valid save data found.";
        }
        this._syncUI();
      });
    }
    if (this.ui.audioMuteEl) {
      this.ui.audioMuteEl.addEventListener("change", (e) => {
        this.audio.updateSettings({ muted: e.target.checked });
      });
    }
    if (this.ui.audioMusicOnEl) {
      this.ui.audioMusicOnEl.addEventListener("change", (e) => {
        this.audio.updateSettings({ musicEnabled: e.target.checked });
      });
    }
    if (this.ui.audioSfxOnEl) {
      this.ui.audioSfxOnEl.addEventListener("change", (e) => {
        this.audio.updateSettings({ sfxEnabled: e.target.checked });
      });
    }
    if (this.ui.touchControlsEl) {
      for (const btn of this.ui.touchControlsEl.querySelectorAll("[data-dir]")) {
        const dir = btn.getAttribute("data-dir");
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.input.touchDirs.add(dir);
        });
        const release = () => this.input.touchDirs.delete(dir);
        btn.addEventListener("pointerup", release);
        btn.addEventListener("pointercancel", release);
        btn.addEventListener("pointerleave", release);
      }
    }
    if (this.ui.touchScanBtn) {
      this.ui.touchScanBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.input.touchScanning = true;
      });
      const releaseScan = () => {
        this.input.touchScanning = false;
      };
      this.ui.touchScanBtn.addEventListener("pointerup", releaseScan);
      this.ui.touchScanBtn.addEventListener("pointercancel", releaseScan);
      this.ui.touchScanBtn.addEventListener("pointerleave", releaseScan);
    }
    this.canvas.addEventListener(
      "touchstart",
      (e) => {
        if (this.state !== GAME_STATES.PLAYING || e.touches.length === 0) return;
        const rect = this.canvas.getBoundingClientRect();
        this.input.mouse.x = e.touches[0].clientX - rect.left;
        this.input.mouse.y = e.touches[0].clientY - rect.top;
      },
      { passive: true }
    );
    this.canvas.addEventListener(
      "touchmove",
      (e) => {
        if (this.state !== GAME_STATES.PLAYING || e.touches.length === 0) return;
        const rect = this.canvas.getBoundingClientRect();
        this.input.mouse.x = e.touches[0].clientX - rect.left;
        this.input.mouse.y = e.touches[0].clientY - rect.top;
      },
      { passive: true }
    );
    if (this.ui.difficultyGroup) {
      this.ui.difficultyGroup.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-diff]");
        if (!btn) return;
        const diffKey = btn.getAttribute("data-diff");
        if (DIFFICULTY_SETTINGS[diffKey]) {
          this.setDifficulty(diffKey);
        }
      });
    }

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    this.canvas.addEventListener("mousemove", this._onMouseMove);
    this.canvas.addEventListener("mousedown", this._onMouseDown);
    window.addEventListener("mouseup", this._onMouseUp);
    this.canvas.addEventListener("mouseleave", this._onMouseLeave);
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    this.canvas.removeEventListener("mousemove", this._onMouseMove);
    this.canvas.removeEventListener("mousedown", this._onMouseDown);
    window.removeEventListener("mouseup", this._onMouseUp);
    this.canvas.removeEventListener("mouseleave", this._onMouseLeave);
  }

  _clearInput() {
    this.input.keys.clear();
    this.input.touchDirs.clear();
    this.input.touchScanning = false;
    this.input.mouse.isDown = false;
    this.rig.vx = 0;
    this.rig.vy = 0;
    this.rig.isScanning = false;
  }

  _setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this._clearInput();
    if (nextState === GAME_STATES.PLAYING) {
      this.audio.resumeMusic();
    } else if (nextState === GAME_STATES.PAUSED) {
      this.audio.pauseMusic();
    } else {
      this.audio.stopMusic();
    }
    this._syncUI();
  }

  pauseGame() {
    if (this.state === GAME_STATES.PLAYING) {
      this._setState(GAME_STATES.PAUSED);
    }
  }

  resumeGame() {
    if (this.state === GAME_STATES.PAUSED) {
      this._setState(GAME_STATES.PLAYING);
    }
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.pauseGame();
    } else if (this.state === GAME_STATES.PAUSED) {
      this.resumeGame();
    }
  }

  restartLevel() {
    this.startGame(this.level);
  }

  _handleKeyDown(e) {
    const key = e.key.toLowerCase();
    if (key === "escape" && !e.repeat) {
      this.togglePause();
      return;
    }
    if (key === "r" && !e.repeat && (this.state === GAME_STATES.PLAYING || this.state === GAME_STATES.PAUSED)) {
      this.restartLevel();
      return;
    }
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }
    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      e.preventDefault();
    }
    this.input.keys.add(key);
  }

  _handleKeyUp(e) {
    this.input.keys.delete(e.key.toLowerCase());
  }

  _handleMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.input.mouse.x = e.clientX - rect.left;
    this.input.mouse.y = e.clientY - rect.top;
  }

  _handleMouseDown(e) {
    if (e.button === 0 && this.state === GAME_STATES.PLAYING) {
      this.input.mouse.isDown = true;
    }
  }

  _handleMouseUp() {
    this.input.mouse.isDown = false;
  }

  setDifficulty(diffKey) {
    if (!DIFFICULTY_SETTINGS[diffKey]) return;
    this.difficulty = diffKey;
    this.difficultyConfig = DIFFICULTY_SETTINGS[diffKey];
    this._syncUI();
  }

  startGame(levelNumber = 1) {
    if (!this.progression.isUnlocked(levelNumber)) {
      return;
    }
    this.level = levelNumber;
    this.difficultyConfig = DIFFICULTY_SETTINGS[this.difficulty] || DIFFICULTY_SETTINGS.NORMAL;
    this.levelConfig = getLevelConfig(levelNumber, this.width, this.height);
    this.score = 0;
    this.timer = Math.round(this.levelConfig.timer * (this.difficultyConfig.timeMultiplier ?? 1));
    this.lowConditionWarned = false;
    this.state = GAME_STATES.PLAYING;
    this.rig.x = this.width * 0.5;
    this.rig.y = this.height * 0.5;
    this.rig.vx = 0;
    this.rig.vy = 0;
    this.rig.isScanning = false;
    this.rig.collisionFlash = 0;
    this.rig.condition = 100;
    this.rig.energy = this.rig.maxEnergy;
    this.rig.energyRegenTimer = 0;
    this.signalStrength = 0;
    this.thermalCycle.reset({
      baseTemp: this.levelConfig.baseTemp,
      amplitude: this.levelConfig.tempAmplitude * this.difficultyConfig.tempAmplitudeMultiplier,
      cycleDuration: (Math.PI * 2) / Math.max(0.1, this.levelConfig.tempSpeed),
    });
    this.collisionDamage = 20;
    this.collisionCooldownDuration = 1.2;
    this.collisionNotifCooldown = 0;
    this.gameOverReason = "";
    this.notification = { text: "", type: "info", timer: 0 };
    this.heatSources = this.levelConfig.heatSources;
    this.obstacles = this.levelConfig.obstacles;
    this.dynamicObstacles = this.levelConfig.dynamicObstacles || [];
    this.hazards = this.levelConfig.hazards || [];
    this.powerUps = this.levelConfig.powerUps || [];
    this.activeEffects = { stabilizer: 0, booster: 0 };
    this.runStats = {
      powerUpsCollected: 0,
      tookDamage: false,
      exhaustedEnergy: false,
      elapsed: 0,
      bonusAwarded: false,
    };
    this.showAchievements = false;
    this.hazardScanMultiplier = 1.0;
    this.inSteamZone = false;
    this.hazardNotifCooldown = 0;
    this._syncUI();
  }

  _showNotification(text, type = "info", duration = 2.0) {
    this.notification.text = text;
    this.notification.type = type;
    this.notification.timer = duration;
  }

  _spawnObstacles() {
    const w = this.width;
    const h = this.height;
    this.obstacles = [
      { x: w * 0.28, y: h * 0.24, width: 78, height: 28, label: "Brace", hitFlash: 0 },
      { x: w * 0.64, y: h * 0.42, width: 32, height: 92, label: "Clamp", hitFlash: 0 },
      { x: w * 0.34, y: h * 0.66, width: 96, height: 26, label: "Bridge", hitFlash: 0 },
    ];
  }

  _spawnHeatSources() {
    const padX = Math.max(80, this.width * 0.16);
    const padY = Math.max(70, this.height * 0.18);
    const w = Math.max(200, this.width - padX * 2);
    const h = Math.max(160, this.height - padY * 2);

    this.heatSources = [
      { x: padX + w * 0.15, y: padY + h * 0.2, radius: 16, progress: 0, detected: false, pulse: 0 },
      { x: padX + w * 0.85, y: padY + h * 0.25, radius: 16, progress: 0, detected: false, pulse: 0 },
      { x: padX + w * 0.55, y: padY + h * 0.82, radius: 16, progress: 0, detected: false, pulse: 0 },
    ];
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    for (const dyn of this.dynamicObstacles) {
      dyn.x += dyn.vx * dt;
      dyn.y += dyn.vy * dt;
      if (dyn.x <= dyn.minX || dyn.x >= dyn.maxX) {
        dyn.vx *= -1;
        dyn.x = Math.min(Math.max(dyn.x, dyn.minX), dyn.maxX);
      }
      if (dyn.y <= dyn.minY || dyn.y >= dyn.maxY) {
        dyn.vy *= -1;
        dyn.y = Math.min(Math.max(dyn.y, dyn.minY), dyn.maxY);
      }
      if (dyn.hitFlash > 0) {
        dyn.hitFlash = Math.max(0, dyn.hitFlash - dt);
      }
      if (resolveCircleRectCollision(this.rig, dyn)) {
        this.rig.collisionFlash = 0.25;
        dyn.hitFlash = 0.25;
        if (this.collisionNotifCooldown <= 0) {
          this.audio.playCollision();
          const dmg = Math.round(this.collisionDamage * this.difficultyConfig.damageMultiplier);
          this.rig.condition = Math.max(0, this.rig.condition - dmg);
          this.saveManager.stats.totalCollisions += 1;
          this.saveManager.stats.totalDamage += dmg;
          if (dmg > 0) this.runStats.tookDamage = true;
          this.collisionNotifCooldown = this.collisionCooldownDuration;
          this._showNotification(`OBSTACLE COLLISION! (-${dmg}%)`, "warn", 1.4);
          if (this.rig.condition <= 30 && !this.lowConditionWarned) {
            this.lowConditionWarned = true;
            this._showNotification("LOW RIG CONDITION! Seek a Repair Kit", "warn", 2.0);
          }
          if (this.rig.condition <= 0) {
            this._triggerGameOver("Rig condition depleted from obstacle impacts.");
            return;
          }
        }
      }
    }

    this._clampRigToBounds();
    this._updatePowerUps(dt);
    this._updateHazards(dt);
    if (this.state !== GAME_STATES.PLAYING) return;
  }

  _clampRigToBounds() {
    const margin = 18 + this.rig.radius;
    const maxX = Math.max(margin, this.width - margin);
    const maxY = Math.max(margin, this.height - margin);
    this.rig.x = Math.min(Math.max(this.rig.x, margin), maxX);
    this.rig.y = Math.min(Math.max(this.rig.y, margin), maxY);
  }

  update(dt) {
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }

    this.timer = Math.max(0, this.timer - dt);
    this.runStats.elapsed += dt;
    this.saveManager.stats.totalPlayTime += dt;
    this.thermalCycle.update(dt);

    if (this.notification.timer > 0) {
      this.notification.timer = Math.max(0, this.notification.timer - dt);
    }
    if (this.collisionNotifCooldown > 0) {
      this.collisionNotifCooldown = Math.max(0, this.collisionNotifCooldown - dt);
    }
    if (this.hazardNotifCooldown > 0) {
      this.hazardNotifCooldown = Math.max(0, this.hazardNotifCooldown - dt);
    }

    // Keyboard + Touch movement (WASD + Arrow keys + D-pad)
    let moveX = 0;
    let moveY = 0;
    if (this.input.keys.has("w") || this.input.keys.has("arrowup") || this.input.touchDirs.has("up")) moveY -= 1;
    if (this.input.keys.has("s") || this.input.keys.has("arrowdown") || this.input.touchDirs.has("down")) moveY += 1;
    if (this.input.keys.has("a") || this.input.keys.has("arrowleft") || this.input.touchDirs.has("left")) moveX -= 1;
    if (this.input.keys.has("d") || this.input.keys.has("arrowright") || this.input.touchDirs.has("right")) moveX += 1;

    if (moveX !== 0 && moveY !== 0) {
      const invSqrt2 = Math.SQRT1_2;
      moveX *= invSqrt2;
      moveY *= invSqrt2;
    }

    const targetVx = moveX * this.rig.speed;
    const targetVy = moveY * this.rig.speed;
    const smoothing = Math.min(1, dt * 14);
    this.rig.vx += (targetVx - this.rig.vx) * smoothing;
    this.rig.vy += (targetVy - this.rig.vy) * smoothing;

    this.rig.x += this.rig.vx * dt;
    this.rig.y += this.rig.vy * dt;
    const speed = Math.hypot(this.rig.vx, this.rig.vy);
    if (speed > 40) {
      this.audio.playFootstep();
    }
    const allowParticles =
      !this.prefersReducedMotion &&
      !this.settingsManager.settings.reducedMotion &&
      this.settingsManager.settings.particles;
    if (allowParticles) {
      for (const mote of this.ambientDust) {
        mote.x = (mote.x + mote.vx * dt) % this.width;
        mote.y = (mote.y + mote.vy * dt + this.height) % this.height;
      }
    }

    if (this.rig.collisionFlash > 0) {
      this.rig.collisionFlash = Math.max(0, this.rig.collisionFlash - dt);
    }

    for (const obs of this.obstacles) {
      if (obs.hitFlash > 0) {
        obs.hitFlash = Math.max(0, obs.hitFlash - dt);
      }
      if (resolveCircleRectCollision(this.rig, obs)) {
        this.rig.collisionFlash = 0.25;
        obs.hitFlash = 0.25;
        if (this.collisionNotifCooldown <= 0) {
          this.audio.playCollision();
          const dmg = Math.round(this.collisionDamage * this.difficultyConfig.damageMultiplier);
          this.rig.condition = Math.max(0, this.rig.condition - dmg);
          this.saveManager.stats.totalCollisions += 1;
          this.saveManager.stats.totalDamage += dmg;
          if (dmg > 0) this.runStats.tookDamage = true;
          this.collisionNotifCooldown = this.collisionCooldownDuration;
          this._showNotification(`OBSTACLE COLLISION! (-${dmg}%)`, "warn", 1.4);
          if (this.rig.condition <= 30 && !this.lowConditionWarned) {
            this.lowConditionWarned = true;
            this._showNotification("LOW RIG CONDITION! Seek a Repair Kit", "warn", 2.0);
          }
          if (this.rig.condition <= 0) {
            this._triggerGameOver("Rig condition depleted from obstacle impacts.");
            return;
          }
        }
      }
    }

    for (const dyn of this.dynamicObstacles) {
      dyn.x += dyn.vx * dt;
      dyn.y += dyn.vy * dt;
      if (dyn.x <= dyn.minX || dyn.x >= dyn.maxX) {
        dyn.vx *= -1;
        dyn.x = Math.min(Math.max(dyn.x, dyn.minX), dyn.maxX);
      }
      if (dyn.y <= dyn.minY || dyn.y >= dyn.maxY) {
        dyn.vy *= -1;
        dyn.y = Math.min(Math.max(dyn.y, dyn.minY), dyn.maxY);
      }
      if (dyn.hitFlash > 0) {
        dyn.hitFlash = Math.max(0, dyn.hitFlash - dt);
      }
      if (resolveCircleRectCollision(this.rig, dyn)) {
        this.rig.collisionFlash = 0.25;
        dyn.hitFlash = 0.25;
        if (this.collisionNotifCooldown <= 0) {
          this.audio.playCollision();
          const dmg = Math.round(this.collisionDamage * this.difficultyConfig.damageMultiplier);
          this.rig.condition = Math.max(0, this.rig.condition - dmg);
          this.saveManager.stats.totalCollisions += 1;
          this.saveManager.stats.totalDamage += dmg;
          if (dmg > 0) this.runStats.tookDamage = true;
          this.collisionNotifCooldown = this.collisionCooldownDuration;
          this._showNotification(`OBSTACLE COLLISION! (-${dmg}%)`, "warn", 1.4);
          if (this.rig.condition <= 30 && !this.lowConditionWarned) {
            this.lowConditionWarned = true;
            this._showNotification("LOW RIG CONDITION! Seek a Repair Kit", "warn", 2.0);
          }
          if (this.rig.condition <= 0) {
            this._triggerGameOver("Rig condition depleted from obstacle impacts.");
            return;
          }
        }
      }
    }

    this._clampRigToBounds();
    this._updatePowerUps(dt);
    this._updateHazards(dt);
    if (this.state !== GAME_STATES.PLAYING) return;

    // Mouse aiming
    const dx = this.input.mouse.x - this.rig.x;
    const dy = this.input.mouse.y - this.rig.y;
    if (dx !== 0 || dy !== 0) {
      this.rig.angle = Math.atan2(dy, dx);
    }

    const wasScanning = this.rig.isScanning;
    this.rig.isScanning =
      (this.input.mouse.isDown || this.input.touchScanning) && this.rig.energy > 0;
    if (this.rig.isScanning && !wasScanning) {
      this.audio.playScanStart();
    }
    if (this.rig.isScanning) {
      const drain = this.rig.energyDrainRate * this.difficultyConfig.energyDrainMultiplier;
      this.rig.energy = Math.max(0, this.rig.energy - drain * dt);
      this.rig.energyRegenTimer = this.rig.energyRegenDelay;
      if (this.rig.energy <= 0) {
        this.rig.isScanning = false;
        this.runStats.exhaustedEnergy = true;
        this._showNotification("SCANNER ENERGY DEPLETED! Recharging...", "warn", 1.5);
      }
    } else if (this.rig.energy < this.rig.maxEnergy) {
      if (this.rig.energyRegenTimer > 0) {
        this.rig.energyRegenTimer = Math.max(0, this.rig.energyRegenTimer - dt);
      } else {
        const regen = this.rig.energyRegenRate * this.difficultyConfig.energyRegenMultiplier;
        this.rig.energy = Math.min(this.rig.maxEnergy, this.rig.energy + regen * dt);
      }
    }

    this._updateThermalScanning(dt);

    if (this.timer <= 0) {
      this._triggerGameOver("Time expired before mapping all heat sources.");
      return;
    }

    this._syncUI();
  }

  _triggerGameOver(reason) {
    this.gameOverReason = reason;
    this.audio.playGameOver();
    this._setState(GAME_STATES.GAME_OVER);
  }

  _updateThermalScanning(dt) {
    let bestSignal = 0;

    for (const source of this.heatSources) {
      if (source.detected) {
        source.pulse += dt * 3;
        continue;
      }

      const dx = source.x - this.rig.x;
      const dy = source.y - this.rig.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= this.scanRange + source.radius) {
        const proximity = Math.max(0, 1 - dist / (this.scanRange + source.radius));
        bestSignal = Math.max(bestSignal, proximity * (source.intensity ?? 1));
      }

      if (!this.rig.isScanning) {
        source.progress = Math.max(0, source.progress - dt * 0.35);
        continue;
      }

      if (dist > this.scanRange + source.radius) {
        source.progress = Math.max(0, source.progress - dt * 0.25);
        continue;
      }

      const angleToSource = Math.atan2(dy, dx);
      let angleDiff = angleToSource - this.rig.angle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      const inCone = Math.abs(angleDiff) <= this.scanHalfAngle;
      const blocked = this._isLineBlockedByObstacle(this.rig.x, this.rig.y, source.x, source.y);

      if (inCone && !blocked) {
        const tempMult =
          this.activeEffects.stabilizer > 0
            ? Math.max(1.0, this.thermalCycle.scanRateMultiplier)
            : this.thermalCycle.scanRateMultiplier;
        const boosterMult = this.activeEffects.booster > 0 ? 1.4 : 1.0;
        const rate =
          (source.scanSpeed ?? 1.15) *
          this.difficultyConfig.scanSensitivity *
          tempMult *
          this.hazardScanMultiplier *
          boosterMult;
        source.progress = Math.min(1, source.progress + dt * rate);
        if (source.progress >= 1) {
          source.detected = true;
          source.pulse = 0;
          const reward = source.scoreReward ?? 100;
          this.score += reward;
          this.saveManager.stats.heatSourcesDetected += 1;
          this.audio.playDetect();
          if (this.achievements.unlock("FIRST_DETECTION")) {
            this.audio.playAchievement();
            this._showNotification("ACHIEVEMENT: First Detection!", "success", 2.4);
          } else {
            this._showNotification(
              `${(source.label || "HEAT SOURCE").toUpperCase()} DETECTED! (+${reward})`,
              "success",
              2.2
            );
          }
          this._checkLevelComplete();
        }
      } else {
        source.progress = Math.max(0, source.progress - dt * 0.25);
      }
    }

    this.signalStrength = Math.round(bestSignal * 100);
  }

  _isObjectiveComplete(obj) {
    if (obj.id === "DETECT_ALL") {
      return this.heatSources.length > 0 && this.heatSources.every((s) => s.detected);
    }
    if (obj.id === "COLLECT_POWERUP") {
      return this.runStats.powerUpsCollected >= 1;
    }
    if (obj.id === "NO_DAMAGE") {
      return !this.runStats.tookDamage;
    }
    if (obj.id === "TARGET_TIME") {
      return this.runStats.elapsed <= (obj.targetTime || 45);
    }
    return false;
  }

  _checkLevelComplete() {
    if (this.heatSources.length > 0 && this.heatSources.every((s) => s.detected)) {
      if (!this.runStats.bonusAwarded) {
        this.runStats.bonusAwarded = true;
        for (const obj of this.levelConfig.objectives || []) {
          if (!obj.required && obj.bonus && this._isObjectiveComplete(obj)) {
            this.score += obj.bonus;
          }
        }
      }

      this.progression.completeLevel(this.level);
      this.saveManager.stats.levelsCompleted += 1;
      this.saveManager.stats.completedAttempts += 1;
      this.saveManager.stats.totalScore += this.score;
      this.saveManager.stats.highestLevelScore = Math.max(
        this.saveManager.stats.highestLevelScore,
        this.score
      );
      this.saveManager.save({ difficulty: this.difficulty });

      if (this.level === 1) this.achievements.unlock("THERMAL_EXPLORER");
      if (this.level === 2) this.achievements.unlock("ADVANCED_TECHNICIAN");
      if (!this.runStats.tookDamage) this.achievements.unlock("CAREFUL_OPERATOR");
      if (!this.runStats.exhaustedEnergy) this.achievements.unlock("ENERGY_SAVER");
      const timeObj = (this.levelConfig.objectives || []).find((o) => o.id === "TARGET_TIME");
      if (timeObj && this._isObjectiveComplete(timeObj)) {
        this.achievements.unlock("SPEED_TECHNICIAN");
      }
      if (this.progression.isCompleted(1) && this.progression.isCompleted(2)) {
        this.achievements.unlock("MASTER_BOLOMETER");
      }

      const nextState =
        this.level < 2 ? GAME_STATES.LEVEL_COMPLETE : GAME_STATES.CAMPAIGN_COMPLETE;
      this._setState(nextState);
    }
  }

  _updatePowerUps(dt) {
    if (this.activeEffects.stabilizer > 0) {
      this.activeEffects.stabilizer = Math.max(0, this.activeEffects.stabilizer - dt);
    }
    if (this.activeEffects.booster > 0) {
      this.activeEffects.booster = Math.max(0, this.activeEffects.booster - dt);
    }

    for (const item of this.powerUps) {
      if (item.collected) continue;
      const dist = Math.hypot(this.rig.x - item.x, this.rig.y - item.y);
      if (dist <= this.rig.radius + item.radius) {
        item.collected = true;
        this.audio.playPowerUp();
        this.runStats.powerUpsCollected += 1;
        this.saveManager.stats.powerUpsCollected += 1;
        if (this.achievements.unlock("COLLECTOR")) {
          this._showNotification("ACHIEVEMENT: Collector!", "success", 2.4);
        }
        if (item.type === "ENERGY_CELL") {
          this.rig.energy = Math.min(this.rig.maxEnergy, this.rig.energy + item.amount);
          this._showNotification(`ENERGY CELL! (+${item.amount}% Energy)`, "success", 1.8);
        } else if (item.type === "REPAIR_KIT") {
          this.rig.condition = Math.min(100, this.rig.condition + item.amount);
          this._showNotification(`REPAIR KIT! (+${item.amount}% Rig)`, "success", 1.8);
        } else if (item.type === "THERMAL_STABILIZER") {
          this.activeEffects.stabilizer = item.duration;
          this._showNotification(`THERMAL STABILIZER! (${item.duration}s)`, "success", 1.8);
        } else if (item.type === "SCANNER_BOOSTER") {
          this.activeEffects.booster = item.duration;
          this._showNotification(`SCANNER BOOSTER! (${item.duration}s)`, "success", 1.8);
        }
      }
    }
  }

  _updateHazards(dt) {
    this.hazardScanMultiplier = 1.0;
    this.inSteamZone = false;

    for (const hazard of this.hazards) {
      const dist = Math.hypot(this.rig.x - hazard.x, this.rig.y - hazard.y);
      if (dist <= hazard.radius + this.rig.radius) {
        if (hazard.type === "HOT_SURFACE") {
          const dmg = 8 * this.difficultyConfig.damageMultiplier * dt;
          this.rig.condition = Math.max(0, this.rig.condition - dmg);
          if (dmg > 0) this.runStats.tookDamage = true;
          if (this.hazardNotifCooldown <= 0) {
            this.hazardNotifCooldown = 1.5;
            this._showNotification("HOT SURFACE! Rig taking heat damage", "warn", 1.3);
          }
          if (this.rig.condition <= 30 && !this.lowConditionWarned) {
            this.lowConditionWarned = true;
            this._showNotification("LOW RIG CONDITION! Seek a Repair Kit", "warn", 2.0);
          }
          if (this.rig.condition <= 0) {
            this._triggerGameOver("Rig overheated on a hot workshop surface.");
            return;
          }
        } else if (hazard.type === "ELECTRICAL") {
          this.hazardScanMultiplier = 0.55;
          if (this.hazardNotifCooldown <= 0) {
            this.hazardNotifCooldown = 1.8;
            this._showNotification("ELECTRICAL INTERFERENCE! (55% Scan)", "warn", 1.4);
          }
        } else if (hazard.type === "STEAM") {
          this.inSteamZone = true;
          if (this.hazardNotifCooldown <= 0) {
            this.hazardNotifCooldown = 1.8;
            this._showNotification("STEAM ZONE! Reduced visibility", "warn", 1.4);
          }
        }
      }
    }
  }

  _isLineBlockedByObstacle(x1, y1, x2, y2) {
    for (const obs of this.obstacles) {
      if (segmentIntersectsRect(x1, y1, x2, y2, obs)) {
        return true;
      }
    }
    for (const dyn of this.dynamicObstacles) {
      if (segmentIntersectsRect(x1, y1, x2, y2, dyn)) {
        return true;
      }
    }
    return false;
  }

  render(ctx) {
    this._renderWorkshopBench(ctx);
    this._renderTemperatureAtmosphere(ctx);
    this._renderAmbientDust(ctx);
    this._renderHazards(ctx);
    this._renderPowerUps(ctx);
    this._renderObstacles(ctx);
    this._renderDynamicObstacles(ctx);
    this._renderHeatSources(ctx);
    this._renderBolometerRig(ctx);
    if (this.inSteamZone && this.state === GAME_STATES.PLAYING) {
      ctx.save();
      ctx.fillStyle = "rgba(210, 220, 225, 0.22)";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
    if (this.state === GAME_STATES.PLAYING) {
      this._renderAimReticle(ctx);
    }
  }

  _renderAmbientDust(ctx) {
    if (
      this.prefersReducedMotion ||
      this.settingsManager.settings.reducedMotion ||
      !this.settingsManager.settings.particles
    ) {
      return;
    }
    ctx.save();
    for (const mote of this.ambientDust) {
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 224, 175, ${mote.alpha})`;
      ctx.fill();
    }
    ctx.restore();
  }

  _renderHazards(ctx) {
    for (const h of this.hazards) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      if (h.type === "HOT_SURFACE") {
        ctx.fillStyle = "rgba(255, 86, 48, 0.16)";
        ctx.strokeStyle = "rgba(255, 107, 74, 0.6)";
      } else if (h.type === "ELECTRICAL") {
        ctx.fillStyle = "rgba(126, 200, 227, 0.14)";
        ctx.strokeStyle = "rgba(126, 200, 227, 0.6)";
      } else {
        ctx.fillStyle = "rgba(200, 210, 215, 0.14)";
        ctx.strokeStyle = "rgba(200, 210, 215, 0.45)";
      }
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  _renderDynamicObstacles(ctx) {
    for (const dyn of this.dynamicObstacles) {
      const isHit = dyn.hitFlash > 0;
      ctx.save();
      ctx.fillStyle = isHit ? "#5c2e22" : "#3a2920";
      ctx.strokeStyle = isHit ? "#ff6b4a" : "#e59a3c";
      ctx.lineWidth = isHit ? 2.5 : 2;
      ctx.fillRect(dyn.x, dyn.y, dyn.width, dyn.height);
      ctx.strokeRect(dyn.x, dyn.y, dyn.width, dyn.height);
      ctx.restore();
    }
  }

  _renderTemperatureAtmosphere(ctx) {
    const state = this.thermalCycle.state;
    if (state === TEMPERATURE_STATES.NORMAL) return;

    ctx.save();
    ctx.fillStyle =
      state === TEMPERATURE_STATES.COOL
        ? "rgba(90, 165, 225, 0.08)"
        : "rgba(255, 95, 45, 0.09)";
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _renderPowerUps(ctx) {
    for (const item of this.powerUps) {
      if (item.collected) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(24, 18, 15, 0.85)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = item.color;
      ctx.stroke();

      ctx.fillStyle = item.color;
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.symbol, item.x, item.y + 0.5);
      ctx.restore();
    }
  }

  _renderObstacles(ctx) {
    const { theme } = this.levelConfig;
    for (const obs of this.obstacles) {
      const isHit = obs.hitFlash > 0;
      ctx.save();
      ctx.fillStyle = isHit ? "#5c2e22" : theme.obstacleFill;
      ctx.strokeStyle = isHit ? "#ff6b4a" : theme.obstacleStroke;
      ctx.lineWidth = isHit ? 2.5 : 2;
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      ctx.restore();
    }
  }

  _renderHeatSources(ctx) {
    for (const source of this.heatSources) {
      if (source.detected) {
        const intensity = source.intensity ?? 0.85;
        const glowRadius = source.radius + 10 + intensity * 10 + Math.sin(source.pulse) * 3;
        const grad = ctx.createRadialGradient(
          source.x,
          source.y,
          2,
          source.x,
          source.y,
          glowRadius
        );
        grad.addColorStop(0, "rgba(255, 240, 195, 0.95)");
        grad.addColorStop(0.45, source.glowColor || "rgba(255, 136, 48, 0.65)");
        grad.addColorStop(1, "rgba(229, 90, 28, 0)");

        ctx.beginPath();
        ctx.arc(source.x, source.y, glowRadius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(source.x, source.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#fff3d1";
        ctx.fill();
      } else if (source.progress > 0.02) {
        // Subtle thermal detection feedback while scanning
        ctx.beginPath();
        ctx.arc(source.x, source.y, source.radius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 168, 76, ${0.25 + source.progress * 0.55})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(
          source.x,
          source.y,
          source.radius + 10,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * source.progress
        );
        ctx.strokeStyle = "#ffbe66";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }

  _renderWorkshopBench(ctx) {
    const { width, height } = this;
    const { theme } = this.levelConfig;

    // Base wooden bench surface
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, theme.benchTop);
    grad.addColorStop(0.5, theme.benchMid);
    grad.addColorStop(1, theme.benchBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle wood grain / fret lines
    ctx.strokeStyle = theme.fretColor;
    ctx.lineWidth = 1;
    const fretSpacing = 64;
    for (let x = fretSpacing; x < width; x += fretSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, height - 24);
      ctx.stroke();
    }

    // Acoustic soundboard rosette detail
    ctx.strokeStyle = theme.rosetteColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.5, 72, 0, Math.PI * 2);
    ctx.stroke();

    // Bench border frame
    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, Math.max(0, width - 36), Math.max(0, height - 36));
  }

  _renderBolometerRig(ctx) {
    const { x, y, radius, angle, isScanning } = this.rig;
    const coneRange = isScanning ? 145 : 105;
    const coneSpread = isScanning ? 0.3 : 0.24;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Radiant sensor cone
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneRange, -coneSpread, coneSpread);
    ctx.closePath();
    ctx.fillStyle = isScanning
      ? "rgba(255, 190, 102, 0.28)"
      : "rgba(229, 154, 60, 0.16)";
    ctx.fill();

    if (isScanning) {
      ctx.beginPath();
      ctx.arc(0, 0, this.scanRange, -this.scanHalfAngle, this.scanHalfAngle);
      ctx.strokeStyle = "rgba(255, 190, 102, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Rig chassis
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#221c18";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle =
      this.rig.collisionFlash > 0
        ? "#ff6b4a"
        : isScanning
          ? "#ffbe66"
          : "#e59a3c";
    ctx.stroke();

    // Aiming direction indicator
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(radius + 12, 0);
    ctx.strokeStyle = "#ffbe66";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();
  }

  _renderAimReticle(ctx) {
    const { x, y, isDown } = this.input.mouse;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = isDown ? "#ffbe66" : "rgba(255, 190, 102, 0.65)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(0, 0, isDown ? 9 : 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-4, 0);
    ctx.moveTo(4, 0);
    ctx.lineTo(12, 0);
    ctx.moveTo(0, -12);
    ctx.lineTo(0, -4);
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.restore();
  }

  _syncUI() {
    if (this.ui.scanEl) {
      const active = this.state === GAME_STATES.PLAYING && this.rig.isScanning;
      this.ui.scanEl.textContent = active ? "ACTIVE" : "IDLE";
      this.ui.scanEl.classList.toggle("hud-scan-active", active);
      this.ui.scanEl.classList.toggle("hud-scan-idle", !active);
    }
    if (this.ui.signalEl) {
      this.ui.signalEl.textContent = `${this.signalStrength}%`;
      this.ui.signalEl.classList.toggle("hud-signal-strong", this.signalStrength >= 50);
    }
    if (this.ui.energyValueEl && this.ui.energyBarEl) {
      const pct = Math.round((this.rig.energy / this.rig.maxEnergy) * 100);
      this.ui.energyValueEl.textContent = `${pct}%`;
      this.ui.energyBarEl.style.width = `${pct}%`;
      this.ui.energyBarEl.classList.toggle("energy-low", pct <= 25);
    }
    if (this.ui.sourcesEl) {
      const detected = this.heatSources.filter((s) => s.detected).length;
      const total = this.heatSources.length || this.levelConfig.heatSources.length;
      this.ui.sourcesEl.textContent = `${detected}/${total}`;
    }
    if (this.ui.conditionEl) {
      const cond = Math.round(this.rig.condition);
      this.ui.conditionEl.textContent = `${cond}%`;
      this.ui.conditionEl.classList.toggle("hud-condition-good", cond > 50);
      this.ui.conditionEl.classList.toggle("hud-condition-warn", cond <= 50);
    }
    if (this.ui.tempValueEl && this.ui.tempBarEl) {
      const temp = this.thermalCycle.temperature;
      const tempState = this.thermalCycle.state;
      this.ui.tempValueEl.textContent = `${temp.toFixed(1)}°C`;

      if (this.ui.tempStateEl) {
        this.ui.tempStateEl.textContent = tempState;
        this.ui.tempStateEl.className = `temp-state-${tempState.toLowerCase()}`;
      }

      const pct = Math.min(100, Math.max(8, this.thermalCycle.normalized * 100));
      this.ui.tempBarEl.style.width = `${pct.toFixed(0)}%`;
      if (tempState === TEMPERATURE_STATES.HOT) {
        this.ui.tempBarEl.style.backgroundColor = "#ff6b4a";
      } else if (tempState === TEMPERATURE_STATES.COOL) {
        this.ui.tempBarEl.style.backgroundColor = "#7ec8e3";
      } else {
        this.ui.tempBarEl.style.backgroundColor = "#e59a3c";
      }
    }
    if (this.ui.effectsEl) {
      const parts = [];
      if (this.activeEffects.stabilizer > 0) {
        parts.push(`Stab ${this.activeEffects.stabilizer.toFixed(1)}s`);
      }
      if (this.activeEffects.booster > 0) {
        parts.push(`Boost ${this.activeEffects.booster.toFixed(1)}s`);
      }
      this.ui.effectsEl.textContent = parts.length > 0 ? parts.join(" · ") : "None";
    }
    if (this.ui.notificationEl) {
      const show =
        this.state === GAME_STATES.PLAYING &&
        this.notification.timer > 0 &&
        this.settingsManager.settings.notifications;
      this.ui.notificationEl.classList.toggle("hidden", !show);
      if (show) {
        this.ui.notificationEl.textContent = this.notification.text;
        this.ui.notificationEl.classList.toggle("notif-success", this.notification.type === "success");
        this.ui.notificationEl.classList.toggle("notif-warn", this.notification.type === "warn");
      }
    }
    if (this.ui.levelEl) {
      this.ui.levelEl.textContent = `${this.level} · ${this.levelConfig.name}`;
    }
    if (this.ui.difficultyEl) {
      this.ui.difficultyEl.textContent = this.difficulty;
    }
    if (this.ui.difficultyGroup) {
      for (const btn of this.ui.difficultyGroup.querySelectorAll("[data-diff]")) {
        btn.classList.toggle("active", btn.getAttribute("data-diff") === this.difficulty);
      }
    }
    if (this.ui.difficultyDescEl) {
      this.ui.difficultyDescEl.textContent = this.difficultyConfig.description;
    }
    if (this.ui.scoreEl) {
      this.ui.scoreEl.textContent = String(this.score);
    }
    if (this.ui.timerEl) {
      this.ui.timerEl.textContent = `${this.timer.toFixed(1)}s`;
    }
    if (this.ui.touchControlsEl) {
      const tv = this.settingsManager.settings.touchVisibility;
      const showTouch =
        this.state === GAME_STATES.PLAYING && tv !== "HIDDEN";
      this.ui.touchControlsEl.classList.toggle("hidden", !showTouch);
      if (tv === "ALWAYS") {
        this.ui.touchControlsEl.style.display = "flex";
      } else {
        this.ui.touchControlsEl.style.display = "";
      }
    }
    if (this.ui.objectivesEl) {
      const showObj = this.state === GAME_STATES.PLAYING;
      this.ui.objectivesEl.classList.toggle("hidden", !showObj);
      if (showObj) {
        const html = (this.levelConfig.objectives || [])
          .map((obj) => {
            const done = this._isObjectiveComplete(obj);
            return `<div class="obj-item${done ? " obj-done" : ""}">${done ? "✓" : "○"} ${obj.label}</div>`;
          })
          .join("");
        if (html !== this._lastObjectivesHtml) {
          this._lastObjectivesHtml = html;
          this.ui.objectivesEl.innerHTML = html;
        }
      }
    }
    if (this.ui.menuOverlay) {
      const showMenu =
        this.state === GAME_STATES.MENU &&
        !this.showAchievements &&
        !this.showAudio &&
        !this.showSettings &&
        !this.showStats;
      this.ui.menuOverlay.classList.toggle("hidden", !showMenu);
      if (showMenu) {
        this._renderLevelSelect();
      }
    }
    if (this.ui.statsOverlay) {
      this.ui.statsOverlay.classList.toggle("hidden", !this.showStats);
    }
    if (this.ui.pauseOverlay) {
      this.ui.pauseOverlay.classList.toggle(
        "hidden",
        this.state !== GAME_STATES.PAUSED || this.showSettings || this.showAudio
      );
    }
    if (this.ui.settingsOverlay) {
      this.ui.settingsOverlay.classList.toggle("hidden", !this.showSettings);
    }
    if (this.ui.audioOverlay) {
      this.ui.audioOverlay.classList.toggle("hidden", !this.showAudio);
    }
    if (this.ui.achievementsOverlay) {
      const showAch = this.state === GAME_STATES.MENU && this.showAchievements;
      this.ui.achievementsOverlay.classList.toggle("hidden", !showAch);
      if (showAch) {
        this._renderAchievements();
      }
    }
    if (this.ui.audioOverlay) {
      const showAud = this.state === GAME_STATES.MENU && this.showAudio;
      this.ui.audioOverlay.classList.toggle("hidden", !showAud);
    }
    if (this.ui.pauseBtn) {
      this.ui.pauseBtn.disabled =
        this.state !== GAME_STATES.PLAYING && this.state !== GAME_STATES.PAUSED;
      this.ui.pauseBtn.textContent = this.state === GAME_STATES.PAUSED ? "Resume" : "Pause";
    }
    if (this.ui.pauseOverlay) {
      this.ui.pauseOverlay.classList.toggle("hidden", this.state !== GAME_STATES.PAUSED);
    }
    if (this.ui.levelCompleteOverlay) {
      const showComplete =
        this.state === GAME_STATES.LEVEL_COMPLETE ||
        this.state === GAME_STATES.CAMPAIGN_COMPLETE ||
        this.state === GAME_STATES.WIN;
      this.ui.levelCompleteOverlay.classList.toggle("hidden", !showComplete);
      if (showComplete) {
        if (this.ui.completeTitleEl) {
          this.ui.completeTitleEl.textContent =
            this.state === GAME_STATES.CAMPAIGN_COMPLETE || this.state === GAME_STATES.WIN
              ? "All Workshops Mapped!"
              : `Level ${this.level} Complete!`;
        }
        if (this.ui.completeScoreEl) {
          this.ui.completeScoreEl.textContent = `Final Score: ${this.score}`;
        }
        if (this.ui.completeDetailsEl) {
          const detected = this.heatSources.filter((s) => s.detected).length;
          const total = this.heatSources.length;
          const msg =
            this.state === GAME_STATES.CAMPAIGN_COMPLETE || this.state === GAME_STATES.WIN
              ? "Campaign complete! Every workshop bench has been mapped."
              : `Level ${this.level} (${this.levelConfig.name}) cleared — ${detected}/${total} heat sources mapped.`;
          this.ui.completeDetailsEl.textContent = msg;
        }
        if (this.ui.completeObjectivesEl) {
          this.ui.completeObjectivesEl.innerHTML = (this.levelConfig.objectives || [])
            .map((obj) => {
              const done = this._isObjectiveComplete(obj);
              const bonusTxt = obj.bonus ? ` (+${obj.bonus})` : "";
              return `<div class="obj-item${done ? " obj-done" : ""}">${done ? "✓" : "✗"} ${obj.label}${done ? bonusTxt : ""}</div>`;
            })
            .join("");
        }
        if (this.ui.continueBtn) {
          const hasNext = this.level < 2 && this.progression.isUnlocked(this.level + 1);
          this.ui.continueBtn.style.display = hasNext ? "inline-block" : "none";
        }
      }
    }
    if (this.ui.gameOverOverlay) {
      const showGameOver =
        this.state === GAME_STATES.GAME_OVER || this.state === GAME_STATES.LOSE;
      this.ui.gameOverOverlay.classList.toggle("hidden", !showGameOver);
      if (showGameOver) {
        if (this.ui.gameOverReasonEl) {
          this.ui.gameOverReasonEl.textContent = this.gameOverReason || "Workshop halted.";
        }
        if (this.ui.gameOverScoreEl) {
          this.ui.gameOverScoreEl.textContent = `Final Score: ${this.score}`;
        }
      }
    }
  }

  _renderLevelSelect() {
    const container = this.ui.levelSelectList;
    if (!container) return;

    const levels = [
      { number: 1, title: "Level 1 – Acoustic Workshop" },
      { number: 2, title: "Level 2 – Advanced Workshop" },
    ];

    container.innerHTML = "";
    for (const lvl of levels) {
      const unlocked = this.progression.isUnlocked(lvl.number);
      const completed = this.progression.isCompleted(lvl.number);

      const card = document.createElement("div");
      card.className = `level-card${unlocked ? "" : " locked"}${completed ? " completed" : ""}`;

      const info = document.createElement("div");
      info.className = "level-info";

      const title = document.createElement("span");
      title.className = "level-title";
      title.textContent = unlocked ? lvl.title : `🔒 ${lvl.title}`;

      const status = document.createElement("span");
      status.className = `level-status${
        completed ? " status-completed" : unlocked ? "" : " status-locked"
      }`;
      status.textContent = completed ? "Completed" : unlocked ? "Unlocked" : "Locked";

      info.appendChild(title);
      info.appendChild(status);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-primary btn-play";
      btn.textContent = unlocked ? "Play" : "Locked";
      btn.disabled = !unlocked;
      if (unlocked) {
        btn.addEventListener("click", () => this.startGame(lvl.number));
      }

      card.appendChild(info);
      card.appendChild(btn);
      container.appendChild(card);
    }
  }

  _applyGlobalSettings() {
    const s = this.settingsManager.settings;
    document.body.classList.toggle("high-contrast", s.highContrast);
    document.body.classList.toggle("text-large", s.textSize === "LARGE");
  }

  _syncSettingsUI() {
    const s = this.settingsManager.settings;
    if (this.ui.setGraphicsEl) this.ui.setGraphicsEl.value = s.graphicsQuality;
    if (this.ui.setTouchEl) this.ui.setTouchEl.value = s.touchVisibility;
    if (this.ui.setTextSizeEl) this.ui.setTextSizeEl.value = s.textSize;
    if (this.ui.setParticlesEl) this.ui.setParticlesEl.checked = s.particles;
    if (this.ui.setNotifsEl) this.ui.setNotifsEl.checked = s.notifications;
    if (this.ui.setReducedMotionEl) this.ui.setReducedMotionEl.checked = s.reducedMotion;
    if (this.ui.setHighContrastEl) this.ui.setHighContrastEl.checked = s.highContrast;
  }

  _renderStats() {
    const list = this.ui.statsListEl;
    if (!list) return;
    const st = this.saveManager.stats;
    const ach = this.achievements.getProgress();
    const rows = [
      ["Total Play Time", `${st.totalPlayTime.toFixed(1)}s`],
      ["Total Score", String(st.totalScore)],
      ["Highest Level Score", String(st.highestLevelScore)],
      ["Levels Completed", String(st.levelsCompleted)],
      ["Heat Sources Detected", String(st.heatSourcesDetected)],
      ["Power-Ups Collected", String(st.powerUpsCollected)],
      ["Total Collisions", String(st.totalCollisions)],
      ["Total Rig Damage", `${Math.round(st.totalDamage)}%`],
      ["Achievements", `${ach.unlocked} / ${ach.total}`],
    ];
    list.innerHTML = rows
      .map(
        ([label, val]) =>
          `<div class="ach-card"><div class="ach-name">${label}: ${val}</div></div>`
      )
      .join("");
  }

  _syncAudioUI() {
    const s = this.audio.settings;
    if (this.ui.audioMasterEl) this.ui.audioMasterEl.value = String(s.masterVolume);
    if (this.ui.audioMusicEl) this.ui.audioMusicEl.value = String(s.musicVolume);
    if (this.ui.audioSfxEl) this.ui.audioSfxEl.value = String(s.sfxVolume);
    if (this.ui.audioMuteEl) this.ui.audioMuteEl.checked = s.muted;
    if (this.ui.audioMusicOnEl) this.ui.audioMusicOnEl.checked = s.musicEnabled;
    if (this.ui.audioSfxOnEl) this.ui.audioSfxOnEl.checked = s.sfxEnabled;
  }

  _renderAchievements() {
    if (this.ui.achievementsProgressEl) {
      const prog = this.achievements.getProgress();
      this.ui.achievementsProgressEl.textContent = `${prog.unlocked} / ${prog.total} Unlocked`;
    }
    const list = this.ui.achievementsListEl;
    if (!list) return;
    list.innerHTML = "";
    for (const ach of ACHIEVEMENTS) {
      const unlocked = this.achievements.isUnlocked(ach.id);
      const card = document.createElement("div");
      card.className = `ach-card ${unlocked ? "unlocked" : "locked"}`;
      card.innerHTML = `
        <div class="ach-name">${unlocked ? "★" : "🔒"} ${ach.name}</div>
        <div class="ach-desc">${ach.description}</div>
      `;
      list.appendChild(card);
    }
  }
}

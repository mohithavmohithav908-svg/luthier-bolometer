const AUDIO_STORAGE_KEY = "luthier_bolometer_audio_v1";

/**
 * Web Audio API sound effects and procedural acoustic-workshop background music.
 * Respects browser autoplay policies and persists preferences in localStorage.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.musicInterval = null;
    this.musicPlaying = false;
    this.musicPaused = false;
    this.noteIndex = 0;
    this.lastFootstepTime = 0;

    this.settings = {
      masterVolume: 0.7,
      musicVolume: 0.5,
      sfxVolume: 0.8,
      muted: false,
      musicEnabled: true,
      sfxEnabled: true,
    };

    this.loadSettings();
  }

  loadSettings() {
    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.masterVolume === "number") {
        this.settings.masterVolume = Math.min(1, Math.max(0, data.masterVolume));
      }
      if (typeof data.musicVolume === "number") {
        this.settings.musicVolume = Math.min(1, Math.max(0, data.musicVolume));
      }
      if (typeof data.sfxVolume === "number") {
        this.settings.sfxVolume = Math.min(1, Math.max(0, data.sfxVolume));
      }
      if (typeof data.muted === "boolean") this.settings.muted = data.muted;
      if (typeof data.musicEnabled === "boolean") this.settings.musicEnabled = data.musicEnabled;
      if (typeof data.sfxEnabled === "boolean") this.settings.sfxEnabled = data.sfxEnabled;
    } catch {
      // Safely ignore corrupted localStorage data
    }
  }

  saveSettings() {
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    this._applyGains();
    return true;
  }

  unlock() {
    this._ensureContext();
  }

  _applyGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    const music = this.settings.musicEnabled ? this.settings.musicVolume : 0;
    const sfx = this.settings.sfxEnabled ? this.settings.sfxVolume : 0;

    this.masterGain.gain.setValueAtTime(master, now);
    this.musicGain.gain.setValueAtTime(music * 0.25, now);
    this.sfxGain.gain.setValueAtTime(sfx * 0.45, now);
  }

  updateSettings(partial) {
    Object.assign(this.settings, partial);
    this.saveSettings();
    this._applyGains();
    if (!this.settings.musicEnabled) {
      this.stopMusic();
    }
  }

  startMusic() {
    if (!this._ensureContext() || !this.settings.musicEnabled) return;
    if (this.musicPlaying && !this.musicPaused) return;

    this.stopMusic();
    this.musicPlaying = true;
    this.musicPaused = false;

    // Gentle acoustic-inspired arpeggio (D minor / A minor workshop ambience)
    const notes = [293.66, 349.23, 440.0, 349.23, 261.63, 329.63, 392.0, 329.63];
    const playStep = () => {
      if (!this.musicPlaying || this.musicPaused || !this.ctx || !this.settings.musicEnabled) {
        return;
      }
      const freq = notes[this.noteIndex % notes.length];
      this.noteIndex += 1;
      this._playTone(freq, 0.45, "triangle", this.musicGain, 0.22);
    };

    playStep();
    this.musicInterval = window.setInterval(playStep, 600);
  }

  pauseMusic() {
    this.musicPaused = true;
  }

  resumeMusic() {
    if (!this.musicPlaying) {
      this.startMusic();
      return;
    }
    this.musicPaused = false;
  }

  stopMusic() {
    this.musicPlaying = false;
    this.musicPaused = false;
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  _playTone(freq, duration, type, destNode, peak = 0.3, delay = 0) {
    if (!this.ctx || !destNode) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(destNode);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playSfx(fn) {
    if (!this.settings.sfxEnabled || this.settings.muted) return;
    if (!this._ensureContext()) return;
    fn();
  }

  playClick() {
    this._playSfx(() => this._playTone(520, 0.07, "sine", this.sfxGain, 0.25));
  }

  playFootstep() {
    const now = performance.now();
    if (now - this.lastFootstepTime < 260) return;
    this.lastFootstepTime = now;
    this._playSfx(() => this._playTone(130, 0.05, "triangle", this.sfxGain, 0.1));
  }

  playScanStart() {
    this._playSfx(() => this._playTone(660, 0.12, "sine", this.sfxGain, 0.2));
  }

  playDetect() {
    this._playSfx(() => {
      this._playTone(587.33, 0.14, "triangle", this.sfxGain, 0.3, 0);
      this._playTone(880.0, 0.22, "triangle", this.sfxGain, 0.32, 0.09);
    });
  }

  playCollision() {
    this._playSfx(() => this._playTone(110, 0.16, "sawtooth", this.sfxGain, 0.28));
  }

  playPowerUp() {
    this._playSfx(() => {
      this._playTone(523.25, 0.1, "sine", this.sfxGain, 0.25, 0);
      this._playTone(659.25, 0.12, "sine", this.sfxGain, 0.25, 0.07);
      this._playTone(783.99, 0.18, "sine", this.sfxGain, 0.28, 0.14);
    });
  }

  playLevelComplete() {
    this._playSfx(() => {
      this._playTone(440, 0.14, "triangle", this.sfxGain, 0.3, 0);
      this._playTone(554.37, 0.14, "triangle", this.sfxGain, 0.3, 0.12);
      this._playTone(659.25, 0.28, "triangle", this.sfxGain, 0.35, 0.24);
    });
  }

  playGameOver() {
    this._playSfx(() => {
      this._playTone(293.66, 0.18, "sawtooth", this.sfxGain, 0.25, 0);
      this._playTone(220.0, 0.32, "sawtooth", this.sfxGain, 0.25, 0.16);
    });
  }

  playAchievement() {
    this._playSfx(() => {
      this._playTone(659.25, 0.12, "sine", this.sfxGain, 0.28, 0);
      this._playTone(987.77, 0.24, "sine", this.sfxGain, 0.32, 0.1);
    });
  }
}

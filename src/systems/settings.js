const SETTINGS_STORAGE_KEY = "luthier_bolometer_settings_v1";

export const DEFAULT_SETTINGS = {
  graphicsQuality: "HIGH", // LOW | MEDIUM | HIGH
  particles: true,
  screenShake: true,
  notifications: true,
  touchVisibility: "AUTO", // AUTO | ALWAYS | HIDDEN
  reducedMotion: false,
  highContrast: false,
  textSize: "NORMAL", // NORMAL | LARGE
};

/**
 * Centralized settings manager with localStorage persistence.
 */
export class SettingsManager {
  constructor() {
    this.settings = { ...DEFAULT_SETTINGS };
    this.load();
  }

  load() {
    this.settings = { ...DEFAULT_SETTINGS };
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (["LOW", "MEDIUM", "HIGH"].includes(data.graphicsQuality)) {
        this.settings.graphicsQuality = data.graphicsQuality;
      }
      if (typeof data.particles === "boolean") this.settings.particles = data.particles;
      if (typeof data.screenShake === "boolean") this.settings.screenShake = data.screenShake;
      if (typeof data.notifications === "boolean") this.settings.notifications = data.notifications;
      if (["AUTO", "ALWAYS", "HIDDEN"].includes(data.touchVisibility)) {
        this.settings.touchVisibility = data.touchVisibility;
      }
      if (typeof data.reducedMotion === "boolean") this.settings.reducedMotion = data.reducedMotion;
      if (typeof data.highContrast === "boolean") this.settings.highContrast = data.highContrast;
      if (["NORMAL", "LARGE"].includes(data.textSize)) {
        this.settings.textSize = data.textSize;
      }
    } catch {
      // Safely ignore corrupted localStorage data
    }
  }

  save() {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
  }

  update(partial) {
    Object.assign(this.settings, partial);
    this.save();
  }
}

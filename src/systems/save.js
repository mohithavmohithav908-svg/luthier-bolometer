const SAVE_STORAGE_KEY = "luthier_bolometer_save_v1";
const SAVE_VERSION = 1;

export const DEFAULT_STATS = {
  totalPlayTime: 0,
  totalScore: 0,
  levelsCompleted: 0,
  heatSourcesDetected: 0,
  powerUpsCollected: 0,
  totalCollisions: 0,
  totalDamage: 0,
  highestLevelScore: 0,
  completedAttempts: 0,
};

/**
 * Centralized versioned save manager for player statistics and campaign snapshots.
 */
export class SaveManager {
  constructor() {
    this.stats = { ...DEFAULT_STATS };
    this.load();
  }

  load() {
    this.stats = { ...DEFAULT_STATS };
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || data.version !== SAVE_VERSION) {
        return null;
      }
      if (data.stats && typeof data.stats === "object") {
        for (const key of Object.keys(DEFAULT_STATS)) {
          if (typeof data.stats[key] === "number" && Number.isFinite(data.stats[key]) && data.stats[key] >= 0) {
            this.stats[key] = data.stats[key];
          }
        }
      }
      return data;
    } catch {
      return null;
    }
  }

  save(extra = {}) {
    try {
      const payload = {
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
        stats: { ...this.stats },
        ...extra,
      };
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }
}

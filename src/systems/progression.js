const STORAGE_KEY = "luthier_bolometer_progress_v1";

/**
 * Manages level unlocking and completion persistence via localStorage.
 */
export class ProgressionManager {
  constructor(maxLevel = 2) {
    this.maxLevel = maxLevel;
    this.unlockedLevels = new Set([1]);
    this.completedLevels = new Set();
    this.load();
  }

  load() {
    this.unlockedLevels = new Set([1]);
    this.completedLevels = new Set();

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;

      const data = JSON.parse(raw);
      if (Array.isArray(data.unlocked)) {
        for (const lvl of data.unlocked) {
          if (Number.isInteger(lvl) && lvl >= 1 && lvl <= this.maxLevel) {
            this.unlockedLevels.add(lvl);
          }
        }
      }
      if (Array.isArray(data.completed)) {
        for (const lvl of data.completed) {
          if (Number.isInteger(lvl) && lvl >= 1 && lvl <= this.maxLevel) {
            this.completedLevels.add(lvl);
          }
        }
      }
    } catch {
      // Safely ignore corrupted localStorage data and fall back to defaults
    }
  }

  save() {
    try {
      const payload = {
        unlocked: Array.from(this.unlockedLevels).sort((a, b) => a - b),
        completed: Array.from(this.completedLevels).sort((a, b) => a - b),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  isUnlocked(levelNumber) {
    return this.unlockedLevels.has(levelNumber);
  }

  isCompleted(levelNumber) {
    return this.completedLevels.has(levelNumber);
  }

  completeLevel(levelNumber) {
    if (levelNumber >= 1 && levelNumber <= this.maxLevel) {
      this.completedLevels.add(levelNumber);
      if (levelNumber + 1 <= this.maxLevel) {
        this.unlockedLevels.add(levelNumber + 1);
      }
      this.save();
    }
  }
}

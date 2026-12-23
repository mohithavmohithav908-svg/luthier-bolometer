const ACHIEVEMENT_STORAGE_KEY = "luthier_bolometer_achievements_v1";

export const ACHIEVEMENTS = [
  {
    id: "FIRST_DETECTION",
    name: "First Detection",
    description: "Detect your first heat source.",
  },
  {
    id: "THERMAL_EXPLORER",
    name: "Thermal Explorer",
    description: "Detect all heat sources in Level 1.",
  },
  {
    id: "ADVANCED_TECHNICIAN",
    name: "Advanced Technician",
    description: "Complete Level 2.",
  },
  {
    id: "CAREFUL_OPERATOR",
    name: "Careful Operator",
    description: "Complete a level without taking damage.",
  },
  {
    id: "COLLECTOR",
    name: "Collector",
    description: "Collect your first power-up.",
  },
  {
    id: "ENERGY_SAVER",
    name: "Energy Saver",
    description: "Complete a level without exhausting scanning energy.",
  },
  {
    id: "SPEED_TECHNICIAN",
    name: "Speed Technician",
    description: "Complete a level within the target time.",
  },
  {
    id: "MASTER_BOLOMETER",
    name: "Master Bolometer",
    description: "Complete both Level 1 and Level 2.",
  },
];

/**
 * Manages achievement unlocking and localStorage persistence.
 */
export class AchievementManager {
  constructor() {
    this.unlocked = new Set();
    this.load();
  }

  load() {
    this.unlocked = new Set();
    try {
      const raw = window.localStorage.getItem(ACHIEVEMENT_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        const validIds = new Set(ACHIEVEMENTS.map((a) => a.id));
        for (const id of data) {
          if (typeof id === "string" && validIds.has(id)) {
            this.unlocked.add(id);
          }
        }
      }
    } catch {
      // Safely ignore corrupted localStorage data
    }
  }

  save() {
    try {
      window.localStorage.setItem(
        ACHIEVEMENT_STORAGE_KEY,
        JSON.stringify(Array.from(this.unlocked))
      );
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  unlock(id) {
    if (this.unlocked.has(id)) return false;
    const exists = ACHIEVEMENTS.some((a) => a.id === id);
    if (!exists) return false;
    this.unlocked.add(id);
    this.save();
    return true;
  }

  getProgress() {
    return {
      unlocked: this.unlocked.size,
      total: ACHIEVEMENTS.length,
    };
  }
}

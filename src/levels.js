/**
 * Declarative level configurations, heat source types, and difficulty settings
 * for Luthier Bolometer.
 */

export const HEAT_SOURCE_TYPES = {
  WEAK: {
    type: "WEAK",
    label: "Weak Thermal Leak",
    intensity: 0.65,
    scanSpeed: 0.85,
    scoreReward: 100,
    glowColor: "rgba(255, 190, 102, 0.7)",
  },
  MEDIUM: {
    type: "MEDIUM",
    label: "Medium Resonance Spot",
    intensity: 0.85,
    scanSpeed: 1.15,
    scoreReward: 150,
    glowColor: "rgba(255, 136, 48, 0.8)",
  },
  STRONG: {
    type: "STRONG",
    label: "Strong Kiln Core",
    intensity: 1.0,
    scanSpeed: 1.45,
    scoreReward: 200,
    glowColor: "rgba(255, 86, 48, 0.9)",
  },
};

export const POWERUP_TYPES = {
  ENERGY_CELL: {
    type: "ENERGY_CELL",
    label: "Energy Cell",
    color: "#7ec8e3",
    symbol: "E",
    amount: 40,
  },
  REPAIR_KIT: {
    type: "REPAIR_KIT",
    label: "Repair Kit",
    color: "#9be07b",
    symbol: "+",
    amount: 30,
  },
  THERMAL_STABILIZER: {
    type: "THERMAL_STABILIZER",
    label: "Thermal Stabilizer",
    color: "#ffd166",
    symbol: "T",
    duration: 8.0,
  },
  SCANNER_BOOSTER: {
    type: "SCANNER_BOOSTER",
    label: "Scanner Booster",
    color: "#ff9f43",
    symbol: "S",
    duration: 8.0,
  },
};

function createPowerUp(x, y, typeConfig) {
  return {
    x,
    y,
    radius: 13,
    collected: false,
    ...typeConfig,
  };
}

export const DIFFICULTY_SETTINGS = {
  EASY: {
    id: "EASY",
    label: "EASY",
    description: "Relaxed scanning, extra time, faster energy regen, and lower damage.",
    scanSensitivity: 1.25,
    energyDrainMultiplier: 0.75,
    energyRegenMultiplier: 1.3,
    damageMultiplier: 0.5,
    tempAmplitudeMultiplier: 0.75,
    timeMultiplier: 1.15,
  },
  NORMAL: {
    id: "NORMAL",
    label: "NORMAL",
    description: "Balanced workshop conditions and standard bolometer calibration.",
    scanSensitivity: 1.0,
    energyDrainMultiplier: 1.0,
    energyRegenMultiplier: 1.0,
    damageMultiplier: 1.0,
    tempAmplitudeMultiplier: 1.0,
    timeMultiplier: 1.0,
  },
  HARD: {
    id: "HARD",
    label: "HARD",
    description: "Tighter timer and energy budget, stronger temp swings, and higher damage.",
    scanSensitivity: 0.85,
    energyDrainMultiplier: 1.2,
    energyRegenMultiplier: 0.85,
    damageMultiplier: 1.35,
    tempAmplitudeMultiplier: 1.2,
    timeMultiplier: 0.88,
  },
};

function createHeatSource(x, y, typeConfig) {
  return {
    x,
    y,
    radius: 16,
    progress: 0,
    detected: false,
    pulse: 0,
    ...typeConfig,
  };
}

export function getLevelConfig(levelNumber, width, height) {
  const w = Math.max(320, width);
  const h = Math.max(240, height);
  const padX = Math.max(80, w * 0.16);
  const padY = Math.max(70, h * 0.18);
  const innerW = Math.max(200, w - padX * 2);
  const innerH = Math.max(160, h - padY * 2);

  if (levelNumber === 2) {
    return {
      number: 2,
      name: "Active Kiln Bench",
      timer: 75.0,
      baseTemp: 25.5,
      tempAmplitude: 7.5,
      tempSpeed: 0.65,
      theme: {
        benchTop: "#251d24",
        benchMid: "#33262e",
        benchBottom: "#171217",
        fretColor: "rgba(255, 168, 76, 0.12)",
        borderColor: "rgba(255, 140, 66, 0.45)",
        obstacleFill: "#1d1922",
        obstacleStroke: "#a87954",
        rosetteColor: "rgba(255, 168, 76, 0.14)",
      },
      heatSources: [
        createHeatSource(padX + innerW * 0.12, padY + innerH * 0.78, HEAT_SOURCE_TYPES.WEAK),
        createHeatSource(padX + innerW * 0.48, padY + innerH * 0.14, HEAT_SOURCE_TYPES.MEDIUM),
        createHeatSource(padX + innerW * 0.88, padY + innerH * 0.22, HEAT_SOURCE_TYPES.STRONG),
        createHeatSource(padX + innerW * 0.82, padY + innerH * 0.8, HEAT_SOURCE_TYPES.MEDIUM),
      ],
      obstacles: [
        { x: w * 0.22, y: h * 0.34, width: 30, height: 96, label: "Soundboard Jig", hitFlash: 0 },
        { x: w * 0.46, y: h * 0.28, width: 88, height: 26, label: "Kiln Baffle", hitFlash: 0 },
        { x: w * 0.68, y: h * 0.56, width: 30, height: 90, label: "Tension Rack", hitFlash: 0 },
        { x: w * 0.36, y: h * 0.72, width: 92, height: 24, label: "Fret Press", hitFlash: 0 },
      ],
      dynamicObstacles: [
        {
          x: w * 0.32,
          y: h * 0.5,
          width: 48,
          height: 22,
          vx: 85,
          vy: 0,
          minX: w * 0.26,
          maxX: w * 0.58,
          minY: h * 0.5,
          maxY: h * 0.5,
          label: "Tension Cart",
          hitFlash: 0,
        },
        {
          x: w * 0.74,
          y: h * 0.3,
          width: 24,
          height: 46,
          vx: 0,
          vy: 75,
          minX: w * 0.74,
          maxX: w * 0.74,
          minY: h * 0.22,
          maxY: h * 0.52,
          label: "String Shuttle",
          hitFlash: 0,
        },
      ],
      hazards: [
        { x: w * 0.2, y: h * 0.72, radius: 44, type: "HOT_SURFACE", label: "Hot Kiln Plate" },
        { x: w * 0.56, y: h * 0.22, radius: 46, type: "ELECTRICAL", label: "Electrical Interference" },
        { x: w * 0.78, y: h * 0.72, radius: 48, type: "STEAM", label: "Steam Vent" },
      ],
      powerUps: [
        createPowerUp(w * 0.14, h * 0.24, POWERUP_TYPES.ENERGY_CELL),
        createPowerUp(w * 0.88, h * 0.48, POWERUP_TYPES.REPAIR_KIT),
        createPowerUp(w * 0.5, h * 0.84, POWERUP_TYPES.THERMAL_STABILIZER),
        createPowerUp(w * 0.62, h * 0.16, POWERUP_TYPES.SCANNER_BOOSTER),
      ],
      objectives: [
        { id: "DETECT_ALL", label: "Map all 4 heat sources", required: true, bonus: 0 },
        { id: "COLLECT_POWERUP", label: "Collect 1 power-up", required: false, bonus: 50 },
        { id: "TARGET_TIME", label: "Finish within 45s", required: false, bonus: 100, targetTime: 45 },
      ],
    };
  }

  return {
    number: 1,
    name: "Calm Workshop",
    timer: 60.0,
    baseTemp: 22.0,
    tempAmplitude: 4.5,
    tempSpeed: 0.4,
    theme: {
      benchTop: "#3b281c",
      benchMid: "#4a3222",
      benchBottom: "#2b1d14",
      fretColor: "rgba(229, 154, 60, 0.08)",
      borderColor: "rgba(229, 154, 60, 0.35)",
      obstacleFill: "#2b1d14",
      obstacleStroke: "#8b6343",
      rosetteColor: "rgba(229, 154, 60, 0.09)",
    },
    heatSources: [
      createHeatSource(padX + innerW * 0.15, padY + innerH * 0.2, HEAT_SOURCE_TYPES.STRONG),
      createHeatSource(padX + innerW * 0.85, padY + innerH * 0.25, HEAT_SOURCE_TYPES.MEDIUM),
      createHeatSource(padX + innerW * 0.55, padY + innerH * 0.82, HEAT_SOURCE_TYPES.WEAK),
    ],
    obstacles: [
      { x: w * 0.28, y: h * 0.24, width: 78, height: 28, label: "Brace", hitFlash: 0 },
      { x: w * 0.64, y: h * 0.42, width: 32, height: 92, label: "Clamp", hitFlash: 0 },
      { x: w * 0.34, y: h * 0.66, width: 96, height: 26, label: "Bridge", hitFlash: 0 },
    ],
    dynamicObstacles: [
      {
        x: w * 0.46,
        y: h * 0.38,
        width: 44,
        height: 22,
        vx: 65,
        vy: 0,
        minX: w * 0.38,
        maxX: w * 0.58,
        minY: h * 0.38,
        maxY: h * 0.38,
        label: "Bench Cart",
        hitFlash: 0,
      },
    ],
    hazards: [
      { x: w * 0.22, y: h * 0.56, radius: 42, type: "STEAM", label: "Dust Cloud" },
      { x: w * 0.76, y: h * 0.32, radius: 42, type: "HOT_SURFACE", label: "Warm Glue Pot" },
    ],
    powerUps: [
      createPowerUp(w * 0.16, h * 0.32, POWERUP_TYPES.ENERGY_CELL),
      createPowerUp(w * 0.82, h * 0.66, POWERUP_TYPES.REPAIR_KIT),
      createPowerUp(w * 0.5, h * 0.2, POWERUP_TYPES.SCANNER_BOOSTER),
    ],
    objectives: [
      { id: "DETECT_ALL", label: "Map all 3 heat sources", required: true, bonus: 0 },
      { id: "NO_DAMAGE", label: "No rig damage taken", required: false, bonus: 75 },
      { id: "TARGET_TIME", label: "Finish within 35s", required: false, bonus: 100, targetTime: 35 },
    ],
  };
}

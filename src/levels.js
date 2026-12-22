/**
 * Declarative level configurations for Luthier Bolometer.
 * Keeps Level 1 and Level 2 environments, obstacles, and heat sources separate.
 */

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
        { x: padX + innerW * 0.12, y: padY + innerH * 0.78, radius: 16, progress: 0, detected: false, pulse: 0 },
        { x: padX + innerW * 0.48, y: padY + innerH * 0.14, radius: 16, progress: 0, detected: false, pulse: 0 },
        { x: padX + innerW * 0.88, y: padY + innerH * 0.22, radius: 16, progress: 0, detected: false, pulse: 0 },
        { x: padX + innerW * 0.82, y: padY + innerH * 0.8, radius: 16, progress: 0, detected: false, pulse: 0 },
      ],
      obstacles: [
        { x: w * 0.22, y: h * 0.34, width: 30, height: 96, label: "Soundboard Jig", hitFlash: 0 },
        { x: w * 0.46, y: h * 0.28, width: 88, height: 26, label: "Kiln Baffle", hitFlash: 0 },
        { x: w * 0.68, y: h * 0.56, width: 30, height: 90, label: "Tension Rack", hitFlash: 0 },
        { x: w * 0.36, y: h * 0.72, width: 92, height: 24, label: "Fret Press", hitFlash: 0 },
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
      { x: padX + innerW * 0.15, y: padY + innerH * 0.2, radius: 16, progress: 0, detected: false, pulse: 0 },
      { x: padX + innerW * 0.85, y: padY + innerH * 0.25, radius: 16, progress: 0, detected: false, pulse: 0 },
      { x: padX + innerW * 0.55, y: padY + innerH * 0.82, radius: 16, progress: 0, detected: false, pulse: 0 },
    ],
    obstacles: [
      { x: w * 0.28, y: h * 0.24, width: 78, height: 28, label: "Brace", hitFlash: 0 },
      { x: w * 0.64, y: h * 0.42, width: 32, height: 92, label: "Clamp", hitFlash: 0 },
      { x: w * 0.34, y: h * 0.66, width: 96, height: 26, label: "Bridge", hitFlash: 0 },
    ],
  };
}

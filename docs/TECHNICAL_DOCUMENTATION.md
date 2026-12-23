# Technical Documentation — Luthier Bolometer (G1186)

## Architecture
- **Entry Point (`src/main.js`):** Initializes `<canvas>` with capped high-DPI scaling (`dpr <= 2`), binds `resize`, and runs the `requestAnimationFrame` loop.
- **Game Controller (`src/game.js`):** Owns `GAME_STATES`, `update(dt)`, `render(ctx)`, input handling, and UI synchronization.
- **Level Data (`src/levels.js`):** Declarative configurations for Level 1, Level 2, `HEAT_SOURCE_TYPES`, `POWERUP_TYPES`, and `DIFFICULTY_SETTINGS`.
- **Systems (`src/systems/`):**
  - `collision.js`: Circle-vs-AABB resolution and Liang-Barsky segment-vs-AABB line-of-sight blocking.
  - `thermal.js`: `ThermalCycle` (`COOL`, `NORMAL`, `HOT`).
  - `progression.js`: Level unlocking and completion persistence.
  - `achievements.js`: 8 achievements with `localStorage` persistence.
  - `audio.js`: Procedural Web Audio API music and SFX.
  - `settings.js`: Graphics, controls, and accessibility preferences.
  - `save.js`: Versioned player statistics and manual save/load.

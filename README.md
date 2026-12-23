# Luthier Bolometer (G1186)

A 2D acoustic workshop strategy game built with **HTML5 Canvas**, **CSS**, and **vanilla JavaScript**.

## Project Overview
Players operate a mobile soundboard-fret bolometer rig across acoustic luthier workshop benches. The goal is to aim radiant thermal sensors toward hidden heat sources, map their thermal signatures, and complete each bench before the timer expires or the rig's condition is depleted by obstacles and environmental hazards.

## Game Objectives
- Locate and map all hidden heat sources in each workshop level.
- Complete optional mission objectives (no damage, power-up collection, target time) for bonus points.
- Unlock Level 2 by completing Level 1.

## Key Features
- **Two Playable Levels:** *Calm Workshop* (Level 1) and *Active Kiln Bench* (Level 2).
- **Thermal Scanning & Energy:** Hold to scan with limited energy, regeneration delay, and live signal-strength feedback.
- **Heat Source Variety:** *Weak Thermal Leak* (+100), *Medium Resonance Spot* (+150), and *Strong Kiln Core* (+200).
- **Temperature Cycle:** Dynamic `COOL`, `NORMAL`, and `HOT` states affecting scanning speed and bench atmosphere.
- **Obstacles & Hazards:** Static workshop obstacles, moving dynamic carts, *Hot Surface*, *Electrical Interference*, and *Steam/Dust* zones.
- **Power-Ups:** *Energy Cell*, *Repair Kit*, *Thermal Stabilizer*, and *Scanner Booster*.
- **Achievements & Stats:** 8 unlockable achievements, mission objectives, and persistent player statistics.
- **Audio & Settings:** Procedural Web Audio API music/SFX, volume/mute controls, graphics/accessibility settings, and mobile touch controls.

## Technologies Used
- HTML5 Canvas 2D API
- CSS3 (Responsive Grid/Flexbox, `prefers-reduced-motion`, High Contrast)
- Vanilla JavaScript (ES6 Modules)
- Web Audio API & `localStorage`

## Project Folder Structure
```text
sample/
├── index.html
├── README.md
├── .gitignore
├── styles/
│   └── main.css
├── docs/
│   ├── GAME_DESIGN.md
│   ├── TECHNICAL_DOCUMENTATION.md
│   ├── TESTING_REPORT.md
│   └── CHANGELOG.md
└── src/
    ├── main.js
    ├── game.js
    ├── levels.js
    └── systems/
        ├── achievements.js
        ├── audio.js
        ├── collision.js
        ├── progression.js
        ├── save.js
        ├── settings.js
        └── thermal.js
```

## Installation & Setup
No build tools or external dependencies are required. Serve the root folder over any static HTTP server:
```powershell
python -m http.server 8000
```
Then open `http://localhost:8000` in Chrome, Edge, or Firefox.

## How to Run in VS Code
1. Open the project folder in VS Code.
2. Install/use **Live Server** (or open the integrated terminal and run `python -m http.server 8000`).
3. Open `http://localhost:8000` in your browser.

## Game Controls
- **Move Rig:** `W A S D` or `Arrow Keys` (or on-screen D-pad on touch devices)
- **Aim Sensor:** Mouse cursor (or touch/drag on mobile)
- **Scan:** Hold `Left Mouse Button` (or `SCAN` button on touch devices)
- **Pause / Resume:** `Esc` or **Pause** button
- **Instant Restart:** `R`

## Level Descriptions
- **Level 1 – Calm Workshop:** 3 heat sources, 3 static obstacles, 1 moving bench cart, Dust Cloud, and Warm Glue Pot hazards.
- **Level 2 – Active Kiln Bench:** 4 heat sources, 4 static obstacles, 2 moving carts, Hot Kiln Plate, Electrical Interference, and Steam Vent hazards.

## Difficulty Settings
- **EASY:** `1.25x` scan sensitivity, `1.15x` time, `0.75x` energy drain, `1.3x` energy regen, `0.5x` damage.
- **NORMAL:** `1.0x` balanced baseline across all parameters.
- **HARD:** `0.85x` scan sensitivity, `0.88x` time, `1.2x` energy drain, `0.85x` energy regen, `1.35x` damage.

## Scoring & Achievements
- Heat sources award `100`, `150`, or `200` points; optional objectives award `+50` to `+100` bonus points.
- 8 achievements are tracked and unlocked automatically in `localStorage`.

## Save System Details
Progression (`luthier_bolometer_progress_v1`), achievements (`luthier_bolometer_achievements_v1`), audio (`luthier_bolometer_audio_v1`), settings (`luthier_bolometer_settings_v1`), and statistics (`luthier_bolometer_save_v1`) are stored locally in `localStorage` with safe JSON fallbacks.

## Screenshots
*(Add gameplay screenshots here after deployment.)*

## Future Improvements
- Additional workshop levels and custom bench layouts.
- Online leaderboard integration.

## Author & Credits
Developed as **Luthier Bolometer (G1186)** using HTML5 Canvas, CSS, and vanilla JavaScript.

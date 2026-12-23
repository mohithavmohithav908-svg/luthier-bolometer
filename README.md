# Luthier Bolometer

A 2D acoustic workshop strategy game built with HTML5 Canvas, CSS, and vanilla JavaScript.

## Gameplay
Operate a soundboard-fret bolometer rig across acoustic workshop benches. Aim your radiant thermal sensor toward hidden heat sources (`Weak`, `Medium`, and `Strong`) and map them before the timer expires or your rig's condition is depleted by obstacles and environmental hazards.

## Controls
- **Move Rig:** `W A S D` or `Arrow Keys` (or on-screen D-pad on touch devices)
- **Aim Sensor:** Mouse cursor (or touch/drag on mobile)
- **Scan:** Hold `Left Mouse Button` (or `SCAN` button on touch devices)
- **Pause / Resume:** `Esc` or **Pause** button
- **Instant Restart:** `R`

## Running Locally
Because the game uses ES6 modules, serve the project over a local HTTP server:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser (Chrome, Edge, or Firefox).

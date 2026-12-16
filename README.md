# Bursa Drive

A first-person browser driving game inspired by the Ramat Gan Diamond Exchange district. Navigate to the marked destination and stop inside the green zone without hitting traffic.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory dist` and open http://localhost:8000. Use HTTP so the browser can load the vehicle meshes. The game runs directly from the static files in `dist/`.

## Controls

- Arrow keys or WASD to accelerate, brake and steer
- Space for the handbrake, R to change direction when stopped
- Q/E to look left or right, H to honk
- M for the route map, G for the vehicle showroom, Esc to pause
- Use the music and speaker buttons to toggle music and driving effects independently

## Assets and tests

- Run `node tests/fleet.cjs` from the repository root to check mesh indices, 36 views per car and brake lights.
- The six vehicle models are adapted from [Mint's CC0 library](https://mint.gg/free-3d-models/style/realistic/cars). Each showroom entry links to its original asset. The game uses indexed meshes and WebP textures in `dist/cars/`.
- The original music is included in `dist/groove.mp3`. To regenerate it, see `score.py` (Python, NumPy, SciPy and FFmpeg).

# Bursa Drive

A first-person browser driving game inspired by the Ramat Gan Diamond Exchange district. Navigate to the marked destination and stop inside the green zone without hitting traffic.

![Looking south on HaYetsira Street](docs/hayetsira.jpg)

![Approaching Etzel Square](docs/etzel.jpg)

The streetscape uses original procedural artwork. In `dist/architecture.js`, twelve HaYetsira frontages and eight landmarks have individual profiles. Street-level imagery was used for visual comparison only. Heights, shop signs, window layouts, landscaping and parking are illustrative. When refreshing the district extract, check the footprint anchors against the new geometry and run the driving tests.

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

## Diamond Exchange District, Ramat Gan

The starting position is on HaYetsira Street, just south of the northern roundabout. Press **M** to explore a north-up map. Drag to pan and use the wheel or + / − to zoom. Light roads are playable. Muted roads and rail lines provide context. The corner map rotates with the car. The navigation route follows the directed street graph to a stopping zone near Moshe Aviv Tower, Beit Avgad or Diamond Tower.

The graph uses a local metre projection around 34.803° E, 32.086° N. It keeps a connected set of streets and junctions, including one-way tags, roundabouts and supported turn restrictions through individual nodes. It omits service roads, disconnected roads, tunnels and private access. Building outlines come from the extract. Missing heights, carriageway widths, trees, signal timings, facades and traffic behavior are approximations for gameplay. This is not a navigation aid.

### Data and regeneration

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived database in [dist/district.js](dist/district.js) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The game uses a bundled snapshot without runtime API calls.

To refresh from a local OSM XML file, use Python 3 with Shapely 2 and NetworkX 3. The original [bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=34.796,32.078,34.810,32.092) covers the district and surrounding context. Run from the repository root.

```sh
python3 tools/extract.py district.osm
node tests/roads.cjs
node tests/drive.cjs
```

The tests check route connectivity, arrival from every directed edge, simulated steering on each mission without traffic, and traffic movement after 90 seconds. Updated OSM data can change route lengths and intersection geometry.

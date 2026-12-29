# Bursa Drive

A first-person browser driving game inspired by the Ramat Gan Diamond Exchange district. Navigate to the marked destination and stop inside the green zone without hitting traffic.

[Play Bursa Drive](https://eladheller.github.io/driving-game/)

![Starting on Bialik Street](docs/bialik.jpg)

![Driving along Abba Hillel Road](docs/abba-hillel.jpg)

![Looking south on HaYetsira Street](docs/hayetsira-webgl.jpg)

## Graphics

The WebGL 2 renderer shares geometry, lighting, signals and traffic between the windscreen and rear-view mirror. The scene uses a cached sun shadow map, procedural sky, asphalt, paving and simulated reflections. The skyline beyond the map edge is illustrative. The dashboard and map are drawn separately so they stay sharp when the world resolution changes.

The renderer reduces resolution during slow frames. The graphics button in the pause menu switches between WebGL and Canvas 2D manually. Canvas 2D is used automatically if WebGL 2 is unavailable or its context is lost. WebGL draws the same instanced tree meshes at all visible distances. This mode uses simpler buildings, shadows and mirror graphics. Hardware acceleration is recommended.

- `dist/district-art.js` generates the street furniture, texture layers and packed neighbourhood geometry.
- `dist/light.js` contains the vertex and fragment shaders.
- `dist/renderer.js` manages WebGL resources, camera views, vehicles and navigation decals.
- `node tests/drive.cjs` checks the geometry buffers and automatic quality selection alongside the driving tests.

The streetscape combines procedural models with three local AI-generated WebP texture sheets in `dist/textures/`. These depict representative facades, entrances and trees. No Street View imagery is bundled. Both renderers fall back to procedural materials if a sheet fails to decode. In `dist/architecture.js`, twelve HaYetsira frontages and selected landmarks have individual profiles. See the [street-by-street reference notes](docs/streets.md) for Google Street View comparisons and coverage limits. Heights, shop signs, window layouts, landscaping and parking are illustrative. When refreshing the district extract, check the footprint anchors against the new geometry and run the driving tests.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory dist` and open http://localhost:8000. Use HTTP so the browser can load the vehicle meshes. The game runs directly from the static files in `dist/`.

## Police pursuit

Press **C** or select **מרדף משטרתי** in the pause menu. Sport handling stays active. Lose sight of all patrols for 15 consecutive seconds to escape. A patrol within 6.5 metres can catch you after three continuous seconds below 5.8 km/h. Buildings break sight. The HUD tracks wanted level and shows both countdowns. Sirens follow the effects mute button.

Patrols route over the street network in both directions. While you remain visible, reinforcements arrive at 15-second intervals up to five units. They aim for predicted junctions and the third unit can turn across your route to block it. Hit a patrol to push it aside. Press C again to return to the first standard mission.

## Sport mode

Press **P** or choose **מצב ספורט** in the pause menu to start a fresh free drive. Accelerate up to 200 km/h and hold Space while steering to drift. On touchscreens, use the drift button with a steering arrow. Traffic collisions slow and deflect both vehicles without ending the drive. Up to 2.8 metres of clear pavement beyond the curb is accessible at reduced speed. Buildings and occupied parking spaces still block the car. The orange dashboard shows the top speed of this drive. Press P again to restart the first standard mission.

## Controls

- Arrow keys or WASD to accelerate, brake and steer
- Space for the handbrake, R to change direction when stopped
- Q/E to look left or right, H to honk
- M for the route map, G for the vehicle showroom, Esc to pause
- Use the music and speaker buttons to toggle music and driving effects independently

## Driving and traffic

Steering uses a bicycle model with speed-dependent steering limits. Throttle and brake pressure build gradually. Releasing the steering centres the wheels while preserving your direction of travel.

`dist/traffic.js` samples the lane through successive road segments, smooths it by distance travelled and sets speed from the curvature ahead. Traffic can make a U-turn along a connected bend around an island. It skips dead ends that require reversing in place. Navigation still uses the full road graph.

## Assets and tests

- Run `node tests/fleet.cjs` from the repository root to check mesh indices, 36 views per car and brake lights.
- The six vehicle models are adapted from [Mint's CC0 library](https://mint.gg/free-3d-models/style/realistic/cars). Each showroom entry links to its original asset. The game uses indexed meshes and WebP textures in `dist/cars/`.
- The original music is included in `dist/groove.mp3`. To regenerate it, see `score.py` (Python, NumPy, SciPy and FFmpeg).

## Diamond Exchange District, Ramat Gan

The starting position is on Bialik Street near Menahem Begin Road. Press **M** to explore a north-up map. Drag to pan and use the wheel or + / − to zoom. Light roads are playable. Muted roads and rail lines provide context. The corner map rotates with the car. The navigation route follows the directed street graph to a stopping zone near Moshe Aviv Tower, Beit Avgad or Diamond Tower.

The graph uses a local metre projection around 34.803° E, 32.086° N. It keeps a connected set of streets and junctions, including one-way tags, roundabouts and supported turn restrictions through individual nodes. It omits service roads, disconnected roads, tunnels and private access. Building outlines come from the extract. Missing heights, carriageway widths, trees, signal timings, facades and traffic behavior are approximations for gameplay. This is not a navigation aid.

### Map and skyline references

The dashboard and full map use the same even-odd curb polygons as the street scene. Zoom towards the pointer for lane markings, crossings, named buildings, roundabouts and the three Abba Hillel entrances. The map is cached locally. No external map tiles or photos are loaded.

- [NTA station diagram](https://www.nta.co.il/en/light-rail/red-line/abba-hillel/) and [OSM station point](https://www.openstreetmap.org/node/11133775519). Entrance locations are schematic, with clearance checked against the playable roads.
- [Gibor Sport architect](https://milosarc.com/?portfolio=gibor-sport) and [planning document](https://apps.land.gov.il/IturTabotData/takanonim/telmer/5050776.pdf) for the rounded tower and lower northern section. The 150 m planning height is a visual approximation.
- [Rogovin Tidhar](https://www.skyscrapercenter.com/building/rogobin-tidhar-tower/13651) and [Leonardo City Tower](https://www.skyscrapercenter.com/building/leonardo-city-tower/2685) for skyline heights. The upper floors, facades and roof details are original approximations.

### Data and regeneration

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived database in [dist/district.js](dist/district.js) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The game uses a bundled snapshot without runtime API calls.

To refresh from a local OSM XML file, use Python 3 with Shapely 2 and NetworkX 3. The original [bounding box](https://api.openstreetmap.org/api/0.6/map?bbox=34.796,32.078,34.810,32.092) covers the district and surrounding context. Run from the repository root.

```sh
python3 tools/extract.py district.osm
node tests/roads.cjs
node tests/drive.cjs
```

The tests check route connectivity, arrival from every directed edge, simulated steering on each mission without traffic, and roadside object clearance. They also exercise a U-turn on Harei HaGilad and measure changes in vehicle position, heading and speed over 90 seconds with cycling lights. Updated OSM data can change route lengths and intersection geometry.

# Solar System 3D

An interactive, **not-to-scale** 3D solar system built with [three.js](https://threejs.org) (r0.160), delivered as a single self-contained file — [index.html](./index.html). No build step, no dependencies to install, no asset downloads: every surface texture is drawn procedurally on a `<canvas>` at runtime.

## Running it

Open [index.html](./index.html) in any modern browser (Chrome, Edge, Firefox, Safari). It works directly from the `file://` protocol — just double-click it.

> **Requires internet on first load.** three.js is pulled from the unpkg CDN via an `<script type="importmap">`. Everything else — geometry, textures, UI — runs entirely in the page itself.

## Controls

| Input | Action |
|---|---|
| **Drag** (mouse) | Orbit the camera around the current focus (azimuth + polar angle) |
| **Wheel / `+` `-`** | Zoom in / out (clamped to a sensible min–max range) |
| **Arrows** or **WASD** | Pan the focus point relative to where the camera is looking |
| **Click a planet or the Sun** | Follow it and open its info panel; a gold selection ring appears beneath it |
| **Focus dropdown** (top bar) | Same as clicking: switch between Free view, Sun, and any planet |
| **Esc** | Leave follow mode — free view with no target |
| **R** or *Reset view* button | Restore default camera angle, distance, and centered focus |

While following a planet the camera gently drifts its azimuth with the orbital motion so the target stays framed, then eases to a close-up viewing distance on target switch.

## Scene contents

- **Sun** — emissive sphere plus two additive-blended corona sprites, and the scene's `PointLight`. A faint `AmbientLight` keeps night sides readable.
- **8 planets** (Mercury → Neptune), each with:
  - Procedural equirectangular surface texture — cratered fields for rocky worlds, wavy latitude bands for the giants, blue-green splotches and polar caps for Earth.
  - Axial tilt (Venus ~177°, Uranus rolls on its side at ~98°).
  - Saturn's rings — a `RingGeometry` laid flat around the equator.
  - Moons as child orbit pivots (Moon, Phobos/Deimos, Io/Europa/Ganymede, Titan/Enceladus, Triton — retrograde on Triton).
- **Starfield** — ~2,800 points uniformly distributed on a spherical shell around the scene.

## How it works

```
sunSystem ─ pivot (revolution) ─ group (at distance d.dist) ─ tiltGroup (axial tilt) ─ spinMesh (body)
                                                  │
                                           moon pivots (moons orbit here, not with the planet's tilt)
```

Per frame in `animate()`:

1. **Revolution** — each planet's orbit pivot rotates: `pivot.rotation.y += speed · dt`, where orbital angular speed scales as `20 / distance` so Mercury visibly outpaces Neptune.
2. **Spin** — the planet body mesh rotates about its own axis at its data-driven rate (Venus and Uranus run in reverse).
3. **Moons** — each moon pivot advances with its own per-moon speed.
4. **Pan + focus** — held arrow/WASD keys translate the focus along the camera's basis; the focus smoothly `lerp`s onto the followed body (or drifts back to origin in free view).
5. **Camera** — a spherical rig (`theta` / `phi` / `radius`) placed around the focus, with follow-mode azimuth drift and intro zoom easing on target changes.

### Data model

All celestial bodies are described in one array, `PDATA`, at the top of the script: radius, distance, orbital/spin rates, tilt, moons, and a human-readable fact sheet shown in the info panel. Adding a body is a single object-literal edit — hierarchy, picking, dropdown, and follow logic all pick it up automatically.

The camera state lives in `cam = { theta, phi, radius }` around a shared `focus` vector; `follow()` switches targets (`-1` free, `-2` Sun, otherwise the index into `planets`). Picking uses a raycast against the Sun and every planet body; drags over ~4 px are treated as orbits rather than clicks.

## Notes & caveats

- **Not to scale.** Sizes, distances, and orbital speeds are compressed so all eight planets remain visible at once — this is a demonstration of three.js scene structure, not an ephemeris tool.
- Texture resolution is 512×256 per body; surfaces are stylised representations.
- `window.__dbg` is exposed as a debug handle (used for automated headless checks); it has no effect on normal use and can be deleted if you're embedding the file elsewhere.

## License / attribution

Free to use, modify, and study for personal purposes. Built with three.js (MIT license).
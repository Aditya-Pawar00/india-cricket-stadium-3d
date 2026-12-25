# Narendra Modi Stadium · Interactive 3D & 4K Pre-Match Seat Booking

> **Pick your seat *from* the seat.** An independent, India-centric concept reimagining flat 2D cricket ticket maps as a live, hybrid **4K Photoreal + Real-Time 3D** pre-match stadium experience for **Narendra Modi Stadium, Ahmedabad (INDIA vs AUSTRALIA · 3rd T20I)**.

![4K Aerial Overview with Pixel-Aligned WebGL Hover Glow](docs/screenshots/hover.png)

## Why This Exists
Traditional cricket ticket platforms show static 2D grey box grids — fans spend ₹850 to ₹12,500 without seeing their sightline, tier height, roof obstruction, or angle to the pitch. This prototype turns pre-match booking into an interactive spatial experience:

1. **Hover any stand directly over a 4K night aerial photograph** (`101–124` Lower Tier, `201–224` Upper Tier) — transparent WebGL highlights match the exact curved block geometry without spilling onto neighbors.
2. **Click a block → no 2D popup drawer!** The camera zooms straight inside the curved bowl and spawns **140 sculpted, clickable 3D bucket chairs (`Rows A–J × 14`)** directly on the terraced steps with glowing gold beacon pins on selected seats.
3. **Sit in your seat *before* paying** — eye-level pre-match camera view overlooking the mowed emerald outfield, baked clay pitch, live countdown Jumbotrons, and **15 India & Australia players warming up**.
4. **Seamless `4K Photoreal` ↔ `Live 3D` handoff** — drag anywhere to orbit 360°, jump to **Spidercam / Bowler End / Striker View / Pitchside**, or toggle between live 3D and pixel-aligned 4K DSLR views.
5. **Demo UPI Checkout → 3D Ticket Flip → Corporate Skybox 07** — confirming a demo booking flips your ticket into a VIP Hospitality Pass and flies straight inside the glass marble lounge overlooking the stadium.

## Screenshots

| 4K Aerial Overview | Hover Price Glow (Live WebGL over 4K Photo) |
| --- | --- |
| ![Overview](docs/screenshots/overview.png) | ![Hover](docs/screenshots/hover.png) |

| Direct 3D In-Stadium Seat Picking (No Popup) | Corporate Skybox 07 (4K Interior Plate) |
| --- | --- |
| ![3D Seats](docs/screenshots/3d-seats.png) | ![VIP Skybox](docs/screenshots/vip-skybox.png) |

| Clay Reference Geometry (`?clay=1`) | → Aligned 4K Photoreal Plate |
| --- | --- |
| ![Clay](docs/screenshots/overview-clay.png) | ![Real](docs/screenshots/overview.png) |

## How the Hybrid 4K + 3D Alignment Works
Inspired by **Ode Creative's Halcyon Stadium** clay-to-photoreal plate workflow, reimagined specifically for Indian cricket pre-match seat booking:

1. Build the exact 1:1 parametric bowl in **Three.js** (`src/stadium.js`) — dual 24-sector tiers, concrete radial aisles, PTFE canopy, 360° LED floodlight halo, twin Jumbotrons, **Corporate Skybox 07** interior, and 15 articulated cricketers (`src/players.js`).
2. Render 8 exact 16:9 matte reference cameras using `?clay=1&export=1` (via `O` key or `npm run capture` in `scripts/capture-clay.mjs`).
3. Transform each clay render into a camera-locked **4K photoreal plate** stored in `public/plates/` (`overview-real.jpg`, `view-pavilion-real.jpg`, `view-club-lower-real.jpg`, `view-lower-end-real.jpg`, `view-upper-side-real.jpg`, `view-upper-end-real.jpg`, `view-partial-real.jpg`, `view-vip-real.jpg`).
4. At canonical views, the 4K photograph sits at `z-index: 1` underneath a **transparent WebGL overlay canvas** (`z-index: 2`) that renders live raycasted hover glows & outlines right on top of the photo.
5. Dragging the mouse or clicking a block swaps seamlessly to the full real-time 3D scene with `InstancedMesh` bucket chairs, procedural 2048px grass bump/roughness maps, 22-row concrete seat-mosaic textures, and GLSL Fresnel floodlight mist.

## Tech Stack
- **Three.js** (`v0.188+`) — `WebGLRenderer`, `OrbitControls`, `EffectComposer` + `UnrealBloomPass`, `InstancedMesh` raycasting, custom GLSL Fresnel shader, PMREM lighting, ACES Filmic tone mapping
- **Vite** (`v8+`) — fast ESM dev server & production bundler
- **Vanilla JS / CSS / HTML** — zero framework overhead

## Local Setup

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5173/** in Chrome, Edge, or Brave.

### Helpful URL Flags & Shortcuts
- `?dev=1` — reveal developer controls (`Clay Mode`, `Save PNG (P)`, `Export All (O)`)
- `?clay=1` — open directly in matte architectural clay mode (exact reference geometry)
- `P` — save current frame as PNG
- `O` — export all 8 canonical 16:9 clay reference shots
- `npm run build` — build production bundle into `dist/`
- `npm run capture` — headless Chrome/Edge CDP capture of all 8 clay shots (`scripts/capture-clay.mjs`)

## Project Structure
```text
├── public/plates/          # 8 pixel-aligned 4K photoreal plates (auto-loaded)
├── docs/screenshots/       # Showcase screenshots for this README
├── clay/                   # 8 exported 16:9 ?clay reference PNGs
├── scripts/
│   └── capture-clay.mjs    # Zero-dep headless Edge/Chrome CDP screenshotter
├── src/
│   ├── config.js           # Dimensions, 48 sections, INR price bands
│   ├── cameraViews.js      # Canonical 16:9 cameras & match preview cams
│   ├── textures.js         # Procedural 2048px turf, seat mosaic, LEDs, Jumbotrons
│   ├── stadium.js          # Dual-tier bowl, roof, Skybox 07, 3D clickable seats
│   ├── players.js          # 15 articulated India/Australia cricketers & umpires
│   ├── matchSim.js         # Pre-match warmup choreography & countdown timer
│   ├── styles.css          # Dark editorial glass UI & bottom dock
│   └── main.js             # Renderer, hybrid plate overlay, raycasting, UPI flow
└── HIGGSFIELD_NANO_BANANA_PROMPTS.md
```

## Disclaimer
This is an **independent concept demo** built for portfolio and educational purposes. Seat availability, pricing, countdown timer, crowd density, and UPI/RuPay checkout are **simulated** — no real tickets or payments are processed. Not affiliated with BCCI, Cricket Australia, ICC, or Narendra Modi Stadium.

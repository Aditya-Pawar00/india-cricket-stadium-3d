// Main Real-Time 4K WebGL Engine + Halcyon-style Hybrid Photoreal Plate Integrator
// Narendra Modi Stadium, Ahmedabad · INDIA vs AUSTRALIA · 3rd T20I

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  STADIUM,
  PRICE_BANDS,
  PRICE_BAND_ORDER,
  buildSectionsMetadata,
  bowlPoint,
  mulberry32,
  formatINR,
} from './config.js';
import { CAMERA_VIEWS, CLAY_EXPORT_ORDER, MATCH_CAMS } from './cameraViews.js';
import { createLedRibbonController, createJumbotronController } from './textures.js';
import { buildStadium } from './stadium.js';
import { buildCricketFieldActors } from './players.js';
import { createMatchSimulation } from './matchSim.js';

// =========================================================================
// URL FLAGS (?clay or ?export=1 for clean unobstructed 16:9 reference shots)
// =========================================================================
const urlParams = new URLSearchParams(window.location.search);
let isClayMode = urlParams.has('clay');
const isExportMode = urlParams.has('export');
const isDevMode = urlParams.has('dev');
if (isClayMode) document.body.classList.add('clay-mode');
if (isExportMode) document.body.classList.add('clay-export');
if (isDevMode) document.body.classList.add('dev-mode');

// =========================================================================
// THREE.JS RENDERER (4K-ready crisp DPR + ACES Filmic Tone Mapping + Shadows)
// =========================================================================
const canvas = document.getElementById('stadium-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true, // enables pixel-aligned 4K Photoreal plate underneath live hover overlays!
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true, // required for instant crisp PNG export (P / O keys)
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050a16);
scene.fog = new THREE.FogExp2(0x091122, 0.00115);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 2200);
camera.position.set(...CAMERA_VIEWS.overview.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...CAMERA_VIEWS.overview.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 4;
controls.maxDistance = 420;
controls.maxPolarAngle = Math.PI * 0.495;
controls.update();

// Subtle Selective Bloom Post-Processing (cinema floodlight halos & phone torches, ZERO blowout!)
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.14, // refined photographic lens glow
  0.42, // tight radius
  1.18  // only true bright emissive LEDs bloom!
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// =========================================================================
// STADIUM LIGHTING RIG (Broadcast Night Floodlights + PMREM Reflections)
// =========================================================================
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.background = new THREE.Color(0x0a1428);
const envRing = new THREE.Mesh(
  new THREE.TorusGeometry(20, 1.5, 8, 32),
  new THREE.MeshBasicMaterial({ color: 0xdeeeff })
);
envRing.rotation.x = Math.PI / 2;
envRing.position.y = 14;
envScene.add(envRing);
const envGround = new THREE.Mesh(
  new THREE.CircleGeometry(30, 24),
  new THREE.MeshBasicMaterial({ color: 0x1e4a28 })
);
envGround.rotation.x = -Math.PI / 2;
envGround.position.y = -4;
envScene.add(envGround);
scene.environment = pmrem.fromScene(envScene, 0.04).texture;

// Dramatic cinematic broadcast lighting contrast (blazing pitch, moody architectural bowl!)
const hemiLight = new THREE.HemisphereLight(0x8cb8ff, 0x162b1b, 0.62);
scene.add(hemiLight);

// 4 high floodlight key directional lights arranged around Motera halo
const floodDirs = [
  { pos: [95, 92, 95], int: 1.85, shadow: true },
  { pos: [-95, 90, -90], int: 1.45, shadow: false },
  { pos: [-100, 88, 95], int: 1.05, shadow: false },
  { pos: [100, 88, -95], int: 1.05, shadow: false },
];
floodDirs.forEach((fd) => {
  const dl = new THREE.DirectionalLight(0xf3f7ff, fd.int);
  dl.position.set(...fd.pos);
  if (fd.shadow) {
    dl.castShadow = true;
    dl.shadow.mapSize.set(2048, 2048);
    dl.shadow.camera.near = 20;
    dl.shadow.camera.far = 340;
    dl.shadow.camera.left = -95;
    dl.shadow.camera.right = 95;
    dl.shadow.camera.top = 95;
    dl.shadow.camera.bottom = -95;
    dl.shadow.bias = -0.0005;
  }
  scene.add(dl);
});

// Soft balanced pitch highlight pool (crisp natural readability without blowing out clay pitch!)
const pitchSpot = new THREE.SpotLight(0xfff6e5, 280, 210, Math.PI * 0.28, 0.72, 1.35);
pitchSpot.position.set(16, 78, 12);
pitchSpot.target.position.set(0, 0, 0);
scene.add(pitchSpot, pitchSpot.target);

// Warm subtle exterior rim glow illuminating PTFE canopy & outer architecture
const rimLight = new THREE.DirectionalLight(0xffb570, 0.45);
rimLight.position.set(-180, 65, 180);
scene.add(rimLight);

// =========================================================================
// BUILD STADIUM, LIVE LED BOARDS, JUMBOTRONS, 15 PLAYERS & MATCH SIM
// =========================================================================
const sections = buildSectionsMetadata();
const ledRibbon = createLedRibbonController();
const jumbotron = createJumbotronController();
const stadium = buildStadium(scene, sections, ledRibbon, jumbotron, isClayMode);
const actors = buildCricketFieldActors(scene);

const eventBanner = document.getElementById('event-banner');
const eventTextEl = document.getElementById('event-text');
let eventTimer = null;
const matchSim = createMatchSimulation(actors, jumbotron, ledRibbon, (type) => {
  stadium.triggerFireworks(type);
  if (!isClayMode && !isExportMode) {
    eventTextEl.textContent = type === 'SIX' ? '★ SIX! ★' : '• FOUR! •';
    eventBanner.classList.toggle('four', type === 'FOUR');
    eventBanner.classList.remove('hidden');
    clearTimeout(eventTimer);
    eventTimer = setTimeout(() => eventBanner.classList.add('hidden'), 2400);
  }
});

// =========================================================================
// PLATE AVAILABILITY CHECK (auto-enables 4K photoreal overlays once generated)
// =========================================================================
const availablePlates = new Set();
const plateLayer = document.getElementById('plate-layer');
const plateImg = document.getElementById('plate-img');
const btnTogglePlate = document.getElementById('btn-toggle-plate');
let plateModeEnabled = true;
let activeCanonicalViewId = 'overview';

async function checkPlates() {
  const entries = Object.values(CAMERA_VIEWS);
  await Promise.all(entries.map(async (v) => {
    try {
      const res = await fetch(v.plateFile, { method: 'HEAD' });
      if (res.ok && (res.headers.get('content-type') || '').startsWith('image/')) {
        availablePlates.add(v.id);
      }
    } catch { /* ignore */ }
  }));
  if (availablePlates.size > 0) {
    btnTogglePlate.classList.remove('hidden');
    btnTogglePlate.classList.add('active');
    syncPlateVisibility();
  }
}

let plateOverlayActive = false;

// Dedicated tiny overlay scene for hover glows rendered seamlessly OVER 4K Photoreal plates
const plateOverlayScene = new THREE.Scene();

function syncPlateVisibility() {
  const canShow =
    !isClayMode &&
    !isExportMode &&
    plateModeEnabled &&
    activeCanonicalViewId &&
    availablePlates.has(activeCanonicalViewId);

  const nextActive = Boolean(canShow);
  if (nextActive !== plateOverlayActive) {
    // Reparent ONLY exact hover meshes & outlines into transparent overlay scene when plate is active!
    const targetParent = nextActive ? plateOverlayScene : stadium.root;
    stadium.hoverMeshes.forEach((m) => {
      targetParent.add(m);
      if (m.userData.outline) targetParent.add(m.userData.outline);
    });
  }
  plateOverlayActive = nextActive;
  if (canShow) {
    const src = CAMERA_VIEWS[activeCanonicalViewId].plateFile;
    if (plateImg.getAttribute('src') !== src) plateImg.setAttribute('src', src);
    plateLayer.classList.add('visible');
    stadium.root.visible = false;
    actors.group.visible = false;
    scene.background = null;
    renderer.setClearAlpha(0);
  } else {
    plateLayer.classList.remove('visible');
    stadium.root.visible = true;
    actors.group.visible = true;
    scene.background = isClayMode ? new THREE.Color(0x13161d) : new THREE.Color(0x050a16);
    renderer.setClearAlpha(1);
  }
}

// =========================================================================
// SMOOTH CAMERA FLIGHT ENGINE
// =========================================================================
let camAnim = null;

function flyCameraTo(pos, target, fov = 44, duration = 1.25, canonicalViewId = null, onArrive = null) {
  activeCanonicalViewId = null;
  syncPlateVisibility();
  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...pos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...target),
    startFov: camera.fov,
    endFov: fov,
    t: 0,
    dur: duration,
    canonicalViewId,
    onArrive,
  };
}

function snapCameraTo(pos, target, fov = 44, canonicalViewId = null) {
  camAnim = null;
  camera.position.set(...pos);
  controls.target.set(...target);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  controls.update();
  activeCanonicalViewId = canonicalViewId;
  syncPlateVisibility();
}

// Immediately yield to live 3D orbit when user drags/scrolls!
controls.addEventListener('start', () => {
  camAnim = null;
  activeCanonicalViewId = null;
  syncPlateVisibility();
});

// =========================================================================
// INTERACTIVE STATE (Hover 48 blocks -> Pick Seats -> Sit View -> Buy -> Skybox)
// =========================================================================
let hoveredSection = null;
let selectedSection = null;
let selectedSeats = []; // [{ rowLabel, seatNum, rowIdx, colIdx }]
let hoveredSeatInstanceId = -1;
let seatLayoutCache = new Map();
let activeStep = 1;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-99, -99);

// UI Refs
const hoverCard = document.getElementById('hover-card');
const hoverSwatch = document.getElementById('hover-swatch');
const hoverTitle = document.getElementById('hover-section-title');
const hoverStand = document.getElementById('hover-stand');
const hoverPrice = document.getElementById('hover-price');
const hoverLeft = document.getElementById('hover-left');
const hoverStars = document.getElementById('hover-stars');
const hoverDesc = document.getElementById('hover-desc');

// Ultra-slim in-stadium 3D seat dock & cursor-following tooltip (NO popup drawer!)
const seatDock = document.getElementById('seat-dock');
const dockSwatch = document.getElementById('dock-swatch');
const dockBlock = document.getElementById('dock-block');
const dockSeats = document.getElementById('dock-seats');
const dockTotal = document.getElementById('dock-total');
const dockBack = document.getElementById('dock-back');
const dockSit = document.getElementById('dock-sit');
const dockPay = document.getElementById('dock-pay');

const seatTooltip = document.getElementById('seat-tooltip');
const stTitle = document.getElementById('st-title');
const stSub = document.getElementById('st-sub');

const seatViewHud = document.getElementById('seat-view-hud');
const svSwatch = document.getElementById('sv-swatch');
const svTitle = document.getElementById('sv-title');
const svSub = document.getElementById('sv-sub');

const checkoutModal = document.getElementById('checkout-modal');
const vipFlipOverlay = document.getElementById('vip-flip-overlay');
const vipTicketCard = document.getElementById('vip-ticket-card');
const helperPill = document.getElementById('helper-pill');
const toast = document.getElementById('toast');

function showToast(msg, ms = 2600) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add('hidden'), ms);
}

function setStep(n) {
  activeStep = n;
  document.querySelectorAll('.step-pill').forEach((p) => {
    const s = Number(p.dataset.step);
    p.classList.toggle('active', s === n);
    p.classList.toggle('done', s < n);
  });
}

// Build Price Band Legend
const bandListEl = document.getElementById('price-band-list');
PRICE_BAND_ORDER.forEach((bId) => {
  const b = PRICE_BANDS[bId];
  const row = document.createElement('div');
  row.className = 'band-row';
  row.innerHTML = `
    <span class="band-left"><i class="swatch" style="background:${b.color};box-shadow:0 0 8px ${b.color}"></i>${b.short}</span>
    <span class="band-price">${b.priceLabel}</span>
  `;
  row.addEventListener('click', () => {
    const v = CAMERA_VIEWS[bId];
    if (v) {
      setCamActive('');
      const sec = sections.find((s) => s.id === v.sectionId);
      if (sec) openBlock3D(sec, true);
    }
  });
  bandListEl.appendChild(row);
});

function setCamActive(key) {
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === key);
  });
}

// Quick camera buttons (live 3D pre-match cams + VIP skybox)
document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.cam;
    setCamActive(key);
    seatDock.classList.add('hidden');
    seatViewHud.classList.add('hidden');
    seatTooltip.classList.add('hidden');
    if (key === 'overview') {
      closeBlock3D();
      setStep(1);
      flyCameraTo(CAMERA_VIEWS.overview.pos, CAMERA_VIEWS.overview.target, CAMERA_VIEWS.overview.fov, 1.25, 'overview');
      helperPill.textContent = 'Pre-Match Stadium · Click any stand to zoom onto the real 3D chairs and pick your seats directly inside the bowl';
    } else if (key === 'vip_skybox') {
      closeBlock3D();
      setStep(4);
      flyCameraTo(CAMERA_VIEWS.vip_skybox.pos, CAMERA_VIEWS.vip_skybox.target, CAMERA_VIEWS.vip_skybox.fov, 1.75, 'vip_skybox');
      helperPill.textContent = 'Inside Corporate Skybox 07 · West Level 2 marble lounge overlooking the pre-match pitch';
    } else if (MATCH_CAMS[key]) {
      const mc = MATCH_CAMS[key];
      flyCameraTo(mc.pos, mc.target, mc.fov, 1.15, null);
      helperPill.textContent = `Real-Time 3D ${mc.label} · Pre-match India vs Australia warmup on the field`;
    }
  });
});

document.getElementById('btn-home').addEventListener('click', () => {
  document.querySelector('.cam-btn[data-cam="overview"]').click();
});

// Quick Book CTA & Quick Find buttons (zooms straight onto real 3D stadium chairs!)
document.getElementById('btn-quick-book').addEventListener('click', () => {
  const best = sections.find((s) => s.id === '119');
  if (best) openBlock3D(best, true);
});
document.querySelectorAll('.qf-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.find;
    const targetId = mode === 'best' ? '101' : mode === 'value' ? '119' : '203';
    const sec = sections.find((s) => s.id === targetId);
    if (sec) openBlock3D(sec, true);
  });
});

let simPlaying = true;
const btnToggleSim = document.getElementById('btn-toggle-sim');
btnToggleSim.addEventListener('click', () => {
  simPlaying = !simPlaying;
  btnToggleSim.classList.toggle('active', simPlaying);
  btnToggleSim.textContent = simPlaying ? 'Warmup: ON' : 'Warmup: PAUSED';
});

// Update hover glow across 48 sections (NEVER spills to neighbors; clears cleanly inside active 3D block!)
function updateSectionHighlights(t) {
  stadium.hoverMeshes.forEach((m) => {
    const sid = m.userData.sectionId;
    const isActiveBlock = selectedSection && selectedSection.id === sid;
    const isHov = !selectedSection && hoveredSection && hoveredSection.id === sid;
    // When zoomed inside a block picking real 3D chairs, keep ONLY a crisp thin outer border (no tinted wash!)
    const targetOp = isActiveBlock ? 0.0 : isHov ? 0.50 + Math.sin(t * 5) * 0.06 : 0.0;
    const targetLineOp = isActiveBlock ? 0.72 : isHov ? 1.0 : 0.0;
    m.material.opacity = THREE.MathUtils.lerp(m.material.opacity, targetOp, 0.22);
    m.userData.outline.material.opacity = THREE.MathUtils.lerp(
      m.userData.outline.material.opacity, targetLineOp, 0.24
    );
  });
}

function showHoverCard(sec) {
  if (!sec || isClayMode || isExportMode || selectedSection) {
    hoverCard.classList.add('hidden');
    return;
  }
  const b = sec.bandInfo;
  hoverSwatch.style.background = b.color;
  hoverSwatch.style.color = b.color;
  hoverTitle.textContent = `Block ${sec.number}`;
  hoverStand.textContent = `${sec.standName} · ${b.tier}`;
  hoverPrice.textContent = b.priceLabel;
  hoverLeft.textContent = `${sec.availableSeats} seats left`;
  hoverStars.textContent = '★'.repeat(b.rating) + '☆'.repeat(5 - b.rating);
  hoverDesc.textContent = b.viewDesc;
  hoverCard.classList.remove('hidden');
}

// Generate deterministic real 3D seats (Rows A–J × 14 chairs = 140 physical seats directly in the stadium!)
function getSeatLayout(sec) {
  if (seatLayoutCache.has(sec.id)) return seatLayoutCache.get(sec.id);
  const rng = mulberry32(sec.number * 7919);
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const grid = rows.map((rowLabel, rIdx) => {
    const seats = [];
    for (let c = 1; c <= 14; c++) {
      // Guarantee prime pairs right in the center (E7–E8, F7–F8) are open for demo booking
      const forceOpen = (rIdx === 4 || rIdx === 5) && (c === 7 || c === 8);
      const sold = forceOpen ? false : rng() < 0.28; // pre-match: ~72% seats available to pick!
      seats.push({ rowLabel, seatNum: c, rowIdx: rIdx, colIdx: c - 1, sold });
    }
    return { rowLabel, seats };
  });
  seatLayoutCache.set(sec.id, grid);
  return grid;
}

function updateDockUI() {
  if (!selectedSection) {
    seatDock.classList.add('hidden');
    return;
  }
  dockSwatch.style.background = selectedSection.bandInfo.color;
  dockSwatch.style.color = selectedSection.bandInfo.color;
  dockBlock.textContent = `Block ${selectedSection.number} · ${selectedSection.standName} · ${selectedSection.gate}`;

  if (selectedSeats.length === 0) {
    dockSeats.textContent = 'Hover & click glowing 3D chairs directly inside the stadium (up to 4 seats)';
    dockTotal.textContent = '₹0';
    dockSit.disabled = true;
    dockPay.disabled = true;
  } else {
    const sorted = [...selectedSeats].sort((a, b) => a.rowIdx - b.rowIdx || a.seatNum - b.seatNum);
    const label = sorted.map((s) => `${s.rowLabel}${s.seatNum}`).join(', ');
    dockSeats.textContent = `${sorted.length} seat${sorted.length > 1 ? 's' : ''} selected: ${label} · Click any chair to add/remove`;
    dockTotal.textContent = formatINR(sorted.length * selectedSection.bandInfo.price);
    dockSit.disabled = false;
    dockPay.disabled = false;
  }
  stadium.updateBlockSeatVisuals(selectedSeats, hoveredSeatInstanceId);
}

function closeBlock3D() {
  selectedSection = null;
  selectedSeats = [];
  hoveredSeatInstanceId = -1;
  stadium.clearBlock3DSeats();
  seatDock.classList.add('hidden');
  seatTooltip.classList.add('hidden');
  seatViewHud.classList.add('hidden');
}

function openBlock3D(sec, moveCam = true) {
  selectedSection = sec;
  hoveredSeatInstanceId = -1;
  const layout = getSeatLayout(sec);

  // Pre-highlight 2 prime seats (E7, E8) with glowing gold beacons directly on the stadium steps!
  selectedSeats = [layout[4].seats[6], layout[4].seats[7]].filter((s) => !s.sold);

  setStep(2);
  hoverCard.classList.add('hidden');
  seatViewHud.classList.add('hidden');

  stadium.buildBlock3DSeats(sec, layout);
  stadium.setPinsVisible(true);
  updateDockUI();
  seatDock.classList.remove('hidden');

  if (moveCam) {
    // Frame the block cleanly from inside the bowl looking directly at all 140 clickable 3D chairs!
    const tc = sec.tierConfig;
    const pCam = bowlPoint(tc.rxIn - 24, tc.rzIn - 24, tc.yIn + 19, sec.aMid);
    const pTgt = bowlPoint(
      THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, 0.50),
      THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, 0.50),
      THREE.MathUtils.lerp(tc.yIn, tc.yOut, 0.45),
      sec.aMid
    );
    flyCameraTo([pCam.x, pCam.y, pCam.z], [pTgt.x, pTgt.y, pTgt.z], 48, 1.2, null);
    helperPill.textContent = `Block ${sec.number} · Click any colored 3D chair right in the stadium — gold pins mark your seats!`;
  }
}

dockBack.addEventListener('click', () => {
  closeBlock3D();
  setStep(1);
  setCamActive('overview');
  flyCameraTo(CAMERA_VIEWS.overview.pos, CAMERA_VIEWS.overview.target, CAMERA_VIEWS.overview.fov, 1.15, 'overview');
  helperPill.textContent = 'Pre-Match Stadium · Click any stand to zoom onto the real 3D chairs and pick your seats directly inside the bowl';
});

// Sweep straight down BEHIND the selected 3D chair looking across the pitch & warming-up players!
function sitInSelectedSeat() {
  if (!selectedSection || selectedSeats.length === 0) return;
  const sec = selectedSection;
  const tc = sec.tierConfig;
  const refSeat = selectedSeats[0];
  const rt = THREE.MathUtils.lerp(0.08, 0.90, refSeat.rowIdx / 9);
  const a = THREE.MathUtils.lerp(sec.a0, sec.a1, THREE.MathUtils.lerp(0.09, 0.91, refSeat.colIdx / 13));

  const eye = bowlPoint(
    THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, rt) - 0.25,
    THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, rt) - 0.25,
    THREE.MathUtils.lerp(tc.yIn, tc.yOut, rt) + 2.25,
    a
  );
  const lookAt = [0, 2.0, -1.5];

  // CRITICAL FIX: Hide vertical gold selection pins & row badges when sitting IN the seat!
  stadium.setPinsVisible(false);

  setStep(3);
  seatDock.classList.add('hidden');
  seatTooltip.classList.add('hidden');
  const sorted = [...selectedSeats].sort((a2, b2) => a2.rowIdx - b2.rowIdx || a2.seatNum - b2.seatNum);
  svSwatch.style.background = sec.bandInfo.color;
  svSwatch.style.color = sec.bandInfo.color;
  svTitle.textContent = `Block ${sec.number} · ${sorted.map((x) => `${x.rowLabel}${x.seatNum}`).join(', ')}`;
  svSub.textContent = `${sec.bandInfo.label} · ${sec.bandInfo.priceLabel} / seat · Eye-Level Pre-Match View`;
  seatViewHud.classList.remove('hidden');

  const canonicalId = CAMERA_VIEWS[sec.band]?.sectionId === sec.id ? sec.band : null;
  flyCameraTo([eye.x, eye.y, eye.z], lookAt, 48, 1.45, canonicalId);
  helperPill.textContent = 'You are sitting in your exact seat! Drag to look around the stadium or click Book Now';
}

dockSit.addEventListener('click', sitInSelectedSeat);
document.getElementById('sv-back-seats').addEventListener('click', () => {
  if (selectedSection) {
    stadium.setPinsVisible(true);
    seatViewHud.classList.add('hidden');
    setStep(2);
    seatDock.classList.remove('hidden');
    const tc = selectedSection.tierConfig;
    const pCam = bowlPoint(tc.rxIn - 24, tc.rzIn - 24, tc.yIn + 19, selectedSection.aMid);
    const pTgt = bowlPoint(
      THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, 0.50),
      THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, 0.50),
      THREE.MathUtils.lerp(tc.yIn, tc.yOut, 0.45),
      selectedSection.aMid
    );
    flyCameraTo([pCam.x, pCam.y, pCam.z], [pTgt.x, pTgt.y, pTgt.z], 48, 1.15, null);
  }
});

// Checkout Modal & VIP Ticket Flip -> Corporate Skybox Flight!
function openCheckout() {
  if (!selectedSection || selectedSeats.length === 0) return;
  setStep(4);
  const sorted = [...selectedSeats].sort((a, b) => a.rowIdx - b.rowIdx || a.seatNum - b.seatNum);
  const sub = sorted.length * selectedSection.bandInfo.price;
  const fee = Math.round(sub * 0.08);
  document.getElementById('co-block').textContent = `${selectedSection.number} (${selectedSection.bandInfo.short})`;
  document.getElementById('co-seats').textContent = sorted.map((s) => `${s.rowLabel}${s.seatNum}`).join(', ');
  document.getElementById('co-gate').textContent = selectedSection.gate;
  document.getElementById('co-sub').textContent = formatINR(sub);
  document.getElementById('co-fee').textContent = formatINR(fee);
  document.getElementById('co-total').textContent = formatINR(sub + fee);
  checkoutModal.classList.remove('hidden');
}

dockPay.addEventListener('click', openCheckout);
document.getElementById('sv-buy').addEventListener('click', openCheckout);
document.getElementById('checkout-close').addEventListener('click', () => {
  checkoutModal.classList.add('hidden');
  setStep(2);
});

document.querySelectorAll('.pay-opt').forEach((p) => {
  p.addEventListener('click', () => {
    document.querySelectorAll('.pay-opt').forEach((x) => x.classList.remove('active'));
    p.classList.add('active');
  });
});

document.getElementById('btn-confirm-buy').addEventListener('click', () => {
  checkoutModal.classList.add('hidden');
  seatDock.classList.add('hidden');
  seatViewHud.classList.add('hidden');
  seatTooltip.classList.add('hidden');
  setStep(4);

  const sorted = [...selectedSeats].sort((a, b) => a.rowIdx - b.rowIdx || a.seatNum - b.seatNum);
  document.getElementById('vf-front-seats').textContent =
    `Block ${selectedSection.number} · ${sorted.map((s) => `${s.rowLabel}${s.seatNum}`).join(', ')}`;
  document.getElementById('vf-pass-id').textContent = `NMS-07-${Math.floor(1000 + Math.random() * 8999)}`;

  vipTicketCard.classList.remove('flipped');
  vipFlipOverlay.classList.remove('hidden');
  setTimeout(() => vipTicketCard.classList.add('flipped'), 650);
});

document.getElementById('btn-fly-skybox').addEventListener('click', () => {
  vipFlipOverlay.classList.add('hidden');
  closeBlock3D();
  setCamActive('vip_skybox');
  stadium.triggerFireworks('SIX');
  flyCameraTo(
    CAMERA_VIEWS.vip_skybox.pos,
    CAMERA_VIEWS.vip_skybox.target,
    CAMERA_VIEWS.vip_skybox.fov,
    2.2,
    'vip_skybox'
  );
  helperPill.textContent = 'Welcome to Corporate Skybox 07 · Private hospitality marble lounge overlooking the pre-match pitch!';
});

// Pointer raycasting:
//  - Zoomed out -> hover/click ANY of 48 stadium blocks!
//  - Inside a block -> hover/click ANY of 140 physical sculpted 3D bucket chairs directly inside the stadium!
let downPos = { x: 0, y: 0 };
canvas.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  if (isClayMode || isExportMode) return;
  raycaster.setFromCamera(pointer, camera);

  if (selectedSection && stadium.getActiveSeatMesh()) {
    const sHits = raycaster.intersectObject(stadium.getActiveSeatMesh(), false);
    if (sHits.length > 0 && sHits[0].instanceId !== undefined) {
      const id = sHits[0].instanceId;
      const d = stadium.getActiveSeatData()[id];
      if (d) {
        if (hoveredSeatInstanceId !== id) {
          hoveredSeatInstanceId = id;
          stadium.updateBlockSeatVisuals(selectedSeats, hoveredSeatInstanceId);
        }
        canvas.style.cursor = d.sold ? 'not-allowed' : 'pointer';
        stTitle.textContent = `Row ${d.rowLabel} · Seat ${d.seatNum}`;
        const isSel = selectedSeats.some((x) => x.rowLabel === d.rowLabel && x.seatNum === d.seatNum);
        stSub.textContent = d.sold
          ? 'Already booked'
          : isSel
          ? `${selectedSection.bandInfo.priceLabel} · Selected (click to remove)`
          : `${selectedSection.bandInfo.priceLabel} · Click to pick this seat`;
        seatTooltip.style.left = `${e.clientX}px`;
        seatTooltip.style.top = `${e.clientY}px`;
        seatTooltip.classList.remove('hidden');
        hoverCard.classList.add('hidden');
        return;
      }
    }
    if (hoveredSeatInstanceId !== -1) {
      hoveredSeatInstanceId = -1;
      stadium.updateBlockSeatVisuals(selectedSeats, -1);
    }
    seatTooltip.classList.add('hidden');
    canvas.style.cursor = 'grab';
    return;
  }

  seatTooltip.classList.add('hidden');
  const hits = raycaster.intersectObjects(stadium.hoverMeshes, false);
  hoveredSection = hits.length > 0 ? hits[0].object.userData.section : null;
  canvas.style.cursor = hoveredSection ? 'pointer' : 'grab';
  showHoverCard(hoveredSection);
});
canvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  if (moved > 5 || isClayMode || isExportMode) return;

  if (selectedSection && hoveredSeatInstanceId >= 0) {
    const d = stadium.getActiveSeatData()[hoveredSeatInstanceId];
    if (d && !d.sold) {
      const idx = selectedSeats.findIndex((x) => x.rowLabel === d.rowLabel && x.seatNum === d.seatNum);
      if (idx >= 0) {
        selectedSeats.splice(idx, 1);
      } else {
        if (selectedSeats.length >= 4) {
          showToast('Maximum 4 seats per booking');
          return;
        }
        selectedSeats.push({ rowLabel: d.rowLabel, seatNum: d.seatNum, rowIdx: d.rowIdx, colIdx: d.colIdx });
      }
      updateDockUI();
      showToast(`Row ${d.rowLabel} Seat ${d.seatNum} ${idx >= 0 ? 'removed' : 'selected'}`);
    }
    return;
  }

  if (hoveredSection) openBlock3D(hoveredSection, true);
});

// =========================================================================
// CLAY MODE & HIGH-RES PNG EXPORTS (P = current view, O = all 8 shots!)
// =========================================================================
const btnToggleClay = document.getElementById('btn-toggle-clay');

function setClayState(active) {
  isClayMode = active;
  document.body.classList.toggle('clay-mode', active);
  btnToggleClay.classList.toggle('active', active);
  stadium.setClayMode(active);
  syncPlateVisibility();
}
btnToggleClay.classList.toggle('active', isClayMode);
btnToggleClay.addEventListener('click', () => {
  setClayState(!isClayMode);
  showToast(isClayMode ? 'Clay Mode ON — matte reference geometry ready for P / O export' : 'Live 4K Real-Time Stadium restored');
});

btnTogglePlate.addEventListener('click', () => {
  plateModeEnabled = !plateModeEnabled;
  btnTogglePlate.classList.toggle('active', plateModeEnabled);
  syncPlateVisibility();
  showToast(plateModeEnabled ? '4K Photoreal Plate Mode ON' : 'Pure Real-Time 3D Mode ON');
});

function renderSingleFrame() {
  if (isClayMode) {
    renderer.render(scene, camera);
  } else if (plateOverlayActive) {
    renderer.clear();
    renderer.render(plateOverlayScene, camera);
  } else {
    composer.render();
  }
}

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

function captureCurrentPng(filename = 'stadium-shot.png') {
  renderSingleFrame();
  const url = renderer.domElement.toDataURL('image/png');
  downloadDataUrl(url, filename);
  showToast(`Saved ${filename} (${renderer.domElement.width}×${renderer.domElement.height})`);
}

async function exportAllClayShots() {
  const prevClay = isClayMode;
  setClayState(true);
  document.body.classList.add('clay-export');
  for (const key of CLAY_EXPORT_ORDER) {
    const v = CAMERA_VIEWS[key];
    snapCameraTo(v.pos, v.target, v.fov, null);
    renderSingleFrame();
    downloadDataUrl(renderer.domElement.toDataURL('image/png'), v.clayFile);
    await new Promise((r) => setTimeout(r, 320));
  }
  document.body.classList.remove('clay-export');
  setClayState(prevClay);
  snapCameraTo(CAMERA_VIEWS.overview.pos, CAMERA_VIEWS.overview.target, CAMERA_VIEWS.overview.fov, 'overview');
  showToast('Exported all 8 clay shots (overview + 6 bands + VIP skybox)!');
}

document.getElementById('btn-export-clay').addEventListener('click', () => {
  captureCurrentPng(isClayMode ? 'custom-clay.png' : 'narendra-modi-stadium-4k.png');
});
document.getElementById('btn-export-all').addEventListener('click', exportAllClayShots);

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'p' || e.key === 'P') captureCurrentPng(isClayMode ? 'custom-clay.png' : 'stadium-4k.png');
  if (e.key === 'o' || e.key === 'O') exportAllClayShots();
  if (e.key === 'Escape') {
    checkoutModal.classList.add('hidden');
    vipFlipOverlay.classList.add('hidden');
    closeBlock3D();
    setStep(1);
  }
});

// Programmatic verification & automated CDP screenshot hook
window.__STADIUM_API__ = {
  setView: (id) => {
    const v = CAMERA_VIEWS[id] || MATCH_CAMS[id];
    if (!v) return false;
    snapCameraTo(v.pos, v.target, v.fov, CAMERA_VIEWS[id] ? id : null);
    renderSingleFrame();
    return true;
  },
  setClay: (active) => {
    setClayState(active);
    renderSingleFrame();
  },
  getDataUrl: () => {
    renderSingleFrame();
    return renderer.domElement.toDataURL('image/png');
  },
  hoverSection: (id) => {
    const sec = sections.find((s) => s.id === String(id));
    hoveredSection = sec || null;
    showHoverCard(hoveredSection);
    return Boolean(sec);
  },
  openBlock: (id) => {
    const sec = sections.find((s) => s.id === String(id));
    if (sec) openBlock3D(sec, true);
  },
  snapBlockSeats: (id) => {
    const sec = sections.find((s) => s.id === String(id));
    if (!sec) return false;
    openBlock3D(sec, false);
    const tc = sec.tierConfig;
    const pCam = bowlPoint(tc.rxIn - 24, tc.rzIn - 24, tc.yIn + 19, sec.aMid);
    const pTgt = bowlPoint(
      THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, 0.50),
      THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, 0.50),
      THREE.MathUtils.lerp(tc.yIn, tc.yOut, 0.45),
      sec.aMid
    );
    snapCameraTo([pCam.x, pCam.y, pCam.z], [pTgt.x, pTgt.y, pTgt.z], 48, null);
    return true;
  },
  sitInSeat: () => sitInSelectedSeat(),
  openCheckout: () => openCheckout(),
  openVipFlip: () => {
    if (!selectedSection) openBlock3D(sections.find((s) => s.id === '119'), false);
    document.getElementById('btn-confirm-buy').click();
    setTimeout(() => vipTicketCard.classList.add('flipped'), 50);
  },
  triggerSix: () => stadium.triggerFireworks('SIX'),
  cameraViews: Object.keys(CAMERA_VIEWS),
};

// =========================================================================
// MAIN 60 FPS REAL-TIME LOOP
// =========================================================================
let prevNow = performance.now();
let elapsed = 0;
let lastHudTick = 0;
const hudScore = document.getElementById('hud-score');
const hudOvers = document.getElementById('hud-overs');

function animate(now = performance.now()) {
  requestAnimationFrame(animate);
  const dt = Math.min(Math.max((now - prevNow) / 1000, 0.001), 0.05);
  prevNow = now;
  elapsed += dt;

  // Smooth camera flight interpolation
  if (camAnim) {
    camAnim.t += dt / camAnim.dur;
    const u = Math.min(1, camAnim.t);
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    camera.fov = THREE.MathUtils.lerp(camAnim.startFov, camAnim.endFov, ease);
    camera.updateProjectionMatrix();
    if (u >= 1) {
      const done = camAnim;
      camAnim = null;
      activeCanonicalViewId = done.canonicalViewId;
      syncPlateVisibility();
      if (done.onArrive) done.onArrive();
    }
  }

  controls.update();
  ledRibbon.update(elapsed);
  if (simPlaying) matchSim.update(dt);
  stadium.update(dt, elapsed);
  updateSectionHighlights(elapsed);

  // Sync top-bar live pre-match countdown chip (NO match-started score!)
  if (elapsed - lastHudTick > 0.45) {
    lastHudTick = elapsed;
    const st = matchSim.getState();
    hudScore.textContent = '28 Dec · 7 PM IST';
    hudOvers.textContent = `in ${st.countdown}`;
  }

  renderSingleFrame();
}

// Responsive 4K resize
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

checkPlates();
animate();

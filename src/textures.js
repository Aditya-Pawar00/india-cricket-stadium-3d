// High-resolution procedural PBR CanvasTextures (no cartoonish flat colors)
// Includes: 2048px+ mowed cricket outfield + clay pitch + creases + 30-yd circle,
// PTFE roof membrane, perimeter LED ribbon, live Jumbotron scoreboard, and skybox marble/wood.

import * as THREE from 'three';
import { STADIUM } from './config.js';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Crisp lush mowed cricket outfield mapped strictly onto [-fieldRx..fieldRx, -fieldRz..fieldRz]
export function createOutfieldTextures() {
  const SIZE = 2048;
  const colorC = createCanvas(SIZE, SIZE);
  const ctx = colorC.getContext('2d');
  const roughC = createCanvas(SIZE, SIZE);
  const rctx = roughC.getContext('2d');

  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const pxPerM_X = SIZE / (STADIUM.fieldRx * 2);
  const pxPerM_Z = SIZE / (STADIUM.fieldRz * 2);

  // Base realistic rich floodlit emerald turf (4K broadcast contrast, never washed out!)
  ctx.fillStyle = '#0e3619';
  ctx.fillRect(0, 0, SIZE, SIZE);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, SIZE, SIZE);

  // Alternating mowing stripes (broadcast Indian stadium criss-cross / longitudinal bands)
  const stripeCount = 26;
  const stripeW = SIZE / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const isLight = i % 2 === 0;
    ctx.fillStyle = isLight ? '#185024' : '#0f3a19';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, SIZE);
    rctx.fillStyle = isLight ? '#c2c2c2' : '#e0e0e0';
    rctx.fillRect(i * stripeW, 0, stripeW + 1, SIZE);
  }

  // Subtle concentric mowing ring bands for authentic stadium polish
  ctx.save();
  ctx.globalAlpha = 0.08;
  for (let r = 80; r < SIZE * 0.56; r += 68) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 34;
    ctx.strokeStyle = (r / 68) % 2 === 0 ? '#5aa360' : '#0b2612';
    ctx.stroke();
  }
  ctx.restore();

  // Cross-mow subtle grain speckles & turf blades
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 65000; i++) {
    const gx = rand() * SIZE;
    const gy = rand() * SIZE;
    const v = rand();
    ctx.fillStyle = v > 0.5 ? 'rgba(130,190,120,0.06)' : 'rgba(8,28,12,0.08)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Dew sheen radial lighting gradient (brighter floodlit center, softly shaded outer edge)
  const radGrad = ctx.createRadialGradient(cx, cy, SIZE * 0.05, cx, cy, SIZE * 0.52);
  radGrad.addColorStop(0, 'rgba(210, 255, 200, 0.08)');
  radGrad.addColorStop(0.55, 'rgba(140, 200, 140, 0.02)');
  radGrad.addColorStop(1, 'rgba(5, 16, 8, 0.42)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle mowed grass roughness dew variation
  const rGrad = rctx.createRadialGradient(cx, cy, SIZE * 0.08, cx, cy, SIZE * 0.48);
  rGrad.addColorStop(0, 'rgba(110,110,110,0.18)');
  rGrad.addColorStop(1, 'rgba(220,220,220,0.35)');
  rctx.fillStyle = rGrad;
  rctx.fillRect(0, 0, SIZE, SIZE);

  // Painted subtle outfield sponsor / series text near cover & mid-wicket (realistic muted white)
  const drawTurfLogo = (mx, mz, text, rot = 0) => {
    ctx.save();
    ctx.translate(cx + mx * pxPerM_X, cy + mz * pxPerM_Z);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#e2f1e5';
    ctx.font = '800 34px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  drawTurfLogo(40, 0, 'AHMEDABAD', -Math.PI / 2);
  drawTurfLogo(-40, 0, 'IND vs AUS', Math.PI / 2);

  // 30-yard fielding restriction circle (dashed white racetrack oval!)
  const r30X = STADIUM.innerCircleR * pxPerM_X;
  const r30Z = STADIUM.innerCircleR * pxPerM_Z;
  const stZ = STADIUM.stumpZ * pxPerM_Z;

  ctx.save();
  ctx.strokeStyle = 'rgba(242, 246, 242, 0.86)';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 22]);
  ctx.beginPath();
  // Bottom semicircle around south stumps (+Z)
  ctx.ellipse(cx, cy + stZ, r30X, r30Z, 0, 0, Math.PI);
  // Left straight
  ctx.lineTo(cx - r30X, cy - stZ);
  // Top semicircle around north stumps (-Z)
  ctx.ellipse(cx, cy - stZ, r30X, r30Z, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Inner subtle boundary warning circle line
  ctx.save();
  ctx.strokeStyle = 'rgba(235, 245, 235, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, STADIUM.boundaryRx * pxPerM_X, STADIUM.boundaryRz * pxPerM_Z, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Central Cricket Square (multi-pitch block of 5 turf strips)
  const sqW = STADIUM.squareWidth * pxPerM_X;
  const sqL = STADIUM.squareLength * pxPerM_Z;
  ctx.save();
  ctx.fillStyle = '#366939';
  ctx.fillRect(cx - sqW / 2, cy - sqL / 2, sqW, sqL);
  // 4 flanking greener practice strips
  const stripOffsets = [-7.0, -3.5, 3.5, 7.0];
  for (const off of stripOffsets) {
    const sx = cx + off * pxPerM_X;
    const sw = 2.6 * pxPerM_X;
    ctx.fillStyle = 'rgba(130, 128, 88, 0.42)';
    ctx.fillRect(sx - sw / 2, cy - (11.2 * pxPerM_Z), sw, 22.4 * pxPerM_Z);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - sw / 2, cy - (11.2 * pxPerM_Z), sw, 22.4 * pxPerM_Z);
  }
  ctx.restore();

  // Main match pitch (baked red-soil / ochre Motera-style clay pitch!)
  const pW = STADIUM.pitchWidth * pxPerM_X;
  const pL = (STADIUM.stumpZ * 2 + 3.2) * pxPerM_Z;
  const pitchGrad = ctx.createLinearGradient(cx - pW / 2, cy - pL / 2, cx + pW / 2, cy + pL / 2);
  pitchGrad.addColorStop(0, '#c6ab82');
  pitchGrad.addColorStop(0.5, '#d5bc93');
  pitchGrad.addColorStop(1, '#bda074');
  ctx.fillStyle = pitchGrad;
  ctx.fillRect(cx - pW / 2, cy - pL / 2, pW, pL);
  rctx.fillStyle = '#ececec';
  rctx.fillRect(cx - pW / 2, cy - pL / 2, pW, pL);

  // Realistic clay grain & subtle worn good-length patches + footmarks
  for (let i = 0; i < 4500; i++) {
    const px = cx - pW / 2 + rand() * pW;
    const py = cy - pL / 2 + rand() * pL;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(92,70,44,0.18)' : 'rgba(240,224,195,0.18)';
    ctx.fillRect(px, py, 2.2, 2.2);
  }
  // Good-length wear & bowler landing scuffs
  const scuffs = [
    { x: 0.1, z: -4.2, rx: 0.6, rz: 1.5, a: 0.28 },
    { x: -0.2, z: 4.5, rx: 0.6, rz: 1.4, a: 0.26 },
    { x: 0.35, z: -9.8, rx: 0.55, rz: 1.6, a: 0.34 },
    { x: -0.35, z: 9.8, rx: 0.55, rz: 1.6, a: 0.34 },
  ];
  for (const s of scuffs) {
    ctx.save();
    ctx.fillStyle = `rgba(108, 82, 54, ${s.a})`;
    ctx.beginPath();
    ctx.ellipse(cx + s.x * pxPerM_X, cy + s.z * pxPerM_Z, s.rx * pxPerM_X, s.rz * pxPerM_Z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crisp white bowling, popping & return creases at both ends
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  for (const dir of [-1, 1]) {
    const stumpY = cy + dir * STADIUM.stumpZ * pxPerM_Z;
    const popY = stumpY - dir * 1.22 * pxPerM_Z;
    const retW = 1.32 * pxPerM_X;
    const retLen = 1.22 * pxPerM_Z;
    // Bowling crease
    ctx.beginPath();
    ctx.moveTo(cx - retW, stumpY);
    ctx.lineTo(cx + retW, stumpY);
    ctx.stroke();
    // Popping crease (extended cleanly)
    ctx.beginPath();
    ctx.moveTo(cx - 1.85 * pxPerM_X, popY);
    ctx.lineTo(cx + 1.85 * pxPerM_X, popY);
    ctx.stroke();
    // Return creases
    ctx.beginPath();
    ctx.moveTo(cx - retW, popY);
    ctx.lineTo(cx - retW, stumpY + dir * retLen);
    ctx.moveTo(cx + retW, popY);
    ctx.lineTo(cx + retW, stumpY + dir * retLen);
    ctx.stroke();
  }

  // Outer pitch apron subtle crisp border
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - pW / 2, cy - pL / 2, pW, pL);

  // Subtle royal blue outer perimeter track ring inside canvas edge
  ctx.save();
  ctx.strokeStyle = '#0e2d5c';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.ellipse(cx, cy, SIZE * 0.495, SIZE * 0.495, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Subtle bump/grass-blade texture so turf looks crisp & tactile under floodlights (never plastic!)
  const bumpC = createCanvas(1024, 1024);
  const bctx = bumpC.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 95000; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const g = 90 + Math.floor(rand() * 90);
    bctx.fillStyle = `rgb(${g},${g},${g})`;
    bctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = 8;

  return { map, roughnessMap, bumpMap };
}

// High-resolution procedural architectural stadium tier texture:
// 22 stepped concrete rows with deep shadow risers, individual Narendra Modi Stadium
// royal-blue & warm saffron-orange bucket seat mosaic, vertical stair aisles & dark vomitories!
export function createStadiumSeatBowlTexture(isWarmMosaic = false) {
  const W = 1024;
  const H = 1024;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const b = createCanvas(W, H);
  const bctx = b.getContext('2d');

  // Deep concrete step base
  ctx.fillStyle = '#141a24';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, W, H);

  const rows = 22;
  const cols = 28;
  const rowH = H / rows;
  const seatW = W / cols;

  let seed = isWarmMosaic ? 719 : 313;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const ry = r * rowH;

    // Dark recessed riser shadow beneath every row lip (creates dramatic real 3D terraced depth!)
    const riserGrad = ctx.createLinearGradient(0, ry, 0, ry + rowH);
    riserGrad.addColorStop(0.0, '#070a10');
    riserGrad.addColorStop(0.24, '#1b2330');
    riserGrad.addColorStop(0.45, '#252f3f');
    riserGrad.addColorStop(0.92, '#131922');
    riserGrad.addColorStop(1.0, '#06090e');
    ctx.fillStyle = riserGrad;
    ctx.fillRect(0, ry, W, rowH);

    bctx.fillStyle = '#101010';
    bctx.fillRect(0, ry, W, rowH * 0.25);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, ry + rowH * 0.25, W, rowH * 0.72);

    // Individual sculpted bucket seat backs & cushions along the step!
    for (let col = 0; col < cols; col++) {
      // Concrete stair treads at far left & right edges of each block
      if (col === 0 || col === cols - 1) {
        ctx.fillStyle = '#2d3544';
        ctx.fillRect(col * seatW + 2, ry + rowH * 0.25, seatW - 4, rowH * 0.65);
        ctx.fillStyle = '#fbbf24'; // authentic yellow safety nosing on stadium stairs!
        ctx.globalAlpha = 0.55;
        ctx.fillRect(col * seatW + 4, ry + rowH * 0.28, seatW - 8, 2.5);
        ctx.globalAlpha = 1.0;
        continue;
      }

      const sx = col * seatW + 3;
      const sy = ry + rowH * 0.30;
      const sw = seatW - 6;
      const sh = rowH * 0.56;

      // Iconic Narendra Modi Stadium royal blue & warm saffron-orange checkered band motif!
      const bandWarm = isWarmMosaic
        ? (r >= 6 && r <= 15 && ((r + col) % 3 === 0 || rand() < 0.35))
        : (r >= 8 && r <= 11 && rand() < 0.42);
      const jitter = (rand() - 0.5) * 16;

      if (bandWarm) {
        ctx.fillStyle = `rgb(${Math.min(255, 168 + jitter)}, ${Math.max(40, 74 + jitter * 0.6)}, ${Math.max(18, 26 + jitter * 0.3)})`;
      } else {
        const bright = rand() > 0.72 ? 22 : 0;
        ctx.fillStyle = `rgb(${Math.max(12, 24 + jitter * 0.5 + bright * 0.3)}, ${Math.max(30, 62 + jitter + bright * 0.6)}, ${Math.max(60, 128 + jitter * 1.4 + bright)})`;
      }
      ctx.fillRect(sx, sy, sw, sh);

      // Crisp specular highlight rim on top edge of each bucket seat backrest
      ctx.fillStyle = 'rgba(220, 238, 255, 0.26)';
      ctx.fillRect(sx + 1, sy, sw - 2, 3);
      // Shaded lower seat fold
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(sx, sy + sh - 5, sw, 5);

      bctx.fillStyle = '#e0e0e0';
      bctx.fillRect(sx, sy, sw, sh * 0.75);
    }
  }

  // Dark architectural concrete vomitory entrance tunnel portal centered in rows 6..11!
  const vX = W * 0.42;
  const vY = rowH * 5.8;
  const vW = W * 0.16;
  const vH = rowH * 4.4;
  ctx.fillStyle = '#04060b';
  ctx.fillRect(vX, vY, vW, vH);
  // Concrete lintel frame & subtle warm concourse spill light deep inside tunnel
  const tGrad = ctx.createLinearGradient(0, vY, 0, vY + vH);
  tGrad.addColorStop(0, 'rgba(255, 198, 125, 0.26)');
  tGrad.addColorStop(0.65, 'rgba(10, 12, 18, 0.92)');
  tGrad.addColorStop(1, 'rgba(0, 0, 0, 0.98)');
  ctx.fillStyle = tGrad;
  ctx.fillRect(vX + 6, vY + 8, vW - 12, vH - 8);
  ctx.strokeStyle = '#3b4658';
  ctx.lineWidth = 6;
  ctx.strokeRect(vX, vY, vW, vH);

  // Subtle macro concrete weathering noise
  for (let i = 0; i < 22000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * W, rand() * H, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}

// Royal blue synthetic track apron with fine micro-grain
export function createApronTexture() {
  const c = createCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f3063';
  ctx.fillRect(0, 0, 512, 512);
  let s = 91;
  const r = () => ((s = (s * 48271) % 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(60,120,210,0.08)' : 'rgba(4,12,28,0.12)';
    ctx.fillRect(r() * 512, r() * 512, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(16, 16);
  return t;
}

// PTFE tension roof membrane with radial architectural seams
export function createRoofTexture() {
  const c = createCanvas(1024, 512);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#cfd8e3');
  g.addColorStop(0.55, '#eef3f8');
  g.addColorStop(1, '#b8c4d4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle PTFE seam ribs
  ctx.strokeStyle = 'rgba(45, 62, 86, 0.24)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 64; y < 512; y += 64) {
    ctx.strokeStyle = 'rgba(55, 72, 96, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

// Architectural brushed dark glass facade for corporate skybox ring
export function createSkyboxRingTexture() {
  const c = createCanvas(1024, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, 1024, 256);

  // Horizontal aluminum mullions
  ctx.fillStyle = '#253142';
  ctx.fillRect(0, 0, 1024, 18);
  ctx.fillRect(0, 238, 1024, 18);

  // Individual illuminated corporate suites behind glass
  let s = 337;
  const r = () => ((s = (s * 48271) % 0x7fffffff) / 0x7fffffff);
  const suiteW = 64;
  for (let x = 0; x < 1024; x += suiteW) {
    const lit = r() > 0.18;
    const warm = r() > 0.3;
    const sg = ctx.createLinearGradient(x, 22, x, 234);
    if (lit) {
      sg.addColorStop(0, warm ? 'rgba(255,206,128,0.58)' : 'rgba(185,220,255,0.45)');
      sg.addColorStop(0.55, warm ? 'rgba(195,132,58,0.38)' : 'rgba(85,130,185,0.28)');
      sg.addColorStop(1, 'rgba(20,18,16,0.92)');
    } else {
      sg.addColorStop(0, 'rgba(22,36,56,0.6)');
      sg.addColorStop(1, 'rgba(6,10,18,0.94)');
    }
    ctx.fillStyle = sg;
    ctx.fillRect(x + 3, 20, suiteW - 6, 216);

    // Subtle interior pendant lights & silhouettes
    if (lit) {
      ctx.fillStyle = warm ? 'rgba(255,235,180,0.85)' : 'rgba(220,240,255,0.8)';
      ctx.fillRect(x + 14, 42, 10, 4);
      ctx.fillRect(x + 40, 42, 10, 4);
      // Interior sofa / guest silhouettes
      ctx.fillStyle = 'rgba(10,8,6,0.65)';
      for (let g = 0; g < 3; g++) {
        ctx.beginPath();
        ctx.arc(x + 18 + g * 14, 178 + (r() * 8 - 4), 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + 12 + g * 14, 186, 12, 46);
      }
    }

    // Vertical glass mullion bars
    ctx.fillStyle = '#182230';
    ctx.fillRect(x, 18, 4, 220);
    ctx.fillRect(x + suiteW / 2, 18, 2, 220);
  }

  // Crisp subtle horizontal specular window highlight
  const sheen = ctx.createLinearGradient(0, 20, 0, 120);
  sheen.addColorStop(0, 'rgba(160,210,255,0.2)');
  sheen.addColorStop(1, 'rgba(160,210,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 20, 1024, 100);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(8, 1);
  return t;
}

// Dynamic LED Perimeter Advertising Ribbon
export function createLedRibbonController() {
  const c = createCanvas(2048, 128);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);

  let mode = 'normal'; // 'normal' | 'FOUR' | 'SIX' | 'WICKET'

  const render = (t = 0) => {
    if (mode === 'SIX' || mode === 'FOUR') {
      const flash = Math.sin(t * 14) > 0;
      const g = ctx.createLinearGradient(0, 0, 2048, 0);
      if (mode === 'SIX') {
        g.addColorStop(0, '#ff6b00');
        g.addColorStop(0.5, flash ? '#ffffff' : '#f59e0b');
        g.addColorStop(1, '#10b981');
      } else {
        g.addColorStop(0, '#0ea5e9');
        g.addColorStop(0.5, flash ? '#f8fafc' : '#38bdf8');
        g.addColorStop(1, '#1d4ed8');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 2048, 128);
      ctx.fillStyle = '#071226';
      ctx.font = '900 84px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let x = 256; x < 2048; x += 512) {
        ctx.fillText(mode === 'SIX' ? '★ SIX! ★' : '• FOUR! •', x, 68);
      }
    } else {
      // Sleek Indian cricket T20I partner ribbon (tricolor + royal India blue)
      ctx.fillStyle = '#071a3e';
      ctx.fillRect(0, 0, 2048, 128);

      // Subtle tricolor top & bottom accents
      ctx.fillStyle = '#ff7b1c';
      ctx.fillRect(0, 0, 2048, 12);
      ctx.fillStyle = '#138808';
      ctx.fillRect(0, 116, 2048, 12);

      const banners = [
        { text: 'INDIA vs AUSTRALIA · 3rd T20I', color: '#f8fafc', bg: '#0c2d6e' },
        { text: 'MATCH STARTS 7:00 PM IST', color: '#fbbf24', bg: '#081b40' },
        { text: 'SELECT YOUR SEAT LIVE IN 3D', color: '#38bdf8', bg: '#092452' },
        { text: 'GATES OPEN 4:30 PM · ₹850 ONWARDS', color: '#4ade80', bg: '#0b2238' },
      ];
      const segW = 2048 / banners.length;
      banners.forEach((b, idx) => {
        ctx.fillStyle = b.bg;
        ctx.fillRect(idx * segW + 2, 12, segW - 4, 104);
        ctx.fillStyle = b.color;
        ctx.font = '800 32px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.text, idx * segW + segW / 2, 66);
      });
    }
    tex.offset.x = (t * 0.03) % 1;
    tex.needsUpdate = true;
  };

  render(0);
  return {
    texture: tex,
    setMode: (m) => {
      mode = m;
    },
    update: render,
  };
}

// Dynamic twin Jumbotron 4K Scoreboard CanvasTexture
export function createJumbotronController() {
  const c = createCanvas(1024, 512);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const update = (state = {}) => {
    const {
      countdown = '02:49:18',
      tossTime = '6:30 PM IST',
      firstBall = '7:00 PM IST',
      availableTotal = 4820,
    } = state;

    // Deep broadcast slate gradient
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, '#04122e');
    bg.addColorStop(0.5, '#092459');
    bg.addColorStop(1, '#04122e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Tricolor top accent strip
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(0, 0, 341, 16);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(341, 0, 342, 16);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(683, 0, 341, 16);

    // Pre-match header
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('INDIA vs AUSTRALIA · 3rd T20I · AHMEDABAD', 44, 68);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(845, 57, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 26px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('OPEN', 980, 68);

    // Main Pre-Match Countdown Banner (NO mid-match fake score!)
    ctx.fillStyle = '#102f70';
    ctx.fillRect(38, 104, 948, 200);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 104, 948, 200);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 30px Inter, system-ui, sans-serif';
    ctx.fillText('FIRST BALL COUNTDOWN  ·  PRE-MATCH WARMUP', 512, 152);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 108px Inter, system-ui, sans-serif';
    ctx.fillText(countdown, 512, 260);

    // Match schedule & booking open row
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 32px Inter, system-ui, sans-serif';
    ctx.fillText(`TOSS: ${tossTime}`, 54, 366);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`1ST BALL: ${firstBall}`, 54, 418);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4ade80';
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.fillText(`${availableTotal.toLocaleString('en-IN')} SEATS AVAILABLE`, 970, 366);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 28px Inter, system-ui, sans-serif';
    ctx.fillText('SAT, 28 DEC · PICK YOUR SEAT IN 3D', 970, 418);

    // Bottom ticker
    ctx.fillStyle = '#030b1c';
    ctx.fillRect(0, 456, 1024, 56);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 25px Inter, system-ui, sans-serif';
    ctx.fillText('NARENDRA MODI STADIUM · GATES OPEN 4:30 PM IST · OFFICIAL PREVIEW', 512, 493);

    tex.needsUpdate = true;
  };

  update({});
  return { texture: tex, update };
}

// Soft radial glow sprite for floodlights, flares, and crowd phone torches
export function createGlowSpriteTexture(innerColor = '#ffffff', outerColor = 'rgba(255,255,255,0)') {
  const c = createCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.65, 'rgba(200,225,255,0.16)');
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Dark marble bar texture for Corporate Skybox 07
export function createDarkMarbleTexture() {
  const c = createCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(220,195,150,0.22)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 18; v++) {
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < 512) {
      x += (Math.random() - 0.5) * 44;
      y += 28 + Math.random() * 24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Warm acoustic walnut wood slats texture for Corporate Skybox ceiling
export function createWoodSlatTexture() {
  const c = createCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#241810';
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 24) {
    ctx.fillStyle = (x / 24) % 2 === 0 ? '#5b3a22' : '#4a2f1c';
    ctx.fillRect(x, 0, 16, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

// Procedural dark city building facade texture with realistic lit apartment/office windows
export function createCityFacadeTexture() {
  const c = createCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e1420';
  ctx.fillRect(0, 0, 256, 512);
  let s = 4421;
  const r = () => ((s = (s * 48271) % 0x7fffffff) / 0x7fffffff);
  const cols = 12;
  const rows = 36;
  const cw = 256 / cols;
  const rh = 512 / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (r() < 0.36) {
        const warm = r() > 0.25;
        ctx.fillStyle = warm
          ? `rgba(255, ${185 + Math.floor(r() * 45)}, ${105 + Math.floor(r() * 45)}, ${0.42 + r() * 0.45})`
          : `rgba(165, 210, 255, ${0.32 + r() * 0.4})`;
        ctx.fillRect(x * cw + 4, y * rh + 4, cw - 8, rh - 7);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Realistic concrete step & seat texture for stadium bowl
export function createConcreteTexture() {
  const c = createCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a323e';
  ctx.fillRect(0, 0, 512, 512);
  let s = 777;
  const r = () => ((s = (s * 48271) % 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 18000; i++) {
    ctx.fillStyle = r() > 0.5 ? 'rgba(120,135,155,0.06)' : 'rgba(10,14,20,0.09)';
    ctx.fillRect(r() * 512, r() * 512, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
}

// Monumental 3D Narendra Modi Stadium, Ahmedabad (1 unit = 1m, Y-up)
// Dual-tier 48-section bowl, stepped rows & aisles, ~30k instanced India-blue crowd,
// phone torches, waving tricolor flags, Corporate Skybox 07 full 3D interior,
// twin giant live Jumbotrons, PTFE membrane canopy, 360° pillarless LED floodlight ring,
// volumetric light shafts, fireworks bursts, Ahmedabad night skyline, and ?clay export mode.

import * as THREE from 'three';
import { STADIUM, bowlPoint, mulberry32 } from './config.js';
import {
  createOutfieldTextures,
  createApronTexture,
  createRoofTexture,
  createSkyboxRingTexture,
  createGlowSpriteTexture,
  createDarkMarbleTexture,
  createWoodSlatTexture,
  createConcreteTexture,
  createCityFacadeTexture,
  createStadiumSeatBowlTexture,
} from './textures.js';

// Helper: create curved solid stepped tier wedge geometry for a single section
function createTierWedgeGeometry(tc, a0, a1, rows, includeRisers = true) {
  const segs = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const rx = THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, t);
    const rz = THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, t);
    const y = THREE.MathUtils.lerp(tc.yIn, tc.yOut, t);

    for (let s = 0; s <= segs; s++) {
      const a = THREE.MathUtils.lerp(a0, a1, s / segs);
      positions.push(Math.sin(a) * rx, y, Math.cos(a) * rz);
      uvs.push(s / segs, t);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rows; r++) {
    for (let s = 0; s < segs; s++) {
      const i0 = r * stride + s;
      const i1 = i0 + 1;
      const i2 = (r + 1) * stride + s;
      const i3 = i2 + 1;
      // Upward-facing winding
      indices.push(i0, i1, i3);
      indices.push(i0, i3, i2);
    }
  }

  // Slight inner front lip drop for crisp architectural rim
  if (includeRisers) {
    const baseOffset = positions.length / 3;
    for (let s = 0; s <= segs; s++) {
      const a = THREE.MathUtils.lerp(a0, a1, s / segs);
      positions.push(Math.sin(a) * tc.rxIn, tc.yIn, Math.cos(a) * tc.rzIn);
      uvs.push(s / segs, 0);
      positions.push(Math.sin(a) * tc.rxIn, tc.yIn - 1.2, Math.cos(a) * tc.rzIn);
      uvs.push(s / segs, 0.05);
    }
    for (let s = 0; s < segs; s++) {
      const i0 = baseOffset + s * 2;
      const i1 = i0 + 1;
      const i2 = i0 + 2;
      const i3 = i0 + 3;
      indices.push(i0, i1, i3);
      indices.push(i0, i3, i2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Create curved ring shell (open cylinder with elliptical rx/rz)
function createEllipticalWallGeometry(rx, rz, yBottom, yTop, segs = 128, aStart = 0, aLen = Math.PI * 2) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const a = aStart + u * aLen;
    const x = Math.sin(a) * rx;
    const z = Math.cos(a) * rz;
    positions.push(x, yBottom, z);
    uvs.push(u, 0);
    positions.push(x, yTop, z);
    uvs.push(u, 1);
  }
  for (let s = 0; s < segs; s++) {
    const i0 = s * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    // Inward facing wall
    indices.push(i0, i2, i3);
    indices.push(i0, i3, i1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Create elliptical flat/sloped annulus (for roof canopy, blue apron, plaza)
function createEllipticalRingGeometry(rxIn, rzIn, yIn, rxOut, rzOut, yOut, segs = 128) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const a = u * Math.PI * 2;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    positions.push(sin * rxIn, yIn, cos * rzIn);
    uvs.push(u, 0);
    positions.push(sin * rxOut, yOut, cos * rzOut);
    uvs.push(u, 1);
  }
  for (let s = 0; s < segs; s++) {
    const i0 = s * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    indices.push(i0, i2, i3);
    indices.push(i0, i3, i1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildStadium(scene, sections, ledRibbon, jumbotron, isClayMode = false) {
  const root = new THREE.Group();
  root.name = 'narendra_modi_stadium';
  scene.add(root);

  const glowTex = createGlowSpriteTexture();
  const claySwapList = []; // { mesh, realMat, clayMat }
  const hideInClay = [];

  const registerMat = (mesh, realMat, clayColor = 0x262932) => {
    const clayMat = new THREE.MeshStandardMaterial({
      color: clayColor,
      roughness: 0.92,
      metalness: 0.04,
      side: realMat.side || THREE.FrontSide,
    });
    claySwapList.push({ mesh, realMat, clayMat });
    mesh.material = isClayMode ? clayMat : realMat;
  };

  // =========================================================================
  // 1. NIGHT SKY DOME & AHMEDABAD URBAN HORIZON
  // =========================================================================
  const skyGeo = new THREE.SphereGeometry(900, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x040916) },
      uMid: { value: new THREE.Color(0x0c1b36) },
      uHorizon: { value: new THREE.Color(0x282132) },
      uGlow: { value: new THREE.Color(0x4a2f22) },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uHorizon, uGlow;
      varying vec3 vWorld;
      void main() {
        float h = clamp(vWorld.y, -0.1, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.20, 0.78, h));
        float band = exp(-pow((h - 0.02) * 10.0, 2.0));
        col += uGlow * band * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);
  hideInClay.push(skyDome);

  // Subtle stars high in Ahmedabad twilight sky
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  const sRng = mulberry32(8891);
  for (let i = 0; i < starCount; i++) {
    const theta = sRng() * Math.PI * 2;
    const phi = 0.14 + sRng() * (Math.PI * 0.36);
    const r = 780;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xe2e8f0, size: 1.8, transparent: true, opacity: 0.65 })
  );
  scene.add(stars);
  hideInClay.push(stars);

  // Outer ground plane + concrete concourse apron
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.94, metalness: 0.06 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(780, 72), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.3;
  ground.receiveShadow = true;
  root.add(ground);

  // Illuminated plaza ring surrounding stadium exterior
  const plazaGeo = createEllipticalRingGeometry(156, 162, -0.05, 228, 234, -0.1, 96);
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0x1c2330,
    roughness: 0.85,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  registerMat(plaza, plazaMat, 0x1c1e24);
  root.add(plaza);

  // Procedural Ahmedabad night skyline towers with realistic glowing multi-floor window matrix
  const bldgGroup = new THREE.Group();
  const bRng = mulberry32(31415);
  const cityTex = createCityFacadeTexture();
  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const bMat = new THREE.MeshStandardMaterial({
    color: 0x1a2232,
    map: cityTex,
    emissive: 0xffd08a,
    emissiveMap: cityTex,
    emissiveIntensity: 0.42,
    roughness: 0.65,
    metalness: 0.3,
  });
  const bCount = 220;
  const bInst = new THREE.InstancedMesh(bGeo, bMat, bCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bCount; i++) {
    const a = bRng() * Math.PI * 2;
    const dist = 240 + bRng() * 290;
    const w = 14 + bRng() * 24;
    const d = 14 + bRng() * 24;
    const h = 16 + Math.pow(bRng(), 1.9) * 86;
    const bx = Math.sin(a) * dist;
    const bz = Math.cos(a) * dist;
    dummy.position.set(bx, h / 2 - 0.3, bz);
    dummy.rotation.set(0, a + bRng() * 0.4, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    bInst.setMatrixAt(i, dummy.matrix);
  }
  bInst.instanceMatrix.needsUpdate = true;
  bldgGroup.add(bInst);
  root.add(bldgGroup);

  // Dense shimmering Ahmedabad radial arterial street lights & city carpet around plaza
  const cityLightPos = [];
  const cityLightCol = [];
  const cRng = mulberry32(9901);
  // Scattered dense urban street lights
  for (let i = 0; i < 1600; i++) {
    const a = cRng() * Math.PI * 2;
    const r = 168 + Math.pow(cRng(), 0.72) * 380;
    cityLightPos.push(Math.sin(a) * r, 0.8 + cRng() * 2.2, Math.cos(a) * r);
    const col = new THREE.Color().setHSL(cRng() > 0.2 ? 0.075 + cRng() * 0.04 : 0.56, 0.9, 0.66);
    cityLightCol.push(col.r, col.g, col.b);
  }
  // 8 radial glowing arterial approach roads leading straight to Narendra Modi Stadium gates
  for (let road = 0; road < 8; road++) {
    const ra = (road / 8) * Math.PI * 2 + 0.18;
    for (let step = 0; step < 36; step++) {
      const dist = 172 + step * 9.5;
      for (const lane of [-4.5, 4.5]) {
        const px = Math.sin(ra) * dist + Math.cos(ra) * lane;
        const pz = Math.cos(ra) * dist - Math.sin(ra) * lane;
        cityLightPos.push(px, 1.4, pz);
        const col = new THREE.Color(lane < 0 ? 0xffb35c : 0xeef6ff);
        cityLightCol.push(col.r, col.g, col.b);
      }
    }
  }
  const clGeo = new THREE.BufferGeometry();
  clGeo.setAttribute('position', new THREE.Float32BufferAttribute(cityLightPos, 3));
  clGeo.setAttribute('color', new THREE.Float32BufferAttribute(cityLightCol, 3));
  const cityLights = new THREE.Points(
    clGeo,
    new THREE.PointsMaterial({
      size: 6.2,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  root.add(cityLights);
  hideInClay.push(cityLights);

  // Exterior structural shell (concrete facade wrapping outer bowl so orbit looks realistic from outside!)
  const extShellGeo = createEllipticalWallGeometry(156, 162, -0.5, 53.8, 96);
  const extShellMat = new THREE.MeshStandardMaterial({
    color: 0x1b2330,
    roughness: 0.78,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  const extShell = new THREE.Mesh(extShellGeo, extShellMat);
  registerMat(extShell, extShellMat, 0x1f2229);
  root.add(extShell);

  // Exterior vertical architectural louver ribs
  const ribGeo = new THREE.BoxGeometry(1.1, 53, 3.6);
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
  const ribCount = 72;
  const ribInst = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * 157.4, 26.2, Math.cos(a) * 163.4);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ribInst.setMatrixAt(i, dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  root.add(ribInst);

  // Subtle exterior tricolor crown ring LEDs around upper roofline!
  const makeCrownRing = (y, colorHex) => {
    const pts = [];
    for (let s = 0; s <= 128; s++) {
      const a = (s / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.sin(a) * 162.2, y, Math.cos(a) * 168.2));
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 }));
    root.add(l);
    hideInClay.push(l);
  };
  makeCrownRing(54.2, 0xff7b1c); // saffron
  makeCrownRing(53.4, 0xf8fafc); // white
  makeCrownRing(52.6, 0x16a34a); // green

  // =========================================================================
  // 2. PLAYING FIELD, BOUNDARY ROPE, LED PERIMETER & SIGHTSCREENS
  // =========================================================================
  const { map: fieldMap, roughnessMap: fieldRough, bumpMap: fieldBump } = createOutfieldTextures();
  const fieldGeo = new THREE.PlaneGeometry(STADIUM.fieldRx * 2, STADIUM.fieldRz * 2);
  fieldGeo.rotateX(-Math.PI / 2);
  const fieldMat = new THREE.MeshStandardMaterial({
    map: fieldMap,
    roughnessMap: fieldRough,
    bumpMap: fieldBump,
    bumpScale: 0.09,
    roughness: 0.80,
    metalness: 0.06,
  });
  const fieldMesh = new THREE.Mesh(fieldGeo, fieldMat);
  fieldMesh.receiveShadow = true;
  // Circular/oval clip mask via apron ring sitting at y = 0.04
  registerMat(fieldMesh, fieldMat, 0x26382b);
  root.add(fieldMesh);

  // Royal Blue Synthetic Track Apron (clips outfield edges neatly into true cricket oval!)
  const apronTex = createApronTexture();
  const apronGeo = createEllipticalRingGeometry(
    STADIUM.fieldRx - 0.8, STADIUM.fieldRz - 0.8, 0.04,
    STADIUM.apronRx + 1.5, STADIUM.apronRz + 1.5, 0.04, 128
  );
  const apronMat = new THREE.MeshStandardMaterial({
    map: apronTex,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.receiveShadow = true;
  registerMat(apronMesh, apronMat, 0x1a202c);
  root.add(apronMesh);

  // White cushioned cricket boundary rope (exact ellipse!)
  const ropePts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    ropePts.push(new THREE.Vector3(Math.sin(a) * STADIUM.boundaryRx, 0.16, Math.cos(a) * STADIUM.boundaryRz));
  }
  const ropeCurve = new THREE.CatmullRomCurve3(ropePts, true);
  const ropeGeo = new THREE.TubeGeometry(ropeCurve, 160, 0.22, 8, true);
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    emissive: 0x334155,
    emissiveIntensity: 0.18,
    roughness: 0.48,
  });
  const boundaryRope = new THREE.Mesh(ropeGeo, ropeMat);
  root.add(boundaryRope);

  // Subtle realistic boundary sponsor foam wedges lining the blue apron outside the rope
  const wedgeGeo = new THREE.BoxGeometry(2.8, 0.34, 0.42);
  const wedgeMatBlue = new THREE.MeshStandardMaterial({ color: 0x0b357d, roughness: 0.52 });
  const wedgeMatSaff = new THREE.MeshStandardMaterial({ color: 0xd96b1f, roughness: 0.52 });
  const wedgeCount = 48;
  const wInstBlue = new THREE.InstancedMesh(wedgeGeo, wedgeMatBlue, wedgeCount / 2);
  const wInstSaff = new THREE.InstancedMesh(wedgeGeo, wedgeMatSaff, wedgeCount / 2);
  let wb = 0, ws = 0;
  for (let i = 0; i < wedgeCount; i++) {
    const a = (i / wedgeCount) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * (STADIUM.boundaryRx + 2.2), 0.17, Math.cos(a) * (STADIUM.boundaryRz + 2.2));
    dummy.lookAt(0, 0.17, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    if (i % 2 === 0) wInstBlue.setMatrixAt(wb++, dummy.matrix);
    else wInstSaff.setMatrixAt(ws++, dummy.matrix);
  }
  wInstBlue.instanceMatrix.needsUpdate = true;
  wInstSaff.instanceMatrix.needsUpdate = true;
  root.add(wInstBlue, wInstSaff);

  // Curved glowing LED Perimeter Advertising Ribbon
  const ledGeo = createEllipticalWallGeometry(STADIUM.ledRx, STADIUM.ledRz, 0.05, 1.32, 128);
  const ledMat = new THREE.MeshBasicMaterial({
    map: ledRibbon.texture,
    side: THREE.DoubleSide,
  });
  const ledMesh = new THREE.Mesh(ledGeo, ledMat);
  registerMat(ledMesh, ledMat, 0x1e222b);
  root.add(ledMesh);

  // Motorized White Louvered Sightscreens at North & South Ends (behind stumps!)
  const sightMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.4 });
  for (const dir of [-1, 1]) {
    const sg = new THREE.Group();
    sg.position.set(0, 0, dir * (STADIUM.fieldRz + 1.8));
    const screen = new THREE.Mesh(new THREE.BoxGeometry(18.0, 6.8, 0.42), sightMat);
    screen.position.y = 4.0;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(19.0, 7.5, 0.58), frameMat);
    frame.position.set(0, 3.85, dir * 0.36);
    const baseLed = new THREE.Mesh(new THREE.BoxGeometry(18.4, 0.55, 0.72), new THREE.MeshBasicMaterial({ color: 0x0c2d6e }));
    baseLed.position.set(0, 0.4, -dir * 0.05);
    sg.add(screen, frame, baseLed);
    root.add(sg);
  }

  // Covered Team Dugouts near Pavilion Side (South-West & South-East apron)
  for (const side of [-1, 1]) {
    const dg = new THREE.Group();
    dg.position.set(side * 22, 0, STADIUM.fieldRz - 0.8);
    dg.rotation.y = side * -0.26;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.25, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
    );
    canopy.position.y = 2.6;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 2.5, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    back.position.set(0, 1.3, 1.6);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 2.4, 0.1),
      new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22, roughness: 0.1 })
    );
    glass.position.set(0, 1.3, -1.5);
    dg.add(canopy, back, glass);
    root.add(dg);
  }

  // Subtle Lower Bowl Retaining Wall (dark slate concrete below Row 1)
  const retWallGeo = createEllipticalWallGeometry(STADIUM.lowerTier.rxIn, STADIUM.lowerTier.rzIn, 0, 2.9, 128);
  const retWallMat = new THREE.MeshStandardMaterial({ color: 0x18202c, roughness: 0.8, side: THREE.DoubleSide });
  const retWall = new THREE.Mesh(retWallGeo, retWallMat);
  registerMat(retWall, retWallMat, 0x1c1e24);
  root.add(retWall);

  // =========================================================================
  // 3. TWO-TIER 48-SECTION BOWL + HOVER OVERLAYS + STEATS + 30k+ CROWD!
  // =========================================================================
  const concreteTex = createConcreteTexture();
  const hoverMeshes = [];
  const sectionMeshMap = new Map();

  // Base concrete under-bowl so radial stair aisles look solid dark concrete
  const lowerSubGeo = createEllipticalRingGeometry(
    STADIUM.lowerTier.rxIn, STADIUM.lowerTier.rzIn, STADIUM.lowerTier.yIn - 0.12,
    STADIUM.lowerTier.rxOut, STADIUM.lowerTier.rzOut, STADIUM.lowerTier.yOut - 0.12, 128
  );
  const upperSubGeo = createEllipticalRingGeometry(
    STADIUM.upperTier.rxIn, STADIUM.upperTier.rzIn, STADIUM.upperTier.yIn - 0.12,
    STADIUM.upperTier.rxOut, STADIUM.upperTier.rzOut, STADIUM.upperTier.yOut - 0.12, 128
  );
  const subBowlMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0x262f3d,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const lowerSub = new THREE.Mesh(lowerSubGeo, subBowlMat);
  const upperSub = new THREE.Mesh(upperSubGeo, subBowlMat);
  registerMat(lowerSub, subBowlMat, 0x1c1f26);
  registerMat(upperSub, subBowlMat, 0x1c1f26);
  root.add(lowerSub, upperSub);

  // High-res procedural stepped concrete + Narendra Modi Stadium blue/saffron bucket seat mosaic!
  const bowlBlue = createStadiumSeatBowlTexture(false);
  const bowlWarm = createStadiumSeatBowlTexture(true);

  // Build stepped wedge + exact hover mesh for each of 48 sections!
  for (const sec of sections) {
    const tc = sec.tierConfig;
    const baseGeo = createTierWedgeGeometry(tc, sec.a0, sec.a1, tc.rows, true);
    const isWarmMosaic = sec.index % 3 === 1 && sec.tier === 'upper';
    const bTex = isWarmMosaic ? bowlWarm : bowlBlue;
    const realMat = new THREE.MeshStandardMaterial({
      map: bTex.map,
      bumpMap: bTex.bumpMap,
      bumpScale: 0.24,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const baseMesh = new THREE.Mesh(baseGeo, realMat);
    baseMesh.receiveShadow = true;
    registerMat(baseMesh, realMat, sec.tier === 'lower' ? 0x252832 : 0x21242d);
    root.add(baseMesh);

    // Exact razor-tight hover highlight overlay matching ONLY this section's seats!
    const hoverGeo = createTierWedgeGeometry(
      { ...tc, yIn: tc.yIn + 0.35, yOut: tc.yOut + 0.35 },
      sec.a0, sec.a1, 6, false
    );
    const hoverMat = new THREE.MeshBasicMaterial({
      color: sec.bandInfo.hex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const hoverMesh = new THREE.Mesh(hoverGeo, hoverMat);
    hoverMesh.userData = { sectionId: sec.id, section: sec };
    root.add(hoverMesh);
    hoverMeshes.push(hoverMesh);
    sectionMeshMap.set(sec.id, hoverMesh);

    // Thin glowing border outline visible when hovered/selected
    const edgesPts = [];
    for (let s = 0; s <= 6; s++) {
      const a = THREE.MathUtils.lerp(sec.a0, sec.a1, s / 6);
      edgesPts.push(new THREE.Vector3(Math.sin(a) * tc.rxIn, tc.yIn + 0.48, Math.cos(a) * tc.rzIn));
    }
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      edgesPts.push(new THREE.Vector3(
        Math.sin(sec.a1) * THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, t),
        THREE.MathUtils.lerp(tc.yIn, tc.yOut, t) + 0.48,
        Math.cos(sec.a1) * THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, t)
      ));
    }
    for (let s = 6; s >= 0; s--) {
      const a = THREE.MathUtils.lerp(sec.a0, sec.a1, s / 6);
      edgesPts.push(new THREE.Vector3(Math.sin(a) * tc.rxOut, tc.yOut + 0.48, Math.cos(a) * tc.rzOut));
    }
    for (let s = 4; s >= 0; s--) {
      const t = s / 4;
      edgesPts.push(new THREE.Vector3(
        Math.sin(sec.a0) * THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, t),
        THREE.MathUtils.lerp(tc.yIn, tc.yOut, t) + 0.48,
        Math.cos(sec.a0) * THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, t)
      ));
    }
    const outlineMat = new THREE.LineBasicMaterial({
      color: sec.bandInfo.hex,
      transparent: true,
      opacity: 0.0,
    });
    const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgesPts), outlineMat);
    hoverMesh.userData.outline = outline;
    root.add(outline);
  }

  // Realistic grounded seated early-arriving spectators (muted night hues, seated flush!)
  const crowdGeo = new THREE.CapsuleGeometry(0.24, 0.30, 5, 8);
  const crowdMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
  });
  const headGeo = new THREE.SphereGeometry(0.155, 6, 5);
  const headMat = new THREE.MeshStandardMaterial({ color: 0x2c1f19, roughness: 0.92 });

  const crowdEntries = [];
  const torchPositions = [];
  const flagEntries = [];
  const pRng = mulberry32(20261225);

  // India-centric crowd shirt palette (dominant India blue + white + saffron accents!)
  const shirtPalette = [
    new THREE.Color(0x0f56c6), // India blue
    new THREE.Color(0x164ea3), // deep India blue
    new THREE.Color(0x1d6ce0), // bright India jersey
    new THREE.Color(0x0b2c66), // navy
    new THREE.Color(0xe6ecf5), // white jersey
    new THREE.Color(0xd96b27), // saffron accent
    new THREE.Color(0x1f7a4c), // emerald accent
    new THREE.Color(0x1c2536), // dark casual
  ];

  // Dense packed full-house crowd across EVERY stepped row (with camera sightline clearance!)
  const camClearZones = [
    new THREE.Vector3(-90, 14.5, 14),
    new THREE.Vector3(4, 21.8, 108),
    new THREE.Vector3(22, 18.8, -104),
    new THREE.Vector3(124, 41.2, -12),
    new THREE.Vector3(70, 44.0, 114),
    new THREE.Vector3(-106, 48.0, -84),
  ];
  // Track crowd instance indices per section so opening a block clears its static silhouettes
  const crowdIndexBySection = new Map();
  const crowdBaseMatrices = [];
  const headBaseMatrices = [];

  for (const sec of sections) {
    const tc = sec.tierConfig;
    crowdIndexBySection.set(sec.id, []);
    const rowStep = 1;
    const seatStep = 1;
    for (let r = 0; r < tc.rows; r += rowStep) {
      const rt = (r + 0.5) / tc.rows;
      const rx = THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, rt);
      const rz = THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, rt);
      const y = THREE.MathUtils.lerp(tc.yIn, tc.yOut, rt);
      const cols = Math.floor(tc.seatsPerRow * 0.85);
      for (let c = 0; c < cols; c += seatStep) {
        const ct = (c + 0.5) / cols;
        const a = THREE.MathUtils.lerp(sec.a0 + 0.008, sec.a1 - 0.008, ct);
        // PRE-MATCH: ~22% early-arriving spectators so the bowl visibly looks open for ticket booking!
        if (pRng() > 0.22) continue;
        const jitterA = (pRng() - 0.5) * 0.006;
        const px = Math.sin(a + jitterA) * rx;
        const pz = Math.cos(a + jitterA) * rz;
        let tooClose = false;
        for (const cp of camClearZones) {
          if (Math.hypot(px - cp.x, pz - cp.z) < 7.5 && Math.abs(y + 1.2 - cp.y) < 5.0) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        const sColor = pRng() < 0.62
          ? shirtPalette[Math.floor(pRng() * 3)]
          : shirtPalette[Math.floor(pRng() * shirtPalette.length)];
        const entryIdx = crowdEntries.length;
        crowdIndexBySection.get(sec.id).push(entryIdx);
        crowdEntries.push({ x: px, y: y + 0.36, z: pz, a, sColor, scale: 0.82 + pRng() * 0.2 });

        // Keep pre-match torches subtle & rare (prevents stray floating white blobs in empty blocks!)
        if (pRng() < 0.015) {
          torchPositions.push(px, y + 1.05 + pRng() * 0.25, pz);
        }
        if (pRng() < 0.012) {
          flagEntries.push({ x: px, y: y + 1.25, z: pz, a });
        }
      }
    }
  }

  const crowdInst = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdEntries.length);
  const headInst = new THREE.InstancedMesh(headGeo, headMat, crowdEntries.length);
  crowdEntries.forEach((e, i) => {
    dummy.position.set(e.x, e.y, e.z);
    dummy.rotation.set(0, e.a + Math.PI, 0);
    dummy.scale.set(1, e.scale, 1);
    dummy.updateMatrix();
    crowdInst.setMatrixAt(i, dummy.matrix);
    crowdBaseMatrices.push(dummy.matrix.clone());
    crowdInst.setColorAt(i, e.sColor);

    dummy.position.set(e.x, e.y + 0.62 * e.scale, e.z);
    dummy.scale.setScalar(e.scale);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);
    headBaseMatrices.push(dummy.matrix.clone());
  });
  crowdInst.instanceMatrix.needsUpdate = true;
  if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  registerMat(crowdInst, crowdMat, 0x353944);
  root.add(crowdInst, headInst);

  // Twinkling crowd phone torches (pure night magic!)
  const torchGeo = new THREE.BufferGeometry();
  torchGeo.setAttribute('position', new THREE.Float32BufferAttribute(torchPositions, 3));
  const torchMat = new THREE.PointsMaterial({
    color: 0xfff3d4,
    size: 2.3,
    map: glowTex,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const torches = new THREE.Points(torchGeo, torchMat);
  root.add(torches);
  hideInClay.push(torches);

  // Subtle waving Indian Tricolor flags in the crowd!
  const flagTexCanvas = document.createElement('canvas');
  flagTexCanvas.width = 64;
  flagTexCanvas.height = 42;
  const fctx = flagTexCanvas.getContext('2d');
  fctx.fillStyle = '#ff7b1c';
  fctx.fillRect(0, 0, 64, 14);
  fctx.fillStyle = '#ffffff';
  fctx.fillRect(0, 14, 64, 14);
  fctx.fillStyle = '#138808';
  fctx.fillRect(0, 28, 64, 14);
  fctx.strokeStyle = '#000080';
  fctx.lineWidth = 1.6;
  fctx.beginPath();
  fctx.arc(32, 21, 5, 0, Math.PI * 2);
  fctx.stroke();
  const flagTex = new THREE.CanvasTexture(flagTexCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagMeshGroup = new THREE.Group();
  const flagGeo = new THREE.PlaneGeometry(2.3, 1.45, 4, 1);
  const flagMat = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide });
  // Clear oversized foreground flags away from Corporate Skybox 07 glass facade
  const vipFlagClear = bowlPoint(121.2, 126.2, 24.1, STADIUM.vipBox.angle);
  flagEntries
    .filter((fe) => Math.hypot(fe.x - vipFlagClear.x, fe.z - vipFlagClear.z) > 28)
    .slice(0, 52)
    .forEach((fe, idx) => {
      const fm = new THREE.Mesh(flagGeo, flagMat);
      fm.position.set(fe.x, fe.y + 1.0, fe.z);
      fm.rotation.y = fe.a + Math.PI * 0.5;
      fm.userData = { baseY: fm.position.y, phase: idx * 0.7 };
      flagMeshGroup.add(fm);
    });
  root.add(flagMeshGroup);
  hideInClay.push(flagMeshGroup);

  // =========================================================================
  // 4. MID-TIER GLASS CORPORATE SKYBOX RING + DETAILED BOX 07 INTERIOR!
  // =========================================================================
  // Mid-tier skybox ring wall WITH clean cutout right at Corporate Skybox 07!
  const skyboxRingTex = createSkyboxRingTexture();
  const gapHalf = 0.088; // exact angular aperture for Box 07 glass facade
  const aStartAfter = STADIUM.vipBox.angle + gapHalf;
  const aLen = Math.PI * 2 - gapHalf * 2;
  const ringWallGeo = createEllipticalWallGeometry(
    STADIUM.skyboxRing.rxIn, STADIUM.skyboxRing.rzIn,
    STADIUM.skyboxRing.yBottom, STADIUM.skyboxRing.yTop, 128, aStartAfter, aLen
  );
  const ringWallMat = new THREE.MeshStandardMaterial({
    map: skyboxRingTex,
    roughness: 0.25,
    metalness: 0.65,
    emissive: 0xffb35c,
    emissiveMap: skyboxRingTex,
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  const ringWall = new THREE.Mesh(ringWallGeo, ringWallMat);
  registerMat(ringWall, ringWallMat, 0x1a1e26);
  root.add(ringWall);

  // Sleek glowing LED Fascia Ribbon wrapping the upper-deck lip!
  const fasciaGeo = createEllipticalWallGeometry(
    STADIUM.upperTier.rxIn - 0.5, STADIUM.upperTier.rzIn - 0.5,
    STADIUM.skyboxRing.yTop - 0.3, STADIUM.upperTier.yIn + 0.55, 128
  );
  const fasciaMat = new THREE.MeshBasicMaterial({ map: ledRibbon.texture, side: THREE.DoubleSide });
  const fasciaMesh = new THREE.Mesh(fasciaGeo, fasciaMat);
  registerMat(fasciaMesh, fasciaMat, 0x20242e);
  root.add(fasciaMesh);

  // Detailed 3D Interior Room: Corporate Skybox 07 (you fly straight inside on checkout!)
  const vipGroup = new THREE.Group();
  const vb = STADIUM.vipBox;
  const vipAnchor = bowlPoint(116.8, 121.8, vb.yFloor, vb.angle);
  vipGroup.position.set(vipAnchor.x, vipAnchor.y, vipAnchor.z);
  vipGroup.lookAt(0, vb.yFloor, 0); // local +Z faces straight across pitch!

  const marbleTex = createDarkMarbleTexture();
  const woodTex = createWoodSlatTexture();

  // Floor (polished dark oak/slate)
  const vFloor = new THREE.Mesh(
    new THREE.BoxGeometry(vb.width, 0.3, vb.depth),
    new THREE.MeshStandardMaterial({ color: 0x1c1816, roughness: 0.35, metalness: 0.15 })
  );
  vFloor.position.set(0, 0, -2.5);
  vipGroup.add(vFloor);

  // Warm acoustic wood-slat ceiling
  const vCeil = new THREE.Mesh(
    new THREE.BoxGeometry(vb.width, 0.35, vb.depth),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 })
  );
  vCeil.position.set(0, 5.4, -2.5);
  vipGroup.add(vCeil);

  // Side & rear walls (deep charcoal with warm brass trim!)
  const wallDark = new THREE.MeshStandardMaterial({ color: 0x171a22, roughness: 0.72 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(vb.width, 5.4, 0.35), wallDark);
  backWall.position.set(0, 2.7, -7.0);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, vb.depth), wallDark);
  leftWall.position.set(-vb.width / 2, 2.7, -2.5);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.4, vb.depth), wallDark);
  rightWall.position.set(vb.width / 2, 2.7, -2.5);
  vipGroup.add(backWall, leftWall, rightWall);

  // Curved dark marble bar counter overlooking the glass balustrade
  const barMat = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.22, metalness: 0.28 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a34f, roughness: 0.28, metalness: 0.85 });
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.18, 1.35), barMat);
  barTop.position.set(0, 1.18, 0.45);
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.12, 1.05), wallDark);
  barBase.position.set(0, 0.56, 0.45);
  const brassRail = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.06, 0.06), brassMat);
  brassRail.position.set(0, 1.05, -0.18);
  vipGroup.add(barTop, barBase, brassRail);

  // Plush charcoal & brass hospitality stools along the bar overlooking the cricket pitch!
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.55 });
  for (const sx of [-4.0, -1.6, 1.6, 4.0]) {
    const stool = new THREE.Group();
    stool.position.set(sx, 0, -0.45);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.78, 10), brassMat);
    pole.position.y = 0.39;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 14), brassMat);
    base.position.y = 0.03;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.12, 14), leatherMat);
    seat.position.y = 0.82;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.1), leatherMat);
    back.position.set(0, 1.04, -0.26);
    stool.add(pole, base, seat, back);
    vipGroup.add(stool);
  }

  // Under-bar warm recessed LED hospitality cove strip
  const underBarLed = new THREE.Mesh(
    new THREE.BoxGeometry(11.1, 0.04, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  underBarLed.position.set(0, 1.06, -0.09);
  vipGroup.add(underBarLed);

  // Faceted crystal stemware glasses + chilled champagne bottle & brushed brass ice bucket
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2f1ff,
    transparent: true,
    opacity: 0.42,
    roughness: 0.04,
    metalness: 0.15,
  });
  for (const gx of [-2.95, -2.55, 2.45, 2.85]) {
    const stemFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 12), crystalMat);
    stemFoot.position.set(gx, 1.28, 0.52);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.11, 8), crystalMat);
    stem.position.set(gx, 1.34, 0.52);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.16, 12), crystalMat);
    bowl.position.set(gx, 1.46, 0.52);
    vipGroup.add(stemFoot, stem, bowl);
  }
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.115, 0.30, 18), brassMat);
  bucket.position.set(0, 1.42, 0.54);
  const bottleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.055, 0.28, 14),
    new THREE.MeshStandardMaterial({ color: 0x163820, roughness: 0.18, metalness: 0.25 })
  );
  bottleBody.position.set(0.02, 1.58, 0.54);
  bottleBody.rotation.z = -0.18;
  const foilNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.034, 0.12, 12), brassMat);
  foilNeck.position.set(0.055, 1.76, 0.54);
  foilNeck.rotation.z = -0.18;
  vipGroup.add(bucket, bottleBody, foilNeck);

  // Refined warm pendant lamps tucked near top glass ceiling frame (ZERO view obstruction or bloom blowout!)
  for (const lx of [-4.2, 0, 4.2]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), brassMat);
    cord.position.set(lx, 4.95, 0.35);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0xe6c78c, emissive: 0xffa83c, emissiveIntensity: 0.42, roughness: 0.38, metalness: 0.25 })
    );
    shade.position.set(lx, 4.55, 0.35);
    vipGroup.add(cord, shade);
  }

  // Frameless floor-to-ceiling glass mullion facade facing the live stadium pitch
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x1e242f, roughness: 0.35, metalness: 0.8 });
  for (const mx of [-8.5, -3.6, 3.6, 8.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.4, 0.22), mullionMat);
    col.position.set(mx, 2.7, 2.05);
    vipGroup.add(col);
  }
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(vb.width - 0.5, 5.2),
    new THREE.MeshPhysicalMaterial({ color: 0xaad8ff, transparent: true, opacity: 0.06, roughness: 0.04, side: THREE.DoubleSide })
  );
  glassPane.position.set(0, 2.65, 2.05);
  vipGroup.add(glassPane);

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(vb.width, 0.08, 0.14), brassMat);
  railTop.position.set(0, 1.15, 1.9);
  vipGroup.add(railTop);

  // Wall-mounted Live Match TV screen inside left wall
  const vipTV = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.45),
    new THREE.MeshBasicMaterial({ map: jumbotron.texture })
  );
  vipTV.position.set(-8.2, 2.9, -2.5);
  vipTV.rotation.y = Math.PI / 2;
  vipGroup.add(vipTV);

  // Subtle cozy hospitality ambient light (never blows out the glass!)
  const vipLight = new THREE.PointLight(0xffcb7a, 11, 22, 1.6);
  vipLight.position.set(0, 3.8, -1.2);
  vipGroup.add(vipLight);
  root.add(vipGroup);

  // =========================================================================
  // 5. TWIN GIANT CANTILEVERED JUMBOTRON 4K SCOREBOARDS (100% unobstructed below canopy!)
  // =========================================================================
  const jumboAngles = [Math.PI * 0.78, Math.PI * 1.78]; // NE & SW upper deck edges
  jumboAngles.forEach((ja) => {
    const jg = new THREE.Group();
    const pos = bowlPoint(124, 129, 47.2, ja);
    jg.position.set(pos.x, pos.y, pos.z);
    jg.lookAt(0, 14, 0);

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(26.5, 13.0, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.65 })
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(24.8, 11.8),
      new THREE.MeshBasicMaterial({ map: jumbotron.texture })
    );
    screen.position.z = 0.76;
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 1.1), frameMat);
    strutL.position.set(-7.5, -8.5, -0.4);
    const strutR = strutL.clone();
    strutR.position.x = 7.5;
    jg.add(backing, screen, strutL, strutR);
    root.add(jg);
  });

  // =========================================================================
  // 6. SIGNATURE MOTERA PTFE CANOPY & 360° PILLARLESS LED FLOODLIGHT HALO
  // =========================================================================
  const rf = STADIUM.roof;
  const roofTex = createRoofTexture();
  const roofGeo = createEllipticalRingGeometry(rf.rxIn, rf.rzIn, rf.yIn, rf.rxOut, rf.rzOut, rf.yOut, 128);
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    color: 0xe2e8f0,
    roughness: 0.55,
    metalness: 0.14,
    emissive: 0x1a2840,
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  registerMat(roofMesh, roofMat, 0x2d313a);
  root.add(roofMesh);

  // Inner tension steel halo rim
  const innerRingPts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    innerRingPts.push(new THREE.Vector3(Math.sin(a) * rf.rxIn, rf.yIn, Math.cos(a) * rf.rzIn));
  }
  const innerRingTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerRingPts, true), 160, 0.95, 8, true),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x9ec5fe, emissiveIntensity: 0.35, roughness: 0.3 })
  );
  root.add(innerRingTube);

  // 48 graceful radial steel roof trusses
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.72 });
  const trussCount = rf.trusses;
  const trussInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 1.4, 52.5), trussMat, trussCount);
  for (let i = 0; i < trussCount; i++) {
    const a = (i / trussCount) * Math.PI * 2;
    const pIn = bowlPoint(rf.rxIn, rf.rzIn, rf.yIn - 1.2, a);
    const pOut = bowlPoint(rf.rxOut, rf.rzOut, rf.yOut - 1.5, a);
    const mid = new THREE.Vector3().lerpVectors(
      new THREE.Vector3(pIn.x, pIn.y, pIn.z),
      new THREE.Vector3(pOut.x, pOut.y, pOut.z),
      0.5
    );
    dummy.position.copy(mid);
    dummy.lookAt(pIn.x, pIn.y, pIn.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trussInst.setMatrixAt(i, dummy.matrix);
  }
  trussInst.instanceMatrix.needsUpdate = true;
  root.add(trussInst);

  // Continuous 360° glowing LED floodlight luminaire ring (Motera's signature halo!)
  const haloPos = [];
  const podCount = 96;
  const podGeo = new THREE.BoxGeometry(2.6, 0.85, 1.1);
  const podMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
  const podInst = new THREE.InstancedMesh(podGeo, podMat, podCount);

  // Soft Fresnel-faded atmospheric LED light mist (ZERO hard polygon edges!)
  const shaftGroup = new THREE.Group();
  const shaftGeo = new THREE.ConeGeometry(18, 66, 20, 1, true);
  shaftGeo.translate(0, -33, 0);
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xcce4ff) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float vertical = pow(vUv.y, 1.85) * smoothstep(0.0, 0.35, vUv.y);
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 2.2);
        float alpha = vertical * fresnel * 0.055;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  for (let i = 0; i < podCount; i++) {
    const a = (i / podCount) * Math.PI * 2;
    const p = bowlPoint(rf.rxIn - 0.8, rf.rzIn - 0.8, rf.yIn - 1.35, a);
    dummy.position.set(p.x, p.y, p.z);
    dummy.lookAt(0, 6, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    podInst.setMatrixAt(i, dummy.matrix);
    haloPos.push(p.x, p.y, p.z);

    if (i % 6 === 0) {
      const cone = new THREE.Mesh(shaftGeo, shaftMat);
      cone.position.set(p.x, p.y, p.z);
      cone.lookAt(0, 0, 0);
      cone.rotateX(-Math.PI / 2);
      shaftGroup.add(cone);
    }
  }
  podInst.instanceMatrix.needsUpdate = true;
  root.add(podInst);
  root.add(shaftGroup);
  hideInClay.push(podInst, shaftGroup);

  // Bright luminous halo flares on LED ring (refined photographic sparkle)
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(haloPos, 3));
  const haloSprites = new THREE.Points(
    haloGeo,
    new THREE.PointsMaterial({
      size: 16,
      map: glowTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  root.add(haloSprites);
  hideInClay.push(haloSprites);

  // =========================================================================
  // 7. BOUNDARY CELEBRATION FIREWORKS (saffron, white, emerald, gold!)
  // =========================================================================
  const fwCount = 180;
  const fwPos = new Float32Array(fwCount * 3);
  const fwCol = new Float32Array(fwCount * 3);
  const fwVel = [];
  const fwColors = [
    new THREE.Color(0xff7b1c),
    new THREE.Color(0xffffff),
    new THREE.Color(0x16a34a),
    new THREE.Color(0xfbbf24),
  ];
  for (let i = 0; i < fwCount; i++) {
    fwPos[i * 3 + 1] = -999;
    fwVel.push(new THREE.Vector3());
    const c = fwColors[i % fwColors.length];
    fwCol[i * 3] = c.r;
    fwCol[i * 3 + 1] = c.g;
    fwCol[i * 3 + 2] = c.b;
  }
  const fwGeo = new THREE.BufferGeometry();
  fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3));
  fwGeo.setAttribute('color', new THREE.BufferAttribute(fwCol, 3));
  const fwMat = new THREE.PointsMaterial({
    size: 7.5,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireworks = new THREE.Points(fwGeo, fwMat);
  root.add(fireworks);
  hideInClay.push(fireworks);

  let fwLife = 0;
  const triggerFireworks = (type = 'SIX') => {
    fwLife = type === 'SIX' ? 2.6 : 1.7;
    const origins = [
      new THREE.Vector3(-85, 86, -85),
      new THREE.Vector3(85, 88, -80),
      new THREE.Vector3(0, 96, -125),
    ];
    for (let i = 0; i < fwCount; i++) {
      const org = origins[i % origins.length];
      fwPos[i * 3] = org.x;
      fwPos[i * 3 + 1] = org.y;
      fwPos[i * 3 + 2] = org.z;
      const spd = 14 + Math.random() * 26;
      const th = Math.random() * Math.PI * 2;
      const ph = (Math.random() - 0.35) * Math.PI;
      fwVel[i].set(Math.cos(th) * Math.cos(ph) * spd, Math.sin(ph) * spd + 8, Math.sin(th) * Math.cos(ph) * spd);
    }
    fwGeo.attributes.position.needsUpdate = true;
    fwMat.opacity = 1.0;
  };

  // Live Real-Time 3D Roof-Suspended Spidercam gimbal gliding subtly over the pitch
  const spiderCam = new THREE.Group();
  const scBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })
  );
  const scLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.4, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  scLens.rotation.x = Math.PI / 2;
  scLens.position.set(0, -0.15, 0.35);
  spiderCam.add(scBody, scLens);
  spiderCam.position.set(16, 26, 10);
  root.add(spiderCam);
  hideInClay.push(spiderCam);

  // Switch between Live Real-Time 3D and Halcyon-style Matte ?clay mode
  const setClayMode = (active) => {
    claySwapList.forEach(({ mesh, realMat, clayMat }) => {
      mesh.material = active ? clayMat : realMat;
    });
    hideInClay.forEach((obj) => {
      obj.visible = !active;
    });
    scene.background = active ? new THREE.Color(0x13161d) : new THREE.Color(0x050a16);
    scene.fog = active
      ? new THREE.FogExp2(0x13161d, 0.0012)
      : new THREE.FogExp2(0x091122, 0.00115);
  };
  setClayMode(isClayMode);

  // Per-frame live stadium animation (torches shimmer, waving flags, spidercam, fireworks)
  const update = (dt, t) => {
    // Twinkling phone torches
    torchMat.opacity = 0.62 + Math.sin(t * 2.4) * 0.14;
    // Gentle breeze on Indian flags
    flagMeshGroup.children.forEach((fm) => {
      fm.rotation.z = Math.sin(t * 3.8 + fm.userData.phase) * 0.12;
      fm.position.y = fm.userData.baseY + Math.sin(t * 2.5 + fm.userData.phase) * 0.08;
    });
    // Smooth broadcast spidercam drift above pitch oval
    spiderCam.position.set(Math.sin(t * 0.18) * 28, 25 + Math.cos(t * 0.25) * 3.5, Math.cos(t * 0.14) * 22);
    spiderCam.lookAt(0, 1.5, 0);
    // Fireworks physics
    if (fwLife > 0) {
      fwLife -= dt;
      for (let i = 0; i < fwCount; i++) {
        fwVel[i].y -= 12 * dt;
        fwPos[i * 3] += fwVel[i].x * dt;
        fwPos[i * 3 + 1] += fwVel[i].y * dt;
        fwPos[i * 3 + 2] += fwVel[i].z * dt;
      }
      fwGeo.attributes.position.needsUpdate = true;
      fwMat.opacity = Math.max(0, Math.min(1, fwLife * 0.8));
    }
  };

  // =========================================================================
  // 8. TRUE 3D IN-STADIUM CLICKABLE BUCKET SEATS (NO POPUP DRAWER!)
  // =========================================================================
  const activeBlockGroup = new THREE.Group();
  activeBlockGroup.name = 'active_3d_seats';
  root.add(activeBlockGroup);

  const selectedPinsGroup = new THREE.Group();
  selectedPinsGroup.name = 'selected_seat_pins';
  root.add(selectedPinsGroup);

  // Sculpted curved stadium bucket chair profile (extruded cleanly!)
  const chairShape = new THREE.Shape();
  chairShape.moveTo(-0.34, 0.0);
  chairShape.lineTo(0.32, 0.0);
  chairShape.lineTo(0.32, 0.16);
  chairShape.lineTo(-0.18, 0.16);
  chairShape.lineTo(-0.26, 0.88);
  chairShape.lineTo(-0.40, 0.88);
  chairShape.closePath();
  const seatChairGeo = new THREE.ExtrudeGeometry(chairShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  seatChairGeo.center();
  // Orient backrest toward outer edge so local +Z faces straight down at the pitch!
  seatChairGeo.rotateY(-Math.PI / 2);

  const seatBaseGeo = new THREE.BoxGeometry(0.68, 0.42, 0.62);
  const seatBaseMat = new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.85, metalness: 0.35 });

  let hiddenCrowdSecId = null;
  let activeSeatMesh = null;
  let activeSeatData = [];
  let activeSectionRef = null;
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

  const setCrowdVisibleForSection = (secId, visible) => {
    const idxs = crowdIndexBySection.get(secId);
    if (!idxs) return;
    idxs.forEach((idx) => {
      crowdInst.setMatrixAt(idx, visible ? crowdBaseMatrices[idx] : zeroMat);
      headInst.setMatrixAt(idx, visible ? headBaseMatrices[idx] : zeroMat);
    });
    crowdInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
  };

  const makeRowBadgeSprite = (text, colorHex) => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(8,14,28,0.88)';
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 32, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(1.65, 1.65, 1);
    return sp;
  };

  const clearBlock3DSeats = () => {
    while (activeBlockGroup.children.length > 0) {
      activeBlockGroup.remove(activeBlockGroup.children[0]);
    }
    while (selectedPinsGroup.children.length > 0) {
      selectedPinsGroup.remove(selectedPinsGroup.children[0]);
    }
    if (hiddenCrowdSecId !== null) {
      setCrowdVisibleForSection(hiddenCrowdSecId, true);
      hiddenCrowdSecId = null;
    }
    activeSeatMesh = null;
    activeSeatData = [];
    activeSectionRef = null;
  };

  const buildBlock3DSeats = (sec, seatLayout) => {
    clearBlock3DSeats();
    activeSectionRef = sec;
    hiddenCrowdSecId = sec.id;
    setCrowdVisibleForSection(sec.id, false);

    const tc = sec.tierConfig;
    const totalRows = seatLayout.length;
    const seatsPerRow = seatLayout[0].seats.length;
    const total = totalRows * seatsPerRow;

    const seatMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.14,
      emissive: 0x0b1628,
      emissiveIntensity: 0.32,
    });
    const mesh = new THREE.InstancedMesh(seatChairGeo, seatMat, total);
    mesh.name = 'interactive_block_seats';
    const baseMesh = new THREE.InstancedMesh(seatBaseGeo, seatBaseMat, total);

    const freeColor = new THREE.Color(sec.bandInfo.hex);
    const soldColor = new THREE.Color(0x283142);

    const tmpDummy = new THREE.Object3D();
    let idx = 0;

    for (let r = 0; r < totalRows; r++) {
      const row = seatLayout[r];
      const rt = THREE.MathUtils.lerp(0.08, 0.90, r / Math.max(1, totalRows - 1));
      const rx = THREE.MathUtils.lerp(tc.rxIn, tc.rxOut, rt);
      const rz = THREE.MathUtils.lerp(tc.rzIn, tc.rzOut, rt);
      const y = THREE.MathUtils.lerp(tc.yIn, tc.yOut, rt);

      // Floating row label badges along both radial stair edges (A..H directly inside stadium!)
      const leftEdge = bowlPoint(rx, rz, y + 1.45, sec.a0 + 0.002);
      const rightEdge = bowlPoint(rx, rz, y + 1.45, sec.a1 - 0.002);
      const spL = makeRowBadgeSprite(row.rowLabel, sec.bandInfo.color);
      spL.position.set(leftEdge.x, leftEdge.y, leftEdge.z);
      const spR = makeRowBadgeSprite(row.rowLabel, sec.bandInfo.color);
      spR.position.set(rightEdge.x, rightEdge.y, rightEdge.z);
      activeBlockGroup.add(spL, spR);

      for (let c = 0; c < seatsPerRow; c++) {
        const s = row.seats[c];
        const ct = THREE.MathUtils.lerp(0.09, 0.91, c / Math.max(1, seatsPerRow - 1));
        const a = THREE.MathUtils.lerp(sec.a0, sec.a1, ct);
        const pos = bowlPoint(rx, rz, y + 0.86, a);

        tmpDummy.position.set(pos.x, pos.y, pos.z);
        tmpDummy.lookAt(0, pos.y, 0);
        tmpDummy.scale.set(1.18, 1.18, 1.18);
        tmpDummy.updateMatrix();
        mesh.setMatrixAt(idx, tmpDummy.matrix);
        mesh.setColorAt(idx, s.sold ? soldColor : freeColor);

        tmpDummy.position.set(pos.x, y + 0.25, pos.z);
        tmpDummy.scale.set(1.1, 1.1, 1.1);
        tmpDummy.updateMatrix();
        baseMesh.setMatrixAt(idx, tmpDummy.matrix);

        activeSeatData.push({
          instanceId: idx,
          rowLabel: s.rowLabel,
          seatNum: s.seatNum,
          rowIdx: s.rowIdx,
          colIdx: s.colIdx,
          sold: s.sold,
          pos: new THREE.Vector3(pos.x, pos.y, pos.z),
          baseMatrix: tmpDummy.matrix.clone(),
        });
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    baseMesh.instanceMatrix.needsUpdate = true;
    activeBlockGroup.add(baseMesh, mesh);
    activeSeatMesh = mesh;
    return mesh;
  };

  const updateBlockSeatVisuals = (selectedSeats = [], hoveredInstanceId = -1) => {
    if (!activeSeatMesh || !activeSectionRef) return;
    const freeCol = new THREE.Color(activeSectionRef.bandInfo.hex);
    const soldCol = new THREE.Color(0x283142);
    const hoverCol = new THREE.Color(0xfff3c4);
    const selCol = new THREE.Color(0xffd43b);
    const tmp = new THREE.Object3D();

    while (selectedPinsGroup.children.length > 0) {
      selectedPinsGroup.remove(selectedPinsGroup.children[0]);
    }

    activeSeatData.forEach((d) => {
      const isSel = selectedSeats.some((x) => x.rowLabel === d.rowLabel && x.seatNum === d.seatNum);
      const isHov = d.instanceId === hoveredInstanceId && !d.sold;

      tmp.position.copy(d.pos);
      if (isSel) tmp.position.y += 0.16;
      else if (isHov) tmp.position.y += 0.10;
      tmp.lookAt(0, tmp.position.y, 0);
      const s = isSel ? 1.38 : isHov ? 1.32 : 1.18;
      tmp.scale.set(s, s, s);
      tmp.updateMatrix();
      activeSeatMesh.setMatrixAt(d.instanceId, tmp.matrix);

      activeSeatMesh.setColorAt(d.instanceId, d.sold ? soldCol : isSel ? selCol : isHov ? hoverCol : freeCol);

      // Sleek subtle glowing gold beacon above selected chair (hidden automatically in Sit in Seat view!)
      if (isSel) {
        const pinStem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 1.55, 8),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
        );
        pinStem.position.set(d.pos.x, d.pos.y + 1.15, d.pos.z);
        const pinHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.20, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xfff8d6 })
        );
        pinHead.position.set(d.pos.x, d.pos.y + 2.02, d.pos.z);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.58, 0.78, 24),
          new THREE.MeshBasicMaterial({ color: 0xffd43b, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(d.pos.x, d.pos.y + 0.06, d.pos.z);
        selectedPinsGroup.add(pinStem, pinHead, ring);
      }
    });
    activeSeatMesh.instanceMatrix.needsUpdate = true;
    if (activeSeatMesh.instanceColor) activeSeatMesh.instanceColor.needsUpdate = true;
  };

  const setPinsVisible = (visible) => {
    selectedPinsGroup.visible = visible;
    activeBlockGroup.children.forEach((ch) => {
      if (ch.isSprite) ch.visible = visible;
    });
  };

  return {
    root,
    hoverMeshes,
    sectionMeshMap,
    setClayMode,
    triggerFireworks,
    buildBlock3DSeats,
    clearBlock3DSeats,
    updateBlockSeatVisuals,
    setPinsVisible,
    getActiveSeatMesh: () => activeSeatMesh,
    getActiveSeatData: () => activeSeatData,
    update,
  };
}

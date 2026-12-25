// Articulated, realistically proportioned cricket players on the field:
//   - 2 India Batters (Blue jersey, saffron accents, white pads, helmets, gloves, willow bats)
//   - 11 Australia Fielders (Canary gold & green kit — 1 bowler, 1 wicketkeeper, 9 outfielders)
//   - 2 Umpires (Official sky-blue shirt, dark trousers, wide-brim white hat)
// Total: 15 grounded, floodlit, animated people right on the live cricket field.

import * as THREE from 'three';
import { STADIUM } from './config.js';

function createShadowDisc() {
  const geo = new THREE.CircleGeometry(0.68, 16);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x040b05,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.03;
  return m;
}

function buildCricketer({
  jerseyColor = 0x0f56c6,
  accentColor = 0xff7b1c,
  pantsColor = 0x0d3b8c,
  skinColor = 0xc9966f,
  helmetColor = null,
  capColor = 0x0b2a66,
  hasPads = false,
  hasBat = false,
  isKeeper = false,
  isUmpire = false,
}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.add(createShadowDisc());

  const jerseyMat = new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.58, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.52, metalness: 0.1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.42 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: isUmpire ? 0x16191f : 0xf1f5f9, roughness: 0.45 });

  // Slightly heroic broadcast scale (1.22x real height) so players read sharply even from stadium stands
  const S = 1.24;
  body.scale.setScalar(S);

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.12, 0.92, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.12, 0.92, 0);

  const buildLeg = (pivot) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.3, 6, 10), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    const shinMat = hasPads ? whiteMat : pantsMat;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(hasPads ? 0.105 : 0.075, 0.32, 6, 10), shinMat);
    shin.position.y = -0.60;
    shin.castShadow = true;
    pivot.add(shin);

    if (hasPads) {
      const kneeRoll = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.14), whiteMat);
      kneeRoll.position.set(0, -0.45, 0.08);
      pivot.add(kneeRoll);
    }

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.25), shoeMat);
    shoe.position.set(0, -0.86, 0.06);
    shoe.castShadow = true;
    pivot.add(shoe);
  };
  buildLeg(leftLegPivot);
  buildLeg(rightLegPivot);
  body.add(leftLegPivot, rightLegPivot);

  // Pelvis / Torso
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.18, 12), pantsMat);
  hips.position.y = 0.96;
  hips.castShadow = true;
  body.add(hips);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.185, 0.56, 12), jerseyMat);
  torso.position.y = 1.32;
  torso.castShadow = true;
  body.add(torso);

  // Team shoulder accent stripes (saffron for India / dark green for Australia)
  if (!isUmpire) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.09, 0.28), accentMat);
    stripe.position.set(0, 1.50, 0);
    body.add(stripe);
  }

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.29, 1.52, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.29, 1.52, 0);

  const buildArm = (pivot) => {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.16, 6, 8), jerseyMat);
    sleeve.position.y = -0.13;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 6, 8), isUmpire ? jerseyMat : skinMat);
    fore.position.y = -0.37;
    fore.castShadow = true;
    pivot.add(fore);

    const handMat = hasBat || isKeeper ? (isKeeper ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }) : whiteMat) : skinMat;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(isKeeper ? 0.095 : 0.062, 8, 8), handMat);
    hand.position.y = -0.53;
    pivot.add(hand);
  };
  buildArm(leftArmPivot);
  buildArm(rightArmPivot);
  body.add(leftArmPivot, rightArmPivot);

  // Head + Helmet / Cap / Umpire Sun Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.position.y = 1.76;
  head.castShadow = true;
  body.add(head);

  if (helmetColor !== null) {
    const hMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.28, metalness: 0.22 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), hMat);
    shell.position.y = 1.79;
    shell.castShadow = true;
    body.add(shell);
    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.16), hMat);
    peak.position.set(0, 1.78, 0.15);
    body.add(peak);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.03), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }));
    grille.position.set(0, 1.70, 0.17);
    body.add(grille);
  } else if (isUmpire) {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.025, 16), hatMat);
    brim.position.y = 1.85;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 14), hatMat);
    crown.position.y = 1.91;
    body.add(brim, crown);
  } else {
    const cMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.55 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cMat);
    cap.position.y = 1.80;
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.14), cMat);
    bill.position.set(0, 1.80, 0.14);
    body.add(cap, bill);
  }

  // English willow cricket bat
  let batPivot = null;
  if (hasBat) {
    batPivot = new THREE.Group();
    batPivot.position.set(0, -0.52, 0.08);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.30, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    handle.position.y = -0.06;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.62, 0.048),
      new THREE.MeshStandardMaterial({ color: 0xe6c794, roughness: 0.58 })
    );
    blade.position.y = -0.46;
    blade.castShadow = true;
    const sticker = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.24, 0.052),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 })
    );
    sticker.position.y = -0.38;
    batPivot.add(handle, blade, sticker);
    rightArmPivot.add(batPivot);
  }

  return {
    root,
    body,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    batPivot,
    basePos: new THREE.Vector3(),
  };
}

// Create all 15 cricketers + stumps & LED bails + animated match ball
export function buildCricketFieldActors(scene) {
  const group = new THREE.Group();
  group.name = 'cricket_actors';
  scene.add(group);

  // Stumps & glowing LED Zing bails at both ends (North = -stumpZ, South = +stumpZ)
  const stumpMat = new THREE.MeshStandardMaterial({ color: 0xe6d3a7, roughness: 0.45 });
  const bailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xff2200,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });

  const stumpsGroups = [];
  for (const dir of [-1, 1]) {
    const sg = new THREE.Group();
    sg.position.set(0, 0, dir * STADIUM.stumpZ);
    for (const sx of [-0.115, 0, 0.115]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 8), stumpMat);
      pole.position.set(sx, 0.39, 0);
      pole.castShadow = true;
      sg.add(pole);
    }
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.11, 6), bailMat);
    b1.rotation.z = Math.PI / 2;
    b1.position.set(-0.058, 0.80, 0);
    const b2 = b1.clone();
    b2.position.x = 0.058;
    sg.add(b1, b2);
    group.add(sg);
    stumpsGroups.push(sg);
  }

  // INDIA BATTERS (Blue kit, white pads, blue helmet, saffron shoulders)
  const striker = buildCricketer({
    jerseyColor: 0x1565d8,
    accentColor: 0xff7a18,
    pantsColor: 0x0f479e,
    skinColor: 0xb97e56,
    helmetColor: 0x0d3d91,
    hasPads: true,
    hasBat: true,
  });
  striker.basePos.set(-0.45, 0, -STADIUM.stumpZ + 1.35);
  striker.root.position.copy(striker.basePos);
  striker.root.rotation.y = Math.PI * 0.16; // side-on guard facing South bowler!
  striker.leftArmPivot.rotation.set(-0.6, 0, 0.2);
  striker.rightArmPivot.rotation.set(-0.5, 0, -0.2);
  group.add(striker.root);

  const nonStriker = buildCricketer({
    jerseyColor: 0x1565d8,
    accentColor: 0xff7a18,
    pantsColor: 0x0f479e,
    skinColor: 0xc28a62,
    helmetColor: 0x0d3d91,
    hasPads: true,
    hasBat: true,
  });
  nonStriker.basePos.set(-1.35, 0, STADIUM.stumpZ - 1.1);
  nonStriker.root.position.copy(nonStriker.basePos);
  nonStriker.root.rotation.y = Math.PI;
  group.add(nonStriker.root);

  // AUSTRALIA BOWLER (Canary gold & dark green)
  const bowler = buildCricketer({
    jerseyColor: 0xf4c41c,
    accentColor: 0x0f5d38,
    pantsColor: 0x0f5d38,
    skinColor: 0xe3b89a,
    capColor: 0x0f5d38,
  });
  bowler.basePos.set(0.75, 0, STADIUM.stumpZ + 13.5);
  bowler.root.position.copy(bowler.basePos);
  bowler.root.rotation.y = Math.PI; // runs North toward striker at -stumpZ
  group.add(bowler.root);

  // AUSTRALIA WICKETKEEPER (crouched behind North stumps!)
  const keeper = buildCricketer({
    jerseyColor: 0xf4c41c,
    accentColor: 0x0f5d38,
    pantsColor: 0x0f5d38,
    skinColor: 0xe3b89a,
    helmetColor: 0x0d4f30,
    hasPads: true,
    isKeeper: true,
  });
  keeper.basePos.set(0.1, 0, -STADIUM.stumpZ - 3.6);
  keeper.root.position.copy(keeper.basePos);
  keeper.root.rotation.y = 0; // faces South (+Z)
  keeper.body.position.y = -0.28; // athletic crouch
  keeper.leftLegPivot.rotation.x = -0.55;
  keeper.rightLegPivot.rotation.x = -0.55;
  keeper.leftArmPivot.rotation.set(-0.65, 0, 0.25);
  keeper.rightArmPivot.rotation.set(-0.65, 0, -0.25);
  group.add(keeper.root);

  // 9 AUSTRALIA OUTFIELDERS at authentic T20 death-over positions
  const fielderPositions = [
    { role: 'First Slip', x: 3.1, z: -13.6 },
    { role: 'Backward Point', x: 18.5, z: -12.0 },
    { role: 'Extra Cover', x: 24.5, z: 3.5 },
    { role: 'Mid-Off', x: 14.5, z: 22.0 },
    { role: 'Mid-On', x: -13.0, z: 23.5 },
    { role: 'Mid-Wicket', x: -24.0, z: 1.5 },
    { role: 'Deep Square Leg', x: -53.0, z: -16.0 },
    { role: 'Long-Off', x: 26.0, z: 54.0 },
    { role: 'Long-On', x: -25.0, z: 55.0 },
  ];

  const fielders = fielderPositions.map((fp, i) => {
    const f = buildCricketer({
      jerseyColor: 0xf4c41c,
      accentColor: 0x0f5d38,
      pantsColor: 0x0f5d38,
      skinColor: i % 3 === 0 ? 0xd9a985 : 0xe4ba9c,
      capColor: 0x0f5d38,
    });
    f.role = fp.role;
    f.basePos.set(fp.x, 0, fp.z);
    f.root.position.copy(f.basePos);
    f.root.lookAt(0, 0, -STADIUM.stumpZ + 1.5);
    group.add(f.root);
    return f;
  });

  // 2 OFFICIAL UMPIRES (Bowler's End + Square Leg)
  const umpireMain = buildCricketer({
    jerseyColor: 0x9ec5fe,
    accentColor: 0x1e293b,
    pantsColor: 0x111827,
    skinColor: 0xc28a62,
    isUmpire: true,
  });
  umpireMain.basePos.set(0.0, 0, STADIUM.stumpZ + 1.8);
  umpireMain.root.position.copy(umpireMain.basePos);
  umpireMain.root.rotation.y = Math.PI;
  group.add(umpireMain.root);

  const umpireLeg = buildCricketer({
    jerseyColor: 0x9ec5fe,
    accentColor: 0x1e293b,
    pantsColor: 0x111827,
    skinColor: 0xbc835a,
    isUmpire: true,
  });
  umpireLeg.basePos.set(-19.5, 0, -STADIUM.stumpZ + 1.0);
  umpireLeg.root.position.copy(umpireLeg.basePos);
  umpireLeg.root.lookAt(0, 0, -STADIUM.stumpZ + 1.0);
  group.add(umpireLeg.root);

  // Bright crisp white T20I Cricket Ball + glowing shot trail ribbon
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff5d6,
      emissiveIntensity: 0.75,
      roughness: 0.22,
    })
  );
  ball.position.set(0.75, 1.4, STADIUM.stumpZ + 13.5);
  group.add(ball);

  // Faint luminous broadcast Hawkeye trail behind the moving ball
  const TRAIL_LEN = 26;
  const trailPositions = new Float32Array(TRAIL_LEN * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = new THREE.LineBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.82,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.frustumCulled = false;
  group.add(trailLine);

  return {
    group,
    striker,
    nonStriker,
    bowler,
    keeper,
    fielders,
    umpireMain,
    umpireLeg,
    stumpsGroups,
    bailMat,
    ball,
    trailLine,
    trailMat,
    trailPositions,
    TRAIL_LEN,
  };
}

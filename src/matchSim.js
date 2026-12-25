// Authentic PRE-MATCH stadium warmup & pitch inspection loop (NO match already started!)
// All 15 people on the field (2 India batters, 11 Australia fielders, 2 umpires) stay clearly
// visible warming up, stretching, inspecting the pitch strip, and preparing for 7:00 PM IST.

import * as THREE from 'three';
import { STADIUM } from './config.js';

export function createMatchSimulation(actors, jumbotron, ledRibbon) {
  let simTime = 0;

  // Countdown starts at 2h 49m 18s before 7:00 PM IST first ball (live ticking!)
  const INITIAL_COUNTDOWN_SEC = 2 * 3600 + 49 * 60 + 18;

  const formatCountdown = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const hh = String(Math.floor(s / 3600)).padStart(2, '0');
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  };

  const state = {
    countdown: formatCountdown(INITIAL_COUNTDOWN_SEC),
    statusLabel: 'PRE-MATCH · DOORS OPEN 4:30 PM',
    tossTime: '6:30 PM IST',
    firstBall: '7:00 PM IST',
    availableTotal: 4820,
  };

  // Pre-match gentle warmup choreography:
  // - Striker & Non-striker near pitch inspecting clay strip & shadow-driving bats
  // - Bowler doing loose warm-up jog near mid-on / bowling mark
  // - Keeper & Slip light reflex stretches behind stumps
  // - Outfielders light side-to-side dynamic warm-up jogs inside their zones
  // - Umpires inspecting bails/stumps and checking ground light meter
  const stumpNorthZ = -STADIUM.stumpZ;
  const stumpSouthZ = STADIUM.stumpZ;

  // Hide flying match trail completely (match hasn't started!)
  if (actors.trailMat) actors.trailMat.opacity = 0;
  if (actors.trailLine) actors.trailLine.visible = false;
  if (actors.ball) actors.ball.position.set(0.4, 0.14, stumpSouthZ + 1.2); // ball resting near pitch bag
  if (actors.bailMat) actors.bailMat.emissiveIntensity = 0.04; // unlit Zing bails before toss!

  let lastBoardUpdate = -1;

  const update = (dt) => {
    simTime += dt;

    // 1. Two India batters inspecting pitch & gentle shadow-batting near crease
    actors.striker.root.position.set(
      -0.85 + Math.sin(simTime * 0.45) * 0.55,
      0,
      stumpNorthZ + 2.2 + Math.cos(simTime * 0.35) * 0.6
    );
    actors.striker.root.rotation.y = Math.PI * 0.28 + Math.sin(simTime * 0.5) * 0.22;
    actors.striker.rightArmPivot.rotation.x = -0.35 + Math.sin(simTime * 2.2) * 0.28;
    actors.striker.leftArmPivot.rotation.x = -0.4 + Math.sin(simTime * 2.2) * 0.22;
    if (actors.striker.batPivot) {
      actors.striker.batPivot.rotation.set(0.2 + Math.sin(simTime * 2.2) * 0.35, 0, 0);
    }

    actors.nonStriker.root.position.set(
      1.1 + Math.cos(simTime * 0.32) * 0.4,
      0,
      stumpNorthZ + 3.4 + Math.sin(simTime * 0.4) * 0.7
    );
    actors.nonStriker.root.lookAt(0, 0, stumpNorthZ + 1.5);
    actors.nonStriker.leftLegPivot.rotation.x = Math.sin(simTime * 1.8) * 0.08;
    actors.nonStriker.rightLegPivot.rotation.x = -Math.sin(simTime * 1.8) * 0.08;

    // 2. Bowler loose pre-match run-up jog & arm shoulder rotations
    const jogU = (Math.sin(simTime * 0.55) + 1) * 0.5;
    actors.bowler.root.position.set(1.2, 0, THREE.MathUtils.lerp(stumpSouthZ + 12.5, stumpSouthZ + 3.5, jogU));
    actors.bowler.root.rotation.y = Math.cos(simTime * 0.55) > 0 ? Math.PI : 0;
    const bStride = Math.sin(simTime * 5.2);
    actors.bowler.leftLegPivot.rotation.x = bStride * 0.32;
    actors.bowler.rightLegPivot.rotation.x = -bStride * 0.32;
    actors.bowler.rightArmPivot.rotation.x = Math.sin(simTime * 2.4) * 0.8;
    actors.bowler.body.position.y = Math.abs(bStride) * 0.05;

    // 3. Wicketkeeper standing relaxed doing light squats / stretches behind North stumps
    actors.keeper.root.position.set(0.15, 0, stumpNorthZ - 3.6);
    actors.keeper.body.position.y = -0.18 + Math.sin(simTime * 1.7) * 0.09;
    actors.keeper.leftArmPivot.rotation.set(-0.45, 0, 0.25 + Math.sin(simTime * 1.7) * 0.12);
    actors.keeper.rightArmPivot.rotation.set(-0.45, 0, -0.25 - Math.sin(simTime * 1.7) * 0.12);

    // 4. Outfielders gently warming up / pacing inside their fielding zones
    actors.fielders.forEach((f, idx) => {
      const phase = simTime * (0.42 + (idx % 3) * 0.11) + idx * 1.3;
      const dx = Math.sin(phase) * (idx % 2 === 0 ? 2.4 : 1.1);
      const dz = Math.cos(phase * 0.8) * (idx % 2 === 0 ? 1.1 : 2.3);
      f.root.position.set(f.basePos.x + dx, 0, f.basePos.z + dz);
      f.root.lookAt(f.basePos.x + Math.sin(phase + 0.15) * 2.4, 0, f.basePos.z + Math.cos((phase + 0.15) * 0.8) * 2.3);
      const stride = Math.sin(simTime * 4.0 + idx);
      f.leftLegPivot.rotation.x = stride * 0.22;
      f.rightLegPivot.rotation.x = -stride * 0.22;
      f.body.position.y = Math.abs(stride) * 0.035;
      // Occasional shoulder/arm stretch
      if (idx % 3 === 1) {
        f.leftArmPivot.rotation.z = 0.2 + Math.sin(simTime * 1.6 + idx) * 0.18;
        f.rightArmPivot.rotation.z = -0.2 - Math.sin(simTime * 1.6 + idx) * 0.18;
      }
    });

    // 5. Two Umpires calmly inspecting pitch & stumps at South end & square leg
    actors.umpireMain.root.position.set(
      Math.sin(simTime * 0.28) * 1.4,
      0,
      stumpSouthZ + 1.9 + Math.cos(simTime * 0.22) * 0.7
    );
    actors.umpireMain.root.lookAt(0, 0, stumpNorthZ);
    actors.umpireLeg.root.position.set(-18.5 + Math.sin(simTime * 0.2) * 0.8, 0, stumpNorthZ + 1.2);
    actors.umpireLeg.root.lookAt(0, 0, stumpNorthZ + 1.0);

    // Update live pre-match countdown on twin Jumbotrons once per second!
    const remSec = Math.max(0, INITIAL_COUNTDOWN_SEC - simTime);
    const wholeSec = Math.floor(remSec);
    if (wholeSec !== lastBoardUpdate) {
      lastBoardUpdate = wholeSec;
      state.countdown = formatCountdown(remSec);
      jumbotron.update(state);
    }
  };

  return {
    update,
    getState: () => state,
  };
}

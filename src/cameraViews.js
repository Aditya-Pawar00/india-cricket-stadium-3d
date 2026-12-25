// Exact canonical 16:9 camera presets shared across:
//   1) ?clay export script (renders exact clay reference PNGs)
//   2) Nano Banana photoreal 4K plate generation (image-to-image on exact clay shot)
//   3) Live interactive WebGL camera flight + pixel-aligned 4K plate cross-fade

import { STADIUM, bowlPoint } from './config.js';

const vipCamPos = bowlPoint(121.2, 126.2, 24.1, STADIUM.vipBox.angle);
const vipCamLook = bowlPoint(6.0, 6.0, 3.0, STADIUM.vipBox.angle + Math.PI);

export const CAMERA_VIEWS = {
  overview: {
    id: 'overview',
    label: 'Aerial Overview',
    clayFile: 'overview-clay.png',
    plateFile: '/plates/overview-real.jpg',
    pos: [122, 214, 146],
    target: [0, 4, 0],
    fov: 46,
  },
  pavilion: {
    id: 'pavilion',
    label: 'Presidential Pavilion · ₹12,500',
    band: 'pavilion',
    sectionId: '101',
    clayFile: 'view-pavilion-clay.png',
    plateFile: '/plates/view-pavilion-real.jpg',
    // Elevated cleanly above the South sightscreen — 100% unobstructed straight-down-the-pitch view!
    pos: [5, 25.0, 108],
    target: [0, 1.5, -14],
    fov: 43,
  },
  club_lower: {
    id: 'club_lower',
    label: 'Club Lower Side · ₹6,500',
    band: 'club_lower',
    sectionId: '119',
    clayFile: 'view-club-lower-clay.png',
    plateFile: '/plates/view-club-lower-real.jpg',
    pos: [-90, 14.5, 14],
    target: [8, 1.5, -2],
    fov: 45,
  },
  lower_end: {
    id: 'lower_end',
    label: 'Lower Bowl End · ₹3,500',
    band: 'lower_end',
    sectionId: '113',
    clayFile: 'view-lower-end-clay.png',
    plateFile: '/plates/view-lower-end-real.jpg',
    pos: [22, 18.8, -104],
    target: [-2, 1.8, 10],
    fov: 45,
  },
  upper_side: {
    id: 'upper_side',
    label: 'Upper Tier Side · ₹2,000',
    band: 'upper_side',
    sectionId: '207',
    clayFile: 'view-upper-side-clay.png',
    plateFile: '/plates/view-upper-side-real.jpg',
    pos: [124, 41.2, -12],
    target: [-8, 1.5, 0],
    fov: 46,
  },
  upper_end: {
    id: 'upper_end',
    label: 'Upper Tier End · ₹1,200',
    band: 'upper_end',
    sectionId: '203',
    clayFile: 'view-upper-end-clay.png',
    plateFile: '/plates/view-upper-end-real.jpg',
    pos: [70, 44.0, 114],
    target: [-6, 1.8, -10],
    fov: 48,
  },
  partial: {
    id: 'partial',
    label: 'Partial Corner · ₹850',
    band: 'partial',
    sectionId: '216',
    clayFile: 'view-partial-clay.png',
    plateFile: '/plates/view-partial-real.jpg',
    pos: [-106, 48.0, -84],
    target: [4, 2.0, 8],
    fov: 48,
  },
  vip_skybox: {
    id: 'vip_skybox',
    label: 'Corporate Skybox 07 · VIP',
    clayFile: 'view-vip-clay.png',
    plateFile: '/plates/view-vip-real.jpg',
    // Mathematically locked inside Corporate Skybox 07 looking through frameless glass onto pitch!
    pos: [vipCamPos.x, vipCamPos.y, vipCamPos.z],
    target: [vipCamLook.x, vipCamLook.y, vipCamLook.z],
    fov: 54,
  },
};

export const CLAY_EXPORT_ORDER = [
  'overview',
  'pavilion',
  'club_lower',
  'lower_end',
  'upper_side',
  'upper_end',
  'partial',
  'vip_skybox',
];

// Extra live 3D showcase camera angles (pure real-time match cams)
export const MATCH_CAMS = {
  spidercam: {
    label: 'Spidercam Live',
    pos: [34, 24, 38],
    target: [0, 1.5, -2],
    fov: 44,
  },
  bowler: {
    label: 'Bowler End Cam',
    pos: [1.8, 3.6, 23.5],
    target: [-0.4, 1.2, -12.0],
    fov: 48,
  },
  stump: {
    label: 'Pitchside Broadcast',
    pos: [-28, 4.2, 16],
    target: [0, 1.4, -4],
    fov: 42,
  },
  batter: {
    label: 'Keeper / Striker View',
    pos: [0.0, 2.0, -14.8],
    target: [0.0, 1.6, 12.0],
    fov: 52,
  },
};

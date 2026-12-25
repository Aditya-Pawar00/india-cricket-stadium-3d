// Central stadium configuration, exact architectural dimensions (1 unit = 1m),
// price bands in INR (₹), and India vs Australia 3rd T20I match metadata.

export const STADIUM = {
  name: 'Narendra Modi Stadium',
  city: 'Ahmedabad, India',
  matchTitle: 'INDIA vs AUSTRALIA',
  matchSub: '3rd T20I · Series Decider',
  matchDate: 'Sat, 28 Dec · 7:00 PM IST',
  capacity: '1,32,000',
  ends: {
    south: 'Pavilion End',
    north: 'Motera North End',
  },

  // Playing field oval semi-axes (X = East-West, Z = North-South)
  fieldRx: 74,
  fieldRz: 78,
  boundaryRx: 65.5,
  boundaryRz: 69.5,
  ledRx: 73.2,
  ledRz: 77.2,
  apronRx: 80.5,
  apronRz: 84.5,

  // Cricket pitch (22 yards = 20.12m between stumps)
  stumpZ: 10.06,
  pitchWidth: 3.05,
  squareWidth: 20.0,
  squareLength: 23.0,
  innerCircleR: 27.43,

  // Bowl geometry: 24 angular sections per tier (15 deg each)
  sectors: 24,
  sectorGapRad: 0.019, // crisp concrete radial stairway separating every block

  lowerTier: {
    rows: 22,
    rxIn: 81.5,
    rzIn: 85.5,
    yIn: 2.8,
    rxOut: 112.5,
    rzOut: 117.5,
    yOut: 20.2,
    seatsPerRow: 20,
    startNum: 101,
  },

  skyboxRing: {
    rxIn: 112.5,
    rzIn: 117.5,
    rxOut: 123.0,
    rzOut: 128.0,
    yBottom: 20.2,
    yTop: 27.6,
  },

  upperTier: {
    rows: 22,
    rxIn: 115.2,
    rzIn: 120.2,
    yIn: 28.1,
    rxOut: 150.5,
    rzOut: 156.5,
    yOut: 50.6,
    seatsPerRow: 22,
    startNum: 201,
  },

  // Signature Motera PTFE canopy & 360° pillarless LED floodlight ring
  roof: {
    rxIn: 118.0,
    rzIn: 124.0,
    yIn: 66.0,
    rxOut: 155.0,
    rzOut: 161.0,
    yOut: 57.5,
    trusses: 48,
  },

  // Featured interactive VIP Glass Corporate Box (West Mid-Wicket / Cover side)
  vipBox: {
    name: 'Corporate Skybox 07',
    subtitle: 'Motera Hospitality Lounge · Level 2 West',
    angle: Math.PI * 1.41, // ~254 deg (West-South-West overlooking pitch cleanly)
    rOffset: 115.8,
    yFloor: 21.0,
    yCeil: 26.8,
    width: 17.5,
    depth: 9.2,
  },
};

export const PRICE_BANDS = {
  pavilion: {
    id: 'pavilion',
    label: 'Presidential Pavilion',
    short: 'Pavilion',
    price: 12500,
    priceLabel: '₹12,500',
    color: '#f59e0b',
    hex: 0xf59e0b,
    tier: 'Lower Tier',
    viewDesc: 'Straight behind bowler’s arm · Dead-center pitch view',
    rating: 5,
    plateFile: '/plates/view-pavilion-real.jpg',
    clayKey: 'view-pavilion-clay.png',
  },
  club_lower: {
    id: 'club_lower',
    label: 'Club Lower Side',
    short: 'Club Lower',
    price: 6500,
    priceLabel: '₹6,500',
    color: '#0ea5e9',
    hex: 0x0ea5e9,
    tier: 'Lower Tier',
    viewDesc: 'Prime broadcast cover & mid-wicket lower bowl view',
    rating: 5,
    plateFile: '/plates/view-club-lower-real.jpg',
    clayKey: 'view-club-lower-clay.png',
  },
  lower_end: {
    id: 'lower_end',
    label: 'Lower Bowl End',
    short: 'Lower End',
    price: 3500,
    priceLabel: '₹3,500',
    color: '#10b981',
    hex: 0x10b981,
    tier: 'Lower Tier',
    viewDesc: 'Electric atmosphere behind the sightscreen & deep boundary',
    rating: 4,
    plateFile: '/plates/view-lower-end-real.jpg',
    clayKey: 'view-lower-end-clay.png',
  },
  upper_side: {
    id: 'upper_side',
    label: 'Upper Tier Side',
    short: 'Upper Side',
    price: 2000,
    priceLabel: '₹2,000',
    color: '#a855f7',
    hex: 0xa855f7,
    tier: 'Upper Tier',
    viewDesc: 'Sweeping panoramic view across the entire 1.32 lakh bowl',
    rating: 4,
    plateFile: '/plates/view-upper-side-real.jpg',
    clayKey: 'view-upper-side-clay.png',
  },
  upper_end: {
    id: 'upper_end',
    label: 'Upper Tier End',
    short: 'Upper End',
    price: 1200,
    priceLabel: '₹1,200',
    color: '#f43f5e',
    hex: 0xf43f5e,
    tier: 'Upper Tier',
    viewDesc: 'Soaring stadium vista overlooking both LED scoreboards',
    rating: 3,
    plateFile: '/plates/view-upper-end-real.jpg',
    clayKey: 'view-upper-end-clay.png',
  },
  partial: {
    id: 'partial',
    label: 'Corner / Partial View',
    short: 'Partial View',
    price: 850,
    priceLabel: '₹850',
    color: '#94a3b8',
    hex: 0x94a3b8,
    tier: 'Upper Tier',
    viewDesc: 'Budget corner view partially framed by roof truss edge',
    rating: 2,
    plateFile: '/plates/view-partial-real.jpg',
    clayKey: 'view-partial-clay.png',
  },
};

export const PRICE_BAND_ORDER = [
  'pavilion',
  'club_lower',
  'lower_end',
  'upper_side',
  'upper_end',
  'partial',
];

// Helper: elliptical point for angle (0 = +Z South/Pavilion, +pi/2 = +X East)
export function bowlPoint(rx, rz, y, angle) {
  return {
    x: Math.sin(angle) * rx,
    y,
    z: Math.cos(angle) * rz,
  };
}

// Deterministic pseudo-random helper so availability & crowd match clay <-> photoreal
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate all 48 stadium sections (101–124 Lower, 201–224 Upper)
export function buildSectionsMetadata() {
  const sectors = STADIUM.sectors;
  const dA = (Math.PI * 2) / sectors;
  const sections = [];
  const partialUpperIdx = new Set([3, 9, 15, 21]); // sections 204, 210, 216, 222

  const standNames = [
    'Pavilion South', 'Pavilion SE', 'Gavaskar East', 'East Cover',
    'East Mid-Wicket', 'East Extra Cover', 'East Long-On', 'NE Lawn',
    'North-East Gate', 'Motera North NE', 'North End', 'Motera North',
    'North Sightscreen', 'Motera North NW', 'West Fine Leg', 'NW Corner',
    'West Deep Square', 'West Mid-Wicket', 'West Cover Point', 'West Corporate',
    'West Pavilion W', 'SW Gate', 'Pavilion SW', 'Pavilion Center',
  ];

  // Lower tier (101..124)
  for (let i = 0; i < sectors; i++) {
    const a0 = i * dA - dA / 2 + STADIUM.sectorGapRad / 2;
    const a1 = i * dA + dA / 2 - STADIUM.sectorGapRad / 2;
    const aMid = (a0 + a1) / 2;
    const cos = Math.cos(aMid);
    const sin = Math.sin(aMid);

    let band = 'lower_end';
    if (cos > 0.72) {
      band = 'pavilion';
    } else if (Math.abs(sin) > 0.56) {
      band = 'club_lower';
    }

    const rng = mulberry32(10100 + i * 97);
    const totalSeats = STADIUM.lowerTier.rows * STADIUM.lowerTier.seatsPerRow;
    const soldRatio = band === 'pavilion' ? 0.84 : band === 'club_lower' ? 0.78 : 0.72;
    const availableSeats = Math.max(14, Math.floor(totalSeats * (1 - soldRatio + (rng() - 0.5) * 0.14)));

    sections.push({
      id: `${STADIUM.lowerTier.startNum + i}`,
      number: STADIUM.lowerTier.startNum + i,
      tier: 'lower',
      tierConfig: STADIUM.lowerTier,
      index: i,
      standName: standNames[i],
      band,
      bandInfo: PRICE_BANDS[band],
      a0,
      a1,
      aMid,
      totalSeats,
      availableSeats,
      gate: `Gate ${Math.floor(i / 3) + 1}`,
      soldRatio: 1 - availableSeats / totalSeats,
    });
  }

  // Upper tier (201..224)
  for (let i = 0; i < sectors; i++) {
    const a0 = i * dA - dA / 2 + STADIUM.sectorGapRad / 2;
    const a1 = i * dA + dA / 2 - STADIUM.sectorGapRad / 2;
    const aMid = (a0 + a1) / 2;
    const sin = Math.sin(aMid);

    let band = 'upper_end';
    if (partialUpperIdx.has(i)) {
      band = 'partial';
    } else if (Math.abs(sin) > 0.52) {
      band = 'upper_side';
    }

    const rng = mulberry32(20200 + i * 131);
    const totalSeats = STADIUM.upperTier.rows * STADIUM.upperTier.seatsPerRow;
    const soldRatio = band === 'upper_side' ? 0.74 : band === 'partial' ? 0.55 : 0.68;
    const availableSeats = Math.max(22, Math.floor(totalSeats * (1 - soldRatio + (rng() - 0.5) * 0.16)));

    sections.push({
      id: `${STADIUM.upperTier.startNum + i}`,
      number: STADIUM.upperTier.startNum + i,
      tier: 'upper',
      tierConfig: STADIUM.upperTier,
      index: i,
      standName: `${standNames[i]} Upper`,
      band,
      bandInfo: PRICE_BANDS[band],
      a0,
      a1,
      aMid,
      totalSeats,
      availableSeats,
      gate: `Gate ${Math.floor(i / 3) + 1} (Ramp)`,
      soldRatio: 1 - availableSeats / totalSeats,
    });
  }

  return sections;
}

export function formatINR(amount) {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

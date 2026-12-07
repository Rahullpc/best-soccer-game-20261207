// Derbi Senja — every tuning number, colour and name in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// Playable pitch rectangle (the stands live outside it).
export const PITCH = { x: 118, y: 96, w: 1044, h: 528 };
export const GOAL = { halfWidth: 62, depth: 26, barHeight: 46 };
export const STEP = 1 / 60;

// A real 150-second match reads as a full 90 minutes on the clock.
export const MATCH_SECONDS = 150;
export const GAME_MINUTES = 90;

export const BALL = {
  radius: 7,
  friction: 0.55,
  maxSpeed: 920,
  passSpeed: 600,
  shootSpeed: 760,
  shootRise: 190,
  gravity: 980,
  dribbleGap: 15,
};

export const PLAYER = {
  radius: 13,
  speed: 168,
  sprintSpeed: 238,
  accel: 1500,
  staminaMax: 100,
  sprintDrain: 24,
  staminaRegen: 11,
  staminaRegenMoving: 6,
  sprintFloor: 20,
  tackleRange: 21,
  tackleHold: 0.6,
  tackleChance: 0.055,
};

export const AI = {
  shootRange: 300,
  passPressure: 28,
  chaseCount: 2,
  engageRange: 150,
  gkLine: 26,
  gkDiveSpeed: 460,
  gkDiveTime: 0.7,
  gkReactDelay: 0.12,
  gkDiveError: 34,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'GARUDA SENJA',
    short: 'GAR',
    kit: '#e23b3b',
    kitDark: '#8f1d1d',
    trim: '#ffd23f',
    attack: 1,
  },
  away: {
    key: 'away',
    name: 'ELANG PESISIR',
    short: 'ELA',
    kit: '#2f6fe0',
    kitDark: '#173a7d',
    trim: '#ffffff',
    attack: -1,
  },
};

// [number, name, role, home-x, home-y] — away mirrors the pitch.
export const SQUAD = [
  [1, 'Bimo', 'GK', 150, 360],
  [3, 'Agus', 'DF', 330, 218],
  [4, 'Dedi', 'DF', 330, 502],
  [6, 'Raka', 'MF', 566, 258],
  [8, 'Sinta', 'MF', 566, 462],
  [9, 'Bagas', 'FW', 762, 360],
];
export const AWAY_SQUAD = [
  [1, 'Fajar', 'GK', 150, 360],
  [2, 'Rizky', 'DF', 330, 218],
  [5, 'Yoga', 'DF', 330, 502],
  [7, 'Andi', 'MF', 566, 258],
  [10, 'Budi', 'MF', 566, 462],
  [11, 'Eko', 'FW', 762, 360],
];

export const PALETTE = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  stand: '#20242e',
  standEdge: '#2c3140',
  board: '#141821',
  boardEdge: '#3a4152',
  text: '#f2f5f8',
  muted: '#aab3c0',
  gold: '#ffd23f',
  ball: '#f6f6f0',
  shadow: 'rgba(0,0,0,0.35)',
  banner: 'rgba(12,14,20,0.88)',
};

export const CROWD_DOT_COLORS = [
  '#e23b3b', '#2f6fe0', '#f2f5f8', '#ffd23f', '#e8a34c',
  '#7bc96f', '#c96fbd', '#f2f5f8', '#e23b3b', '#2f6fe0',
];

export const COMMENTARY = {
  kickoff: 'Peluit dibunyikan — Derbi Senja dimulai!',
  goal: (name, team) => `GOOOL! ${name} (${team}) menjebol gawang!`,
  save: (name) => `Penyelamatan gemilang ${name}!`,
  halftime: 'Babak pertama usai — kedua tim masuk ruang ganti.',
  secondHalf: 'Babak kedua dimulai!',
  fulltime: 'Peluit panjang — pertandingan berakhir!',
  miss: 'Tembakan melambung di atas mistar!',
  post: 'Membentur tiang!',
};

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'derbi-senja.best';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

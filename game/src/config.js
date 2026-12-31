// Sheet geometry and match constants for HOUSE CALL.
// The rink is drawn top-down: hack on the left, house on the right.
export const VIEW = { width: 1280, height: 720 };
export const HUD_HEIGHT = 72;

export const SHEET = {
  left: 36,
  right: 1244,
  top: 104,
  bottom: 668,
  centerY: 386,
};

export const HACK = { x: 150, y: SHEET.centerY };
export const HOUSE = { x: 1032, y: SHEET.centerY, radius: 148 };
export const RINGS = [
  { radius: 148, fill: '#2e6fb7' },
  { radius: 100, fill: '#f4f8fb' },
  { radius: 54, fill: '#c63a3a' },
  { radius: 20, fill: '#f4f8fb' },
];
export const HOG_LINE_X = 742;
export const BACK_LINE_X = HOUSE.x + HOUSE.radius + 34;
export const TEE_LINE_X = HOUSE.x;

export const STONE_RADIUS = 15;
export const STONES_PER_TEAM = 4;
export const TOTAL_ENDS = 4;

export const TEAMS = {
  red: { id: 'red', name: 'RED', handle: '#c63a3a', dark: '#8e2424', label: 'YOU' },
  yellow: { id: 'yellow', name: 'YELLOW', handle: '#e8b93c', dark: '#a97e14', label: 'CPU' },
};

export const THROW = {
  minSpeed: 210,
  maxSpeed: 560,
  chargeSeconds: 1.15,
  maxCurl: 2,
};

export const ICE = {
  friction: 46,          // px/s^2 of rolling resistance on pebbled ice
  sweptFriction: 30,     // sweeping warms the ice and stretches the stone
  curlAccel: 26,         // sideways pull per unit of handle rotation
  sweptCurlFactor: 0.45, // sweeping also straightens the line
  restitution: 0.92,     // granite on granite keeps most of the energy
  stopSpeed: 6,
};

// Ashen Vale — tuning constants and tiny math helpers.
// One clear job: every number the game balances on lives here.
export const WORLD = { width: 2400, height: 1600 };
export const VIEW = { width: 1280, height: 720 };
export const DAY_LENGTH = 170; // seconds per full day/night cycle
export const NIGHT_START = 0.58; // time-of-day fraction where night begins
export const DUSK_START = 0.5; // time-of-day fraction where dusk begins
export const DAWN_END = 0.07;

export const PLAYER = {
  radius: 16,
  speed: 205,
  maxHp: 100,
  maxHunger: 100,
  maxWarmth: 100,
  hungerDrain: 100 / 300, // per second
  nightHungerDrain: 100 / 210,
  warmthDrainNight: 100 / 130,
  starveDamage: 2.2, // hp per second while hungry
  freezeDamage: 1.6, // hp per second while freezing
  shelterHeal: 1.6, // hp per second near a shelter
  campfireHeal: 0.7, // hp per second near a lit campfire
  axeRange: 105,
  axeDamage: 30,
  axeCooldown: 0.42,
  interactRange: 150,
};

export const WOLF = {
  radius: 15,
  hp: 50,
  speed: 148,
  stalkSpeed: 62,
  chaseRange: 430,
  biteRange: 34,
  biteDamage: 8,
  biteCooldown: 1.25,
  campfireRepel: 175, // wolves will not close within this of a lit campfire
  torchRepel: 95,
};

export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  shelter: { wood: 8, fiber: 4 },
  torch: { wood: 2, fiber: 1 },
};
export const CAMPFIRE_FUEL = 130; // seconds of burn from one build
export const CAMPFIRE_REFUEL = 42; // seconds added per wood fed to a fire
export const BERRY_FOOD = 18;
export const BERRY_HEAL = 2;

export const NODES = {
  trees: 46,
  rocks: 20,
  bushes: 16,
  tufts: 26,
  flowers: 40,
};

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

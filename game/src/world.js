// Ashen Vale — the world: terrain, resource nodes, structures, sky clock.
// Owns the day/night cycle, the weather, and every thing standing in the vale.
import { WORLD, NODES, NIGHT_START, DUSK_START, DAWN_END, DAY_LENGTH, clamp, dist } from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const lake = { x: WORLD.width * 0.72, y: WORLD.height * 0.68, r: 210 };
  const clearing = { x: WORLD.width * 0.42, y: WORLD.height * 0.46, r: 150 };

  const farFrom = (x, y, min) =>
    dist(x, y, lake.x, lake.y) > lake.r + min && dist(x, y, clearing.x, clearing.y) > clearing.r + min * 0.5;

  const scatter = (count, minEdge) => {
    const pts = [];
    let guard = 0;
    while (pts.length < count && guard < count * 40) {
      guard += 1;
      const x = rng.range(60, WORLD.width - 60);
      const y = rng.range(60, WORLD.height - 60);
      if (!farFrom(x, y, minEdge)) continue;
      if (pts.some((p) => dist(x, y, p.x, p.y) < 46)) continue;
      pts.push({ x, y });
    }
    return pts;
  };

  const world = {
    seed,
    rng,
    lake,
    clearing,
    // timeOfDay: 0 = dawn, 0.25 = midday, 0.5 = dusk, 0.58+ = night, 1 = dawn again
    timeOfDay: 0.1,
    day: 1,
    rain: 0,
    rainTarget: 0,
    rainTimer: rng.range(24, 60),
    trees: scatter(NODES.trees, 30).map((p) => ({
      ...p, kind: 'pine', hp: 3, maxHp: 3, sway: rng.range(0, Math.PI * 2), size: rng.range(0.85, 1.25), shake: 0,
    })),
    rocks: scatter(NODES.rocks, 20).map((p) => ({
      ...p, hp: 3, maxHp: 3, size: rng.range(0.8, 1.3), shake: 0,
    })),
    bushes: scatter(NODES.bushes, 30).map((p) => ({
      ...p, berries: 3, maxBerries: 3, regrow: 0, size: rng.range(0.9, 1.2),
    })),
    tufts: scatter(NODES.tufts, 10).map((p) => ({ ...p, size: rng.range(0.8, 1.3) })),
    flowers: scatter(NODES.flowers, 10).map((p) => ({
      ...p, color: rng.pick(['#e8e6f0', '#f2c94c', '#e58aa5', '#c9a7eb']),
    })),
    stumps: [],
    campfires: [],
    shelters: [],
    particles: [],
    wasNight: false,
  };
  return world;
}

/** 0 = pitch dark, 1 = full daylight, from the time of day. */
export function daylight(world) {
  const t = world.timeOfDay;
  if (t < DAWN_END) return 0.25 + (t / DAWN_END) * 0.55;
  if (t < DUSK_START) return 0.8 + 0.2 * Math.sin(((t - DAWN_END) / (DUSK_START - DAWN_END)) * Math.PI);
  if (t < NIGHT_START) return 0.8 - ((t - DUSK_START) / (NIGHT_START - DUSK_START)) * 0.72;
  return 0.08;
}

export function isNight(world) {
  return world.timeOfDay >= NIGHT_START || world.timeOfDay < 0.02;
}
export function isDusk(world) {
  return world.timeOfDay >= DUSK_START && world.timeOfDay < NIGHT_START;
}
export function phaseName(world) {
  const t = world.timeOfDay;
  if (t < DAWN_END) return 'DAWN';
  if (t < 0.3) return 'MORNING';
  if (t < DUSK_START) return 'AFTERNOON';
  if (t < NIGHT_START) return 'DUSK';
  return 'NIGHT';
}

/** Advance the sky clock and the weather. Returns 'nightfall' / 'dawn' on crossings. */
export function updateWorld(world, dt) {
  const before = world.timeOfDay;
  world.timeOfDay += dt / DAY_LENGTH;
  let event = null;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
    event = 'dawn';
  }
  if (!world.wasNight && before < NIGHT_START && world.timeOfDay >= NIGHT_START) {
    world.wasNight = true;
    event = 'nightfall';
  }
  if (world.wasNight && world.timeOfDay < NIGHT_START && world.timeOfDay >= 0.02) world.wasNight = false;

  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rainTarget = world.rainTarget > 0.5 ? 0 : 1;
    world.rainTimer = world.rng.range(28, 70);
  }
  world.rain += clamp(world.rainTarget - world.rain, -dt * 0.25, dt * 0.25);

  for (const fire of world.campfires) {
    fire.fuel -= dt * (world.rain > 0.5 ? 1.5 : 1);
    fire.flicker = world.rng.next();
    if (world.rng.chance(dt * 6)) {
      world.particles.push({
        kind: 'ember', x: fire.x + world.rng.range(-8, 8), y: fire.y - 6,
        vx: world.rng.range(-6, 6), vy: world.rng.range(-34, -16), life: 0.8, max: 0.8,
      });
    }
  }
  world.campfires = world.campfires.filter((f) => f.fuel > 0);

  for (const bush of world.bushes) {
    if (bush.berries < bush.maxBerries) {
      bush.regrow += dt;
      if (bush.regrow > 45) {
        bush.berries += 1;
        bush.regrow = 0;
      }
    }
  }
  for (const tree of world.trees) tree.shake = Math.max(0, tree.shake - dt * 3);
  for (const rock of world.rocks) rock.shake = Math.max(0, rock.shake - dt * 3);

  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  return event;
}

export function addParticles(world, kind, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng.range(0, Math.PI * 2);
    const sp = world.rng.range(30, 110);
    world.particles.push({
      kind, x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
      life: world.rng.range(0.35, 0.7), max: 0.7,
    });
  }
}

/** Nearest lit campfire to a point, or null. */
export function nearestCampfire(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const fire of world.campfires) {
    if (fire.fuel <= 0) continue;
    const d = dist(x, y, fire.x, fire.y);
    if (d < bestD) {
      bestD = d;
      best = fire;
    }
  }
  return best;
}

export function nearestShelter(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const s of world.shelters) {
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

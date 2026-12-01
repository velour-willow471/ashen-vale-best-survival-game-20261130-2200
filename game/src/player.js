// Ashen Vale — Rowan, the wanderer: movement, hunger, warmth, eating, the axe.
// One clear job: everything about the player character's body and needs.
import { WORLD, PLAYER, BERRY_FOOD, BERRY_HEAL, clamp, dist } from './config.js';
import { nearestCampfire, nearestShelter, isNight } from './world.js';

export function createPlayer(world) {
  return {
    name: 'Rowan',
    x: world.clearing.x,
    y: world.clearing.y + 60,
    vx: 0,
    vy: 0,
    facing: 1, // -1 left, 1 right
    moving: false,
    hp: PLAYER.maxHp,
    hunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    wood: 0,
    stone: 0,
    berry: 0,
    fiber: 0,
    torch: false,
    swingT: 0, // axe swing animation timer
    swingCooldown: 0,
    hurtT: 0, // red flash timer after a bite
    stepT: 0,
    dead: false,
  };
}

export function hurtPlayer(state, amount) {
  const p = state.player;
  if (p.dead || state.screen !== 'play') return;
  p.hp = Math.max(0, p.hp - amount);
  p.hurtT = 0.45;
  if (p.hp <= 0) {
    p.dead = true;
    state.screen = 'over';
  }
}

/** Eat one berry: restores hunger and a little health. Returns true if eaten. */
export function eatBerry(state) {
  const p = state.player;
  if (p.berry <= 0 || p.hunger >= PLAYER.maxHunger || p.dead) return false;
  p.berry -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + BERRY_FOOD);
  p.hp = Math.min(PLAYER.maxHp, p.hp + BERRY_HEAL);
  state.messages.push({ text: 'Ate a berry  (+hunger)', t: 2.2 });
  return true;
}

function collideCircle(p, cx, cy, r) {
  const d = dist(p.x, p.y, cx, cy);
  const min = r + PLAYER.radius;
  if (d < min && d > 0.001) {
    const push = (min - d) / d;
    p.x += (p.x - cx) * push;
    p.y += (p.y - cy) * push;
  }
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  const world = state.world;
  if (p.dead) return;

  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (mx !== 0 && my !== 0) {
    mx *= Math.SQRT1_2;
    my *= Math.SQRT1_2;
  }
  p.moving = mx !== 0 || my !== 0;
  if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
  p.x += mx * PLAYER.speed * dt;
  p.y += my * PLAYER.speed * dt;
  p.x = clamp(p.x, 30, WORLD.width - 30);
  p.y = clamp(p.y, 30, WORLD.height - 30);

  // Solid things: trunks, boulders, the lake's edge, shelters, campfires.
  for (const tree of world.trees) collideCircle(p, tree.x, tree.y, 13 * tree.size);
  for (const rock of world.rocks) collideCircle(p, rock.x, rock.y, 17 * rock.size);
  for (const s of world.shelters) collideCircle(p, s.x, s.y, 30);
  for (const fire of world.campfires) collideCircle(p, fire.x, fire.y, 16);
  const lakeD = dist(p.x, p.y, world.lake.x, world.lake.y);
  if (lakeD < world.lake.r - 6) {
    const push = (world.lake.r - 6 - lakeD) / Math.max(lakeD, 0.001);
    p.x += (p.x - world.lake.x) * push;
    p.y += (p.y - world.lake.y) * push;
  }

  p.swingT = Math.max(0, p.swingT - dt);
  p.swingCooldown = Math.max(0, p.swingCooldown - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  if (p.moving) p.stepT += dt;

  // Needs: hunger always drains; at night it drains faster.
  const night = isNight(world);
  p.hunger -= (night ? PLAYER.nightHungerDrain : PLAYER.hungerDrain) * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.hp -= PLAYER.starveDamage * dt;
  }

  // Warmth: drains at night unless a fire or a torch is close; refills by a fire.
  const fire = nearestCampfire(world, p.x, p.y, 190);
  const shelter = nearestShelter(world, p.x, p.y, 120);
  if (night) {
    if (fire || p.torch) p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + 14 * dt);
    else p.warmth -= PLAYER.warmthDrainNight * dt;
  } else {
    p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + 8 * dt);
  }
  if (p.warmth <= 0) {
    p.warmth = 0;
    p.hp -= PLAYER.freezeDamage * dt;
  }

  // Rest: a shelter (and a fire) slowly mend the body.
  if (shelter) p.hp = Math.min(PLAYER.maxHp, p.hp + PLAYER.shelterHeal * dt);
  else if (fire) p.hp = Math.min(PLAYER.maxHp, p.hp + PLAYER.campfireHeal * dt);

  if (p.hp <= 0) {
    p.hp = 0;
    p.dead = true;
    state.screen = 'over';
  }
}

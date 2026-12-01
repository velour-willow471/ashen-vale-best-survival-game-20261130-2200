// Ashen Vale — the grey wolves: they stalk at dusk and hunt at night.
// One clear job: wolf spawning, chasing, biting, and fleeing from firelight.
import { WORLD, WOLF, clamp, dist, angleTo } from './config.js';
import { nearestCampfire, isNight } from './world.js';
import { hurtPlayer } from './player.js';

export function createWolf(x, y) {
  return {
    x, y,
    hp: WOLF.hp,
    mode: 'stalk', // stalk | chase | flee | dead
    facing: -1,
    attackT: 0,
    growlT: 0,
    wanderA: 0,
    wanderT: 0,
    hurtFlash: 0,
    howl: 0,
  };
}

/** How many wolves the night should hold: more wolves the longer Rowan survives. */
export function wolvesForNight(day) {
  return Math.min(2 + day, 5);
}

export function spawnWolves(state, count) {
  const p = state.player;
  for (let i = 0; i < count; i += 1) {
    const a = state.world.rng.range(0, Math.PI * 2);
    const r = state.world.rng.range(360, 520);
    const x = clamp(p.x + Math.cos(a) * r, 40, WORLD.width - 40);
    const y = clamp(p.y + Math.sin(a) * r, 40, WORLD.height - 40);
    state.wolves.push(createWolf(x, y));
  }
}

export function updateWolves(state, dt) {
  const p = state.player;
  const world = state.world;
  for (const w of state.wolves) {
    if (w.mode === 'dead') continue;
    w.attackT = Math.max(0, w.attackT - dt);
    w.hurtFlash = Math.max(0, w.hurtFlash - dt);
    w.growlT = Math.max(0, w.growlT - dt);
    const dPlayer = dist(w.x, w.y, p.x, p.y);
    const fire = nearestCampfire(world, w.x, w.y, WOLF.campfireRepel);
    const torchNear = p.torch && dPlayer < WOLF.torchRepel;

    if (w.mode === 'flee') {
      const a = angleTo(p.x, p.y, w.x, w.y);
      w.x += Math.cos(a) * WOLF.speed * 1.15 * dt;
      w.y += Math.sin(a) * WOLF.speed * 1.15 * dt;
      w.facing = Math.cos(a) > 0 ? 1 : -1;
      if (dPlayer > 560) w.mode = 'stalk';
    } else if (fire || (torchNear && w.mode === 'stalk')) {
      // Firelight and torchlight hold them off: circle at the edge of the glow.
      w.mode = 'stalk';
      const a = angleTo(w.x, w.y, p.x, p.y) + Math.PI / 2;
      w.x += Math.cos(a) * WOLF.stalkSpeed * dt;
      w.y += Math.sin(a) * WOLF.stalkSpeed * dt;
      w.facing = p.x > w.x ? 1 : -1;
      if (w.growlT <= 0) {
        w.growlT = 2.4;
        state.sfx?.growl();
      }
    } else if (dPlayer < WOLF.chaseRange && (isNight(world) || dPlayer < 190)) {
      w.mode = 'chase';
      const a = angleTo(w.x, w.y, p.x, p.y);
      const speed = WOLF.speed * (dPlayer > 200 ? 1 : 0.85);
      w.x += Math.cos(a) * speed * dt;
      w.y += Math.sin(a) * speed * dt;
      w.facing = Math.cos(a) > 0 ? 1 : -1;
      if (dPlayer < WOLF.biteRange && w.attackT <= 0 && !p.dead) {
        w.attackT = WOLF.biteCooldown;
        hurtPlayer(state, WOLF.biteDamage);
        state.messages.push({ text: 'Bitten! The wolf tears at Rowan (-8)', t: 2 });
        state.sfx?.hurt();
      }
    } else {
      w.mode = 'stalk';
      w.wanderT -= dt;
      if (w.wanderT <= 0) {
        w.wanderA = world.rng.range(0, Math.PI * 2);
        w.wanderT = world.rng.range(1.5, 4);
      }
      // Drift toward the player, slowly, like something deciding.
      const a = Math.atan2(p.y - w.y, p.x - w.x);
      const blend = 0.6;
      const dir = a * blend + w.wanderA * (1 - blend);
      w.x += Math.cos(dir) * WOLF.stalkSpeed * dt;
      w.y += Math.sin(dir) * WOLF.stalkSpeed * dt;
      w.facing = Math.cos(dir) > 0 ? 1 : -1;
    }
    w.x = clamp(w.x, 24, WORLD.width - 24);
    w.y = clamp(w.y, 24, WORLD.height - 24);
  }
  state.wolves = state.wolves.filter((w) => w.mode !== 'dead');
}

/** Rowan's axe hits a wolf: damage, knockback, and a yelp. Returns true on a hit. */
export function strikeWolf(state, wx, wy) {
  const p = state.player;
  if (p.swingCooldown > 0) return false;
  p.swingCooldown = 0.42;
  p.swingT = 0.28;
  let hit = false;
  for (const w of state.wolves) {
    if (w.mode === 'dead') continue;
    const d = dist(wx, wy, w.x, w.y);
    if (d < 70) {
      hit = true;
      w.hp -= 30;
      w.hurtFlash = 0.3;
      const a = angleTo(p.x, p.y, w.x, w.y);
      w.x += Math.cos(a) * 26;
      w.y += Math.sin(a) * 26;
      if (w.hp <= 0) {
        w.mode = 'dead';
        state.stats.kills += 1;
        state.messages.push({ text: 'Wolf driven off!', t: 2.2 });
        state.sfx?.wolfDown();
      } else {
        w.mode = 'flee';
        state.sfx?.yelp();
      }
    }
  }
  if (hit) state.sfx?.chop();
  return hit;
}

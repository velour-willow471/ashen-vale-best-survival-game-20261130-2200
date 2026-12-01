// Ashen Vale — gathering and crafting: chop, mine, pick, and build.
// One clear job: turning the vale's raw things into food, fire and shelter.
import { PLAYER, COSTS, CAMPFIRE_FUEL, CAMPFIRE_REFUEL, dist } from './config.js';
import { addParticles, nearestCampfire } from './world.js';
import { strikeWolf } from './wolves.js';

export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: COSTS.campfire, hint: 'light + warmth, wolves keep away' },
  { key: '2', id: 'shelter', name: 'Shelter', cost: COSTS.shelter, hint: 'rest here to mend health' },
  { key: '3', id: 'torch', name: 'Torch', cost: COSTS.torch, hint: 'carry light into the night' },
];

export function canAfford(player, cost) {
  return Object.entries(cost).every(([k, v]) => player[k] >= v);
}

function pay(player, cost) {
  for (const [k, v] of Object.entries(cost)) player[k] -= v;
}

function flatSpotClear(state, x, y) {
  const world = state.world;
  if (dist(x, y, world.lake.x, world.lake.y) < world.lake.r + 40) return false;
  if (world.campfires.some((f) => dist(x, y, f.x, f.y) < 70)) return false;
  if (world.shelters.some((s) => dist(x, y, s.x, s.y) < 90)) return false;
  if (world.trees.some((t) => dist(x, y, t.x, t.y) < 46)) return false;
  if (world.rocks.some((r) => dist(x, y, r.x, r.y) < 46)) return false;
  return true;
}

/** Build one recipe at Rowan's feet. Returns a message for the toast line. */
export function craft(state, id) {
  const p = state.player;
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe || p.dead) return null;
  if (!canAfford(p, recipe.cost)) {
    return `Need ${Object.entries(recipe.cost).map(([k, v]) => `${v} ${k}`).join(' + ')} for a ${recipe.name}`;
  }
  if (id === 'torch' && p.torch) return 'Already carrying a torch';
  if (id !== 'torch') {
    // Try a small fan of spots ahead of Rowan; take the first clear ground.
    const spots = [
      [p.facing * 52, 26],
      [p.facing * 52, -40],
      [p.facing * 20, 70],
      [-p.facing * 60, 26],
      [p.facing * 90, 26],
    ];
    let spot = null;
    for (const [dx, dy] of spots) {
      if (flatSpotClear(state, p.x + dx, p.y + dy)) {
        spot = { x: p.x + dx, y: p.y + dy };
        break;
      }
    }
    if (!spot) return 'No clear ground here — step aside';
    pay(p, recipe.cost);
    if (id === 'campfire') {
      state.world.campfires.push({ x: spot.x, y: spot.y, fuel: CAMPFIRE_FUEL, flicker: 0 });
      state.stats.built += 1;
      state.sfx?.craft();
      return 'Campfire built — its light holds the wolves back';
    }
    state.world.shelters.push({ x: spot.x, y: spot.y });
    state.stats.built += 1;
    state.sfx?.craft();
    return 'Shelter built — rest beside it to mend';
  }
  pay(p, recipe.cost);
  p.torch = true;
  state.stats.built += 1;
  state.sfx?.craft();
  return 'Torch lit — the dark is a little smaller now';
}

/**
 * What a click at world point (wx, wy) does: axe a wolf, chop a pine, crack a
 * boulder, pick berries, pull fibre, or feed a campfire. Returns a toast message.
 */
export function interactAt(state, wx, wy) {
  const p = state.player;
  const world = state.world;
  if (p.dead || state.screen !== 'play') return null;
  const dPlayer = dist(wx, wy, p.x, p.y);
  if (dPlayer > PLAYER.interactRange + 40) {
    // A far click is a look, not a reach: swing at nothing only if a wolf is near.
    return null;
  }

  // A wolf in axe range is struck first.
  const nearWolf = state.wolves.find((w) => w.mode !== 'dead' && dist(wx, wy, w.x, w.y) < 46);
  if (nearWolf) {
    strikeWolf(state, wx, wy);
    return null;
  }

  const tree = world.trees.find((t) => dist(wx, wy, t.x, t.y) < 42 * t.size);
  if (tree) {
    if (p.swingCooldown > 0) return null;
    p.swingCooldown = PLAYER.axeCooldown;
    p.swingT = 0.28;
    tree.hp -= 1;
    tree.shake = 0.5;
    p.wood += 1;
    state.stats.gathered += 1;
    addParticles(world, 'chip', tree.x, tree.y - 10, 6);
    state.sfx?.chop();
    if (tree.hp <= 0) {
      world.trees = world.trees.filter((t) => t !== tree);
      world.stumps.push({ x: tree.x, y: tree.y });
      p.wood += 2;
      state.stats.gathered += 2;
      return 'Pine felled! +3 wood';
    }
    return 'Chop! +1 wood';
  }

  const rock = world.rocks.find((r) => dist(wx, wy, r.x, r.y) < 44 * r.size);
  if (rock) {
    if (p.swingCooldown > 0) return null;
    p.swingCooldown = PLAYER.axeCooldown;
    p.swingT = 0.28;
    rock.hp -= 1;
    rock.shake = 0.5;
    p.stone += 1;
    state.stats.gathered += 1;
    addParticles(world, 'chip', rock.x, rock.y - 8, 5);
    state.sfx?.chop();
    if (rock.hp <= 0) {
      world.rocks = world.rocks.filter((r) => r !== rock);
      p.stone += 2;
      state.stats.gathered += 2;
      return 'Boulder cracked! +3 stone';
    }
    return 'Crack! +1 stone';
  }

  const bush = world.bushes.find((b) => b.berries > 0 && dist(wx, wy, b.x, b.y) < 44 * b.size);
  if (bush) {
    bush.berries -= 1;
    p.berry += 1;
    state.stats.gathered += 1;
    addParticles(world, 'berry', bush.x, bush.y - 6, 4);
    state.sfx?.pickup();
    return 'Picked a berry  (+1 food)';
  }

  const tuft = world.tufts.find((t) => dist(wx, wy, t.x, t.y) < 34 * t.size);
  if (tuft) {
    world.tufts = world.tufts.filter((t) => t !== tuft);
    p.fiber += 1;
    state.stats.gathered += 1;
    state.sfx?.pickup();
    return 'Pulled fibre  (+1 fibre)';
  }

  const fire = nearestCampfire(world, wx, wy, 40);
  if (fire) {
    if (p.wood <= 0) return 'The fire is hungry — bring wood to feed it';
    p.wood -= 1;
    fire.fuel += CAMPFIRE_REFUEL;
    state.sfx?.craft();
    return 'Fed the fire (+wood, it burns longer)';
  }

  return null;
}

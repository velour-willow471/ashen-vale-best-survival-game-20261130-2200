// Ashen Vale — the screenshot scenes behind ?shot=.
// Each one sets the game's own state to a moment a real play-through reaches —
// a morning of gathering, a night by the fire, a dusk with a shelter standing,
// a dawn after the first night — then lets the real loop run a few steps, so the
// frame is the game itself, rendered by its own code, from one fixed seed.
import { createWolf } from './wolves.js';
import { updateWorld } from './world.js';

function settle(state, steps) {
  for (let i = 0; i < steps; i += 1) updateWorld(state.world, 0.05);
}

function placeNear(state, dx, dy) {
  const p = state.player;
  return { x: p.x + dx, y: p.y + dy };
}

/** Put Rowan in the clearing's open ground with a pine and a bush in reach. */
function stageClearing(state) {
  const p = state.player;
  const world = state.world;
  p.x = world.clearing.x;
  p.y = world.clearing.y + 40;
  // Pull one pine and one berry bush close, so the scene reads as a lived-in camp.
  const pine = world.trees[0];
  pine.x = p.x - 130;
  pine.y = p.y - 90;
  const bush = world.bushes[0];
  bush.x = p.x + 150;
  bush.y = p.y - 70;
  bush.berries = 3;
  const rock = world.rocks[0];
  rock.x = p.x + 190;
  rock.y = p.y + 90;
}

export function stageShot(name, state) {
  const p = state.player;
  const world = state.world;
  state.screen = 'play';
  state.messages = [];
  if (name === 'night') {
    world.timeOfDay = 0.72; // deep night
    world.day = 1;
    stageClearing(state);
    p.wood = 4;
    p.stone = 2;
    p.berry = 2;
    p.fiber = 1;
    p.torch = true;
    p.hp = 78;
    p.hunger = 62;
    p.warmth = 71;
    const fireAt = placeNear(state, 110, 60);
    world.campfires.push({ x: fireAt.x, y: fireAt.y, fuel: 96, flicker: 0.4 });
    const shelterAt = placeNear(state, -150, 80);
    world.shelters.push({ x: shelterAt.x, y: shelterAt.y });
    const spots = [[250, -120], [-260, -60], [120, 210]];
    for (const [dx, dy] of spots) {
      const w = createWolf(p.x + dx, p.y + dy);
      w.mode = 'stalk';
      state.wolves.push(w);
    }
    state.stats = { gathered: 14, built: 3, kills: 1 };
    state.messages.push({ text: 'Night — stay by the fire, keep warm', t: 30 });
    settle(state, 12);
    return 'play';
  }
  if (name === 'shelter') {
    world.timeOfDay = 0.53; // dusk, the sun low and orange
    world.day = 1;
    stageClearing(state);
    p.wood = 9;
    p.stone = 5;
    p.berry = 5;
    p.fiber = 2;
    p.hp = 88;
    p.hunger = 74;
    p.warmth = 90;
    const fireAt = placeNear(state, 120, 70);
    world.campfires.push({ x: fireAt.x, y: fireAt.y, fuel: 118, flicker: 0.7 });
    const shelterAt = placeNear(state, -140, 60);
    world.shelters.push({ x: shelterAt.x, y: shelterAt.y });
    world.stumps.push({ x: p.x - 60, y: p.y + 110 });
    const w = createWolf(p.x + 330, p.y - 140);
    w.mode = 'stalk';
    state.wolves.push(w);
    state.stats = { gathered: 17, built: 2, kills: 0 };
    state.messages.push({ text: 'Shelter built — rest beside it to mend', t: 30 });
    settle(state, 12);
    return 'play';
  }
  if (name === 'dawn') {
    world.timeOfDay = 0.03; // first light of day two
    world.day = 2;
    stageClearing(state);
    p.wood = 6;
    p.stone = 4;
    p.berry = 3;
    p.fiber = 3;
    p.hp = 92;
    p.hunger = 58;
    p.warmth = 100;
    const fireAt = placeNear(state, 110, 60);
    world.campfires.push({ x: fireAt.x, y: fireAt.y, fuel: 24, flicker: 0.2 });
    const shelterAt = placeNear(state, -150, 80);
    world.shelters.push({ x: shelterAt.x, y: shelterAt.y });
    world.stumps.push({ x: p.x - 60, y: p.y + 110 });
    world.stumps.push({ x: p.x + 200, y: p.y - 130 });
    state.stats = { gathered: 23, built: 3, kills: 2 };
    state.messages.push({ text: 'Day 2 — you survived the night', t: 30 });
    settle(state, 12);
    return 'play';
  }
  // Default: 'cover' — late morning, gathering done, fire built, a wolf watching.
  world.timeOfDay = 0.3;
  world.day = 1;
  stageClearing(state);
  p.wood = 6;
  p.stone = 4;
  p.berry = 3;
  p.fiber = 2;
  p.hp = 96;
  p.hunger = 83;
  p.warmth = 100;
  const fireAt = placeNear(state, 120, 70);
  world.campfires.push({ x: fireAt.x, y: fireAt.y, fuel: 122, flicker: 0.5 });
  world.stumps.push({ x: p.x - 60, y: p.y + 110 });
  const w = createWolf(p.x + 300, p.y - 110);
  w.mode = 'stalk';
  state.wolves.push(w);
  state.stats = { gathered: 9, built: 1, kills: 0 };
  state.messages.push({ text: 'Campfire built — its light holds the wolves back', t: 30 });
  settle(state, 12);
  return 'play';
}

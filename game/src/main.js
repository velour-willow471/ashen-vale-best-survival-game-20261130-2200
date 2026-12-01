// Ashen Vale — the loop: boot, screens, input wiring, and the day's turning.
// One clear job: run the game. All rules live in the modules it calls.
import { VIEW, WORLD, clamp } from './config.js';
import { createWorld, updateWorld, isNight } from './world.js';
import { createPlayer, updatePlayer, eatBerry } from './player.js';
import { updateWolves, spawnWolves, wolvesForNight, strikeWolf } from './wolves.js';
import { craft, interactAt, RECIPES } from './crafting.js';
import { createInput, attachInput } from './input.js';
import { createSfx } from './audio.js';
import { draw, cameraFor } from './render.js';
import { stageShot } from './shots.js';

export function createGame(seed) {
  const world = createWorld(seed);
  const state = {
    seed,
    world,
    player: createPlayer(world),
    wolves: [],
    screen: 'title',
    messages: [],
    stats: { gathered: 0, built: 0, kills: 0 },
    elapsed: 0,
    sfx: createSfx(),
    nightSpawned: false,
  };
  return state;
}

function toWorld(state, cx, cy) {
  const cam = cameraFor(state);
  return { x: cx + cam.x, y: cy + cam.y };
}

function startGame(state) {
  state.screen = 'play';
  state.sfx.unlock();
  state.messages.push({ text: 'Gather wood & stone — build a campfire before dark', t: 4 });
}

function restartGame(state, seed) {
  const fresh = createGame(seed ?? Math.floor(Math.random() * 1e9));
  Object.assign(state, fresh);
  state.screen = 'play';
}

function stepGame(state, dt) {
  state.elapsed += dt;
  if (state.screen !== 'play') return;
  const event = updateWorld(state.world, dt);
  if (event === 'nightfall') {
    spawnWolves(state, wolvesForNight(state.world.day));
    state.messages.push({ text: 'Night falls — the grey wolves are coming', t: 4 });
    state.sfx.nightfall();
    state.sfx.growl();
    state.nightSpawned = true;
  }
  if (event === 'dawn') {
    state.messages.push({ text: `Day ${state.world.day} — you survived the night`, t: 4 });
    state.player.hp = Math.min(100, state.player.hp + 5);
    state.sfx.dawn();
    state.nightSpawned = false;
  }
  // A lone wolf tests the camp at dusk, before the pack arrives.
  if (!state.nightSpawned && state.world.timeOfDay >= 0.5 && state.world.timeOfDay < 0.58 && state.wolves.length === 0) {
    spawnWolves(state, 1);
    state.messages.push({ text: 'Something moves at the treeline…', t: 3 });
    state.nightSpawned = true;
  }
  updatePlayer(state, state.input, dt);
  updateWolves(state, dt);
  for (const m of state.messages) m.t -= dt;
  state.messages = state.messages.filter((m) => m.t > 0);
  if (state.world.campfires.length > 0) state.sfx.startFireLoop();
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') ?? 7) || 7;
  const shot = params.get('shot');
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  const state = createGame(seed);
  const input = createInput();
  state.input = input;
  state.sfx = createSfx();

  if (shot) {
    stageShot(shot, state);
    state.screen = 'play';
  }

  attachInput(input, canvas, {
    onKey(code) {
      state.sfx.unlock();
      if (code === 'Enter' && state.screen === 'title') startGame(state);
      if ((code === 'KeyP' || code === 'Escape') && (state.screen === 'play' || state.screen === 'pause')) {
        state.screen = state.screen === 'play' ? 'pause' : 'play';
      }
      if (code === 'KeyR' && state.screen === 'over') restartGame(state);
      if (code === 'KeyM') {
        const muted = state.sfx.toggleMute();
        state.messages.push({ text: muted ? 'Sound off' : 'Sound on', t: 1.5 });
      }
      if (state.screen !== 'play') return;
      if (code === 'KeyE') {
        if (eatBerry(state)) state.sfx.eat();
        else if (state.player.berry <= 0) state.messages.push({ text: 'No berries — pick some from a bush', t: 2 });
      }
      const recipe = RECIPES.find((r) => r.key === code.slice(-1) && code.startsWith('Digit'));
      if (recipe) {
        const msg = craft(state, recipe.id);
        if (msg) state.messages.push({ text: msg, t: 3 });
      }
      if (code === 'Space') {
        const p = state.player;
        const near = state.wolves.find((w) => w.mode !== 'dead' && Math.hypot(w.x - p.x, w.y - p.y) < 110);
        if (near) strikeWolf(state, near.x, near.y);
      }
    },
    onClick(point) {
      state.sfx.unlock();
      if (state.screen === 'title') {
        startGame(state);
        return;
      }
      if (state.screen !== 'play') return;
      const w = toWorld(state, point.x, point.y);
      const msg = interactAt(state, w.x, w.y);
      if (msg) state.messages.push({ text: msg, t: 2.4 });
    },
  });

  // Keep the screen-reader status line honest, once a second.
  let statusT = 0;
  let last = 0;
  function frame(now) {
    const t = now / 1000;
    const dt = clamp(t - last, 0, 0.05);
    last = t;
    stepGame(state, dt);
    draw(ctx, state, t);
    statusT += dt;
    if (statusT > 1) {
      statusT = 0;
      const p = state.player;
      status.textContent = `Day ${state.world.day}, health ${Math.round(p.hp)}, hunger ${Math.round(p.hunger)}, wood ${p.wood}, stone ${p.stone}, berries ${p.berry}, fibre ${p.fiber}, wolves ${state.wolves.length}.`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__ashen = { state, createGame };
  window.__ashenReady = true;
}

boot();

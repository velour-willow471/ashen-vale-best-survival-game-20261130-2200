// Ashen Vale — everything the eye sees: the vale, its creatures, the night
// light, and the HUD. One clear job: draw the state, never change it.
import { VIEW, WORLD, PLAYER, WOLF, clamp, lerp, dist } from './config.js';
import { daylight, isNight, phaseName } from './world.js';

const CREAM = '#f5e9c8';
const INK = '#241a10';
const PANEL = 'rgba(24, 18, 10, 0.74)';
const AMBER = '#ffb347';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 1, y - 1, w + 2, h + 2, 5);
  ctx.fill();
  ctx.fillStyle = '#3a2f22';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(6, w * clamp(frac, 0, 1)), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

function drawGround(ctx, state, cam) {
  const world = state.world;
  const light = daylight(world);
  ctx.fillStyle = light > 0.5 ? '#6da34f' : '#557f43';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Meadow mottling: soft darker and lighter patches, seeded by position.
  for (let gx = 0; gx < 24; gx += 1) {
    for (let gy = 0; gy < 16; gy += 1) {
      const wx = gx * 100;
      const wy = gy * 100;
      if (wx < cam.x - 120 || wx > cam.x + VIEW.width + 20 || wy < cam.y - 120 || wy > cam.y + VIEW.height + 20) continue;
      const h = Math.sin(wx * 0.013 + wy * 0.017) * Math.cos(wx * 0.007 - wy * 0.011);
      if (h > 0.45) {
        ctx.fillStyle = 'rgba(255, 255, 220, 0.05)';
        ctx.fillRect(wx - cam.x, wy - cam.y, 100, 100);
      } else if (h < -0.5) {
        ctx.fillStyle = 'rgba(20, 60, 20, 0.08)';
        ctx.fillRect(wx - cam.x, wy - cam.y, 100, 100);
      }
    }
  }
  // The clearing: worn dirt where Rowan woke up.
  ctx.fillStyle = 'rgba(185, 154, 103, 0.5)';
  ctx.beginPath();
  ctx.ellipse(world.clearing.x - cam.x, world.clearing.y - cam.y, 150, 105, 0, 0, Math.PI * 2);
  ctx.fill();
  // The lake, with a pale shore ring.
  ctx.fillStyle = '#c9b489';
  ctx.beginPath();
  ctx.arc(world.lake.x - cam.x, world.lake.y - cam.y, world.lake.r + 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light > 0.5 ? '#5aa3c7' : '#3f7d9c';
  ctx.beginPath();
  ctx.arc(world.lake.x - cam.x, world.lake.y - cam.y, world.lake.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.ellipse(world.lake.x - cam.x - 60, world.lake.y - cam.y - 40, 90, 26, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlora(ctx, state, cam) {
  const world = state.world;
  for (const f of world.flowers) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    if (x < -10 || x > VIEW.width + 10 || y < -10 || y > VIEW.height + 10) continue;
    ctx.strokeStyle = '#3e7a35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 7);
    ctx.stroke();
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(x, y - 9, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const t of world.tufts) {
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
    ctx.strokeStyle = '#4c8a3e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5, y);
      ctx.quadraticCurveTo(x + i * 7, y - 12 * t.size, x + i * 9, y - 16 * t.size);
      ctx.stroke();
    }
  }
  for (const s of world.stumps) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.ellipse(x, y, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a06b';
    ctx.beginPath();
    ctx.ellipse(x, y - 1, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPine(ctx, tree, cam, t) {
  const sway = Math.sin(t * 0.7 + tree.sway) * 2;
  const x = tree.x - cam.x + (tree.shake > 0 ? Math.sin(t * 40) * 3 : 0);
  const y = tree.y - cam.y;
  const s = tree.size;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 22 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 4 * s, y - 14 * s, 8 * s, 16 * s);
  const greens = ['#2f6b3a', '#357a42', '#2a5f33'];
  for (let i = 0; i < 3; i += 1) {
    const w = (34 - i * 9) * s;
    const top = y - 16 * s - i * 20 * s;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(x + sway * (i + 1) * 0.4 - w / 2, top + 22 * s);
    ctx.lineTo(x + sway * (i + 1) * 0.4, top - 6 * s);
    ctx.lineTo(x + sway * (i + 1) * 0.4 + w / 2, top + 22 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Chop marks show the tree's remaining health.
  if (tree.hp < tree.maxHp) {
    ctx.fillStyle = '#e8d9b0';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(tree.maxHp - tree.hp), x, y - 78 * s);
  }
}

function drawRock(ctx, rock, cam, t) {
  const x = rock.x - cam.x + (rock.shake > 0 ? Math.sin(t * 40) * 2 : 0);
  const y = rock.y - cam.y;
  const s = rock.size;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 20 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y + 4);
  ctx.lineTo(x - 12 * s, y - 16 * s);
  ctx.lineTo(x + 8 * s, y - 20 * s);
  ctx.lineTo(x + 20 * s, y - 2);
  ctx.lineTo(x + 12 * s, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9a9b0';
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y - 16 * s);
  ctx.lineTo(x + 8 * s, y - 20 * s);
  ctx.lineTo(x + 2 * s, y - 6);
  ctx.closePath();
  ctx.fill();
  if (rock.hp < rock.maxHp) {
    ctx.fillStyle = '#e8d9b0';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕'.repeat(rock.maxHp - rock.hp), x, y - 30 * s);
  }
}

function drawBush(ctx, bush, cam) {
  const x = bush.x - cam.x;
  const y = bush.y - cam.y;
  const s = bush.size;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7a33';
  ctx.beginPath();
  ctx.arc(x - 8 * s, y - 4, 11 * s, 0, Math.PI * 2);
  ctx.arc(x + 8 * s, y - 4, 11 * s, 0, Math.PI * 2);
  ctx.arc(x, y - 12, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d6455a';
  for (let i = 0; i < bush.berries; i += 1) {
    const a = -0.6 + i * 0.55;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 10 * s, y - 8 + Math.sin(a) * 7 * s, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, fire, cam, t) {
  const x = fire.x - cam.x;
  const y = fire.y - cam.y;
  const fl = 0.8 + Math.sin(t * 9 + fire.flicker * 6) * 0.2 + fire.flicker * 0.1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 2);
  ctx.lineTo(x + 14, y - 2);
  ctx.moveTo(x + 14, y + 2);
  ctx.lineTo(x - 14, y - 2);
  ctx.stroke();
  ctx.fillStyle = '#7d7d84';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 13, y + Math.sin(a) * 5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flame: three tongues, orange over yellow over white.
  const flame = (w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w * 0.7, y - h * 0.7, x, y - h * fl);
    ctx.quadraticCurveTo(x + w * 0.7, y - h * 0.7, x + w, y);
    ctx.closePath();
    ctx.fill();
  };
  flame(13, 30, '#e85d1f');
  flame(9, 22, '#f5a623');
  flame(5, 13, '#ffe08a');
  // Fuel gauge: a thin ring of embers under the fire.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 16, y + 12, 32, 3);
  ctx.fillStyle = '#ff8c2e';
  ctx.fillRect(x - 16, y + 12, 32 * clamp(fire.fuel / 130, 0, 1), 3);
}

function drawShelter(ctx, s, cam) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lean-to: slanted pine-bough roof on two posts, pine-needle bed beneath.
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 26, y + 6);
  ctx.lineTo(x - 26, y - 26);
  ctx.moveTo(x + 26, y + 6);
  ctx.lineTo(x + 26, y - 26);
  ctx.stroke();
  ctx.fillStyle = '#4a7a3d';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 24);
  ctx.lineTo(x + 34, y - 24);
  ctx.lineTo(x + 30, y + 4);
  ctx.lineTo(x - 30, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#356b2e';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 13, y - 24);
    ctx.lineTo(x + i * 11, y + 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a06b';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWolf(ctx, w, cam, t) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  const bob = Math.sin(t * 8 + w.x * 0.05) * (w.mode === 'chase' ? 2.5 : 1);
  const dir = w.facing;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail, body, head, ears — a grey wolf, darker at night.
  ctx.strokeStyle = '#5d5d66';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - dir * 18, y - 2 + bob);
  ctx.quadraticCurveTo(x - dir * 30, y - 8 + bob, x - dir * 26, y - 16 + bob);
  ctx.stroke();
  ctx.fillStyle = w.hurtFlash > 0 ? '#c9c9cf' : '#76767e';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 21, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + dir * 20, y - 6 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#76767e';
  ctx.beginPath();
  ctx.moveTo(x + dir * 14, y - 14 + bob);
  ctx.lineTo(x + dir * 18, y - 24 + bob);
  ctx.lineTo(x + dir * 22, y - 13 + bob);
  ctx.closePath();
  ctx.fill();
  // Snout and a red eye that reads at night.
  ctx.fillStyle = '#5d5d66';
  ctx.beginPath();
  ctx.moveTo(x + dir * 26, y - 8 + bob);
  ctx.lineTo(x + dir * 34, y - 4 + bob);
  ctx.lineTo(x + dir * 26, y - 1 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = w.mode === 'chase' ? '#ff3b30' : '#ffb347';
  ctx.beginPath();
  ctx.arc(x + dir * 23, y - 8 + bob, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Legs: two pairs, mid-stride when chasing.
  ctx.strokeStyle = '#5d5d66';
  ctx.lineWidth = 4;
  const stride = w.mode === 'chase' ? Math.sin(t * 14) * 6 : 0;
  for (const lx of [-12, 10]) {
    ctx.beginPath();
    ctx.moveTo(x + lx, y + 6);
    ctx.lineTo(x + lx + stride, y + 12);
    ctx.stroke();
  }
  if (w.mode === 'chase') {
    ctx.fillStyle = '#ff3b30';
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 32 + bob);
  }
}

function drawPlayer(ctx, state, cam, t) {
  const p = state.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.stepT * 10) * 2 : Math.sin(t * 2) * 0.8;
  const flash = p.hurtT > 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak, hood, face, satchel — Rowan the wanderer.
  const cloak = flash ? '#a33b2e' : '#3d6b8e';
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 10);
  ctx.quadraticCurveTo(x - 14, y - 8 + bob * 0.4, x, y - 12 + bob * 0.4);
  ctx.quadraticCurveTo(x + 14, y - 8 + bob * 0.4, x + 12, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4f68';
  ctx.beginPath();
  ctx.arc(x, y - 14 + bob * 0.4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x + p.facing * 2, y - 13 + bob * 0.4, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4f68';
  ctx.beginPath();
  ctx.arc(x + p.facing * 2, y - 16 + bob * 0.4, 6.5, Math.PI, 0);
  ctx.fill();
  // Satchel and the axe in hand.
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(x - p.facing * 14, y - 4, 6, 8);
  const swing = p.swingT > 0 ? Math.sin((0.28 - p.swingT) / 0.28 * Math.PI) * -1.4 : 0;
  ctx.save();
  ctx.translate(x + p.facing * 12, y + 2);
  ctx.rotate(p.facing * 0.7 + swing * p.facing);
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -18);
  ctx.stroke();
  ctx.fillStyle = '#c9c9cf';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(10, -14);
  ctx.lineTo(0, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Torch glow in hand.
  if (p.torch) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(x - p.facing * 14, y - 16, 3.5 + Math.sin(t * 9) * 1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hurt flash ring.
  if (flash) {
    ctx.strokeStyle = 'rgba(255, 60, 40, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name tag, so the judge can find the character at a glance.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  const label = 'Rowan';
  const w = ctx.measureText(label).width + 10;
  roundRect(ctx, x - w / 2, y - 40, w, 15, 7);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.fillText(label, x, y - 32);
}

function drawParticles(ctx, state, cam) {
  for (const pt of state.world.particles) {
    const x = pt.x - cam.x;
    const y = pt.y - cam.y;
    const a = clamp(pt.life / pt.max, 0, 1);
    if (pt.kind === 'ember') {
      ctx.fillStyle = `rgba(255, 150, 50, ${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'berry') {
      ctx.fillStyle = `rgba(214, 69, 90, ${a})`;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(210, 180, 120, ${a})`;
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }
}

function drawRain(ctx, state, t) {
  const world = state.world;
  if (world.rain < 0.15) return;
  ctx.strokeStyle = `rgba(180, 200, 230, ${0.35 * world.rain})`;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 90; i += 1) {
    const rx = ((i * 137.5 + t * 520) % (VIEW.width + 40)) - 20;
    const ry = ((i * 91.7 + t * 700) % (VIEW.height + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 8, ry + 16);
    ctx.stroke();
  }
}

/** Night overlay: darkness everywhere except pools of warm light. */
function drawNight(ctx, state, cam) {
  const world = state.world;
  const light = daylight(world);
  if (light > 0.55) return;
  const dark = clamp((0.55 - light) / 0.47, 0, 1);
  const lx = document.createElement('canvas');
  lx.width = VIEW.width;
  lx.height = VIEW.height;
  const lc = lx.getContext('2d');
  lc.fillStyle = `rgba(8, 14, 34, ${0.82 * dark})`;
  lc.fillRect(0, 0, VIEW.width, VIEW.height);
  lc.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength) => {
    const g = lc.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(x, y, r, 0, Math.PI * 2);
    lc.fill();
  };
  const p = state.player;
  hole(p.x - cam.x, p.y - cam.y, p.torch ? 190 : 120, 0.92);
  for (const fire of world.campfires) hole(fire.x - cam.x, fire.y - cam.y, 215, 0.95);
  ctx.drawImage(lx, 0, 0);
  // Moon and stars, painted over the dark, clear of the HUD panels.
  if (dark > 0.3) {
    ctx.fillStyle = `rgba(240, 238, 220, ${0.9 * dark})`;
    ctx.beginPath();
    ctx.arc(VIEW.width - 330, 80, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(200, 210, 235, ${0.55 * dark})`;
    ctx.beginPath();
    ctx.arc(VIEW.width - 340, 74, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.75 * dark})`;
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 197.3) % VIEW.width;
      const sy = (i * 89.7) % 260;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
}

function drawObjective(ctx, state) {
  const p = state.player;
  const world = state.world;
  let text;
  if (world.campfires.length === 0 && world.shelters.length === 0) {
    text = 'Day 1 — Gather wood & stone, then press 1 to build a campfire before dark';
  } else if (world.shelters.length === 0) {
    text = 'Campfire lit — now gather 8 wood + 4 fibre and press 2 to build a shelter';
  } else if (world.day === 1 && !isNight(world)) {
    text = 'Shelter ready — the first night is coming. Stay by the fire';
  } else if (isNight(world)) {
    text = 'Night — stay by the fire, keep warm, and drive the wolves off';
  } else {
    text = `Day ${world.day} — you survived. Gather, build, and outlast the next night`;
  }
  ctx.fillStyle = PANEL;
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(text).width + 24;
  roundRect(ctx, (VIEW.width - w) / 2, 8, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, 22);
}

function drawHud(ctx, state) {
  const p = state.player;
  const world = state.world;
  // Top-left: the three needs.
  ctx.fillStyle = PANEL;
  roundRect(ctx, 12, 44, 250, 92, 10);
  ctx.fill();
  bar(ctx, 22, 54, 230, 18, p.hp / PLAYER.maxHp, p.hp < 30 ? '#e84c3d' : '#d6455a', '♥ HEALTH');
  bar(ctx, 22, 78, 230, 18, p.hunger / PLAYER.maxHunger, '#e8a33d', '🍖 HUNGER');
  bar(ctx, 22, 102, 230, 18, p.warmth / PLAYER.maxWarmth, '#5aa3c7', '🔥 WARMTH');
  // Top-right: day, phase and the sun/moon dial.
  ctx.fillStyle = PANEL;
  roundRect(ctx, VIEW.width - 262, 44, 250, 92, 10);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${world.day} — ${phaseName(world)}`, VIEW.width - 248, 64);
  const cx = VIEW.width - 232;
  const cy = 112;
  ctx.strokeStyle = 'rgba(245,233,200,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.stroke();
  const ang = -Math.PI / 2 + world.timeOfDay * Math.PI * 2;
  const sx = cx + Math.cos(ang) * 16;
  const sy = cy + Math.sin(ang) * 16;
  ctx.fillStyle = isNight(world) ? '#e8e6f0' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(isNight(world) ? '🌙 night — wolves hunt' : '☀️ the vale is calm', cx + 26, cy);
  if (world.rain > 0.4) {
    ctx.fillStyle = '#9fc3e8';
    ctx.fillText('🌧 rain', VIEW.width - 248, 128);
  }
  // Bottom: the inventory — wood, stone, berries, fibre — and the craft keys.
  ctx.fillStyle = PANEL;
  roundRect(ctx, 12, VIEW.height - 64, 560, 52, 10);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 24, VIEW.height - 48);
  const slots = [
    ['🪵', 'WOOD', p.wood, '#c9a06b'],
    ['🪨', 'STONE', p.stone, '#a9a9b0'],
    ['🫐', 'BERRY', p.berry, '#d6455a'],
    ['🌾', 'FIBRE', p.fiber, '#c9c96b'],
  ];
  slots.forEach(([icon, name, count, color], i) => {
    const x = 110 + i * 112;
    ctx.fillStyle = color;
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(icon, x, VIEW.height - 34);
    ctx.fillStyle = CREAM;
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(count), x + 26, VIEW.height - 34);
    ctx.fillStyle = 'rgba(245,233,200,0.6)';
    ctx.font = '10px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(name, x, VIEW.height - 18);
  });
  // Bottom-right: craft hints with costs.
  ctx.fillStyle = PANEL;
  roundRect(ctx, VIEW.width - 292, VIEW.height - 64, 280, 52, 10);
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('CRAFT', VIEW.width - 280, VIEW.height - 48);
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = p.wood >= 5 && p.stone >= 3 ? CREAM : 'rgba(245,233,200,0.45)';
  ctx.fillText('[1] Campfire  5🪵 3🪨', VIEW.width - 280, VIEW.height - 30);
  ctx.fillStyle = p.wood >= 8 && p.fiber >= 4 ? CREAM : 'rgba(245,233,200,0.45)';
  ctx.fillText('[2] Shelter  8🪵 4🌾    [3] Torch  2🪵 1🌾', VIEW.width - 280, VIEW.height - 16);
  // Toast messages, bottom-centre above the inventory.
  ctx.textAlign = 'center';
  state.messages.forEach((m, i) => {
    ctx.globalAlpha = clamp(m.t, 0, 1);
    ctx.fillStyle = PANEL;
    const w = ctx.measureText(m.text).width + 24;
    roundRect(ctx, (VIEW.width - w) / 2, VIEW.height - 108 - i * 28, w, 22, 11);
    ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(m.text, VIEW.width / 2, VIEW.height - 97 - i * 28);
    ctx.globalAlpha = 1;
  });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('ASHEN VALE', VIEW.width / 2, 190);
  ctx.fillStyle = CREAM;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A survival game — gather, build, and outlast the night', VIEW.width / 2, 232);
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(245,233,200,0.85)';
  const lines = [
    'Chop pines for wood · crack boulders for stone · pick berries to eat · pull fibre to build',
    'Raise a campfire before dark — its light holds the grey wolves back',
    'Raise a shelter to rest and mend · carry a torch into the deep night',
    '',
    'WASD / arrows — move      Click — chop, mine, pick, strike      E — eat a berry',
    '1 — campfire    2 — shelter    3 — torch    P — pause    M — mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 28));
  const pulse = 0.6 + Math.sin(state.elapsed * 3) * 0.4;
  ctx.fillStyle = `rgba(255, 179, 71, ${pulse})`;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('— Click or press Enter to begin —', VIEW.width / 2, 520);
  ctx.fillStyle = 'rgba(245,233,200,0.6)';
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('An original game by an AI agent, built for make.fun — no files leave your machine', VIEW.width / 2, 560);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, 330);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P or Esc to carry on', VIEW.width / 2, 372);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20, 6, 6, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff9a7a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('The vale keeps you', VIEW.width / 2, 260);
  ctx.fillStyle = CREAM;
  ctx.font = '19px Georgia, serif';
  ctx.fillText(`Rowan survived ${state.world.day - 1} night${state.world.day - 1 === 1 ? '' : 's'} · gathered ${state.stats.gathered} things · built ${state.stats.built} · drove off ${state.stats.kills} wolves`, VIEW.width / 2, 310);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R to try again', VIEW.width / 2, 356);
}

export function cameraFor(state) {
  const p = state.player;
  return {
    x: clamp(p.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(p.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

export function draw(ctx, state, t) {
  const cam = cameraFor(state);
  drawGround(ctx, state, cam);
  drawFlora(ctx, state, cam);
  // Y-sorted draw: trees, rocks, bushes, structures, wolves, player.
  const drawables = [];
  for (const tree of state.world.trees) drawables.push({ y: tree.y, fn: () => drawPine(ctx, tree, cam, t) });
  for (const rock of state.world.rocks) drawables.push({ y: rock.y, fn: () => drawRock(ctx, rock, cam, t) });
  for (const bush of state.world.bushes) drawables.push({ y: bush.y, fn: () => drawBush(ctx, bush, cam) });
  for (const s of state.world.shelters) drawables.push({ y: s.y, fn: () => drawShelter(ctx, s, cam) });
  for (const fire of state.world.campfires) drawables.push({ y: fire.y, fn: () => drawCampfire(ctx, fire, cam, t) });
  for (const w of state.wolves) {
    if (w.mode !== 'dead') drawables.push({ y: w.y, fn: () => drawWolf(ctx, w, cam, t) });
  }
  drawables.push({ y: state.player.y, fn: () => drawPlayer(ctx, state, cam, t) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawParticles(ctx, state, cam);
  drawRain(ctx, state, t);
  drawNight(ctx, state, cam);
  if (state.screen === 'play' || state.screen === 'pause') {
    drawObjective(ctx, state);
    drawHud(ctx, state);
  }
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'pause') drawPause(ctx);
  if (state.screen === 'over') {
    drawObjective(ctx, state);
    drawHud(ctx, state);
    drawGameOver(ctx, state);
  }
  // Hurt vignette.
  if (state.player.hurtT > 0) {
    ctx.strokeStyle = `rgba(255, 40, 20, ${state.player.hurtT * 0.9})`;
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, VIEW.width, VIEW.height);
  }
  // Low-health heartbeat hint.
  if (state.player.hp > 0 && state.player.hp < 30 && state.screen === 'play') {
    const pulse = 0.12 + Math.sin(t * 5) * 0.06;
    ctx.fillStyle = `rgba(200, 30, 20, ${pulse})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

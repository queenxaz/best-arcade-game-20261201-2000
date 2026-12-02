// Main: boots NOVA SALVAGE, runs the frame loop, and owns the state machine:
// title -> playing -> paused -> gameover -> playing. ?scene=title|action|
// frenzy|gameover pre-seeds a photogenic state for the entry's screenshots.

import { Input } from './input.js';
import { Renderer } from './render.js';
import { SoundEngine } from './audio.js';
import { World } from './world.js';
import { seedScene } from './scenes.js';

const BEST_KEY = 'nova-salvage-best';

const canvas = document.getElementById('game');
const input = new Input(canvas);
const sound = new SoundEngine();
const world = new World(sound);
const renderer = new Renderer(canvas);

let state = 'title';
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage may be unavailable on a hosted page; the score still shows.
  }
}

function startGame() {
  sound.ensure();
  world.reset();
  world.queueWave(1);
  state = 'playing';
}

function endGame() {
  state = 'gameover';
  if (world.score > best) {
    best = world.score;
    saveBest();
  }
}

/** Drain the world's event queue after each update. */
function drainEvents() {
  for (const e of world.events) {
    if (e.type === 'gameover') endGame();
  }
  world.events.length = 0;
}

// Screenshot scenes: ?scene=action|frenzy|gameover|title seeds the world.
const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) {
  state = seedScene(world, scene);
  if (state === 'gameover') {
    best = 64200;
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;

  if (state === 'title') {
    world.updateAmbient(dt);
    if (input.wasPressed('Enter') || input.mousePressed) startGame();
  } else if (state === 'playing') {
    world.update(dt, input);
    drainEvents();
    if (state === 'playing' && (input.wasPressed('KeyP') || input.wasPressed('Escape'))) {
      state = 'paused';
    }
  } else if (state === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
      state = 'playing';
    }
  } else if (state === 'gameover') {
    world.updateAmbient(dt);
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.mousePressed) startGame();
  }

  if (input.wasPressed('KeyM')) sound.toggleMute();

  renderer.draw(world, state, best, sound.muted);
  input.endFrame();
  requestAnimationFrame(frame);
}

// First gesture unlocks audio; the title screen waits for Enter or a click.
window.addEventListener('pointerdown', () => sound.ensure(), { once: true });
window.addEventListener('keydown', () => sound.ensure(), { once: true });

requestAnimationFrame(frame);

// A handle for play-testing and screenshots: window.__nova.
window.__nova = {
  world,
  sound,
  get state() {
    return state;
  },
  startGame,
};

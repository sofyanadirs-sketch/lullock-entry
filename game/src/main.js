// Boot and the one loop: input is read once per frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The session moves between four screens: title, play, breathing and goodnight.
//
// ?seed=N fixes the night's layout. ?shot=start|play|play2|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { FIELD, STEP } from './config.js';
import { createLullaby } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { ACTION_MUTE, createWorld } from './world.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const audio = createLullaby();
const world = createWorld(audio);
const input = createInput(canvas);
const renderer = createRenderer(canvas);

let playedBefore = false;
try {
  playedBefore = window.localStorage && window.localStorage.getItem('lullock.played') === '1';
} catch { /* a private window forgets; the game does not mind */ }

const sound = {
  get isMuted() {
    return audio.isMuted;
  },
  playedBefore,
};

function announce() {
  if (!statusEl) return;
  const state = world.state;
  statusEl.textContent = state.screen === 'title'
    ? 'Lullock, the Lantern Wheel. A slow puzzle for quiet nights. Press Enter to begin, slowly.'
    : state.screen === 'breathing'
      ? `Breathing cue: ${state.breathPhase}, breath ${state.breathCycle + 1} of 3.`
      : state.screen === 'goodnight'
        ? 'Goodnight. Lullock is tucked in.'
        : state.line || 'Turn the moon, slowly, and settle its eight stars.';
}

if (shot) {
  stageShot(shot, world);
  // Paint twice so every gradient and glow is settled, then say the shot is ready.
  renderer.render(world.state, 12, sound);
  renderer.render(world.state, 12, sound);
  announce();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let time = 0;
  let lastScreen = world.state.screen;
  let lastLine = '';

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    time += dt;
    acc += dt;
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMuted();
    while (acc >= STEP) {
      world.step(STEP, input, actions);
      acc -= STEP;
    }
    renderer.render(world.state, time, sound);
    if (world.state.screen !== lastScreen || world.state.line !== lastLine) {
      lastScreen = world.state.screen;
      lastLine = world.state.line;
      announce();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

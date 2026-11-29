// The screenshot scenes behind ?shot=start|play|play2|end. Each one sets the real world to
// a moment of a real session — the title, three stars home, seven stars home, and the closing
// breathing cue — then paints it twice, so the frame is what the game really looks like at
// that moment and the same seed always gives the same frame.
import { DIM, SEAT_START, SEAT_STEP } from './config.js';
import {
  SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE,
} from './world.js';

function seatStaged(world, count, angle) {
  const state = world.state;
  state.angle = angle;
  for (let i = 0; i < count; i += 1) {
    state.stars[i].seated = true;
    state.stars[i].seatAngle = SEAT_START + i * SEAT_STEP;
  }
  state.elapsed = count * 47;
  state.sinceLock = 1.2;
  state.line = count === 0
    ? ''
    : `${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][count]} star${count === 1 ? '' : 's'} home — the night grows quieter`;
}

/**
 * Set `world` to the named scene (start, play, play2 or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    state.screen = SCREEN_PLAY;
    seatStaged(world, 3, 0.55);
    state.dim = 0.42;
    state.dimTarget = 0.42;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'play2') {
    state.screen = SCREEN_PLAY;
    seatStaged(world, 7, 1.9);
    state.dim = 0.78;
    state.dimTarget = 0.78;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    state.screen = SCREEN_BREATHING;
    seatStaged(world, 8, 2.6);
    state.line = '';
    state.dim = DIM.max;
    state.dimTarget = DIM.max;
    state.breathCycle = 1;
    state.breathPhase = 'in';
    state.breathT = 2;
    state.breathOpen = 0.5;
    return { screen: SCREEN_BREATHING };
  }
  state.dim = DIM.start;
  state.dimTarget = DIM.start;
  return { screen: SCREEN_TITLE };
}

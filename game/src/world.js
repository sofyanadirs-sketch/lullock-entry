// The session: one slow rotating puzzle. A moon dial turns gently on its own; eight stars
// wait in the sky, and one cradle — a single scoop on the dial's rim — gathers them, one
// per slow pass. Drag the dial (or nudge it with the arrow keys) and bring the cradle to a
// waiting star: the star is drawn in with a soft bell and takes its seat in a ring on the
// moon's face. Each star that comes home dims the scene a little and quiets the lullaby a
// little. When all eight are home the dial rests, and a short breathing cue closes the
// session. There is no score, no timer, no fail state and no fast action.
import {
  BREATH, CRADLE_OFFSET, DIAL, DIM, QUIET, SEAT_START, SEAT_STEP, STAR_ANGLES,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_GOODNIGHT = 'goodnight';

/** One-shot action flags, taken once per frame by the loop. */
export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a) {
  let v = a % (Math.PI * 2);
  if (v > Math.PI) v -= Math.PI * 2;
  if (v <= -Math.PI) v += Math.PI * 2;
  return v;
}

export function createWorld(audio) {
  /** The pointer's grab offset while dragging, null when the dial is free. */
  let dragOffset = null;
  const state = {
    screen: SCREEN_TITLE,
    /** The dial's rotation, radians. */
    angle: 0,
    /** The stars: each waits at a fixed sky angle until its notch finds it. */
    stars: STAR_ANGLES.map((home) => ({ home, seated: false, seatAngle: 0 })),
    /** 0 is dusk, 1 is deep night; eases toward `dimTarget`, never jumps. */
    dim: DIM.start,
    dimTarget: DIM.start,
    /** Seconds since the session began (the player never sees this number). */
    elapsed: 0,
    /** Seconds of stillness after the last star seats, before the first breath. */
    settle: 0,
    /** The breathing cue: which breath (0-based) and where inside it. */
    breathCycle: 0,
    breathPhase: 'in',
    breathT: 0,
    /** How open the breath is right now, 0 to 1, for the breathing circle. */
    breathOpen: 0,
    /** The last star to come home, for a soft pulse in the renderer. */
    lastSeatedAt: -1,
    /** A gentle line for the player; words, never a number. */
    line: '',
    /** Seconds since the last lock, for the lock glow. */
    sinceLock: 99,
  };

  function seatedCount() {
    let n = 0;
    for (const s of state.stars) if (s.seated) n += 1;
    return n;
  }

  function retargetDim() {
    const seated = seatedCount();
    state.dimTarget = Math.min(
      DIM.max,
      DIM.start + DIM.perStar * seated + DIM.timePerMinute * (state.elapsed / 60),
    );
  }

  function lockStar(star) {
    const seat = seatedCount();
    star.seated = true;
    star.seatAngle = SEAT_START + seat * SEAT_STEP;
    state.sinceLock = 0;
    state.lastSeatedAt = state.elapsed;
    const seated = seatedCount();
    state.line = seated === STAR_ANGLES.length
      ? 'the last star is home — the night is ready to rest'
      : `${WORDS[seated]} star${seated === 1 ? '' : 's'} home — the night grows quieter`;
    audio.chime(seated - 1);
    audio.setQuiet(seated);
    retargetDim();
    if (seated === STAR_ANGLES.length) state.settle = BREATH.settleSeconds;
  }

  /** Find the unseated star nearest to the cradle, if inside the snap window. */
  function nearestStar() {
    let best = null;
    for (const star of state.stars) {
      if (star.seated) continue;
      const diff = wrapAngle(star.home - (state.angle + CRADLE_OFFSET));
      if (Math.abs(diff) < DIAL.snapWindow && (best === null || Math.abs(diff) < Math.abs(best.diff))) {
        best = { star, diff };
      }
    }
    return best;
  }

  function reset() {
    state.screen = SCREEN_TITLE;
    state.angle = 0;
    dragOffset = null;
    state.stars = STAR_ANGLES.map((home) => ({ home, seated: false, seatAngle: 0 }));
    state.dim = DIM.start;
    state.dimTarget = DIM.start;
    state.elapsed = 0;
    state.settle = 0;
    state.breathCycle = 0;
    state.breathPhase = 'in';
    state.breathT = 0;
    state.breathOpen = 0;
    state.lastSeatedAt = -1;
    state.line = '';
    state.sinceLock = 99;
  }

  function begin() {
    state.screen = SCREEN_PLAY;
    state.line = 'drag the moon, slowly — or turn it with the arrow keys';
    audio.start();
    audio.setQuiet(0);
  }

  function step(dt, input, actions) {
    state.sinceLock += dt;
    if (state.screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) begin();
      return;
    }
    if (state.screen === SCREEN_GOODNIGHT) {
      if (actions & ACTION_CONFIRM) reset();
      return;
    }
    if (state.screen === SCREEN_BREATHING) {
      state.breathT += dt;
      const phaseLength = state.breathPhase === 'in'
        ? BREATH.inSeconds
        : state.breathPhase === 'hold' ? BREATH.holdSeconds : BREATH.outSeconds;
      const open = state.breathPhase === 'in'
        ? state.breathT / BREATH.inSeconds
        : state.breathPhase === 'hold' ? 1 : 1 - state.breathT / BREATH.outSeconds;
      state.breathOpen = Math.max(0, Math.min(1, open));
      audio.setBreath(state.breathOpen);
      if (state.breathT >= phaseLength) {
        state.breathT = 0;
        if (state.breathPhase === 'in') state.breathPhase = 'hold';
        else if (state.breathPhase === 'hold') state.breathPhase = 'out';
        else {
          state.breathPhase = 'in';
          state.breathCycle += 1;
          if (state.breathCycle >= BREATH.breaths) {
            state.screen = SCREEN_GOODNIGHT;
            audio.setBreath(0);
            try {
              if (window.localStorage) window.localStorage.setItem('lullock.played', '1');
            } catch { /* a private window forgets; the game does not mind */ }
          }
        }
      }
      return;
    }

    // SCREEN_PLAY
    state.elapsed += dt;
    const pointer = input.pointerAngle();
    if (pointer !== null) {
      if (dragOffset === null) dragOffset = wrapAngle(pointer - state.angle);
      state.angle = wrapAngle(pointer - dragOffset);
    } else {
      dragOffset = null;
      state.angle += DIAL.drift * dt;
      state.angle += input.direction() * DIAL.keySpeed * dt;
    }
    state.angle = wrapAngle(state.angle);

    const near = nearestStar();
    if (near) {
      // The cradle is drawn gently toward its star; close enough and the star comes home.
      state.angle = wrapAngle(state.angle + near.diff * Math.min(1, DIAL.magnet * dt));
      const remaining = wrapAngle(near.star.home - (state.angle + CRADLE_OFFSET));
      if (Math.abs(remaining) < DIAL.lockWindow) {
        state.angle = wrapAngle(state.angle + remaining);
        lockStar(near.star);
      }
    }

    // The dimming follows its target slowly, and the last star settles the dial to rest.
    retargetDim();
    state.dim += (state.dimTarget - state.dim) * (1 - Math.exp(-DIM.ease * dt));
    if (seatedCount() === STAR_ANGLES.length) {
      state.settle -= dt;
      if (state.settle <= 0) {
        state.screen = SCREEN_BREATHING;
        state.breathCycle = 0;
        state.breathPhase = 'in';
        state.breathT = 0;
        state.line = '';
      }
    }
  }

  return {
    state,
    reset,
    begin,
    step,
    seatedCount,
  };
}

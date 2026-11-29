// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Lullock is a wind-down, so every number here is slow: the dial drifts at about one
// revolution in five minutes, the scene dims over minutes, and a breath lasts fourteen seconds.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon dial: one slow rotating piece the player turns and settles. */
export const DIAL = {
  x: 640,
  y: 372,
  radius: 196,
  /** Gentle self-turn, radians per second: about one revolution in five minutes. */
  drift: 0.021,
  /** Arrow-key nudge, radians per second: slow on purpose. */
  keySpeed: 0.28,
  /** Within this angle (radians) of home a star is magnetised toward the cradle. */
  snapWindow: 0.09,
  /** Inside this angle the notch locks and its star is home. */
  lockWindow: 0.016,
  /** How fast the magnet eases the dial toward a lock, per second. */
  magnet: 2.2,
};

/** Eight stars wait in the sky at spread-out angles, so the cradle meets them one at a
 *  time over a slow turn — never two at once. Angles in radians, measured from the dial's
 *  centre, 0 pointing right, growing clockwise (canvas y grows down). */
export const STAR_ANGLES = [
  0.30, 1.05, 1.95, 2.75, 3.60, 4.45, 5.30, 6.05,
];
/** The dial's single cradle — one scoop on its rim that gathers the stars, one per pass.
 *  Its dial-relative angle (0 points right when the dial is at rest). */
export const CRADLE_OFFSET = 0.0;
/** How far from the dial's centre the waiting stars sit. */
export const STAR_RADIUS = 332;
/** How far from the dial's centre a gathered star rides, on the moon's face. Gathered stars
 *  fill a ring clockwise from the top, one seat each, in the order they come home. */
export const SEATED_RADIUS = 118;
export const SEAT_START = -Math.PI / 2;
export const SEAT_STEP = (Math.PI * 2) / 8;

/** The dimming: 0 is dusk, 1 is deep night. It starts here and eases toward a target that
 *  grows one eighth per star that comes home, plus a slow drift with time. */
export const DIM = {
  start: 0.08,
  perStar: 0.085,
  timePerMinute: 0.05,
  max: 0.92,
  /** How fast the dimming follows its target, per second: never a jump. */
  ease: 0.02,
};

/** The quieting: the lullaby's gain multiplies by this much per star that comes home. */
export const QUIET = { perStar: 0.9, floor: 0.22 };

/** The closing breathing cue: three slow breaths, in 4 s, hold 4 s, out 6 s. */
export const BREATH = {
  inSeconds: 4,
  holdSeconds: 4,
  outSeconds: 6,
  breaths: 3,
  /** Seconds of stillness after the last star seats before the first breath. */
  settleSeconds: 2.5,
};

/** The pentatonic notes each homecoming chimes, one higher than the last, in Hz. */
export const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/** The palette stays low-contrast and readable as it darkens. */
export const PALETTE = {
  skyTop: [38, 48, 96],
  skyMid: [58, 66, 122],
  skyBottom: [96, 96, 138],
  hillFar: [52, 58, 102],
  hillNear: [34, 38, 74],
  pine: [26, 34, 62],
  moon: [246, 230, 188],
  moonShade: [214, 190, 140],
  notch: [120, 104, 74],
  star: [255, 226, 150],
  starGlow: [255, 214, 120],
  firefly: [190, 230, 150],
  text: [232, 228, 216],
  muted: [176, 172, 196],
  button: [64, 70, 116],
  buttonText: [240, 236, 222],
  breathRing: [190, 200, 240],
  veil: [8, 10, 28],
};

/** The sound toggle in the top-right corner, in logical pixels (shared with the renderer). */
export const SOUND_BUTTON = { x: 1180, y: 14, w: 86, h: 34 };

export const FONT = '"Georgia", "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the session's place is kept between visits (this browser only). Nothing is scored,
 *  so this only remembers whether the player has played before, to soften the title. */
export const PLAYED_KEY = 'lullock.played';

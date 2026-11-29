// The painting: one quiet night valley, a moon dial and eight stars. Everything is drawn
// on a canvas in soft, low-contrast colours that stay readable as the scene dims: the dim
// is a dark veil laid over the world, never a sudden jump, and the words are always drawn
// after the veil so they stay legible to the last breath.
import {
  BREATH, CRADLE_OFFSET, DIAL, FIELD, FONT, FONT_UI, PALETTE, SEATED_RADIUS,
  SOUND_BUTTON, STAR_RADIUS,
} from './config.js';
import { createRandom } from './random.js';
import {
  SCREEN_BREATHING, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE, wrapAngle,
} from './world.js';

function rgb(c, a = 1) {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}

/** Mix a colour toward black by `t` (0 keeps it, 1 is black). */
function darken(c, t) {
  return [c[0] * (1 - t), c[1] * (1 - t), c[2] * (1 - t)];
}

function drawFourStar(ctx, x, y, r, glow) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.28;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.shadowColor = rgb(PALETTE.starGlow, 0.9);
  ctx.shadowBlur = glow;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const BREATH_WORDS = ['first breath', 'second breath', 'last breath'];
  const rng = createRandom(20261129);
  // The night's fixed furniture, seeded once so every run paints the same sky.
  const skyStars = [];
  for (let i = 0; i < 90; i += 1) {
    skyStars.push({
      x: rng() * FIELD.width,
      y: rng() * 420,
      r: 0.6 + rng() * 1.6,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 0.9,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 7; i += 1) {
    fireflies.push({
      x: 120 + rng() * 1040,
      y: 520 + rng() * 140,
      phase: rng() * Math.PI * 2,
      speed: 0.12 + rng() * 0.2,
      r: 1.6 + rng() * 1.4,
    });
  }
  const craters = [];
  for (let i = 0; i < 7; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = rng() * DIAL.radius * 0.55;
    craters.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      r: 8 + rng() * 16,
    });
  }

  function drawSky(state, time) {
    const dim = state.dim;
    const top = darken(PALETTE.skyTop, dim * 0.55);
    const mid = darken(PALETTE.skyMid, dim * 0.55);
    const bottom = darken(PALETTE.skyBottom, dim * 0.55);
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, rgb(top));
    g.addColorStop(0.55, rgb(mid));
    g.addColorStop(1, rgb(bottom));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // The small stars come out as the night deepens.
    for (const s of skyStars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
      ctx.fillStyle = rgb([235, 236, 248], (0.12 + dim * 0.75) * twinkle);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    const dim = state.dim;
    ctx.fillStyle = rgb(darken(PALETTE.hillFar, dim * 0.5));
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.bezierCurveTo(220, 470, 420, 540, 640, 505);
    ctx.bezierCurveTo(860, 470, 1060, 545, 1280, 500);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgb(darken(PALETTE.hillNear, dim * 0.5));
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.bezierCurveTo(260, 560, 480, 625, 720, 590);
    ctx.bezierCurveTo(940, 560, 1120, 630, 1280, 600);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // One pine, standing watch on the left hill.
    ctx.fillStyle = rgb(darken(PALETTE.pine, dim * 0.5));
    const px = 150;
    const py = 600;
    ctx.beginPath();
    ctx.moveTo(px, py - 118);
    ctx.lineTo(px - 34, py - 40);
    ctx.lineTo(px - 16, py - 40);
    ctx.lineTo(px - 44, py + 10);
    ctx.lineTo(px - 20, py + 10);
    ctx.lineTo(px - 52, py + 52);
    ctx.lineTo(px + 52, py + 52);
    ctx.lineTo(px + 20, py + 10);
    ctx.lineTo(px + 44, py + 10);
    ctx.lineTo(px + 16, py - 40);
    ctx.lineTo(px + 34, py - 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(px - 5, py + 52, 10, 22);

    // A small cottage on the right hill; its window light goes out as the night settles.
    const cx = 1120;
    const cy = 598;
    ctx.fillStyle = rgb(darken([46, 42, 66], dim * 0.5));
    ctx.fillRect(cx - 42, cy - 34, 84, 52);
    ctx.beginPath();
    ctx.moveTo(cx - 50, cy - 34);
    ctx.lineTo(cx, cy - 62);
    ctx.lineTo(cx + 50, cy - 34);
    ctx.closePath();
    ctx.fill();
    const windowGlow = Math.max(0, 0.95 - state.dim * 1.15);
    ctx.fillStyle = rgb([255, 206, 120], windowGlow);
    ctx.fillRect(cx - 26, cy - 20, 18, 20);
    ctx.fillRect(cx + 8, cy - 20, 18, 20);
  }

  function drawFireflies(state, time) {
    const alpha = Math.max(0, state.dim - 0.25) * 0.9;
    if (alpha <= 0.01) return;
    for (const f of fireflies) {
      const x = f.x + Math.sin(time * f.speed + f.phase) * 26;
      const y = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 12;
      const glow = 0.5 + 0.5 * Math.sin(time * 1.3 + f.phase * 3);
      ctx.fillStyle = rgb(PALETTE.firefly, alpha * glow);
      ctx.beginPath();
      ctx.arc(x, y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDial(state, time) {
    const { angle, dim } = state;
    const cx = DIAL.x;
    const cy = DIAL.y;
    const R = DIAL.radius;

    // A faint dotted guide ring where the waiting stars sit.
    ctx.save();
    ctx.setLineDash([2, 14]);
    ctx.strokeStyle = rgb([200, 200, 220], 0.28);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, STAR_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // The waiting stars, each pulsing almost imperceptibly, never flashing.
    for (const star of state.stars) {
      if (star.seated) continue;
      const x = cx + Math.cos(star.home) * STAR_RADIUS;
      const y = cy + Math.sin(star.home) * STAR_RADIUS;
      const pulse = 1 + 0.08 * Math.sin(time * 0.7 + star.home * 5);
      ctx.fillStyle = rgb(PALETTE.star, 0.85);
      drawFourStar(ctx, x, y, 13 * pulse, 14);
    }

    // The moon itself: warm, with a soft halo that thins as the night deepens.
    const halo = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.7);
    halo.addColorStop(0, rgb([250, 236, 190], 0.20 * (1 - dim * 0.45)));
    halo.addColorStop(1, rgb([250, 236, 190], 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = rgb(PALETTE.moon);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Craters turn with the dial, so the player can see it move.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = rgb(PALETTE.moonShade, 0.55);
    for (const c of craters) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // The one cradle: a single scoop on the rim that gathers the stars. It glows warmly
    // while a waiting star is near, so the player can feel it coming.
    let nearest = Infinity;
    for (const star of state.stars) {
      if (star.seated) continue;
      nearest = Math.min(nearest, Math.abs(wrapAngle(star.home - (angle + CRADLE_OFFSET))));
    }
    const cradleGlow = nearest < 0.3 ? 1 - nearest / 0.3 : 0;
    const ca = CRADLE_OFFSET;
    const nx = Math.cos(ca) * (R - 4);
    const ny = Math.sin(ca) * (R - 4);
    ctx.fillStyle = rgb(PALETTE.notch);
    ctx.beginPath();
    ctx.arc(nx, ny, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgb([90, 76, 52], 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(nx, ny, 15, 0, Math.PI * 2);
    ctx.stroke();
    if (cradleGlow > 0) {
      ctx.fillStyle = rgb(PALETTE.starGlow, 0.55 * cradleGlow);
      ctx.beginPath();
      ctx.arc(nx, ny, 21, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // The rim, and the stars that have come home, seated in a ring on the moon's face.
    ctx.strokeStyle = rgb([168, 142, 96], 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    for (const star of state.stars) {
      if (!star.seated) continue;
      const a = angle + star.seatAngle;
      const x = cx + Math.cos(a) * SEATED_RADIUS;
      const y = cy + Math.sin(a) * SEATED_RADIUS;
      const fresh = Math.max(0, 1 - state.sinceLock / 2);
      // A soft dark seat behind each star, so it reads on the pale moon face.
      ctx.fillStyle = rgb([74, 56, 24], 0.5);
      ctx.beginPath();
      ctx.arc(x, y, 21 + fresh * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgb([245, 185, 66], 0.98);
      drawFourStar(ctx, x, y, 14 + fresh * 4, 22 + fresh * 16);
    }
  }

  function drawButton(x, y, w, h, label) {
    ctx.fillStyle = rgb(PALETTE.button, 0.92);
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = rgb([140, 148, 196], 0.9);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = rgb(PALETTE.buttonText);
    ctx.font = `20px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }

  function drawSoundButton(muted) {
    ctx.fillStyle = rgb([30, 34, 64], 0.75);
    roundRect(ctx, SOUND_BUTTON.x, SOUND_BUTTON.y, SOUND_BUTTON.w, SOUND_BUTTON.h, 10);
    ctx.fill();
    ctx.strokeStyle = rgb([120, 126, 170], 0.7);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = rgb(PALETTE.text, 0.9);
    ctx.font = `15px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(muted ? '♪ muted' : '♪ sound', SOUND_BUTTON.x + SOUND_BUTTON.w / 2, SOUND_BUTTON.y + SOUND_BUTTON.h / 2 + 1);
  }

  function drawVeil(state) {
    ctx.fillStyle = rgb(PALETTE.veil, state.dim * 0.5);
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawLine(state) {
    if (!state.line) return;
    ctx.fillStyle = rgb(PALETTE.text, 0.92);
    ctx.font = `italic 21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(state.line, FIELD.width / 2, 692);
  }

  function drawTitle(state, playedBefore) {
    ctx.fillStyle = rgb([10, 12, 30], 0.34);
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb(PALETTE.text);
    ctx.font = `92px ${FONT}`;
    ctx.fillText('Lullock', FIELD.width / 2, 218);
    ctx.font = `italic 30px ${FONT}`;
    ctx.fillStyle = rgb(PALETTE.muted);
    ctx.fillText('The Lantern Wheel', FIELD.width / 2, 266);
    ctx.font = `21px ${FONT}`;
    ctx.fillStyle = rgb(PALETTE.text, 0.95);
    ctx.fillText('One slow puzzle for quiet nights. Turn the moon, settle its eight stars,', FIELD.width / 2, 330);
    ctx.fillText('and let the night grow dim and still around you.', FIELD.width / 2, 360);
    ctx.font = `17px ${FONT_UI}`;
    ctx.fillStyle = rgb(PALETTE.muted);
    ctx.fillText('Drag the moon, slowly · or turn it with ← → · M for sound · no score, no timer, nothing to lose', FIELD.width / 2, 402);
    drawButton(FIELD.width / 2 - 110, 448, 220, 52, playedBefore ? 'Begin, again softly' : 'Begin, slowly');
  }

  function drawBreathing(state) {
    const open = state.breathOpen;
    const eased = open * open * (3 - 2 * open);
    const radius = 84 + eased * 74;
    const cx = FIELD.width / 2;
    const cy = 330;
    const ring = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius);
    ring.addColorStop(0, rgb([200, 210, 245], 0.16));
    ring.addColorStop(1, rgb([200, 210, 245], 0.02));
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgb(PALETTE.breathRing, 0.9);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = rgb(PALETTE.text);
    ctx.font = `italic 44px ${FONT}`;
    const word = state.breathPhase === 'in' ? 'breathe in…' : state.breathPhase === 'hold' ? 'hold…' : 'breathe out…';
    ctx.fillText(word, cx, cy + 16);
    ctx.font = `19px ${FONT_UI}`;
    ctx.fillStyle = rgb(PALETTE.muted);
    ctx.fillText(BREATH_WORDS[Math.min(state.breathCycle, BREATH.breaths - 1)], cx, 540);
    ctx.font = `italic 21px ${FONT}`;
    ctx.fillStyle = rgb(PALETTE.text, 0.85);
    ctx.fillText('all eight stars are home — now, just breathe', cx, 580);
  }

  function drawGoodnight() {
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb(PALETTE.text);
    ctx.font = `84px ${FONT}`;
    ctx.fillText('Goodnight.', FIELD.width / 2, 300);
    ctx.font = `italic 26px ${FONT}`;
    ctx.fillStyle = rgb(PALETTE.muted);
    ctx.fillText('Lullock is tucked in. Close your eyes.', FIELD.width / 2, 356);
    drawButton(FIELD.width / 2 - 130, 420, 260, 52, 'Begin again, softly');
  }

  function render(state, time, sound) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(state, time);
    drawHills(state);
    drawFireflies(state, time);
    drawDial(state, time);
    drawVeil(state);
    drawSoundButton(sound.isMuted);
    if (state.screen === SCREEN_TITLE) drawTitle(state, sound.playedBefore);
    else if (state.screen === SCREEN_PLAY) drawLine(state);
    else if (state.screen === SCREEN_BREATHING) drawBreathing(state);
    else if (state.screen === SCREEN_GOODNIGHT) drawGoodnight();
  }

  return { render };
}

// Keyboard and pointer input. Held keys give a steering direction; one-shot presses
// (begin, begin again, mute) are queued as bit flags and taken once per frame by the loop,
// so a press between two frames is never lost and never counted twice. Dragging turns the
// dial directly: the pointer's angle around the dial's centre is what the world reads.
import { DIAL, FIELD, SOUND_BUTTON } from './config.js';
import { ACTION_CONFIRM, ACTION_MUTE } from './world.js';

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let actions = 0;
  let pointer = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function angleOf(p) {
    return Math.atan2(p.y - DIAL.y, p.x - DIAL.x);
  }

  function insideButton(p) {
    return p.x >= SOUND_BUTTON.x && p.x <= SOUND_BUTTON.x + SOUND_BUTTON.w
      && p.y >= SOUND_BUTTON.y && p.y <= SOUND_BUTTON.y + SOUND_BUTTON.h;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    pointer = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    if (insideButton(p)) {
      actions |= ACTION_MUTE;
      return;
    }
    pointer = angleOf(p);
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer === null) return;
    pointer = angleOf(toLogical(event));
  });
  function endPointer() {
    pointer = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The pointer's angle around the dial's centre while dragging, else null. */
    pointerAngle() {
      return pointer;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

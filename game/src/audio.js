// The lullaby, made only with WebAudio: a low drone, soft night air and a bell for each
// star that comes home. Nothing is loaded from a file, nothing is recorded. The sound
// starts only after the player presses Begin (a user gesture), and it quiets, never jumps,
// as the session goes: `setQuiet` eases the master gain down over several seconds.
import { CHIME_NOTES, QUIET } from './config.js';

/** The drone's base gain, before the quieting factor is applied. */
const DRONE_GAIN = 0.05;
const AIR_GAIN = 0.012;
const CHIME_GAIN = 0.075;
const BREATH_GAIN = 0.03;

export function createLullaby() {
  let ctx = null;
  let master = null;
  let droneGain = null;
  let airGain = null;
  let breathGain = null;
  let breathOsc = null;
  let muted = false;
  let quiet = 1;
  let started = false;

  function buildNoiseBuffer() {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  function start() {
    if (started) return;
    started = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : quiet;
    master.connect(ctx.destination);

    // The drone: two low sines a fifth apart and a faint triangle an octave up, through
    // one lowpass, so it feels like one warm hum rather than three notes.
    droneGain = ctx.createGain();
    droneGain.gain.value = DRONE_GAIN;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 520;
    droneGain.connect(droneFilter);
    droneFilter.connect(master);
    for (const [freq, gain] of [[98, 0.6], [147, 0.35], [196, 0.12]]) {
      const osc = ctx.createOscillator();
      osc.type = freq === 196 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g);
      g.connect(droneGain);
      osc.start();
    }
    // A slow swell on the drone, one rise and fall a minute, so the hum breathes.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / 60;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = DRONE_GAIN * 0.25;
    lfo.connect(lfoGain);
    lfoGain.connect(droneGain.gain);
    lfo.start();

    // Night air: looped brown noise, very quiet, through a lowpass.
    airGain = ctx.createGain();
    airGain.gain.value = AIR_GAIN;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 380;
    const noise = ctx.createBufferSource();
    noise.buffer = buildNoiseBuffer();
    noise.loop = true;
    noise.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(master);
    noise.start();

    // The breath pad: one soft sine that swells with the breathing circle, silent until
    // the closing cue. Its gain is set per frame by `setBreath`.
    breathGain = ctx.createGain();
    breathGain.gain.value = 0;
    breathOsc = ctx.createOscillator();
    breathOsc.type = 'sine';
    breathOsc.frequency.value = 220;
    breathOsc.connect(breathGain);
    breathGain.connect(master);
    breathOsc.start();
    } catch {
      // A browser that refuses audio still gets the whole silent game: the lullaby is
      // a kindness, never a requirement.
      ctx = null;
    }
  }

  function easeMaster() {
    if (!ctx || !master) return;
    const target = muted ? 0 : quiet;
    master.gain.setTargetAtTime(target, ctx.currentTime, 3.0);
  }

  return {
    /** Begin the sound. Call from the Begin press: browsers need a gesture. */
    start,
    get ready() {
      return started;
    },
    /** Quieter as stars come home: `seated` of 8. Eases over seconds, never jumps. */
    setQuiet(seated) {
      quiet = Math.max(QUIET.floor, Math.pow(QUIET.perStar, seated));
      easeMaster();
    },
    /** One soft bell for a star coming home, a little higher each time. */
    chime(seated) {
      if (!ctx || muted) return;
      const freq = CHIME_NOTES[Math.min(seated, CHIME_NOTES.length - 1)];
      const t = ctx.currentTime;
      for (const [f, g] of [[freq, 1], [freq * 2, 0.25]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(CHIME_GAIN * g * quiet, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
        osc.connect(gain);
        gain.connect(master);
        osc.start(t);
        osc.stop(t + 3);
      }
    },
    /** 0 to 1: how open the breath is right now; the pad swells with the circle. */
    setBreath(open) {
      if (!ctx || !breathGain) return;
      breathGain.gain.setTargetAtTime(BREATH_GAIN * open * quiet, ctx.currentTime, 0.4);
    },
    toggleMuted() {
      muted = !muted;
      easeMaster();
      return muted;
    },
    get isMuted() {
      return muted;
    },
  };
}

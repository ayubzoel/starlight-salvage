// Starlight Salvage — sound: every effect is a small WebAudio synth,
// no audio files, no network. Created lazily on the first user gesture;
// everything is guarded so a missing AudioContext never breaks the game.

let ctx = null;
let muted = false;
let thrustNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopThrust();
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, gain, when = 0, slideTo = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    /* sound is decoration; never fail the game */
  }
}

export function playPickup() {
  blip(660, 0.12, 'sine', 0.16);
  blip(990, 0.18, 'sine', 0.14, 0.08);
}

export function playScanTick(progress) {
  blip(420 + progress * 520, 0.09, 'triangle', 0.1);
}

export function playDiscovery() {
  blip(523, 0.14, 'sine', 0.16);
  blip(659, 0.14, 'sine', 0.16, 0.1);
  blip(784, 0.26, 'sine', 0.18, 0.2);
}

export function playDock() {
  blip(330, 0.12, 'triangle', 0.12);
  blip(440, 0.2, 'triangle', 0.12, 0.1);
}

export function playLaunch() {
  blip(220, 0.5, 'sawtooth', 0.07, 0, 520);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.3, 'sine', 0.16, i * 0.13));
}

export function playAlarm() {
  blip(196, 0.25, 'square', 0.08);
  blip(147, 0.3, 'square', 0.08, 0.2);
}

export function startThrust() {
  const ac = audio();
  if (!ac || thrustNodes) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    g.gain.value = 0.045;
    osc.connect(g).connect(ac.destination);
    osc.start();
    thrustNodes = { osc, g };
  } catch {
    thrustNodes = null;
  }
}

export function stopThrust() {
  if (!thrustNodes) return;
  try {
    thrustNodes.g.gain.setValueAtTime(0.0001, ctx.currentTime + 0.08);
    thrustNodes.osc.stop(ctx.currentTime + 0.12);
  } catch {
    /* ignore */
  }
  thrustNodes = null;
}

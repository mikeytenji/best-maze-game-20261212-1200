// Local WebAudio sound effects. No audio files, no network: every blip is
// an oscillator envelope created on the first user interaction.
let audioCtx = null;
let audioMuted = false;

function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  } catch (err) {
    audioCtx = null;
  }
  return audioCtx;
}

function playTone(freq, seconds, type, volume, slideTo) {
  if (audioMuted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const now = ac.currentTime;
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(volume || 0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function playClickSound() { playTone(660, 0.08, "triangle", 0.10, 880); }
function playStepSound() { playTone(240, 0.05, "sine", 0.04, 190); }
function playGemSound(combo) { playTone(740 + combo * 90, 0.16, "sine", 0.14, 1180 + combo * 120); }
function playKeySound() {
  playTone(587, 0.14, "triangle", 0.15);
  setTimeout(() => playTone(880, 0.20, "triangle", 0.15), 110);
  setTimeout(() => playTone(1175, 0.30, "triangle", 0.15), 230);
}
function playSwitchSound() { playTone(392, 0.18, "square", 0.07, 784); }
function playDashSound() { playTone(320, 0.18, "sawtooth", 0.05, 920); }
function playTeleportSound() { playTone(1200, 0.28, "sine", 0.12, 300); }
function playCaughtSound() { playTone(220, 0.35, "sawtooth", 0.12, 90); }
function playWinSound() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.32, "triangle", 0.16), i * 140);
  });
}
function toggleMute() {
  audioMuted = !audioMuted;
  return audioMuted;
}

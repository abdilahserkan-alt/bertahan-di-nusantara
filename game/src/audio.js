// Bertahan di Nusantara — bunyi synth WebAudio, tanpa berkas suara.
// Semua bunyi dibuat dari osilator + noise, jadi game tetap offline.
let audioContext = null;
let muted = false;

export function ensureAudio() {
  if (!audioContext) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioContext = new AC();
    } catch {
      audioContext = null;
    }
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freq, dur, type, vol, slideTo) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, vol, lowpass) {
  const ctx = ensureAudio();
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  chop() { noiseBurst(0.09, 0.2, 900); tone(180, 0.08, 'square', 0.06, 90); },
  pickup() { tone(660, 0.09, 'sine', 0.1, 990); },
  build() { tone(220, 0.12, 'triangle', 0.12, 330); tone(440, 0.1, 'triangle', 0.08, 660); },
  hurt() { tone(140, 0.25, 'sawtooth', 0.14, 70); noiseBurst(0.15, 0.12, 500); },
  hit() { noiseBurst(0.08, 0.18, 1600); tone(300, 0.07, 'square', 0.08, 150); },
  eat() { tone(520, 0.08, 'sine', 0.1, 700); tone(780, 0.08, 'sine', 0.08, 900); },
  card() { tone(440, 0.1, 'triangle', 0.1, 660); tone(660, 0.12, 'triangle', 0.1, 880); },
  night() { tone(98, 0.6, 'sine', 0.1, 65); tone(147, 0.5, 'sine', 0.06, 110); },
  dawn() { tone(392, 0.2, 'triangle', 0.1, 523); tone(523, 0.3, 'triangle', 0.1, 659); },
  boar() { tone(90, 0.3, 'sawtooth', 0.12, 60); noiseBurst(0.2, 0.1, 400); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.12), i * 140)); },
  lose() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.08), i * 160)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

// audio.js — every sound is synthesised with WebAudio: splashes, pearl chimes,
// the brass key, the sluice creak and a small win arpeggio. No audio files.
// The context is created on the first user gesture, as browsers require.

let ctx = null;
let master = null;
let muted = false;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  ctx = new AudioCtor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, { type = 'sine', seconds = 0.2, gain = 0.2, delay = 0, slideTo = null } = {}) {
  if (!ctx || muted) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.18, gain = 0.16, delay = 0, lowpass = 900 } = {}) {
  if (!ctx || muted) return;
  const start = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(master);
  source.start(start);
}

export const sounds = {
  splash() {
    noiseBurst({ seconds: 0.16, gain: 0.12, lowpass: 700 });
  },
  bump() {
    noiseBurst({ seconds: 0.12, gain: 0.2, lowpass: 420 });
    tone(140, { type: 'triangle', seconds: 0.12, gain: 0.12, slideTo: 90 });
  },
  pearl() {
    tone(1318, { seconds: 0.22, gain: 0.16 });
    tone(1975, { seconds: 0.3, gain: 0.1, delay: 0.06 });
  },
  key() {
    tone(880, { type: 'triangle', seconds: 0.16, gain: 0.18 });
    tone(1174, { type: 'triangle', seconds: 0.2, gain: 0.18, delay: 0.09 });
    tone(1568, { type: 'triangle', seconds: 0.34, gain: 0.16, delay: 0.18 });
  },
  lever() {
    tone(220, { type: 'sawtooth', seconds: 0.28, gain: 0.05, slideTo: 130 });
    noiseBurst({ seconds: 0.3, gain: 0.1, lowpass: 500, delay: 0.05 });
    tone(523, { type: 'triangle', seconds: 0.2, gain: 0.12, delay: 0.3 });
  },
  locked() {
    tone(196, { type: 'square', seconds: 0.14, gain: 0.06 });
    tone(185, { type: 'square', seconds: 0.18, gain: 0.06, delay: 0.13 });
  },
  win() {
    [523, 659, 784, 1046].forEach((freq, i) =>
      tone(freq, { type: 'triangle', seconds: 0.42, gain: 0.17, delay: i * 0.13 }),
    );
    noiseBurst({ seconds: 0.5, gain: 0.05, lowpass: 1600, delay: 0.1 });
  },
};

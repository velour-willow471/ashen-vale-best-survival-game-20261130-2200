// Ashen Vale — sounds, all synthesised in WebAudio. No audio files, no network.
// One clear job: every blip, thock and growl the game makes.
export function createSfx() {
  let ctx = null;
  let muted = false;
  let fireNode = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }

  function noise(dur, vol, low) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    chop() {
      noise(0.09, 0.25, 900);
      tone(140, 0.08, 'triangle', 0.2, 70);
    },
    pickup() {
      tone(660, 0.12, 'sine', 0.16, 990);
    },
    craft() {
      tone(392, 0.14, 'triangle', 0.18);
      setTimeout(() => tone(523, 0.18, 'triangle', 0.18), 90);
    },
    eat() {
      tone(520, 0.1, 'sine', 0.14, 760);
    },
    hurt() {
      tone(180, 0.25, 'sawtooth', 0.2, 60);
      noise(0.15, 0.18, 500);
    },
    growl() {
      tone(70, 0.7, 'sawtooth', 0.1, 48);
    },
    yelp() {
      tone(700, 0.16, 'square', 0.1, 240);
    },
    wolfDown() {
      tone(320, 0.3, 'triangle', 0.16, 90);
    },
    dawn() {
      tone(523, 0.3, 'sine', 0.12);
      setTimeout(() => tone(659, 0.3, 'sine', 0.12), 140);
      setTimeout(() => tone(784, 0.45, 'sine', 0.12), 280);
    },
    nightfall() {
      tone(220, 0.5, 'sine', 0.12, 110);
    },
    startFireLoop() {
      if (fireNode || muted) return;
      const c = ensure();
      if (!c) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const g = c.createGain();
      g.gain.value = 0.035;
      src.connect(filter);
      filter.connect(g);
      g.connect(c.destination);
      src.start();
      fireNode = { src, g };
    },
  };
}

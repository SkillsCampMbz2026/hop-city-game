// Lightweight synthesized sound effects + a procedural background loop, all
// via the WebAudio API. No external audio files are required.

const Sfx = (() => {
  const MUTE_KEY = 'pixelRexMuted.v1';
  let ctx = null;
  let musicTimer = null;
  let musicStep = 0;
  let muted = loadMuted();

  function loadMuted() {
    try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; }
  }
  function saveMuted(v) {
    try { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, { type = 'square', gain = 0.15, slideTo = null, delay = 0 } = {}) {
    if (muted) return;
    const c = ensureCtx();
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + delay);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), c.currentTime + delay + duration);
    }
    amp.gain.setValueAtTime(gain, c.currentTime + delay);
    amp.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + delay + duration);
    osc.connect(amp).connect(c.destination);
    osc.start(c.currentTime + delay);
    osc.stop(c.currentTime + delay + duration + 0.02);
  }

  // A short looping 8-step bass line with a lighter off-beat tick, played
  // continuously and softly under the action -- a simple ambient backdrop
  // rather than a full composed track.
  const BASSLINE = [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 146.83, 130.81];
  const STEP_MS = 340;

  function musicStepTick() {
    if (!muted) {
      const freq = BASSLINE[musicStep % BASSLINE.length];
      tone(freq, 0.3, { type: 'triangle', gain: 0.05 });
      if (musicStep % 2 === 0) tone(freq * 3, 0.08, { type: 'square', gain: 0.02 });
    }
    musicStep++;
    musicTimer = setTimeout(musicStepTick, STEP_MS);
  }

  return {
    unlock() {
      ensureCtx();
      this.startMusic();
    },
    startMusic() {
      if (musicTimer) return;
      ensureCtx();
      musicStep = 0;
      musicStepTick();
    },
    stopMusic() {
      if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
    },
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      saveMuted(muted);
      return muted;
    },
    jump() { tone(420, 0.16, { type: 'square', slideTo: 700, gain: 0.14 }); },
    coin() {
      tone(988, 0.09, { type: 'square', gain: 0.13 });
      tone(1318, 0.18, { type: 'square', gain: 0.13, delay: 0.08 });
    },
    stomp() { tone(180, 0.12, { type: 'triangle', slideTo: 60, gain: 0.18 }); },
    bump() { tone(140, 0.09, { type: 'square', gain: 0.15 }); },
    powerup() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, { type: 'square', gain: 0.13, delay: i * 0.09 }));
    },
    death() { tone(300, 0.5, { type: 'sawtooth', slideTo: 40, gain: 0.16 }); },
    levelComplete() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, { type: 'square', gain: 0.14, delay: i * 0.12 }));
    },
    breakBlock() { tone(220, 0.1, { type: 'sawtooth', slideTo: 80, gain: 0.14 }); },
    select() { tone(660, 0.06, { type: 'square', gain: 0.1 }); },
  };
})();

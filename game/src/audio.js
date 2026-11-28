// Tiny WebAudio sound effects: a handful of oscillator blips shaped by hand, no audio files.
// The context is made lazily on the first play or unlock — a browser will not start one before
// a gesture anyway — and every call is safe when audio is unavailable or muted.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function context() {
    if (ctx !== null) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (AC === undefined) return null;
    try {
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** One shaped note: a slide from freq to end over dur seconds, starting after delay. */
  function tone({ freq, end = null, dur = 0.12, type = 'sine', vol = 0.12, delay = 0 }) {
    if (muted) return;
    const ac = context();
    if (ac === null) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** A named effect: the escape's 'jump', 'pickup', 'hit', 'win', 'lose' and 'click',
   *  and the roundup's 'net', 'catch', 'golden', 'bait' and 'dash'. */
  function play(name) {
    if (muted) return;
    switch (name) {
      case 'jump':
        tone({ freq: 270, end: 640, dur: 0.16, type: 'square', vol: 0.05 });
        break;
      case 'pickup':
        tone({ freq: 880, dur: 0.07, vol: 0.09 });
        tone({ freq: 1318, dur: 0.11, delay: 0.06, vol: 0.09 });
        break;
      case 'hit':
        tone({ freq: 210, end: 52, dur: 0.3, type: 'sawtooth', vol: 0.13 });
        tone({ freq: 140, end: 40, dur: 0.34, type: 'square', vol: 0.06, delay: 0.02 });
        break;
      case 'win':
        [523, 659, 784, 1046, 1318].forEach((freq, i) =>
          tone({ freq, dur: 0.18, type: 'triangle', vol: 0.11, delay: i * 0.11 }),
        );
        break;
      case 'lose':
        [392, 330, 262, 175].forEach((freq, i) =>
          tone({ freq, dur: 0.22, type: 'triangle', vol: 0.11, delay: i * 0.15 }),
        );
        break;
      case 'click':
        tone({ freq: 660, dur: 0.05, type: 'square', vol: 0.04 });
        break;
      case 'net':
        // A thrown net: a quick downward whoosh of breath.
        tone({ freq: 900, end: 240, dur: 0.22, type: 'sawtooth', vol: 0.045 });
        tone({ freq: 1400, end: 500, dur: 0.18, type: 'sine', vol: 0.05, delay: 0.03 });
        break;
      case 'catch':
        tone({ freq: 740, dur: 0.08, type: 'triangle', vol: 0.1 });
        tone({ freq: 988, dur: 0.1, type: 'triangle', vol: 0.1, delay: 0.07 });
        tone({ freq: 1318, dur: 0.14, type: 'triangle', vol: 0.09, delay: 0.14 });
        break;
      case 'golden':
        [1568, 1975, 2349, 3136].forEach((freq, i) =>
          tone({ freq, dur: 0.12, type: 'sine', vol: 0.08, delay: i * 0.06 }),
        );
        break;
      case 'bait':
        tone({ freq: 320, end: 150, dur: 0.14, type: 'sine', vol: 0.1 });
        tone({ freq: 520, dur: 0.06, type: 'square', vol: 0.04, delay: 0.1 });
        break;
      case 'dash':
        tone({ freq: 300, end: 980, dur: 0.16, type: 'sawtooth', vol: 0.04 });
        break;
      default:
        break;
    }
  }

  return {
    play,
    /** Start the context inside a user gesture, so later effects are allowed to sound. */
    unlock() {
      context();
    },
    /** Flip the mute and return the new state. */
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}

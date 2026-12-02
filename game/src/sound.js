// Tiny sounds, synthesized with the Web Audio API — no audio files, no network. Every call is
// guarded: a browser without audio, or a muted game, simply stays silent.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(frequency, seconds, type, gainValue, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + seconds + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A soft pluck as each letter joins the traced word. */
    pluck(step) {
      tone(420 + step * 45, 0.09, 'sine', 0.12);
    },
    /** A bright two-note chime when a word is harvested. */
    harvest() {
      tone(523, 0.12, 'triangle', 0.16);
      tone(784, 0.18, 'triangle', 0.16, 0.09);
    },
    /** A low buzz when a word does not count. */
    invalid() {
      tone(160, 0.18, 'sawtooth', 0.07);
    },
    /** A little fanfare when a round is cleared. */
    fanfare() {
      tone(523, 0.12, 'triangle', 0.16);
      tone(659, 0.12, 'triangle', 0.16, 0.1);
      tone(784, 0.22, 'triangle', 0.16, 0.2);
    },
  };
}

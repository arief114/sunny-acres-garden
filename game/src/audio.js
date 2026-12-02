// Tiny original sounds, synthesized with WebAudio: no audio files, no network. Each
// action gets its own short blip, and the day ends on a little two-note chime. Sound
// starts only after the first user gesture, as browsers require.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** One soft triangle-wave note: frequency, when it starts, how long it lasts. */
  function note(frequency, delay, duration, volume) {
    const ctx = ensure();
    if (ctx === null) return;
    try {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(ctx.currentTime + delay);
      oscillator.stop(ctx.currentTime + delay + duration + 0.05);
    } catch {
      // Sound is decoration: a failure here never stops the game.
    }
  }

  return {
    /** Call from the first gesture so later notes are allowed to play. */
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    plant() {
      note(420, 0, 0.12, 0.12);
      note(560, 0.07, 0.14, 0.1);
    },
    water() {
      note(880, 0, 0.1, 0.07);
      note(660, 0.08, 0.12, 0.07);
      note(520, 0.16, 0.14, 0.06);
    },
    harvest() {
      note(523, 0, 0.1, 0.12);
      note(659, 0.06, 0.1, 0.12);
      note(784, 0.12, 0.16, 0.12);
    },
    coin() {
      note(988, 0, 0.09, 0.1);
      note(1319, 0.07, 0.14, 0.1);
    },
    weed() {
      note(300, 0, 0.08, 0.09);
    },
    compost() {
      note(330, 0, 0.1, 0.1);
      note(494, 0.07, 0.14, 0.1);
    },
    dayEnd() {
      note(392, 0, 0.18, 0.11);
      note(523, 0.16, 0.28, 0.11);
    },
  };
}

let sharedCtx: AudioContext | null = null;
let unlockerInstalled = false;

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function ensureSharedAudioContext(): AudioContext | null {
  const AudioCtx = getAudioContextClass();
  if (!AudioCtx) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new AudioCtx();
  }
  return sharedCtx;
}

/**
 * Unlocks Web Audio on the first user gesture so rank-up sounds play cleanly
 * right when a user completes a workout or challenge task.
 */
export function installAudioUnlocker(): () => void {
  if (typeof window === 'undefined' || unlockerInstalled) {
    return () => {};
  }
  unlockerInstalled = true;

  const unlock = () => {
    try {
      const ctx = ensureSharedAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // Audio playback is optional.
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  return () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    unlockerInstalled = false;
  };
}

/**
 * Audible celebratory fanfare chord arpeggio for rank-up achievements.
 * Fails silently if the browser blocks autoplay or lacks AudioContext.
 */
export function playRankCelebrationSound(forceFromUserGesture = false): void {
  if (typeof window === 'undefined') return;
  try {
    if (!forceFromUserGesture) {
      const ua = (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation;
      if (ua && !ua.hasBeenActive && (!sharedCtx || sharedCtx.state !== 'running')) return;
    }

    const ctx = ensureSharedAudioContext();
    if (!ctx) return;

    const triggerNotes = () => {
      const now = ctx.currentTime + 0.02;
      // Rising heroic fanfare: C5 -> E5 -> G5 -> C6 + warm D6/G6 shimmer
      const notes = [
        { freq: 523.25, delay: 0.0, dur: 0.36, gain: 0.16, type: 'triangle' as OscillatorType },
        { freq: 659.25, delay: 0.08, dur: 0.36, gain: 0.16, type: 'triangle' as OscillatorType },
        { freq: 783.99, delay: 0.16, dur: 0.4, gain: 0.18, type: 'triangle' as OscillatorType },
        { freq: 1046.5, delay: 0.25, dur: 0.7, gain: 0.22, type: 'sine' as OscillatorType },
        { freq: 1318.51, delay: 0.34, dur: 0.65, gain: 0.14, type: 'sine' as OscillatorType },
        { freq: 1567.98, delay: 0.42, dur: 0.75, gain: 0.13, type: 'sine' as OscillatorType },
      ];

      notes.forEach(({ freq, delay, dur, gain: peak, type }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        const start = now + delay;
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.03);
      });
    };

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') triggerNotes();
        })
        .catch(() => {});
      return;
    }

    if (ctx.state === 'running') {
      triggerNotes();
    }
  } catch {
    // Audio playback is optional.
  }
}

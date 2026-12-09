/**
 * Procedural Web Audio API sound engine for Nautilus Metronome.
 * Zero external audio assets required; respects user mute preference.
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});

  class SoundEngine {
    constructor(muted) {
      this.muted = Boolean(muted);
      this.ctx = null;
      this.lastSlideSoundTime = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    playTone(freq, duration, type, gainPeak, delaySec) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak || 0.08, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playBeatTick(cadenceLocked) {
      if (cadenceLocked) {
        this.playTone(660, 0.07, "triangle", 0.06, 0);
      } else {
        this.playTone(320, 0.05, "sine", 0.035, 0);
      }
    }

    playSlideTick(normalizedPos) {
      const nowMs = performance.now();
      if (nowMs - this.lastSlideSoundTime < 55) return;
      this.lastSlideSoundTime = nowMs;
      // Higher position = faster/higher pitch
      const freq = 520 - normalizedPos * 240;
      this.playTone(freq, 0.035, "sine", 0.025, 0);
    }

    playLockAcquire() {
      this.playTone(523.25, 0.12, "sine", 0.06, 0);
      this.playTone(783.99, 0.18, "triangle", 0.06, 0.06);
    }

    playMatchSuccess(combo) {
      const base = 440 * Math.pow(1.06, Math.min(combo, 6));
      this.playTone(base, 0.18, "triangle", 0.09, 0);
      this.playTone(base * 1.25, 0.22, "sine", 0.08, 0.06);
      this.playTone(base * 1.5, 0.28, "sine", 0.07, 0.12);
    }

    playWarning() {
      this.playTone(190, 0.12, "sawtooth", 0.05, 0);
      this.playTone(155, 0.16, "sawtooth", 0.045, 0.08);
    }

    playTempoWarning() {
      this.playTone(440, 0.09, "triangle", 0.05, 0);
      this.playTone(587.33, 0.12, "triangle", 0.055, 0.12);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.34, "triangle", 0.085, idx * 0.09);
      });
    }

    playGameOver() {
      const notes = [330, 277.18, 220];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.28, "sine", 0.07, idx * 0.13);
      });
    }
  }

  NautilusGame.SoundEngine = SoundEngine;
})(window);

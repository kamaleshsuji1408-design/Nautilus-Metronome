/**
 * Progress persistence manager for Nautilus Metronome.
 * Saves unlocked phases, stars, best scores, highest combos, and completion times.
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});
  const STORAGE_KEY = "g1610_nautilus_metronome_progress_v1";

  let memoryFallback = null;

  function createDefaultProgress() {
    return {
      unlockedPhases: ["L1P1", "L1P2", "L1P3", "L1P4", "L2P5", "L2P6", "L2P7", "L2P8", "L3P9", "L3P10", "L3P11", "L3P12", "L4P13", "L4P14", "L4P15", "L4P16", "L5P17", "L5P18", "L5P19", "L5P20"],
      completedPhases: {},
      muted: false
    };
  }

  function readStorage() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw);
      const unlocked = Array.isArray(parsed.unlockedPhases) ? parsed.unlockedPhases.slice() : ["L1P1"];
      ["L1P1", "L1P2", "L1P3", "L1P4", "L2P5", "L2P6", "L2P7", "L2P8", "L3P9", "L3P10", "L3P11", "L3P12", "L4P13", "L4P14", "L4P15", "L4P16", "L5P17", "L5P18", "L5P19", "L5P20"].forEach((pid) => {
        if (!unlocked.includes(pid)) unlocked.push(pid);
      });
      return {
        unlockedPhases: unlocked,
        completedPhases: parsed.completedPhases && typeof parsed.completedPhases === "object" ? parsed.completedPhases : {},
        muted: Boolean(parsed.muted)
      };
    } catch (_) {
      return memoryFallback || createDefaultProgress();
    }
  }

  function writeStorage(data) {
    memoryFallback = data;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Safe fallback in environments without persistent localStorage
    }
  }

  NautilusGame.Storage = {
    getProgress() {
      return readStorage();
    },

    isPhaseUnlocked(phaseId) {
      const data = readStorage();
      return data.unlockedPhases.includes(phaseId);
    },

    getPhaseRecord(phaseId) {
      const data = readStorage();
      return data.completedPhases[phaseId] || null;
    },

    savePhaseCompletion(phaseId, nextPhaseId, result, extraUnlockIds) {
      const data = readStorage();
      const prev = data.completedPhases[phaseId];
      data.completedPhases[phaseId] = {
        bestScore: Math.max(prev ? prev.bestScore : 0, result.score),
        bestCombo: Math.max(prev ? prev.bestCombo : 0, result.highestCombo),
        bestTime: prev ? Math.min(prev.bestTime, result.completionTime) : result.completionTime,
        stars: Math.max(prev ? prev.stars : 0, result.stars),
        lastCompletedAt: new Date().toISOString()
      };

      if (nextPhaseId && !data.unlockedPhases.includes(nextPhaseId)) {
        data.unlockedPhases.push(nextPhaseId);
      }
      if (Array.isArray(extraUnlockIds)) {
        extraUnlockIds.forEach((id) => {
          if (id && !data.unlockedPhases.includes(id)) {
            data.unlockedPhases.push(id);
          }
        });
      }

      writeStorage(data);
      return data;
    },

    isMuted() {
      return readStorage().muted;
    },

    setMuted(muted) {
      const data = readStorage();
      data.muted = Boolean(muted);
      writeStorage(data);
    }
  };
})(window);

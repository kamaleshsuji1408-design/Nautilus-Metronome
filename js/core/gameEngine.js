/**
 * Core simulation engine for Nautilus Metronome.
 * Supports:
 * - Phase 1 ("single"): single moving platform, two-node harmonic metronome
 * - Phase 2 ("double"): two independent moving platforms, dual blue/cyan metronomes
 * - Phase 3 ("tempo"): dynamic tempo-changing dual platforms (Normal, Fast, Alternating)
 * - Phase 4 ("obstacle"): moving barriers, depth-gradient barriers, rotating platforms, ballast energy
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  class GameEngine {
    constructor(phaseConfig, soundEngine, storage) {
      this.sound = soundEngine;
      this.storage = storage;
      this.listeners = {};
      this.setPhase(phaseConfig);
    }

    on(event, fn) {
      if (!this.listeners[event]) this.listeners[event] = [];
      this.listeners[event].push(fn);
    }

    emit(event, payload) {
      const list = this.listeners[event];
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        list[i](payload);
      }
    }

    isDualMode() {
      return (
        this.mode === "double" ||
        this.mode === "tempo" ||
        this.mode === "obstacle" ||
        this.mode === "current" ||
        this.mode === "triple" ||
        this.mode === "precision" ||
        this.mode === "multitempo" ||
        this.mode === "hazard" ||
        this.mode === "pressure" ||
        this.mode === "magnetic" ||
        this.mode === "finale3" ||
        this.mode === "quantum"
      );
    }

    isTripleMode() {
      return (
        this.mode === "triple" ||
        this.mode === "precision" ||
        this.mode === "multitempo" ||
        this.mode === "hazard" ||
        this.mode === "pressure" ||
        this.mode === "magnetic" ||
        this.mode === "finale3" ||
        this.mode === "quantum"
      );
    }

    isPrecisionMode() {
      return (
        this.mode === "precision" ||
        this.mode === "multitempo" ||
        this.mode === "hazard" ||
        this.mode === "pressure" ||
        this.mode === "magnetic" ||
        this.mode === "finale3" ||
        this.mode === "quantum"
      );
    }

    isMultiTempoMode() {
      return this.mode === "multitempo";
    }

    isHazardMode() {
      return this.mode === "hazard" || this.mode === "finale3";
    }

    isPressureMode() {
      return this.mode === "pressure" || this.mode === "finale3";
    }

    isMagneticMode() {
      return this.mode === "magnetic" || this.mode === "finale3";
    }

    isFinale3Mode() {
      return this.mode === "finale3";
    }

    isQuantumMode() {
      return this.mode === "quantum" || this.mode === "echo" || this.mode === "chrono" || this.mode === "timeloop" || this.mode === "core" || this.mode === "guardian" || this.mode === "collapse" || this.mode === "finale";
    }

    isEchoMode() {
      return this.mode === "echo" || this.mode === "chrono" || this.mode === "timeloop" || this.mode === "core" || this.mode === "collapse" || this.mode === "finale";
    }

    isChronoMode() {
      return this.mode === "chrono" || this.mode === "timeloop" || this.mode === "collapse" || this.mode === "finale";
    }

    isFinaleMode() {
      return this.mode === "finale";
    }

    isTimeLoopMode() {
      return this.mode === "timeloop";
    }

    isCoreMode() {
      return this.mode === "core" || this.mode === "guardian";
    }

    isGuardianMode() {
      return this.mode === "guardian";
    }

    isCollapseMode() {
      return this.mode === "collapse";
    }

    setPhase(phaseConfig) {
      this.phase = phaseConfig;
      this.rules = phaseConfig.rules;
      this.mode = phaseConfig.mode || "single";
      this.reset();
    }

    reset() {
      const init = this.rules.initialWeights || { node1: 0.25, node2: 0.5, node3: 0.75 };
      this.state = "ready";
      this.timeRemaining = this.rules.durationSeconds || this.phase.durationSeconds || 180;
      this.elapsedAmbient = 0;
      this.elapsedPlaying = 0;
      this.completingTimer = 0;

      this.score = 0;
      this.combo = 0;
      this.highestCombo = 0;
      this.matchesCompleted = 0;
      this.stageIndex = 0;
      this.lastSyncedPlatform = null;
      this.resourceEnergy = 100;
      this.ballastEnergy = 100;
      this.accuracySamples = [];
      this.lastAccuracyPct = null;

      this.tempo = {
        mode: "normal",
        pendingMode: null,
        warningTimer: 0,
        warningMessage: "",
        alternatingTimer: 0,
        p1NormalMatches: 0,
        p2FastMatches: 0,
        alternatingMatches: 0
      };

      this.obstacles = {
        movingBarrier: {
          state: "idle", // idle | warning | active
          timer: 4.5,
          phase: 0,
          x: -0.95,
          targetBridge: 2,
          colliding: false
        },
        depthBarrier: {
          state: "idle", // idle | warning | active
          timer: 10.0,
          clearedCount: 0,
          spawnedCount: 0,
          pulse: 0
        }
      };

      this.current = {
        mode: "calm", // calm | left | right
        pendingMode: null, // null | left | right
        warningTimer: 0,
        warningMessage: "",
        switchTimer: 0,
        direction: 0,
        strength: 0.10,
        smoothDirection: 0,
        smoothStrength: 0.10,
        p1CalmMatches: 0,
        p2ChangingMatches: 0,
        leftCompMatches: 0,
        rightCompMatches: 0,
        challengesCompleted: 0
      };

      this.tripleSeq = {
        currentSet: [],
        sequencesCompleted: 0
      };
      this.perfectCount = 0;
      this.balanceSamples = [];
      this.multiTempo = {
        mode: "slow", // slow | medium | fast
        pendingMode: null,
        warningTimer: 0,
        switchTimer: 0,
        tempoScale: 0.92,
        simultaneousCount: 0,
        recentSyncTime: -99,
        recentSyncPlat: 0
      };
      this.hazards = {
        rotatingBarrier: { angle: 0, dir: 1, restricting: false },
        energyGate: { state: "idle", timer: 4.5, targetPlat: 1 },
        currentWall: { phase: 0, x: -0.9, dir: 1 },
        hazardFreeStreak: 0,
        hazardFreeSequences: 0,
        collisionCount: 0
      };
      this.pressure = {
        level: 32,
        mode: "low", // low | medium | high
        pendingEvent: null, // surge | drop | fluctuation
        activeEvent: null,
        eventTimer: 0,
        warningTimer: 0,
        stabilityPct: 100,
        stabilitySamples: [],
        stableStreak: 0,
        stableSequences: 0,
        resistance: 1.0
      };
      this.magnetic = {
        zone: "positive", // positive | negative | fluctuating
        fieldPolarity: 1,
        playerPolarity: 1,
        strength: 0.65,
        pendingZone: null,
        warningTimer: 0,
        switchTimer: 0,
        magStreak: 0,
        magSequences: 0,
        p1PosMatches: 0,
        p2NegMatches: 0,
        p3FluxMatches: 0
      };
      this.quantum = {
        energy: 40,
        state: "charging", // charging | resonance | stabilization
        stabilityPct: this.isEchoMode() ? 78 : 68,
        pendingEvent: null,
        activeEvent: null,
        eventTimer: 0,
        warningTimer: 0,
        unstableTimer: 0
      };
      this.echo = {
        pulses: [], // { id, platformId, delayTotal, remaining, activeWindow, resolved }
        nextId: 1,
        echoesManaged: 0,
        consecutiveEchoSyncs: 0,
        maxConsecutiveEchoSyncs: 0,
        missedEchoes: 0
      };
      this.reactor = {
        energy: 35,
        state: "normal", // normal | warning | overload
        stabilizations: 0,
        warningTimer: 0,
        overloadTimer: 0
      };
      this.timeloop = {
        cycle: 1,
        cycleTimer: 0,
        cycleDuration: 18,
        direction: 1
      };
      this.core = {
        energy: 25,
        state: "dormant", // dormant | awakening | full_resonance
        chambersActivated: 0,
        coreActivated: false
      };
      this.guardian = {
        energy: 25,
        pulsesAdapted: 0,
        pulseTimer: 9.0,
        warningTimer: 0,
        activePulseTimer: 0
      };
      this.finale = {
        systemsStabilized: 0,
        bossProgress: 0
      };

      if (this.isPrecisionMode() && Array.isArray(this.rules.pendulumSpecs)) {
        const initVals = [init.node1, init.node2, init.node3];
        this.nodes = this.rules.pendulumSpecs.map((spec, idx) => ({
          id: spec.id,
          label: spec.label,
          weightTag: spec.weightTag,
          mass: spec.mass,
          response: spec.response,
          minPos: spec.minPos,
          maxPos: spec.maxPos,
          pos: initVals[idx],
          targetPos: initVals[idx],
          vel: 0,
          balancePct: 0,
          movedDistance: 0,
          dragging: false,
          inZone: false,
          phase: idx * Math.PI * 0.45,
          warnFlash: 0,
          glowPulse: 0
        }));
      } else {
        this.nodes = [
          {
            id: 1,
            label: "W1",
            pos: init.node1,
            targetPos: init.node1,
            vel: 0,
            minPos: 0.06,
            maxPos: 0.94,
            balancePct: 0,
            movedDistance: 0,
            dragging: false,
            inZone: false,
            phase: 0,
            warnFlash: 0,
            glowPulse: 0
          },
          {
            id: 2,
            label: "W2",
            pos: init.node2,
            targetPos: init.node2,
            vel: 0,
            minPos: 0.06,
            maxPos: 0.94,
            balancePct: 0,
            movedDistance: 0,
            dragging: false,
            inZone: false,
            phase: Math.PI * 0.65,
            warnFlash: 0,
            glowPulse: 0
          }
        ];
      }

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        this.objectives = {
          p1Matches5: false,
          p2Matches5: false,
          p3Matches5: false,
          reactor4: false,
          echoes8: false,
          sequences4: false,
          stability75: false
        };
      } else if (this.isEchoMode()) {
        this.objectives = {
          matches18: false,
          sequences4: false,
          echoes6: false,
          consecutiveEcho3: false,
          stability75: false
        };
      } else if (this.isQuantumMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          sequences4: false,
          stability80: false
        };
      } else if (this.isFinale3Mode()) {
        this.objectives = {
          sequences4: false,
          hazardFree3: false,
          magSeq3: false,
          pressureStable: true,
          completeMatches: false
        };
      } else if (this.isMagneticMode()) {
        this.objectives = {
          p1Pos4: false,
          p2Neg4: false,
          p3Flux4: false,
          magSeq3: false,
          completeMatches: false
        };
      } else if (this.isPressureMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          stableSeq3: false,
          completeMatches: false
        };
      } else if (this.isHazardMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          hazardFree3: false,
          completeMatches: false
        };
      } else if (this.isMultiTempoMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          simultaneous3: false,
          completeMatches: false
        };
      } else if (this.isPrecisionMode()) {
        this.objectives = {
          p1Matches3: false,
          p2Matches3: false,
          p3Matches3: false,
          allBalanced: false,
          completeMatches: false
        };
      } else if (this.mode === "triple") {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          sequences3: false,
          completeMatches: false
        };
      } else if (this.mode === "current") {
        this.objectives = {
          p1Calm3: false,
          p2Changing3: false,
          compLeftRight4: false,
          completeMatches: false
        };
      } else if (this.mode === "obstacle") {
        this.objectives = {
          p1Matches3: false,
          p2Clean3: false,
          depthBarriers2: false,
          completeMatches: false
        };
      } else if (this.mode === "tempo") {
        this.objectives = {
          p1Normal3: false,
          p2Fast3: false,
          alternating4: false,
          completeMatches: false
        };
      } else if (this.mode === "double") {
        this.objectives = {
          p1Matches3: false,
          p2Matches3: false,
          consecutiveBoth: false,
          completeMatches: false
        };
      } else {
        this.objectives = {
          moveNode1: false,
          moveNode2: false,
          syncWeights: false,
          completeMatches: false
        };
      }

      if (this.isDualMode()) {
        this.platforms = [
          {
            id: 1,
            label: "P1",
            phase: 0.08,
            x: Math.sin(0.08 * Math.PI * 2),
            stageIndex: 0,
            matches: 0,
            cadenceLocked: false,
            wasCadenceLocked: false,
            inBeatWindow: false,
            beatDist: 0.5,
            beatProximity: 0,
            resonancePct: 0,
            syncFlash: 0,
            rotating: false,
            rotationAngle: 0,
            penaltyTimer: 0
          },
          {
            id: 2,
            label: "P2",
            phase: 0.42,
            x: Math.sin(0.42 * Math.PI * 2),
            stageIndex: 0,
            matches: 0,
            cadenceLocked: false,
            wasCadenceLocked: false,
            inBeatWindow: false,
            beatDist: 0.5,
            beatProximity: 0,
            resonancePct: 0,
            syncFlash: 0,
            rotating: false,
            rotationAngle: 0,
            penaltyTimer: 0
          }
        ];
        if (this.isTripleMode()) {
          this.platforms.push({
            id: 3,
            label: "P3",
            phase: 0.72,
            x: Math.sin(0.72 * Math.PI * 2),
            stageIndex: 0,
            matches: 0,
            cadenceLocked: false,
            wasCadenceLocked: false,
            inBeatWindow: false,
            beatDist: 0.5,
            beatProximity: 0,
            resonancePct: 0,
            syncFlash: 0,
            rotating: false,
            rotationAngle: 0,
            penaltyTimer: 0
          });
        }
        this.metronomes = [
          { id: 1, angle: 0, phase: 0 },
          { id: 2, angle: 0, phase: 0.35 }
        ];
        if (this.isTripleMode()) {
          this.metronomes.push({ id: 3, angle: 0, phase: 0.70 });
        }
      } else {
        this.platformPhase = 0.12;
        this.platformX = Math.sin(this.platformPhase * Math.PI * 2);
        this.metronomeAngle = 0;
        this.metronomePhase = 0;
        this.platforms = [];
        this.metronomes = [];
      }

      this.cadenceLocked = false;
      this.wasCadenceLocked = false;
      this.inBeatWindow = false;
      this.beatProximity = 0;
      this.resonancePct = 0;

      this.cameraPulse = { x: 0, y: 0, zoom: 1, impulse: 0 };
      this.effects = [];
      this.floatingTexts = [];
      this.lastResult = null;

      this.evaluateAlignment(false);
      this.emit("stateChange", this.getSnapshot());
    }

    getCurrentStage(platformId) {
      if (
        this.mode === "triple" ||
        this.mode === "precision" ||
        this.mode === "multitempo" ||
        this.mode === "hazard" ||
        this.mode === "pressure" ||
        this.mode === "magnetic" ||
        this.mode === "finale3" ||
        this.mode === "quantum"
      ) {
        const list =
          platformId === 3
            ? this.rules.stagesP3
            : platformId === 2
              ? this.rules.stagesP2
              : this.rules.stagesP1;
        const idx = this.platforms[platformId - 1].stageIndex;
        return list[idx % list.length];
      }
      if (this.mode === "current") {
        const profile = this.rules.currentProfiles[this.current.mode] || this.rules.currentProfiles.calm;
        const list = platformId === 2 ? profile.stagesP2 : profile.stagesP1;
        const idx = platformId === 2 ? this.platforms[1].stageIndex : this.platforms[0].stageIndex;
        const raw = list[idx % list.length];
        const compTarget = clamp(raw.baseTarget + profile.direction * profile.strength * 0.11, 0.12, 0.88);
        return {
          target: compTarget,
          platformFreq: raw.platformFreq,
          label: raw.label
        };
      }
      if (this.mode === "tempo") {
        const profile = this.rules.tempoProfiles[this.tempo.mode] || this.rules.tempoProfiles.normal;
        if (platformId === 2) {
          return profile.stagesP2[this.platforms[1].stageIndex % profile.stagesP2.length];
        }
        return profile.stagesP1[this.platforms[0].stageIndex % profile.stagesP1.length];
      }
      if (this.mode === "double" || this.mode === "obstacle") {
        if (platformId === 2) {
          const list2 = this.rules.stagesP2;
          return list2[this.platforms[1].stageIndex % list2.length];
        }
        const list1 = this.rules.stagesP1;
        return list1[this.platforms[0].stageIndex % list1.length];
      }
      const stages = this.rules.stages || [{ label: "Resonance", node1: 0.30, node2: 0.70, cadence: 1.0, speed: 0.45, platformFreq: 0.45 }];
      return stages[Math.min(this.stageIndex, stages.length - 1)];
    }

    getAverageAccuracy() {
      if (this.accuracySamples.length === 0) return 100;
      let sum = 0;
      for (let i = 0; i < this.accuracySamples.length; i++) {
        sum += this.accuracySamples[i];
      }
      return Math.round(sum / this.accuracySamples.length);
    }

    getObstacleStatus() {
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.magnetic.magSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.magnetic.magSequences >= 2) {
          stars = 2;
        }
      } else if (this.mode === "pressure") {
        if ((this.highestCombo >= 6 && this.pressure.stabilityPct >= 70 && this.perfectCount >= 4) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.pressure.stabilityPct >= 55) {
          stars = 2;
        }
      } else if (this.mode === "hazard") {
        if (this.platforms.some((p) => p.penaltyTimer > 0)) {
          return { code: "penalty", label: "⛔ HAZARD SLOWDOWN", level: "danger" };
        }
        const eg = this.hazards.energyGate;
        if (eg.state === "warning") {
          return { code: "eg-warn", label: `⚠ ENERGY GATE P${eg.targetPlat} ${eg.timer.toFixed(1)}s`, level: "warn" };
        }
        if (eg.state === "active") {
          return { code: "eg-active", label: `⚡ GATE ACTIVE ON P${eg.targetPlat}`, level: "danger" };
        }
        if (this.hazards.rotatingBarrier.restricting) {
          return { code: "rotor", label: "🔄 ROTOR BLOCKING P3", level: "warn" };
        }
        return {
          code: "clear",
          label: this.current.direction >= 0 ? "▶ CURRENT WALL RIGHT" : "◀ CURRENT WALL LEFT",
          level: "info"
        };
      }
      if (this.mode !== "obstacle") return null;
      if (this.platforms[0].penaltyTimer > 0 || this.platforms[1].penaltyTimer > 0) {
        return { code: "penalty", label: "⛔ COLLISION PENALTY", level: "danger" };
      }
      const mb = this.obstacles.movingBarrier;
      const db = this.obstacles.depthBarrier;
      if (db.state === "warning") {
        return { code: "depth-warn", label: `⚠ DEPTH BARRIER ${db.timer.toFixed(1)}s`, level: "warn" };
      }
      if (mb.state === "warning") {
        return { code: "barrier-warn", label: `⚠ MOVING BARRIER ${mb.timer.toFixed(1)}s`, level: "warn" };
      }
      if (db.state === "active") {
        return { code: "depth-active", label: "🟣 DEPTH FIELD — SYNC TO BREACH", level: "warn" };
      }
      if (mb.state === "active") {
        return { code: "barrier-active", label: "🟠 MOVING BARRIER ON P2", level: "warn" };
      }
      if (this.platforms[0].rotating || this.platforms[1].rotating) {
        return { code: "rotating", label: "🔄 ROTATING PLATFORM", level: "info" };
      }
      return { code: "clear", label: "✓ TRENCH CLEAR", level: "clear" };
    }

    start() {
      if (this.state === "ready" || this.state === "paused") {
        this.state = "playing";
        this.sound.ensureContext();
        this.emit("stateChange", this.getSnapshot());
      } else if (this.state === "completed" || this.state === "gameover") {
        this.reset();
        this.state = "playing";
        this.sound.ensureContext();
        this.emit("stateChange", this.getSnapshot());
      }
    }

    pause() {
      if (this.state === "playing") {
        this.state = "paused";
        this.nodes.forEach((n) => {
          n.dragging = false;
        });
        this.emit("stateChange", this.getSnapshot());
      }
    }

    togglePause() {
      if (this.state === "playing") {
        this.pause();
      } else if (this.state === "paused") {
        this.start();
      }
    }

    setNodeDragging(nodeId, dragging) {
      const node = this.nodes[nodeId - 1];
      if (!node) return;
      node.dragging = Boolean(dragging);
    }

    nudgeNode(nodeId, deltaPos) {
      const node = this.nodes[nodeId - 1];
      if (!node) return;
      this.moveNode(nodeId, node.pos + deltaPos);
    }

    moveNode(nodeId, nextPos) {
      if (this.state !== "playing") return;
      const node = this.nodes[nodeId - 1];
      if (!node) return;

      const minP = node.minPos !== undefined ? node.minPos : 0.06;
      const maxP = node.maxPos !== undefined ? node.maxPos : 0.94;
      const clamped = clamp(nextPos, minP, maxP);

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        this.objectives = {
          p1Matches5: false,
          p2Matches5: false,
          p3Matches5: false,
          reactor4: false,
          echoes8: false,
          sequences4: false,
          stability75: false
        };
      } else if (this.isEchoMode()) {
        this.objectives = {
          matches18: false,
          sequences4: false,
          echoes6: false,
          consecutiveEcho3: false,
          stability75: false
        };
      } else if (this.isQuantumMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          sequences4: false,
          stability80: false
        };
      } else if (this.isFinale3Mode()) {
        this.objectives = {
          sequences4: false,
          hazardFree3: false,
          magSeq3: false,
          pressureStable: true,
          completeMatches: false
        };
      } else if (this.isMagneticMode()) {
        this.objectives = {
          p1Pos4: false,
          p2Neg4: false,
          p3Flux4: false,
          magSeq3: false,
          completeMatches: false
        };
      } else if (this.isPressureMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          stableSeq3: false,
          completeMatches: false
        };
      } else if (this.isHazardMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          hazardFree3: false,
          completeMatches: false
        };
      } else if (this.isMultiTempoMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          simultaneous3: false,
          completeMatches: false
        };
      } else if (this.isPrecisionMode()) {
        const delta = Math.abs(clamped - node.targetPos);
        if (delta < 0.0005) return;
        node.targetPos = clamped;
        node.movedDistance += delta;
        node.glowPulse = 1;
        this.sound.playSlideTick(clamped);
        return;
      }

      const delta = Math.abs(clamped - node.pos);
      if (delta < 0.0005) return;

      node.pos = clamped;
      node.targetPos = clamped;
      node.movedDistance += delta;
      node.glowPulse = 1;
      this.sound.playSlideTick(clamped);

      if (this.mode === "single") {
        if (node.id === 1 && !this.objectives.moveNode1 && node.movedDistance >= 0.05) {
          this.objectives.moveNode1 = true;
          this.emit("objective", { key: "moveNode1" });
        }
        if (node.id === 2 && !this.objectives.moveNode2 && node.movedDistance >= 0.05) {
          this.objectives.moveNode2 = true;
          this.emit("objective", { key: "moveNode2" });
        }
      }

      this.evaluateAlignment(true);
    }

    evaluateAlignment(allowAudio) {
      const tol = this.rules.weightTolerance;

      if (this.isDualMode()) {
        if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        this.objectives = {
          p1Matches5: false,
          p2Matches5: false,
          p3Matches5: false,
          reactor4: false,
          echoes8: false,
          sequences4: false,
          stability75: false
        };
      } else if (this.isEchoMode()) {
        this.objectives = {
          matches18: false,
          sequences4: false,
          echoes6: false,
          consecutiveEcho3: false,
          stability75: false
        };
      } else if (this.isQuantumMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          sequences4: false,
          stability80: false
        };
      } else if (this.isFinale3Mode()) {
        this.objectives = {
          sequences4: false,
          hazardFree3: false,
          magSeq3: false,
          pressureStable: true,
          completeMatches: false
        };
      } else if (this.isMagneticMode()) {
        this.objectives = {
          p1Pos4: false,
          p2Neg4: false,
          p3Flux4: false,
          magSeq3: false,
          completeMatches: false
        };
      } else if (this.isPressureMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          stableSeq3: false,
          completeMatches: false
        };
      } else if (this.isHazardMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          hazardFree3: false,
          completeMatches: false
        };
      } else if (this.isMultiTempoMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          simultaneous3: false,
          completeMatches: false
        };
      } else if (this.isPrecisionMode()) {
          let sumPct = 0;
          for (let i = 0; i < 3; i++) {
            const node = this.nodes[i];
            const plat = this.platforms[i];
            const stage = this.getCurrentStage(plat.id);
            const err = Math.abs(node.pos - stage.target);

            node.inZone = err <= tol;
            plat.wasCadenceLocked = plat.cadenceLocked;
            plat.cadenceLocked = node.inZone;

            let pct = Math.round(clamp(1 - err / 0.42, 0, 1) * 100);
            if (node.inZone) {
              pct = err < tol * 0.45 ? 100 : Math.max(pct, 92);
            }
            node.balancePct = pct;
            plat.resonancePct = pct;
            sumPct += pct;
            if (plat.cadenceLocked && !plat.wasCadenceLocked && allowAudio) {
              this.sound.playLockAcquire();
            }
          }
          this.cadenceLocked =
            this.platforms[0].cadenceLocked &&
            this.platforms[1].cadenceLocked &&
            this.platforms[2].cadenceLocked;
          this.resonancePct = Math.round(sumPct / 3);
          if (this.cadenceLocked && !this.objectives.allBalanced) {
            this.objectives.allBalanced = true;
            this.emit("objective", { key: "allBalanced" });
          }
          return;
        }
        if (this.isTripleMode()) {
          const s1 = this.getCurrentStage(1);
          const s2 = this.getCurrentStage(2);
          const s3 = this.getCurrentStage(3);
          const err1 = Math.abs(this.nodes[0].pos - s1.target);
          const err2 = Math.abs(this.nodes[1].pos - s2.target);
          const harmonicPos = 0.5 * (this.nodes[0].pos + this.nodes[1].pos);
          const err3 = Math.abs(harmonicPos - s3.target);

          const errs = [err1, err2, err3];
          this.nodes[0].inZone = err1 <= tol;
          this.nodes[1].inZone = err2 <= tol;

          let sumPct = 0;
          for (let i = 0; i < 3; i++) {
            const plat = this.platforms[i];
            const err = errs[i];
            plat.wasCadenceLocked = plat.cadenceLocked;
            plat.cadenceLocked = err <= tol;
            let pct = Math.round(clamp(1 - err / 0.42, 0, 1) * 100);
            if (plat.cadenceLocked) {
              pct = err < tol * 0.45 ? 100 : Math.max(pct, 92);
            }
            plat.resonancePct = pct;
            sumPct += pct;
            if (plat.cadenceLocked && !plat.wasCadenceLocked && allowAudio) {
              this.sound.playLockAcquire();
            }
          }
          this.cadenceLocked =
            this.platforms[0].cadenceLocked &&
            this.platforms[1].cadenceLocked &&
            this.platforms[2].cadenceLocked;
          this.resonancePct = Math.round(sumPct / 3);
          return;
        }

        for (let i = 0; i < 2; i++) {
          const node = this.nodes[i];
          const plat = this.platforms[i];
          const stage = this.getCurrentStage(plat.id);
          const err = Math.abs(node.pos - stage.target);

          plat.rotating = Boolean(stage.rotating);
          node.inZone = err <= tol;
          plat.wasCadenceLocked = plat.cadenceLocked;
          plat.cadenceLocked = node.inZone;

          let pct = Math.round(clamp(1 - err / 0.42, 0, 1) * 100);
          if (node.inZone) {
            pct = err < tol * 0.45 ? 100 : Math.max(pct, 92);
          }
          plat.resonancePct = pct;

          if (plat.cadenceLocked && !plat.wasCadenceLocked && allowAudio) {
            this.sound.playLockAcquire();
          }
        }

        this.cadenceLocked = this.platforms[0].cadenceLocked && this.platforms[1].cadenceLocked;
        this.resonancePct = Math.round((this.platforms[0].resonancePct + this.platforms[1].resonancePct) * 0.5);
        return;
      }

      const stage = this.getCurrentStage();
      const err1 = Math.abs(this.nodes[0].pos - stage.target1);
      const err2 = Math.abs(this.nodes[1].pos - stage.target2);

      this.nodes[0].inZone = err1 <= tol;
      this.nodes[1].inZone = err2 <= tol;

      const normErr = (err1 + err2) / 0.72;
      let pct = Math.round(clamp(1 - normErr, 0, 1) * 100);
      if (this.nodes[0].inZone && this.nodes[1].inZone) {
        pct = Math.max(pct, 92);
        if (err1 < tol * 0.45 && err2 < tol * 0.45) pct = 100;
      }
      this.resonancePct = pct;

      this.wasCadenceLocked = this.cadenceLocked;
      this.cadenceLocked = this.nodes[0].inZone && this.nodes[1].inZone;

      if (this.cadenceLocked && !this.wasCadenceLocked) {
        if (allowAudio) this.sound.playLockAcquire();
        if (!this.objectives.syncWeights) {
          this.objectives.syncWeights = true;
          this.emit("objective", { key: "syncWeights" });
        }
      }
    }

    pickSmartPlatformId() {
      if (this.isTripleMode()) {
        for (let i = 0; i < 3; i++) {
          if (this.platforms[i].inBeatWindow) return i + 1;
        }
        for (let i = 0; i < 3; i++) {
          if (this.platforms[i].cadenceLocked) return i + 1;
        }
        return 1;
      }
      const p1 = this.platforms[0];
      const p2 = this.platforms[1];
      if (!p1 || !p2) return 1;
      if (p1.inBeatWindow && !p2.inBeatWindow) return 1;
      if (p2.inBeatWindow && !p1.inBeatWindow) return 2;
      if (p1.inBeatWindow && p2.inBeatWindow) {
        return this.lastSyncedPlatform === 1 ? 2 : 1;
      }
      if (this.mode === "tempo") {
        if (this.tempo.mode === "normal" && !this.objectives.p1Normal3) return 1;
        if (this.tempo.mode === "fast" && !this.objectives.p2Fast3) return 2;
      }
      if (this.mode === "current") {
        if (this.current.mode === "calm" && !this.objectives.p1Calm3) return 1;
        if ((this.current.mode === "left" || this.current.mode === "right") && !this.objectives.p2Changing3) return 2;
      }
      if (p1.cadenceLocked && !p2.cadenceLocked) return 1;
      if (p2.cadenceLocked && !p1.cadenceLocked) return 2;
      return this.lastSyncedPlatform === 1 ? 2 : 1;
    }

    triggerSync(platformId) {
      if (this.state !== "playing") return false;
      this.sound.ensureContext();

      if (this.mode === "quantum" || this.mode === "echo" || this.mode === "chrono" || this.mode === "timeloop" || this.mode === "core" || this.mode === "guardian" || this.mode === "collapse" || this.mode === "finale") {
        return this.triggerQuantumSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        return this.triggerFinale3Sync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        return this.triggerMagneticSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.magnetic.magSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.magnetic.magSequences >= 2) {
          stars = 2;
        }
      } else if (this.mode === "pressure") {
        return this.triggerPressureSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.magnetic.magSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.magnetic.magSequences >= 2) {
          stars = 2;
        }
      } else if (this.mode === "pressure") {
        if ((this.highestCombo >= 6 && this.pressure.stabilityPct >= 70 && this.perfectCount >= 4) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.pressure.stabilityPct >= 55) {
          stars = 2;
        }
      } else if (this.mode === "hazard") {
        return this.triggerHazardSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.magnetic.magSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.magnetic.magSequences >= 2) {
          stars = 2;
        }
      } else if (this.mode === "pressure") {
        if ((this.highestCombo >= 6 && this.pressure.stabilityPct >= 70 && this.perfectCount >= 4) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.pressure.stabilityPct >= 55) {
          stars = 2;
        }
      } else if (this.mode === "hazard") {
        if ((this.highestCombo >= 6 && this.hazards.collisionCount <= 1 && this.hazards.hazardFreeSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.hazards.collisionCount <= 3) {
          stars = 2;
        }
      } else if (this.mode === "multitempo") {
        return this.triggerMultiTempoSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.magnetic.magSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.magnetic.magSequences >= 2) {
          stars = 2;
        }
      } else if (this.mode === "pressure") {
        if ((this.highestCombo >= 6 && this.pressure.stabilityPct >= 70 && this.perfectCount >= 4) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.pressure.stabilityPct >= 55) {
          stars = 2;
        }
      } else if (this.mode === "hazard") {
        if ((this.highestCombo >= 6 && this.hazards.collisionCount <= 1 && this.hazards.hazardFreeSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.hazards.collisionCount <= 3) {
          stars = 2;
        }
      } else if (this.mode === "multitempo") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.multiTempo.simultaneousCount >= 3) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || accuracy >= 60 || this.multiTempo.simultaneousCount >= 2) {
          stars = 2;
        }
      } else if (this.mode === "precision") {
        return this.triggerPrecisionSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "triple") {
        return this.triggerTripleSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "current") {
        return this.triggerCurrentSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "obstacle") {
        return this.triggerObstacleSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "tempo") {
        return this.triggerTempoSync(platformId || this.pickSmartPlatformId());
      }
      if (this.mode === "double") {
        return this.triggerDoubleSync(platformId || this.pickSmartPlatformId());
      }

      if (!this.cadenceLocked) {
        this.combo = 0;
        let msg = "Align both weights into the glowing target zones!";
        if (!this.nodes[0].inZone && this.nodes[1].inZone) {
          msg = "Slide Weight 1 into its glowing target zone!";
          this.nodes[0].warnFlash = 1;
        } else if (this.nodes[0].inZone && !this.nodes[1].inZone) {
          msg = "Slide Weight 2 into its glowing target zone!";
          this.nodes[1].warnFlash = 1;
        } else {
          this.nodes[0].warnFlash = 1;
          this.nodes[1].warnFlash = 1;
        }
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: 0 });
        this.emit("feedback", { kind: "warn", message: msg });
        return false;
      }

      if (!this.inBeatWindow) {
        this.combo = 0;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: 0 });
        this.floatingTexts.push({
          text: "OFF BEAT!",
          xNorm: 0.5,
          yNorm: 0.31,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: "Timing off! Tap SYNC as the platform crosses the center gate."
        });
        return false;
      }

      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);

      const points = this.rules.basePoints + (this.combo - 1) * this.rules.comboBonusPerStack;
      this.score += points;
      this.cameraPulse.impulse = 0.8;

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: 0 });

      const popupLabel = this.combo > 1 ? `+${points}  COMBO ${this.combo}x!` : `+${points} SYNC!`;
      this.floatingTexts.push({
        text: popupLabel,
        xNorm: 0.5,
        yNorm: 0.28,
        life: 1,
        color: this.combo > 1 ? "#fbbf24" : "#34d399"
      });

      this.emit("feedback", {
        kind: "success",
        message:
          this.combo > 1
            ? `Synchronized! +${points} pts (${this.combo}x Combo Bonus)`
            : `Synchronized! +${points} pts`
      });

      if (this.matchesCompleted >= this.rules.requiredMatches) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.8;
        this.emit("objective", { key: "completeMatches" });
      } else {
        this.stageIndex = this.matchesCompleted;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    triggerDoubleSync(platformId) {
      const idx = platformId === 2 ? 1 : 0;
      const plat = this.platforms[idx];
      const node = this.nodes[idx];

      if (!plat.cadenceLocked) {
        this.combo = 0;
        this.lastSyncedPlatform = null;
        this.resourceEnergy = Math.max(10, this.resourceEnergy - 12);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.emit("feedback", {
          kind: "warn",
          message: `Slide Weight ${plat.id} into Platform ${plat.id}'s target band first!`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.inBeatWindow) {
        this.combo = 0;
        this.lastSyncedPlatform = null;
        this.resourceEnergy = Math.max(10, this.resourceEnergy - 12);
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} OFF BEAT!`,
          xNorm: 0.5,
          yNorm: plat.id === 1 ? 0.16 : 0.30,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `Platform ${plat.id} off-beat! Trigger when it crosses the center gate.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.resourceEnergy = Math.min(100, this.resourceEnergy + 12);
      this.cameraPulse.impulse = 1.0;

      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round(this.rules.basePoints * mult);
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches3) {
        this.objectives.p1Matches3 = true;
        this.emit("objective", { key: "p1Matches3" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches3) {
        this.objectives.p2Matches3 = true;
        this.emit("objective", { key: "p2Matches3" });
      }
      if (this.lastSyncedPlatform !== null && this.lastSyncedPlatform !== plat.id && !this.objectives.consecutiveBoth) {
        this.objectives.consecutiveBoth = true;
        this.emit("objective", { key: "consecutiveBoth" });
      }
      this.lastSyncedPlatform = plat.id;

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const multLabel = mult > 1 ? ` (×${mult.toFixed(1)})` : "";
      this.floatingTexts.push({
        text: `P${plat.id} +${points}${multLabel}`,
        xNorm: 0.5,
        yNorm: plat.id === 1 ? 0.15 : 0.29,
        life: 1,
        color: plat.id === 1 ? "#38bdf8" : "#2dd4bf"
      });

      this.emit("feedback", {
        kind: "success",
        message: `Platform ${plat.id} synced! +${points} pts${multLabel}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches3 &&
        this.objectives.p2Matches3 &&
        this.objectives.consecutiveBoth;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        if (this.matchesCompleted >= this.rules.requiredMatches) {
          this.emit("feedback", {
            kind: "warn",
            message: "Almost there! Finish remaining P1/P2 (3 each) or consecutive P1↔P2 objective."
          });
        }
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    queueTempoShift(nextMode, warningMsg) {
      if (this.tempo.pendingMode === nextMode) return;
      this.tempo.pendingMode = nextMode;
      this.tempo.warningTimer = this.rules.tempoWarningDuration;
      this.tempo.warningMessage = warningMsg;
      this.sound.playTempoWarning();
      this.effects.push({ type: "tempoWarn", life: 1, maxLife: 0.85, target: 0 });
      this.emit("feedback", { kind: "warn", message: warningMsg });
    }

    applyTempoShift() {
      const pending = this.tempo.pendingMode;
      this.tempo.pendingMode = null;
      this.tempo.warningTimer = 0;
      this.tempo.warningMessage = "";

      if (pending === "fast") {
        this.tempo.mode = "fast";
        this.platforms[0].stageIndex = 0;
        this.platforms[1].stageIndex = 0;
        this.evaluateAlignment(false);
        this.emit("feedback", { kind: "success", message: "FAST TEMPO ACTIVE — Sync Platform 2 (3×)!" });
      } else if (pending === "alternating") {
        this.tempo.mode = "alternating";
        this.tempo.alternatingTimer = 0;
        this.platforms[0].stageIndex = 0;
        this.platforms[1].stageIndex = 0;
        this.evaluateAlignment(false);
        this.emit("feedback", { kind: "success", message: "ALTERNATING TEMPO ACTIVE — Dynamic speed shifts!" });
      } else if (pending === "swap") {
        this.platforms[0].stageIndex += 1;
        this.platforms[1].stageIndex += 1;
        this.evaluateAlignment(false);
        this.emit("feedback", { kind: "warn", message: "TEMPO SWAPPED — Readjust weights!" });
      }

      this.effects.push({ type: "beatRing", life: 1, maxLife: 0.75, target: 1 });
      this.effects.push({ type: "beatRing", life: 1, maxLife: 0.75, target: 2 });
      this.emit("stateChange", this.getSnapshot());
    }

    triggerTempoSync(platformId) {
      const idx = platformId === 2 ? 1 : 0;
      const plat = this.platforms[idx];
      const node = this.nodes[idx];

      if (!plat.cadenceLocked) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.lastAccuracyPct = 0;
        this.resourceEnergy = Math.max(0, this.resourceEnergy - 15);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.emit("feedback", {
          kind: "warn",
          message: `Weight ${plat.id} not aligned! Match Platform ${plat.id}'s target band.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.inBeatWindow) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.lastAccuracyPct = 0;
        this.resourceEnergy = Math.max(0, this.resourceEnergy - 15);
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} OFF BEAT!`,
          xNorm: 0.5,
          yNorm: plat.id === 1 ? 0.16 : 0.30,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `Incorrect timing on Platform ${plat.id}! Combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const precision = clamp(1 - plat.beatDist / this.rules.beatWindowHalfWidth, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.resourceEnergy = Math.min(100, this.resourceEnergy + 12);
      this.cameraPulse.impulse = 1.0;

      const accuracyBonus =
        hitAccPct >= 82
          ? this.rules.accuracyPerfectBonus
          : hitAccPct >= 68
            ? this.rules.accuracyGreatBonus
            : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + accuracyBonus) * mult);
      this.score += points;

      if (this.tempo.mode === "normal" && plat.id === 1) {
        this.tempo.p1NormalMatches += 1;
        if (this.tempo.p1NormalMatches >= this.rules.requiredP1Normal && !this.objectives.p1Normal3) {
          this.objectives.p1Normal3 = true;
          this.emit("objective", { key: "p1Normal3" });
          this.queueTempoShift("fast", "⚠ TEMPO SHIFT INCOMING — FAST TEMPO!");
        }
      } else if (this.tempo.mode === "fast" && plat.id === 2) {
        this.tempo.p2FastMatches += 1;
        if (this.tempo.p2FastMatches >= this.rules.requiredP2Fast && !this.objectives.p2Fast3) {
          this.objectives.p2Fast3 = true;
          this.emit("objective", { key: "p2Fast3" });
          this.queueTempoShift("alternating", "⚠ TEMPO SHIFT INCOMING — ALTERNATING TEMPO!");
        }
      } else if (this.tempo.mode === "alternating") {
        this.tempo.alternatingMatches += 1;
        if (this.tempo.alternatingMatches >= this.rules.requiredAlternating && !this.objectives.alternating4) {
          this.objectives.alternating4 = true;
          this.emit("objective", { key: "alternating4" });
        }
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const accTag = hitAccPct >= 82 ? "PERFECT" : hitAccPct >= 68 ? "GREAT" : "SYNC";
      this.floatingTexts.push({
        text: `${accTag} +${points} (${hitAccPct}%)`,
        xNorm: 0.5,
        yNorm: plat.id === 1 ? 0.15 : 0.29,
        life: 1,
        color: hitAccPct >= 82 ? "#fbbf24" : plat.id === 1 ? "#38bdf8" : "#2dd4bf"
      });

      if (!this.tempo.pendingMode) {
        this.emit("feedback", {
          kind: "success",
          message: `P${plat.id} ${accTag}! +${points} pts · ${hitAccPct}% Accuracy`
        });
      }

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Normal3 &&
        this.objectives.p2Fast3 &&
        this.objectives.alternating4;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
        if (this.matchesCompleted >= this.rules.requiredMatches && !this.tempo.pendingMode) {
          this.emit("feedback", {
            kind: "warn",
            message: "Complete remaining tempo objective to finish Phase 3!"
          });
        }
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    triggerObstacleSync(platformId) {
      const idx = platformId === 2 ? 1 : 0;
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const mb = this.obstacles.movingBarrier;
      const db = this.obstacles.depthBarrier;

      // Temporary gameplay penalty cooldown after obstacle collision
      if (plat.penaltyTimer > 0) {
        this.sound.playWarning();
        this.emit("feedback", {
          kind: "warn",
          message: `Platform ${plat.id} recovering from barrier collision (${plat.penaltyTimer.toFixed(1)}s)!`
        });
        return false;
      }

      // Obstacle A collision check on Platform 2 when Moving Barrier blocks center gate / overlaps platform
      if (plat.id === 2 && mb.state === "active" && mb.colliding) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 15);
        plat.penaltyTimer = this.rules.collisionPenaltyDuration;
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.7, target: 2 });
        this.floatingTexts.push({
          text: "BARRIER COLLISION!",
          xNorm: 0.5,
          yNorm: 0.29,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: "⛔ Obstacle collision! Wait for Moving Barrier to clear P2 gate."
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.cadenceLocked) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.emit("feedback", {
          kind: "warn",
          message: `Slide Weight ${plat.id} into Platform ${plat.id}'s target band!`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.inBeatWindow) {
        this.combo = 0;
        this.accuracySamples.push(0);
        const drain = db.state === "active" ? 14 : 10;
        this.ballastEnergy = Math.max(0, this.ballastEnergy - drain);
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} OFF BEAT!`,
          xNorm: 0.5,
          yNorm: plat.id === 1 ? 0.16 : 0.30,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `Timing off on P${plat.id}! Ballast -${drain}% & combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      // Accurate synchronization match!
      const precision = clamp(1 - plat.beatDist / this.rules.beatWindowHalfWidth, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.cameraPulse.impulse = 1.0;

      let breachBonus = 0;
      let ballastGain = 10;
      if (db.state === "active") {
        db.state = "idle";
        db.timer = 14.0;
        db.clearedCount += 1;
        breachBonus = this.rules.barrierBreachBonus;
        ballastGain = 16;
        this.effects.push({ type: "depthBreach", life: 1, maxLife: 0.9, target: 0 });
        if (db.clearedCount >= this.rules.requiredDepthBarriers && !this.objectives.depthBarriers2) {
          this.objectives.depthBarriers2 = true;
          this.emit("objective", { key: "depthBarriers2" });
        }
      }

      this.ballastEnergy = Math.min(100, this.ballastEnergy + ballastGain);

      const accuracyBonus =
        hitAccPct >= 82
          ? this.rules.accuracyPerfectBonus
          : hitAccPct >= 68
            ? this.rules.accuracyGreatBonus
            : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + accuracyBonus + breachBonus) * mult);
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches3) {
        this.objectives.p1Matches3 = true;
        this.emit("objective", { key: "p1Matches3" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Clean3) {
        this.objectives.p2Clean3 = true;
        this.emit("objective", { key: "p2Clean3" });
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = breachBonus > 0 ? "BREACH!" : hitAccPct >= 82 ? "PERFECT" : "SYNC";
      this.floatingTexts.push({
        text: `${tag} +${points}`,
        xNorm: 0.5,
        yNorm: plat.id === 1 ? 0.15 : 0.29,
        life: 1,
        color: breachBonus > 0 ? "#e879f9" : hitAccPct >= 82 ? "#fbbf24" : "#34d399"
      });

      this.emit("feedback", {
        kind: "success",
        message:
          breachBonus > 0
            ? `Depth Barrier breached! +${points} pts · Ballast +${ballastGain}%`
            : `P${plat.id} ${tag}! +${points} pts · ${hitAccPct}% Accuracy`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches3 &&
        this.objectives.p2Clean3 &&
        this.objectives.depthBarriers2;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
        const nextStage = this.getCurrentStage(plat.id);
        if (nextStage.rotating) {
          this.sound.playTempoWarning();
          this.emit("feedback", {
            kind: "warn",
            message: `⚠ P${plat.id} entered ROTATING mode — timing shifted!`
          });
        }
        if (this.matchesCompleted >= this.rules.requiredMatches) {
          this.emit("feedback", {
            kind: "warn",
            message: "Finish remaining P1/P2 (3×) or Depth Barrier (2×) objectives!"
          });
        }
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    triggerQuantumSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);
      const q = this.quantum;

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        this.tripleSeq.currentSet = [];
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        q.stabilityPct = Math.max(15, q.stabilityPct - 6);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `Q${plat.id} MISS!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: !plat.cadenceLocked
            ? `Balance W${plat.id} for Quantum Platform ${plat.id}!`
            : `Off-beat on Q${plat.id}! Stability & combo dropped.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const unstableFactor = q.unstableTimer > 0 ? 0.88 : 1.0;
      const hitAccPct = Math.round((55 + 45 * precision) * unstableFactor);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      q.stabilityPct = Math.min(100, q.stabilityPct + 8);
      q.state = "stabilization";
      this.cameraPulse.impulse = 1.0;

      if (q.stabilityPct >= this.rules.requiredStability && !this.objectives.stability80) {
        this.objectives.stability80 = true;
        this.emit("objective", { key: "stability80" });
      }

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches4) {
        this.objectives.p1Matches4 = true;
        this.emit("objective", { key: "p1Matches4" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches4) {
        this.objectives.p2Matches4 = true;
        this.emit("objective", { key: "p2Matches4" });
      }
      if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches4) {
        this.objectives.p3Matches4 = true;
        this.emit("objective", { key: "p3Matches4" });
      }

      if (!this.tripleSeq.currentSet.includes(plat.id)) {
        this.tripleSeq.currentSet.push(plat.id);
      } else {
        this.tripleSeq.currentSet = [plat.id];
      }
      let seqBonus = 0;
      let seqTag = "";
      if (this.tripleSeq.currentSet.length === 3) {
        this.tripleSeq.sequencesCompleted += 1;
        this.tripleSeq.currentSet = [];
        seqBonus = this.rules.tripleSeqBonus;
        seqTag = ` · TRIPLE +${seqBonus}!`;
        if (this.tripleSeq.sequencesCompleted >= this.rules.requiredSequences && !this.objectives.sequences4) {
          this.objectives.sequences4 = true;
          this.emit("objective", { key: "sequences4" });
        }
      }

      let echoBonus = 0;
      let echoTag = "";
      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        this.objectives = {
          p1Matches5: false,
          p2Matches5: false,
          p3Matches5: false,
          reactor4: false,
          echoes8: false,
          sequences4: false,
          stability75: false
        };
      } else if (this.isEchoMode()) {
        const echoRes = this.resolveEchoOnSync(plat.id);
        echoBonus = echoRes.bonus;
        echoTag = echoRes.tag;
        this.scheduleEchoPulse(plat.id);
        if (this.matchesCompleted >= this.rules.requiredMatches && !this.objectives.matches18) {
          this.objectives.matches18 = true;
          this.emit("objective", { key: "matches18" });
        }
        if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability75) {
          this.objectives.stability75 = true;
          this.emit("objective", { key: "stability75" });
        }
      }

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult) + seqBonus + echoBonus;
      this.score += points;

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "STABILIZED";
      this.floatingTexts.push({
        text: `Q${plat.id} ${tag} +${points}${seqTag}${echoTag}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: seqBonus > 0 ? "#a78bfa" : echoBonus > 0 ? "#38bdf8" : isPerfect ? "#fbbf24" : "#22d3ee"
      });

      this.emit("feedback", {
        kind: "success",
        message: `Q${plat.id} ${tag}! +${points} pts${seqTag}${echoTag}`
      });

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches5) {
          this.objectives.p1Matches5 = true;
          this.emit("objective", { key: "p1Matches5" });
        }
        if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches5) {
          this.objectives.p2Matches5 = true;
          this.emit("objective", { key: "p2Matches5" });
        }
        if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches5) {
          this.objectives.p3Matches5 = true;
          this.emit("objective", { key: "p3Matches5" });
        }
        if (this.echo.echoesManaged >= this.rules.requiredEchoes && !this.objectives.echoes8) {
          this.objectives.echoes8 = true;
          this.emit("objective", { key: "echoes8" });
        }
      }

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        if (this.matchesCompleted >= this.rules.requiredMatches && !this.objectives.matches20) {
          this.objectives.matches20 = true;
          this.emit("objective", { key: "matches20" });
        }
        if (this.echo.echoesManaged >= this.rules.requiredEchoes && !this.objectives.echoes10) {
          this.objectives.echoes10 = true;
          this.emit("objective", { key: "echoes10" });
        }
        if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability80) {
          this.objectives.stability80 = true;
          this.emit("objective", { key: "stability80" });
        }
      }

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.core.energy = Math.min(100, this.core.energy + 6);
        if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.chamber1) {
          this.objectives.chamber1 = true;
          this.core.chambersActivated += 1;
          this.emit("objective", { key: "chamber1" });
        }
        if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.chamber2) {
          this.objectives.chamber2 = true;
          this.core.chambersActivated += 1;
          this.emit("objective", { key: "chamber2" });
        }
        if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.chamber3) {
          this.objectives.chamber3 = true;
          this.core.chambersActivated += 1;
          this.emit("objective", { key: "chamber3" });
        }
        if (this.echo.echoesManaged >= this.rules.requiredEchoes && !this.objectives.echoes8) {
          this.objectives.echoes8 = true;
          this.emit("objective", { key: "echoes8" });
        }
        if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability85) {
          this.objectives.stability85 = true;
          this.emit("objective", { key: "stability85" });
        }
        if (
          this.objectives.chamber1 &&
          this.objectives.chamber2 &&
          this.objectives.chamber3 &&
          this.objectives.sequences5 &&
          this.objectives.echoes8 &&
          this.objectives.stability85 &&
          !this.objectives.coreActivation
        ) {
          this.objectives.coreActivation = true;
          this.core.coreActivated = true;
          this.core.energy = 100;
          this.core.state = "full_resonance";
          this.score += this.rules.coreActivationBonus || 500;
          this.emit("objective", { key: "coreActivation" });
        }
      }

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.guardian.energy = Math.min(100, this.guardian.energy + 5);
        if (this.guardian.activePulseTimer > 0) {
          this.guardian.pulsesAdapted += 1;
          this.score += this.rules.guardianBonus || 140;
          if (this.guardian.pulsesAdapted >= this.rules.requiredGuardianPulses && !this.objectives.guardian8) {
            this.objectives.guardian8 = true;
            this.emit("objective", { key: "guardian8" });
          }
        }
        if (this.matchesCompleted >= this.rules.requiredMatches && !this.objectives.matches18) {
          this.objectives.matches18 = true;
          this.emit("objective", { key: "matches18" });
        }
        if (this.tripleSeq.sequencesCompleted >= this.rules.requiredSequences && !this.objectives.sequences6) {
          this.objectives.sequences6 = true;
          this.emit("objective", { key: "sequences6" });
        }
        if (this.core.chambersActivated >= 3 && !this.objectives.chambers3) {
          this.objectives.chambers3 = true;
          this.emit("objective", { key: "chambers3" });
        }
      }

      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.chamber1) {
          this.objectives.chamber1 = true;
          this.emit("objective", { key: "chamber1" });
        }
        if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.chamber2) {
          this.objectives.chamber2 = true;
          this.emit("objective", { key: "chamber2" });
        }
        if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.chamber3) {
          this.objectives.chamber3 = true;
          this.emit("objective", { key: "chamber3" });
        }
        if (this.echo.echoesManaged >= this.rules.requiredEchoes && !this.objectives.echoes10) {
          this.objectives.echoes10 = true;
          this.emit("objective", { key: "echoes10" });
        }
        if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability85) {
          this.objectives.stability85 = true;
          this.emit("objective", { key: "stability85" });
        }
        if (
          this.objectives.chamber1 &&
          this.objectives.chamber2 &&
          this.objectives.chamber3 &&
          this.objectives.echoes10 &&
          this.objectives.sequences5 &&
          this.objectives.overload4 &&
          this.objectives.stability85 &&
          !this.objectives.ultimateSeq
        ) {
          this.objectives.ultimateSeq = true;
          this.emit("objective", { key: "ultimateSeq" });
        }
      }

      if (this.isFinaleMode()) {
        if (this.matchesCompleted >= 4 && !this.objectives.sysQuantum) {
          this.objectives.sysQuantum = true;
          this.finale.systemsStabilized += 1;
          this.emit("objective", { key: "sysQuantum" });
        }
        if (this.echo.echoesManaged >= this.rules.requiredEchoes && !this.objectives.sysEcho) {
          this.objectives.sysEcho = true;
          this.finale.systemsStabilized += 1;
          this.emit("objective", { key: "sysEcho" });
        }
        if (this.matchesCompleted >= 12 && !this.objectives.sysMagnetic) {
          this.objectives.sysMagnetic = true;
          this.finale.systemsStabilized += 1;
          this.emit("objective", { key: "sysMagnetic" });
        }
        if (this.tripleSeq.sequencesCompleted >= this.rules.requiredSequences && !this.objectives.sysAbyssal) {
          this.objectives.sysAbyssal = true;
          this.finale.systemsStabilized += 1;
          this.emit("objective", { key: "sysAbyssal" });
        }
        if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability90) {
          this.objectives.stability90 = true;
          this.emit("objective", { key: "stability90" });
        }
        this.finale.bossProgress = Math.min(100, Math.round((this.finale.systemsStabilized / 5) * 100));
      }

      const allComplete = this.isFinaleMode()
        ? this.objectives.sysQuantum &&
          this.objectives.sysEcho &&
          this.objectives.sysMagnetic &&
          this.objectives.sysChrono &&
          this.objectives.sysAbyssal &&
          this.objectives.stability90
        : this.isCollapseMode()
        ? this.objectives.chamber1 &&
          this.objectives.chamber2 &&
          this.objectives.chamber3 &&
          this.objectives.echoes10 &&
          this.objectives.sequences5 &&
          this.objectives.overload4 &&
          this.objectives.stability85 &&
          this.objectives.ultimateSeq
        : this.isGuardianMode()
        ? this.objectives.matches18 &&
          this.objectives.sequences6 &&
          this.objectives.guardian8 &&
          this.objectives.chambers3 &&
          this.objectives.stability85
        : this.isCoreMode()
        ? this.objectives.chamber1 &&
          this.objectives.chamber2 &&
          this.objectives.chamber3 &&
          this.objectives.sequences5 &&
          this.objectives.echoes8 &&
          this.objectives.stability85 &&
          this.objectives.coreActivation
        : this.isTimeLoopMode()
        ? this.objectives.matches20 &&
          this.objectives.sequences5 &&
          this.objectives.echoes10 &&
          this.objectives.reactor5 &&
          this.objectives.stability80
        : this.isChronoMode()
        ? this.objectives.p1Matches5 &&
          this.objectives.p2Matches5 &&
          this.objectives.p3Matches5 &&
          this.objectives.reactor4 &&
          this.objectives.echoes8 &&
          this.objectives.sequences4 &&
          this.objectives.stability75
        : this.isEchoMode()
          ? this.objectives.matches18 &&
            this.objectives.sequences4 &&
            this.objectives.echoes6 &&
            this.objectives.consecutiveEcho3 &&
            this.objectives.stability75
          : this.objectives.p1Matches4 &&
            this.objectives.p2Matches4 &&
            this.objectives.p3Matches4 &&
            this.objectives.sequences4 &&
            this.objectives.stability80;

      if (allComplete) {
        this.state = "completing";
        this.completingTimer = 0.85;
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    scheduleEchoPulse(platformId) {
      const e = this.echo;
      // Progressive delay: starts spacious (4.2s), gradually tightens to 2.6s
      const progressFactor = Math.min(1, this.matchesCompleted / 14);
      const delayTotal = Number((4.2 - progressFactor * 1.6).toFixed(2));
      // Prevent duplicate active pulse for the same platform if one is already very close
      const hasClose = e.pulses.some((p) => p.platformId === platformId && p.remaining > delayTotal - 0.6);
      if (hasClose) return;
      e.pulses.push({
        id: e.nextId++,
        platformId,
        delayTotal,
        remaining: delayTotal,
        activeWindow: false,
        resolved: false
      });
    }

    resolveEchoOnSync(platformId) {
      const e = this.echo;
      const idx = e.pulses.findIndex((p) => !p.resolved && p.platformId === platformId && p.activeWindow);
      if (idx >= 0) {
        e.pulses[idx].resolved = true;
        e.echoesManaged += 1;
        e.consecutiveEchoSyncs += 1;
        if (e.consecutiveEchoSyncs > e.maxConsecutiveEchoSyncs) {
          e.maxConsecutiveEchoSyncs = e.consecutiveEchoSyncs;
        }
        if (e.echoesManaged >= this.rules.requiredEchoes && !this.objectives.echoes6) {
          this.objectives.echoes6 = true;
          this.emit("objective", { key: "echoes6" });
        }
        if (e.maxConsecutiveEchoSyncs >= this.rules.requiredConsecutiveEchoSyncs && !this.objectives.consecutiveEcho3) {
          this.objectives.consecutiveEcho3 = true;
          this.emit("objective", { key: "consecutiveEcho3" });
        }
        const bonus = this.rules.echoBonus || 120;
        return { bonus, tag: ` · ECHO +${bonus}!` };
      }
      return { bonus: 0, tag: "" };
    }

    updateEchoSystem(dt) {
      const e = this.echo;
      for (let i = e.pulses.length - 1; i >= 0; i--) {
        const p = e.pulses[i];
        if (p.resolved) {
          e.pulses.splice(i, 1);
          continue;
        }
        p.remaining -= dt;
        // Echo return window: [-0.45s, +0.95s] around 0
        p.activeWindow = p.remaining <= 0.95 && p.remaining >= -0.45;
        if (p.remaining < -0.45) {
          p.resolved = true;
          e.missedEchoes += 1;
          e.consecutiveEchoSyncs = 0;
          this.quantum.stabilityPct = Math.max(0, this.quantum.stabilityPct - 3);
          this.floatingTexts.push({
            text: `ECHO P${p.platformId} MISSED`,
            xNorm: 0.5,
            yNorm: 0.24,
            life: 0.9,
            color: "#fb7185"
          });
          e.pulses.splice(i, 1);
        }
      }
      if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability75) {
        this.objectives.stability75 = true;
        this.emit("objective", { key: "stability75" });
      }
    }

    stabilizeReactor() {
      if (this.state !== "playing" || !this.isChronoMode()) return false;
      if (this.ballastEnergy < 10) {
        this.sound.playWarning();
        this.emit("feedback", { kind: "warn", message: "Low Ballast Energy! Sync platforms to recharge." });
        return false;
      }
      const r = this.reactor;
      this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
      r.energy = Math.max(15, r.energy - 38);
      r.state = "normal";
      r.warningTimer = 0;
      r.overloadTimer = 0;
      r.stabilizations += 1;
      const bonus = this.rules.reactorStabilizeBonus || 200;
      this.score += bonus;
      this.quantum.stabilityPct = Math.min(100, this.quantum.stabilityPct + 12);
      if (r.stabilizations >= this.rules.requiredReactorStabilizations && !this.objectives.reactor4 && !this.isTimeLoopMode()) {
        this.objectives.reactor4 = true;
        this.emit("objective", { key: "reactor4" });
      }
      if (this.isFinaleMode() && r.stabilizations >= this.rules.requiredReactorStabilizations && !this.objectives.sysChrono) {
        this.objectives.sysChrono = true;
        this.finale.systemsStabilized += 1;
        this.finale.bossProgress = Math.min(100, Math.round((this.finale.systemsStabilized / 5) * 100));
        this.emit("objective", { key: "sysChrono" });
      }
      if (this.isCollapseMode() && r.stabilizations >= this.rules.requiredReactorStabilizations && !this.objectives.overload4) {
        this.objectives.overload4 = true;
        this.emit("objective", { key: "overload4" });
      }
      if (this.isTimeLoopMode() && r.stabilizations >= this.rules.requiredReactorStabilizations && !this.objectives.reactor5) {
        this.objectives.reactor5 = true;
        this.emit("objective", { key: "reactor5" });
      }
      this.sound.playLockAcquire();
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.75, target: 2 });
      this.emit("feedback", { kind: "success", message: `✓ Chrono Reactor Stabilized! +${bonus} pts` });
      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    updateGuardianSystem(dt) {
      const g = this.guardian;
      if (g.activePulseTimer > 0) {
        g.activePulseTimer = Math.max(0, g.activePulseTimer - dt);
      } else if (g.warningTimer > 0) {
        g.warningTimer = Math.max(0, g.warningTimer - dt);
        if (g.warningTimer <= 0) {
          g.activePulseTimer = 4.5;
          g.pulseTimer = Math.max(6.0, 9.5 - g.pulsesAdapted * 0.35);
          this.sound.playWarning();
          this.floatingTexts.push({
            text: "GUARDIAN PULSE ACTIVE!",
            xNorm: 0.5,
            yNorm: 0.20,
            life: 1.0,
            color: "#a78bfa"
          });
        }
      } else {
        g.pulseTimer -= dt;
        if (g.pulseTimer <= 2.2) {
          g.warningTimer = 2.2;
          this.sound.playWarning();
        }
      }
    }

    updateCoreSystem(dt) {
      const c = this.core;
      if (c.energy >= 80) {
        c.state = "full_resonance";
      } else if (c.energy >= 45) {
        c.state = "awakening";
      } else {
        c.state = "dormant";
      }
      if (this.quantum.stabilityPct >= this.rules.requiredStability && !this.objectives.stability85) {
        this.objectives.stability85 = true;
        this.emit("objective", { key: "stability85" });
      }
    }

    updateTimeLoopSystem(dt) {
      const tl = this.timeloop;
      tl.cycleTimer += dt;
      if (tl.cycleTimer >= tl.cycleDuration) {
        tl.cycleTimer = 0;
        tl.cycle += 1;
        tl.direction *= -1;
        tl.cycleDuration = Math.max(12, 18 - (tl.cycle - 1) * 1.0);
        this.sound.playLockAcquire();
        this.floatingTexts.push({
          text: `TIME LOOP CYCLE ${tl.cycle} (${tl.direction === 1 ? "FORWARD" : "INVERTED"})`,
          xNorm: 0.5,
          yNorm: 0.18,
          life: 1.1,
          color: "#a78bfa"
        });
      }
    }

    updateChronoSystem(dt) {
      const r = this.reactor;
      r.energy = Math.min(100, r.energy + dt * 3.8);
      if (r.energy >= 85) {
        if (r.state !== "overload") {
          r.state = "overload";
          r.overloadTimer = 0;
          this.sound.playWarning();
          this.emit("feedback", { kind: "warn", message: "⚠ CHRONO REACTOR OVERLOAD! Stabilize now!" });
        }
        r.overloadTimer += dt;
        this.quantum.stabilityPct = Math.max(0, this.quantum.stabilityPct - dt * 2.2);
      } else if (r.energy >= 62) {
        if (r.state === "normal") {
          this.sound.playWarning();
        }
        r.state = "warning";
        r.warningTimer = Math.max(0, (85 - r.energy) / 3.8);
      } else {
        r.state = "normal";
        r.warningTimer = 0;
      }
    }

    updateQuantumSystem(dt) {
      const q = this.quantum;
      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }

      // Charging -> Resonance
      const chargeRate = this.cadenceLocked ? 8.0 : 3.5;
      q.energy = clamp(q.energy + chargeRate * dt, 0, 100);
      if (q.unstableTimer > 0) {
        q.unstableTimer = Math.max(0, q.unstableTimer - dt);
      }
      if (q.energy >= 55 && q.state === "charging") {
        q.state = "resonance";
      } else if (q.energy < 55) {
        q.state = "charging";
      }

      if (q.pendingEvent) {
        q.warningTimer -= dt;
        if (q.warningTimer <= 0) {
          q.activeEvent = q.pendingEvent;
          q.pendingEvent = null;
          if (q.activeEvent === "surge") {
            q.energy = Math.min(100, q.energy + 25);
            this.emit("feedback", { kind: "success", message: "⚡ QUANTUM ENERGY SURGE (+25%)" });
          } else if (q.activeEvent === "disruption") {
            this.platforms.forEach((p) => (p.phase += 0.12));
            this.emit("feedback", { kind: "warn", message: "〰 RESONANCE DISRUPTION — Adjust timing!" });
          } else {
            q.unstableTimer = 4.5;
            this.emit("feedback", { kind: "warn", message: "⚠ PLATFORM INSTABILITY — Stabilize with syncs!" });
          }
        }
      } else {
        q.eventTimer += dt;
        if (q.eventTimer >= this.rules.eventInterval - this.rules.eventWarningDuration) {
          q.eventTimer = 0;
          const events = ["surge", "disruption", "instability"];
          q.pendingEvent = events[Math.floor(Math.random() * events.length)];
          q.warningTimer = this.rules.eventWarningDuration;
          this.sound.playTempoWarning();
          this.effects.push({ type: "tempoWarn", life: 1, maxLife: 0.85, target: 0 });
          this.emit("feedback", {
            kind: "warn",
            message: `⚠ QUANTUM ${q.pendingEvent.toUpperCase()} INCOMING!`
          });
        }
      }

      if (q.stabilityPct >= this.rules.requiredStability && !this.objectives.stability80) {
        this.objectives.stability80 = true;
        this.emit("objective", { key: "stability80" });
      }
    }

    triggerFinale3Sync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);
      const eg = this.hazards.energyGate;
      const rb = this.hazards.rotatingBarrier;

      if (plat.penaltyTimer > 0) {
        this.sound.playWarning();
        this.emit("feedback", {
          kind: "warn",
          message: `P${plat.id} recovering from hazard (${plat.penaltyTimer.toFixed(1)}s)!`
        });
        return false;
      }

      const hitEnergyGate = eg.state === "active" && eg.targetPlat === plat.id;
      const hitRotor = plat.id === 3 && rb.restricting;
      if (hitEnergyGate || hitRotor) {
        this.hazards.collisionCount += 1;
        this.hazards.hazardFreeStreak = 0;
        this.magnetic.magStreak = 0;
        this.tripleSeq.currentSet = [];
        this.combo = 0;
        this.score = Math.max(0, this.score - this.rules.missPenalty);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 12);
        plat.penaltyTimer = this.rules.slowdownPenaltyDuration;
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.7, target: plat.id });
        this.floatingTexts.push({
          text: `HAZARD! -${this.rules.missPenalty}`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `⛔ Hazard collision on P${plat.id}! -${this.rules.missPenalty} pts & slowdown.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        this.tripleSeq.currentSet = [];
        this.hazards.hazardFreeStreak = 0;
        this.magnetic.magStreak = 0;
        this.score = Math.max(0, this.score - this.rules.missPenalty);
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        this.pressure.stabilityPct = Math.max(0, this.pressure.stabilityPct - 6);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `MISS -${this.rules.missPenalty}`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `Missed P${plat.id}! -${this.rules.missPenalty} pts & combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.pressure.stabilityPct = Math.min(100, this.pressure.stabilityPct + 6);
      this.objectives.pressureStable = this.pressure.stabilityPct >= 50;
      this.cameraPulse.impulse = 1.0;

      // Triple sequence tracking
      if (!this.tripleSeq.currentSet.includes(plat.id)) {
        this.tripleSeq.currentSet.push(plat.id);
      } else {
        this.tripleSeq.currentSet = [plat.id];
      }
      let bonusSum = 0;
      if (this.tripleSeq.currentSet.length === 3) {
        this.tripleSeq.sequencesCompleted += 1;
        this.tripleSeq.currentSet = [];
        bonusSum += this.rules.seqBonus;
        if (this.tripleSeq.sequencesCompleted >= this.rules.requiredSequences && !this.objectives.sequences4) {
          this.objectives.sequences4 = true;
          this.emit("objective", { key: "sequences4" });
        }
      }

      // Hazard-free sequence tracking
      this.hazards.hazardFreeStreak += 1;
      if (this.hazards.hazardFreeStreak >= 3) {
        this.hazards.hazardFreeStreak = 0;
        this.hazards.hazardFreeSequences += 1;
        bonusSum += this.rules.seqBonus;
        if (this.hazards.hazardFreeSequences >= this.rules.requiredHazardFreeSeq && !this.objectives.hazardFree3) {
          this.objectives.hazardFree3 = true;
          this.emit("objective", { key: "hazardFree3" });
        }
      }

      // Magnetic sequence tracking
      this.magnetic.magStreak += 1;
      if (this.magnetic.magStreak >= 3) {
        this.magnetic.magStreak = 0;
        this.magnetic.magSequences += 1;
        bonusSum += this.rules.seqBonus;
        if (this.magnetic.magSequences >= this.rules.requiredMagSeq && !this.objectives.magSeq3) {
          this.objectives.magSeq3 = true;
          this.emit("objective", { key: "magSeq3" });
        }
      }

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult) + bonusSum;
      this.score += points;

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "GOOD";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag} +${points}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: bonusSum > 0 ? "#fbbf24" : "#34d399"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts${bonusSum > 0 ? ` (+${bonusSum} Sequence Bonus!)` : ""}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.sequences4 &&
        this.objectives.hazardFree3 &&
        this.objectives.magSeq3;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    togglePolarity() {
      if (this.state !== "playing" || !this.isMagneticMode()) return false;
      this.magnetic.playerPolarity = this.magnetic.playerPolarity === 1 ? -1 : 1;
      this.sound.playLockAcquire();
      this.emit("feedback", {
        kind: "success",
        message:
          this.magnetic.playerPolarity === 1
            ? "⚡ Polarity switched to + POSITIVE"
            : "⚡ Polarity switched to - NEGATIVE"
      });
      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    triggerMagneticSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);
      const mag = this.magnetic;

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        mag.magStreak = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} MISS!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: !plat.cadenceLocked
            ? `Align W${plat.id} for Platform ${plat.id} magnetic field!`
            : `Off-beat on P${plat.id}! Magnetic streak reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const interferenceFactor = mag.zone === "fluctuating" ? 0.92 : 1.0;
      const hitAccPct = Math.round((55 + 45 * precision) * interferenceFactor);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.cameraPulse.impulse = 1.0;

      // Objective 1, 2, 3 tracking
      if (plat.id === 1 && mag.playerPolarity === 1) {
        mag.p1PosMatches += 1;
        if (mag.p1PosMatches >= this.rules.requiredP1Matches && !this.objectives.p1Pos4) {
          this.objectives.p1Pos4 = true;
          this.emit("objective", { key: "p1Pos4" });
        }
      } else if (plat.id === 2 && mag.playerPolarity === -1) {
        mag.p2NegMatches += 1;
        if (mag.p2NegMatches >= this.rules.requiredP2Matches && !this.objectives.p2Neg4) {
          this.objectives.p2Neg4 = true;
          this.emit("objective", { key: "p2Neg4" });
        }
      } else if (plat.id === 3) {
        mag.p3FluxMatches += 1;
        if (mag.p3FluxMatches >= this.rules.requiredP3Matches && !this.objectives.p3Flux4) {
          this.objectives.p3Flux4 = true;
          this.emit("objective", { key: "p3Flux4" });
        }
      }

      // Magnetic stabilization sequence (every 3 matches)
      mag.magStreak += 1;
      let seqBonus = 0;
      let seqTag = "";
      if (mag.magStreak >= 3) {
        mag.magStreak = 0;
        mag.magSequences += 1;
        seqBonus = this.rules.magSeqBonus;
        seqTag = ` · MAG SEQ +${seqBonus}!`;
        if (mag.magSequences >= this.rules.requiredMagSeq && !this.objectives.magSeq3) {
          this.objectives.magSeq3 = true;
          this.emit("objective", { key: "magSeq3" });
        }
      }

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult) + seqBonus;
      this.score += points;

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "GOOD";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag} +${points}${seqTag}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: seqBonus > 0 ? "#a78bfa" : isPerfect ? "#fbbf24" : "#38bdf8"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts${seqTag}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Pos4 &&
        this.objectives.p2Neg4 &&
        this.objectives.p3Flux4 &&
        this.objectives.magSeq3;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    updateMagneticSystem(dt) {
      const mag = this.magnetic;
      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }

      if (mag.pendingZone) {
        mag.warningTimer -= dt;
        if (mag.warningTimer <= 0) {
          mag.zone = mag.pendingZone;
          mag.pendingZone = null;
          mag.fieldPolarity = mag.zone === "negative" ? -1 : 1;
          this.emit("feedback", {
            kind: "warn",
            message: `⚡ MAGNETIC ZONE: ${mag.zone.toUpperCase()} FIELD ACTIVE!`
          });
        }
      } else {
        mag.switchTimer += dt;
        if (mag.switchTimer >= this.rules.fieldSwitchInterval - this.rules.fieldWarningDuration) {
          mag.switchTimer = 0;
          const order = ["positive", "negative", "fluctuating"];
          mag.pendingZone = order[(order.indexOf(mag.zone) + 1) % order.length];
          mag.warningTimer = this.rules.fieldWarningDuration;
          this.sound.playTempoWarning();
          this.effects.push({ type: "tempoWarn", life: 1, maxLife: 0.85, target: 0 });
          this.emit("feedback", {
            kind: "warn",
            message: `⚠ POLARITY SHIFT INCOMING — ${mag.pendingZone.toUpperCase()}!`
          });
        }
      }

      if (mag.zone === "fluctuating") {
        mag.fieldPolarity = Math.sin(this.elapsedPlaying * 1.8) >= 0 ? 1 : -1;
      }
    }

    stabilizePressure() {
      if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        return this.stabilizeReactor();
      }
      if (this.state !== "playing" || !this.isPressureMode()) return false;
      if (this.ballastEnergy < 10) {
        this.sound.playWarning();
        this.emit("feedback", { kind: "warn", message: "Low Ballast Energy! Sync platforms to recharge." });
        return false;
      }
      this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
      this.pressure.level += (50 - this.pressure.level) * 0.65;
      this.pressure.activeEvent = null;
      this.pressure.stabilityPct = Math.min(100, this.pressure.stabilityPct + 18);
      this.sound.playLockAcquire();
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.7, target: 2 });
      this.emit("feedback", { kind: "success", message: "✓ Chamber Pressure Stabilized (-10% Ballast)" });
      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    triggerPressureSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        this.pressure.stableStreak = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        this.pressure.stabilityPct = Math.max(0, this.pressure.stabilityPct - 8);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} MISS!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: !plat.cadenceLocked
            ? `Align W${plat.id} for Platform ${plat.id}!`
            : `Off-beat on P${plat.id}! Stability & combo dropped.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.pressure.stabilitySamples.push(Math.round(this.pressure.stabilityPct));
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.pressure.stabilityPct = Math.min(100, this.pressure.stabilityPct + 6);
      this.cameraPulse.impulse = 1.0;

      let stableBonus = 0;
      let stableTag = "";
      if (this.pressure.stabilityPct >= 55) {
        this.pressure.stableStreak += 1;
        if (this.pressure.stableStreak >= 3) {
          this.pressure.stableStreak = 0;
          this.pressure.stableSequences += 1;
          stableBonus = this.rules.stableSeqBonus;
          stableTag = ` · STABLE +${stableBonus}!`;
          if (this.pressure.stableSequences >= this.rules.requiredStableSeq && !this.objectives.stableSeq3) {
            this.objectives.stableSeq3 = true;
            this.emit("objective", { key: "stableSeq3" });
          }
        }
      } else {
        this.pressure.stableStreak = 0;
      }

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult) + stableBonus;
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches4) {
        this.objectives.p1Matches4 = true;
        this.emit("objective", { key: "p1Matches4" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches4) {
        this.objectives.p2Matches4 = true;
        this.emit("objective", { key: "p2Matches4" });
      }
      if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches4) {
        this.objectives.p3Matches4 = true;
        this.emit("objective", { key: "p3Matches4" });
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "GOOD";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag} +${points}${stableTag}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: stableBonus > 0 ? "#34d399" : isPerfect ? "#fbbf24" : "#38bdf8"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts${stableTag}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches4 &&
        this.objectives.p2Matches4 &&
        this.objectives.p3Matches4 &&
        this.objectives.stableSeq3;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    updatePressureSystem(dt) {
      const pr = this.pressure;
      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }

      if (pr.pendingEvent) {
        pr.warningTimer -= dt;
        if (pr.warningTimer <= 0) {
          pr.activeEvent = pr.pendingEvent;
          pr.pendingEvent = null;
          if (pr.activeEvent === "surge") {
            pr.level = clamp(pr.level + 24, 10, 96);
            this.emit("feedback", { kind: "warn", message: "⚡ PRESSURE SURGE! Use STABILIZE if needed." });
          } else if (pr.activeEvent === "drop") {
            pr.level = clamp(pr.level - 22, 10, 96);
            this.emit("feedback", { kind: "warn", message: "⬇ PRESSURE DROP! Pendulum response shifted." });
          } else {
            this.emit("feedback", { kind: "warn", message: "〰 PRESSURE FLUCTUATION ACTIVE!" });
          }
        }
      } else {
        pr.eventTimer += dt;
        if (pr.eventTimer >= this.rules.eventInterval - this.rules.eventWarningDuration) {
          pr.eventTimer = 0;
          const events = ["surge", "drop", "fluctuation"];
          pr.pendingEvent = events[Math.floor(Math.random() * events.length)];
          pr.warningTimer = this.rules.eventWarningDuration;
          this.sound.playTempoWarning();
          this.effects.push({ type: "tempoWarn", life: 1, maxLife: 0.85, target: 0 });
          this.emit("feedback", {
            kind: "warn",
            message: `⚠ PRESSURE ${pr.pendingEvent.toUpperCase()} INCOMING!`
          });
        }
      }

      if (pr.activeEvent === "fluctuation") {
        pr.level = clamp(52 + Math.sin(this.elapsedPlaying * 2.2) * 28, 12, 95);
      }

      if (pr.level <= 35) {
        pr.mode = "low";
        pr.resistance = 1.0;
      } else if (pr.level <= 70) {
        pr.mode = "medium";
        pr.resistance = 0.80;
      } else {
        pr.mode = "high";
        pr.resistance = 0.62;
      }

      if (pr.level < 20 || pr.level > 80) {
        pr.stabilityPct = Math.max(15, pr.stabilityPct - dt * 3.5);
      } else {
        pr.stabilityPct = Math.min(100, pr.stabilityPct + dt * 1.2);
      }
    }

    triggerHazardSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);
      const eg = this.hazards.energyGate;
      const rb = this.hazards.rotatingBarrier;

      if (plat.penaltyTimer > 0) {
        this.sound.playWarning();
        this.emit("feedback", {
          kind: "warn",
          message: `P${plat.id} slowed by hazard collision (${plat.penaltyTimer.toFixed(1)}s)!`
        });
        return false;
      }

      const hitEnergyGate = eg.state === "active" && eg.targetPlat === plat.id;
      const hitRotor = plat.id === 3 && rb.restricting;
      if (hitEnergyGate || hitRotor) {
        this.hazards.collisionCount += 1;
        this.hazards.hazardFreeStreak = 0;
        this.combo = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 12);
        plat.penaltyTimer = this.rules.slowdownPenaltyDuration;
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.7, target: plat.id });
        this.floatingTexts.push({
          text: hitRotor ? "ROTOR COLLISION!" : "GATE COLLISION!",
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: hitRotor
            ? "⛔ Rotating Barrier hit P3! Temporary slowdown & -12% Ballast."
            : `⛔ Energy Gate hit P${plat.id}! Temporary slowdown & -12% Ballast.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        this.hazards.hazardFreeStreak = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} MISS!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: !plat.cadenceLocked
            ? `Adjust W${plat.id} for Platform ${plat.id} current!`
            : `Off-beat on P${plat.id}! Combo & streak reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.cameraPulse.impulse = 1.0;

      this.hazards.hazardFreeStreak += 1;
      let hfBonus = 0;
      let hfTag = "";
      if (this.hazards.hazardFreeStreak >= 3) {
        this.hazards.hazardFreeStreak = 0;
        this.hazards.hazardFreeSequences += 1;
        hfBonus = this.rules.hazardFreeBonus;
        hfTag = ` · HAZARD-FREE +${hfBonus}!`;
        if (this.hazards.hazardFreeSequences >= this.rules.requiredHazardFreeSeq && !this.objectives.hazardFree3) {
          this.objectives.hazardFree3 = true;
          this.emit("objective", { key: "hazardFree3" });
        }
      }

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult) + hfBonus;
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches4) {
        this.objectives.p1Matches4 = true;
        this.emit("objective", { key: "p1Matches4" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches4) {
        this.objectives.p2Matches4 = true;
        this.emit("objective", { key: "p2Matches4" });
      }
      if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches4) {
        this.objectives.p3Matches4 = true;
        this.emit("objective", { key: "p3Matches4" });
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "GOOD";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag} +${points}${hfTag}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: hfBonus > 0 ? "#34d399" : isPerfect ? "#fbbf24" : "#38bdf8"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts${hfTag}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches4 &&
        this.objectives.p2Matches4 &&
        this.objectives.p3Matches4 &&
        this.objectives.hazardFree3;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    updateHazards(dt) {
      this.platforms.forEach((p) => {
        p.penaltyTimer = Math.max(0, p.penaltyTimer - dt);
      });
      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }

      const rb = this.hazards.rotatingBarrier;
      rb.angle += rb.dir * 1.45 * dt;
      rb.restricting = Math.abs(Math.sin(rb.angle)) > 0.72;

      const eg = this.hazards.energyGate;
      eg.timer -= dt;
      if (eg.state === "idle" && eg.timer <= 0) {
        eg.state = "warning";
        eg.timer = 2.0;
        this.sound.playTempoWarning();
        this.emit("feedback", { kind: "warn", message: `⚠ Pulsating Energy Gate charging on P${eg.targetPlat}!` });
      } else if (eg.state === "warning" && eg.timer <= 0) {
        eg.state = "active";
        eg.timer = 4.0;
      } else if (eg.state === "active" && eg.timer <= 0) {
        eg.state = "idle";
        eg.timer = 4.5;
        eg.targetPlat = eg.targetPlat === 1 ? 2 : 1;
      }

      const cw = this.hazards.currentWall;
      cw.phase += 0.22 * dt;
      cw.x = Math.sin(cw.phase * Math.PI * 2);
      cw.dir = Math.cos(cw.phase * Math.PI * 2) >= 0 ? 1 : -1;
      this.current.direction = cw.dir;
      this.current.strength = 0.65;
      this.current.smoothDirection += (cw.dir - this.current.smoothDirection) * Math.min(1, dt * 3.0);
      this.current.smoothStrength += (0.65 - this.current.smoothStrength) * Math.min(1, dt * 3.0);
    }

    triggerMultiTempoSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} MISS!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: !plat.cadenceLocked
            ? `Align W${plat.id} for Platform ${plat.id} (${stage.tempoTag})!`
            : `Off-beat on Platform ${plat.id}! Combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.cameraPulse.impulse = 1.0;

      let simBonus = 0;
      let simTag = "";
      if (
        this.multiTempo.recentSyncPlat !== 0 &&
        this.multiTempo.recentSyncPlat !== plat.id &&
        this.elapsedPlaying - this.multiTempo.recentSyncTime <= this.rules.simultaneousWindowSec
      ) {
        simBonus = this.rules.simultaneousBonus;
        this.multiTempo.simultaneousCount += 1;
        simTag = ` · SIMULTANEOUS +${simBonus}!`;
        if (this.multiTempo.simultaneousCount >= this.rules.requiredSimultaneous && !this.objectives.simultaneous3) {
          this.objectives.simultaneous3 = true;
          this.emit("objective", { key: "simultaneous3" });
        }
      }
      this.multiTempo.recentSyncTime = this.elapsedPlaying;
      this.multiTempo.recentSyncPlat = plat.id;

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult) + simBonus;
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches4) {
        this.objectives.p1Matches4 = true;
        this.emit("objective", { key: "p1Matches4" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches4) {
        this.objectives.p2Matches4 = true;
        this.emit("objective", { key: "p2Matches4" });
      }
      if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches4) {
        this.objectives.p3Matches4 = true;
        this.emit("objective", { key: "p3Matches4" });
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "GOOD";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag} +${points}${simTag}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: simBonus > 0 ? "#e879f9" : isPerfect ? "#fbbf24" : "#34d399"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts${simTag}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches4 &&
        this.objectives.p2Matches4 &&
        this.objectives.p3Matches4 &&
        this.objectives.simultaneous3;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    updateMultiTempoScheduler(dt) {
      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }
      if (this.multiTempo.pendingMode) {
        this.multiTempo.warningTimer -= dt;
        if (this.multiTempo.warningTimer <= 0) {
          const next = this.multiTempo.pendingMode;
          this.multiTempo.pendingMode = null;
          this.multiTempo.warningTimer = 0;
          this.multiTempo.mode = next;
          this.multiTempo.tempoScale = next === "fast" ? 1.22 : next === "medium" ? 1.06 : 0.92;
          this.emit("feedback", { kind: "success", message: `TEMPO SHIFT: ${next.toUpperCase()} MODE ACTIVE!` });
          this.emit("stateChange", this.getSnapshot());
        }
        return;
      }

      this.multiTempo.switchTimer += dt;
      if (this.multiTempo.switchTimer >= this.rules.tempoSwitchInterval - this.rules.tempoWarningDuration) {
        this.multiTempo.switchTimer = 0;
        const order = ["slow", "medium", "fast"];
        const next = order[(order.indexOf(this.multiTempo.mode) + 1) % order.length];
        this.multiTempo.pendingMode = next;
        this.multiTempo.warningTimer = this.rules.tempoWarningDuration;
        this.sound.playTempoWarning();
        this.effects.push({ type: "tempoWarn", life: 1, maxLife: 0.85, target: 0 });
        this.emit("feedback", { kind: "warn", message: `⚠ TEMPO SHIFT INCOMING — ${next.toUpperCase()}!` });
      }
    }

    triggerPrecisionSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const node = this.nodes[idx];
      const stage = this.getCurrentStage(plat.id);

      if (!plat.cadenceLocked || !plat.inBeatWindow) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.balanceSamples.push(node.balancePct);
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} MISS!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: !plat.cadenceLocked
            ? `MISS! Balance Pendulum ${plat.id} (${node.weightTag}) into target range.`
            : `MISS! Off-beat on Platform ${plat.id} — combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const balanceFactor = this.cadenceLocked ? 1.0 : 0.85;
      const hitAccPct = Math.round((55 + 45 * precision) * balanceFactor);
      this.accuracySamples.push(hitAccPct);
      this.balanceSamples.push(this.resonancePct);
      this.lastAccuracyPct = hitAccPct;

      const isPerfect = gateDist <= gateW * 0.48 && this.cadenceLocked;
      if (isPerfect) this.perfectCount += 1;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.cameraPulse.impulse = 1.0;

      const bonus = isPerfect ? this.rules.perfectBonus : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + bonus) * mult);
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches3) {
        this.objectives.p1Matches3 = true;
        this.emit("objective", { key: "p1Matches3" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches3) {
        this.objectives.p2Matches3 = true;
        this.emit("objective", { key: "p2Matches3" });
      }
      if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches3) {
        this.objectives.p3Matches3 = true;
        this.emit("objective", { key: "p3Matches3" });
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = isPerfect ? "PERFECT" : "GOOD";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag}! +${points}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: isPerfect ? "#fbbf24" : "#34d399"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts · ${hitAccPct}% Accuracy`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches3 &&
        this.objectives.p2Matches3 &&
        this.objectives.p3Matches3 &&
        this.objectives.allBalanced;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    triggerTripleSync(platformId) {
      const idx = clamp((platformId || 1) - 1, 0, 2);
      const plat = this.platforms[idx];
      const stage = this.getCurrentStage(plat.id);

      if (!plat.cadenceLocked) {
        this.combo = 0;
        this.tripleSeq.currentSet = [];
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        if (idx < 2) this.nodes[idx].warnFlash = 1;
        else {
          this.nodes[0].warnFlash = 1;
          this.nodes[1].warnFlash = 1;
        }
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.emit("feedback", {
          kind: "warn",
          message:
            plat.id === 3
              ? "Align W1 & W2 combined balance for Platform 3!"
              : `Slide Weight ${plat.id} into Platform ${plat.id}'s target band!`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.inBeatWindow) {
        this.combo = 0;
        this.tripleSeq.currentSet = [];
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} OFF BEAT!`,
          xNorm: 0.5,
          yNorm: 0.14 + idx * 0.08,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `Off-beat on Platform ${plat.id}! Sequence & combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const gateW = stage.gateWidth || 0.30;
      const precision = clamp(1 - gateDist / gateW, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.cameraPulse.impulse = 1.0;

      const accuracyBonus =
        hitAccPct >= 82
          ? this.rules.accuracyPerfectBonus
          : hitAccPct >= 68
            ? this.rules.accuracyGreatBonus
            : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + accuracyBonus) * mult);
      this.score += points;

      if (this.platforms[0].matches >= this.rules.requiredP1Matches && !this.objectives.p1Matches4) {
        this.objectives.p1Matches4 = true;
        this.emit("objective", { key: "p1Matches4" });
      }
      if (this.platforms[1].matches >= this.rules.requiredP2Matches && !this.objectives.p2Matches4) {
        this.objectives.p2Matches4 = true;
        this.emit("objective", { key: "p2Matches4" });
      }
      if (this.platforms[2].matches >= this.rules.requiredP3Matches && !this.objectives.p3Matches4) {
        this.objectives.p3Matches4 = true;
        this.emit("objective", { key: "p3Matches4" });
      }

      if (!this.tripleSeq.currentSet.includes(plat.id)) {
        this.tripleSeq.currentSet.push(plat.id);
      } else {
        this.tripleSeq.currentSet = [plat.id];
      }
      let seqBonusMsg = "";
      if (this.tripleSeq.currentSet.length === 3) {
        this.tripleSeq.sequencesCompleted += 1;
        this.tripleSeq.currentSet = [];
        seqBonusMsg = ` · SEQUENCE ${this.tripleSeq.sequencesCompleted}/3!`;
        if (this.tripleSeq.sequencesCompleted >= this.rules.requiredSequences && !this.objectives.sequences3) {
          this.objectives.sequences3 = true;
          this.emit("objective", { key: "sequences3" });
        }
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = hitAccPct >= 82 ? "PERFECT" : hitAccPct >= 68 ? "GREAT" : "SYNC";
      this.floatingTexts.push({
        text: `P${plat.id} ${tag} +${points}${seqBonusMsg}`,
        xNorm: 0.5,
        yNorm: 0.14 + idx * 0.08,
        life: 1,
        color: hitAccPct >= 82 ? "#fbbf24" : "#22d3ee"
      });

      this.emit("feedback", {
        kind: "success",
        message: `P${plat.id} ${tag}! +${points} pts${seqBonusMsg}`
      });

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Matches4 &&
        this.objectives.p2Matches4 &&
        this.objectives.p3Matches4 &&
        this.objectives.sequences3;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
        if (this.matchesCompleted >= this.rules.requiredMatches) {
          this.emit("feedback", {
            kind: "warn",
            message: "Finish remaining P1/P2/P3 (4×) or 3 consecutive sequences!"
          });
        }
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    queueCurrentShift(nextMode, warningMsg) {
      if (this.current.pendingMode === nextMode) return;
      this.current.pendingMode = nextMode;
      this.current.warningTimer = this.rules.currentWarningDuration;
      this.current.warningMessage = warningMsg;
      this.sound.playTempoWarning();
      this.effects.push({ type: "tempoWarn", life: 1, maxLife: 0.85, target: 0 });
      this.emit("feedback", { kind: "warn", message: warningMsg });
    }

    applyCurrentShift() {
      const next = this.current.pendingMode;
      this.current.pendingMode = null;
      this.current.warningTimer = 0;
      this.current.warningMessage = "";
      this.current.switchTimer = 0;

      if (next && this.rules.currentProfiles[next]) {
        const prof = this.rules.currentProfiles[next];
        this.current.mode = next;
        this.current.direction = prof.direction;
        this.current.strength = prof.strength;
        this.platforms[0].stageIndex = 0;
        this.platforms[1].stageIndex = 0;
        this.evaluateAlignment(false);
        this.emit("feedback", {
          kind: "warn",
          message:
            next === "left"
              ? "◀ STRONG LEFT CURRENT ACTIVE — Compensate with weights!"
              : "▶ STRONG RIGHT CURRENT ACTIVE — Adjust timing & weights!"
        });
      }
      this.emit("stateChange", this.getSnapshot());
    }

    triggerCurrentSync(platformId) {
      const idx = platformId === 2 ? 1 : 0;
      const plat = this.platforms[idx];
      const node = this.nodes[idx];

      if (!plat.cadenceLocked) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.lastAccuracyPct = 0;
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        node.warnFlash = 1;
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.emit("feedback", {
          kind: "warn",
          message: `Compensate Weight ${plat.id} into Platform ${plat.id}'s current-shifted band!`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      if (!plat.inBeatWindow) {
        this.combo = 0;
        this.accuracySamples.push(0);
        this.lastAccuracyPct = 0;
        this.ballastEnergy = Math.max(0, this.ballastEnergy - 10);
        this.sound.playWarning();
        this.effects.push({ type: "warnRing", life: 1, maxLife: 0.55, target: plat.id });
        this.floatingTexts.push({
          text: `P${plat.id} OFF BEAT!`,
          xNorm: 0.5,
          yNorm: plat.id === 1 ? 0.16 : 0.30,
          life: 1,
          color: "#fb7185"
        });
        this.emit("feedback", {
          kind: "warn",
          message: `Off-beat on Platform ${plat.id}! Ballast -10% & combo reset.`
        });
        this.emit("stateChange", this.getSnapshot());
        return false;
      }

      const gateDist = Math.abs(plat.x);
      const precision = clamp(1 - gateDist / 0.38, 0, 1);
      const hitAccPct = Math.round(55 + 45 * precision);
      this.accuracySamples.push(hitAccPct);
      this.lastAccuracyPct = hitAccPct;

      plat.matches += 1;
      plat.syncFlash = 1;
      this.matchesCompleted += 1;
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.ballastEnergy = Math.min(100, this.ballastEnergy + 8);
      this.cameraPulse.impulse = 1.0;

      const accuracyBonus =
        hitAccPct >= 82
          ? this.rules.accuracyPerfectBonus
          : hitAccPct >= 68
            ? this.rules.accuracyGreatBonus
            : 0;
      const mult = 1 + (this.combo - 1) * this.rules.comboMultiplierStep;
      const points = Math.round((this.rules.basePoints + accuracyBonus) * mult);
      this.score += points;

      if (this.current.mode === "calm" && plat.id === 1) {
        this.current.p1CalmMatches += 1;
        if (this.current.p1CalmMatches >= this.rules.requiredP1Calm && !this.objectives.p1Calm3) {
          this.objectives.p1Calm3 = true;
          this.emit("objective", { key: "p1Calm3" });
          this.queueCurrentShift("left", "⚠ CURRENT SHIFT INCOMING — STRONG LEFT CURRENT!");
        }
      } else if (this.current.mode === "left" || this.current.mode === "right") {
        this.current.challengesCompleted += 1;
        if (plat.id === 2) {
          this.current.p2ChangingMatches += 1;
          if (this.current.p2ChangingMatches >= this.rules.requiredP2Changing && !this.objectives.p2Changing3) {
            this.objectives.p2Changing3 = true;
            this.emit("objective", { key: "p2Changing3" });
          }
        }
        if (this.current.mode === "left") {
          this.current.leftCompMatches += 1;
        } else {
          this.current.rightCompMatches += 1;
        }
        if (
          this.current.leftCompMatches >= this.rules.requiredLeftComp &&
          this.current.rightCompMatches >= this.rules.requiredRightComp &&
          !this.objectives.compLeftRight4
        ) {
          this.objectives.compLeftRight4 = true;
          this.emit("objective", { key: "compLeftRight4" });
        }
      }

      this.sound.playMatchSuccess(this.combo);
      this.effects.push({ type: "successShockwave", life: 1, maxLife: 0.85, target: plat.id });

      const tag = hitAccPct >= 82 ? "PERFECT" : hitAccPct >= 68 ? "GREAT" : "SYNC";
      this.floatingTexts.push({
        text: `${tag} +${points} (${hitAccPct}%)`,
        xNorm: 0.5,
        yNorm: plat.id === 1 ? 0.15 : 0.29,
        life: 1,
        color: hitAccPct >= 82 ? "#fbbf24" : "#22d3ee"
      });

      if (!this.current.pendingMode) {
        this.emit("feedback", {
          kind: "success",
          message: `P${plat.id} ${tag}! +${points} pts · Ballast +8%`
        });
      }

      const allComplete =
        this.matchesCompleted >= this.rules.requiredMatches &&
        this.objectives.p1Calm3 &&
        this.objectives.p2Changing3 &&
        this.objectives.compLeftRight4;

      if (allComplete) {
        this.objectives.completeMatches = true;
        this.state = "completing";
        this.completingTimer = 0.85;
        this.emit("objective", { key: "completeMatches" });
      } else {
        plat.stageIndex += 1;
        this.evaluateAlignment(false);
        if (this.matchesCompleted >= this.rules.requiredMatches && !this.current.pendingMode) {
          this.emit("feedback", {
            kind: "warn",
            message: "Complete remaining Left/Right compensation or P2 current objective!"
          });
        }
      }

      this.emit("stateChange", this.getSnapshot());
      return true;
    }

    updateCurrentScheduler(dt) {
      this.current.smoothDirection += (this.current.direction - this.current.smoothDirection) * Math.min(1, dt * 3.0);
      this.current.smoothStrength += (this.current.strength - this.current.smoothStrength) * Math.min(1, dt * 3.0);

      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }

      if (this.current.pendingMode) {
        this.current.warningTimer -= dt;
        if (this.current.warningTimer <= 0) {
          this.applyCurrentShift();
        }
        return;
      }

      if (this.current.mode === "left" || this.current.mode === "right") {
        this.current.switchTimer += dt;
        const interval = this.rules.currentSwitchInterval;
        const warnLead = this.rules.currentWarningDuration;
        if (this.current.switchTimer >= interval - warnLead) {
          this.current.switchTimer = 0;
          const nextDir = this.current.mode === "left" ? "right" : "left";
          this.queueCurrentShift(
            nextDir,
            nextDir === "right"
              ? "⚠ CURRENT SHIFT INCOMING — STRONG RIGHT CURRENT!"
              : "⚠ CURRENT SHIFT INCOMING — STRONG LEFT CURRENT!"
          );
        }
      }
    }

    updateObstacles(dt) {
      const mb = this.obstacles.movingBarrier;
      const db = this.obstacles.depthBarrier;
      const p2 = this.platforms[1];

      // Decay temporary collision penalty timers & rotate platforms in rotating stages
      this.platforms.forEach((p) => {
        p.penaltyTimer = Math.max(0, p.penaltyTimer - dt);
        if (p.rotating) {
          p.rotationAngle += dt * 2.4;
        } else {
          p.rotationAngle *= Math.max(0, 1 - dt * 6);
        }
      });

      // Fair emergency ballast trickle recovery if very low
      if (this.ballastEnergy < 25) {
        this.ballastEnergy = Math.min(25, this.ballastEnergy + dt * 2.0);
      }

      // Obstacle A: Moving Barrier state machine
      if (mb.state === "idle") {
        mb.timer -= dt;
        mb.colliding = false;
        if (mb.timer <= 0) {
          mb.state = "warning";
          mb.timer = this.rules.obstacleWarningDuration;
          this.sound.playTempoWarning();
          this.emit("feedback", { kind: "warn", message: "⚠ Moving Barrier approaching Platform 2!" });
        }
      } else if (mb.state === "warning") {
        mb.timer -= dt;
        mb.colliding = false;
        if (mb.timer <= 0) {
          mb.state = "active";
          mb.timer = 7.0;
          mb.phase = -0.25;
        }
      } else if (mb.state === "active") {
        mb.timer -= dt;
        mb.phase += 0.34 * dt;
        mb.x = Math.sin(mb.phase * Math.PI * 2);
        const gateBlocked = Math.abs(mb.x) < 0.24;
        const overlapsP2 = Math.abs(mb.x - p2.x) < 0.22;
        mb.colliding = gateBlocked || overlapsP2;
        if (mb.timer <= 0) {
          mb.state = "idle";
          mb.timer = 7.0;
          mb.colliding = false;
        }
      }

      // Obstacle B: Depth-Gradient Barrier scheduler (ensures >= 2 encounters per run)
      if (db.state === "idle") {
        db.timer -= dt;
        const urgentSpawn =
          db.clearedCount < this.rules.requiredDepthBarriers &&
          (this.matchesCompleted >= 3 && db.spawnedCount === 0 ||
            this.matchesCompleted >= 7 && db.spawnedCount === 1 ||
            this.matchesCompleted >= 10);

        if (db.timer <= 0 || urgentSpawn) {
          db.state = "warning";
          db.timer = this.rules.obstacleWarningDuration;
          db.spawnedCount += 1;
          this.sound.playTempoWarning();
          this.emit("feedback", {
            kind: "warn",
            message: "⚠ Depth-Gradient Barrier forming — Sync any platform to breach!"
          });
        }
      } else if (db.state === "warning") {
        db.timer -= dt;
        if (db.timer <= 0) {
          db.state = "active";
          db.pulse = 0;
        }
      } else if (db.state === "active") {
        db.pulse += dt * 3.0;
      }
    }

    update(rawDt) {
      const dt = Math.min(rawDt, 0.05);
      this.elapsedAmbient += dt;

      this.cameraPulse.impulse = Math.max(0, this.cameraPulse.impulse - dt * 2.8);
      this.cameraPulse.zoom = 1 + this.cameraPulse.impulse * 0.012;
      this.cameraPulse.x = Math.sin(this.elapsedAmbient * 0.7) * 2.5;
      this.cameraPulse.y = Math.cos(this.elapsedAmbient * 0.55) * 2.0;

      for (let i = this.effects.length - 1; i >= 0; i--) {
        const fx = this.effects[i];
        fx.life -= dt / fx.maxLife;
        if (fx.life <= 0) this.effects.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt / 1.1;
        ft.yNorm -= dt * 0.055;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }

      this.nodes.forEach((n) => {
        n.warnFlash = Math.max(0, n.warnFlash - dt * 2.6);
        n.glowPulse = Math.max(0, n.glowPulse - dt * 2.2);
      });
      this.platforms.forEach((p) => {
        p.syncFlash = Math.max(0, p.syncFlash - dt * 2.0);
      });

      if (this.state === "ready") {
        if (this.isDualMode()) {
          this.platforms[0].phase += 0.24 * dt;
          this.platforms[0].x = Math.sin(this.platforms[0].phase * Math.PI * 2);
          this.platforms[1].phase += 0.30 * dt;
          this.platforms[1].x = Math.sin(this.platforms[1].phase * Math.PI * 2);
          this.metronomes[0].angle = Math.sin(this.elapsedAmbient * 1.5) * 0.30;
          this.metronomes[1].angle = Math.sin(this.elapsedAmbient * 1.9 + 1.0) * 0.30;
        } else {
          this.platformPhase += 0.22 * dt;
          this.platformX = Math.sin(this.platformPhase * Math.PI * 2);
          this.metronomeAngle = Math.sin(this.elapsedAmbient * 1.4) * 0.28;
        }
        this.nodes[0].phase += 0.55 * dt;
        this.nodes[1].phase += 0.35 * dt;
        return;
      }

      if (this.state === "paused" || this.state === "completed" || this.state === "gameover") {
        return;
      }

      if (this.state === "completing") {
        this.completingTimer -= dt;
        if (this.isDualMode()) {
          this.platforms.forEach((p, idx) => {
            p.phase += 0.22 * dt;
            p.x = Math.sin(p.phase * Math.PI * 2) * 0.2;
            this.metronomes[idx].angle *= Math.max(0, 1 - dt * 4);
          });
        } else {
          this.platformPhase += 0.25 * dt;
          this.platformX = Math.sin(this.platformPhase * Math.PI * 2) * 0.25;
          this.metronomeAngle *= Math.max(0, 1 - dt * 4);
        }
        if (this.completingTimer <= 0) {
          this.finalizeCompletion();
        }
        return;
      }

      // Active "playing" state
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      this.elapsedPlaying += dt;

      if (this.mode === "tempo") {
        this.updateTempoScheduler(dt);
      } else if (this.mode === "obstacle") {
        this.updateObstacles(dt);
      } else if (this.mode === "current" || this.mode === "triple" || this.mode === "precision") {
        this.updateCurrentScheduler(dt);
      } else if (this.mode === "multitempo") {
        this.updateMultiTempoScheduler(dt);
      } else if (this.mode === "hazard") {
        this.updateHazards(dt);
      } else if (this.mode === "pressure") {
        this.updatePressureSystem(dt);
      } else if (this.mode === "magnetic") {
        this.updateMagneticSystem(dt);
      } else if (this.mode === "finale3") {
        this.updateHazards(dt);
        this.updatePressureSystem(dt);
        this.updateMagneticSystem(dt);
        this.objectives.pressureStable = this.pressure.stabilityPct >= 50;
      } else if (this.mode === "quantum" || this.mode === "echo" || this.mode === "chrono" || this.mode === "timeloop" || this.mode === "core" || this.mode === "guardian" || this.mode === "collapse" || this.mode === "finale") {
        this.updateQuantumSystem(dt);
        if (this.mode === "echo" || this.mode === "chrono" || this.mode === "timeloop" || this.mode === "core" || this.mode === "collapse" || this.mode === "finale") {
          this.updateEchoSystem(dt);
        }
        if (this.mode === "chrono" || this.mode === "timeloop" || this.mode === "collapse" || this.mode === "finale") {
          this.updateChronoSystem(dt);
        }
        if (this.mode === "timeloop") {
          this.updateTimeLoopSystem(dt);
        }
        if (this.mode === "core" || this.mode === "guardian") {
          this.updateCoreSystem(dt);
        }
        if (this.mode === "guardian") {
          this.updateGuardianSystem(dt);
        }
      }

      if (this.isPrecisionMode()) {
        const res = this.isPressureMode() ? this.pressure.resistance : 1.0;
        let moved = false;
        this.nodes.forEach((n) => {
          const diff = n.targetPos - n.pos;
          let magDrift = 0;
          if (this.isFinaleMode()) {
        this.objectives = {
          sysQuantum: false,
          sysEcho: false,
          sysMagnetic: false,
          sysChrono: false,
          sysAbyssal: false,
          stability90: false
        };
      } else if (this.isCollapseMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          echoes10: false,
          sequences5: false,
          overload4: false,
          stability85: false,
          ultimateSeq: false
        };
      } else if (this.isGuardianMode()) {
        this.objectives = {
          matches18: false,
          sequences6: false,
          guardian8: false,
          chambers3: false,
          stability85: false
        };
      } else if (this.isCoreMode()) {
        this.objectives = {
          chamber1: false,
          chamber2: false,
          chamber3: false,
          sequences5: false,
          echoes8: false,
          stability85: false,
          coreActivation: false
        };
      } else if (this.isTimeLoopMode()) {
        this.objectives = {
          matches20: false,
          sequences5: false,
          echoes10: false,
          reactor5: false,
          stability80: false
        };
      } else if (this.isChronoMode()) {
        this.objectives = {
          p1Matches5: false,
          p2Matches5: false,
          p3Matches5: false,
          reactor4: false,
          echoes8: false,
          sequences4: false,
          stability75: false
        };
      } else if (this.isEchoMode()) {
        this.objectives = {
          matches18: false,
          sequences4: false,
          echoes6: false,
          consecutiveEcho3: false,
          stability75: false
        };
      } else if (this.isQuantumMode()) {
        this.objectives = {
          p1Matches4: false,
          p2Matches4: false,
          p3Matches4: false,
          sequences4: false,
          stability80: false
        };
      } else if (this.isFinale3Mode()) {
        this.objectives = {
          sequences4: false,
          hazardFree3: false,
          magSeq3: false,
          pressureStable: true,
          completeMatches: false
        };
      } else if (this.isMagneticMode()) {
            // Attraction pulls toward 0.50; repulsion pushes away from 0.50
            const repel = this.magnetic.playerPolarity === this.magnetic.fieldPolarity ? -1 : 1;
            magDrift = repel * (0.5 - n.pos) * 0.10 * this.magnetic.strength;
          }
          if (Math.abs(diff) > 0.0005 || Math.abs(n.vel) > 0.0005 || Math.abs(magDrift) > 0.0005) {
            n.vel += (diff * n.response * res + magDrift) * dt;
            n.vel *= Math.exp(-dt * (3.5 + n.response * res * 0.45));
            n.pos = clamp(n.pos + n.vel * dt, n.minPos, n.maxPos);
            moved = true;
          }
        });
        if (moved) this.evaluateAlignment(true);
      }

      this.nodes.forEach((n) => {
        const freq = 0.95 - n.pos * 0.55;
        n.phase += freq * Math.PI * 2 * dt;
      });

      if (this.isDualMode()) {
        this.updateDoublePlatforms(dt);
      } else {
        this.updateSinglePlatform(dt);
      }

      if (this.timeRemaining <= 0) {
        this.state = "gameover";
        this.nodes.forEach((n) => {
          n.dragging = false;
        });
        this.sound.playGameOver();
        this.emit("gameover", this.getSnapshot());
        this.emit("stateChange", this.getSnapshot());
      }
    }

    updateTempoScheduler(dt) {
      if (this.tempo.pendingMode) {
        this.tempo.warningTimer -= dt;
        if (this.tempo.warningTimer <= 0) {
          this.applyTempoShift();
        }
        return;
      }

      if (this.tempo.mode === "alternating") {
        this.tempo.alternatingTimer += dt;
        const interval = this.rules.alternatingInterval;
        const warnLead = this.rules.tempoWarningDuration;
        if (this.tempo.alternatingTimer >= interval - warnLead) {
          this.tempo.alternatingTimer = 0;
          this.queueTempoShift("swap", "⚠ ALTERNATING TEMPO SHIFT INCOMING!");
        }
      }
    }

    updateSinglePlatform(dt) {
      const stage = this.getCurrentStage();
      const prevPlatformPhase = this.platformPhase;
      this.platformPhase += stage.platformFreq * dt;
      this.platformX = Math.sin(this.platformPhase * Math.PI * 2);

      const prevHalf = Math.floor(prevPlatformPhase * 2);
      const currHalf = Math.floor(this.platformPhase * 2);
      if (currHalf !== prevHalf) {
        this.effects.push({ type: "beatRing", life: 1, maxLife: 0.7, target: 0 });
        this.sound.playBeatTick(this.cadenceLocked);
      }

      const halfFrac = (this.platformPhase * 2) % 1;
      const beatDist = Math.min(halfFrac, 1 - halfFrac);
      this.beatProximity = clamp(1 - beatDist / 0.5, 0, 1);
      this.inBeatWindow = this.cadenceLocked && beatDist <= this.rules.beatWindowHalfWidth;

      if (this.cadenceLocked) {
        const targetAngle = this.platformX * 0.52;
        this.metronomeAngle += (targetAngle - this.metronomeAngle) * Math.min(1, dt * 14);
      } else {
        const avgFreq = 0.5 * (0.95 - this.nodes[0].pos * 0.55 + (0.95 - this.nodes[1].pos * 0.55));
        this.metronomePhase += avgFreq * dt;
        const rawAngle = Math.sin(this.metronomePhase * Math.PI * 2 + 0.85) * 0.48;
        this.metronomeAngle += (rawAngle - this.metronomeAngle) * Math.min(1, dt * 10);
      }
    }

    updateDoublePlatforms(dt) {
      const count = this.platforms.length;
      for (let i = 0; i < count; i++) {
        const plat = this.platforms[i];
        const node = this.nodes[Math.min(i, this.nodes.length - 1)];
        const met = this.metronomes[i];
        const stage = this.getCurrentStage(plat.id);

        const prevPhase = plat.phase;
        if (this.mode === "current" || this.mode === "triple" || this.mode === "precision" || this.mode === "multitempo" || this.mode === "hazard") {
          const curScale = this.mode === "triple" || this.mode === "precision" || this.mode === "multitempo" || this.mode === "hazard" ? stage.currentScale || 0.14 : 0.22;
          const tScale = this.mode === "multitempo" ? this.multiTempo.tempoScale : plat.penaltyTimer > 0 ? 0.55 : 1.0;
          const velocityDir = Math.cos(plat.phase * Math.PI * 2) >= 0 ? 1 : -1;
          const currentMod = 1 + 0.14 * this.current.smoothStrength * this.current.smoothDirection * velocityDir;
          plat.phase += stage.platformFreq * tScale * currentMod * dt;
          const currentPush = this.current.smoothDirection * this.current.smoothStrength * curScale;
          const prevX = plat.x;
          plat.x = clamp(Math.sin(plat.phase * Math.PI * 2) * 0.84 + currentPush, -0.95, 0.95);

          if ((prevX < 0 && plat.x >= 0) || (prevX > 0 && plat.x <= 0)) {
            this.effects.push({ type: "beatRing", life: 1, maxLife: 0.65, target: plat.id });
            this.sound.playBeatTick(plat.cadenceLocked);
          }

          const gateW = this.mode === "triple" || this.mode === "precision" ? stage.gateWidth || 0.30 : 0.36;
          const gateDist = Math.abs(plat.x);
          plat.beatDist = gateDist;
          plat.beatProximity = clamp(1 - gateDist / 0.85, 0, 1);
          plat.inBeatWindow = plat.cadenceLocked && gateDist <= gateW;
        } else {
          plat.phase += stage.platformFreq * dt;
          plat.x = Math.sin(plat.phase * Math.PI * 2);

          const prevHalf = Math.floor(prevPhase * 2);
          const currHalf = Math.floor(plat.phase * 2);
          if (currHalf !== prevHalf) {
            this.effects.push({ type: "beatRing", life: 1, maxLife: 0.65, target: plat.id });
            this.sound.playBeatTick(plat.cadenceLocked);
          }

          const halfFrac = (plat.phase * 2) % 1;
          const beatDist = Math.min(halfFrac, 1 - halfFrac);
          plat.beatDist = beatDist;
          plat.beatProximity = clamp(1 - beatDist / 0.5, 0, 1);
          plat.inBeatWindow = plat.cadenceLocked && beatDist <= this.rules.beatWindowHalfWidth;
        }

        if (plat.cadenceLocked) {
          const targetAngle = plat.x * 0.52;
          met.angle += (targetAngle - met.angle) * Math.min(1, dt * 14);
        } else {
          const nodeFreq = 0.95 - node.pos * 0.55;
          met.phase += nodeFreq * dt;
          const rawAngle = Math.sin(met.phase * Math.PI * 2 + 0.9) * 0.48;
          met.angle += (rawAngle - met.angle) * Math.min(1, dt * 10);
        }
      }

      if (this.isTripleMode()) {
        this.inBeatWindow =
          this.platforms[0].inBeatWindow ||
          this.platforms[1].inBeatWindow ||
          this.platforms[2].inBeatWindow;
      } else {
        this.inBeatWindow = this.platforms[0].inBeatWindow || this.platforms[1].inBeatWindow;
      }
    }

    finalizeCompletion() {
      this.state = "completed";
      const completionTime = Number((this.rules.durationSeconds - this.timeRemaining).toFixed(1));
      const accuracy = this.getAverageAccuracy();
      const ballast = Math.round(this.ballastEnergy);
      let stars = 1;

      if (this.mode === "quantum") {
        if ((this.highestCombo >= 7 && this.quantum.stabilityPct >= 85 && this.perfectCount >= 4) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.quantum.stabilityPct >= 80) {
          stars = 2;
        }
      } else if (this.mode === "finale3") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.hazards.collisionCount <= 2) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || this.tripleSeq.sequencesCompleted >= 3) {
          stars = 2;
        }
      } else if (this.mode === "magnetic") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.magnetic.magSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.magnetic.magSequences >= 2) {
          stars = 2;
        }
      } else if (this.mode === "pressure") {
        if ((this.highestCombo >= 6 && this.pressure.stabilityPct >= 70 && this.perfectCount >= 4) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.pressure.stabilityPct >= 55) {
          stars = 2;
        }
      } else if (this.mode === "hazard") {
        if ((this.highestCombo >= 6 && this.hazards.collisionCount <= 1 && this.hazards.hazardFreeSequences >= 3) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || this.hazards.collisionCount <= 3) {
          stars = 2;
        }
      } else if (this.mode === "multitempo") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && this.multiTempo.simultaneousCount >= 3) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || accuracy >= 60 || this.multiTempo.simultaneousCount >= 2) {
          stars = 2;
        }
      } else if (this.mode === "precision") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && this.perfectCount >= 4) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || accuracy >= 60 || this.perfectCount >= 2) {
          stars = 2;
        }
      } else if (this.mode === "triple") {
        if ((this.highestCombo >= 7 && accuracy >= 75 && ballast >= 50) || this.highestCombo >= 10) {
          stars = 3;
        } else if (this.highestCombo >= 4 || accuracy >= 60 || ballast >= 35) {
          stars = 2;
        }
      } else if (this.mode === "current") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && ballast >= 50) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || accuracy >= 60 || ballast >= 35) {
          stars = 2;
        }
      } else if (this.mode === "obstacle") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && ballast >= 50) || this.highestCombo >= 9) {
          stars = 3;
        } else if (this.highestCombo >= 3 || accuracy >= 60 || ballast >= 35) {
          stars = 2;
        }
      } else if (this.mode === "tempo") {
        if ((this.highestCombo >= 6 && accuracy >= 75 && completionTime <= 72) || this.highestCombo >= 8) {
          stars = 3;
        } else if (this.highestCombo >= 3 || accuracy >= 60 || completionTime <= 78) {
          stars = 2;
        }
      } else if (this.mode === "double") {
        if (this.highestCombo >= 7 || (this.highestCombo >= 5 && completionTime <= 56)) {
          stars = 3;
        } else if (this.highestCombo >= 3 || completionTime <= 62) {
          stars = 2;
        }
      } else {
        if (this.highestCombo >= 5 || (this.highestCombo >= 4 && completionTime <= 42)) {
          stars = 3;
        } else if (this.highestCombo >= 2 || completionTime <= 45) {
          stars = 2;
        }
      }

      const balanceAccuracy =
        this.balanceSamples.length > 0
          ? Math.round(this.balanceSamples.reduce((a, b) => a + b, 0) / this.balanceSamples.length)
          : this.resonancePct;

      this.lastResult = {
        phaseId: this.phase.id,
        score: this.score,
        highestCombo: this.highestCombo,
        accuracy,
        balanceAccuracy,
        perfectCount: this.perfectCount,
        simultaneousCount: this.multiTempo.simultaneousCount,
        hazardFreeSequences: this.hazards.hazardFreeSequences,
        collisionCount: this.hazards.collisionCount,
        pressureStability:
          this.pressure.stabilitySamples.length > 0
            ? Math.round(
                this.pressure.stabilitySamples.reduce((a, b) => a + b, 0) / this.pressure.stabilitySamples.length
              )
            : Math.round(this.pressure.stabilityPct),
        quantumStability: Math.round(this.quantum.stabilityPct),
        echoesManaged: this.echo.echoesManaged,
        maxConsecutiveEchoSyncs: this.echo.maxConsecutiveEchoSyncs,
        reactorStabilizations: this.reactor.stabilizations,
        loopCycles: this.timeloop.cycle,
        coreEnergy: Math.round(this.core.energy),
        chambersActivated: this.core.chambersActivated,
        guardianPulsesAdapted: this.guardian.pulsesAdapted,
        ballastEnergy: ballast,
        challengesCompleted: this.current.challengesCompleted,
        p1Matches: this.platforms[0] ? this.platforms[0].matches : 0,
        p2Matches: this.platforms[1] ? this.platforms[1].matches : 0,
        p3Matches: this.platforms[2] ? this.platforms[2].matches : 0,
        sequencesCompleted: this.tripleSeq.sequencesCompleted,
        completionTime,
        stars,
        matchesCompleted: this.matchesCompleted
      };

      this.storage.savePhaseCompletion(
        this.phase.id,
        this.phase.nextPhaseId,
        this.lastResult,
        this.phase.alsoUnlockIds
      );
      this.sound.playVictory();
      this.emit("completed", this.lastResult);
      this.emit("stateChange", this.getSnapshot());
    }

    getSnapshot() {
      const mult =
        this.isDualMode()
          ? 1 + Math.max(0, this.combo - 1) * this.rules.comboMultiplierStep
          : 1 + Math.max(0, this.combo - 1) * 0.5;

      return {
        phaseId: this.phase.id,
        mode: this.mode,
        state: this.state,
        timeRemaining: this.timeRemaining,
        score: this.score,
        combo: this.combo,
        comboMultiplier: this.combo > 0 ? mult : 1,
        highestCombo: this.highestCombo,
        matchesCompleted: this.matchesCompleted,
        requiredMatches: this.rules.requiredMatches,
        resourceEnergy: this.resourceEnergy,
        ballastEnergy: Math.round(this.ballastEnergy),
        accuracy: this.getAverageAccuracy(),
        hasAccuracySample: this.accuracySamples.length > 0,
        resonancePct: this.resonancePct,
        cadenceLocked: this.cadenceLocked,
        inBeatWindow: this.inBeatWindow,
        objectives: Object.assign({}, this.objectives),
        obstacleStatus: this.getObstacleStatus(),
        depthBarriersCleared: this.obstacles.depthBarrier.clearedCount,
        perfectCount: this.perfectCount,
        pendulumBalances: this.nodes.map((n) => n.balancePct || 0),
        magnetic: this.isMagneticMode()
          ? {
              zone: this.magnetic.zone,
              fieldPolarity: this.magnetic.fieldPolarity,
              playerPolarity: this.magnetic.playerPolarity,
              strengthPct: Math.round(this.magnetic.strength * 100),
              pendingZone: this.magnetic.pendingZone,
              warningTimer: this.magnetic.warningTimer,
              magSequences: this.magnetic.magSequences,
              p1PosMatches: this.magnetic.p1PosMatches,
              p2NegMatches: this.magnetic.p2NegMatches,
              p3FluxMatches: this.magnetic.p3FluxMatches
            }
          : null,
        pressure: this.isPressureMode()
          ? {
              level: Math.round(this.pressure.level),
              mode: this.pressure.mode,
              pendingEvent: this.pressure.pendingEvent,
              warningTimer: this.pressure.warningTimer,
              stabilityPct: Math.round(this.pressure.stabilityPct),
              stableSequences: this.pressure.stableSequences
            }
          : null,
        hazards: this.isHazardMode()
          ? {
              hazardFreeSequences: this.hazards.hazardFreeSequences,
              collisionCount: this.hazards.collisionCount
            }
          : null,
        multiTempo: this.isMultiTempoMode()
          ? {
              mode: this.multiTempo.mode,
              pendingMode: this.multiTempo.pendingMode,
              warningTimer: this.multiTempo.warningTimer,
              simultaneousCount: this.multiTempo.simultaneousCount
            }
          : null,
        current:
          this.mode === "current" || this.mode === "triple" || this.mode === "precision"
            ? {
                mode: this.current.mode,
                pendingMode: this.current.pendingMode,
                warningTimer: this.current.warningTimer,
                warningMessage: this.current.warningMessage,
                direction: this.current.direction,
                strengthPct: Math.round(this.current.strength * 100),
                p1CalmMatches: this.current.p1CalmMatches,
                p2ChangingMatches: this.current.p2ChangingMatches,
                leftCompMatches: this.current.leftCompMatches,
                rightCompMatches: this.current.rightCompMatches,
                challengesCompleted: this.current.challengesCompleted
              }
            : null,
        quantum: this.isQuantumMode()
          ? {
              energy: Math.round(this.quantum.energy),
              state: this.quantum.state,
              stabilityPct: Math.round(this.quantum.stabilityPct),
              pendingEvent: this.quantum.pendingEvent,
              warningTimer: this.quantum.warningTimer,
              unstableTimer: this.quantum.unstableTimer
            }
          : null,
        echo: this.isEchoMode()
          ? {
              pulses: this.echo.pulses.map((p) => ({
                id: p.id,
                platformId: p.platformId,
                delayTotal: p.delayTotal,
                remaining: p.remaining,
                activeWindow: p.activeWindow
              })),
              echoesManaged: this.echo.echoesManaged,
              consecutiveEchoSyncs: this.echo.consecutiveEchoSyncs,
              maxConsecutiveEchoSyncs: this.echo.maxConsecutiveEchoSyncs,
              missedEchoes: this.echo.missedEchoes
            }
          : null,
        reactor: this.isChronoMode()
          ? {
              energy: Math.round(this.reactor.energy),
              state: this.reactor.state,
              stabilizations: this.reactor.stabilizations,
              warningTimer: this.reactor.warningTimer
            }
          : null,
        timeloop: this.isTimeLoopMode()
          ? {
              cycle: this.timeloop.cycle,
              cycleTimer: this.timeloop.cycleTimer,
              cycleDuration: this.timeloop.cycleDuration,
              direction: this.timeloop.direction
            }
          : null,
        core: this.isCoreMode()
          ? {
              energy: Math.round(this.core.energy),
              state: this.core.state,
              chambersActivated: this.core.chambersActivated,
              coreActivated: this.core.coreActivated
            }
          : null,
        guardian: this.isGuardianMode()
          ? {
              energy: Math.round(this.guardian.energy),
              pulsesAdapted: this.guardian.pulsesAdapted,
              warningTimer: this.guardian.warningTimer,
              activePulseTimer: this.guardian.activePulseTimer
            }
          : null,
        finale: this.isFinaleMode()
          ? {
              systemsStabilized: this.finale.systemsStabilized,
              bossProgress: this.finale.bossProgress
            }
          : null,
        tripleSeq:
          this.mode === "triple" || this.mode === "finale3" || this.mode === "quantum"
            ? {
                currentSet: this.tripleSeq.currentSet.slice(),
                sequencesCompleted: this.tripleSeq.sequencesCompleted
              }
            : null,
        tempo:
          this.mode === "tempo"
            ? {
                mode: this.tempo.mode,
                pendingMode: this.tempo.pendingMode,
                warningTimer: this.tempo.warningTimer,
                warningMessage: this.tempo.warningMessage,
                p1NormalMatches: this.tempo.p1NormalMatches,
                p2FastMatches: this.tempo.p2FastMatches,
                alternatingMatches: this.tempo.alternatingMatches
              }
            : null,
        stage: this.mode === "single" ? this.getCurrentStage() : null,
        platforms: this.isDualMode()
          ? this.platforms.map((p) => ({
              id: p.id,
              matches: p.matches,
              requiredMatches:
                this.mode === "triple" || this.mode === "precision"
                  ? p.id === 1
                    ? this.rules.requiredP1Matches
                    : p.id === 2
                      ? this.rules.requiredP2Matches
                      : this.rules.requiredP3Matches
                  : this.mode === "tempo"
                  ? p.id === 1
                    ? this.rules.requiredP1Normal
                    : this.rules.requiredP2Fast
                  : this.mode === "current"
                    ? p.id === 1
                      ? this.rules.requiredP1Calm
                      : this.rules.requiredP2Changing
                    : p.id === 1
                      ? this.rules.requiredP1Matches
                      : this.rules.requiredP2Matches,
              cadenceLocked: p.cadenceLocked,
              inBeatWindow: p.inBeatWindow,
              resonancePct: p.resonancePct,
              rotating: p.rotating,
              penaltyTimer: p.penaltyTimer,
              stage: this.getCurrentStage(p.id)
            }))
          : []
      };
    }
  }

  NautilusGame.GameEngine = GameEngine;
})(window);

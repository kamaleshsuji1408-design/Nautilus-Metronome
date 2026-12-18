/**
 * HUD, Main Menu, Objectives, Modals, and Feedback controller for Nautilus Metronome.
 * Supports switching cleanly between Level 1 – Phase 1 and Level 1 – Phase 2.
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});

  class HudController {
    constructor(engine, renderer, sound, storage, registry) {
      this.engine = engine;
      this.renderer = renderer;
      this.sound = sound;
      this.storage = storage;
      this.registry = registry;
      this.toastTimer = null;
      this.menuVisible = true;

      this.el = {
        phaseSubtitle: document.getElementById("phase-subtitle"),
        phaseDifficulty: document.getElementById("phase-difficulty"),
        envBadge: document.getElementById("env-badge"),

        timerCard: document.getElementById("timer-card"),
        timer: document.getElementById("hud-timer"),
        tempoCard: document.getElementById("hud-tempo-card"),
        tempoText: document.getElementById("hud-tempo"),
        obstacleCard: document.getElementById("hud-obstacle-card"),
        obstacleStatus: document.getElementById("hud-obstacle-status"),
        currentCard: document.getElementById("hud-current-card"),
        currentDir: document.getElementById("hud-current-dir"),
        currentStrength: document.getElementById("hud-current-strength"),
        pressureCard: document.getElementById("hud-pressure-card"),
        pressureVal: document.getElementById("hud-pressure-val"),
        pressureSub: document.getElementById("hud-pressure-sub"),
        magneticCard: document.getElementById("hud-magnetic-card"),
        magVal: document.getElementById("hud-mag-val"),
        magSub: document.getElementById("hud-mag-sub"),
        quantumCard: document.getElementById("hud-quantum-card"),
        quantumVal: document.getElementById("hud-quantum-val"),
        quantumSub: document.getElementById("hud-quantum-sub"),
        echoCard: document.getElementById("hud-echo-card"),
        echoVal: document.getElementById("hud-echo-val"),
        echoSub: document.getElementById("hud-echo-sub"),
        reactorCard: document.getElementById("hud-reactor-card"),
        reactorVal: document.getElementById("hud-reactor-val"),
        reactorSub: document.getElementById("hud-reactor-sub"),
        loopCard: document.getElementById("hud-loop-card"),
        loopVal: document.getElementById("hud-loop-val"),
        loopSub: document.getElementById("hud-loop-sub"),
        coreCard: document.getElementById("hud-core-card"),
        coreVal: document.getElementById("hud-core-val"),
        coreSub: document.getElementById("hud-core-sub"),
        guardianCard: document.getElementById("hud-guardian-card"),
        guardianVal: document.getElementById("hud-guardian-val"),
        guardianSub: document.getElementById("hud-guardian-sub"),
        platCard: document.getElementById("hud-plat-card"),
        p1Progress: document.getElementById("hud-p1-progress"),
        p2Progress: document.getElementById("hud-p2-progress"),
        p3Progress: document.getElementById("hud-p3-progress"),
        balanceCard: document.getElementById("hud-balance-card"),
        bal1: document.getElementById("hud-bal-1"),
        bal2: document.getElementById("hud-bal-2"),
        bal3: document.getElementById("hud-bal-3"),

        matches: document.getElementById("hud-matches"),
        progressTrack: document.getElementById("progress-track"),
        progressFill: document.getElementById("progress-fill"),
        progressPips: document.getElementById("progress-pips"),

        score: document.getElementById("hud-score"),
        comboCard: document.getElementById("combo-card"),
        combo: document.getElementById("hud-combo"),
        resourceCard: document.getElementById("resource-card"),
        resourceLabel: document.getElementById("hud-resource-label"),
        energy: document.getElementById("hud-energy"),
        accuracyCard: document.getElementById("accuracy-card"),
        accuracyText: document.getElementById("hud-accuracy"),

        btnStart: document.getElementById("btn-start"),
        btnPause: document.getElementById("btn-pause"),
        btnRestart: document.getElementById("btn-restart"),
        btnMenu: document.getElementById("btn-menu"),
        btnMute: document.getElementById("btn-mute"),

        objectivesList: document.getElementById("objectives-list"),
        toast: document.getElementById("feedback-toast"),

        resonanceFill: document.getElementById("resonance-bar-fill"),
        cadencePct: document.getElementById("cadence-pct"),
        btnSync: document.getElementById("btn-sync"),
        syncLabel: document.getElementById("sync-btn-label"),
        syncHint: document.getElementById("sync-btn-hint"),

        dualSyncGroup: document.getElementById("dual-sync-group"),
        btnSyncP1: document.getElementById("btn-sync-p1"),
        syncP1Label: document.getElementById("sync-p1-label"),
        syncP1Hint: document.getElementById("sync-p1-hint"),
        btnSyncP2: document.getElementById("btn-sync-p2"),
        syncP2Label: document.getElementById("sync-p2-label"),
        syncP2Hint: document.getElementById("sync-p2-hint"),
        btnSyncP3: document.getElementById("btn-sync-p3"),
        syncP3Label: document.getElementById("sync-p3-label"),
        syncP3Hint: document.getElementById("sync-p3-hint"),
        btnStabilize: document.getElementById("btn-stabilize"),
        btnPolarity: document.getElementById("btn-polarity"),
        polarityLabel: document.getElementById("polarity-label"),

        overlayMenu: document.getElementById("overlay-menu"),
        menuPhaseCards: document.getElementById("menu-phase-cards"),
        roadmapGrid: document.getElementById("roadmap-grid"),

        overlayStart: document.getElementById("overlay-start"),
        startTitle: document.getElementById("start-title"),
        startDiff: document.getElementById("start-diff"),
        startCat: document.getElementById("start-cat"),
        startEnv: document.getElementById("start-env"),
        startDesc: document.getElementById("start-desc"),
        startHowto: document.getElementById("start-howto"),

        overlayPause: document.getElementById("overlay-pause"),
        overlayComplete: document.getElementById("overlay-complete"),
        overlayGameOver: document.getElementById("overlay-gameover"),

        btnModalStart: document.getElementById("btn-modal-start"),
        btnStartMenu: document.getElementById("btn-start-menu"),
        btnModalResume: document.getElementById("btn-modal-resume"),
        btnModalPauseRestart: document.getElementById("btn-modal-pause-restart"),
        btnPauseMenu: document.getElementById("btn-pause-menu"),

        completeTitle: document.getElementById("complete-title"),
        completeSubtitle: document.getElementById("complete-subtitle"),
        completeStatsGrid: document.getElementById("complete-stats-grid"),
        completeStars: Array.from(document.querySelectorAll("#complete-stars .star")),
        statScore: document.getElementById("stat-score"),
        statCombo: document.getElementById("stat-combo"),
        statAccuracyBox: document.getElementById("stat-accuracy-box"),
        statAccuracy: document.getElementById("stat-accuracy"),
        statBallastBox: document.getElementById("stat-ballast-box"),
        statBallast: document.getElementById("stat-ballast"),
        statChallengesBox: document.getElementById("stat-challenges-box"),
        statChallenges: document.getElementById("stat-challenges"),
        statP1Box: document.getElementById("stat-p1-box"),
        statP1: document.getElementById("stat-p1"),
        statP2Box: document.getElementById("stat-p2-box"),
        statP2: document.getElementById("stat-p2"),
        statP3Box: document.getElementById("stat-p3-box"),
        statP3: document.getElementById("stat-p3"),
        statSeqBox: document.getElementById("stat-seq-box"),
        statSeq: document.getElementById("stat-seq"),
        statPerfectBox: document.getElementById("stat-perfect-box"),
        statPerfect: document.getElementById("stat-perfect"),
        statSimBox: document.getElementById("stat-sim-box"),
        statSim: document.getElementById("stat-sim"),
        statHfBox: document.getElementById("stat-hf-box"),
        statHf: document.getElementById("stat-hf"),
        statColBox: document.getElementById("stat-col-box"),
        statCol: document.getElementById("stat-col"),
        statStabilityBox: document.getElementById("stat-stability-box"),
        statStability: document.getElementById("stat-stability"),
        statQstabBox: document.getElementById("stat-qstab-box"),
        statQstab: document.getElementById("stat-qstab"),
        statEchoBox: document.getElementById("stat-echo-box"),
        statEcho: document.getElementById("stat-echo"),
        statReactorBox: document.getElementById("stat-reactor-box"),
        statReactor: document.getElementById("stat-reactor"),
        statLoopBox: document.getElementById("stat-loop-box"),
        statLoop: document.getElementById("stat-loop"),
        statCoreBox: document.getElementById("stat-core-box"),
        statCore: document.getElementById("stat-core"),
        statGuardianBox: document.getElementById("stat-guardian-box"),
        statGuardian: document.getElementById("stat-guardian"),
        statBalanceBox: document.getElementById("stat-balance-box"),
        statBalance: document.getElementById("stat-balance"),
        statMatchesBox: document.getElementById("stat-matches-box"),
        statMatches: document.getElementById("stat-matches"),
        statTime: document.getElementById("stat-time"),
        unlockBanner: document.getElementById("unlock-banner"),

        btnReplay: document.getElementById("btn-replay"),
        btnCompleteMenu: document.getElementById("btn-complete-menu"),
        btnNextPhase: document.getElementById("btn-next-phase"),

        btnRetry: document.getElementById("btn-retry"),
        btnGoMenu: document.getElementById("btn-go-menu"),
        goMatches: document.getElementById("go-matches"),
        goScore: document.getElementById("go-score"),
        goCombo: document.getElementById("go-combo")
      };

      this.bindEvents();
      this.syncMuteButton();
      this.configurePhaseUI(this.engine.phase);
      this.openMainMenu();
    }

    bindEvents() {
      const blurSelf = (e) => {
        if (e && e.currentTarget && typeof e.currentTarget.blur === "function") {
          e.currentTarget.blur();
        }
      };

      this.el.btnStart.addEventListener("click", (e) => {
        blurSelf(e);
        this.menuVisible = false;
        this.engine.start();
      });
      this.el.btnModalStart.addEventListener("click", (e) => {
        blurSelf(e);
        this.menuVisible = false;
        this.engine.start();
      });
      this.el.btnPause.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.pause();
      });
      this.el.btnModalResume.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.start();
      });

      const restartHandler = (e) => {
        blurSelf(e);
        this.menuVisible = false;
        this.engine.reset();
        this.engine.start();
      };
      this.el.btnRestart.addEventListener("click", restartHandler);
      this.el.btnModalPauseRestart.addEventListener("click", restartHandler);
      this.el.btnReplay.addEventListener("click", restartHandler);
      this.el.btnRetry.addEventListener("click", restartHandler);

      const menuHandler = (e) => {
        blurSelf(e);
        this.openMainMenu();
      };
      this.el.btnMenu.addEventListener("click", menuHandler);
      this.el.btnStartMenu.addEventListener("click", menuHandler);
      this.el.btnPauseMenu.addEventListener("click", menuHandler);
      this.el.btnCompleteMenu.addEventListener("click", menuHandler);
      this.el.btnGoMenu.addEventListener("click", menuHandler);

      this.el.btnMute.addEventListener("click", (e) => {
        blurSelf(e);
        const nextMuted = !this.sound.muted;
        this.sound.setMuted(nextMuted);
        this.storage.setMuted(nextMuted);
        this.syncMuteButton();
      });

      this.el.btnSync.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.triggerSync();
      });
      this.el.btnSyncP1.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.triggerSync(1);
      });
      this.el.btnSyncP2.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.triggerSync(2);
      });
      this.el.btnSyncP3.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.triggerSync(3);
      });
      this.el.btnStabilize.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.stabilizePressure();
      });
      this.el.btnPolarity.addEventListener("click", (e) => {
        blurSelf(e);
        this.engine.togglePolarity();
      });

      this.el.btnNextPhase.addEventListener("click", (e) => {
        blurSelf(e);
        const nextId = this.engine.phase.nextPhaseId;
        const nextPhase = nextId ? this.registry.getById(nextId) : null;
        if (nextPhase && nextPhase.implemented) {
          this.selectPhase(nextPhase.id, true);
        } else {
          this.openMainMenu();
        }
      });

      this.engine.on("stateChange", (snap) => this.handleStateChange(snap));
      this.engine.on("feedback", (fb) => this.showToast(fb.message, fb.kind));
      this.engine.on("completed", (res) => this.showCompletion(res));
      this.engine.on("gameover", (snap) => this.showGameOver(snap));
    }

    openMainMenu() {
      if (this.engine.state === "playing") {
        this.engine.pause();
      }
      this.menuVisible = true;
      this.renderMainMenu();
      this.el.overlayMenu.classList.remove("hidden");
      this.el.overlayStart.classList.add("hidden");
      this.el.overlayPause.classList.add("hidden");
      this.el.overlayComplete.classList.add("hidden");
      this.el.overlayGameOver.classList.add("hidden");
    }

    selectPhase(phaseId, autoStart) {
      const phaseConfig = this.registry.getById(phaseId);
      if (!phaseConfig || !phaseConfig.implemented) return;

      this.menuVisible = false;
      this.el.overlayMenu.classList.add("hidden");
      this.engine.setPhase(phaseConfig);
      this.renderer.resize();
      this.configurePhaseUI(phaseConfig);

      if (autoStart) {
        this.engine.start();
      } else {
        this.handleStateChange(this.engine.getSnapshot());
      }
    }

    configurePhaseUI(phase) {
      const isDual =
        phase.mode === "double" ||
        phase.mode === "tempo" ||
        phase.mode === "obstacle" ||
        phase.mode === "current" ||
        phase.mode === "triple" ||
        phase.mode === "precision" ||
        phase.mode === "multitempo" ||
        phase.mode === "hazard" ||
        phase.mode === "pressure" ||
        phase.mode === "magnetic" ||
        phase.mode === "finale3";
      const isTempo = phase.mode === "tempo";
      const isObstacle = phase.mode === "obstacle";
      const isCurrent = phase.mode === "current";
      const isTriple = phase.mode === "triple";
      const isPrecision = phase.mode === "precision";
      const isMultiTempo = phase.mode === "multitempo";
      const isHazard = phase.mode === "hazard";
      const isPressure = phase.mode === "pressure";
      const isMagnetic = phase.mode === "magnetic";
      const isFinale3 = phase.mode === "finale3";
      const isQuantum = phase.mode === "quantum";
      const isEcho = phase.mode === "echo";
      const isChrono = phase.mode === "chrono";
      const isTimeLoop = phase.mode === "timeloop";
      const isCore = phase.mode === "core";
      const isGuardian = phase.mode === "guardian";
      const isCollapse = phase.mode === "collapse";
      const isFinale = phase.mode === "finale";
      const isQuantum = phase.mode === "quantum";
      const isEcho = phase.mode === "echo";
      const isChrono = phase.mode === "chrono";
      const isTimeLoop = phase.mode === "timeloop";
      const isCore = phase.mode === "core";
      const isGuardian = phase.mode === "guardian";
      const isCollapse = phase.mode === "collapse";
      const isFinale = phase.mode === "finale";

      this.el.phaseSubtitle.innerHTML = `LEVEL ${phase.level} – PHASE ${phase.phase}: ${phase.name} <span class="tag-pill" id="phase-difficulty">${phase.difficulty}</span>`;
      this.el.envBadge.textContent = phase.environment;

      // Toggle Phase 2..20 HUD elements
      this.el.platCard.classList.toggle("hidden", !isDual);
      this.el.p3Progress.classList.toggle("hidden", !(isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.balanceCard.classList.toggle("hidden", !(isPrecision || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.resourceCard.classList.toggle("hidden", !isDual);
      this.el.resourceLabel.textContent = isObstacle || isCurrent || isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale ? "BALLAST" : "ENERGY";
      this.el.tempoCard.classList.toggle("hidden", !(isTempo || isMultiTempo));
      this.el.obstacleCard.classList.toggle("hidden", !(isObstacle || isHazard || isFinale3));
      this.el.currentCard.classList.toggle("hidden", !(isCurrent || isTriple));
      this.el.pressureCard.classList.toggle("hidden", !(isPressure || isFinale3));
      this.el.magneticCard.classList.toggle("hidden", !(isMagnetic || isFinale3));
      this.el.quantumCard.classList.toggle("hidden", !(isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.echoCard.classList.toggle("hidden", !(isEcho || isChrono || isTimeLoop || isCore || isCollapse || isFinale));
      this.el.reactorCard.classList.toggle("hidden", !(isChrono || isTimeLoop || isCollapse || isFinale));
      this.el.loopCard.classList.toggle("hidden", !isTimeLoop);
      this.el.coreCard.classList.toggle("hidden", !(isCore || isGuardian));
      this.el.guardianCard.classList.toggle("hidden", !isGuardian);
      this.el.accuracyCard.classList.toggle("hidden", !(isTempo || isObstacle || isCurrent || isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.btnSync.classList.toggle("hidden", isDual);
      this.el.dualSyncGroup.classList.toggle("hidden", !isDual);
      this.el.btnSyncP3.classList.toggle("hidden", !(isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.btnStabilize.classList.toggle("hidden", !(isPressure || isFinale3 || isChrono || isTimeLoop || isCollapse || isFinale));
      this.el.btnPolarity.classList.toggle("hidden", !(isMagnetic || isFinale3));

      // Rebuild progress pips
      const req = phase.rules.requiredMatches;
      this.el.progressTrack.setAttribute("aria-valuemax", String(req));
      this.el.progressPips.innerHTML = "";
      for (let i = 0; i < req; i++) {
        const pip = document.createElement("span");
        pip.className = "pip";
        this.el.progressPips.appendChild(pip);
      }

      // Build dynamic objectives list
      let objDefs;
      if (isFinale) {
        objDefs = [
          { key: "sysQuantum", label: "1. Quantum Resonance System" },
          { key: "sysEcho", label: "2. Temporal Echo System" },
          { key: "sysMagnetic", label: "3. Magnetic Current System" },
          { key: "sysChrono", label: "4. Chrono Reactor System" },
          { key: "sysAbyssal", label: "5. Abyssal Energy System" },
          { key: "stability90", label: "6. Maintain 90%+ stability" }
        ];
      } else if (isCollapse) {
        objDefs = [
          { key: "chamber1", label: "1. Chamber 1 (6x)", countId: "obj-p1-count", max: 6 },
          { key: "chamber2", label: "2. Chamber 2 (6x)", countId: "obj-p2-count", max: 6 },
          { key: "chamber3", label: "3. Chamber 3 (6x)", countId: "obj-p3-count", max: 6 },
          { key: "echoes10", label: "4. Manage 10 echo pulses", countId: "obj-echo-count", max: 10 },
          { key: "sequences5", label: "5. Triple sequences (5x)", countId: "obj-seq-count", max: 5 },
          { key: "overload4", label: "6. Prevent 4 overloads", countId: "obj-reactor-count", max: 4 },
          { key: "stability85", label: "7. Maintain 85%+ stability" },
          { key: "ultimateSeq", label: "8. Ultimate stabilization" }
        ];
      } else if (isGuardian) {
        objDefs = [
          { key: "matches18", label: "1. Complete 18 matches", countId: "obj-match-count", max: 18 },
          { key: "sequences6", label: "2. Triple sequences (6x)", countId: "obj-seq-count", max: 6 },
          { key: "guardian8", label: "3. Adapt 8 Guardian pulses", countId: "obj-guard-count", max: 8 },
          { key: "chambers3", label: "4. Stabilize 3 chambers" },
          { key: "stability85", label: "5. Maintain 85%+ stability" }
        ];
      } else if (isCore) {
        objDefs = [
          { key: "chamber1", label: "1. Activate Chamber 1 (5x)", countId: "obj-p1-count", max: 5 },
          { key: "chamber2", label: "2. Activate Chamber 2 (5x)", countId: "obj-p2-count", max: 5 },
          { key: "chamber3", label: "3. Activate Chamber 3 (5x)", countId: "obj-p3-count", max: 5 },
          { key: "sequences5", label: "4. Triple sequences (5x)", countId: "obj-seq-count", max: 5 },
          { key: "echoes8", label: "5. Manage 8 echo pulses", countId: "obj-echo-count", max: 8 },
          { key: "stability85", label: "6. Reach 85%+ stability" },
          { key: "coreActivation", label: "7. Final Core Activation" }
        ];
      } else if (isTimeLoop) {
        objDefs = [
          { key: "matches20", label: "1. Complete 20 matches", countId: "obj-match-count", max: 20 },
          { key: "sequences5", label: "2. Triple sequences (5x)", countId: "obj-seq-count", max: 5 },
          { key: "echoes10", label: "3. Manage 10 echo replays", countId: "obj-echo-count", max: 10 },
          { key: "reactor5", label: "4. Stabilize Reactor (5x)", countId: "obj-reactor-count", max: 5 },
          { key: "stability80", label: "5. Maintain 80%+ stability" }
        ];
      } else if (isChrono) {
        objDefs = [
          { key: "p1Matches5", label: "1. Sync Platform 1 (5x)", countId: "obj-p1-count", max: 5 },
          { key: "p2Matches5", label: "2. Sync Platform 2 (5x)", countId: "obj-p2-count", max: 5 },
          { key: "p3Matches5", label: "3. Sync Platform 3 (5x)", countId: "obj-p3-count", max: 5 },
          { key: "reactor4", label: "4. Stabilize Reactor (4x)", countId: "obj-reactor-count", max: 4 },
          { key: "echoes8", label: "5. Manage 8 echo pulses", countId: "obj-echo-count", max: 8 },
          { key: "sequences4", label: "6. Triple sequences (4x)", countId: "obj-seq-count", max: 4 },
          { key: "stability75", label: "7. Maintain 75%+ stability" }
        ];
      } else if (isEcho) {
        objDefs = [
          { key: "matches18", label: "1. Complete 18 matches", countId: "obj-match-count", max: 18 },
          { key: "sequences4", label: "2. Triple sequences", countId: "obj-seq-count", max: 4 },
          { key: "echoes6", label: "3. Manage 6 echo pulses", countId: "obj-echo-count", max: 6 },
          { key: "consecutiveEcho3", label: "4. 3 consecutive echo syncs" },
          { key: "stability75", label: "5. Maintain 75%+ stability" }
        ];
      } else if (isQuantum) {
        objDefs = [
          { key: "p1Matches4", label: "1. Stabilize Quantum P1", countId: "obj-p1-count", max: 4 },
          { key: "p2Matches4", label: "2. Stabilize Quantum P2", countId: "obj-p2-count", max: 4 },
          { key: "p3Matches4", label: "3. Stabilize Quantum P3", countId: "obj-p3-count", max: 4 },
          { key: "sequences4", label: "4. Triple sequences", countId: "obj-seq-count", max: 4 },
          { key: "stability80", label: "5. Reach 80% stability" }
        ];
      } else if (isFinale3) {
        objDefs = [
          { key: "sequences4", label: "1. Triple sequences", countId: "obj-seq-count", max: 4 },
          { key: "hazardFree3", label: "2. Hazard-free seqs", countId: "obj-hf-count", max: 3 },
          { key: "magSeq3", label: "3. Magnetic seqs", countId: "obj-mg-count", max: 3 },
          { key: "pressureStable", label: "4. Maintain pressure stability" },
          { key: "completeMatches", label: "5. Complete 20 matches", countId: "obj-match-count", max: 20 }
        ];
      } else if (isMagnetic) {
        objDefs = [
          { key: "p1Pos4", label: "1. +Polarity P1", countId: "obj-p1-count", max: 4 },
          { key: "p2Neg4", label: "2. -Polarity P2", countId: "obj-p2-count", max: 4 },
          { key: "p3Flux4", label: "3. Flux field P3", countId: "obj-p3-count", max: 4 },
          { key: "magSeq3", label: "4. Mag sequences", countId: "obj-mg-count", max: 3 },
          { key: "completeMatches", label: "5. Complete 18 matches", countId: "obj-match-count", max: 18 }
        ];
      } else if (isPressure) {
        objDefs = [
          { key: "p1Matches4", label: "1. Low-P & sync P1", countId: "obj-p1-count", max: 4 },
          { key: "p2Matches4", label: "2. Med-P & sync P2", countId: "obj-p2-count", max: 4 },
          { key: "p3Matches4", label: "3. High-P & sync P3", countId: "obj-p3-count", max: 4 },
          { key: "stableSeq3", label: "4. Stable sequences", countId: "obj-st-count", max: 3 },
          { key: "completeMatches", label: "5. Complete 15 matches", countId: "obj-match-count", max: 15 }
        ];
      } else if (isHazard) {
        objDefs = [
          { key: "p1Matches4", label: "1. Zone 1 & sync P1", countId: "obj-p1-count", max: 4 },
          { key: "p2Matches4", label: "2. Zone 2 & sync P2", countId: "obj-p2-count", max: 4 },
          { key: "p3Matches4", label: "3. Rotor zone & sync P3", countId: "obj-p3-count", max: 4 },
          { key: "hazardFree3", label: "4. Hazard-free seqs", countId: "obj-hf-count", max: 3 },
          { key: "completeMatches", label: "5. Complete 15 matches", countId: "obj-match-count", max: 15 }
        ];
      } else if (isMultiTempo) {
        objDefs = [
          { key: "p1Matches4", label: "1. Sync P1 (Slow)", countId: "obj-p1-count", max: 4 },
          { key: "p2Matches4", label: "2. Sync P2 (Med)", countId: "obj-p2-count", max: 4 },
          { key: "p3Matches4", label: "3. Sync P3 (Fast)", countId: "obj-p3-count", max: 4 },
          { key: "simultaneous3", label: "4. Simultaneous seqs", countId: "obj-sim-count", max: 3 },
          { key: "completeMatches", label: "5. Complete 18 matches", countId: "obj-match-count", max: 18 }
        ];
      } else if (isPrecision) {
        objDefs = [
          { key: "p1Matches3", label: "1. Balance W1 & sync P1", countId: "obj-p1-count", max: 3 },
          { key: "p2Matches3", label: "2. Balance W2 & sync P2", countId: "obj-p2-count", max: 3 },
          { key: "p3Matches3", label: "3. Balance W3 & sync P3", countId: "obj-p3-count", max: 3 },
          { key: "allBalanced", label: "4. Balance all 3 pendulums" },
          { key: "completeMatches", label: "5. Complete 15 matches", countId: "obj-match-count", max: 15 }
        ];
      } else if (isTriple) {
        objDefs = [
          { key: "p1Matches4", label: "1. Sync Platform 1", countId: "obj-p1-count", max: 4 },
          { key: "p2Matches4", label: "2. Sync Platform 2", countId: "obj-p2-count", max: 4 },
          { key: "p3Matches4", label: "3. Sync Platform 3", countId: "obj-p3-count", max: 4 },
          { key: "sequences3", label: "4. Triple sequences", countId: "obj-seq-count", max: 3 },
          { key: "completeMatches", label: "5. Complete 21 matches", countId: "obj-match-count", max: 21 }
        ];
      } else if (isCurrent) {
        objDefs = [
          { key: "p1Calm3", label: "1. P1 under calm current", countId: "obj-p1c-count", max: 3 },
          { key: "p2Changing3", label: "2. P2 changing currents", countId: "obj-p2c-count", max: 3 },
          { key: "compLeftRight4", label: "3. Left & Right comp.", customHtml: ' (<span id="obj-lr-count">L0/2·R0/2</span>)' },
          { key: "completeMatches", label: "4. Complete 12 matches", countId: "obj-match-count", max: 12 }
        ];
      } else if (isObstacle) {
        objDefs = [
          { key: "p1Matches3", label: "1. Sync Platform 1 (3×)", countId: "obj-p1-count", max: 3 },
          { key: "p2Clean3", label: "2. Avoid obstacles & sync P2 (3×)", countId: "obj-p2-count", max: 3 },
          { key: "depthBarriers2", label: "3. Breach Depth Barriers (2×)", countId: "obj-db-count", max: 2 },
          { key: "completeMatches", label: "4. Complete 12 matches", countId: "obj-match-count", max: 12 }
        ];
      } else if (isTempo) {
        objDefs = [
          { key: "p1Normal3", label: "1. P1 Normal Tempo (3×)", countId: "obj-p1n-count", max: 3 },
          { key: "p2Fast3", label: "2. P2 Fast Tempo (3×)", countId: "obj-p2f-count", max: 3 },
          { key: "alternating4", label: "3. Alternating Tempo (4×)", countId: "obj-alt-count", max: 4 },
          { key: "completeMatches", label: "4. Complete 10 matches", countId: "obj-match-count", max: 10 }
        ];
      } else if (isDual) {
        objDefs = [
          { key: "p1Matches3", label: "1. Sync Platform 1 (3 times)", countId: "obj-p1-count", max: 3 },
          { key: "p2Matches3", label: "2. Sync Platform 2 (3 times)", countId: "obj-p2-count", max: 3 },
          { key: "consecutiveBoth", label: "3. Sync both platforms consecutively" },
          { key: "completeMatches", label: "4. Complete 8 total matches", countId: "obj-match-count", max: 8 }
        ];
      } else {
        objDefs = [
          { key: "moveNode1", label: "1. Slide first pendulum weight" },
          { key: "moveNode2", label: "2. Slide second pendulum weight" },
          { key: "syncWeights", label: "3. Match platform cadence" },
          { key: "completeMatches", label: "4. Complete 5 sync matches", countId: "obj-match-count", max: 5 }
        ];
      }

      this.el.objectivesList.innerHTML = "";
      objDefs.forEach((o, idx) => {
        const li = document.createElement("li");
        li.className = idx === 0 ? "obj-item active" : "obj-item";
        li.setAttribute("data-obj", o.key);
        const countHtml = o.customHtml
          ? o.customHtml
          : o.countId
            ? ` (<span id="${o.countId}">0</span>/${o.max})`
            : "";
        li.innerHTML = `<span class="obj-check"></span><span class="obj-text">${o.label}${countHtml}</span>`;
        this.el.objectivesList.appendChild(li);
      });

      // Populate Start Briefing Overlay
      this.el.startTitle.textContent = `LEVEL ${phase.level} – PHASE ${phase.phase}: ${phase.name.toUpperCase()}`;
      this.el.startDiff.textContent = phase.difficulty;
      this.el.startCat.textContent = phase.category;
      this.el.startEnv.textContent = phase.environment;
      const briefing = phase.briefing || {
        description: `${phase.name} — ${phase.category} in ${phase.environment}.`,
        steps: [
          "Balance all three pendulums inside their target zones.",
          "Synchronize each platform when its cadence aligns.",
          "Complete all phase objectives before the timer runs out."
        ]
      };
      this.el.startDesc.textContent = briefing.description;

      this.el.startHowto.innerHTML = "";
      briefing.steps.forEach((step, idx) => {
        const row = document.createElement("div");
        row.className = "howto-step";
        row.innerHTML = `<span class="howto-num">${idx + 1}</span><span>${step}</span>`;
        this.el.startHowto.appendChild(row);
      });

      this.el.btnModalStart.textContent = `▶ Start Phase ${phase.phase}`;
      this.el.btnReplay.textContent = `↻ Replay Phase ${phase.phase}`;

      this.updateLiveHud(this.engine.getSnapshot());
    }

    renderMainMenu() {
      const progress = this.storage.getProgress();
      const phases = this.registry.getAll();
      const playablePhases = phases.filter((p) => p.implemented);

      this.el.menuPhaseCards.innerHTML = "";
      playablePhases.forEach((p) => {
        const rec = progress.completedPhases[p.id];
        const card = document.createElement("div");
        card.className = p.id === "L5P20" ? "phase-select-card featured" : "phase-select-card";

        const starsStr = rec ? "★".repeat(rec.stars) + "☆".repeat(3 - rec.stars) : "Not completed";
        const statsLine = rec
          ? `${starsStr} · Best: ${rec.bestScore} pts (${rec.bestTime.toFixed(1)}s)`
          : `${p.difficulty} · ${p.rules.durationSeconds}s · ${p.rules.requiredMatches} matches`;

        card.innerHTML = `
          <div class="phase-card-top">
            <span class="phase-card-id">LEVEL ${p.level} – PHASE ${p.phase}</span>
            <span class="tag-pill">${p.difficulty}</span>
          </div>
          <h3 class="phase-card-title">${p.name}</h3>
          <p class="phase-card-desc">${(p.briefing && p.briefing.description) || `${p.category} · ${p.environment}`}</p>
          <div class="phase-card-stats">${statsLine}</div>
          <button type="button" class="btn btn-primary btn-md" data-play-phase="${p.id}">
            ▶ Play Phase ${p.phase}
          </button>
        `;
        this.el.menuPhaseCards.appendChild(card);
      });

      this.el.menuPhaseCards.querySelectorAll("[data-play-phase]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetId = btn.getAttribute("data-play-phase");
          this.selectPhase(targetId, false);
        });
      });

      // 20-Phase Roadmap Grid
      this.el.roadmapGrid.innerHTML = "";
      phases.forEach((p) => {
        const unlocked = progress.unlockedPhases.includes(p.id);
        const rec = progress.completedPhases[p.id];
        const cell = document.createElement("div");
        const statusClass = p.implemented ? "playable" : unlocked ? "unlocked" : "locked";
        cell.className = `roadmap-cell ${statusClass}`;

        let statusText = "🔒 Locked";
        if (rec) {
          statusText = `★${rec.stars}/3 · ${rec.bestScore}`;
        } else if (p.implemented) {
          statusText = "▶ Playable";
        } else if (unlocked) {
          statusText = "🔓 Unlocked";
        }

        cell.innerHTML = `
          <div class="roadmap-cell-id">L${p.level}·P${p.phase}</div>
          <div class="roadmap-cell-name" title="${p.name}">${p.name}</div>
          <div class="roadmap-cell-status">${statusText}</div>
        `;
        this.el.roadmapGrid.appendChild(cell);
      });
    }

    syncMuteButton() {
      const muted = this.sound.muted;
      this.el.btnMute.textContent = muted ? "🔇" : "🔊";
      this.el.btnMute.setAttribute("aria-pressed", String(muted));
    }

    showToast(message, kind) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      const toast = this.el.toast;
      toast.textContent = message;
      toast.className = `feedback-toast visible ${kind || ""}`.trim();
      this.toastTimer = setTimeout(() => {
        toast.classList.remove("visible");
      }, 2200);
    }

    handleStateChange(snap) {
      if (this.menuVisible) return;
      const st = snap.state;

      this.el.overlayMenu.classList.add("hidden");
      this.el.overlayStart.classList.toggle("hidden", st !== "ready");
      this.el.overlayPause.classList.toggle("hidden", st !== "paused");
      this.el.overlayComplete.classList.toggle("hidden", st !== "completed");
      this.el.overlayGameOver.classList.toggle("hidden", st !== "gameover");

      if (st === "playing") {
        this.el.btnStart.disabled = true;
        this.el.btnStart.innerHTML = '<span class="btn-icon">▶</span> Running';
        this.el.btnPause.disabled = false;
      } else if (st === "paused") {
        this.el.btnStart.disabled = false;
        this.el.btnStart.innerHTML = '<span class="btn-icon">▶</span> Resume';
        this.el.btnPause.disabled = true;
      } else {
        this.el.btnStart.disabled = st === "completing";
        this.el.btnStart.innerHTML = '<span class="btn-icon">▶</span> Start';
        this.el.btnPause.disabled = true;
      }

      this.updateLiveHud(snap);
    }

    updateLiveHud(snap) {
      const isDual =
        snap.mode === "double" ||
        snap.mode === "tempo" ||
        snap.mode === "obstacle" ||
        snap.mode === "current" ||
        snap.mode === "triple" ||
        snap.mode === "precision" ||
        snap.mode === "multitempo" ||
        snap.mode === "hazard" ||
        snap.mode === "pressure" ||
        snap.mode === "magnetic" ||
        snap.mode === "finale3";
      const isTempo = snap.mode === "tempo";
      const isObstacle = snap.mode === "obstacle";
      const isCurrent = snap.mode === "current";
      const isTriple = snap.mode === "triple";
      const isPrecision = snap.mode === "precision";
      const isMultiTempo = snap.mode === "multitempo";
      const isHazard = snap.mode === "hazard";
      const isPressure = snap.mode === "pressure";
      const isMagnetic = snap.mode === "magnetic";
      const isFinale3 = snap.mode === "finale3";
      const isQuantum = snap.mode === "quantum";
      const isEcho = snap.mode === "echo";
      const isChrono = snap.mode === "chrono";
      const isTimeLoop = snap.mode === "timeloop";
      const isCore = snap.mode === "core";
      const isGuardian = snap.mode === "guardian";
      const isCollapse = snap.mode === "collapse";
      const isFinale = snap.mode === "finale";

      // Timer
      const timeRem = Number.isFinite(snap.timeRemaining) ? snap.timeRemaining : 0;
      this.el.timer.textContent = `${timeRem.toFixed(1)}s`;
      this.el.timerCard.classList.toggle("warning", timeRem <= 15 && timeRem > 9);
      this.el.timerCard.classList.toggle("critical", timeRem <= 9 && snap.state === "playing");

      // Score & Combo Multiplier
      this.el.score.textContent = String(snap.score);
      this.el.combo.textContent = isDual && snap.combo > 0
        ? `${snap.combo}x (×${(snap.comboMultiplier || 1).toFixed(1)})`
        : `${snap.combo}x`;
      this.el.comboCard.classList.toggle("active", snap.combo > 0);

      // Resource Indicator & Platform counters (Phase 2, 3, 4, 5)
      if (isDual) {
        const energyVal = isObstacle || isCurrent || isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale ? snap.ballastEnergy : snap.resourceEnergy;
        this.el.energy.textContent = `${energyVal}%`;
        this.el.resourceCard.classList.toggle("low", energyVal <= 30);

        const p1 = snap.platforms[0];
        const p2 = snap.platforms[1];
        this.el.p1Progress.textContent = isTempo
          ? `P1 ${snap.tempo.p1NormalMatches}/3`
          : isCurrent
            ? `P1 ${snap.current.p1CalmMatches}/3`
            : `P1 ${p1.matches}/${p1.requiredMatches}`;
        this.el.p2Progress.textContent = isTempo
          ? `P2 ${snap.tempo.p2FastMatches}/3`
          : isCurrent
            ? `P2 ${snap.current.p2ChangingMatches}/3`
            : `P2 ${p2.matches}/${p2.requiredMatches}`;
        this.el.p1Progress.classList.toggle(
          "done",
          isTempo
            ? snap.objectives.p1Normal3
            : isCurrent
              ? snap.objectives.p1Calm3
              : p1.matches >= p1.requiredMatches
        );
        this.el.p2Progress.classList.toggle(
          "done",
          isTempo
            ? snap.objectives.p2Fast3
            : isCurrent
              ? snap.objectives.p2Changing3
              : isObstacle
                ? snap.objectives.p2Clean3
                : p2.matches >= p2.requiredMatches
        );
        if ((isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3) && snap.platforms[2]) {
          const p3 = snap.platforms[2];
          this.el.p3Progress.textContent = `P3 ${p3.matches}/${p3.requiredMatches}`;
          this.el.p3Progress.classList.toggle("done", p3.matches >= p3.requiredMatches);
        }
        if ((isPrecision || isMagnetic || isFinale3) && Array.isArray(snap.pendulumBalances)) {
          this.el.bal1.textContent = `W1 ${snap.pendulumBalances[0] || 0}%`;
          this.el.bal2.textContent = `W2 ${snap.pendulumBalances[1] || 0}%`;
          this.el.bal3.textContent = `W3 ${snap.pendulumBalances[2] || 0}%`;
        }
      }

      // Phase 3 Tempo Mode & Accuracy HUD
      if (isTempo && snap.tempo) {
        const tm = snap.tempo;
        this.el.tempoCard.classList.remove("fast", "alternating", "shifting");
        if (tm.pendingMode) {
          this.el.tempoCard.classList.add("shifting");
          this.el.tempoText.textContent = `SHIFT ${tm.warningTimer.toFixed(1)}s`;
        } else {
          if (tm.mode === "fast") this.el.tempoCard.classList.add("fast");
          if (tm.mode === "alternating") this.el.tempoCard.classList.add("alternating");
          this.el.tempoText.textContent = tm.mode.toUpperCase();
        }
      }

      // Phase 5 & 6 Current Direction & Strength HUD
      if ((isCurrent || isTriple) && snap.current) {
        const cur = snap.current;
        this.el.currentCard.classList.remove("left", "right", "shifting");
        if (cur.pendingMode) {
          this.el.currentCard.classList.add("shifting");
          this.el.currentDir.textContent = `⚠ SHIFT ${cur.warningTimer.toFixed(1)}s`;
          this.el.currentStrength.textContent = cur.pendingMode === "left" ? "NEXT: ◀ LEFT" : "NEXT: RIGHT ▶";
        } else {
          if (cur.mode === "left") {
            this.el.currentCard.classList.add("left");
            this.el.currentDir.textContent = "◀ LEFT";
          } else if (cur.mode === "right") {
            this.el.currentCard.classList.add("right");
            this.el.currentDir.textContent = "RIGHT ▶";
          } else {
            this.el.currentDir.textContent = "~ CALM";
          }
          this.el.currentStrength.textContent = `${cur.strengthPct}% FORCE`;
        }
      }

      if ((isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale) && snap.quantum) {
        const q = snap.quantum;
        this.el.quantumCard.classList.toggle("shifting", Boolean(q.pendingEvent) || q.unstableTimer > 0);
        this.el.quantumVal.textContent = `${q.state.toUpperCase()} ${q.energy}%`;
        this.el.quantumSub.textContent = q.pendingEvent
          ? `⚠ ${q.pendingEvent.toUpperCase()} ${q.warningTimer.toFixed(1)}s`
          : `STABILITY ${q.stabilityPct}%`;
      }

      if ((isCore || isGuardian) && snap.core) {
        const c = snap.core;
        this.el.coreCard.classList.toggle("shifting", c.state === "awakening");
        this.el.coreVal.textContent = `${c.state.replace("_", " ").toUpperCase()} ${c.energy}%`;
        this.el.coreSub.textContent = `CHAMBERS ${c.chambersActivated} / 3`;
      }

      if (isGuardian && snap.guardian) {
        const g = snap.guardian;
        this.el.guardianCard.classList.toggle("shifting", g.activePulseTimer > 0 || g.warningTimer > 0);
        this.el.guardianVal.textContent = `${g.pulsesAdapted} / 8`;
        this.el.guardianSub.textContent = g.activePulseTimer > 0
          ? `PULSE ACTIVE ${g.activePulseTimer.toFixed(1)}s`
          : g.warningTimer > 0
            ? `⚠ PULSE IN ${g.warningTimer.toFixed(1)}s`
            : `ENERGY ${g.energy}%`;
      }

      if ((isEcho || isChrono || isTimeLoop || isCore || isCollapse || isFinale) && snap.echo) {
        const ec = snap.echo;
        const nextPulse = ec.pulses.length > 0 ? ec.pulses[0] : null;
        this.el.echoCard.classList.toggle("shifting", Boolean(nextPulse && nextPulse.activeWindow));
        this.el.echoVal.textContent = `${ec.echoesManaged} / ${isTimeLoop || isCollapse ? 10 : isChrono || isCore ? 8 : 6}`;
        this.el.echoSub.textContent = nextPulse
          ? nextPulse.activeWindow
            ? `P${nextPulse.platformId} ECHO READY!`
            : `P${nextPulse.platformId} IN ${Math.max(0, nextPulse.remaining).toFixed(1)}s`
          : `STREAK ${ec.consecutiveEchoSyncs} / 3`;
      }

      if (isCore && snap.core) {
        const c = snap.core;
        this.el.coreCard.classList.toggle("shifting", c.state === "awakening");
        this.el.coreVal.textContent = `${c.state.replace("_", " ").toUpperCase()} ${c.energy}%`;
        this.el.coreSub.textContent = `CHAMBERS ${c.chambersActivated} / 3`;
      }

      if ((isChrono || isTimeLoop || isCollapse || isFinale) && snap.reactor) {
        const r = snap.reactor;
        this.el.reactorCard.classList.toggle("shifting", r.state !== "normal");
        this.el.reactorVal.textContent = `${r.state.toUpperCase()} ${r.energy}%`;
        this.el.reactorSub.textContent = `STABILIZED ${r.stabilizations} / ${isTimeLoop ? 5 : 4}`;
      }

      if (isTimeLoop && snap.timeloop) {
        const tl = snap.timeloop;
        const rem = Math.max(0, tl.cycleDuration - tl.cycleTimer);
        this.el.loopVal.textContent = `CYCLE ${tl.cycle}`;
        this.el.loopSub.textContent = `${tl.direction === 1 ? "FORWARD" : "INVERTED"} · ${rem.toFixed(1)}s`;
      }

      if (isMagnetic && snap.magnetic) {
        const p1c = document.getElementById("obj-p1-count");
        const p2c = document.getElementById("obj-p2-count");
        const p3c = document.getElementById("obj-p3-count");
        const mgc = document.getElementById("obj-mg-count");
        if (p1c) p1c.textContent = String(Math.min(snap.magnetic.p1PosMatches, 4));
        if (p2c) p2c.textContent = String(Math.min(snap.magnetic.p2NegMatches, 4));
        if (p3c) p3c.textContent = String(Math.min(snap.magnetic.p3FluxMatches, 4));
        if (mgc) mgc.textContent = String(Math.min(snap.magnetic.magSequences, 3));
      } else if (isPressure && snap.pressure) {
        const p1c = document.getElementById("obj-p1-count");
        const p2c = document.getElementById("obj-p2-count");
        const p3c = document.getElementById("obj-p3-count");
        const stc = document.getElementById("obj-st-count");
        if (p1c) p1c.textContent = String(Math.min(snap.platforms[0].matches, 4));
        if (p2c) p2c.textContent = String(Math.min(snap.platforms[1].matches, 4));
        if (p3c) p3c.textContent = String(Math.min(snap.platforms[2].matches, 4));
        if (stc) stc.textContent = String(Math.min(snap.pressure.stableSequences, 3));
      } else if (isHazard && snap.hazards) {
        const p1c = document.getElementById("obj-p1-count");
        const p2c = document.getElementById("obj-p2-count");
        const p3c = document.getElementById("obj-p3-count");
        const hfc = document.getElementById("obj-hf-count");
        if (p1c) p1c.textContent = String(Math.min(snap.platforms[0].matches, 4));
        if (p2c) p2c.textContent = String(Math.min(snap.platforms[1].matches, 4));
        if (p3c) p3c.textContent = String(Math.min(snap.platforms[2].matches, 4));
        if (hfc) hfc.textContent = String(Math.min(snap.hazards.hazardFreeSequences, 3));
      } else if (isMultiTempo && snap.multiTempo) {
        const mt = snap.multiTempo;
        this.el.tempoCard.classList.remove("fast", "alternating", "shifting");
        if (mt.pendingMode) {
          this.el.tempoCard.classList.add("shifting");
          this.el.tempoText.textContent = `SHIFT ${mt.warningTimer.toFixed(1)}s`;
        } else {
          if (mt.mode === "fast") this.el.tempoCard.classList.add("fast");
          if (mt.mode === "medium") this.el.tempoCard.classList.add("alternating");
          this.el.tempoText.textContent = mt.mode.toUpperCase();
        }
      }

      if ((isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale) && snap.quantum) {
        const q = snap.quantum;
        this.el.quantumCard.classList.toggle("shifting", Boolean(q.pendingEvent) || q.unstableTimer > 0);
        this.el.quantumVal.textContent = `${q.state.toUpperCase()} ${q.energy}%`;
        this.el.quantumSub.textContent = q.pendingEvent
          ? `⚠ ${q.pendingEvent.toUpperCase()} ${q.warningTimer.toFixed(1)}s`
          : `STABILITY ${q.stabilityPct}%`;
      }

      if ((isCore || isGuardian) && snap.core) {
        const c = snap.core;
        this.el.coreCard.classList.toggle("shifting", c.state === "awakening");
        this.el.coreVal.textContent = `${c.state.replace("_", " ").toUpperCase()} ${c.energy}%`;
        this.el.coreSub.textContent = `CHAMBERS ${c.chambersActivated} / 3`;
      }

      if (isGuardian && snap.guardian) {
        const g = snap.guardian;
        this.el.guardianCard.classList.toggle("shifting", g.activePulseTimer > 0 || g.warningTimer > 0);
        this.el.guardianVal.textContent = `${g.pulsesAdapted} / 8`;
        this.el.guardianSub.textContent = g.activePulseTimer > 0
          ? `PULSE ACTIVE ${g.activePulseTimer.toFixed(1)}s`
          : g.warningTimer > 0
            ? `⚠ PULSE IN ${g.warningTimer.toFixed(1)}s`
            : `ENERGY ${g.energy}%`;
      }

      if ((isEcho || isChrono || isTimeLoop || isCore || isCollapse || isFinale) && snap.echo) {
        const ec = snap.echo;
        const nextPulse = ec.pulses.length > 0 ? ec.pulses[0] : null;
        this.el.echoCard.classList.toggle("shifting", Boolean(nextPulse && nextPulse.activeWindow));
        this.el.echoVal.textContent = `${ec.echoesManaged} / ${isTimeLoop || isCollapse ? 10 : isChrono || isCore ? 8 : 6}`;
        this.el.echoSub.textContent = nextPulse
          ? nextPulse.activeWindow
            ? `P${nextPulse.platformId} ECHO READY!`
            : `P${nextPulse.platformId} IN ${Math.max(0, nextPulse.remaining).toFixed(1)}s`
          : `STREAK ${ec.consecutiveEchoSyncs} / 3`;
      }

      if (isCore && snap.core) {
        const c = snap.core;
        this.el.coreCard.classList.toggle("shifting", c.state === "awakening");
        this.el.coreVal.textContent = `${c.state.replace("_", " ").toUpperCase()} ${c.energy}%`;
        this.el.coreSub.textContent = `CHAMBERS ${c.chambersActivated} / 3`;
      }

      if ((isChrono || isTimeLoop || isCollapse || isFinale) && snap.reactor) {
        const r = snap.reactor;
        this.el.reactorCard.classList.toggle("shifting", r.state !== "normal");
        this.el.reactorVal.textContent = `${r.state.toUpperCase()} ${r.energy}%`;
        this.el.reactorSub.textContent = `STABILIZED ${r.stabilizations} / ${isTimeLoop ? 5 : 4}`;
      }

      if (isTimeLoop && snap.timeloop) {
        const tl = snap.timeloop;
        const rem = Math.max(0, tl.cycleDuration - tl.cycleTimer);
        this.el.loopVal.textContent = `CYCLE ${tl.cycle}`;
        this.el.loopSub.textContent = `${tl.direction === 1 ? "FORWARD" : "INVERTED"} · ${rem.toFixed(1)}s`;
      }

      if (isMagnetic && snap.magnetic) {
        const p1c = document.getElementById("obj-p1-count");
        const p2c = document.getElementById("obj-p2-count");
        const p3c = document.getElementById("obj-p3-count");
        const mgc = document.getElementById("obj-mg-count");
        if (p1c) p1c.textContent = String(Math.min(snap.magnetic.p1PosMatches, 4));
        if (p2c) p2c.textContent = String(Math.min(snap.magnetic.p2NegMatches, 4));
        if (p3c) p3c.textContent = String(Math.min(snap.magnetic.p3FluxMatches, 4));
        if (mgc) mgc.textContent = String(Math.min(snap.magnetic.magSequences, 3));
      } else if (isPressure && snap.pressure) {
        const pr = snap.pressure;
        this.el.pressureCard.classList.toggle("shifting", Boolean(pr.pendingEvent));
        this.el.pressureVal.textContent = pr.pendingEvent
          ? `⚠ ${pr.pendingEvent.toUpperCase()} ${pr.warningTimer.toFixed(1)}s`
          : `${pr.level}% · ${pr.mode.toUpperCase()}`;
        this.el.pressureSub.textContent = `STABILITY ${pr.stabilityPct}%`;
      }

      if ((isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale) && snap.quantum) {
        const q = snap.quantum;
        this.el.quantumCard.classList.toggle("shifting", Boolean(q.pendingEvent) || q.unstableTimer > 0);
        this.el.quantumVal.textContent = `${q.state.toUpperCase()} ${q.energy}%`;
        this.el.quantumSub.textContent = q.pendingEvent
          ? `⚠ ${q.pendingEvent.toUpperCase()} ${q.warningTimer.toFixed(1)}s`
          : `STABILITY ${q.stabilityPct}%`;
      }

      if ((isCore || isGuardian) && snap.core) {
        const c = snap.core;
        this.el.coreCard.classList.toggle("shifting", c.state === "awakening");
        this.el.coreVal.textContent = `${c.state.replace("_", " ").toUpperCase()} ${c.energy}%`;
        this.el.coreSub.textContent = `CHAMBERS ${c.chambersActivated} / 3`;
      }

      if (isGuardian && snap.guardian) {
        const g = snap.guardian;
        this.el.guardianCard.classList.toggle("shifting", g.activePulseTimer > 0 || g.warningTimer > 0);
        this.el.guardianVal.textContent = `${g.pulsesAdapted} / 8`;
        this.el.guardianSub.textContent = g.activePulseTimer > 0
          ? `PULSE ACTIVE ${g.activePulseTimer.toFixed(1)}s`
          : g.warningTimer > 0
            ? `⚠ PULSE IN ${g.warningTimer.toFixed(1)}s`
            : `ENERGY ${g.energy}%`;
      }

      if ((isEcho || isChrono || isTimeLoop || isCore || isCollapse || isFinale) && snap.echo) {
        const ec = snap.echo;
        const nextPulse = ec.pulses.length > 0 ? ec.pulses[0] : null;
        this.el.echoCard.classList.toggle("shifting", Boolean(nextPulse && nextPulse.activeWindow));
        this.el.echoVal.textContent = `${ec.echoesManaged} / ${isTimeLoop || isCollapse ? 10 : isChrono || isCore ? 8 : 6}`;
        this.el.echoSub.textContent = nextPulse
          ? nextPulse.activeWindow
            ? `P${nextPulse.platformId} ECHO READY!`
            : `P${nextPulse.platformId} IN ${Math.max(0, nextPulse.remaining).toFixed(1)}s`
          : `STREAK ${ec.consecutiveEchoSyncs} / 3`;
      }

      if (isCore && snap.core) {
        const c = snap.core;
        this.el.coreCard.classList.toggle("shifting", c.state === "awakening");
        this.el.coreVal.textContent = `${c.state.replace("_", " ").toUpperCase()} ${c.energy}%`;
        this.el.coreSub.textContent = `CHAMBERS ${c.chambersActivated} / 3`;
      }

      if ((isChrono || isTimeLoop || isCollapse || isFinale) && snap.reactor) {
        const r = snap.reactor;
        this.el.reactorCard.classList.toggle("shifting", r.state !== "normal");
        this.el.reactorVal.textContent = `${r.state.toUpperCase()} ${r.energy}%`;
        this.el.reactorSub.textContent = `STABILIZED ${r.stabilizations} / ${isTimeLoop ? 5 : 4}`;
      }

      if (isTimeLoop && snap.timeloop) {
        const tl = snap.timeloop;
        const rem = Math.max(0, tl.cycleDuration - tl.cycleTimer);
        this.el.loopVal.textContent = `CYCLE ${tl.cycle}`;
        this.el.loopSub.textContent = `${tl.direction === 1 ? "FORWARD" : "INVERTED"} · ${rem.toFixed(1)}s`;
      }

      if (isMagnetic && snap.magnetic) {
        const mg = snap.magnetic;
        this.el.magneticCard.classList.toggle("shifting", Boolean(mg.pendingZone));
        this.el.magVal.textContent = mg.playerPolarity === 1 ? "+ POSITIVE" : "- NEGATIVE";
        this.el.magSub.textContent = mg.pendingZone
          ? `⚠ ${mg.pendingZone.toUpperCase()} ${mg.warningTimer.toFixed(1)}s`
          : `FIELD ${mg.fieldPolarity === 1 ? "+" : "-"} · ${mg.strengthPct}%`;
        this.el.polarityLabel.textContent = mg.playerPolarity === 1 ? "POLARITY +" : "POLARITY -";
      }

      if (isTempo || isObstacle || isCurrent || isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3) {
        this.el.accuracyText.textContent = snap.hasAccuracySample ? `${snap.accuracy}%` : "--%";
      }

      // Phase 4, 9 & 12 Obstacle / Hazard Warning Status HUD
      if ((isObstacle || isHazard || isFinale3) && snap.obstacleStatus) {
        const os = snap.obstacleStatus;
        this.el.obstacleCard.classList.remove("warn", "danger", "info");
        if (os.level === "warn" || os.level === "danger" || os.level === "info") {
          this.el.obstacleCard.classList.add(os.level);
        }
        this.el.obstacleStatus.textContent = os.label;
      }

      // Overall Progress bar & pips
      const pct = Math.min(100, (snap.matchesCompleted / snap.requiredMatches) * 100);
      this.el.matches.textContent = `${snap.matchesCompleted} / ${snap.requiredMatches}`;
      this.el.progressTrack.setAttribute("aria-valuenow", String(snap.matchesCompleted));
      this.el.progressFill.style.width = `${pct}%`;
      Array.from(this.el.progressPips.children).forEach((pip, idx) => {
        pip.classList.toggle("filled", idx < snap.matchesCompleted);
      });

      // Dynamic Objectives checklist
      const matchCountEl = document.getElementById("obj-match-count");
      if (matchCountEl) matchCountEl.textContent = String(Math.min(snap.matchesCompleted, snap.requiredMatches));

      if (isPrecision) {
        const p1c = document.getElementById("obj-p1-count");
        const p2c = document.getElementById("obj-p2-count");
        const p3c = document.getElementById("obj-p3-count");
        if (p1c) p1c.textContent = String(Math.min(snap.platforms[0].matches, 3));
        if (p2c) p2c.textContent = String(Math.min(snap.platforms[1].matches, 3));
        if (p3c) p3c.textContent = String(Math.min(snap.platforms[2].matches, 3));
      } else if (isTriple && snap.tripleSeq) {
        const p1c = document.getElementById("obj-p1-count");
        const p2c = document.getElementById("obj-p2-count");
        const p3c = document.getElementById("obj-p3-count");
        const sqc = document.getElementById("obj-seq-count");
        if (p1c) p1c.textContent = String(Math.min(snap.platforms[0].matches, 4));
        if (p2c) p2c.textContent = String(Math.min(snap.platforms[1].matches, 4));
        if (p3c) p3c.textContent = String(Math.min(snap.platforms[2].matches, 4));
        if (sqc) sqc.textContent = String(Math.min(snap.tripleSeq.sequencesCompleted, 3));
      } else if (isCurrent && snap.current) {
        const p1c = document.getElementById("obj-p1c-count");
        const p2c = document.getElementById("obj-p2c-count");
        const lr = document.getElementById("obj-lr-count");
        if (p1c) p1c.textContent = String(Math.min(snap.current.p1CalmMatches, 3));
        if (p2c) p2c.textContent = String(Math.min(snap.current.p2ChangingMatches, 3));
        if (lr) lr.textContent = `L${Math.min(snap.current.leftCompMatches, 2)}/2·R${Math.min(snap.current.rightCompMatches, 2)}/2`;
      } else if (isObstacle) {
        const p1CountEl = document.getElementById("obj-p1-count");
        const p2CountEl = document.getElementById("obj-p2-count");
        const dbCountEl = document.getElementById("obj-db-count");
        if (p1CountEl) p1CountEl.textContent = String(Math.min(snap.platforms[0].matches, 3));
        if (p2CountEl) p2CountEl.textContent = String(Math.min(snap.platforms[1].matches, 3));
        if (dbCountEl) dbCountEl.textContent = String(Math.min(snap.depthBarriersCleared, 2));
      } else if (isTempo && snap.tempo) {
        const p1n = document.getElementById("obj-p1n-count");
        const p2f = document.getElementById("obj-p2f-count");
        const alt = document.getElementById("obj-alt-count");
        if (p1n) p1n.textContent = String(Math.min(snap.tempo.p1NormalMatches, 3));
        if (p2f) p2f.textContent = String(Math.min(snap.tempo.p2FastMatches, 3));
        if (alt) alt.textContent = String(Math.min(snap.tempo.alternatingMatches, 4));
      } else if (isDual) {
        const p1CountEl = document.getElementById("obj-p1-count");
        const p2CountEl = document.getElementById("obj-p2-count");
        if (p1CountEl) p1CountEl.textContent = String(Math.min(snap.platforms[0].matches, 3));
        if (p2CountEl) p2CountEl.textContent = String(Math.min(snap.platforms[1].matches, 3));
      }

      let foundFirstIncomplete = false;
      this.el.objectivesList.querySelectorAll(".obj-item").forEach((item) => {
        const key = item.getAttribute("data-obj");
        const done = Boolean(snap.objectives[key]);
        item.classList.toggle("done", done);
        if (!done && !foundFirstIncomplete) {
          item.classList.add("active");
          foundFirstIncomplete = true;
        } else {
          item.classList.remove("active");
        }
      });

      // Resonance & Sync Buttons
      this.el.resonanceFill.style.width = `${snap.resonancePct}%`;
      this.el.cadencePct.textContent = `${snap.resonancePct}%`;

      const canSync = snap.state === "playing";
      if (isDual) {
        this.updateDualSyncButton(this.el.btnSyncP1, this.el.syncP1Label, this.el.syncP1Hint, snap.platforms[0], canSync, "A / 1");
        this.updateDualSyncButton(this.el.btnSyncP2, this.el.syncP2Label, this.el.syncP2Hint, snap.platforms[1], canSync, "D / 2");
        if ((isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale) && snap.platforms[2]) {
          this.updateDualSyncButton(this.el.btnSyncP3, this.el.syncP3Label, this.el.syncP3Hint, snap.platforms[2], canSync, "Key 3");
        }
        if (isPressure || isFinale3 || isChrono || isTimeLoop || isCollapse || isFinale) {
          this.el.btnStabilize.disabled = !canSync || snap.ballastEnergy < 10;
        }
        if (isMagnetic || isFinale3) {
          this.el.btnPolarity.disabled = !canSync;
        }
      } else {
        this.el.btnSync.disabled = !canSync;
        this.el.btnSync.classList.toggle("ready-cadence", canSync && snap.cadenceLocked && !snap.inBeatWindow);
        this.el.btnSync.classList.toggle("beat-window", canSync && snap.inBeatWindow);

        if (!canSync) {
          this.el.syncLabel.textContent = "SYNC PULSE";
          this.el.syncHint.textContent = "Press Start to begin";
        } else if (snap.inBeatWindow) {
          this.el.syncLabel.textContent = "TAP SYNC NOW!";
          this.el.syncHint.textContent = "Beat aligned — Space or Click";
        } else if (snap.cadenceLocked) {
          this.el.syncLabel.textContent = "WAIT FOR BEAT...";
          this.el.syncHint.textContent = "Trigger when platform crosses center";
        } else {
          this.el.syncLabel.textContent = "ALIGN WEIGHTS";
          this.el.syncHint.textContent = "Slide W1 & W2 into target bands";
        }
      }
    }

    updateDualSyncButton(btn, labelEl, hintEl, plat, canSync, keyHint) {
      btn.disabled = !canSync;
      btn.classList.toggle("ready-cadence", canSync && plat.cadenceLocked && !plat.inBeatWindow);
      btn.classList.toggle("beat-window", canSync && plat.inBeatWindow);

      if (!canSync) {
        labelEl.textContent = `SYNC P${plat.id}`;
        hintEl.textContent = `W${plat.id} · Key ${keyHint}`;
      } else if (plat.inBeatWindow) {
        labelEl.textContent = `SYNC P${plat.id} NOW!`;
        hintEl.textContent = `Beat aligned · [${keyHint}]`;
      } else if (plat.cadenceLocked) {
        labelEl.textContent = `P${plat.id} WAIT BEAT`;
        hintEl.textContent = `Watch center gate · [${keyHint}]`;
      } else {
        labelEl.textContent = `ALIGN W${plat.id}`;
        hintEl.textContent = `Slide W${plat.id} to band · [${keyHint}]`;
      }
    }

    showCompletion(result) {
      const phase = this.engine.phase;
      const isTempo = phase.mode === "tempo";
      const isObstacle = phase.mode === "obstacle";
      const isCurrent = phase.mode === "current";
      const isTriple = phase.mode === "triple";
      const isPrecision = phase.mode === "precision";
      const isMultiTempo = phase.mode === "multitempo";
      const isHazard = phase.mode === "hazard";
      const isPressure = phase.mode === "pressure";
      const isMagnetic = phase.mode === "magnetic";
      const isFinale3 = phase.mode === "finale3";
      const isQuantum = phase.mode === "quantum";
      const isEcho = phase.mode === "echo";
      const isChrono = phase.mode === "chrono";
      const isTimeLoop = phase.mode === "timeloop";
      const isCore = phase.mode === "core";
      const isGuardian = phase.mode === "guardian";
      const isCollapse = phase.mode === "collapse";
      const isFinale = phase.mode === "finale";

      if (isFinale) {
        this.el.completeTitle.textContent = "NAUTILUS CORE STABILIZED!";
        this.el.completeSubtitle.textContent = "ALL 5 LEVELS & 20 PHASES COMPLETED – YOU HAVE MASTERED THE NAUTILUS METRONOME!";
        this.el.completeSubtitle.classList.remove("hidden");
      } else if (isObstacle) {
        this.el.completeTitle.textContent = "LEVEL 1 COMPLETED!";
        this.el.completeSubtitle.textContent = "PHASE 4 – ABYSSAL OBSTACLE CHALLENGE COMPLETED!";
        this.el.completeSubtitle.classList.remove("hidden");
      } else if (isMultiTempo) {
        this.el.completeTitle.textContent = "LEVEL 2 COMPLETED!";
        this.el.completeSubtitle.textContent = "PHASE 8 – MULTI-TEMPO SYNCHRONIZATION COMPLETED!";
        this.el.completeSubtitle.classList.remove("hidden");
      } else if (isFinale3) {
        this.el.completeTitle.textContent = "LEVEL 3 COMPLETED!";
        this.el.completeSubtitle.textContent = "PHASE 12 – ABYSSAL SYNCHRONIZATION FINALE COMPLETED!";
        this.el.completeSubtitle.classList.remove("hidden");
      } else {
        this.el.completeTitle.textContent = `LEVEL ${phase.level} – PHASE ${phase.phase} COMPLETED!`;
        this.el.completeSubtitle.classList.add("hidden");
      }

      this.el.statScore.textContent = String(result.score);
      this.el.statCombo.textContent = `${result.highestCombo}x`;
      this.el.statMatches.textContent = String(result.matchesCompleted);
      this.el.statTime.textContent = `${result.completionTime.toFixed(1)}s`;

      this.el.statAccuracyBox.classList.toggle("hidden", !(isTempo || isObstacle || isCurrent || isMagnetic));
      this.el.statBallastBox.classList.toggle("hidden", !(isObstacle || isCurrent || isHazard || isPressure || isMagnetic || isFinale3));
      this.el.statChallengesBox.classList.toggle("hidden", !isCurrent);
      this.el.statP1Box.classList.toggle("hidden", !(isTriple || isMultiTempo));
      this.el.statP2Box.classList.toggle("hidden", !(isTriple || isMultiTempo));
      this.el.statP3Box.classList.toggle("hidden", !(isTriple || isMultiTempo));
      this.el.statSeqBox.classList.toggle("hidden", !(isTriple || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.statPerfectBox.classList.toggle("hidden", !(isPrecision || isMultiTempo || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.statSimBox.classList.toggle("hidden", !isMultiTempo);
      this.el.statHfBox.classList.toggle("hidden", !isHazard);
      this.el.statColBox.classList.toggle("hidden", !isHazard);
      this.el.statStabilityBox.classList.toggle("hidden", !isPressure);
      this.el.statQstabBox.classList.toggle("hidden", !(isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale));
      this.el.statEchoBox.classList.toggle("hidden", !(isEcho || isChrono || isTimeLoop || isCore || isCollapse || isFinale));
      this.el.statReactorBox.classList.toggle("hidden", !(isChrono || isTimeLoop || isCollapse || isFinale));
      this.el.statLoopBox.classList.toggle("hidden", !isTimeLoop);
      this.el.statCoreBox.classList.toggle("hidden", !(isCore || isGuardian));
      this.el.statGuardianBox.classList.toggle("hidden", !isGuardian);
      this.el.statBalanceBox.classList.toggle("hidden", !isPrecision);
      this.el.statMatchesBox.classList.toggle("hidden", isObstacle || isCurrent || isTriple || isMultiTempo || isFinale3 || isQuantum || isEcho);

      this.el.completeStatsGrid.classList.remove("stats-grid-4", "stats-grid-5", "stats-grid-6");
      if (isCurrent || isTriple || isPrecision || isMultiTempo || isHazard || isPressure || isMagnetic || isFinale3 || isQuantum || isEcho || isChrono || isTimeLoop || isCore || isGuardian || isCollapse || isFinale) {
        this.el.completeStatsGrid.classList.add("stats-grid-6");
      } else if (isTempo || isObstacle) {
        this.el.completeStatsGrid.classList.add("stats-grid-5");
      } else {
        this.el.completeStatsGrid.classList.add("stats-grid-4");
      }

      if (isTempo || isObstacle || isCurrent || isMagnetic) {
        this.el.statAccuracy.textContent = `${result.accuracy}%`;
      }
      if (isObstacle || isCurrent || isHazard || isPressure || isMagnetic || isFinale3) {
        this.el.statBallast.textContent = `${result.ballastEnergy}%`;
      }
      if (isPressure) {
        this.el.statStability.textContent = `${result.pressureStability || 100}%`;
      }
      if (isHazard) {
        this.el.statHf.textContent = String(result.hazardFreeSequences || 0);
        this.el.statCol.textContent = String(result.collisionCount || 0);
      }
      if (isCurrent) {
        this.el.statChallenges.textContent = String(result.challengesCompleted || 0);
      }
      if (isTriple || isMultiTempo || isFinale3) {
        this.el.statP1.textContent = String(result.p1Matches || 0);
        this.el.statP2.textContent = String(result.p2Matches || 0);
        this.el.statP3.textContent = String(result.p3Matches || 0);
        this.el.statSeq.textContent = String(result.sequencesCompleted || 0);
      }
      if (isPrecision || isMultiTempo || isFinale3) {
        this.el.statPerfect.textContent = String(result.perfectCount || 0);
        this.el.statBalance.textContent = `${result.balanceAccuracy || 0}%`;
      }
      if (isMultiTempo) {
        this.el.statSim.textContent = String(result.simultaneousCount || 0);
      }
      if (isQuantum || isEcho || isChrono || isTimeLoop || isCore) {
        this.el.statQstab.textContent = `${result.quantumStability || 0}%`;
        this.el.statSeq.textContent = String(result.sequencesCompleted || 0);
        this.el.statPerfect.textContent = String(result.perfectCount || 0);
      }
      if (isEcho || isChrono || isTimeLoop || isCore) {
        this.el.statEcho.textContent = String(result.echoesManaged || 0);
      }
      if (isCore || isGuardian) {
        this.el.statCore.textContent = `${result.coreEnergy || 100}%`;
      }
      if (isGuardian) {
        this.el.statGuardian.textContent = String(result.guardianPulsesAdapted || 0);
      }
      if (isChrono || isTimeLoop) {
        this.el.statReactor.textContent = String(result.reactorStabilizations || 0);
      }
      if (isTimeLoop) {
        this.el.statLoop.textContent = String(result.loopCycles || 1);
      }

      this.el.completeStars.forEach((star, idx) => {
        star.classList.toggle("earned", idx < result.stars);
      });

      const nextPhase = phase.nextPhaseId ? this.registry.getById(phase.nextPhaseId) : null;
      if (isFinale) {
        this.el.completeTitle.textContent = "NAUTILUS CORE STABILIZED!";
        this.el.completeSubtitle.textContent = "ALL 5 LEVELS & 20 PHASES COMPLETED – YOU HAVE MASTERED THE NAUTILUS METRONOME!";
        this.el.completeSubtitle.classList.remove("hidden");
      } else if (isObstacle) {
        this.el.unlockBanner.innerHTML = "🔓 <strong>Level 2 – Phase 5: Deep Current Control</strong> Unlocked!";
        this.el.btnNextPhase.textContent = "Continue to Level 2 →";
      } else if (isMultiTempo) {
        this.el.unlockBanner.innerHTML = "🔓 <strong>Level 3 – Phase 9</strong> Unlocked in Expedition Progress!";
        this.el.btnNextPhase.textContent = "Continue to Level 3 →";
      } else if (isFinale3) {
        this.el.unlockBanner.innerHTML = "🔓 <strong>Level 4 – Phase 13</strong> Unlocked in Expedition Progress!";
        this.el.btnNextPhase.textContent = "Continue to Level 4 →";
      } else if (nextPhase) {
        this.el.unlockBanner.innerHTML = `🔓 Level ${nextPhase.level} – Phase ${nextPhase.phase}: <strong>${nextPhase.name}</strong> Unlocked!`;
        this.el.btnNextPhase.textContent = nextPhase.implemented ? `Play Phase ${nextPhase.phase} →` : `Next Phase (Phase ${nextPhase.phase}) →`;
      } else {
        this.el.unlockBanner.innerHTML = "🏆 All available phases completed!";
      }
    }

    showGameOver(snap) {
      this.el.goMatches.textContent = `${snap.matchesCompleted} / ${snap.requiredMatches}`;
      this.el.goScore.textContent = String(snap.score);
      this.el.goCombo.textContent = `${snap.highestCombo}x`;
    }
  }

  NautilusGame.HudController = HudController;
})(window);

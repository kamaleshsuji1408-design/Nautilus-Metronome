/**
 * G1610 – Nautilus Metronome
 * Phase Registry & Campaign Architecture (4 Levels x 5 Phases = 20 Phases).
 * Level 1 – Phase 1 (First Rhythm) and Level 1 – Phase 2 (Double Rhythm) are playable.
 * Remaining 18 phases are registered as structural descriptors ready for future builds.
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});

  const PHASES = [
    {
      id: "L1P1",
      level: 1,
      phase: 1,
      name: "First Rhythm",
      difficulty: "Easy",
      category: "Resource Management",
      environment: "Abyssal Trench Vents",
      implemented: true,
      mode: "single",
      unlockedByDefault: true,
      nextPhaseId: "L1P2",
      briefing: {
        description:
          "Calibrate the twin-node Nautilus metronome beneath the abyssal vents. Slide both glowing blue pendulum weights to match the moving platform's cadence, then trigger SYNC PULSE as the platform crosses the center gate.",
        steps: [
          "Drag Weight 1 & 2 along their rails into the glowing teal target bands.",
          "Watch the platform & metronome waves lock together.",
          "Tap SYNC PULSE (or press Space) on the center beat 5 times within 60s."
        ]
      },
      rules: {
        durationSeconds: 60,
        requiredMatches: 5,
        basePoints: 100,
        comboBonusPerStack: 50,
        weightTolerance: 0.115,
        beatWindowHalfWidth: 0.23,
        showTargetGuides: true,
        initialWeights: { node1: 0.20, node2: 0.80 },
        stages: [
          { target1: 0.50, target2: 0.50, platformFreq: 0.42, label: "Balanced Pulse" },
          { target1: 0.34, target2: 0.66, platformFreq: 0.46, label: "Thermal Drift" },
          { target1: 0.68, target2: 0.32, platformFreq: 0.38, label: "Deep Sway" },
          { target1: 0.26, target2: 0.48, platformFreq: 0.50, label: "Current Surge" },
          { target1: 0.56, target2: 0.74, platformFreq: 0.44, label: "Abyssal Lock" }
        ]
      }
    },
    {
      id: "L1P2",
      level: 1,
      phase: 2,
      name: "Double Rhythm",
      difficulty: "Easy to Medium",
      category: "Resource Management",
      environment: "Abyssal Trench Vents",
      implemented: true,
      mode: "double",
      unlockedByDefault: true,
      nextPhaseId: "L1P3",
      briefing: {
        description:
          "Two abyssal hydro-platforms now glide at independent speeds. Slide Weight 1 (Blue) to tune Platform 1 and Weight 2 (Cyan) to tune Platform 2, then trigger each platform's SYNC on its center beat.",
        steps: [
          "Drag W1 (Blue) for Platform 1 and W2 (Cyan) for Platform 2 into their target bands.",
          "Trigger SYNC P1 (A / Left / 1) or SYNC P2 (D / Right / 2) independently on each beat.",
          "Reach 3 matches on each platform, a consecutive P1↔P2 pair, and 8 total matches in 75s."
        ]
      },
      rules: {
        durationSeconds: 75,
        requiredMatches: 8,
        requiredP1Matches: 3,
        requiredP2Matches: 3,
        basePoints: 100,
        comboMultiplierStep: 0.5, // 1.0x, 1.5x, 2.0x, 2.5x...
        weightTolerance: 0.095,
        beatWindowHalfWidth: 0.19,
        showTargetGuides: true,
        initialWeights: { node1: 0.18, node2: 0.82 },
        stagesP1: [
          { target: 0.46, platformFreq: 0.50, label: "Blue Tide I" },
          { target: 0.70, platformFreq: 0.45, label: "Blue Tide II" },
          { target: 0.30, platformFreq: 0.56, label: "Blue Surge" },
          { target: 0.58, platformFreq: 0.52, label: "Blue Crest" },
          { target: 0.24, platformFreq: 0.60, label: "Blue Peak" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.58, label: "Cyan Flow I" },
          { target: 0.66, platformFreq: 0.52, label: "Cyan Flow II" },
          { target: 0.26, platformFreq: 0.64, label: "Cyan Eddy" },
          { target: 0.74, platformFreq: 0.48, label: "Cyan Drift" },
          { target: 0.50, platformFreq: 0.62, label: "Cyan Lock" }
        ]
      }
    },
    // Level 1 – Remaining Phases (3..5)
    // Level 1 – Phase 3 (Tempo Shift Challenge)
    {
      id: "L1P3",
      level: 1,
      phase: 3,
      name: "Tempo Shift Challenge",
      difficulty: "Medium",
      category: "Resource Management",
      environment: "Abyssal Trench Vents",
      implemented: true,
      mode: "tempo",
      unlockedByDefault: true,
      nextPhaseId: "L1P4",
      briefing: {
        description:
          "Dynamic trench currents drive both hydro-platforms through Normal, Fast, and Alternating tempo modes. Watch for tempo-shift warnings, retune your pendulum weights, and strike with high timing accuracy.",
        steps: [
          "Normal Tempo: Sync Platform 1 (Blue, W1) 3 times at steady speed.",
          "Fast Tempo: After the warning shift, sync Platform 2 (Cyan, W2) 3 times at faster speed.",
          "Alternating Tempo: Adapt as speeds swap dynamically and complete 4 matches (10 total in 90s)."
        ]
      },
      rules: {
        durationSeconds: 90,
        requiredMatches: 10,
        requiredP1Normal: 3,
        requiredP2Fast: 3,
        requiredAlternating: 4,
        basePoints: 100,
        accuracyPerfectBonus: 50,
        accuracyGreatBonus: 25,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        beatWindowHalfWidth: 0.185,
        showTargetGuides: true,
        tempoWarningDuration: 2.0,
        alternatingInterval: 7.0,
        initialWeights: { node1: 0.20, node2: 0.80 },
        tempoProfiles: {
          normal: {
            label: "NORMAL",
            stagesP1: [
              { target: 0.48, platformFreq: 0.48, label: "Normal Tide I" },
              { target: 0.66, platformFreq: 0.45, label: "Normal Tide II" },
              { target: 0.34, platformFreq: 0.51, label: "Normal Tide III" }
            ],
            stagesP2: [
              { target: 0.40, platformFreq: 0.52, label: "Normal Flow I" },
              { target: 0.62, platformFreq: 0.48, label: "Normal Flow II" }
            ]
          },
          fast: {
            label: "FAST",
            stagesP1: [
              { target: 0.30, platformFreq: 0.64, label: "Fast Surge I" },
              { target: 0.56, platformFreq: 0.68, label: "Fast Surge II" }
            ],
            stagesP2: [
              { target: 0.26, platformFreq: 0.70, label: "Fast Jet I" },
              { target: 0.72, platformFreq: 0.66, label: "Fast Jet II" },
              { target: 0.44, platformFreq: 0.74, label: "Fast Jet III" }
            ]
          },
          alternating: {
            label: "ALTERNATING",
            stagesP1: [
              { target: 0.28, platformFreq: 0.72, label: "Alt Peak (Fast)" },
              { target: 0.68, platformFreq: 0.46, label: "Alt Crest (Calm)" },
              { target: 0.38, platformFreq: 0.68, label: "Alt Pulse (Fast)" },
              { target: 0.58, platformFreq: 0.50, label: "Alt Drift (Calm)" }
            ],
            stagesP2: [
              { target: 0.64, platformFreq: 0.48, label: "Alt Flow (Calm)" },
              { target: 0.26, platformFreq: 0.74, label: "Alt Surge (Fast)" },
              { target: 0.70, platformFreq: 0.46, label: "Alt Ebb (Calm)" },
              { target: 0.34, platformFreq: 0.70, label: "Alt Jet (Fast)" }
            ]
          }
        }
      }
    },
    // Level 1 – Phase 4 (Abyssal Obstacle Challenge)
    {
      id: "L1P4",
      level: 1,
      phase: 4,
      name: "Abyssal Obstacle Challenge",
      difficulty: "Medium",
      category: "Resource Management",
      environment: "Dangerous Abyssal Trench",
      implemented: true,
      mode: "obstacle",
      unlockedByDefault: true,
      nextPhaseId: "L1P5",
      alsoUnlockIds: ["L2P1"],
      briefing: {
        description:
          "Navigate moving trench barriers, depth-gradient pressure fields, and rotating platforms while managing chamber ballast energy. Synchronize both platforms around hazards to complete 12 matches.",
        steps: [
          "Sync P1 (3×) and P2 (3×) while avoiding the Moving Barrier sweeping across the center gate.",
          "Breach 2 Depth-Gradient Barriers by landing an accurate synchronization while the field is active.",
          "Adapt to Rotating Platforms and manage Ballast Energy to reach 12 total matches in 100s."
        ]
      },
      rules: {
        durationSeconds: 100,
        requiredMatches: 12,
        requiredP1Matches: 3,
        requiredP2Matches: 3,
        requiredDepthBarriers: 2,
        basePoints: 100,
        accuracyPerfectBonus: 50,
        accuracyGreatBonus: 25,
        barrierBreachBonus: 50,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        beatWindowHalfWidth: 0.185,
        showTargetGuides: true,
        obstacleWarningDuration: 2.0,
        collisionPenaltyDuration: 1.2,
        initialWeights: { node1: 0.22, node2: 0.78 },
        stagesP1: [
          { target: 0.46, platformFreq: 0.48, rotating: false, label: "Trench Patrol I" },
          { target: 0.68, platformFreq: 0.54, rotating: false, label: "Trench Patrol II" },
          { target: 0.30, platformFreq: 0.64, rotating: true, label: "Gyro Surge I" },
          { target: 0.58, platformFreq: 0.50, rotating: false, label: "Trench Drift" },
          { target: 0.26, platformFreq: 0.68, rotating: true, label: "Gyro Surge II" }
        ],
        stagesP2: [
          { target: 0.36, platformFreq: 0.54, rotating: false, label: "Vent Dodge I" },
          { target: 0.64, platformFreq: 0.60, rotating: true, label: "Gyro Flow I" },
          { target: 0.28, platformFreq: 0.56, rotating: false, label: "Vent Dodge II" },
          { target: 0.72, platformFreq: 0.66, rotating: true, label: "Gyro Flow II" },
          { target: 0.50, platformFreq: 0.58, rotating: false, label: "Trench Lock" }
        ]
      }
    },
    { id: "L1P5", level: 1, phase: 5, name: "Vent Convergence", difficulty: "Normal", category: "Resource Management", environment: "Abyssal Trench Vents", implemented: false, unlockedByDefault: false, nextPhaseId: "L2P1" },
    // Level 2 (Phases 6..10)
    { id: "L2P1", level: 2, phase: 1, name: "Kelp Canopy Beat", difficulty: "Normal", category: "Resource Management", environment: "Bioluminescent Trench", implemented: false, unlockedByDefault: false, nextPhaseId: "L2P2" },
    { id: "L2P2", level: 2, phase: 2, name: "Sunken Turbine", difficulty: "Normal", category: "Resource Management", environment: "Bioluminescent Trench", implemented: false, unlockedByDefault: false, nextPhaseId: "L2P3" },
    { id: "L2P3", level: 2, phase: 3, name: "Dual Current", difficulty: "Normal", category: "Resource Management", environment: "Bioluminescent Trench", implemented: false, unlockedByDefault: false, nextPhaseId: "L2P4" },
    { id: "L2P4", level: 2, phase: 4, name: "Pressure Valve", difficulty: "Hard", category: "Resource Management", environment: "Bioluminescent Trench", implemented: false, unlockedByDefault: false, nextPhaseId: "L2P5" },
    { id: "L2P5", level: 2, phase: 5, name: "Tidal Resonance", difficulty: "Hard", category: "Resource Management", environment: "Bioluminescent Trench", implemented: false, unlockedByDefault: false, nextPhaseId: "L3P1" },
    // Level 3 (Phases 11..15)
    { id: "L3P1", level: 3, phase: 1, name: "Basalt Chime", difficulty: "Hard", category: "Resource Management", environment: "Magma Faultline", implemented: false, unlockedByDefault: false, nextPhaseId: "L3P2" },
    { id: "L3P2", level: 3, phase: 2, name: "Phase Inversion", difficulty: "Hard", category: "Resource Management", environment: "Magma Faultline", implemented: false, unlockedByDefault: false, nextPhaseId: "L3P3" },
    { id: "L3P3", level: 3, phase: 3, name: "Echo Chamber", difficulty: "Hard", category: "Resource Management", environment: "Magma Faultline", implemented: false, unlockedByDefault: false, nextPhaseId: "L3P4" },
    { id: "L3P4", level: 3, phase: 4, name: "Vortex Pendulum", difficulty: "Expert", category: "Resource Management", environment: "Magma Faultline", implemented: false, unlockedByDefault: false, nextPhaseId: "L3P5" },
    { id: "L3P5", level: 3, phase: 5, name: "Faultline Tempo", difficulty: "Expert", category: "Resource Management", environment: "Magma Faultline", implemented: false, unlockedByDefault: false, nextPhaseId: "L4P1" },
    // Level 4 (Phases 16..20)
    { id: "L4P1", level: 4, phase: 1, name: "Hadal Pulse", difficulty: "Expert", category: "Resource Management", environment: "Nautilus Core", implemented: false, unlockedByDefault: false, nextPhaseId: "L4P2" },
    { id: "L4P2", level: 4, phase: 2, name: "Chrono Gear", difficulty: "Expert", category: "Resource Management", environment: "Nautilus Core", implemented: false, unlockedByDefault: false, nextPhaseId: "L4P3" },
    { id: "L4P3", level: 4, phase: 3, name: "Zero Visibility", difficulty: "Master", category: "Resource Management", environment: "Nautilus Core", implemented: false, unlockedByDefault: false, nextPhaseId: "L4P4" },
    { id: "L4P4", level: 4, phase: 4, name: "Abyssal Cadence", difficulty: "Master", category: "Resource Management", environment: "Nautilus Core", implemented: false, unlockedByDefault: false, nextPhaseId: "L4P5" },
    { id: "L4P5", level: 4, phase: 5, name: "Heart of Nautilus", difficulty: "Master", category: "Resource Management", environment: "Nautilus Core", implemented: false, unlockedByDefault: false, nextPhaseId: null }
  ];

  NautilusGame.PhaseRegistry = {
    getAll() {
      return PHASES;
    },
    getById(phaseId) {
      return PHASES.find((p) => p.id === phaseId) || null;
    }
  };
})(window);

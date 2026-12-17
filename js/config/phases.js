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
      nextPhaseId: "L2P5",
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
    // Level 2 – Phase 5 (Deep Current Control)
    {
      id: "L2P5",
      level: 2,
      phase: 5,
      name: "Deep Current Control",
      difficulty: "Medium",
      category: "Advanced Resource Management",
      environment: "Deep Ocean Current Zone",
      implemented: true,
      mode: "current",
      unlockedByDefault: true,
      nextPhaseId: "L2P6",
      briefing: {
        description:
          "Underwater current forces sweep through the Deep Ocean Current Zone, pushing both hydro-platforms left or right. Compensate with your pendulum weights and synchronize around current shifts.",
        steps: [
          "Calm Current: Synchronize Platform 1 (Blue, W1) 3 times under low current.",
          "Strong Left / Right Currents: Watch for shift warnings and sync Platform 2 (3×) under changing currents.",
          "Compensate for both Left (2×) and Right (2×) currents to complete 12 total matches in 110s."
        ]
      },
      rules: {
        durationSeconds: 110,
        requiredMatches: 12,
        requiredP1Calm: 3,
        requiredP2Changing: 3,
        requiredLeftComp: 2,
        requiredRightComp: 2,
        basePoints: 100,
        accuracyPerfectBonus: 50,
        accuracyGreatBonus: 25,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        beatWindowHalfWidth: 0.185,
        showTargetGuides: true,
        currentWarningDuration: 2.0,
        currentSwitchInterval: 8.5,
        initialWeights: { node1: 0.22, node2: 0.78 },
        currentProfiles: {
          calm: {
            label: "CALM",
            direction: 0,
            strength: 0.10,
            stagesP1: [
              { baseTarget: 0.48, platformFreq: 0.48, label: "Calm Drift I" },
              { baseTarget: 0.64, platformFreq: 0.52, label: "Calm Drift II" },
              { baseTarget: 0.36, platformFreq: 0.50, label: "Calm Drift III" }
            ],
            stagesP2: [
              { baseTarget: 0.42, platformFreq: 0.54, label: "Calm Flow I" },
              { baseTarget: 0.60, platformFreq: 0.50, label: "Calm Flow II" }
            ]
          },
          left: {
            label: "LEFT",
            direction: -1,
            strength: 0.72,
            stagesP1: [
              { baseTarget: 0.56, platformFreq: 0.54, label: "Left Shear I" },
              { baseTarget: 0.72, platformFreq: 0.58, label: "Left Shear II" },
              { baseTarget: 0.40, platformFreq: 0.56, label: "Left Shear III" }
            ],
            stagesP2: [
              { baseTarget: 0.52, platformFreq: 0.60, label: "Left Surge I" },
              { baseTarget: 0.70, platformFreq: 0.56, label: "Left Surge II" },
              { baseTarget: 0.38, platformFreq: 0.62, label: "Left Surge III" }
            ]
          },
          right: {
            label: "RIGHT",
            direction: 1,
            strength: 0.80,
            stagesP1: [
              { baseTarget: 0.34, platformFreq: 0.56, label: "Right Drift I" },
              { baseTarget: 0.54, platformFreq: 0.60, label: "Right Drift II" },
              { baseTarget: 0.28, platformFreq: 0.58, label: "Right Drift III" }
            ],
            stagesP2: [
              { baseTarget: 0.36, platformFreq: 0.62, label: "Right Jet I" },
              { baseTarget: 0.56, platformFreq: 0.58, label: "Right Jet II" },
              { baseTarget: 0.30, platformFreq: 0.64, label: "Right Jet III" }
            ]
          }
        }
      }
    },
    // Level 2 – Remaining Phases (6..8)
    // Level 2 – Phase 6 (Triple Rhythm Mastery)
    {
      id: "L2P6",
      level: 2,
      phase: 6,
      name: "Triple Rhythm Mastery",
      difficulty: "Medium-Hard",
      category: "Advanced Timing Control",
      environment: "Deep Ocean Synchronization Chamber",
      implemented: true,
      mode: "triple",
      unlockedByDefault: true,
      nextPhaseId: "L2P7",
      briefing: {
        description:
          "Three hydro-platforms glide at independent tempos under shifting underwater currents. Tune W1 for P1, W2 for P2, and their combined balance for P3 to complete 3 consecutive triple sequences and 21 total matches.",
        steps: [
          "Sync Platform 1 (4×, Normal), Platform 2 (4×, Faster), and Platform 3 (4×, Variable).",
          "Complete 3 consecutive P1–P2–P3 sequences without mistiming.",
          "Adapt to underwater current shifts and reach 21 total matches in 130s."
        ]
      },
      rules: {
        durationSeconds: 130,
        requiredMatches: 21,
        requiredP1Matches: 4,
        requiredP2Matches: 4,
        requiredP3Matches: 4,
        requiredSequences: 3,
        basePoints: 100,
        accuracyPerfectBonus: 50,
        accuracyGreatBonus: 25,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.095,
        currentWarningDuration: 2.0,
        currentSwitchInterval: 11.0,
        initialWeights: { node1: 0.25, node2: 0.75 },
        stagesP1: [
          { target: 0.46, platformFreq: 0.46, gateWidth: 0.38, currentScale: 0.06, label: "P1 Steady I" },
          { target: 0.64, platformFreq: 0.50, gateWidth: 0.38, currentScale: 0.06, label: "P1 Steady II" },
          { target: 0.34, platformFreq: 0.48, gateWidth: 0.38, currentScale: 0.06, label: "P1 Steady III" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.14, label: "P2 Brisk I" },
          { target: 0.66, platformFreq: 0.64, gateWidth: 0.30, currentScale: 0.14, label: "P2 Brisk II" },
          { target: 0.48, platformFreq: 0.60, gateWidth: 0.30, currentScale: 0.14, label: "P2 Brisk III" }
        ],
        stagesP3: [
          { target: 0.50, platformFreq: 0.54, gateWidth: 0.24, currentScale: 0.22, label: "P3 Variable I" },
          { target: 0.44, platformFreq: 0.70, gateWidth: 0.24, currentScale: 0.22, label: "P3 Variable II" },
          { target: 0.56, platformFreq: 0.62, gateWidth: 0.24, currentScale: 0.22, label: "P3 Variable III" }
        ]
      }
    },
    // Level 2 – Phase 7 (Pendulum Precision)
    {
      id: "L2P7",
      level: 2,
      phase: 7,
      name: "Pendulum Precision",
      difficulty: "Hard",
      category: "Advanced Pendulum Control",
      environment: "Abyssal Mechanical Chamber",
      implemented: true,
      mode: "precision",
      unlockedByDefault: true,
      nextPhaseId: "L2P8",
      briefing: {
        description:
          "Master three independent pendulums of Low, Medium, and Heavy mass inside the Abyssal Mechanical Chamber. Balance all three pendulums and land Perfect synchronizations across 15 matches.",
        steps: [
          "Drag W1 (Low mass, fast), W2 (Medium), and W3 (Heavy, momentum) into their target ranges.",
          "Keep all three pendulums balanced while syncing P1 (3×), P2 (3×), and P3 (3×).",
          "Land Perfect (+50) or Good (+0) synchronizations to complete 15 matches in 140s."
        ]
      },
      rules: {
        durationSeconds: 140,
        requiredMatches: 15,
        requiredP1Matches: 3,
        requiredP2Matches: 3,
        requiredP3Matches: 3,
        basePoints: 100,
        perfectBonus: 50,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        currentWarningDuration: 2.0,
        currentSwitchInterval: 11.0,
        initialWeights: { node1: 0.30, node2: 0.72, node3: 0.20 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.6, response: 18, minPos: 0.24, maxPos: 0.76, weightTag: "LIGHT" },
          { id: 2, label: "W2", mass: 1.0, response: 10, minPos: 0.14, maxPos: 0.86, weightTag: "MED" },
          { id: 3, label: "W3", mass: 1.65, response: 5.5, minPos: 0.06, maxPos: 0.94, weightTag: "HEAVY" }
        ],
        stagesP1: [
          { target: 0.50, platformFreq: 0.48, gateWidth: 0.36, currentScale: 0.08, label: "Gear P1-I" },
          { target: 0.34, platformFreq: 0.54, gateWidth: 0.36, currentScale: 0.08, label: "Gear P1-II" },
          { target: 0.66, platformFreq: 0.52, gateWidth: 0.36, currentScale: 0.08, label: "Gear P1-III" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.14, label: "Gear P2-I" },
          { target: 0.68, platformFreq: 0.62, gateWidth: 0.30, currentScale: 0.14, label: "Gear P2-II" },
          { target: 0.46, platformFreq: 0.60, gateWidth: 0.30, currentScale: 0.14, label: "Gear P2-III" }
        ],
        stagesP3: [
          { target: 0.74, platformFreq: 0.52, gateWidth: 0.26, currentScale: 0.20, label: "Gear P3-I" },
          { target: 0.28, platformFreq: 0.66, gateWidth: 0.26, currentScale: 0.20, label: "Gear P3-II" },
          { target: 0.54, platformFreq: 0.58, gateWidth: 0.26, currentScale: 0.20, label: "Gear P3-III" }
        ]
      }
    },
    // Level 2 – Phase 8 (Multi-Tempo Synchronization)
    {
      id: "L2P8",
      level: 2,
      phase: 8,
      name: "Multi-Tempo Synchronization",
      difficulty: "Hard",
      category: "Advanced Rhythm Management",
      environment: "Abyssal Resonance Chamber",
      implemented: true,
      mode: "multitempo",
      unlockedByDefault: true,
      nextPhaseId: "L3P9",
      briefing: {
        description:
          "Three platforms operate at Slow, Medium, and Fast tempos inside the Abyssal Resonance Chamber. Balance all three pendulums, adapt to dynamic tempo countdowns, and chain simultaneous synchronizations.",
        steps: [
          "Sync P1 (Slow, 4×), P2 (Medium, 4×), and P3 (Fast, 4×) using W1, W2, and W3.",
          "Chain rapid platform syncs within 2.5s to score +300 Simultaneous Sequences (3×).",
          "Complete 18 total matches within 150s to unlock Level 3."
        ]
      },
      rules: {
        durationSeconds: 150,
        requiredMatches: 18,
        requiredP1Matches: 4,
        requiredP2Matches: 4,
        requiredP3Matches: 4,
        requiredSimultaneous: 3,
        simultaneousWindowSec: 2.5,
        basePoints: 100,
        perfectBonus: 50,
        simultaneousBonus: 300,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        tempoWarningDuration: 2.0,
        tempoSwitchInterval: 12.0,
        initialWeights: { node1: 0.28, node2: 0.72, node3: 0.22 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.7, response: 16, minPos: 0.18, maxPos: 0.82, weightTag: "SLOW" },
          { id: 2, label: "W2", mass: 1.0, response: 11, minPos: 0.12, maxPos: 0.88, weightTag: "MED" },
          { id: 3, label: "W3", mass: 1.35, response: 7.5, minPos: 0.06, maxPos: 0.94, weightTag: "FAST" }
        ],
        stagesP1: [
          { target: 0.48, platformFreq: 0.40, gateWidth: 0.38, currentScale: 0.06, tempoTag: "SLOW", label: "Slow Pulse I" },
          { target: 0.64, platformFreq: 0.44, gateWidth: 0.38, currentScale: 0.06, tempoTag: "SLOW", label: "Slow Pulse II" },
          { target: 0.34, platformFreq: 0.42, gateWidth: 0.38, currentScale: 0.06, tempoTag: "SLOW", label: "Slow Pulse III" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.56, gateWidth: 0.30, currentScale: 0.12, tempoTag: "MED", label: "Med Flow I" },
          { target: 0.66, platformFreq: 0.62, gateWidth: 0.30, currentScale: 0.12, tempoTag: "MED", label: "Med Flow II" },
          { target: 0.48, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.12, tempoTag: "MED", label: "Med Flow III" }
        ],
        stagesP3: [
          { target: 0.72, platformFreq: 0.72, gateWidth: 0.24, currentScale: 0.18, tempoTag: "FAST", label: "Fast Surge I" },
          { target: 0.28, platformFreq: 0.78, gateWidth: 0.24, currentScale: 0.18, tempoTag: "FAST", label: "Fast Surge II" },
          { target: 0.54, platformFreq: 0.74, gateWidth: 0.24, currentScale: 0.18, tempoTag: "FAST", label: "Fast Surge III" }
        ]
      }
    },
    // Level 3 (Phases 9..12)
    // Level 3 – Phase 9 (Abyssal Hazard Navigation)
    {
      id: "L3P9",
      level: 3,
      phase: 9,
      name: "Abyssal Hazard Navigation",
      difficulty: "Hard",
      category: "Hazard Navigation and Resource Management",
      environment: "Dangerous Abyssal Zone",
      implemented: true,
      mode: "hazard",
      unlockedByDefault: true,
      nextPhaseId: "L3P10",
      briefing: {
        description:
          "Navigate three hydro-platforms through rotating barriers, pulsating energy gates, and moving current walls in the Dangerous Abyssal Zone. Avoid hazard collisions to build hazard-free sequences.",
        steps: [
          "Sync P1 (4×), P2 (4×), and P3 (4×) while timing around Rotating Barriers & Energy Gates.",
          "Adjust pendulums as Moving Current Walls shift underwater current direction.",
          "Complete 3 hazard-free sequences (+200 bonus) and 15 total matches in 160s."
        ]
      },
      rules: {
        durationSeconds: 160,
        requiredMatches: 15,
        requiredP1Matches: 4,
        requiredP2Matches: 4,
        requiredP3Matches: 4,
        requiredHazardFreeSeq: 3,
        basePoints: 100,
        perfectBonus: 50,
        hazardFreeBonus: 200,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        slowdownPenaltyDuration: 1.4,
        initialWeights: { node1: 0.28, node2: 0.72, node3: 0.24 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.75, response: 15, minPos: 0.16, maxPos: 0.84, weightTag: "P1" },
          { id: 2, label: "W2", mass: 1.0, response: 11, minPos: 0.12, maxPos: 0.88, weightTag: "P2" },
          { id: 3, label: "W3", mass: 1.35, response: 7.5, minPos: 0.06, maxPos: 0.94, weightTag: "P3" }
        ],
        stagesP1: [
          { target: 0.48, platformFreq: 0.46, gateWidth: 0.36, currentScale: 0.08, label: "Zone 1-A" },
          { target: 0.64, platformFreq: 0.50, gateWidth: 0.36, currentScale: 0.08, label: "Zone 1-B" },
          { target: 0.34, platformFreq: 0.48, gateWidth: 0.36, currentScale: 0.08, label: "Zone 1-C" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.56, gateWidth: 0.30, currentScale: 0.14, label: "Zone 2-A" },
          { target: 0.66, platformFreq: 0.60, gateWidth: 0.30, currentScale: 0.14, label: "Zone 2-B" },
          { target: 0.48, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.14, label: "Zone 2-C" }
        ],
        stagesP3: [
          { target: 0.72, platformFreq: 0.62, gateWidth: 0.26, currentScale: 0.20, label: "Rotor 3-A" },
          { target: 0.28, platformFreq: 0.68, gateWidth: 0.26, currentScale: 0.20, label: "Rotor 3-B" },
          { target: 0.54, platformFreq: 0.64, gateWidth: 0.26, currentScale: 0.20, label: "Rotor 3-C" }
        ]
      }
    },
    // Level 3 – Phase 10 (Pressure Chamber Challenge)
    {
      id: "L3P10",
      level: 3,
      phase: 10,
      name: "Pressure Chamber Challenge",
      difficulty: "Hard",
      category: "Pressure and Resource Management",
      environment: "Deep Abyss Pressure Chamber",
      implemented: true,
      mode: "pressure",
      unlockedByDefault: true,
      nextPhaseId: "L3P11",
      briefing: {
        description:
          "Operate three synchronization platforms inside the Deep Abyss Pressure Chamber. Counter Pressure Surges, Drops, and Fluctuations using Ballast Stabilization while landing 15 matches.",
        steps: [
          "Sync P1 (4×), P2 (4×), and P3 (4×) as chamber pressure shifts between Low, Medium, and High.",
          "Tap STABILIZE (or press Q) when pressure spikes to keep stability high.",
          "Complete 3 stable-pressure sequences (+200 bonus) and 15 total matches in 170s."
        ]
      },
      rules: {
        durationSeconds: 170,
        requiredMatches: 15,
        requiredP1Matches: 4,
        requiredP2Matches: 4,
        requiredP3Matches: 4,
        requiredStableSeq: 3,
        basePoints: 100,
        perfectBonus: 50,
        stableSeqBonus: 200,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        eventWarningDuration: 2.0,
        eventInterval: 11.0,
        initialWeights: { node1: 0.28, node2: 0.72, node3: 0.24 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.75, response: 15, minPos: 0.16, maxPos: 0.84, weightTag: "LOW-P" },
          { id: 2, label: "W2", mass: 1.0, response: 11, minPos: 0.12, maxPos: 0.88, weightTag: "MED-P" },
          { id: 3, label: "W3", mass: 1.35, response: 7.5, minPos: 0.06, maxPos: 0.94, weightTag: "HIGH-P" }
        ],
        stagesP1: [
          { target: 0.48, platformFreq: 0.46, gateWidth: 0.38, currentScale: 0.06, label: "Chamber P1-A" },
          { target: 0.64, platformFreq: 0.50, gateWidth: 0.38, currentScale: 0.06, label: "Chamber P1-B" },
          { target: 0.34, platformFreq: 0.48, gateWidth: 0.38, currentScale: 0.06, label: "Chamber P1-C" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.56, gateWidth: 0.30, currentScale: 0.12, label: "Chamber P2-A" },
          { target: 0.66, platformFreq: 0.60, gateWidth: 0.30, currentScale: 0.12, label: "Chamber P2-B" },
          { target: 0.48, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.12, label: "Chamber P2-C" }
        ],
        stagesP3: [
          { target: 0.72, platformFreq: 0.64, gateWidth: 0.24, currentScale: 0.18, label: "Chamber P3-A" },
          { target: 0.28, platformFreq: 0.70, gateWidth: 0.24, currentScale: 0.18, label: "Chamber P3-B" },
          { target: 0.54, platformFreq: 0.66, gateWidth: 0.24, currentScale: 0.18, label: "Chamber P3-C" }
        ]
      }
    },
    // Level 3 – Phase 11 (Magnetic Current Challenge)
    {
      id: "L3P11",
      level: 3,
      phase: 11,
      name: "Magnetic Current Challenge",
      difficulty: "Very Hard",
      category: "Advanced Force Management",
      environment: "Abyssal Magnetic Reactor",
      implemented: true,
      mode: "magnetic",
      unlockedByDefault: true,
      nextPhaseId: "L3P12",
      briefing: {
        description:
          "Control three pendulums inside the Abyssal Magnetic Reactor. Switch between Positive (+) and Negative (-) polarity to counter magnetic attraction and repulsion across 18 matches.",
        steps: [
          "Use Positive (+) polarity to sync P1 (4×) and Negative (-) polarity to sync P2 (4×).",
          "Balance P3 under Fluctuating magnetic fields (4×) and toggle POLARITY (Q / R) as zones shift.",
          "Complete 3 magnetic stabilization sequences (+200 bonus) and 18 total matches in 180s."
        ]
      },
      rules: {
        durationSeconds: 180,
        requiredMatches: 18,
        requiredP1Matches: 4,
        requiredP2Matches: 4,
        requiredP3Matches: 4,
        requiredMagSeq: 3,
        basePoints: 100,
        perfectBonus: 50,
        magSeqBonus: 200,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        fieldWarningDuration: 2.0,
        fieldSwitchInterval: 12.0,
        initialWeights: { node1: 0.28, node2: 0.72, node3: 0.24 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.75, response: 15, minPos: 0.16, maxPos: 0.84, weightTag: "+MAG" },
          { id: 2, label: "W2", mass: 1.0, response: 11, minPos: 0.12, maxPos: 0.88, weightTag: "-MAG" },
          { id: 3, label: "W3", mass: 1.35, response: 7.5, minPos: 0.06, maxPos: 0.94, weightTag: "±MAG" }
        ],
        stagesP1: [
          { target: 0.46, platformFreq: 0.48, gateWidth: 0.36, currentScale: 0.06, label: "Pos Coil I" },
          { target: 0.64, platformFreq: 0.52, gateWidth: 0.36, currentScale: 0.06, label: "Pos Coil II" },
          { target: 0.34, platformFreq: 0.50, gateWidth: 0.36, currentScale: 0.06, label: "Pos Coil III" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.12, label: "Neg Coil I" },
          { target: 0.66, platformFreq: 0.62, gateWidth: 0.30, currentScale: 0.12, label: "Neg Coil II" },
          { target: 0.48, platformFreq: 0.60, gateWidth: 0.30, currentScale: 0.12, label: "Neg Coil III" }
        ],
        stagesP3: [
          { target: 0.72, platformFreq: 0.66, gateWidth: 0.24, currentScale: 0.18, label: "Flux Core I" },
          { target: 0.28, platformFreq: 0.72, gateWidth: 0.24, currentScale: 0.18, label: "Flux Core II" },
          { target: 0.54, platformFreq: 0.68, gateWidth: 0.24, currentScale: 0.18, label: "Flux Core III" }
        ]
      }
    },
    // Level 3 – Phase 12 (Abyssal Synchronization Finale)
    {
      id: "L3P12",
      level: 3,
      phase: 12,
      name: "Abyssal Synchronization Finale",
      difficulty: "Very Hard",
      category: "Combined Mastery",
      environment: "Abyssal Core Threshold",
      implemented: true,
      mode: "finale3",
      unlockedByDefault: true,
      nextPhaseId: "L4P13",
      briefing: {
        description:
          "The Level 3 finale combines Abyssal Hazards, Pressure Fluctuations, and Magnetic Currents across three platforms. Master all systems to complete 20 matches and unlock Level 4.",
        steps: [
          "Sync P1, P2, and P3 in 4 consecutive triple sequences while avoiding Rotating Barriers & Energy Gates.",
          "Toggle POLARITY (Q / R) for 3 magnetic sequences and STABILIZE (F) during pressure shifts.",
          "Complete 3 hazard-free sequences and 20 total matches within 190s (misses deduct 25 pts)."
        ]
      },
      rules: {
        durationSeconds: 190,
        requiredMatches: 20,
        requiredSequences: 4,
        requiredHazardFreeSeq: 3,
        requiredMagSeq: 3,
        basePoints: 100,
        perfectBonus: 50,
        seqBonus: 200,
        missPenalty: 25,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        slowdownPenaltyDuration: 1.3,
        eventWarningDuration: 2.0,
        eventInterval: 12.0,
        fieldWarningDuration: 2.0,
        fieldSwitchInterval: 13.0,
        initialWeights: { node1: 0.28, node2: 0.72, node3: 0.24 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.75, response: 15, minPos: 0.16, maxPos: 0.84, weightTag: "FINALE-1" },
          { id: 2, label: "W2", mass: 1.0, response: 11, minPos: 0.12, maxPos: 0.88, weightTag: "FINALE-2" },
          { id: 3, label: "W3", mass: 1.35, response: 7.5, minPos: 0.06, maxPos: 0.94, weightTag: "FINALE-3" }
        ],
        stagesP1: [
          { target: 0.48, platformFreq: 0.46, gateWidth: 0.36, currentScale: 0.06, label: "Finale P1-I" },
          { target: 0.64, platformFreq: 0.52, gateWidth: 0.36, currentScale: 0.06, label: "Finale P1-II" },
          { target: 0.34, platformFreq: 0.56, gateWidth: 0.34, currentScale: 0.08, label: "Finale P1-III" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.56, gateWidth: 0.30, currentScale: 0.12, label: "Finale P2-I" },
          { target: 0.66, platformFreq: 0.62, gateWidth: 0.30, currentScale: 0.12, label: "Finale P2-II" },
          { target: 0.48, platformFreq: 0.66, gateWidth: 0.28, currentScale: 0.14, label: "Finale P2-III" }
        ],
        stagesP3: [
          { target: 0.72, platformFreq: 0.62, gateWidth: 0.24, currentScale: 0.18, label: "Finale P3-I" },
          { target: 0.28, platformFreq: 0.68, gateWidth: 0.24, currentScale: 0.18, label: "Finale P3-II" },
          { target: 0.54, platformFreq: 0.74, gateWidth: 0.22, currentScale: 0.20, label: "Finale P3-III" }
        ]
      }
    },
    // Level 4 (Phases 13..16)
    // Level 4 – Phase 13 (Quantum Resonance Challenge)
    {
      id: "L4P13",
      level: 4,
      phase: 13,
      name: "Quantum Resonance Challenge",
      difficulty: "Very Hard",
      category: "Advanced Energy Synchronization",
      environment: "Quantum Abyss Reactor",
      implemented: true,
      mode: "quantum",
      unlockedByDefault: true,
      nextPhaseId: "L4P14",
      briefing: {
        description:
          "Channel quantum energy pulses inside the Quantum Abyss Reactor. Balance three pendulums, counter Quantum Instability events, and reach 80%+ resonance stability across 4 triple sequences.",
        steps: [
          "Charge Quantum Energy into Resonance state and sync P1 (4×), P2 (4×), and P3 (4×).",
          "Complete 4 consecutive triple-platform sequences (+300 bonus each).",
          "Reach 80%+ Quantum Resonance Stability within 200s to unlock Phase 14."
        ]
      },
      rules: {
        durationSeconds: 200,
        requiredMatches: 12,
        requiredP1Matches: 4,
        requiredP2Matches: 4,
        requiredP3Matches: 4,
        requiredSequences: 4,
        requiredStability: 80,
        basePoints: 150,
        perfectBonus: 75,
        tripleSeqBonus: 300,
        comboMultiplierStep: 0.5,
        weightTolerance: 0.09,
        eventWarningDuration: 2.0,
        eventInterval: 12.0,
        initialWeights: { node1: 0.28, node2: 0.72, node3: 0.24 },
        pendulumSpecs: [
          { id: 1, label: "W1", mass: 0.75, response: 15, minPos: 0.16, maxPos: 0.84, weightTag: "Q-1" },
          { id: 2, label: "W2", mass: 1.0, response: 11, minPos: 0.12, maxPos: 0.88, weightTag: "Q-2" },
          { id: 3, label: "W3", mass: 1.35, response: 7.5, minPos: 0.06, maxPos: 0.94, weightTag: "Q-3" }
        ],
        stagesP1: [
          { target: 0.48, platformFreq: 0.48, gateWidth: 0.36, currentScale: 0.06, label: "Quantum P1-I" },
          { target: 0.64, platformFreq: 0.54, gateWidth: 0.36, currentScale: 0.06, label: "Quantum P1-II" },
          { target: 0.34, platformFreq: 0.52, gateWidth: 0.34, currentScale: 0.08, label: "Quantum P1-III" }
        ],
        stagesP2: [
          { target: 0.38, platformFreq: 0.58, gateWidth: 0.30, currentScale: 0.12, label: "Quantum P2-I" },
          { target: 0.66, platformFreq: 0.64, gateWidth: 0.30, currentScale: 0.12, label: "Quantum P2-II" },
          { target: 0.48, platformFreq: 0.62, gateWidth: 0.28, currentScale: 0.14, label: "Quantum P2-III" }
        ],
        stagesP3: [
          { target: 0.72, platformFreq: 0.64, gateWidth: 0.24, currentScale: 0.18, label: "Quantum P3-I" },
          { target: 0.28, platformFreq: 0.72, gateWidth: 0.24, currentScale: 0.18, label: "Quantum P3-II" },
          { target: 0.54, platformFreq: 0.68, gateWidth: 0.22, currentScale: 0.20, label: "Quantum P3-III" }
        ]
      }
    },
    {
      id: "L4P14",
      level: 4,
      phase: 14,
      name: "Temporal Echo Pulse Challenge",
      difficulty: "Very Hard",
      category: "Advanced Energy Synchronization",
      environment: "Quantum Echo Chamber",
      mode: "echo",
      briefing: {
        description: "Synchronize three quantum platforms while managing returning temporal echo pulses.",
        steps: [
          "Sync each platform to generate a returning temporal echo.",
          "Catch returning echoes when their ring turns cyan (ECHO READY!).",
          "Maintain 75%+ quantum stability and complete 4 triple sequences."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 210,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 18,
        requiredSequences: 4,
        requiredEchoes: 6,
        requiredConsecutiveEchoSyncs: 3,
        requiredStability: 75,
        basePoints: 150,
        perfectBonus: 75,
        tripleSeqBonus: 300,
        echoBonus: 120,
        platformSpeed: 0.42,
        platform2Speed: 0.52,
        platform3Speed: 0.62,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: "L4P15"
    },
    {
      id: "L4P15",
      level: 4,
      phase: 15,
      name: "Chrono Reactor Overload",
      difficulty: "Very Hard",
      category: "Time and Energy Management",
      environment: "Deep Abyss Chrono Reactor",
      mode: "chrono",
      briefing: {
        description: "Prevent the Chrono Reactor from overloading while managing temporal echo pulses.",
        steps: [
          "Monitor the Reactor meter and stabilize before energy hits 85%.",
          "Manage 8 returning temporal echo pulses across all three platforms.",
          "Complete 5 matches per platform and 4 triple sequences."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 220,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 15,
        requiredP1Matches: 5,
        requiredP2Matches: 5,
        requiredP3Matches: 5,
        requiredReactorStabilizations: 4,
        requiredEchoes: 8,
        requiredSequences: 4,
        requiredStability: 75,
        basePoints: 150,
        perfectBonus: 75,
        reactorStabilizeBonus: 200,
        tripleSeqBonus: 300,
        echoBonus: 120,
        platformSpeed: 0.44,
        platform2Speed: 0.54,
        platform3Speed: 0.64,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: "L4P16"
    },
    {
      id: "L4P16",
      level: 4,
      phase: 16,
      name: "Quantum Time Loop Challenge",
      difficulty: "Expert",
      category: "Time and Energy Management",
      environment: "Quantum Time Loop Core",
      mode: "timeloop",
      briefing: {
        description: "Master repeating quantum time loops that invert platform direction each cycle.",
        steps: [
          "Adapt to forward and inverted time-loop cycles.",
          "Manage 10 echo replays and stabilize the reactor 5 times.",
          "Complete 20 matches and 5 triple sequences at 80%+ stability."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 230,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 20,
        requiredSequences: 5,
        requiredEchoes: 10,
        requiredReactorStabilizations: 5,
        requiredStability: 80,
        basePoints: 160,
        perfectBonus: 80,
        reactorStabilizeBonus: 200,
        tripleSeqBonus: 320,
        echoBonus: 130,
        platformSpeed: 0.46,
        platform2Speed: 0.56,
        platform3Speed: 0.66,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: "L5P17"
    },
    // Level 5 (Phases 17..20)
    {
      id: "L5P17",
      level: 5,
      phase: 17,
      name: "Abyssal Core Awakening",
      difficulty: "Expert",
      category: "Ultimate Energy Synchronization",
      environment: "Ancient Abyssal Core",
      mode: "core",
      briefing: {
        description: "Awaken the Ancient Abyssal Core by charging all three energy chambers.",
        steps: [
          "Activate Energy Chambers 1, 2, and 3 with 5 syncs each.",
          "Manage 8 temporal echo pulses and 5 triple sequences.",
          "Reach 85%+ stability to trigger Final Core Activation."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 240,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 15,
        requiredP1Matches: 5,
        requiredP2Matches: 5,
        requiredP3Matches: 5,
        requiredSequences: 5,
        requiredEchoes: 8,
        requiredStability: 85,
        basePoints: 150,
        perfectBonus: 75,
        tripleSeqBonus: 300,
        coreActivationBonus: 500,
        echoBonus: 130,
        platformSpeed: 0.45,
        platform2Speed: 0.55,
        platform3Speed: 0.65,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: "L5P18"
    },
    {
      id: "L5P18",
      level: 5,
      phase: 18,
      name: "Abyssal Guardian Trial",
      difficulty: "Master",
      category: "Ultimate Energy Synchronization",
      environment: "Abyssal Guardian Chamber",
      mode: "guardian",
      briefing: {
        description: "Endure the Abyssal Guardian's energy pulses while stabilizing all three chambers.",
        steps: [
          "Watch for Guardian pulse warnings and sync during active pulses.",
          "Adapt to 8 Guardian pulses and complete 6 triple sequences.",
          "Stabilize all 3 chambers at 85%+ core stability."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 250,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 18,
        requiredP1Matches: 5,
        requiredP2Matches: 5,
        requiredP3Matches: 5,
        requiredSequences: 6,
        requiredGuardianPulses: 8,
        requiredStability: 85,
        basePoints: 165,
        perfectBonus: 85,
        tripleSeqBonus: 340,
        guardianBonus: 140,
        platformSpeed: 0.47,
        platform2Speed: 0.57,
        platform3Speed: 0.67,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: "L5P19"
    },
    {
      id: "L5P19",
      level: 5,
      phase: 19,
      name: "Ultimate Reactor Collapse",
      difficulty: "Extreme",
      category: "Ultimate Survival and Synchronization",
      environment: "Unstable Abyssal Reactor",
      mode: "collapse",
      briefing: {
        description: "Prevent total reactor collapse under extreme instability, echoes, and overloads.",
        steps: [
          "Stabilize Chambers 1-3 with 6 matches each.",
          "Prevent 4 reactor overloads and manage 10 echo pulses.",
          "Complete 5 triple sequences at 85%+ stability."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 270,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 18,
        requiredP1Matches: 6,
        requiredP2Matches: 6,
        requiredP3Matches: 6,
        requiredEchoes: 10,
        requiredSequences: 5,
        requiredReactorStabilizations: 4,
        requiredStability: 85,
        basePoints: 200,
        perfectBonus: 100,
        tripleSeqBonus: 400,
        reactorStabilizeBonus: 500,
        echoBonus: 150,
        platformSpeed: 0.49,
        platform2Speed: 0.59,
        platform3Speed: 0.69,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: "L5P20"
    },
    {
      id: "L5P20",
      level: 5,
      phase: 20,
      name: "Nautilus Metronome: Grand Finale",
      difficulty: "Master",
      category: "Grand Finale",
      environment: "The Nautilus Core",
      mode: "finale",
      briefing: {
        description: "Stabilize all five core systems of The Nautilus Core in the Grand Finale.",
        steps: [
          "Stabilize Quantum, Echo, Magnetic, Chrono, and Abyssal systems.",
          "Use Stabilize Reactor to keep energy under control.",
          "Maintain 90%+ stability to complete G1610 – Nautilus Metronome."
        ]
      },
      implemented: true,
      unlockedByDefault: true,
      durationSeconds: 360,
      pendulumCount: 3,
      platformCount: 3,
      rules: {
        requiredMatches: 20,
        requiredSequences: 5,
        requiredEchoes: 8,
        requiredReactorStabilizations: 4,
        requiredStability: 90,
        basePoints: 250,
        perfectBonus: 125,
        tripleSeqBonus: 500,
        reactorStabilizeBonus: 500,
        echoBonus: 160,
        finaleVictoryBonus: 1000,
        platformSpeed: 0.50,
        platform2Speed: 0.60,
        platform3Speed: 0.70,
        syncWindow: 0.16,
        pendulum1Range: [0.22, 0.78],
        pendulum2Range: [0.20, 0.80],
        pendulum3Range: [0.18, 0.82],
        p1TargetBalance: 0.50,
        p2TargetBalance: 0.50,
        p3TargetBalance: 0.50,
        balanceTolerance: 0.16
      },
      nextPhaseId: null
    }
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

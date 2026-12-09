/**
 * Entry point for G1610 – Nautilus Metronome (Level 1 – Phases 1 & 2).
 * Connects PhaseRegistry, Storage, SoundEngine, GameEngine, AbyssRenderer, HudController,
 * pointer/touch input, keyboard controls, and the 60fps requestAnimationFrame loop.
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});

  function init() {
    const registry = NautilusGame.PhaseRegistry;
    const storage = NautilusGame.Storage;
    const initialPhase = registry.getById("L5P18") || registry.getById("L5P17") || registry.getById("L1P1");

    const sound = new NautilusGame.SoundEngine(storage.isMuted());
    const engine = new NautilusGame.GameEngine(initialPhase, sound, storage);
    const canvas = document.getElementById("game-canvas");
    const renderer = new NautilusGame.AbyssRenderer(canvas, engine);
    const hud = new NautilusGame.HudController(engine, renderer, sound, storage, registry);

    // Track active pointer drags by pointerId (supports desktop mouse + mobile multi-touch)
    const activeDrags = new Map();

    canvas.addEventListener("pointerdown", (e) => {
      if (engine.state !== "playing") return;
      const hit = renderer.hitTest(e.clientX, e.clientY);
      if (!hit) return;

      if (hit.type === "node") {
        e.preventDefault();
        activeDrags.set(e.pointerId, hit.nodeId);
        engine.setNodeDragging(hit.nodeId, true);
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        const normPos = renderer.clientToNodeNormalized(hit.nodeId, e.clientY);
        engine.moveNode(hit.nodeId, normPos);
      } else if (hit.type === "hub") {
        e.preventDefault();
        engine.triggerSync(hit.platformId || undefined);
      }
    });

    canvas.addEventListener("pointermove", (e) => {
      const nodeId = activeDrags.get(e.pointerId);
      if (!nodeId) {
        if (engine.state === "playing" && e.pointerType === "mouse") {
          const hit = renderer.hitTest(e.clientX, e.clientY);
          canvas.style.cursor = hit ? (hit.type === "node" ? "grab" : "pointer") : "default";
        }
        return;
      }

      e.preventDefault();
      canvas.style.cursor = "grabbing";
      const normPos = renderer.clientToNodeNormalized(nodeId, e.clientY);
      engine.moveNode(nodeId, normPos);
    });

    const endDrag = (e) => {
      const nodeId = activeDrags.get(e.pointerId);
      if (!nodeId) return;
      activeDrags.delete(e.pointerId);
      engine.setNodeDragging(nodeId, false);
      canvas.style.cursor = "default";
    };

    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    // Keyboard controls (Desktop): weight nudging + platform sync + pause
    global.addEventListener("keydown", (e) => {
      if (hud.menuVisible) return;

      if (e.code === "Space") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.triggerSync();
        } else if (engine.state === "ready") {
          e.preventDefault();
          engine.start();
        }
      } else if (e.code === "KeyA" || e.code === "Digit1" || e.code === "Numpad1" || e.code === "ArrowLeft") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.triggerSync(engine.isDualMode() ? 1 : undefined);
        }
      } else if (e.code === "KeyD" || e.code === "Digit2" || e.code === "Numpad2" || e.code === "ArrowRight") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.triggerSync(engine.isDualMode() ? 2 : undefined);
        }
      } else if (e.code === "Digit3" || e.code === "Numpad3") {
        if (engine.state === "playing" && engine.isTripleMode()) {
          e.preventDefault();
          engine.triggerSync(3);
        }
      } else if (e.code === "KeyW") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.nudgeNode(1, -0.04);
        }
      } else if (e.code === "KeyS") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.nudgeNode(1, 0.04);
        }
      } else if (e.code === "ArrowUp") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.nudgeNode(engine.isPrecisionMode() ? 3 : 2, -0.04);
        }
      } else if (e.code === "ArrowDown") {
        if (engine.state === "playing") {
          e.preventDefault();
          engine.nudgeNode(engine.isPrecisionMode() ? 3 : 2, 0.04);
        }
      } else if (e.code === "KeyE") {
        if (engine.state === "playing" && engine.isPrecisionMode()) {
          e.preventDefault();
          engine.nudgeNode(2, -0.04);
        }
      } else if (e.code === "KeyC") {
        if (engine.state === "playing" && engine.isPrecisionMode()) {
          e.preventDefault();
          engine.nudgeNode(2, 0.04);
        }
      } else if (e.code === "KeyQ" || e.code === "KeyF" || e.code === "KeyR") {
        if (engine.state === "playing") {
          if (engine.isPressureMode() && (e.code === "KeyQ" || e.code === "KeyF")) {
            e.preventDefault();
            engine.stabilizePressure();
          } else if (engine.isMagneticMode() && (e.code === "KeyQ" || e.code === "KeyR")) {
            e.preventDefault();
            engine.togglePolarity();
          }
        }
      } else if (e.code === "KeyP" || e.code === "Escape") {
        if (engine.state === "playing" || engine.state === "paused") {
          e.preventDefault();
          engine.togglePause();
        }
      }
    });

    global.addEventListener("resize", () => renderer.resize());
    renderer.resize();

    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;

      engine.update(dt);
      renderer.render(dt);

      if (engine.state === "playing" || engine.state === "completing") {
        hud.updateLiveHud(engine.getSnapshot());
      }

      global.requestAnimationFrame(frame);
    }

    global.requestAnimationFrame(frame);
    NautilusGame.instance = { engine, renderer, hud, storage, sound };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);

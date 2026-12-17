/**
 * HTML5 Canvas 2D renderer for G1610 – Nautilus Metronome (Abyssal Trench Vents).
 * Supports both Phase 1 (single platform + central metronome) and
 * Phase 2 (two independent blue/cyan platforms + dual metronome indicators).
 */
(function (global) {
  "use strict";

  const NautilusGame = (global.NautilusGame = global.NautilusGame || {});

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  class AbyssRenderer {
    constructor(canvas, engine) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.engine = engine;

      this.width = 0;
      this.height = 0;
      this.dpr = 1;

      this.layout = null;
      this.lastLayoutMode = null;
      this.particles = this.createParticles(60);
      this.vents = [
        { xNorm: 0.16, heightNorm: 0.14, width: 54 },
        { xNorm: 0.50, heightNorm: 0.11, width: 64 },
        { xNorm: 0.84, heightNorm: 0.15, width: 52 }
      ];
    }

    createParticles(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        const isBubble = i % 3 === 0;
        list.push({
          x: Math.random(),
          y: Math.random(),
          r: isBubble ? 1.8 + Math.random() * 3.4 : 1.0 + Math.random() * 2.2,
          speedY: isBubble ? 0.03 + Math.random() * 0.055 : 0.008 + Math.random() * 0.018,
          driftPhase: Math.random() * Math.PI * 2,
          driftAmp: 0.004 + Math.random() * 0.01,
          isBubble,
          alpha: 0.25 + Math.random() * 0.55
        });
      }
      return list;
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = Math.max(320, rect.width);
      this.height = Math.max(360, rect.height);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.computeLayout();
    }

    computeLayout() {
      const w = this.width;
      const h = this.height;
      const compact = w < 640;
      const isDouble = this.engine.isDualMode();
      this.lastLayoutMode = this.engine.mode;

      const centerX = w * 0.5;
      const bridgeHalfW = Math.min(w * (compact ? 0.36 : 0.30), 270);

      if (isDouble) {
        const isTriple = this.engine.isTripleMode();
        const isPrecision = this.engine.isPrecisionMode();
        const bridge1Y = Math.round(h * (isTriple ? (compact ? 0.14 : 0.12) : compact ? 0.17 : 0.15));
        const bridge2Y = Math.round(h * (isTriple ? (compact ? 0.24 : 0.22) : compact ? 0.31 : 0.29));
        const bridge3Y = Math.round(h * (compact ? 0.34 : 0.32));
        const railTop = Math.round(h * (isTriple ? (compact ? 0.46 : 0.44) : compact ? 0.45 : 0.43));
        const railBottom = Math.round(h - (compact ? 116 : 122));
        const railLen = Math.max(105, railBottom - railTop);
        const railOffset = compact ? Math.min(w * 0.36, 148) : Math.min(w * 0.27, 255);

        const hubY = isPrecision ? railTop + railLen * 0.22 : railTop + railLen * 0.58;
        const hubRadius = isTriple ? (compact ? 17 : 20) : compact ? 20 : 24;
        const needleLen = Math.min(railLen * 0.42, isTriple ? (compact ? 46 : 62) : compact ? 58 : 78);
        const hubSpread = isTriple
          ? compact
            ? Math.min(w * 0.16, 62)
            : Math.min(w * 0.11, 96)
          : compact
            ? Math.min(w * 0.14, 54)
            : Math.min(w * 0.085, 76);

        const bridges = [
          { id: 1, y: bridge1Y, color: "#38bdf8", glow: "#00e5ff", label: "P1" },
          { id: 2, y: bridge2Y, color: "#22d3ee", glow: "#06b6d4", label: "P2" }
        ];
        const hubs = isTriple
          ? [
              { id: 1, x: centerX - hubSpread, y: hubY, r: hubRadius, needleLen, color: "#38bdf8" },
              { id: 2, x: centerX, y: hubY, r: hubRadius, needleLen, color: "#22d3ee" },
              { id: 3, x: centerX + hubSpread, y: hubY, r: hubRadius, needleLen, color: "#2dd4bf" }
            ]
          : [
              { id: 1, x: centerX - hubSpread, y: hubY, r: hubRadius, needleLen, color: "#38bdf8" },
              { id: 2, x: centerX + hubSpread, y: hubY, r: hubRadius, needleLen, color: "#2dd4bf" }
            ];
        if (isTriple) {
          bridges.push({ id: 3, y: bridge3Y, color: "#2dd4bf", glow: "#14b8a6", label: "P3" });
        }

        const rails = isPrecision
          ? [
              { nodeId: 1, x: centerX - railOffset, topY: railTop + 42, bottomY: railBottom, color: "#38bdf8" },
              { nodeId: 2, x: centerX, topY: railTop + 42, bottomY: railBottom, color: "#22d3ee" },
              { nodeId: 3, x: centerX + railOffset, topY: railTop + 42, bottomY: railBottom, color: "#2dd4bf" }
            ]
          : [
              { nodeId: 1, x: centerX - railOffset, topY: railTop, bottomY: railBottom, color: "#38bdf8" },
              { nodeId: 2, x: centerX + railOffset, topY: railTop, bottomY: railBottom, color: "#2dd4bf" }
            ];

        this.layout = {
          compact,
          isDouble: true,
          centerX,
          bridgeHalfW,
          bridgeLeft: centerX - bridgeHalfW,
          bridgeRight: centerX + bridgeHalfW,
          bridges,
          railTop,
          railBottom,
          railLen,
          rails,
          hubs,
          hitRadius: compact ? 40 : 36
        };
        return;
      }

      // Single-platform Phase 1 layout
      const bridgeY = Math.round(h * (compact ? 0.24 : 0.21));
      const waveY = bridgeY + (compact ? 42 : 46);
      const waveW = Math.min(bridgeHalfW * 1.4, 280);
      const railTop = Math.round(h * (compact ? 0.42 : 0.40));
      const railBottom = Math.round(h - (compact ? 112 : 118));
      const railLen = Math.max(120, railBottom - railTop);
      const railOffset = compact ? Math.min(w * 0.29, 125) : Math.min(w * 0.20, 195);

      const hubY = railTop + railLen * 0.54;
      const hubRadius = compact ? 24 : 28;
      const needleLen = Math.min(railLen * 0.48, compact ? 74 : 96);

      this.layout = {
        compact,
        isDouble: false,
        centerX,
        bridgeY,
        bridgeLeft: centerX - bridgeHalfW,
        bridgeRight: centerX + bridgeHalfW,
        bridgeHalfW,
        waveY,
        waveW,
        railTop,
        railBottom,
        railLen,
        rails: [
          { nodeId: 1, x: centerX - railOffset, topY: railTop, bottomY: railBottom, color: "#38bdf8" },
          { nodeId: 2, x: centerX + railOffset, topY: railTop, bottomY: railBottom, color: "#38bdf8" }
        ],
        hub: { x: centerX, y: hubY, r: hubRadius, needleLen },
        hitRadius: compact ? 42 : 38
      };
    }

    getLayout() {
      if (!this.layout || this.lastLayoutMode !== this.engine.mode) {
        this.computeLayout();
      }
      return this.layout;
    }

    getNodeScreenPos(nodeId) {
      const lay = this.getLayout();
      const rail = lay.rails[nodeId - 1];
      const node = this.engine.nodes[nodeId - 1];
      return {
        x: rail.x,
        y: rail.topY + node.pos * (rail.bottomY - rail.topY)
      };
    }

    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const lay = this.getLayout();

      for (let i = 0; i < lay.rails.length; i++) {
        const rail = lay.rails[i];
        const pos = this.getNodeScreenPos(rail.nodeId);
        const distNode = Math.hypot(x - pos.x, y - pos.y);
        const onRail =
          Math.abs(x - rail.x) <= lay.hitRadius && y >= rail.topY - 24 && y <= rail.bottomY + 24;
        if (distNode <= lay.hitRadius || onRail) {
          return { type: "node", nodeId: rail.nodeId, x, y };
        }
      }

      if (lay.isDouble) {
        for (let i = 0; i < lay.hubs.length; i++) {
          const h = lay.hubs[i];
          if (Math.hypot(x - h.x, y - h.y) <= h.r + 14) {
            return { type: "hub", platformId: h.id, x, y };
          }
        }
      } else {
        const distHub = Math.hypot(x - lay.hub.x, y - lay.hub.y);
        if (distHub <= lay.hub.r + 16) {
          return { type: "hub", platformId: 0, x, y };
        }
      }

      return null;
    }

    clientToNodeNormalized(nodeId, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const y = clientY - rect.top;
      const rail = this.getLayout().rails[nodeId - 1];
      return (y - rail.topY) / (rail.bottomY - rail.topY);
    }

    updateParticles(dt) {
      const t = this.engine.elapsedAmbient;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.y -= p.speedY * dt;
        p.x += Math.sin(t * 1.1 + p.driftPhase) * p.driftAmp * dt;
        if (p.y < -0.04) {
          p.y = 1.04;
          p.x = Math.random();
        }
        if (p.x < 0) p.x += 1;
        if (p.x > 1) p.x -= 1;
      }
    }

    render(dt) {
      if (!this.width || !this.height) this.resize();
      this.updateParticles(dt);

      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const t = this.engine.elapsedAmbient;
      const lay = this.getLayout();

      ctx.clearRect(0, 0, w, h);

      this.drawAbyssBackground(ctx, w, h, t);
      if (this.engine.mode === "precision") {
        this.drawMechanicalGears(ctx, w, h, t);
      } else if (this.engine.mode === "current" || this.engine.mode === "triple") {
        this.drawCurrentStreams(ctx, w, h, t);
      } else {
        this.drawHydrothermalVents(ctx, w, h, t);
      }
      this.drawParticles(ctx, w, h, t);

      // Subtle camera motion / sync zoom pulse on foreground rig
      const cam = this.engine.cameraPulse;
      ctx.save();
      ctx.translate(w * 0.5 + cam.x, h * 0.5 + cam.y);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-w * 0.5, -h * 0.5);

      if (lay.isDouble) {
        this.drawDoublePlatformBridges(ctx, t);
        this.drawDualMetronomeHubs(ctx, t);
      } else {
        this.drawSinglePlatformBridge(ctx, t);
        this.drawSingleCadenceWaveMonitor(ctx, t);
        this.drawSingleMetronomeHub(ctx, t);
      }

      this.drawPendulumRails(ctx, t);
      this.drawEffectsAndPopups(ctx, w, h);

      ctx.restore();
    }

    drawAbyssBackground(ctx, w, h, t) {
      const isDanger = this.engine.mode === "obstacle";
      const isCurrentZone = this.engine.mode === "current" || this.engine.mode === "triple";
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (isCurrentZone) {
        bgGrad.addColorStop(0, "#020b26");
        bgGrad.addColorStop(0.55, "#06214f");
        bgGrad.addColorStop(1, "#020a21");
      } else {
        bgGrad.addColorStop(0, isDanger ? "#020b1a" : "#031124");
        bgGrad.addColorStop(0.55, isDanger ? "#04142b" : "#041a33");
        bgGrad.addColorStop(1, "#01060f");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      for (let i = 0; i < 4; i++) {
        const sway = isCurrentZone
          ? Math.sin(t * 0.4 + i * 1.5) * 34 + this.engine.current.smoothDirection * 24
          : Math.sin(t * 0.25 + i * 1.7) * 28;
        const topX = w * (0.18 + i * 0.22) + sway;
        const rayGrad = ctx.createLinearGradient(topX, 0, topX + 40, h * 0.78);
        rayGrad.addColorStop(0, isCurrentZone ? "rgba(34, 211, 238, 0.095)" : "rgba(56, 189, 248, 0.075)");
        rayGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(topX - 35, 0);
        ctx.lineTo(topX + 45, 0);
        ctx.lineTo(topX + 160, h * 0.85);
        ctx.lineTo(topX - 95, h * 0.85);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawMechanicalGears(ctx, w, h, t) {
      const gears = [
        { x: w * 0.16, y: h * 0.72, r: 64, teeth: 10, speed: 0.35 },
        { x: w * 0.28, y: h * 0.84, r: 44, teeth: 8, speed: -0.52 },
        { x: w * 0.84, y: h * 0.74, r: 68, teeth: 12, speed: -0.30 }
      ];
      ctx.save();
      gears.forEach((g) => {
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(t * g.speed);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, g.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, g.r * 0.42, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < g.teeth; i++) {
          const ang = (i / g.teeth) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * g.r, Math.sin(ang) * g.r);
          ctx.lineTo(Math.cos(ang) * (g.r + 10), Math.sin(ang) * (g.r + 10));
          ctx.stroke();
        }
        ctx.restore();
      });
      ctx.restore();
    }

    drawCurrentStreams(ctx, w, h, t) {
      const cur = this.engine.current;
      const dir = Math.abs(cur.smoothDirection) < 0.08 ? 0.25 : cur.smoothDirection;
      const speed = 35 + cur.smoothStrength * 185;
      const alpha = 0.08 + cur.smoothStrength * 0.22;

      // Deep ocean seabed ridge
      ctx.fillStyle = "#020b1d";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.88);
      ctx.lineTo(w * 0.22, h * 0.83);
      ctx.lineTo(w * 0.48, h * 0.89);
      ctx.lineTo(w * 0.76, h * 0.82);
      ctx.lineTo(w, h * 0.87);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Animated water current ribbons & directional chevrons
      ctx.save();
      for (let row = 0; row < 7; row++) {
        const y = h * (0.12 + row * 0.115);
        const offset = ((t * speed * (dir >= 0 ? 1 : -1) + row * 140) % (w + 260) + (w + 260)) % (w + 260) - 130;

        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
        ctx.lineWidth = 1.6 + cur.smoothStrength * 1.4;
        ctx.beginPath();
        ctx.moveTo(offset - 90, y);
        ctx.quadraticCurveTo(offset, y + Math.sin(t * 2.5 + row) * 6, offset + 90, y);
        ctx.stroke();

        // Directional flow chevron when strong left/right current is active
        if (Math.abs(cur.smoothDirection) > 0.25) {
          const arrowDir = cur.smoothDirection > 0 ? 1 : -1;
          ctx.strokeStyle = `rgba(103, 232, 249, ${alpha * 1.4})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(offset - 6 * arrowDir, y - 5);
          ctx.lineTo(offset + 4 * arrowDir, y);
          ctx.lineTo(offset - 6 * arrowDir, y + 5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawHydrothermalVents(ctx, w, h, t) {
      ctx.fillStyle = "#030c18";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.86);
      ctx.lineTo(w * 0.14, h * 0.79);
      ctx.lineTo(w * 0.29, h * 0.88);
      ctx.lineTo(w * 0.50, h * 0.82);
      ctx.lineTo(w * 0.72, h * 0.89);
      ctx.lineTo(w * 0.88, h * 0.80);
      ctx.lineTo(w, h * 0.87);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < this.vents.length; i++) {
        const v = this.vents[i];
        const vx = w * v.xNorm;
        const vh = h * v.heightNorm;
        const topY = h - vh;

        const shimmer = 0.75 + Math.sin(t * 2.2 + i) * 0.25;
        const plumeGrad = ctx.createRadialGradient(vx, topY - 12, 4, vx, topY - 55, 90);
        plumeGrad.addColorStop(0, `rgba(0, 229, 255, ${0.14 * shimmer})`);
        plumeGrad.addColorStop(0.5, `rgba(249, 115, 22, ${0.06 * shimmer})`);
        plumeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = plumeGrad;
        ctx.beginPath();
        ctx.arc(vx, topY - 40, 90, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#061322";
        ctx.beginPath();
        ctx.moveTo(vx - v.width * 0.65, h);
        ctx.lineTo(vx - v.width * 0.26, topY);
        ctx.lineTo(vx + v.width * 0.26, topY);
        ctx.lineTo(vx + v.width * 0.65, h);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 * shimmer})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(vx - v.width * 0.22, topY + 2);
        ctx.lineTo(vx + v.width * 0.22, topY + 2);
        ctx.stroke();
      }
    }

    drawParticles(ctx, w, h, t) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const px = p.x * w;
        const py = p.y * h;
        const twinkle = 0.7 + 0.3 * Math.sin(t * 2.4 + p.driftPhase);

        if (p.isBubble) {
          ctx.strokeStyle = `rgba(125, 211, 252, ${p.alpha * 0.75})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(56, 189, 248, ${p.alpha * twinkle})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawSinglePlatformBridge(ctx, t) {
      const lay = this.getLayout();
      const { bridgeLeft, bridgeRight, bridgeY, bridgeHalfW, centerX } = lay;
      const eng = this.engine;

      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bridgeLeft, bridgeY);
      ctx.lineTo(bridgeRight, bridgeY);
      ctx.stroke();

      [bridgeLeft, bridgeRight].forEach((px) => {
        ctx.fillStyle = "#0e2947";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        drawRoundedRectPath(ctx, px - 8, bridgeY - 18, 16, 36, 5);
        ctx.fill();
        ctx.stroke();
      });

      const gateActive = eng.inBeatWindow;
      const gateColor = gateActive ? "#fbbf24" : eng.cadenceLocked ? "#2dd4bf" : "#38bdf8";
      const gateRadius = gateActive ? 22 + Math.sin(t * 18) * 3 : 16;

      ctx.save();
      ctx.strokeStyle = gateColor;
      ctx.lineWidth = gateActive ? 3 : 1.8;
      ctx.shadowColor = gateColor;
      ctx.shadowBlur = gateActive ? 20 : 8;
      ctx.beginPath();
      ctx.moveTo(centerX, bridgeY - gateRadius);
      ctx.lineTo(centerX + gateRadius * 0.7, bridgeY);
      ctx.lineTo(centerX, bridgeY + gateRadius);
      ctx.lineTo(centerX - gateRadius * 0.7, bridgeY);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      const platX = centerX + eng.platformX * (bridgeHalfW - 28);
      const platW = lay.compact ? 66 : 82;
      const platH = 22;

      ctx.save();
      const glowColor = gateActive ? "#fbbf24" : eng.cadenceLocked ? "#2dd4bf" : "#00e5ff";
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = gateActive ? 22 : 12;

      const platGrad = ctx.createLinearGradient(
        platX - platW / 2,
        bridgeY - platH / 2,
        platX + platW / 2,
        bridgeY + platH / 2
      );
      platGrad.addColorStop(0, "#103a63");
      platGrad.addColorStop(0.5, "#19588f");
      platGrad.addColorStop(1, "#0d2e50");

      ctx.fillStyle = platGrad;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, platX - platW / 2, bridgeY - platH / 2, platW, platH, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(platX, bridgeY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const stage = eng.getCurrentStage();
      ctx.fillStyle = "rgba(143, 179, 212, 0.78)";
      ctx.font = "600 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        `PLATFORM CADENCE · ${(stage.label || "RESONANCE").toUpperCase()} (${((stage.platformFreq || 0.45) * 60).toFixed(0)} BPM)`,
        centerX,
        bridgeY - 28
      );
    }

    drawDoublePlatformBridges(ctx, t) {
      const lay = this.getLayout();
      const { bridgeLeft, bridgeRight, bridgeHalfW, centerX } = lay;
      const eng = this.engine;

      lay.bridges.forEach((b, idx) => {
        const plat = eng.platforms[idx];
        const stage = eng.getCurrentStage(plat.id);
        const gateActive = plat.inBeatWindow;
        const baseColor = b.color;
        const gateColor = gateActive ? "#fbbf24" : plat.cadenceLocked ? "#34d399" : baseColor;

        // Track
        ctx.strokeStyle = idx === 0 ? "rgba(56, 189, 248, 0.30)" : "rgba(45, 212, 191, 0.30)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(bridgeLeft, b.y);
        ctx.lineTo(bridgeRight, b.y);
        ctx.stroke();

        // End pylons
        [bridgeLeft, bridgeRight].forEach((px) => {
          ctx.fillStyle = "#0b2440";
          ctx.strokeStyle = baseColor;
          ctx.lineWidth = 1.5;
          drawRoundedRectPath(ctx, px - 7, b.y - 14, 14, 28, 4);
          ctx.fill();
          ctx.stroke();
        });

        // Center Resonance Gate Diamond
        const gateRadius = gateActive ? 20 + Math.sin(t * 18) * 3 : 14;
        ctx.save();
        ctx.strokeStyle = gateColor;
        ctx.lineWidth = gateActive ? 3 : 1.8;
        ctx.shadowColor = gateColor;
        ctx.shadowBlur = gateActive ? 20 : 8;
        ctx.beginPath();
        ctx.moveTo(centerX, b.y - gateRadius);
        ctx.lineTo(centerX + gateRadius * 0.7, b.y);
        ctx.lineTo(centerX, b.y + gateRadius);
        ctx.lineTo(centerX - gateRadius * 0.7, b.y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // Moving Platform (with optional Rotating Gyroscope & Penalty tint in Phase 4)
        const platX = centerX + plat.x * (bridgeHalfW - 28);
        const platW = lay.compact ? 64 : 78;
        const platH = 20;

        ctx.save();
        ctx.translate(platX, b.y);
        if (eng.mode === "current") {
          ctx.rotate(eng.current.smoothDirection * eng.current.smoothStrength * 0.09);
        }
        if (plat.rotating) {
          ctx.rotate(Math.sin(plat.rotationAngle) * 0.34);
          // Rotating gyroscope aura ring
          ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, platW * 0.56, plat.rotationAngle, plat.rotationAngle + Math.PI * 1.6);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        const glowColor =
          plat.penaltyTimer > 0
            ? "#fb7185"
            : plat.syncFlash > 0
              ? "#fbbf24"
              : gateActive
                ? "#fbbf24"
                : plat.rotating
                  ? "#38bdf8"
                  : b.glow;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = gateActive || plat.syncFlash > 0 ? 22 : 12;

        const platGrad = ctx.createLinearGradient(-platW / 2, -platH / 2, platW / 2, platH / 2);
        if (plat.penaltyTimer > 0) {
          platGrad.addColorStop(0, "#4c0519");
          platGrad.addColorStop(1, "#881337");
        } else if (idx === 0) {
          platGrad.addColorStop(0, "#103a63");
          platGrad.addColorStop(0.5, "#1d65a6");
          platGrad.addColorStop(1, "#0d2e50");
        } else {
          platGrad.addColorStop(0, "#0c424d");
          platGrad.addColorStop(0.5, "#137a82");
          platGrad.addColorStop(1, "#09323b");
        }

        ctx.fillStyle = platGrad;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2;
        drawRoundedRectPath(ctx, -platW / 2, -platH / 2, platW, platH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 0;
        ctx.fillText(plat.rotating ? `${b.label} ↻` : b.label, 0, 0);
        ctx.restore();

        // Bridge label
        ctx.fillStyle = idx === 0 ? "rgba(125, 211, 252, 0.88)" : "rgba(94, 234, 212, 0.88)";
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        const reqText =
          eng.mode === "tempo"
            ? ""
            : ` · ${plat.matches}/3`;
        ctx.fillText(
          `PLATFORM ${plat.id} · ${stage.label.toUpperCase()} (${(stage.platformFreq * 60).toFixed(0)} BPM)${reqText}`,
          centerX,
          b.y - 22
        );
      });

      // Tempo shift visual warning banner & pulse on canvas (Phase 3)
      if (eng.mode === "tempo" && eng.tempo.pendingMode) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.75 * pulse})`;
        ctx.lineWidth = 2.5;
        drawRoundedRectPath(ctx, bridgeLeft - 14, lay.bridges[0].y - 34, lay.bridgeHalfW * 2 + 28, lay.bridges[1].y - lay.bridges[0].y + 56, 14);
        ctx.stroke();

        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `${eng.tempo.warningMessage} (${eng.tempo.warningTimer.toFixed(1)}s)`,
          centerX,
          lay.bridges[1].y + 30
        );
        ctx.restore();
      }

      // Phase 4 Obstacles: Moving Barrier (Obstacle A) & Depth-Gradient Barrier (Obstacle B)
      if (eng.mode === "obstacle") {
        this.drawPhase4Obstacles(ctx, t);
      }

      // Phase 5 & 6 Current Direction Banner & Shift Warning
      if (eng.mode === "current" || eng.mode === "triple") {
        this.drawPhase5CurrentIndicator(ctx, t);
      }

      // Phase 8 Multi-Tempo Countdown Warning
      if (eng.mode === "multitempo" && eng.multiTempo && eng.multiTempo.pendingMode) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.save();
        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `⚠ TEMPO SHIFT TO ${eng.multiTempo.pendingMode.toUpperCase()} IN ${eng.multiTempo.warningTimer.toFixed(1)}s`,
          lay.centerX,
          lay.bridges[lay.bridges.length - 1].y + 30
        );
        ctx.restore();
      }

      // Phase 9 Hazards: Rotating Barrier, Pulsating Energy Gate, Moving Current Wall
      if (eng.mode === "hazard" || eng.mode === "finale3") {
        this.drawPhase9Hazards(ctx, t);
      }

      // Phase 10 Pressure Chamber Pipes & Warning
      if (eng.mode === "pressure" || eng.mode === "finale3") {
        this.drawPhase10Pressure(ctx, lay.w, lay.h, t);
      }

      // Phase 11 Magnetic Reactor Field Rings & Polarity Warning
      if (eng.mode === "magnetic" || eng.mode === "finale3") {
        this.drawPhase11Magnetic(ctx, t);
      }

      // Phase 13 Quantum Resonance Reactor Rings & Instability Warning
      if (eng.mode === "quantum" || eng.mode === "echo" || eng.mode === "chrono" || eng.mode === "timeloop" || eng.mode === "core" || eng.mode === "guardian" || eng.mode === "collapse" || eng.mode === "finale") {
        this.drawPhase13Quantum(ctx, t);
      }
      if (eng.mode === "echo" || eng.mode === "chrono" || eng.mode === "timeloop" || eng.mode === "core" || eng.mode === "collapse" || eng.mode === "finale") {
        this.drawPhase14Echo(ctx, t);
      }
      if (eng.mode === "chrono" || eng.mode === "timeloop" || eng.mode === "collapse" || eng.mode === "finale") {
        this.drawPhase15Chrono(ctx, t);
      }
      if (eng.mode === "timeloop") {
        this.drawPhase16TimeLoop(ctx, t);
      }
      if (eng.mode === "core" || eng.mode === "guardian") {
        this.drawPhase17Core(ctx, t);
      }
      if (eng.mode === "guardian") {
        this.drawPhase18Guardian(ctx, t);
      }
    }

    drawPhase18Guardian(ctx, t) {
      const eng = this.engine;
      const g = eng.guardian;
      if (!g) return;
      const lay = this.getLayout();
      const bLast = lay.bridges[lay.bridges.length - 1];

      ctx.save();
      // Ancient Guardian hologram silhouette above the core
      const gx = lay.centerX;
      const gy = lay.bridges[0].y - 34;
      const active = g.activePulseTimer > 0;
      ctx.strokeStyle = active ? "rgba(192, 132, 252, 0.78)" : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = active ? 2.8 : 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 18);
      ctx.lineTo(gx + 22, gy);
      ctx.lineTo(gx, gy + 18);
      ctx.lineTo(gx - 22, gy);
      ctx.closePath();
      ctx.stroke();

      if (active) {
        const wave = 40 + ((4.5 - g.activePulseTimer) * 28) % 95;
        ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(lay.centerX, lay.bridges[1].y, wave, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (g.warningTimer > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`⚠ GUARDIAN PULSE IN ${g.warningTimer.toFixed(1)}s`, lay.centerX, bLast.y + 48);
      }
      ctx.restore();
    }

    drawPhase17Core(ctx, t) {
      const eng = this.engine;
      const c = eng.core;
      if (!c) return;
      const lay = this.getLayout();
      const isFull = c.state === "full_resonance";
      const isAwake = c.state === "awakening";

      ctx.save();
      const coreColor = isFull
        ? "rgba(52, 211, 153, 0.50)"
        : isAwake
          ? "rgba(34, 211, 238, 0.42)"
          : "rgba(167, 139, 250, 0.30)";
      const rad = 40 + (c.energy / 100) * 38 + Math.sin(t * (isFull ? 6 : 2.5)) * 6;
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = isFull ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(lay.centerX, lay.bridges[1].y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawPhase16TimeLoop(ctx, t) {
      const eng = this.engine;
      const tl = eng.timeloop;
      if (!tl) return;
      const lay = this.getLayout();
      const frac = Math.min(1, tl.cycleTimer / Math.max(1, tl.cycleDuration));

      ctx.save();
      ctx.strokeStyle = tl.direction === 1 ? "rgba(56, 189, 248, 0.45)" : "rgba(192, 132, 252, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lay.centerX, lay.bridges[1].y, 92, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawPhase15Chrono(ctx, t) {
      const eng = this.engine;
      const r = eng.reactor;
      if (!r) return;
      const lay = this.getLayout();
      const bLast = lay.bridges[lay.bridges.length - 1];
      const isOverload = r.state === "overload";
      const isWarn = r.state === "warning";

      ctx.save();
      const coreColor = isOverload
        ? "rgba(244, 63, 94, 0.45)"
        : isWarn
          ? "rgba(251, 191, 36, 0.38)"
          : "rgba(34, 211, 238, 0.30)";
      const rad = 36 + (r.energy / 100) * 34 + Math.sin(t * (isOverload ? 10 : 3)) * 5;
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = isOverload ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(lay.centerX, lay.bridges[1].y, rad, 0, Math.PI * 2);
      ctx.stroke();

      if (isOverload || isWarn) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 18);
        ctx.fillStyle = isOverload ? `rgba(244, 63, 94, ${0.95 * pulse})` : `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        const msg = isOverload
          ? `⚠ CHRONO REACTOR OVERLOAD (${Math.round(r.energy)}%) — STABILIZE!`
          : `⚠ REACTOR WARNING (${Math.round(r.energy)}%) — OVERLOAD IN ${r.warningTimer.toFixed(1)}s`;
        ctx.fillText(msg, lay.centerX, bLast.y + 48);
      }
      ctx.restore();
    }

    drawPhase14Echo(ctx, t) {
      const eng = this.engine;
      const e = eng.echo;
      if (!e || !Array.isArray(e.pulses)) return;
      const lay = this.getLayout();

      ctx.save();
      e.pulses.forEach((p) => {
        const bridge = lay.bridges[p.platformId - 1];
        if (!bridge) return;
        const norm = Math.max(0, Math.min(1, p.remaining / p.delayTotal));
        const ringRad = 20 + norm * 48;
        ctx.strokeStyle = p.activeWindow
          ? "rgba(56, 189, 248, 0.92)"
          : "rgba(167, 139, 250, 0.55)";
        ctx.lineWidth = p.activeWindow ? 3 : 1.6;
        ctx.beginPath();
        ctx.arc(lay.centerX, bridge.y, ringRad, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = p.activeWindow ? "#38bdf8" : "#c4b5fd";
        ctx.font = "700 11px Segoe UI, sans-serif";
        ctx.textAlign = "right";
        const label = p.activeWindow ? `ECHO READY!` : `ECHO ${Math.max(0, p.remaining).toFixed(1)}s`;
        ctx.fillText(label, lay.centerX - 165, bridge.y + 4);
      });
      ctx.restore();
    }

    drawPhase13Quantum(ctx, t) {
      const eng = this.engine;
      const q = eng.quantum;
      if (!q) return;
      const lay = this.getLayout();
      const bLast = lay.bridges[lay.bridges.length - 1];
      const isResonance = q.state === "resonance";
      const isStabilized = q.state === "stabilized";
      const ringColor = isStabilized
        ? "rgba(52, 211, 153, 0.42)"
        : isResonance
          ? "rgba(34, 211, 238, 0.45)"
          : "rgba(167, 139, 250, 0.35)";

      ctx.save();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = isResonance ? 2.5 : 1.8;
      for (let r = 0; r < 3; r++) {
        const rad = 52 + r * 30 + Math.sin(t * 2.8 + r) * 7;
        ctx.beginPath();
        ctx.arc(lay.centerX, lay.bridges[1].y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (q.unstableTimer > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 16);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.55 * pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(lay.centerX, lay.bridges[1].y, 128 + Math.sin(t * 8) * 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (q.pendingEvent) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `⚠ QUANTUM ${q.pendingEvent.toUpperCase()} IN ${q.warningTimer.toFixed(1)}s`,
          lay.centerX,
          bLast.y + 30
        );
      }
      ctx.restore();
    }

    drawPhase11Magnetic(ctx, t) {
      const eng = this.engine;
      const mag = eng.magnetic;
      const lay = this.getLayout();
      const bLast = lay.bridges[lay.bridges.length - 1];
      const fieldColor = mag.fieldPolarity === 1 ? "rgba(56, 189, 248, 0.32)" : "rgba(167, 139, 250, 0.35)";

      ctx.save();
      ctx.strokeStyle = fieldColor;
      ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        const rad = 54 + r * 28 + Math.sin(t * 2.4 + r) * 6;
        ctx.beginPath();
        ctx.arc(lay.centerX, lay.bridges[1].y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (mag.pendingZone) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `⚠ MAGNETIC SHIFT TO ${mag.pendingZone.toUpperCase()} IN ${mag.warningTimer.toFixed(1)}s`,
          lay.centerX,
          bLast.y + 30
        );
      }
      ctx.restore();
    }

    drawPhase10Pressure(ctx, w, h, t) {
      const eng = this.engine;
      const pr = eng.pressure;
      const lay = this.getLayout();
      const bLast = lay.bridges[lay.bridges.length - 1];

      // Glowing pressure pipes along left/right edges
      const pipeColor =
        pr.mode === "high" ? "rgba(251, 113, 133, 0.45)" : pr.mode === "medium" ? "rgba(251, 191, 36, 0.35)" : "rgba(56, 189, 248, 0.35)";
      ctx.save();
      ctx.strokeStyle = pipeColor;
      ctx.lineWidth = 6;
      [28, w - 28].forEach((px) => {
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.stroke();
      });

      if (pr.pendingEvent) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `⚠ PRESSURE ${pr.pendingEvent.toUpperCase()} IN ${pr.warningTimer.toFixed(1)}s`,
          lay.centerX,
          bLast.y + 30
        );
      }
      ctx.restore();
    }

    drawPhase9Hazards(ctx, t) {
      const lay = this.getLayout();
      const eng = this.engine;
      const hz = eng.hazards;
      const b1 = lay.bridges[0];
      const b3 = lay.bridges[2];

      // Hazard C: Moving Current Wall
      const cwX = lay.centerX + hz.currentWall.x * (lay.bridgeHalfW - 18);
      ctx.save();
      ctx.fillStyle = "rgba(34, 211, 238, 0.14)";
      ctx.strokeStyle = "rgba(103, 232, 249, 0.55)";
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, cwX - 10, b1.y - 24, 20, b3.y - b1.y + 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Hazard B: Pulsating Energy Gate on P1 or P2
      const eg = hz.energyGate;
      const egBridge = lay.bridges[eg.targetPlat === 2 ? 1 : 0];
      if (eg.state === "warning") {
        const pulse = 0.45 + 0.45 * Math.sin(t * 20);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(lay.centerX, egBridge.y, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (eg.state === "active") {
        ctx.save();
        ctx.strokeStyle = "#fb7185";
        ctx.fillStyle = "rgba(225, 29, 72, 0.28)";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#fb7185";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(lay.centerX, egBridge.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Hazard A: Rotating Barrier over P3
      const rb = hz.rotatingBarrier;
      ctx.save();
      ctx.translate(lay.centerX, b3.y);
      ctx.rotate(rb.angle);
      ctx.strokeStyle = rb.restricting ? "#fb7185" : "#fbbf24";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.restore();
    }

    drawPhase5CurrentIndicator(ctx, t) {
      const lay = this.getLayout();
      const eng = this.engine;
      const cur = eng.current;
      const b2 = lay.bridges[lay.bridges.length - 1];

      if (cur.pendingMode) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 20);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.78 * pulse})`;
        ctx.lineWidth = 2.5;
        drawRoundedRectPath(
          ctx,
          lay.bridgeLeft - 14,
          lay.bridges[0].y - 34,
          lay.bridgeHalfW * 2 + 28,
          b2.y - lay.bridges[0].y + 56,
          14
        );
        ctx.stroke();

        ctx.fillStyle = `rgba(251, 191, 36, ${0.95 * pulse})`;
        ctx.font = "800 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          `${cur.warningMessage} (${cur.warningTimer.toFixed(1)}s)`,
          lay.centerX,
          b2.y + 32
        );
        ctx.restore();
      } else {
        const label =
          cur.mode === "left"
            ? `◀◀ STRONG LEFT CURRENT · ${Math.round(cur.strength * 100)}% FORCE ◀◀`
            : cur.mode === "right"
              ? `▶▶ STRONG RIGHT CURRENT · ${Math.round(cur.strength * 100)}% FORCE ▶▶`
              : `~ CALM CURRENT · ${Math.round(cur.strength * 100)}% FORCE ~`;
        ctx.fillStyle = cur.mode === "calm" ? "rgba(125, 211, 252, 0.8)" : "rgba(103, 232, 249, 0.92)";
        ctx.font = "700 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, lay.centerX, b2.y + 30);
      }
    }

    drawPhase4Obstacles(ctx, t) {
      const lay = this.getLayout();
      const eng = this.engine;
      const mb = eng.obstacles.movingBarrier;
      const db = eng.obstacles.depthBarrier;
      const b1 = lay.bridges[0];
      const b2 = lay.bridges[1];

      // Depth-Gradient Barrier (Obstacle B)
      if (db.state === "warning") {
        const pulse = 0.45 + 0.45 * Math.sin(t * 18);
        ctx.save();
        ctx.strokeStyle = `rgba(217, 70, 239, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        drawRoundedRectPath(ctx, lay.bridgeLeft - 14, b1.y - 32, lay.bridgeHalfW * 2 + 28, b2.y - b1.y + 64, 14);
        ctx.stroke();
        ctx.restore();
      } else if (db.state === "active") {
        const grad = ctx.createLinearGradient(0, b1.y - 34, 0, b2.y + 34);
        grad.addColorStop(0, "rgba(192, 38, 211, 0.10)");
        grad.addColorStop(0.5, "rgba(168, 85, 247, 0.24)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0.12)");
        ctx.save();
        ctx.fillStyle = grad;
        ctx.strokeStyle = "rgba(232, 121, 249, 0.78)";
        ctx.lineWidth = 2.2;
        drawRoundedRectPath(ctx, lay.bridgeLeft - 14, b1.y - 32, lay.bridgeHalfW * 2 + 28, b2.y - b1.y + 64, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f5d0fe";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("DEPTH-GRADIENT BARRIER ACTIVE — LAND ANY SYNC TO BREACH!", lay.centerX, b2.y + 44);
        ctx.restore();
      }

      // Moving Barrier (Obstacle A) on Bridge 2
      if (mb.state === "warning") {
        const pulse = 0.4 + 0.5 * Math.sin(t * 20);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(lay.bridgeLeft, b2.y);
        ctx.lineTo(lay.bridgeRight, b2.y);
        ctx.stroke();
        ctx.restore();
      } else if (mb.state === "active") {
        const bx = lay.centerX + mb.x * (lay.bridgeHalfW - 22);
        const bw = 32;
        const bh = 34;
        ctx.save();
        ctx.shadowColor = mb.colliding ? "#fb7185" : "#fb923c";
        ctx.shadowBlur = mb.colliding ? 22 : 12;
        ctx.fillStyle = mb.colliding ? "rgba(225, 29, 72, 0.85)" : "rgba(234, 88, 12, 0.78)";
        ctx.strokeStyle = mb.colliding ? "#fecdd3" : "#fed7aa";
        ctx.lineWidth = 2;
        drawRoundedRectPath(ctx, bx - bw / 2, b2.y - bh / 2, bw, bh, 6);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚠", bx, b2.y);
        ctx.restore();
      }
    }

    drawSingleCadenceWaveMonitor(ctx, t) {
      const lay = this.getLayout();
      const eng = this.engine;
      const { centerX, waveY, waveW } = lay;
      const left = centerX - waveW / 2;

      ctx.fillStyle = "rgba(4, 18, 36, 0.68)";
      ctx.strokeStyle = eng.cadenceLocked ? "rgba(45, 212, 191, 0.55)" : "rgba(56, 189, 248, 0.24)";
      ctx.lineWidth = 1.2;
      drawRoundedRectPath(ctx, left - 12, waveY - 18, waveW + 24, 36, 10);
      ctx.fill();
      ctx.stroke();

      const stage = eng.getCurrentStage();
      const samples = 48;
      const amp = 10;

      ctx.save();
      ctx.strokeStyle = "rgba(45, 212, 191, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = left + u * waveW;
        const y = waveY + Math.sin(u * Math.PI * 4 + eng.platformPhase * Math.PI * 2) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      const w1Freq = 0.95 - eng.nodes[0].pos * 0.55;
      const w2Freq = 0.95 - eng.nodes[1].pos * 0.55;
      const targetAvgFreq = 0.95 - 0.5 * (stage.target1 + stage.target2) * 0.55;
      const ratio = eng.cadenceLocked ? 1 : (0.5 * (w1Freq + w2Freq)) / Math.max(0.2, targetAvgFreq);

      ctx.save();
      ctx.strokeStyle = eng.cadenceLocked ? "#fbbf24" : "#38bdf8";
      ctx.lineWidth = 2.2;
      ctx.shadowColor = eng.cadenceLocked ? "#fbbf24" : "#00e5ff";
      ctx.shadowBlur = eng.cadenceLocked ? 10 : 5;
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = left + u * waveW;
        const phaseOffset = eng.cadenceLocked ? eng.platformPhase * Math.PI * 2 : t * 2.8;
        const y = waveY + Math.sin(u * Math.PI * 4 * ratio + phaseOffset) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawSingleMetronomeHub(ctx, t) {
      const lay = this.getLayout();
      const { hub } = lay;
      const eng = this.engine;

      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, hub.needleLen, -Math.PI * 0.82, -Math.PI * 0.18);
      ctx.stroke();

      ctx.strokeStyle = eng.inBeatWindow ? "#fbbf24" : "#2dd4bf";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y - hub.needleLen - 7);
      ctx.lineTo(hub.x, hub.y - hub.needleLen + 7);
      ctx.stroke();

      const needleAngle = -Math.PI / 2 + eng.metronomeAngle;
      const tipX = hub.x + Math.cos(needleAngle) * hub.needleLen;
      const tipY = hub.y + Math.sin(needleAngle) * hub.needleLen;

      ctx.strokeStyle = eng.inBeatWindow ? "#fbbf24" : eng.cadenceLocked ? "#2dd4bf" : "#38bdf8";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = eng.inBeatWindow ? 18 : 8;
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      const hubColor = eng.inBeatWindow ? "#fbbf24" : eng.cadenceLocked ? "#2dd4bf" : "#38bdf8";
      const pulseR = eng.inBeatWindow ? hub.r + 3 + Math.sin(t * 16) * 2 : hub.r;

      ctx.fillStyle = eng.inBeatWindow ? "rgba(251, 191, 36, 0.22)" : "rgba(6, 28, 52, 0.92)";
      ctx.strokeStyle = hubColor;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = hubColor;
      ctx.shadowBlur = eng.inBeatWindow ? 22 : 10;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, pulseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = eng.inBeatWindow ? "#fef08a" : "#e2f1ff";
      ctx.font = "800 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(eng.inBeatWindow ? "SYNC!" : eng.cadenceLocked ? "LOCKED" : "HUB", hub.x, hub.y);
      ctx.restore();
    }

    drawDualMetronomeHubs(ctx, t) {
      const lay = this.getLayout();
      const eng = this.engine;

      lay.hubs.forEach((hub, idx) => {
        const plat = eng.platforms[idx];
        const met = eng.metronomes[idx];
        const activeColor = plat.inBeatWindow ? "#fbbf24" : plat.cadenceLocked ? "#34d399" : hub.color;

        ctx.save();
        // Arc
        ctx.strokeStyle = idx === 0 ? "rgba(56, 189, 248, 0.28)" : "rgba(45, 212, 191, 0.28)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hub.x, hub.y, hub.needleLen, -Math.PI * 0.80, -Math.PI * 0.20);
        ctx.stroke();

        // Center beat tick
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y - hub.needleLen - 5);
        ctx.lineTo(hub.x, hub.y - hub.needleLen + 5);
        ctx.stroke();

        // Needle
        const needleAngle = -Math.PI / 2 + met.angle;
        const tipX = hub.x + Math.cos(needleAngle) * hub.needleLen;
        const tipY = hub.y + Math.sin(needleAngle) * hub.needleLen;

        ctx.strokeStyle = activeColor;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = plat.inBeatWindow ? 16 : 7;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Hub body
        ctx.save();
        const pulseR = plat.inBeatWindow ? hub.r + 3 + Math.sin(t * 16) * 2 : hub.r;
        ctx.fillStyle = plat.inBeatWindow ? "rgba(251, 191, 36, 0.22)" : "rgba(6, 26, 48, 0.92)";
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = activeColor;
        ctx.shadowBlur = plat.inBeatWindow ? 20 : 9;
        ctx.beginPath();
        ctx.arc(hub.x, hub.y, pulseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = plat.inBeatWindow ? "#fef08a" : "#e2f1ff";
        ctx.font = "800 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(plat.inBeatWindow ? `SYNC ${hub.id}!` : `M${hub.id}`, hub.x, hub.y);

        ctx.fillStyle = activeColor;
        ctx.font = "700 9px Consolas, monospace";
        ctx.fillText(`${plat.resonancePct}%`, hub.x, hub.y + hub.r + 13);
        ctx.restore();
      });
    }

    drawPendulumRails(ctx, t) {
      const lay = this.getLayout();
      const eng = this.engine;
      const tol = eng.rules.weightTolerance;
      const isDouble = lay.isDouble;

      lay.rails.forEach((rail, idx) => {
        const node = eng.nodes[idx];
        const target = isDouble
          ? eng.isPrecisionMode() || eng.isTripleMode()
            ? eng.getCurrentStage(idx + 1).target
            : eng.getCurrentStage(idx + 1).target
          : idx === 0
            ? eng.getCurrentStage().target1
            : eng.getCurrentStage().target2;
        const railHeight = rail.bottomY - rail.topY;

        // Swinging pendulum arm
        const swingAngle = Math.sin(node.phase) * 0.34;
        const pivotY = rail.topY - 12;
        const armLen = railHeight * 0.85;
        const bobX = rail.x + Math.sin(swingAngle) * armLen * 0.42;
        const bobY = pivotY + Math.cos(swingAngle) * armLen * 0.85;

        ctx.save();
        ctx.strokeStyle = idx === 1 && isDouble ? "rgba(45, 212, 191, 0.24)" : "rgba(56, 189, 248, 0.22)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(rail.x, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        ctx.fillStyle = node.inZone ? "rgba(45, 212, 191, 0.45)" : "rgba(56, 189, 248, 0.25)";
        ctx.beginPath();
        ctx.arc(bobX, bobY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Rail housing
        ctx.fillStyle = "rgba(3, 15, 30, 0.85)";
        ctx.strokeStyle = "rgba(143, 179, 212, 0.32)";
        ctx.lineWidth = 1.5;
        drawRoundedRectPath(ctx, rail.x - 10, rail.topY - 6, 20, railHeight + 12, 10);
        ctx.fill();
        ctx.stroke();

        // Ticks
        ctx.strokeStyle = "rgba(143, 179, 212, 0.28)";
        ctx.lineWidth = 1;
        for (let step = 1; step <= 9; step++) {
          const ty = rail.topY + (step / 10) * railHeight;
          ctx.beginPath();
          ctx.moveTo(rail.x - 6, ty);
          ctx.lineTo(rail.x + 6, ty);
          ctx.stroke();
        }

        // Target resonance band
        if (eng.rules.showTargetGuides) {
          const zoneTop = rail.topY + Math.max(0.03, target - tol) * railHeight;
          const zoneBottom = rail.topY + Math.min(0.97, target + tol) * railHeight;
          const isCyanSide = isDouble && idx === 1;
          const zoneColor = node.inZone
            ? "rgba(52, 211, 153, 0.42)"
            : isCyanSide
              ? "rgba(45, 212, 191, 0.24)"
              : "rgba(56, 189, 248, 0.26)";
          const zoneBorder = node.inZone ? "#34d399" : rail.color;

          ctx.fillStyle = zoneColor;
          ctx.strokeStyle = zoneBorder;
          ctx.lineWidth = 1.6;
          drawRoundedRectPath(ctx, rail.x - 16, zoneTop, 32, zoneBottom - zoneTop, 8);
          ctx.fill();
          ctx.stroke();
        }

        // Movable Weight Node
        const nodeY = rail.topY + node.pos * railHeight;
        const nodeR = lay.compact ? 21 : 24;

        ctx.save();
        if (!isDouble) {
          const needsTutorialHighlight =
            eng.state === "playing" &&
            ((node.id === 1 && !eng.objectives.moveNode1) ||
              (node.id === 2 && eng.objectives.moveNode1 && !eng.objectives.moveNode2));
          if (needsTutorialHighlight) {
            const haloR = nodeR + 8 + Math.sin(t * 5) * 4;
            ctx.strokeStyle = "rgba(0, 229, 255, 0.7)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(rail.x, nodeY, haloR, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        const isCyan = isDouble && idx === 1;
        const primaryGlow =
          node.warnFlash > 0 ? "#fb7185" : node.inZone ? "#34d399" : isCyan ? "#2dd4bf" : "#00e5ff";
        ctx.shadowColor = primaryGlow;
        ctx.shadowBlur = node.dragging ? 28 : 18;

        const nodeGrad = ctx.createRadialGradient(rail.x - 5, nodeY - 5, 3, rail.x, nodeY, nodeR);
        if (node.warnFlash > 0) {
          nodeGrad.addColorStop(0, "#ffe4e6");
          nodeGrad.addColorStop(0.55, "#fb7185");
          nodeGrad.addColorStop(1, "#9f1239");
        } else if (node.inZone) {
          nodeGrad.addColorStop(0, "#ecfeff");
          nodeGrad.addColorStop(0.5, "#34d399");
          nodeGrad.addColorStop(1, "#047857");
        } else if (isCyan) {
          nodeGrad.addColorStop(0, "#ecfeff");
          nodeGrad.addColorStop(0.5, "#2dd4bf");
          nodeGrad.addColorStop(1, "#0f766e");
        } else {
          nodeGrad.addColorStop(0, "#e0f7ff");
          nodeGrad.addColorStop(0.5, "#00b4ff");
          nodeGrad.addColorStop(1, "#074983");
        }

        ctx.fillStyle = nodeGrad;
        ctx.strokeStyle = primaryGlow;
        ctx.lineWidth = node.dragging ? 3 : 2;
        ctx.beginPath();
        ctx.arc(rail.x, nodeY, nodeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#031325";
        ctx.font = "800 12px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(node.label, rail.x, nodeY);
        ctx.restore();

        // Rail caption
        ctx.fillStyle = node.inZone ? "#6ee7b7" : rail.color;
        ctx.font = "700 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        const caption = isDouble
          ? eng.isPrecisionMode()
            ? `${node.label} (${node.weightTag}) · ${node.balancePct}%`
            : node.inZone
              ? `W${node.id} → P${node.id} LOCKED`
              : `W${node.id} (P${node.id})`
          : node.inZone
            ? `WEIGHT ${node.id} · LOCKED`
            : `WEIGHT ${node.id}`;
        ctx.fillText(caption, rail.x, rail.bottomY + 24);
      });
    }

    drawEffectsAndPopups(ctx, w, h) {
      const lay = this.getLayout();

      for (let i = 0; i < this.engine.effects.length; i++) {
        const fx = this.engine.effects[i];
        const progress = 1 - fx.life;

        let targetX = lay.centerX;
        let targetY = lay.isDouble
          ? lay.bridges[fx.target === 2 ? 1 : 0].y
          : lay.bridgeY;

        if (fx.type === "beatRing") {
          ctx.save();
          const ringColor = fx.target === 2 ? "45, 212, 191" : "56, 189, 248";
          ctx.strokeStyle = `rgba(${ringColor}, ${fx.life * 0.45})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(targetX, targetY, 15 + progress * 42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (fx.type === "successShockwave") {
          ctx.save();
          ctx.strokeStyle = `rgba(45, 212, 191, ${fx.life * 0.85})`;
          ctx.lineWidth = 4 * fx.life;
          ctx.beginPath();
          ctx.arc(targetX, targetY, 20 + progress * 145, 0, Math.PI * 2);
          ctx.stroke();

          const hub = lay.isDouble ? lay.hubs[fx.target === 2 ? 1 : 0] : lay.hub;
          ctx.strokeStyle = `rgba(251, 191, 36, ${fx.life * 0.7})`;
          ctx.lineWidth = 2.5 * fx.life;
          ctx.beginPath();
          ctx.arc(hub.x, hub.y, hub.r + progress * 95, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (fx.type === "warnRing") {
          ctx.save();
          ctx.strokeStyle = `rgba(251, 113, 133, ${fx.life * 0.85})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(targetX, targetY, 18 + progress * 60, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (fx.type === "tempoWarn") {
          ctx.save();
          ctx.strokeStyle = `rgba(251, 191, 36, ${fx.life * 0.8})`;
          ctx.lineWidth = 3 * fx.life;
          ctx.beginPath();
          ctx.arc(lay.centerX, h * 0.23, 35 + progress * 200, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (fx.type === "depthBreach") {
          ctx.save();
          ctx.strokeStyle = `rgba(232, 121, 249, ${fx.life * 0.9})`;
          ctx.lineWidth = 4 * fx.life;
          ctx.beginPath();
          ctx.arc(lay.centerX, h * 0.23, 30 + progress * 230, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = 0; i < this.engine.floatingTexts.length; i++) {
        const ft = this.engine.floatingTexts[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
        ctx.fillStyle = ft.color;
        ctx.shadowColor = "rgba(0,0,0,0.75)";
        ctx.shadowBlur = 8;
        ctx.font = "800 17px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.xNorm * w, ft.yNorm * h);
        ctx.restore();
      }
    }
  }

  NautilusGame.AbyssRenderer = AbyssRenderer;
})(window);

// Interactive cartoon animations & UI logic for "How Does Electricity Work?"

(function () {
  const INK = "#191726";
  const BLUE = "#2b70c9";
  const SKY = "#0099f3";
  const MAGENTA = "#e11970";
  const GREEN = "#8fc55c";
  const YELLOW = "#ffd166";
  const ORANGE = "#ff8c42";

  // Keep canvas backing pixels locked 1:1 to rendered CSS * DPR, opaque for fast compositing
  function setupCanvas(canvas, w, h) {
    const ctx = canvas.getContext("2d", { alpha: false });
    canvas.style.aspectRatio = `${w} / ${h}`;
    let lastCssW = 0;

    function syncSize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rectW = canvas.getBoundingClientRect().width || w;
      if (Math.abs(rectW - lastCssW) < 0.5 && canvas.width > 0) return;
      lastCssW = rectW;
      const rectH = rectW * (h / w);
      const targetW = Math.max(1, Math.round(rectW * dpr));
      const targetH = Math.max(1, Math.round(rectH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(targetW / w, 0, 0, targetH / h, 0, 0);
    }

    syncSize();
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(syncSize).observe(canvas);
    } else {
      window.addEventListener("resize", syncSize);
    }
    return { canvas, ctx, w, h };
  }

  function clearBg(ctx, w, h) {
    ctx.fillStyle = "#f4fbff";
    ctx.fillRect(0, 0, w, h);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawCartoonBox(ctx, x, y, w, h, r, fill, stroke = INK, lineWidth = 3) {
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  function drawElectron(ctx, x, y, radius, speed, time, seed = 0) {
    const isSleeping = speed < 0.08;
    const isHyper = speed > 2.4;

    // Motion trail when moving fast
    if (speed > 0.35) {
      ctx.save();
      ctx.strokeStyle = "rgba(0, 153, 243, 0.35)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      const trail = Math.min(22, speed * 7);
      ctx.beginPath();
      ctx.moveTo(x - radius - 2, y - 3);
      ctx.lineTo(x - radius - trail, y - 3);
      ctx.moveTo(x - radius - 2, y + 4);
      ctx.lineTo(x - radius - trail * 0.7, y + 4);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);

    // Body
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = isHyper ? "#20b2ff" : "#3aaeff";
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Shine
    ctx.beginPath();
    ctx.arc(-radius * 0.32, -radius * 0.32, radius * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fill();

    // Sweatband when rushing fast!
    if (isHyper) {
      ctx.beginPath();
      ctx.roundRect(-radius * 0.92, -radius * 0.52, radius * 1.84, radius * 0.34, 3);
      ctx.fillStyle = MAGENTA;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    // Face
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";

    if (isSleeping) {
      // Closed sleepy eyes
      ctx.beginPath();
      ctx.arc(-radius * 0.32, -1, 2.5, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(radius * 0.32, -1, 2.5, 0, Math.PI);
      ctx.stroke();
      // Little yawn mouth
      ctx.beginPath();
      ctx.arc(0, radius * 0.35, 2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny floating Z
      const floatY = -radius - 6 - ((time * 14 + seed * 10) % 14);
      ctx.font = "bold 10px 'Instrument Sans', sans-serif";
      ctx.fillStyle = BLUE;
      ctx.fillText("z", radius * 0.5, floatY);
    } else {
      // Awake eyes looking right (direction of flow)
      const lookX = Math.min(2, speed * 0.7);
      ctx.beginPath();
      ctx.arc(-radius * 0.28 + lookX, -1.5, 2.1, 0, Math.PI * 2);
      ctx.arc(radius * 0.28 + lookX, -1.5, 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Smile or determined "O" mouth
      ctx.beginPath();
      if (isHyper) {
        ctx.arc(lookX * 0.5, radius * 0.32, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.arc(lookX * 0.4, radius * 0.16, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawBulb(ctx, x, y, brightness01, popped, label, time) {
    ctx.save();
    ctx.translate(x, y);

    const b = popped ? 0 : Math.max(0, Math.min(1.2, brightness01));

    // Outer glow rays (fast concentric cartoon halos instead of per-frame radial gradients)
    if (b > 0.05 && !popped) {
      ctx.fillStyle = `rgba(255, 215, 90, ${Math.min(0.28, b * 0.24)})`;
      ctx.beginPath();
      ctx.arc(0, -14, 62 + b * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 224, 110, ${Math.min(0.45, b * 0.36)})`;
      ctx.beginPath();
      ctx.arc(0, -14, 42 + b * 4, 0, Math.PI * 2);
      ctx.fill();

      // Cartoon light rays
      ctx.strokeStyle = YELLOW;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + Math.sin(time * 3) * 0.06;
        const r1 = 33;
        const r2 = 41 + b * 10;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, -16 + Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, -16 + Math.sin(ang) * r2);
        ctx.stroke();
      }
    }

    // Glass bulb
    ctx.beginPath();
    ctx.arc(0, -16, 26, Math.PI * 0.78, Math.PI * 2.22);
    ctx.lineTo(13, 12);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fillStyle = popped
      ? "#d8dde6"
      : b > 0.05
      ? `rgb(255, ${Math.round(248 - b * 22)}, ${Math.round(215 - b * 135)})`
      : "#eef4fa";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Screw base
    drawCartoonBox(ctx, -12, 12, 24, 15, 4, "#b8c4d4");
    ctx.beginPath();
    ctx.moveTo(-11, 19);
    ctx.lineTo(11, 19);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cute face on the bulb
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 2;
    if (popped) {
      // Dizzy X eyes + smoke
      ctx.beginPath();
      ctx.moveTo(-11, -22);
      ctx.lineTo(-5, -16);
      ctx.moveTo(-5, -22);
      ctx.lineTo(-11, -16);
      ctx.moveTo(5, -22);
      ctx.lineTo(11, -16);
      ctx.moveTo(11, -22);
      ctx.lineTo(5, -16);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -7, 4, Math.PI, 0);
      ctx.stroke();

      // Smoke puffs
      for (let i = 0; i < 3; i++) {
        const py = -50 - ((time * 24 + i * 16) % 36);
        const px = Math.sin(time * 3 + i) * 8;
        ctx.beginPath();
        ctx.arc(px, py, 9 - i * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(120, 130, 145, 0.55)";
        ctx.fill();
      }
    } else if (b > 0.1) {
      // Happy glowing eyes
      ctx.beginPath();
      ctx.arc(-8, -19, 2.5, 0, Math.PI * 2);
      ctx.arc(8, -19, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -14, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      // Sleepy eyes
      ctx.beginPath();
      ctx.moveTo(-11, -18);
      ctx.lineTo(-5, -18);
      ctx.moveTo(5, -18);
      ctx.lineTo(11, -18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-3, -11);
      ctx.lineTo(3, -11);
      ctx.stroke();
    }

    if (label) {
      ctx.font = "bold 13px 'Instrument Sans', sans-serif";
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.fillText(label, 0, 44);
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 1: MYTH VS REALITY
  // =========================================================================
  const mythCanvas = document.getElementById("canvasMyth");
  const mythSetup = setupCanvas(mythCanvas, 840, 300);
  const mythState = {
    mode: "reality", // "myth" | "reality"
    switchOn: true,
    juiceProgress: 1,
    electronOffset: 0,
  };

  const btnMyth = document.getElementById("btnMyth");
  const btnReality = document.getElementById("btnReality");
  const btnWallSwitch = document.getElementById("btnWallSwitch");
  const wallSwitchText = document.getElementById("wallSwitchText");
  const mythCaption = document.getElementById("mythCaption");

  function updateMythUI() {
    btnMyth.classList.toggle("active", mythState.mode === "myth");
    btnReality.classList.toggle("active", mythState.mode === "reality");
    btnWallSwitch.classList.toggle("on", mythState.switchOn);
    btnWallSwitch.classList.toggle("off", !mythState.switchOn);
    btnWallSwitch.setAttribute("aria-pressed", String(mythState.switchOn));
    wallSwitchText.textContent = mythState.switchOn ? "ON" : "OFF";

    if (mythState.mode === "myth") {
      mythCaption.className = "callout callout-danger";
      mythCaption.innerHTML = mythState.switchOn
        ? "<strong>Myth (ON):</strong> We imagine the power company pumping brand-new electricity down an empty wire into our house."
        : "<strong>Myth (OFF):</strong> In the myth, turning the switch OFF leaves the wire totally empty until the company pumps more.";
    } else {
      mythCaption.className = "callout callout-blue";
      mythCaption.innerHTML = mythState.switchOn
        ? "<strong>Reality (ON):</strong> The wire was already packed with <strong>electrons</strong>! Flipping the switch simply lets the power company's <strong>Voltage (Push)</strong> move them."
        : "<strong>Reality (OFF):</strong> Look! Even when OFF, the electrons <strong>never leave the wire</strong>. They just stop moving and take a nap!";
    }
  }

  btnMyth.addEventListener("click", () => {
    mythState.mode = "myth";
    SoundFX.playPop(420);
    updateMythUI();
  });

  btnReality.addEventListener("click", () => {
    mythState.mode = "reality";
    SoundFX.playPop(580);
    updateMythUI();
  });

  btnWallSwitch.addEventListener("click", () => {
    mythState.switchOn = !mythState.switchOn;
    SoundFX.playSwitch(mythState.switchOn);
    updateMythUI();
  });

  function renderMythScene(dt, t) {
    const { ctx, w, h } = mythSetup;
    clearBg(ctx, w, h);

    // Power Co. Building (Left)
    drawCartoonBox(ctx, 28, 70, 150, 165, 16, "#f5b841");
    drawCartoonBox(ctx, 42, 42, 44, 34, 8, "#8f9eb5"); // chimney
    drawCartoonBox(ctx, 44, 88, 118, 36, 8, "#ffffff");
    ctx.fillStyle = INK;
    ctx.font = "bold 15px 'Instrument Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("POWER CO.", 103, 111);

    ctx.font = "700 13px 'Instrument Sans', sans-serif";
    if (mythState.mode === "myth") {
      ctx.fillStyle = "#8f0d46";
      ctx.fillText("Pumping Electricity", 103, 158);
      ctx.fillText("into empty wire?", 103, 176);
    } else {
      ctx.fillStyle = "#1f1976";
      ctx.fillText(mythState.switchOn ? "PUSHING!" : "Resting...", 103, 158);
      ctx.fillText("(Provides Voltage)", 103, 176);
    }

    // House / Bulb (Right)
    drawCartoonBox(ctx, 662, 70, 150, 165, 16, "#e5f7da");
    ctx.fillStyle = INK;
    ctx.font = "bold 15px 'Instrument Sans', sans-serif";
    ctx.fillText("YOUR HOUSE", 737, 98);

    // Wire Pipe across middle
    const pipeX = 178;
    const pipeY = 128;
    const pipeW = 484;
    const pipeH = 52;

    drawCartoonBox(ctx, pipeX, pipeY, pipeW, pipeH, 12, "#ffffff");

    // Wall switch gate in the middle
    const gateX = pipeX + pipeW * 0.5;

    if (mythState.mode === "myth") {
      // Myth: yellow liquid filling/draining
      const target = mythState.switchOn ? 1 : 0;
      mythState.juiceProgress += (target - mythState.juiceProgress) * Math.min(1, dt * 4);

      if (mythState.juiceProgress > 0.02) {
        const fillW = (pipeW - 8) * mythState.juiceProgress;
        ctx.save();
        roundRect(ctx, pipeX + 4, pipeY + 4, fillW, pipeH - 8, 8);
        ctx.fillStyle = YELLOW;
        ctx.fill();
        ctx.restore();

        // Bubbles in liquid
        ctx.fillStyle = "#fff8d6";
        for (let i = 0; i < 6; i++) {
          const bx = pipeX + 20 + ((i * 80 + t * 110) % Math.max(20, fillW - 16));
          const by = pipeY + 18 + Math.sin(t * 4 + i) * 8;
          ctx.beginPath();
          ctx.arc(bx, by, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = INK;
        ctx.font = "bold 14px 'Instrument Sans', sans-serif";
        ctx.fillText("EMPTY WIRE (0 electricity inside!)", pipeX + pipeW / 2, pipeY + 31);
      }

      const bulbLit = mythState.switchOn && mythState.juiceProgress > 0.9 ? 0.9 : 0;
      drawBulb(ctx, 737, 175, bulbLit, false, bulbLit > 0 ? "Lit!" : "Off", t);
    } else {
      // Reality: Wire is ALWAYS full of electrons
      const speed = mythState.switchOn ? 1.45 : 0;
      mythState.electronOffset = (mythState.electronOffset + dt * speed * 55) % 44;

      // Subtle copper tint inside wire
      roundRect(ctx, pipeX + 4, pipeY + 4, pipeW - 8, pipeH - 8, 8);
      ctx.fillStyle = "#fff3e6";
      ctx.fill();

      // Draw 11 packed electrons
      const count = 11;
      for (let i = 0; i < count; i++) {
        const ex = pipeX + 22 + ((i * 44 + mythState.electronOffset) % (pipeW - 44));
        const ey = pipeY + pipeH / 2 + Math.sin(t * 3 + i) * (mythState.switchOn ? 1.5 : 0.6);
        drawElectron(ctx, ex, ey, 14, speed, t, i);
      }

      // Big animated PUSH arrow when ON
      if (mythState.switchOn) {
        const pushBob = Math.sin(t * 6) * 5;
        ctx.fillStyle = MAGENTA;
        ctx.font = "bold 14px 'Instrument Sans', sans-serif";
        ctx.fillText("PUSH! ➔", pipeX + 55 + pushBob, pipeY - 12);
        ctx.fillText("PUSH! ➔", pipeX + pipeW - 65 + pushBob, pipeY - 12);
      } else {
        ctx.fillStyle = BLUE;
        ctx.font = "bold 14px 'Instrument Sans', sans-serif";
        ctx.fillText("Electrons stay inside the wire when OFF!", pipeX + pipeW / 2, pipeY - 12);
      }

      drawBulb(ctx, 737, 175, mythState.switchOn ? 0.95 : 0, false, mythState.switchOn ? "Lit!" : "Off", t);
    }

    // Switch indicator above pipe
    drawCartoonBox(ctx, gateX - 46, pipeY + pipeH + 14, 92, 32, 999, mythState.switchOn ? GREEN : "#e9eef5");
    ctx.fillStyle = INK;
    ctx.font = "bold 13px 'Instrument Sans', sans-serif";
    ctx.fillText(mythState.switchOn ? "Switch: ON" : "Switch: OFF", gateX, pipeY + pipeH + 35);
  }

  // =========================================================================
  // SCENE 2: COPPER ATOMS & ELECTRON CHAIN REACTION
  // =========================================================================
  const atomsCanvas = document.getElementById("canvasAtoms");
  const atomsSetup = setupCanvas(atomsCanvas, 840, 270);
  const atomsState = {
    waveProgress: -1, // -1 = inactive, 0..1 = single-poke ripple
    autoPulse: false,
    flowPhase: 0, // continuous 0..1 phase when Keep Pushing is ON
    bulbFlash: 0,
  };

  const btnNudge = document.getElementById("btnNudge");
  const btnAutoPulse = document.getElementById("btnAutoPulse");
  const autoPulseText = document.getElementById("autoPulseText");
  const atomMoodText = document.getElementById("atomMoodText");

  function triggerNudge() {
    atomsState.waveProgress = 0;
    SoundFX.playNudge();
  }

  btnNudge.addEventListener("click", triggerNudge);
  atomsCanvas.addEventListener("click", triggerNudge);

  btnAutoPulse.addEventListener("click", () => {
    atomsState.autoPulse = !atomsState.autoPulse;
    autoPulseText.textContent = atomsState.autoPulse ? "ON" : "OFF";
    btnAutoPulse.classList.toggle("active", atomsState.autoPulse);
    SoundFX.playSwitch(atomsState.autoPulse);
  });

  function renderAtomsScene(dt, t) {
    const { ctx, w, h } = atomsSetup;
    clearBg(ctx, w, h);

    // Copper wire background band
    drawCartoonBox(ctx, 26, 44, 670, 182, 24, "#ffe7d1");
    ctx.fillStyle = "#9c4d19";
    ctx.font = "bold 13px 'Instrument Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("COPPER WIRE (Zoomed in 100,000,000×)", 46, 68);

    if (atomsState.autoPulse) {
      // Continuous steady flow: electrons keep hopping and the lightbulb stays steadily ON
      atomsState.flowPhase = (atomsState.flowPhase + dt * 1.5) % 1;
      atomsState.bulbFlash = Math.min(0.95, atomsState.bulbFlash + dt * 4);
      atomsState.waveProgress = -1;
    } else if (atomsState.waveProgress >= 0) {
      atomsState.waveProgress += dt * 1.15;
      if (atomsState.waveProgress >= 0.82 && atomsState.waveProgress < 0.95) {
        atomsState.bulbFlash = 1;
      }
      if (atomsState.waveProgress >= 1.15) {
        atomsState.waveProgress = -1;
      }
      atomsState.bulbFlash = Math.max(0, atomsState.bulbFlash - dt * 1.8);
    } else {
      atomsState.bulbFlash = Math.max(0, atomsState.bulbFlash - dt * 1.8);
    }

    const isFlowing = atomsState.waveProgress >= 0 || atomsState.autoPulse;
    atomMoodText.textContent = atomsState.autoPulse
      ? "Steady flow! (Bulb stays ON)"
      : isFlowing
      ? "Chain-reaction hop! (Electricity!)"
      : "Lazy wiggling (No flow)";

    const atomCount = 5;
    const startX = 110;
    const gap = 128;
    const cy = 148;

    // Draw 5 copper atoms
    for (let i = 0; i < atomCount; i++) {
      const ax = startX + i * gap;

      // Dashed orbit ring
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(156, 77, 25, 0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ax, cy, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Copper nucleus
      ctx.beginPath();
      ctx.arc(ax, cy, 24, 0, Math.PI * 2);
      ctx.fillStyle = ORANGE;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px 'Instrument Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Cu+", ax, cy + 5);

      // Compute electron position (wiggling vs hopping)
      let ex = ax + Math.cos(t * 2.3 + i * 1.7) * 28;
      let ey = cy + Math.sin(t * 2.8 + i * 1.7) * 32;
      let eSpeed = 0.04;

      if (atomsState.autoPulse) {
        // Synchronized hop from each atom to the next neighbor (stays evenly spaced)
        const hopP = atomsState.flowPhase;
        const hop = Math.sin(hopP * Math.PI);
        ex = ax + (i === atomCount - 1 ? Math.min(0.45, hopP) * gap : hopP * gap);
        ey = cy - 30 - hop * 18;
        eSpeed = 1.9;
      } else if (atomsState.waveProgress >= 0) {
        const localStart = i * 0.16;
        const localP = Math.max(0, Math.min(1, (atomsState.waveProgress - localStart) / 0.28));
        if (localP > 0 && localP < 1) {
          // Hop arc to the right neighbor!
          const hop = Math.sin(localP * Math.PI);
          ex = ax + localP * gap;
          ey = cy - 32 - hop * 22;
          eSpeed = 1.9;
        } else if (localP >= 1) {
          ex = ax + 34;
          ey = cy - 10;
          eSpeed = 0.6;
        }
      }

      // Draw push indicator
      if (atomsState.autoPulse) {
        if (i < atomCount - 1) {
          ctx.fillStyle = MAGENTA;
          ctx.font = "bold 14px 'Instrument Sans', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("➔", ax + gap * 0.5, cy - 58);
        }
      } else if (atomsState.waveProgress >= 0) {
        const waveX = startX - 30 + atomsState.waveProgress * (gap * atomCount);
        if (Math.abs(waveX - ax) < 60) {
          ctx.beginPath();
          ctx.arc(waveX, cy, 52, -0.7, 0.7);
          ctx.strokeStyle = MAGENTA;
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }

      drawElectron(ctx, ex, ey, 13, eSpeed, t, i);
    }

    // Bulb on the right reacting to the hop or staying steadily lit when Keep Pushing is ON!
    drawBulb(ctx, 768, 148, atomsState.bulbFlash, false, atomsState.autoPulse ? "Lit!" : "Pulse!", t);

    // Connector from copper wire to bulb
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(696, 148);
    ctx.lineTo(742, 148);
    ctx.stroke();
  }

  // =========================================================================
  // SCENE 3: STEAM POWER PLANT -> MAGNET -> VOLTAGE PUSH
  // =========================================================================
  const plantCanvas = document.getElementById("canvasPlant");
  const plantSetup = setupCanvas(plantCanvas, 840, 330);
  const steamSlider = document.getElementById("steamSlider");
  const steamReadout = document.getElementById("steamReadout");
  const turbineStat = document.getElementById("turbineStat");
  const voltageStat = document.getElementById("voltageStat");

  const plantState = {
    steamPct: 45,
    angle: 0,
    electronOffset: 0,
    puffs: [0, 0.25, 0.5, 0.75],
  };

  steamSlider.addEventListener("input", () => {
    plantState.steamPct = Number(steamSlider.value);
    steamReadout.textContent = `${plantState.steamPct}% Steam`;
    const volts = Math.round((plantState.steamPct / 100) * 240);
    voltageStat.textContent = `${volts} V`;
    turbineStat.textContent =
      plantState.steamPct === 0
        ? "Stopped"
        : plantState.steamPct < 35
        ? "Slow Spin"
        : plantState.steamPct < 75
        ? "Spinning!"
        : "TURBO SPIN!";
    SoundFX.pulseHum(plantState.steamPct / 100);
  });

  function renderPlantScene(dt, t) {
    const { ctx, w, h } = plantSetup;
    clearBg(ctx, w, h);

    const power = plantState.steamPct / 100;
    plantState.angle += dt * power * 8.5;
    plantState.electronOffset = (plantState.electronOffset + dt * power * 130) % 220;

    // 3 Simple Step Headers
    ctx.textAlign = "center";
    ctx.font = "bold 15px 'Instrument Sans', sans-serif";
    ctx.fillStyle = BLUE;
    ctx.fillText("1. Heat makes STEAM", 128, 38);
    ctx.fillText("2. Steam spins MAGNET", 390, 38);
    ctx.fillText("3. Magnet PUSHES electrons!", 678, 38);

    // --- STAGE 1: SIMPLE BOILER (Left) ---
    // Spout pointing right toward the fan
    drawCartoonBox(ctx, 185, 134, 62, 32, 8, "#d8e6f5");
    // Kettle tank
    drawCartoonBox(ctx, 48, 108, 152, 132, 22, "#d8e6f5");
    // Water inside
    drawCartoonBox(ctx, 56, 174, 136, 58, 14, "#5cc4ff", BLUE, 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px 'Instrument Sans', sans-serif";
    ctx.fillText("WATER", 124, 208);

    // Simple 2-flame burner underneath
    if (power > 0.02) {
      const fh = 14 + power * 24 + Math.sin(t * 10) * 3;
      for (let i = 0; i < 2; i++) {
        const fx = 96 + i * 56;
        ctx.beginPath();
        ctx.moveTo(fx - 18, 266);
        ctx.quadraticCurveTo(fx, 266 - fh * 1.4, fx + 18, 266);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? ORANGE : YELLOW;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = INK;
      ctx.font = "bold 13px 'Instrument Sans', sans-serif";
      ctx.fillText("Turn up heat ↑", 124, 268);
    }

    // 4 clean steam puffs blowing straight onto the fan
    if (power > 0.03) {
      for (let i = 0; i < 4; i++) {
        plantState.puffs[i] = (plantState.puffs[i] + dt * (0.4 + power * 1.1)) % 1;
        const p = plantState.puffs[i];
        const px = 212 + p * 84;
        const py = 148 + Math.sin(p * Math.PI * 2 + i) * 7;
        const pr = 9 + p * 8 * power;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = SKY;
        ctx.stroke();
      }
    }

    // --- STAGE 2: 4-BLADE FAN + SPINNING MAGNET (Center) ---
    // Fan blades
    ctx.save();
    ctx.translate(322, 168);
    ctx.rotate(plantState.angle);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      drawCartoonBox(ctx, -8, -44, 16, 36, 7, SKY);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = YELLOW;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // Connecting rod
    drawCartoonBox(ctx, 336, 161, 56, 14, 4, "#c6d0df");

    // Big simple Magnet
    ctx.save();
    ctx.translate(432, 168);
    ctx.rotate(plantState.angle);
    drawCartoonBox(ctx, -38, -22, 38, 44, 6, MAGENTA);
    drawCartoonBox(ctx, 0, -22, 38, 44, 6, BLUE);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px 'Instrument Sans', sans-serif";
    ctx.fillText("N", -19, 6);
    ctx.fillText("S", 19, 6);
    ctx.restore();

    ctx.fillStyle = INK;
    ctx.font = "bold 13px 'Instrument Sans', sans-serif";
    ctx.fillText(power > 0.03 ? "Spinning!" : "Stopped", 386, 250);

    // 2 crisp magnetic push arcs
    if (power > 0.05) {
      for (let i = 0; i < 2; i++) {
        const waveR = 54 + ((t * (55 + power * 80) + i * 26) % 44);
        ctx.beginPath();
        ctx.arc(432, 168, waveR, -0.45, 0.45);
        ctx.strokeStyle = MAGENTA;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // --- STAGE 3: ONE CLEAN COPPER WIRE WITH ELECTRONS (Right) ---
    const wireX = 530;
    const wireY = 140;
    const wireW = 276;
    const wireH = 56;
    drawCartoonBox(ctx, wireX, wireY, wireW, wireH, 14, "#fff3e6");

    const speed = power * 2.5;
    for (let i = 0; i < 5; i++) {
      const ex = wireX + 28 + ((i * 44 + plantState.electronOffset) % 220);
      drawElectron(ctx, ex, wireY + wireH / 2, 14, speed, t, i);
    }

    // Clear PUSH label + Voltage badge
    if (power > 0.05) {
      ctx.fillStyle = MAGENTA;
      ctx.font = "bold 14px 'Instrument Sans', sans-serif";
      ctx.fillText("PUSH! ➔   PUSH! ➔", wireX + wireW / 2, wireY - 14);
    } else {
      ctx.fillStyle = INK;
      ctx.font = "bold 14px 'Instrument Sans', sans-serif";
      ctx.fillText("Electrons waiting...", wireX + wireW / 2, wireY - 14);
    }

    drawCartoonBox(ctx, wireX + 43, wireY + wireH + 22, 180, 38, 999, power > 0.05 ? YELLOW : "#e9eef5");
    ctx.fillStyle = INK;
    ctx.font = "bold 15px 'Instrument Sans', sans-serif";
    ctx.fillText(
      power > 0.05 ? `Push = ${Math.round(power * 240)} Volts` : "0 Volts (No spin)",
      wireX + wireW / 2,
      wireY + wireH + 46
    );
  }

  // =========================================================================
  // SCENE 4: VOLTAGE VS CURRENT PLAYGROUND
  // =========================================================================
  const pgCanvas = document.getElementById("canvasPlayground");
  const pgSetup = setupCanvas(pgCanvas, 840, 320);
  const voltageSlider = document.getElementById("voltageSlider");
  const voltageReadout = document.getElementById("voltageReadout");
  const playgroundFeedback = document.getElementById("playgroundFeedback");
  const btnResetBulb = document.getElementById("btnResetBulb");
  const gadgetChips = document.querySelectorAll(".btn-chip");

  const GADGETS = {
    nightlight: { name: "Night Light", maxV: 170, idealV: 90, thickness: 40 },
    lamp: { name: "Desk Lamp", maxV: 215, idealV: 130, thickness: 52 },
    toaster: { name: "Toaster", maxV: 250, idealV: 190, thickness: 64 },
  };

  const pgState = {
    voltage: 90,
    gadget: "nightlight",
    popped: false,
    electronOffset: 0,
    wheelAngle: 0,
  };

  function updatePlaygroundUI() {
    const g = GADGETS[pgState.gadget];
    voltageReadout.textContent = `${pgState.voltage} V`;

    if (!pgState.popped && pgState.voltage > g.maxV) {
      pgState.popped = true;
      SoundFX.playZapPop();
    }

    btnResetBulb.classList.toggle("hidden", !pgState.popped);

    if (pgState.popped) {
      playgroundFeedback.className = "callout callout-danger";
      playgroundFeedback.innerHTML = `<strong>POOF! Too much push!</strong> ${pgState.voltage} V pushed electrons so hard that the ${g.name} overheated. Lower the Voltage and click Replace!`;
    } else if (pgState.voltage === 0) {
      playgroundFeedback.className = "callout callout-blue";
      playgroundFeedback.innerHTML = `<strong>0 Volts = 0 Push:</strong> The wire is still packed with electrons, but nobody is pushing them, so Current is zero!`;
    } else if (pgState.voltage < g.idealV * 0.65) {
      playgroundFeedback.className = "callout callout-blue";
      playgroundFeedback.innerHTML = `<strong>Gentle Push (${pgState.voltage} V):</strong> Electrons stroll slowly through the wire. Small Voltage = Small Current = Dim glow.`;
    } else {
      playgroundFeedback.className = "callout callout-green";
      playgroundFeedback.innerHTML = `<strong>Strong Push (${pgState.voltage} V):</strong> Greater Voltage pushes MORE electrons through every second, powering your ${g.name}!`;
    }
  }

  voltageSlider.addEventListener("input", () => {
    pgState.voltage = Number(voltageSlider.value);
    updatePlaygroundUI();
    SoundFX.pulseHum(pgState.popped ? 0 : pgState.voltage / 240);
  });

  gadgetChips.forEach((btn) => {
    btn.addEventListener("click", () => {
      gadgetChips.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      pgState.gadget = btn.dataset.gadget;
      pgState.popped = false;
      SoundFX.playPop(540);
      updatePlaygroundUI();
    });
  });

  btnResetBulb.addEventListener("click", () => {
    const g = GADGETS[pgState.gadget];
    if (pgState.voltage > g.maxV) {
      pgState.voltage = Math.round(g.idealV);
      voltageSlider.value = pgState.voltage;
    }
    pgState.popped = false;
    SoundFX.playPop(660);
    updatePlaygroundUI();
  });

  function drawToaster(ctx, x, y, heat01, time) {
    ctx.save();
    ctx.translate(x, y);

    // Toast slices popping up when warm
    const lift = heat01 > 0.7 ? Math.sin(time * 8) * 3 - 10 : -heat01 * 6;
    drawCartoonBox(ctx, -28, -42 + lift, 24, 30, 6, heat01 > 0.5 ? "#d98c45" : "#f4d29c");
    drawCartoonBox(ctx, 4, -42 + lift, 24, 30, 6, heat01 > 0.5 ? "#d98c45" : "#f4d29c");

    // Toaster body
    drawCartoonBox(ctx, -44, -18, 88, 60, 14, "#ff7a9e");
    // Glowing heating window
    const glowColor =
      heat01 > 0.1
        ? `rgb(255, ${Math.round(200 - heat01 * 120)}, ${Math.round(180 - heat01 * 150)})`
        : "#3a364d";
    drawCartoonBox(ctx, -26, -4, 52, 18, 6, glowColor);

    // Cute face
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-16, 26, 2.5, 0, Math.PI * 2);
    ctx.arc(16, 26, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 29, 5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = "bold 13px 'Instrument Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(heat01 > 0.55 ? "Toasting!" : "Toaster", 0, 60);
    ctx.restore();
  }

  function renderPlaygroundScene(dt, t) {
    const { ctx, w, h } = pgSetup;
    clearBg(ctx, w, h);

    const g = GADGETS[pgState.gadget];
    const normV = pgState.popped ? 0 : pgState.voltage / 240;
    const speed = normV * 3.1;

    pgState.wheelAngle += dt * normV * 11;
    pgState.electronOffset = (pgState.electronOffset + dt * speed * 72) % 48;

    // 1. Left: Voltage Pusher Station
    drawCartoonBox(ctx, 26, 48, 174, 224, 18, "#fff1c7");
    ctx.fillStyle = INK;
    ctx.font = "bold 15px 'Instrument Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("VOLTAGE PUSHER", 113, 78);

    // Spinning magnet wheel
    ctx.save();
    ctx.translate(113, 152);
    ctx.rotate(pgState.wheelAngle);
    drawCartoonBox(ctx, -36, -20, 36, 40, 6, MAGENTA);
    drawCartoonBox(ctx, 0, -20, 36, 40, 6, BLUE);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px 'Instrument Sans', sans-serif";
    ctx.fillText("N", -18, 5);
    ctx.fillText("S", 18, 5);
    ctx.restore();

    drawCartoonBox(ctx, 53, 218, 120, 36, 999, YELLOW);
    ctx.fillStyle = INK;
    ctx.font = "bold 15px 'Instrument Sans', sans-serif";
    ctx.fillText(`${pgState.voltage} Volts`, 113, 241);

    // 2. Middle: Transparent Wire Tube
    const pipeX = 200;
    const pipeW = 436;
    const pipeH = g.thickness;
    const pipeY = 160 - pipeH / 2;

    drawCartoonBox(ctx, pipeX, pipeY, pipeW, pipeH, 12, "#fff5eb");

    // Current Speed Meter above pipe
    const currentLabel = pgState.popped
      ? "CURRENT: Broken circuit!"
      : pgState.voltage === 0
      ? "CURRENT: 0 (No flow)"
      : pgState.voltage < 85
      ? "CURRENT: Slow trickle"
      : pgState.voltage < 165
      ? "CURRENT: Steady rush!"
      : "CURRENT: SUPER FAST!!";

    ctx.fillStyle = pgState.popped ? MAGENTA : BLUE;
    ctx.font = "bold 16px 'Instrument Sans', sans-serif";
    ctx.fillText(currentLabel, pipeX + pipeW / 2, 72);

    // Animated speed chevrons
    if (speed > 0.05) {
      ctx.fillStyle = SKY;
      for (let i = 0; i < 4; i++) {
        const ax = pipeX + 70 + ((i * 100 + t * speed * 90) % 300);
        ctx.fillText("➤", ax, pipeY - 14);
      }
    }

    // Electrons inside wire
    for (let i = 0; i < 9; i++) {
      const ex = pipeX + 24 + ((i * 48 + pgState.electronOffset) % (pipeW - 48));
      const ey = 160 + Math.sin(t * 4 + i) * (speed > 0 ? 2 : 0.6);
      drawElectron(ctx, ex, ey, 14, speed, t, i);
    }

    // Bottom formula-free takeaway
    ctx.fillStyle = INK;
    ctx.font = "700 13px 'Instrument Sans', sans-serif";
    ctx.fillText(
      "More Voltage (push)  ➔  Electrons move faster  ➔  Greater Current!",
      pipeX + pipeW / 2,
      258
    );

    // 3. Right: Chosen Gadget
    drawCartoonBox(ctx, 636, 48, 178, 224, 18, "#eaf8ff");
    const brightness = pgState.popped ? 0 : Math.min(1.15, pgState.voltage / g.idealV);

    if (pgState.gadget === "toaster") {
      drawToaster(ctx, 725, 165, Math.min(1, brightness), t);
    } else {
      drawBulb(
        ctx,
        725,
        175,
        brightness,
        pgState.popped,
        pgState.popped ? "Popped!" : g.name,
        t
      );
    }
  }

  // =========================================================================
  // CHAPTER 5: QUIZ INTERACTIVITY
  // =========================================================================
  document.querySelectorAll(".quiz-item").forEach((item) => {
    const correct = item.dataset.answer;
    const feedback = item.querySelector(".quiz-feedback");
    const buttons = item.querySelectorAll(".btn-quiz");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = btn.dataset.choice;
        buttons.forEach((b) => b.classList.remove("correct", "wrong"));

        if (picked === correct) {
          btn.classList.add("correct");
          feedback.style.color = "#2d7a1f";
          feedback.textContent = "BINGOOOOO !!! YOU ARE A QUICK LEARNER";
          SoundFX.playQuiz(true);
        } else {
          btn.classList.add("wrong");
          feedback.style.color = MAGENTA;
          feedback.textContent = "🤔 Not quite! Remember, the electrons are already inside the wire.";
          SoundFX.playQuiz(false);
        }
      });
    });
  });

  // =========================================================================
  // GLOBAL SOUND TOGGLE & START BUTTON
  // =========================================================================
  const soundToggle = document.getElementById("soundToggle");
  const soundLabel = document.getElementById("soundLabel");
  const soundIcon = soundToggle.querySelector(".sound-icon");
  const startBtn = document.getElementById("startBtn");

  soundToggle.addEventListener("click", () => {
    const next = !SoundFX.isEnabled();
    SoundFX.setEnabled(next);
    soundToggle.setAttribute("aria-pressed", String(next));
    soundLabel.textContent = next ? "Sound ON" : "Muted";
    soundIcon.textContent = next ? "🔊" : "🔇";
    if (next) SoundFX.playPop(600);
  });

  startBtn.addEventListener("click", () => {
    SoundFX.playStartChord();
  });

  // Initialize UI labels
  updateMythUI();
  updatePlaygroundUI();

  // Track which canvases are currently visible so off-screen scenes don't burn CPU
  const visibleCanvases = new Set([mythCanvas, atomsCanvas, plantCanvas, pgCanvas]);
  if (typeof IntersectionObserver !== "undefined") {
    visibleCanvases.clear();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleCanvases.add(entry.target);
          } else {
            visibleCanvases.delete(entry.target);
          }
        });
      },
      { rootMargin: "160px 0px" }
    );
    [mythCanvas, atomsCanvas, plantCanvas, pgCanvas].forEach((c) => io.observe(c));
  }

  // Render every scene once immediately so scrolled-in canvases are never blank
  const initT = performance.now() / 1000;
  renderMythScene(0.016, initT);
  renderAtomsScene(0.016, initT);
  renderPlantScene(0.016, initT);
  renderPlaygroundScene(0.016, initT);

  // Main animation loop (only draws visible canvases, pauses when tab is hidden)
  let lastTime = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!document.hidden) {
      const t = now / 1000;
      if (visibleCanvases.has(mythCanvas)) renderMythScene(dt, t);
      if (visibleCanvases.has(atomsCanvas)) renderAtomsScene(dt, t);
      if (visibleCanvases.has(plantCanvas)) renderPlantScene(dt, t);
      if (visibleCanvases.has(pgCanvas)) renderPlaygroundScene(dt, t);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

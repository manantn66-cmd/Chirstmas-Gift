(function () {
  const shell = document.getElementById("gift-shell");
  const curtain = document.getElementById("curtain-overlay");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");

  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const giftId = pathParts[pathParts.length - 1];

  let giftData = null;
  let currentStep = -1;
  let audioCtx = null;

  lightbox.addEventListener("click", () => lightbox.classList.remove("open"));

  /* Subtle Web Audio SFX (fails gracefully on muted/restricted devices) */
  function getAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playChime() {
    const ctx = getAudio();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.07 + 0.75);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.07);
      osc.stop(ctx.currentTime + i * 0.07 + 0.78);
    });
  }

  function playPop() {
    const ctx = getAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  }

  function playSoftTap() {
    const ctx = getAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderNotFound(msg) {
    shell.innerHTML = `
      <div class="card">
        <h2 class="welcome-title" style="font-size: 2.5rem; color: var(--burgundy);">Gift Not Found</h2>
        <p style="color: var(--ink-soft); margin-bottom: 20px; font-family: var(--font-serif); font-size: 1.1rem;">${escapeHtml(msg)}</p>
        <a href="/create" class="gift-cta-btn">Create a New Gift ✨</a>
      </div>
    `;
  }

  function renderWelcome() {
    shell.innerHTML = `
      <div style="padding: 12px 6px;">
        <p class="editorial-eyebrow">A Private Christmas Keepsake For</p>
        <h1 class="welcome-title">${escapeHtml(giftData.recipient_name)}</h1>
        <div class="welcome-envelope">
          <img src="/static/assets/ivory-envelope.jpg" alt="Sealed ivory envelope with crimson velvet bow" />
        </div>
        <p style="color: var(--muted-ivory); font-family: var(--font-serif); font-size: 1.2rem; font-style: italic; margin-bottom: 26px; line-height: 1.55;">
          Wrapped with love by <strong style="color: var(--champagne); font-style: normal;">${escapeHtml(giftData.sender_name)}</strong>.<br />
          Open each keepsake one by one.
        </p>
        <button id="open-first-btn" type="button" class="gift-cta-btn">
          Open gift from ${escapeHtml(giftData.sender_name)} ✨
        </button>
      </div>
    `;
    document.getElementById("open-first-btn").addEventListener("click", () => {
      playChime();
      currentStep = 0;
      renderStep();
    });
  }

  function renderDots() {
    return `
      <div class="progress-dots">
        ${giftData.messages
          .map(
            (_, idx) =>
              `<span class="dot ${idx < currentStep ? "done" : ""} ${idx === currentStep ? "active" : ""}"></span>`
          )
          .join("")}
      </div>
    `;
  }

  function renderStep() {
    if (currentStep >= giftData.messages.length) {
      renderGalleryFinale();
      return;
    }

    const msg = giftData.messages[currentStep];
    const isLast = currentStep === giftData.messages.length - 1;

    shell.innerHTML = `
      ${renderDots()}
      <div class="card">
        <span class="card-badge">Keepsake ${msg.step_order} of ${giftData.messages.length}</span>
        <h2 style="font-family: var(--font-script); font-size: clamp(2.2rem, 7.2vw, 2.9rem); font-weight: 400; color: var(--burgundy); margin-bottom: 4px;">
          ${escapeHtml(msg.title)}
        </h2>
        <div id="interaction-container" class="interactive-zone"></div>
        <div id="revealed-box" class="revealed-message">
          <div class="q-tag">${escapeHtml(msg.question_prompt)}</div>
          <p>${escapeHtml(msg.generated_message)}</p>
        </div>
        <div id="next-wrap" style="margin-top: 22px; display: none;">
          <button id="next-btn" type="button" class="btn-primary">
            ${isLast ? "Open Memories &amp; Final Note ✨" : "Next Keepsake →"}
          </button>
        </div>
      </div>
    `;

    const container = document.getElementById("interaction-container");
    const revealedBox = document.getElementById("revealed-box");
    const nextWrap = document.getElementById("next-wrap");
    let unlocked = false;

    function unlock(cx, cy) {
      if (unlocked) return;
      unlocked = true;
      playChime();
      revealedBox.classList.add("visible");
      nextWrap.style.display = "block";
      if (window.launchConfetti) {
        const rect = container.getBoundingClientRect();
        window.launchConfetti(cx ?? rect.left + rect.width / 2, cy ?? rect.top + rect.height / 2, 36);
      }
      setTimeout(() => {
        revealedBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 180);
    }

    document.getElementById("next-btn").addEventListener("click", () => {
      currentStep += 1;
      renderStep();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    switch (msg.interaction_type) {
      case "tear_letter":
        mountTearLetter(container, unlock);
        break;
      case "tap_box":
        mountTapBox(container, unlock);
        break;
      case "pop_balloon":
        mountPopBalloon(container, unlock);
        break;
      case "scratch_card":
        mountScratchCard(container, unlock);
        break;
      case "pull_ribbon":
        mountPullRibbon(container, unlock);
        break;
      case "snow_globe":
      default:
        mountSnowGlobe(container, unlock);
        break;
    }
  }

  /* 1. Realistic Tear Letter over Photographed Embossed Envelope */
  function mountTearLetter(container, onUnlock) {
    container.innerHTML = `
      <p class="hint-text">Slide the burgundy wax seal across the perforation to open your letter</p>
      <div id="tear-stage" class="tear-stage">
        <div class="tear-envelope-bg">
          <img src="/static/assets/ivory-envelope.jpg" alt="Embossed ivory cotton envelope" />
        </div>
        <div class="tear-rising-card">For ${escapeHtml(giftData.recipient_name)}</div>
        <canvas id="tear-canvas" class="tear-overlay-canvas" width="370" height="269"></canvas>
      </div>
    `;
    const stage = container.querySelector("#tear-stage");
    const canvas = container.querySelector("#tear-canvas");
    const ctx = canvas.getContext("2d");
    const stripY = 66;
    let tearing = false;
    let progress = 0;
    let torn = false;

    function drawStrip(ratio) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (torn) return;

      // Subtle ivory perforated paper tear strip along top of envelope
      const ripX = 24 + ratio * (canvas.width - 48);
      if (ratio > 0) {
        ctx.save();
        ctx.translate(ripX, stripY - 14);
        ctx.rotate(ratio * 0.22);
        ctx.fillStyle = "rgba(247, 241, 229, 0.9)";
        ctx.shadowColor = "rgba(0,0,0,0.2)";
        ctx.shadowBlur = 8;
        ctx.fillRect(0, -14, Math.max(0, canvas.width - ripX - 10), 22);
        ctx.restore();
      }

      // Remaining perforation dashed line
      ctx.save();
      ctx.strokeStyle = "rgba(101, 17, 32, 0.78)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(ripX, stripY);
      ctx.lineTo(canvas.width - 20, stripY);
      ctx.stroke();
      ctx.restore();

      // Tiny gold-stamped scissors indicator on right end
      ctx.fillStyle = "rgba(101, 17, 32, 0.55)";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("✦", canvas.width - 14, stripY + 5);

      // Glossy molded burgundy wax seal slider with gold "M" monogram
      const knobX = Math.min(canvas.width - 28, Math.max(28, ripX));
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      const sealGrad = ctx.createRadialGradient(knobX - 6, stripY - 7, 3, knobX, stripY, 22);
      sealGrad.addColorStop(0, "#b02a40");
      sealGrad.addColorStop(0.65, "#651120");
      sealGrad.addColorStop(1, "#36070f");
      ctx.fillStyle = sealGrad;
      ctx.beginPath();
      ctx.arc(knobX, stripY, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "#e8cf97";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(knobX, stripY, 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#f8f2e6";
      ctx.font = "italic 600 18px 'Cormorant Garamond', Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("➜", knobX + 0.5, stripY + 1);
    }

    drawStrip(0);

    function handleMove(clientX) {
      if (torn || !tearing) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const ratio = Math.min(1, Math.max(progress, (x - 24) / (canvas.width - 48)));
      progress = ratio;
      drawStrip(progress);
      if (progress >= 0.86) {
        torn = true;
        drawStrip(1);
        stage.classList.add("torn");
        onUnlock(rect.left + rect.width / 2, rect.top + 80);
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      tearing = true;
      canvas.setPointerCapture(e.pointerId);
      handleMove(e.clientX);
    });
    canvas.addEventListener("pointermove", (e) => handleMove(e.clientX));
    canvas.addEventListener("pointerup", () => (tearing = false));
  }

  /* 2. Realistic 3D Luxury Velvet & Gold Foil Gift Box */
  function mountTapBox(container, onUnlock) {
    let taps = 0;
    const needed = 3;
    container.innerHTML = `
      <p id="tap-hint" class="hint-text">Tap the velvet gift box 3 times to lift the lid (0 / 3)</p>
      <div id="luxury-box-stage" class="luxury-box-stage">
        <div class="box-floor-shadow"></div>
        <div class="box-light-burst"></div>
        <button id="box-btn" class="luxury-box-btn" type="button" aria-label="Tap to open luxury gift box">
          <div class="lbox-lid">
            <div class="lbox-ribbon-v"></div>
            <svg class="lbox-bow" viewBox="0 0 120 56" fill="none">
              <path d="M60 32 C38 6, 8 10, 12 28 C16 42, 42 40, 60 32 Z" fill="url(#goldBowL)" stroke="#7a5a1e" stroke-width="1"/>
              <path d="M60 32 C82 6, 112 10, 108 28 C104 42, 78 40, 60 32 Z" fill="url(#goldBowR)" stroke="#7a5a1e" stroke-width="1"/>
              <path d="M56 34 L38 54 L48 54 L60 36 Z" fill="#b89146"/>
              <path d="M64 34 L82 54 L72 54 L60 36 Z" fill="#c8a256"/>
              <ellipse cx="60" cy="31" rx="9" ry="8" fill="#f5e2b5" stroke="#8a6825" stroke-width="1"/>
              <defs>
                <linearGradient id="goldBowL" x1="12" y1="10" x2="60" y2="38" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#f9ebca"/><stop offset="0.55" stop-color="#c8a256"/><stop offset="1" stop-color="#7c5c1f"/>
                </linearGradient>
                <linearGradient id="goldBowR" x1="108" y1="10" x2="60" y2="38" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#f9ebca"/><stop offset="0.55" stop-color="#c8a256"/><stop offset="1" stop-color="#7c5c1f"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div class="lbox-body">
            <div class="lbox-ribbon-h"></div>
            <div class="lbox-ribbon-v"></div>
          </div>
        </button>
      </div>
    `;
    const stage = container.querySelector("#luxury-box-stage");
    const btn = container.querySelector("#box-btn");
    const hint = container.querySelector("#tap-hint");

    btn.addEventListener("click", (e) => {
      if (taps >= needed) return;
      taps += 1;
      playSoftTap();
      btn.classList.remove("shake");
      void btn.offsetWidth;
      btn.classList.add("shake");
      hint.textContent =
        taps < needed ? `Keep tapping gently (${taps} / ${needed})` : "Opened with love ✨";
      if (taps >= needed) {
        stage.classList.add("opened");
        onUnlock(e.clientX, e.clientY);
      }
    });
  }

  /* 3. High-Gloss Satin Latex Balloons */
  function makeSatinBalloonSvg(id, cLight, cMid, cDark) {
    return `
      <svg class="satin-balloon-svg" viewBox="0 0 110 175" fill="none">
        <defs>
          <radialGradient id="${id}" cx="34%" cy="28%" r="68%">
            <stop offset="0%" stop-color="${cLight}"/>
            <stop offset="48%" stop-color="${cMid}"/>
            <stop offset="100%" stop-color="${cDark}"/>
          </radialGradient>
        </defs>
        <!-- Silk curling string -->
        <path d="M55 118 Q44 134 58 148 T52 174" stroke="#c8a256" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.85"/>
        <!-- Tied balloon knot -->
        <path d="M49 112 L55 120 L61 112 Z" fill="${cDark}"/>
        <!-- Balloon body -->
        <path d="M55 8 C22 8 8 36 8 60 C8 88 30 110 55 112 C80 110 102 88 102 60 C102 36 88 8 55 8 Z" fill="url(#${id})"/>
        <!-- Curved window specular highlight -->
        <path d="M31 28 C21 39 18 52 20 63" stroke="rgba(255,255,255,0.52)" stroke-width="6" stroke-linecap="round"/>
        <circle cx="29" cy="76" r="3" fill="rgba(255,255,255,0.34)"/>
        <!-- Subtle gold star emblem -->
        <text x="55" y="69" text-anchor="middle" fill="rgba(248,242,230,0.72)" font-size="16" font-family="serif">✦</text>
      </svg>
    `;
  }

  function mountPopBalloon(container, onUnlock) {
    let popped = 0;
    container.innerHTML = `
      <p id="balloon-hint" class="hint-text">Tap each satin balloon to burst it open (0 / 3)</p>
      <div class="balloons-luxury-row">
        <div class="satin-balloon-wrap" role="button" tabindex="0">
          ${makeSatinBalloonSvg("bBurgundy", "#c44259", "#781526", "#3a0710")}
        </div>
        <div class="satin-balloon-wrap" role="button" tabindex="0">
          ${makeSatinBalloonSvg("bChampagne", "#fff6dd", "#d6b060", "#7c5c1f")}
        </div>
        <div class="satin-balloon-wrap" role="button" tabindex="0">
          ${makeSatinBalloonSvg("bEmerald", "#468961", "#16462b", "#071d11")}
        </div>
      </div>
    `;
    const hint = container.querySelector("#balloon-hint");
    container.querySelectorAll(".satin-balloon-wrap").forEach((b) => {
      b.addEventListener("click", (e) => {
        if (b.classList.contains("popped")) return;
        playPop();
        b.classList.add("popped");
        popped += 1;
        hint.textContent = popped < 3 ? `Pop! (${popped} / 3)` : "All popped ✨";
        if (window.launchConfetti) window.launchConfetti(e.clientX, e.clientY, 18);
        if (popped >= 3) onUnlock(e.clientX, e.clientY);
      });
    });
  }

  /* 4. Realistic Brushed Metallic Gold-Foil Scratch Card */
  function mountScratchCard(container, onUnlock) {
    container.innerHTML = `
      <p class="hint-text">Rub gently across the brushed gold leaf to uncover your message</p>
      <div class="foil-scratch-frame">
        <div class="foil-scratch-inner">
          <div class="foil-scratch-secret">With Love</div>
          <div class="foil-scratch-sub">✦ Sealed For You ✦</div>
          <canvas id="scratch-canvas" class="foil-scratch-canvas" width="344" height="162"></canvas>
        </div>
      </div>
    `;
    const canvas = container.querySelector("#scratch-canvas");
    const ctx = canvas.getContext("2d");
    let scratching = false;
    let done = false;

    // Metallic diagonal gold gradient base
    const grad = ctx.createLinearGradient(0, 0, 344, 162);
    grad.addColorStop(0, "#d9b975");
    grad.addColorStop(0.28, "#f7e6b8");
    grad.addColorStop(0.55, "#b89146");
    grad.addColorStop(0.8, "#ebd399");
    grad.addColorStop(1, "#94702c");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 344, 162);

    // Subtle brushed foil micro-streaks
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 65; i++) {
      const y = Math.random() * 162;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(344, y + (Math.random() - 0.5) * 6);
      ctx.stroke();
    }

    // Inner stamped border & serif lettering
    ctx.strokeStyle = "rgba(101, 17, 32, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(12, 12, 320, 138);

    ctx.fillStyle = "#4d0c18";
    ctx.font = "600 17px 'Cormorant Garamond', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦  SCRATCH TO REVEAL  ✦", 172, 81);

    function scratchAt(clientX, clientY) {
      if (done) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 25, 0, Math.PI * 2);
      ctx.fill();

      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let transparent = 0;
      for (let i = 3; i < pixels.length; i += 16) {
        if (pixels[i] === 0) transparent += 1;
      }
      if (transparent / (pixels.length / 16) > 0.4) {
        done = true;
        canvas.style.transition = "opacity 0.4s ease";
        canvas.style.opacity = "0";
        onUnlock(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      scratching = true;
      canvas.setPointerCapture(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (scratching) scratchAt(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerup", () => (scratching = false));
  }

  /* 5. Unrolling Parchment Scroll with Wax Medallion */
  function mountPullRibbon(container, onUnlock) {
    container.innerHTML = `
      <p class="hint-text">Drag the wax seal downward to untie the velvet ribbon</p>
      <div id="scroll-stage" class="scroll-stage">
        <div class="scroll-rod"></div>
        <div class="scroll-paper">
          <div class="scroll-inner-text">Unrolled ✨</div>
          <div class="scroll-velvet-ribbon"></div>
          <div id="scroll-slider" class="scroll-wax-slider">↓</div>
        </div>
        <div class="scroll-rod"></div>
      </div>
    `;
    const stage = container.querySelector("#scroll-stage");
    const paper = container.querySelector(".scroll-paper");
    const slider = container.querySelector("#scroll-slider");
    let dragging = false;
    let opened = false;

    function update(clientY) {
      if (opened) return;
      const rect = paper.getBoundingClientRect();
      const pct = Math.min(86, Math.max(18, ((clientY - rect.top) / rect.height) * 100));
      slider.style.top = `${pct}%`;
      if (pct >= 80) {
        opened = true;
        stage.classList.add("unrolled");
        onUnlock(rect.left + rect.width / 2, rect.bottom);
      }
    }

    slider.addEventListener("pointerdown", (e) => {
      dragging = true;
      slider.setPointerCapture(e.pointerId);
    });
    slider.addEventListener("pointermove", (e) => {
      if (dragging) update(e.clientY);
    });
    slider.addEventListener("pointerup", () => (dragging = false));
    paper.addEventListener("click", (e) => update(e.clientY));
  }

  /* 6. Crystal Snow Globe with Live Swirling Gold-Leaf Canvas Physics */
  function mountSnowGlobe(container, onUnlock) {
    let shakes = 0;
    const needed = 3;
    container.innerHTML = `
      <p id="globe-hint" class="hint-text">Tap the crystal snow globe 3 times to swirl the gold leaf (0 / 3)</p>
      <div id="globe-stage" class="crystal-globe-stage" role="button" tabindex="0">
        <div class="crystal-sphere">
          <canvas id="globe-canvas" class="globe-scene-canvas" width="204" height="204"></canvas>
        </div>
        <div class="globe-pedestal">Noël 2026</div>
      </div>
    `;
    const stage = container.querySelector("#globe-stage");
    const hint = container.querySelector("#globe-hint");
    const canvas = container.querySelector("#globe-canvas");
    const ctx = canvas.getContext("2d");

    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random() * 204,
      y: Math.random() * 190,
      vx: (Math.random() - 0.5) * 0.6,
      vy: Math.random() * 0.65 + 0.25,
      r: Math.random() * 2.2 + 0.9,
      gold: Math.random() < 0.48,
    }));

    let animAlive = true;

    function drawGlobe() {
      if (!animAlive || !canvas.isConnected) return;
      ctx.clearRect(0, 0, 204, 204);

      // Soft warm moon/halo behind tree
      const glow = ctx.createRadialGradient(102, 118, 12, 102, 118, 68);
      glow.addColorStop(0, "rgba(232, 207, 151, 0.34)");
      glow.addColorStop(1, "rgba(232, 207, 151, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(102, 118, 68, 0, Math.PI * 2);
      ctx.fill();

      // Delicate evergreen silhouette inside dome
      ctx.fillStyle = "#143b24";
      ctx.beginPath();
      ctx.moveTo(102, 58); ctx.lineTo(74, 108); ctx.lineTo(130, 108); ctx.closePath();
      ctx.moveTo(102, 82); ctx.lineTo(66, 136); ctx.lineTo(138, 136); ctx.closePath();
      ctx.moveTo(102, 106); ctx.lineTo(58, 162); ctx.lineTo(146, 162); ctx.closePath();
      ctx.fill();

      // Gold star topper
      ctx.fillStyle = "#f7e6bd";
      ctx.font = "18px serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", 102, 60);

      // Snow mound at bottom
      ctx.fillStyle = "#f4ecdc";
      ctx.beginPath();
      ctx.ellipse(102, 178, 86, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swirling particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        if (p.vy < 0.35) p.vy += 0.04;
        if (p.y > 176) { p.y = 14; p.x = 30 + Math.random() * 144; p.vy = 0.45 + Math.random() * 0.4; }
        if (p.x < 14 || p.x > 190) p.vx *= -0.8;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? "rgba(244, 214, 134, 0.92)" : "rgba(248, 242, 230, 0.88)";
        ctx.fill();
      }
      requestAnimationFrame(drawGlobe);
    }

    drawGlobe();

    stage.addEventListener("click", (e) => {
      if (shakes >= needed) return;
      shakes += 1;
      playSoftTap();
      stage.classList.remove("shake");
      void stage.offsetWidth;
      stage.classList.add("shake");

      // Energize swirling vortex
      for (const p of particles) {
        p.vx = (Math.random() - 0.5) * 6.5;
        p.vy = -Math.random() * 4.5 - 1.2;
      }

      hint.textContent = shakes < needed ? `Swirling magic (${shakes} / ${needed})` : "Pure Christmas magic ✨";
      if (shakes >= needed) {
        onUnlock(e.clientX, e.clientY);
      }
    });
  }

  function renderGalleryFinale() {
    const hasPhotos = giftData.photos && giftData.photos.length > 0;
    const noteText =
      giftData.extra_message && giftData.extra_message.trim().length > 0
        ? giftData.extra_message
        : `May your days be merry and bright, ${giftData.recipient_name}. Sending you warmth, laughter, and magic from ${giftData.sender_name}.`;

    const photosHtml = hasPhotos
      ? `
        <span class="card-badge" style="margin-top: 12px;">Treasured Memories</span>
        <div class="polaroid-grid">
          ${giftData.photos
            .map(
              (p) => `
              <div class="polaroid" data-url="${escapeHtml(p.url)}">
                <img src="${escapeHtml(p.url)}" alt="Shared Christmas memory" loading="lazy" />
              </div>
            `
            )
            .join("")}
        </div>
      `
      : "";

    shell.innerHTML = `
      <div class="card">
        <span class="card-badge">With Love</span>
        <h1 style="font-family: var(--font-script); font-size: clamp(2.6rem, 8.5vw, 3.8rem); font-weight: 400; color: var(--burgundy); margin-bottom: 6px;">
          From ${escapeHtml(giftData.sender_name)}
        </h1>
        ${photosHtml}
        <div class="extra-note-box">
          <div style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.16em; color: var(--burgundy); margin-bottom: 8px;">
            Personal Christmas Note
          </div>
          <p>${escapeHtml(noteText)}</p>
        </div>
        <button id="finish-curtain-btn" type="button" class="gift-cta-btn" style="margin-top: 12px;">
          Finish &amp; Celebrate 🎄
        </button>
      </div>
    `;

    shell.querySelectorAll(".polaroid").forEach((card) => {
      card.addEventListener("click", () => {
        lightboxImg.src = card.dataset.url;
        lightbox.classList.add("open");
      });
    });

    document.getElementById("finish-curtain-btn").addEventListener("click", () => {
      playChime();
      curtain.classList.add("active");
      if (window.launchConfetti) {
        window.launchConfetti(window.innerWidth / 2, window.innerHeight / 2, 58);
      }
    });
  }

  async function init() {
    try {
      const res = await fetch(`/api/gifts/${encodeURIComponent(giftId)}`);
      if (!res.ok) {
        renderNotFound("This gift link may be expired or typed incorrectly.");
        return;
      }
      giftData = await res.json();
      renderWelcome();
    } catch {
      renderNotFound("Could not connect to the server. Please refresh and try again.");
    }
  }

  init();
})();

(function () {
  const canvas = document.getElementById("snow-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  const flakes = [];
  const FLAKE_COUNT = window.innerWidth < 600 ? 45 : 70;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createFlake(startRandomY = true) {
    const isGold = Math.random() < 0.28;
    return {
      x: Math.random() * width,
      y: startRandomY ? Math.random() * height : -10,
      r: isGold ? Math.random() * 1.8 + 0.7 : Math.random() * 2.5 + 0.9,
      speedY: Math.random() * 0.7 + 0.28,
      drift: Math.random() * 0.45 - 0.225,
      phase: Math.random() * Math.PI * 2,
      alpha: isGold ? Math.random() * 0.45 + 0.2 : Math.random() * 0.5 + 0.18,
      color: isGold ? "232, 207, 151" : "247, 241, 229",
    };
  }

  function init() {
    resize();
    flakes.length = 0;
    for (let i = 0; i < FLAKE_COUNT; i++) {
      flakes.push(createFlake(true));
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.phase += 0.012;
      f.y += f.speedY;
      f.x += f.drift + Math.sin(f.phase) * 0.32;

      if (f.y > height + 8) Object.assign(f, createFlake(false));
      if (f.x > width + 8) f.x = -6;
      if (f.x < -8) f.x = width + 6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${f.color}, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", resize);
  init();
  draw();
})();

window.launchConfetti = function (originX, originY, count = 34) {
  const colors = ["#e8cf97", "#f7f1e5", "#8d1b2d", "#c8a256", "#3d7a55"];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "confetti-piece";
    el.style.left = `${originX}px`;
    el.style.top = `${originY}px`;
    el.style.background = colors[i % colors.length];
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 90 + Math.random() * 170;
    el.style.setProperty("--cx", `${Math.cos(angle) * dist}px`);
    el.style.setProperty("--cy", `${Math.sin(angle) * dist + 130}px`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1900);
  }
};

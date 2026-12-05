(() => {
  "use strict";

  const canvas = document.getElementById("cosmicParticles");
  const host = document.getElementById("portalPage");

  if (!canvas || !host) return;

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const palette = [
    "190, 168, 255",
    "151, 137, 217",
    "222, 214, 255",
    "137, 164, 223"
  ];
  const pointer = { x: 0, y: 0, movedAt: 0, inside: false };

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particles = [];
  let animationFrame = 0;
  let previousFrame = 0;

  const random = (min, max) => Math.random() * (max - min) + min;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function createParticle() {
    const radius = random(0.45, 1.45);
    return {
      x: random(0, width),
      y: random(0, height),
      vx: random(-0.035, 0.035),
      vy: random(-0.045, 0.025),
      radius,
      alpha: random(0.24, 0.68),
      phase: random(0, Math.PI * 2),
      twinkle: random(0.65, 1.35),
      color: palette[Math.floor(Math.random() * palette.length)],
      sparkle: Math.random() < 0.12
    };
  }

  function draw(timestamp, delta = 1, animate = true) {
    if (!width || !height) return;

    context.clearRect(0, 0, width, height);

    const pointerAge = timestamp - pointer.movedAt;
    const pointerStrength = pointer.inside && !reducedMotion.matches
      ? clamp(1 - pointerAge / 850, 0, 1)
      : 0;
    const pointerRadius = 128;

    for (const particle of particles) {
      if (animate) {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;

        if (pointerStrength > 0) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distance = Math.hypot(dx, dy);

          if (distance > 0 && distance < pointerRadius) {
            const influence = (1 - distance / pointerRadius) * 0.42 * pointerStrength * delta;
            particle.x += (dx / distance) * influence;
            particle.y += (dy / distance) * influence;
          }
        }

        if (particle.x < -8) particle.x = width + 8;
        else if (particle.x > width + 8) particle.x = -8;
        if (particle.y < -8) particle.y = height + 8;
        else if (particle.y > height + 8) particle.y = -8;
      }

      const pulse = animate
        ? 0.78 + Math.sin(timestamp * 0.00075 * particle.twinkle + particle.phase) * 0.22
        : 0.9;
      const alpha = particle.alpha * pulse;

      context.beginPath();
      context.fillStyle = `rgba(${particle.color}, ${alpha * 0.16})`;
      context.arc(particle.x, particle.y, particle.radius * 3.2, 0, Math.PI * 2);
      context.fill();

      context.beginPath();
      context.fillStyle = `rgba(${particle.color}, ${alpha})`;
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fill();

      if (particle.sparkle && alpha > 0.42) {
        const arm = particle.radius * 2.2;
        context.strokeStyle = `rgba(${particle.color}, ${alpha * 0.38})`;
        context.lineWidth = 0.55;
        context.beginPath();
        context.moveTo(particle.x - arm, particle.y);
        context.lineTo(particle.x + arm, particle.y);
        context.moveTo(particle.x, particle.y - arm);
        context.lineTo(particle.x, particle.y + arm);
        context.stroke();
      }
    }
  }

  function shouldAnimate() {
    return host.classList.contains("active") &&
      !document.hidden &&
      !reducedMotion.matches &&
      width > 0 &&
      height > 0;
  }

  function stopAnimation() {
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    previousFrame = 0;
  }

  function tick(timestamp) {
    animationFrame = 0;

    if (!shouldAnimate()) {
      draw(0, 0, false);
      return;
    }

    const delta = previousFrame
      ? clamp((timestamp - previousFrame) / 16.67, 0.5, 2)
      : 1;
    previousFrame = timestamp;
    draw(timestamp, delta, true);
    animationFrame = requestAnimationFrame(tick);
  }

  function syncAnimation() {
    if (shouldAnimate()) {
      if (!animationFrame) animationFrame = requestAnimationFrame(tick);
      return;
    }

    stopAnimation();
    draw(0, 0, false);
  }

  function resize() {
    const bounds = host.getBoundingClientRect();
    const nextWidth = Math.round(bounds.width);
    const nextHeight = Math.round(bounds.height);

    if (!nextWidth || !nextHeight) {
      width = 0;
      height = 0;
      particles = [];
      canvas.width = 1;
      canvas.height = 1;
      stopAnimation();
      return;
    }

    width = nextWidth;
    height = nextHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const targetCount = width < 640
      ? clamp(Math.round((width * height) / 15500), 22, 44)
      : clamp(Math.round((width * height) / 15500), 48, 104);

    particles = Array.from({ length: targetCount }, createParticle);
    draw(0, 0, false);
    syncAnimation();
  }

  function updatePointer(event) {
    if (event.pointerType === "touch" || reducedMotion.matches) {
      pointer.inside = false;
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;

    pointer.inside = x >= 0 && y >= 0 && x <= width && y <= height;
    if (pointer.inside) {
      pointer.x = x;
      pointer.y = y;
      pointer.movedAt = performance.now();
    }
  }

  window.addEventListener("pointermove", updatePointer, { passive: true });
  window.addEventListener("blur", () => {
    pointer.inside = false;
  });
  document.addEventListener("visibilitychange", syncAnimation);
  window.addEventListener("resize", resize, { passive: true });

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(host);
  }

  new MutationObserver(() => {
    if (host.classList.contains("active")) resize();
    else syncAnimation();
  }).observe(host, { attributes: true, attributeFilter: ["class"] });

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", syncAnimation);
  } else if (typeof reducedMotion.addListener === "function") {
    reducedMotion.addListener(syncAnimation);
  }

  resize();
})();

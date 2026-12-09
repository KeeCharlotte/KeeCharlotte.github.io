export function initCosmicParticles() {
  "use strict";
  const canvas = document.getElementById("cosmicParticles");
  if (!canvas) return;

  const context = canvas.getContext("2d", { alpha: true, desynchronized: true });
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const palette = [
    "rgba(246, 249, 255, 1)",
    "rgba(102, 176, 255, 1)",
    "rgba(255, 112, 116, 0.98)",
    "rgba(255, 174, 92, 0.98)",
  ];
  const layerAlpha = [0.38, 0.66, 0.92];
  const layerSpeed = [0.42, 0.76, 1.18];
  const pointer = {
    x: -1000,
    y: -1000,
    velocityX: 0,
    velocityY: 0,
    speed: 0,
    movedAt: 0,
    inside: false,
    overInteractive: false,
  };
  const halo = { x: -1000, y: -1000, ready: false };
  const gravityPulses = [];
  const shootingStars = [];
  const buckets = Array.from({ length: 3 }, () => Array.from({ length: palette.length }, () => []));

  let host = null;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particles = [];
  let animationFrame = 0;
  let previousFrame = 0;
  let lastTimestamp = 0;
  let resizeObserver = null;
  let nextShootingStarAt = 0;
  let performanceTier = "full";
  let lastDensityTier = "full";
  let motionAllowed = false;

  canvas.dataset.effectTier = performanceTier;

  const random = (min, max) => Math.random() * (max - min) + min;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smooth = (value) => {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function createParticle() {
    const layerRoll = Math.random();
    const layer = layerRoll < 0.46 ? 0 : layerRoll < 0.84 ? 1 : 2;
    const x = random(0, width);
    const y = random(0, height);
    const size =
      layer === 0 ? random(0.34, 0.76) : layer === 1 ? random(0.48, 1.02) : random(0.7, 1.38);

    const colorRoll = Math.random();
    let colorIndex = 3;
    if (colorRoll < 0.4) {
      colorIndex = 0;
    } else if (colorRoll < 0.74) {
      colorIndex = 1;
    } else if (colorRoll < 0.87) {
      colorIndex = 2;
    }

    let twinkleAmount = random(0.08, 0.13);
    if (layer === 0) {
      twinkleAmount = random(0.045, 0.07);
    } else if (layer === 1) {
      twinkleAmount = random(0.06, 0.1);
    }

    const particle = {
      x,
      y,
      vx: random(-0.12, 0.12) * layerSpeed[layer],
      vy: random(-0.11, 0.11) * layerSpeed[layer],
      size,
      layer,
      alpha: random(0.72, 1.08),
      phase: random(0, Math.PI * 2),
      pulseRate: random(0.45, 1.35),
      twinkleAmount,
      flowSeed: random(0, Math.PI * 2),
      orbitDirection: Math.random() < 0.5 ? -1 : 1,
      haloRadius: random(38, 52),
      colorIndex,
    };

    buckets[layer][particle.colorIndex].push(particle);
    return particle;
  }

  function resetPointerState() {
    gravityPulses.length = 0;
    halo.ready = false;
    pointer.inside = false;
    pointer.overInteractive = false;
    pointer.velocityX = 0;
    pointer.velocityY = 0;
    pointer.speed = 0;
  }

  function resetField() {
    particles = [];
    buckets.forEach((layer) => layer.forEach((group) => (group.length = 0)));

    const area = width * height;
    const isMobile = window.matchMedia("(max-width: 640px)").matches;
    const baseCount = isMobile
      ? clamp(Math.round(area / 1120), 320, 680)
      : clamp(Math.round(area / 610), 1550, 2900);
    const densityScale =
      performanceTier === "full" ? 1 : performanceTier === "balanced" ? 0.62 : 0.48;
    const targetCount = Math.max(isMobile ? 180 : 800, Math.round(baseCount * densityScale));

    for (let index = 0; index < targetCount; index += 1) {
      particles.push(createParticle());
    }
    canvas.dataset.particleCount = String(particles.length);

    resetPointerState();
    shootingStars.length = 0;
    nextShootingStarAt = performance.now() + random(3800, 6500);
  }

  function positionCanvas() {
    if (!host) return;
    const viewTop = host.getBoundingClientRect().top;
    canvas.style.top = Math.max(0, 20 - viewTop) + "px";
  }

  function stopAnimation() {
    if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    previousFrame = 0;
  }

  function renderStatic() {
    if (!host || !host.classList.contains("active")) {
      context.clearRect(0, 0, width, height);
      return;
    }
    drawParticles(lastTimestamp, false);
  }

  function shouldAnimate() {
    return (
      Boolean(host) &&
      host.classList.contains("active") &&
      !document.hidden &&
      motionAllowed &&
      !reducedMotion.matches &&
      width > 0 &&
      height > 0
    );
  }

  function drawParticles(timestamp, animated) {
    if (!width || !height) return;

    if (animated) {
      // Fade previous dot positions only. No stroke paths or line segments are drawn.
      context.globalCompositeOperation = "destination-out";
      context.globalAlpha = 0.12;
      context.fillStyle = "#000";
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 1;
    } else {
      context.clearRect(0, 0, width, height);
    }

    context.globalCompositeOperation = "screen";

    for (let layer = 0; layer < buckets.length; layer += 1) {
      const depthPulse = animated
        ? 0.92 + Math.sin(timestamp * 0.00042 + layer * 1.7) * 0.045
        : 0.96;

      for (let colorIndex = 0; colorIndex < palette.length; colorIndex += 1) {
        const group = buckets[layer][colorIndex];
        if (!group.length) continue;

        context.beginPath();
        context.fillStyle = palette[colorIndex];
        context.globalAlpha = layerAlpha[layer] * depthPulse;

        for (const particle of group) {
          let haloBand = 0;
          if (pointer.inside && halo.ready) {
            const dx = particle.x - halo.x;
            const dy = particle.y - halo.y;
            const distance = Math.hypot(dx, dy);
            const ringFocus = 1 - smooth(Math.abs(distance - particle.haloRadius) / 17);
            haloBand = ringFocus * (1 - smooth(distance / 112));
          }

          const twinkle = animated
            ? 1 +
              Math.sin(timestamp * 0.00072 * particle.pulseRate + particle.phase) *
                particle.twinkleAmount
            : 1;
          const size = particle.size * twinkle * (1 + haloBand * 1.35);
          context.moveTo(particle.x + size, particle.y);
          context.arc(particle.x, particle.y, size, 0, Math.PI * 2);
        }

        context.fill();
      }
    }

    if (animated) drawShootingStars();

    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
  }

  function drawShootingStars() {
    if (shootingStars.length === 0) return;

    context.save();
    context.lineCap = "round";

    for (const star of shootingStars) {
      const fadeIn = smooth(star.age / 110);
      const fadeOut = smooth((star.duration - star.age) / 220);
      const alpha = Math.min(fadeIn, fadeOut);
      if (alpha <= 0.01) continue;

      const speed = Math.hypot(star.vx, star.vy) || 1;
      const directionX = star.vx / speed;
      const directionY = star.vy / speed;
      const tailX = star.x - directionX * star.tailLength;
      const tailY = star.y - directionY * star.tailLength;
      const trail = context.createLinearGradient(tailX, tailY, star.x, star.y);

      trail.addColorStop(0, "rgba(164, 190, 255, 0)");
      trail.addColorStop(0.72, `rgba(184, 206, 255, ${0.2 * alpha})`);
      trail.addColorStop(1, `rgba(245, 248, 255, ${0.86 * alpha})`);

      context.strokeStyle = trail;
      context.lineWidth = 1.25;
      context.beginPath();
      context.moveTo(tailX, tailY);
      context.lineTo(star.x, star.y);
      context.stroke();

      context.fillStyle = `rgba(250, 252, 255, ${0.92 * alpha})`;
      context.beginPath();
      context.arc(star.x, star.y, 1.35, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }

  function updatePointer(event) {
    if (!host || reducedMotion.matches) {
      pointer.inside = false;
      halo.ready = false;
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;

    pointer.inside = x >= 0 && y >= 0 && x <= width && y <= height;
    if (!pointer.inside) {
      halo.ready = false;
      return;
    }

    const now = performance.now();
    const elapsed = Math.max(8, now - (pointer.movedAt || now));
    const dx = x - pointer.x;
    const dy = y - pointer.y;

    if (!halo.ready) {
      halo.x = x;
      halo.y = y;
      halo.ready = true;
    }

    pointer.x = x;
    pointer.y = y;
    pointer.velocityX = clamp((dx / elapsed) * 16.67, -18, 18);
    pointer.velocityY = clamp((dy / elapsed) * 16.67, -18, 18);
    pointer.speed = Math.hypot(pointer.velocityX, pointer.velocityY);
    pointer.movedAt = now;
    pointer.overInteractive = Boolean(
      event.target && event.target.closest && event.target.closest("a, button"),
    );
  }

  function addGravityPulse(event) {
    if (!host || reducedMotion.matches || (event.button !== undefined && event.button !== 0))
      return;
    updatePointer(event);
    if (!pointer.inside) return;

    gravityPulses.push({
      x: pointer.x,
      y: pointer.y,
      radius: 0,
      strength: event.pointerType === "touch" ? 2.5 : 2.1,
      life: 1,
    });

    if (gravityPulses.length > 3) gravityPulses.shift();
  }

  function applyHaloField(
    particle,
    targetX,
    targetY,
    radius,
    pointerSpeed,
    velocityX,
    velocityY,
    delta,
  ) {
    const dx = particle.x - targetX;
    const dy = particle.y - targetY;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared < 0.01 || distanceSquared >= radius * radius) return;

    const distance = Math.sqrt(distanceSquared);
    const directionX = dx / distance;
    const directionY = dy / distance;
    const angle = Math.atan2(directionY, directionX);
    const edgeWeight = smooth(1 - distance / radius);

    // A slightly irregular target band keeps the halo organic rather than geometric.
    const radialVariation =
      Math.sin(angle * 3 + particle.flowSeed * 0.55) * 4.2 +
      Math.sin(angle * 7 + particle.phase) * 1.6;
    const targetRadius = particle.haloRadius + radialVariation;
    const radialError = distance - targetRadius;
    const radialForce = clamp(radialError * 0.0085, -0.48, 0.48);
    const tangentX = -directionY * particle.orbitDirection;
    const tangentY = directionX * particle.orbitDirection;
    const orbitForce = 0.026 + Math.min(pointerSpeed * 0.003, 0.045);

    particle.vx +=
      (-directionX * radialForce + tangentX * orbitForce + velocityX * 0.018) * edgeWeight * delta;

    particle.vy +=
      (-directionY * radialForce + tangentY * orbitForce + velocityY * 0.018) * edgeWeight * delta;
  }

  function updateParticles(timestamp, delta) {
    if (pointer.inside && halo.ready) {
      const follow = 0.38 + Math.min(pointer.speed * 0.018, 0.3);
      halo.x += (pointer.x - halo.x) * follow;
      halo.y += (pointer.y - halo.y) * follow;
    }

    // A compact influence radius prevents distant particles from following the cursor.
    const influenceRadius = pointer.overInteractive ? 154 : 142;

    for (const particle of particles) {
      const flowTime = timestamp * 0.00015;
      const flowAngle =
        Math.sin(particle.y * 0.0018 + particle.flowSeed + flowTime) * 1.25 +
        Math.cos(particle.x * 0.00135 - particle.flowSeed * 0.7 - flowTime) * 0.8;

      particle.vx += Math.cos(flowAngle) * 0.012 * layerSpeed[particle.layer] * delta;
      particle.vy += Math.sin(flowAngle) * 0.012 * layerSpeed[particle.layer] * delta;

      // Only nearby particles are pulled toward an irregular annular band, not the cursor center.
      if (pointer.inside && halo.ready) {
        applyHaloField(
          particle,
          halo.x,
          halo.y,
          influenceRadius,
          pointer.speed,
          pointer.velocityX,
          pointer.velocityY,
          delta,
        );
      }

      // A click sends an inward-moving gravitational ripple through the point field.
      for (const pulse of gravityPulses) {
        const dx = pulse.x - particle.x;
        const dy = pulse.y - particle.y;
        const distance = Math.hypot(dx, dy);
        const frontDistance = Math.abs(distance - pulse.radius);

        if (frontDistance < 24 && distance > 0.01) {
          const influence = (1 - frontDistance / 24) * pulse.strength * pulse.life * 0.11;
          particle.vx += (dx / distance) * influence * delta;
          particle.vy += (dy / distance) * influence * delta;
        }
      }

      const damping = particle.layer === 0 ? 0.962 : particle.layer === 1 ? 0.954 : 0.946;
      particle.vx *= Math.pow(damping, delta);
      particle.vy *= Math.pow(damping, delta);

      const maxSpeed = 3.8 + particle.layer * 0.95;
      const speed = Math.hypot(particle.vx, particle.vy);
      if (speed > maxSpeed) {
        const scale = maxSpeed / speed;
        particle.vx *= scale;
        particle.vy *= scale;
      }

      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;

      if (particle.x < -6) particle.x = width + 5;
      else if (particle.x > width + 6) particle.x = -5;
      if (particle.y < -6) particle.y = height + 5;
      else if (particle.y > height + 6) particle.y = -5;
    }

    for (const pulse of gravityPulses) {
      pulse.radius += 12 * delta;
      pulse.life -= 0.022 * delta;
    }
    for (let index = gravityPulses.length - 1; index >= 0; index -= 1) {
      if (gravityPulses[index].life <= 0) gravityPulses.splice(index, 1);
    }

    pointer.velocityX *= Math.pow(0.84, delta);
    pointer.velocityY *= Math.pow(0.84, delta);
    pointer.speed = Math.hypot(pointer.velocityX, pointer.velocityY);
  }

  function updateShootingStars(timestamp, delta) {
    if (shootingStars.length === 0 && timestamp >= nextShootingStarAt) {
      const angle = random(0.28, 0.55);
      const direction = Math.random() < 0.5 ? -1 : 1;
      const speed = random(7.5, 9.5);

      shootingStars.push({
        x: random(width * 0.1, width * 0.9),
        y: random(height * 0.06, height * 0.44),
        vx: Math.cos(angle) * speed * direction,
        vy: Math.sin(angle) * speed,
        age: 0,
        duration: random(520, 760),
        tailLength: random(72, 112),
      });

      // A single short streak appears only occasionally; no timer or extra RAF loop is used.
      nextShootingStarAt = timestamp + random(19000, 28000);
    }

    for (let index = shootingStars.length - 1; index >= 0; index -= 1) {
      const star = shootingStars[index];
      star.age += delta * 16.67;
      star.x += star.vx * delta;
      star.y += star.vy * delta;

      if (
        star.age >= star.duration ||
        star.x < -star.tailLength ||
        star.x > width + star.tailLength ||
        star.y > height + star.tailLength
      ) {
        shootingStars.splice(index, 1);
      }
    }
  }

  function tick(timestamp) {
    animationFrame = 0;
    if (!shouldAnimate()) {
      renderStatic();
      return;
    }

    const delta = previousFrame ? clamp((timestamp - previousFrame) / 16.67, 0.5, 2) : 1;

    previousFrame = timestamp;
    lastTimestamp = timestamp;
    updateParticles(timestamp, delta);
    updateShootingStars(timestamp, delta);
    drawParticles(timestamp, true);
    animationFrame = requestAnimationFrame(tick);
  }

  function syncAnimation() {
    if (shouldAnimate()) {
      if (!animationFrame) animationFrame = requestAnimationFrame(tick);
      return;
    }

    stopAnimation();
    renderStatic();
  }

  function resizeCanvas() {
    if (!host) return;

    const nextWidth = Math.max(1, Math.round(host.clientWidth));
    const nextHeight = Math.max(1, Math.round(window.innerHeight - 40));
    const pixelRatioLimit =
      performanceTier === "full" ? 1.35 : performanceTier === "balanced" ? 1.15 : 1;
    const nextPixelRatio = Math.min(window.devicePixelRatio || 1, pixelRatioLimit);
    const profileChanged = performanceTier !== lastDensityTier;
    const sizeChanged =
      nextWidth !== width ||
      nextHeight !== height ||
      nextPixelRatio !== pixelRatio ||
      profileChanged;

    if (!sizeChanged) {
      // The bitmap and particle coordinates remain valid when the canvas moves between views.
      // Resume rendering without clearing and redrawing the entire particle field.
      positionCanvas();
      syncAnimation();
      return;
    }

    width = nextWidth;
    height = nextHeight;
    pixelRatio = nextPixelRatio;
    lastDensityTier = performanceTier;
    canvas.dataset.pixelRatio = String(pixelRatio);

    canvas.style.height = height + "px";
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    resetField();
    positionCanvas();
    renderStatic();
    syncAnimation();
  }

  function attachToActiveView() {
    const nextHost = document.querySelector(".view.active");
    if (!nextHost || nextHost === host) {
      positionCanvas();
      return;
    }

    stopAnimation();
    resetPointerState();
    shootingStars.length = 0;
    nextShootingStarAt = performance.now() + random(3800, 6500);
    host = nextHost;
    host.insertBefore(canvas, host.firstChild);

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver.observe(host);
    }

    resizeCanvas();
  }

  function onScroll() {
    positionCanvas();
  }

  function onPointerLeave() {
    pointer.inside = false;
    pointer.overInteractive = false;
    halo.ready = false;
  }

  window.addEventListener("pointermove", updatePointer, { passive: true });
  window.addEventListener("pointerdown", addGravityPulse, { passive: true });
  window.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerType === "touch") onPointerLeave();
    },
    { passive: true },
  );
  window.addEventListener("pointercancel", onPointerLeave, { passive: true });
  window.addEventListener("blur", onPointerLeave);
  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", syncAnimation);

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      if (host) resizeCanvas();
    });
  }

  const viewObserver = new MutationObserver(() => {
    attachToActiveView();
  });
  viewObserver.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });

  if (typeof reducedMotion.addEventListener === "function") {
    reducedMotion.addEventListener("change", syncAnimation);
  } else if (typeof reducedMotion.addListener === "function") {
    reducedMotion.addListener(syncAnimation);
  }

  attachToActiveView();

  return {
    setPerformanceTier(tier) {
      if (!["full", "balanced", "static"].includes(tier) || tier === performanceTier) return;
      performanceTier = tier;
      canvas.dataset.effectTier = tier;
      if (host) resizeCanvas();
    },
    setMotionAllowed(allowed) {
      const next = Boolean(allowed);
      if (next === motionAllowed) return;
      motionAllowed = next;
      if (!motionAllowed) resetPointerState();
      syncAnimation();
    },
  };
}

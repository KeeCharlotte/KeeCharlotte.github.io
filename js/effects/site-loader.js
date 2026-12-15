// The loading screen is the first shot of a film: the opening's sky in black
// letterbox bars, the site's four-point star breathing at the centre, and a
// constellation around it whose 24 stars light as real shares of the site's
// files arrive. When the page is ready the constellation flares and folds into
// the opening, or the sky fades into the page when no opening plays.

const SVG_NS = "http://www.w3.org/2000/svg";
const LEAVE_MS = 450;
// Stars that arrive together still light one after another, like a fuse.
const CASCADE_MS = 90;
// The four points of the star get a wide lens streak when they light.
const MAJOR_EVERY = 6;

let shown = 0;
let lit = 0;
let target = 0;
let cascade = 0;
let motion = true;

function loaderNode() {
  return document.getElementById("site-loader");
}

function starHasAppeared(flare) {
  const star = flare?.querySelector(".site-loader-star");
  if (!star) return false;
  return Number.parseFloat(window.getComputedStyle(star).opacity) > 0.2;
}

function onPointerMove(event) {
  const loader = loaderNode();
  if (!loader) return;
  loader.style.setProperty("--tilt-x", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
  loader.style.setProperty("--tilt-y", ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
}

function stopListening() {
  window.removeEventListener("pointermove", onPointerMove);
}

function svgElement(name, attributes) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function play(element, keyframes, options) {
  const animation = element.animate(keyframes, { fill: "forwards", ...options });
  animation.finished.then(() => element.remove()).catch(() => element.remove());
}

// A ring that spreads out from a star as it lights.
function ripple(effects, node) {
  const ring = svgElement("circle", {
    class: "site-loader-ripple",
    cx: node.getAttribute("cx"),
    cy: node.getAttribute("cy"),
    r: node.getAttribute("r"),
  });
  effects.appendChild(ring);
  play(
    ring,
    [
      { opacity: 0.9, transform: "scale(1)" },
      { opacity: 0, transform: "scale(7)" },
    ],
    { duration: 900, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
}

// A spark of light that runs along a line as it draws.
function spark(effects, line) {
  const dot = svgElement("circle", { class: "site-loader-spark", cx: 0, cy: 0, r: 1.8 });
  effects.appendChild(dot);
  const from = `translate(${line.getAttribute("x1")}px, ${line.getAttribute("y1")}px)`;
  const to = `translate(${line.getAttribute("x2")}px, ${line.getAttribute("y2")}px)`;
  play(
    dot,
    [
      { opacity: 1, transform: from },
      { opacity: 1, transform: to, offset: 0.85 },
      { opacity: 0, transform: to },
    ],
    { duration: 480, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
  );
}

// A wide horizontal streak through a star, like light caught in a cinema lens.
function streak(loader, node) {
  const frame = loader.getBoundingClientRect();
  const star = node.getBoundingClientRect();
  const line = document.createElement("span");
  line.className = "site-loader-streak";
  line.style.left = star.left + star.width / 2 - frame.left + "px";
  line.style.top = star.top + star.height / 2 - frame.top + "px";
  loader.appendChild(line);
  play(
    line,
    [
      { opacity: 0, transform: "scaleX(0.15)" },
      { opacity: 0.95, transform: "scaleX(1)", offset: 0.25 },
      { opacity: 0, transform: "scaleX(1.1)" },
    ],
    { duration: 1100, easing: "ease-out" },
  );
}

function lightStar(loader, index, withEffects) {
  const nodes = loader.querySelectorAll(".site-loader-nodes circle");
  const links = loader.querySelectorAll(".site-loader-links line");
  const effects = loader.querySelector(".site-loader-effects");
  const node = nodes[index];
  if (!node) return;
  node.classList.add("is-lit");
  // Link n ends at star n + 1; the last link closes the outline back to the first star.
  const link = index > 0 ? links[index - 1] : null;
  link?.classList.add("is-lit");
  const closing = index === nodes.length - 1 ? links[links.length - 1] : null;
  closing?.classList.add("is-lit");

  if (withEffects && effects) {
    ripple(effects, node);
    if (link) spark(effects, link);
    if (closing) spark(effects, closing);
    if (index % MAJOR_EVERY === 0) streak(loader, node);
  }

  const count = loader.querySelector(".site-loader-lit");
  if (count) count.textContent = String(index + 1).padStart(2, "0");
}

function lightNext() {
  cascade = 0;
  const loader = loaderNode();
  if (!loader || lit >= target) return;
  lightStar(loader, lit, motion);
  lit += 1;
  if (lit < target) cascade = window.setTimeout(lightNext, CASCADE_MS);
}

// Call once, as soon as the application script runs.
export function startSiteLoader() {
  if (!loaderNode()) return;
  motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (motion) window.addEventListener("pointermove", onPointerMove, { passive: true });
}

// Moves the progress forward to the given fraction (0 to 1). It never moves back.
export function setSiteLoaderProgress(fraction) {
  const loader = loaderNode();
  if (!loader || !Number.isFinite(fraction)) return;
  shown = Math.min(1, Math.max(shown, fraction));
  loader.style.setProperty("--progress", shown.toFixed(3));

  const total = loader.querySelectorAll(".site-loader-nodes circle").length;
  target = Math.max(target, shown >= 1 ? total : Math.floor(shown * total));
  if (!cascade) lightNext();
}

// Lights whatever is left at once, for the final flare.
function lightAll(loader) {
  window.clearTimeout(cascade);
  cascade = 0;
  const total = loader.querySelectorAll(".site-loader-nodes circle").length;
  for (; lit < total; lit += 1) lightStar(loader, lit, false);
}

// Call in the same task as initSiteIntro(), so no frame shows the page between them.
export function finishSiteLoader() {
  const loader = loaderNode();
  if (!loader) return;
  stopListening();
  setSiteLoaderProgress(1);
  lightAll(loader);

  const intro = document.querySelector(".site-intro");
  if (intro) {
    intro.classList.add("is-after-loader");
    const flare = loader.querySelector(".site-loader-flare");
    // A star that never showed has nothing to hand over; the opening's own star takes over.
    if (flare && starHasAppeared(flare)) {
      const stage = loader.querySelector(".site-loader-stage");
      if (stage) {
        // Outside the loader the stage keeps where the camera and the pointer had it.
        ["--progress", "--tilt-x", "--tilt-y"].forEach((name) =>
          stage.style.setProperty(name, loader.style.getPropertyValue(name) || "0"),
        );
        intro.appendChild(stage);
      }
      intro.appendChild(flare);
      loader.querySelectorAll(".site-loader-letterbox").forEach((bar) => intro.appendChild(bar));
      if (motion) {
        ["site-loader-bloom", "site-loader-shock"].forEach((name) => {
          const layer = document.createElement("span");
          layer.className = name;
          intro.appendChild(layer);
        });
      }
    }
    loader.remove();
    return;
  }

  loader.classList.add("is-leaving");
  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    loader.remove();
  };
  loader.addEventListener("transitionend", (event) => event.target === loader && remove());
  window.setTimeout(remove, LEAVE_MS);
}

// Keeps the sky in place behind the error message, without the stars.
export function failSiteLoader() {
  stopListening();
  window.clearTimeout(cascade);
  loaderNode()?.classList.add("is-error");
}

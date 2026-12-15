/*
 * Site intro.
 *
 * On the first visit of a browser session that opens on the home page, a short
 * eclipse plays before the page (styles in css/effects/site-intro.css): the
 * giant name gathers out of the dark, a backlit planet rises through it and
 * swallows the letters behind it, a four-point star flares on its rim, then the
 * planet lands on the home page's planet, the star flies to the brand mark, and
 * the page rises in underneath. It lasts about two seconds, and a click, a key,
 * a scroll or a swipe skips it at once.
 *
 * It does not play on the static effects tier, under prefers-reduced-motion,
 * in a hidden tab, or a second time in the same session. While it plays, the
 * page's own entrance animations wait at their first frame, so the title's
 * letter rise still happens in full once the intro hands over. The layer is
 * removed when it ends, and no animation loop runs.
 */
const SEEN_KEY = "keecharlotte:site-intro-seen";
const SETTLE_AT = 1400;
const REMOVE_AT = 2250;
const SKIP_FADE = 300;
const STAR_SIZE = 64;
const BRAND_STAR_SIZE = 14;

function readSeen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Without storage the intro may show again on reload, which is harmless.
  }
}

function element(tag, className) {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

export function initSiteIntro() {
  "use strict";

  if (readSeen()) return;
  markSeen();

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const view = document.querySelector(".view.active");
  if (
    reducedMotion.matches ||
    root.dataset.effectsTier === "static" ||
    document.hidden ||
    view?.id !== "portalPage"
  ) {
    return;
  }

  const name = view.querySelector(".portal-title")?.textContent.trim() || "KeeCharlotte";

  const intro = element("div", "site-intro");
  intro.setAttribute("aria-hidden", "true");
  const backdrop = element("div", "site-intro-backdrop");
  const word = element("p", "site-intro-word");
  const characters = [...name];
  const glyphs = characters.map((character, index) => {
    const glyph = element("span", "site-intro-glyph");
    const offset = index - (characters.length - 1) / 2;
    glyph.style.setProperty("--offset", offset.toFixed(2));
    glyph.style.setProperty("--spread", Math.abs(offset).toFixed(2));
    glyph.textContent = character;
    word.appendChild(glyph);
    return glyph;
  });
  const orbit = element("span", "site-intro-orbit");
  const planet = element("span", "site-intro-planet");
  const flare = element("span", "site-intro-flare");
  flare.append(
    element("span", "site-intro-flash"),
    element("span", "site-intro-streak"),
    element("span", "site-intro-star"),
  );
  intro.append(backdrop, word, orbit, planet, flare);

  let planetSize = 0;
  const timers = [];
  let finished = false;

  // Each letter paints its own slice of the name's gradient, so the colours
  // stay continuous across the word while the letters move on their own.
  function paintWord() {
    word.style.setProperty("--word-width", word.scrollWidth + "px");
    glyphs.forEach((glyph) => glyph.style.setProperty("--glyph-x", glyph.offsetLeft + "px"));
  }

  function stageCentre() {
    const rect = intro.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, rect };
  }

  function layout() {
    const { rect } = stageCentre();
    planetSize = Math.round(Math.min(rect.height * 0.56, rect.width * 0.34));
    const rim = (planetSize / 2) * Math.SQRT1_2;
    intro.style.setProperty("--planet-size", planetSize + "px");
    intro.style.setProperty("--rise-from", Math.round(rect.height / 2 + planetSize) + "px");
    intro.style.setProperty("--flare-x", rim.toFixed(1) + "px");
    intro.style.setProperty("--flare-y", (-rim).toFixed(1) + "px");
    paintWord();
  }

  // Measure where the page's own planet and brand star sit, so the intro's
  // planet and star land exactly on them.
  function aimLanding() {
    const centre = stageCentre();
    const planet = view.querySelector(".portal-planet");
    const target = planet?.getBoundingClientRect();
    // Page content still waits 22px low at the first frame of its own rise. If the
    // planet sits inside it, aim where the planet will be once that rise has finished.
    const content = view.querySelector(".portal-main");
    const rises = Boolean(content && planet && content.contains(planet));
    const shift = rises ? window.getComputedStyle(content).transform : "none";
    const pending = shift === "none" ? 0 : new window.DOMMatrixReadOnly(shift).m42;
    if (target && target.width > 0 && planetSize > 0) {
      intro.style.setProperty(
        "--land-x",
        (target.left + target.width / 2 - centre.x).toFixed(1) + "px",
      );
      intro.style.setProperty(
        "--land-y",
        (target.top + target.height / 2 - pending - centre.y).toFixed(1) + "px",
      );
      intro.style.setProperty("--land-scale", (target.width / planetSize).toFixed(3));
    }

    const brand = view.querySelector(".brand")?.getBoundingClientRect();
    if (brand && brand.width > 0) {
      intro.style.setProperty(
        "--brand-x",
        (brand.left + BRAND_STAR_SIZE / 2 - centre.x).toFixed(1) + "px",
      );
      intro.style.setProperty(
        "--brand-y",
        (brand.top + brand.height / 2 - centre.y).toFixed(1) + "px",
      );
      intro.style.setProperty("--brand-scale", (BRAND_STAR_SIZE / STAR_SIZE).toFixed(3));
    }
  }

  function release() {
    root.dataset.siteIntro = "done";
  }

  function finish() {
    if (finished) return;
    finished = true;
    timers.splice(0).forEach((timer) => window.clearTimeout(timer));
    intro.removeEventListener("pointerdown", skip);
    window.removeEventListener("keydown", skip);
    window.removeEventListener("wheel", skip);
    window.removeEventListener("touchmove", skip);
    window.removeEventListener("resize", layout);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    release();
    intro.remove();
  }

  function skip() {
    if (finished || intro.classList.contains("is-skipping")) return;
    timers.splice(0).forEach((timer) => window.clearTimeout(timer));
    release();
    intro.classList.add("is-skipping");
    timers.push(window.setTimeout(finish, SKIP_FADE));
  }

  function onVisibilityChange() {
    if (document.hidden) finish();
  }

  root.dataset.siteIntro = "playing";
  document.body.appendChild(intro);
  layout();
  document.fonts?.ready.then(() => {
    if (!finished) paintWord();
  });

  intro.addEventListener("pointerdown", skip);
  window.addEventListener("keydown", skip);
  window.addEventListener("wheel", skip, { passive: true });
  window.addEventListener("touchmove", skip, { passive: true });
  window.addEventListener("resize", layout);
  document.addEventListener("visibilitychange", onVisibilityChange);

  timers.push(
    window.setTimeout(() => {
      aimLanding();
      intro.classList.add("is-settling");
      release();
    }, SETTLE_AT),
    window.setTimeout(finish, REMOVE_AT),
  );
}

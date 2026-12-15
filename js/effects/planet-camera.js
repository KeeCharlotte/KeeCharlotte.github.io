/*
 * Planet camera: the home page's sky answers the visitor.
 *
 * Moving the pointer leans the view a little. The script only writes two numbers,
 * --sky-x and --sky-y (each from -1 to 1), on the home page; the CSS in
 * features/home/styles.css turns them into depth, moving the far stars least and
 * the planet most. The numbers ease toward the pointer and back to 0 when it
 * leaves, so nothing jumps.
 *
 * Arriving on the home page (not during the site opening, which lands the planet
 * itself) sets data-planet-arrive for a moment, and the planet comes in from a
 * distance.
 *
 * The lean runs only while the visual effects manager allows ambient motion on
 * the home page, and rests at 0 otherwise; the arrival only while it allows motion. Choosing the planet
 * holds the camera still.
 */
const EASE = 0.075;
const SETTLE = 0.001;
const ARRIVE_MS = 1800;

export function initPlanetCamera() {
  const view = document.getElementById("portalPage");
  if (!view) return null;

  let leanAllowed = false;
  let wasActive = false;
  let frame = 0;
  let arriveTimer = 0;
  let goalX = 0;
  let goalY = 0;
  let x = 0;
  let y = 0;

  function write() {
    view.style.setProperty("--sky-x", x.toFixed(4));
    view.style.setProperty("--sky-y", y.toFixed(4));
  }

  function step() {
    frame = 0;
    if (view.dataset.planetDive) return;
    x += (goalX - x) * EASE;
    y += (goalY - y) * EASE;
    if (Math.abs(goalX - x) < SETTLE && Math.abs(goalY - y) < SETTLE) {
      x = goalX;
      y = goalY;
    } else {
      frame = window.requestAnimationFrame(step);
    }
    write();
  }

  function aimAt(nextX, nextY) {
    goalX = nextX;
    goalY = nextY;
    if (!frame) frame = window.requestAnimationFrame(step);
  }

  function onPointerMove(event) {
    if (!leanAllowed) return;
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    const nextX = Math.max(-1, Math.min(1, (event.clientX / width) * 2 - 1));
    const nextY = Math.max(-1, Math.min(1, (event.clientY / height) * 2 - 1));
    aimAt(nextX, nextY);
  }

  function centre() {
    aimAt(0, 0);
  }

  // When the lean stops (another page, a hidden tab, a lower effects tier) the sky
  // is out of sight or should be still, so it goes back to rest at once.
  function rest() {
    window.cancelAnimationFrame(frame);
    frame = 0;
    goalX = goalY = x = y = 0;
    write();
  }

  function onPointerOut(event) {
    if (!event.relatedTarget) centre();
  }

  function arrive() {
    window.clearTimeout(arriveTimer);
    view.dataset.planetArrive = "true";
    arriveTimer = window.setTimeout(() => {
      arriveTimer = 0;
      delete view.dataset.planetArrive;
    }, ARRIVE_MS);
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerout", onPointerOut, { passive: true });
  window.addEventListener("blur", centre);

  return {
    update(state) {
      const active = state.activeView === "portalPage";
      if (active && !wasActive && state.motionAllowed) {
        // Wait one frame so the page's own reveal has started, then check the opening.
        window.requestAnimationFrame(() => {
          if (document.documentElement.dataset.siteIntro !== "playing") arrive();
        });
      }
      wasActive = active;

      leanAllowed = Boolean(state.ambientMotionAllowed);
      if (!leanAllowed) rest();
    },
  };
}

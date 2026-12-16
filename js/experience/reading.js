import { createElement, routeLink } from "./elements.js";

export function createReadingExperience() {
  let chapterHeadings = [];
  let travel = null;
  let paintedIndex = 0;

  /* Hosted preview shells may size the iframe to the full content height,
     so the inner window cannot scroll at all (innerHeight ===
     scrollHeight) and the outer page scrolls instead. Geometry based on
     the inner viewport then lies: cap the effective viewport height and
     detect when this window has no scroll range of its own. */
  const effectiveViewportHeight = () => Math.min(window.innerHeight, 1000);
  const innerScrollRange = () =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const pad = (value) => String(value).padStart(2, "0");

  /* Only a true reduced-motion preference disables the chapter travel.
     The effects manager's "static" tier also triggers on Save-Data, which
     is about network data, not motion, and must not turn this explicit
     user-initiated scroll into an instant jump. */
  function motionReduced() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function rowCenters(list) {
    const listTop = list.getBoundingClientRect().top;
    return [...list.querySelectorAll("[data-chapter-link]")].map((link) => {
      const rect = link.getBoundingClientRect();
      return rect.top - listTop + rect.height / 2;
    });
  }

  /* Paints current/passed rows, counter and trail fill. When fills is given
     (Map of list -> px) the trail is placed exactly there, mid-travel;
     otherwise it rests on the current row. */
  function paint(currentIndex, fills = null) {
    paintedIndex = currentIndex;
    const total = chapterHeadings.length;
    document.querySelectorAll(".view.active [data-chapter-link]").forEach((link) => {
      const index = chapterHeadings.findIndex((heading) => heading.id === link.dataset.chapterLink);
      link.classList.toggle("is-current", index === currentIndex);
      link.classList.toggle("is-passed", index >= 0 && index < currentIndex);
      if (index === currentIndex) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    document.querySelectorAll(".view.active .toc-progress").forEach((node) => {
      node.textContent = pad(currentIndex + 1) + " / " + pad(total);
    });
    document.querySelectorAll(".view.active .toc-list").forEach((list) => {
      if (!list.offsetHeight) return;
      const fill = fills?.get(list) ?? rowCenters(list)[currentIndex];
      if (Number.isFinite(fill)) list.style.setProperty("--toc-fill", fill + "px");
    });
    const current = chapterHeadings[currentIndex];
    const currentLabel = current.dataset.tocLabel || current.textContent.trim();
    document.querySelectorAll(".view.active .toc-mobile-current").forEach((node) => {
      node.textContent = currentLabel + " · " + (currentIndex + 1) + "/" + total;
    });
  }

  function stopTravel(settle = true) {
    if (!travel) return;
    cancelAnimationFrame(travel.frame);
    travel.cleanup();
    travel = null;
    document
      .querySelectorAll(".toc-list.is-traveling")
      .forEach((list) => list.classList.remove("is-traveling"));
    if (settle) updatePosition();
  }

  function updateVisibility() {
    const main = document.querySelector(".view.active main.reading-main");
    if (!main) return;
    const copy = main.querySelector(".reading-copy");
    const mobile = main.querySelector(".toc-mobile");
    const rail = main.querySelector(".toc-rail");
    if (!copy || !mobile || !rail) return;

    const readingHeight = copy.scrollHeight - (mobile.hidden ? 0 : mobile.offsetHeight);
    const needed = chapterHeadings.length >= 2 && readingHeight > effectiveViewportHeight() * 1.7;
    mobile.hidden = !needed;
    rail.hidden = !needed;
    main.classList.toggle("has-toc", needed);
  }

  function updatePosition() {
    if (!chapterHeadings.length || travel) return;
    /* No inner scroll range: heading positions never change relative to
       this viewport, so scrollspy geometry is meaningless (it reported
       the last chapter). Keep the last painted chapter instead. */
    if (innerScrollRange() <= 4) {
      paint(Math.min(paintedIndex, chapterHeadings.length - 1));
      return;
    }
    const bar = document.querySelector(".view.active .topbar");
    const limit = Math.max(
      (bar?.getBoundingClientRect().height || 64) + 24,
      effectiveViewportHeight() * 0.35,
    );
    let currentIndex = 0;

    chapterHeadings.forEach((heading, index) => {
      if (heading.getBoundingClientRect().top <= limit) currentIndex = index;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      currentIndex = chapterHeadings.length - 1;
    }
    paint(currentIndex);
  }

  function makeTocList(info) {
    const list = createElement("ol", "toc-list");
    chapterHeadings.forEach((heading, index) => {
      const item = createElement("li");
      const label = heading.dataset.tocLabel || heading.textContent.trim();
      const link = routeLink(label, info.route + "?section=" + heading.id);
      link.dataset.chapterLink = heading.id;
      /* Start the travel on the click itself, before router/hash
         processing (which hosted shells can delay or rewrite). The
         router's onSection call that follows dedupes against the
         in-flight travel instead of restarting it. */
      link.addEventListener("click", (event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        if (!motionReduced()) moveToSection(heading.id, true);
      });
      const number = createElement("span", "toc-num", String(index + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      link.replaceChildren(number, createElement("span", "toc-label", label));
      item.append(link);
      list.append(item);
    });
    return list;
  }

  function prepare(view, info) {
    stopTravel(false);
    paintedIndex = 0;
    chapterHeadings = [];
    const main = view.querySelector("main[data-reading-page]");
    if (!main) {
      return;
    }

    main.classList.add("reading-main");
    let copy = main.querySelector(":scope > .reading-copy");
    if (!copy) {
      copy = createElement("div", "reading-copy");
      copy.append(...main.childNodes);
      main.append(copy);
    }

    main.querySelectorAll(".toc-rail, .toc-mobile, .page-return").forEach((node) => node.remove());
    chapterHeadings = [...copy.querySelectorAll("h2")].filter(
      (heading) => !heading.closest("[data-reading-exclude]"),
    );

    chapterHeadings.forEach((heading, index) => {
      if (!heading.id) heading.id = view.id + "-section-" + (index + 1);
      heading.dataset.chapter = "true";
      heading.tabIndex = -1;
    });

    if (chapterHeadings.length >= 2) {
      const rail = createElement("aside", "toc-rail");
      rail.setAttribute("aria-label", "On this page");
      const head = createElement("div", "toc-head");
      head.append(
        createElement("p", "toc-heading", "ON THIS PAGE"),
        createElement(
          "span",
          "toc-progress",
          "01 / " + String(chapterHeadings.length).padStart(2, "0"),
        ),
      );
      rail.append(head, makeTocList(info));

      const mobile = createElement("details", "toc-mobile");
      const summary = createElement("summary");
      summary.append(
        createElement("span", "toc-mobile-title", "On this page · 本頁章節"),
        createElement("span", "toc-mobile-current"),
      );
      mobile.append(summary, makeTocList(info));
      mobile.addEventListener("toggle", () => requestAnimationFrame(updatePosition));
      const heading = copy.querySelector(":scope > header, :scope > .period-heading");
      if (heading) heading.after(mobile);
      else copy.prepend(mobile);
      main.append(rail);
    }

    if (info.parent) {
      const bottom = createElement("nav", "page-return");
      bottom.setAttribute("aria-label", "Return to collection");
      bottom.append(routeLink("← Back to " + info.parent.label, info.parent.route, "", true));
      copy.append(bottom);
    }
    updateVisibility();
  }

  /* The trail fill, counter and pill always animate on their own clock.
     Page movement joins the same clock when this window can scroll to the
     target; when it cannot (full-height preview iframe, outer page
     scrolls) scrollIntoView smooth-scrolls every scrollable ancestor,
     including the embedder viewport, while the trail keeps the same
     duration so line and page still arrive together. Intermediate nodes
     light up as the fill passes them; the counter follows the fill. */
  function travelTo(target, targetY, distance, canReach) {
    const targetIndex = chapterHeadings.indexOf(target);
    const startY = window.scrollY;
    const driveInnerScroll = canReach;
    /* Native smooth scrollIntoView runs a little faster than our clock;
       shorten the trail to match its typical duration for the distance. */
    const duration = driveInnerScroll
      ? Math.min(1150, 700 + distance * 0.2)
      : Math.min(950, 550 + distance * 0.18);
    const lists = [...document.querySelectorAll(".view.active .toc-list")].filter(
      (list) => list.offsetHeight,
    );
    const tracks = lists.map((list) => {
      const centers = rowCenters(list);
      const currentFill = parseFloat(list.style.getPropertyValue("--toc-fill"));
      return {
        list,
        centers,
        from: Number.isFinite(currentFill) ? currentFill : centers[0],
        to: centers[targetIndex],
      };
    });
    tracks.forEach(({ list }) => list.classList.add("is-traveling"));
    const currentLink = document.querySelector(".view.active [data-chapter-link].is-current");
    const fromIndex = Math.max(
      0,
      chapterHeadings.findIndex((heading) => heading.id === currentLink?.dataset.chapterLink),
    );

    /* Sine ease-in-out, not cubic: cubic's near-zero initial slope made
       the first ~200ms look like nothing was happening after the click.
       Sine reaches visible movement within a frame or two while keeping
       the same calm, soft arrival. */
    const easeInOut = (t) => (1 - Math.cos(Math.PI * t)) / 2;
    const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
    const interrupt = (event) => {
      if (event.type === "keydown" && !scrollKeys.includes(event.key)) return;
      stopTravel();
    };
    const interruptTypes = ["wheel", "touchmove", "keydown"];
    interruptTypes.forEach((type) =>
      window.addEventListener(type, interrupt, { passive: true, capture: true }),
    );

    if (!driveInnerScroll) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    const startedAt = performance.now();
    const step = (now) => {
      if (!travel) return;
      const t = Math.min(1, (now - startedAt) / duration);
      const eased = easeInOut(t);
      if (driveInnerScroll) {
        window.scrollTo({ top: startY + (targetY - startY) * eased, left: 0, behavior: "instant" });
      }

      const fills = new Map();
      let currentIndex = Math.round(fromIndex + (targetIndex - fromIndex) * eased);
      tracks.forEach((track) => {
        const fill = track.from + (track.to - track.from) * eased;
        fills.set(track.list, fill);
        const passed = track.centers.filter((center) =>
          track.to >= track.from ? center <= fill + 1 : center >= fill - 1,
        ).length;
        currentIndex =
          track.to >= track.from
            ? Math.max(0, passed - 1)
            : Math.min(chapterHeadings.length - 1, track.centers.length - passed);
      });
      paint(t >= 1 ? targetIndex : currentIndex, fills);

      if (t < 1) {
        travel.frame = requestAnimationFrame(step);
      } else {
        if (driveInnerScroll) {
          window.scrollTo({ top: targetY, left: 0, behavior: "instant" });
        }
        stopTravel(false);
        paint(targetIndex);
      }
    };

    travel = {
      targetId: target.id,
      frame: requestAnimationFrame(step),
      cleanup: () =>
        interruptTypes.forEach((type) =>
          window.removeEventListener(type, interrupt, { capture: true }),
        ),
    };
  }

  function moveToSection(id, smooth = false) {
    const target = document.getElementById(id);
    if (!target?.closest(".view.active") || !target.hasAttribute("data-chapter")) return false;
    /* Already traveling to this chapter (optimistic click start, then
       router/hashchange arriving with the same target): keep the
       in-flight animation instead of restarting it. */
    if (travel?.targetId === id) return true;

    stopTravel(false);
    document.querySelector(".view.active .toc-mobile")?.removeAttribute("open");
    const bar = document.querySelector(".view.active .topbar");
    const topOffset = bar?.getBoundingClientRect().height || 0;
    const maxY = innerScrollRange();
    const headingY = window.scrollY + target.getBoundingClientRect().top - topOffset - 24;
    const y = Math.min(Math.max(0, headingY), maxY);
    /* Travel distance for duration: when the inner window cannot reach the
       heading (full-height iframe), y clamps to 0 and would read as "no
       movement"; use the heading's offset within the document instead. */
    const distance =
      y > maxY - 4 && headingY > maxY + 4
        ? Math.abs(target.getBoundingClientRect().top - topOffset - 24)
        : Math.abs(y - window.scrollY);
    target.focus({ preventScroll: true });
    const canReach = headingY <= maxY + 4;
    if (smooth && !motionReduced() && distance > 4) {
      travelTo(target, y, distance, canReach);
    } else if (headingY > maxY + 4) {
      target.scrollIntoView({ behavior: "instant", block: "start" });
      paint(chapterHeadings.indexOf(target));
    } else {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      updatePosition();
    }
    return true;
  }

  return Object.freeze({ prepare, updateVisibility, updatePosition, moveToSection });
}

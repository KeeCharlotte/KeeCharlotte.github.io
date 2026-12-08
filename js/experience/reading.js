import { createElement, routeLink } from "./elements.js";

export function createReadingExperience() {
  let chapterHeadings = [];

  function updateVisibility() {
    const main = document.querySelector(".view.active main.reading-main");
    if (!main) return;
    const copy = main.querySelector(".reading-copy");
    const mobile = main.querySelector(".toc-mobile");
    const rail = main.querySelector(".toc-rail");
    if (!copy || !mobile || !rail) return;

    const readingHeight = copy.scrollHeight - (mobile.hidden ? 0 : mobile.offsetHeight);
    const needed = chapterHeadings.length >= 2 && readingHeight > window.innerHeight * 1.7;
    mobile.hidden = !needed;
    rail.hidden = !needed;
    main.classList.toggle("has-toc", needed);
  }

  function updatePosition() {
    if (!chapterHeadings.length) return;
    const bar = document.querySelector(".view.active .topbar");
    const limit = (bar?.getBoundingClientRect().height || 64) + 40;
    let current = chapterHeadings[0];

    for (const heading of chapterHeadings) {
      if (heading.getBoundingClientRect().top <= limit) current = heading;
    }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      current = chapterHeadings.at(-1);
    }

    document.querySelectorAll(".view.active [data-chapter-link]").forEach((link) => {
      if (link.dataset.chapterLink === current.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function makeTocList(info) {
    const list = createElement("ol", "toc-list");
    chapterHeadings.forEach((heading) => {
      const item = createElement("li");
      const label = heading.dataset.tocLabel || heading.textContent.trim();
      const link = routeLink(label, info.route + "?section=" + heading.id);
      link.dataset.chapterLink = heading.id;
      item.append(link);
      list.append(item);
    });
    return list;
  }

  function prepare(view, info) {
    chapterHeadings = [];
    const main = view.querySelector("main[data-reading-page]");
    if (!main) return;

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
      rail.append(createElement("p", "toc-heading", "ON THIS PAGE"), makeTocList(info));

      const mobile = createElement("details", "toc-mobile");
      mobile.append(createElement("summary", "", "On this page · 本頁章節"), makeTocList(info));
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

  function moveToSection(id, smooth = false) {
    const target = document.getElementById(id);
    if (!target?.closest(".view.active") || !target.hasAttribute("data-chapter")) return false;

    document.querySelector(".view.active .toc-mobile")?.removeAttribute("open");
    const bar = document.querySelector(".view.active .topbar");
    const topOffset = bar?.getBoundingClientRect().height || 0;
    const y = Math.max(0, window.scrollY + target.getBoundingClientRect().top - topOffset - 24);
    target.focus({ preventScroll: true });
    window.scrollTo({
      top: y,
      left: 0,
      behavior:
        smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant",
    });
    updatePosition();
    return true;
  }

  return Object.freeze({ prepare, updateVisibility, updatePosition, moveToSection });
}

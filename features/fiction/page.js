import "./data.js";
import { CategoryRegistry, ContentCatalog } from "../../shared/content-registry.js";
import { PageRegistry } from "../../js/page-registry.js";
import { activateView, byId, makeText, escapeHtml } from "../../shared/dom.js";

/* Fiction page rendering. Content is supplied by this feature's data.js module. */

function renderFictionDetailBody(work) {
  const body = document.getElementById("fictionDetailBody");
  body.replaceChildren();
  if (!work.detail) return;
  const detail = work.detail;
  const hero = document.createElement("section");
  hero.className = "fiction-hero-grid";
  const coverWrap = document.createElement("div");
  coverWrap.className = "fiction-cover-wrap";
  const cover = document.createElement("img");
  cover.className = "fiction-cover";
  cover.src = detail.cover;
  cover.alt = work.title + " cover";
  cover.loading = "eager";
  cover.decoding = "async";
  cover.width = 400;
  cover.height = 600;
  coverWrap.appendChild(cover);
  const overview = document.createElement("div");
  overview.className = "fiction-overview";
  const profileHead = document.createElement("div");
  profileHead.className = "fiction-profile-head";
  profileHead.append(
    makeText("p", "fiction-section-kicker", "Work profile · 作品名片"),
    makeText("span", "fiction-profile-period", work.period),
  );
  overview.appendChild(profileHead);
  const profile = document.createElement("div");
  profile.className = "fiction-profile";
  const authorRow = document.createElement("p");
  authorRow.className = "fiction-profile-row";
  authorRow.append(
    makeText("span", "fiction-profile-label-text", "作者："),
    makeText("span", "fiction-profile-author", "KeeCharlotte"),
  );
  const wordRow = document.createElement("p");
  wordRow.className = "fiction-profile-row";
  wordRow.append(
    makeText("span", "fiction-profile-label-text", "總字數："),
    makeText("strong", "fiction-profile-word-count", detail.wordCount + " 字"),
  );
  const profileTags = document.createElement("div");
  profileTags.className = "fiction-profile-tags";
  const tagLines = [detail.genres.slice(0, 2), detail.genres.slice(2)];
  tagLines.forEach((tags) => {
    const line = document.createElement("div");
    line.className = "fiction-profile-tag-line";
    tags.forEach((tag) => line.appendChild(makeText("span", "fiction-profile-tag", "#" + tag)));
    profileTags.appendChild(line);
  });
  profile.append(authorRow, wordRow, profileTags);
  overview.appendChild(profile);
  if (detail.thesisZh || detail.thesisEn) {
    const thesis = document.createElement("blockquote");
    thesis.className = "fiction-thesis";
    if (detail.thesisZh) thesis.appendChild(makeText("p", "fiction-thesis-zh", detail.thesisZh));
    if (detail.thesisEn) thesis.appendChild(makeText("p", "fiction-thesis-en", detail.thesisEn));
    overview.appendChild(thesis);
  }
  hero.append(coverWrap, overview);
  body.appendChild(hero);
  const synopsis = document.createElement("section");
  synopsis.className = "fiction-section";
  const synopsisHead = document.createElement("div");
  synopsisHead.className = "fiction-section-head";
  synopsisHead.append(makeText("h2", "", "簡介"), makeText("span", "", "Synopsis"));
  synopsis.append(synopsisHead, makeText("p", "fiction-synopsis", detail.synopsis));
  body.appendChild(synopsis);
  const characterSection = document.createElement("section");
  characterSection.className = "fiction-section";
  const characterHead = document.createElement("div");
  characterHead.className = "fiction-section-head";
  characterHead.append(makeText("h2", "", "角色介紹"), makeText("span", "", "In Their Own Words"));
  characterSection.appendChild(characterHead);
  const voices = document.createElement("div");
  voices.className = "fiction-character-voices";
  detail.characters.forEach((character, index) => {
    const voice = document.createElement("article");
    voice.className = "fiction-character-voice";
    const number = makeText("span", "fiction-character-index", String(index + 1).padStart(2, "0"));
    const content = document.createElement("div");
    const head = document.createElement("div");
    head.className = "fiction-character-head";
    head.append(
      makeText("h3", "fiction-character-name", character.name),
      makeText("span", "fiction-character-meta", character.meta),
    );
    content.append(head, makeText("p", "fiction-character-text", character.text));
    voice.append(number, content);
    voices.appendChild(voice);
  });
  characterSection.appendChild(voices);
  body.appendChild(characterSection);
  const excerpt = document.createElement("section");
  excerpt.className = "fiction-section";
  const excerptHead = document.createElement("div");
  excerptHead.className = "fiction-section-head";
  excerptHead.append(makeText("h2", "", "故事片段"), makeText("span", "", "Excerpt"));
  excerpt.append(excerptHead, document.createElement("div"));
  excerpt.lastChild.className = "fiction-empty";
  excerpt.dataset.readingExclude = "true";
  body.appendChild(excerpt);
  const full = document.createElement("section");
  full.className = "fiction-section";
  const fullHead = document.createElement("div");
  fullHead.className = "fiction-section-head";
  fullHead.append(makeText("h2", "", "看完整版"), makeText("span", "", "Full Version"));
  const fullLink = document.createElement("div");
  fullLink.className = "fiction-full-link";
  fullLink.append(
    makeText("span", "fiction-full-link-copy", ""),
    makeText("span", "fiction-full-link-value", "—"),
  );
  full.append(fullHead, fullLink);
  full.dataset.readingExclude = "true";
  body.appendChild(full);
}

function renderFictionDetail(work) {
  byId("fictionDetailPurpose").textContent = ContentCatalog.getMeta("fiction").detailPurpose;
  byId("fictionDetailPeriod").textContent = "Period · " + work.period;
  byId("fictionDetailTitle").textContent = work.title;
  byId("fictionDetailSubtitle").textContent = work.subtitle;
  renderFictionDetailBody(work);
}

function renderFictionIndex() {
  const data = ContentCatalog.getMeta("fiction");
  const entries = ContentCatalog.listEntries("fiction");
  byId("fictionPageEyebrow").textContent = data.eyebrow;
  byId("fictionPageTitle").textContent = data.title;
  byId("fictionIntroEn").textContent = data.introEn;
  byId("fictionIntroZh").textContent = data.introZh;
  byId("fictionWorksTitle").textContent = data.worksTitle;

  byId("fictionWorksList").innerHTML = entries
    .map((work) => {
      const completed = work.status === "Completed";
      const meta = [
        { label: "Start", value: work.start || "—" },
        { label: "Completion", value: work.completion || "—" },
        { label: "Writing Time", value: work.writingTime || "—" },
      ]
        .map(
          (item) =>
            '<span class="fiction-meta-item"><span class="fiction-meta-label">' +
            escapeHtml(item.label) +
            '</span><span class="fiction-meta-value">' +
            escapeHtml(item.value) +
            "</span></span>",
        )
        .join("");

      const route = "#ability/fiction/" + encodeURIComponent(work.slug);
      return (
        '<button class="fiction-work' +
        (completed ? " completed" : "") +
        '" type="button" data-route="' +
        escapeHtml(route) +
        '" data-add-arrow="true"' +
        ">" +
        '<span class="fiction-title"><span class="fiction-work-title">' +
        escapeHtml(work.title) +
        '</span><span class="fiction-title-en">' +
        escapeHtml(work.titleEn || work.subtitle || "") +
        '</span></span><span class="fiction-meta">' +
        meta +
        '</span><span class="fiction-status">' +
        escapeHtml(work.status || "") +
        "</span></button>"
      );
    })
    .join("");

  byId("fictionArchiveSummary").innerHTML =
    "<span>" +
    escapeHtml(entries.length + " works") +
    "</span><span>" +
    escapeHtml(data.summary.updated || "") +
    "</span>";
}

PageRegistry.register("fiction-index", () => {
  const category = CategoryRegistry.get("fiction");
  renderFictionIndex();
  activateView("fictionPage");
  document.title = category.title + " — KeeCharlotte";
});

PageRegistry.register("fiction-detail", (route) => {
  const category = CategoryRegistry.get("fiction");
  const work = ContentCatalog.getEntry(category.slug, route.entrySlug);
  if (!work) return PageRegistry.render({ type: "fiction-index" });
  renderFictionDetail(work);
  activateView("fictionDetailPage");
  document.title = work.title + " — KeeCharlotte";
});

PageRegistry.registerTemplate("fiction-index", "features/fiction/index.html");
PageRegistry.registerTemplate("fiction-detail", "features/fiction/detail.html");

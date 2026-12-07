import { ContentCatalog } from "../../shared/content-registry.js";

/* Fiction category data. */

export const fictionEntries = {
  "unreachable-sincerity": {
    "routeLabel": "無法觸及的真心",
    "title": "無法觸及的真心",
    "titleEn": "Unreachable Sincerity", "status": "Completed", "start": "Mar 2022", "completion": "Jun 2022", "writingTime": "4 Months", "ariaLabel": "無法觸及的真心, completed",
    "subtitle": "Unreachable Sincerity",
    "period": "Mar 2022 — Jun 2022",
    "detail": {
      "cover": "images/unreachable-sincerity-cover.png",
      "wordCount": "109,218",
      "genres": [
        "內心衝突",
        "心理描寫",
        "校園",
        "友情",
        "戀愛"
      ],
      "thesisZh": "有些事情，用說的就能輕易理解。\n但更多的是，就算通過言語也無法完全表達的情感。",
      "thesisEn": "Some things can be easily understood through words.\nBut many more are feelings that words can never fully express.",
      "synopsis": "明知這份關係終將截止，\n明知有人會因此而受傷，\n明知—\n錯了，我根本什麼都不知道。\n尋找著逃避的藉口，因為害怕改變而不斷說服自己。\n但總有一天，抉擇之時終將來臨。\n緊握著彼此的心意，遵循著各自的想法。\n過往的傷疤已被撫平，未來的晨曦即將到來。\n有些事情，用說的就能輕易理解。\n但更多的是，就算通過言語也無法完全表達的情感。",
      "characters": [
        {
          "name": "凡木悠 浩矢",
          "meta": "男 · 17歲",
          "text": "我只是一個平凡普通的高中生，喜歡喝奶茶。\n\n沒有朋友。朋友什麼的，都只是生存的手段罷了。\n\n等到某天毫無利益之時，會被毫不猶豫地拋棄。\n\n成績中下，體能中下，外貌中下。\n\n當個不起眼的石頭也不錯。\n\n但是...上天似乎不打算讓我安穩度過高中..."
        },
        {
          "name": "流星碧 結衣",
          "meta": "女 · 17歲",
          "text": "嗨嗨! 大家好啊~ 我是結衣!\n\n我喜歡...巧克力棒! 對，巧克力棒最棒了!\n\n淺野是我最好的朋友。\n\n我平常喜歡跟朋友出去玩，吃好吃的~\n\n別看我這樣，其實我功課挺好的喔~! 哈哈哈!\n\n好期待高中生活!"
        },
        {
          "name": "鬱香雪 淺野",
          "meta": "女 · 17歲",
          "text": "...我是淺野。\n\n跟我扯上關係的人下場通常都不太好。\n\n但無所謂，反正我也習慣了。\n\n我最討厭表裡不一的人。\n\n掛著噁心的笑容，背地裡卻在批評、嘲笑。\n\n至少，討厭一個人就該有討厭的樣子。\n\n不需要裝得多親近，也不需要假裝關心。\n\n我反而比較喜歡那種人。"
        }
      ]
    }
  },
  "interference-of-fate-and-time": {
    "routeLabel": "時空干涉",
    "title": "時空干涉",
    "titleEn": "Interference of Fate and Time", "status": "Unfinished", "start": "Jun 2022", "completion": "—", "writingTime": "—", "ariaLabel": "時空干涉, unfinished",
    "subtitle": "Interference of Fate and Time",
    "period": "Jun 2022"
  },
  "universe-no-99": {
    "routeLabel": "九十九號宇宙",
    "title": "九十九號宇宙",
    "titleEn": "Universe No. 99", "status": "Unfinished", "start": "—", "completion": "—", "writingTime": "—", "ariaLabel": "九十九號宇宙, unfinished",
    "subtitle": "Universe No. 99",
    "period": "—"
  }
};

export const fictionPageData = {
  "eyebrow": "Ability · Fiction",
  "title": "Fiction",
  "introEn": "A record of my fiction writing, documenting both completed stories and works in progress.",
  "introZh": "這裡紀錄獨自撰寫的小說，包含已完成及尚未完成。",
  "worksTitle": "Works",

  "summary": {

    "updated": "Last updated · Aug 2026"
  },
  "detailPurpose": "Purpose: Just for fun."
};

function validateFictionMeta(meta) {
  for (const key of ["eyebrow", "title", "introEn", "introZh", "worksTitle", "detailPurpose"]) {
    if (typeof meta[key] !== "string" || !meta[key].trim()) throw new TypeError("Fiction metadata." + key + " is required");
  }
  if (typeof meta.summary?.updated !== "string" || !meta.summary.updated.trim()) {
    throw new TypeError("Fiction metadata.summary.updated is required");
  }
}

function validateFictionEntry(entry, slug) {
  for (const key of ["title", "titleEn", "subtitle", "status", "period"]) {
    if (typeof entry[key] !== "string" || !entry[key].trim()) throw new TypeError("Fiction " + slug + " requires " + key);
  }
  if (entry.detail) {
    const detail = entry.detail;
    if (!detail.cover || !detail.wordCount || !detail.synopsis || !Array.isArray(detail.genres) || !detail.genres.length || detail.genres.some((genre) => typeof genre !== "string" || !genre.trim()) || !Array.isArray(detail.characters) || !detail.characters.length) {
      throw new TypeError("Fiction " + slug + " has an incomplete detail record");
    }
    if (detail.characters.some((person) => !person.name || !person.meta || !person.text)) {
      throw new TypeError("Fiction " + slug + " contains an incomplete character record");
    }
  }
}

ContentCatalog.register("fiction", { meta: fictionPageData, entries: fictionEntries, order: ["unreachable-sincerity", "interference-of-fate-and-time", "universe-no-99"], validateEntry: validateFictionEntry, validateMeta: validateFictionMeta });

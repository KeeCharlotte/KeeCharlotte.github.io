import { ContentCatalog } from "../../shared/content-registry.js";

/* Discipline category data. */

export const disciplinePageData = {
  eyebrow: "Ability · Discipline",
  title: "Discipline",
  introEn: "A record of the daily routine that has been put into practice.",
  introZh: "這裡紀錄目前已實施的作息規劃。",
  periodsTitle: "Practice Periods",
  summary: {
    updated: "Last updated · Aug 2026",
  },
};

export const disciplineEntries = {
  "2022-08-2022-11": {
    routeLabel: "High School · Second Year",
    date: "2022/08 — 2022/11",
    context: "High School · Second Year",
    detail: {
      purpose: "Purpose: Just for fun.",
      period: "Period · Aug 2022 — Nov 2022",
      title: "High School · Second Year",
      subtitle: "A Four-Month Routine Adjustment",
      routineTitle: "Routine",
      routineTitleZh: "作息表",
      routine: [
        {
          time: "21:00",
          title: "Sleep",
          titleZh: "入睡",
        },
        {
          time: "05:00",
          title: "Wake",
          titleZh: "刷牙洗臉",
        },
        {
          time: "05:10",
          title: "Meditation",
          titleZh: "20 分鐘冥想",
        },
        {
          time: "05:30",
          title: "Running",
          titleZh: "30 分鐘跑步",
        },
        {
          time: "06:00",
          title: "Cold Shower",
          titleZh: "15 分鐘沖冷水澡",
        },
        {
          time: "06:15",
          title: "Deep Work",
          titleZh: "早餐 / 擬定當日待辦 / 晨間高強度讀書",
        },
      ],
      transformationTitle: "Transformation",
      transformationTitleZh: "轉化",
      transformations: [
        {
          title: "Mental & Emotional State",
          titleZh: "精神與情緒狀態",
          primaryEn:
            "Greater alertness and motivation were noticeable after waking. Overall outlook became more optimistic, with a stronger tendency to feel satisfied with everyday life. Emotional responses also became calmer, with substantially lower levels of stress, anger, nervousness, and fear. Positive details in the surrounding environment became easier to notice. A stronger sense of control and direction in daily life also developed, while the perception of continued improvement contributed to greater self-confidence.",
          secondaryZh:
            "起床後比較有精神、有動力做事，心態轉變為更加樂觀，更容易滿足，心情變得非常平靜，不論是壓力、生氣、緊張、害怕的程度都大幅減少，並且更容易發現日常生活周遭的美好。擁有生活掌控感及目標感，能夠感受到自己正在變好而提升自信心。",
        },
        {
          title: "Physical & Energy",
          titleZh: "生理與精力狀態",
          primaryEn:
            "Sleepiness began to occur naturally at around 8:30 p.m. each day. Energy remained relatively stable throughout the rest of the day, with daytime drowsiness becoming uncommon. Both physical stamina and overall energy levels showed a noticeable improvement.",
          secondaryZh:
            "每天到約晚上八點半就會自動想睡覺，其餘時間都有精力，不會輕易想睡，體能、精力都有感受到提升。",
        },
        {
          title: "Cognitive Output & Focus",
          titleZh: "專注與學習產出",
          primaryEn:
            "Sustained attention improved noticeably, allowing longer periods of focus on a single task. Difficult tasks also became easier to initiate, substantially reducing the previous tendency to procrastinate. Earlier waking created a greater sense of available time during the day, making it easier to begin activities that required longer uninterrupted periods.",
          secondaryZh:
            "專注力明顯提升，能夠持續一段時間專注在一件事情上，並且可以輕易開始做困難的事，大幅改善之前的拖延習慣。由於早上很早起，也覺得時間變多了，能夠更容易開始做需要大量時間的事情。",
        },
      ],
      outcome: {
        ariaLabel: "Outcome summary",
        items: ["Status · Achieved", "Duration · ~120 Days", "Period · 2022/08 ~ 2022/11"],
      },
    },
  },
};

function validateDisciplineMeta(meta) {
  for (const key of ["eyebrow", "title", "introEn", "introZh", "periodsTitle"]) {
    if (typeof meta[key] !== "string" || !meta[key].trim())
      throw new TypeError("Discipline metadata." + key + " is required");
  }
  if (typeof meta.summary?.updated !== "string" || !meta.summary.updated.trim()) {
    throw new TypeError("Discipline metadata.summary.updated is required");
  }
}

function validateDisciplineEntry(entry, slug) {
  const detail = entry.detail;
  if (!entry.date || !entry.context || !detail)
    throw new TypeError("Discipline " + slug + " requires date, context and detail");
  for (const key of [
    "purpose",
    "period",
    "title",
    "subtitle",
    "routineTitle",
    "routineTitleZh",
    "transformationTitle",
    "transformationTitleZh",
  ]) {
    if (typeof detail[key] !== "string" || !detail[key].trim())
      throw new TypeError("Discipline " + slug + " requires detail." + key);
  }
  if (
    !Array.isArray(detail.routine) ||
    !detail.routine.length ||
    detail.routine.some((item) => !item.time || !item.title || !item.titleZh)
  ) {
    throw new TypeError("Discipline " + slug + " has an incomplete routine");
  }
  if (
    !Array.isArray(detail.transformations) ||
    !detail.transformations.length ||
    detail.transformations.some((item) => !item.title || !item.primaryEn || !item.secondaryZh)
  ) {
    throw new TypeError("Discipline " + slug + " has incomplete transformation records");
  }
  if (
    !detail.outcome ||
    !detail.outcome.ariaLabel ||
    !Array.isArray(detail.outcome.items) ||
    !detail.outcome.items.length ||
    detail.outcome.items.some((item) => typeof item !== "string" || !item.trim())
  ) {
    throw new TypeError("Discipline " + slug + " requires outcome items");
  }
}

ContentCatalog.register("discipline", {
  meta: disciplinePageData,
  entries: disciplineEntries,
  order: ["2022-08-2022-11"],
  validateEntry: validateDisciplineEntry,
  validateMeta: validateDisciplineMeta,
});

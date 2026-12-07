import { ContentCatalog } from "../../../shared/content-registry.js";

/* Games category data. */

export const gameEntries = {
  "civilization-rebuilt":
  {
    "routeLabel": "Civilization Rebuilt",
    "name": "Civilization Rebuilt",
    "descriptionEn": "A game project about the gap between knowing how civilization works and making it work with your own hands.",
    "descriptionZh": "文明重建源於一個問題：離開現代便利之後，知道文明如何運作的人，真的能從自然材料重新做出來嗎？我希望玩家透過觀察、嘗試與修正，理解工具與生活能力如何逐步形成。",
    "start": "May 2026",
    "status": "First-person game project",
    "technology": "Unity · C# · URP · Blender",
    "github": "https://github.com/KeeCharlotte/Civilization-Rebuilt-Portfolio",
    "nameZh": "文明重建",
    "summaryEn": "A first-person game project about rebuilding civilization through observation and experimentation.",
    "summaryZh": "從自然材料出發，透過觀察、試驗與推理，探索文明如何被建立。",
    "technologyGroups": [
      {
        "label": "Game Engine",
        "value": "Unity"
      },
      {
        "label": "Programming",
        "value": "C#"
      },
      {
        "label": "Rendering",
        "value": "Universal Render Pipeline (URP)"
      },
      {
        "label": "3D Assets",
        "value": "Blender"
      }
    ],
    "overview": {
      "focusTitle": "Design philosophy · 核心理念",
      "highlights": [
        {
          "title": "讓玩家創造文明，而不只是使用文明",
          "text": "我把材料、環境與身體能力視為問題的條件；設計重點不是背熟配方，而是讓玩家理解某種做法為什麼成立。"
        },
        {
          "title": "簡化操作，不代替判斷",
          "text": "拿什麼、放哪裡、如何安排仍由玩家決定。角色可以協調日常動作，但操作上的協助不應替玩家完成材料與位置的取捨。"
        },
        {
          "title": "從偶然成功，走向可靠能力",
          "text": "一次做成不等於真正掌握。我關心玩家如何比較結果、修正假設，再把方法變成能重複使用的能力。"
        }
      ],
      "progress": {
        "heading": "A design lesson · 一次設計反思",
        "items": [
          {
            "title": "困難不一定等於深度",
            "text": "試玩時，拿取不順與持物抖動讓我重新區分兩種困難：一種來自材料與環境，一種只是操作沒有可靠回應。前者可以是玩法，後者需要被檢查，不能用「自由度」替它辯護。"
          }
        ]
      },
      "example": {
        "heading": "Design scenario · 設計情境",
        "title": "第一次面對寒冷",
        "text": "玩家需要決定先登高觀察地勢，還是搬運材料、安排停留的位置。探索可能增加資訊，也會消耗準備時間；眼前方便的位置，也未必適合休息。我想保留的是這種條件與代價之間的比較，而不是只有一條正確路線。",
        "note": "這個情境說明遊戲想呈現的選擇，不是固定攻略，也不代表列出的體驗已全面實作或驗收。"
      },
      "role": [
        "我負責遊戲方向、世界與玩法取捨，從研究和實際操作中提出問題，再決定哪些差異值得成為玩家需要理解的條件。",
        "AI 協助研究整理、程式實作、素材製作工具與文件。我把方向決策、人工感受與自動檢查分開看待；程式能執行，不等於遊戲已讓人理解或願意繼續探索。"
      ],
      "more": "這裡保留創作動機、設計理念與個人反思；研究、製作紀錄與實作範圍集中於公開作品集，並與設計目標分開說明。"
    },
    "sourceLabel": "Explore the project · 深入了解專案"
  }
};

function validateGameEntry(entry, slug) {
  if (!entry.name || !entry.descriptionEn || !entry.descriptionZh || !entry.status ||
      !entry.start || !entry.technology || !String(entry.github || "").startsWith("https://")) {
    throw new TypeError("Game project " + slug + " is incomplete or has an invalid source URL");
  }
  if (entry.technologyGroups && entry.technologyGroups.some((item) => !item.label || !item.value)) {
    throw new TypeError("Game project " + slug + " has an invalid technology group");
  }
}

ContentCatalog.register("games", { meta: { introEn: "Game projects exploring observation, materials, and the choices behind play.", introZh: "記錄遊戲創作中的問題、理念與設計取捨。" }, entries: gameEntries, order: ["civilization-rebuilt"], validateEntry: validateGameEntry });

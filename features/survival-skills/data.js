import { ContentCatalog } from "../../shared/content-registry.js";

/* Survival Skills category data. */

export const survivalAssessmentNodes = {
  threats: {
    routeLabel: "Immediate Threats",
    num: "01.1",
    titleEn: "Immediate Threats",
    titleZh: "立即危險",
    introEn:
      "Identify hazards that can cause serious harm before slower-developing survival problems become critical.",
    sections: [
      {
        title: "先確認目前位置是否安全",
        items: [
          "觀察是否存在正在發生或快速接近的危險，例如火與濃煙、急流或快速上漲的水、雷擊暴露、落石、倒木、懸崖、不穩定地面等。",
          "注意足以在短時間內造成嚴重傷害的動物或其他移動威脅。",
          "如果寒冷、炎熱或其他暴露已經快速影響意識、行動或身體功能，也必須視為迫切問題。",
        ],
      },
      {
        title: "判斷是否必須立刻移動",
        items: [
          "如果目前位置本身正在造成直接生命威脅，先移到較安全的位置，再繼續其他評估。",
          "移動前仍要快速確認路徑本身是否會帶來新的危險；逃離一個威脅不代表任何方向都安全。",
          "若沒有立即威脅，不要因為緊張而把不確定性變成新的風險，例如毫無方向地快速移動。",
        ],
      },
      {
        title: "重新評估",
        text: "離開危險位置後要重新觀察環境與身體狀況。一次判斷安全，不代表之後仍然安全；火勢、水位、天候、動物位置與自身能力都可能改變。",
      },
    ],
    principle:
      "先處理能在最短時間內造成死亡或嚴重失能的威脅；但『立即危險』指的是迫近的實際風險，不是把所有可能發生的事情都當成最高優先。",
  },
  body: {
    routeLabel: "Physical Condition",
    num: "01.2",
    titleEn: "Physical Condition",
    titleZh: "身體狀況",
    introEn: "Check what your body can safely do before choosing a plan.",
    sections: [
      {
        title: "先找可能危及生命的問題",
        items: [
          "確認自己的意識是否清楚，能不能理解環境並做出連貫判斷。",
          "注意呼吸是否明顯困難，以及是否存在大量、持續且難以控制的出血。",
          "若有嚴重外傷、劇烈疼痛或明顯失去肢體功能，後續移動、取水與搭建庇護的計畫都必須重新估算。",
        ],
      },
      {
        title: "確認實際行動能力",
        items: [
          "測試自己能否安全站立、行走、抓握與協調動作，而不是只以『感覺還可以』判斷。",
          "觀察是否有持續發抖、動作變笨拙、異常疲倦、頭暈、意識改變或其他冷熱壓力跡象。",
          "口渴、疲勞與疼痛都會影響判斷與行動；應持續比較症狀是否正在惡化。",
        ],
      },
      {
        title: "讓計畫符合身體能力",
        text: "同一條路、同一個水源或同一個庇護位置，對健康的人與受傷、失溫或極度疲勞的人並不是同一個距離。計畫必須以當下真正能安全完成的行動為基準。",
      },
    ],
    principle:
      "先處理危及生命的身體問題，再用剩餘能力規劃後續行動；不要假設自己仍具有受傷前的速度、力量與判斷品質。",
  },
  environment: {
    routeLabel: "Environment",
    num: "01.3",
    titleEn: "Environment",
    titleZh: "環境條件",
    introEn: "Read the combination of weather, exposure, terrain, and change over time.",
    sections: [
      {
        title: "不要只看單一氣溫",
        items: [
          "氣溫只是其中一個變數；風、身體是否潮濕、降雨或降雪、日照與陰影會共同影響人體的熱量得失。",
          "相同氣溫下，乾燥無風與全身濕透又有強風，對人體造成的壓力可以完全不同。",
          "炎熱環境也要同時觀察日照、遮陰、濕度與活動強度，而不是只看溫度數字。",
        ],
      },
      {
        title: "讀地形與天候變化",
        items: [
          "觀察坡度、鬆動地面、水道、植被、天然遮蔽與可能的落石或積水區。",
          "注意雲層、風勢、降水、雷聲、氣溫趨勢與其他能表示天候正在改變的跡象。",
          "現在可以忍受的環境，不代表幾小時後仍可忍受；天黑、下雨、起風或身體變濕都可能改變優先順序。",
        ],
      },
      {
        title: "尋找環境同時提供的保護",
        text: "環境不只有威脅，也可能提供陰影、擋風處、天然庇護、乾燥地面或其他保護。評估時要同時看到風險與可利用條件。",
      },
    ],
    principle:
      "判斷的是『環境對人體造成的綜合壓力以及它正在如何變化』，而不是把某一個天氣數值直接等同於安全或危險。",
  },
  location: {
    routeLabel: "Location & Time",
    num: "01.4",
    titleEn: "Location & Time",
    titleZh: "位置與時間",
    introEn: "Understand your position relative to terrain, direction, and remaining usable time.",
    sections: [
      {
        title: "建立周遭空間基準",
        items: [
          "觀察太陽位置、陰影、坡向、水流方向、稜線、谷地、海岸或其他穩定自然地標，建立對周遭地形的方向感。",
          "辨認水源、遮蔽處、材料來源、危險區域與可通行地形彼此之間的位置關係，而不是只記住單一地點。",
          "把確定觀察到的地形資訊與推測分開，並在移動後持續更新對周遭環境的空間模型。",
        ],
      },
      {
        title: "評估移動的目的與回返成本",
        items: [
          "移動前先確認目的：要取得什麼、解決什麼問題，以及是否有更近或代價更低的選項。",
          "利用自然地標維持方向與路徑關係，避免移動後失去水源、庇護位置或重要材料的位置資訊。",
          "把坡度、地表、距離、體力消耗與回程需求一起計算；到達目的地不代表仍有能力安全回到需要使用資源的位置。",
        ],
      },
      {
        title: "把時間放進決策",
        items: [
          "估計剩餘日照，並觀察天候與氣溫是否會在短時間內明顯改變。",
          "需要移動、找材料、取水或搭建庇護的工作都會消耗日照與體力；不能把時間視為無限資源。",
          "同一項行動在白天、黃昏、夜間或天候即將改變時可能具有完全不同的成本與風險。",
        ],
      },
    ],
    principle:
      "位置資訊的價值在於支援行動、資源利用與安全回返，而不只是回答『我在哪裡』。每次移動都應知道方向、目的、成本與剩餘可用時間，並持續更新對周遭地形的空間模型。",
  },
  resources: {
    routeLabel: "Available Resources",
    num: "01.5",
    titleEn: "Available Resources",
    titleZh: "可用資源",
    introEn:
      "Identify usable water sources, terrain features, natural shelter, and materials around you.",
    sections: [
      {
        title: "資源不只等於可以撿進背包的物品",
        items: [
          "天然遮蔽、陰影、岩壁、倒木、乾燥地面與擋風地形本身就可能具有生存價值。",
          "木材、石頭、植物纖維與其他材料的價值取決於當下需要解決的問題，以及取得與加工的成本。",
          "水流、動物足跡、裸露岩層、植被分布與地形變化，也能提供水源、材料、方向與環境條件的線索。",
        ],
      },
      {
        title: "先觀察，再決定是否取得",
        items: [
          "看到水源不代表可以直接飲用；外觀清澈也不能證明沒有微生物或其他污染。",
          "距離很遠的資源可能需要付出大量體力、時間與熱量，途中也可能暴露在新的地形或天候風險中。",
          "取得一項資源前要問：它能解決哪個目前問題？取得成本是多少？使用它會不會創造新的風險？",
        ],
      },
      {
        title: "盤點可以轉換成能力的東西",
        text: "在沒有裝備時，關鍵不是尋找特定現代用品，而是辨認周遭物質與地形能提供的功能，例如遮蔽、隔熱、盛裝、切削、固定、燃料或照明。",
      },
    ],
    principle: "資源的價值不是固定的。它取決於當前威脅、距離、品質、取得成本與使用後的副作用。",
  },
  priority: {
    routeLabel: "Priority Assessment",
    num: "01.6",
    titleEn: "Priority Assessment",
    titleZh: "判斷目前最大威脅",
    introEn: "Combine the five assessments and decide what deserves attention first.",
    sections: [
      {
        title: "比較問題的時間尺度",
        items: [
          "哪一個威脅最可能在最短時間內造成死亡或嚴重失能？",
          "哪一個問題已經開始降低你處理其他問題的能力，例如失血、失溫、熱疾病、嚴重受傷或意識惡化？",
          "哪些問題雖然重要，但目前仍有較長的安全處理時間？",
        ],
      },
      {
        title: "比較行動的代價與可逆性",
        items: [
          "某個行動會消耗多少體力、日照、材料與水分？",
          "如果判斷錯誤，能否容易回到原本狀態，還是會永久離開已知位置、失去資源或讓身體狀況惡化？",
          "解決一個問題是否會惡化另一個問題，例如為了找水長距離移動，卻同時增加失溫或迷失風險？",
        ],
      },
      {
        title: "行動後重新評估",
        text: "優先順序不是一次決定後永遠不變。立即危險、環境、身體、位置與資源都會改變，因此完成重要行動或情況明顯變化後，要重新跑一次評估。",
      },
    ],
    principle:
      "沒有固定的『永遠先火、再水、再食物』順序。合理的第一步取決於當下哪一個問題最可能造成近期生命或能力損失，以及你能採取什麼代價最低且有效的行動。",
  },
};

export const survivalPageData = {
  eyebrow: "Ability · Survival Skills",
  title: "Survival Skills",
  introEn: "A record of the wilderness survival knowledge I am currently learning.",
  introZh: "這裡紀錄目前學習到的荒野求生知識。",
  treeTitle: "Knowledge Tree",
  treeSubtitle: "Major categories",
  majorCategories: [
    {
      slug: "situation-assessment",
      num: "01",
      titleEn: "Situation Assessment",
      titleZh: "情境評估",
    },
  ],
  category: {
    slug: "situation-assessment",
    kicker: "Survival Skills · 01",
    titleEn: "Situation Assessment",
    titleZh: "情境評估",
    intro: "Assess the situation before deciding what to do next.",
    subtopicTitle: "Subtopic Tree",
    subtopicSubtitle: "Select a topic to study",
    rootNode: {
      slug: "situation-assessment",
      num: "01",
      titleEn: "Situation Assessment",
      titleZh: "情境評估",
    },
    priorityNodeSlug: "priority",
    referencesTitle: "References",
    references: [
      {
        url: "https://www.redcross.org/take-a-class/first-aid/performing-first-aid/first-aid-steps",
        id: "R1",
        title: "American Red Cross · First Aid Steps",
        meta: "現場安全、反應狀態、呼吸與危及生命的出血評估。",
      },
      {
        url: "https://armypubs.army.mil/epubs/DR_pubs/DR_a/pdf/web/ARN12086_ATP%203-50x21%20FINAL%20WEB%202.pdf",
        id: "R2",
        title: "U.S. Department of the Army · ATP 3-50.21 Survival",
        meta: "生存心理、生存醫療、水、食物、庇護、火、工具與導航等基礎生存技能。",
      },
      {
        url: "https://www.nps.gov/articles/10essentials.htm",
        id: "R3",
        title: "U.S. National Park Service · Ten Essentials",
        meta: "導航、急救、水分、緊急庇護與天候暴露等野外基本風險。",
      },
      {
        url: "https://www.wms.org/WMS/Research/WEM/Clinical-Practice-Guidelines.aspx",
        id: "R4",
        title: "Wilderness Medical Society · Clinical Practice Guidelines",
        meta: "WMS 現行官方 CPG 索引，集中列出各主題的現行與歷年更新指引。",
      },
      {
        url: "https://wms.org/magazine/Core-Columns/WMS%20CPG%20Summaries.aspx",
        id: "R5",
        title: "Wilderness Medical Society · Accidental Hypothermia",
        meta: "WMS 現行 CPG 摘要入口收錄失溫評估與處置；官方 CPG 索引目前仍將 Hypothermia 列為 2019 guideline。",
      },
    ],
    disclaimer:
      "本區為學習紀錄，不取代合格急救或野外醫學訓練；涉及醫療與生存安全的內容會隨較新的高品質證據更新。",
  },
};

function validateSurvivalMeta(meta) {
  for (const key of ["eyebrow", "title", "introEn", "introZh", "treeTitle", "treeSubtitle"]) {
    if (typeof meta[key] !== "string" || !meta[key].trim())
      throw new TypeError("Survival Skills metadata." + key + " is required");
  }
  if (
    !Array.isArray(meta.majorCategories) ||
    !meta.majorCategories.length ||
    meta.majorCategories.some((item) => !item.slug || !item.num || !item.titleEn || !item.titleZh)
  ) {
    throw new TypeError("Survival Skills metadata.majorCategories is incomplete");
  }
}

function validateSurvivalSection(section, slug) {
  const data = section.data;
  if (
    !data ||
    !data.rootNode ||
    !data.priorityNodeSlug ||
    !Array.isArray(data.references) ||
    !data.references.length ||
    !data.disclaimer
  ) {
    throw new TypeError("Survival Skills section " + slug + " is incomplete");
  }
  for (const key of [
    "kicker",
    "titleEn",
    "titleZh",
    "intro",
    "subtopicTitle",
    "subtopicSubtitle",
    "referencesTitle",
  ]) {
    if (typeof data[key] !== "string" || !data[key].trim())
      throw new TypeError("Survival Skills section " + slug + " requires " + key);
  }
  if (
    !data.rootNode.slug ||
    !data.rootNode.num ||
    !data.rootNode.titleEn ||
    !data.rootNode.titleZh ||
    !section.entries ||
    !Object.prototype.hasOwnProperty.call(section.entries, data.priorityNodeSlug)
  ) {
    throw new TypeError(
      "Survival Skills section " + slug + " has an invalid root or priority node",
    );
  }
  if (
    data.references.some(
      (item) =>
        !String(item.url || "").startsWith("https://") || !item.id || !item.title || !item.meta,
    )
  ) {
    throw new TypeError("Survival Skills section " + slug + " contains an invalid reference");
  }
}

function validateSurvivalEntry(entry, slug) {
  if (
    !entry.num ||
    !entry.titleEn ||
    !entry.titleZh ||
    !entry.introEn ||
    !Array.isArray(entry.sections) ||
    !entry.sections.length ||
    !entry.principle
  ) {
    throw new TypeError("Survival Skills entry " + slug + " is incomplete");
  }
  if (
    entry.sections.some(
      (section) =>
        !section.title ||
        (section.text !== undefined &&
          (typeof section.text !== "string" || !section.text.trim())) ||
        (section.items !== undefined &&
          (!Array.isArray(section.items) ||
            !section.items.length ||
            section.items.some((item) => typeof item !== "string" || !item.trim()))),
    )
  ) {
    throw new TypeError("Survival Skills entry " + slug + " has an invalid content section");
  }
}

ContentCatalog.register("survival-skills", {
  meta: survivalPageData,
  sections: {
    "situation-assessment": {
      routeLabel: "Situation Assessment",
      title: "Situation Assessment",
      titleZh: "情境評估",
      data: survivalPageData.category,
      entries: survivalAssessmentNodes,
      order: ["threats", "body", "environment", "location", "resources", "priority"],
    },
  },
  validateMeta: validateSurvivalMeta,
  validateSection: validateSurvivalSection,
  validateSectionEntry: validateSurvivalEntry,
});

import { ContentCatalog } from "../../../shared/content-registry.js";

/* Software category data. */

export const softwareEntries = {
  "ledgertrail":
  {
    "routeLabel": "LedgerTrail",
    "name": "LedgerTrail",
    "descriptionEn": "An accounting systems project about making financial decisions understandable and traceable.",
    "descriptionZh": "帳跡是我從會計背景出發的資訊系統專案。我關心的不只是如何產生分錄，而是人如何理解數字的依據、檢查處理過程，並在出錯時保留可追溯的更正。",
    "start": "Feb 2026",
    "status": "Accounting systems project",
    "technology": "Python / Flask · PostgreSQL · HTML / CSS / JavaScript · Docker",
    "github": "https://github.com/KeeCharlotte/LedgerTrail-Portfolio",
    "engineeringName": "AAAS-TW / AAAS",
    "summaryEn": "Exploring the evidence, judgment, and responsibility behind accounting decisions.",
    "summaryZh": "從會計問題出發，探索數字背後的來源、判斷與責任。",
    "technologyGroups": [
      {
        "label": "Backend",
        "value": "Python · Flask"
      },
      {
        "label": "Database",
        "value": "PostgreSQL"
      },
      {
        "label": "Frontend",
        "value": "HTML · CSS · JavaScript"
      },
      {
        "label": "Environment",
        "value": "Docker"
      }
    ],
    "overview": {
      "scope": {
        "heading": "Why this project · 專案緣起",
        "items": [
          {
            "title": "數字之外，還需要看見依據",
            "text": "一筆帳務的意義不只在金額，也在原始資料、處理理由與責任分工。我把這些關係當成系統設計的起點，而不是等到查帳時才補上說明。"
          },
          {
            "title": "把會計問題轉成系統問題",
            "text": "我以會計師／記帳士與中小企業的工作情境為背景，思考哪些工作可以交給系統協助，哪些判斷仍需要人負責。"
          }
        ]
      },
      "workflowTitle": "A design lens · 如何看待會計流程",
      "workflowIntro": "我用以下問題整理流程與控制需求；它們是設計思路，不是功能完成清單。",
      "workflow": [
        {
          "title": "來源：這個數字從哪裡來？",
          "text": "先保留原件與使用脈絡，再談自動化；資料被帶入，不代表內容已經正確。"
        },
        {
          "title": "判斷：為什麼這樣處理？",
          "text": "把輸入事實、政策與專業判斷分開，讓建議有依據，也容許被質疑與退回。"
        },
        {
          "title": "責任：誰可以決定與執行？",
          "text": "區分準備、覆核與核准的責任，不把看得到資料當成有權改帳。"
        },
        {
          "title": "更正：出錯之後怎麼交代？",
          "text": "保留原來發生的事與後續修改，使新結果能被理解，而不是把舊錯誤直接抹去。"
        }
      ],
      "cases": {
        "heading": "Design choices · 代表性取捨",
        "items": [
          {
            "title": "自動化與專業判斷分工",
            "text": "我選擇讓 AI 協助整理與提出建議，而不是把生成結果視為會計結論。效率必須和可檢查、可退回及責任分工一起考慮。"
          },
          {
            "title": "保留錯誤，而不是只留下成功",
            "text": "面對被拒絕或出錯的案例，我要求先辨認原因、保存前後脈絡，再決定修改哪一層；不以放寬規則讓畫面看起來順利。"
          }
        ]
      },
      "progress": {
        "heading": "What I learned · 留下的思考",
        "items": [
          {
            "title": "單一步驟正確，不代表整個流程成立",
            "text": "來源、權限、覆核、更正與期間會互相影響。這個專案讓我把注意力從單一功能，移到規則之間的關係。"
          },
          {
            "title": "證據需要說明它能證明什麼",
            "text": "借貸平衡、資料完整與測試成功，各自回答不同問題；它們不能單獨證明交易真實、判斷適切或實際使用成效。"
          }
        ]
      },
      "example": {
        "heading": "A project experience · 一段開發經驗",
        "title": "測試之外，親自操作仍會提出新問題",
        "text": "一次合成資料的人工操作中，我選用了與發票內容不一致的認列證據，流程仍接受核准與過帳。我提出這個反例，再由 AI 協助唯讀核對與保存結果。這讓我更重視：按下核准與留下紀錄，不等於內容已被正確理解。",
        "note": "這是對一次開發經驗的回顧，不是對後續版本的缺陷狀態或完整系統正確性作判定。"
      },
      "role": [
        "我負責從會計問題界定需求、選擇範圍與取捨、提出驗收要求，並透過操作與結果核對檢查自己的假設。需求調整與錯誤案例，也是我在專案中的工作成果。",
        "我使用 AI 協助程式實作、研究整理、測試與文件；個人判斷、親自操作和 AI 執行的工作分開記錄，不把整套程式或全部驗證歸為我獨力完成。"
      ],
      "more": "這裡記錄專案的問題意識、設計取捨與個人經驗；實作、測試及適用限制由公開作品集承接，不以本頁介紹判定可部署或正式使用。"
    },
    "sourceLabel": "Explore the project · 深入了解專案"
  }
};

function validateSoftwareEntry(entry, slug) {
  if (!entry.name || !entry.descriptionEn || !entry.descriptionZh || !entry.status ||
      !entry.start || !entry.technology || !String(entry.github || "").startsWith("https://")) {
    throw new TypeError("Software project " + slug + " is incomplete or has an invalid source URL");
  }
  if (entry.technologyGroups && entry.technologyGroups.some((item) => !item.label || !item.value)) {
    throw new TypeError("Software project " + slug + " has an invalid technology group");
  }
}

ContentCatalog.register("software", { meta: { introEn: "Software projects exploring accounting, information systems, and traceable decisions.", introZh: "記錄從會計與資訊系統問題出發的專案與思考。" }, entries: softwareEntries, order: ["ledgertrail"], validateEntry: validateSoftwareEntry });

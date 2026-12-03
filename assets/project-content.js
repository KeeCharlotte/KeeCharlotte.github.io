/* Project descriptions and portfolio-specific content. */

  Object.assign(projects.Software[0], {
    "name": "LedgerTrail",
    "engineeringName": "AAAS-TW / AAAS",
    "summaryEn": "Exploring the evidence, judgment, and responsibility behind accounting decisions.",
    "summaryZh": "從會計問題出發，探索數字背後的來源、判斷與責任。",
    "descriptionEn": "An accounting systems project about making financial decisions understandable and traceable.",
    "descriptionZh": "帳跡是我從會計背景出發的資訊系統專案。我關心的不只是如何產生分錄，而是人如何理解數字的依據、檢查處理過程，並在出錯時保留可追溯的更正。",
    "status": "Accounting systems project",
    "start": "Feb 2026",
    "technology": "Python / Flask · PostgreSQL · HTML / CSS / JavaScript · Docker",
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
    "github": "https://github.com/KeeCharlotte/LedgerTrail-Portfolio",
    "sourceLabel": "Explore the project · 深入了解專案"
  });
  Object.assign(projects.Games[0], {
    "name": "Civilization Rebuilt",
    "summaryEn": "A first-person game project about rebuilding civilization through observation and experimentation.",
    "summaryZh": "從自然材料出發，透過觀察、試驗與推理，探索文明如何被建立。",
    "descriptionEn": "A game project about the gap between knowing how civilization works and making it work with your own hands.",
    "descriptionZh": "文明重建源於一個問題：離開現代便利之後，知道文明如何運作的人，真的能從自然材料重新做出來嗎？我希望玩家透過觀察、嘗試與修正，理解工具與生活能力如何逐步形成。",
    "start": "May 2026",
    "status": "First-person game project",
    "technology": "Unity · C# · URP · Blender",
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
    "github": "https://github.com/KeeCharlotte/Civilization-Rebuilt-Portfolio",
    "sourceLabel": "Explore the project · 深入了解專案"
  });
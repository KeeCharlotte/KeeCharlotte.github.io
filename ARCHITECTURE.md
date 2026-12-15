# 技術架構說明

> 本文件描述網站目前實際採用的架構、模組責任、依賴規則、資料契約與驗證方式。文件不是獨立於程式碼的理想設計；若兩者不一致，必須先確認實際執行行為，再同步修正程式或文件。

## 一、架構定位

本網站使用原生 HTML、CSS 與 JavaScript ES Modules，是一個靜態部署、用戶端渲染的單頁網站。網站執行時不依賴 React、Vue、打包工具或第三方前端框架。

架構採用 **Feature-first Modular Monolith（以功能為中心的模組化單體）**：

- 每個功能擁有自己的 renderer、內容資料、HTML 模板與 CSS。
- 多個功能真正共用的基礎能力放在 shared/。
- 路由、頁面註冊、模板載入及使用者互動協調放在 js/。
- features/manifest.json 是 Feature 的唯一註冊來源，列出入口、樣式、route types 與內容分類。
- js/bootstrap.js 是唯一組合入口，依照 Manifest 載入功能模組與 CSS。
- 測試程式與網站執行程式分開，不讓測試依賴混入網站執行環境。

選擇這種架構的原因是目前網站規模不需要框架與建置鏈，但已需要明確的功能所有權、依賴限制及回歸測試。架構目標不是追求最少檔案或最多抽象，而是讓修改範圍可以預測、模組責任容易理解，並能以自動化驗證降低修改風險。

## 二、啟動與頁面執行流程

網站由根目錄的 index.html 啟動：

1. **載入網站外殼：** index.html 提供文件結構、CSS 載入清單、#page-root 容器，以及唯一的 JavaScript ES Module 入口。
2. **載入功能入口：** js/bootstrap.js 讀取 `features/manifest.json`，驗證 Feature 設定後，依照各項 `entry` 動態匯入功能入口，並依照 `styles` 載入功能 CSS。Manifest 是執行期 Feature 入口與樣式的唯一註冊來源；bootstrap 不逐一硬編碼功能名稱。
3. **註冊功能：** 功能入口匯入自身資料，向 ContentCatalog 登記內容，並使用 PageRegistry 登記 route type 對應的 renderer 與 HTML 模板。
4. **載入模板：** PageTemplateLoader.mount() 取得所有已註冊模板，檢查基本結構後掛載至 #page-root。
5. **啟動互動協調：** Experience.start() 安裝導覽與頁面體驗事件，再啟動 Router。
6. **解析網址：** RouteResolver 將公開 Hash URL 轉成標準化路由描述；Router 負責歷史紀錄與返回／前進行為。
7. **渲染頁面：** navigation.js 將路由交給 PageRegistry，再由功能自己的 renderer 更新對應模板。
8. **整理頁面體驗：** Experience 對已渲染頁面套用導覽連結、麵包屑、閱讀目錄、焦點與捲動位置處理。
9. **初始化視覺效果：** 模板掛載完成後才初始化粒子及游標光效。

功能資料模組目前使用 ES Module 匯入時註冊的方式。因此新增或拆分內容資料時，必須確認對應功能入口有匯入資料模組，且註冊發生在路由啟動之前。

## 三、目錄結構與功能所有權

### 3.1 主要目錄

    index.html                   網站文件外殼、CSS 清單與應用程式入口

    js/                          應用程式基礎設施
      bootstrap.js               唯一組合入口
      page-registry.js           頁面 renderer 與模板註冊
      page-template-loader.js    HTML 模板載入與基本安全檢查
      route-resolver.js          公開網址解析與路由描述
      router.js                  瀏覽器歷史紀錄管理
      navigation.js              路由與頁面 renderer 的轉接
      experience.js              頁面體驗協調入口
      experience/
        elements.js              共用頁面元素與連結工具
        navigation-ui.js         語意導覽、麵包屑、焦點與頁面標記
        reading.js               長文閱讀目錄與章節定位
        event-lifecycle.js        使用者輸入、捲動、視窗及頁面生命週期事件
      effects/                   全站視覺效果初始化

    shared/                      跨功能共用能力
      dom.js                     DOM、文字與語言標記工具
      content-registry.js        分類註冊、內容契約、複製與唯讀保護

    features/                    各功能的主要所有權範圍
      home/                      首頁；行星表面圖、靜態圖與星塵河是自行算圖的 assets/methuselah-map.webp、assets/methuselah.webp、assets/stardust-river.webp
      about/
      ability/
      projects/
        data/
      fiction/
      cognition/
      discipline/
      survival-skills/

    css/                          全站共用樣式與視覺效果
      base.css                    設計變數、基礎排版與共用元素
      experience/                 跨功能導覽、閱讀與響應式樣式
      effects/                    全站視覺效果樣式

    scripts/
      check.mjs                   靜態與資料完整性檢查入口
      checks/                     依責任拆分的品質檢查
      serve.mjs                   本地瀏覽器測試用靜態伺服器

    tests/
      e2e/                        真實瀏覽器端到端測試

    playwright.config.mjs         Playwright 瀏覽器測試設定

### 3.2 Feature 內部結構

各功能依照實際需求持有不同檔案，不要求每個功能都必須有完全相同的檔案：

    features/<feature>/
      page.js                     功能入口、renderer 與模板註冊
      data.js                     功能內容與 ContentCatalog 註冊（適用時）
      *.html                      此功能擁有的頁面模板
      styles.css                  此功能擁有的頁面、元件與響應式樣式

Projects 的遊戲與軟體資料量較大，因此放在 features/projects/data/。Projects 入口匯入分類頁與詳細頁模組；其他功能可以依需求在自己的目錄內拆分，但不能為了統一形式而製造無意義的空檔案。

功能目錄是主要的修改定位範圍。若一個變更只涉及 Fiction，原則上應只修改 Fiction 及必要共用契約，不應依賴另一個 Feature 的私有程式或 CSS。

## 四、模組責任與依賴規則

### 4.1 應用程式基礎設施：js/

- bootstrap.js：讀取 Feature Manifest，載入各功能入口及 CSS，並協調啟動順序。
- features/manifest.json：集中登記 Feature 入口、樣式、route types 與內容分類。
- PageRegistry：保存 route type、renderer 與模板路徑的對應。
- PageTemplateLoader：載入模板，檢查根元素、重複 ID、禁止元素及 inline event handler。
- RouteResolver：解析公開網址，產生標準化路由描述及導覽階層。
- Router：管理 Hash URL、瀏覽器歷史紀錄、返回／前進及閱讀章節定位。
- navigation.js：把路由交給對應功能 renderer。
- Experience：協調頁面渲染後的互動體驗，不再直接承擔所有細節。
- experience/navigation-ui.js：負責導覽意圖轉換、父層返回、麵包屑及焦點標記。
- experience/reading.js：負責閱讀目錄、章節位置、行動版目錄及錨點定位。
- experience/event-lifecycle.js：負責使用者輸入、捲動、視窗尺寸、頁面隱藏與離開事件。
- experience/elements.js：提供頁面元素與連結建立工具。
- effects/：提供明確呼叫才會啟動的視覺效果。
- effects/visual-effects-manager.js：依照作用中頁面、文件可見狀態、減少動態偏好、資料節省設定及裝置能力選擇 full／balanced／static 效果預算；管理器本身不建立動畫迴圈。
- effects/cosmic-particles-enhanced.js：依照管理器提供的效果預算調整粒子密度、Canvas 像素比例與動畫啟用狀態。
- effects/card-tilt.js：滑鼠或觸控筆移到首頁入口卡片與 Ability 分類按鈕上時，讓卡片微微朝指標傾斜；只在 full 效果預算、精準指標且未開啟減少動態時作用，觸控裝置不啟用。
- effects/scroll-progress.js：在夠長的子頁面導覽列下緣顯示一條細的閱讀進度線，隨捲動延伸；首頁與短頁面隱藏，只在捲動、視窗縮放或換頁時更新，不建立持續的動畫迴圈。
- effects/text-rise.js：首頁每次打開時，標題的字母一個一個淡入上浮，落定後還原成一般文字；換頁時頁面從模糊中浮現（full 效能等級才有模糊）、各頁內容依序淡入上浮的樣式在 css/effects/text-rise.css。static 效能等級與減少動態時關閉，不建立持續的動畫迴圈。
- effects/pointer-aura.js：一團柔光跟著滑鼠移動，靠近後停住就停止更新；只在 full 效能等級、滑鼠或觸控筆且未開啟減少動態時出現，樣式在 css/effects/pointer-aura.css。
- effects/scroll-reveal.js：長頁面中一開始在畫面下方的卡片與分區，捲動進入畫面時依序淡入上浮；打開頁面時已在畫面內的內容不受影響，static 效能等級與減少動態時關閉，以 IntersectionObserver 觀察，不建立持續的動畫迴圈。
- effects/site-intro.js：同一個瀏覽工作階段第一次從首頁進站時，播放約兩秒的開場：大字名稱從黑暗中聚攏、背光的行星升起並遮住後面的字、行星邊緣閃出四角星，接著行星降落到首頁的行星位置、四角星飛到左上角名稱旁，首頁內容隨後浮現；點擊、按鍵、捲動或滑動可立即略過。播放期間首頁的進場動畫停在第一格，交接後才開始。static 效能等級、減少動態、背景分頁與同一工作階段第二次進站時不播放，結束後移除整層，不建立持續的動畫迴圈，樣式在 css/effects/site-intro.css。
- effects/site-loader.js：載入畫面是一部電影的第一個鏡頭：index.html 一開始就畫出和開場相同的圓角夜空、上下黑邊（片名和計數放在黑邊裡）、慢慢漂移的遠景星點，以及中央延遲 0.3 秒才浮現並呼吸的四角星（載入很快時不會閃一下）。四周是 24 顆星組成的四角星星座，每顆星代表一段真實的載入進度：頁面外殼 8%、功能清單抵達後依功能檔案（模組與樣式）實際載入的比例推進到 60%、頁面範本逐一抵達推進到 95%（PageTemplateLoader.mount 的 onLoaded）、交接時全部點亮；只會前進不會倒退，同時抵達的星會每 90 毫秒依序點亮。每顆星亮起時有漣漪、沿連線飛行的光點，四個尖角加上橫向鏡頭光；進度越多鏡頭越推近、星雲越亮，星座隨滑鼠輕微視差。頁面準備好後，在 initSiteIntro() 的同一個任務裡呼叫 finishSiteLoader()：有開場時星座爆亮、衝擊波和光暈掃過畫面、黑邊退開，星座與四角星一起收束到行星邊緣開場星出現的位置；沒有開場時夜空淡出到頁面；載入失敗時保留夜空並把錯誤訊息顯示在中央。減少動態時不播放漣漪、光點、鏡頭光、推近與衝擊波。樣式在 css/effects/site-loader.css。Google Fonts 以 preload 加 onload 非阻塞載入，不擋住第一個畫面，慢網路時會先短暫顯示備用字型。
- effects/planet-dive.js：點擊首頁行星或在行星按鈕上按 Enter／空白鍵時，首頁文字淡出、行星放大朝訪客靠近，約 0.7 秒後交給 Router 開啟 Ability；只改變 transform 與 opacity，樣式在 features/home/styles.css。static 效能等級與減少動態時直接開啟 Ability，選擇行星之前不執行任何工作。
- effects/planet-globe.js：在 full 效能等級用一個小型 WebGL 著色器，把 assets/methuselah-map.webp 這張經緯度表面圖包在球上，光源固定，所以雲帶會轉過星球表面，晝夜線與邊緣保持不動；赤道與首頁衛星軌道在同一個平面。只在管理器允許首頁靜置動態時轉動，每秒最多 30 格；其他效能等級、不支援 WebGL 或 GPU 內容遺失時，保留同一顆星球在轉動角度 0 的靜態圖 assets/methuselah.webp。
- effects/planet-camera.js：首頁的鏡頭。滑鼠移動時只在首頁寫入 --sky-x、--sky-y 兩個數值（-1 到 1，緩動跟上、離開時回到 0），features/home/styles.css 依深度把遠方星點移得最少、星塵次之、行星最多；只在管理器允許首頁靜置動態時作用，選擇行星時保持不動。回到首頁時（網站開場播放中除外）短暫設定 data-planet-arrive，讓行星從遠處推近；只在管理器允許動態時執行。

應用程式基礎設施不應直接匯入 Feature 的私有 renderer 或資料。只有 bootstrap.js 可以匯入各個功能入口。

### 4.2 共用模組：shared/

- dom.js：提供跨功能使用的 DOM 操作、文字處理與語言標記工具。
- content-registry.js：提供全站分類定義、內容登記、資料驗證與查詢介面。

共用模組不得知道任何特定功能的頁面結構，也不能匯入 js/ 的應用程式實作或 features/ 的功能模組。

只有在不同功能確實需要相同能力，而且使用方式及語意穩定時，才應將程式碼提升到共用層。不能只因為兩段程式碼看起來相似，就急著抽成共用工具。

### 4.3 功能模組：features/<feature>/

功能模組負責自己的呈現、內容、模板與樣式：

- renderer 只處理該功能的頁面 DOM 與呈現。
- 資料模組保存該功能內容，並使用 ContentCatalog.register() 登記。
- HTML 模板保存該功能的靜態頁面結構。
- styles.css 保存該功能自己的頁面、元件及響應式樣式。

Feature 可以依賴 shared/ 及 js/page-registry.js 的註冊介面；不得匯入其他 Feature 的私有檔案。Feature 間需要交換的資訊，應經過共享資料契約或標準化路由描述。

### 4.4 依賴方向

    index.html
        │
        ▼
    js/bootstrap.js ─────────► features/<feature>/
        │                             │
        │                             ├── page.js
        │                             ├── data.js
        │                             ├── *.html
        │                             └── styles.css
        │
        ├── js/ 應用程式基礎設施
        │         │
        │         └── 使用 shared/ 的公開能力
        │
        └── CSS 載入清單

    shared/ 不依賴 js/ 或 features/
    features/ 不直接依賴其他 features/

依賴規則：

1. bootstrap.js 可以匯入各功能入口，因為它是唯一組合入口。
2. Feature 可以依賴 shared/，以及必要的頁面註冊介面。
3. Feature 不得依賴另一個 Feature 的私有模組。
4. shared/ 只能依賴 shared/ 內的其他模組。
5. js/ 的其他基礎設施模組不得直接依賴 features/。
6. 不得讓某個 Feature 充當其他 Feature 的共用工具箱。

上述規則已由 scripts/checks/architecture.mjs 檢查主要依賴方向，避免常見的跨功能耦合。

## 五、導覽契約與頁面體驗

### 5.1 明確的導覽意圖

導覽行為不再根據 CSS class 猜測按鈕用途。模板與 renderer 必須明確提供導覽契約：

- data-route="#home"：指定明確的目的網址。
- data-route="#ability/fiction/example"：指定功能內容的目的網址。
- data-nav="parent"：表示返回目前路由的父層。
- data-add-arrow="true"：表示需要附加視覺箭頭，與導覽邏輯分開。

功能 renderer 對動態產生的分類、作品、專案及樹狀節點設定完整 data-route。頁面模板中的品牌按鈕指向首頁，返回按鈕使用 parent 契約。

experience/navigation-ui.js 只讀取上述明確屬性，必要時將按鈕轉換為具備 href 的連結。CSS class 只負責視覺呈現，不再負責決定路由。

公開網址、穩定 slug 與 route type 都是相容性契約。修改內部模組時，不應任意更改既有 Hash URL，否則可能破壞書籤、外部連結及瀏覽器返回行為。

### 5.2 長文閱讀契約

詳細頁模板以 data-reading-page 標示需要閱讀目錄與章節體驗的主內容區。若某個章節不應被列入目錄，使用 data-reading-exclude 明確排除。

experience/reading.js 只依照這些語意屬性工作，不需要知道 Fiction、Discipline、Cognition 或 Survival Skills 各自的私有 class。

閱讀目錄會依照章節數量與頁面長度決定是否顯示桌面目錄或行動版目錄。章節連結透過既有路由加上 section 參數，並由 Router 處理。

### 5.3 頁面焦點與事件生命週期

experience/navigation-ui.js 負責 skip link、麵包屑、焦點識別與語言標記；experience/event-lifecycle.js 負責捲動與頁面生命週期事件；experience.js 只協調這些模組與 Router。

這樣可以把導覽、閱讀、事件處理與頁面狀態保存的變更原因分開，避免所有互動都集中在單一大型模組。

## 六、內容資料契約與唯讀保護

### 6.1 分類與內容註冊

CategoryRegistry 保存全站分類的基本定義，例如穩定 slug、顯示名稱、舊名稱別名、顯示群組與 route contract。

ContentCatalog 負責接收功能資料並提供查詢介面。功能資料模組在載入時透過 ContentCatalog.register() 登記內容。

### 6.2 明確路由標題

每筆內容及每個樹狀分類都必須提供非空的 routeLabel。RouteResolver 只讀取這個欄位，不再以 name、title、titleEn 或巢狀欄位逐一猜測顯示名稱。

這項規則讓路由層只依賴穩定的資料契約，不必理解每個功能的資料內部結構。

### 6.3 註冊時驗證

共用註冊器負責通用驗證：

- 分類必須存在，且同一分類不得重複註冊。
- 內容必須有合法且穩定的 slug。
- 每筆內容必須提供 routeLabel。
- 排序清單不得重複、遺漏或引用不存在的 slug。
- 樹狀分類及子節點也必須符合相同的 slug 與 routeLabel 要求。

各功能另外提供 `validateMeta` 與 `validateEntry` 驗證器，在註冊時檢查頁面 metadata 及 renderer 需要的內容欄位，例如：

- Fiction：作品名稱、狀態、期間及詳細作品資料。
- Cognition：主題、內容類型、理論資料或反思清單。
- Discipline：日期、情境、日常紀錄、轉變項目及成果資料。
- Projects：專案名稱、描述、狀態、技術資訊及 HTTPS 原始資料連結。
- Survival Skills：頁面摘要、主要分類、樹狀根節點、優先節點、內容段落、判斷原則及參考資料連結。

若資料不完整，錯誤會在模組註冊時暴露，不必等 renderer 執行後才發現。

### 6.4 複製與深層凍結

ContentCatalog.register() 會先複製來源資料，再深層凍結保存內容。查詢介面回傳的物件、巢狀物件及陣列均不可修改。

因此，功能 renderer 即使取得內容資料，也不能意外修改其他頁面會使用的共用資料。註冊完成後，來源模組若被其他程式修改，也不會改變已註冊的資料副本。

目前各已啟用功能均在註冊時驗證必要的頁面 metadata；Fiction、Cognition、Discipline、Projects 與 Survival Skills 也各自驗證 renderer 會讀取的內容結構。這些驗證只涵蓋明確必要欄位，並非完整的通用 JSON Schema 系統。若未來新增欄位或呈現分支，必須同步更新對應驗證器與測試。

## 七、CSS 所有權與載入順序

Feature CSS 由 features/manifest.json 統一登記，bootstrap 將其載入於 base 與 experience 樣式之間。index.html 只載入非 Feature 樣式，載入順序仍會影響 cascade：

1. css/base.css：設計變數、瀏覽器基礎樣式與真正跨功能重用的基本元素。
2. features/<feature>/styles.css：每個功能自己的頁面、元件與響應式樣式。
3. css/experience/：跨功能共用的導覽、長文閱讀目錄、焦點及全站響應式協調。
4. css/effects/：與頁面內容分離的視覺效果。

CSS 所有權原則：

- 單一功能使用的布局、元件、排版及手機版調整，放在所屬 Feature 的 styles.css。
- 只有真正跨功能重用的基礎樣式才放入 css/base.css。
- 共用閱讀模組只處理通用閱讀容器、章節目錄及焦點行為，不依賴特定 Feature 的私有 selector。
- Discipline 專屬的期間資訊、標題與中文副標樣式由 Discipline 自己管理。
- Fiction、Projects 與 Discipline 共用的 `.archive-section`、`.archive-section-title`、`.archive-summary` 由 `css/base.css` 管理，不屬於其中任何單一功能。
- 不應讓一個 Feature 的 stylesheet 替另一個 Feature 定義專屬樣式。
- base、experience 與 effects CSS 由 index.html 載入；Feature CSS 由 Manifest 管理。不使用 CSS @import，並維持明確載入順序。

scripts/checks/architecture.mjs 會驗證樣式表清單、Feature 樣式註冊及部分高風險的跨功能 selector。這是有明確邊界的靜態檢查，並非完整 CSS parser，也不能取代瀏覽器畫面驗證。

## 八、測試策略與執行方式

### 8.1 靜態與資料完整性檢查

本地執行：

    node scripts/check.mjs

scripts/check.mjs 是統一入口，實際檢查已依照責任拆分：

- scripts/checks/architecture.mjs：模組路徑、入口可達性、語法、依賴方向、CSS 所有權及導覽契約。
- scripts/checks/contracts.mjs：分類與資料註冊、routeLabel、路由相容性、資料深層唯讀及錯誤資料拒絕。
- scripts/checks/templates.mjs：模板根元素、HTML ID、本地資源、圖片及導覽標記。
- scripts/checks/router.mjs：瀏覽器歷史紀錄、同頁導覽、返回狀態與無效網址處理。
- scripts/checks/shared.mjs：檢查工具、檔案讀取與結果彙整。

### 8.2 真實瀏覽器端到端測試

網站使用 Playwright Test 在 Chromium、Firefox 與 WebKit 執行瀏覽器測試。測試不只確認檔案可以匯入，而是實際載入網站、掛載模板、執行 renderer，再透過瀏覽器互動驗證結果。

本地安裝及執行：

    npm ci
    npx playwright install chromium firefox webkit
    npm run check
    npm run lint
    npm run format:check
    npm run test:e2e

測試伺服器由 scripts/serve.mjs 提供，使用 playwright.config.mjs 啟動。測試案例位於 tests/e2e/portfolio.spec.mjs，目前覆蓋：

- Home、About、Ability、Fiction、Cognition、Discipline、Survival Skills、Games、Software 的所有公開主要路由。
- 直接開啟深層網址時，功能模板與 renderer 是否正常。
- 從首頁進入分類、打開詳細頁、返回父層及瀏覽器前進／返回。
- 長文閱讀頁的章節錨點與目錄連結。
- 鍵盤焦點與語意連結。
- axe-core WCAG A/AA 自動語意檢查（代表性路由）。
- 390px 行動版視窗下，主要頁面是否出現水平溢位。
- 瀏覽器執行期錯誤與同源資源載入失敗。
- 開場動畫：第一次從首頁進站會播放並自行移除、點擊或按鍵可立即略過、同一工作階段不再播放、減少動態與深層網址不播放，載入星座顯示真實進度、會收束並把四角星交給開場、沒有開場時淡出並移除（tests/e2e/site-intro.spec.mjs）。其他測試透過 tests/e2e/fixtures.mjs 以「已看過開場」的狀態開始，開場不會遮住受測頁面。
- 首頁行星：是有無障礙名稱、可聚焦的按鈕，點擊或按 Enter 會進入 Ability，full 效能等級先飛入、減少動態時直接開啟；瀏覽器支援 WebGL 時 full 效能等級改畫會自轉的球，減少動態時保留靜態圖；周圍裝飾與數據標註都對輔助科技隱藏；full 效能等級滑鼠移動會讓鏡頭跟著傾斜、離開首頁後回正，減少動態時鏡頭不動（tests/e2e/home-cosmos.spec.mjs）。

GitHub Actions 的 Quality Checks 工作流程分兩個 job：先執行靜態、資料完整性、ESLint 與 Prettier 檢查，通過後再安裝 Chromium、Firefox 與 WebKit 並執行瀏覽器整合測試。測試失敗時會上傳 Playwright trace、影片與截圖供追查。

### 8.3 驗證能力的界線

目前測試比先前完整，但仍不代表所有視覺和無障礙問題都已自動消除：

- E2E 已涵蓋 Chromium、Firefox 與 WebKit；仍不代表涵蓋所有作業系統、裝置與瀏覽器版本。
- 手機測試會檢查主要路由及水平溢位，但尚未建立像素級視覺回歸基準。
- 已加入 axe-core 的 WCAG A/AA 自動語意檢查與基本鍵盤測試，但仍未完成完整人工 WCAG／螢幕閱讀器稽核。
- CSS 靜態檢查是針對目前架構的規則與高風險 selector，不是完整 CSS 語意分析器。
- 資料 entry 有功能驗證器，但部分 metadata 欄位仍未建立完整 schema。

自動化測試通過可以降低已覆蓋路徑的回歸風險，不能推論未涵蓋的瀏覽器、裝置、內容組合或無障礙情境都沒有問題。

## 九、新增或修改功能的流程

修改既有功能時，先閱讀該功能的 page.js、資料模組、HTML 模板與 styles.css，再確認是否碰到共享契約或公開路由。

新增功能或分類時：

1. 確認它是既有 Feature 的延伸，還是需要新增獨立 Feature。
2. 在 features/<feature>/ 建立功能入口、必要的資料模組、HTML 模板與 styles.css。
3. 若新增全站分類，在 CategoryRegistry 加入穩定 slug、顯示資訊及 route contract。
4. 為內容資料加入穩定 slug、非空 routeLabel 與功能驗證器。
5. 確認資料所有權與必要的 metadata／entry 驗證規則；沒有內容資料的功能不需要建立空白 data.js。
6. 在 `features/manifest.json` 登記 Feature 的唯一 ID、入口路徑、樣式路徑、route types，以及適用的內容分類或樹狀分類。入口與樣式路徑均以 Manifest 所在目錄為基準，並由 bootstrap 載入。
7. 在 Feature 入口 `page.js` 匯入所需資料模組，使用 `PageRegistry.register()` 註冊 renderer，並以 `PageRegistry.registerTemplate()` 登記各 route type 的 HTML 模板。不得為了新增 Feature 而將功能入口或 Feature CSS 硬編碼至 `js/bootstrap.js` 或 `index.html`。
8. 模板及動態 renderer 以 data-route 或 data-nav="parent" 明確表達導覽意圖。
9. 詳細頁若要使用閱讀目錄，主內容使用 data-reading-page；不應列入目錄的章節使用 data-reading-exclude。
10. 在對應的 scripts/checks/ 與 tests/e2e/ 補上資料、路由及使用流程驗證。
11. 執行 node scripts/check.mjs 與 npx playwright test，並檢查受影響頁面的桌面與行動版呈現。

不得為了方便而讓新功能直接引用既有功能的 renderer、資料或私有 CSS class。若確實有跨功能需求，應先確認是否存在穩定的共用契約。

## 十、已驗證能力與剩餘改善空間

目前的主要結構已具備自動化品質檢查；以下項目是已知的驗證界線或未來可依需求改善的部分：

1. **跨瀏覽器驗證：** E2E 已在 Chromium、Firefox 與 WebKit 執行，但仍不代表涵蓋所有作業系統、瀏覽器版本及實體裝置。
2. **視覺回歸測試：** 目前有行動版水平溢位檢查，但沒有基準截圖與像素差異比較。若頁面視覺變更頻繁，再建立穩定的視覺測試情境。
3. **無障礙稽核：** axe-core 已對代表性路由執行 WCAG A/AA 自動掃描，但目前明確停用 `color-contrast` 規則，且自動掃描不能取代完整鍵盤流程、ARIA、螢幕閱讀器與人工色彩對比稽核。
4. **測試情境仍需明確維護：** Manifest 集中入口、樣式與 route types；端對端測試保留具體網址與操作旅程，因為它們是測試情境，不是執行期註冊資料。新增路由時仍須補上相應測試。
5. **模板採啟動時一次載入：** 目前所有 Feature 模板在啟動時掛載，對目前頁面數量可接受；只有在效能測量顯示載入成本已成為問題時，才考慮延遲載入。

這些項目不構成推倒現有架構的理由，而是可依網站規模、真實使用情況與效能證據逐步改善的範圍。

## 十一、開發品質工具

- `npm run check`：執行架構、資料契約、模板與路由檢查。
- `npm run lint`：執行 ESLint 靜態品質檢查。
- `npm run format`：使用 Prettier 格式化 JavaScript、CSS、HTML、JSON 與 YAML。
- `npm run format:check`：檢查與 `npm run format` 相同範圍的 JavaScript、CSS、HTML、JSON 與 YAML。
- `npm ci`：依照版本控制中的 `package-lock.json` 安裝可重現的開發與測試依賴；變更依賴時必須一併提交更新後的 lockfile。
- `npm run test:e2e`：執行 Chromium、Firefox 與 WebKit 端對端測試。
- `@axe-core/playwright`：對代表性路由執行 WCAG A/AA 自動語意檢查；自動掃描不能取代人工稽核。

## 十二、架構決策原則

- 不以引入 React、Vue 或其他框架作為架構成熟的指標。
- 不為了檔案數量、目錄整齊或形式一致而過度拆分。
- 優先消除跨功能依賴、隱性契約及未被測試的關鍵行為。
- 保持公開網址、穩定 slug 及既有內容的相容性。
- 新增抽象前，先確認它是否真正降低重複、耦合或驗證成本。
- 架構文件必須反映實際程式碼；尚未完成的能力只能列為改善項目，不可寫成已經具備。

**目前結論：** 本網站已形成具備 Feature Manifest、Feature 所有權、明確導覽契約、資料唯讀保護、分層樣式、跨瀏覽器回歸測試及自動無障礙檢查的 Feature-first Modular Monolith。現階段沒有必要推倒重做或引入前端框架；接下來的重點應放在跨瀏覽器、視覺回歸與無障礙驗證，而非繼續為了架構形式拆檔。

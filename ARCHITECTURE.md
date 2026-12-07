# 技術架構說明

> 本文件說明網站目前實際採用的技術架構、模組責任、依賴規則與驗證方式。實際程式碼若與文件不一致，應先確認差異，再同步修正文件或程式碼；不要只依照文件推測目前實作。

## 一、架構定位

本網站採用原生 HTML、CSS 與 JavaScript ES Modules 建立，是一個靜態部署、用戶端渲染的單頁網站。

目前沒有使用前端框架、打包工具或額外的執行期套件。這是刻意維持的簡單架構：網站內容規模與互動需求尚不需要引入更複雜的工具鏈。

整體採用 **Feature-first Modular Monolith（以功能為中心的模組化單體）**：

- 每個功能自行管理其頁面 renderer、內容資料、HTML 模板與 CSS。
- 多個功能共用的基礎能力集中在 `shared/`。
- 路由、頁面註冊、模板載入與網站互動生命週期集中在 `js/`。
- `js/bootstrap.js` 作為唯一的組合入口，負責載入各功能。

目標不是把每個檔案切得越細越好，而是讓修改一項功能時，能快速找到其主要實作範圍，並降低對其他功能造成回歸錯誤的機率。

## 二、執行流程

網站由根目錄的 `index.html` 啟動，主要流程如下：

1. **載入網站外殼：** `index.html` 提供基本文件結構、CSS 載入順序、`#page-root` 頁面容器，以及唯一的 JavaScript ES Module 入口。
2. **載入功能模組：** `js/bootstrap.js` 明確匯入各功能的 `page.js`。功能模組在匯入時註冊頁面 renderer、模板路徑，並匯入自身資料模組。
3. **註冊內容：** 功能資料模組將內容交由 `ContentCatalog.register()` 登記。這些資料在路由啟動前便已載入。
4. **載入 HTML 模板：** `PageTemplateLoader.mount()` 讀取 `PageRegistry` 中已註冊的模板路徑，將頁面掛載至 `#page-root`。
5. **啟動導覽：** `Experience.start()` 設定頁面互動，再由 `Router` 解析目前網址並協調瀏覽器歷史紀錄。
6. **解析與渲染頁面：** `RouteResolver` 將網址轉成標準化的路由描述；`PageRegistry` 依照路由類型呼叫對應功能的 renderer。
7. **初始化視覺效果：** 頁面模板掛載完成後，才初始化粒子與游標光效，避免效果在目標元素尚未存在時執行。

此流程仰賴 ES Modules 的依賴載入與單次模組評估特性。功能資料模組目前採用匯入時註冊的方式，因此新增資料時，必須確保對應功能入口有匯入該資料模組。

## 三、目錄結構與責任

### 3.1 主要目錄

```text
index.html                  網站文件外殼與載入清單

js/                         應用程式基礎設施
  bootstrap.js              唯一組合入口
  page-registry.js          頁面 renderer 與模板註冊
  page-template-loader.js   HTML 模板載入與基本檢查
  route-resolver.js          網址解析與標準化路由描述
  router.js                  瀏覽器歷史紀錄管理
  navigation.js              路由與頁面 renderer 的轉接
  experience.js              頁面導覽、閱讀體驗與互動生命週期
  effects/                   全站視覺效果的初始化模組

shared/                     可跨功能使用的共用能力
  dom.js                     DOM 操作與文字處理工具
  content-registry.js        分類定義與 ContentCatalog

features/                   各功能的主要所有權範圍
  home/
  about/
  ability/
  projects/
  fiction/
  cognition/
  discipline/
  survival-skills/

css/                        全站共用樣式與視覺效果
  base.css                   基礎樣式、設計變數與共用元素
  experience/                跨功能的導覽、閱讀與響應式樣式
  effects/                   全站視覺效果樣式

scripts/
  check.mjs                  品質與完整性檢查
```

### 3.2 Feature 內部結構

各功能依照實際需求持有不同檔案，不要求每個功能都必須有完全相同的檔案：

```text
features/<feature>/
  page.js                    功能入口與頁面註冊
  data.js                    功能資料及 ContentCatalog 註冊（適用時）
  *.html                     此功能擁有的頁面模板
  styles.css                 此功能擁有的樣式
```

目前各功能的差異如下：

- **Home、About：** 各自持有頁面入口、模板與樣式。
- **Ability：** 負責呈現分類入口，分類定義由共用的 `CategoryRegistry` 提供。
- **Projects：** 以 `page.js` 組合分類頁與專案詳細頁；遊戲及軟體資料位於 `features/projects/data/`。
- **Fiction、Cognition、Discipline、Survival Skills：** 各自持有頁面 renderer、資料、模板及樣式。
- **Projects、Survival Skills 等功能：** 依照頁面用途持有多個 HTML 模板，不必為了統一而將模板硬塞進單一檔案。

功能目錄是主要的修改定位範圍，但不代表所有跨功能共用規則都已完成遷移。目前仍有少部分功能專屬 CSS 留在 `css/experience/`，詳見第九節。

## 四、模組責任與依賴方向

### 4.1 應用程式基礎設施：`js/`

- `bootstrap.js`：明確匯入各功能入口，安排啟動順序。
- `PageRegistry`：保存路由類型與 renderer 的對應關係，並保存各路由使用的模板路徑。
- `PageTemplateLoader`：載入模板，檢查根元素、重複 ID 及不允許的嵌入內容或 inline event handler。
- `RouteResolver`：解析公開網址，產生標準化路由描述。
- `Router`：管理瀏覽器歷史紀錄、導覽及返回行為。
- `navigation.js`：將標準化路由交給 `PageRegistry`。
- `experience.js`：處理頁面連結、麵包屑、閱讀目錄、焦點、捲動位置及導覽生命週期。
- `effects/`：提供明確呼叫才會啟動的視覺效果。

除 `bootstrap.js` 外，應用程式基礎設施不應直接匯入功能的私有實作。

### 4.2 共用模組：`shared/`

- `dom.js` 提供多個功能都能使用的 DOM 與文字處理工具。
- `content-registry.js` 提供全站分類定義、別名解析及內容註冊／查詢介面。

共用模組不應知道任何特定功能的頁面結構，也不能匯入 `js/` 的應用程式實作或 `features/` 的功能模組。

只有在至少兩個不同功能確實需要相同能力，且具有穩定一致的使用方式時，才適合將程式碼提升至共用層。不能只因為程式碼看起來相似，就急著抽成共用工具。

### 4.3 功能模組：`features/<feature>/`

功能模組負責自己的呈現與內容：

- renderer 只處理該功能的頁面 DOM 與顯示。
- 資料模組保存該功能的內容，並透過 `ContentCatalog` 註冊。
- HTML 模板保存該功能的靜態頁面結構。
- `styles.css` 保存該功能的頁面與元件樣式。

功能可以使用 `shared/` 的共用能力，以及 `js/page-registry.js` 等公開註冊介面；不得直接匯入另一個功能目錄中的私有模組。

### 4.4 依賴方向

```text
index.html
    │ 載入
    ▼
js/bootstrap.js（唯一組合入口）
    │
    ├── 匯入各功能入口 ─────────► features/<feature>/page.js
    │                                      │
    │                                      ├── 使用自身資料、模板與樣式
    │                                      ├── 使用 shared/ 共用能力
    │                                      └── 使用 js/page-registry.js 註冊頁面
    │
    ├── 啟動 js/ 內的應用程式基礎設施
    │                 │
    │                 └── RouteResolver、Experience 等使用 shared/
    │
    └── 依照 index.html 的清單載入 CSS
```

實際依賴規則：

1. `bootstrap.js` 可以匯入各功能入口，因為它是唯一的組合入口。
2. 功能可以依賴 `shared/` 與必要的頁面註冊介面。
3. 功能不得依賴其他功能的私有檔案。
4. `shared/` 只能依賴 `shared/` 內的其他模組。
5. `js/` 的其他基礎設施模組不得直接依賴 `features/`。
6. 跨功能的共同能力應放在適當的共用或應用程式層，不應由某個功能充當其他功能的工具箱。

上述規則已部分寫入 `scripts/check.mjs`，由自動化檢查阻止常見的錯誤依賴。

## 五、內容與路由流程

### 5.1 分類與內容註冊

`CategoryRegistry` 保存全站分類的基本定義，例如穩定 slug、顯示名稱、舊名稱別名、顯示群組與路由類型。

`ContentCatalog` 負責接收功能資料並提供查詢介面。功能資料模組透過 `ContentCatalog.register()` 登記內容，查詢時則使用分類 slug、內容 slug 或樹狀節點識別資料。

目前資料註冊會驗證：
- 分類是否存在。
- 清單資料是否有穩定 slug。
- slug 是否重複。
- 排序清單是否重複或遺漏項目。

目前尚未對每個功能的完整資料欄位建立正式 schema，也尚未完全保護查詢結果中的巢狀物件，相關改善列於第九節。

### 5.2 網址解析與頁面渲染

```text
公開網址（Hash URL）
       │
       ▼
RouteResolver
       │ 標準化路由描述
       ▼
Router
       │ 導覽、歷史紀錄與返回狀態
       ▼
navigation.js
       │
       ▼
PageRegistry
       │
       ▼
Feature renderer
       │
       ▼
已掛載的 Feature HTML 模板
```

公開網址、穩定 slug 與 route type 都是既有相容性契約。重構內部檔案時，不應任意更改這些識別方式，否則可能破壞既有書籤、外部連結或瀏覽器返回行為。

### 5.3 HTML 模板載入

各頁面模板存放在所屬功能目錄，由功能模組透過 `PageRegistry.registerTemplate()` 登記。啟動時由 `PageTemplateLoader` 載入並掛載。

每個模板目前必須：
- 只包含一個根元素。
- 根元素必須具有 `view` class 與穩定 ID。
- 不得包含 script、iframe、object、embed、base 等禁止元素。
- 不得使用 inline event handler。
- 不得與其他模板或網站外殼產生重複 ID。

renderer 使用的 DOM ID 也是實作契約。若更改模板 ID，必須同步更新 renderer 與檢查程式。

## 六、CSS 所有權與載入順序

`index.html` 是全站 CSS 載入清單，載入順序會影響 cascade，因此不能任意調換：

1. `css/base.css`：設計變數、瀏覽器基礎樣式與真正跨功能共用的基本元素。
2. `features/<feature>/styles.css`：各功能自己的頁面、元件與響應式樣式。
3. `css/experience/navigation.css`、`reading.css`、`responsive.css`：跨功能導覽、長文閱讀及全站響應式協調。
4. `css/effects/`：獨立的視覺效果。

CSS 所有權原則：

- 單一功能使用的選擇器應放在該功能的 `styles.css`，包含該功能的手機版調整。
- 只有真正跨越多個無關功能的規則，才應放入 `css/base.css` 或 `css/experience/`。
- 共用樣式不得依賴某一功能的私有 DOM 細節。
- 不應讓某個功能的樣式檔替另一個功能定義專屬樣式。
- 視覺效果應與頁面內容保持獨立。
- 目前使用 `index.html` 直接載入 CSS，不使用 CSS `@import`，以利瀏覽器平行下載並維持明確的載入順序。

現況仍有部分功能專屬規則留在 `reading.css` 與 `responsive.css`，這是尚未完成的 CSS 所有權遷移，不應視為最終狀態。

## 七、新增或修改功能的流程

修改既有功能時，先閱讀該功能的 `page.js`、資料模組、HTML 模板與 `styles.css`，再確認是否有共用依賴或路由契約。

新增一個功能或分類時，依照下列順序處理：

1. 確認它屬於既有功能的延伸，還是需要新增獨立 Feature。
2. 在 `features/<feature>/` 建立功能入口、必要的資料模組、HTML 模板與 `styles.css`。
3. 若需要新的全站分類，於 `CategoryRegistry` 加入穩定 slug、顯示資訊及 route contract。
4. 在功能入口匯入自身資料，註冊 renderer 與模板路徑。
5. 在 `js/bootstrap.js` 明確匯入新功能入口。
6. 在 `index.html` 的 feature 樣式區段加入新功能的 `styles.css`。
7. 確認 RouteResolver、舊網址相容性、模板 ID 與導覽路徑。
8. 在 `scripts/check.mjs` 增加必要的資料、路由及實際 renderer 驗證。
9. 執行品質檢查，並針對受影響頁面進行瀏覽器與響應式檢查。

不得為了方便，讓新功能直接引用既有功能的 renderer、資料或私有 CSS class。應抽出真正穩定的共用契約，或在新功能內建立適合自己的實作。

## 八、驗證方式與目前涵蓋範圍

本地品質檢查：

```bash
node scripts/check.mjs
```

目前檢查涵蓋：

- ES Module 匯入路徑是否存在。
- 從 `js/bootstrap.js` 出發，所有應用程式模組是否可到達。
- JavaScript 是否能以 ES Module 語法解析。
- Feature、Shared 與應用程式基礎設施之間的主要依賴方向。
- CSS 清單、檔案存在性與部分樣式所有權規則。
- 14 個 HTML 模板的根元素與模板註冊情況。
- 模板 ID、renderer 使用的固定 DOM ID 與本地圖片引用。
- CategoryRegistry、ContentCatalog 與既有公開網址的部分契約。
- Cognition 的索引與詳細頁 renderer。
- Survival Skills 的索引、分類樹、Priority Assessment 及六個詳細頁 renderer。
- Router 的部分歷史紀錄、返回與無效網址處理行為。

**目前的測試限制：**

- Cognition 與 Survival Skills 有實際 renderer 測試；Fiction、Discipline、Projects 等功能尚未具備同等完整的 renderer 測試。
- renderer 測試使用最小化的 DOM double，並非真實瀏覽器。
- 目前沒有完整的瀏覽器端到端測試，也沒有自動化的視覺回歸測試。
- 靜態檢查通過，不等於所有頁面、螢幕尺寸、鍵盤操作及瀏覽器互動都已驗證。

GitHub Actions 的 Quality Checks 會執行上述品質檢查；合併至 `main` 後，GitHub Pages 工作流程負責建置及部署。

## 九、已知架構問題與改善優先順序

目前的 Feature-first 結構已建立清楚的檔案所有權，但仍未達到低耦合、可完整自我驗證的最終狀態。以下項目是依照目前程式碼確認的改善方向。

### P1：優先修復

#### 1. 導覽行為仍依賴 CSS class

`js/experience.js` 的 `prepareLinks()` 會根據 `.fiction-work`、`.cognition-theme-card`、`.period-item`、`.survival-major-node` 等 CSS class 推斷按鈕應該導向哪個網址。

這會讓 CSS class 同時承擔視覺樣式與導覽契約。只為了調整樣式而更改 class，可能意外破壞導覽。

**改善方向：** 改為明確的語意屬性或直接輸出帶有正確 `href` 的連結。導覽層應依照 `data-route` 或明確的 route descriptor 工作，而不是猜測某個 CSS class 代表哪一種頁面行為。

#### 2. CSS 所有權仍未完全隔離

`css/experience/reading.css` 仍包含 `.discipline-manifesto`、`.cognition-manifesto`、`.survival-lede` 等功能專屬樣式。`css/experience/responsive.css` 也包含多個功能的專屬響應式規則。

此外，responsive 樣式中仍可看到 `.survival-purpose`、`.survival-section-head`、`.survival-branches`、`.survival-node`、`.survival-detail-grid`、`.survival-next-grid` 等舊選擇器；目前頁面模板與 renderer 未使用這組舊結構，應再核對後清除。

**改善方向：** 逐一確認選擇器目前的使用位置，將單一功能的規則移回其 `styles.css`，刪除已無引用的舊規則，保留真正跨功能的閱讀、導覽與無障礙規則。每次遷移都必須檢查桌面與行動版畫面，不能只依照檔案名稱搬動。

#### 3. 實際頁面 renderer 測試不足

目前 Cognition 與 Survival Skills 有實際 renderer 執行測試，但其他功能未達到相同程度。模組可匯入、路由存在或模板 ID 存在，都不能證明 renderer 在真實頁面結構中能正常工作。

**改善方向：**
- 為 Home、About、Ability、Fiction、Discipline、Projects 增加 renderer 測試。
- 對每個功能至少覆蓋索引、詳細頁或主要分支。
- 增加真實瀏覽器測試，覆蓋首次載入、直接開啟深層網址、站內導覽、返回／前進、鍵盤操作與行動版布局。
- 對路由及頁面主要流程建立必要的回歸測試。

### P2：第二優先

#### 4. ContentCatalog 的資料契約仍偏弱

目前註冊時主要驗證穩定 slug 與排序清單，未完整驗證各功能資料必要欄位及巢狀結構。部分查詢會回傳淺層複製，巢狀物件仍可能與內部資料共用參考。

這表示資料格式錯誤可能直到 renderer 讀取欄位時才暴露；呼叫端也可能在不知情的情況下修改共用資料。另外，`RouteResolver` 的 `entryLabel()` 目前以多個不同欄位名稱嘗試取得標題（例如 `name`、`title`、`titleEn` 與巢狀的 `detail.title`），代表路由層仍然需要猜測不同功能的資料形狀。

**改善方向：** 為 Fiction、Cognition、Discipline、Projects、Survival Skills 定義各自必要的資料契約，註冊時執行驗證；再決定以深層唯讀資料或明確複製策略保護註冊資料。另為路由麵包屑定義明確的標題取得契約，避免 `RouteResolver` 持續累積各功能的欄位特例。不要為了追求一種通用格式，將本質不同的內容硬套成相同結構。

#### 5. Experience 承擔太多不同責任

`js/experience.js` 目前同時處理連結轉換、麵包屑、閱讀目錄、焦點管理、捲動位置保存與還原、事件監聽及 Router 生命週期。

這些能力雖然都與頁面體驗有關，但其變更原因不同，會提高修改與測試的複雜度。

**改善方向：** 先消除 CSS class 與導覽邏輯的耦合，再按照穩定責任拆分，例如導覽裝飾、閱讀目錄、焦點與捲動狀態。不要只因為檔案較長就機械式拆檔。

#### 6. 品質檢查程式本身過於集中

`scripts/check.mjs` 已集中多種驗證，現有內容超過 600 行，涵蓋模組、資料、模板、renderer 與 Router。繼續增加檢查會讓測試程式本身難以定位及維護。

**改善方向：** 依照測試責任拆分成獨立測試模組，例如架構／依賴、內容與路由、模板與 DOM、功能 renderer、Router。保留一個明確入口統一執行。是否引入測試框架，應依實際需求決定，不必為了形式增加依賴。

#### 7. 新功能仍需要修改多個集中式清單

新增功能時，目前通常需要修改 Feature 目錄、`bootstrap.js`、`index.html`，若新增分類還要修改 `CategoryRegistry` 與測試。這是明確組合入口帶來的代價，尚不至於構成錯誤，但需要避免遺漏。

**改善方向：** 保留明確且可追查的註冊方式，並讓檢查程式驗證每一個已註冊分類、renderer、模板及 stylesheet 的對應關係。未來若功能數量顯著增加，再評估是否建立集中式 Feature Manifest；目前不必為了消除少量重複設定而增加抽象層。

## 十、目前架構的取捨原則

- 不以引入 React、Vue 或其他框架作為架構成熟的指標。
- 不為了追求檔案數量或目錄整齊而過度拆分。
- 優先消除跨功能依賴、隱性契約與缺乏測試的風險。
- 保持公開網址、穩定 slug 及既有內容的相容性。
- 新增抽象前，先確認它是否真正降低重複與耦合。
- 架構文件必須反映實際程式碼；尚未完成的改善只能列為待辦，不可寫成已具備的能力。

**目前結論：** 本網站已具備可持續演進的 Feature-first Modular Monolith 基礎，但 CSS 隔離、導覽契約、功能測試與資料驗證尚未完成。現階段適合繼續在此架構上修復，不需要推倒重做，也不應把它視為已達到完美或可以停止架構治理的狀態。

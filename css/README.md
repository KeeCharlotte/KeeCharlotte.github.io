# CSS 所有權與載入順序

`features/manifest.json` 是 Feature 樣式的唯一註冊來源；`js/bootstrap.js` 依照 Manifest 載入各 Feature CSS。`index.html` 只宣告 base、experience 與 effects 樣式。樣式表順序會影響 cascade，除非同步驗證視覺結果，否則不可任意調換。

1. `css/base.css`：設計變數、瀏覽器基礎樣式，以及跨功能共用的基本元素。
2. `features/<feature>/styles.css`：各功能自己的頁面、元件與響應式樣式。
3. `css/experience/`：跨功能共用的導覽、長文閱讀、捲動與響應式協調。
4. `css/effects/`：與頁面內容分離的全站視覺效果。

## 所有權規則

- 單一功能使用的頁面布局、元件及手機版調整，放在該功能的 `styles.css`。
- 只有真正可跨越不同功能重用的規則，才放在 `css/base.css`；例如多個功能共用的內容分區、標題與摘要元件。
- 跨功能的導覽、閱讀目錄、焦點及全站響應式規則，才放在 `css/experience/`。
- 共用樣式不得依賴某一功能的私有 DOM 細節；例如 `.archive-section`、`.archive-section-title`、`.archive-summary` 由 `css/base.css` 擁有，而不是由 Discipline、Fiction 或 Projects 任一功能擁有。
- 不應讓某個功能的樣式檔替另一個功能定義專屬樣式。
- 視覺效果應與頁面內容保持獨立。
- base、experience 與 effects 樣式在 `index.html` 載入；Feature 樣式只登記於 Manifest，不使用 CSS `@import`。

## 自動檢查

`node scripts/check.mjs` 會檢查 CSS 載入清單、檔案存在性、Feature 樣式是否列入清單、共用樣式是否混入已知功能專屬選擇器，以及功能之間是否出現已知的 class 借用。

這些靜態檢查是防線，不是完整 CSS parser，也不代表畫面視覺正確。CSS 變更仍須由 Chromium 測試及人工檢查受影響的桌面與行動版畫面。


## Feature Manifest

新增或移除 Feature 時，只需在 `features/manifest.json` 登記入口、樣式、route types 與內容分類。啟動程式會依照 Manifest 載入功能模組與 CSS。自動檢查會比對 Manifest、目錄、樣式檔、route types 與模板，避免清單分散維護。

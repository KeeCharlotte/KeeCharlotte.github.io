# CSS 所有權與載入順序

`index.html` 是全站 CSS 的載入清單，載入順序會影響 cascade，因此必須維持明確且一致的順序。

1. `css/base.css`：設計變數、瀏覽器基礎樣式，以及真正可跨功能重用的基本元素。
2. `features/<feature>/styles.css`：由 Home、About、Ability、Projects、Discipline、Fiction、Cognition、Survival Skills 等功能各自管理的樣式。
3. `css/experience/`：跨功能共用的導覽、長文閱讀與響應式配置。
4. `css/effects/`：與頁面內容分離的全站視覺效果。

## 所有權規則

- 單一功能使用的頁面布局、元件及手機版調整，應放在該功能的 `styles.css`。
- 只有真正可跨越不同功能重用的規則，才應放在 `css/base.css`。
- 跨功能的導覽、長文閱讀及響應式協調，才應放在 `css/experience/`；不得將單一功能專用的選擇器當成共用規則。
- 視覺效果應與頁面內容保持獨立。
- 在 `index.html` 直接載入樣式表，不使用 CSS `@import`，讓瀏覽器能平行下載，同時依照文件順序維持 cascade。
- 目前仍有部分舊的閱讀與響應式選擇器留在共用樣式中，屬於尚未完成的遷移項目；後續應在確認實際引用與畫面效果後，移回所屬功能。
- `scripts/check.mjs` 會檢查 CSS 清單、檔案存在性、部分功能樣式所有權與模組依賴邊界。

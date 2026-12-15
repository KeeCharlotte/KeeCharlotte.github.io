import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { check, readText, walkFiles, localImports, root } from "./shared.mjs";

const html = readText("index.html");
const featureFiles = walkFiles("features");
const templateFiles = featureFiles.filter((path) => path.endsWith(".html")).sort();
const featureStyles = featureFiles.filter((path) => path.endsWith(".css")).sort();
const cssFiles = [
  ...walkFiles("css").filter((path) => path.endsWith(".css")),
  ...featureStyles,
].sort();
const appJsFiles = [...walkFiles("js"), ...walkFiles("shared"), ...featureFiles]
  .filter((path) => path.endsWith(".js"))
  .sort();

const featureManifest = JSON.parse(readText("features/manifest.json"));
const features = featureManifest.features;
const stylesheetPaths = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(
  (match) => match[1].split("?")[0],
);
const expectedStaticStylesheets = [
  "css/base.css",
  "css/experience/navigation.css",
  "css/experience/reading.css",
  "css/experience/responsive.css",
  "css/effects/cosmic-particles.css",
  "css/effects/card-cursor-light.css",
  "css/effects/scroll-progress.css",
  "css/effects/text-rise.css",
  "css/effects/pointer-aura.css",
  "css/effects/scroll-reveal.css",
  "css/effects/site-intro.css",
  "css/effects/site-loader.css",
];
const manifestStylePaths = features
  .flatMap((feature) => feature.styles.map((path) => "features/" + path.replace(/^\.\//, "")))
  .sort();
const manifestEntryPaths = features.map(
  (feature) => "features/" + feature.entry.replace(/^\.\//, ""),
);
const manifestRouteTypes = features.flatMap((feature) => feature.routeTypes);
const discoveredFeatureIds = [...new Set(featureFiles.map((path) => path.split("/")[1]))]
  .filter((id) => id && id !== "manifest.json")
  .sort();

check(
  "Feature Manifest 的 ID 唯一且涵蓋所有 Feature 目錄",
  new Set(features.map((feature) => feature.id)).size === features.length &&
    JSON.stringify(features.map((feature) => feature.id).sort()) ===
      JSON.stringify(discoveredFeatureIds),
);
const missingManifestPaths = [...manifestEntryPaths, ...manifestStylePaths].filter(
  (path) => !existsSync(resolve(root, path)),
);
check(
  "Feature Manifest 的入口與樣式路徑都存在",
  missingManifestPaths.length === 0,
  missingManifestPaths.join(", "),
);
check(
  "Feature Manifest 的 route type 沒有重複",
  new Set(manifestRouteTypes).size === manifestRouteTypes.length,
);
const unmanagedFeatureStyles = featureStyles.filter((path) => !manifestStylePaths.includes(path));
const missingFeatureStyles = manifestStylePaths.filter((path) => !featureStyles.includes(path));
check(
  "Feature CSS 由 Feature Manifest 完整管理",
  unmanagedFeatureStyles.length === 0 && missingFeatureStyles.length === 0,
  [
    ...unmanagedFeatureStyles.map((path) => "unregistered: " + path),
    ...missingFeatureStyles.map((path) => "missing: " + path),
  ].join(", "),
);
check(
  "index.html 的靜態 CSS 載入順序符合 base → experience → effects",
  JSON.stringify(stylesheetPaths) === JSON.stringify(expectedStaticStylesheets),
  stylesheetPaths.join(" → "),
);
check(
  "index.html 宣告的所有靜態樣式檔都存在",
  stylesheetPaths.every((path) => existsSync(resolve(root, path))),
);
check(
  "每個 route type 都有 Feature 所有的 HTML 模板",
  templateFiles.length === manifestRouteTypes.length &&
    html.includes('id="page-root"') &&
    !/<div id="[^"]+" class="view[^"]*">/.test(html),
);
check(
  "網站只有一個 ES Module 入口",
  (html.match(/<script\b/g) || []).length === 1 &&
    /<script\s+type="module"\s+src="js\/bootstrap\.js/.test(html),
);

const visited = new Set();
const unresolved = [];
const external = [];
function visit(path) {
  if (visited.has(path)) return;
  visited.add(path);
  const source = readText(path);
  for (const specifier of localImports(source)) {
    if (!specifier.startsWith(".")) {
      external.push(path + " -> " + specifier);
      continue;
    }
    const target = resolve(dirname(resolve(root, path)), specifier);
    const relative = target.slice(root.length + 1).replaceAll("\\", "/");
    if (!existsSync(target)) unresolved.push(path + " -> " + specifier);
    else visit(relative);
  }
}
visit("js/bootstrap.js");
manifestEntryPaths.forEach(visit);
check("所有 ES Module 匯入路徑都存在", unresolved.length === 0, unresolved.join("; "));
check(
  "所有執行模組都能從 bootstrap 到達",
  appJsFiles.every((path) => visited.has(path)),
  appJsFiles.filter((path) => !visited.has(path)).join(", "),
);
check("執行程式沒有未宣告的外部套件", external.length === 0, external.join("; "));

const dependencyViolations = [];
for (const path of appJsFiles) {
  for (const specifier of localImports(readText(path))) {
    if (!specifier.startsWith(".")) continue;
    const targetPath = resolve(dirname(resolve(root, path)), specifier)
      .slice(root.length + 1)
      .replaceAll("\\", "/");
    if (
      path.startsWith("features/") &&
      targetPath.startsWith("features/") &&
      path.split("/")[1] !== targetPath.split("/")[1]
    ) {
      dependencyViolations.push(path + " -> " + targetPath);
    }
    if (
      path.startsWith("features/") &&
      targetPath.startsWith("js/") &&
      targetPath !== "js/page-registry.js"
    ) {
      dependencyViolations.push(path + " -> " + targetPath + " (Feature 僅可使用頁面註冊介面)");
    }
    if (path.startsWith("shared/") && !targetPath.startsWith("shared/")) {
      dependencyViolations.push(
        path + " -> " + targetPath + " (shared 不可依賴應用程式或 Feature)",
      );
    }
    if (
      path.startsWith("js/") &&
      targetPath.startsWith("features/") &&
      path !== "js/bootstrap.js"
    ) {
      dependencyViolations.push(path + " -> " + targetPath + " (只有 bootstrap 能組合 Feature)");
    }
  }
}
check(
  "Feature 不會匯入其他 Feature 的私有模組",
  dependencyViolations.length === 0,
  dependencyViolations.join("; "),
);

const sharedViolations = [];
for (const path of walkFiles("shared").filter((file) => file.endsWith(".js"))) {
  for (const specifier of localImports(readText(path))) {
    if (!specifier.startsWith(".")) continue;
    const targetPath = resolve(dirname(resolve(root, path)), specifier)
      .slice(root.length + 1)
      .replaceAll("\\", "/");
    if (!targetPath.startsWith("shared/")) sharedViolations.push(path + " -> " + targetPath);
  }
}
check("shared 只依賴 shared 內部模組", sharedViolations.length === 0, sharedViolations.join("; "));

const syntaxErrors = [];
for (const path of appJsFiles) {
  const result = spawnSync(process.execPath, ["--check", "--input-type=module"], {
    input: readText(path),
    encoding: "utf8",
  });
  if (result.status !== 0)
    syntaxErrors.push(path + " — " + (result.stderr || result.stdout).trim());
}
check("所有應用程式 JavaScript 都能解析", syntaxErrors.length === 0, syntaxErrors.join("; "));

const experienceFiles = ["js/experience.js", ...walkFiles("js/experience")].filter((path) =>
  path.endsWith(".js"),
);
const experienceSource = experienceFiles.map(readText).join("\n");
check(
  "導覽行為不再依賴 CSS class 推測",
  !/\.matches\s*\(/.test(experienceSource) &&
    !/fiction-work|cognition-theme-card|period-item|survival-major-node|project-work/.test(
      experienceSource,
    ),
);
const templateMarkup = templateFiles.map(readText).join("\n");
const brandButtons = [
  ...templateMarkup.matchAll(/<button\b[^>]*class="[^"]*\bbrand\b[^"]*"[^>]*>/g),
].map((match) => match[0]);
const parentButtons = [
  ...templateMarkup.matchAll(/<button\b[^>]*class="[^"]*\bback-link\b[^"]*"[^>]*>/g),
].map((match) => match[0]);
check(
  "每個模板的品牌按鈕都有明確首頁路由",
  brandButtons.length > 0 && brandButtons.every((tag) => /data-route="#home"/.test(tag)),
);
check(
  "每個模板的返回按鈕都有明確 parent 契約",
  parentButtons.length > 0 && parentButtons.every((tag) => /data-nav="parent"/.test(tag)),
);
check(
  "Feature 樣式不會定義其他功能專屬的選擇器",
  !readText("features/about/styles.css").includes(".project-") &&
    !readText("features/about/styles.css").includes(".empty-card") &&
    !readText("features/about/styles.css").includes(".info-card") &&
    !readText("features/projects/styles.css").includes(".fiction-") &&
    !readText("features/fiction/styles.css").includes(".project-") &&
    !readText("features/home/styles.css").includes(".ability-") &&
    !readText("features/ability/styles.css").includes(".portal-"),
);
check(
  "跨功能共用的 archive 元件由 base.css 擁有",
  /\.archive-section\s*\{/.test(readText("css/base.css")) &&
    /\.archive-section-title\s*\{/.test(readText("css/base.css")) &&
    /\.archive-summary\s*\{/.test(readText("css/base.css")) &&
    !readText("features/discipline/styles.css").includes(".archive-section") &&
    !readText("features/discipline/styles.css").includes(".archive-summary"),
);
check(
  "Projects 的資訊卡外觀由 Projects 自己擁有",
  /\.info-card\s*\{/.test(readText("features/projects/styles.css")) &&
    /\.empty-card\s*\{/.test(readText("features/projects/styles.css")) &&
    !readText("features/about/styles.css").includes(".info-card") &&
    !readText("features/about/styles.css").includes(".empty-card"),
);

const sharedCss = ["css/base.css", "css/experience/reading.css", "css/experience/responsive.css"]
  .map(readText)
  .join("\n");
const forbiddenSharedSelector =
  /\.(?:discipline-manifesto|cognition-manifesto|survival-lede|fiction-work|project-work|survival-(?:major-node|subnode|reference)|period-meta-bar|period-heading|secondary-zh|portal-title|about-panel)(?=\s|[,:{>+~]|$)/;
const forbiddenSharedSelectorSamples = [
  ".discipline-manifesto { color: red; }",
  ".cognition-manifesto > p { color: red; }",
  ".survival-lede:hover { color: red; }",
  ".fiction-work { color: red; }",
  ".project-work { color: red; }",
  ".survival-major-node { color: red; }",
  ".period-meta-bar { color: red; }",
  ".period-heading { color: red; }",
  ".secondary-zh { color: red; }",
  ".portal-title { color: red; }",
  ".about-panel { color: red; }",
];
check(
  "CSS 所有權檢查器能辨識禁止的 Feature selector",
  forbiddenSharedSelectorSamples.every((sample) => forbiddenSharedSelector.test(sample)) &&
    !forbiddenSharedSelector.test(".archive-section { color: red; }"),
);
check("全站共用 CSS 不再直接定義功能專屬布局", !forbiddenSharedSelector.test(sharedCss));

const obsoleteSurvivalSelectors = [
  /\.survival-purpose(?=\s|[,:{>+~]|$)/,
  /\.survival-section-head(?=\s|[,:{>+~]|$)/,
  /\.survival-branches(?=\s|[,:{>+~]|$)/,
  /\.survival-node(?=\s|[,:{>+~]|$)/,
  /\.survival-detail-grid(?=\s|[,:{>+~]|$)/,
  /\.survival-next-grid(?=\s|[,:{>+~]|$)/,
];
const obsoleteSelectorSamples = [
  ".survival-purpose { }",
  ".survival-section-head:hover { }",
  ".survival-branches > div { }",
  ".survival-node { }",
  ".survival-detail-grid { }",
  ".survival-next-grid { }",
];
check(
  "舊版 Survival Skills selector 檢查器能辨識空白與偽類",
  obsoleteSurvivalSelectors.every((pattern, index) =>
    pattern.test(obsoleteSelectorSamples[index]),
  ) && !obsoleteSurvivalSelectors.some((pattern) => pattern.test(".survival-node-new { }")),
);
const obsoleteSurvivalHits = cssFiles.flatMap((path) =>
  obsoleteSurvivalSelectors
    .filter((pattern) => pattern.test(readText(path)))
    .map((pattern) => path + ": " + pattern),
);
check(
  "已清除舊版 Survival Skills 無效選擇器",
  obsoleteSurvivalHits.length === 0,
  obsoleteSurvivalHits.join(", "),
);

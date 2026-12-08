import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { check, readText, walkFiles, root } from "./shared.mjs";

const html = readText("index.html");
const templateFiles = walkFiles("features")
  .filter((path) => path.endsWith(".html"))
  .sort();
const markup = templateFiles.map(readText).join("\n");
const featureManifest = JSON.parse(readText("features/manifest.json"));
const expectedTemplateCount = featureManifest.features.reduce(
  (count, feature) => count + feature.routeTypes.length,
  0,
);
const allMarkup = html + "\n" + markup;
const templateRoots = templateFiles.map((path) => ({
  path,
  source: readText(path),
  roots: (readText(path).match(/<div id="[^"]+" class="view[^"]*">/g) || []).length,
}));
check(
  "每個 route type 都有一個 Feature 模板，且只有一個 view 根元素",
  templateRoots.length === expectedTemplateCount && templateRoots.every((item) => item.roots === 1),
  templateRoots
    .filter((item) => item.roots !== 1)
    .map((item) => item.path)
    .join(", "),
);

const inlineScripts = templateFiles.filter((path) => /<script\b/i.test(readText(path)));
const inlineHandlers = templateFiles.filter((path) => /\son[a-z]+\s*=/i.test(readText(path)));
check(
  "Feature 模板不包含 script 區塊或 inline event handler",
  inlineScripts.length === 0 && inlineHandlers.length === 0,
  [...inlineScripts, ...inlineHandlers].join(", "),
);

const localResources = [...allMarkup.matchAll(/\b(?:src|href)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((value) => !/^(?:https?:|\/\/|#|mailto:|tel:|data:|javascript:)/i.test(value))
  .map((value) => decodeURIComponent(value.split(/[?#]/, 1)[0]))
  .filter(Boolean);
const missingResources = localResources.filter(
  (path) => !existsSync(resolve(root, path.replace(/^\/+/, ""))),
);
check("所有 HTML 本地資源都存在", missingResources.length === 0, missingResources.join(", "));

const ids = [...allMarkup.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
check(
  "網站外殼與模板的 HTML ID 不重複",
  duplicates.length === 0,
  [...new Set(duplicates)].join(", "),
);

const appJsFiles = [...walkFiles("js"), ...walkFiles("shared"), ...walkFiles("features")].filter(
  (path) => path.endsWith(".js"),
);
const generatedIds = new Set();
const domReferences = new Set();
for (const path of appJsFiles) {
  const source = readText(path);
  for (const match of source.matchAll(/(?:byId|getElementById)\(\s*(['"])([^'"]+)\1\s*\)/g))
    domReferences.add(match[2]);
  for (const match of source.matchAll(/\.id\s*=\s*(['"])([^'"]+)\1/g)) generatedIds.add(match[2]);
}
const missingDomReferences = [...domReferences].filter(
  (id) => !ids.includes(id) && !generatedIds.has(id),
);
check(
  "JavaScript 固定 DOM ID 均能對應模板或動態產生元素",
  missingDomReferences.length === 0,
  missingDomReferences.sort().join(", "),
);

const imageReferences = new Set();
for (const path of [...appJsFiles, "index.html", ...templateFiles]) {
  for (const match of readText(path).matchAll(/\bimages\/[A-Za-z0-9._/-]+/g))
    imageReferences.add(match[0]);
}
const missingImages = [...imageReferences].filter((path) => !existsSync(resolve(root, path)));
check("程式與模板引用的圖片都存在", missingImages.length === 0, missingImages.join(", "));

for (const path of templateFiles) {
  const source = readText(path);
  const brands = [...source.matchAll(/<button\b[^>]*class="[^"]*\bbrand\b[^"]*"[^>]*>/g)].map(
    (match) => match[0],
  );
  const parents = [...source.matchAll(/<button\b[^>]*class="[^"]*\bback-link\b[^"]*"[^>]*>/g)].map(
    (match) => match[0],
  );
  if (brands.length)
    check(
      path + " 品牌按鈕明確指向首頁",
      brands.every((tag) => /data-route="#home"/.test(tag)),
    );
  if (parents.length)
    check(
      path + " 返回按鈕使用 parent 導覽契約",
      parents.every((tag) => /data-nav="parent"/.test(tag)),
    );
}

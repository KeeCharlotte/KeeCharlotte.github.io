export const byId = (id) => document.getElementById(id);

export function inferredTextLang(value) {
  const text = String(value ?? "");
  const cjk = (text.match(/[\u3400-\u9fff]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return cjk > latin ? "zh-Hant" : "";
}

export function applyLanguageTags(root) {
  if (!root) return;

  root.querySelectorAll("*").forEach((element) => {
    const direct = [...element.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.nodeValue || "")
      .join("")
      .trim();
    const lang = inferredTextLang(direct);
    if (lang) element.lang = lang;
  });
}

export function activateView(id) {
  const nextView = byId(id);
  if (!nextView) return;

  const currentView = document.querySelector(".view.active");
  if (currentView !== nextView) {
    currentView?.classList.remove("active");
    nextView.classList.add("active");
  }
}

export function makeText(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;

  const lang = inferredTextLang(text);
  if (lang) element.lang = lang;
  return element;
}

function normalizeCognitionBreaks(text) {
  const value = String(text ?? "");
  return value.split(String.fromCharCode(92) + "n").join(String.fromCharCode(10));
}

export function makeCognitionMultiline(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;

  const lines = normalizeCognitionBreaks(text).replace(/\r\n?/g, "\n").split("\n");
  lines.forEach((line, index) => {
    if (index) element.appendChild(document.createElement("br"));
    element.appendChild(document.createTextNode(line));
  });
  return element;
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return char;
    }
  });
}

/* Shared element factory used by feature renderers. */
export function el(tag, className = "", text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

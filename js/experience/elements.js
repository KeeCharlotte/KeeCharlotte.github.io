export function createElement(tagName, className = "", text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function routeLink(label, route, className = "", up = false) {
  const anchor = createElement("a", className, label);
  anchor.href = route;
  anchor.dataset.route = route;
  if (up) anchor.dataset.up = "true";
  return anchor;
}

export function replaceButtonWithLink(button, route, up = false) {
  const anchor = routeLink(undefined, route, button.className, up);
  for (const attribute of button.attributes) {
    if (["class", "type", "data-nav"].includes(attribute.name)) continue;
    anchor.setAttribute(attribute.name, attribute.value);
  }
  anchor.append(...button.childNodes);
  button.replaceWith(anchor);
  return anchor;
}

import { CategoryRegistry } from "../../shared/content-registry.js";
import { PageRegistry } from "../../js/page-registry.js";
import { activateView, byId, makeText } from "../../shared/dom.js";

/* Ability directory rendering. Category definitions are owned by CategoryRegistry. */
function renderAbilityIndex() {
  const root = byId("abilityCategoryList");
  const definitions = CategoryRegistry.list();
  root.replaceChildren();

  ["left", "right"].forEach((groupName) => {
    const group = document.createElement("section");
    group.className = "ability-group";
    const grid = document.createElement("div");
    grid.className = "category-grid";

    definitions
      .filter((category) => category.group === groupName)
      .forEach((category) => {
        const button = document.createElement("button");
        button.className = "category" + (category.available ? " available" : "");
        button.type = "button";
        button.dataset.route = "#ability/" + encodeURIComponent(category.slug);
        button.append(
          makeText("span", "category-title", category.title),
          makeText("span", "category-dot", ""),
        );
        button.lastElementChild.setAttribute("aria-hidden", "true");
        grid.appendChild(button);
      });

    group.appendChild(grid);
    root.appendChild(group);
  });

  const columns = [...root.querySelectorAll(".category-grid")].map((grid) => [...grid.children]);
  const ordered = [];
  for (let row = 0; row < Math.max(0, ...columns.map((column) => column.length)); row++) {
    columns.forEach((column) => {
      if (column[row]) ordered.push(column[row]);
    });
  }
  root.replaceChildren(...ordered);
}

PageRegistry.register("ability", () => {
  renderAbilityIndex();
  activateView("abilityPage");
  document.title = "Ability — KeeCharlotte";
});

PageRegistry.registerTemplate("ability", "features/ability/index.html");

/* Generic category index rendering. Page-specific project cards are assembled here. */

function renderCategoryPage(category) {
  byId("categoryEyebrow").textContent = "Ability · " + category;
  byId("categoryTitle").textContent = category;

  const meta = categoryMeta[category] || {
    introEn: "A record of projects in this category.",
    introZh: "這裡紀錄此分類目前的專案。"
  };
  byId("categoryIntroEn").textContent = meta.introEn;
  byId("categoryIntroZh").textContent = meta.introZh;

  const list = byId("projectList");
  const categoryProjects = projects[category] || [];
  list.replaceChildren();

  if (!categoryProjects.length) {
    const empty = document.createElement("section");
    empty.className = "empty-card";
    empty.append(
      makeText("h3", "", "No projects yet"),
      makeText("p", "", "This section is currently empty. More works will be added in the future")
    );
    list.appendChild(empty);
    return;
  }

  categoryProjects.forEach((project, index) => {
    const card = document.createElement("button");
    card.className = "fiction-work project-work" + (project.status === "Completed" ? " completed" : "");
    card.type = "button";
    card.dataset.index = String(index);

    const heading = document.createElement("span");
    heading.className = "project-work-heading";
    const title = makeText("span", "project-work-title", project.name);
    const aliasText = project.engineeringName || project.nameZh || "";
    if (aliasText) {
      const alias = makeText("span", "project-work-zh", aliasText);
      alias.dataset.projectAlias = "true";
      alias.style.display = "block";
      alias.style.marginTop = "6px";
      alias.style.fontFamily = "var(--sans)";
      title.append(document.createTextNode(" "), alias);
    }
    heading.appendChild(title);

    const description = document.createElement("span");
    description.className = "project-work-description";
    description.append(
      makeText("span", "project-work-description-en", project.summaryEn || project.descriptionEn || ""),
      makeText("span", "project-work-description-zh", project.summaryZh || project.descriptionZh || "")
    );

    const start = document.createElement("span");
    start.className = "project-work-start";
    start.append(
      makeText("span", "fiction-meta-label", "Start"),
      makeText("span", "fiction-meta-value", project.start || "—")
    );

    const status = makeText("span", "fiction-status", project.status || "");
    const metaGroup = document.createElement("span");
    metaGroup.className = "project-meta";
    metaGroup.append(start, status);
    card.append(heading, description, metaGroup);
    list.appendChild(card);
  });
}

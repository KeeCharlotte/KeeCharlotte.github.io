import "../../data/games.js";
import "../../data/software.js";
import { CategoryRegistry, ContentCatalog } from "../../data/registry.js";
import { PageRegistry } from "../page-registry.js";
import { AppState } from "../state.js";
import { activateView, byId, makeText, el } from "../dom.js";

/* Project page rendering. This module owns project-specific DOM and presentation. */

function appendProjectAlias(title, project, includeChinese = false) {
  const aliasText = project?.engineeringName || (includeChinese ? project?.nameZh : "");
  if (!title || !aliasText || title.querySelector("[data-project-alias]")) return;
  const alias = makeText("span", "project-work-zh", aliasText);
  alias.dataset.projectAlias = "true";
  alias.style.display = "block";
  alias.style.marginTop = "6px";
  alias.style.fontFamily = "var(--sans)";
  title.append(document.createTextNode(" "), alias);
}

function renderProjectOverview(view, project) {
    const grid = byId('projectStatus').closest('.info-grid');
    const technology = byId('projectTechnology').closest('.info-card');
    const title = byId('projectTitle');
    if (!view.querySelector('.project-intro')) {
      const eyebrow = title.previousElementSibling;
      const header = el('header', 'project-intro');
      eyebrow.before(header);
      header.append(eyebrow, title, byId('projectDescriptionEn'), byId('projectDescriptionZh'));
    }
    let overview = byId('projectOverview');
    if (!overview) {
      overview = el('div', 'project-overview'); overview.id = 'projectOverview';
      grid.insertBefore(overview, technology);
    }
    let more = byId('projectReadMore');
    if (!more) {
      more = el('p', 'project-read-more'); more.id = 'projectReadMore'; more.lang = 'zh-Hant';
      byId('githubLink').before(more);
    }
    const detail = project?.overview;
    // Rebuild only this shared detail region so project switches cannot retain another project's copy.
    overview.replaceChildren();
    overview.hidden = !detail; more.hidden = !detail;
    more.textContent = detail?.more || '';
    byId('githubLink').classList.toggle('has-project-context', Boolean(detail));
    if (!detail) return;
    const paragraph = text => {
      const p = el('p', 'project-section-copy', text); p.lang = 'zh-Hant'; return p;
    };
    const section = (id, heading) => {
      const node = el('section', 'project-section');
      const h = el('h2', 'project-section-title', heading); h.id = id;
      h.dataset.tocLabel = heading.split(' · ').at(-1);
      node.setAttribute('aria-labelledby', id); node.append(h); overview.append(node);
      return node;
    };
    // Optional, text-only sections share existing styles and chapter navigation.
    const reference = (parent, link) => {
      if (!link) return;
      const a = el('a', 'github-button has-project-context', link.label + ' ↗');
      a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.lang = 'zh-Hant'; parent.append(a);
    };
    const group = (id, data) => {
      if (!data?.items?.length) return;
      const node = section(id, data.heading);
      const rows = el('div', 'project-highlights');
      data.items.forEach(item => {
        const row = el('div', 'project-highlight'); row.lang = 'zh-Hant';
        row.append(el('h3', 'project-item-title', item.title), paragraph(item.text));
        rows.append(row);
      });
      node.append(rows);
      if (data.note) {
        const note = el('p', 'project-example-note', data.note); note.lang = 'zh-Hant';
        node.append(note);
      }
      reference(node, data.link);
    };
    group('project-scope', detail.scope);
    if (detail.highlights?.length) {
      const focus = section('project-focus', detail.focusTitle);
      const highlights = el('div', 'project-highlights');
      detail.highlights.forEach(item => {
        const row = el('div', 'project-highlight'); row.lang = 'zh-Hant';
        row.append(el('h3', 'project-item-title', item.title), paragraph(item.text));
        highlights.append(row);
      });
      focus.append(highlights);
    }
    if (detail.workflow?.length) {
      const flow = section('project-workflow', detail.workflowTitle || 'Workflow · 流程概覽');
      const detailed = Boolean(detail.workflowIntro);
      if (detailed) {
        flow.classList.add('project-controlled-workflow');
        const intro = paragraph(detail.workflowIntro); intro.classList.add('project-workflow-intro');
        flow.append(intro);
        // Keep earlier links to the merged highlights section working.
        if (!detail.highlights?.length) {
          flow.id = 'project-focus'; flow.dataset.chapter = 'true'; flow.tabIndex = -1;
        }
      }
      const steps = el('ol', 'project-workflow'); steps.lang = 'zh-Hant';
      steps.classList.toggle('project-workflow-detailed', detailed);
      steps.setAttribute('role', 'list');
      detail.workflow.forEach((item, index) => {
        const step = el('li');
        const copy = detailed ? el('div', 'project-workflow-copy') : step;
        if (detailed) {
          const number = el('span', 'project-step-number', String(index + 1).padStart(2, '0'));
          number.setAttribute('aria-hidden', 'true'); step.append(number, copy);
        }
        copy.append(el('h3', 'project-item-title', item.title), paragraph(item.text));
        if (item.control) {
          const control = el('p', 'project-workflow-control');
          control.append(el('strong', '', item.control)); copy.append(control);
        }
        if (item.branch) {
          const branch = el('p', 'project-workflow-branch');
          branch.append(el('strong', '', item.branch.label + '：'), document.createTextNode(item.branch.text));
          copy.append(branch);
        }
        steps.append(step);
      });
      flow.append(steps);
      if (detail.workflowControls?.length) {
        const controls = el('div', 'project-workflow-controls'); controls.lang = 'zh-Hant';
        controls.append(el('h3', 'project-item-title', '貫穿整個流程的控制'));
        const list = el('ul', 'project-control-list'); list.setAttribute('role', 'list');
        detail.workflowControls.forEach(text => list.append(el('li', '', text)));
        controls.append(list); flow.append(controls);
      }
      if (detail.workflowNote) {
        const note = el('p', 'project-example-note', detail.workflowNote); note.lang = 'zh-Hant';
        flow.append(note);
      }
    }
    group('project-cases', detail.cases);
    group('project-progress', detail.progress);
    const example = section('project-example', detail.example.heading);
    const exampleTitle = el('h3', 'project-item-title', detail.example.title); exampleTitle.lang = 'zh-Hant';
    const note = el('p', 'project-example-note', detail.example.note); note.lang = 'zh-Hant';
    example.append(exampleTitle, paragraph(detail.example.text), note);
    reference(example, detail.example.link);
    const role = section('project-role', 'My role · 我的角色');
    detail.role.forEach(text => role.append(paragraph(text)));
    reference(role, detail.roleLink);
  }

function renderProjectTechnologies(project) {
    const value = byId('projectTechnology');
    const card = value.closest('.info-card');
    const grid = card.closest('.info-grid');
    const groups = Array.isArray(project?.technologyGroups) ? project.technologyGroups : [];
    // The project view is shared: clear groups before showing another project.
    card.querySelector('.technology-list')?.remove();
    grid.classList.toggle('has-technology-groups', groups.length > 0);
    card.classList.toggle('technology-card', groups.length > 0);
    value.hidden = groups.length > 0;
    if (!groups.length) return;
    const list = el('dl', 'technology-list');
    groups.forEach(group => {
      const row = el('div', 'technology-row');
      row.append(el('dt', '', group.label), el('dd', '', group.value));
      list.append(row);
    });
    card.append(list);
  }

function renderProjectPage(project, category) {
  byId("projectTitle").textContent = project.name;
  appendProjectAlias(byId("projectTitle"), project, true);
  byId("projectDescriptionEn").textContent = project.descriptionEn || "";
  byId("projectDescriptionZh").textContent = project.descriptionZh || "";
  byId("projectStatus").textContent = project.status;
  byId("projectStart").textContent = project.start || "—";
  byId("projectTechnology").textContent = project.technology || "—";
  byId("projectBackLink").textContent = "← " + category;
  byId("githubLink").href = project.github;
  byId("githubLink").textContent = (project.sourceLabel || "View source code") + " ↗";

  const view = byId("projectPage");
  renderProjectOverview(view, project);
  renderProjectTechnologies(project);
}

PageRegistry.register("project-detail", (route) => {
  const category = CategoryRegistry.get(route.categorySlug);
  const project = category && ContentCatalog.getEntry(category.slug, route.entrySlug);
  if (!category) return PageRegistry.render({ type: "ability" });
  if (!project) return PageRegistry.render({ type: "category", categorySlug: category.slug });

  AppState.currentCategory = category.title;
  renderProjectPage(project, category.title);
  activateView("projectPage");
  document.title = project.name + " — KeeCharlotte";
});

PageRegistry.registerTemplate("project-detail", "features/projects/detail.html");

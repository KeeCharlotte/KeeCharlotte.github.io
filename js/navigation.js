function showPortal() {
  activateView("portalPage");
  document.title = "KeeCharlotte — Life Portfolio";
}

function showAbility() {
  renderAbilityIndex();
  activateView("abilityPage");
  document.title = "Ability — KeeCharlotte";
}

function showAbout() {
  activateView("aboutPage");
  document.title = "About me — KeeCharlotte";
}

function showCognition() {
  const category = CategoryRegistry.get("cognition");
  currentCategory = category.title;
  currentCognitionTheme = "";
  renderCognitionIndex();
  activateView("cognitionPage");
  document.title = category.title + " — KeeCharlotte";
}

function openCognitionTheme(slug) {
  const category = CategoryRegistry.get("cognition");
  const theme = ContentCatalog.getEntry(category.slug, slug);
  if (!theme) return showCognition();
  currentCategory = category.title;
  currentCognitionTheme = slug;
  renderCognitionTheme(theme);
  activateView("cognitionDetailPage");
  document.title = theme.title + " — " + category.title + " — KeeCharlotte";
}

function showFiction() {
  const category = CategoryRegistry.get("fiction");
  currentCategory = category.title;
  currentFictionWork = "";
  renderFictionIndex();
  activateView("fictionPage");
  document.title = category.title + " — KeeCharlotte";
}

function openFictionWork(slug) {
  const category = CategoryRegistry.get("fiction");
  const work = ContentCatalog.getEntry(category.slug, slug);
  if (!work) return showFiction();
  currentCategory = category.title;
  currentFictionWork = slug;
  renderFictionDetail(work);
  activateView("fictionDetailPage");
  document.title = work.title + " — KeeCharlotte";
}

function showDiscipline() {
  const category = CategoryRegistry.get("discipline");
  currentCategory = category.title;
  renderDisciplineIndex();
  activateView("disciplinePage");
  document.title = category.title + " — KeeCharlotte";
}

function openDisciplinePeriod(slug) {
  const category = CategoryRegistry.get("discipline");
  const period = ContentCatalog.getEntry(category.slug, slug);
  if (!period || !renderDisciplinePeriod(slug)) return showDiscipline();
  currentCategory = category.title;
  activateView("disciplinePeriodPage");
  document.title = period.detail.title + " — KeeCharlotte";
}

function openCategory(categorySlug) {
  const category = CategoryRegistry.get(categorySlug);
  if (!category) return showAbility();
  currentCategory = category.title;
  renderCategoryPage(category.slug);
  activateView("categoryPage");
  document.title = category.title + " — KeeCharlotte";
}

function openProject(categorySlug, entrySlug) {
  const category = CategoryRegistry.get(categorySlug);
  const project = category && ContentCatalog.getEntry(category.slug, entrySlug);
  if (!category || !project) return openCategory(categorySlug);
  currentCategory = category.title;
  renderProjectPage(project, category.title);
  activateView("projectPage");
  document.title = project.name + " — KeeCharlotte";
}

function showSurvival() {
  const category = CategoryRegistry.get("survival-skills");
  currentCategory = category.title;
  renderSurvivalIndex();
  activateView("survivalPage");
  document.title = category.title + " — KeeCharlotte";
}

function openSurvivalCategory(sectionSlug) {
  const category = CategoryRegistry.get("survival-skills");
  const section = ContentCatalog.getSection(category.slug, sectionSlug);
  if (!section || !renderSurvivalCategory(sectionSlug)) return showSurvival();
  currentCategory = category.title;
  activateView("survivalCategoryPage");
  document.title = (section.title || section.titleEn) + " — " + category.title + " — KeeCharlotte";
}

function openSurvivalDetail(sectionSlug, entrySlug) {
  const category = CategoryRegistry.get("survival-skills");
  const entry = ContentCatalog.getSectionEntry(category.slug, sectionSlug, entrySlug);
  if (!entry || !renderSurvivalDetail(sectionSlug, entrySlug)) return openSurvivalCategory(sectionSlug);
  currentCategory = category.title;
  activateView("survivalDetailPage");
  document.title = entry.titleEn + " — " + category.title + " — KeeCharlotte";
}

/**
 * Page Controller: receives normalized route descriptors.
 * It does not parse URLs or inspect category-specific data stores.
 */
function renderRoutePage(route) {
  switch (route.type) {
    case "home": showPortal(); break;
    case "about": showAbout(); break;
    case "ability": showAbility(); break;
    case "fiction-index": showFiction(); break;
    case "fiction-detail": openFictionWork(route.entrySlug); break;
    case "discipline-index": showDiscipline(); break;
    case "discipline-detail": openDisciplinePeriod(route.entrySlug); break;
    case "cognition-index": showCognition(); break;
    case "cognition-detail": openCognitionTheme(route.entrySlug); break;
    case "survival-index": showSurvival(); break;
    case "survival-category": openSurvivalCategory(route.sectionSlug); break;
    case "survival-detail": openSurvivalDetail(route.sectionSlug, route.entrySlug); break;
    case "category": openCategory(route.categorySlug); break;
    case "project-detail": openProject(route.categorySlug, route.entrySlug); break;
    default: showPortal();
  }
}

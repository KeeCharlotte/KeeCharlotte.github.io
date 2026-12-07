function showPortal(){
  activateView("portalPage");
  document.title="KeeCharlotte — Life Portfolio"
}

function showAbility(){
  activateView("abilityPage");
  document.title="Ability — KeeCharlotte"
}

function showAbout(){
  activateView("aboutPage");
  document.title="About me — KeeCharlotte"
}

function showCognition(){
  currentCategory="Cognition";
  currentCognitionTheme="";
  renderCognitionIndex();
  activateView("cognitionPage");
  document.title="Cognition — KeeCharlotte"
}

function openCognitionTheme(slug){
  const theme=cognitionThemes[slug];
  if(!theme){
    showCognition();
    return
  }
  currentCategory="Cognition";
  currentCognitionTheme=slug;
  renderCognitionTheme(theme);
  activateView("cognitionDetailPage");
  document.title=theme.title+" — Cognition — KeeCharlotte"
}

function showFiction(){
  currentCategory="Fiction";
  currentFictionWork="";
  renderFictionIndex();
  activateView("fictionPage");
  document.title="Fiction — KeeCharlotte"
}

function openFictionWork(slug){
  const work = fictionWorks[slug];
  if (!work) {
    showFiction();
    return;
  }
  currentCategory = "Fiction";
  currentFictionWork = slug;
  renderFictionDetail(work);
  activateView("fictionDetailPage");
  document.title = work.title + " — KeeCharlotte";
}

function showDiscipline(){
  currentCategory="Discipline";
  renderDisciplineIndex();
  activateView("disciplinePage");
  document.title="Discipline — KeeCharlotte"
}

function openDisciplinePeriod(slug="2022-08-2022-11"){
  if(!renderDisciplinePeriod(slug)){
    showDiscipline();
    return
  }
  currentCategory="Discipline";
  activateView("disciplinePeriodPage");
  document.title="High School · Second Year — KeeCharlotte"
}

function openCategory(category){
  currentCategory = category;
  if (category === "Fiction") return showFiction();
  if (category === "Discipline") return showDiscipline();
  if (category === "Cognition") return showCognition();
  if (category === "Survival Skills") return showSurvival();

  renderCategoryPage(category);
  activateView("categoryPage");
  document.title = category + " — KeeCharlotte";
}

function openProject(category,index){
  const project = projects[category]?.[index];
  if (!project) {
    openCategory(category);
    return;
  }
  currentCategory = category;
  renderProjectPage(project, category);
  activateView("projectPage");
  document.title = project.name + " — KeeCharlotte";
}

function showSurvival(){
  currentCategory="Survival Skills";
  renderSurvivalIndex();
  activateView("survivalPage");
  document.title="Survival Skills — KeeCharlotte"
}

function openSurvivalCategory(slug="situation-assessment"){
  if(slug!=="situation-assessment"||!renderSurvivalCategory(slug)){
    showSurvival();
    return
  }
  currentCategory="Survival Skills";
  activateView("survivalCategoryPage");
  document.title="Situation Assessment — Survival Skills — KeeCharlotte"
}

function openSurvivalDetail(slug){
  if(!renderSurvivalDetail(slug)){
    openSurvivalCategory("situation-assessment");
    return
  }
  currentCategory="Survival Skills";
  activateView("survivalDetailPage");
  document.title=survivalAssessmentNodes[slug].titleEn+" — Survival Skills — KeeCharlotte"
}


/**
 * Page Controller: receives a normalized route descriptor from Router and
 * delegates rendering to the existing page renderers.
 */
function renderRoutePage(route) {
  switch (route.type) {
    case "home":
      showPortal();
      break;
    case "about":
      showAbout();
      break;
    case "ability":
      showAbility();
      break;
    case "fiction-index":
      showFiction();
      break;
    case "fiction-detail":
      openFictionWork(route.slug);
      break;
    case "discipline-index":
      showDiscipline();
      break;
    case "discipline-detail":
      openDisciplinePeriod(route.slug);
      break;
    case "cognition-index":
      showCognition();
      break;
    case "cognition-detail":
      openCognitionTheme(route.slug);
      break;
    case "survival-index":
      showSurvival();
      break;
    case "survival-category":
      openSurvivalCategory(route.slug);
      break;
    case "survival-detail":
      openSurvivalDetail(route.detailSlug);
      break;
    case "category":
      openCategory(route.category);
      break;
    case "project-detail":
      openProject(route.category, route.index);
      break;
    default:
      showPortal();
  }
}

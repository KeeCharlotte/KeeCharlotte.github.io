function currentHash(){
  return (window.location.hash||"#home").split("?")[0]
}

function setHash(hash){
  if(currentHash()!==hash)history.pushState({route:hash,from:currentHash()},"",hash)
}

function showPortal(push=true){
  activateView("portalPage");
  if(push)setHash("#home");
  document.title="KeeCharlotte — Life Portfolio"
}

function showAbility(push=true){
  activateView("abilityPage");
  if(push)setHash("#ability");
  document.title="Ability — KeeCharlotte"
}

function showAbout(push=true){
  activateView("aboutPage");
  if(push)setHash("#about");
  document.title="About me — KeeCharlotte"
}

function showCognition(push=true){
  currentCategory="Cognition";
  currentCognitionTheme="";
  renderCognitionIndex();
  activateView("cognitionPage");
  if(push)setHash("#ability/Cognition");
  document.title="Cognition — KeeCharlotte"
}

function openCognitionTheme(slug,push=true){
  const theme=cognitionThemes[slug];
  if(!theme){
    showCognition(push);
    return
  }
  currentCategory="Cognition";
  currentCognitionTheme=slug;
  renderCognitionTheme(theme);
  activateView("cognitionDetailPage");
  if(push)setHash("#ability/Cognition/"+slug);
  document.title=theme.title+" — Cognition — KeeCharlotte"
}

function showFiction(push=true){
  currentCategory="Fiction";
  currentFictionWork="";
  renderFictionIndex();
  activateView("fictionPage");
  if(push)setHash("#ability/Fiction");
  document.title="Fiction — KeeCharlotte"
}

function openFictionWork(slug,push=true){
  const work=fictionWorks[slug];
  if(!work){
    showFiction(push);
    return
  }
  currentCategory="Fiction";
  currentFictionWork=slug;
  document.getElementById("fictionDetailPurpose").textContent=fictionPageData.detailPurpose;
  document.getElementById("fictionDetailPeriod").textContent="Period · "+work.period;
  document.getElementById("fictionDetailTitle").textContent=work.title;
  document.getElementById("fictionDetailSubtitle").textContent=work.subtitle;
  renderFictionDetailBody(work);
  activateView("fictionDetailPage");
  if(push)setHash("#ability/Fiction/"+slug);
  document.title=work.title+" — KeeCharlotte"
}

function showDiscipline(push=true){
  currentCategory="Discipline";
  renderDisciplineIndex();
  activateView("disciplinePage");
  if(push)setHash("#ability/Discipline");
  document.title="Discipline — KeeCharlotte"
}

function openDisciplinePeriod(slug="2022-08-2022-11",push=true){
  if(!renderDisciplinePeriod(slug)){
    showDiscipline(push);
    return
  }
  currentCategory="Discipline";
  activateView("disciplinePeriodPage");
  if(push)setHash("#ability/Discipline/2022-08-2022-11");
  document.title="High School · Second Year — KeeCharlotte"
}

function openCategory(category,push=true){
  currentCategory=category;
  if(category==="Fiction"){
    showFiction(push);
    return
  }
  if(category==="Discipline"){
    showDiscipline(push);
    return
  }
  if(category==="Cognition"){
    showCognition(push);
    return
  }
  if(category==="Survival Skills"){
    showSurvival(push);
    return
  }
  activateView("categoryPage");
  document.getElementById("categoryEyebrow").textContent="Ability · "+category;
  document.getElementById("categoryTitle").textContent=category;
  const meta=categoryMeta[category]||{introEn:"A record of projects in this category.",introZh:"這裡紀錄此分類目前的專案。"};
  document.getElementById("categoryIntroEn").textContent=meta.introEn;
  document.getElementById("categoryIntroZh").textContent=meta.introZh;
  const list=document.getElementById("projectList");
  const categoryProjects=projects[category]||[];
  list.replaceChildren();
  if(!categoryProjects.length){
    const empty=document.createElement("section");
    empty.className="empty-card";
    empty.append(makeText("h3","","No projects yet"),makeText("p","","This section is currently empty. More works will be added in the future"));
    list.appendChild(empty)
  }else categoryProjects.forEach((project,index)=>{
    const element=document.createElement("button");
    element.className="fiction-work project-work"+(project.status==="Completed"?" completed":"");
    element.type="button";
    element.onclick=()=>openProject(index);
    const heading=document.createElement("span");
    heading.className="project-work-heading";
    heading.appendChild(makeText("span","project-work-title",project.name));
    if(project.nameZh)heading.appendChild(makeText("span","project-work-zh",project.nameZh));
    const description=document.createElement("span");
    description.className="project-work-description";
    description.append(makeText("span","project-work-description-en",project.summaryEn||project.descriptionEn||""),makeText("span","project-work-description-zh",project.summaryZh||project.descriptionZh||""));
    const start=document.createElement("span");
    start.className="project-work-start";
    start.append(makeText("span","fiction-meta-label","Start"),makeText("span","fiction-meta-value",project.start||"—"));
    element.append(heading,description,start,makeText("span","fiction-status",project.status));
    list.appendChild(element)
  });
  if(push)setHash("#ability/"+encodeURIComponent(category));
  document.title=category+" — KeeCharlotte"
}

function openProject(index){
  const project=projects[currentCategory]?.[index];
  if(!project){
    openCategory(currentCategory);
    return
  }
  renderProject(project);
  setHash("#ability/"+encodeURIComponent(currentCategory)+"/"+index)
}

function backOrFallback(expectedFrom,fallback){
  if(history.state?.from===expectedFrom){
    history.back();
    return
  }
  fallback()
}

function backToPortal(){
  backOrFallback("#home",()=>showPortal())
}

function backToAbility(){
  backOrFallback("#ability",()=>showAbility())
}

function backToFiction(){
  backOrFallback("#ability/Fiction",()=>showFiction())
}

function backToCognition(){
  backOrFallback("#ability/Cognition",()=>showCognition())
}

function backToDiscipline(){
  backOrFallback("#ability/Discipline",()=>showDiscipline())
}

function backToCategory(){
  const target=currentCategory?"#ability/"+encodeURIComponent(currentCategory):null;
  if(target&&history.state?.from===target){
    history.back();
    return
  }
  if(currentCategory)openCategory(currentCategory);
  else showAbility()
}

function routeFromHash(){
  const parts=currentHash().replace(/^#/,"").split("/");
  if(parts[0]==="ability"){
    if(!parts[1]){
      showAbility(false);
      return
    }
    const category=decodeURIComponent(parts[1]);
    if(category==="Fiction"){
      if(parts[2]&&fictionWorks[parts[2]])openFictionWork(parts[2],false);
      else showFiction(false);
      return
    }
    if(category==="Discipline"){
      if(parts[2]==="2022-08-2022-11")openDisciplinePeriod("2022-08-2022-11",false);
      else showDiscipline(false);
      return
    }
    if(category==="Cognition"){
      if(parts[2]&&cognitionThemes[parts[2]])openCognitionTheme(parts[2],false);
      else showCognition(false);
      return
    }
    if(category==="Survival Skills"){
      if(!parts[2]){
        showSurvival(false);
        return
      }
      if(parts[2]==="situation-assessment"){
        if(parts[3]&&survivalAssessmentNodes[parts[3]])openSurvivalDetail(parts[3],false);
        else openSurvivalCategory("situation-assessment",false);
        return
      }
      showSurvival(false);
      return
    }
    if(!Object.prototype.hasOwnProperty.call(projects,category)){
      showAbility(false);
      return
    }
    currentCategory=category;
    openCategory(category,false);
    if(parts[2]!==undefined){
      const index=Number(parts[2]);
      if(Number.isInteger(index)&&projects[category][index]){
        currentCategory=category;
        renderProject(projects[category][index])
      }

    }
    return
  }
  if(parts[0]==="about"){
    showAbout(false);
    return
  }
  showPortal(false)
}

function showSurvival(push=true){
  currentCategory="Survival Skills";
  renderSurvivalIndex();
  activateView("survivalPage");
  if(push)setHash("#ability/Survival%20Skills");
  document.title="Survival Skills — KeeCharlotte"
}

function openSurvivalCategory(slug="situation-assessment",push=true){
  if(slug!=="situation-assessment"||!renderSurvivalCategory(slug)){
    showSurvival(push);
    return
  }
  currentCategory="Survival Skills";
  activateView("survivalCategoryPage");
  if(push)setHash("#ability/Survival%20Skills/situation-assessment");
  document.title="Situation Assessment — Survival Skills — KeeCharlotte"
}

function openSurvivalDetail(slug,push=true){
  if(!renderSurvivalDetail(slug)){
    openSurvivalCategory("situation-assessment",push);
    return
  }
  currentCategory="Survival Skills";
  activateView("survivalDetailPage");
  if(push)setHash("#ability/Survival%20Skills/situation-assessment/"+slug);
  document.title=survivalAssessmentNodes[slug].titleEn+" — Survival Skills — KeeCharlotte"
}

function backToSurvival(){
  backOrFallback("#ability/Survival%20Skills",()=>showSurvival())
}

function backToSurvivalCategory(){
  backOrFallback("#ability/Survival%20Skills/situation-assessment",()=>openSurvivalCategory("situation-assessment"))
}

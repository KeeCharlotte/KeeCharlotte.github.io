function currentHash(){
  return (window.location.hash||"#home").split("?")[0]
}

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
  const work=fictionWorks[slug];
  if(!work){
    showFiction();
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
  document.title=work.title+" — KeeCharlotte"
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
  currentCategory=category;
  if(category==="Fiction"){
    showFiction();
    return
  }
  if(category==="Discipline"){
    showDiscipline();
    return
  }
  if(category==="Cognition"){
    showCognition();
    return
  }
  if(category==="Survival Skills"){
    showSurvival();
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
    element.dataset.index = String(index);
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
  document.title=category+" — KeeCharlotte"
}

function routeFromHash(){
  const parts=currentHash().replace(/^#/,"").split("/");
  if(parts[0]==="ability"){
    if(!parts[1]){
      showAbility();
      return
    }
    const category=decodeURIComponent(parts[1]);
    if(category==="Fiction"){
      if(parts[2]&&fictionWorks[parts[2]])openFictionWork(parts[2]);
      else showFiction();
      return
    }
    if(category==="Discipline"){
      if(parts[2]==="2022-08-2022-11")openDisciplinePeriod("2022-08-2022-11");
      else showDiscipline();
      return
    }
    if(category==="Cognition"){
      if(parts[2]&&cognitionThemes[parts[2]])openCognitionTheme(parts[2]);
      else showCognition();
      return
    }
    if(category==="Survival Skills"){
      if(!parts[2]){
        showSurvival();
        return
      }
      if(parts[2]==="situation-assessment"){
        if(parts[3]&&survivalAssessmentNodes[parts[3]])openSurvivalDetail(parts[3]);
        else openSurvivalCategory("situation-assessment");
        return
      }
      showSurvival();
      return
    }
    if(!Object.prototype.hasOwnProperty.call(projects,category)){
      showAbility();
      return
    }
    currentCategory=category;
    openCategory(category);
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
    showAbout();
    return
  }
  showPortal()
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

function renderFictionDetailBody(work){
  const body=document.getElementById("fictionDetailBody");
  body.replaceChildren();
  if(!work.detail)return;
  const detail=work.detail;
  const hero=document.createElement("section");
  hero.className="fiction-hero-grid";
  const coverWrap=document.createElement("div");
  coverWrap.className="fiction-cover-wrap";
  const cover=document.createElement("img");
  cover.className="fiction-cover";
  cover.src=detail.cover;
  cover.alt=work.title+" cover";
  cover.loading="eager";
  cover.decoding="async";
  cover.width=400;
  cover.height=600;
  coverWrap.appendChild(cover);
  const overview=document.createElement("div");
  overview.className="fiction-overview";
  const profileHead=document.createElement("div");
  profileHead.className="fiction-profile-head";
  profileHead.append(makeText("p","fiction-section-kicker","Work profile · 作品名片"),makeText("span","fiction-profile-period",work.period));
  overview.appendChild(profileHead);
  const profile=document.createElement("div");
  profile.className="fiction-profile";
  const authorRow=document.createElement("p");
  authorRow.className="fiction-profile-row";
  authorRow.append(makeText("span","fiction-profile-label-text","作者："),makeText("span","fiction-profile-author","KeeCharlotte"));
  const wordRow=document.createElement("p");
  wordRow.className="fiction-profile-row";
  wordRow.append(makeText("span","fiction-profile-label-text","總字數："),makeText("strong","fiction-profile-word-count",detail.wordCount+" 字"));
  const profileTags=document.createElement("div");
  profileTags.className="fiction-profile-tags";
  const tagLines=[detail.genres.slice(0,2),detail.genres.slice(2)];
  tagLines.forEach(tags=>{
    const line=document.createElement("div");
    line.className="fiction-profile-tag-line";
    tags.forEach(tag=>line.appendChild(makeText("span","fiction-profile-tag","#"+tag)));
    profileTags.appendChild(line)
  });
  profile.append(authorRow,wordRow,profileTags);
  overview.appendChild(profile);
  if(detail.thesisZh||detail.thesisEn){
    const thesis=document.createElement("blockquote");
    thesis.className="fiction-thesis";
    if(detail.thesisZh)thesis.appendChild(makeText("p","fiction-thesis-zh",detail.thesisZh));
    if(detail.thesisEn)thesis.appendChild(makeText("p","fiction-thesis-en",detail.thesisEn));
    overview.appendChild(thesis)
  }
  hero.append(coverWrap,overview);
  body.appendChild(hero);
  const synopsis=document.createElement("section");
  synopsis.className="fiction-section";
  const synopsisHead=document.createElement("div");
  synopsisHead.className="fiction-section-head";
  synopsisHead.append(makeText("h2","","簡介"),makeText("span","","Synopsis"));
  synopsis.append(synopsisHead,makeText("p","fiction-synopsis",detail.synopsis));
  body.appendChild(synopsis);
  const characterSection=document.createElement("section");
  characterSection.className="fiction-section";
  const characterHead=document.createElement("div");
  characterHead.className="fiction-section-head";
  characterHead.append(makeText("h2","","角色介紹"),makeText("span","","In Their Own Words"));
  characterSection.appendChild(characterHead);
  const voices=document.createElement("div");
  voices.className="fiction-character-voices";
  detail.characters.forEach((character,index)=>{
    const voice=document.createElement("article");
    voice.className="fiction-character-voice";
    const number=makeText("span","fiction-character-index",String(index+1).padStart(2,"0"));
    const content=document.createElement("div");
    const head=document.createElement("div");
    head.className="fiction-character-head";
    head.append(makeText("h3","fiction-character-name",character.name),makeText("span","fiction-character-meta",character.meta));
    content.append(head,makeText("p","fiction-character-text",character.text));
    voice.append(number,content);
    voices.appendChild(voice)
  });
  characterSection.appendChild(voices);
  body.appendChild(characterSection);
  const excerpt=document.createElement("section");
  excerpt.className="fiction-section";
  const excerptHead=document.createElement("div");
  excerptHead.className="fiction-section-head";
  excerptHead.append(makeText("h2","","故事片段"),makeText("span","","Excerpt"));
  excerpt.append(excerptHead,document.createElement("div"));
  excerpt.lastChild.className="fiction-empty";
  body.appendChild(excerpt);
  const full=document.createElement("section");
  full.className="fiction-section";
  const fullHead=document.createElement("div");
  fullHead.className="fiction-section-head";
  fullHead.append(makeText("h2","","看完整版"),makeText("span","","Full Version"));
  const fullLink=document.createElement("div");
  fullLink.className="fiction-full-link";
  fullLink.append(makeText("span","fiction-full-link-copy",""),makeText("span","fiction-full-link-value","—"));
  full.append(fullHead,fullLink);
  body.appendChild(full)
}

function renderCognitionIndex(){
  byId("cognitionPageEyebrow").textContent=cognitionPageData.eyebrow;
  byId("cognitionPageTitle").textContent=cognitionPageData.title;
  byId("cognitionIntroEn").textContent=cognitionPageData.introEn;
  byId("cognitionIntroZh").textContent=cognitionPageData.introZh;
  byId("cognitionIndexTitle").textContent=cognitionPageData.archiveTitle;
  const grid=document.getElementById("cognitionThemeGrid");
  grid.replaceChildren();
  let entries=0;
  cognitionThemeOrder.forEach(slug=>{
    const theme=cognitionThemes[slug];
    const isTheory=theme.type==="theory";
    entries+=isTheory?1:theme.reflections.length;
    const card=document.createElement("button");
    card.type="button";
    card.className="cognition-theme-card"+(isTheory?" developing":"");
    card.onclick=()=>openCognitionTheme(slug);
    const top=document.createElement("div");
    top.className="cognition-card-top";
    top.append(makeText("span","cognition-card-type",isTheory?"Developing theory":"Reflection theme"),makeText("span","cognition-card-count",isTheory?"Ongoing":String(theme.reflections.length).padStart(2,"0")+" reflections"));
    const title=makeText("span","cognition-card-title",theme.title);
    const subtitle=makeText("span","cognition-card-subtitle",theme.subtitle);
    const summary=makeText("p","cognition-card-summary",theme.summary);
    const arrow=makeText("span","cognition-card-arrow","→");
    card.append(top,title,subtitle,summary,arrow);
    grid.appendChild(card)
  });
  document.getElementById("cognitionIndexSummary").textContent=cognitionThemeOrder.length+" themes · "+entries+" entries"
}

function renderCognitionTheory(theme,target){
  const theory=theme.theory;
  const wrap=document.createElement("section");
  wrap.className="cognition-theory";
  const intro=document.createElement("div");
  intro.className="cognition-theory-intro";
  intro.append(makeText("p","cognition-theory-kicker","Original reasoning · ongoing"),makeText("p","cognition-theory-thesis",theory.thesis),makeText("p","cognition-theory-copy",theory.copy));
  const chain=document.createElement("div");
  chain.className="cognition-chain";
  theory.chain.forEach(item=>chain.appendChild(makeCognitionMultiline("div","cognition-chain-step",item)));
  const steps=document.createElement("div");
  steps.className="cognition-theory-steps";
  theory.steps.forEach((copy,index)=>{
    const row=document.createElement("div");
    row.className="cognition-theory-step";
    row.append(makeText("span","cognition-theory-step-num",String(index+1).padStart(2,"0")),makeText("p","",copy));
    steps.appendChild(row)
  });
  const change=document.createElement("div");
  change.className="cognition-theory-change";
  change.append(makeText("strong","",theory.changeTitle),makeText("p","",theory.change));
  wrap.append(intro,chain,steps,change);
  target.appendChild(wrap)
}

function renderCognitionTheme(theme){
  document.getElementById("cognitionDetailTitle").textContent=theme.title;
  document.getElementById("cognitionDetailSubtitle").textContent=theme.subtitle;
  document.getElementById("cognitionDetailEyebrow").textContent="Ability · Cognition";
  const content=document.getElementById("cognitionDetailContent");
  content.replaceChildren();
  if(theme.type==="theory"){
    document.getElementById("cognitionDetailMeta").textContent=theme.status;
    document.getElementById("cognitionDetailMeta").className="cognition-detail-status";
    renderCognitionTheory(theme,content);
    return
  }
  document.getElementById("cognitionDetailMeta").textContent=theme.reflections.length+" reflections";
  document.getElementById("cognitionDetailMeta").className="";
  const list=document.createElement("div");
  list.className="cognition-reflection-list";
  theme.reflections.forEach((reflection,index)=>{
    const article=document.createElement("article");
    article.className="cognition-reflection";
    article.appendChild(makeText("span","cognition-reflection-index",String(index+1).padStart(2,"0")));
    const body=document.createElement("div");
    body.append(makeText("h2","cognition-reflection-title",reflection.title),makeCognitionMultiline("div","cognition-thought",reflection.thought));
    article.appendChild(body);
    list.appendChild(article)
  });
  content.appendChild(list)
}

function renderProject(project){
  activateView("projectPage");
  document.getElementById("projectTitle").textContent=project.name;
  document.getElementById("projectDescriptionEn").textContent=project.descriptionEn||"";
  document.getElementById("projectDescriptionZh").textContent=project.descriptionZh||"";
  document.getElementById("projectStatus").textContent=project.status;
  document.getElementById("projectStart").textContent=project.start||"—";
  document.getElementById("projectTechnology").textContent=project.technology;
  document.getElementById("projectBackLink").textContent="← "+currentCategory;
  document.getElementById("githubLink").href=project.github;
  document.title=project.name+" — KeeCharlotte"
}

function renderSurvivalDetail(slug){
  const node=survivalAssessmentNodes[slug];
  if(!node)return false;
  document.getElementById("survivalDetailKicker").textContent="Survival Skills · "+node.num;
  document.getElementById("survivalTopicTitle").textContent=node.titleEn;
  document.getElementById("survivalTopicZh").textContent=node.titleZh;
  document.getElementById("survivalTopicIntro").textContent=node.introEn;
  const body=document.getElementById("survivalTopicBody");
  body.replaceChildren();
  node.sections.forEach(section=>{
    const article=document.createElement("section");
    article.className="survival-content-section";
    article.appendChild(makeText("h2","",section.title));
    if(section.text)article.appendChild(makeText("p","",section.text));
    if(section.items){
      const list=document.createElement("ul");
      section.items.forEach(item=>list.appendChild(makeText("li","",item)));
      article.appendChild(list)
    }
    body.appendChild(article)
  });
  const principle=document.createElement("section");
  principle.className="survival-content-section survival-key-principle";
  principle.append(makeText("h2","","核心判斷原則"),makeText("p","",node.principle));
  body.appendChild(principle);
  return true
}

function renderFictionIndex() {
  const data = fictionPageData;
  byId("fictionPageEyebrow").textContent = data.eyebrow;
  byId("fictionPageTitle").textContent = data.title;
  byId("fictionIntroEn").textContent = data.introEn;
  byId("fictionIntroZh").textContent = data.introZh;
  byId("fictionWorksTitle").textContent = data.worksTitle;
  byId("fictionWorksList").innerHTML = data.works.map(function (work) {
    const completed = work.status === "Completed";
    const meta = work.meta.map(function (item) {
      return '<span class="fiction-meta-item"><span class="fiction-meta-label">' +
        escapeHtml(item.label) + '</span><span class="fiction-meta-value">' +
        escapeHtml(item.value) + '</span></span>';

    }).join("");
    return '<button class="fiction-work' + (completed ? " completed" : "") +
      '" type="button" onclick="openFictionWork(\'' + escapeHtml(work.slug) +
      '\')" aria-label="' + escapeHtml(work.ariaLabel) + '">' +
      '<span class="fiction-title"><span class="fiction-work-title">' +
      escapeHtml(work.title) + '</span><span class="fiction-title-en">' +
      escapeHtml(work.titleEn) + '</span></span><span class="fiction-meta">' +
      meta + '</span><span class="fiction-status">' +
      escapeHtml(work.status) + '</span></button>';

  }).join("");
  byId("fictionArchiveSummary").innerHTML =
    '<span>' + escapeHtml(data.summary.count) + '</span><span>' +
    escapeHtml(data.summary.updated) + '</span>';

}

function renderDisciplineIndex() {
  const data = disciplinePageData;
  byId("disciplinePageEyebrow").textContent = data.eyebrow;
  byId("disciplinePageTitle").textContent = data.title;
  byId("disciplineIntroEn").textContent = data.introEn;
  byId("disciplineIntroZh").textContent = data.introZh;
  byId("practicePeriodsTitle").textContent = data.periodsTitle;
  byId("disciplinePeriodList").innerHTML = data.periods.map(function (item) {
    return '<button class="period-item" type="button" onclick="openDisciplinePeriod(\'' +
      escapeHtml(item.slug) + '\')"><span class="period-date">' +
      escapeHtml(item.date) + '</span><span class="period-context">' +
      escapeHtml(item.context) + '</span><span class="period-arrow" aria-hidden="true">→</span></button>';

  }).join("");
  byId("disciplineArchiveSummary").innerHTML =
    '<span>' + escapeHtml(data.summary.count) + '</span><span>' +
    escapeHtml(data.summary.updated) + '</span>';

}

function renderDisciplinePeriod(slug) {
  const data = disciplinePageData.periods.some(function (item) {
    return item.slug === slug;

  }) ? disciplinePageData.detail : null;
  if (!data) return false;
  const routine = data.routine.map(function (item) {
    return '<div class="routine-row"><div class="routine-time">' +
      escapeHtml(item.time) + '</div><div class="routine-marker" aria-hidden="true"></div>' +
      '<div class="routine-copy"><h3>' + escapeHtml(item.title) +
      '</h3><p class="secondary-zh">' + escapeHtml(item.titleZh) +
      '</p></div></div>';

  }).join("");
  const transformations = data.transformations.map(function (item) {
    return '<article class="transformation-item"><h3>' + escapeHtml(item.title) +
      '</h3><p class="title-zh">' + escapeHtml(item.titleZh) +
      '</p><p class="primary-en">' + escapeHtml(item.primaryEn) +
      '</p><p class="secondary-zh">' + escapeHtml(item.secondaryZh) +
      '</p></article>';

  }).join("");
  byId("disciplinePeriodContent").innerHTML =
    '<div class="period-meta-bar"><span class="period-purpose">' +
    escapeHtml(data.purpose) + '</span><span class="period-meta-period">' +
    escapeHtml(data.period) + '</span></div><header class="period-heading"><h1>' +
    escapeHtml(data.title) + '</h1><p>' + escapeHtml(data.subtitle) +
    '</p></header><section class="routine-block"><h2 class="period-section-title">' +
    escapeHtml(data.routineTitle) + ' <span lang="zh-Hant">' +
    escapeHtml(data.routineTitleZh) + '</span></h2><div class="routine-list">' +
    routine + '</div></section><section class="transformation-block">' +
    '<h2 class="period-section-title">' + escapeHtml(data.transformationTitle) +
    ' <span lang="zh-Hant">' + escapeHtml(data.transformationTitleZh) +
    '</span></h2><div class="transformation-grid">' + transformations +
    '</div><div class="period-outcome" aria-label="' +
    escapeHtml(data.outcome.ariaLabel) + '">' + data.outcome.items.map(function (item) {
    return '<span>' + escapeHtml(item) + '</span>';

  }).join("") + '</div></section>';
  return true;

}

function renderSurvivalIndex() {
  const data = survivalPageData;
  byId("survivalPageEyebrow").textContent = data.eyebrow;
  byId("survivalPageTitle").textContent = data.title;
  byId("survivalIntroEn").textContent = data.introEn;
  byId("survivalIntroZh").textContent = data.introZh;
  byId("survivalMajorTitle").textContent = data.treeTitle;
  byId("survivalMajorSubtitle").textContent = data.treeSubtitle;
  byId("survivalMajorTree").innerHTML = data.majorCategories.map(function (node) {
    return '<button class="survival-major-node" type="button" onclick="openSurvivalCategory(\'' +
      escapeHtml(node.slug) + '\')"><span class="survival-major-index">' +
      escapeHtml(node.num) + '</span><span><span class="survival-major-title">' +
      escapeHtml(node.titleEn) + '</span><span class="survival-major-zh">' +
      escapeHtml(node.titleZh) + '</span></span><span class="survival-major-arrow" aria-hidden="true">→</span></button>';

  }).join("");

}

function renderSurvivalCategory(slug) {
  const data = survivalPageData.category;
  if (!data || data.slug !== slug) return false;
  byId("survivalCategoryKicker").textContent = data.kicker;
  byId("survivalCategoryTitle").textContent = data.titleEn;
  byId("survivalCategoryZh").textContent = data.titleZh;
  byId("survivalCategoryIntro").textContent = data.intro;
  byId("survivalSubtreeTitle").textContent = data.subtopicTitle;
  byId("survivalSubtreeSubtitle").textContent = data.subtopicSubtitle;
  byId("survivalReferencesTitle").textContent = data.referencesTitle;
  byId("survivalDisclaimer").textContent = data.disclaimer;
  const entries = Object.entries(survivalAssessmentNodes);
  const priority = entries.find(function (entry) {
    return entry[0] === data.priorityNodeSlug;

  });
  const normal = entries.filter(function (entry) {
    return entry[0] !== data.priorityNodeSlug;

  });
  const root = data.rootNode;
  const rootHtml = '<div class="survival-subtree-root"><span class="survival-node-num">' +
    escapeHtml(root.num) + '</span><span class="survival-node-en">' +
    escapeHtml(root.titleEn) + '</span><span class="survival-node-zh">' +
    escapeHtml(root.titleZh) + '</span></div>';
  const branchHtml = normal.map(function (entry) {
    const key = entry[0], node = entry[1];
    return '<button class="survival-subnode" type="button" onclick="openSurvivalDetail(\'' +
      escapeHtml(key) + '\')"><span class="survival-node-num">' +
      escapeHtml(node.num) + '</span><span class="survival-node-en">' +
      escapeHtml(node.titleEn) + '</span><span class="survival-node-zh">' +
      escapeHtml(node.titleZh) + '</span></button>';

  }).join("");
  const priorityHtml = priority
    ? '<button class="survival-priority-node" type="button" onclick="openSurvivalDetail(\'' +
      escapeHtml(priority[0]) + '\')"><span class="survival-node-num">' +
      escapeHtml(priority[1].num) + '</span><span class="survival-node-en">' +
      escapeHtml(priority[1].titleEn) + '</span><span class="survival-node-zh">' +
      escapeHtml(priority[1].titleZh) + '</span></button>'
    : "";
  byId("survivalSubtree").innerHTML = rootHtml +
    '<div class="survival-tree-line" aria-hidden="true"></div>' +
    '<div class="survival-subbranches">' + branchHtml + '</div>' +
    '<div class="survival-tree-line" aria-hidden="true"></div>' + priorityHtml;
  byId("survivalReferenceList").innerHTML = data.references.map(function (ref) {
    return '<a class="survival-reference" href="' + escapeHtml(ref.url) +
      '" target="_blank" rel="noopener noreferrer"><span class="survival-reference-id">' +
      escapeHtml(ref.id) + '</span><span class="survival-reference-title">' +
      escapeHtml(ref.title) + '<span class="survival-reference-meta">' +
      escapeHtml(ref.meta) + '</span></span><span class="survival-reference-arrow">↗</span></a>';

  }).join("");
  return true;

}

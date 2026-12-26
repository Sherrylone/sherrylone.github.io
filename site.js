"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const labels = $$("[data-zh]");
labels.forEach(el => el.dataset.en = el.textContent);
let lang = "en";
try { if (localStorage.getItem("sz-language") === "zh") lang = "zh"; } catch {}
let topic = "all";
const local = (en, zh) => lang === "zh" ? zh : en;
function el(tag, cls, content) {
  const n = document.createElement(tag);
  n.className = cls;
  if(content) n.textContent = content;
  return n;
}
function link(txt, url) {
  const a = el("a", "", txt);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  const use = document.createElementNS(svg.namespaceURI,"use");
  use.setAttribute("href","#"+name);
  svg.setAttribute("aria-hidden","true");
  svg.append(use);
  return svg;
}
function paperRow(p) {
  const row = el("article","paper");
  row.id=p.key;
  const venue = el("div","venue",p.venue+" "+p.year);
  if (p.distinction) venue.append(el("small","",p.distinction));
  const info = el("div","info"), head = el("h4",""), authors = el("p","authors");
  head.lang = authors.lang = "en";
  head.append(link(p.title,p.paper));
  p.authors.split(", ").forEach((name,i)=>{
    if(i) authors.append(", ");
    authors.append(
      name.includes("Shaofeng Zhang") ? el("b", "", name) : name
    );
  });
  const refs = el("div","refs");
  function add(label, url, symbol) {
    const action = url ? link(label,url) : el("button","",label);
    action.prepend(icon(symbol));
    refs.append(action);
    return action;
  }
  add(local("Paper","论文"),p.paper,"file");
  if(p.pdf) add("PDF",p.pdf,"file");
  if(p.code) add(local("Code","代码"),p.code,"github");
  if(p.project) add(local("Project","项目"),p.project,"globe");
  add("BibTeX",null,"quote").onclick = () => showCitation(p);
  info.append(head,authors,el("p","summary",p[lang]),refs);
  info.prepend(venue);
  row.append(info);
  return row;
}
// Each heading connects the preceding representation to the next research question.
const groups = [
  ["representation", "Representation Learning", "表征学习",
   "Which details should a visual representation preserve across views?",
   "观察视角发生变化时，视觉表征应该保留哪些局部细节？"],
  ["multimodal", "Multimodal Understanding", "多模态理解",
   "How can we connect images and language to 3D scenes without losing geometric detail?",
   "如何将图像和语言与三维场景对齐，同时保留物体的几何细节？"],
  ["world", "Video Generation & World Models", "视频生成与世界模型",
   "How can a video model use scene structure to predict plausible motion?",
   "如何用场景结构约束视频生成，让物体的运动符合物理规律？"]
];
function publicationGroup([id,en,zh,qEn,qZh]){
  const group=el("section","collection "+id);
  const note=el("div","note");
  const title=el("h3","",local(en,zh));
  note.append(title,el("p","",local(qEn,qZh)));
  const content=el("div","entries");
  content.append(...papers.filter(p=>p.area===id).map(paperRow));
  group.append(note, content);
  return group;
}
function refresh(){
  document.documentElement.lang = local("en","zh-CN");
  labels.forEach(n => n.textContent = n.dataset[lang]);
  $("#lang").setAttribute("aria-label",local("切换到中文","Switch to English"));
  $(".filters").setAttribute("aria-label",local("Filter publications by area","按方向筛选论文"));
  const descriptions=["由图像块与点云构成的汽车","标出车轮和车窗的三维车身模型","同一辆汽车沿湖畔公路行驶"];
  $$(".art").forEach((art,i)=>{
    if(!art.dataset.alt) art.dataset.alt=art.getAttribute("aria-label");
    art.setAttribute("aria-label",local(art.dataset.alt,descriptions[i]));
  });
  $("#close").setAttribute("aria-label",local("Close","关闭"));
  $$(".filters button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===topic)));
  $("#list").replaceChildren(...groups.filter(g=>topic==="all"||g[0]===topic).map(publicationGroup));
}
$("#lang").onclick=()=>{
  lang=local("zh","en");
  try{localStorage.setItem("sz-language",lang)}catch{}
  refresh();
};
function route(){
  const hash = location.hash.slice(1);
  topic = papers.some(p=>p.area===hash) ? hash : "all";
  refresh();
  if(topic!=="all") $("#publications").scrollIntoView();
}
window.addEventListener("hashchange",route);
$$(".filters button").forEach(b=>b.onclick=()=>{
  topic=b.dataset.filter;
  history.replaceState(null,"","#"+(topic==="all"?"publications":topic));
  refresh();
});
$$(".stage").forEach(a=>a.addEventListener("click",()=>{
  if (a.hash===location.hash) route();
}));
function markSection(){
  const last = document.documentElement.scrollHeight-window.scrollY-window.innerHeight < 4;
  let current = "about";
  if($("#research").getBoundingClientRect().top<150) current="research";
  if($("#publications").getBoundingClientRect().top<155||last) current="publications";
  $$("nav a").forEach(a=>{
    if(a.hash==="#"+current) a.setAttribute("aria-current","location");
    else a.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll",markSection,{passive:true});
window.addEventListener("resize",markSection);
route();
markSection();
const proceedings = {
  ICLR:"International Conference on Learning Representations",
  CVPR:"Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition",
  NeurIPS:"Advances in Neural Information Processing Systems",
};
function showCitation(p){
  const preprint=p.venue==="arXiv";
  const fields = {title:"{"+p.title+"}", author:p.authors.split(", ").join(" and ")};
  if(preprint){
    fields.eprint = p.paper.split("/").pop();
    fields.archivePrefix = "arXiv";
    fields.primaryClass = "cs.CV";
  }else fields.booktitle=proceedings[p.venue];
  if(p.pages) fields.pages=p.pages;
  fields.year=p.year;
  fields.url=p.paper;
  $("dialog pre").textContent="@"+(preprint?"misc":"inproceedings")+"{"+p.key+",\n"+
    Object.entries(fields).map(([k,v])=>"  "+k+" = {"+v+"}").join(",\n")+"\n}";
  $("#copy").textContent=local("Copy citation","复制引用");
  $("dialog").showModal();
}
$("#close").onclick=()=>$("dialog").close();
$("#copy").onclick=async()=>{
  const pre=$("dialog pre");
  let ok=false;
  try{await navigator.clipboard.writeText(pre.textContent);ok=true}catch{
    const range=document.createRange();
    range.selectNodeContents(pre);
    const selection=window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
    try{ok=document.execCommand("copy")}catch{}
  }
  $("#copy").textContent=ok?local("Copied","已复制"):local("Select and copy manually","请手动复制选中文本");
};

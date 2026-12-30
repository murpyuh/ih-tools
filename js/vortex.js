/* Vortex page: requirements checklist. Loaded before app.js, which calls IHV.init the first time the page is opened. */
(()=>{
const {$,esc,on,isObj}=window.IH,{get,put,parse}=window.IHStore;
const LV=["No","Minimum","Best"],SYM=["\u2715","\u2713","\u2605"];
/* id, title, minimum, best, icon. An item without a minimum is optional. */
const it=(id,t,min,best,ic)=>({id,t,min,best,ic});
const HEROES=[
 {key:"ignis",n:"Ignis",slot:"Slot 1",ic:"Ignis",art:"MagicSource",note:"Suicide support",items:[
   it("ig-hero","Hero","9\u2605, level 100 as suicide"),
   it("ig-art","Artifact","Magic Source",null,"MagicSource")]},
 {key:"tbb",n:"Therapist of Blood Betty",s:"TBB",slot:"Slot 2",ic:"tbb",art:"Ruyi",note:"CC and control removal",items:[
   it("tbb-tier","Tier","T5"),
   it("tbb-sub","Sublimation","0041","4043 (active noble lowers backline CI, deep P3 raises CP)"),
   it("tbb-core","Core","1\u2605 Core",null,"coreoforiginchest"),
   it("tbb-art","Artifact","Splendid Ruyi Scepter",null,"Ruyi"),
   it("tbb-en","Enables","Control Removal and Unbending Will","22422 (as tested)"),
   it("tbb-imp","Imprints","CI imprint","CI, CD and Precision imprints (as tested)"),
   it("tbb-stone","Stone",null,"CCA Stone (as tested)"),
   it("tbb-b","Rank",null,"B- or better, with CP and/or CIO")]},
 {key:"x",n:"Ignacia",slot:"Slot 3",ic:"Ignacia",art:"fearlessarmor",note:"Damage dealer",items:[
   it("x-hero","Hero","5\u2605, level 100","E5 (Unbending Will)"),
   it("x-art","Artifact","Fearless Armor or Glittery Demonbell",null,"fearlessarmor")]},
 {key:"oberon",n:"Oberon",slot:"Support",ic:"Oberon",art:"Demonbell",note:"CC and energy feed through his basics",items:[
   it("ob-lvl","Level","180\u2013200 (speed order)"),
   it("ob-e","Awakening","E3","E5 (Unbending Will)"),
   it("ob-en","Enables","114"),
   it("ob-art","Artifact","Glittery Demonbell","Radiant or Splendid Demonbell","Demonbell"),
   it("ob-v2","Void Imprint level",null,"v2 (more twins from basic attacks, more energy feed)")]},
 {key:"amenra",n:"AmenRa",slot:"Support",ic:"AmenRa",art:"Demonbell",note:"Healing curse",items:[
   it("am-e","Awakening","E3","E5 (Unbending Will)"),
   it("am-en","Enables","114"),
   it("am-art","Artifact","Glittery Demonbell","Radiant or Splendid Demonbell","Demonbell"),
   it("am-v3","Void Imprint level",null,"v3 (more healing curse)")]},
 {key:"holmes",n:"Holmes Young",slot:"Support",ic:"HolmesYoung",art:"IllusiveMirror",note:"Extra CC",items:[
   it("hy-lvl","Level","100 (speed order)"),
   it("hy-e","Awakening","E3","E5 (Unbending Will)"),
   it("hy-en","Enables","114"),
   it("hy-art","Artifact","Glittery Illusive Mirror","Radiant or Splendid Illusive Mirror","IllusiveMirror")]}
];
const OTHERS=[
 {key:"o0",n:"Account and setup",items:[
   it("o-mss","Mage Starspawn","Level 100","Up to level 140 (more CIO)","magestarspawn"),
   it("o-amss","Abyss Mage Starspawn",null,"As high as possible (more CIO)"),
   it("o-gt","Guild Tech Mage","Inner Ring","Outer nodes"),
   it("o-fox","Fox pet","Level 120, all Auras, no runes","Level 180","foxpet"),
   it("o-sl","Seal Land","All SL20 cleared")]},
 {key:"o1",n:"Treasure Train",items:[
   it("t-hat","Lady Sunshine Hat",null,"Orange in Hero Token. Gives CIO for Mages."),
   it("t-eye","Alchemist's Eyeglass",null,"Red in Hero Token. Gives CP for Mages."),
   it("t-fan","Floret Folding Fan",null,"Orange in Festival Treasure 2023. Gives CP in Void Vortex."),
   it("t-bq","Eternal Romance Bouquet",null,"Orange in Festival Treasure 2024. Gives CP for Mages.")]}
];
const GROUPS=[...HEROES,...OTHERS],BY=new Map();
GROUPS.forEach((g,n)=>{g.order=n%HEROES.length;g.items.forEach(x=>{x.g=g;BY.set(x.id,x)})});
let V,onChange;
/* which cards are expanded: a display preference only, kept apart from your selections */
const OPEN=parse(get("ih-vx-open"))||{};
const has=(x,v)=>!v||!!(v===1?x.min:x.best);
const lv=x=>V.l[x.id]||0;

function sane(d){
  const o={l:{}};
  if(isObj(d?.l))for(const [id,v] of Object.entries(d.l)){
    const x=BY.get(id);
    if((v===1||v===2)&&(!x||has(x,v)))o.l[id]=v;   /* ids this version doesn't know are kept, never dropped */
  }
  return o;
}
/* level: 0 = something required is missing, 1 = minimum covered, 2 = every upgrade done */
function tally(items){
  const req=items.filter(x=>x.min),ups=items.filter(x=>x.best),missing=req.filter(x=>!lv(x)),best=ups.filter(x=>lv(x)===2).length;
  return {req:req.length,met:req.length-missing.length,missing,ups:ups.length,best,
    level:missing.length||(!req.length&&!best)?0:best===ups.length?2:1};
}

const img=(name,cls,size)=>`<img class="${cls}" src="Icons/${name}.webp" alt="" width="${size}" height="${size}" loading="lazy">`;
const link=(go,text)=>`<button type="button" class="vx-link" data-go="${go}">${text}</button>`;
function details(key,cls,order,lead,title,sub,pill,body){
  return `<details class="card vx-card${cls}" id="vx-${key}" data-k="${key}" style="order:${order}"${OPEN[key]?" open":""}><summary class="vx-hd">${lead}`+
    `<div class="vx-t"><h3>${title}</h3>${sub?`<p>${sub}</p>`:""}</div>${pill}<span class="vx-chev" aria-hidden="true"></span></summary>${body}</details>`;
}
const cols=(a,b)=>`<div class="vx-cols"><div class="vx-col">${a.join("")}</div><div class="vx-col">${b.join("")}</div></div>`;
function cards(groups){const h=groups.map(cardHtml),mid=Math.ceil(h.length/2);return cols(h.slice(0,mid),h.slice(mid))}
function cardHtml(g){
  const t=tally(g.items),pill=t.req?`${t.met} / ${t.req} minimum`:`${t.best} / ${t.ups} best`;
  return details(g.key,"",g.order,g.ic?img(g.ic,"vx-img sm",64):"",esc(g.n)+(g.s?` <span class="hs">(${g.s})</span>`:""),g.slot?`${g.slot} \u00b7 ${esc(g.note)}`:"",
    `<span class="vx-st l${t.level}">${pill}</span>`,`<ul class="vi-list">${g.items.map(itemHtml).join("")}</ul>`);
}
function itemHtml(x){
  const cur=lv(x),opts=[0,1,2].filter(v=>has(x,v)),text=[null,x.min,x.best];
  return `<li class="vi-row l${cur}${x.min?"":" optl"}"><div class="vi-main">${x.ic?img(x.ic,"vi-ic",40):""}<div class="vi-txt"><div class="vi-t">${esc(x.t)}${x.min?"":" <small>optional</small>"}</div>`+
    opts.slice(1).map(v=>`<span class="d${cur===v?" on":""}"><b>${LV[v]}</b> ${esc(text[v])}</span>`).join("")+
    `</div></div><div class="seg" role="radiogroup" aria-label="${esc(x.t)}">`+
    opts.map(v=>`<button type="button" role="radio" class="sg l${v}" data-i="${x.id}" data-v="${v}" aria-checked="${cur===v}"><span aria-hidden="true">${SYM[v]}</span> ${LV[v]}</button>`).join("")+
    `</div></li>`;
}

/* ---- guide text: built once, never re-rendered ---- */
const hi=(n,ic)=>`<span class="hi">${img(ic,"hi-i",22)}<b>${n}</b></span>`;
const TBB=hi("TBB","tbb"),IGN=hi("Ignacia","Ignacia"),GSSW=hi("GSSW","gssw"),SQH=hi("SQH","sqh"),CARRIES=hi("Carries","Carrie");
const info=(key,title,sub,order,body)=>details(key," vx-inf",order,"",title,sub,"",`<div class="vx-body">${body}</div>`);
function strategyHtml(){
  return cols([
    info("how","How the clear works","The idea behind the checklist",-1,
      `<p>${TBB} is the core of the clear. She crowd controls the enemies indefinitely, and she is pretty much tasked with holding the entire enemy wave CC\u2019d until it dies. To keep that going she needs a lot of energy feed, which comes from ${hi("Sublimations","90KSub")}, ${hi("Core of Origin","coreoforiginchest")}, the ${hi("Fox pet","foxpet")} and artifacts, namely ${hi("Glittery Demonbells","Demonbell")} on your other heroes.</p>
      <p>She also needs high <b>CIO</b> and <b>CP</b> (Control Immunity Offset and Control Precision). The higher they are, the more reliably her CC lands, which makes the clear a lot less RNG. That is why so much of the checklist is about energy feed, CIO and CP.</p>
      <p>${IGN} and ${hi("AmenRa","AmenRa")} deal the damage, and <b>Ignacia</b> matters most in the later stages. There the enemies have so much divine power that heroes without a high enough Destiny Transition level deal close to 0 damage. <b>Ignacia</b> bypasses this, so you can clear without any Destiny Transition.</p>
      <p class="vx-lab">Reading the damage graphs</p>
      <p>${IGN}\u2019s damage shows up as the <b>enemies\u2019</b> damage, not as hers (her damage over time scales off their ATK). Her own number will look tiny, so don\u2019t let the graphs mislead you about how strong she is, especially in Voidstrider and Borderleaper.</p>`),
    info("when","When to do this","Whenever the minimum is covered",0,
      `<p>You can clear Vortex as soon as the minimum requirements are covered. In the current routes, these are the most convenient moments to build ${TBB} temporarily:</p>
      <ul><li><b>At 1\u20132 Trans:</b> after finishing your T3 Glory Challenge, before you swap to ${GSSW} or ${SQH}.</li>
      <li><b>At 2\u20133 Trans:</b> after finishing your T5 Glory Challenge, before you carry on with ${GSSW} and ${SQH}.</li></ul>`),
    info("protection","Protection signets","Which stages need them",1,
      `<ul><li><b>Stages 3 to 6:</b> no protection signets.</li>
      <li><b>Stage 2:</b> Trans protection on every planet.</li>
      <li><b>Stage 1:</b> Trans protection on every planet. Spend any leftover signets on Fortress, Dark, Forest and Abyss protection.</li></ul>
      <p class="vx-tip">Planets that are not worth the fight get rerolled instead. Check ${link("unbeatable","Unbeatable teams")} to see which ones.</p>`)
  ],[
    info("fights","During the fights","What to watch for",3,
      `<ul><li>Some waves might not be beaten on the first attempt, especially waves with ${hi("DTV","dtv")}, two or three ${CARRIES}, or ${hi("Holmes Young","HolmesYoung")}. Watching the fights is highly recommended.</li>
      <li>${hi("Gloria","Gloria")} waves: try both Mark Purify and Control Removal. Mark Purify should work better, but both can win.</li>
      <li>Overseer and Prancer fights can be so long, or have so many effects, that the game cannot load them. If that happens, restart the game.</li></ul>`),
    info("ignacia","Why Ignacia","Your damage dealer for the later stages",4,
      `<p>${IGN} is the most accessible damage dealer for this clear, and you do not need a D2 hero or any Destiny Transition. Her P2 puts a damage-over-time effect on enemies, based on the enemy\u2019s ATK. Keep her alive long enough for her basic attack to apply it to every enemy.</p>
      <ul><li>She only needs her P2 unlocked, so 5\u2605 level 100 is enough.</li>
      <li>E5 is the best upgrade: it unlocks Unbending Will, which lowers RNG, especially against heroes that revive.</li>
      <li>Hardest waves: several ${CARRIES}, because they revive and the effect has to be applied again.</li>
      <li>${TBB} is still required, and ${IGN} takes slot 3 of the lineup.</li></ul>`),
    info("replace","Replacements","If you are missing heroes",7,
      `<p>If you are missing some of the heroes, check the <b>#vortex</b> channel in the Idle Heroes Discussion Discord. It lists replacements and answers questions about your own setup.</p>`),
    info("gloss","Glossary","Short forms used here",8,
      `<dl class="vx-gl"><div><dt>CI</dt><dd>Control Immunity</dd></div><div><dt>CIO</dt><dd>Control Immunity Offset</dd></div><div><dt>CC</dt><dd>Crowd Control</dd></div><div><dt>CP</dt><dd>Control Precision</dd></div></dl>`)
  ]);
}
const teamRow=(title,sub,body)=>`<section class="ub-row"><div class="ub-l"><h3>${title}</h3><p>${sub}</p></div><div class="ub-r">${body}</div></section>`;
/* a labelled row of hero chips. Each hero: name, icon, optional note */
const team=(label,cls,...heroes)=>`<p class="vx-lab">${label}</p><div class="hcs ${cls}">`+
  heroes.map(([n,ic,note])=>`<span class="hc">${img(ic,"hc-i",36)}<span class="hc-t">${n}${note?`<small>${note}</small>`:""}</span></span>`).join("")+"</div>";
function teamsHtml(){
  return `<section class="card ub" id="vx-unbeatable" aria-labelledby="vx-ub-h"><h2 class="vx-h" id="vx-ub-h">Unbeatable teams</h2>
    <p class="ub-in">Reroll planets that have any of these. The first list applies to <b>every</b> planet, and each stage below adds its own extra cases on top of it, so always check both.</p>`+
    teamRow("Every planet","Overseer, Prancer, Voidstrider and Borderleaper alike",
      team("Always reroll","bad",["CSGaggie","CSGAggie","Chaosbound Spirit Gaggie"],["SQH","sqh"],["Geester","MFG"],["Aida","aida","A single Aida in Dominator is fine"],["Mihm","Mihm"],["2\u00d7 Azrael","Azrael"])+
      team("Try a couple of times first","try",["Azrael","Azrael","Single"],["Sherlock","Sherlock"],["3\u00d7 Carrie","Carrie"])+
      `<p class="vx-tip">These are high RNG and depend on your setup. Fight them a few times to see how it goes before you reroll.</p>`)+
    teamRow("Overseer and Prancer","One extra hero to avoid",team("Also reroll","bad",["Phorcys","Phorcys","Not beatable here"]))+
    teamRow("Voidstrider","The base strategy still works, and it is generally an easy clear",
      team("Also reroll","bad",["CN Finn","CNfinn"],["GSSW","gssw"],["Melissa (LBRM)","melissa","Negates CC, can be annoying"],["IEA","IEA","Can be fine, see below"],["KAS Norton Haig","KASnortonhaig","Can be fine, see below"])+
      `<p class="vx-tip">${hi("IEA","IEA")} and ${hi("KAS Norton Haig","KASnortonhaig")} can be fine on a very big account or with good RNG.</p>`)+
    teamRow("Borderleaper","Same strategy as Voidstrider",
      `<p>Every planet has the same waves here. These are the two to aim for:</p>`+
      team("Wave 1","good",["Carrie","Carrie"],["Carrie","Carrie"],["Vulcan","vulcan"],["Luna","Luna"],["Garuda","garuda"],["Betty","Betty"])+
      team("Wave 2","good",["DTV","dtv"],["DGN","dgn"],["RFW","rfw"],["Holmes Young","HolmesYoung"],["Gloria","Gloria"],["Yorhm Tum","Yorhmtum"]))+
    "</section>";
}

/* ---- the part above the cards: progress and lineup ---- */
function topHtml(){
  const s=tally(GROUPS.flatMap(g=>g.items)),miss=s.missing.length,done=!miss;
  return `<section class="card vx-sum" aria-label="Setup progress"><div class="vx-big"><div><b>${s.met} / ${s.req}</b> <span>minimum requirements done</span></div>
    <div class="vx-pill ${done?"ok":""}">${done?"Minimum setup ready":miss+" still missing"}</div></div>
    <div class="bar${done?" good":""}"><span style="width:${Math.round(s.met/s.req*100)}%"></span></div>
    <p class="vx-sub">Best setup: <b>${s.best} of ${s.ups}</b> upgrades done.</p>`+
    (done?"":`<div class="vx-miss"><span>Missing for the minimum</span>${s.missing.map(x=>`<button type="button" class="chip" data-go="${x.g.key}">${esc(x.g.slot?x.g.s||x.g.n:"Others")}: ${esc(x.t)}</button>`).join("")}</div>`)+
    `<div class="vx-legend" aria-hidden="true">${LV.map((l,v)=>`<span class="l${v}">${SYM[v]} ${l}</span>`).join("")}</div></section>
    <h2 class="vx-h">The lineup</h2><div class="vx-line" role="list">`+
    HEROES.map((x,n)=>{const L=tally(x.items).level;return `<button type="button" role="listitem" class="vx-slot l${L}" data-go="${x.key}" aria-label="${esc(x.n)}, ${LV[L]} status. Go to details"><span class="vx-n">${n+1}</span><span class="vx-por">${img(x.ic,"vx-img",64)}<span class="vx-art">${img(x.art,"vx-artimg",32)}</span></span><span class="vx-nm">${esc(x.s||x.n)}</span></button>`}).join("")+
    `</div><p class="vx-note">Ring colour on each hero: dull means a required item is missing, purple means the minimum is covered, teal means every upgrade is done. E5 for all supports is recommended, since Unbending Will reduces RNG.</p>`;
}
/* redraw the summary and only the cards that changed */
function refresh(groups){
  $("vx-top").innerHTML=topHtml();
  groups.forEach(g=>{$("vx-"+g.key).outerHTML=cardHtml(g)});
}
const scoped=b=>[...document.querySelectorAll("#vx-root .vx-card"+(b.dataset.scope==="inf"?".vx-inf":":not(.vx-inf)"))];
const labelAll=()=>document.querySelectorAll("#vx-root [data-scope]").forEach(b=>{b.textContent=scoped(b).every(d=>d.open)?"Collapse all":"Expand all"});
function go(key){
  const t=$("vx-"+key);if(!t)return;
  if(t.tagName==="DETAILS")t.open=true;
  t.scrollIntoView({behavior:"smooth",block:"start"});
}
function init(state,cb){
  V=state;onChange=cb;
  const root=$("vx-root"),expand=scope=>`<button type="button" class="chip" data-scope="${scope}"></button>`;
  root.innerHTML=`<div id="vx-top">${topHtml()}</div>
    <div class="vx-hrow"><h2 class="vx-h">Heroes</h2>${expand("chk")}</div>${cards(HEROES)}
    <h2 class="vx-h">Others</h2>${cards(OTHERS)}
    <div class="vx-hrow vx-strat"><h2 class="vx-h">Strategy</h2>${expand("inf")}</div>${strategyHtml()}${teamsHtml()}
    <p class="vx-end"><button type="button" class="chip ghost" id="vx-reset">Reset all to No</button></p>`;
  labelAll();
  on($("view-vortex"),"click","button",b=>{
    const {i,v,go:key,scope}=b.dataset;
    if(i){
      const x=BY.get(i),focused=b===document.activeElement;
      if(+v)V.l[i]=+v;else delete V.l[i];
      onChange();refresh([x.g]);
      if(focused)root.querySelector(`[data-i="${i}"][data-v="${v}"]`).focus({preventScroll:true});
    }else if(key)go(key);
    else if(scope){const ds=scoped(b),open=!ds.every(d=>d.open);ds.forEach(d=>{d.open=open});labelAll()}
    else if(b.id==="vx-reset"){V.l={};onChange();refresh(GROUPS)}
  });
  root.addEventListener("toggle",e=>{
    const {k}=e.target.dataset;if(!k)return;
    if(e.target.open)OPEN[k]=true;else delete OPEN[k];
    put("ih-vx-open",JSON.stringify(OPEN));labelAll();
  },true);
}
window.IHV={sane,init};
})();

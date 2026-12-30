(()=>{
const {$,esc,on,isObj}=window.IH,Store=window.IHStore,hot=window.claude?.hot;
const clone=o=>JSON.parse(JSON.stringify(o));
const sum=a=>a.reduce((x,y)=>x+y,0);
const fmt=n=>n.toLocaleString("en-US");
const isInt=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const num=(v,max)=>{v=+v;return v>=0?Math.min(v,max):0};   /* anything that isn't a number from 0 up counts as 0 */
const int=(v,max)=>Math.floor(num(v,max));
const plural=(n,word,s="s")=>`${n} ${word}${+n===1?"":s}`;
const numInput=(id,data,value,hint="0",min=0)=>`<input id="${id}" type="number" min="${min}" step="1" inputmode="numeric" ${data} placeholder="${hint}" value="${value||""}">`;

/* ---------- Mysterious Sales planner ---------- */
const N=12,HALF=5,FULL=10,EXMAX=5,EXFLOOR=6;
const CATS={
  origin:{n:"Tree of Origin Materials",c:"var(--origin)",i:"90KSub"},
  void:{n:"Void Material",c:"var(--void)",i:"stellar"},
  transition:{n:"Destiny Transition Materials",c:"var(--trans)",i:"auroragemsmall"},
  grimoire:{n:"Grimoire",c:"var(--void)",i:"grimoire"},
  art:{n:"Artifact chest",c:"var(--accent)",i:"artichest"},
  deific:{n:"Deific Artifact",c:"var(--accent)",i:"deifychest"},
  star:{n:"Star Soul Materials",c:"color-mix(in srgb,var(--trans) 55%,var(--ink))"}
};
const CATKEYS=Object.keys(CATS);
const F1=["art","void","origin"],F2=["deific","void","transition"],F3=["transition","origin","star"];
const LAYOUT=[F1,F1,F1,F2,F2,F3,["art","grimoire","origin"],F1,F1,["deific","grimoire","transition"],F2,F3];
/* This event's half-price item on each floor. Update for each event. */
const SCHED=["void","void","origin","void","void","origin","origin","origin","origin","transition","transition","none"];
const EX={relic:[40,"relics"],gems:[4000,"gems"],csg:[200,"CSG"]},NOEX={relic:0,gems:0,csg:0};
let S;
function saneSales(x){
  const s={v:2,budget:50,picks:Array(N).fill(null),sched:[...SCHED],ex:{...NOEX}};
  if(!isObj(x))return s;
  if(isInt(x.budget,0,999))s.budget=x.budget;
  if(x.v===2){
    if(x.sched?.length===N)s.sched=SCHED.map((d,f)=>["none",...LAYOUT[f]].includes(x.sched[f])?x.sched[f]:d);
    if(x.picks?.length===N)s.picks=s.picks.map((_,f)=>isInt(x.picks[f],0,2)?x.picks[f]:null);
    const gap=s.picks.indexOf(null);if(gap>=0)s.picks.fill(null,gap);
  }
  for(const key in NOEX)if(isInt(x.ex?.[key],0,EXMAX))s.ex[key]=x.ex[key];
  return s;
}
const cost=(st,f,m)=>st.sched[f]===LAYOUT[f][m]?HALF:FULL;
function compute(st){
  const counts=Object.fromEntries(CATKEYS.map(q=>[q,0])),run=[];
  let cleared=0,spent=0,half=0;
  for(;cleared<N&&st.picks[cleared]!==null;cleared++){
    const m=st.picks[cleared],p=cost(st,cleared,m);
    spent+=p;run.push(spent);counts[LAYOUT[cleared][m]]++;if(p===HALF)half++;
  }
  const exOpen=cleared>=EXFLOOR,ex=exOpen?st.ex:NOEX,exN=sum(Object.values(ex));
  spent+=exN;
  return {cleared,counts,run,exOpen,ex,exN,spent,saved:half*(FULL-HALF),tiers:counts.origin*2,left:st.budget-spent};
}
/* Better routes: every route that costs no more than this one and gives at least as many of EVERY item.
   Exact search: for each set of items on each floor only the cheapest way to get it is kept, so nothing is missed.
   Ties go to the route closest to the current picks. Routes beaten by another result are dropped. */
let betterMemo={};
function betterRoutes(st){
  const r=compute(st),n=r.cleared,key=st.picks+"|"+st.sched;
  if(!n)return [];
  if(betterMemo.key===key)return betterMemo.list;
  const cap=r.run[n-1],need=CATKEYS.map(q=>r.counts[q]),found=[],covers=(a,b)=>a.every((v,i)=>v>=b[i]);
  let layer=new Map([["",{c:need.map(()=>0),cost:0,same:0,p:[]}]]);
  for(let f=0;f<N;f++){
    const next=new Map();
    for(const o of layer.values())for(let m=0;m<3;m++){
      const pay=o.cost+cost(st,f,m);if(pay>cap)continue;
      const c=[...o.c];c[CATKEYS.indexOf(LAYOUT[f][m])]++;
      const id=c.join(),same=o.same+(st.picks[f]===m),x=next.get(id);
      if(!x||pay<x.cost||(pay===x.cost&&same>x.same))next.set(id,{c,cost:pay,same,p:[...o.p,m]});
    }
    layer=next;
    if(f+1>=n)for(const y of layer.values())if((f+1>n||y.cost<cap)&&covers(y.c,need))found.push(y);
  }
  const list=found.filter(y=>!found.some(z=>z!==y&&z.cost<=y.cost&&covers(z.c,y.c)));
  list.forEach(y=>{y.gain=y.c.map((v,i)=>v-need[i]);y.save=cap-y.cost});
  list.sort((y,z)=>{const i=y.gain.findIndex((v,i)=>v!==z.gain[i]);return i<0?z.save-y.save:z.gain[i]-y.gain[i]});
  betterMemo={key,list};return list;
}
let betterUndo=null,betterAll=false;
const catIcon=(q,size)=>CATS[q].i?`<img class="ci" src="Icons/${CATS[q].i}.webp" alt="" width="${size}" height="${size}">`:'<span class="cph" aria-hidden="true">&#9733;</span>';
const floorList=(verb,a)=>a.length?[`${verb} floor${a.length>1?"s":""} ${a.length>1?a.slice(0,-1).join(", ")+" and ":""}${a[a.length-1]}`]:[];
function renderBetter(r){
  const box=$("better"),list=betterRoutes(S);let h="";
  $("d-better").hidden=!list.length;
  if(list.length){
    h=`<h3>${r.cleared<N&&r.left>=HALF?"If you stop here, there\u2019s a better route":"There\u2019s a better route"}</h3><p>You keep the same amount of everything you picked, spend no more, and also get:</p><ul>`+
      list.slice(0,betterAll?list.length:3).map((y,i)=>{
        const gains=CATKEYS.flatMap((q,j)=>y.gain[j]?[`<span>${catIcon(q,24)}+${y.gain[j]} ${CATS[q].n}</span>`]:[]);
        if(y.save)gains.push(`<span>${y.save} currency saved</span>`);
        const floors=y.p.map((_,f)=>f+1),what=[
          ...floorList("changes",floors.filter(f=>f<=r.cleared&&y.p[f-1]!==S.picks[f-1])),
          ...floorList("adds",floors.filter(f=>f>r.cleared))].join(", ");
        return `<li><div class="bt-g">${gains.join("")}</div><small>${what.charAt(0).toUpperCase()+what.slice(1)}</small><button type="button" class="chip" data-better="${i}">Use this route</button></li>`;
      }).join("")+"</ul>";
    if(list.length>3&&!betterAll)h+=`<button type="button" class="vx-link" data-better="all">Show all ${list.length} options</button>`;
  }
  if(betterUndo)h+='<p class="bt-u">Route updated. <button type="button" class="vx-link" data-better="undo">Undo</button></p>';
  box.classList.toggle("ok",!list.length);box.hidden=!h;
  if(box._h!==h)box.innerHTML=box._h=h;   /* unchanged text isn't rewritten, so screen readers don't repeat it */
}
/* every change of route goes through here */
function setPicks(picks,undo=null){
  S.picks=picks;betterUndo=undo;betterAll=false;
  if(!compute(S).exOpen)S.ex={...NOEX};
  save("sales");renderSales();
}
function useBetter(v){
  if(v==="all"){betterAll=true;renderSales()}
  else if(v==="undo")setPicks(betterUndo);
  else{const {p}=betterRoutes(S)[v];setPicks(S.picks.map((_,f)=>p[f]??null),S.picks)}
  $("better").querySelector("button")?.focus({preventScroll:true});
}
function preset(b){
  const picks=Array(N).fill(null);
  if(b!=="clear"){
    S.budget=+b;
    for(let f=0,spent=0;f<N;f++){
      const m=Math.max(0,LAYOUT[f].indexOf(LAYOUT[f].includes(S.sched[f])?S.sched[f]:"origin"));
      if((spent+=cost(S,f,m))>S.budget)break;
      picks[f]=m;
    }
  }
  S.ex={...NOEX};setPicks(picks);
}
function renderSales(){
  const r=compute(S),over=r.left<0;
  document.querySelectorAll("#floors .floor").forEach((li,f)=>{
    const locked=f>r.cleared,done=f<r.cleared;
    li.classList.toggle("locked",locked);
    li.querySelector(".fnum small").textContent=locked?"locked":done?"done":"choose one";
    li.querySelector(".run").textContent=done?"total so far "+r.run[f]:locked?`pick floor ${f} first`:"";
    li.querySelectorAll(".opt").forEach((lb,m)=>{
      const inp=lb.firstElementChild,picked=S.picks[f]===m,half=cost(S,f,m)===HALF;
      inp.disabled=locked;inp.checked=picked;
      lb.classList.toggle("on",picked);lb.classList.toggle("half",half);lb.classList.toggle("dis",locked);
      lb.lastElementChild.textContent=half?HALF+" currency, half price":FULL+" currency";
    });
  });
  document.querySelectorAll("#sched select").forEach((sel,f)=>{sel.value=S.sched[f]});
  if(document.activeElement!==$("budget"))$("budget").value=S.budget;   /* don't overwrite what is being typed */
  $("s-spent").textContent=r.spent;
  $("s-left").textContent=over?"over by "+-r.left:`${r.left} of ${S.budget} left`;
  $("s-left").classList.toggle("over",over);$("s-bar").classList.toggle("over",over);
  $("s-bar").firstElementChild.style.width=(over?100:S.budget?r.spent/S.budget*100:0)+"%";
  $("s-floors").textContent=`${r.cleared} / ${N}`;
  $("s-saved").textContent=r.saved;
  CATKEYS.forEach(q=>{
    const el=$("s-"+q),n=r.counts[q];
    el.innerHTML=n+(q==="origin"&&n?`<small>${n*90}k essence &middot; ${r.tiers} tiers</small>`:"");
    el.parentNode.classList.toggle("zero",!n);
  });
  const bought=Object.keys(EX).filter(key=>r.ex[key]).map(key=>fmt(r.ex[key]*EX[key][0])+" "+EX[key][1]);
  $("s-exrow").hidden=!bought.length;$("s-ex").innerHTML=bought.join("<br>");
  $("s-gift").hidden=r.cleared<N;
  $("ex").classList.toggle("locked",!r.exOpen);
  $("ex-state").textContent=r.exOpen?"open":`opens after floor ${EXFLOOR}`;
  for(const key in EX)$("ex-"+key).textContent=r.ex[key];
  $("ex").querySelectorAll("[data-ex]").forEach(b=>{b.disabled=!r.exOpen||!isInt(r.ex[b.dataset.ex]+ +b.dataset.d,0,EXMAX)});
  $("ex-note").textContent=r.exN>EXMAX?"You have more than 5 buys in total. If the limit is 5 in total, lower this.":"The limit is 5 per item. It isn't confirmed whether that is per item or in total.";
  $("d-spent").textContent=`${r.spent} / ${S.budget}${over?" (over)":""}`;
  $("d-origin").textContent=`Origin ${r.counts.origin} \u00b7 ${r.tiers} tiers`;
  renderBetter(r);
}
function initSales(){
  $("floors").innerHTML=LAYOUT.map((opts,f)=>`<li class="floor"><div class="fhead"><span class="fnum">Floor ${f+1}<small></small></span><span class="run"></span></div><div class="opts">`+
    opts.map((q,m)=>`<label class="opt" style="--cc:${CATS[q].c}"><input type="checkbox" id="f${f+1}-${q}" data-f="${f}" data-m="${m}"><span class="nm">${catIcon(q,34)}<b>${CATS[q].n}</b></span><span class="hp" aria-hidden="true">50%</span><span class="sr"></span></label>`).join("")+
    "</div></li>").join("");
  $("sched").innerHTML=LAYOUT.map((opts,f)=>`<label>Floor ${f+1}<select data-s="${f}">${opts.map(q=>`<option value="${q}">${CATS[q].n}</option>`).join("")}<option value="none">No discount</option></select></label>`).join("");
  $("stats").firstElementChild.insertAdjacentHTML("afterend",CATKEYS.map(q=>`<div class="zero" style="--cc:${CATS[q].c}"><dt>${catIcon(q,24)}${CATS[q].n}</dt><dd id="s-${q}">0</dd></div>`).join(""));
  on($("floors"),"change","input",t=>{
    const f=+t.dataset.f,picks=[...S.picks];
    if(t.checked)picks[f]=+t.dataset.m;else picks.fill(null,f);
    setPicks(picks);
  });
  on($("view-sales"),"click","[data-preset]",b=>preset(b.dataset.preset));
  on($("better"),"click","[data-better]",b=>useBetter(b.dataset.better));
  on($("ex"),"click","[data-ex]",b=>{S.ex[b.dataset.ex]+=+b.dataset.d;save("sales");renderSales()});
  on($("sched"),"change","select",t=>{S.sched[t.dataset.s]=t.value;setPicks(S.picks)});
  $("budget").addEventListener("input",e=>{S.budget=int(e.target.value,999);save("sales");renderSales()});
  $("budget").addEventListener("blur",e=>{e.target.value=S.budget});
  renderSales();
}

/* ---------- Sublimation planner ---------- */
const TIERK=45,PASS=["Active","P1","P2","P3"],MAXT=4,MAXCHX=8,ZERO=[0,0,0,0];
/* id (saved, never change it), icon file, name, short code, builds from the guide [label, tiers], extra search word */
const hero=(id,i,n,s,c=[],alias="")=>({id,i,n,s,c,short:norm(s),words:tokens(`${n} ${alias} ${s}`)});
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const tokens=s=>norm(s).split(/[^a-z0-9]+/).filter(Boolean);
const HEROES=[
 hero("lofa","lofa","Lord of Fear Aspen","LOFA",[["Guide",[1,0,0,1]],["Later",[4,1,0,4]]]),
 hero("dtv","dtv","Doom Terminator Vulcan","DTV",[["Guide",[4,4,4,4]]]),
 hero("ssm","ssm","Star Swordsman Mockman","SSM",[["Guide",[4,4,4,3]]]),
 hero("rfw","rfw","Roseheart Fanatic Williams","RFW",[["Guide",[4,1,1,4]]]),
 hero("gssw","gssw","Great Sage Sun Wukong","GSSW",[["Guide",[1,0,4,3]],["Route",[4,0,4,3]],["Later",[3,0,4,4]]]),
 hero("sqh","sqh","Scarlet Queen Halora","SQH",[["Guide",[4,0,0,4]]]),
 hero("dgn","dgn","Doppelg\u00e4nger Natalie","DGN",[["Guide",[1,1,4,4]],["Route",[4,1,1,4]]]),
 hero("lbrm","melissa","Lady of Blossom Realm Melissa","LBRM",[["Guide",[4,0,1,0]],["Later",[4,0,4,0]]]),
 hero("pde","pde","Phantom Defier Elena","PDE",[["Guide",[1,0,1,1]],["Later",[1,0,4,1]]]),
 hero("tbb","tbb","Therapist of Blood Betty","TBB",[["Guide",[0,0,4,1]],["Vortex+",[4,0,4,3]]]),
 hero("hha","hha","Hyperspace Hunter Aylamak","HHA",[["Guide",[0,0,4,1]]]),
 hero("bdsm","BDSM","Bloom Devouring Star Madeleine","BDSM",[["Guide",[4,0,0,1]],["Later",[4,0,0,3]]]),
 hero("mff","mff","Mystic Fairy Freya","MFF",[["Guide",[0,0,1,4]]]),
 hero("lethia","Lathia","Priestess of the Beyond Lathia","POTBL",[],"Lethia"),
 hero("stv","STvespera","Stygian Twilight Vespera","STV"),
 hero("sahy","SAHY","Star Alchemist Holmes Young","SAHY"),
 hero("sfx","sfxia","Sword Flash Xia","SFX"),
 hero("mfg","MFG","Mutated Fungus Geester","MFG"),
 hero("iea","IEA","Infinite Era Alikita","IEA"),
 hero("bqa","BQA","Bloodtide Queen Aranea","BQA"),
 hero("css","CSS","Cosmic Speedster Sylvie","CSS")
];
const HBY=new Map(HEROES.map(h=>[h.id,h]));
/* Picker order, most-mentioned first: the number of builds the guide lists for a hero (ties keep guide order). */
const ORD=[...HEROES].sort((a,b)=>b.c.length-a.c.length);
let P;
function saneSub(x){
  const p={list:[],have:[...ZERO],chests:{o:0,g:0,x:[]}};
  if(!isObj(x))return p;
  const tiers=a=>a?.length===4?ZERO.map((_,j)=>isInt(+a[j],0,MAXT)?+a[j]:0):[...ZERO],seen=new Set();
  if(Array.isArray(x.list))for(const h of x.list){
    if(!isObj(h)||seen.has(h.k))continue;
    const known=HBY.has(h.k),name=known||typeof h.name!=="string"?"":h.name.slice(0,40).trim();
    if(known)seen.add(h.k);
    if(known||name)p.list.push({k:known?h.k:"custom",name,t:tiers(h.t),c:tiers(h.c)});
  }
  if(x.have?.length===4)p.have=ZERO.map((_,j)=>num(x.have[j],99999));
  if(isObj(x.chests)){
    const c=x.chests,extra=Array.isArray(c.x)?c.x.filter(isObj).slice(0,MAXCHX):int(c.xn,999)&&int(c.xk,9999)?[{k:c.xk,n:c.xn}]:[];
    p.chests={o:int(c.o,999),g:int(c.g,999),x:extra.map(r=>({k:int(r.k,9999),n:int(r.n,999)}))};
  }
  return p;
}
const hname=h=>h.k==="custom"?h.name:HBY.get(h.k).n;
const hshort=h=>h.k==="custom"?"":HBY.get(h.k).s;
const label=h=>(h.c.some(Boolean)?h.c.join("")+" \u2192 ":"")+h.t.join("");
const needOf=(h,j)=>Math.max(0,h.t[j]-h.c[j]);
const tierText=k=>plural(Math.round(k/TIERK*10)/10,"tier");
const kf=k=>fmt(Math.round(k))+"k";
const picksOr=(m,more="")=>`${m.picks}${more} Origin pick${m.picks===1?"":"s"}`;
const icon=(i,text="")=>i?`<img class="ic" src="Icons/${i}.webp" alt="" width="40" height="40">`:`<span class="ic ph" aria-hidden="true">${esc(text)}</span>`;

/* ---- hero picker ---- */
let pkIdx=-1,pkOpen=Store.get("ih-pk-open")!=="0";
function score(x,toks){   /* lower is better, null is no match */
  let tot=0;
  for(const t of toks){
    if(x.short===t)continue;
    if(x.short.startsWith(t))tot+=1;
    else if(x.words.some(w=>w.startsWith(t)))tot+=2;
    else if(x.words.some(w=>w.includes(t)))tot+=4;
    else return null;
  }
  return tot;
}
function pkResults(q){
  const toks=tokens(q);
  return toks.length?ORD.map(x=>({x,s:score(x,toks)})).filter(r=>r.s!==null).sort((a,b)=>a.s-b.s).map(r=>r.x):null;
}
const pkCards=()=>[...document.querySelectorAll("#sb-pick .pcard:not(:disabled)")];
function pkMark(){
  const cs=pkCards(),q=$("sb-q"),cur=cs[pkIdx];
  cs.forEach(el=>{el.classList.toggle("act",el===cur);el.setAttribute("aria-selected",el===cur)});
  if(cur){q.setAttribute("aria-activedescendant",cur.id);cur.scrollIntoView({block:"nearest"})}
  else q.removeAttribute("aria-activedescendant");
}
function setPkOpen(open){pkOpen=open;Store.put("ih-pk-open",open?"1":"0");buildPick()}
function buildPick(){
  const used=new Set(P.list.map(h=>h.k)),q=$("sb-q").value,res=pkResults(q),show=pkOpen||!!res;
  const grid=(title,list)=>`<p class="pg-h">${title}</p><div class="pgrid">`+list.map(x=>{
    const u=used.has(x.id);
    return `<button type="button" role="option" class="pcard" id="pk-${x.id}" aria-selected="false" data-add="${x.id}"${u?" disabled":""}>${icon(x.i)}<span>${esc(x.n)} (${x.s})${u?" <em>added</em>":""}</span></button>`;
  }).join("")+"</div>";
  $("sb-pick").innerHTML=!res?grid("Most mentioned in the guide first",ORD)
    :!res.length?`<p class="pk-none">No hero matches \u201c${esc(q.trim())}\u201d. You can add any other hero by name below.</p>`
    :grid(plural(res.length,"match","es"),[...res.filter(x=>!used.has(x.id)),...res.filter(x=>used.has(x.id))]);
  $("sb-pickwrap").hidden=!show;
  $("sb-q").setAttribute("aria-expanded",show);
  $("sb-toggle").setAttribute("aria-expanded",pkOpen);
  $("sb-toggle").textContent=pkOpen?"Minimize":"Show all heroes";
  pkIdx=res&&pkCards().length?0:-1;pkMark();
}
function addHero(k,name=""){
  if(k!=="custom"&&P.list.some(h=>h.k===k))return;
  P.list.push({k,name,t:[...ZERO],c:[...ZERO]});
  $(name?"sb-custom":"sb-q").value="";
  save("sub");buildPick();renderSub();
}

/* ---- distribution planner ---- */
function chestTypes(){
  const by=new Map([[90,P.chests.o],[30,P.chests.g]]);
  P.chests.x.forEach(r=>by.set(r.k,(by.get(r.k)||0)+r.n));
  return [...by].filter(([size,n])=>size&&n).sort((a,b)=>b[0]-a[0])
    .map(([size,n])=>({name:size===90?"Origin pick":size===30?"Glory chest":size+"K chest",size,n}));
}
/* Funds heroes in list order. Chests can go on any passive. Finds how many of each chest type to put on each
   passive so the top heroes are completed first (then the next, and so on), spending as few chests as possible.
   The search is exact; if there are too many combinations to try, a simple hero-by-hero split is used instead. */
const SEARCH_LIMIT=1500000;
function planSub(){
  const cts=chestTypes(),none=cts.map(()=>0),pool=P.have,J=[0,1,2,3];
  const T=J.map(j=>P.list.map(h=>needOf(h,j))),need=T.map(sum);
  const tiersAt=(j,K)=>Math.min(Math.floor((pool[j]+K)/TIERK+1e-9),need[j]);
  const fund=(j,K)=>{let left=tiersAt(j,K);return T[j].map(t=>{const v=Math.min(t,left);left-=v;return v})};
  let ops=0;const tick=()=>{if(++ops>SEARCH_LIMIT)throw new RangeError("search limit")};
  /* every chest combination worth trying on passive j: without its smallest chest it would fund fewer tiers */
  function options(j){
    const out=[],a=[...none];
    (function rec(i,K,min){
      tick();
      if(i===cts.length){if(!K||tiersAt(j,K-min)<tiersAt(j,K))out.push({a:[...a],K,v:fund(j,K)});return}
      const {size,n}=cts[i];
      for(let c=0;c<=n&&(!c||tiersAt(j,K+(c-1)*size)<need[j]);c++){a[i]=c;rec(i+1,K+c*size,c?size:min)}
      a[i]=0;
    })(0,0,0);
    return out;
  }
  function exact(){
    /* a set of chests is also kept as one number, so finished sub-results can be looked up quickly */
    const most=cts.map(({n,size})=>Math.min(n,sum(J.map(j=>Math.ceil(Math.max(0,need[j]*TIERK-pool[j])/size)))));
    const code=a=>a.reduce((t,n,i)=>t*(most[i]+1)+n,0);
    if(code(most)>Number.MAX_SAFE_INTEGER)throw new RangeError("search limit");
    const opts=J.map(options),memo=J.map(()=>new Map()),H=P.list.length,end={v:P.list.map(()=>0),used:0,asg:[]};
    /* the biggest combinations go first; top is the most each hero could still get, so hopeless ones can be skipped */
    const all=sum(cts.map((c,i)=>c.size*most[i])),later=J.map(j=>P.list.map((_,h)=>sum(J.slice(j+1).map(i=>fund(i,all)[h]))));
    opts.forEach((list,j)=>list.reverse().forEach(o=>{o.code=code(o.a);o.top=o.v.map((n,h)=>n+later[j][h])}));
    const behind=(a,b)=>{let q=0;while(q<H&&a[q]===b[q])q++;return q<H&&a[q]<b[q]};
    function best(j,rem,id){
      if(j===4)return end;
      let top=memo[j].get(id);
      if(top)return top;
      for(const o of opts[j]){
        tick();
        if((top&&behind(o.top,top.v))||o.a.some((n,i)=>n>rem[i]))continue;
        const sub=memo[j+1]?.get(id-o.code)||best(j+1,rem.map((n,i)=>n-o.a[i]),id-o.code);
        let q=0;while(top&&q<H&&o.v[q]+sub.v[q]===top.v[q])q++;   /* first hero that is served differently */
        if(!top||(q<H?o.v[q]+sub.v[q]>top.v[q]:o.K+sub.used<=top.used))top={v:o.v.map((n,h)=>n+sub.v[h]),used:o.K+sub.used,asg:[o.a,...sub.asg]};
      }
      memo[j].set(id,top);return top;
    }
    return best(0,most,code(most)).asg;
  }
  function simple(){
    const rem=cts.map(c=>c.n),avail=[...pool],asg=J.map(()=>[...none]);
    P.list.forEach((_,h)=>J.forEach(j=>{
      for(let t=0;t<T[j][h];t++){
        const put=[];let got=avail[j];
        while(got<TIERK){   /* smallest chest that finishes the tier, else the biggest one left (cts is sorted big to small) */
          let c=cts.findLastIndex((x,i)=>rem[i]>0&&x.size>=TIERK-got);
          if(c<0)c=rem.findIndex(n=>n>0);
          if(c<0)break;
          rem[c]--;put.push(c);got+=cts[c].size;
        }
        if(got<TIERK){put.forEach(c=>rem[c]++);break}   /* can't finish this tier: keep those chests */
        put.forEach(c=>asg[j][c]++);avail[j]=got-TIERK;
      }
    }));
    return asg;
  }
  let asg;try{asg=exact()}catch(e){if(!(e instanceof RangeError))throw e;asg=simple()}
  const K=asg.map(a=>sum(a.map((n,c)=>n*cts[c].size))),got=J.map(j=>tiersAt(j,K[j]));
  const rest=cts.map((c,i)=>c.n-sum(asg.map(a=>a[i])));   /* chests not used */
  const shortK=J.map(j=>Math.max(0,need[j]*TIERK-pool[j]-K[j])),short=sum(shortK);
  /* a glory chest that is still unused counts towards what is missing */
  const spareGlory=sum(cts.map((c,i)=>c.size===30?rest[i]:0));
  return {cts,asg,K,need,T,F:J.map(j=>fund(j,K[j])),rest,shortK,short,
    left:J.map(j=>pool[j]+K[j]-got[j]*TIERK),shortT:J.map(j=>need[j]-got[j]),
    picks:sum(shortK.map(k=>Math.ceil(k/90))),glory:Math.max(short>0?1:0,sum(shortK.map(k=>Math.ceil(k/30)))-spareGlory)};
}

/* ---- the hero list ---- */
function stepHtml(h,i,j,f){
  const v=h[f][j],what=`${f==="c"?"current":"goal"} ${PASS[j]} tier for ${esc(hname(h))}`;
  const btn=(d,word,sign,off)=>`<button type="button" data-i="${i}" data-j="${j}" data-f="${f}" data-d="${d}" aria-label="${word} ${what}"${off?" disabled":""}>${sign}</button>`;
  return `<div class="st"><span class="sl">${PASS[j]}</span><div class="sc">${btn(-1,"Lower","\u2212",v<=0)}<output>${v}</output>${btn(1,"Raise","+",v>=MAXT)}</div></div>`;
}
function rowHtml(h,i){
  const nm=esc(hname(h)),s=hshort(h),add=sum(PASS.map((_,j)=>needOf(h,j)));
  const chip=(ci,text,cls="")=>`<button type="button" class="chip${cls}" data-set="${i}" data-ci="${ci}">${text}</button>`;
  return `<li class="hrow"><div class="hname"><button type="button" class="drag" data-drag="${i}" aria-label="Priority ${i+1} of ${P.list.length}, ${nm}. Drag to move, or press the up and down arrow keys." title="Drag to change priority"><span aria-hidden="true">\u22ee\u22ee</span></button><span class="rank" aria-hidden="true">${i+1}</span>${icon(HBY.get(h.k)?.i,h.name.slice(0,3).toUpperCase())}<b>${nm}</b>${s?`<span class="hs">(${s})</span>`:""}<span class="hcode" aria-label="Tiers ${label(h)}">${label(h)}</span><button type="button" class="hx" data-rm="${i}" aria-label="Remove ${nm}">\u00d7</button></div>`+
    [["c","Now"," now"],["t","Goal",""]].map(([f,cap,cls])=>`<div class="sgrp"><span class="sgcap">${cap}</span><div class="steps${cls}">${PASS.map((_,j)=>stepHtml(h,i,j,f)).join("")}</div></div>`).join("")+
    `<div class="pre">${(HBY.get(h.k)?.c||[]).map(([text,t],ci)=>chip(ci,text+" "+t.join(""))).join("")}${chip("max","Max 4444")}${chip("zero","Clear"," ghost")}<span class="tot">${plural(add,"tier")} to add \u00b7 ${kf(add*TIERK)}</span></div></li>`;
}
/* redraw the list and the totals. focus: selectors to try, in order, for the control that had the focus */
function renderSub(...focus){
  $("sb-list").innerHTML=P.list.map(rowHtml).join("");
  $("sb-empty").hidden=P.list.length>0;
  for(const sel of focus){const el=$("sb-list").querySelector(sel);if(el){el.focus();break}}
  renderTotals();
}
const statRow=(name,cls,main,small)=>`<div><dt>${name}</dt><dd${cls&&` class="${cls}"`}>${main}<small>${small}</small></dd></div>`;
function renderTotals(){
  const m=planSub(),total=sum(m.need),hasCh=m.cts.length>0;
  $("sb-need").innerHTML=PASS.map((n,j)=>statRow(n,"",plural(m.need[j],"tier"),kf(m.need[j]*TIERK))).join("")+statRow("<b>Total</b>","",plural(total,"tier"),kf(total*TIERK));
  $("sb-gap").innerHTML=PASS.map((n,j)=>{
    const g=m.shortK[j],spare=m.left[j];
    return g>0?statRow(n,"gapbad","short "+tierText(g),kf(g)):statRow(n,"gapok",spare<5?"covered":"spare "+tierText(spare),spare>0?kf(spare)+(spare<5?" spare":""):"");
  }).join("");
  $("sb-picks").textContent=m.short>0?`To cover it${hasCh?" after your chests":""}: ${picksOr(m)} (90k each), or ${plural(m.glory,"glory chest")} (30k each). At half price the picks cost ${m.picks*HALF} event currency.`
    :P.list.length?`Your essence${hasCh?" and chests cover":" covers"} the whole list.`:"Add heroes to see what is missing.";
  $("sb-plan-body").innerHTML=planHtml(m);
  $("sb-text").textContent=P.list.map(h=>`${hshort(h)||hname(h)} ${label(h)}`).join("\n")+
    `\n\nNeeds ${plural(total,"tier")} (${kf(total*TIERK)}): ${PASS.map((n,j)=>n+" "+m.need[j]).join(", ")}`+
    (m.short>0?`\nShort ${tierText(m.short)} (${kf(m.short)})`:`\nCovered by current essence${hasCh?" and chests":""}`)+planText(m);
  $("sbd-a").textContent="Needs "+plural(total,"tier");
  $("sbd-b").textContent=m.short>0?"Short "+tierText(m.short):"Covered";
}
const chestList=(m,a)=>m.cts.map((c,i)=>a[i]>0?`${a[i]}\u00d7 ${c.name}`:"").filter(Boolean);
/* per hero: [passive, funded, wanted] for every passive that needs tiers */
const progress=(m,i)=>PASS.map((n,j)=>[n,m.F[j][i],m.T[j][i]]).filter(p=>p[2]>0);
const full=parts=>parts.every(p=>p[1]>=p[2]);
function planText(m){
  if(!P.list.length)return "";
  const chests=PASS.map((n,j)=>m.K[j]?`\n${n}: ${chestList(m,m.asg[j]).join(" + ")} (+${kf(m.K[j])})`:"").join("");
  return "\n\nSuggested plan (top of the list is funded first)"+(chests||(!m.cts.length?"":m.short>0?"\nYour chests can't finish a tier yet":"\nNo chests needed"))+
    P.list.map((h,i)=>{
      const parts=progress(m,i);
      return `\n${i+1}. ${hshort(h)||hname(h)} ${label(h)}: ${!parts.length?"no tiers set":full(parts)?"fully funded":parts.map(([n,f,t])=>`${n} ${f}/${t}`).join(", ")}`;
    }).join("");
}
function planHtml(m){
  if(!P.list.length)return '<p class="pl-empty">Add heroes and put them in priority order. This card then shows which chests to use on which passive, and how far your essence stretches down the list.</p>';
  const parts=P.list.map((_,i)=>progress(m,i)),wanted=parts.filter(p=>p.length),done=wanted.filter(full).length,all=wanted.length;
  const chests=PASS.map((n,j)=>m.K[j]?`<li><span class="pl-k">${n}</span><span>${chestList(m,m.asg[j]).join(" + ")}</span><small>+${kf(m.K[j])}</small></li>`:"").join("");
  const note=t=>`<p class="pl-note">${t}</p>`,rest=chestList(m,m.rest).join(", "),spare=PASS.map((n,j)=>m.left[j]>=5?`${n} ${kf(m.left[j])}`:"").filter(Boolean);
  return `<p class="pl-sum">${!all?"Set a goal above the current tiers on your heroes to get a plan.":done===all?`<b>Everything is covered.</b> ${all===1?"Your hero":`All ${all} heroes`} can be completed.`:`<b>${done} of ${all}</b> hero${all===1?"":"es"} can be completed from the top of the list.`}</p>`+
    '<h3 class="pl-h">Where to use your chests</h3>'+
    (!m.cts.length?note('You have not entered any chests. Add them under "Chests you have" and the planner will place them for you.')
      :!chests?note(m.short>0?"Your chests can\u2019t finish another tier yet, so keep them for now.":"None of your chests are needed for this list yet, keep them.")
      :`<ul class="pl-chests">${chests}</ul>`+(rest?note(`Left over: ${rest}.`):""))+
    '<h3 class="pl-h">Hero by hero</h3><ol class="pl-heroes">'+P.list.map((h,i)=>{
      const p=parts[i],chip=(cls,t)=>`<span class="pl-c ${cls}">${t}</span>`;
      return `<li><span class="rank">${i+1}</span><div><b>${esc(hshort(h)||hname(h))}</b> <span class="hcode">${label(h)}</span><div class="pl-cs">${
        !p.length?`<span class="pl-note">${h.t.some(Boolean)?"already at goal":"no tiers set"}</span>`
        :full(p)?chip("full","\u2713 fully funded")
        :p.map(([n,f,t])=>chip(f>=t?"full":f?"part":"none",`${n} ${f}/${t}`)).join("")}</div></div></li>`;
    }).join("")+"</ol>"+
    (m.short>0?`<p class="pl-short"><b>Still short:</b> ${PASS.map((n,j)=>m.shortT[j]?`${n} ${plural(m.shortT[j],"tier")}`:"").filter(Boolean).join(", ")}. That is ${picksOr(m," more")} or ${plural(m.glory,"glory chest")}.</p>`
      :spare.length?note(`Spare essence after the plan: ${spare.join(", ")}.`):"");
}
function renderExtra(){
  const cell=(i,key,text,hint,max,min)=>`<label><span class="chl">${text}</span>${numInput(`cx-${key}${i}`,`data-r="${i}" data-cx="${key}" data-max="${max}"`,P.chests.x[i][key],hint,min)}</label>`;
  $("sb-chx").innerHTML=P.chests.x.map((_,i)=>`<div class="chx-row">${cell(i,"k","Size (K)","e.g. 60",9999,1)}${cell(i,"n","How many","0",999,0)}<button type="button" class="hx" data-crm="${i}" aria-label="Remove these chests">\u00d7</button></div>`).join("");
  $("sb-chadd").hidden=P.chests.x.length>=MAXCHX;
}
function moveHero(from,to){
  if(to<0||to>=P.list.length||from===to)return;
  P.list.splice(to,0,...P.list.splice(from,1));
  save("sub");renderSub(`[data-drag="${to}"]`);
}
/* drag a hero by its handle; the page scrolls when the pointer is near the top or bottom edge */
function initDrag(list){
  let d=null;
  const shift=(el,y)=>{el.style.transform=y?`translateY(${y}px)`:""};
  function update(){
    const r=d.rects[d.from],dy=d.y+scrollY-d.y0,mid=r.top+r.h/2+dy;
    d.to=d.rects.filter((b,i)=>i!==d.from&&b.top+b.h/2<mid).length;
    d.rows.forEach((el,i)=>shift(el,i===d.from?dy:i>d.from&&i<=d.to?-d.step:i<d.from&&i>=d.to?d.step:0));
  }
  function end(e){
    if(e.pointerId!==d?.id)return;
    const {rows,from,to,timer}=d;d=null;
    clearInterval(timer);rows.forEach(el=>{shift(el,0);el.classList.remove("dragging")});list.classList.remove("sorting");
    if(e.type==="pointerup")moveHero(from,to);
  }
  on(list,"pointerdown",".drag",(hd,e)=>{
    const rows=[...list.children],from=+hd.dataset.drag;
    if(d||rows.length<2||(e.pointerType==="mouse"&&e.button))return;
    e.preventDefault();
    try{hd.setPointerCapture(e.pointerId)}catch(x){}
    const rects=rows.map(el=>{const b=el.getBoundingClientRect();return {top:b.top+scrollY,h:b.height}});
    d={id:e.pointerId,rows,rects,from,to:from,y:e.clientY,y0:e.clientY+scrollY,step:rects[from].h+rects[1].top-rects[0].top-rects[0].h};
    rows[from].classList.add("dragging");list.classList.add("sorting");
    d.timer=setInterval(()=>{const by=d.y<70?-14:d.y>innerHeight-70?14:0;if(by)scrollBy(0,by);update()},16);
  });
  list.addEventListener("pointermove",e=>{if(e.pointerId===d?.id){d.y=e.clientY;update()}});
  list.addEventListener("pointerup",end);list.addEventListener("pointercancel",end);
}
function initSub(){
  const q=$("sb-q"),list=$("sb-list"),changed=()=>{save("sub");renderTotals()};
  $("sb-have").innerHTML=PASS.map((n,j)=>`<label>${n} (K)${numInput("have-"+j,`data-h="${j}"`,P.have[j])}</label>`).join("");
  $("sb-chests").innerHTML=`<label><span class="chl"><img src="Icons/90KSub.webp" alt="" width="22" height="22">Origin pick (90K)</span>${numInput("ch-o",'data-ch="o"',P.chests.o)}</label>
    <label><span class="chl">Glory chest (30K)</span>${numInput("ch-g",'data-ch="g"',P.chests.g)}</label>`;
  on($("sb-have"),"input","input",t=>{P.have[t.dataset.h]=num(t.value,99999);changed()});
  on($("sb-chests"),"input","input",t=>{P.chests[t.dataset.ch]=int(t.value,999);changed()});
  on($("sb-chx"),"input","input",t=>{const {r,cx,max}=t.dataset;P.chests.x[r][cx]=int(t.value,+max);changed()});
  on($("sb-chx"),"click","[data-crm]",b=>{P.chests.x.splice(b.dataset.crm,1);renderExtra();changed()});
  $("sb-chadd").addEventListener("click",()=>{P.chests.x.push({k:0,n:0});renderExtra();changed();$("cx-k"+(P.chests.x.length-1)).focus()});

  on($("sb-pick"),"click","[data-add]",b=>{
    const id=b.dataset.add;addHero(id);
    /* keep the focus in the grid: the next hero that can still be added, or the last one */
    const all=[...document.querySelectorAll("#sb-pick .pcard")],free=pkCards(),at=all.findIndex(el=>el.dataset.add===id);
    (free.find(el=>all.indexOf(el)>at)||free.at(-1))?.focus({preventScroll:true});
  });
  q.addEventListener("input",buildPick);
  q.addEventListener("keydown",e=>{
    const step={ArrowDown:1,ArrowUp:-1}[e.key];
    if(step){
      e.preventDefault();
      if(!pkOpen&&!q.value)setPkOpen(true);
      const n=pkCards().length;if(n){pkIdx=pkIdx<0&&step<0?n-1:(pkIdx+step+n)%n;pkMark()}
    }else if(e.key==="Enter"){
      e.preventDefault();const el=pkCards()[pkIdx];if(el)addHero(el.dataset.add);
    }else if(e.key==="Escape"){
      if(q.value){q.value="";buildPick()}else if(pkOpen)setPkOpen(false);
    }
  });
  $("sb-toggle").addEventListener("click",()=>setPkOpen(!pkOpen));
  const addCustom=()=>{const nm=$("sb-custom").value.trim().slice(0,40);if(nm)addHero("custom",nm)};
  $("sb-add-c").addEventListener("click",addCustom);
  $("sb-custom").addEventListener("keydown",e=>{if(e.key==="Enter")addCustom()});

  on(list,"click","button",b=>{
    const {rm,set,ci,i,j,f,d}=b.dataset;
    if(rm){P.list.splice(rm,1);save("sub");buildPick();renderSub()}
    else if(d){
      P.list[i][f][j]+=+d;save("sub");
      const same=`[data-i="${i}"][data-j="${j}"][data-f="${f}"]`;renderSub(`${same}[data-d="${d}"]:enabled`,`${same}:enabled`);
    }else if(set){
      const h=P.list[set];
      h.t=ci==="max"?PASS.map(()=>MAXT):ci==="zero"?[...ZERO]:[...HBY.get(h.k).c[ci][1]];
      if(ci==="zero")h.c=[...ZERO];
      save("sub");renderSub(`[data-set="${set}"][data-ci="${ci}"]`);
    }
  });
  on(list,"keydown",".drag",(hd,e)=>{
    const by={ArrowUp:-1,ArrowDown:1}[e.key];
    if(by){e.preventDefault();moveHero(+hd.dataset.drag,+hd.dataset.drag+by)}
  });
  initDrag(list);
  $("sb-copy").addEventListener("click",async()=>{$("sb-copied").textContent=await window.IH.copy($("sb-text").textContent)?"Copied":"Copy blocked, select the text above"});
  renderExtra();buildPick();renderSub();
}

/* ---------- Scratchcard solver ---------- */
/* This event's payout for a line sum of 6, 7, ... 24. Update for each event. */
const PAY=[1680,84,630,280,42,34,180,120,53,105,53,144,48,202,105,51,420,840,1008];
const REVEALS=4;   /* the tile the ticket shows, plus 3 scratches */
const LINES=[[0,4,8],[0,3,6],[1,4,7],[2,5,8],[2,4,6],[0,1,2],[3,4,5],[6,7,8]];
const LARROW=["\u2198","\u2193","\u2193","\u2193","\u2199","\u2192","\u2192","\u2192"];
const LNAME=["diagonal from the top-left","left column","middle column","right column","diagonal from the top-right","top row","middle row","bottom row"];
const CNAME=["top-left","top-middle","top-right","middle-left","centre","middle-right","bottom-left","bottom-middle","bottom-right"];
let Q,sel=null,selLine=null,lineMemo=new Map(),bestMemo=new Map();
function saneScratch(x){
  const q={pay:[...PAY],cells:Array(9).fill(0)};
  if(x?.pay?.length===PAY.length)q.pay=PAY.map((d,i)=>typeof x.pay[i]==="number"&&x.pay[i]>=0&&x.pay[i]<=1e6?x.pay[i]:d);
  if(x?.cells?.length===9)q.cells=q.cells.map((_,i)=>isInt(+x.cells[i],1,9)&&x.cells.indexOf(x.cells[i])===i?+x.cells[i]:0);
  return q;
}
/* The hidden numbers are kept as bits (bit 5 set = 5 is still hidden), and a board as one number, for fast lookups. */
const hiddenIn=c=>c.reduce((m,v)=>v?m&~(1<<v):m,1022);
const boardId=c=>c.reduce((t,v,i)=>t+v*10**i,0);
/* the payout of every equally likely way to fill line l from the hidden numbers */
function linePays(c,l,hidden){
  const out=[];
  (function rec(k,s,from){
    if(k===3)out.push(Q.pay[s-6]);
    else if(c[l[k]])rec(k+1,s+c[l[k]],from);
    else for(let d=from;d<=9;d++)if(hidden>>d&1)rec(k+1,s+d,d+1);
  })(0,0,1);
  return out;
}
function lineEV(c,l,hidden){
  let s=0,open=0;for(const i of l)if(c[i])s+=c[i];else open++;
  const key=(s*4+open)<<10|hidden;let v=lineMemo.get(key);
  if(v===undefined){const p=linePays(c,l,hidden);v=sum(p)/p.length;lineMemo.set(key,v)}
  return v;
}
/* expected reward of scratching tile z now and playing on perfectly */
function scratchEV(c,z,left,hidden,id){
  let t=0,n=0;
  for(let d=1;d<=9;d++)if(hidden>>d&1){c[z]=d;n++;t+=best(c,left-1,hidden&~(1<<d),id+d*10**z)}
  c[z]=0;return t/n;
}
function best(c,left,hidden,id){
  let top=bestMemo.get(id);
  if(top===undefined){
    top=0;
    for(const l of LINES)top=Math.max(top,lineEV(c,l,hidden));
    if(left)for(let z=0;z<9;z++)if(!c[z])top=Math.max(top,scratchEV(c,z,left,hidden,id));
    bestMemo.set(id,top);
  }
  return top;
}
const topOf=a=>a.reduce((b,v,i)=>v!==null&&(b<0||v>a[b]+1e-9)?i:b,-1);   /* index of the highest value; the first one wins a tie */
function analyze(cells,left){
  const c=[...cells],hidden=hiddenIn(c),id=boardId(c),lines=LINES.map(l=>lineEV(c,l,hidden));
  const tiles=c.map((v,z)=>v||left<=0?null:scratchEV(c,z,left,hidden,id)),bestLine=topOf(lines),bestTile=topOf(tiles);
  const stop=lines[bestLine],scratch=bestTile<0?-1:tiles[bestTile];
  return {lines,tiles,bestLine,bestTile,stop,scratch,go:scratch>stop+1e-9};
}
function renderScratch(){
  const c=Q.cells,shown=c.filter(Boolean).length,left=Math.max(0,REVEALS-shown),a=analyze(c,shown?left:0);
  c.forEach((v,i)=>{
    const b=$("sc-c"+i),ev=a.tiles[i];
    b.className="cell"+(v?" rev":"")+(i===sel?" sel":"")+(shown&&a.go&&i===a.bestTile?" next":"");
    b.innerHTML=v||(ev!==null?`<small>\u2248${Math.round(ev)}</small>`:"");
    b.setAttribute("aria-label",`${CNAME[i]} tile, ${v||"hidden"}`);
  });
  document.querySelectorAll("#sc-board .ln").forEach(el=>{
    const l=+el.dataset.l,ev=Math.round(a.lines[l]);
    el.lastElementChild.textContent=ev;
    el.setAttribute("aria-label",`${LNAME[l]}, expected ${ev}`);
    el.classList.toggle("best",shown>0&&l===a.bestLine);el.classList.toggle("view",l===selLine);
  });
  document.querySelectorAll("#sc-pad button").forEach(el=>{
    const d=+el.dataset.d;
    el.disabled=sel===null||(d?c.includes(d)&&c[sel]!==d:!c[sel]);
  });
  const line=LNAME[a.bestLine],tile=CNAME[a.bestTile];
  const [long,short]=!shown?["Tap the tile your ticket already shows, then tap its number.","Enter your first tile"]
    :a.go?[`Scratch the ${tile} tile next.`,"Scratch "+tile]
    :[`${left?"Stop scratching":"No scratches left"}. Take the ${line}.`,"Take the "+line];
  $("sc-adv").textContent=long;
  $("sc-left").textContent=shown?left:"\u2013";
  $("sc-stop").textContent=Math.round(a.stop);
  $("sc-scr").textContent=shown&&left?Math.round(a.scratch):"\u2013";
  $("sd-a").textContent=short;
  $("sd-e").textContent=shown?"Expected "+Math.round(a.go?a.scratch:a.stop):"";
  const view=selLine??a.bestLine,pays=linePays(c,LINES[view],hiddenIn(c)),pct=n=>(n/pays.length*100).toFixed(1)+"%";
  const outs=[...new Set(pays)].sort((x,y)=>y-x);
  $("sc-oh").textContent="Outcomes: "+LNAME[view];
  $("sc-outs").innerHTML=outs.slice(0,8).map(p=>`<li><b>${fmt(p)}</b><span>${pct(pays.filter(x=>x===p).length)}</span></li>`).join("")+
    (outs.length>8?`<li><span>+${outs.length-8} more</span><span></span></li>`:"")+
    `<li><span>Chance of 100 or more</span><b>${pct(pays.filter(x=>x>=100).length)}</b></li>`;
}
function initScratch(){
  const ln=i=>`<button type="button" class="ln" data-l="${i}"><span class="ar">${LARROW[i]}</span><b></b></button>`;
  $("sc-board").innerHTML=[0,1,2,3,4].map(ln).join("")+[0,1,2].map(r=>"<span></span>"+[0,1,2].map(k=>`<button type="button" class="cell" id="sc-c${r*3+k}" data-c="${r*3+k}"></button>`).join("")+ln(5+r)).join("");
  $("sc-pad").innerHTML=[1,2,3,4,5,6,7,8,9].map(d=>`<button type="button" data-d="${d}">${d}</button>`).join("")+'<button type="button" data-d="0" aria-label="Clear the selected tile">Clear</button>';
  $("sc-pay").innerHTML=Q.pay.map((p,i)=>`<label>Sum ${i+6}<input type="number" min="0" step="1" inputmode="numeric" data-s="${i}" value="${p}"></label>`).join("");
  on($("sc-board"),"click","button",({dataset:{c,l}})=>{
    if(c)sel=sel===+c?null:+c;else selLine=selLine===+l?null:+l;
    renderScratch();
  });
  on($("sc-pad"),"click","button",b=>{Q.cells[sel]=+b.dataset.d;sel=null;save("scratch");renderScratch()});
  $("sc-reset").addEventListener("click",()=>{Q.cells.fill(0);sel=selLine=null;save("scratch");renderScratch()});
  on($("sc-pay"),"change","input",t=>{
    if(t.value!==""&&+t.value>=0)Q.pay[t.dataset.s]=int(t.value,1e6);
    t.value=Q.pay[t.dataset.s];
    lineMemo.clear();bestMemo.clear();save("scratch");renderScratch();
  });
  document.addEventListener("keydown",e=>{
    if($("view-scratch").hidden||e.ctrlKey||e.metaKey||e.altKey||e.target.matches?.("input,textarea,select"))return;
    if(e.key==="Escape"&&sel!==null){sel=null;return renderScratch()}
    const d=["Backspace","Delete"].includes(e.key)?"0":e.key;
    const b=/^\d$/.test(d)&&$("sc-pad").querySelector(`[data-d="${d}"]:enabled`);
    if(b){e.preventDefault();b.click()}
  });
  renderScratch();
}

/* ---------- pages, saving and start-up ---------- */
let VX;
/* Each page is built the first time it is opened, so its icons and calculations cost nothing until then. */
const VIEWS={
  home:{hash:"home",title:"Idle Heroes Tools"},
  sales:{hash:"mysterious-sales",title:"Mysterious Sales planner",init:initSales},
  scratch:{hash:"scratchcard",title:"Scratchcard solver",init:initScratch},
  sub:{hash:"sublimation",title:"Sublimation planner",init:initSub},
  vortex:{hash:"vortex",title:"Vortex",init:()=>window.IHV.init(VX,()=>save("vortex"))}
};
function route(){
  const view=Object.keys(VIEWS).find(v=>VIEWS[v].hash===location.hash.slice(1))||"home",{title,init}=VIEWS[view];
  for(const v in VIEWS)$("view-"+v).hidden=v!==view;
  document.querySelectorAll("[data-nav]").forEach(a=>{
    if(a.dataset.nav===view)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  document.title=title;
  if(init){delete VIEWS[view].init;init()}
  scrollTo(0,0);
}
/* The half-price floors and payouts are only stored once they differ from this event's values above.
   Otherwise returning visitors would keep the previous event's numbers after a site update. */
const EVENT={sales:["sched",SCHED],scratch:["pay",PAY]};
function save(tool){
  const all={sales:S,scratch:Q,sub:P,vortex:VX},part={...all[tool]},[key,def]=EVENT[tool]||[];
  if(key&&part[key].join()===def.join())delete part[key];
  Store.write({[tool]:part});
  try{hot?.snapshot?.(()=>{const {sales,...rest}=all;return clone({...sales,...rest})})}catch(e){}
}
function start(d){
  /* saved selections (IHStore) win; the page's own reload snapshot is only a fallback */
  const st=Store.read()||{},h=isObj(d)?d:{};
  S=saneSales(st.sales||(h.picks?h:null));
  Q=saneScratch(st.scratch||h.scratch);
  P=saneSub(st.sub||h.sub);
  VX=window.IHV.sane(st.vortex||h.vortex);
  addEventListener("hashchange",route);route();
}
/* in-page jump links (the site uses the URL hash for pages, so these scroll instead) */
on(document,"click","[data-scroll]",b=>{
  const t=$(b.dataset.scroll),box=t.closest("details");if(box)box.open=true;
  t.scrollIntoView({behavior:"smooth",block:"center"});
});
if(hot?.ready)hot.ready(start);else start(hot?.data);
})();

(function(){
var N=12,HALF=5,FULL=10,ESS=90000,TIER=45000,KEY="ih-planner-v2",KEY2="ih-scratch-v1",KEY3="ih-sublimation-v1",KEY4="ih-vortex-v1";
var CICONS={art:"Icons/artichest.webp",deific:"Icons/deifychest.webp",void:"Icons/stellar.webp",origin:"Icons/90KSub.webp",transition:"Icons/auroragemsmall.webp",grimoire:"Icons/grimoire.webp"};
var CATS={
  art:{n:"Artifact chest",d:"",c:"var(--accent)"},
  deific:{n:"Deific Artifact",d:"",c:"var(--accent)"},
  void:{n:"Void Material",d:"",c:"var(--void)"},
  origin:{n:"Tree of Origin Materials",d:"",c:"var(--origin)"},
  transition:{n:"Destiny Transition Materials",d:"",c:"var(--trans)"},
  grimoire:{n:"Grimoire",d:"",c:"var(--void)"},
  star:{n:"Star Soul Materials",d:"",c:"color-mix(in srgb,var(--trans) 55%,var(--ink))"}
};
var CATKEYS=["origin","void","transition","grimoire","art","deific","star"];
var LAYOUT=[];
(function(){
  function add(n,a){for(var i=0;i<n;i++)LAYOUT.push(a)}
  add(3,["art","void","origin"]);add(2,["deific","void","transition"]);add(1,["transition","origin","star"]);
  add(1,["art","grimoire","origin"]);add(2,["art","void","origin"]);add(1,["deific","grimoire","transition"]);
  add(1,["deific","void","transition"]);add(1,["transition","origin","star"]);
})();
var DEF={v:2,budget:50,picks:[],sched:["void","void","origin","void","void","origin","origin","origin","origin","transition","transition","none"],ex:{relic:0,gems:0,csg:0}};
for(var i=0;i<N;i++)DEF.picks.push(null);
var S,Q,P,VX,hot=window.claude&&window.claude.hot;
var $=function(id){return document.getElementById(id)};
function clone(o){return JSON.parse(JSON.stringify(o))}
function sane(x){
  var s=clone(DEF);
  if(x&&typeof x==="object"){
    if(Number.isInteger(x.budget)&&x.budget>=0&&x.budget<=999)s.budget=x.budget;
    if(x.v===2){
      if(Array.isArray(x.sched)&&x.sched.length===N&&x.sched.every(function(v){return v==="none"||CATS[v]}))s.sched=x.sched.slice();
      if(Array.isArray(x.picks)&&x.picks.length===N)s.picks=x.picks.map(function(v){return v===0||v===1||v===2?v:null});
    }
    if(x.ex&&typeof x.ex==="object")["relic","gems","csg"].forEach(function(k){var v=x.ex[k];if(Number.isInteger(v)&&v>=0&&v<=5)s.ex[k]=v});
  }
  var broke=false;
  s.picks=s.picks.map(function(v){if(broke||v===null){broke=true;return null}return v});
  return s;
}
function catOf(f,m){return LAYOUT[f][m]}
function cost(st,f,m){return st.sched[f]===catOf(f,m)?HALF:FULL}
function compute(st){
  var cleared=0;while(cleared<N&&st.picks[cleared]!==null)cleared++;
  var c={},spentFloors=0,half=0,run=[];
  CATKEYS.forEach(function(q){c[q]=0});
  for(var f=0;f<cleared;f++){var m=st.picks[f],p=cost(st,f,m);spentFloors+=p;c[catOf(f,m)]++;if(p===HALF)half++;run.push(spentFloors)}
  var exOpen=cleared>=6;
  var ex=exOpen?st.ex:{relic:0,gems:0,csg:0};
  var exN=ex.relic+ex.gems+ex.csg;
  var spent=spentFloors+exN;
  return {cleared:cleared,counts:c,half:half,run:run,exOpen:exOpen,ex:ex,exN:exN,spent:spent,saved:half*(FULL-HALF),
    essence:c.origin*ESS,tiers:c.origin*ESS/TIER,left:st.budget-spent};
}
/* Better routes: every route that costs no more than this one and gives at least as many of EVERY item.
   Exact search: for each set of items on each floor only the cheapest way to get it is kept, so nothing is missed.
   Ties go to the route closest to the current picks. Routes beaten by another result are dropped. */
var betterMemo={k:"",v:[]};
function betterRoutes(st){
  var r=compute(st),n=r.cleared;if(!n)return [];
  var key=st.picks.join()+"|"+st.sched.join();if(betterMemo.k===key)return betterMemo.v;
  var cap=r.run[n-1],need=CATKEYS.map(function(q){return r.counts[q]}),found=[];
  var layer={};layer[""]={c:CATKEYS.map(function(){return 0}),cost:0,same:0,p:[]};
  for(var f=0;f<N;f++){
    var next={};
    for(var a in layer)for(var m=0;m<3;m++){
      var o=layer[a],pay=o.cost+cost(st,f,m);if(pay>cap)continue;
      var c=o.c.slice();c[CATKEYS.indexOf(catOf(f,m))]++;
      var id=c.join(),same=o.same+(st.picks[f]===m?1:0),x=next[id];
      if(!x||pay<x.cost||(pay===x.cost&&same>x.same))next[id]={c:c,cost:pay,same:same,p:o.p.concat(m)};
    }
    layer=next;
    if(f+1>=n)for(var b in layer){
      var y=layer[b];
      if((f+1>n||y.cost<cap)&&y.c.every(function(v,i){return v>=need[i]}))found.push(y);
    }
  }
  var best=found.filter(function(y){return !found.some(function(z){
    return z!==y&&z.cost<=y.cost&&z.c.every(function(v,i){return v>=y.c[i]});
  })});
  best.forEach(function(y){y.gain=y.c.map(function(v,i){return v-need[i]});y.save=cap-y.cost});
  best.sort(function(y,z){for(var i=0;i<y.gain.length;i++)if(y.gain[i]!==z.gain[i])return z.gain[i]-y.gain[i];return z.save-y.save});
  betterMemo={k:key,v:best};return best;
}
var betterUndo=null,betterAll=false;
function listNums(a){return a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1]}
function renderBetter(r){
  var box=$("better"),list=betterRoutes(S),h="";
  $("d-better").hidden=!list.length;
  if(list.length){
    var stop=r.cleared<N&&r.left>=HALF;
    h='<h3>'+(stop?"If you stop here, there\u2019s a better route":"There\u2019s a better route")+'</h3><p>You keep the same amount of everything you picked, spend no more, and also get:</p><ul>';
    list.slice(0,betterAll?list.length:3).forEach(function(y,i){
      var g=[],ch=[],ad=[];
      CATKEYS.forEach(function(q,j){if(y.gain[j])g.push('<span>'+cicon(q,1)+'+'+y.gain[j]+' '+CATS[q].n+'</span>')});
      if(y.save)g.push('<span>'+y.save+' currency saved</span>');
      y.p.forEach(function(m,f){if(f>=r.cleared)ad.push(f+1);else if(m!==S.picks[f])ch.push(f+1)});
      var w=[];
      if(ch.length)w.push("changes floor"+(ch.length>1?"s ":" ")+listNums(ch));
      if(ad.length)w.push("adds floor"+(ad.length>1?"s ":" ")+listNums(ad));
      w=w.join(", ");w=w.charAt(0).toUpperCase()+w.slice(1);
      h+='<li><div class="bt-g">'+g.join("")+'</div><small>'+w+'</small><button type="button" class="chip" data-better="'+i+'">Use this route</button></li>';
    });
    h+='</ul>';
    if(list.length>3&&!betterAll)h+='<button type="button" class="vx-link" data-better="all">Show all '+list.length+' options</button>';
  }
  if(betterUndo)h+='<p class="bt-u">Route updated. <button type="button" class="vx-link" data-better="undo">Undo</button></p>';
  box.classList.toggle("ok",!list.length);
  box.hidden=!h;if(box._h!==h){box.innerHTML=h;box._h=h}
}
function useBetter(v){
  if(v==="all"){betterAll=true;render();return}
  if(v==="undo"){S.picks=betterUndo;betterUndo=null}
  else{
    var y=betterRoutes(S)[+v];if(!y)return;
    betterUndo=S.picks.slice();S.picks=S.picks.map(function(_,f){return f<y.p.length?y.p[f]:null});
  }
  betterAll=false;save();render();
  var t=$("better").querySelector("button");if(t)t.focus({preventScroll:true});
}
function fmt(n){return n.toLocaleString("en-US")}
function k(n){return n>=1000?(n/1000)+"k":String(n)}
function save(){
  try{window.IHStore.write({sales:S,scratch:Q,sub:P,vortex:VX})}catch(e){}
  try{if(hot&&hot.snapshot)hot.snapshot(function(){var o=clone(S);o.scratch=clone(Q);o.sub=clone(P);o.vortex=clone(VX);return o})}catch(e){}
}
function cicon(q,s){return CICONS[q]?'<img class="ci" src="'+CICONS[q]+'" alt="" width="'+(s?24:34)+'" height="'+(s?24:34)+'">':'<span class="cph" aria-hidden="true">&#9733;</span>'}
function build(){
  var ol=$("floors"),html="";
  for(var f=0;f<N;f++){
    html+='<li class="floor" data-f="'+f+'"><div class="fhead"><span class="fnum">Floor '+(f+1)+'<small></small></span><span class="run"></span></div><div class="opts">';
    for(var m=0;m<3;m++){
      var q=catOf(f,m),ct=CATS[q];
      html+='<label class="opt" style="--cc:'+ct.c+'"><input type="checkbox" id="f'+(f+1)+'-'+q+'" data-f="'+f+'" data-m="'+m+'"><span class="nm">'+cicon(q)+'<span class="nt"><b>'+ct.n+'</b>'+(ct.d?'<small>'+ct.d+'</small>':'')+'</span></span><span class="hp" aria-hidden="true">50%</span><span class="sr"></span></label>';
    }
    html+='</div></li>';
  }
  ol.innerHTML=html;
  var sc="";
  for(var g=0;g<N;g++){
    sc+='<label for="sched-'+(g+1)+'">Floor '+(g+1)+'<select id="sched-'+(g+1)+'" data-s="'+g+'">';
    LAYOUT[g].forEach(function(q){sc+='<option value="'+q+'">'+CATS[q].n+(CATS[q].d?' ('+CATS[q].d+')':'')+'</option>'});
    sc+='<option value="none">No discount</option></select></label>';
  }
  $("sched").innerHTML=sc;
  var sr="";
  CATKEYS.forEach(function(q){sr+='<div class="zero" data-cat="'+q+'" style="--cc:'+CATS[q].c+'"><dt>'+cicon(q,1)+CATS[q].n+(CATS[q].d?' <span style="font-weight:400">('+CATS[q].d+')</span>':'')+'</dt><dd id="s-'+q+'">0</dd></div>'});
  $("stats").firstElementChild.insertAdjacentHTML("afterend",sr);
}
function render(){
  var r=compute(S);
  var rows=document.querySelectorAll("#floors .floor");
  rows.forEach(function(li,f){
    var locked=f>r.cleared;
    li.classList.toggle("locked",locked);
    li.querySelector(".fnum small").textContent=locked?"locked":(f<r.cleared?"done":"choose one");
    li.querySelector(".run").textContent=f<r.cleared?("total so far "+r.run[f]):(locked?"pick floor "+f+" first":"");
    li.querySelectorAll(".opt").forEach(function(lb,m){
      var inp=lb.querySelector("input");
      inp.disabled=locked;inp.checked=S.picks[f]===m;
      lb.classList.toggle("on",S.picks[f]===m);
      lb.classList.toggle("half",S.sched[f]===catOf(f,m));
      lb.classList.toggle("dis",locked);
      lb.querySelector(".sr").textContent=cost(S,f,m)+" currency"+(S.sched[f]===catOf(f,m)?", half price":"");
    });
  });
  document.querySelectorAll("#sched select").forEach(function(sel,g){sel.value=S.sched[g]});
  $("budget").value=S.budget;
  $("s-spent").textContent=r.spent;
  var over=r.left<0;
  $("s-left").textContent=over?("over by "+(-r.left)):(r.left+" of "+S.budget+" left");
  $("s-left").classList.toggle("over",over);
  var pct=S.budget>0?Math.min(100,r.spent/S.budget*100):(r.spent>0?100:0);
  $("s-bar").classList.toggle("over",over);
  $("s-bar").firstElementChild.style.width=pct+"%";
  $("s-floors").textContent=r.cleared+" / "+N;
  CATKEYS.forEach(function(q){
    var el=$("s-"+q);
    el.innerHTML=r.counts[q]+(q==="origin"&&r.counts[q]?'<small>'+k(r.essence)+' essence &middot; '+r.tiers+' tiers</small>':'');
    el.parentNode.classList.toggle("zero",!r.counts[q]);
  });
  $("s-saved").textContent=r.saved;
  var parts=[];
  if(r.ex.relic)parts.push(fmt(r.ex.relic*40)+" relics");
  if(r.ex.gems)parts.push(fmt(r.ex.gems*4000)+" gems");
  if(r.ex.csg)parts.push(fmt(r.ex.csg*200)+" CSG");
  $("s-exrow").hidden=!parts.length;
  $("s-ex").innerHTML=parts.join("<br>");
  $("s-gift").hidden=r.cleared<N;
  var ex=$("ex");ex.classList.toggle("locked",!r.exOpen);
  $("ex-state").textContent=r.exOpen?"open":"opens after floor 6";
  ["relic","gems","csg"].forEach(function(key){
    $("ex-"+key).textContent=r.ex[key];
    ex.querySelectorAll('button[data-ex="'+key+'"]').forEach(function(b){
      var d=+b.dataset.d;b.disabled=!r.exOpen||(d<0&&S.ex[key]<=0)||(d>0&&S.ex[key]>=5);
    });
  });
  $("ex-note").textContent=r.exN>5?"You have more than 5 buys in total. If the limit is 5 in total, lower this.":"The limit is 5 per item. It isn't confirmed whether that is per item or in total.";
  $("d-spent").textContent=r.spent+" / "+S.budget+(over?" (over)":"");
  $("d-origin").innerHTML="Origin "+r.counts.origin+" &middot; "+r.tiers+" tiers";
  renderBetter(r);
}
function pickChange(f,m,checked){
  betterUndo=null;betterAll=false;
  if(checked){S.picks[f]=m}
  else if(S.picks[f]===m){for(var g=f;g<N;g++)S.picks[g]=null}
  if(compute(S).cleared<6)S.ex={relic:0,gems:0,csg:0};
  save();render();
}
function preset(b){
  betterUndo=null;betterAll=false;
  S.picks=DEF.picks.slice();S.ex={relic:0,gems:0,csg:0};
  if(b==="clear"){save();render();return}
  S.budget=+b;
  var spent=0;
  for(var f=0;f<N;f++){
    var m=LAYOUT[f].indexOf(S.sched[f]);if(m<0)m=LAYOUT[f].indexOf("origin");if(m<0)m=0;
    var p=cost(S,f,m);
    if(spent+p>S.budget)break;
    S.picks[f]=m;spent+=p;
  }
  save();render();
}
function init(){
  build();
  $("floors").addEventListener("change",function(e){
    var t=e.target;if(t.matches&&t.matches("input[data-f]"))pickChange(+t.dataset.f,+t.dataset.m,t.checked);
  });
  document.querySelectorAll("[data-preset]").forEach(function(b){b.addEventListener("click",function(){preset(b.dataset.preset)})});
  $("better").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-better]");if(b)useBetter(b.dataset.better);
  });
  $("ex").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-ex]");if(!b||b.disabled)return;
    var key=b.dataset.ex;S.ex[key]=Math.max(0,Math.min(5,S.ex[key]+(+b.dataset.d)));save();render();
  });
  $("sched").addEventListener("change",function(e){
    var t=e.target;if(t.dataset&&t.dataset.s!==undefined){S.sched[+t.dataset.s]=t.value;betterUndo=null;betterAll=false;save();render()}
  });
  $("budget").addEventListener("input",function(e){
    var v=Math.floor(+e.target.value);S.budget=isFinite(v)&&v>=0?Math.min(v,999):0;save();
    var saved=document.activeElement;render();if(saved===$("budget"))$("budget").value=e.target.value;
  });
  window.addEventListener("hashchange",route);
  render();initScratch();initSub();window.IHV.init(VX,save);route();
  window.__planner={better:betterRoutes,layout:LAYOUT,compute:compute,preset:preset,state:function(){return S},pick:pickChange};
}
/* ---------- Sublimation planner ---------- */
var TIERK=45,PASS=["Active","P1","P2","P3"];
var ICONS={bdsm:"Icons/BDSM.webp",dgn:"Icons/dgn.webp",dtv:"Icons/dtv.webp",gssw:"Icons/gssw.webp",hha:"Icons/hha.webp",lathia:"Icons/Lathia.webp",lofa:"Icons/lofa.webp",melissa:"Icons/melissa.webp",mff:"Icons/mff.webp",mfg:"Icons/MFG.webp",pde:"Icons/pde.webp",rfw:"Icons/rfw.webp",sahy:"Icons/SAHY.webp",sfxia:"Icons/sfxia.webp",sqh:"Icons/sqh.webp",ssm:"Icons/ssm.webp",stvespera:"Icons/STvespera.webp",tbb:"Icons/tbb.webp",iea:"Icons/IEA.webp",bqa:"Icons/BQA.webp",css:"Icons/CSS.webp"};
var HEROES=[
 {id:"lofa",i:"lofa",n:"Lord of Fear Aspen",s:"LOFA",c:[["Guide",[1,0,0,1]],["Later",[4,1,0,4]]]},
 {id:"dtv",i:"dtv",n:"Doom Terminato Vulcan",s:"DTV",c:[["Guide",[4,4,4,4]]]},
 {id:"ssm",i:"ssm",n:"Star Swordsman Mockman",s:"SSM",c:[["Guide",[4,4,4,3]]]},
 {id:"rfw",i:"rfw",n:"Roseheart Fanatic Williams",s:"RFW",c:[["Guide",[4,1,1,4]]]},
 {id:"gssw",i:"gssw",n:"Great Sage Sun Wukong",s:"GSSW",c:[["Guide",[1,0,4,3]],["Route",[4,0,4,3]],["Later",[3,0,4,4]]]},
 {id:"sqh",i:"sqh",n:"Scarlet Queen Halora",s:"SQH",c:[["Guide",[4,0,0,4]]]},
 {id:"dgn",i:"dgn",n:"Doppelg\u00e4nger Natalie",s:"DGN",c:[["Guide",[1,1,4,4]],["Route",[4,1,1,4]]]},
 {id:"lbrm",i:"melissa",n:"Lady of Blossom Realm Melissa",s:"LBRM",c:[["Guide",[4,0,1,0]],["Later",[4,0,4,0]]]},
 {id:"pde",i:"pde",n:"Phantom Defier Elena",s:"PDE",c:[["Guide",[1,0,1,1]],["Later",[1,0,4,1]]]},
 {id:"tbb",i:"tbb",n:"Therapist of Blood Betty",s:"TBB",c:[["Guide",[0,0,4,1]],["Vortex+",[4,0,4,3]]]},
 {id:"hha",i:"hha",n:"Hyperspace Hunter Aylamak",s:"HHA",c:[["Guide",[0,0,4,1]]]},
 {id:"bdsm",i:"bdsm",n:"Bloom Devouring Star Madeleine",s:"BDSM",c:[["Guide",[4,0,0,1]],["Later",[4,0,0,3]]]},
 {id:"mff",i:"mff",n:"Mystic Fairy Freya",s:"MFF",c:[["Guide",[0,0,1,4]]]},
 {id:"lethia",i:"lathia",n:"Priestess of the Beyond Lathia",s:"POTBL",c:[]},
 {id:"stv",i:"stvespera",n:"Stygian Twilight Vespera",s:"STV",c:[]},
 {id:"sahy",i:"sahy",n:"Star Alchemist Holmes Young",s:"SAHY",c:[]},
 {id:"sfx",i:"sfxia",n:"Sword Flash Xia",s:"SFX",c:[]},
 {id:"mfg",i:"mfg",n:"Mutated Fungus Geester",s:"MFG",c:[]},
 {id:"iea",i:"iea",n:"Infinite Era Alikita",s:"IEA",c:[]},
 {id:"bqa",i:"bqa",n:"Bloodtide Queen Aranea",s:"BQA",c:[]},
 {id:"css",i:"css",n:"Cosmic Speedster Sylvie",s:"CSS",c:[]}
];
var HBY={};HEROES.forEach(function(h){HBY[h.id]=h});
var PDEF={list:[],have:[0,0,0,0],chests:{o:0,g:0,x:[]}};
var sbFocus=null,custN=0,dragFocus=null;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function saneP(x){
  var p=clone(PDEF);
  if(x&&typeof x==="object"){
    if(Array.isArray(x.list)){
      var seen={};
      p.list=x.list.slice(0,40).map(function(h){
        if(!h||typeof h!=="object")return null;
        var t4=function(a){return Array.isArray(a)&&a.length===4?a.map(function(v){v=+v;return v>=0&&v<=4&&v===Math.floor(v)?v:0}):[0,0,0,0]};
        var t=t4(h.t),cur=t4(h.c);
        var k=typeof h.k==="string"?h.k:"custom";
        if(HBY[k]){if(seen[k])return null;seen[k]=1;return {k:k,name:"",t:t,c:cur}}
        var nm=typeof h.name==="string"?h.name.slice(0,40).trim():"";
        return nm?{k:"custom",name:nm,t:t,c:cur}:null;
      }).filter(Boolean);
    }
    if(x.chests&&typeof x.chests==="object"){
      var cn=function(v,mx){v=Math.floor(+v);return isFinite(v)&&v>=0?Math.min(v,mx):0};
      var xs=[];
      if(Array.isArray(x.chests.x))x.chests.x.slice(0,8).forEach(function(r){if(r&&typeof r==="object")xs.push({k:cn(r.k,9999),n:cn(r.n,999)})});
      else if(cn(x.chests.xn,999)>0&&cn(x.chests.xk,9999)>0)xs.push({k:cn(x.chests.xk,9999),n:cn(x.chests.xn,999)});
      p.chests={o:cn(x.chests.o,999),g:cn(x.chests.g,999),x:xs};
    }
    if(Array.isArray(x.have)&&x.have.length===4&&x.have.every(function(v){return typeof v==="number"&&isFinite(v)&&v>=0&&v<=99999}))p.have=x.have.slice();
  }
  return p;
}
function hname(h){return h.k==="custom"?h.name:HBY[h.k].n}
function hshort(h){return h.k==="custom"?"":HBY[h.k].s}
function codeOf(t){return t.join("")}
function td(k){return String(Math.round(k/TIERK*10)/10)}
function kf(k){return fmt(Math.round(k))+"k"}
function needOf(h,j){return Math.max(0,h.t[j]-(h.c?h.c[j]:0))}
function codeLabel(h){return h.c&&h.c.some(function(v){return v>0})?codeOf(h.c)+" \u2192 "+codeOf(h.t):codeOf(h.t)}
function subTotals(){
  var req=[0,0,0,0];
  P.list.forEach(function(h){for(var j=0;j<4;j++)req[j]+=needOf(h,j)});
  return req;
}
var pickFocus=null,pkIdx=-1,pkOpen=true;
try{pkOpen=localStorage.getItem("ih-pk-open")!=="0"}catch(e){}
var ALIAS={lethia:"Lethia"};
function icon(x){
  var u=x&&x.i&&ICONS[x.i];
  return u?'<img class="ic" src="'+u+'" alt="" width="40" height="40">':'<span class="ic ph" aria-hidden="true">'+esc(x&&x.s?String(x.s).slice(0,4):"?")+'</span>';
}
function norm(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
HEROES.forEach(function(x){x.short=norm(x.s);x.words=norm(x.n+" "+(ALIAS[x.id]||"")+" "+x.s).split(/[^a-z0-9]+/).filter(Boolean)});
function score(x,toks){
  var tot=0;
  for(var i=0;i<toks.length;i++){
    var t=toks[i],best=null;
    if(x.short===t)best=0;
    else if(x.short.indexOf(t)===0)best=1;
    else if(x.words.some(function(w){return w.indexOf(t)===0}))best=2;
    else if(x.words.some(function(w){return w.indexOf(t)>0}))best=4;
    if(best===null)return null;
    tot+=best;
  }
  return tot;
}
/* One list, most-mentioned first: the number of builds the guide lists for a hero (ties keep guide order). */
var ORD=HEROES.map(function(x,n){return {x:x,n:n}}).sort(function(a,b){return b.x.c.length-a.x.c.length||a.n-b.n}).map(function(r){return r.x});
function pkResults(q){
  var toks=norm(q).split(/[^a-z0-9]+/).filter(Boolean);
  if(!toks.length)return null;
  var out=[];
  ORD.forEach(function(x,n){var s=score(x,toks);if(s!==null)out.push({x:x,s:s,n:n})});
  out.sort(function(a,b){return a.s-b.s||a.n-b.n});
  return out.map(function(r){return r.x});
}
function pkCards(){return [].slice.call(document.querySelectorAll("#sb-pick .pcard:not(:disabled)"))}
function pkMark(){
  var cs=pkCards(),q=$("sb-q");
  cs.forEach(function(el,n){el.classList.toggle("act",n===pkIdx);el.setAttribute("aria-selected",n===pkIdx?"true":"false")});
  if(pkIdx>=0&&cs[pkIdx]){q.setAttribute("aria-activedescendant",cs[pkIdx].id);if(cs[pkIdx].scrollIntoView)cs[pkIdx].scrollIntoView({block:"nearest"})}
  else q.removeAttribute("aria-activedescendant");
}
function buildPick(){
  var used={};P.list.forEach(function(h){if(h.k!=="custom")used[h.k]=1});
  var q=$("sb-q").value,res=pkResults(q),show=pkOpen||res!==null;
  function card(x){return '<button type="button" role="option" class="pcard" id="pk-'+x.id+'" aria-selected="false" data-add="'+x.id+'"'+(used[x.id]?" disabled":"")+'>'+icon(x)+'<span>'+esc(x.n)+' ('+x.s+')'+(used[x.id]?' <em>added</em>':'')+'</span></button>'}
  var html;
  if(res===null){
    html='<p class="pg-h">Most mentioned in the guide first</p><div class="pgrid">'+ORD.map(card).join("")+'</div>';
  }else if(!res.length){
    html='<p class="pk-none">No hero matches \u201c'+esc(q.trim())+'\u201d. You can add any other hero by name below.</p>';
  }else{
    res=res.filter(function(x){return !used[x.id]}).concat(res.filter(function(x){return used[x.id]}));
    html='<p class="pg-h" aria-live="polite">'+res.length+(res.length===1?" match":" matches")+'</p><div class="pgrid">'+res.map(card).join("")+'</div>';
  }
  $("sb-pick").innerHTML=html;
  $("sb-pickwrap").hidden=!show;
  $("sb-q").setAttribute("aria-expanded",show?"true":"false");
  $("sb-toggle").setAttribute("aria-expanded",pkOpen?"true":"false");
  $("sb-toggle").textContent=pkOpen?"Minimize":"Show all heroes";
  pkIdx=res!==null&&pkCards().length?0:-1;
  pkMark();
  if(pickFocus){
    var all=[].slice.call(document.querySelectorAll("#sb-pick .pcard")),ix=-1;
    all.forEach(function(el,n){if(el.dataset.add===pickFocus)ix=n});
    var t=all.slice(ix).filter(function(el){return !el.disabled})[0]||all.filter(function(el){return !el.disabled}).pop();
    if(t)t.focus({preventScroll:true});
    pickFocus=null;
  }
}

/* ---------- distribution planner ---------- */
function chestTypes(){
  var c=P.chests,by={};
  function add(size,n){if(size>0&&n>0)by[size]=(by[size]||0)+n}
  add(90,c.o);add(30,c.g);c.x.forEach(function(r){add(r.k,r.n)});
  return Object.keys(by).map(Number).sort(function(p,q){return q-p}).map(function(z){
    return {id:"s"+z,name:z===90?"Origin pick":z===30?"Glory chest":z+"K chest",size:z,n:by[z]};
  });
}
/* Funds heroes in list order. Chests can go on any passive. Returns, per passive, how many of each chest type to
   put there, picked so the top heroes are completed first (then the next, and so on), spending as few chests as possible. */
function planSub(){
  var H=P.list.length,cts=chestTypes(),nC=cts.length,j,h,c;
  var T=[[],[],[],[]],need=[0,0,0,0],pool=P.have.slice();
  for(j=0;j<4;j++)for(h=0;h<H;h++){T[j][h]=needOf(P.list[h],j);need[j]+=T[j][h]}
  function fund(j,S){
    var N=Math.min(Math.floor(S/TIERK+1e-9),need[j]),cum=0,v=[];
    for(var q=0;q<H;q++){v.push(Math.min(T[j][q],Math.max(0,N-cum)));cum+=T[j][q]}
    return v;
  }
  var maxSize=0,minSizeAll=1e9;cts.forEach(function(x){maxSize=Math.max(maxSize,x.size);minSizeAll=Math.min(minSizeAll,x.size)});
  function assigns(j,rem){
    var deficit=Math.max(0,need[j]*TIERK-pool[j]),out=[],cur=[];
    if(!nC||deficit===0)return [{a:cts.map(function(){return 0}),K:0}];
    (function rec(i,K){
      if(i===nC){
        var mn=1e9;for(var q=0;q<nC;q++)if(cur[q]>0)mn=Math.min(mn,cts[q].size);
        if(K===0||K-mn<deficit)out.push({a:cur.slice(),K:K});
        return;
      }
      for(var n=0;n<=rem[i];n++){
        var K2=K+n*cts[i].size;
        if(K2>deficit+maxSize-1)break;
        cur[i]=n;rec(i+1,K2);
      }
      cur[i]=0;
    })(0,0);
    return out;
  }
  var ops=0,memo={},LIMIT=250000;
  function better(A,B){
    for(var q=0;q<H;q++)if(A.v[q]!==B.v[q])return A.v[q]>B.v[q];
    return A.used<B.used;
  }
  function best(j,rem){
    if(j===4)return {v:new Array(H).fill(0),used:0,asg:[]};
    var key=j+":"+rem.join(","),m=memo[key];if(m)return m;
    var bestR=null,list=assigns(j,rem);
    for(var li=0;li<list.length;li++){
      if(++ops>LIMIT)throw new Error("limit");
      var as=list[li],r2=rem.map(function(r,q){return r-as.a[q]}),sub=best(j+1,r2),f=fund(j,pool[j]+as.K),v=[];
      for(var q=0;q<H;q++)v.push(f[q]+sub.v[q]);
      var cand={v:v,used:as.K+sub.used,asg:[as.a].concat(sub.asg)};
      if(!bestR||better(cand,bestR))bestR=cand;
    }
    memo[key]=bestR;return bestR;
  }
  function greedy(){
    var rem=cts.map(function(x){return x.n}),avail=pool.slice(),asg=[0,1,2,3].map(function(){return cts.map(function(){return 0})});
    for(h=0;h<H;h++)for(j=0;j<4;j++)for(var t=0;t<T[j][h];t++){
      while(avail[j]<TIERK){
        var def=TIERK-avail[j],pick=-1;
        for(c=0;c<nC;c++)if(rem[c]>0){
          if(cts[c].size>=def){if(pick<0||cts[pick].size<def||cts[c].size<cts[pick].size)pick=c}
          else if(pick<0||(cts[pick].size<def&&cts[c].size>cts[pick].size))pick=c;
        }
        if(pick<0)break;
        rem[pick]--;asg[j][pick]++;avail[j]+=cts[pick].size;
      }
      if(avail[j]>=TIERK)avail[j]-=TIERK;
    }
    return asg;
  }
  var asg;
  try{asg=best(0,cts.map(function(x){return x.n})).asg}catch(e){asg=greedy()}
  var S=[],N=[],F=[],K=[],left=[],shortT=[],shortK=[],used=cts.map(function(){return 0});
  for(j=0;j<4;j++){
    var kk=0;for(c=0;c<nC;c++){kk+=asg[j][c]*cts[c].size;used[c]+=asg[j][c]}
    K.push(kk);S.push(pool[j]+kk);
    N.push(Math.min(Math.floor(S[j]/TIERK+1e-9),need[j]));
    F.push(fund(j,S[j]));
    left.push(S[j]-N[j]*TIERK);
    shortT.push(need[j]-N[j]);shortK.push(Math.max(0,need[j]*TIERK-S[j]));
  }
  return {H:H,cts:cts,asg:asg,S:S,N:N,F:F,K:K,left:left,need:need,shortT:shortT,shortK:shortK,used:used,T:T};
}
function addHero(id){
  if(!HBY[id]||P.list.some(function(x){return x.k===id}))return false;
  P.list.push({k:id,name:"",t:[0,0,0,0],c:[0,0,0,0]});return true;
}
function renderSub(){
  buildPick();
  var li="";
  P.list.forEach(function(h,i){
    if(!h.c)h.c=[0,0,0,0];
    var nm=hname(h),tt=h.t.reduce(function(a,b,j){return a+needOf(h,j)},0);
    li+='<li class="hrow" data-row="'+i+'"><div class="hname"><button type="button" class="drag" data-drag="'+i+'" aria-label="Priority '+(i+1)+' of '+P.list.length+', '+esc(nm)+'. Drag to move, or press the up and down arrow keys." title="Drag to change priority"><span aria-hidden="true">\u22ee\u22ee</span></button><span class="rank" aria-hidden="true">'+(i+1)+'</span>'+icon(h.k==="custom"?{s:h.name.slice(0,3).toUpperCase()}:HBY[h.k])+'<b>'+esc(nm)+'</b>'+(hshort(h)?'<span class="hs">('+hshort(h)+')</span>':'')+'<span class="hcode" aria-label="Tiers '+codeLabel(h)+'">'+codeLabel(h)+'</span><button type="button" class="hx" data-rm="'+i+'" aria-label="Remove '+esc(nm)+'">\u00d7</button></div>';
    var grids=["c","t"];
    grids.forEach(function(f){
      li+='<div class="sgrp"><span class="sgcap">'+(f==="c"?"Now":"Goal")+'</span><div class="steps'+(f==="c"?" now":"")+'">';
      for(var j=0;j<4;j++){
        var v=h[f][j],what=f==="c"?"current":"goal";
        li+='<div class="st"><span class="sl">'+PASS[j]+'</span><div class="sc"><button type="button" data-i="'+i+'" data-j="'+j+'" data-f="'+f+'" data-d="-1" aria-label="Lower '+what+' '+PASS[j]+' tier for '+esc(nm)+'"'+(v<=0?" disabled":"")+'>\u2212</button><output>'+v+'</output><button type="button" data-i="'+i+'" data-j="'+j+'" data-f="'+f+'" data-d="1" aria-label="Raise '+what+' '+PASS[j]+' tier for '+esc(nm)+'"'+(v>=4?" disabled":"")+'>+</button></div></div>';
      }
      li+='</div></div>';
    });
    li+='<div class="pre">';
    if(h.k!=="custom")HBY[h.k].c.forEach(function(cd,ci){li+='<button type="button" class="chip" data-set="'+i+'" data-ci="'+ci+'">'+cd[0]+" "+codeOf(cd[1])+"</button>"});
    li+='<button type="button" class="chip" data-set="'+i+'" data-ci="max">Max 4444</button><button type="button" class="chip ghost" data-set="'+i+'" data-ci="zero">Clear</button><span class="tot">'+tt+" tier"+(tt===1?"":"s")+" to add \u00b7 "+kf(tt*TIERK)+"</span></div></li>";
  });
  $("sb-list").innerHTML=li;
  $("sb-empty").hidden=P.list.length>0;
  if(dragFocus!==null){var dh=document.querySelector('#sb-list .drag[data-drag="'+dragFocus+'"]');if(dh)dh.focus();dragFocus=null}
  if(sbFocus){var f=document.querySelector('#sb-list button[data-i="'+sbFocus.i+'"][data-j="'+sbFocus.j+'"][data-f="'+sbFocus.f+'"][data-d="'+sbFocus.d+'"]');
    if(f&&!f.disabled)f.focus();else{var o=document.querySelector('#sb-list button[data-i="'+sbFocus.i+'"][data-j="'+sbFocus.j+'"][data-f="'+sbFocus.f+'"]:not(:disabled)');if(o)o.focus()}
    sbFocus=null}
  var req=subTotals(),total=req.reduce(function(a,b){return a+b},0),need="",gap="",short=0,picks=0,chests=0,pl=planSub();
  for(var j=0;j<4;j++){need+='<div><dt>'+PASS[j]+'</dt><dd>'+req[j]+' tiers<small>'+kf(req[j]*TIERK)+'</small></dd></div>'}
  need+='<div><dt><b>Total</b></dt><dd>'+total+' tiers<small>'+kf(total*TIERK)+'</small></dd></div>';
  $("sb-need").innerHTML=need;
  for(var q=0;q<4;q++){
    var g=pl.shortK[q]>0?pl.shortK[q]:-(pl.S[q]-req[q]*TIERK);
    if(pl.shortK[q]>0){short+=g;picks+=Math.ceil(g/90);chests+=Math.ceil(g/30);gap+='<div><dt>'+PASS[q]+'</dt><dd class="gapbad">short '+td(g)+' tiers<small>'+kf(g)+'</small></dd></div>'}
    else gap+='<div><dt>'+PASS[q]+'</dt><dd class="gapok">'+(-g<5?"covered":"spare "+td(-g)+" tiers")+'<small>'+(-g<5?(g<0?kf(-g)+" spare":""):kf(-g))+'</small></dd></div>';
  }
  $("sb-gap").innerHTML=gap;
  var hasCh=pl.cts.length>0;
  $("sb-picks").innerHTML=short>0?("To cover it"+(hasCh?" after your chests":"")+": "+picks+" Origin pick"+(picks===1?"":"s")+" (90k each), or "+chests+" glory chest"+(chests===1?"":"s")+" (30k each). At half price the picks cost "+picks*5+" event currency."):(P.list.length?"Your essence"+(hasCh?" and chests cover":" covers")+" the whole list.":"Add heroes to see what is missing.");
  renderPlan(pl,short,picks,chests);
  var txt=P.list.map(function(h){return (hshort(h)||hname(h))+" "+codeLabel(h)}).join("\n");
  txt+="\n\nNeeds "+total+" tiers ("+kf(total*TIERK)+"): Active "+req[0]+", P1 "+req[1]+", P2 "+req[2]+", P3 "+req[3];
  txt+=short>0?"\nShort "+td(short)+" tiers ("+kf(short)+")":"\nCovered by current essence"+(hasCh?" and chests":"");
  txt+=planText(pl);
  $("sb-text").textContent=txt;
  $("sbd-a").textContent="Needs "+total+" tiers";
  $("sbd-b").textContent=short>0?"Short "+td(short)+" tiers":"Covered";
}

function chestLine(pl,j){
  var parts=[];
  pl.cts.forEach(function(c,ci){if(pl.asg[j][ci]>0)parts.push(pl.asg[j][ci]+"\u00d7 "+c.name)});
  return parts.join(" + ");
}
function planText(pl){
  if(!pl.H)return "";
  var t="\n\nSuggested plan (top of the list is funded first)";
  var any=false;
  for(var j=0;j<4;j++){var l=chestLine(pl,j);if(l){any=true;t+="\n"+PASS[j]+": "+l+" (+"+kf(pl.K[j])+")"}}
  if(!any&&pl.cts.length)t+="\nNo chests needed";
  P.list.forEach(function(h,i){
    var parts=[],done=true;
    for(var j=0;j<4;j++)if(pl.T[j][i]>0){parts.push(PASS[j]+" "+pl.F[j][i]+"/"+pl.T[j][i]);if(pl.F[j][i]<pl.T[j][i])done=false}
    t+="\n"+(i+1)+". "+(hshort(h)||hname(h))+" "+codeLabel(h)+": "+(parts.length?(done?"fully funded":parts.join(", ")):"no tiers set");
  });
  return t;
}
function renderPlan(pl,short,picks,chests){
  var el=$("sb-plan-body");if(!el)return;
  if(!pl.H){el.innerHTML='<p class="pl-empty">Add heroes and put them in priority order. This card then shows which chests to use on which passive, and how far your essence stretches down the list.</p>';return}
  var h='',j;
  var done=0;
  P.list.forEach(function(x,i){var ok=true,any=false;for(var q=0;q<4;q++)if(pl.T[q][i]>0){any=true;if(pl.F[q][i]<pl.T[q][i])ok=false}if(any&&ok)done++});
  var withTiers=P.list.filter(function(x){return [0,1,2,3].some(function(q){return needOf(x,q)>0})}).length;
  h+='<p class="pl-sum">'+(withTiers===0?"Set a goal above the current tiers on your heroes to get a plan.":done===withTiers?"<b>Everything is covered.</b> All "+withTiers+" hero"+(withTiers===1?"":"es")+" can be completed.":"<b>"+done+" of "+withTiers+"</b> hero"+(withTiers===1?"":"es")+" can be completed from the top of the list.")+'</p>';
  var cl='';
  for(j=0;j<4;j++){var l=chestLine(pl,j);if(l)cl+='<li><span class="pl-k">'+PASS[j]+'</span><span>'+esc(l)+'</span><small>+'+kf(pl.K[j])+'</small></li>'}
  h+='<h3 class="pl-h">Where to use your chests</h3>';
  if(!pl.cts.length)h+='<p class="pl-note">You have not entered any chests. Add them under "Chests you have" and the planner will place them for you.</p>';
  else if(!cl)h+='<p class="pl-note">None of your chests are needed for this list yet, keep them.</p>';
  else h+='<ul class="pl-chests">'+cl+'</ul>';
  if(pl.cts.length){
    var keep=[];pl.cts.forEach(function(c,ci){var left=c.n-pl.used[ci];if(left>0&&cl)keep.push(left+"\u00d7 "+c.name)});
    if(keep.length)h+='<p class="pl-note">Left over: '+esc(keep.join(", "))+'.</p>';
  }
  h+='<h3 class="pl-h">Hero by hero</h3><ol class="pl-heroes">';
  P.list.forEach(function(x,i){
    var chips='',ok=true,any=false;
    for(j=0;j<4;j++)if(pl.T[j][i]>0){
      any=true;var f=pl.F[j][i],t=pl.T[j][i],cls=f>=t?"full":f>0?"part":"none";if(f<t)ok=false;
      chips+='<span class="pl-c '+cls+'">'+PASS[j]+' '+f+'/'+t+'</span>';
    }
    h+='<li><span class="rank">'+(i+1)+'</span><div><b>'+esc(hshort(x)||hname(x))+'</b> <span class="hcode">'+codeLabel(x)+'</span><div class="pl-cs">'+(any?(ok?'<span class="pl-c full">\u2713 fully funded</span>':chips):'<span class="pl-note">'+(x.t.some(function(v){return v>0})?"already at goal":"no tiers set")+'</span>')+'</div></div></li>';
  });
  h+='</ol>';
  var lo=pl.left.reduce(function(a,b){return a+b},0);
  if(short>0)h+='<p class="pl-short"><b>Still short:</b> '+[0,1,2,3].filter(function(q){return pl.shortT[q]>0}).map(function(q){return PASS[q]+" "+pl.shortT[q]+" tier"+(pl.shortT[q]===1?"":"s")}).join(", ")+'. That is '+picks+' more Origin pick'+(picks===1?"":"s")+' or '+chests+' glory chest'+(chests===1?"":"s")+'.</p>';
  else if(lo>=5)h+='<p class="pl-note">Spare essence after the plan: '+[0,1,2,3].filter(function(q){return pl.left[q]>=5}).map(function(q){return PASS[q]+" "+kf(pl.left[q])}).join(", ")+'.</p>';
  el.innerHTML=h;
}
function initSub(){
  var hv="";
  for(var j=0;j<4;j++)hv+='<label for="have-'+j+'">'+PASS[j]+' (K)<input id="have-'+j+'" type="number" min="0" step="1" inputmode="numeric" data-h="'+j+'" placeholder="0" value="'+(P.have[j]||"")+'"></label>';
  $("sb-have").innerHTML=hv;
  $("sb-have").addEventListener("input",function(e){
    var t=e.target,j=+t.dataset.h,v=+t.value;if(!(j>=0))return;
    P.have[j]=isFinite(v)&&v>=0?Math.min(v,99999):0;save();renderSub();
  });
  $("sb-pick").addEventListener("click",function(e){
    var b=e.target.closest("button[data-add]");if(!b||b.disabled)return;
    var id=b.dataset.add;if(!addHero(id))return;
    pickFocus=id;$("sb-q").value="";save();renderSub();
  });
  var q=$("sb-q");
  q.addEventListener("input",function(){buildPick()});
  q.addEventListener("keydown",function(e){
    var cs=pkCards();
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      if(!cs.length)return;e.preventDefault();
      if(!pkOpen&&!q.value){pkOpen=true;buildPick();cs=pkCards()}
      pkIdx=e.key==="ArrowDown"?(pkIdx+1)%cs.length:(pkIdx<=0?cs.length-1:pkIdx-1);pkMark();
    }else if(e.key==="Enter"){
      e.preventDefault();var el=cs[pkIdx];
      if(el&&addHero(el.dataset.add)){q.value="";save();renderSub()}
    }else if(e.key==="Escape"){
      if(q.value){q.value="";buildPick()}else if(pkOpen){pkOpen=false;try{localStorage.setItem("ih-pk-open","0")}catch(x){}buildPick()}
    }
  });
  $("sb-toggle").addEventListener("click",function(){
    pkOpen=!pkOpen;try{localStorage.setItem("ih-pk-open",pkOpen?"1":"0")}catch(x){}
    buildPick();
  });
  function addCustom(){
    var nm=$("sb-custom").value.trim().slice(0,40);if(!nm)return;
    P.list.push({k:"custom",name:nm,t:[0,0,0,0],c:[0,0,0,0]});$("sb-custom").value="";save();renderSub();
  }
  $("sb-add-c").addEventListener("click",addCustom);
  $("sb-custom").addEventListener("keydown",function(e){if(e.key==="Enter")addCustom()});
  $("sb-list").addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b||b.disabled)return;
    if(b.dataset.rm!==undefined){P.list.splice(+b.dataset.rm,1);save();renderSub();return}
    if(b.dataset.d!==undefined){
      var i=+b.dataset.i,j=+b.dataset.j,d=+b.dataset.d,h=P.list[i];if(!h)return;
      var f=b.dataset.f==="c"?"c":"t";if(!h.c)h.c=[0,0,0,0];
      h[f][j]=Math.max(0,Math.min(4,h[f][j]+d));sbFocus={i:i,j:j,d:d,f:f};save();renderSub();return;
    }
    if(b.dataset.set!==undefined){
      var hi=+b.dataset.set,hh=P.list[hi],ci=b.dataset.ci;if(!hh)return;
      if(ci==="max")hh.t=[4,4,4,4];else if(ci==="zero"){hh.t=[0,0,0,0];hh.c=[0,0,0,0]}else hh.t=HBY[hh.k].c[+ci][1].slice();
      save();renderSub();
    }
  });
  $("sb-copy").addEventListener("click",function(){
    var txt=$("sb-text").textContent,out=$("sb-copied");
    try{navigator.clipboard.writeText(txt).then(function(){out.textContent="Copied"},function(){out.textContent="Copy blocked, select the text above"})}
    catch(e){out.textContent="Copy blocked, select the text above"}
  });
  var ch='<label for="ch-o"><span class="chl"><img src="Icons/90KSub.webp" alt="" width="22" height="22">Origin pick (90K)</span><input id="ch-o" type="number" min="0" step="1" inputmode="numeric" data-ch="o" placeholder="0" value="'+(P.chests.o||"")+'"></label>'+
    '<label for="ch-g"><span class="chl">Glory chest (30K)</span><input id="ch-g" type="number" min="0" step="1" inputmode="numeric" data-ch="g" placeholder="0" value="'+(P.chests.g||"")+'"></label>';
  $("sb-chests").innerHTML=ch;
  function buildChx(focusLast){
    var h="";
    P.chests.x.forEach(function(r,i){
      h+='<div class="chx-row"><label for="cx-k'+i+'"><span class="chl">Size (K)</span><input id="cx-k'+i+'" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g. 60" data-cx="k" data-r="'+i+'" value="'+(r.k||"")+'"></label>'+
        '<label for="cx-n'+i+'"><span class="chl">How many</span><input id="cx-n'+i+'" type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-cx="n" data-r="'+i+'" value="'+(r.n||"")+'"></label>'+
        '<button type="button" class="hx" data-crm="'+i+'" aria-label="Remove these chests">\u00d7</button></div>';
    });
    $("sb-chx").innerHTML=h;
    $("sb-chadd").hidden=P.chests.x.length>=8;
    if(focusLast){var l=$("cx-k"+(P.chests.x.length-1));if(l)l.focus()}
  }
  buildChx(false);
  $("sb-chests").addEventListener("input",function(e){
    var t=e.target,k=t.dataset.ch;if(!k)return;
    var v=Math.floor(+t.value);P.chests[k]=isFinite(v)&&v>=0?Math.min(v,999):0;
    save();renderSub();
  });
  $("sb-chx").addEventListener("input",function(e){
    var t=e.target,r=P.chests.x[+t.dataset.r];if(!r||!t.dataset.cx)return;
    var v=Math.floor(+t.value);v=isFinite(v)&&v>=0?v:0;
    if(t.dataset.cx==="k")r.k=Math.min(v,9999);else r.n=Math.min(v,999);
    save();renderSub();
  });
  $("sb-chx").addEventListener("click",function(e){
    var b=e.target.closest("button[data-crm]");if(!b)return;
    P.chests.x.splice(+b.dataset.crm,1);save();buildChx(false);renderSub();
  });
  $("sb-chadd").addEventListener("click",function(){
    if(P.chests.x.length>=8)return;
    P.chests.x.push({k:0,n:0});save();buildChx(true);renderSub();
  });
  function moveHero(from,to){
    if(to<0||to>=P.list.length||from===to)return;
    var x=P.list.splice(from,1)[0];P.list.splice(to,0,x);
    save();dragFocus=to;renderSub();
  }
  var drag=null;
  function dragUpdate(){
    if(!drag)return;
    var d=drag,r=d.rects[d.from],dy=d.cy+window.scrollY-d.y0;
    d.row.style.transform="translateY("+dy+"px)";
    var center=r.top+r.h/2+dy,to=0,i;
    for(i=0;i<d.rects.length;i++){if(i!==d.from&&d.rects[i].top+d.rects[i].h/2<center)to++}
    d.to=to;
    d.rows.forEach(function(el,i){
      if(i===d.from)return;
      var sh=0;
      if(d.from<to&&i>d.from&&i<=to)sh=-(r.h+d.gap);else if(d.from>to&&i<d.from&&i>=to)sh=r.h+d.gap;
      el.style.transform=sh?"translateY("+sh+"px)":"";
    });
  }
  function dragEnd(e,cancel){
    if(!drag||e.pointerId!==drag.id)return;
    clearInterval(drag.timer);var d=drag;drag=null;
    d.rows.forEach(function(el){el.style.transform="";el.classList.remove("dragging")});
    $("sb-list").classList.remove("sorting");
    if(!cancel&&d.to!==d.from)moveHero(d.from,d.to);
  }
  $("sb-list").addEventListener("pointerdown",function(e){
    var hd=e.target.closest(".drag");if(!hd||(e.pointerType==="mouse"&&e.button!==0))return;
    var row=hd.closest(".hrow"),rows=[].slice.call($("sb-list").children),from=rows.indexOf(row);
    if(from<0||rows.length<2)return;
    e.preventDefault();
    try{hd.setPointerCapture(e.pointerId)}catch(x){}
    var sy=window.scrollY,rects=rows.map(function(r){var b=r.getBoundingClientRect();return {top:b.top+sy,h:b.height}});
    drag={from:from,to:from,row:row,rows:rows,rects:rects,gap:Math.max(0,rects[1].top-(rects[0].top+rects[0].h)),y0:e.clientY+sy,cy:e.clientY,id:e.pointerId,timer:null};
    row.classList.add("dragging");$("sb-list").classList.add("sorting");
    drag.timer=setInterval(function(){
      if(!drag)return;
      if(drag.cy<70)window.scrollBy(0,-14);else if(drag.cy>window.innerHeight-70)window.scrollBy(0,14);
      dragUpdate();
    },16);
  });
  $("sb-list").addEventListener("pointermove",function(e){if(drag&&e.pointerId===drag.id){drag.cy=e.clientY;dragUpdate()}});
  $("sb-list").addEventListener("pointerup",function(e){dragEnd(e,false)});
  $("sb-list").addEventListener("pointercancel",function(e){dragEnd(e,true)});
  $("sb-list").addEventListener("keydown",function(e){
    var hd=e.target.closest&&e.target.closest(".drag");if(!hd)return;
    var i=+hd.dataset.drag;
    if(e.key==="ArrowUp"){e.preventDefault();moveHero(i,i-1)}
    else if(e.key==="ArrowDown"){e.preventDefault();moveHero(i,i+1)}
  });
  window.__sub={P:function(){return P},totals:subTotals,render:renderSub,plan:planSub,move:moveHero};
  renderSub();
}
/* ---------- Scratchcard solver ---------- */
var QDEF={pay:[1680,84,630,280,42,34,180,120,53,105,53,144,48,202,105,51,420,840,1008],cells:[0,0,0,0,0,0,0,0,0],free:true};
var LINES=[[0,4,8],[0,3,6],[1,4,7],[2,5,8],[2,4,6],[0,1,2],[3,4,5],[6,7,8]];
var LARROW=["\u2198","\u2193","\u2193","\u2193","\u2199","\u2192","\u2192","\u2192"];
var LNAME=["diagonal from the top-left","left column","middle column","right column","diagonal from the top-right","top row","middle row","bottom row"];
var CNAME=["top-left","top-middle","top-right","middle-left","centre","middle-right","bottom-left","bottom-middle","bottom-right"];
var sel=null,selLine=null,lmemo=new Map(),bmemo=new Map();
function saneQ(x){
  var q=clone(QDEF);
  if(x&&typeof x==="object"){
    if(Array.isArray(x.pay)&&x.pay.length===19&&x.pay.every(function(v){return typeof v==="number"&&isFinite(v)&&v>=0&&v<=1e6}))q.pay=x.pay.slice();
    if(Array.isArray(x.cells)&&x.cells.length===9){var seen={};q.cells=x.cells.map(function(v){v=+v;if(v>=1&&v<=9&&v===Math.floor(v)&&!seen[v]){seen[v]=1;return v}return 0})}
  }
  return q;
}
function resetMemo(){lmemo=new Map();bmemo=new Map()}
function psum(s){return Q.pay[s-6]}
function freeMask(c){var m=1022;for(var i=0;i<9;i++)if(c[i])m&=~(1<<c[i]);return m}
function digitsOf(m){var a=[];for(var d=1;d<=9;d++)if(m&(1<<d))a.push(d);return a}
function lineEV(r,u,mask){
  if(u===0)return psum(r);
  var key=((r*4+u)<<10)|mask,v=lmemo.get(key);
  if(v!==undefined)return v;
  var t=0,n=0;
  (function rec(q,m,s){
    if(q===0){t+=psum(s);n++;return}
    for(var d=1;d<=9;d++)if(m&(1<<d))rec(q-1,m&~(1<<d),s+d);
  })(u,mask,r);
  v=t/n;lmemo.set(key,v);return v;
}
function evOfLine(c,l,mask){
  var r=0,u=0;
  for(var i=0;i<3;i++){var v=c[l[i]];if(v)r+=v;else u++}
  return lineEV(r,u,mask);
}
function best(c,left){
  var key=c.join("")+left,m=bmemo.get(key);
  if(m!==undefined)return m;
  var mask=freeMask(c),res=-1;
  for(var i=0;i<8;i++){var e=evOfLine(c,LINES[i],mask);if(e>res)res=e}
  if(left>0){
    var ds=digitsOf(mask);
    for(var z=0;z<9;z++)if(!c[z]){
      var t=0;
      for(var j=0;j<ds.length;j++){c[z]=ds[j];t+=best(c,left-1)}
      c[z]=0;t/=ds.length;
      if(t>res)res=t;
    }
  }
  bmemo.set(key,res);return res;
}
function analyze(c0,left){
  var c=c0.slice(),mask=freeMask(c),lines=[],stop=-1,bl=0,cellEV=[],bc=-1,sb=-1,i;
  for(i=0;i<8;i++){var e=evOfLine(c,LINES[i],mask);lines.push(e);if(e>stop+1e-9){stop=e;bl=i}}
  var ds=digitsOf(mask);
  for(var z=0;z<9;z++){
    if(c[z]||left<=0){cellEV.push(null);continue}
    var t=0;
    for(var j=0;j<ds.length;j++){c[z]=ds[j];t+=best(c,left-1)}
    c[z]=0;t/=ds.length;cellEV.push(t);
    if(t>sb+1e-9){sb=t;bc=z}
  }
  return {lines:lines,stop:stop,bestLine:bl,cellEV:cellEV,bestCell:bc,scratchBest:sb,scratch:left>0&&sb>stop+1e-9};
}
function lineDist(c,l){
  var mask=freeMask(c),r=0,u=0,t=0,map={};
  for(var i=0;i<3;i++){var v=c[l[i]];if(v)r+=v;else u++}
  (function rec(q,m,s){
    if(q===0){var p=psum(s);map[p]=(map[p]||0)+1;t++;return}
    for(var d=1;d<=9;d++)if(m&(1<<d))rec(q-1,m&~(1<<d),s+d);
  })(u,mask,r);
  return Object.keys(map).map(function(p){return {pay:+p,p:map[p]/t}}).sort(function(a,b){return b.pay-a.pay});
}
function lnBox(i){return '<button type="button" class="ln" data-l="'+i+'" aria-label="'+LNAME[i]+'"><span class="ar">'+LARROW[i]+'</span><b>0</b></button>'}
function initScratch(){
  var h=lnBox(0)+lnBox(1)+lnBox(2)+lnBox(3)+lnBox(4);
  for(var r=0;r<3;r++){
    h+="<span></span>";
    for(var cc=0;cc<3;cc++){var i=r*3+cc;h+='<button type="button" class="cell" id="sc-c'+i+'" data-c="'+i+'" aria-label="'+CNAME[i]+' tile"></button>'}
    h+=lnBox(5+r);
  }
  $("sc-board").innerHTML=h;
  var p="";
  for(var d=1;d<=9;d++)p+='<button type="button" data-d="'+d+'">'+d+'</button>';
  p+='<button type="button" data-d="0" aria-label="Clear the selected tile">Clear</button>';
  $("sc-pad").innerHTML=p;
  var pg="";
  for(var s=6;s<=24;s++)pg+='<label for="pay-'+s+'">Sum '+s+'<input id="pay-'+s+'" type="number" min="0" step="1" inputmode="numeric" data-s="'+s+'" value="'+Q.pay[s-6]+'"></label>';
  $("sc-pay").innerHTML=pg;
  $("sc-board").addEventListener("click",function(e){
    var t=e.target.closest("button");if(!t)return;
    if(t.dataset.c!==undefined){var ci=+t.dataset.c;sel=sel===ci?null:ci}
    else if(t.dataset.l!==undefined){var li=+t.dataset.l;selLine=selLine===li?null:li}
    renderScratch();
  });
  $("sc-pad").addEventListener("click",function(e){
    var t=e.target.closest("button");if(!t||t.disabled||sel===null)return;
    Q.cells[sel]=+t.dataset.d;sel=null;save();renderScratch();
  });
  $("sc-reset").addEventListener("click",function(){Q.cells=QDEF.cells.slice();sel=null;selLine=null;save();renderScratch()});
  $("sc-pay").addEventListener("change",function(e){
    var t=e.target,s=+t.dataset.s,v=Math.floor(+t.value);
    if(!(s>=6&&s<=24))return;
    Q.pay[s-6]=isFinite(v)&&v>=0?Math.min(v,1e6):Q.pay[s-6];t.value=Q.pay[s-6];
    resetMemo();save();renderScratch();
  });
  document.addEventListener("keydown",function(e){
    if($("view-scratch").hidden||e.ctrlKey||e.metaKey||e.altKey)return;
    var t=e.target,tag=t&&t.tagName;
    if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(t&&t.isContentEditable))return;
    var d=null;
    if(/^[1-9]$/.test(e.key))d=e.key;
    else if(e.key==="0"||e.key==="Backspace"||e.key==="Delete")d="0";
    else if(e.key==="Escape"&&sel!==null){sel=null;renderScratch();return}
    if(d===null)return;
    var b=document.querySelector('#sc-pad button[data-d="'+d+'"]');
    if(b&&!b.disabled){e.preventDefault();b.click()}
  });
  window.__scratch={analyze:analyze,best:best,lineDist:lineDist,cells:function(a){Q.cells=a;renderScratch()},Q:function(){return Q},reset:resetMemo};
  renderScratch();
}
function renderScratch(){
  var c=Q.cells,rev=c.filter(Boolean).length,left=Math.max(0,3+(Q.free?1:0)-rev);
  var a=analyze(c,rev===0?0:left),i;
  for(i=0;i<9;i++){
    var b=$("sc-c"+i),isRev=!!c[i];
    b.className="cell"+(isRev?" rev":"")+(i===sel?" sel":"")+(!isRev&&rev>0&&a.scratch&&i===a.bestCell?" next":"");
    b.innerHTML=isRev?String(c[i]):(a.cellEV[i]!==null?"<small>\u2248"+Math.round(a.cellEV[i])+"</small>":"");
  }
  var lb=document.querySelectorAll("#sc-board .ln");
  lb.forEach(function(el){
    var l=+el.dataset.l;
    el.querySelector("b").textContent=Math.round(a.lines[l]);
    el.classList.toggle("best",rev>0&&l===a.bestLine);
    el.classList.toggle("view",l===selLine);
  });
  var used={};c.forEach(function(v){if(v)used[v]=1});
  document.querySelectorAll("#sc-pad button").forEach(function(el){
    var d=+el.dataset.d;
    el.disabled=sel===null||(d===0?!c[sel]:(!!used[d]&&c[sel]!==d));
  });
  var adv,short;
  if(rev===0){adv="Tap the tile your ticket already shows, then tap its number.";short="Enter your first tile"}
  else if(left===0||rev===9){adv="No scratches left. Take the "+LNAME[a.bestLine]+".";short="Take the "+LNAME[a.bestLine]}
  else if(a.scratch){adv="Scratch the "+CNAME[a.bestCell]+" tile next.";short="Scratch "+CNAME[a.bestCell]}
  else{adv="Stop scratching. Take the "+LNAME[a.bestLine]+".";short="Take the "+LNAME[a.bestLine]}
  $("sc-adv").textContent=adv;
  $("sc-left").textContent=rev===0?"\u2013":left;
  $("sc-stop").textContent=Math.round(a.stop);
  $("sc-scr").textContent=rev>0&&left>0?Math.round(a.scratchBest):"\u2013";
  var vl=selLine!==null?selLine:a.bestLine;
  $("sc-oh").textContent="Outcomes: "+LNAME[vl];
  var dist=lineDist(c,LINES[vl]),ol="",hi=0;
  dist.forEach(function(o,ix){
    if(o.pay>=100)hi+=o.p;
    if(ix<8)ol+="<li><b>"+fmt(o.pay)+"</b><span>"+(o.p*100).toFixed(1)+"%</span></li>";
  });
  if(dist.length>8)ol+='<li><span>+'+(dist.length-8)+' more</span><span></span></li>';
  ol+='<li><span>Chance of 100 or more</span><b>'+(hi*100).toFixed(1)+'%</b></li>';
  $("sc-outs").innerHTML=ol;
  $("sd-a").textContent=short;
  $("sd-e").textContent=rev>0?"Expected "+Math.round(a.scratch?a.scratchBest:a.stop):"";
}
function route(){
  var h=(location.hash||"#home").slice(1),view=h==="mysterious-sales"?"sales":h==="scratchcard"?"scratch":h==="sublimation"?"sub":h==="vortex"?"vortex":"home";
  $("view-home").hidden=view!=="home";$("view-sales").hidden=view!=="sales";$("view-scratch").hidden=view!=="scratch";$("view-sub").hidden=view!=="sub";$("view-vortex").hidden=view!=="vortex";
  document.querySelectorAll("[data-nav]").forEach(function(a){
    if(a.dataset.nav===view)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
  document.title={sales:"Mysterious Sales planner",scratch:"Scratchcard solver",sub:"Sublimation planner",vortex:"Vortex",home:"Idle Heroes Planner"}[view];
  window.scrollTo(0,0);
}
function start(d){
  /* saved selections (IHStore) win; the page's own reload snapshot is only a fallback */
  var st=window.IHStore.read()||{},h=d&&typeof d==="object"?d:{};
  S=sane(st.sales||(h.picks?h:null));
  Q=saneQ(st.scratch||h.scratch||null);
  P=saneP(st.sub||h.sub||null);
  VX=window.IHV.sane(st.vortex||h.vortex||null);
  init();
}
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data||{});
})();

/* in-page jump links (the site uses the URL hash for pages, so these scroll instead) */
(function(){
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-scroll]");if(!b)return;
  var t=document.getElementById(b.dataset.scroll);if(!t)return;
  var d=t.closest("details");if(d)d.open=true;
  if(t.tagName==="DETAILS")t.open=true;
  t.scrollIntoView({behavior:"smooth",block:"center"});
});
})();

/* Vortex page: requirements checklist. Loaded before app.js, which calls IHV.init. */
(function(){
var IC="Icons/";
var LV=["No","Minimum","Best"],SYM=["\u2715","\u2713","\u2605"];
function it(id,t,min,best,o){o=o||{};return {id:id,t:t,min:min||null,best:best||null,opt:!!o.opt,ic:o.ic||""}}
var E5="E5 for all supports is recommended, since Unbending Will reduces RNG";
var HEROES=[
 {id:"ignis",n:"Ignis",slot:"Slot 1",ic:"Ignis",art:"MagicSource",note:"Suicide support",items:[
   it("ig-hero","Hero","9\u2605, level 100 as suicide"),
   it("ig-art","Artifact","Magic Source",null,{ic:"MagicSource"})]},
 {id:"tbb",n:"Therapist of Blood Betty",s:"TBB",slot:"Slot 2",ic:"tbb",art:"Ruyi",note:"CC and control removal",items:[
   it("tbb-tier","Tier","T5"),
   it("tbb-sub","Sublimation","0041","4043 (active noble lowers backline CI, deep P3 raises CP)"),
   it("tbb-core","Core","1\u2605 Core"),
   it("tbb-art","Artifact","Splendid Ruyi Scepter",null,{ic:"Ruyi"}),
   it("tbb-en","Enables","Control Removal and Unbending Will","22422 (as tested)"),
   it("tbb-imp","Imprints","CI imprint","CI, CD and Precision imprints (as tested)"),
   it("tbb-stone","Stone",null,"CCA Stone (as tested)",{opt:true}),
   it("tbb-b","Rank",null,"B- or better, with CP and/or CIO",{opt:true})]},
 {id:"x",n:"Flex hero",s:"X",slot:"Slot 3",ic:"Ignacia",art:"fearlessarmor",note:"Any E3+ hero",items:[
   it("x-hero","Hero","Any E3+ hero. If Voidstrider or Borderleaper, Ignacia is needed."),
   it("x-art","Artifact","Fearless Armor or Glittery Demonbell",null,{ic:"fearlessarmor"})]},
 {id:"oberon",n:"Oberon",slot:"Support",ic:"Oberon",art:"Demonbell",note:"CC and energy feed through his basics",items:[
   it("ob-lvl","Level","180\u2013200 (speed order)"),
   it("ob-e","Awakening","E3","E5 (Unbending Will)"),
   it("ob-en","Enables","114"),
   it("ob-art","Artifact","Glittery Demonbell","Radiant or Splendid Demonbell",{ic:"Demonbell"}),
   it("ob-v2","Void Imprint level",null,"v2 (more twins from basic attacks, more energy feed)",{opt:true})]},
 {id:"amenra",n:"AmenRa",slot:"Support",ic:"AmenRa",art:"Demonbell",note:"Healing curse",items:[
   it("am-e","Awakening","E3","E5 (Unbending Will)"),
   it("am-en","Enables","114"),
   it("am-art","Artifact","Glittery Demonbell","Radiant or Splendid Demonbell",{ic:"Demonbell"}),
   it("am-v3","Void Imprint level",null,"v3 (more healing curse)",{opt:true})]},
 {id:"holmes",n:"Holmes Young",slot:"Support",ic:"HolmesYoung",art:"IllusiveMirror",note:"Extra CC",items:[
   it("hy-lvl","Level","100 (speed order)"),
   it("hy-e","Awakening","E3","E5 (Unbending Will)"),
   it("hy-en","Enables","114"),
   it("hy-art","Artifact","Glittery Illusive Mirror","Radiant or Splendid Illusive Mirror",{ic:"IllusiveMirror"})]}
];
var OTHERS=[
 {h:"Account and setup",items:[
   it("o-mss","Mage Starspawn","Level 100","Up to level 140 (more CIO)",{ic:"magestarspawn"}),
   it("o-amss","Abyss Mage Starspawn",null,"As high as possible (more CIO)",{opt:true}),
   it("o-gt","Guild Tech Mage","Inner Ring","Outer nodes"),
   it("o-fox","Fox pet","Level 120, all Auras, no runes","Level 180",{ic:"foxpet"}),
   it("o-sl","Seal Land","All SL20 cleared")]},
 {h:"Treasure Train",items:[
   it("t-hat","Lady Sunshine Hat",null,"Orange in Hero Token. Gives CIO for Mages.",{opt:true}),
   it("t-eye","Alchemist's Eyeglass",null,"Red in Hero Token. Gives CP for Mages.",{opt:true}),
   it("t-fan","Floret Folding Fan",null,"Orange in Festival Treasure 2023. Gives CP in Void Vortex.",{opt:true}),
   it("t-bq","Eternal Romance Bouquet",null,"Orange in Festival Treasure 2024. Gives CP for Mages.",{opt:true})]}
];
var ALL=[];
HEROES.forEach(function(h){h.items.forEach(function(x){x.hero=h.id;ALL.push(x)})});
OTHERS.forEach(function(g,n){g.key="o"+n;g.items.forEach(function(x){x.hero="others";x.g=g.key;ALL.push(x)})});
var BY={};ALL.forEach(function(x){BY[x.id]=x});
var V,onChange=function(){};
/* which cards are expanded: a display preference only, kept apart from your selections */
var OPEN={};try{OPEN=JSON.parse(localStorage.getItem("ih-vx-open"))||{}}catch(e){OPEN={}}
function saveOpen(){try{localStorage.setItem("ih-vx-open",JSON.stringify(OPEN))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function ok(x,v){return v===0||(v===1&&x.min)||(v===2&&x.best)}
function sane(d){
  var o={l:{}};
  if(d&&typeof d==="object"&&d.l&&typeof d.l==="object")Object.keys(d.l).forEach(function(id){
    var v=d.l[id],x=BY[id];
    if(!Number.isInteger(v)||v<1||v>2)return;
    if(!x||ok(x,v))o.l[id]=v;   /* ids this version doesn't know are kept, never dropped */
  });
  return o;
}
function lv(x){return V.l[x.id]||0}
function img(name,cls,size){return '<img class="'+cls+'" src="'+IC+name+'.webp" alt="" width="'+size+'" height="'+size+'">'}
function badge(h,cls){return h.ic?img(h.ic,cls,64):'<span class="'+cls+' ph" aria-hidden="true">'+esc(h.s||h.n.slice(0,2))+'</span>'}
function stat(){
  var req=ALL.filter(function(x){return x.min&&!x.opt}),withBest=ALL.filter(function(x){return x.best});
  var met=req.filter(function(x){return lv(x)>=1}),best=withBest.filter(function(x){return lv(x)===2});
  return {req:req,met:met,withBest:withBest,best:best,missing:req.filter(function(x){return lv(x)<1})};
}
function grpLevel(items){
  var req=items.filter(function(x){return x.min&&!x.opt});
  if(req.some(function(x){return lv(x)<1}))return 0;
  var wb=items.filter(function(x){return x.best});
  if(!req.length&&!wb.some(function(x){return lv(x)===2}))return 0;
  return wb.every(function(x){return lv(x)===2})?2:1;
}
function heroLevel(h){return grpLevel(h.items)}
function grpPill(items){
  var req=items.filter(function(x){return x.min&&!x.opt}),met=req.filter(function(x){return lv(x)>=1}).length;
  if(req.length)return met+" / "+req.length+" minimum";
  var wb=items.filter(function(x){return x.best});
  return wb.filter(function(x){return lv(x)===2}).length+" / "+wb.length+" best";
}
function cardHtml(key,title,sub,lead,items,order){
  var L=grpLevel(items);
  return '<details class="card vx-card" id="vx-'+key+'" data-k="'+key+'" style="order:'+order+'"'+(OPEN[key]?" open":"")+'><summary class="vx-hd">'+lead+
    '<div class="vx-t"><h3>'+title+'</h3>'+(sub?'<p>'+sub+'</p>':'')+'</div><span class="vx-st l'+L+'">'+grpPill(items)+'</span><span class="vx-chev" aria-hidden="true"></span></summary>'+
    '<ul class="vi-list">'+items.map(itemHtml).join("")+'</ul></details>';
}
function colsHtml(cards){
  var a=[],b=[];cards.forEach(function(c,n){(n<Math.ceil(cards.length/2)?a:b).push(c)});
  return '<div class="vx-cols"><div class="vx-col">'+a.join("")+'</div><div class="vx-col">'+b.join("")+'</div></div>';
}
function allBtnText(){var ds=document.querySelectorAll("#vx-root details.vx-card"),c=0;ds.forEach(function(d){if(!d.open)c++});return c?"Expand all":"Collapse all"}
function itemHtml(x){
  var cur=lv(x),opts=[0];if(x.min)opts.push(1);if(x.best)opts.push(2);
  var d="";
  if(x.min)d+='<span class="d'+(cur===1?" on":"")+'"><b>Minimum</b> '+esc(x.min)+'</span>';
  if(x.best)d+='<span class="d'+(cur===2?" on":"")+'"><b>Best</b> '+esc(x.best)+'</span>';
  var seg=opts.map(function(v){
    return '<button type="button" role="radio" class="sg l'+v+'" data-i="'+x.id+'" data-v="'+v+'" aria-checked="'+(cur===v)+'"><span aria-hidden="true">'+SYM[v]+'</span> '+LV[v]+'</button>';
  }).join("");
  return '<li class="vi-row l'+cur+(x.opt?" optl":"")+'"><div class="vi-main">'+(x.ic?img(x.ic,"vi-ic",40):"")+
    '<div class="vi-txt"><div class="vi-t">'+esc(x.t)+(x.opt?' <small>optional</small>':'')+'</div>'+d+'</div></div>'+
    '<div class="seg" role="radiogroup" aria-label="'+esc(x.t)+'">'+seg+'</div></li>';
}
function render(){
  var s=stat(),root=document.getElementById("vx-root");if(!root)return;
  var pct=s.req.length?Math.round(s.met.length/s.req.length*100):0,done=!s.missing.length;
  var h='<section class="card vx-sum" aria-label="Setup progress"><div class="vx-big"><div><b>'+s.met.length+' / '+s.req.length+'</b> <span>minimum requirements done</span></div>'+
    '<div class="vx-pill '+(done?"ok":"")+'">'+(done?"Minimum setup ready":(s.req.length-s.met.length)+" still missing")+'</div></div>'+
    '<div class="bar'+(done?" good":"")+'"><span style="width:'+pct+'%"></span></div>'+
    '<p class="vx-sub">Best setup: <b>'+s.best.length+' of '+s.withBest.length+'</b> upgrades done.</p>';
  if(s.missing.length){
    h+='<div class="vx-miss"><span>Missing for the minimum</span>'+s.missing.map(function(x){
      var hn=x.hero==="others"?"Others":(HEROES.filter(function(q){return q.id===x.hero})[0].s||HEROES.filter(function(q){return q.id===x.hero})[0].n);
      return '<button type="button" class="chip" data-go="'+(x.g||x.hero)+'">'+esc(hn)+': '+esc(x.t)+'</button>';
    }).join("")+'</div>';
  }
  h+='<div class="vx-legend" aria-hidden="true"><span class="l0">\u2715 No</span><span class="l1">\u2713 Minimum</span><span class="l2">\u2605 Best</span></div></section>';
  h+='<h2 class="vx-h">The lineup</h2><div class="vx-line" role="list">'+HEROES.map(function(x,n){
    var L=heroLevel(x);
    return '<button type="button" role="listitem" class="vx-slot l'+L+'" data-go="'+x.id+'" aria-label="'+esc(x.n)+', '+LV[L===0?0:L]+' status. Go to details"><span class="vx-n">'+(n+1)+'</span><span class="vx-por">'+badge(x,"vx-img")+
      '<span class="vx-art">'+img(x.art,"vx-artimg",32)+'</span></span><span class="vx-nm">'+esc(x.s||x.n)+'</span></button>';
  }).join("")+'</div>';
  h+='<p class="vx-note">Ring colour on each hero: dull means a required item is missing, purple means the minimum is covered, teal means every upgrade is done. '+E5+'.</p>';
  h+='<div class="vx-hrow"><h2 class="vx-h">Heroes</h2><button type="button" class="chip" id="vx-all">Expand all</button></div>';
  h+=colsHtml(HEROES.map(function(x,n){return cardHtml(x.id,esc(x.n)+(x.s?' <span class="hs">('+x.s+')</span>':''),esc(x.slot)+' \u00b7 '+esc(x.note),badge(x,"vx-img sm"),x.items,n)}));
  h+='<h2 class="vx-h" id="vx-others">Others</h2>';
  h+=colsHtml(OTHERS.map(function(g,n){return cardHtml(g.key,esc(g.h),"","",g.items,n)}));
  h+='<h2 class="vx-h">Unbeatable teams</h2><section class="card" id="vx-unbeatable"><p style="margin:0;color:var(--muted)">Coming soon: the heroes to reroll, and how to use protection signets.</p></section>';
  h+='<p style="margin-top:18px"><button type="button" class="chip ghost" id="vx-reset">Reset all to No</button></p>';
  var keep=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.i?document.activeElement.dataset.i+"|"+document.activeElement.dataset.v:null;
  root.innerHTML=h;
  var ab=document.getElementById("vx-all");if(ab)ab.textContent=allBtnText();
  if(keep){var p=keep.split("|"),b=root.querySelector('button[data-i="'+p[0]+'"][data-v="'+p[1]+'"]');if(b)b.focus({preventScroll:true})}
}
function go(key){
  var t=document.getElementById("vx-"+key);if(!t)return;
  if(t.tagName==="DETAILS"&&!t.open)t.open=true;
  if(t.scrollIntoView)t.scrollIntoView({behavior:"smooth",block:"start"});
}
function init(state,cb){
  V=state;onChange=cb||onChange;
  var root=document.getElementById("vx-root");if(!root)return;
  root.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button");if(!b)return;
    if(b.dataset.i){var x=BY[b.dataset.i],v=+b.dataset.v;if(!x||!ok(x,v))return;if(v)V.l[x.id]=v;else delete V.l[x.id];onChange();render();return}
    if(b.dataset.go){go(b.dataset.go);return}
    if(b.id==="vx-all"){var open=b.textContent==="Expand all";root.querySelectorAll("details.vx-card").forEach(function(d){d.open=open});b.textContent=allBtnText();return}
    if(b.id==="vx-reset"){V.l={};onChange();render()}
  });
  root.addEventListener("toggle",function(e){
    var d=e.target;if(!d.dataset||!d.dataset.k)return;
    if(d.open)OPEN[d.dataset.k]=true;else delete OPEN[d.dataset.k];
    saveOpen();var b=document.getElementById("vx-all");if(b)b.textContent=allBtnText();
  },true);
  var sec=document.getElementById("view-vortex");
  if(sec)sec.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".vx-link");if(b)go(b.dataset.go)});
  render();
}
window.IHV={sane:sane,init:init,render:render,items:function(){return ALL},state:function(){return V}};
})();

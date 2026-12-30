/* ============================================================================
   YOUR SELECTIONS LIVE HERE, NOT IN THE PAGE CODE.
   Rules for whoever edits this site (Claude included):
   - Never change KEY or reset/clear stored data when updating a tool.
   - Never rename or reuse a saved id (item ids, hero ids). Add new ones instead.
   - Loading must be read-only: nothing is written until the person changes something.
   - Unknown or old values are kept as they are, never dropped or replaced by defaults.
   Everything is stored in ONE browser key, as {v:1, saved, data:{sales,scratch,sub,vortex,...}}.
   Each tool saves only its own part, so two open tabs don't wipe each other's tools.
   Browsers can't write files into a folder by themselves, so "Copy my selections" and
   "Restore" on the home page are the way to back up or move them.
   ========================================================================== */
(()=>{
const KEY="ih-user-data",BAK="ih-user-data-backup",DAY="ih-user-data-day";
const LEGACY={sales:"ih-planner-v2",scratch:"ih-scratch-v1",sub:"ih-sublimation-v1",vortex:"ih-vortex-v1"};
const isObj=o=>!!o&&typeof o==="object";
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const parse=s=>{try{const o=JSON.parse(s);return isObj(o)?o:null}catch(e){return null}};
const pack=(data,extra)=>({...extra,v:1,saved:new Date().toISOString(),data});

function read(){
  const cur=parse(get(KEY));
  if(isObj(cur?.data))return cur.data;
  /* first run after the move: pick up the old per-tool keys. They are left untouched as a backup. */
  const old=Object.entries(LEGACY).map(([k,key])=>[k,parse(get(key))]).filter(([,o])=>o);
  return old.length?Object.fromEntries(old):null;
}
function backup(force){   /* one safety copy per day, of the day before's final state, plus one before each Restore */
  const today=new Date().toISOString().slice(0,10),prev=get(KEY);
  if(prev&&(force||get(DAY)!==today)){put(BAK,prev);put(DAY,today)}
}
function write(part){backup();return put(KEY,JSON.stringify(pack({...read(),...part})))}
function importText(txt){
  const o=parse(txt.trim());
  if(o?.ih!=="selections"||!isObj(o.data))return {msg:"That doesn't look like text copied with \u201cCopy my selections\u201d."};
  backup(true);
  return put(KEY,JSON.stringify(pack(o.data)))?{ok:true,msg:"Restored. Reloading\u2026"}:{msg:"This browser wouldn't let me save. Nothing was changed."};
}
window.IHStore={read,write,get,put,parse};

/* ---- helpers shared by every tool ---- */
const $=id=>document.getElementById(id);
const ENT={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"};
window.IH={$,isObj,
  esc:s=>String(s).replace(/[&<>"]/g,c=>ENT[c]),
  /* one listener on a parent: fn runs for the enabled element matching sel that the event came from */
  on:(el,type,sel,fn)=>el.addEventListener(type,e=>{const t=e.target.closest?.(sel);if(t&&!t.disabled)fn(t,e)}),
  copy:async t=>{try{await navigator.clipboard.writeText(t);return true}catch(e){return false}}
};

/* ---- the small "Your selections" card on the home page ---- */
const ta=$("ud-text"),btn=$("ud-restore"),say=t=>{$("ud-msg").textContent=t};
let armed=false,copied="";
const arm=on=>{armed=on;btn.textContent=on?"Yes, replace my selections":"Restore"};
ta.addEventListener("input",()=>arm(false));
$("ud-copy").addEventListener("click",async()=>{
  arm(false);ta.hidden=false;
  copied=ta.value=JSON.stringify(pack(read()||{},{ih:"selections"}),null,1);
  if(await window.IH.copy(copied))say("Copied. Paste it into a note or a file to keep a backup.");
  else{ta.select();say("Select the text above and copy it.")}
});
btn.addEventListener("click",()=>{
  if(ta.hidden||(copied&&ta.value===copied)){ta.hidden=false;ta.value=copied="";ta.focus();return say("Paste your saved selections above, then press Restore again.")}
  if(!ta.value.trim())return say("Paste your saved selections first.");
  if(!armed){arm(true);return say("This replaces what is saved here. A copy of the current ones is kept as a backup. Press again to confirm.")}
  arm(false);
  const r=importText(ta.value);say(r.msg);
  if(r.ok)setTimeout(()=>location.reload(),400);
});
})();

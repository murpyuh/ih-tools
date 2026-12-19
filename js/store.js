/* ============================================================================
   YOUR SELECTIONS LIVE HERE, NOT IN THE PAGE CODE.
   Rules for whoever edits this site (Claude included):
   - Never change KEY or reset/clear stored data when updating a tool.
   - Never rename or reuse a saved id (item ids, hero ids). Add new ones instead.
   - Loading must be read-only: nothing is written until the person changes something.
   - Unknown or old values are kept as they are, never dropped or replaced by defaults.
   Everything is stored in ONE browser key, as {v:1, saved, data:{sales,scratch,sub,vortex,...}}.
   Browsers can't write files into a folder by themselves, so "Copy my selections" and
   "Restore" on the home page are the way to back up or move them.
   ========================================================================== */
(function(){
var KEY="ih-user-data",BAK="ih-user-data-backup",DAY="ih-user-data-day";
var LEGACY={sales:"ih-planner-v2",scratch:"ih-scratch-v1",sub:"ih-sublimation-v1",vortex:"ih-vortex-v1"};
function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
function put(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}}
function parse(s){try{var o=JSON.parse(s);return o&&typeof o==="object"?o:null}catch(e){return null}}
function read(){
  var cur=parse(get(KEY));
  if(cur&&cur.data&&typeof cur.data==="object")return cur.data;
  /* first run after the move: pick up the old per-tool keys. They are left untouched as a backup. */
  var out={},any=false;
  Object.keys(LEGACY).forEach(function(k){var o=parse(get(LEGACY[k]));if(o){out[k]=o;any=true}});
  return any?out:null;
}
function write(data){
  var today=new Date().toISOString().slice(0,10),prev=get(KEY);
  if(prev&&get(DAY)!==today){put(BAK,prev);put(DAY,today)}   /* one safety copy per day, of the day before's final state */
  return put(KEY,JSON.stringify({v:1,saved:new Date().toISOString(),data:data}));
}
function exportText(){
  var d=read()||{};
  return JSON.stringify({ih:"selections",v:1,saved:new Date().toISOString(),data:d},null,1);
}
function importText(txt){
  var o=parse(String(txt||"").trim());
  if(!o||o.ih!=="selections"||!o.data||typeof o.data!=="object")return {ok:false,msg:"That doesn't look like text copied with \u201cCopy my selections\u201d."};
  var prev=get(KEY);if(prev)put(BAK,prev);
  if(!put(KEY,JSON.stringify({v:1,saved:new Date().toISOString(),data:o.data})))return {ok:false,msg:"This browser wouldn't let me save. Nothing was changed."};
  return {ok:true,msg:"Restored. Reloading\u2026"};
}
window.IHStore={read:read,write:write,exportText:exportText,importText:importText};

/* ---- the small "Your data" card on the home page ---- */
function $(id){return document.getElementById(id)}
var box=$("ud-box");if(!box)return;
var msg=$("ud-msg"),armed=false;
function say(t){msg.textContent=t}
$("ud-copy").addEventListener("click",function(){
  var t=exportText(),ta=$("ud-text");
  ta.value=t;ta.hidden=false;
  var done=function(){say("Copied. Paste it into a note or a file to keep a backup.")};
  try{navigator.clipboard.writeText(t).then(done,function(){ta.select();say("Select the text above and copy it.")})}
  catch(e){ta.select();say("Select the text above and copy it.")}
});
$("ud-restore").addEventListener("click",function(){
  var ta=$("ud-text");
  if(ta.hidden){ta.hidden=false;ta.value="";ta.focus();say("Paste your saved selections above, then press Restore again.");return}
  if(!ta.value.trim()){say("Paste your saved selections first.");return}
  if(!armed){armed=true;$("ud-restore").textContent="Yes, replace my selections";say("This replaces what is saved here. A copy of the current ones is kept as a backup. Press again to confirm.");return}
  armed=false;$("ud-restore").textContent="Restore";
  var r=importText(ta.value);say(r.msg);
  if(r.ok)setTimeout(function(){location.reload()},400);
});
})();

// BCD officer messaging. Load after the main script.
// Syncs inside the encrypted BCD database (passes.json), like passes and incidents.
(()=>{
// register messages as a BCD data type so saving, merging and syncing include them
try{S.msg=JSON.parse(localStorage.getItem('bcd.msg')||'[]')}catch(e){S.msg=[]}
if(!KEYS.includes('msg'))KEYS.push('msg');

let admin=false,read=new Set();
try{read=new Set(JSON.parse(localStorage.getItem('bcd.msgread')||'[]'))}catch(e){}
const low=s=>String(s||'').trim().toLowerCase();
const allowed=()=>lvl()<3&&!(accOn()&&!me());
const isAdmin=()=>accOn()&&can('accounts');
const mine=x=>!x.del&&(!x.to||low(x.to)===low(officer())||low(x.from)===low(officer()));

const css=document.createElement('style');
css.textContent=`#om{position:fixed;inset:0;z-index:76;background:#000a;display:grid;place-items:center;padding:12px}
.om-box{background:var(--pn);color:var(--ink);width:100%;max-width:620px;height:min(680px,92vh);display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:12px;border-top:5px solid var(--bl)}
.om-row{display:flex;gap:8px;align-items:center}
#om_list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px}
.om-m{background:var(--in);border:1px solid var(--ln);border-radius:8px;padding:8px 10px;overflow-wrap:anywhere}
.om-m.mine{margin-left:40px;border-color:var(--bl)}.om-m small{color:var(--mu);display:block}`;
document.head.appendChild(css);

const root=document.createElement('div');root.id='om';root.hidden=true;
root.innerHTML=`<div class="om-box">
<div class="om-row"><b style="margin-right:auto">Officer messages</b><button class="btn sm" id="om_adm">Admin view</button><button class="btn sm" id="om_x">Close</button></div>
<input type="text" id="om_to" list="om_names" placeholder="To (blank = everyone)" maxlength="60" autocomplete="off"><datalist id="om_names"></datalist>
<small class="mu" id="om_note"></small><div id="om_list"></div>
<div class="om-row"><input type="text" id="om_text" placeholder="Write a message" maxlength="400" autocomplete="off"><button class="btn pr" id="om_send">Send</button></div></div>`;
document.body.appendChild(root);
const el=id=>root.querySelector('#'+id);
const btns=[];

function draw(){
 if(!allowed()){root.hidden=true;admin=false}
 if(!isAdmin())admin=false;
 if(!root.hidden){
  const list=S.msg.filter(x=>admin||mine(x)).sort((a,b)=>a.t-b.t).slice(-300);
  el('om_adm').hidden=!isAdmin();
  el('om_adm').textContent=admin?'Leave admin view':'Admin view';
  el('om_note').textContent=admin?'Admin view: every message, including private and removed ones.':'Administrators can read all messages, including private ones.';
  el('om_list').innerHTML=list.length?list.map(x=>`<div class="om-m ${low(x.from)===low(officer())?'mine':''}"><small>${esc(x.from)} to ${esc(x.to)||'everyone'}, ${when(x.t)}${x.del?' (removed by admin)':''}</small>${esc(x.body)}${admin&&!x.del?` <button class="btn sm dg" data-del="${esc(x.uid)}">Remove</button>`:''}</div>`).join(''):'<div class="mu">No messages yet.</div>';
  const names=new Set(S.acc.map(a=>a.name).concat(S.msg.map(x=>x.from)));
  el('om_names').innerHTML=[...names].map(n=>`<option value="${esc(n)}">`).join('');
  S.msg.filter(mine).forEach(x=>read.add(x.uid));
  try{localStorage.setItem('bcd.msgread',JSON.stringify([...read].slice(-600)))}catch(e){}
 }
 const n=allowed()?S.msg.filter(x=>mine(x)&&low(x.from)!==low(officer())&&!read.has(x.uid)).length:0;
 btns.forEach(b=>b.textContent='✉ Messages'+(n?' ('+n+')':''));
}
const bottom=()=>{el('om_list').scrollTop=1e9};

function send(){
 const body=el('om_text').value.trim();if(!body)return;
 if(PRACTICE){toast('Messages are off in practice mode');return}
 if(!officer()){toast('Sign in first');return}
 const t=Date.now();
 S.msg.push({uid:rid(),t,upd:t,from:officer(),to:el('om_to').value.trim(),body});
 el('om_text').value='';saveAll();draw();bottom();schedulePush();
}
function open(){
 if(!allowed()){toast('Messages are not available right now');return}
 root.hidden=false;draw();bottom();el('om_text').focus();
}

el('om_x').onclick=()=>{root.hidden=true;admin=false};
el('om_send').onclick=send;
el('om_adm').onclick=()=>{admin=!admin&&isAdmin();draw()};
el('om_list').onclick=e=>{const x=S.msg.find(m=>m.uid===e.target.dataset.del);if(x&&admin){x.del=true;x.upd=Date.now();saveAll();draw();schedulePush();audit('Message removed','from '+x.from)}};
root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.id==='om_text')send()});

// menu button, plus one in Checkpoint Mode
function addBtn(put){const b=document.createElement('button');b.className='btn';b.onclick=open;put(b);btns.push(b)}
addBtn(b=>document.querySelector('nav').appendChild(b));
const ex=document.querySelector('#ckp [data-act="ckclose"]');
if(ex)addBtn(b=>ex.before(b));

// redraw whenever the app redraws (including after a sync)
const oldRender=renderAll;
renderAll=()=>{oldRender();draw()};
draw();

// the first sync may have run before messages were registered, so fetch again
setTimeout(()=>{if(PS()){pEtag='';pPull(true)}},1500);
})();

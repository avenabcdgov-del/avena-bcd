// Avena officer messaging. Load after the main script.
// Syncs inside the same encrypted GitHub data.json as the citizens.
(()=>{
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let msgs=load('avena.msg',[]),me=load('avena.officer',''),seen=load('avena.msgseen',0),admin=false;

// hook into the app's existing sync
function take(list){const m=new Map(msgs.map(x=>[x.id,x]));(list||[]).forEach(x=>{const o=m.get(x.id);if(!o||x.upd>o.upd)m.set(x.id,x)});
 msgs=[...m.values()].sort((a,b)=>a.t-b.t).slice(-300);save('avena.msg',msgs);draw()}
const oldMerge=merge,oldSeal=seal;
merge=rem=>{oldMerge(rem);const have=new Map((rem.msg||[]).map(x=>[x.id,x.upd]));take(rem.msg);
 if(!pushing&&S&&S.t&&msgs.some(x=>(have.get(x.id)||0)<x.upd))schedulePush()};
seal=(o,pw)=>oldSeal(o.citizens?{...o,msg:msgs}:o,pw);

const css=document.createElement('style');
css.textContent=`#om{position:fixed;inset:0;z-index:65;background:#000a;display:grid;place-items:center;padding:12px}#om[hidden]{display:none}
.om-box{background:var(--pn);color:var(--ink);width:100%;max-width:620px;height:min(680px,92vh);display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:12px;border-top:5px solid var(--bl)}
.om-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.om-row input{flex:1;min-width:120px;background:var(--in);border:1px solid var(--ln);border-radius:7px;padding:8px}
#om_list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px}.om-m{background:var(--in);border:1px solid var(--ln);border-radius:8px;padding:8px 10px;overflow-wrap:anywhere}.om-m.mine{margin-left:40px;border-color:var(--bl)}.om-m small{color:var(--mu);display:block}`;
document.head.appendChild(css);
const root=document.createElement('div');root.id='om';root.hidden=true;
root.innerHTML=`<div class="om-box"><div class="om-row"><b style="margin-right:auto">Officer messages</b><button class="btn sm" id="om_adm">Admin view</button><button class="btn sm" id="om_x">Close</button></div>
<div class="om-row"><input id="om_me" placeholder="Your name or badge" maxlength="30"><input id="om_to" list="om_names" placeholder="To (blank = everyone)" maxlength="30"><datalist id="om_names"></datalist></div>
<small class="mu" id="om_note"></small><div id="om_list"></div>
<div class="om-row"><input id="om_text" placeholder="Write a message" maxlength="400"><button class="btn pr" id="om_send">Send</button></div></div>`;
document.body.appendChild(root);
const el=id=>root.querySelector('#'+id),low=s=>String(s||'').trim().toLowerCase();
el('om_me').value=me;

const mine=x=>!x.del&&(!x.to||low(x.to)===low(me)||low(x.from)===low(me));
const btns=[];
function draw(){
 if(!root.isConnected)return;
 const list=msgs.filter(x=>admin?true:mine(x));
 el('om_note').textContent=admin?'Admin view: showing every message, including private and removed ones.':'Admins can read all messages, including private ones.';
 el('om_adm').textContent=admin?'Leave admin view':'Admin view';
 el('om_list').innerHTML=list.length?list.map(x=>`<div class="om-m ${low(x.from)===low(me)?'mine':''}"><small>${esc(x.from)} to ${esc(x.to)||'everyone'}, ${new Date(x.t).toLocaleString([],{dateStyle:'short',timeStyle:'short'})}${x.del?' (removed by admin)':''}</small>${esc(x.body)}${admin&&!x.del?` <button class="btn sm dg" data-del="${esc(x.id)}">Remove</button>`:''}</div>`).join(''):'<div class="mu">No messages yet.</div>';
 el('om_names').innerHTML=[...new Set(msgs.map(x=>x.from))].map(n=>`<option value="${esc(n)}">`).join('');
 if(!root.hidden){seen=Date.now();save('avena.msgseen',seen)}
 const u=msgs.filter(x=>mine(x)&&low(x.from)!==low(me)&&x.upd>seen).length;
 btns.forEach(b=>b.textContent='Messages'+(u?' ('+u+')':''));
}
function changed(){save('avena.msg',msgs);draw();if(S)schedulePush()}
function send(){const body=el('om_text').value.trim();if(!body)return;if(!me){toast('Enter your name or badge first');el('om_me').focus();return}
 const t=Date.now();msgs.push({id:newUid(),t,upd:t,from:me,to:el('om_to').value.trim(),body});el('om_text').value='';changed();el('om_list').scrollTop=1e9}
const close=()=>{root.hidden=true;admin=false};
el('om_x').onclick=close;el('om_send').onclick=send;
el('om_me').onchange=e=>{me=e.target.value.trim();save('avena.officer',me);admin=false;draw()};
el('om_adm').onclick=async()=>{admin=admin?false:await askCode('Authorization required to supervise messages.');draw()};
el('om_list').onclick=e=>{const x=msgs.find(m=>m.id===e.target.dataset.del);if(x&&admin){x.del=true;x.upd=Date.now();changed()}};
root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.id==='om_text')send()});

['#ckopen','#ckx'].forEach(q=>{const at=document.querySelector(q);if(!at)return;const b=document.createElement('button');b.className='btn';
 b.onclick=()=>{if(lvl()===3)return;root.hidden=false;draw();el('om_list').scrollTop=1e9};at.before(b);btns.push(b)});
draw();
if(S){etag=null;setTimeout(()=>pull(false),1500)}
})();

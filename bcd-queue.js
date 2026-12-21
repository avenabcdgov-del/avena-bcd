// BCD practice queue. Load after the main BCD script. Acts only while PRACTICE is on.
(()=>{
// Fix: practice pass numbers (PRACTICE-003) don't start with VP-, so look them up as passes
const oldVerify=verify;
verify=raw=>{const t=String(raw||'').trim().toUpperCase();return loaded&&lvl()<3&&S.passes.some(p=>String(p.num).toUpperCase()===t)?verifyPass(t):oldVerify(raw)};

const PEOPLE=[['Mira Calloway','👩'],['Tobin Ashgrove','👨'],['Lena Marsh','👩‍🦰'],['Oskar Vale','👴'],['Priya Sandhu','👩🏽'],['Felix Arden','🧔'],['Nora Quill','👵'],['Dane Holloway','👨‍🦱'],['Iris Penn','👱‍♀️'],['Hugo Finch','👨🏼']];
// kind, document, right decision, reason
const CASES=[['ok','card','allow','The card is valid.'],['ok','pass','allow','The pass is valid.'],['expired','card','refuse','The card has expired.'],['expired','pass','refuse','The pass has expired.'],['suspended','card','refuse','The card is suspended.'],['nofile','card','refuse','There is no record of this ID.'],['revoked','pass','refuse','The pass was revoked.'],['forged','card','detain','The security seal does not match, so it is forged.'],['ban','pass','detain','This person is on the watchlist ban.'],['item','pass','detain','They admitted to carrying a weapon.']];
const RIGHT={allow:'let them through',refuse:'turn them away',detain:'detain them'};
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let line=[],n=0,score=0,answered=null;

function make(){
 const people=mix(PEOPLE),run=Date.now().toString().slice(-4);
 line=mix(CASES).map(([kind,doc,right,why],i)=>{
  const[name,face]=people[i],dob='19'+(70+i)+'-05-1'+i,code='PRACTICE-'+run+i;
  const p={name,face,kind,doc,right,why,code,say:kind==='item'?'Just so you know, I have a knife in my bag. It’s for protection.':['Morning.','Here you go.','Can we be quick?','I’m visiting family.','Heading to work.'][i%5]};
  if(doc==='card')p.rec={uid:'pq'+code,id:code,name,pref:name.split(' ')[0],cit:'Citizen',nat:'Practiceland',dob,role:'Practice citizen',issue:addD(today(),-400),expiry:addD(today(),kind==='expired'?-20:700),cs:kind==='suspended'?'Suspended':'Active'};
  else p.rec={uid:'pq'+code,num:code,name,dob,nat:'Practiceland',doc:'PQ'+run+i,type:'Tourist',purpose:'Practice',entries:'Multiple',from:addD(today(),-30),until:addD(today(),kind==='expired'?-2:30),st:kind==='revoked'?'Revoked':'Active',ev:[],t:Date.now(),by:'Practice',upd:Date.now()};
  return p});
 n=0;score=0;answered=null;draw();
}
// put the traveller's record into the practice data only
function file(p){if(!PRACTICE||p.kind==='nofile')return;const list=p.doc==='card'?db:S.passes;
 if(!list.some(x=>x.uid===p.rec.uid))list.push(p.rec);
 if(p.kind==='ban'&&!S.watch.some(w=>w.uid===p.rec.uid))S.watch.push({uid:p.rec.uid,name:p.name,dob:p.rec.dob,pass:p.code,doc:'',idc:'',lvl:'Ban',reason:'Practice ban',until:'',on:true,by:'Practice',t:Date.now(),hits:[],upd:Date.now()});
 saveAll()}
function scan(p){file(p);const r=p.rec;
 const seal=p.kind==='forged'?'XXXXXX':p.doc==='card'?cseal(r):pseal(r);
 verify(p.doc==='card'?`ID: ${r.id}\nNAME: ${r.name}\nSEAL: ${seal}`:`PASS: ${r.num}\nNAME: ${r.name}\nSEAL: ${seal}`)}

const css=document.createElement('style');
css.textContent=`#tq{grid-column:1/-1;background:var(--pn);border:2px solid var(--am);border-radius:12px;padding:16px}
.tq-top{display:flex;gap:12px;flex-wrap:wrap;align-items:center}.tq-face{font-size:72px;line-height:1.1}.tq-say{background:#fff;color:#111;border-radius:14px;padding:6px 14px}.tq-wait{font-size:22px;margin-left:auto}
#tq .row{margin-top:10px}#tq .dg2{background:var(--rd);border-color:var(--rd);color:#fff}#tq .am{background:var(--am);border-color:var(--am);color:#111}`;
document.head.appendChild(css);
const box=document.createElement('section');box.id='tq';

function draw(){
 if(n>=line.length){box.innerHTML=`<h2 style="margin:0">Shift over</h2><p>You got ${score} of ${line.length} right.</p><button class="btn pr" data-q="new">Start a new shift</button>`;return}
 const p=line[n];file(p);
 box.innerHTML=`<div class="tq-top"><span class="tq-face">${p.face}</span><div><div class="mu">Traveller ${n+1} of ${line.length} · score ${score}</div><div class="tq-say">“${p.say}”</div><div>Hands you: <b>${p.doc==='card'?'ID card':'visitor pass'}</b> for <b>${p.name}</b>, <span class="mono">${p.code}</span></div></div><span class="tq-wait" title="Waiting in line">${line.slice(n+1,n+6).map(x=>x.face).join(' ')}</span></div>`+
 (answered===null?`<div class="row"><button class="btn pr" data-q="scan">Scan their document</button><button class="btn gn" data-q="allow">Let through</button><button class="btn am" data-q="refuse">Turn away</button><button class="btn dg2" data-q="detain">Detain</button></div>`
 :`<div class="row"><b>${answered===p.right?'Correct.':'Wrong. You should '+RIGHT[p.right]+'.'}</b> ${p.why}<button class="btn pr" data-q="next">Next person</button></div>`);
}
box.addEventListener('click',e=>{const a=e.target.dataset.q;if(!a||!PRACTICE)return;
 if(a==='new')make();
 else if(a==='scan')scan(line[n]);
 else if(a==='next'){n++;answered=null;ckReset();$('#res').innerHTML='<div class="vd nf" style="border-radius:12px;opacity:.6">READY TO SCAN</div>';draw()}
 else if(answered===null){answered=a;if(a===line[n].right)score++;draw()}});

// show it on the Verify tab, or inside Checkpoint Mode when that is open
function place(){
 if(!PRACTICE){box.remove();line=[];return}
 const host=ckOn?document.querySelector('.ckbody'):$('#v_verify');
 if(box.parentNode!==host)host.prepend(box);
 if(!line.length)make()}
const oldUI=pracUI;
pracUI=()=>{oldUI();line=[];place()};
new MutationObserver(place).observe($('#ckp'),{attributes:true,attributeFilter:['class']});
place();
})();

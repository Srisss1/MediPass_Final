const DOCS=['Medical certificate','Vaccination card','Blood test result','Chest X-ray','Dental certificate'];
const SLOTS=['8:00 AM','8:30 AM','9:00 AM','9:30 AM','1:00 PM','1:30 PM'];
const $=s=>document.querySelector(s);
const load=()=>{try{return JSON.parse(localStorage.getItem('mp'))||{}}catch(e){return{}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const OK=['Review','Approved','Rejected'];
function clean(o){const r={docs:{},booking:null,admin:false,note:null};
  try{for(const d of DOCS){const x=o.docs&&o.docs[d];
      if(x&&OK.includes(x.status))r.docs[d]={name:String(x.name||'').slice(0,100),status:x.status,reason:x.reason?String(x.reason).slice(0,200):undefined};}
    if(o.booking&&typeof o.booking.date==='string'&&SLOTS.includes(o.booking.time))r.booking={date:o.booking.date.slice(0,30),time:o.booking.time};
    if(o.note&&typeof o.note.text==='string')r.note={text:o.note.text.slice(0,1000),at:Number(o.note.at)||Date.now()};
    r.admin=!!o.admin;}catch(e){}return r;}
let S=clean(load());
const save=()=>{try{localStorage.setItem('mp',JSON.stringify(S))}catch(e){}};
const st=d=>S.docs[d]?S.docs[d].status:'Missing';
const approved=()=>DOCS.filter(d=>st(d)==='Approved').length;
const submitted=()=>DOCS.filter(d=>st(d)!=='Missing').length;

function render(){
  const a=approved(),s=submitted(),stage=S.booking?5:a===5?4:s===5?3:s>0?2:1;
  $('#steps').innerHTML=['Health form','Upload docs','Clinic review','Book slot','Cleared']
    .map((t,i)=>`<div class="${i<stage?'on':''}"><b>${i+1}</b>${t}</div>`).join('');
  $('#sSub').textContent=s+'/5';$('#sApp').textContent=a;
  $('#sBook').textContent=S.booking?S.booking.time:'—';
  $('#docList').innerHTML=DOCS.map((d,i)=>{const x=S.docs[d],t=st(d);
    return `<div class="doc"><div>${d}<small>${x?esc(x.name):'Not yet uploaded'}</small>${x&&x.reason?`<small style="color:var(--bad)">Reason: ${esc(x.reason)}</small>`:''}</div>
    <span class="tag ${t}">${t==='Review'?'Under review':t}</span>
    <button class="ghost" data-up="${i}">${t==='Rejected'?'Resubmit':x?'Replace':'Upload'}</button></div>`}).join('');
  $('#adminList').innerHTML=DOCS.filter(d=>st(d)==='Review'||st(d)==='Approved'||st(d)==='Rejected').map(d=>{const i=DOCS.indexOf(d),t=st(d);
    return `<div class="doc"><div>${d}<small>Student · ${esc(S.docs[d].name)}</small></div><span class="tag ${t}">${t==='Review'?'Under review':t}</span>
    ${t==='Review'?`<button data-ap="${i}">Approve</button><button class="ghost" data-rj="${i}">Reject</button>`:''}</div>`}).join('')||'<p class="muted">No submitted documents yet.</p>';
  const ok=a===5;
  $('#bookBody').innerHTML=S.booking
   ?`<p>✅ Booked: <b>${esc(S.booking.date)}</b> at <b>${esc(S.booking.time)}</b> · LPU Cavite Clinic</p><button class="ghost" id="cancel">Cancel booking</button>`
   :!ok?`<p class="muted">🔒 Slot booking unlocks once all 5 documents are approved (${a}/5 approved).</p>`
   :`<select id="date">${[1,2,3,4,5].map(n=>{const d=new Date();d.setDate(d.getDate()+n);
      return `<option>${d.toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric'})}</option>`}).join('')}</select>
     <div class="slots">${SLOTS.map(t=>`<button data-t="${t}">${t}</button>`).join('')}</div>
     <button id="confirm" style="margin-top:12px" disabled>Confirm booking</button>`;
}

document.addEventListener('click',e=>{
  const t=e.target;
  if(t.dataset.v){document.querySelectorAll('.view,nav button').forEach(x=>x.classList.remove('on'));
    $('#'+t.dataset.v).classList.add('on');t.classList.add('on');}
  if(t.dataset.up!==undefined){$('#file').dataset.i=t.dataset.up;$('#file').click();}
  if(t.dataset.t){document.querySelectorAll('.slots button').forEach(b=>b.classList.remove('sel'));
    t.classList.add('sel');$('#confirm').disabled=false;}
  if(t.id==='confirm'){S.booking={date:$('#date').value,time:document.querySelector('.slots .sel').dataset.t};save();render();}
  if(t.id==='cancel'){S.booking=null;save();render();}
  if(t.dataset.ap!==undefined){S.docs[DOCS[t.dataset.ap]].status='Approved';delete S.docs[DOCS[t.dataset.ap]].reason;save();render();}
  if(t.dataset.rj!==undefined){const r=prompt('Rejection reason (e.g. blurry scan):','Document is blurry. Please resubmit a clearer scan.');
    if(r){S.docs[DOCS[t.dataset.rj]].status='Rejected';S.docs[DOCS[t.dataset.rj]].reason=r.slice(0,200);save();render();}}
  if(t.id==='role'){S.admin=!S.admin;save();roleUI();}
  if(t.id==='refresh')loadAdvisory();
  if(t.id==='refreshAir')loadAir();
  if(t.id==='mic')toggleVoice();
  if(t.id==='wipe'&&confirm('Delete all MediPass data stored on this device (documents list, booking, notes)?')){
    try{localStorage.removeItem('mp');localStorage.removeItem('mpAdv');localStorage.removeItem('mpAir')}catch(e){}
    S=clean({});$('#note').value='';say('','');showNote();render();roleUI();loadAll();}
  if(t.id==='saveNote'){const v=$('#note').value.trim().slice(0,1000);if(!v){say('Nothing to save yet. Type or speak your note first.','warn');return}
    S.note={text:v,at:Date.now()};save();showNote();say('✅ Note saved.','ok');}
  if(t.id==='clearNote'){$('#note').value='';S.note=null;save();showNote();say('','');}
});
$('#file').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  if(!['application/pdf','image/jpeg'].includes(f.type)||f.size>5*1024*1024){alert('Only PDF/JPG up to 5MB are accepted.');return;}
  S.docs[DOCS[e.target.dataset.i]]={name:f.name.slice(0,100),status:'Review'};save();render();e.target.value='';
});

// ---- Live API with offline handling (Open-Meteo, no API key) ----
const API='https://api.open-meteo.com/v1/forecast?latitude=14.38&longitude=120.88&current=temperature_2m,apparent_temperature,relative_humidity_2m&timezone=Asia%2FManila';
const num=v=>typeof v==='number'&&Number.isFinite(v);
function showAdv(d,stale){
  const c=d&&d.current;
  if(!c||!num(c.temperature_2m)||!num(c.apparent_temperature)||!num(c.relative_humidity_2m))throw new Error('bad data');
  const f=c.apparent_temperature;
  const tip=f>=41?'Danger heat: avoid long queues outdoors, hydrate, visit clinic if dizzy.':f>=33?'Hot: bring water to your clinic appointment.':'Comfortable conditions for your clinic visit.';
  $('#adv').innerHTML=`<b style="font-size:1.4rem">${c.temperature_2m}°C</b> <span class="muted">feels like ${f}°C · humidity ${c.relative_humidity_2m}%</span><p>${tip}</p>
   <p class="muted">${stale?'📴 Offline — showing last saved data from ':'Updated '}${new Date(Number(d.savedAt)||Date.now()).toLocaleString()}</p>`;
}
async function loadAdvisory(){
  $('#adv').textContent='Loading…';
  try{
    const r=await fetch(API);
    if(!r.ok)throw new Error('offline');
    const d=await r.json();showAdv(d,false);d.savedAt=Date.now();
    try{localStorage.setItem('mpAdv',JSON.stringify(d))}catch(e){}
  }catch(err){
    let d=null;try{d=JSON.parse(localStorage.getItem('mpAdv'))}catch(e){}
    if(d)showAdv(d,true);
    else $('#adv').innerHTML='📴 <b>You are offline.</b> Live campus advisory data can’t be retrieved right now. Reconnect and tap Refresh.';
  }
}

// ---- Second API: Open-Meteo Air Quality (no API key) ----
const AIR='https://air-quality-api.open-meteo.com/v1/air-quality?latitude=14.38&longitude=120.88&current=us_aqi,pm2_5,uv_index&timezone=Asia%2FManila';
function aqiBand(a){return a<=50?['Good','Air is clean. Normal activity is fine.']:a<=100?['Moderate','Acceptable. Very sensitive people should limit long outdoor exposure.']:a<=150?['Unhealthy for sensitive groups','If you have asthma or allergies, wear a mask outdoors and bring your medication.']:['Unhealthy','Limit outdoor waiting. Wear a mask and tell the clinic if you feel short of breath.'];}
function uvBand(u){return u<3?'Low':u<6?'Moderate':u<8?'High':'Very high';}
function showAir(d,stale){
  const c=d&&d.current;
  if(!c||!num(c.us_aqi)||!num(c.pm2_5)||!num(c.uv_index))throw new Error('bad data');
  const b=aqiBand(c.us_aqi);
  $('#air').innerHTML=`<b style="font-size:1.4rem">AQI ${Math.round(c.us_aqi)}</b> <span class="muted">${b[0]} · PM2.5 ${c.pm2_5} µg/m³ · UV ${c.uv_index} (${uvBand(c.uv_index)})</span><p>${b[1]}</p>
   <p class="muted">${stale?'📴 Offline — showing last saved data from ':'Updated '}${new Date(Number(d.savedAt)||Date.now()).toLocaleString()}</p>`;
}
async function loadAir(){
  $('#air').textContent='Loading…';
  try{
    const r=await fetch(AIR);
    if(!r.ok)throw new Error('offline');
    const d=await r.json();showAir(d,false);d.savedAt=Date.now();
    try{localStorage.setItem('mpAir',JSON.stringify(d))}catch(e){}
  }catch(err){
    let d=null;try{d=JSON.parse(localStorage.getItem('mpAir'))}catch(e){}
    try{if(d){showAir(d,true);return}}catch(e){}
    $('#air').innerHTML='📴 <b>Air quality unavailable.</b> You are offline or the service did not respond, and nothing is saved yet. Reconnect and tap Refresh.';
  }
}
const loadAll=()=>{loadAdvisory();loadAir();};

// ---- Voice input (Web Speech API) ----
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,listening=false,base='',heard=false,failed=false;
function say(m,type){const s=$('#vstat');s.textContent=m;s.className='vstat '+(m?type:'');}
function showNote(){$('#saved').innerHTML=S.note?`<b>Saved note</b> (${new Date(S.note.at).toLocaleString()}):<br>${esc(S.note.text)}`:'';}
function resetMic(){listening=false;$('#mic').textContent='🎤 Speak';$('#mic').classList.remove('rec');}
function toggleVoice(){
  if(!SR){say('⚠️ Voice input is not supported in this browser. Please type your note instead (try Edge or Chrome for voice).','warn');return}
  if(listening){rec.stop();return}
  if(!navigator.onLine){say('📴 You are offline. Voice recognition needs an internet connection. You can still type your note.','warn');return}
  rec=new SR();rec.lang='en-PH';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
  base=$('#note').value.trim();heard=false;failed=false;
  rec.onstart=()=>{listening=true;$('#mic').textContent='⏹ Stop';$('#mic').classList.add('rec');say('🎙️ Listening… speak now.','info');};
  rec.onresult=e=>{const txt=Array.from(e.results).map(r=>r[0].transcript).join('').trim();
    if(txt){heard=true;$('#note').value=((base?base+' ':'')+txt).slice(0,1000);}};
  rec.onerror=e=>{failed=true;const m={
    'not-allowed':'🚫 Microphone permission was denied. Allow it via the lock icon in the address bar (Site permissions → Microphone), then try again. You can still type.',
    'service-not-allowed':'🚫 Microphone or speech service is blocked. Allow microphone access in your browser settings. You can still type.',
    'no-speech':'🔇 No speech was detected. Tap Speak and try again, or type your note.',
    'audio-capture':'🎤 No microphone was found. Connect one, or type your note.',
    'network':'📴 Speech recognition needs an internet connection. Check your connection or type your note.',
    'aborted':'Voice input was cancelled.'}[e.error]||('❌ Voice input error ('+e.error+'). Please try again or type your note.');
    say(m,e.error==='aborted'?'warn':'err');};
  rec.onend=()=>{resetMic();if(failed)return;
    if(heard)say('✅ Voice captured. Review and edit the text below, then tap Save note.','ok');
    else say('🔇 No speech was detected. Tap Speak and try again, or type your note.','warn');};
  try{rec.start()}catch(err){resetMic();say('❌ Could not start voice input. Please try again or type your note.','err');}
}
function roleUI(){
  const a=!!S.admin;$('#role').textContent=a?'Admin':'Student';$('#adminTab').style.display=a?'':'none';
  if(!a&&$('#admin').classList.contains('on'))document.querySelector('nav [data-v=dash]').click();
}
function net(){
  const on=navigator.onLine;
  $('#net').textContent=on?'Online':'Offline';$('#net').className='pill'+(on?'':' off');
  $('#banner').style.display=on?'none':'block';
}
addEventListener('online',()=>{net();loadAll();});
addEventListener('offline',()=>{net();loadAll();});

if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'));
net();render();roleUI();showNote();if(!SR)say('ℹ️ Voice input is not available in this browser. You can type your note instead.','warn');loadAll();

function toggleTheme(){const d=document.documentElement;const next=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=next;localStorage.setItem('theme',next);document.getElementById('themeBtn').textContent=next==='dark'?'라이트모드':'다크모드';}
(function(){const t=localStorage.getItem('theme')||'light';document.documentElement.dataset.theme=t;window.addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('themeBtn');if(b)b.textContent=t==='dark'?'라이트모드':'다크모드';});})();
let DATA={channels:[],briefings:[],synthesis:{},videos:[]};
let extraChannels=JSON.parse(localStorage.getItem('extraChannels')||'[]');
let selected=null;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const list=a=>Array.isArray(a)?a.map(x=>`<li>${esc(x)}</li>`).join(''):(a?`<li>${esc(a)}</li>`:'');
const items=(v)=>Array.isArray(v)?v:[v].filter(Boolean);
async function loadData(){const r=await fetch('data.json');DATA=await r.json();DATA.channels=[...DATA.channels,...extraChannels];selected=DATA.channels[0]?.id;render();}
function show(tab){document.querySelectorAll('main section').forEach(s=>s.hidden=true);document.getElementById('tab-'+tab).hidden=false;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.tab));
function render(){
 const s=DATA.synthesis||{};
 document.getElementById('tab-strategy').innerHTML=`<div class="card"><span class="tag">종합 · ${esc(s.stance||'')}</span><h2>${esc(s.headline||'')}</h2><div class="voicebox"><div class="row"><button id="voiceBtn" class="primary voice-main" onclick="voicePlay()">음성으로 듣기</button><button id="voicePauseBtn" class="chip" onclick="voicePauseToggle()" hidden>일시정지</button><button id="voiceStopBtn" class="chip" onclick="voiceStop()" hidden>정지</button></div><div class="row voice-opts"><label>음성 <select id="voicePreset" onchange="voicePresetChange(this.value)"></select></label><span id="voiceRates"></span></div><div id="voiceConfirm" hidden><p id="voiceConfirmText"></p><div class="row"><button class="primary voice-main" onclick="voiceConsentDownload()">받고 재생</button><button class="chip" onclick="voiceUseBrowser()">브라우저 음성으로 재생</button></div></div><div id="voiceProgress" hidden><div class="voice-bar"><div id="voiceBarFill"></div></div><p id="voiceProgressText"></p></div><p id="voiceStatus" class="voice-status"></p></div><p>투자전략은 채널 종합 전용입니다. 채널별 상세는 브리핑 탭에서 확인하세요.</p><h3>공통 신호</h3><ul>${list(s.keyPoints)}</ul><h3>엇갈림</h3><ul>${list(s.divergence)}</ul><h3>오늘의 행동 기준</h3><ul>${list(s.strategy)}</ul><h3>오늘 볼 것</h3><ul>${list(s.watchList)}</ul><h3>리스크</h3><ul>${list(s.risks)}</ul><h3>확인 필요</h3><ul>${list(s.confirmationNeeded)}</ul><h3>시장</h3><ul><li>코스피 <a href="https://finance.naver.com/sise/sise_index.naver?code=KOSPI" target="_blank" rel="noreferrer">네이버 금융에서 보기</a></li><li>코스닥 <a href="https://finance.naver.com/sise/sise_index.naver?code=KOSDAQ" target="_blank" rel="noreferrer">네이버 금융에서 보기</a></li><li>원/달러 <a href="https://finance.naver.com/marketindex/" target="_blank" rel="noreferrer">네이버 금융에서 보기</a></li></ul></div>`+DATA.briefings.map(b=>`<div class="card"><span class="tag">${esc(b.channelName)} · ${esc(b.stance)}</span><p><b>${esc(b.headline)}</b></p></div>`).join('');
 document.getElementById('tab-briefing').innerHTML=`<div class="card"><h2>브리핑 — 채널별 상세</h2><div class="row">${DATA.channels.map(c=>`<button class="chip ${c.id===selected?'active':''}" onclick="selectChannel('${c.id}')">${esc(c.name)}</button>`).join('')}</div></div>`+DATA.briefings.filter(b=>!selected||b.channelId===selected).map(b=>`<div class="card"><span class="tag">${esc(b.channelName)} · ${esc(b.stance)}</span><h2>${esc(b.headline)}</h2><h3>요약</h3><ul>${list(b.summary)}</ul><h3>투자전략</h3><ul>${list(b.strategy)}</ul><h3>오늘 볼 것</h3><ul>${list(b.watchList)}</ul><h3>리스크</h3><ul>${list(b.risks)}</ul><h3>확인 필요</h3><ul>${list(b.confirmationNeeded)}</ul></div>`).join('')+`<div class="card"><h3>유튜브 채널 추가</h3><input id="chName" placeholder="채널 이름"><input id="chHandle" placeholder="핸들 (@...)"><input id="chId" placeholder="채널 ID (UC...)"><button class="primary" onclick="addChannel()">유튜브 채널 추가</button><p>이식용 버전은 브라우저에 저장됩니다. 자동 수집·전사는 백엔드 연결이 필요합니다.</p></div>`;
 document.getElementById('tab-videos').innerHTML=`<div class="card"><h2>영상</h2><input id="q" placeholder="영상 제목 검색" oninput="renderVideos()"><div id="videoList"></div></div>`;
 renderVideos();
 document.getElementById('tab-archive').innerHTML=`<div class="card"><h2>자료실</h2><p>주요 종목분석·리포트·시황 자료를 모아둔 게시판</p><div class="row">${['전체','일간 투자전략','종목분석','리포트','시황','지표'].map(c=>`<button class="chip" onclick="filterBoard('${c}')">${c}</button>`).join('')}</div><input id="boardQ" placeholder="자료 검색 (종목·키워드)" oninput="renderBoard()"><div id="boardList"></div><p>시장 지표: <a href="https://finance.naver.com/" target="_blank" rel="noreferrer">네이버 금융</a> · <a href="data.json" target="_blank" rel="noreferrer">data.json</a></p></div>`;renderBoard();if(typeof updateVoiceUI==='function')updateVoiceUI();
}
function renderVideos(){const q=(document.getElementById('q')?.value||'').toLowerCase();const vs=DATA.videos.filter(v=>!q||v.title.toLowerCase().includes(q)).slice(0,30);document.getElementById('videoList').innerHTML=vs.map(v=>`<p><b>${esc(v.channelName)}</b> — ${esc(v.title)}<br><a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noreferrer">유튜브에서 보기</a></p>`).join('')||'<p>검색 결과가 없습니다.</p>';}
function selectChannel(id){selected=id;render();show('briefing');}
function addChannel(){const name=document.getElementById('chName').value.trim(),handle=document.getElementById('chHandle').value.trim(),id=document.getElementById('chId').value.trim();if(!name||!id){alert('채널 이름과 채널 ID를 입력하세요.');return;}extraChannels.push({id,name,handle,description:'',isDefault:false});localStorage.setItem('extraChannels',JSON.stringify(extraChannels));selected=id;loadData();show('briefing');}
loadData();

let boardCat='전체';
function filterBoard(c){boardCat=c;renderBoard();}
function boardPosts(){
 const posts=[];
 (DATA.library||[]).forEach(p=>posts.push({cat:p.category||'시황',date:p.recordDate||(p.date||'').slice(0,10),title:p.title||'',summary:p.summary||((p.summaryOutline||'').split('\n')[0]||''),src:p.channelName||'',link:p.videoId?'https://www.youtube.com/watch?v='+p.videoId:''}));
 if(posts.length)return posts;
 (DATA.briefings||[]).forEach(b=>posts.push({cat:'리포트',date:b.date||'',title:b.headline||'',summary:(b.summary||[])[0]||'',src:b.channelName||''}));
 (DATA.videos||[]).filter(v=>v.articleHeadline).forEach(v=>posts.push({cat:/삼성|하이닉스|종목|실적/.test(v.articleHeadline+v.title)?'종목분석':'시황',date:(v.publishedAt||'').slice(0,10),title:v.articleHeadline,summary:v.title,src:v.channelName,link:'https://www.youtube.com/watch?v='+v.id}));
 if(DATA.synthesis)posts.unshift({cat:'시황',date:DATA.synthesis.date||'',title:DATA.synthesis.headline||'',summary:(DATA.synthesis.summary||[])[0]||'',src:'전체 채널 종합'});
 posts.push({cat:'지표',date:'',title:'시장 지표 추적',summary:'EWY·SPY·QQQ·삼성전자·비트코인·원/달러, 네이버 금융에서 확인',src:'네이버 금융',link:'https://finance.naver.com/'});
 return posts;
}
function renderBoard(){
 const el=document.getElementById('boardList');if(!el)return;
 const q=(document.getElementById('boardQ')?.value||'').toLowerCase();
 const posts=boardPosts().filter(p=>(boardCat==='전체'||p.cat===boardCat)&&(!q||(p.title+p.summary+p.src).toLowerCase().includes(q)));
 el.innerHTML=posts.length?posts.map(p=>`<div style="border-top:1px solid #ddd;padding:12px 0"><span class="tag">${esc(p.cat)}</span> <small>${esc(p.date)} · ${esc(p.src)}</small><p style="margin:6px 0"><b>${p.link?`<a href="${esc(p.link)}" target="_blank" rel="noreferrer">${esc(p.title)}</a>`:esc(p.title)}</b></p><p style="margin:0">${esc(p.summary)}</p></div>`).join(''):'<p>자료가 없습니다.</p>';
}

/* ---------------- 음성 브리핑: Supertonic-3 우선, 브라우저 음성 폴백 ---------------- */
const VOICE_RATES=[0.8,1,1.25,1.5];
let voiceState='idle'; /* idle | confirm | loading | playing | paused */
let voiceEngine='supertonic'; /* supertonic | browser */
let voiceSession=0;
let voiceConsented=false;
let voiceModelCached=false;
let voiceAudio=null;
let voiceQueue=[];
let voiceSynthDone=true;
let voiceAudioBusy=false;
let voiceSynthRate=1;
let voiceChunks=[];
let voicePreset=(()=>{try{const s=localStorage.getItem('dodam-voice-preset');return (window.Supertonic?.voices||[]).some(v=>v.id===s)?s:'F1';}catch{return 'F1';}})();
let voiceRate=(()=>{try{const s=Number(localStorage.getItem('dodam-voice-rate'));return VOICE_RATES.includes(s)?s:1;}catch{return 1;}})();
if(window.Supertonic)window.Supertonic.cached().then(c=>{voiceModelCached=c;}).catch(()=>{});

function voiceSegments(){
 const s=DATA.synthesis||{};
 const clean=a=>items(a).map(x=>String(x).replace(/^- /,'').trim()).filter(Boolean);
 return [s.headline||'오늘의 투자전략','공통 신호입니다.',...clean(s.keyPoints),'오늘의 행동 기준입니다.',...clean(s.strategy),'리스크입니다.',...clean(s.risks)].filter(Boolean);
}
/* Supertonic은 한국어 조각이 길면 반복·누락이 늘어 110자 안으로 나눈다. */
function splitSupertonicChunk(segment){
 if(segment.length<=110)return [segment];
 const parts=segment.split(/(?<=[,;])\s*/u).filter(Boolean);
 const chunks=[];let current='';
 for(const part of parts){
  if(current&&current.length+part.length+1>110){chunks.push(current.trim());current=part;}
  else current=current?`${current} ${part}`:part;
  while(current.length>110){chunks.push(current.slice(0,110).trim());current=current.slice(110);}
 }
 if(current.trim())chunks.push(current.trim());
 return chunks.filter(Boolean);
}
function splitSpeechChunk(segment){
 if(segment.length<=190)return [segment];
 const parts=segment.split(/,\s*/u);const chunks=[];let current='';
 for(const part of parts){
  if(current&&current.length+part.length+2>170){chunks.push(current);current=part;}
  else current=current?`${current}, ${part}`:part;
 }
 if(current)chunks.push(current);
 return chunks;
}
function pickKoreanVoice(){
 const voices=speechSynthesis.getVoices();
 const korean=voices.filter(v=>v.lang&&v.lang.toLowerCase().startsWith('ko'));
 return korean.find(v=>v.default)||korean.find(v=>/google|yuna|유나/iu.test(v.name))||korean[0];
}
function voiceEl(id){return document.getElementById(id);}
function setVoiceStatus(msg){const el=voiceEl('voiceStatus');if(el)el.textContent=msg||'';}
function updateVoiceUI(){
 const btn=voiceEl('voiceBtn'),pause=voiceEl('voicePauseBtn'),stop=voiceEl('voiceStopBtn'),confirm=voiceEl('voiceConfirm');
 if(!btn)return;
 btn.textContent=voiceState==='paused'?'이어서 듣기':(voiceState==='playing'||voiceState==='loading')?'음성 재생 중…':'음성으로 듣기';
 btn.disabled=(voiceState==='playing'||voiceState==='loading'||voiceState==='confirm');
 if(pause){pause.hidden=!(voiceState==='playing'||voiceState==='paused');pause.textContent=voiceState==='paused'?'재개':'일시정지';}
 if(stop)stop.hidden=voiceState==='idle';
 if(confirm)confirm.hidden=voiceState!=='confirm';
 const sel=voiceEl('voicePreset');
 if(sel&&window.Supertonic&&!sel.options.length){
  sel.innerHTML=window.Supertonic.voices.map(v=>`<option value="${v.id}">${esc(v.label)}</option>`).join('');
  sel.value=voicePreset;
 }
 const rates=voiceEl('voiceRates');
 if(rates)rates.innerHTML=VOICE_RATES.map(r=>`<button class="chip ${r===voiceRate?'active':''}" onclick="voiceRateChange(${r})">${r}x</button>`).join(' ');
}
function voicePresetChange(v){voicePreset=v;try{localStorage.setItem('dodam-voice-preset',v);}catch{}}
function voiceRateChange(r){
 voiceRate=r;try{localStorage.setItem('dodam-voice-rate',String(r));}catch{}
 if(voiceAudio&&voiceEngine==='supertonic')voiceAudio.playbackRate=r/voiceSynthRate;
 updateVoiceUI();
}
function getVoiceAudio(){
 if(!voiceAudio){voiceAudio=new Audio();voiceAudio.preload='auto';}
 return voiceAudio;
}
function clearVoiceQueue(){for(const url of voiceQueue)URL.revokeObjectURL(url);voiceQueue=[];}
function voiceStop(){
 voiceSession+=1;voiceSynthDone=true;clearVoiceQueue();voiceAudioBusy=false;
 if(voiceAudio){voiceAudio.pause();voiceAudio.removeAttribute('src');voiceAudio.load();}
 if('speechSynthesis' in window)speechSynthesis.cancel();
 const prog=voiceEl('voiceProgress');if(prog)prog.hidden=true;
 setVoiceStatus('');voiceState='idle';updateVoiceUI();
}
function voicePauseToggle(){
 if(voiceState==='playing'){
  if(voiceEngine==='supertonic'){if(voiceAudio)voiceAudio.pause();}
  else if('speechSynthesis' in window)speechSynthesis.pause();
  voiceState='paused';updateVoiceUI();
 }else if(voiceState==='paused'){
  voiceState='playing';updateVoiceUI();
  if(voiceEngine==='supertonic'){
   const audio=getVoiceAudio();
   if(voiceAudioBusy&&audio.src&&!audio.ended)audio.play().catch(()=>{});
   else playNextVoiceChunk(voiceSession);
  }else if('speechSynthesis' in window)speechSynthesis.resume();
 }
}
/* ---- 브라우저 내장 음성 (폴백) ---- */
function speakVoiceFrom(index,session){
 const chunk=voiceChunks[index];
 if(!chunk){if(voiceSession===session){voiceState='idle';setVoiceStatus('');updateVoiceUI();}return;}
 const u=new SpeechSynthesisUtterance(chunk);
 u.lang='ko-KR';u.rate=voiceRate;u.pitch=1;
 const v=pickKoreanVoice();if(v)u.voice=v;
 u.onend=()=>{if(voiceSession===session)speakVoiceFrom(index+1,session);};
 u.onerror=e=>{
  if(voiceSession!==session||e.error==='interrupted'||e.error==='canceled')return;
  setVoiceStatus('이 기기에서 음성을 재생하지 못했어요. 기기에 한국어 음성이 설치돼 있는지 확인하고 다시 눌러주세요.');
  voiceState='idle';updateVoiceUI();
 };
 speechSynthesis.speak(u);
}
function playBrowserVoice(){
 if(!('speechSynthesis' in window)){setVoiceStatus('이 브라우저는 음성 읽기를 지원하지 않아요.');voiceState='idle';updateVoiceUI();return;}
 voiceChunks=voiceSegments().flatMap(splitSpeechChunk).filter(Boolean);
 if(!voiceChunks.length)return;
 voiceEngine='browser';
 const session=++voiceSession;
 speechSynthesis.cancel();
 voiceState='playing';updateVoiceUI();
 setTimeout(()=>{if(voiceSession===session)speakVoiceFrom(0,session);},60);
}
/* ---- Supertonic-3 (우선 엔진) ---- */
function playNextVoiceChunk(session){
 if(voiceSession!==session)return;
 const audio=getVoiceAudio();
 const next=voiceQueue.shift();
 if(!next){
  voiceAudioBusy=false;
  if(voiceSynthDone){setVoiceStatus('');voiceState='idle';updateVoiceUI();}
  else setVoiceStatus('다음 문장 음성을 만드는 중이에요…');
  return;
 }
 voiceAudioBusy=true;
 audio.src=next;
 audio.playbackRate=voiceRate/voiceSynthRate;
 audio.onended=()=>{URL.revokeObjectURL(next);playNextVoiceChunk(session);};
 audio.onerror=()=>{URL.revokeObjectURL(next);playNextVoiceChunk(session);};
 audio.play().catch(()=>{if(voiceSession===session){voiceState='paused';updateVoiceUI();}});
}
async function startSupertonicVoice(){
 voiceEngine='supertonic';
 const session=++voiceSession;
 voiceSynthDone=false;voiceSynthRate=voiceRate;clearVoiceQueue();
 voiceState='loading';updateVoiceUI();
 const prog=voiceEl('voiceProgress'),fill=voiceEl('voiceBarFill'),ptext=voiceEl('voiceProgressText');
 setVoiceStatus(voiceModelCached?'Supertonic 음성을 준비하는 중이에요…':`Supertonic 모델(약 ${window.Supertonic.totalMB}MB)을 받는 중이에요…`);
 try{
  await window.Supertonic.ensure(p=>{
   if(voiceSession!==session)return;
   if(prog&&p.phase==='download'&&!p.fromCache){
    prog.hidden=false;
    const pct=p.totalBytes?Math.min(100,Math.round(p.loadedBytes/p.totalBytes*100)):0;
    if(fill)fill.style.width=pct+'%';
    if(ptext)ptext.textContent=`모델 다운로드 중 ${(p.loadedBytes/1000000).toFixed(1)}MB / ${(p.totalBytes/1000000).toFixed(0)}MB (${pct}%)`;
   }else if(p.phase==='prepare'){
    if(prog)prog.hidden=true;
    setVoiceStatus('Supertonic 음성을 준비하는 중이에요…');
   }
  });
  if(voiceSession!==session)return;
  voiceModelCached=true;
  if(prog)prog.hidden=true;
  const chunks=voiceSegments().flatMap(splitSupertonicChunk).filter(Boolean);
  if(!chunks.length){voiceState='idle';updateVoiceUI();return;}
  let started=false;
  for(let i=0;i<chunks.length;i++){
   if(voiceSession!==session)return;
   while(voiceQueue.length>=3&&voiceSession===session&&voiceState!=='idle'){
    await new Promise(r=>setTimeout(r,300));
   }
   if(voiceSession!==session)return;
   setVoiceStatus(`음성 만드는 중 ${i+1}/${chunks.length}`);
   const {wav,sampleRate}=await window.Supertonic.synthesize(chunks[i],voicePreset,voiceSynthRate);
   if(voiceSession!==session)return;
   voiceQueue.push(URL.createObjectURL(window.Supertonic.wavBlob(wav,sampleRate)));
   if(!started){started=true;voiceState='playing';updateVoiceUI();playNextVoiceChunk(session);}
   else if(!voiceAudioBusy&&voiceState==='playing')playNextVoiceChunk(session);
  }
  voiceSynthDone=true;
  if(voiceSession===session)setVoiceStatus('');
  if(voiceSession===session&&voiceState==='playing'&&!voiceAudioBusy&&voiceQueue.length>0)playNextVoiceChunk(session);
 }catch(e){
  if(voiceSession!==session)return;
  voiceSynthDone=true;
  if(prog)prog.hidden=true;
  if('speechSynthesis' in window){
   setVoiceStatus('Supertonic 음성을 불러오지 못해 브라우저 음성으로 재생해요. 네트워크와 저장 공간을 확인하고 다시 시도할 수 있어요.');
   playBrowserVoice();
  }else{
   setVoiceStatus('Supertonic 음성을 불러오지 못했어요. 네트워크를 확인하고 다시 눌러주세요.');
   voiceState='idle';updateVoiceUI();
  }
 }
}
function voicePlay(){
 if(voiceState==='paused'){voicePauseToggle();return;}
 if(voiceState==='playing'||voiceState==='loading'||voiceState==='confirm')return;
 setVoiceStatus('');
 if(!window.Supertonic){playBrowserVoice();return;}
 if(!voiceModelCached&&!voiceConsented){
  voiceState='confirm';updateVoiceUI();
  const t=voiceEl('voiceConfirmText');
  if(t)t.textContent=`자연스러운 Supertonic 음성을 쓰려면 처음 한 번만 모델(약 ${window.Supertonic.totalMB}MB)을 내려받아 기기에 보관해요. Wi-Fi에서 받는 것을 권장해요. 이후에는 오프라인에서도 읽을 수 있어요.`;
  return;
 }
 startSupertonicVoice();
}
function voiceConsentDownload(){
 voiceConsented=true;voiceState='idle';updateVoiceUI();
 startSupertonicVoice();
}
function voiceUseBrowser(){
 voiceState='idle';updateVoiceUI();
 playBrowserVoice();
}

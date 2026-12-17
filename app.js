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
 document.getElementById('tab-archive').innerHTML=`<div class="card"><h2>자료실</h2><p>주요 종목분석·리포트·시황 자료를 모아둔 게시판</p><div class="row">${['전체','일간 투자전략','종목분석','리포트','시황','지표'].map(c=>`<button class="chip" onclick="filterBoard('${c}')">${c}</button>`).join('')}</div><input id="boardQ" placeholder="자료 검색 (종목·키워드)" oninput="renderBoard()"><div id="boardList"></div><p>시장 지표: <a href="https://finance.naver.com/" target="_blank" rel="noreferrer">네이버 금융</a> · <a href="data.json" target="_blank" rel="noreferrer">data.json</a></p></div>`;renderBoard();renderChesley();if(typeof updateVoiceUI==='function')updateVoiceUI();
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

/* ---------------- 체슬리 모닝브리프 미국 특징주 ---------------- */
let chesleyDate=null;
const CHESLEY_DIRECTIONS=['상승','하락','혼조','관심'];
function selectChesleyDate(date){chesleyDate=date;renderChesley();}
function chesleyStockCard(st){
 const rows=[];
 if(st.move)rows.push(`수치: ${st.move}`);
 if(st.reason)rows.push(`이유: ${st.reason}`);
 if(st.view)rows.push(`체슬리 관점: ${st.view}`);
 if(st.watch)rows.push(`확인할 것: ${st.watch}`);
 return `<div class="card chesley-stock"><span class="tag dir-${esc(st.direction||'관심')}">${esc(st.direction||'관심')}</span> <b>${esc(st.name||'')}${st.ticker?` (${esc(st.ticker)})`:''}</b>${rows.length?`<ul>${list(rows)}</ul>`:''}</div>`;
}
function renderChesley(){
 const el=document.getElementById('tab-chesley');if(!el)return;
 const data=DATA.chesleyUsStocks||{};
 const records=Array.isArray(data.records)?data.records:[];
 if(!records.length){el.innerHTML=`<div class="card"><h2>체슬리 모닝브리프 미국 특징주</h2><p>아직 정리된 특징주 기록이 없습니다. 매일 아침 모닝브리프가 올라오면 자동으로 정리됩니다.</p></div>`;return;}
 if(!chesleyDate||!records.some(r=>r.date===chesleyDate))chesleyDate=records[0].date;
 const rec=records.find(r=>r.date===chesleyDate)||records[0];
 const chips=records.map(r=>`<button class="chip ${r.date===chesleyDate?'active':''}" onclick="selectChesleyDate('${esc(r.date)}')">${esc(r.date)}${r.isToday?' (오늘)':''}</button>`).join('');
 const groups=CHESLEY_DIRECTIONS.map(dir=>{
  const stocks=(rec.stocks||[]).filter(st=>(st.direction||'관심')===dir);
  if(!stocks.length)return '';
  return `<h3 class="chesley-dir">${dir} ${stocks.length}종목</h3>`+stocks.map(chesleyStockCard).join('');
 }).join('');
 const others=(rec.stocks||[]).filter(st=>!CHESLEY_DIRECTIONS.includes(st.direction||'관심'));
 el.innerHTML=`<div class="card"><span class="tag">체슬리TV 모닝브리프 · ${esc(rec.date)}${rec.sourceLevel?` · ${esc(rec.sourceLevel)}`:''}</span><h2>${esc(rec.headline||'미국 특징주')}</h2><div class="row">${chips}</div><h3>미국 시장 흐름</h3><ul>${list(rec.overview)}</ul>${rec.videoId?`<p>근거 영상: <a href="https://www.youtube.com/watch?v=${esc(rec.videoId)}" target="_blank" rel="noreferrer">${esc(rec.videoTitle||'유튜브에서 보기')}</a></p>`:''}</div>`
  +groups
  +(others.length?`<h3 class="chesley-dir">기타 ${others.length}종목</h3>`+others.map(chesleyStockCard).join(''):'')
  +((rec.confirmationNeeded||[]).length?`<div class="card"><h3>확인 필요</h3><ul>${list(rec.confirmationNeeded)}</ul></div>`:'');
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
let voiceBaseRate=1;
let voicePlayedCount=0;
let voiceCurrentIndex=0; /* 지금 재생 중인 조각 번호(프리셋 변경 시 여기서 다시 읽음) */
let voiceAudioUnlocked=false;
let voiceStageTimer=null; /* 단계별 경과 시간 문구 갱신 타이머 */
let voiceSupertonicSlow=false; /* 이 기기에서 타임아웃이 나면 다음 재생은 바로 브라우저 음성 */
let voiceFallbackFrom=null; /* 큐가 비면 이 조각부터 브라우저 음성으로 이어 읽기 */
let voiceChunks=[];
let voicePreset=(()=>{try{const s=localStorage.getItem('dodam-voice-preset');return (window.Supertonic?.voices||[]).some(v=>v.id===s)?s:'F1';}catch{return 'F1';}})();
let voiceRate=(()=>{try{const s=Number(localStorage.getItem('dodam-voice-rate'));return VOICE_RATES.includes(s)?s:1;}catch{return 1;}})();
if(window.Supertonic)window.Supertonic.cached().then(c=>{voiceModelCached=c;}).catch(()=>{});

/* 개조식을 말하기용 문장으로 바꾼다: 기호·약어 정규화, 자연스러운 종결,
   채널 출처 괄호는 읽지 않음. 화면 개조식은 그대로 둔다. */
function normalizeSpeechText(text){
 let t=String(text||'').replace(/^- /,'').trim();
 t=t.replace(/\(([^()]*)\)/g,(m,inner)=>{
   const v=inner.trim();
   if(!v||v.includes('기준'))return '';
   if(/^[+-]?[\d.,]+\s*%$/.test(v))return ` ${v} `;
   if(!v.includes(' ')&&v.includes('·'))return ''; /* 채널 출처 */
   if(/^(알상무|체슬리|증시각도기|삼쩜삼)/.test(v))return '';
   return `, ${v}, `;
 });
 t=t.replace(/(\d{4})-(\d{1,2})-(\d{1,2})/g,'$1년 $2월 $3일');
 t=t.replace(/(\d[\d,.]*)\s*~\s*(\d[\d,.]*)/g,'$1에서 $2');
 t=t.replace(/\+(\d[\d.]*)\s*%/g,'$1퍼센트 상승');
 t=t.replace(/-(\d[\d.]*)\s*%/g,'$1퍼센트 하락');
 t=t.replace(/(\d[\d.]*)\s*%/g,'$1퍼센트');
 t=t.replace(/(\d),(?=\d{3}\b)/g,'$1');
 t=t.replace(/\bKOSPI\b/gi,'코스피').replace(/\bKOSDAQ\b/gi,'코스닥')
    .replace(/BOJ와/g,'일본은행과').replace(/BOJ는/g,'일본은행은').replace(/\bBOJ\b/g,'일본은행').replace(/\bAI\b/g,'에이아이')
    .replace(/\bETF\b/g,'이티에프').replace(/\bTV\b/g,'티비')
    .replace(/\bvs\.?\b/gi,'대');
 t=t.replace(/원\s*[\/·]\s*달러/g,'원달러').replace(/·/g,', ').replace(/\s*[:：]\s*/g,', ')
    .replace(/\s*[—–]\s*/g,', ').replace(/\//g,' ')
    .replace(/["'“”‘’]/g,'').replace(/…/g,'')
    .replace(/\s+/g,' ').replace(/\s+,/g,',').replace(/,\s*,/g,',')
    .replace(/^\s*,\s*|\s*,\s*$/g,'').trim();
 return t;
}
const SPEECH_ENDINGS=[
 [/확인 필요$/,'확인이 필요합니다'],[/없음$/,'없습니다'],[/필요$/,'필요합니다'],
 [/가능성$/,'가능성이 있습니다'],[/가능$/,'가능합니다'],[/유보$/,'유보합니다'],
 [/보류$/,'보류합니다'],[/검토$/,'검토합니다'],[/경계$/,'경계합니다'],
 [/확인$/,'확인합니다'],[/유지$/,'유지합니다'],[/약화$/,'약화될 수 있습니다'],
 [/부담$/,'부담이 되고 있습니다'],[/변수$/,'변수가 되고 있습니다'],
 [/구간$/,'구간입니다'],[/강세$/,'강세를 보이고 있습니다'],[/약세$/,'약세를 보이고 있습니다'],[/제공$/,'제공된 상태입니다'],[/연결$/,'연결됩니다'],
 [/반영$/,'반영됐습니다'],[/지속$/,'지속되고 있습니다'],[/확산$/,'확산되고 있습니다'],
];
function ensureSpeechSentence(text){
 const cleaned=normalizeSpeechText(text).replace(/[.!?。]+$/,'').trim();
 if(!cleaned)return '';
 for(const [pat,rep] of SPEECH_ENDINGS)if(pat.test(cleaned))return cleaned.replace(pat,rep)+'.';
 if(/(다|요|죠|네|군|까)$/.test(cleaned))return cleaned+'.';
 return cleaned+'입니다.';
}
/* 섹션 단위 문장 묶음. pause는 섹션 뒤 호흡(ms). */
function voiceSections(){
 const s=DATA.synthesis||{};
 const clean=a=>items(a).map(ensureSpeechSentence).filter(Boolean);
 const sections=[
  {intro:'오늘의 투자전략 종합을 읽어드리겠습니다.',items:[ensureSpeechSentence(s.headline||'오늘의 투자전략')]},
  {intro:'먼저, 채널들이 공통으로 보는 신호입니다.',items:clean(s.keyPoints)},
  {intro:'다음으로, 채널 간에 엇갈리는 부분입니다.',items:clean(s.divergence)},
  {intro:'오늘의 행동 기준입니다.',items:clean(s.strategy)},
  {intro:'오늘 눈여겨볼 점입니다.',items:clean(s.watchList)},
  {intro:'주의할 리스크입니다.',items:clean(s.risks)},
  {intro:'아직 확인이 필요한 점입니다.',items:clean(s.confirmationNeeded)},
  {intro:'',items:['이상 오늘의 투자전략 종합이었습니다.']},
 ];
 return sections.filter(sec=>sec.items.length);
}
function voiceSegments(){
 return voiceSections().flatMap(sec=>[sec.intro,...sec.items].filter(Boolean));
}
/* 문장 단위 우선으로 60~100자 조각에 묶어 억양 리셋을 줄인다.
   짧은 문장은 다음 문장과 합치고, 문장 중간 절단은 마지막 수단으로만. */
function chunkSentences(sentences){
 const chunks=[];let current='';
 const flush=()=>{if(current.trim())chunks.push(current.trim());current='';};
 for(const sentence of sentences){
  if(sentence.length>110){
   flush();
   const parts=sentence.split(/(?<=[,;])\s*/u).filter(Boolean);let cur='';
   for(const part of parts){
    if(cur&&cur.length+part.length+1>100){chunks.push(cur.trim());cur=part;}
    else cur=cur?`${cur} ${part}`:part;
    while(cur.length>110){
     let cut=cur.lastIndexOf(' ',100);if(cut<40)cut=100;
     chunks.push(cur.slice(0,cut).trim());cur=cur.slice(cut).trim();
    }
   }
   if(cur.trim())current=cur.trim();
   continue;
  }
  if(current&&(current.length+sentence.length+1>100||current.length>=60)){flush();current=sentence;}
  else current=current?`${current} ${sentence}`:sentence;
 }
 flush();
 return chunks.filter(Boolean);
}
/* {text, pauseAfter} 목록: 섹션 사이 450ms, 그 외 160ms 호흡. */
function voiceChunksWithPause(){
 const out=[];
 for(const sec of voiceSections()){
  const sentences=[sec.intro,...sec.items].filter(Boolean);
  const chunks=chunkSentences(sentences);
  chunks.forEach((text,i)=>out.push({text,pauseAfter:i===chunks.length-1?450:160}));
 }
 if(out.length)out[out.length-1].pauseAfter=0;
 /* 첫 조각은 짧게: 합성이 길어지면 탭 권한이 만료돼 재생이 막힐 수 있어
    첫 소리를 빨리 낸다. */
 if(out.length&&out[0].text.length>36){
  const text=out[0].text;
  let cut=text.lastIndexOf('. ',36);
  cut=cut>=15?cut+1:text.lastIndexOf(' ',36);
  if(cut>=15&&cut<text.length-5){
   const rest=text.slice(cut).trim();
   out[0]={text:text.slice(0,cut).trim(),pauseAfter:160};
   out.splice(1,0,{text:rest,pauseAfter:160});
  }
 }
 return out;
}
function splitSupertonicChunk(segment){return chunkSentences([segment]);}
function splitSpeechChunk(segment){
 if(segment.length<=190)return [segment];
 return chunkSentences(segment.split(/(?<=[.!?])\s+/u).filter(Boolean));
}
/* 합성 파형 앞뒤 무음을 잘라 조각 사이 어색한 공백을 줄인다. */
function trimWavSilence(wav,sampleRate){
 const threshold=0.01,keep=Math.floor(sampleRate*0.05);
 let start=0,end=wav.length;
 while(start<end&&Math.abs(wav[start])<threshold)start++;
 while(end>start&&Math.abs(wav[end-1])<threshold)end--;
 if(end-start<sampleRate*0.1)return wav;
 return wav.slice(Math.max(0,start-keep),Math.min(wav.length,end+keep));
}
function pickKoreanVoice(){
 const voices=speechSynthesis.getVoices();
 const korean=voices.filter(v=>v.lang&&v.lang.toLowerCase().startsWith('ko'));
 return korean.find(v=>v.default)||korean.find(v=>/google|yuna|유나/iu.test(v.name))||korean[0];
}
function voiceEl(id){return document.getElementById(id);}
function setVoiceStatus(msg){const el=voiceEl('voiceStatus');if(el)el.textContent=msg||'';}
/* 합성/엔진 로드가 휴대폰에서 끝나지 않으면 영원히 멈춘 것처럼 보이므로
   타임아웃을 걸어 브라우저 음성 폴백으로 반드시 소리가 나게 한다. */
function voiceWithTimeout(promise,ms,label){
 return Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(label)),ms))]);
}
function stopVoiceStageTicker(){if(voiceStageTimer){clearInterval(voiceStageTimer);voiceStageTimer=null;}}
/* 지금 뭘 하는 중인지 경과 초와 함께 계속 보여준다. */
function startVoiceStageTicker(session,makeMsg){
 stopVoiceStageTicker();
 const t0=Date.now();
 const tick=()=>{
  if(voiceSession!==session||voiceState==='idle'||voiceState==='paused')return;
  setVoiceStatus(makeMsg(Math.round((Date.now()-t0)/1000)));
 };
 tick();
 voiceStageTimer=setInterval(tick,1000);
}
function updateVoiceUI(){
 const btn=voiceEl('voiceBtn'),pause=voiceEl('voicePauseBtn'),stop=voiceEl('voiceStopBtn'),confirm=voiceEl('voiceConfirm');
 if(!btn)return;
 btn.textContent=voiceState==='paused'?'이어서 듣기':voiceState==='loading'?'음성 준비 중…':voiceState==='playing'?'음성 재생 중…':'음성으로 듣기';
 btn.disabled=(voiceState==='playing'||voiceState==='loading'||voiceState==='confirm');
 if(pause){pause.hidden=!(voiceState==='playing'||voiceState==='paused');pause.textContent=voiceState==='paused'?'재개':'일시정지';}
 if(stop)stop.hidden=voiceState==='idle';
 if(confirm)confirm.hidden=voiceState!=='confirm';
 const sel=voiceEl('voicePreset');
 if(sel&&window.Supertonic&&!sel.options.length){
  sel.innerHTML=window.Supertonic.voices.map(v=>`<option value="${v.id}">${esc(v.label)}</option>`).join('');
 }
 if(sel&&sel.options.length&&sel.value!==voicePreset)sel.value=voicePreset;
 const rates=voiceEl('voiceRates');
 if(rates)rates.innerHTML=VOICE_RATES.map(r=>`<button class="chip ${r===voiceRate?'active':''}" onclick="voiceRateChange(${r})">${r}x</button>`).join(' ');
}
function voicePresetChange(v){
 const changed=v!==voicePreset;
 voicePreset=v;try{localStorage.setItem('dodam-voice-preset',v);}catch{}
 if(!changed)return;
 if(voiceEngine==='supertonic'&&(voiceState==='playing'||voiceState==='paused'||voiceState==='loading')){
  /* 이미 합성된 큐는 옛 음성이라, 큐를 비우고 현재 조각부터
     새 음성으로 다시 합성해 바로 반영한다. */
  const from=voiceCurrentIndex||0;
  if(voiceAudio){voiceAudio.pause();voiceAudio.removeAttribute('src');voiceAudio.load();}
  voiceAudioBusy=false;clearVoiceQueue();
  setVoiceStatus('음성을 바꿨어요. 새 음성으로 이어서 읽어요.');
  startSupertonicVoice(from);
 }else{
  setVoiceStatus('음성을 바꿨어요. 다음 재생부터 새 음성으로 읽어요.');
 }
}
function voiceRateChange(r){
 voiceRate=r;try{localStorage.setItem('dodam-voice-rate',String(r));}catch{}
 if(voiceAudio&&voiceEngine==='supertonic'){voiceAudio.preservesPitch=true;voiceAudio.playbackRate=r/voiceBaseRate;}
 updateVoiceUI();
}
function getVoiceAudio(){
 if(!voiceAudio){voiceAudio=new Audio();voiceAudio.preload='auto';voiceAudio.preservesPitch=true;}
 return voiceAudio;
}
/* 탭 직후 무음 파형을 한 번 재생해 오디오 요소를 잠금 해제한다.
   합성이 오래 걸려도 이후 play()가 자동재생 정책에 막히지 않게 한다. */
function unlockVoiceAudio(){
 if(voiceAudioUnlocked||!window.Supertonic)return;
 try{
  const audio=getVoiceAudio();
  if(voiceAudioBusy)return;
  const url=URL.createObjectURL(window.Supertonic.wavBlob(new Float32Array(2205),44100));
  audio.src=url;
  const done=()=>{URL.revokeObjectURL(url);};
  audio.play().then(()=>{voiceAudioUnlocked=true;audio.pause();done();}).catch(done);
 }catch(e){}
}
function clearVoiceQueue(){for(const item of voiceQueue)URL.revokeObjectURL(item.url||item);voiceQueue=[];}
function voiceStop(){
 voiceSession+=1;voiceSynthDone=true;clearVoiceQueue();voiceAudioBusy=false;
 stopVoiceStageTicker();voiceFallbackFrom=null;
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
 u.lang='ko-KR';u.rate=voiceRate*0.95;u.pitch=1;
 const v=pickKoreanVoice();if(v)u.voice=v;
 u.onend=()=>{if(voiceSession===session)speakVoiceFrom(index+1,session);};
 u.onerror=e=>{
  if(voiceSession!==session||e.error==='interrupted'||e.error==='canceled')return;
  setVoiceStatus('이 기기에서 음성을 재생하지 못했어요. 기기에 한국어 음성이 설치돼 있는지 확인하고 다시 눌러주세요.');
  voiceState='idle';updateVoiceUI();
 };
 speechSynthesis.speak(u);
}
function playBrowserVoice(startIndex){
 if(!('speechSynthesis' in window)){setVoiceStatus('이 브라우저는 음성 읽기를 지원하지 않아요.');voiceState='idle';updateVoiceUI();return;}
 voiceChunks=voiceChunksWithPause().map(c=>c.text);
 if(!voiceChunks.length){setVoiceStatus('읽을 브리핑 내용이 아직 없어요.');voiceState='idle';updateVoiceUI();return;}
 voiceEngine='browser';
 stopVoiceStageTicker();voiceFallbackFrom=null;
 const session=++voiceSession;
 speechSynthesis.cancel();
 voiceState='playing';updateVoiceUI();
 setTimeout(()=>{if(voiceSession===session)speakVoiceFrom(startIndex||0,session);},60);
}
/* ---- Supertonic-3 (우선 엔진) ---- */
function playNextVoiceChunk(session){
 if(voiceSession!==session)return;
 const audio=getVoiceAudio();
 const next=voiceQueue.shift();
 if(!next){
  voiceAudioBusy=false;
  if(voiceSynthDone&&voiceFallbackFrom!==null){const from=voiceFallbackFrom;voiceFallbackFrom=null;
   setVoiceStatus('다음 음성 만들기가 오래 걸려 브라우저 음성으로 이어서 재생해요.');playBrowserVoice(from);}
  else if(voiceSynthDone){setVoiceStatus('');voiceState='idle';updateVoiceUI();}
  else setVoiceStatus('다음 문장 음성을 만드는 중이에요…');
  return;
 }
 voiceAudioBusy=true;
 if(typeof next.index==='number')voiceCurrentIndex=next.index;
 audio.src=next.url;
 audio.preservesPitch=true;
 audio.playbackRate=voiceRate/voiceBaseRate;
 const advance=()=>{voicePlayedCount+=1;URL.revokeObjectURL(next.url);voiceAudioBusy=false;
  if(voiceSession!==session)return;
  if(next.pauseAfter&&voiceState==='playing')setTimeout(()=>{if(voiceSession===session&&voiceState==='playing')playNextVoiceChunk(session);},next.pauseAfter);
  else playNextVoiceChunk(session);};
 audio.onended=advance;
 audio.onerror=()=>{
  URL.revokeObjectURL(next.url);voiceAudioBusy=false;
  if(voiceSession!==session)return;
  if(voicePlayedCount===0&&'speechSynthesis' in window){
   setVoiceStatus('Supertonic 음성을 재생하지 못해 브라우저 음성으로 재생해요.');
   playBrowserVoice();
  }else playNextVoiceChunk(session);
 };
 audio.play().then(()=>{voiceAudioUnlocked=true;}).catch(()=>{
  if(voiceSession!==session)return;
  /* 자동재생이 막히면 조용히 멈추지 말고 이유와 다음 행동을 보여준다.
     '이어서 듣기'를 누르면 탭 권한으로 바로 재생된다. */
  voiceState='paused';
  setVoiceStatus('브라우저가 자동 재생을 막았어요. 이어서 듣기를 눌러주세요.');
  updateVoiceUI();
 });
}
async function startSupertonicVoice(startIndex){
 voiceEngine='supertonic';
 const session=++voiceSession;
 voiceSynthDone=false;voiceBaseRate=voiceRate;voiceSynthRate=voiceRate*0.95;voicePlayedCount=0;voiceCurrentIndex=startIndex||0;clearVoiceQueue();
 voiceState='loading';updateVoiceUI();
 const prog=voiceEl('voiceProgress'),fill=voiceEl('voiceBarFill'),ptext=voiceEl('voiceProgressText');
 let downloadPct=0,downloadMB=0,enginePhase=voiceModelCached?'prepare':'download';
 startVoiceStageTicker(session,sec=>enginePhase==='download'
  ?`Supertonic 모델 받는 중이에요… ${downloadMB}MB / ${window.Supertonic.totalMB}MB (${downloadPct}%, ${sec}초)`
  :`Supertonic 엔진 준비 중이에요… (${sec}초)`);
 try{
  /* 다운로드가 30초간 진전이 없거나 엔진 준비가 45초를 넘으면
     멈춘 것으로 보고 브라우저 음성으로 폴백한다. */
  let lastProgress=Date.now();
  let prepareAt=voiceModelCached?Date.now():null;
  await new Promise((resolve,reject)=>{
   const iv=setInterval(()=>{
    const now=Date.now();
    if(prepareAt&&now-prepareAt>45000){clearInterval(iv);reject(new Error('engine-timeout'));}
    else if(!prepareAt&&now-lastProgress>30000){clearInterval(iv);reject(new Error('download-stall'));}
   },1000);
   window.Supertonic.ensure(p=>{
    if(voiceSession!==session)return;
    lastProgress=Date.now();
    if(p.phase==='download'&&!p.fromCache){
     enginePhase='download';
     downloadPct=p.totalBytes?Math.min(100,Math.round(p.loadedBytes/p.totalBytes*100)):0;
     downloadMB=(p.loadedBytes/1000000).toFixed(1);
     if(prog){prog.hidden=false;if(fill)fill.style.width=downloadPct+'%';
      if(ptext)ptext.textContent=`모델 다운로드 중 ${downloadMB}MB / ${(p.totalBytes/1000000).toFixed(0)}MB (${downloadPct}%)`;}
    }else if(p.phase==='prepare'){
     enginePhase='prepare';if(!prepareAt)prepareAt=Date.now();
     if(prog)prog.hidden=true;
    }
   }).then(v=>{clearInterval(iv);resolve(v);},e=>{clearInterval(iv);reject(e);});
  });
  if(voiceSession!==session)return;
  voiceModelCached=true;
  if(prog)prog.hidden=true;
  const allChunks=voiceChunksWithPause();
  const offset=Math.min(startIndex||0,Math.max(0,allChunks.length-1));
  const chunks=allChunks.slice(offset);
  if(!chunks.length){voiceState='idle';updateVoiceUI();return;}
  let started=false;
  for(let i=0;i<chunks.length;i++){
   if(voiceSession!==session)return;
   while(voiceQueue.length>=3&&voiceSession===session&&voiceState!=='idle'){
    await new Promise(r=>setTimeout(r,300));
   }
   if(voiceSession!==session)return;
   startVoiceStageTicker(session,sec=>i===0
    ?`첫 음성 만드는 중이에요… (${sec}초)`
    :`음성 만드는 중 ${i+1}/${chunks.length} (${sec}초)`);
   let synthResult;
   try{
    synthResult=await voiceWithTimeout(
     window.Supertonic.synthesize(chunks[i].text,voicePreset,voiceSynthRate),
     35000,'synth-timeout');
   }catch(synthError){
    if(voiceSession!==session)return;
    if(!started)throw synthError;
    /* 이미 재생이 시작됐으면 큐에 남은 조각까지 틀고,
       이 조각부터 브라우저 음성으로 이어 읽는다. */
    voiceSupertonicSlow=true;
    voiceFallbackFrom=offset+i;
    break;
   }
   const {wav,sampleRate}=synthResult;
   if(voiceSession!==session)return;
   voiceQueue.push({url:URL.createObjectURL(window.Supertonic.wavBlob(trimWavSilence(wav,sampleRate),sampleRate)),pauseAfter:chunks[i].pauseAfter,index:offset+i});
   if(!started){started=true;voiceState='playing';updateVoiceUI();playNextVoiceChunk(session);}
   else if(!voiceAudioBusy&&voiceState==='playing')playNextVoiceChunk(session);
  }
  voiceSynthDone=true;
  stopVoiceStageTicker();
  if(voiceSession===session&&voiceFallbackFrom===null)setVoiceStatus('');
  if(voiceSession===session&&voiceState==='playing'&&!voiceAudioBusy)playNextVoiceChunk(session);
 }catch(e){
  if(voiceSession!==session)return;
  voiceSynthDone=true;
  stopVoiceStageTicker();
  if(prog)prog.hidden=true;
  const timedOut=/timeout|stall/.test(String(e&&e.message||''));
  if(timedOut)voiceSupertonicSlow=true;
  if('speechSynthesis' in window){
   setVoiceStatus(timedOut
    ?'Supertonic 음성 준비가 오래 걸려 브라우저 음성으로 재생해요.'
    :'Supertonic 음성을 불러오지 못해 브라우저 음성으로 재생해요. 네트워크와 저장 공간을 확인하고 다시 시도할 수 있어요.');
   playBrowserVoice();
  }else{
   setVoiceStatus('Supertonic 음성을 불러오지 못했어요. 네트워크를 확인하고 다시 눌러주세요.');
   voiceState='idle';updateVoiceUI();
  }
 }
}
function voicePlay(){
 /* 클릭 즉시 반응을 보여준다: 어떤 경로로 가든 상태 문구가 먼저 뜬다. */
 setVoiceStatus('음성 준비 중이에요…');
 try{
  unlockVoiceAudio();
  if(voiceState==='paused'){voicePauseToggle();return;}
  if(voiceState==='playing'||voiceState==='loading'){setVoiceStatus('음성을 준비하고 있어요. 잠시만 기다려주세요.');return;}
  if(voiceState==='confirm'){setVoiceStatus('아래에서 모델을 받을지 선택해주세요.');return;}
  if(!window.Supertonic){playBrowserVoice();return;}
  if(voiceSupertonicSlow){setVoiceStatus('이 기기에서는 Supertonic 음성이 오래 걸려 브라우저 음성으로 재생해요.');playBrowserVoice();return;}
  if(!voiceModelCached&&!voiceConsented){
   voiceState='confirm';updateVoiceUI();
   const t=voiceEl('voiceConfirmText');
   if(t)t.textContent=`자연스러운 Supertonic 음성을 쓰려면 처음 한 번만 모델(약 ${window.Supertonic.totalMB}MB)을 내려받아 기기에 보관해요. Wi-Fi에서 받는 것을 권장해요. 이후에는 오프라인에서도 읽을 수 있어요.`;
   setVoiceStatus('아래에서 모델을 받을지 선택해주세요.');
   return;
  }
  startSupertonicVoice();
 }catch(e){
  if('speechSynthesis' in window){setVoiceStatus('Supertonic 음성을 시작하지 못해 브라우저 음성으로 재생해요.');playBrowserVoice();}
  else{voiceState='idle';setVoiceStatus('음성을 시작하지 못했어요. 다시 눌러주세요.');updateVoiceUI();}
 }
}
function voiceConsentDownload(){
 setVoiceStatus('음성 준비 중이에요…');
 unlockVoiceAudio();
 voiceConsented=true;voiceState='idle';updateVoiceUI();
 startSupertonicVoice();
}
function voiceUseBrowser(){
 setVoiceStatus('브라우저 음성으로 재생해요.');
 voiceState='idle';updateVoiceUI();
 playBrowserVoice();
}

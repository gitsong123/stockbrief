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
 document.getElementById('tab-strategy').innerHTML=`<div class="card"><span class="tag">종합 · ${esc(s.stance||'')}</span><h2>${esc(s.headline||'')}</h2><p><button id="voiceBtn" class="primary" onclick="speakBriefing()">음성으로 듣기</button></p><p>투자전략은 채널 종합 전용입니다. 채널별 상세는 브리핑 탭에서 확인하세요.</p><h3>공통 신호</h3><ul>${list(s.keyPoints)}</ul><h3>엇갈림</h3><ul>${list(s.divergence)}</ul><h3>오늘의 행동 기준</h3><ul>${list(s.strategy)}</ul><h3>오늘 볼 것</h3><ul>${list(s.watchList)}</ul><h3>리스크</h3><ul>${list(s.risks)}</ul><h3>확인 필요</h3><ul>${list(s.confirmationNeeded)}</ul><h3>시장</h3><ul><li>코스피 <a href="https://finance.naver.com/sise/sise_index.naver?code=KOSPI" target="_blank" rel="noreferrer">네이버 금융에서 보기</a></li><li>코스닥 <a href="https://finance.naver.com/sise/sise_index.naver?code=KOSDAQ" target="_blank" rel="noreferrer">네이버 금융에서 보기</a></li><li>원/달러 <a href="https://finance.naver.com/marketindex/" target="_blank" rel="noreferrer">네이버 금융에서 보기</a></li></ul></div>`+DATA.briefings.map(b=>`<div class="card"><span class="tag">${esc(b.channelName)} · ${esc(b.stance)}</span><p><b>${esc(b.headline)}</b></p></div>`).join('');
 document.getElementById('tab-briefing').innerHTML=`<div class="card"><h2>브리핑 — 채널별 상세</h2><div class="row">${DATA.channels.map(c=>`<button class="chip ${c.id===selected?'active':''}" onclick="selectChannel('${c.id}')">${esc(c.name)}</button>`).join('')}</div></div>`+DATA.briefings.filter(b=>!selected||b.channelId===selected).map(b=>`<div class="card"><span class="tag">${esc(b.channelName)} · ${esc(b.stance)}</span><h2>${esc(b.headline)}</h2><h3>요약</h3><ul>${list(b.summary)}</ul><h3>투자전략</h3><ul>${list(b.strategy)}</ul><h3>오늘 볼 것</h3><ul>${list(b.watchList)}</ul><h3>리스크</h3><ul>${list(b.risks)}</ul><h3>확인 필요</h3><ul>${list(b.confirmationNeeded)}</ul></div>`).join('')+`<div class="card"><h3>유튜브 채널 추가</h3><input id="chName" placeholder="채널 이름"><input id="chHandle" placeholder="핸들 (@...)"><input id="chId" placeholder="채널 ID (UC...)"><button class="primary" onclick="addChannel()">유튜브 채널 추가</button><p>이식용 버전은 브라우저에 저장됩니다. 자동 수집·전사는 백엔드 연결이 필요합니다.</p></div>`;
 document.getElementById('tab-videos').innerHTML=`<div class="card"><h2>영상</h2><input id="q" placeholder="영상 제목 검색" oninput="renderVideos()"><div id="videoList"></div></div>`;
 renderVideos();
 document.getElementById('tab-archive').innerHTML=`<div class="card"><h2>자료실</h2><p>주요 종목분석·리포트·시황 자료를 모아둔 게시판</p><div class="row">${['전체','일간 투자전략','종목분석','리포트','시황','지표'].map(c=>`<button class="chip" onclick="filterBoard('${c}')">${c}</button>`).join('')}</div><input id="boardQ" placeholder="자료 검색 (종목·키워드)" oninput="renderBoard()"><div id="boardList"></div><p>시장 지표: <a href="https://finance.naver.com/" target="_blank" rel="noreferrer">네이버 금융</a> · <a href="data.json" target="_blank" rel="noreferrer">data.json</a></p></div>`;renderBoard();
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

let speaking=false;
function speakBriefing(){
 if(!('speechSynthesis' in window)){alert('이 브라우저는 음성 읽기를 지원하지 않아요.');return;}
 if(speaking){speechSynthesis.cancel();speaking=false;const b=document.getElementById('voiceBtn');if(b)b.textContent='음성으로 듣기';return;}
 const s=DATA.synthesis||{};
 const parts=[s.headline||'오늘의 투자전략','공통 신호입니다.',...(s.keyPoints||[]),'오늘의 행동 기준입니다.',...(s.strategy||[]),'리스크입니다.',...(s.risks||[])];
 const text=parts.join('. ').replace(/- /g,'');
 const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=1.0;
 const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.startsWith('ko'));if(v)u.voice=v;
 u.onend=()=>{speaking=false;const b=document.getElementById('voiceBtn');if(b)b.textContent='음성으로 듣기';};
 speaking=true;const b=document.getElementById('voiceBtn');if(b)b.textContent='음성 정지';
 speechSynthesis.speak(u);
}

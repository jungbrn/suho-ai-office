/* ==========================================================
   SUHO HQ — Silicon Valley Command Center
   Local-only personal AI office. No network, no tracking.
   ========================================================== */
(() => {
'use strict';

/* ---------------------------------------------------------
   0. utils
--------------------------------------------------------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => new Date();
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/* ---------------------------------------------------------
   1. seed data
--------------------------------------------------------- */
const AGENTS = [
  { id:'atlas', name:'ATLAS', role:'Chief of Staff',      ko:'비서실장',      zone:'mission', color:'#8b9bff', initials:'AT',
    status:['Shipping v3.0','Reviewing roadmap','Syncing calendar','Drafting brief'],
    task:'오늘의 우선순위 3건을 정리하고 캘린더 충돌을 확인하는 중',
    artifact:'daily-brief.md', done:128, tokens:1.4, focus:212 },
  { id:'vera',  name:'VERA',  role:'Research Lead',        ko:'리서치 리드',   zone:'lab',     color:'#38e0c4', initials:'VE',
    status:['Scanning 42 sources','Reading earnings','Indexing papers'],
    task:'경쟁사 5곳의 이번 주 릴리스 노트를 수집해 기능 차이를 표로 만드는 중',
    artifact:'competitive-diff.csv', done:96, tokens:2.8, focus:184 },
  { id:'kai',   name:'KAI',   role:'Deploy Engineer',      ko:'배포 엔지니어', zone:'core',    color:'#ffb86b', initials:'KA',
    status:['Running QA','Deploying to prod','Rolling cache','Watching p95'],
    task:'v3.0 빌드의 Lighthouse와 링크 무결성을 점검하고 캐시를 무효화하는 중',
    artifact:'deploy-notes-v3.md', done:214, tokens:0.9, focus:268 },
  { id:'nova',  name:'NOVA',  role:'Growth Strategist',    ko:'그로스 전략',   zone:'war',     color:'#b07bff', initials:'NO',
    status:['Modeling funnel','Testing hooks','Reviewing ads'],
    task:'이번 주 콘텐츠 3편의 도달·저장률을 비교해 다음 주 훅을 고르는 중',
    artifact:'growth-memo-w49.md', done:73, tokens:1.7, focus:151 },
  { id:'leo',   name:'LEO',   role:'Content Producer',     ko:'콘텐츠 프로듀서', zone:'bar',    color:'#ff7597', initials:'LE',
    status:['Drafting thread','Cutting clips','Writing copy'],
    task:'오전 스레드 1안을 쓰고 3안까지 대체 문장을 준비하는 중',
    artifact:'thread-1203-am.md', done:158, tokens:1.1, focus:233 },
  { id:'iris',  name:'IRIS',  role:'Data Analyst',         ko:'데이터 분석',   zone:'lab',     color:'#5ab8ff', initials:'IR',
    status:['Crunching metrics','Building cohort','Refreshing dashboard'],
    task:'토큰 번레이트 14일 추세로 월말 초과 위험을 계산하는 중',
    artifact:'burn-rate-forecast.json', done:64, tokens:2.2, focus:132 },
  { id:'milo',  name:'MILO',  role:'Ops Runner',           ko:'운영 러너',     zone:'core',    color:'#5ce08f', initials:'MI',
    status:['Sweeping inbox','Checking renewals','Backing up'],
    task:'구독 갱신일과 미결 알림을 훑어 오늘 처리할 3건을 추려내는 중',
    artifact:'ops-checklist.md', done:187, tokens:0.6, focus:196 },
  { id:'sage',  name:'SAGE',  role:'Quality Reviewer',     ko:'품질 리뷰어',   zone:'war',     color:'#c3c8d6', initials:'SA',
    status:['Reviewing copy','Fact-checking','Running QA'],
    task:'발행 전 문구의 사실관계와 톤 일관성을 검수하는 중',
    artifact:'review-log-1203.md', done:141, tokens:1.0, focus:178 }
];
const AGENT_BY_ID = Object.fromEntries(AGENTS.map(a => [a.id, a]));

const ZONES = [
  { id:'mission', name:'MISSION CONTROL', ko:'미션 컨트롤', color:'#8b9bff', x:1.6, y:1.4, w:6.0, h:3.2 },
  { id:'lab',     name:'AGENTIC LAB',     ko:'에이전틱 랩', color:'#38e0c4', x:9.4, y:1.4, w:7.0, h:3.2 },
  { id:'war',     name:'WAR ROOM',        ko:'워룸',        color:'#b07bff', x:2.8, y:8.6, w:6.4, h:3.8 },
  { id:'bar',     name:'ESPRESSO BAR',    ko:'에스프레소 바', color:'#ffb86b', x:10.2, y:8.8, w:2.3, h:2.8 },
  { id:'core',    name:'SERVER CORE',     ko:'서버 코어',   color:'#5ab8ff', x:13.2, y:8.8, w:3.4, h:3.4 }
];
const ZONE_BY_ID = Object.fromEntries(ZONES.map(z => [z.id, z]));

const MISSIONS = [
  { id:'daily-briefing', name:'데일리 브리핑', icon:'i-bolt', accent:'#8b9bff', saved:25, tokens:48000, cost:0.18, time:'2m 10s',
    desc:'메일·일정·할 일을 훑어 오늘 결정할 3건을 카드로 정리합니다.',
    steps:[
      ['SCAN','메일 3개함 스캔 — 42건 중 액션 필요 6건'],
      ['READ','오늘 일정 4건 · 충돌 1건 감지'],
      ['THINK','우선순위 재정렬 — 마감 임박 2건 먼저'],
      ['WRITE','브리핑 카드 3장 생성'],
      ['DONE','daily-brief.md 저장 · 캘린더에 09:30 블록 제안']
    ]},
  { id:'competitor-scan', name:'경쟁사 스캔', icon:'i-search', accent:'#38e0c4', saved:48, tokens:96000, cost:0.42, time:'4m 30s',
    desc:'경쟁 5곳의 사이트·릴리스·가격 변화를 비교해 diff 리포트를 만듭니다.',
    steps:[
      ['FETCH','5개 도메인 · 12개 페이지 수집'],
      ['DIFF','지난주 대비 변경 7건 추출'],
      ['PRICE','요금제 2건 인상 · 1건 프로모션 감지'],
      ['RANK','기능 우선순위 매트릭스 계산'],
      ['DONE','competitive-diff.csv · 요약 3줄 생성']
    ]},
  { id:'deploy-check', name:'배포 점검', icon:'i-layers', accent:'#ffb86b', saved:18, tokens:32000, cost:0.12, time:'1m 40s',
    desc:'빌드·링크·성능을 확인하고 배포 노트와 롤백 지점을 남깁니다.',
    steps:[
      ['BUILD','프로덕션 번들 412KB · 경고 0'],
      ['TEST','스모크 24건 통과'],
      ['PERF','Lighthouse 98 / 100 / 100 / 100'],
      ['LINK','내부 링크 86개 정상 · 외부 2건 404'],
      ['DONE','deploy-notes-v3.md · 롤백 태그 v2.9.4']
    ]},
  { id:'inbox-triage', name:'인박스 트리아지', icon:'i-chat', accent:'#b07bff', saved:22, tokens:41000, cost:0.15, time:'2m 05s',
    desc:'받은편지함을 답장·보류·보관으로 나누고 답장 초안을 만듭니다.',
    steps:[
      ['SCAN','미확인 23건 분류'],
      ['DRAFT','답장 초안 4건 작성'],
      ['FLAG','마감 임박 2건 상단 고정'],
      ['ARCHIVE','뉴스레터 11건 보관'],
      ['DONE','답장 대기 4건 · 예상 절약 22분']
    ]},
  { id:'standup-prep', name:'스탠드업 준비', icon:'i-spark', accent:'#ff7597', saved:12, tokens:18000, cost:0.07, time:'0m 50s',
    desc:'어제의 산출물과 오늘의 블로커를 30초 요약으로 정리합니다.',
    steps:[
      ['PULL','어제 완료 6건 · 진행 3건 수집'],
      ['BLOCK','블로커 1건 — 외부 승인 대기'],
      ['SUMMARIZE','핵심 3줄 요약 생성'],
      ['DONE','standup-1203.md 준비 완료']
    ]},
  { id:'content-lab', name:'콘텐츠 랩', icon:'i-spark', accent:'#5ab8ff', saved:36, tokens:72000, cost:0.31, time:'3m 20s',
    desc:'주제 하나로 스레드 3안과 훅 6개를 뽑아 비교합니다.',
    steps:[
      ['TREND','최근 7일 반응 높은 주제 12건'],
      ['ANGLE','3가지 관점 도출'],
      ['DRAFT','스레드 3안 · 훅 6개 작성'],
      ['CHECK','톤·중복 검수'],
      ['DONE','thread-1203-am.md 저장']
    ]}
];

const SEED_SERVICES = [
  { id:'claude', name:'Claude', plan:'MAX 5×', price:100, quota:220, used:62, resetDays:3,  color:'#d97757',
    spark:[38,42,40,47,51,49,55,53,58,56,60,59,61,62] },
  { id:'chatgpt', name:'ChatGPT', plan:'PLUS', price:20, quota:120, used:41, resetDays:5, color:'#10a37f',
    spark:[22,25,23,28,30,27,31,33,30,35,36,38,39,41] },
  { id:'gemini', name:'Gemini', plan:'ADVANCED', price:20, quota:100, used:78, resetDays:1, color:'#5ab8ff',
    spark:[44,47,51,49,55,58,61,60,66,69,72,74,76,78] },
  { id:'cursor', name:'Cursor', plan:'PRO', price:20, quota:90, used:33, resetDays:12, color:'#9b8cff',
    spark:[9,12,10,14,16,13,17,19,18,22,24,26,29,33] },
  { id:'perplexity', name:'Perplexity', plan:'PRO', price:20, quota:40, used:19, resetDays:9, color:'#22c3d6',
    spark:[4,6,5,7,8,6,9,10,9,12,13,15,17,19] }
];

const SEED_MESSAGES = [
  { id:uid(), who:'atlas', text:'좋은 아침입니다, 수호 님. 밤사이 3건이 끝났습니다 — 배포 노트, 경쟁사 diff, 스레드 초안. 지금 결정하실 항목은 2건입니다.', at: Date.now()-1000*60*46 },
  { id:uid(), who:'leo',   text:'오전 스레드 1안 올려뒀어요. 지난주보다 문장을 조금 더 건조하게 잡았습니다. 훅은 3개 준비했습니다.', at: Date.now()-1000*60*31 },
  { id:uid(), who:'kai',   text:'v3.0 빌드 통과. Lighthouse 98/100/100/100, 내부 링크 86개 정상입니다. 캐시 무효화까지 끝냈습니다.', at: Date.now()-1000*60*12 }
];

const SEED_TASKS = [
  { id:uid(), text:'선봄 AI 박람회 재출품 마무리', done:false },
  { id:uid(), text:'오후 스레드 3안 컨펌', done:false },
  { id:uid(), text:'네이버 메일 재인증', done:false }
];

const SEED_ACTIVITY = [
  { at: Date.now()-1000*60*52, text:'ATLAS가 <b>데일리 브리핑</b>을 완료했습니다', color:'#8b9bff' },
  { at: Date.now()-1000*60*44, text:'KAI가 <b>v3.0</b>을 배포하고 스모크 24건을 통과했습니다', color:'#ffb86b' },
  { at: Date.now()-1000*60*32, text:'LEO가 <b>스레드 3안</b> 초안을 저장했습니다', color:'#ff7597' },
  { at: Date.now()-1000*60*18, text:'IRIS가 월말 토큰 초과 위험 <b>1건</b>을 감지했습니다', color:'#5ab8ff' },
  { at: Date.now()-1000*60*6,  text:'VERA가 경쟁사 <b>12개 페이지</b> diff를 마쳤습니다', color:'#38e0c4' }
];

/* ---------------------------------------------------------
   2. state
--------------------------------------------------------- */
const KEY = 'suho-hq.v3';
const DEFAULT_STATE = () => ({
  theme: 'dark',
  services: SEED_SERVICES.map(s => ({ ...s })),
  missionMeta: {},
  history: [
    { id:'daily-briefing', name:'데일리 브리핑', at: Date.now()-1000*60*52, saved:25, tokens:48000 },
    { id:'deploy-check', name:'배포 점검', at: Date.now()-1000*60*44, saved:18, tokens:32000 }
  ],
  messages: SEED_MESSAGES.map(m => ({ ...m })),
  tasks: SEED_TASKS.map(t => ({ ...t })),
  focus: { duration: 1500, remaining: 1500, endsAt: null, sessions: [], today: { date: dayKey(), mins: 0 } },
  activity: SEED_ACTIVITY.map(a => ({ ...a }))
});

function load() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { saved = {}; }
  const s = Object.assign(DEFAULT_STATE(), saved);
  if (!Array.isArray(s.services) || !s.services.length) s.services = SEED_SERVICES.map(x => ({ ...x }));
  if (!Array.isArray(s.activity)) s.activity = [];
  if (!Array.isArray(s.messages)) s.messages = [];
  if (!Array.isArray(s.tasks)) s.tasks = [];
  if (!Array.isArray(s.history)) s.history = [];
  if (!s.focus || typeof s.focus !== 'object') s.focus = DEFAULT_STATE().focus;
  if (s.focus.today?.date !== dayKey()) { s.focus.today = { date: dayKey(), mins: 0 }; }
  return s;
}
let state = load();
let saveTimer = null;
function save(immediate) {
  clearTimeout(saveTimer);
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  };
  if (immediate) write(); else saveTimer = setTimeout(write, 260);
}

/* ---------------------------------------------------------
   3. small view helpers
--------------------------------------------------------- */
function icon(name, cls = 'ico') { return `<svg class="${cls}"><use href="#${name}"/></svg>`; }
function agentAvatar(a, size = 26) {
  return `<span class="ag-dot" style="width:${size}px;height:${size}px;background:${a.color};font-size:${Math.max(8, size*0.34)}px">${a.initials}</span>`;
}
function toast(text, ico = 'i-check') {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${icon(ico)}<span>${esc(text)}</span>`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2600);
}
function addActivity(text, color = '#8b9bff') {
  state.activity.unshift({ at: Date.now(), text, color });
  state.activity = state.activity.slice(0, 40);
  save(); renderActivity();
}
function relTime(ts) {
  const d = Math.floor((Date.now() - ts) / 1000);
  if (d < 60) return '방금';
  if (d < 3600) return `${Math.floor(d/60)}분 전`;
  if (d < 86400) return `${Math.floor(d/3600)}시간 전`;
  return `${Math.floor(d/86400)}일 전`;
}

/* ---------------------------------------------------------
   4. clock / theme / nav
--------------------------------------------------------- */
const VIEW_META = {
  overview:  { title:'Command Center',      label:'Command Center' },
  campus:    { title:'Live Campus',         label:'Silicon Valley Tech Campus' },
  missions:  { title:'Missions',            label:'AI Mission Runner' },
  telemetry: { title:'Telemetry',           label:'Token Burn-rate' },
  warroom:   { title:'War Room',            label:'Executive War Room' },
  focus:     { title:'Deep Work',           label:'Focus & Flow' }
};
let currentView = 'overview';

function setView(name) {
  if (!VIEW_META[name]) return;
  currentView = name;
  $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
  $$('.nav-btn[data-nav]').forEach(b => b.classList.toggle('is-active', b.dataset.nav === name));
  $('#viewTitle').textContent = VIEW_META[name].title;
  document.title = `수호 AI 오피스 — ${VIEW_META[name].label}`;
  if (name === 'campus' && campus) campus.resize();
  if (name === 'warroom') { renderChat(); scrollChat(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'warroom') markRead();
}

function markRead() {
  const b = $('#railUnread');
  if (b) b.hidden = true;
}

function updateClock() {
  const d = new Date();
  const pt = new Date(d.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const kst = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
  $('#clockPT').textContent = `${pad(pt.getHours())}:${pad(pt.getMinutes())}`;
  $('#clockKST').textContent = `${pad(kst.getHours())}:${pad(kst.getMinutes())}`;
  const cc = $('#campusClock');
  if (cc) cc.textContent = `${pad(kst.getHours())}:${pad(kst.getMinutes())}:${pad(kst.getSeconds())} KST`;
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', theme === 'light' ? '#f6f7fa' : '#07080b');
  $('#themeToggle').innerHTML = icon(theme === 'light' ? 'i-moon' : 'i-sun');
  $('#railTheme').innerHTML = `${icon(theme === 'light' ? 'i-moon' : 'i-sun')}<span>테마</span>`;
  if (window.campus) campus.setTheme(theme);
  save();
}

/* ---------------------------------------------------------
   5. overview
--------------------------------------------------------- */
function renderVitals() {
  const done = state.history.length;
  const saved = state.history.reduce((a, h) => a + (h.saved || 0), 0);
  const focusMin = state.focus.today?.mins || 0;
  $('#kpiAgents').textContent = '8';
  $('#kpiMissions').textContent = done;
  $('#kpiMissionsD').textContent = `대기 중 ${Math.max(0, 3 - Math.min(3, done))}`;
  $('#kpiSaved').textContent = saved >= 60 ? `${Math.floor(saved/60)}h ${saved%60}m` : `${saved}m`;
  $('#kpiFocus').textContent = `${focusMin}m`;
  $('#kpiFocusD').textContent = `세션 ${state.focus.sessions.length}회`;
}

function renderMissionMini() {
  const doneLabel = `${state.history.length}건<em>완료</em>`;
  const rows = MISSIONS.slice(0, 5).map(m => {
    const meta = state.missionMeta[m.id] || {};
    const done = (meta.runs || 0) > 0;
    return `<button class="mission-row" data-run="${m.id}">
      <span class="m-ico" style="color:${m.accent};background:${hexA(m.accent,.1)};border-color:${hexA(m.accent,.2)}">${icon(m.icon)}</span>
      <span class="m-main">
        <span class="m-name">${esc(m.name)} <span class="m-state ${done?'done':''}">${done ? 'READY' : 'NEW'}</span></span>
        <span class="m-meta">${m.time} · ${fmtTokens(m.tokens)} · ${m.saved}분 절약</span>
      </span>
      <span class="m-run">${icon('i-play')}</span>
    </button>`;
  }).join('');
  $('#missionListMini').innerHTML = rows;

  const saved = state.history.reduce((a, h) => a + (h.saved || 0), 0);
  const tokens = state.history.reduce((a, h) => a + (h.tokens || 0), 0);
  const stats = $('#missionStats');
  if (stats) stats.innerHTML = `
    <div><span>TODAY</span><b>${doneLabel}</b></div>
    <div><span>SAVED</span><b>${saved >= 60 ? Math.floor(saved/60) + 'h ' + (saved%60) + 'm' : saved + 'm'}</b></div>
    <div><span>TOKENS</span><b>${fmtTokens(tokens)}</b></div>`;
}

function hexA(hex, a) {
  const h = hex.replace('#','');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c+c).join('') : h, 16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;
}
function fmtTokens(n) {
  return n >= 1000 ? `${Math.round(n/1000)}K` : String(n);
}

function servicesTotal() {
  const burned = state.services.reduce((a, s) => a + s.quota * s.used / 100, 0);
  const quota = state.services.reduce((a, s) => a + s.quota, 0);
  const spend = state.services.reduce((a, s) => a + s.price, 0);
  const util = quota ? (burned / quota) * 100 : 0;
  return { burned, quota, spend, util };
}

function projection(s) {
  const elapsed = clamp(30 - s.resetDays, 1, 30);
  return clamp((s.used / elapsed) * 30, 0, 140);
}

function renderTelemetryMini() {
  const t = servicesTotal();
  const segs = state.services.map(s => ({ pct: (s.quota * s.used / 100) / Math.max(1, t.burned), color: s.color }));
  $('#miniDonut').innerHTML = donutSVG(segs, 96, 9,
    `<b>${Math.round(t.util)}%</b><span>USED</span>`);
  $('#miniBars').innerHTML = state.services.slice(0, 4).map(s => `
    <div class="mini-bar-row" style="color:${s.color}">
      <span>${esc(s.name)}</span>
      <div class="bar"><i style="width:${clamp(s.used,2,100)}%"></i></div>
      <b>${s.used}%</b>
    </div>`).join('');
  const proj = state.services.reduce((a, s) => a + s.quota * projection(s) / 100, 0);
  const pct = Math.round(proj / Math.max(1, t.quota) * 100);
  $('#miniForecast').textContent = `${pct}%`;
  $('#miniForecastNote').textContent = pct > 100 ? '초과 위험' : pct > 85 ? '주의' : '안정권';
  const resets = state.services.slice().sort((a,b) => a.resetDays - b.resetDays).slice(0,3);
  $('#miniResets').innerHTML = resets.map(s => `
    <div class="reset-row"><i style="background:${s.color}"></i><span>${esc(s.name)} 리셋</span>
    <b class="${s.resetDays <= 2 ? 'hot' : ''}">D-${s.resetDays}</b></div>`).join('');
}

function donutSVG(items, size, stroke, centerHTML) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let off = 0;
  const circles = items.map(it => {
    const len = Math.max(0, c * (it.pct || 0));
    const seg = `<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${stroke}"
      stroke-dasharray="${Math.max(0,len-1.5)} ${c}" stroke-dashoffset="${-off}" opacity="${it.opacity || 1}"/>`;
    off += len;
    return seg;
  }).join('');
  return `<svg viewBox="0 0 ${size} ${size}">${circles}</svg><div class="donut-center">${centerHTML}</div>`;
}

function renderFocusMini() {
  const f = state.focus;
  const ratio = f.duration ? clamp(f.remaining / f.duration, 0, 1) : 1;
  const size = 84, stroke = 7, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  $('#miniRing').innerHTML = `<svg viewBox="0 0 ${size} ${size}">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="#ffb86b" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - ratio)}" style="transition:stroke-dashoffset .5s linear;filter:drop-shadow(0 0 6px rgba(255,184,107,.4))"/>
  </svg><div class="ring-label">${Math.round((1-ratio)*100)}%</div>`;
  $('#miniFocusTime').textContent = clockify(f.remaining);
  $('#miniFocusState').textContent = f.endsAt ? '집중 중' : (f.remaining < f.duration ? '일시정지' : '대기 중');
  const btn = $('#miniFocusBtn');
  btn.innerHTML = `${icon(f.endsAt ? 'i-pause' : 'i-play')}${f.endsAt ? '정지' : '시작'}`;
  const next = state.tasks.find(t => !t.done);
  $('#miniNextTask').textContent = next ? next.text : '다음 할 일이 없습니다';

  // last 7 days focus
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const mins = key === (state.focus.today?.date || dayKey())
      ? (state.focus.today?.mins || 0)
      : state.focus.sessions.filter(s => dayKey(new Date(s.at)) === key).reduce((a, s) => a + s.mins, 0);
    days.push({ d, mins, today: i === 0 });
  }
  const max = Math.max(60, ...days.map(x => x.mins));
  const names = ['일','월','화','수','목','금','토'];
  $('#miniWeekBars').innerHTML = days.map(x => `
    <div class="wc-col ${x.mins ? 'has' : ''}"><div class="wc-bar ${x.today ? 'today' : ''}" style="height:${Math.max(3, Math.round(x.mins / max * 100))}%"></div>
    <em>${names[x.d.getDay()]}</em></div>`).join('');
  $('#miniWeekTotal').textContent = `${days.reduce((a, x) => a + x.mins, 0)}m`;
}

function renderWarroomMini() {
  const last = state.messages.slice(-3);
  $('#warroomMini').innerHTML = last.map(m => {
    if (m.type === 'standup') {
      return `<div class="wm-msg"><span class="wm-avatar" style="background:#38e0c4">ST</span>
        <div class="wm-body"><div class="wm-name">Standup summary</div><div class="wm-text">오늘의 핵심 브리핑이 생성되었습니다.</div></div></div>`;
    }
    const a = m.who === 'user' ? { name:'수호', initials:'수', color:'#cfd6ff' } : AGENT_BY_ID[m.who] || AGENT_BY_ID.atlas;
    return `<div class="wm-msg">
      <span class="wm-avatar" style="background:${a.color}">${a.initials}</span>
      <div class="wm-body"><div class="wm-name">${esc(a.name)}</div><div class="wm-text">${esc(m.text)}</div></div>
    </div>`;
  }).join('');
}

function renderAgentGrid() {
  $('#agentGrid').innerHTML = AGENTS.map(a => `
    <button class="agent-chip" data-agent="${a.id}">
      ${agentAvatar(a, 26)}
      <span class="ag-meta">
        <span class="ag-name">${a.name}</span>
        <span class="ag-status"><i class="mini-dot"></i> ${esc(a.status[0])}</span>
      </span>
    </button>`).join('');
}

function renderActivity() {
  const list = state.activity.slice(0, 7);
  $('#activityCount').textContent = `${state.activity.length} events`;
  $('#activityFeed').innerHTML = list.map(a => `
    <li class="act-item">
      <span class="act-time">${hhmm(new Date(a.at))}</span>
      <span class="act-dot" style="background:${a.color}"></span>
      <span class="act-txt">${a.text}</span>
    </li>`).join('') || `<li class="empty">아직 활동이 없습니다</li>`;
}

/* ---------------------------------------------------------
   6. missions view
--------------------------------------------------------- */
function renderMissions() {
  $('#missionGrid').innerHTML = MISSIONS.map(m => {
    const meta = state.missionMeta[m.id] || {};
    return `<article class="mission-card" style="--accent:${m.accent}">
      <div class="mc-top">
        <span class="mc-ico">${icon(m.icon)}</span>
        <span class="tag mono">${m.time}</span>
      </div>
      <h3>${esc(m.name)}</h3>
      <p>${esc(m.desc)}</p>
      <div class="mc-meta">
        <span>${fmtTokens(m.tokens)} TOKENS</span>
        <span>${m.saved}MIN SAVED</span>
        <span>${meta.runs ? `${meta.runs} RUNS` : 'READY'}</span>
      </div>
      <div class="mc-foot">
        <span class="mc-runs">${meta.last ? '마지막 ' + relTime(meta.last) : '아직 실행 전'}</span>
        <button class="btn tiny" data-run="${m.id}">${icon('i-play')}실행</button>
      </div>
    </article>`;
  }).join('');
  renderHistory();
}

function renderHistory() {
  const rows = state.history.slice(0, 12);
  $('#historyCount').textContent = `${state.history.length} runs`;
  if (!rows.length) { $('#historyTable').innerHTML = `<div class="empty">아직 실행 기록이 없습니다 — 미션을 한 번 돌려 보세요.</div>`; return; }
  $('#historyTable').innerHTML = `<div class="hrow head"><span>MISSION</span><span>RESULT</span><span>TOKENS</span><span>SAVED</span><span>WHEN</span></div>` +
    rows.map(h => `<div class="hrow">
      <b>${esc(h.name)}</b>
      <span class="ok">COMPLETED</span>
      <span class="mono">${fmtTokens(h.tokens)}</span>
      <span class="mono">${h.saved}m</span>
      <span class="mono">${hhmm(new Date(h.at))}</span>
    </div>`).join('');
}

/* ---------------------------------------------------------
   7. telemetry view
--------------------------------------------------------- */
function renderTelemetry() {
  const t = servicesTotal();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month:'short', year:'numeric' }).format(new Date()).toUpperCase();
  $('#telemetryMonth').textContent = monthLabel;
  $('#estSpend').textContent = `$${t.spend}`;
  $('#estTokens').textContent = `${Math.round(t.burned)}M`;
  const next = state.services.slice().sort((a,b) => a.resetDays - b.resetDays)[0];
  $('#nextReset').textContent = next ? `${next.name} · ${next.resetDays}일` : '—';

  const segs = state.services.map(s => ({ pct: (s.quota * s.used / 100) / Math.max(1, t.burned), color: s.color }));
  const projTotal = state.services.reduce((a, s) => a + s.quota * projection(s) / 100, 0);
  const projPct = Math.round(projTotal / Math.max(1, t.quota) * 100);
  $('#bigDonut').innerHTML = donutSVG(segs, 190, 14,
    `<b>${Math.round(t.util)}%</b><span>OF ${t.quota}M</span>`);

  $('#forecastStrip').innerHTML = `
    <div class="fs-item"><span>PROJECTED</span><b style="color:${projPct>100?'var(--rose)':projPct>85?'var(--amber)':'var(--teal)'}">${projPct}%</b></div>
    <div class="fs-item"><span>HEADROOM</span><b>${Math.max(0, Math.round(t.quota - t.burned))}M</b></div>
    <div class="fs-item"><span>SERVICES</span><b>${state.services.length}</b></div>
    <div class="fs-item"><span>OVERAGE RISK</span><b>${state.services.filter(s => projection(s) > 100).length}건</b></div>`;

  $('#forecastChart').innerHTML = state.services.map(s => {
    const p = Math.round(projection(s));
    return `<div class="fc-row" style="--c:${s.color}">
      <span class="fc-name">${esc(s.name)}</span>
      <div class="fc-track">
        <div class="fc-fill" style="width:${clamp(p,2,100)}%"></div>
        <div class="fc-now" style="left:${clamp(s.used,0,99.5)}%"></div>
        <em>${p}%</em>
      </div>
      <span class="fc-val">${s.used}% → ${p}%</span>
    </div>`;
  }).join('');

  $('#serviceGrid').innerHTML = state.services.map(s => {
    const p = Math.round(projection(s));
    return `<article class="svc-card" style="--c:${s.color}">
      <div class="svc-head">
        <span class="svc-mark" style="background:${s.color}">${s.name.slice(0,2).toUpperCase()}</span>
        <div><div class="svc-name">${esc(s.name)}</div><div class="svc-plan">${esc(s.plan)} · $${s.price}/MO</div></div>
        <button class="svc-edit" data-svc="${s.id}" aria-label="${esc(s.name)} 수정">${icon('i-settings')}</button>
      </div>
      <div class="svc-meter"><b style="color:${p>100?'var(--rose)':p>85?'var(--amber)':'var(--text)'}">${s.used}%</b><span>${Math.round(s.quota*s.used/100)} / ${s.quota}M</span></div>
      <div class="svc-bar"><i style="width:${clamp(s.used,1,100)}%;background:linear-gradient(90deg,${hexA(s.color,.5)},${s.color})"></i></div>
      <div class="svc-spark">${sparkSVG(s.spark, s.color)}</div>
      <div class="svc-foot"><span>리셋 D-${s.resetDays}</span><span>월말 <b style="color:${p>100?'var(--rose)':p>85?'var(--amber)':'var(--text-2)'}">${p}%</b></span></div>
    </article>`;
  }).join('');
}

function sparkSVG(values, color) {
  const w = 100, h = 34, padY = 4;
  const max = Math.max(...values, 1), min = Math.min(...values, 0);
  const span = Math.max(1, max - min);
  const pts = values.map((v, i) => [ (i / (values.length - 1)) * w, h - padY - ((v - min) / span) * (h - padY * 2) ]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${d} L${w} ${h} L0 ${h} Z`;
  const id = 'g' + uid();
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:100%">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color}" stop-opacity=".32"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${area}" fill="url(#${id})"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

/* service modal */
let editingService = null;
let svcColor = '#8b9bff';
function openService(id) {
  editingService = id || null;
  const s = id ? state.services.find(x => x.id === id) : null;
  $('#serviceModalTitle').textContent = s ? 'AI 서비스 수정' : 'AI 서비스 추가';
  $('#svcName').value = s ? s.name : '';
  $('#svcPrice').value = s ? s.price : 20;
  $('#svcQuota').value = s ? s.quota : 60;
  $('#svcUsed').value = s ? s.used : 30;
  const reset = new Date(); reset.setDate(reset.getDate() + (s ? s.resetDays : 7));
  $('#svcReset').value = reset.toISOString().slice(0, 10);
  svcColor = s ? s.color : '#8b9bff';
  $('#svcDelete').hidden = !s;
  const colors = ['#8b9bff','#38e0c4','#ffb86b','#b07bff','#ff7597','#5ab8ff','#5ce08f','#d97757'];
  $('#svcSwatches').innerHTML = colors.map(c => `<button type="button" class="swatch ${c===svcColor?'on':''}" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  $('#serviceModal').hidden = false;
  setTimeout(() => $('#svcName').focus(), 60);
}
function closeService() { $('#serviceModal').hidden = true; editingService = null; }

/* ---------------------------------------------------------
   8. war room
--------------------------------------------------------- */
function renderRoster() {
  $('#rosterList').innerHTML = AGENTS.map(a => `
    <div class="roster-item" data-agent="${a.id}">
      ${agentAvatar(a, 28)}
      <div><div class="roster-name">${a.name}</div><div class="roster-role">${a.role}</div></div>
    </div>`).join('');
}

function renderChat() {
  const log = $('#chatLog');
  log.innerHTML = state.messages.map(m => {
    if (m.type === 'standup') {
      return `<div class="msg"><span class="msg-av" style="background:#38e0c4">ST</span>
        <div class="msg-body"><div class="msg-head"><span class="msg-name">ATLAS</span><span class="msg-time">${hhmm(new Date(m.at))}</span></div>
        <div class="bubble standup"><h4>30-SEC STANDUP</h4>${m.html}</div></div></div>`;
    }
    if (m.who === 'user') {
      return `<div class="msg me"><span class="msg-av">수</span>
        <div class="msg-body"><div class="msg-head"><span class="msg-time">${hhmm(new Date(m.at))}</span><span class="msg-name">수호</span></div>
        <div class="bubble">${linkMentions(esc(m.text))}</div></div></div>`;
    }
    const a = AGENT_BY_ID[m.who] || AGENT_BY_ID.atlas;
    return `<div class="msg"><span class="msg-av" style="background:${a.color}">${a.initials}</span>
      <div class="msg-body"><div class="msg-head"><span class="msg-name">${a.name}</span><span class="msg-time">${hhmm(new Date(m.at))} · ${a.role}</span></div>
      <div class="bubble">${linkMentions(esc(m.text))}</div></div></div>`;
  }).join('');
}
function linkMentions(html) { return html.replace(/@([A-Za-z]+)/g, '<span class="mention">@$1</span>'); }
function scrollChat() { const l = $('#chatLog'); if (l) l.scrollTop = l.scrollHeight; }

let typingEl = null;
function showTyping(agent) {
  const log = $('#chatLog');
  typingEl = document.createElement('div');
  typingEl.className = 'msg';
  typingEl.innerHTML = `<span class="msg-av" style="background:${agent.color}">${agent.initials}</span>
    <div class="msg-body"><div class="msg-head"><span class="msg-name">${agent.name}</span></div>
    <div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>`;
  log.appendChild(typingEl); scrollChat();
}
function hideTyping() { if (typingEl) { typingEl.remove(); typingEl = null; } }

const REPLIES = {
  atlas: [
    '오늘 우선순위는 세 가지입니다. ① 오전 마감 2건 ② 배포 노트 승인 ③ 오후 스레드 컨펌. 제가 ①의 초안을 이미 만들어 뒀습니다.',
    '일정을 다시 계산했습니다. 09:30 브리핑, 13:00 딥워크 50분, 16:00 배포 리뷰. 충돌은 없습니다.',
    '지금 결정이 필요한 건 하나입니다 — 오늘 배포를 오전에 당길지, 오후 리뷰 뒤로 미룰지. 제 추천은 오후입니다.'
  ],
  vera: [
    '경쟁 5곳 중 3곳이 이번 주에 가격 페이지를 바꿨습니다. 기능 차이는 표로 정리해 뒀고, 우리가 앞선 항목은 4개입니다.',
    '최근 7일 언급량 기준으로는 "에이전트 오피스" 키워드가 전주 대비 2.4배 늘었습니다. 근거 링크 12개를 모았습니다.',
    '조사 결과를 세 줄로 줄이면 — 시장은 아직 초기, 차별점은 실행 속도, 가격 경쟁은 아직 이릅니다.'
  ],
  kai: [
    '배포 상태 정상입니다. p95 240ms, 에러율 0.02%. 캐시는 방금 무효화했고 롤백 태그는 v2.9.4로 잡아 뒀습니다.',
    '빌드 로그를 보니 경고 2건이 남아 있습니다. 둘 다 무해하지만 다음 배포 전에 정리하겠습니다.',
    '지금 바로 재배포할 수 있습니다. 다만 마지막 커밋이 30분 전이라 스모크를 한 번 더 돌리는 걸 권합니다.'
  ],
  nova: [
    '이번 주 콘텐츠는 저장률이 도달보다 중요합니다. 3편 중 2편이 저장률 4%를 넘었고, 다음 주 훅은 그 두 편의 패턴을 따르는 게 좋습니다.',
    '유입 경로를 보면 검색보다 저장·공유가 2배입니다. 즉 "나중에 볼 것"로 저장되는 구조를 더 밀어야 합니다.',
    '다음 실험은 첫 문장을 질문형으로 바꾸는 것입니다. 예상 저장률 +0.8%p, 근거는 지난 12편입니다.'
  ],
  leo: [
    '스레드 3안 준비했습니다. 1안은 관찰형, 2안은 실험형, 3안은 목록형입니다. 컨펌만 주시면 바로 올립니다.',
    '첫 문장 후보 6개 중 반응이 좋았던 패턴은 "숫자 + 반전"이었습니다. 그 방향으로 다시 써 봤습니다.',
    '문장을 조금 더 건조하게 다듬었습니다. 이모지는 빼고, 고유명사는 하나만 남겼습니다.'
  ],
  iris: [
    '토큰 번레이트를 다시 계산했습니다. 이 속도면 Gemini가 1일 뒤 100%를 넘습니다. 나머지 4개는 안정권입니다.',
    '14일 추세로 보면 주중 사용량이 주말의 2.3배입니다. 리셋일이 주중이면 초과 위험이 커집니다.',
    '지표상 가장 효율이 좋은 조합은 Claude(글) + Gemini(리서치)입니다. 토큰당 산출물이 1.7배입니다.'
  ],
  milo: [
    '오늘 처리할 운영 3건을 추렸습니다 — 구독 갱신 1, 미결 알림 2. 나머지는 자동 보관했습니다.',
    '백업은 새벽에 끝났습니다. 복원 테스트는 아직 안 했는데, 필요하면 지금 돌리겠습니다.',
    '알림 23건 중 실제로 필요한 건 4건이었습니다. 나머지는 뉴스레터와 중복 알림입니다.'
  ],
  sage: [
    '발행 전 문구를 검수했습니다. 사실관계 2건은 확인 필요, 톤은 일관됩니다. 수정 제안은 3곳입니다.',
    '숫자를 인용한 문장이 두 곳 있는데, 출처가 다릅니다. 하나는 지난주 자료라 최신으로 바꾸는 게 좋겠습니다.',
    '전체적으로 문제없습니다. 다만 "항상" 같은 단정 표현이 3번 나옵니다. 두 번은 빼는 걸 권합니다.'
  ]
};

function agentReply(agentId, text) {
  const t = text.toLowerCase();
  const rules = [
    [/우선순위|일정|브리핑|정리|계획/, 'atlas'],
    [/경쟁|시장|리서치|트렌드|조사/, 'vera'],
    [/배포|빌드|서버|에러|점검|롤백/, 'kai'],
    [/스레드|콘텐츠|글|카피|인스타|훅/, 'leo'],
    [/데이터|지표|분석|토큰|번레이트|사용량/, 'iris'],
    [/운영|알림|구독|백업/, 'milo'],
    [/검수|리뷰|사실|톤/, 'sage'],
    [/성장|유입|전환|광고/, 'nova']
  ];
  let target = agentId;
  if (!agentId) {
    const hit = rules.find(([re]) => re.test(t));
    target = hit ? hit[1] : 'atlas';
  }
  const lines = REPLIES[target] || REPLIES.atlas;
  return { agent: AGENT_BY_ID[target], text: pick(lines) };
}

function sendMessage(text) {
  const clean = text.trim();
  if (!clean) return;
  state.messages.push({ id: uid(), who: 'user', text: clean, at: Date.now() });
  state.messages = state.messages.slice(-80);
  save(); renderChat(); scrollChat();
  $('#chatInput').value = '';
  const mention = clean.match(/@([A-Za-z]+)/);
  const mentioned = mention ? AGENTS.find(a => a.name.toLowerCase() === mention[1].toLowerCase()) : null;
  const delay = rand(700, 1200);
  showTyping(mentioned || AGENT_BY_ID.atlas);
  setTimeout(() => {
    hideTyping();
    const { agent, text: reply } = agentReply(mentioned?.id, clean);
    state.messages.push({ id: uid(), who: agent.id, text: reply, at: Date.now() });
    state.messages = state.messages.slice(-80);
    save(); renderChat(); scrollChat(); renderWarroomMini();
    if (currentView !== 'warroom') { const b = $('#railUnread'); if (b) b.hidden = false; }
    addActivity(`<b>${agent.name}</b>가 워룸에서 답했습니다`, agent.color);
  }, delay);
}

function standup() {
  const done = state.history.length;
  const saved = state.history.reduce((a,h) => a + (h.saved||0), 0);
  const focusMin = state.focus.today?.mins || 0;
  const next = state.tasks.find(t => !t.done);
  const risky = state.services.filter(s => projection(s) > 100);
  const html = `
    <div class="srow"><span>완료한 미션</span><b>${done}건 · ${saved}분 절약</b></div>
    <div class="srow"><span>오늘의 딥워크</span><b>${focusMin}분</b></div>
    <div class="srow"><span>다음 할 일</span><b>${esc(next ? next.text : '없음')}</b></div>
    <div class="srow"><span>주의할 지표</span><b style="color:${risky.length?'var(--amber)':'var(--teal)'}">${risky.length ? risky.map(s=>s.name).join(', ')+' 초과 위험' : '모두 안정권'}</b></div>`;
  state.messages.push({ id: uid(), who:'atlas', type:'standup', html, at: Date.now() });
  save(); renderChat(); scrollChat(); renderWarroomMini();
  toast('30초 스탠드업 요약을 생성했습니다', 'i-spark');
  addActivity('<b>ATLAS</b>가 스탠드업 요약을 생성했습니다', '#38e0c4');
}

/* ---------------------------------------------------------
   9. focus
--------------------------------------------------------- */
function clockify(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${pad(m)}:${pad(s)}`;
}
let focusTimer = null;

function focusRemainingNow() {
  const f = state.focus;
  if (f.endsAt) return Math.max(0, Math.round((f.endsAt - Date.now()) / 1000));
  return f.remaining;
}
function startFocus() {
  const f = state.focus;
  if (f.endsAt) { // pause
    f.remaining = focusRemainingNow();
    f.endsAt = null;
    stopTicker();
  } else {
    if (f.remaining <= 0) f.remaining = f.duration;
    f.endsAt = Date.now() + f.remaining * 1000;
    startTicker();
  }
  save(); renderFocus(); renderFocusMini();
}
function resetFocus() {
  const f = state.focus;
  f.endsAt = null;
  f.remaining = f.duration;
  stopTicker();
  save(); renderFocus(); renderFocusMini();
}
function setFocusDuration(min) {
  const f = state.focus;
  f.duration = min * 60;
  f.remaining = f.duration;
  f.endsAt = null;
  stopTicker();
  $$('.seg-btn[data-focus]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.focus) === min));
  save(); renderFocus(); renderFocusMini();
}
function startTicker() {
  stopTicker();
  focusTimer = setInterval(() => {
    const f = state.focus;
    if (!f.endsAt) return;
    const rem = focusRemainingNow();
    if (rem <= 0) { completeFocus(); return; }
    f.remaining = rem;
    renderFocus(); renderFocusMini();
  }, 500);
}
function stopTicker() { if (focusTimer) { clearInterval(focusTimer); focusTimer = null; } }
function completeFocus() {
  const f = state.focus;
  const mins = Math.round(f.duration / 60);
  f.endsAt = null;
  f.remaining = f.duration;
  f.sessions.unshift({ at: Date.now(), mins });
  f.sessions = f.sessions.slice(0, 20);
  if (f.today?.date !== dayKey()) f.today = { date: dayKey(), mins: 0 };
  f.today.mins += mins;
  stopTicker(); save();
  renderFocus(); renderFocusMini(); renderVitals(); renderSessions();
  toast(`${mins}분 딥워크 완료 — 수고하셨습니다`, 'i-timer');
  addActivity(`딥워크 <b>${mins}분</b> 세션을 완료했습니다`, '#ffb86b');
}

function renderFocus() {
  const f = state.focus;
  const rem = focusRemainingNow();
  const ratio = clamp(rem / f.duration, 0, 1);
  const C = 653.45;
  const ring = $('#focusRingCircle');
  if (ring) {
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C * (1 - ratio);
  }
  const t = $('#focusTime'); if (t) t.textContent = clockify(rem);
  const ph = $('#focusPhase');
  if (ph) ph.textContent = f.endsAt ? 'IN FOCUS' : (rem < f.duration ? 'PAUSED' : 'READY');
  const sub = $('#focusSub');
  if (sub) sub.textContent = `오늘 ${f.today?.mins || 0}분 집중`;
  const btn = $('#focusToggle');
  if (btn) btn.innerHTML = `${icon(f.endsAt ? 'i-pause' : 'i-play')}${f.endsAt ? '일시정지' : (rem < f.duration ? '이어서' : '집중 시작')}`;
  $('#focusStreak').textContent = `${streakDays()}일`;
  $('#focusSessions').textContent = String(state.focus.sessions.length);
  $('#focusToday').textContent = `${f.today?.mins || 0}m`;
}
function streakDays() {
  const days = new Set(state.focus.sessions.map(s => dayKey(new Date(s.at))));
  let n = 0; const d = new Date();
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderTasks() {
  const list = $('#taskList');
  list.innerHTML = state.tasks.map(t => `
    <li class="task ${t.done ? 'done' : ''}" data-task="${t.id}">
      <button class="task-check" data-toggle="${t.id}" aria-label="완료">${icon('i-check')}</button>
      <span class="task-txt">${esc(t.text)}</span>
      <button class="task-del" data-del="${t.id}" aria-label="삭제">${icon('i-close')}</button>
    </li>`).join('') || `<li class="empty">할 일을 추가해 보세요</li>`;
  const done = state.tasks.filter(t => t.done).length;
  $('#taskCount').textContent = `${done} / ${state.tasks.length}`;
}
function renderSessions() {
  const list = $('#sessionList');
  if (!state.focus.sessions.length) { list.innerHTML = `<li class="empty">아직 완료한 세션이 없습니다</li>`; return; }
  list.innerHTML = state.focus.sessions.map(s => `
    <li class="session-item">
      <span class="s-ico">${icon('i-timer')}</span>
      <div><b>${s.mins}분 딥워크</b><span>${new Date(s.at).toLocaleDateString('ko-KR', { month:'long', day:'numeric' })} · ${hhmm(new Date(s.at))}</span></div>
    </li>`).join('');
}

/* ---------------------------------------------------------
   10. campus engine
--------------------------------------------------------- */
class Campus {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.theme = state.theme;
    this.speed = 1;
    this.t = 0;
    this.selected = null;
    this.hover = null;
    this.pad = 0;
    this.agents = AGENTS.map((a, i) => {
      const z = ZONE_BY_ID[a.zone];
      return {
        id: a.id, color: a.color,
        x: z.x + z.w * (0.3 + 0.4 * ((i % 3) / 2)),
        y: z.y + z.h * (0.3 + 0.4 * (i % 2)),
        tx: 0, ty: 0, pause: rand(0, 2), bubble: a.status[0], bubbleUntil: 3 + i * 2.4,
        phase: rand(0, Math.PI * 2)
      };
    });
    this.agents.forEach(a => this.newTarget(a));
    this.dpr = 1;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    this.bind();
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  pal() {
    return this.theme === 'light'
      ? { plate:'#f7f9fd', plateEdge:'rgba(15,23,42,.10)', grid:'rgba(15,23,42,.045)', wall:'rgba(255,255,255,.92)', wallEdge:'rgba(15,23,42,.10)', text:'#5d6577', textStrong:'#0c1120', bubbleBg:'rgba(255,255,255,.97)', bubbleText:'#0c1120', shadow:'rgba(15,23,42,.16)', furn:'#cfd7e6', furnTop:'#e6ebf5', chair:'#c3ccdb', chairTop:'#d6dded', lab:'#c9e2dc', labTop:'#dff2ee', rack:'#aeb8c9', rackTop:'#c6cfdd', screen:'#5f6fd8' }
      : { plate:'#0a0c12', plateEdge:'rgba(255,255,255,.08)', grid:'rgba(255,255,255,.028)', wall:'rgba(22,26,36,.94)', wallEdge:'rgba(255,255,255,.10)', text:'#8a92a6', textStrong:'#e9ebf2', bubbleBg:'rgba(12,14,20,.94)', bubbleText:'#e9ebf2', shadow:'rgba(0,0,0,.55)', furn:'#232a3a', furnTop:'#313a4d', chair:'#1c2130', chairTop:'#262d3d', lab:'#1e2a2a', labTop:'#2a3a39', rack:'#141a28', rackTop:'#1f2736', screen:'#8b9bff' };
  }

  setTheme(t) { this.theme = t; }

  resize() {
    const rect = this.cv.parentElement.getBoundingClientRect();
    this.w = rect.width; this.h = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.round(this.w * this.dpr);
    this.cv.height = Math.round(this.h * this.dpr);
    const pad = this.w > 900 ? 0 : 0;
    const availW = this.w - pad - 26;
    this.scale = Math.min(availW / (14.2 * 80), (this.h - 110) / (14.2 * 40));
    this.scale = clamp(this.scale, 0.26, 1.5);
    this.tw = 80 * this.scale;
    this.th = 40 * this.scale;
    this.ox = (this.w - this.pad) / 2 - this.tw;
    this.oy = this.h / 2 - 7.6 * this.th;
  }

  iso(x, y) {
    return { x: this.ox + (x - y) * this.tw / 2, y: this.oy + (x + y) * this.th / 2 };
  }

  newTarget(a) {
    const home = ZONE_BY_ID[AGENT_BY_ID[a.id].zone];
    const visit = Math.random() < 0.2;
    const z = visit ? pick(ZONES) : home;
    a.tx = z.x + rand(0.55, z.w - 0.55);
    a.ty = z.y + rand(0.55, z.h - 0.55);
    a.pause = 0;
  }

  bind() {
    const cv = this.cv;
    let dragging = false, moved = false, sx = 0, sy = 0, ox0 = 0, oy0 = 0;
    cv.addEventListener('pointerdown', (e) => {
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY; ox0 = this.ox; oy0 = this.oy;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      if (dragging) {
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
        if (moved) { this.ox = ox0 + dx; this.oy = oy0 + dy; cv.classList.add('dragging'); }
      }
      this.hover = this.hitAgent(mx, my);
      cv.style.cursor = this.hover ? 'pointer' : (moved ? 'grabbing' : 'grab');
    });
    const end = (e) => {
      if (dragging && !moved) {
        const r = cv.getBoundingClientRect();
        const hit = this.hitAgent(e.clientX - r.left, e.clientY - r.top);
        if (hit) this.select(hit.id); else if (this.selected) this.select(null);
      }
      dragging = false; moved = false; cv.classList.remove('dragging');
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', () => { dragging = false; cv.classList.remove('dragging'); });
  }

  hitAgent(mx, my) {
    let best = null, bd = 1e9;
    for (const a of this.agents) {
      const p = this.iso(a.x, a.y);
      const d = Math.hypot(p.x - mx, p.y - (my + 8 * this.scale));
      const r = Math.max(18, 24 * this.scale);
      if (d < r && d < bd) { best = a; bd = d; }
    }
    return best;
  }

  select(id) {
    this.selected = id;
    if (id) {
      const a = AGENT_BY_ID[id];
      const ag = this.agents.find(x => x.id === id);
      ag.bubble = pick(a.status);
      ag.bubbleUntil = this.t + 6;
      showInspector(a);
      this.padded(true);
    } else {
      $('#inspector').hidden = true;
      this.padded(false);
    }
  }

  padded(on) {
    if (window.innerWidth <= 900) return;
    const want = on ? Math.min(360, this.w * 0.3) : 0;
    this.pad = want;
    this.resize();
  }

  selectById(id) { this.select(id); }

  loop(ts) {
    const dt = Math.min(0.05, (ts - (this.lastTs || ts)) / 1000);
    this.lastTs = ts;
    if (this.speed > 0) { this.t += dt * this.speed; this.update(dt * this.speed); }
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  }

  update(dt) {
    for (const a of this.agents) {
      if (a.pause > 0) { a.pause -= dt; continue; }
      const dx = a.tx - a.x, dy = a.ty - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08) {
        this.newTarget(a);
        a.pause = rand(1.4, 4);
        const active = this.agents.filter(x => x.id !== a.id && x.bubble && this.t < x.bubbleUntil).length;
        const maxBubbles = this.scale < 0.45 ? 2 : 3;
        if (Math.random() < 0.45 && active < maxBubbles) {
          a.bubble = pick(AGENT_BY_ID[a.id].status);
          a.bubbleUntil = this.t + rand(3.5, 6);
        }
      } else {
        const sp = 0.85 * dt;
        a.x += (dx / dist) * sp;
        a.y += (dy / dist) * sp;
      }
    }
  }

  draw() {
    const { ctx, w, h, dpr } = this;
    const P = this.pal();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const g = ctx.createRadialGradient(w * 0.5, h * 0.3, 0, w * 0.5, h * 0.3, Math.max(w, h) * 0.7);
    g.addColorStop(0, this.theme === 'light' ? 'rgba(124,140,255,.10)' : 'rgba(124,140,255,.09)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    this.drawPlate(P);
    for (const z of ZONES) this.drawRoomFloor(z, P);
    for (const z of ZONES) this.drawWalls(z, P);
    this.drawCorridor(P);
    this.drawFurniture(P);

    const sorted = this.agents.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y));
    for (const a of sorted) this.drawAgent(a, P);
    for (const z of ZONES) this.drawZoneLabel(z, P);

    if (this.hover) {
      const p = this.iso(this.hover.x, this.hover.y);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 20 * this.scale, 8 * this.scale, 0, 0, Math.PI * 2);
      ctx.strokeStyle = hexA(this.hover.color, .6); ctx.lineWidth = 1.4; ctx.stroke();
    }
  }

  poly(pts, fill, stroke, lw) {
    const ctx = this.ctx;
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }

  drawPlate(P) {
    const ctx = this.ctx;
    const x0 = 0.8, y0 = 0.8, x1 = 17.6, y1 = 12.9;
    const pts = [this.iso(x0,y0), this.iso(x1,y0), this.iso(x1,y1), this.iso(x0,y1)];

    // soft under-glow
    const c = this.iso(9.1, 6.8);
    const rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 620 * this.scale);
    rg.addColorStop(0, hexA('#7c8cff', this.theme === 'light' ? .10 : .10));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 680 * this.scale, 330 * this.scale, 0, 0, Math.PI * 2); ctx.fill();

    // plate drop shadow
    ctx.save();
    ctx.translate(0, 7 * this.scale);
    this.poly(pts, this.theme === 'light' ? 'rgba(15,23,42,.12)' : 'rgba(0,0,0,.45)');
    ctx.restore();

    const grad = ctx.createLinearGradient(this.iso(x0,y0).x, this.iso(x0,y0).y, this.iso(x1,y1).x, this.iso(x1,y1).y);
    grad.addColorStop(0, this.theme === 'light' ? '#ffffff' : '#11141d');
    grad.addColorStop(0.55, this.theme === 'light' ? '#f6f8fe' : '#0c0f17');
    grad.addColorStop(1, this.theme === 'light' ? '#eef2fb' : '#090b11');
    this.poly(pts, grad, this.theme === 'light' ? 'rgba(15,23,42,.16)' : 'rgba(124,140,255,.22)', 1.2);

    // inner border
    const inset = 0.22;
    this.poly([this.iso(x0+inset,y0+inset), this.iso(x1-inset,y0+inset), this.iso(x1-inset,y1-inset), this.iso(x0+inset,y1-inset)],
      null, this.theme === 'light' ? 'rgba(15,23,42,.07)' : 'rgba(255,255,255,.055)', 1);

    // grid
    ctx.save();
    ctx.strokeStyle = P.grid; ctx.lineWidth = 1;
    for (let i = 1; i <= 17; i++) {
      const a = this.iso(i, y0), b = this.iso(i, y1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let j = 1; j <= 13; j++) {
      const a = this.iso(x0, j), b = this.iso(x1, j);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();

    // corner brackets
    ctx.strokeStyle = hexA('#7c8cff', .5); ctx.lineWidth = 1.6;
    for (const p of pts) {
      ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x + 5, p.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x, p.y + 5); ctx.stroke();
    }

  }

  drawRoomFloor(z, P) {
    const p1 = this.iso(z.x,z.y), p2 = this.iso(z.x+z.w,z.y), p3 = this.iso(z.x+z.w,z.y+z.h), p4 = this.iso(z.x,z.y+z.h);
    const c = this.iso(z.x + z.w/2, z.y + z.h/2);
    const ctx = this.ctx;
    const lift = 0.16 * this.th;

    // room shadow
    ctx.save();
    ctx.translate(0, 7 * this.scale);
    this.poly([p1,p2,p3,p4], this.theme === 'light' ? 'rgba(15,23,42,.08)' : 'rgba(0,0,0,.5)');
    ctx.restore();

    // plinth sides
    this.poly([p4, p3, {x:p3.x, y:p3.y+lift}, {x:p4.x, y:p4.y+lift}], this.shade(z.color, this.theme === 'light' ? -0.16 : -0.72));
    this.poly([p3, p2, {x:p2.x, y:p2.y+lift}, {x:p3.x, y:p3.y+lift}], this.shade(z.color, this.theme === 'light' ? -0.1 : -0.6));

    const grad = ctx.createLinearGradient(c.x, c.y - z.h * this.th, c.x, c.y + z.h * this.th);
    grad.addColorStop(0, hexA(z.color, this.theme === 'light' ? .18 : .16));
    grad.addColorStop(1, hexA(z.color, this.theme === 'light' ? .06 : .04));
    this.poly([p1,p2,p3,p4], grad, hexA(z.color, this.theme === 'light' ? .36 : .32), 1.2);

    ctx.strokeStyle = hexA(z.color, .55); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

    ctx.save();
    ctx.strokeStyle = hexA(z.color, .07); ctx.lineWidth = 1;
    for (let k = 0.8; k < z.w; k += 0.9) {
      const a = this.iso(z.x + k, z.y + 0.12), b = this.iso(z.x + k, z.y + z.h - 0.12);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }

  drawWalls(z, P) {
    const wh = 0.8;
    const ctx = this.ctx;
    const seg = (x1, y1, x2, y2, glass) => {
      const a = this.iso(x1, y1), b = this.iso(x2, y2);
      const hh = wh * this.th;
      const grad = ctx.createLinearGradient(a.x, a.y - hh, a.x, a.y);
      grad.addColorStop(0, hexA(z.color, glass ? .14 : .08));
      grad.addColorStop(1, hexA(z.color, glass ? .02 : .01));
      this.poly([{x:a.x,y:a.y - hh},{x:b.x,y:b.y - hh},{x:b.x,y:b.y},{x:a.x,y:a.y}], grad, null, 0);
      // mullions
      const n = Math.max(2, Math.round(Math.hypot(x2-x1, y2-y1) / 1.2));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const mx = a.x + (b.x - a.x) * t, my = a.y + (b.y - a.y) * t;
        ctx.strokeStyle = hexA(z.color, .18); ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(mx, my - hh); ctx.lineTo(mx, my); ctx.stroke();
      }
      // top cap
      ctx.strokeStyle = hexA(z.color, .62); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(a.x, a.y - hh); ctx.lineTo(b.x, b.y - hh); ctx.stroke();
    };
    const gx1 = z.x + z.w * 0.46, gx2 = z.x + z.w * 0.62;
    seg(z.x, z.y, gx1, z.y, true);
    seg(gx2, z.y, z.x + z.w, z.y, true);
    const gy1 = z.y + z.h * 0.48, gy2 = z.y + z.h * 0.64;
    seg(z.x, z.y, z.x, gy1, false);
    seg(z.x, gy2, z.x, z.y + z.h, false);

    for (const p of [this.iso((gx1+gx2)/2, z.y), this.iso(z.x, (gy1+gy2)/2)]) {
      ctx.fillStyle = hexA(z.color, .75);
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.7 * this.scale, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawCorridor(P) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = hexA('#7c8cff', .18); ctx.lineWidth = 1; ctx.setLineDash([5 * this.scale, 5 * this.scale]);
    const a = this.iso(1.4, 6.45), b = this.iso(16.9, 6.45);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    const c = this.iso(8.7, 1.3), d = this.iso(8.7, 12.4);
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.restore();
  }

  box(x, y, w, d, hgt, color, topColor) {
    const ctx = this.ctx;
    const t = hgt * this.th;
    const a = this.iso(x, y), b = this.iso(x + w, y), c = this.iso(x + w, y + d), e = this.iso(x, y + d);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - t); ctx.lineTo(e.x, e.y - t); ctx.lineTo(e.x, e.y); ctx.lineTo(a.x, a.y); ctx.closePath();
    ctx.fillStyle = this.shade(color, -0.3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(e.x, e.y - t); ctx.lineTo(c.x, c.y - t); ctx.lineTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.closePath();
    ctx.fillStyle = this.shade(color, -0.14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(a.x, a.y - t); ctx.lineTo(b.x, b.y - t); ctx.lineTo(c.x, c.y - t); ctx.lineTo(e.x, e.y - t); ctx.closePath();
    ctx.fillStyle = topColor || color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = .6; ctx.stroke();
  }

  shade(hex, amt) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => clamp(Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt), 0, 255);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }

  screen(x, y, lift = 0) { const p = this.iso(x, y); return { x: p.x, y: p.y - lift * this.th }; }

  drawFurniture(P) {
    const ctx = this.ctx;
    const s = this.scale;

    /* ---- MISSION CONTROL ---- */
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 4; i++) {
        const x = 2.15 + i * 1.36, y = 2.05 + r * 1.25;
        this.box(x, y, 1.05, 0.5, 0.38, P.furn, P.furnTop);
        const p = this.iso(x + 0.52, y + 0.16);
        ctx.fillStyle = hexA(P.screen, .9);
        ctx.fillRect(p.x - 5 * s, p.y - 14 * s, 10 * s, 6 * s);
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.fillRect(p.x - 5 * s, p.y - 14 * s, 10 * s, 1 * s);
        this.box(x + 0.34, y + 0.72, 0.38, 0.36, 0.28, P.chair, P.chairTop);
      }
    }

    /* ---- AGENTIC LAB ---- */
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 2; i++) {
        const x = 10.25 + i * 2.95, y = 2.0 + r * 1.3;
        this.box(x, y, 2.35, 0.6, 0.4, P.lab, P.labTop);
        for (let k = 0; k < 2; k++) {
          const p = this.iso(x + 0.6 + k * 1.15, y + 0.15);
          ctx.fillStyle = hexA('#38e0c4', .8);
          ctx.fillRect(p.x - 6 * s, p.y - 16 * s, 12 * s, 7 * s);
        }
        this.box(x + 0.8, y + 0.82, 0.42, 0.36, 0.3, P.chair, P.chairTop);
      }
    }
    // glass partition inside lab
    const g1 = this.iso(9.5, 3.45), g2 = this.iso(12.4, 3.45);
    ctx.strokeStyle = hexA('#38e0c4', .35); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(g1.x, g1.y - 22 * s); ctx.lineTo(g2.x, g2.y - 22 * s); ctx.stroke();
    // whiteboard on the wall
    const wb = this.screen(12.2, 1.5, 0.6);
    ctx.fillStyle = hexA('#38e0c4', .14);
    ctx.fillRect(wb.x - 34 * s, wb.y - 22 * s, 68 * s, 26 * s);
    ctx.strokeStyle = hexA('#38e0c4', .45); ctx.lineWidth = 1;
    ctx.strokeRect(wb.x - 34 * s, wb.y - 22 * s, 68 * s, 26 * s);
    ctx.strokeStyle = hexA('#38e0c4', .55);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(wb.x - 28 * s, wb.y - 15 * s + i * 7 * s); ctx.lineTo(wb.x + (6 + i * 8) * s, wb.y - 15 * s + i * 7 * s); ctx.stroke();
    }

    /* ---- WAR ROOM ---- */
    this.box(4.3, 9.9, 2.8, 1.2, 0.24, this.theme==='light' ? '#d9d2ea' : '#241f33', this.theme==='light' ? '#eae5f5' : '#342c49');
    const tp = this.iso(5.7, 10.5);
    ctx.fillStyle = hexA('#b07bff', .18);
    ctx.beginPath(); ctx.ellipse(tp.x, tp.y - 8 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const p = this.iso(5.7 + Math.cos(ang) * 1.9, 10.5 + Math.sin(ang) * 0.95);
      ctx.fillStyle = this.theme==='light' ? '#c9c1de' : '#2b253c';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    const ws = this.screen(4.6, 8.7, 0.6);
    ctx.fillStyle = hexA('#b07bff', .5);
    ctx.fillRect(ws.x - 32 * s, ws.y - 22 * s, 64 * s, 24 * s);
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.fillRect(ws.x - 26 * s, ws.y - 16 * s, 34 * s, 2 * s);
    ctx.fillRect(ws.x - 26 * s, ws.y - 11 * s, 22 * s, 2 * s);
    ctx.fillRect(ws.x - 26 * s, ws.y - 6 * s, 28 * s, 2 * s);

    /* ---- ESPRESSO BAR ---- */
    this.box(10.45, 9.35, 1.8, 0.6, 0.48, this.theme==='light' ? '#e3d3bf' : '#33261a', this.theme==='light' ? '#f1e4d3' : '#483626');
    for (let i = 0; i < 3; i++) {
      const p = this.iso(10.75 + i * 0.6, 10.25);
      ctx.fillStyle = this.theme==='light' ? '#d8c6ad' : '#2a2118';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hexA('#ffb86b', .55);
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 6 * s, 5 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    this.box(11.6, 9.05, 0.4, 0.34, 0.75, this.theme==='light' ? '#e6d6c1' : '#3a2c1e', this.theme==='light' ? '#f4e8d7' : '#4f3c29');
    const steam = this.iso(11.8, 9.05);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const yy = steam.y - (16 + i * 8) * s + Math.sin(this.t * 1.6 + i) * 2 * s;
      ctx.moveTo(steam.x, yy); ctx.quadraticCurveTo(steam.x + 3 * s, yy - 6 * s, steam.x, yy - 11 * s);
      ctx.stroke();
    }

    /* ---- SERVER CORE ---- */
    for (let i = 0; i < 4; i++) {
      const x = 14.25 + (i % 2) * 1.3, y = 9.15 + Math.floor(i / 2) * 1.45;
      this.box(x, y, 0.9, 0.75, 1.25, P.rack, P.rackTop);
      for (let k = 0; k < 4; k++) {
        const p = this.iso(x + 0.13, y + 0.15 + k * 0.15);
        const on = (Math.sin(this.t * 3 + i * 2 + k) > 0);
        ctx.fillStyle = on ? hexA('#5ab8ff', .95) : 'rgba(90,184,255,.18)';
        ctx.fillRect(p.x, p.y - 2 * s, 3 * s, 2.4 * s);
        ctx.fillStyle = on ? 'rgba(92,224,143,.9)' : 'rgba(92,224,143,.14)';
        ctx.fillRect(p.x + 4.2 * s, p.y - 2 * s, 2 * s, 2.4 * s);
      }
    }
    const cp = this.iso(15.2, 10.6);
    const rg = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, 70 * s);
    rg.addColorStop(0, hexA('#5ab8ff', .11)); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(cp.x, cp.y, 70 * s, 32 * s, 0, 0, Math.PI * 2); ctx.fill();

    this.plant(8.35, 1.0); this.plant(8.35, 12.4); this.plant(17.0, 1.05); this.plant(17.0, 12.5); this.plant(1.2, 6.2);
  }

  plant(x, y) {
    const ctx = this.ctx, s = this.scale;
    const p = this.iso(x, y);
    ctx.fillStyle = '#2a2b22';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 6 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.strokeStyle = i % 2 ? hexA('#5ce08f', .55) : hexA('#38e0c4', .5);
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 2 * s);
      ctx.quadraticCurveTo(p.x + Math.cos(ang) * 9 * s, p.y - 15 * s, p.x + Math.cos(ang) * 15 * s, p.y - (19 + i * 2) * s);
      ctx.stroke();
    }
  }

  drawZoneLabel(z, P) {
    const ctx = this.ctx;
    const base = this.iso(z.x + z.w / 2, z.y);
    const y = base.y - 0.8 * this.th - 9 * this.scale;
    const fs = Math.max(7.5, 9.2 * this.scale);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `600 ${fs}px "JetBrains Mono", monospace`;
    try { ctx.letterSpacing = `${1.5 * this.scale}px`; } catch (e) {}
    const tw = ctx.measureText(z.name).width;
    const pw = tw + 22 * this.scale, ph = 18 * this.scale;
    ctx.fillStyle = this.theme === 'light' ? 'rgba(255,255,255,.92)' : 'rgba(9,11,17,.88)';
    ctx.strokeStyle = hexA(z.color, .38); ctx.lineWidth = 1;
    this.roundRect(base.x - pw/2, y - ph + 4 * this.scale, pw, ph, 5 * this.scale);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = hexA(z.color, .95);
    ctx.fillText(z.name, base.x, y - 1 * this.scale);
    ctx.restore();
  }

  drawAgent(a, P) {
    const ctx = this.ctx;
    const s = this.scale;
    const p = this.iso(a.x, a.y);
    const bob = Math.sin(this.t * 2.2 + a.phase) * 1.6 * s;
    const selected = this.selected === a.id;
    const name = AGENT_BY_ID[a.id].name;

    ctx.fillStyle = P.shadow;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 2 * s, 9.5 * s, 3.6 * s, 0, 0, Math.PI * 2); ctx.fill();

    if (selected) {
      ctx.strokeStyle = hexA(a.color, .95); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2 * s, 15 * s, 6 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = hexA(a.color, .13);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2 * s, 15 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    }

    const bw = 10 * s, bh = 15 * s;
    const y = p.y - bh + bob - 2 * s;
    const grad = ctx.createLinearGradient(p.x, y, p.x, y + bh);
    grad.addColorStop(0, this.shade(a.color, this.theme === 'light' ? .05 : .15));
    grad.addColorStop(1, this.shade(a.color, this.theme === 'light' ? -.2 : -.28));
    ctx.fillStyle = grad;
    this.roundRect(p.x - bw / 2, y, bw, bh, 3.6 * s);
    ctx.fill();
    ctx.fillStyle = '#f0e6d8';
    ctx.beginPath(); ctx.arc(p.x, y - 3.6 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = this.shade(a.color, -.02);
    ctx.beginPath(); ctx.arc(p.x, y - 5 * s, 4 * s, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(p.x - bw / 2 + 2 * s, y + 5 * s, bw - 4 * s, 1 * s);

    if (this.scale >= 0.46 || selected) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `500 ${Math.max(7, 8.6 * s)}px "JetBrains Mono", monospace`;
      ctx.lineWidth = 2.6 * s;
      ctx.strokeStyle = this.theme === 'light' ? 'rgba(255,255,255,.85)' : 'rgba(5,6,9,.85)';
      try { ctx.letterSpacing = `${0.8 * s}px`; } catch (e) {}
      ctx.strokeText(name, p.x, p.y + 14 * s);
      ctx.fillStyle = selected ? P.textStrong : (this.theme === 'light' ? this.shade(a.color, -.32) : hexA(a.color, .95));
      ctx.fillText(name, p.x, p.y + 14 * s);
      ctx.restore();
    }

    if (a.bubble && this.t < a.bubbleUntil) this.drawBubble(a, p, P, s);
  }

  drawBubble(a, p, P, s) {
    const ctx = this.ctx;
    const text = a.bubble.length > 26 ? a.bubble.slice(0, 25) + '…' : a.bubble;
    ctx.font = `500 ${Math.max(9, 10.2 * s)}px Pretendard, "Apple SD Gothic Neo", sans-serif`;
    const tw = ctx.measureText(text).width;
    const padX = 8 * s, bh = 20 * s;
    const bw = tw + padX * 2 + 8 * s;
    const bx = p.x - bw / 2, by = p.y - 46 * s;
    const alpha = clamp((a.bubbleUntil - this.t) / 0.6, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = P.bubbleBg;
    ctx.strokeStyle = hexA(a.color, .45);
    ctx.lineWidth = 1;
    this.roundRect(bx, by, bw, bh, 6 * s); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 3 * s, by + bh); ctx.lineTo(p.x + 1 * s, by + bh + 4 * s); ctx.lineTo(p.x + 3 * s, by + bh); ctx.closePath();
    ctx.fillStyle = P.bubbleBg; ctx.fill();
    ctx.fillStyle = a.color; ctx.beginPath(); ctx.arc(bx + 8 * s, by + bh / 2, 2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.bubbleText;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 14 * s, by + bh / 2 + 0.5 * s);
    ctx.restore();
  }

  roundRect(x, y, w, h, r) {
    const ctx = this.ctx;
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  setSpeed(v) { this.speed = v; }
  resetView() { this.pad = 0; this.resize(); this.select(null); }
}

/* inspector */
function showInspector(a) {
  const el = $('#inspector');
  el.hidden = false;
  $('#inspAvatar').textContent = a.initials;
  $('#inspAvatar').style.background = a.color;
  $('#inspAvatar').style.color = '#0a0c14';
  $('#inspAvatar').style.boxShadow = `0 10px 24px -12px ${a.color}`;
  $('#inspRole').textContent = a.role.toUpperCase();
  $('#inspName').textContent = a.name;
  $('#inspStatus').textContent = a.status[0];
  $('#inspTask').textContent = a.task;
  $('#inspArtifact').innerHTML = `${icon('i-check')}<span>${esc(a.artifact)}</span>`;
  $('#inspDone').textContent = a.done;
  $('#inspTokens').textContent = a.tokens.toFixed(1);
  $('#inspFocus').textContent = `${a.focus}m`;
  $('#inspInput').placeholder = `${a.name}에게 지시…`;
}

/* ---------------------------------------------------------
   11. mission runner
--------------------------------------------------------- */
let runTimers = [];
let runningMission = null;
function stopRun(keepOverlay) {
  runTimers.forEach(t => clearTimeout(t));
  runTimers = [];
  if (!keepOverlay && runningMission) { runningMission = null; }
}

function openRunner(id) {
  const m = MISSIONS.find(x => x.id === id);
  if (!m) return;
  stopRun(true);
  runningMission = m;
  $('#runner').hidden = false;
  $('#runner').dataset.mission = m.id;
  $('#runnerTitle').textContent = m.name;
  $('#runnerDesc').textContent = m.desc;
  $('#runnerIco').innerHTML = icon(m.icon);
  $('#runnerIco').style.color = m.accent;
  $('#runnerIco').style.background = hexA(m.accent, .13);
  $('#runnerLog').innerHTML = `<div class="log-cmd"><span class="prompt">$</span> suho run ${m.id} --agent swarm --depth 5</div>`;
  $('#runnerPct').textContent = '0%';
  $('#runnerStep').textContent = `0 / ${m.steps.length}`;
  $('#runnerTokens').textContent = '0';
  $('#runnerSaved').textContent = '0m';
  $('#runnerCost').textContent = '$0.00';
  $('#runnerStatus').innerHTML = '<i class="dot"></i>실행 중';
  $('#runnerAgain').disabled = true;
  const ring = $('#runnerRing'); if (ring) ring.style.strokeDashoffset = 314.16;
  $('#runner').querySelector('.runner-status .dot')?.style.setProperty('color', 'var(--teal)');

  const total = m.steps.length;
  let i = 0;
  const startAt = Date.now();

  const step = () => {
    if (i >= total) { finishRun(m, startAt); return; }
    const [tag, text] = m.steps[i];
    const line = document.createElement('div');
    line.className = 'log-line' + (i === total - 1 ? ' ok' : (i === 2 ? ' warn' : ''));
    const el = ((Date.now() - startAt) / 1000);
    line.innerHTML = `<span class="log-time">+${el.toFixed(1)}s</span>
      <span class="log-tag">[${tag}]</span><span class="log-txt">${esc(text)}</span>`;
    $('#runnerLog').appendChild(line);
    $('#runnerLog').scrollTop = $('#runnerLog').scrollHeight;
    i++;
    const pct = Math.round((i / total) * 100);
    $('#runnerPct').textContent = pct + '%';
    $('#runnerStep').textContent = `${i} / ${total}`;
    const ring = $('#runnerRing');
    if (ring) ring.style.strokeDashoffset = 314.16 * (1 - i / total);
    $('#runnerTokens').textContent = fmtTokens(Math.round(m.tokens * (i / total)));
    $('#runnerSaved').textContent = Math.round(m.saved * (i / total)) + 'm';
    $('#runnerCost').textContent = '$' + (m.cost * (i / total)).toFixed(2);
    runTimers.push(setTimeout(step, rand(620, 980)));
  };
  runTimers.push(setTimeout(step, 320));
}

function finishRun(m, startAt) {
  const secs = ((Date.now() - startAt) / 1000).toFixed(1);
  $('#runnerStatus').innerHTML = `<i class="dot" style="color:var(--teal)"></i>완료 · ${secs}초 · ${m.name}`;
  $('#runnerPct').textContent = '100%';
  $('#runnerAgain').disabled = false;
  $('#runnerLog').insertAdjacentHTML('beforeend',
    `<div class="log-line ok"><span class="log-tag">SUMMARY</span><span class="log-txt">${m.saved}분 절약 · ${fmtTokens(m.tokens)} tokens · $${m.cost.toFixed(2)}</span></div>`);
  const meta = state.missionMeta[m.id] || {};
  meta.runs = (meta.runs || 0) + 1;
  meta.last = Date.now();
  state.missionMeta[m.id] = meta;
  state.history.unshift({ id: m.id, name: m.name, at: Date.now(), saved: m.saved, tokens: m.tokens });
  state.history = state.history.slice(0, 60);
  save();
  renderMissions(); renderMissionMini(); renderVitals();
  addActivity(`<b>${m.name}</b> 완료 — ${m.saved}분 절약`, m.accent);
  toast(`${m.name} 완료 · ${m.saved}분 절약`, 'i-bolt');
  runningMission = null;
}

/* ---------------------------------------------------------
   12. command palette
--------------------------------------------------------- */
let palIndex = 0, palItems = [];

function paletteCommands() {
  const cmds = [];
  Object.entries(VIEW_META).forEach(([k, v]) => cmds.push({
    group:'Navigate', title:v.label, sub:`${v.title} 화면으로 이동`, icon:'i-arrow', key:'G',
    run: () => setView(k)
  }));
  MISSIONS.forEach(m => cmds.push({
    group:'Missions', title:m.name, sub:`${m.desc}`, icon:m.icon, key:'RUN',
    run: () => openRunner(m.id)
  }));
  AGENTS.forEach(a => cmds.push({
    group:'Agents', title:a.name, sub:`${a.role} · ${a.status[0]}`, icon:'i-pin', key:'@',
    run: () => { setView('campus'); campus.selectById(a.id); }
  }));
  cmds.push(
    { group:'Actions', title:'테마 전환', sub:'Obsidian Dark ↔ Light', icon:'i-sun', key:'⌘J', run:() => applyTheme(state.theme === 'dark' ? 'light' : 'dark') },
    { group:'Actions', title:'집중 타이머 시작/정지', sub:'25분 딥워크 세션', icon:'i-timer', key:'⌘⇧F', run:() => { setView('focus'); startFocus(); } },
    { group:'Actions', title:'30초 스탠드업', sub:'오늘의 핵심 브리핑 생성', icon:'i-spark', key:'S', run:() => { setView('warroom'); standup(); } },
    { group:'Actions', title:'AI 서비스 추가', sub:'구독·토큰 한도 등록', icon:'i-plus', key:'N', run:() => { setView('telemetry'); openService(); } },
    { group:'Actions', title:'JSON 내보내기', sub:'텔레메트리 데이터 저장', icon:'i-arrow-down', key:'', run: exportTelemetry }
  );
  return cmds;
}

function openPalette() {
  $('#palette').hidden = false;
  const input = $('#paletteInput');
  input.value = '';
  palIndex = 0;
  renderPalette('');
  setTimeout(() => input.focus(), 40);
}
function closePalette() { $('#palette').hidden = true; }

function renderPalette(q) {
  const all = paletteCommands();
  const query = q.trim().toLowerCase();
  const filtered = query
    ? all.filter(c => (c.title + ' ' + c.sub + ' ' + c.group).toLowerCase().includes(query))
    : all;
  palItems = filtered.slice(0, 40);
  palIndex = clamp(palIndex, 0, Math.max(0, palItems.length - 1));
  if (!palItems.length) {
    $('#paletteList').innerHTML = `<div class="empty">검색 결과가 없습니다</div>`;
    $('#paletteHint').textContent = 'NO RESULTS';
    return;
  }
  let html = '', lastGroup = '';
  palItems.forEach((c, i) => {
    if (c.group !== lastGroup) {
      html += `<div class="pal-group-label">${c.group}</div>`;
      lastGroup = c.group;
    }
    html += `<div class="pal-item ${i === palIndex ? 'sel' : ''}" data-pal="${i}">
      <span class="p-ico">${icon(c.icon)}</span>
      <span class="p-main"><span class="p-title">${esc(c.title)}</span><span class="p-sub">${esc(c.sub)}</span></span>
      ${c.key ? `<span class="p-key">${c.key}</span>` : ''}
    </div>`;
  });
  $('#paletteList').innerHTML = html;
  $('#paletteHint').textContent = `${palItems.length} RESULTS`;
  const sel = $('.pal-item.sel', $('#paletteList'));
  if (sel) sel.scrollIntoView({ block:'nearest' });
}
function runPaletteItem(i) {
  const c = palItems[i];
  if (!c) return;
  closePalette();
  setTimeout(() => c.run(), 60);
}

/* ---------------------------------------------------------
   13. keyboard + events
--------------------------------------------------------- */
function bindEvents() {
  // nav
  $$('.nav-btn[data-nav]').forEach(b => b.addEventListener('click', () => setView(b.dataset.nav)));
  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]');
    if (v) { setView(v.dataset.view); return; }
    const r = e.target.closest('[data-run]');
    if (r) { openRunner(r.dataset.run); return; }
    const ag = e.target.closest('[data-agent]');
    if (ag) { setView('campus'); campus.selectById(ag.dataset.agent); return; }
    const svc = e.target.closest('[data-svc]');
    if (svc) { openService(svc.dataset.svc); return; }
  });

  // theme
  $('#themeToggle').addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
  $('#railTheme').addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
  $('#railHelp').addEventListener('click', () => { $('#helpModal').hidden = false; });
  $('#helpClose').addEventListener('click', () => { $('#helpModal').hidden = true; });
  $('#helpModal').addEventListener('click', (e) => { if (e.target.id === 'helpModal') $('#helpModal').hidden = true; });

  // palette
  $('#cmdkTrigger').addEventListener('click', openPalette);
  $('#palette').addEventListener('click', (e) => { if (e.target.id === 'palette') closePalette(); });
  $('#paletteInput').addEventListener('input', (e) => { palIndex = 0; renderPalette(e.target.value); });
  $('#paletteList').addEventListener('click', (e) => {
    const it = e.target.closest('[data-pal]');
    if (it) runPaletteItem(Number(it.dataset.pal));
  });

  // runner
  $('#runnerClose').addEventListener('click', () => { stopRun(); $('#runner').hidden = true; });
  $('#runnerStop').addEventListener('click', () => { stopRun(); $('#runner').hidden = true; });
  $('#runner').addEventListener('click', (e) => { if (e.target.id === 'runner') { stopRun(); $('#runner').hidden = true; } });
  $('#runnerAgain').addEventListener('click', () => { const id = $('#runner').dataset.mission; if (id) openRunner(id); });

  // services
  $('#addServiceBtn').addEventListener('click', () => openService());
  $('#serviceClose').addEventListener('click', closeService);
  $('#svcCancel').addEventListener('click', closeService);
  $('#serviceModal').addEventListener('click', (e) => { if (e.target.id === 'serviceModal') closeService(); });
  $('#svcSwatches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    svcColor = b.dataset.color;
    $$('#svcSwatches .swatch').forEach(x => x.classList.toggle('on', x.dataset.color === svcColor));
  });
  $('#serviceForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#svcName').value.trim() || 'New AI';
    const price = Math.max(0, Number($('#svcPrice').value) || 0);
    const quota = Math.max(1, Number($('#svcQuota').value) || 60);
    const used = clamp(Number($('#svcUsed').value) || 0, 0, 100);
    const resetDate = new Date($('#svcReset').value || Date.now() + 7 * 864e5);
    const days = clamp(Math.round((resetDate - new Date()) / 864e5), 0, 60);
    if (editingService) {
      const s = state.services.find(x => x.id === editingService);
      Object.assign(s, { name, price, quota, used, resetDays: days, color: svcColor });
    } else {
      state.services.push({
        id: uid(), name, plan:'CUSTOM', price, quota, used, resetDays: days, color: svcColor,
        spark: Array.from({ length: 14 }, (_, i) => Math.round(used * (0.4 + i / 20)))
      });
    }
    save(); renderTelemetry(); renderTelemetryMini();
    closeService(); toast('AI 서비스가 저장되었습니다', 'i-chart');
  });
  $('#svcDelete').addEventListener('click', () => {
    if (!editingService) return;
    state.services = state.services.filter(s => s.id !== editingService);
    save(); renderTelemetry(); renderTelemetryMini(); closeService();
    toast('서비스를 삭제했습니다', 'i-close');
  });
  $('#exportTelemetry').addEventListener('click', exportTelemetry);

  // war room
  $('#chatForm').addEventListener('submit', (e) => { e.preventDefault(); sendMessage($('#chatInput').value); });
  $('#chatQuick').addEventListener('click', (e) => {
    const b = e.target.closest('.quick-chip');
    if (b) sendMessage(b.textContent);
  });
  $('#standupBtn').addEventListener('click', standup);

  // focus
  $('#focusToggle').addEventListener('click', startFocus);
  $('#focusReset').addEventListener('click', resetFocus);
  $('#miniFocusBtn').addEventListener('click', startFocus);
  $$('.seg-btn[data-focus]').forEach(b => b.addEventListener('click', () => setFocusDuration(Number(b.dataset.focus))));

  // tasks
  $('#taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#taskInput').value.trim();
    if (!v) return;
    state.tasks.push({ id: uid(), text: v, done: false });
    $('#taskInput').value = '';
    save(); renderTasks(); renderFocusMini();
  });
  $('#taskList').addEventListener('click', (e) => {
    const tog = e.target.closest('[data-toggle]');
    if (tog) {
      const t = state.tasks.find(x => x.id === tog.dataset.toggle);
      if (t) { t.done = !t.done; save(); renderTasks(); renderFocusMini(); }
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) { state.tasks = state.tasks.filter(x => x.id !== del.dataset.del); save(); renderTasks(); renderFocusMini(); }
  });

  // campus controls
  $$('.seg-btn[data-speed]').forEach(b => b.addEventListener('click', () => {
    $$('.seg-btn[data-speed]').forEach(x => x.classList.remove('is-active'));
    b.classList.add('is-active');
    campus.setSpeed(Number(b.dataset.speed));
  }));
  $('#campusReset').addEventListener('click', () => campus.resetView());
  $('#inspClose').addEventListener('click', () => campus.select(null));
  $('#inspForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#inspInput').value.trim();
    if (!v || !campus.selected) return;
    const a = AGENT_BY_ID[campus.selected];
    a.status.unshift(v.length > 22 ? v.slice(0, 22) + '…' : v);
    a.status = a.status.slice(0, 4);
    a.task = v;
    const ag = campus.agents.find(x => x.id === a.id);
    ag.bubble = a.status[0]; ag.bubbleUntil = campus.t + 6;
    $('#inspStatus').textContent = a.status[0];
    $('#inspTask').textContent = v;
    $('#inspInput').value = '';
    addActivity(`<b>${a.name}</b>에게 지시 — ${esc(v)}`, a.color);
    toast(`${a.name}에게 지시를 전달했습니다`, 'i-arrow');
  });

  // clear history
  $('#clearHistory').addEventListener('click', () => {
    state.history = []; save(); renderHistory(); renderVitals();
    toast('실행 기록을 비웠습니다', 'i-close');
  });

  // keyboard
  document.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#palette').hidden ? openPalette() : closePalette(); return; }
    if (mod && e.key.toLowerCase() === 'j') { e.preventDefault(); applyTheme(state.theme === 'dark' ? 'light' : 'dark'); return; }
    if (mod && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); startFocus(); return; }
    if (e.key === 'Escape') {
      ['#palette', '#runner', '#serviceModal', '#helpModal'].forEach(sel => { const el = $(sel); if (!el.hidden) { if (sel === '#runner') stopRun(); el.hidden = true; } });
      if (campus && campus.selected) campus.select(null);
      return;
    }
    if (!$('#palette').hidden) {
      if (e.key === 'ArrowDown') { e.preventDefault(); palIndex = Math.min(palIndex + 1, palItems.length - 1); renderPalette($('#paletteInput').value); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); palIndex = Math.max(palIndex - 1, 0); renderPalette($('#paletteInput').value); }
      else if (e.key === 'Enter') { e.preventDefault(); runPaletteItem(palIndex); }
    }
    if (document.activeElement && ['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
    const g = e.key.toLowerCase();
    if (g === 'g') { window.__g = true; setTimeout(() => window.__g = false, 900); return; }
    if (window.__g && '123456'.includes(g)) {
      const keys = ['overview','campus','missions','telemetry','warroom','focus'];
      setView(keys[Number(g) - 1]); window.__g = false;
    }
  });
}

function exportTelemetry() {
  const data = {
    exportedAt: new Date().toISOString(),
    services: state.services,
    total: servicesTotal()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `suho-hq-telemetry-${dayKey()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('텔레메트리를 JSON으로 저장했습니다', 'i-arrow-down');
}

/* ---------------------------------------------------------
   14. boot
--------------------------------------------------------- */
const campus = new Campus($('#campusCanvas'));
window.campus = campus;

function init() {
  applyTheme(state.theme);
  bindEvents();

  // greeting + date
  const d = new Date();
  const kst = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
  const h = kst.getHours();
  const part = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  $('#greeting').textContent = `${part}, 수호.`;
  $('#overviewDate').textContent = new Intl.DateTimeFormat('ko-KR', { month:'long', day:'numeric', weekday:'long' }).format(kst);

  renderVitals(); renderMissionMini(); renderTelemetryMini(); renderFocusMini();
  renderWarroomMini(); renderAgentGrid(); renderActivity(); renderMissions();
  renderTelemetry(); renderRoster(); renderChat(); renderTasks(); renderSessions(); renderFocus();
  $$('.seg-btn[data-focus]').forEach(b => b.classList.toggle('is-active', Number(b.dataset.focus) === Math.round(state.focus.duration / 60)));

  // resume timer
  if (state.focus.endsAt) {
    if (state.focus.endsAt <= Date.now()) completeFocus(); else startTicker();
  }

  // campus legend
  $('#campusLegend').innerHTML = ZONES.map(z => `<button class="leg-chip" data-zone="${z.id}" style="color:${z.color}"><i></i>${z.ko}</button>`).join('');

  updateClock();
  setInterval(updateClock, 1000);

  setTimeout(() => { $('#boot').classList.add('done'); }, 420);
  setTimeout(() => $('#boot').remove(), 1100);
}

document.addEventListener('DOMContentLoaded', init);
})();

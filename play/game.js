/* 신들의 섬, 탐라 — 게임 동작 */
(() => {
'use strict';

/* ---------- 기본 도구 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hasBatchim = w => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const mythById = id => MYTHS.find(m => m.id === id);

/* ---------- 저장 ---------- */
const KEY = 'tamna-play-v1';
let memStore = null;
function load() {
  try { const t = localStorage.getItem(KEY); if (t) return JSON.parse(t); } catch (e) { if (memStore) return JSON.parse(memStore); }
  return null;
}
function save() {
  const t = JSON.stringify(S);
  try { localStorage.setItem(KEY, t); } catch (e) { memStore = t; }
}
const fresh = () => ({ who: '', look: '', name: '', sound: true, progress: {}, timeline: [] });
let S = Object.assign(fresh(), load() || {});
const prog = id => (S.progress[id] ||= { ch: 0, done: false, choices: [], relics: [], field: {}, photos: [], memo: '', epilogue: false });

const nameOf = () => S.name || (S.look === 'girl' ? '순이' : '돌이');
const fill = t => t.replace(/\{이름아\}/g, nameOf() + (hasBatchim(nameOf()) ? '아' : '야')).replace(/\{이름\}/g, nameOf());
const isFamily = () => S.who === '가족';
const lookImg = () => S.look === 'girl' ? 'images/player-girl.webp' : 'images/player-boy.webp';

/* ---------- 화면 전환 ---------- */
function show(name) {
  $$('.screen').forEach(s => s.classList.toggle('on', s.dataset.screen === name));
  document.body.classList.toggle('family', isFamily());
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
function openModal(html, bind) {
  $('#modalBody').innerHTML = html; $('#modal').hidden = false;
  if (bind) bind($('#modalBody'));
  const f = $('#modalBody button'); if (f) f.focus();
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ---------- 소리: 바람 소리와 효과음 ---------- */
const Snd = {
  ctx: null, wind: null,
  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = c.createGain(); g.gain.value = 0;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.05; lfo.connect(lg).connect(g.gain);
    src.connect(lp).connect(g).connect(c.destination); src.start(); lfo.start();
    this.wind = g; this.apply();
  },
  apply() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.wind.gain.setTargetAtTime(S.sound ? 0.09 : 0, this.ctx.currentTime, 0.6);
    $('#btnSound').textContent = S.sound ? '🔊' : '🔇';
  },
  tone(freqs, dur = 0.18, type = 'sine', vol = 0.12) {
    if (!this.ctx || !S.sound) return;
    const c = this.ctx; let t = c.currentTime;
    freqs.forEach(f => {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur); t += dur * 0.7;
    });
  },
  find() { this.tone([880, 1320], 0.16, 'triangle'); },
  make() { this.tone([523, 659, 784, 1046], 0.22, 'triangle', 0.1); },
  bad() { this.tone([220, 180], 0.16, 'square', 0.05); },
  tap() { this.tone([660], 0.06, 'sine', 0.05); }
};

/* ---------- 시간대 (AI 판단 재료) ---------- */
function timeOfDay() {
  const h = new Date().getHours();
  if (h >= 5 && h < 8) return { key: 'dawn', label: '새벽' };
  if (h >= 19 || h < 5) return { key: 'night', label: '밤' };
  return { key: 'day', label: '낮' };
}

/* ---------- 시작 ---------- */
$('#btnStart').addEventListener('click', () => {
  Snd.init();
  if (S.who && S.look) goHome(); else openSetup();
});
$('#btnContinue').hidden = true;

/* ---------- 처음 실행: 누구와, 나는 누구 ---------- */
const WHO_NOTE = {
  '둘이': '둘이 쓰는 여행기를 만들 수 있어요. 끝난 뒤 함께 보는 여행기로 공유해요.',
  '혼자': '혼자서도 충분해요. 내 속도대로 신화를 따라가 보세요.',
  '친구': '친구에게 결과 이미지를 보내 누가 어떤 신을 만났는지 비교해 보세요.',
  '가족': '가족 모드가 켜져요. 글씨가 커지고, 원작 해설이 아이 눈높이로 바뀌고, 엔딩에서 그림책을 볼 수 있어요.'
};
function openSetup() {
  setSeg($('#whoSeg'), S.who); setLook(S.look); $('#nameInput').value = S.name || '';
  checkSetup(); show('setup');
}
function setSeg(seg, val) { $$('button', seg).forEach(b => b.setAttribute('aria-checked', String(b.dataset.who === val))); }
function setLook(val) { $$('.look').forEach(b => b.setAttribute('aria-checked', String(b.dataset.look === val))); }
function checkSetup() {
  const who = $('#whoSeg [aria-checked="true"]')?.dataset.who, look = $('.look[aria-checked="true"]')?.dataset.look;
  $('#whoNote').textContent = who ? WHO_NOTE[who] : '고른 답은 나중에 설정에서 바꿀 수 있어요.';
  $('#btnSetupDone').disabled = !(who && look);
}
$('#whoSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Snd.tap(); setSeg($('#whoSeg'), b.dataset.who); checkSetup(); });
$$('.look').forEach(b => b.addEventListener('click', () => {
  Snd.tap(); setLook(b.dataset.look);
  if (!$('#nameInput').value) $('#nameInput').placeholder = b.dataset.look === 'girl' ? '순이' : '돌이';
  checkSetup();
}));
$('#btnSetupDone').addEventListener('click', () => {
  S.who = $('#whoSeg [aria-checked="true"]').dataset.who;
  S.look = $('.look[aria-checked="true"]').dataset.look;
  S.name = $('#nameInput').value.trim().slice(0, 8);
  save(); goHome();
  if (isFamily()) toast('가족 모드가 켜졌어요');
});

/* ---------- 홈 ---------- */
let curTab = 'game';
function goHome(tab) {
  if (tab) curTab = tab;
  $('#meChip').innerHTML = `<img src="${lookImg()}" alt=""><div><b>${esc(nameOf())}${isFamily() ? '<span class="fam">가족 모드</span>' : ''}</b><small>${esc(S.who)} 여행 · 신물 ${countRelics()}개</small></div>`;
  renderMyths(); renderTrip(); renderBooks(); setTab(curTab);
  Snd.apply(); show('home');
}
function countRelics() { return Object.values(S.progress).reduce((n, p) => n + p.relics.length + Object.keys(p.field).length, 0); }
function setTab(t) {
  curTab = t;
  $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $$('.tab-panel').forEach(p => p.hidden = p.dataset.tab !== t);
}
$('.tabbar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Snd.tap(); setTab(b.dataset.tab); } });
$('#btnSound').addEventListener('click', () => { S.sound = !S.sound; save(); Snd.init(); Snd.apply(); });
$('#btnSettings').addEventListener('click', openSettings);

function renderMyths() {
  $('#mythList').innerHTML = MYTHS.map(m => {
    const p = S.progress[m.id], n = m.chapters.length, done = p?.done, at = p ? (done ? n : p.ch) : 0;
    const status = done ? '다 읽었어요' : at ? `${at + 1}장 이어서` : `${n}장 · 약 ${n * 2}분`;
    return `<button class="myth" type="button" data-id="${m.id}" style="--accent:${m.color}">
      ${done ? '<span class="badge-done">완주</span>' : ''}
      <img src="${m.img}" alt="${esc(m.name)}">
      <div class="m-body"><h3>${esc(m.name)}</h3><p class="sub">${esc(m.sub)}</p><p class="intro">${esc(m.intro)}</p>
      <div class="meta"><div class="prog"><i style="width:${at / n * 100}%"></i></div><span>${status}</span></div></div></button>`;
  }).join('');
}
$('#mythList').addEventListener('click', e => {
  const b = e.target.closest('.myth'); if (!b) return;
  Snd.tap(); const m = mythById(b.dataset.id), p = S.progress[m.id];
  if (p?.done) {
    openModal(`<span class="tagline">완주한 신화</span><h3>${esc(m.name)}</h3><p>이미 끝까지 함께한 신화예요. 다시 해 보면 다른 선택을 고를 수 있어요.</p>
      <div class="row-btns"><button class="btn" data-a="book">여행기 보기</button><button class="btn primary" data-a="again">처음부터 다시</button></div>`, r => {
      r.querySelector('[data-a=book]').onclick = () => { closeModal(); openJournal(m.id); };
      r.querySelector('[data-a=again]').onclick = () => { closeModal(); p.ch = 0; p.choices = []; p.relics = []; p.done = false; save(); startMyth(m.id); };
    });
  } else openIntro(m);
});
function openIntro(m) {
  const p = S.progress[m.id];
  openModal(`<div style="margin:-22px -20px 12px"><img src="${m.img}" alt="" style="width:100%;height:220px;object-fit:cover;object-position:top;border-radius:22px 22px 0 0"></div>
    <span class="tagline">입문 카드</span><h3>${esc(m.name)}</h3><p>${esc(m.intro)}</p>
    <p style="font-size:14px;color:#6a5a3a">장마다 <b>이야기 → 선택 → 과업(얻기·만들기·바치기) → 원작 해설</b> 순서로 진행해요.</p>
    <button class="btn primary big" data-a="go">${p && p.ch ? `${p.ch + 1}장부터 이어서` : '이야기 시작'}</button>`, r => {
    r.querySelector('[data-a=go]').onclick = () => { closeModal(); startMyth(m.id); };
  });
}

/* ---------- 설정 ---------- */
function openSettings() {
  openModal(`<h3>설정</h3>
    <p style="margin:0 0 6px;font-size:14px">누구와 여행하나요?</p>
    <div class="seg" id="setWho">${['둘이', '혼자', '친구', '가족'].map(w => `<button type="button" data-who="${w}" aria-checked="${S.who === w}">${w}</button>`).join('')}</div>
    <p style="margin:14px 0 6px;font-size:14px">이름</p><input type="text" id="setName" maxlength="8" value="${esc(S.name)}" placeholder="${esc(nameOf())}">
    <label class="chk"><input type="checkbox" id="setSound" ${S.sound ? 'checked' : ''}> 바람 소리와 효과음</label>
    <div class="row-btns"><button class="btn" data-a="look">모습 바꾸기</button><button class="btn" data-a="reset">기록 모두 지우기</button></div>
    <button class="btn primary big" data-a="ok">저장</button>`, r => {
    let who = S.who;
    r.querySelector('#setWho').onclick = e => { const b = e.target.closest('button'); if (!b) return; who = b.dataset.who; $$('button', r.querySelector('#setWho')).forEach(x => x.setAttribute('aria-checked', String(x === b))); };
    r.querySelector('[data-a=ok]').onclick = () => { S.who = who; S.name = r.querySelector('#setName').value.trim(); S.sound = r.querySelector('#setSound').checked; save(); closeModal(); goHome(); };
    r.querySelector('[data-a=look]').onclick = () => { closeModal(); openSetup(); };
    r.querySelector('[data-a=reset]').onclick = () => {
      openModal(`<h3>기록을 모두 지울까요?</h3><p>게임 진행, 신물, 사진과 글이 모두 지워지고 되돌릴 수 없어요.</p>
        <div class="row-btns"><button class="btn" data-a="no">그만두기</button><button class="btn primary" data-a="yes">지우기</button></div>`, r2 => {
        r2.querySelector('[data-a=no]').onclick = closeModal;
        r2.querySelector('[data-a=yes]').onclick = () => { S = fresh(); save(); closeModal(); show('start'); };
      });
    };
  });
}

/* ================= 장 진행 ================= */
let P = null;
function startMyth(id) {
  const m = mythById(id), p = prog(id);
  P = { m, p, ci: p.ch };
  document.querySelector('.play').style.setProperty('--accent', m.color);
  $('#sceneBg').style.backgroundImage = `url(${m.img})`;
  const tod = timeOfDay();
  $('#sceneTint').className = 'scene-tint ' + (tod.key === 'day' ? '' : tod.key);
  $('#s-play').classList.toggle('night-on', tod.key === 'night');
  show('play'); runChapter();
}
function chapter() { return P.m.chapters[P.ci]; }
function setTop(stepIdx) {
  const n = P.m.chapters.length;
  $('#chapLabel').innerHTML = `<small>${esc(P.m.name)}</small>${P.ci + 1}장 「${esc(chapter().title)}」`;
  $('#stepDots').innerHTML = P.m.chapters.map((_, i) => `<i class="${i < P.ci ? 'done' : i === P.ci ? 'on' : ''}"></i>`).join('');
}
function panel(html) { const el = $('#playPanel'); el.innerHTML = html; el.scrollTop = 0; return el; }
$('#spots').innerHTML = '';

/* 장면 시차 효과 (3D 신화 맵 대신 손으로 둘러보는 장면) */
const scene = $('#scene');
scene.addEventListener('pointermove', e => {
  const r = scene.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
  $('#sceneBg').style.transform = `scale(1.08) translate(${-x * 22}px, ${-y * 14}px)`;
});
scene.addEventListener('pointerleave', () => { $('#sceneBg').style.transform = ''; });

async function runChapter() {
  setTop(); $('#spots').innerHTML = ''; $('#s-play').classList.remove('explore');
  const ch = chapter();
  for (let i = 0; i < ch.lines.length; i++) await sayLine(ch.lines[i]);
  beat();
}

function sayLine(line) {
  return new Promise(res => {
    const who = line.who, god = who && who !== '' ? who : '';
    const txt = fill(line.text);
    const el = panel(`<div class="dialog" role="button" tabindex="0" aria-label="다음">
      ${god ? `<div class="who"><img src="${P.m.img}" alt="">${esc(god)}</div>` : '<div class="who" style="color:var(--muted)">이야기</div>'}
      <p></p><span class="next">눌러서 계속 ▸</span></div>`);
    const p = $('p', el), d = $('.dialog', el); let i = 0, done = false;
    const tick = setInterval(() => { i++; p.textContent = txt.slice(0, i); if (i >= txt.length) { clearInterval(tick); done = true; } }, 32);
    const go = () => {
      if (!done) { clearInterval(tick); p.textContent = txt; done = true; return; }
      d.removeEventListener('click', go); d.removeEventListener('keydown', key); Snd.tap(); res();
    };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    d.addEventListener('click', go); d.addEventListener('keydown', key); d.focus();
  });
}

/* 선택: 앞의 선택과 시간대를 보고 선택지를 고른다 (AI 선택지 자리) */
function beat() {
  const ch = chapter(), tod = timeOfDay(), last = P.p.choices.filter(c => c.myth !== false).slice(-1)[0];
  const opts = ch.beat.choices.map(c => ({ ...c, text: (tod.key === 'night' && c.night) || (tod.key === 'dawn' && c.dawn) || c.text }));
  // 앞에서 고른 성향의 선택지를 맨 위로 올린다
  if (last) opts.sort((a, b) => (b.style === last.style) - (a.style === last.style));
  const el = panel(`<div class="ai-chip" title="실제 서비스에서는 AI가 이 재료로 선택지를 만듭니다">✨ 선택지를 고른 재료: <b>${last ? `앞 선택 「${STYLE_NAME[last.style]}」` : '첫 선택'}</b> · <b>시간대 ${tod.label}</b> · <b>원작 줄거리</b></div>
    <p class="q">${esc(fill(ch.beat.q))}</p>
    <div class="choices">${opts.map((c, i) => `<button class="choice" type="button" data-i="${i}"><span class="tg">${STYLE_NAME[c.style]}</span>${esc(fill(c.text))}</button>`).join('')}</div>`);
  $$('.choice', el).forEach(b => b.addEventListener('click', async () => {
    const c = opts[+b.dataset.i];
    P.p.choices = P.p.choices.filter(x => x.ch !== P.ci);
    P.p.choices.push({ ch: P.ci, text: fill(c.text), style: c.style });
    save(); Snd.tap();
    const again = last && last.style === c.style ? `이번에도 ${STYLE_NAME[c.style]} 선택이구나. ` : '';
    const speaker = ch.lines.map(l => l.who).filter(Boolean)[0] || P.m.name;
    await sayLine({ who: speaker, text: again + c.react });
    task();
  }));
}

/* 과업: 얻기 → 만들기 → 바치기 */
function taskHead(step) {
  const t = chapter().task;
  return `<div class="task-head"><div class="kind">과업 · ${['얻기', '만들기', '바치기'][step]}</div><p>${esc(t.goal)}</p>
    <div class="task-steps">${['얻기', '만들기', '바치기'].map((s, i) => `<span class="${i < step ? 'done' : i === step ? 'on' : ''}">${i + 1}. ${s}</span>`).join('')}</div></div>`;
}
const spotTop = y => 22 + (y - 60) * 1.3;

function task() {
  const t = chapter().task;
  P.found = []; P.slots = []; P.wrong = 0;
  $('#s-play').classList.add('explore');
  const need = t.recipe.length;
  panel(`${taskHead(0)}<div class="bag-row" id="findRow"><span class="label">장면 속 반짝이는 곳을 눌러 재료를 찾으세요 · 필요한 재료 ${need}개</span></div>
    <div class="row-btns"><button class="btn small" id="btnHint" type="button">원작 구절 힌트</button><button class="btn primary small" id="btnToMake" type="button" disabled>만들러 가기</button></div><div id="hintBox"></div>`);
  $('#spots').innerHTML = t.items.map(it => `<button class="spot" type="button" data-id="${it.id}" aria-label="반짝이는 곳" style="left:${it.x}%;top:${spotTop(it.y)}%"></button>`).join('');
  $$('.spot').forEach(s => s.addEventListener('click', () => findItem(s)));
  $('#btnHint').onclick = () => showHint();
  $('#btnToMake').onclick = make;
}
function showHint() {
  $('#hintBox').innerHTML = `<div class="hint"><b>원작에서는</b>${esc(chapter().task.hint)}</div>`;
}
function findItem(spot) {
  const t = chapter().task, it = t.items.find(i => i.id === spot.dataset.id);
  spot.classList.add('found'); Snd.find();
  // 재료가 보따리로 날아간다
  const r = spot.getBoundingClientRect(), app = $('#app').getBoundingClientRect(), row = $('#findRow').getBoundingClientRect();
  const fly = document.createElement('div'); fly.className = 'fly'; fly.textContent = it.icon;
  fly.style.left = (r.left - app.left + 8) + 'px'; fly.style.top = (r.top - app.top + 6) + 'px';
  $('#app').appendChild(fly);
  requestAnimationFrame(() => { fly.style.transform = `translate(${row.left - r.left + 20 + P.found.length * 78}px, ${row.top - r.top + 14}px) scale(.8)`; fly.style.opacity = '.2'; });
  setTimeout(() => fly.remove(), 820);
  P.found.push(it.id);
  const label = $('#findRow .label');
  $('#findRow').insertAdjacentHTML('beforeend', `<span class="item pop">${it.icon}<small>${esc(it.name)}</small></span>`);
  const got = t.recipe.filter(id => P.found.includes(id)).length;
  label.textContent = got >= t.recipe.length ? '필요한 재료를 모두 찾았어요!' : `찾은 재료 ${P.found.length}개 · 필요한 재료 ${t.recipe.length}개`;
  const eul = it.name + (hasBatchim(it.name) ? '을' : '를');
  toast(it.decoy ? `${eul} 주웠어요. 이번 신물에 쓰일까요?` : `${eul} 찾았어요`);
  $('#btnToMake').disabled = got < t.recipe.length;
}

function make() {
  const t = chapter().task;
  $('#spots').innerHTML = ''; $('#s-play').classList.remove('explore');
  P.slots = []; P.wrong = 0;
  const el = panel(`${taskHead(1)}
    <div class="anvil" id="anvil">${t.recipe.map((_, i) => `${i ? '<span class="plus">+</span>' : ''}<button class="slot" type="button" data-s="${i}" aria-label="빈 칸"></button>`).join('')}</div>
    <div class="bag-row" id="bagRow"><span class="label">재료를 눌러 조합대에 올리세요 (다시 누르면 내려와요)</span>
      ${P.found.map(id => { const it = t.items.find(i => i.id === id); return `<button class="item" type="button" data-id="${id}">${it.icon}<small>${esc(it.name)}</small></button>`; }).join('')}</div>
    <div class="row-btns"><button class="btn small" id="btnHint" type="button">원작 구절 힌트</button><button class="btn primary small" id="btnMake" type="button" disabled>신물 만들기</button></div><div id="hintBox"></div>`);
  const refresh = () => {
    $$('.slot', el).forEach((s, i) => { const id = P.slots[i], it = id && t.items.find(x => x.id === id); s.textContent = it ? it.icon : ''; s.classList.toggle('full', !!it); s.setAttribute('aria-label', it ? it.name : '빈 칸'); });
    $$('#bagRow .item', el).forEach(b => b.classList.toggle('used', P.slots.includes(b.dataset.id)));
    $('#btnMake').disabled = P.slots.filter(Boolean).length < t.recipe.length;
  };
  $$('#bagRow .item', el).forEach(b => b.addEventListener('click', () => {
    Snd.tap(); const id = b.dataset.id, at = P.slots.indexOf(id);
    if (at >= 0) P.slots[at] = null;
    else { const free = [...Array(t.recipe.length).keys()].find(i => !P.slots[i]); if (free === undefined) { toast('조합대가 꽉 찼어요. 칸을 눌러 내려 보세요'); return; } P.slots[free] = id; }
    refresh();
  }));
  $$('.slot', el).forEach(s => s.addEventListener('click', () => { P.slots[+s.dataset.s] = null; refresh(); }));
  $('#btnHint').onclick = showHint;
  $('#btnMake').onclick = () => {
    const ok = t.recipe.every(id => P.slots.includes(id));
    if (!ok) {
      P.wrong++; Snd.bad(); $('#anvil').classList.remove('shake'); void $('#anvil').offsetWidth; $('#anvil').classList.add('shake');
      toast('이 재료로는 신물이 되지 않아요');
      if (P.wrong >= 2) showHint();
      return;
    }
    Snd.make(); offer();
  };
}

function offer() {
  const t = chapter().task;
  const burst = document.createElement('div'); burst.className = 'burst'; $('#app').appendChild(burst); setTimeout(() => burst.remove(), 1300);
  const el = panel(`${taskHead(2)}<div class="relic-show">
    <span class="relic-icon" aria-hidden="true">${t.relic.icon}</span>
    <h3>신물 「${esc(t.relic.name)}」</h3>
    <p ${t.made ? 'class="sad"' : ''}>${esc(t.made || t.relic.desc)}</p>
    <button class="btn primary big" id="btnOffer" type="button">신물 바치기</button></div>`);
  if (!P.p.relics.find(r => r.name === t.relic.name)) P.p.relics.push({ ...t.relic, ch: P.ci });
  save();
  $('#btnOffer').onclick = async () => {
    const f = document.createElement('div'); f.className = 'offer-fly'; f.textContent = t.relic.icon; $('#app').appendChild(f);
    requestAnimationFrame(() => { f.style.transform = 'translate(-50%, -260%) scale(.4)'; f.style.opacity = '0'; });
    Snd.make(); setTimeout(() => f.remove(), 1250);
    panel(`<div class="dialog"><div class="who" style="color:var(--muted)">이야기</div><p>${esc(t.offer)}</p></div>`);
    await sleep(1700);
    commentary();
  };
}

/* 원작 해설 카드 */
function commentary() {
  const ch = chapter(), c = ch.card;
  openModal(`<span class="tagline">${P.ci + 1}장 원작 해설</span><h3>원작 신화에서는 이렇게 전해져요</h3>
    <p>${esc(isFamily() ? c.easy : c.text)}</p>
    ${isFamily() ? `<details style="margin-bottom:10px;font-size:14px"><summary>어른용 설명 보기</summary><p style="font-size:14px;margin-top:8px">${esc(c.text)}</p></details>` : ''}
    <p class="src">출처: ${esc(c.source)}</p>
    <button class="btn primary big" data-a="next">${P.ci + 1 < P.m.chapters.length ? '다음 장으로' : '엔딩 보기'}</button>`, r => {
    r.querySelector('[data-a=next]').onclick = () => {
      closeModal();
      P.ci++; P.p.ch = Math.min(P.ci, P.m.chapters.length - 1);
      if (P.ci >= P.m.chapters.length) { P.p.done = true; P.p.ch = 0; save(); ending(); }
      else { save(); runChapter(); }
    };
  });
}

$('#btnQuit').addEventListener('click', () => {
  openModal(`<h3>그만하고 나갈까요?</h3><p>${P.ci + 1}장은 처음부터 다시 하게 돼요. 앞에서 끝낸 장과 신물은 그대로 남아요.</p>
    <div class="row-btns"><button class="btn" data-a="no">계속하기</button><button class="btn primary" data-a="yes">나가기</button></div>`, r => {
    r.querySelector('[data-a=no]').onclick = closeModal;
    r.querySelector('[data-a=yes]').onclick = () => { closeModal(); goHome('game'); };
  });
});
$('#btnBag').addEventListener('click', () => openBag(P.m.id));

function openBag(id) {
  const m = mythById(id), p = prog(id);
  openModal(`<span class="tagline">신물 보따리</span><h3>${esc(m.name)}</h3>
    ${p.relics.length ? '' : '<p>아직 만든 신물이 없어요. 과업을 끝내면 여기에 쌓여요.</p>'}
    <div class="bundle" style="--line:rgba(42,36,24,.2)">${bundleCells(m, p, true)}</div>
    <button class="btn big" data-a="ok" style="margin-top:14px">닫기</button>`, r => { r.querySelector('[data-a=ok]').onclick = closeModal; });
}
function bundleCells(m, p, light) {
  const made = p.relics.map(r => `<div class="cell"><div>${r.icon}<small${light ? ' style="color:#5a4a2a"' : ''}>${esc(r.name)}</small></div></div>`);
  const card = p.done ? [`<div class="cell"><div><img src="${m.img}" alt="" style="width:44px;height:44px;border-radius:10px;object-fit:cover;object-position:top;margin:0 auto"><small${light ? ' style="color:#5a4a2a"' : ''}>신 카드 · ${esc(m.name)}</small></div></div>`] : [];
  const field = m.places.map(pl => p.field[pl.id]
    ? `<div class="cell field"><div>${pl.relic.icon}<small${light ? ' style="color:#2f6a52"' : ''}>${esc(pl.relic.name)}</small></div></div>`
    : `<div class="cell blank"><div>?<small${light ? ' style="color:#8a6a1a"' : ''}>${esc(pl.name)}에서만</small></div></div>`);
  return [...made, ...card, ...field].join('');
}

/* ---------- 엔딩과 보따리 ---------- */
function playStyle(p) {
  const n = {}; p.choices.forEach(c => n[c.style] = (n[c.style] || 0) + 1);
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'kind';
  return { brave: '용감한 탐험가', kind: '다정한 길동무', curious: '호기심 많은 이야기꾼' }[top];
}
function ending() {
  const m = P.m, p = P.p;
  Snd.make();
  $('#endingBody').innerHTML = `
    <div class="end-hero" style="background-image:url(${m.img})"><div class="t"><small>${esc(m.name)} · 완주</small><h2>신화 하나를 끝까지 걸었어요</h2></div></div>
    <p class="end-text">${esc(m.ending)}</p>
    <span class="type-tag">${esc(nameOf())}의 길: ${playStyle(p)}</span>
    <h3 class="sec-title">내가 고른 선택</h3>
    <div class="chosen">${p.choices.slice().sort((a, b) => a.ch - b.ch).map(c => `<div><small>${c.ch + 1}장 「${esc(m.chapters[c.ch].title)}」</small>${esc(c.text)}</div>`).join('')}</div>
    <h3 class="sec-title">신물 보따리</h3>
    <div class="bundle">${bundleCells(m, p)}</div>
    <p class="note">점선 칸은 <b>현장에서만 얻는 신물</b>이에요. 아래 장소에 직접 가면 채울 수 있어요.</p>
    <h3 class="sec-title">이 신화의 실제 장소</h3>
    <div class="jeju-map">${jejuSVG(m.places.map(pl => ({ ...pl, got: !!p.field[pl.id] })))}</div>
    <div class="end-actions">
      ${isFamily() ? '<button class="btn primary big" data-a="picture">📖 그림책으로 보기</button>' : ''}
      <button class="btn ${isFamily() ? '' : 'primary'} big" data-a="share">결과 이미지 만들기</button>
      <button class="btn big" data-a="trip">제주 여행 지도에서 보기</button>
      <button class="btn ghost big" data-a="home">다른 신 만나러 가기</button>
    </div>`;
  const r = $('#endingBody');
  r.querySelector('[data-a=share]').onclick = () => shareImage(m.id);
  r.querySelector('[data-a=trip]').onclick = () => goHome('trip');
  r.querySelector('[data-a=home]').onclick = () => goHome('game');
  r.querySelector('[data-a=picture]')?.addEventListener('click', () => pictureBook(m.id));
  r.scrollTop = 0; show('ending');
}

/* ---------- 제주 지도 ---------- */
const JEJU_PATH = 'M18,108 C12,84 40,62 84,52 C130,40 200,34 262,40 C318,46 362,60 384,82 C398,96 396,118 380,132 C352,152 300,166 236,172 C170,178 104,176 60,162 C34,152 22,126 18,108 Z';
function lonlatToXY(lat, lng) { return [10 + (lng - 126.14) / 0.84 * 380, 14 + (33.57 - lat) / 0.38 * 164]; }
/* 이름표가 서로, 그리고 다른 점과 겹치지 않는 자리를 고른다 (위 → 아래 → 오른쪽 → 왼쪽) */
function placeLabels(pins) {
  const pts = pins.map(pl => { const [x, y] = lonlatToXY(pl.lat, pl.lng); return { pl, x, y }; });
  const boxes = pts.map(p => ({ x1: p.x - 6, y1: p.y - 6, x2: p.x + 6, y2: p.y + 6 }));
  const hit = b => boxes.some(o => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
  return pts.map(p => {
    const w = p.pl.name.length * 10 + 4, h = 12;
    const tries = [
      { lx: p.x, ly: p.y - 10, anchor: 'middle', b: { x1: p.x - w / 2, y1: p.y - 20, x2: p.x + w / 2, y2: p.y - 8 } },
      { lx: p.x, ly: p.y + 18, anchor: 'middle', b: { x1: p.x - w / 2, y1: p.y + 8, x2: p.x + w / 2, y2: p.y + 20 } },
      { lx: p.x + 9, ly: p.y + 4, anchor: 'start', b: { x1: p.x + 8, y1: p.y - 6, x2: p.x + 8 + w, y2: p.y + 6 } },
      { lx: p.x - 9, ly: p.y + 4, anchor: 'end', b: { x1: p.x - 8 - w, y1: p.y - 6, x2: p.x - 8, y2: p.y + 6 } }
    ];
    const pick = tries.find(t => !hit(t.b)) || tries[0];
    boxes.push(pick.b);
    return { ...p, ...pick, h };
  });
}
function jejuSVG(pins) {
  return `<svg viewBox="0 0 400 200" role="img" aria-label="제주 지도">
    <path d="${JEJU_PATH}" fill="#2c4636" stroke="#4e7a62" stroke-width="1.5"/>
    <path d="M186,104 L200,86 Q205,81 210,86 L224,104 Z" fill="#3f6450"/>
    <text x="205" y="118" text-anchor="middle" font-size="9" fill="#9fbfae">한라산</text>
    ${placeLabels(pins).map(({ pl, x, y, lx, ly, anchor }) => `<g class="pin ${pl.got ? 'got' : ''}" data-id="${pl.id}">
      <circle class="ring" cx="${x}" cy="${y}" r="6"/><circle cx="${x}" cy="${y}" r="5" fill="${pl.got ? '#7fd6b0' : '#e8b84a'}" stroke="#0b2233" stroke-width="1.5"/>
      <text x="${lx}" y="${ly}" text-anchor="${anchor}" font-size="10" font-weight="700" fill="#f5f1e6" style="paint-order:stroke;stroke:#0b2233;stroke-width:3px">${esc(pl.name)}</text></g>`).join('')}
  </svg>`;
}

/* ---------- 여행 중: 현장 신물 ---------- */
function openPlaces() {
  const out = [];
  MYTHS.forEach(m => { const p = S.progress[m.id]; if (p?.done) m.places.forEach(pl => out.push({ m, p, pl })); });
  return out;
}
function renderTrip() {
  const list = openPlaces();
  $('#jejuMap').innerHTML = jejuSVG(list.map(({ p, pl }) => ({ ...pl, got: !!p.field[pl.id] })));
  $('#placeList').innerHTML = list.length ? list.map(({ m, p, pl }) => {
    const got = p.field[pl.id];
    return `<div class="place ${got ? 'got' : ''}"><div class="ic">${got ? pl.relic.icon : '?'}</div><div>
      <h4>${esc(pl.name)} <small style="color:var(--muted);font-weight:500">· ${esc(m.name)}</small></h4>
      <p>${got ? `「${esc(pl.relic.name)}」을 얻었어요 · ${esc(got.time)}` : `현장 신물 「${esc(pl.relic.name)}」이 기다려요`}</p>
      ${got ? `<div class="acts"><button class="btn small" data-card="${m.id}|${pl.id}">현장 해설 카드</button></div>` : `<div class="acts"><button class="btn primary small" data-gps="${m.id}|${pl.id}">📍 위치 인증</button><button class="btn small" data-demo="${m.id}|${pl.id}">시연: 도착한 걸로 하기</button></div>`}
    </div></div>`;
  }).join('') : '<div class="empty">아직 열린 장소가 없어요.<br>신화 게임을 하나 끝내면 그 신화의 실제 장소가 여기에 나타나요.</div>';
}
$('#placeList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const [mid, pid] = (b.dataset.gps || b.dataset.demo || b.dataset.card).split('|');
  const m = mythById(mid), pl = m.places.find(x => x.id === pid);
  if (b.dataset.card) return fieldCard(m, pl, false);
  if (b.dataset.demo) return getField(m, pl, '시연');
  if (!navigator.geolocation) return toast('이 기기에서는 위치를 확인할 수 없어요');
  toast('위치를 확인하는 중…');
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude: la, longitude: lo } = pos.coords;
    const inJeju = la > 33.1 && la < 33.6 && lo > 126.1 && lo < 127.0;
    const km = distKm(la, lo, pl.lat, pl.lng);
    if ((pl.anyJeju && inJeju) || km < 1.5) getField(m, pl, 'GPS');
    else toast(`${pl.name}까지 약 ${km < 100 ? km.toFixed(1) : Math.round(km)}km 남았어요`);
  }, () => toast('위치 권한이 없어서 확인하지 못했어요'), { enableHighAccuracy: true, timeout: 10000 });
});
function distKm(a, b, c, d) {
  const R = 6371, r = x => x * Math.PI / 180, dl = r(c - a), dn = r(d - b);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function nowLabel() { const d = new Date(); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function getField(m, pl, how) {
  const p = prog(m.id);
  p.field[pl.id] = { time: nowLabel(), how };
  S.timeline.push({ time: nowLabel(), place: pl.name, myth: m.id });
  save(); Snd.make(); renderTrip(); renderBooks();
  fieldCard(m, pl, true);
}
function fieldCard(m, pl, isNew) {
  const p = prog(m.id), all = m.places.every(x => p.field[x.id]);
  openModal(`<span class="tagline">${isNew ? '현장 신물 획득' : '현장 해설 카드'}</span>
    <div class="big-ic">${pl.relic.icon}</div><h3 style="text-align:center">「${esc(pl.relic.name)}」</h3>
    <p>${esc(pl.field)}</p>
    ${isNew && all ? '<p style="color:#2f6a52;font-weight:700">보따리의 빈칸을 모두 채웠어요! 나의 여행기에서 후일담 장이 열려요.</p>' : ''}
    <div class="row-btns">${isNew && all ? '<button class="btn primary" data-a="epi">후일담 장 열기</button>' : ''}<button class="btn ${isNew && all ? '' : 'primary'}" data-a="ok">확인</button></div>`, r => {
    r.querySelector('[data-a=ok]').onclick = () => { closeModal(); goHome(curTab); };
    r.querySelector('[data-a=epi]')?.addEventListener('click', () => { closeModal(); openJournal(m.id); });
  });
}

/* ---------- 여행 후: 나의 탐라 여행기 ---------- */
function renderBooks() {
  const done = MYTHS.filter(m => S.progress[m.id]?.done);
  $('#bookList').innerHTML = done.length ? done.map(m => {
    const p = S.progress[m.id], f = Object.keys(p.field).length, all = f === m.places.length;
    return `<button class="book" type="button" data-id="${m.id}"><img src="${m.img}" alt=""><div><h4>${esc(m.name)}</h4>
      <p>신물 ${p.relics.length}개 · 현장 신물 ${f}/${m.places.length} · 사진 ${p.photos.length}장</p>
      <p style="color:${all ? 'var(--leaf)' : 'var(--gold)'}">${all ? (p.epilogue ? '후일담까지 완성' : '후일담 장이 열렸어요') : '현장 신물을 모으면 후일담이 열려요'}</p></div><span>›</span></button>`;
  }).join('') : '<div class="empty">아직 여행기가 비어 있어요.<br>신화 게임을 끝내면 여행기 첫 장이 생겨요.</div>';
}
$('#bookList').addEventListener('click', e => { const b = e.target.closest('.book'); if (b) { Snd.tap(); openJournal(b.dataset.id); } });
$('#btnJournalBack').addEventListener('click', () => goHome('book'));

function openJournal(id) {
  const m = mythById(id), p = prog(id), all = m.places.every(x => p.field[x.id]);
  const tl = S.timeline.filter(t => t.myth === id);
  $('#journalTitle').textContent = `${m.name} 여행기`;
  $('#journalBody').innerHTML = `
    <div class="cover"><div class="pair"><img src="${lookImg()}" alt="나"><img src="${m.img}" alt="${esc(m.name)}"></div>
      <h2>${esc(nameOf())}의 탐라 여행기</h2><p>${esc(S.who)} 여행 · ${esc(m.name)} · ${playStyle(p)}</p></div>

    <h3 class="sec-title">여행 전 · 게임 속 이야기</h3>
    ${m.chapters.map((c, i) => { const ch = p.choices.find(x => x.ch === i); return `<div class="entry"><h4>${i + 1}장 「${esc(c.title)}」</h4><p class="mine">나의 선택: ${esc(ch ? ch.text : '—')}</p><p>${esc(isFamily() ? c.card.easy : c.card.text)}</p></div>`; }).join('')}

    <h3 class="sec-title">여행 중 · 타임라인</h3>
    ${tl.length ? tl.map(t => `<div class="entry"><h4>📍 ${esc(t.place)}</h4><p>${esc(t.time)}</p></div>`).join('') : '<div class="empty">아직 다녀온 장소가 없어요. 제주 여행 탭에서 위치를 인증해 보세요.</div>'}

    <h3 class="sec-title">사진과 글</h3>
    <div class="photos">${p.photos.map((ph, i) => `<img src="${ph}" alt="여행 사진 ${i + 1}">`).join('')}
      ${p.photos.length < 6 ? '<label>＋<br>사진 올리기<input type="file" accept="image/*" id="photoIn"></label>' : ''}</div>
    <textarea class="memo" id="memo" placeholder="이 장소에서 느낀 것을 짧게 남겨 보세요" style="margin-top:8px">${esc(p.memo)}</textarea>

    <h3 class="sec-title">여행 후 · 후일담 장</h3>
    ${all ? (p.epilogue ? `<div class="epi">${esc(epilogueText(m, p))}</div>` : '<button class="btn primary big" id="btnEpi">✨ 후일담 장 열기</button>')
      : `<div class="empty">현장 신물 ${Object.keys(p.field).length}/${m.places.length}개<br>${m.places.filter(x => !p.field[x.id]).map(x => esc(x.name)).join(', ')}에 가면 빈칸이 채워져요.</div>`}

    <div class="end-actions">
      ${isFamily() ? '<button class="btn big" data-a="picture">📖 그림책으로 보기</button>' : ''}
      <button class="btn primary big" data-a="share">${S.who === '둘이' || S.who === '친구' ? '함께 간 사람에게 공유하기' : '여행기 공유하기'}</button>
    </div>`;
  const r = $('#journalBody');
  $('#memo').addEventListener('input', e => { p.memo = e.target.value.slice(0, 500); save(); });
  $('#photoIn')?.addEventListener('change', e => addPhoto(e.target.files[0], id));
  $('#btnEpi')?.addEventListener('click', () => { p.epilogue = true; save(); Snd.make(); openModal(`<span class="tagline">후일담 장</span><h3>${esc(m.name)}, 그 뒤의 이야기</h3><p>${esc(epilogueText(m, p))}</p><button class="btn primary big" data-a="ok">여행기에 넣기</button>`, x => { x.querySelector('[data-a=ok]').onclick = () => { closeModal(); openJournal(id); }; }); });
  r.querySelector('[data-a=share]').onclick = () => shareImage(id);
  r.querySelector('[data-a=picture]')?.addEventListener('click', () => pictureBook(id));
  r.scrollTop = 0; show('journal');
}
function epilogueText(m, p) {
  const visited = m.places.filter(x => p.field[x.id]).map(x => `${x.name}(${p.field[x.id].time})`).join(', ');
  return `${fill(m.epilogue)} — ${nameOf()}${hasBatchim(nameOf()) ? '이' : '가'} 다녀온 곳: ${visited}.`;
}
function addPhoto(file, id) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const p = prog(id); p.photos.push(c.toDataURL('image/jpeg', .72)); save(); openJournal(id); toast('사진을 여행기에 넣었어요');
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
}

/* ---------- SNS 결과 이미지 ---------- */
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function shareImage(id) {
  const m = mythById(id), p = prog(id);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
  g.fillStyle = '#0b2233'; g.fillRect(0, 0, 1080, 1350);
  try {
    // 신 그림은 정사각형: 위쪽 1080×1080에 그리고, 그림 아래 이름 글씨는 글 띠가 덮는다
    const im = await loadImg(m.img), s = Math.max(1080 / im.width, 1080 / im.height);
    g.drawImage(im, (1080 - im.width * s) / 2, 0, im.width * s, im.height * s);
  } catch (e) { /* 그림을 못 불러와도 글은 그린다 */ }
  const grd = g.createLinearGradient(0, 760, 0, 880); grd.addColorStop(0, 'rgba(11,34,51,0)'); grd.addColorStop(1, '#0b2233'); g.fillStyle = grd; g.fillRect(0, 760, 1080, 120);
  g.fillStyle = '#0b2233'; g.fillRect(0, 880, 1080, 470);
  try {
    const me = await loadImg(lookImg());
    g.save(); g.beginPath(); g.arc(940, 1000, 100, 0, Math.PI * 2); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.clip(); g.drawImage(me, 840, 900, 200, 200); g.restore();
    g.lineWidth = 8; g.strokeStyle = '#e8b84a'; g.beginPath(); g.arc(940, 1000, 100, 0, Math.PI * 2); g.stroke();
  } catch (e) { /* 내 그림이 없어도 계속 */ }
  g.fillStyle = 'rgba(11,34,51,.75)'; g.fillRect(40, 40, 330, 70);
  g.fillStyle = '#e8b84a'; g.font = '700 34px "Malgun Gothic", sans-serif'; g.fillText('신들의 섬, 탐라', 66, 88);
  g.fillStyle = '#f5f1e6'; g.font = '800 76px "Malgun Gothic", sans-serif'; g.fillText(m.name, 70, 960);
  g.font = '600 40px "Malgun Gothic", sans-serif'; g.fillStyle = '#f6d98a'; g.fillText(`${nameOf()}의 길 · ${playStyle(p)}`, 70, 1030);
  g.font = '60px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  const icons = [...p.relics.map(r => r.icon), ...m.places.map(pl => p.field[pl.id] ? pl.relic.icon : '❔')];
  icons.forEach((ic, i) => g.fillText(ic, 70 + i * 92, 1135));
  g.font = '500 32px "Malgun Gothic", sans-serif'; g.fillStyle = '#c9d3cc';
  g.fillText(`신물 ${p.relics.length}개 · 현장 신물 ${Object.keys(p.field).length}/${m.places.length}`, 70, 1210);
  g.fillText('제주 신화 여행 게임에서 만든 나의 여행기', 70, 1290);
  let url = '';
  try { url = c.toDataURL('image/png'); } catch (e) { toast('이 환경에서는 이미지를 만들 수 없어요 (웹 주소로 열어 주세요)'); return; }
  const canShare = navigator.canShare && navigator.share;
  openModal(`<span class="tagline">결과 이미지</span><h3>${esc(m.name)} 여행 카드</h3><div class="share-out"><img src="${url}" alt="결과 이미지"></div>
    <div class="row-btns">${canShare ? '<button class="btn primary" data-a="sys">공유하기</button>' : ''}<a class="btn ${canShare ? '' : 'primary'}" style="text-align:center;text-decoration:none;color:inherit" download="tamna-${m.id}.png" href="${url}">이미지 저장</a><button class="btn" data-a="ok">닫기</button></div>`, r => {
    r.querySelector('[data-a=ok]').onclick = closeModal;
    r.querySelector('[data-a=sys]')?.addEventListener('click', async () => {
      try { const blob = await (await fetch(url)).blob(); const file = new File([blob], `tamna-${m.id}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: '신들의 섬, 탐라', text: `${m.name} 신화를 끝까지 걸었어요` });
        else await navigator.share({ title: '신들의 섬, 탐라', text: `${m.name} 신화를 끝까지 걸었어요`, url: location.href });
      } catch (e) { /* 공유 창을 닫은 경우 */ }
    });
  });
}

/* ---------- 가족 모드: 그림책 ---------- */
function pictureBook(id) {
  const m = mythById(id), p = prog(id);
  const pages = [
    { title: `${m.name} 이야기`, text: m.intro, mine: `주인공: ${nameOf()}` },
    ...m.chapters.map((c, i) => ({ title: `${i + 1}. ${c.title}`, text: c.card.easy, mine: (p.choices.find(x => x.ch === i) || {}).text })),
    { title: '끝', text: m.ending, mine: `${nameOf()}의 길: ${playStyle(p)}` }
  ];
  let i = 0;
  const box = document.createElement('div'); box.className = 'picture'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '그림책');
  const draw = () => {
    const pg = pages[i];
    box.innerHTML = `<div class="pg"><img src="${i === pages.length - 1 ? lookImg() : m.img}" alt=""><h3>${esc(pg.title)}</h3><p>${esc(pg.text)}</p>${pg.mine ? `<p class="mine">✦ ${esc(pg.mine)}</p>` : ''}</div>
      <div class="nav"><button class="btn" data-a="prev" ${i ? '' : 'disabled'}>◀ 앞으로</button><span style="align-self:center;font-weight:700">${i + 1}/${pages.length}</span><button class="btn" data-a="next">${i < pages.length - 1 ? '다음 ▶' : '닫기'}</button></div>`;
    box.querySelector('[data-a=prev]').onclick = () => { i--; draw(); };
    box.querySelector('[data-a=next]').onclick = () => { if (i < pages.length - 1) { i++; draw(); } else box.remove(); };
  };
  draw(); document.body.appendChild(box);
}

/* ---------- 첫 화면 ---------- */
if (S.who && S.look) { $('#btnStart').textContent = `${nameOf()}(으)로 이어서 하기`; }
show('start');
})();

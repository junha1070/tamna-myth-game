/* 신들의 섬, 탐라 — 게임 동작 */
(() => {
'use strict';

/* ================= 기본 도구 ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const itemImg = p => `<img class="itm" src="assets/ic/item_${p.id}.webp" alt="" draggable="false">`;
const hasBatchim = w => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const eulReul = w => w + (hasBatchim(w) ? '을' : '를');
const godById = id => GODS.find(g => g.id === id);
const today = (d = new Date()) => `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ================= 저장: 설정·진행·아이템은 localStorage ================= */
const KEY = 'tamna-v2';
let S = { hero: '', nick: '', done: {}, items: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 처음 실행 */ }
const save = (sync = true) => {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ }
  if (sync && typeof Auth !== 'undefined') Auth.push();   // 로그인 중이면 서버에도 저장 (js/auth.js)
};
const heroKey = () => (S.hero === 'girl' ? 'girl' : 'boy');

/* 대사 속 닉네임과 조사 */
function fill(t) {
  const n = S.nick, b = hasBatchim(n);
  return t.replace(/\{닉\}\{가\}/g, n + (b ? '이' : '가'))
    .replace(/\{닉\}\{와\}/g, n + (b ? '과' : '와'))
    .replace(/\{닉\}\{은\}/g, n + (b ? '은' : '는'))
    .replace(/\{닉\}\{을\}/g, n + (b ? '을' : '를'))
    .replace(/\{닉아\}/g, n + (b ? '아' : '야'))
    .replace(/\{닉\}/g, n);
}

/* ================= 사진: IndexedDB ================= */
const DB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('tamna-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('photos', mode), st = t.objectStore('photos'), out = fn(st);
      t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error);
    });
  },
  add(rec) { return this.tx('readwrite', st => st.add(rec)); },
  all() { return this.tx('readonly', st => st.getAll()); },
  del(id) { return this.tx('readwrite', st => st.delete(id)); }
};

/* ================= 화면 전환 ================= */
let cur = 'main', mapBgm = 'bgm_title';
function go(name) {
  if (cur === 'travel' && name !== 'travel') { Travel.stop(); if (typeof Fairy !== 'undefined') Fairy.close(); }
  cur = name;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name));
  if (name === 'hero') openHero();
  if (name === 'nick') openNick();
  if (name === 'cards') renderCards();
  if (name === 'travel') Travel.start();
  Bgm.play({ main: 'bgm_title', auth: 'bgm_title', hero: 'bgm_title', nick: 'bgm_title', cards: 'bgm_title', map: mapBgm, task: mapBgm, ending: 'bgm_ending', travel: 'bgm_travel', records: 'bgm_travel' }[name] || 'bgm_story');
  if (name === 'records') Records.open();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) { Snd.init(); go(b.dataset.go); }
});
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2000);
}
function modal(html, bind) { $('#modalBody').innerHTML = html; $('#modal').hidden = false; bind && bind($('#modalBody')); }
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

/* ================= 효과음 ================= */
const Snd = {
  ctx: null,
  init() { if (!this.ctx) try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* 소리 없음 */ } },
  tone(fs, d = .14, type = 'triangle', v = .12) {
    if (!this.ctx) return; const c = this.ctx; if (c.state === 'suspended') c.resume(); let t = c.currentTime;
    fs.forEach(f => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d); t += d * .7; });
  },
  noise(d, v, f) {
    if (!this.ctx) return; const c = this.ctx; if (c.state === 'suspended') c.resume();
    const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3);
    const s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f;
    s.buffer = b; g.gain.value = v; s.connect(fl).connect(g).connect(c.destination); s.start();
  },
  pick() { this.tone([880, 1320]); },
  done() { this.tone([523, 659, 784, 1046], .2); },
  tap() { this.tone([660], .05, 'sine', .04); },
  drum() { this.tone([90], .18, 'sine', .25); },
  shutter() { this.noise(.06, .5, 3000); setTimeout(() => this.noise(.09, .4, 1800), 90); }
};

/* 캐릭터를 상자에 넣기 */
function putRig(box, key, opt) { box.innerHTML = ''; const r = Rig.create(key, opt); box.appendChild(r.el); return r; }

/* ================= 2-1. 주인공 선택 ================= */
const heroRigs = {};
$$('.hero').forEach(b => { heroRigs[b.dataset.hero] = putRig($('.hero-fig', b), b.dataset.hero, { cls: 'fill' }); });
function openHero() {
  $$('.hero').forEach(b => {
    const on = b.dataset.hero === S.hero, r = heroRigs[b.dataset.hero];
    b.setAttribute('aria-checked', String(on));
    r.pose(on ? 'wave' : 'idle').expr(on ? 'happy' : 'smile').look(on ? 'pointer' : 'idle');
  });
  $('#btnHeroNext').disabled = !S.hero;
}
$$('.hero').forEach(b => b.addEventListener('click', () => { Snd.tap(); S.hero = b.dataset.hero; save(); openHero(); }));
$('#btnHeroNext').addEventListener('click', () => go('nick'));

/* ================= 2-2. 닉네임 ================= */
function openNick() { putRig($('#nickFig'), heroKey(), { cls: 'fill', expr: 'happy' }).look('pointer'); $('#nickInput').value = S.nick; checkNick(); }
function checkNick() {
  const v = $('#nickInput').value.trim();
  $('#btnNickStart').disabled = !v;
  $('#nickNote').textContent = v ? `${v.length}/10자` : '닉네임을 적어야 시작할 수 있어요.';
}
$('#nickInput').addEventListener('input', checkNick);
$('#nickInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#btnNickStart').disabled) $('#btnNickStart').click(); });
$('#btnNickStart').addEventListener('click', () => { S.nick = $('#nickInput').value.trim().slice(0, 10); if (!S.nick) return; save(); go('cards'); });

/* ================= 2-3. 신 카드 선택 ================= */
function renderCards() {
  $('#cards').innerHTML = GODS.map(g => `<button class="card" type="button" data-id="${g.id}" style="--accent:${g.color}">
    ${S.done[g.id] ? '<span class="done">✓ 완료</span>' : ''}
    <div class="c-fig"></div>
    <div class="c-body"><h3>${esc(g.name)}</h3><p>${esc(g.intro)}</p></div></button>`).join('');
  $$('#cards .card').forEach(c => putRig($('.c-fig', c), c.dataset.id, { cls: 'fill' }).look('pointer'));
}
$('#cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) { Snd.tap(); Game.start(c.dataset.id); } });

/* ================= 2-4 ~ 2-6. 게임 맵 =================
   신과 대화하는 곳. 과업을 받으면 맵에서 도구를 얻고(보관하기/버리기), 표지판을 탭해 과업 장소로 이동한다.
   과업 진행은 js/tasks.js에 있다. */
const Game = (() => {
  const map = $('#map'), meEl = $('#meActor'), godEl = $('#godActor'), talkBtn = $('#btnTalk');
  let G = null, pos = { x: 50, y: 85 }, target = null, pressing = false, raf = 0, last = 0, busy = false;
  let stage = 'meet', n = 0, task = null, me = null, god = null, dustT = 0, giver = null, sign = null;
  const GIVER_AT = { x: 22, y: 64 }, SIGN_AT = { x: 78, y: 62 };

  const scale = () => Math.max(.5, Math.min(.8, map.clientHeight / 1150));
  function setActor(el, rig) {
    const box = $('.fig', el); box.innerHTML = ''; box.appendChild(rig.el);
    el.style.transform = `translate(-50%, ${-rig.footFrac * 100}%)`;
  }
  const headOf = el => () => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .25 }; };

  function start(id) {
    G = godById(id); stage = 'meet'; n = 0; task = null; busy = false;
    clearTaskMarks(); Tasks.abort();
    map.style.setProperty('--accent', G.color); $('#s-map').style.setProperty('--accent', G.color);
    $('#bgLayer').innerHTML = Art.BG[G.bg1](SKY.map(G.id));
    $('#itemLayer').innerHTML = '';
    const k = scale();
    god = Rig.create(G.id, { k }); setActor(godEl, god); $('.tag', godEl).textContent = G.name;
    me = Rig.create(heroKey(), { k, expr: 'happy' }); setActor(meEl, me); $('.tag', meEl).textContent = S.nick;
    place(godEl, G.map.god);
    pos = { ...G.map.start }; place(meEl, pos); target = null;
    $('#progress').hidden = true; $('#dialog').hidden = true; talkBtn.hidden = true;
    setTodo(`${eulReul(G.name)} 찾아가 보자`); mapBgm = 'bgm_' + G.id;
    godEl.classList.add('wait');
    go('map');
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  const place = (el, p) => { el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.style.zIndex = 3 + Math.round(p.y); };
  const setTodo = t => { $('#todo').textContent = t; };

  /* 이동: 클릭·터치한 곳으로 걸어가기, 누른 채 끌면 계속 따라가기 */
  function setTarget(e) {
    const r = map.getBoundingClientRect();
    target = { x: Math.min(95, Math.max(5, (e.clientX - r.left) / r.width * 100)), y: Math.min(95, Math.max(16, (e.clientY - r.top) / r.height * 100)) };
    // 신을 누르면 신과 겹쳐 뒤에 숨지 않게 신 옆에 선다
    const gd = G ? G.map.god : { x: -999, y: -999 }, gx = (target.x - gd.x) / 100 * r.width, gy = (target.y - gd.y) / 100 * r.height;
    if (gx * gx + gy * gy < 75 * 75 || (Math.abs(gx) < 45 && gy < 0 && gy > -170)) {
      target = { x: Math.min(95, Math.max(5, gd.x + (pos.x < gd.x ? -1 : 1) * 70 / r.width * 100)), y: Math.min(95, gd.y + 3) };
    }
    const t = $('#target'); t.hidden = false; t.style.left = target.x + '%'; t.style.top = target.y + '%';
  }
  map.addEventListener('pointerdown', e => {
    if (busy || Tasks.busy || e.target.closest('.talk, .sign')) return;
    Snd.init(); pressing = true;
    try { map.setPointerCapture(e.pointerId); } catch (err) { /* 캡처를 못 해도 이동은 된다 */ }
    setTarget(e);
  });
  map.addEventListener('pointermove', e => { if (pressing && !busy) setTarget(e); });
  ['pointerup', 'pointercancel'].forEach(ev => map.addEventListener(ev, () => { pressing = false; }));

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (cur !== 'map') { raf = requestAnimationFrame(loop); return; }
    const r = map.getBoundingClientRect();
    let moving = false;
    if (target && !busy) {
      const dx = (target.x - pos.x) / 100 * r.width, dy = (target.y - pos.y) / 100 * r.height, d = Math.hypot(dx, dy);
      const step = 200 * dt;
      if (d <= step) { pos = { ...target }; target = null; if (!pressing) $('#target').hidden = true; }
      else { pos.x += dx / d * step / r.width * 100; pos.y += dy / d * step / r.height * 100; moving = true; }
      if (Math.abs(dx) > 2) me.facing = dx < 0 ? -1 : 1;
      pos.x = Math.min(95, Math.max(5, pos.x)); pos.y = Math.min(95, Math.max(16, pos.y));
      place(meEl, pos);
    }
    me.walking = moving;
    if (moving && (dustT -= dt) <= 0) { dustT = .16; dust(pos); }
    if (!busy && !Tasks.busy) { checkGiver(r); checkGod(r); }
    raf = requestAnimationFrame(loop);
  }
  const distPx = (a, b, r) => Math.hypot((a.x - b.x) / 100 * r.width, (a.y - b.y) / 100 * r.height);

  function dust(p) {
    const d = document.createElement('i'); d.className = 'dust';
    d.style.left = p.x + '%'; d.style.top = p.y + '%'; d.style.setProperty('--dx', (me.facing * -12) + 'px');
    $('#itemLayer').appendChild(d); setTimeout(() => d.remove(), 520);
  }

  function checkGod(r) { talkBtn.hidden = !(distPx(pos, G.map.god, r) < 110); }
  talkBtn.addEventListener('click', e => { e.stopPropagation(); Snd.tap(); talk(); });

  /* ---------- 과업 받기: 맵에서 도구 얻기 → 표지판 탭 → 과업 장소 ---------- */
  function clearTaskMarks() {
    if (giver) { giver.el.remove(); giver.rig && giver.rig.destroy(); giver = null; }
    if (sign) { sign.remove(); sign = null; }
  }
  function startTask(k) {
    n = k; task = TASKS[G.id][k]; stage = 'tool';
    if (k === 2) $('#bgLayer').innerHTML = Art.BG[G.bg2](SKY.map(G.id));
    Tasks.begin({ god: G, hero: heroKey(), Snd, toast, fill });
    clearTaskMarks();
    const g = task.giver, el = document.createElement('div');
    el.className = 'giver wait'; place(el, GIVER_AT);
    let rig = null;
    if (g.sp) { rig = Rig.create(g.sp, { k: scale() * .95 }); el.appendChild(rig.el); el.classList.add('npc'); }
    else el.innerHTML = Art.ICON(g.ic);
    el.insertAdjacentHTML('beforeend', `<span class="tag">${esc(g.label)}</span>`);
    $('#itemLayer').appendChild(el);
    giver = { el, rig };
    godEl.classList.remove('wait');
    setTodo(`${g.label}에 가서 ${eulReul(ITEMS[task.tool].name)} 얻자`.replace('아낙에 ', '아낙에게 ').replace(/(꽃감관|어부|대장장이|삼춘|어른)에 /, '$1에게 '));
  }
  async function checkGiver(r) {
    if (stage !== 'tool' || !giver || distPx(pos, { x: GIVER_AT.x, y: GIVER_AT.y + 4 }, r) > 95) return;
    busy = true; target = null; $('#target').hidden = true; me.walking = false;
    const res = await Tasks.get(task.tool, 1, { note: task.giver.note ? task.giver.note : task.giver.sp ? `${task.giver.label}: "이걸 가져가렴."` : `${task.giver.label}에서 찾았어요.` });
    if (res === 'keep') {
      stage = 'go'; giver.el.classList.remove('wait'); giver.el.classList.add('given');
      sign = document.createElement('button'); sign.type = 'button'; sign.className = 'sign';
      sign.innerHTML = `<span>📍</span><b>${esc(task.place)}</b><small>탭해서 이동</small>`;
      place(sign, SIGN_AT); $('#itemLayer').appendChild(sign);
      sign.addEventListener('pointerdown', e => e.stopPropagation());
      sign.addEventListener('click', e => { e.stopPropagation(); Snd.tap(); enterPlace(); });
      setTodo(`표지판을 탭해서 '${task.place}'(으)로 가자`);
    } else {
      // 버렸다면 맵에서 조금 물러나 다시 받을 수 있게 한다
      pos = { x: GIVER_AT.x + 26, y: GIVER_AT.y + 12 }; place(meEl, pos);
    }
    busy = false;
  }
  async function enterPlace() {
    if (busy) return;
    busy = true; go('task');
    await Tasks.run(task);
    clearTaskMarks();
    stage = n === 1 ? 't1done' : 't2done';
    go('map'); busy = false;
    pos = { x: G.map.god.x, y: Math.min(92, G.map.god.y + 14) }; place(meEl, pos);
    talk();
  }

  /* 대화 흐름 */
  async function talk() {
    if (busy) return;
    busy = true; target = null; $('#target').hidden = true; talkBtn.hidden = true;
    me.facing = pos.x > G.map.god.x ? -1 : 1;
    if (stage === 'meet') {
      // 첫 대화 전에 보여 줄 이야기 장면(삼성신화: 땅속에서 솟아오르는 세 신인)
      if (CUTS[G.id].intro.length) { await playCut(CUTS[G.id].intro); go('map'); }
      await say(G.talk1, 'talk1'); startTask(1);
    }
    else if (stage === 'tool') { await say([`먼저 ${task.giver.label} 쪽에서 ${eulReul(ITEMS[task.tool].name)} 얻어 오렴.`]); }
    else if (stage === 'go') { await say([`표지판을 눌러 '${task.place}'(으)로 가 보렴.`]); }
    else if (stage === 't1done') {
      god.expr('happy', 1800);
      // cutFirst: 이야기 장면을 먼저 보고 나서 신과 대화한다(삼성신화: 상자·공주 장면 뒤에 '새 살림' 대화)
      if (G.cutFirst) { await playCut(CUTS[G.id].anim1); go('map'); god.expr('happy', 1800); await say(G.done1, 'done1'); }
      else { await say(G.done1, 'done1'); await playCut(CUTS[G.id].anim1); go('map'); }
      await say(G.talk2, G.mute2 ? null : 'talk2'); startTask(2);
    } else if (stage === 't2done') {
      god.expr('happy', 1800);
      await say(G.done2, 'done2');
      await playCut(CUTS[G.id].anim2);
      await playCut(CUTS[G.id].final);
      stage = 'end'; busy = false; Ending.show(G); return;
    }
    busy = false;
  }
  function playCut(list) {
    go('anim');
    return Cut.play(list, { god: G, hero: heroKey(), fill, tap: () => Snd.tap(), snd: k => Snd[k] && Snd[k]() });
  }

  /* 대화창: 한 글자씩, 탭하면 전부 표시, 다시 탭하면 다음. 신의 얼굴은 살아 움직이고 말할 때 입이 움직인다. */
  function say(lines, vkey) {
    const box = $('#dialog'), txt = $('.d-text', box);
    const face = putRig($('.d-face', box), PORTRAIT[G.id] || G.id, { bust: true, cls: 'fill' });
    $('.d-name', box).textContent = G.name; box.hidden = false; box.focus();
    return new Promise(res => {
      let li = 0, ci = 0, full = '', timer = 0, voice = null;
      // 말하는 몸짓은 글자가 다 나오고 목소리도 끝날 때까지
      const quiet = () => { if (ci >= full.length && (!voice || voice.ended || voice.paused)) { face.talking = false; god.talking = false; } };
      const show = () => {
        full = fill(lines[li]); ci = 0; txt.textContent = '';
        clearInterval(timer); face.talking = true; god.talking = true;
        voice = vkey && !(G.muteV || []).includes(`${vkey}_${li}`) ? Voice.play(`${G.id}_${vkey}_${li}`) : null;
        if (voice) { voice.addEventListener('ended', quiet); voice.addEventListener('error', () => { voice = null; quiet(); }); }
        timer = setInterval(() => { ci++; txt.textContent = full.slice(0, ci); if (ci >= full.length) { clearInterval(timer); quiet(); } }, 34);
      };
      const next = () => {
        if (ci < full.length) { clearInterval(timer); ci = full.length; txt.textContent = full; quiet(); return; }
        Snd.tap(); li++; Voice.stop(); voice = null;
        if (li >= lines.length) { face.talking = false; god.talking = false; box.hidden = true; face.destroy(); box.removeEventListener('click', next); box.removeEventListener('keydown', key); res(); }
        else show();
      };
      const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } };
      box.addEventListener('click', next); box.addEventListener('keydown', key);
      show();
    });
  }

  function quit() {
    modal(`<h3>메인으로 나갈까요?</h3><p>지금 하던 이야기는 저장되지 않아요. 다음에 신 카드를 고르면 처음부터 시작해요.</p>
      <div class="row"><button class="btn" data-a="no">계속하기</button><button class="btn primary" data-a="yes">메인으로</button></div>`, r => {
      r.querySelector('[data-a=no]').onclick = closeModal;
      r.querySelector('[data-a=yes]').onclick = () => { closeModal(); busy = false; Voice.stop(); $('#dialog').hidden = true; clearTaskMarks(); Tasks.abort(); go('main'); };
    });
  }
  $('#btnMapQuit').addEventListener('click', quit);
  $('#btnTkQuit').addEventListener('click', quit);

  return { start };
})();

/* ================= 2-8. 엔딩 기념사진 ================= */
const Ending = (() => {
  let blob = null, url = '', G = null, run = 0;
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const pairSrc = god => `${ASSET}pair/pair_${heroKey()}_${god.id}.webp`;

  /* 사진 한 장: 신과 주인공이 브이 하는 그림 + 닉네임, 신 이름, 날짜, 제목 */
  async function make(god) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = god.color; g.fillRect(0, 0, 1080, 14);
    g.fillStyle = '#2a2418'; g.textAlign = 'center'; g.font = '800 50px "Malgun Gothic", sans-serif';
    g.fillText('신들의 섬, 탐라', 540, 92);
    try {
      const im = await loadImg(pairSrc(god));
      // 정사각 그림을 사진 칸(960×845)에 꽉 차게, 가운데를 기준으로 자른다
      const k = Math.max(960 / im.width, 845 / im.height), sw = 960 / k, sh = 845 / k;
      g.save(); rr(g, 60, 130, 960, 845, 24); g.clip();
      g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 60, 130, 960, 845); g.restore();
    } catch (e) { g.fillStyle = '#ddd'; rr(g, 60, 130, 960, 845, 24); g.fill(); }
    g.lineWidth = 8; g.strokeStyle = god.color; rr(g, 60, 130, 960, 845, 24); g.stroke();
    g.fillStyle = '#2a2418'; g.font = '800 64px "Malgun Gothic", sans-serif';
    g.fillText(`${S.nick} & ${god.name}`, 540, 1080);
    g.font = '500 36px "Malgun Gothic", sans-serif'; g.fillStyle = '#5a4a2a';
    g.fillText(god.intro, 540, 1144);
    g.fillStyle = god.color; g.font = '700 40px "Malgun Gothic", sans-serif';
    g.fillText(today(), 540, 1214);
    g.font = '600 28px "Malgun Gothic", sans-serif'; g.fillStyle = '#8a7a5a';
    g.fillText('제주 신화 여행 게임 · 신들의 섬, 탐라', 540, 1300);
    return new Promise(res => c.toBlob(b => res(b), 'image/png'));
  }

  async function show(god) {
    G = god; const my = ++run;
    S.done[god.id] = new Date().toISOString(); save();
    Snd.done();
    $('#endingLead').textContent = `${S.nick}${hasBatchim(S.nick) ? '과' : '와'} ${god.name}, 기념사진 찍을게요!`;
    $('#endingPhoto').hidden = true; $('#endStage').hidden = false;
    $$('#s-ending .bottom .btn').forEach(b => { if (!b.dataset.go) b.disabled = true; });
    const st = $('#endStage');
    st.innerHTML = `<div class="end-bg">${Art.BG[god.bg1]()}</div><div class="end-a hero"></div><div class="end-a godf"></div><div class="flash"></div>`;
    const h = putRig($('.end-a.hero', st), heroKey(), { cls: 'fill', expr: 'happy' }), g = putRig($('.end-a.godf', st), god.id, { cls: 'fill' });
    h.facing = 1; g.facing = -1;
    const look = el => () => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .3 }; };
    h.look('target', look(g.el)); g.look('target', look(h.el));
    go('ending');
    // 서로 쳐다봤다가 → 카메라를 보고 → 브이
    await wait(1700); if (my !== run) return;
    h.look('front'); g.look('front'); g.facing = 1;
    $('#endingLead').textContent = '하나, 둘, 셋!';
    await wait(500); h.pose('vL'); g.pose('v'); g.expr('happy'); h.expr('happy');
    await wait(1200); if (my !== run) return;
    // 찰칵
    Snd.shutter(); $('.flash', st).classList.add('on');
    try {
      blob = await make(god);
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob); $('#endingPhoto').src = url;
      await wait(500);
      $('#endStage').hidden = true; $('#endingPhoto').hidden = false;
      $('#endingLead').textContent = `${S.nick}${hasBatchim(S.nick) ? '과' : '와'} ${god.name}의 이야기가 완성되었어요. 기념사진을 남겼어요.`;
      $$('#s-ending .bottom .btn').forEach(b => { b.disabled = false; });
      await DB.add({ placeId: 'ending', placeName: '게임 기념사진', title: god.name, date: new Date().toISOString(), blob });
    } catch (e) { toast('사진을 만들지 못했어요'); $$('#s-ending .bottom .btn').forEach(b => { b.disabled = false; }); }
  }
  const fname = () => `tamna-${G.id}-${Date.now()}.png`;
  function download() {
    if (!url) return;
    const a = document.createElement('a'); a.href = url; a.download = fname(); document.body.appendChild(a); a.click(); a.remove();
    toast('사진을 저장했어요');
  }
  $('#btnSavePhoto').addEventListener('click', download);
  /* 결과 공유: 친구에게 보낼 글. 카톡 등에 바로 붙여 넣을 수 있게 클립보드에도 복사한다 */
  const GAME_URL = 'https://junha1070.github.io/tamna-myth-game/play/';
  const shareText = () => [
    `${S.nick || '나'} & ${G.name} 게임 성공~~!!`,
    '이 신이 어떤 이야기를 품고 있는지 궁금하지 않으세요? 지금 직접 확인해 보세요!',
    `게임하러 가기 👉 ${GAME_URL}`,
    '',
    `🏝️ 신들의 섬, 탐라 | ${GAME_URL}`
  ].join('\n');
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* 아래 방법으로 */ }
    const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* 복사 불가 */ } ta.remove(); return ok;
  }
  $('#btnShare').addEventListener('click', async () => {
    if (!blob) return;
    const text = shareText(), copying = copyText(text);
    const file = new File([blob], fname(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: '신들의 섬, 탐라', text }); }
      catch (e) { if (e.name !== 'AbortError') download(); }
    } else download();
    if (await copying) toast('친구에게 보낼 글을 복사했어요. 카톡에 붙여 넣어 보세요!');
  });
  return { show };
})();

/* ================= 3. 여행하기 ================= */
const Travel = (() => {
  let watchId = null, real = null, fake = null, lmap = null, meMarker = null, leafletState = 'none', tapN = 0, tapT = 0;
  const testOn = /[?&]test\b/.test(location.search);

  function distM(a, b) {
    const R = 6371000, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lng - a.lng);
    const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const fmt = m => m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`;
  const here = () => fake || real;

  function msg(t, cls) { const el = $('#gpsMsg'); el.textContent = t; el.className = 'gps ' + (cls || ''); }

  function start() {
    $('#testPanel').hidden = !testOn && !fake;
    $('#testSel').innerHTML = PLACES.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    render(); initMap();
    if (fake) { msg(`테스트 모드: ${nearestName()} 근처에 있는 척하는 중이에요.`, 'ok'); return; }
    if (!window.isSecureContext) { msg('위치 기능은 HTTPS 주소에서만 동작해요. https:// 로 시작하는 주소로 열어 주세요.', 'warn'); return; }
    if (!navigator.geolocation) { msg('이 기기나 브라우저는 위치 기능을 지원하지 않아요.', 'warn'); return; }
    msg('현재 위치를 찾는 중이에요…');
    watchId = navigator.geolocation.watchPosition(p => {
      real = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
      if (!fake) msg(`내 위치를 받고 있어요 (오차 약 ${Math.round(real.acc)}m)`, 'ok');
      render(); updateMap();
    }, err => {
      if (err.code === 1) msg('위치 권한이 거부되었어요. 브라우저 설정에서 이 사이트의 위치 권한을 허용한 뒤 다시 열어 주세요.', 'warn');
      else msg('GPS 신호를 잡지 못했어요. 하늘이 잘 보이는 곳으로 옮기거나 잠시 뒤 다시 시도해 주세요.', 'warn');
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  }
  function stop() { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; }
  const nearestName = () => { const h = here(); if (!h) return ''; return PLACES.slice().sort((a, b) => distM(h, a) - distM(h, b))[0].name; };

  function render() {
    const h = here();
    $('#places').innerHTML = PLACES.map(p => {
      const got = S.items[p.id], d = h ? distM(h, p) : null, near = d !== null && d <= NEAR_M;
      return `<div class="place ${near ? 'near' : ''}">
        <div class="ic ${got ? '' : 'no'}">${itemImg(p)}</div>
        <div><h4>${esc(p.name)} <small style="color:var(--muted);font-weight:500">· ${esc(godById(p.god).name)}</small></h4>
        <p>${got ? `「${esc(p.item)}」 획득 · ${today(new Date(got))}` : near ? '도착! 아이템을 받을 수 있어요' : d !== null ? `여기서 약 ${fmt(d)} · 200m 안에 들어가면 아이템을 받아요` : '위치를 확인하면 거리가 보여요'}</p>
        <div class="acts">
          ${got ? '' : `<button class="btn ${near ? 'primary' : ''}" type="button" data-get="${p.id}" ${near ? '' : 'disabled'}>🎁 아이템 받기</button>`}
          <label class="btn cam">📷 카메라<input type="file" accept="image/*" capture="environment" data-cam="${p.id}"></label>
        </div></div></div>`;
    }).join('');
  }
  $('#places').addEventListener('click', e => {
    const b = e.target.closest('[data-get]'); if (!b) return;
    const p = PLACES.find(x => x.id === b.dataset.get), h = here();
    if (S.items[p.id] || !h || distM(h, p) > NEAR_M) return;
    S.items[p.id] = new Date().toISOString(); save(); Snd.done();
    const fx = document.createElement('div'); fx.className = 'get-fx';
    fx.innerHTML = `<div class="box"><div class="big">${itemImg(p)}</div><p>「${esc(p.item)}」 획득!</p><p style="font-size:14px;font-weight:500;color:var(--ink-2)">기록 확인하기에서 볼 수 있어요</p></div>`;
    fx.onclick = () => fx.remove(); document.body.appendChild(fx); setTimeout(() => fx.remove(), 2600);
    if (typeof Fairy !== 'undefined') Fairy.gotItem(p);
    render();
  });
  $('#places').addEventListener('change', async e => {
    const inp = e.target.closest('[data-cam]'); if (!inp || !inp.files[0]) return;
    const p = PLACES.find(x => x.id === inp.dataset.cam);
    try {
      const blob = await shrink(inp.files[0], 1600);
      await DB.add({ placeId: p.id, placeName: p.name, date: new Date().toISOString(), blob });
      toast(`${p.name} 사진을 저장했어요`);
    } catch (err) { toast('사진을 저장하지 못했어요'); }
    inp.value = '';
  });
  function shrink(file, max) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(b => b ? res(b) : rej(), 'image/jpeg', .85);
      };
      img.onerror = rej; img.src = u;
    });
  }

  /* 지도: Leaflet(오픈스트리트맵)을 쓰고, 못 불러오면 간단한 섬 그림으로 */
  function initMap() {
    if (leafletState === 'ready') { setTimeout(() => lmap.invalidateSize(), 60); updateMap(); return; }
    if (leafletState === 'failed') { drawSvg(); return; }
    if (leafletState === 'loading') return;
    leafletState = 'loading'; drawSvg();
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = () => {
      leafletState = 'ready'; $('#jmap').innerHTML = '';
      lmap = L.map('jmap', { attributionControl: true }).setView([33.38, 126.56], 9);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(lmap);
      PLACES.forEach(p => L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="pin-ic">${itemImg(p)}</div>`, iconSize: [36, 36], iconAnchor: [18, 18] }) }).addTo(lmap).bindTooltip(p.name));
      updateMap();
    };
    js.onerror = () => { leafletState = 'failed'; drawSvg(); };
    document.head.appendChild(js);
  }
  function updateMap() {
    const h = here();
    if (leafletState === 'ready') {
      if (!h) return;
      if (!meMarker) meMarker = L.marker([h.lat, h.lng], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000 }).addTo(lmap).bindTooltip('나');
      else meMarker.setLatLng([h.lat, h.lng]);
    } else drawSvg();
  }
  function drawSvg() {
    const P = (lat, lng) => [10 + (lng - 126.14) / .84 * 380, 14 + (33.57 - lat) / .38 * 164], h = here();
    $('#jmap').innerHTML = `<svg viewBox="0 0 400 200" role="img" aria-label="제주 지도">
      <path d="M18,108 C12,84 40,62 84,52 C130,40 200,34 262,40 C318,46 362,60 384,82 C398,96 396,118 380,132 C352,152 300,166 236,172 C170,178 104,176 60,162 C34,152 22,126 18,108 Z" fill="#2c4636" stroke="#4e7a62"/>
      ${PLACES.map(p => { const [x, y] = P(p.lat, p.lng); return `<image href="assets/ic/item_${p.id}.webp" x="${x - 12}" y="${y - 12}" width="24" height="24"/>`; }).join('')}
      ${h ? (() => { const [x, y] = P(h.lat, h.lng); return `<circle cx="${x}" cy="${y}" r="6" fill="#3aa0ff" stroke="#fff" stroke-width="2"/>`; })() : ''}
    </svg>`;
  }

  /* 테스트 모드: 주소 끝에 ?test 를 붙이거나, 제목을 5번 빠르게 누르면 열린다 */
  $('#travelTitle').addEventListener('click', () => {
    const now = Date.now(); tapN = now - tapT < 600 ? tapN + 1 : 1; tapT = now;
    if (tapN >= 5) { $('#testPanel').hidden = false; toast('테스트 모드를 열었어요'); }
  });
  $('#btnFake').addEventListener('click', () => {
    const p = PLACES.find(x => x.id === $('#testSel').value);
    fake = { lat: p.lat + .0004, lng: p.lng + .0004 };
    msg(`테스트 모드: ${p.name} 근처에 있는 척하는 중이에요.`, 'ok');
    render(); updateMap(); if (lmap) lmap.setView([fake.lat, fake.lng], 14);
  });
  $('#btnFakeOff').addEventListener('click', () => {
    fake = null; msg(real ? `내 위치를 받고 있어요 (오차 약 ${Math.round(real.acc)}m)` : '실제 위치를 기다리는 중이에요…', real ? 'ok' : '');
    render(); updateMap();
  });

  // AI귤요정(js/fairy.js)이 위치·아이템·깬 신을 읽는 창구
  window.TravelInfo = { here, distM, fmt, S: () => S };
  return { start, stop };
})();

/* ================= 4. 기록 확인하기 ================= */
const Records = (() => {
  let tab = 'items', urls = [];
  function open() { setTab(tab); }
  function setTab(t) {
    tab = t;
    $$('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.rtab === t)));
    $('#rItems').hidden = t !== 'items'; $('#rPhotos').hidden = t !== 'photos';
    if (t === 'items') renderItems(); else renderPhotos();
  }
  $('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-rtab]'); if (b) { Snd.tap(); setTab(b.dataset.rtab); } });

  function renderItems() {
    $('#rItems').innerHTML = PLACES.map(p => {
      const got = S.items[p.id];
      return got ? `<div class="dex-cell has"><div class="ic">${itemImg(p)}</div><b>${esc(p.item)}</b><small>${today(new Date(got))} 획득</small></div>`
        : `<div class="dex-cell no"><div class="ic">${itemImg(p)}</div><b>???</b><small>힌트: ${esc(p.name)}에 가 보세요</small></div>`;
    }).join('');
  }
  async function renderPhotos() {
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    let list = [];
    try { list = await DB.all(); } catch (e) { $('#rPhotos').innerHTML = '<div class="empty">사진 저장소를 열 수 없어요.</div>'; return; }
    if (!list.length) { $('#rPhotos').innerHTML = '<div class="empty">아직 사진이 없어요.<br>여행하기에서 카메라로 찍거나, 게임을 끝내면 기념사진이 여기에 모여요.</div>'; return; }
    const order = [...PLACES.map(p => p.name), '게임 기념사진'];
    const groups = {};
    list.forEach(p => (groups[p.placeName] ||= []).push(p));
    $('#rPhotos').innerHTML = Object.keys(groups).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(name => `
      <div class="pgroup"><h4>${esc(name)} <small style="color:var(--muted)">${groups[name].length}장</small></h4>
      <div class="thumbs">${groups[name].sort((a, b) => b.id - a.id).map(p => { const u = URL.createObjectURL(p.blob); urls.push(u); return `<button type="button" data-pid="${p.id}" aria-label="${esc(name)} 사진 크게 보기"><img src="${u}" alt=""></button>`; }).join('')}</div></div>`).join('');
    $$('#rPhotos [data-pid]').forEach(b => b.addEventListener('click', () => view(list.find(p => p.id === +b.dataset.pid), b.querySelector('img').src)));
  }
  function view(p, src) {
    const d = new Date(p.date);
    modal(`<img src="${src}" alt="">
      <p>${esc(p.placeName)}${p.title ? ` · ${esc(p.title)}` : ''} · ${today(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</p>
      <div class="row" id="vRow"><button class="btn" data-a="del">🗑️ 삭제</button><button class="btn" data-a="share">📤 공유</button><button class="btn primary" data-a="close">닫기</button></div>`, r => {
      r.querySelector('[data-a=close]').onclick = closeModal;
      r.querySelector('[data-a=share]').onclick = () => { Snd.tap(); shareBlob(p.blob, `tamna-photo-${p.id}.${(p.blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, `${p.placeName}에서 남긴 신화 여행 사진이에요!`); };
      r.querySelector('[data-a=del]').onclick = () => {
        r.querySelector('#vRow').innerHTML = '<button class="btn" data-a="no">취소</button><button class="btn primary" data-a="yes">정말 삭제</button>';
        r.querySelector('[data-a=no]').onclick = closeModal;
        r.querySelector('[data-a=yes]').onclick = async () => { await DB.del(p.id); closeModal(); toast('사진을 삭제했어요'); renderPhotos(); };
      };
    });
  }
  /* ---------- 공유: 내 기록 카드 이미지, 사진 한 장씩 ---------- */
  async function shareBlob(blob, name, text) {
    const file = new File([blob], name, { type: blob.type || 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: '신들의 섬, 탐라', text }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    toast('공유 창을 열 수 없어 이미지로 저장했어요');
  }
  const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  async function card() {
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    try { await document.fonts.load('40px BMOrae'); } catch (e) { /* 기본 글꼴 */ }
    const F = (s, w = 400) => `${w} ${s}px "BMOrae", Pretendard, "Malgun Gothic", sans-serif`;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12324A'); g.addColorStop(1, '#0b1f2e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#E8B84A'; c.lineWidth = 6; rrect(c, 28, 28, W - 56, H - 56, 36); c.stroke();
    c.textAlign = 'center'; c.fillStyle = '#E8B84A'; c.font = F(34, 400); c.fillText('제주 신화 여행 게임', W / 2, 112);
    c.fillStyle = '#F5F1E6'; c.font = F(76, 400); c.fillText('신들의 섬, 탐라', W / 2, 200);
    c.font = F(36, 700); c.fillStyle = '#B99A6C'; c.fillText(`${S.nick || '여행자'}의 신화 기록 · ${today()}`, W / 2, 258);
    // 신 다섯 명
    const doneN = GODS.filter(gd => S.done[gd.id]).length;
    c.fillStyle = '#F5F1E6'; c.font = F(40, 400); c.fillText(`완성한 이야기 ${doneN} / ${GODS.length}`, W / 2, 340);
    const imgs = await Promise.all(GODS.map(gd => loadImg(gd.img)));
    GODS.forEach((gd, i) => {
      const cw = 184, x = 64 + i * (cw + 10), y = 370, on = !!S.done[gd.id];
      c.fillStyle = on ? 'rgba(232,184,74,.16)' : 'rgba(255,255,255,.05)'; rrect(c, x, y, cw, 270, 22); c.fill();
      c.strokeStyle = on ? '#E8B84A' : 'rgba(255,255,255,.18)'; c.lineWidth = 3; c.stroke();
      const im = imgs[i];
      if (im) { const h = 180, w = im.width / im.height * h; c.save(); if (!on) { c.globalAlpha = .28; c.filter = 'grayscale(1)'; } c.drawImage(im, x + cw / 2 - w / 2, y + 14, w, h); c.restore(); }
      c.textAlign = 'center'; c.fillStyle = on ? '#F5F1E6' : 'rgba(245,241,230,.45)'; c.font = F(26, 800); c.fillText(gd.name, x + cw / 2, y + 226);
      c.font = F(22, 700); c.fillStyle = on ? '#E8B84A' : 'rgba(245,241,230,.35)'; c.fillText(on ? '✓ 완성' : '아직', x + cw / 2, y + 256);
    });
    // 모은 아이템
    const got = PLACES.filter(p => S.items[p.id]);
    c.textAlign = 'left'; c.fillStyle = '#F5F1E6'; c.font = F(36, 400); c.fillText(`모은 아이템 ${got.length} / ${PLACES.length}`, 72, 716);
    const itIm = await Promise.all(PLACES.map(p => loadImg(`assets/ic/item_${p.id}.webp`)));
    PLACES.forEach((p, i) => {
      if (!itIm[i]) return;
      c.save(); if (!S.items[p.id]) { c.globalAlpha = .25; c.filter = 'grayscale(1)'; }
      c.drawImage(itIm[i], 68 + i * 92, 730, 80, 80); c.restore();
    });
    // 가장 최근 사진
    let list = []; try { list = await DB.all(); } catch (e) { /* 사진 없음 */ }
    const last = list.sort((a, b) => b.id - a.id)[0], bx = 72, by = 830, bw = W - 144, bh = 400;
    c.fillStyle = 'rgba(255,255,255,.06)'; rrect(c, bx, by, bw, bh, 26); c.fill();
    if (last) {
      const u = URL.createObjectURL(last.blob), im = await loadImg(u); URL.revokeObjectURL(u);
      if (im) { c.save(); rrect(c, bx, by, bw, bh, 26); c.clip(); const s = Math.max(bw / im.width, bh / im.height); c.drawImage(im, bx + (bw - im.width * s) / 2, by + (bh - im.height * s) / 2, im.width * s, im.height * s); c.restore();
        c.fillStyle = 'rgba(7,20,30,.7)'; rrect(c, bx + 18, by + bh - 66, Math.min(bw - 36, 40 + last.placeName.length * 28), 48, 16); c.fill();
        c.fillStyle = '#F5F1E6'; c.font = F(26, 700); c.fillText('📍 ' + last.placeName, bx + 36, by + bh - 33); }
    } else { c.textAlign = 'center'; c.fillStyle = 'rgba(245,241,230,.5)'; c.font = F(30, 700); c.fillText('여행하기에서 사진을 찍으면 여기에 담겨요', W / 2, by + bh / 2); }
    c.textAlign = 'center'; c.fillStyle = '#B99A6C'; c.font = F(26, 700); c.fillText((location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, ''), W / 2, H - 70);
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }
  $('#btnRecShare').addEventListener('click', async () => {
    const b = $('#btnRecShare'); b.disabled = true; Snd.tap();
    try { const blob = await card(); await shareBlob(blob, `tamna-record-${Date.now()}.png`, `${S.nick || '나'}의 탐라 신화 기록이에요!`); }
    catch (e) { toast('기록 카드를 만들지 못했어요'); }
    b.disabled = false;
  });
  return { open };
})();


/* ================= PC / 모바일 화면 고르기 ================= */
const DEV_KEY = 'tamna-device';
function setDev(d, keep = true) {
  document.documentElement.classList.toggle('pc', d === 'pc');
  if (keep) try { localStorage.setItem(DEV_KEY, d); } catch (e) { /* 저장 불가 */ }
  $('#btnDev').textContent = d === 'pc' ? '💻 PC 화면' : '📱 모바일 화면';
  window.dispatchEvent(new Event('resize'));
}
function pickDev() {
  const fine = matchMedia('(pointer: fine)').matches && innerWidth >= 900;
  $$('#devPick [data-dev]').forEach(b => b.classList.toggle('rec', b.dataset.dev === (fine ? 'pc' : 'mobile')));
  $('#devPick').hidden = false;
}
$('#devPick').addEventListener('click', e => { const b = e.target.closest('[data-dev]'); if (!b) return; Snd.init(); Snd.tap(); setDev(b.dataset.dev); $('#devPick').hidden = true; });
$('#btnDev').addEventListener('click', e => { e.stopPropagation(); pickDev(); });
{ let d = null; try { d = localStorage.getItem(DEV_KEY); } catch (e) { /* 처음 */ } if (d) setDev(d); else { setDev('mobile', false); pickDev(); } }

/* ================= 소리 켜고 끄기 ================= */
function syncSound() {
  ['#btnSound', '#btnSoundMap'].forEach(s => { const b = $(s); if (b) { b.textContent = Bgm.on ? '소리 켬' : '소리 끔'; b.setAttribute('aria-pressed', String(Bgm.on)); } });
}
['#btnSound', '#btnSoundMap'].forEach(s => $(s).addEventListener('click', e => { e.stopPropagation(); Bgm.toggle(); syncSound(); }));
syncSound();
Bgm.play('bgm_title');

/* 로그인(js/auth.js)이 진행 기록을 바꾸고 화면을 옮기는 창구 */
const EMPTY = () => ({ hero: '', nick: '', done: {}, items: {} });
window.GameState = {
  get: () => S,
  load(o) { S = Object.assign(EMPTY(), o && typeof o === 'object' ? o : {}); save(false); },
  reset() { S = EMPTY(); save(false); }
};
window.GameUI = { go, toast };

go('main');
})();

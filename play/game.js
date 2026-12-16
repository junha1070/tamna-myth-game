/* 신들의 섬, 탐라 — 게임 동작 */
(() => {
'use strict';

/* ================= 기본 도구 ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hasBatchim = w => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const eulReul = w => w + (hasBatchim(w) ? '을' : '를');
const godById = id => GODS.find(g => g.id === id);
const today = (d = new Date()) => `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;

/* ================= 저장: 설정·진행·아이템은 localStorage ================= */
const KEY = 'tamna-v2';
let S = { hero: '', nick: '', done: {}, items: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 처음 실행 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 환경 */ } };
const heroImg = () => (PLAYERS[S.hero] || PLAYERS.boy).img;

/* 대사 속 닉네임과 조사 */
function fill(t) {
  const n = S.nick, b = hasBatchim(n);
  return t.replace(/\{닉\}\{가\}/g, n + (b ? '이' : '가'))
    .replace(/\{닉\}\{와\}/g, n + (b ? '과' : '와'))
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
let cur = 'main';
function go(name) {
  if (cur === 'travel' && name !== 'travel') Travel.stop();
  cur = name;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name));
  if (name === 'hero') openHero();
  if (name === 'nick') openNick();
  if (name === 'cards') renderCards();
  if (name === 'travel') Travel.start();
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
  pick() { this.tone([880, 1320]); },
  done() { this.tone([523, 659, 784, 1046], .2); },
  tap() { this.tone([660], .05, 'sine', .04); }
};

/* ================= 2-1. 주인공 선택 ================= */
function openHero() { $$('.hero').forEach(b => b.setAttribute('aria-checked', String(b.dataset.hero === S.hero))); $('#btnHeroNext').disabled = !S.hero; }
$$('.hero').forEach(b => b.addEventListener('click', () => { Snd.tap(); S.hero = b.dataset.hero; save(); openHero(); }));
$('#btnHeroNext').addEventListener('click', () => go('nick'));

/* ================= 2-2. 닉네임 ================= */
function openNick() { $('#nickImg').src = heroImg(); $('#nickInput').value = S.nick; checkNick(); }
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
    <img src="${g.img}" alt="">
    <div class="c-body"><h3>${esc(g.name)}</h3><p>${esc(g.intro)}</p></div></button>`).join('');
}
$('#cards').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) { Snd.tap(); Game.start(c.dataset.id); } });

/* ================= 2-4 ~ 2-8. 게임 ================= */
const Game = (() => {
  const map = $('#map'), me = $('#meActor'), god = $('#godActor'), talkBtn = $('#btnTalk');
  let G = null, pos = { x: 50, y: 85 }, target = null, pressing = false, raf = 0, last = 0, busy = false;
  let stage = 'meet', task = null, got = [], amount = 0;

  const face = (el, img) => { el.style.backgroundImage = `url(${img})`; };

  function start(id) {
    G = godById(id); stage = 'meet'; task = null; got = []; busy = false;
    map.className = 'map ' + G.scene;
    map.style.setProperty('--accent', G.color); $('#s-map').style.setProperty('--accent', G.color);
    $('#decoLayer').innerHTML = G.map.deco.map(([e, x, y]) => `<span class="deco" style="left:${x}%;top:${y}%">${e}</span>`).join('');
    $('#itemLayer').innerHTML = '';
    face($('.face', god), G.img); $('.tag', god).textContent = G.name;
    face($('.face', me), heroImg()); $('.tag', me).textContent = S.nick;
    place(god, G.map.god);
    pos = { ...G.map.start }; place(me, pos); target = null;
    $('#progress').hidden = true; $('#dialog').hidden = true; talkBtn.hidden = true;
    setTodo(`${eulReul(G.name)} 찾아가 보자`);
    god.classList.add('wait');
    go('map');
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
  }
  const place = (el, p) => { el.style.left = p.x + '%'; el.style.top = p.y + '%'; };
  const setTodo = t => { $('#todo').textContent = t; };

  /* 이동: 클릭·터치한 곳으로 걸어가기, 누른 채 끌면 계속 따라가기 */
  function setTarget(e) {
    const r = map.getBoundingClientRect();
    target = { x: Math.min(95, Math.max(5, (e.clientX - r.left) / r.width * 100)), y: Math.min(95, Math.max(14, (e.clientY - r.top) / r.height * 100)) };
    const t = $('#target'); t.hidden = false; t.style.left = target.x + '%'; t.style.top = target.y + '%';
  }
  map.addEventListener('pointerdown', e => {
    if (busy || e.target.closest('.talk')) return;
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
    if (target && !busy) {
      const dx = (target.x - pos.x) / 100 * r.width, dy = (target.y - pos.y) / 100 * r.height, d = Math.hypot(dx, dy);
      const step = 210 * dt;
      if (d <= step) { pos = { ...target }; target = null; if (!pressing) $('#target').hidden = true; }
      else { pos.x += dx / d * step / r.width * 100; pos.y += dy / d * step / r.height * 100; }
      if (Math.abs(dx) > 2) me.classList.toggle('left', dx < 0);
      pos.x = Math.min(95, Math.max(5, pos.x)); pos.y = Math.min(95, Math.max(14, pos.y));
      place(me, pos);
    }
    me.classList.toggle('walking', !!target && !busy);
    if (!busy) { checkPickups(r); checkGod(r); }
    raf = requestAnimationFrame(loop);
  }
  const distPx = (a, b, r) => Math.hypot((a.x - b.x) / 100 * r.width, (a.y - b.y) / 100 * r.height);

  function checkGod(r) {
    const near = distPx(pos, G.map.god, r) < 95;
    talkBtn.hidden = !near;
  }
  talkBtn.addEventListener('click', e => { e.stopPropagation(); Snd.tap(); talk(); });

  /* 과업: 재료 흩어 놓기, 줍기 */
  function startTask(n) {
    task = n === 1 ? G.task1 : G.task2; stage = 't' + n; got = []; amount = 0;
    $('#itemLayer').innerHTML = task.spots.map(([x, y], i) => {
      const ic = (task.icons && task.icons[i]) || task.icon;
      return `<div class="pick" data-i="${i}" style="left:${x}%;top:${y}%">${task.under ? `<span class="under">${task.under}</span>` : ''}${ic}</div>`;
    }).join('');
    god.classList.remove('wait');
    setTodo(task.goal); updateProgress(false); $('#progress').hidden = false;
  }
  function progressText() {
    if (task.amounts) return `${task.unit} ${amount}/${task.total}${task.suffix}`;
    return `${task.unit} ${got.length}/${task.spots.length}`;
  }
  function updateProgress(bump) {
    const p = $('#progress'); p.textContent = `${task.icon} ${progressText()}`;
    if (bump) { p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  }
  function checkPickups(r) {
    if (!task || stage.endsWith('done')) return;
    task.spots.forEach(([x, y], i) => {
      if (got.includes(i)) return;
      if (distPx(pos, { x, y }, r) < 38) pickUp(i, x, y);
    });
  }
  function pickUp(i, x, y) {
    got.push(i); if (task.amounts) amount += task.amounts[i];
    const el = $(`.pick[data-i="${i}"]`); el.classList.add('got'); setTimeout(() => el.remove(), 520);
    for (let k = 0; k < 8; k++) {
      const s = document.createElement('i'); s.className = 'spark';
      s.style.left = x + '%'; s.style.top = y + '%';
      const a = k / 8 * Math.PI * 2; s.style.setProperty('--dx', Math.cos(a) * 34 + 'px'); s.style.setProperty('--dy', Math.sin(a) * 34 + 'px');
      $('#itemLayer').appendChild(s); setTimeout(() => s.remove(), 650);
    }
    Snd.pick(); updateProgress(true);
    const nm = (task.names && task.names[i]) || task.unit;
    toast(task.amounts ? `${nm} ${task.amounts[i]}${task.suffix}을 주웠다!` : `${nm}${hasBatchim(nm) ? '을' : '를'} 주웠다!`);
    if (got.length === task.spots.length) {
      stage += 'done'; god.classList.add('wait');
      setTodo(`다 모았다! ${G.name}께 돌아가 대화하자`);
    }
  }

  /* 대화 흐름 */
  async function talk() {
    if (busy) return;
    busy = true; target = null; $('#target').hidden = true; talkBtn.hidden = true;
    if (stage === 'meet') { await say(G.talk1); startTask(1); }
    else if (stage === 't1' || stage === 't2') { await say([`아직 ${task.unit}${hasBatchim(task.unit) ? '이' : '가'} 모자라는구나. (${progressText()})`]); }
    else if (stage === 't1done') {
      await say(G.done1); $('#progress').hidden = true; $('#itemLayer').innerHTML = '';
      await Anim.play(G.anim1, G); go('map');
      await say(G.talk2); startTask(2);
    } else if (stage === 't2done') {
      await say(G.done2); $('#progress').hidden = true; $('#itemLayer').innerHTML = '';
      await Anim.play(G.anim2, G);
      await Anim.play(G.final, G);
      stage = 'end'; busy = false; Ending.show(G); return;
    }
    busy = false;
  }

  /* 대화창: 한 글자씩, 탭하면 전부 표시, 다시 탭하면 다음 */
  function say(lines) {
    const box = $('#dialog'), txt = $('.d-text', box);
    face($('.d-face', box), G.img); $('.d-name', box).textContent = G.name; box.hidden = false; box.focus();
    return new Promise(res => {
      let li = 0, ci = 0, full = '', timer = 0;
      const show = () => {
        full = fill(lines[li]); ci = 0; txt.textContent = '';
        clearInterval(timer);
        timer = setInterval(() => { ci++; txt.textContent = full.slice(0, ci); if (ci >= full.length) clearInterval(timer); }, 34);
      };
      const next = () => {
        if (ci < full.length) { clearInterval(timer); ci = full.length; txt.textContent = full; return; }
        Snd.tap(); li++;
        if (li >= lines.length) { box.hidden = true; box.removeEventListener('click', next); box.removeEventListener('keydown', key); res(); }
        else show();
      };
      const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } };
      box.addEventListener('click', next); box.addEventListener('keydown', key);
      show();
    });
  }

  $('#btnMapQuit').addEventListener('click', () => {
    modal(`<h3>메인으로 나갈까요?</h3><p>지금 하던 이야기는 저장되지 않아요. 다음에 신 카드를 고르면 처음부터 시작해요.</p>
      <div class="row"><button class="btn" data-a="no">계속하기</button><button class="btn primary" data-a="yes">메인으로</button></div>`, r => {
      r.querySelector('[data-a=no]').onclick = closeModal;
      r.querySelector('[data-a=yes]').onclick = () => { closeModal(); busy = false; $('#dialog').hidden = true; go('main'); };
    });
  });

  return { start };
})();

/* ================= 2-7. 이야기 애니메이션 ================= */
const Anim = (() => {
  let resolve = null, idx = 0, scenes = [], god = null, timer = 0;
  function play(list, g) {
    scenes = list; god = g; idx = 0;
    $('#stage').innerHTML = ''; $('#animDots').innerHTML = list.map(() => '<i></i>').join('');
    go('anim');
    return new Promise(res => { resolve = res; draw(); });
  }
  function draw() {
    clearTimeout(timer);
    const old = $('#stage .scene.on'); if (old) { old.classList.remove('on'); old.classList.add('out'); setTimeout(() => old.remove(), 650); }
    const s = scenes[idx], el = document.createElement('div');
    el.className = 'scene ' + god.scene;
    el.innerHTML = `<div class="art">${esc(s.art)}</div>
      <div class="cast"><div style="background-image:url(${god.img})"></div><div style="background-image:url(${heroImg()})"></div></div>
      <p class="cap">${esc(fill(s.text))}</p>`;
    $('#stage').appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    $$('#animDots i').forEach((d, i) => d.classList.toggle('on', i === idx));
    timer = setTimeout(next, 4200);
  }
  function next() {
    if (!resolve) return;
    idx++;
    if (idx >= scenes.length) end(); else draw();
  }
  function end() { clearTimeout(timer); const r = resolve; resolve = null; r && r(); }
  $('#stage').addEventListener('click', () => { Snd.tap(); next(); });
  $('#btnSkip').addEventListener('click', e => { e.stopPropagation(); end(); });
  return { play };
})();

/* ================= 2-8. 엔딩 기념사진 ================= */
const Ending = (() => {
  let blob = null, url = '', G = null;
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  async function make(god) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 1350); bg.addColorStop(0, '#9fd0e6'); bg.addColorStop(.62, '#f3e2b4'); bg.addColorStop(.63, '#7fb06a'); bg.addColorStop(1, '#5f9551');
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
    // 사진 틀
    g.fillStyle = '#fffaf0'; rr(g, 40, 40, 1000, 1270, 36); g.fill();
    g.fillStyle = '#2a2418'; g.font = '800 54px "Malgun Gothic", sans-serif'; g.textAlign = 'center';
    g.fillText('신들의 섬, 탐라', 540, 130);
    // 나란히 선 두 인물 (실제 V 포즈 그림이 들어갈 자리)
    const pics = [[god.img, 90], [heroImg(), 550]];
    for (const [src, x] of pics) {
      try {
        const im = await loadImg(src);
        g.save(); rr(g, x, 190, 440, 560, 30); g.clip();
        const s = Math.max(440 / im.width, 560 / im.height);
        g.drawImage(im, x + (440 - im.width * s) / 2, 190, im.width * s, im.height * s);
        g.restore();
      } catch (e) { g.fillStyle = '#ddd'; rr(g, x, 190, 440, 560, 30); g.fill(); }
      g.lineWidth = 10; g.strokeStyle = god.color; rr(g, x, 190, 440, 560, 30); g.stroke();
    }
    g.font = '110px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    g.fillText('✌️', 150, 300); g.fillText('✌️', 940, 300);
    // 글자
    g.fillStyle = '#2a2418'; g.font = '800 72px "Malgun Gothic", sans-serif';
    g.fillText('이야기 완성!', 540, 880);
    g.font = '700 50px "Malgun Gothic", sans-serif'; g.fillStyle = god.color;
    g.fillText(`${S.nick}  ×  ${god.name}`, 540, 970);
    g.font = '500 38px "Malgun Gothic", sans-serif'; g.fillStyle = '#5a4a2a';
    g.fillText(god.intro, 540, 1040);
    g.fillText(today(), 540, 1110);
    g.font = '600 30px "Malgun Gothic", sans-serif'; g.fillStyle = '#8a7a5a';
    g.fillText('제주 신화 여행 게임 · 신들의 섬, 탐라', 540, 1250);
    return new Promise(res => c.toBlob(b => res(b), 'image/png'));
  }

  async function show(god) {
    G = god;
    S.done[god.id] = new Date().toISOString(); save();
    Snd.done();
    $('#endingLead').textContent = `${S.nick}${hasBatchim(S.nick) ? '과' : '와'} ${god.name}의 이야기가 완성되었어요. 기념사진을 남겼어요.`;
    go('ending');
    try {
      blob = await make(god);
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob); $('#endingPhoto').src = url;
      await DB.add({ placeId: 'ending', placeName: '게임 기념사진', title: god.name, date: new Date().toISOString(), blob });
    } catch (e) { toast('사진을 만들지 못했어요'); }
  }
  const fname = () => `tamna-${G.id}-${Date.now()}.png`;
  function download() {
    if (!url) return;
    const a = document.createElement('a'); a.href = url; a.download = fname(); document.body.appendChild(a); a.click(); a.remove();
    toast('사진을 저장했어요');
  }
  $('#btnSavePhoto').addEventListener('click', download);
  $('#btnShare').addEventListener('click', async () => {
    if (!blob) return;
    const file = new File([blob], fname(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: '신들의 섬, 탐라', text: `${G.name} 이야기를 완성했어요!` }); }
      catch (e) { if (e.name !== 'AbortError') download(); }
    } else download();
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
        <div class="ic ${got ? '' : 'no'}">${p.icon}</div>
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
    fx.innerHTML = `<div class="box"><div class="big">${p.icon}</div><p>「${esc(p.item)}」 획득!</p><p style="font-size:14px;font-weight:500;color:var(--ink-2)">기록 확인하기에서 볼 수 있어요</p></div>`;
    fx.onclick = () => fx.remove(); document.body.appendChild(fx); setTimeout(() => fx.remove(), 2600);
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
      PLACES.forEach(p => L.marker([p.lat, p.lng], { icon: L.divIcon({ className: '', html: `<div class="pin-ic">${p.icon}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(lmap).bindTooltip(p.name));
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
      ${PLACES.map(p => { const [x, y] = P(p.lat, p.lng); return `<text x="${x}" y="${y + 6}" font-size="16" text-anchor="middle">${p.icon}</text>`; }).join('')}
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
      return got ? `<div class="dex-cell has"><div class="ic">${p.icon}</div><b>${esc(p.item)}</b><small>${today(new Date(got))} 획득</small></div>`
        : `<div class="dex-cell no"><div class="ic">${p.icon}</div><b>???</b><small>힌트: ${esc(p.name)}에 가 보세요</small></div>`;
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
      <div class="row" id="vRow"><button class="btn" data-a="del">🗑️ 삭제</button><button class="btn primary" data-a="close">닫기</button></div>`, r => {
      r.querySelector('[data-a=close]').onclick = closeModal;
      r.querySelector('[data-a=del]').onclick = () => {
        r.querySelector('#vRow').innerHTML = '<button class="btn" data-a="no">취소</button><button class="btn primary" data-a="yes">정말 삭제</button>';
        r.querySelector('[data-a=no]').onclick = closeModal;
        r.querySelector('[data-a=yes]').onclick = async () => { await DB.del(p.id); closeModal(); toast('사진을 삭제했어요'); renderPhotos(); };
      };
    });
  }
  return { open };
})();

go('main');
})();

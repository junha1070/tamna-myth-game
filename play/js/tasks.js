/* 신들의 섬, 탐라 — 과업 진행부
   [1] 공통 시스템: 탭·꾹 누르기·드래그를 하나로 묶은 포인터 입력, 장소 이동, "○○ 획득!" 팝업(보관하기/버리기),
       보따리, 경고와 진행 잠금, 같은 실수 3번이면 힌트.
   [2] 과업: 신마다 2개. 과업 하나가 MOD의 함수 하나라서 하나를 고쳐도 다른 과업에 영향이 없다.
   난도 수치(속도, 시간, 게이지, 신호 길이)는 모두 TUNE에 모았다. 좌표(x, y)는 화면 안의 비율(0~100)이다. */

const TUNE = {
  hintAfter: 3,          // 같은 실수를 몇 번 하면 힌트를 줄지
  warnMs: 2600,          // 경고가 떠 있는 시간(ms)
  holdMs: 260,           // 이만큼 누르고 있으면 꾹 누르기
  dragPx: 10,            // 이만큼 움직이면 드래그
  walk: 34,              // 주인공이 걷는 속도(화면 높이 %/초)

  // 설문대할망 ① 고른 흙
  soilNeed: 5, soilGood: .5, soilRotten: .25,           // 나머지는 돌 섞인 흙
  // 설문대할망 ② 명주: [명주 동수, 찢어진 명주 수]. 동수 합계는 99로 고정
  silkHouses: [[20, 0], [15, 1], [24, 0], [20, 1], [20, 1]],
  // 자청비 ① 서천꽃밭 (무궁화꽃이 피었습니다)
  flowerWalk: 16,        // 꾹 누를 때 걷는 속도
  flowerReach: 9,        // 꽃 앞이라고 보는 거리
  cutSec: 1.3,           // 꺾기 게이지가 다 차는 시간(초)
  songSlowMs: 300, songFastMs: 70,                       // 노래 한 글자 간격: 느리게 ~ 갑자기 빠르게
  cueMs: 1400, cueMinMs: 420, cueStep: 160,              // 뒤돌기 예고 시간, 최소, 한 번 돌 때마다 줄어드는 양
  lookMs: 2300,          // 꽃밭지기가 쳐다보는 시간
  lookGraceMs: 250,      // 뒤돌아본 뒤 손을 뗄 틈(ms). 이 뒤에도 꽃을 따고 있으면 모은 꽃을 모두 빼앗긴다
  // 자청비 ② 오곡 씨앗
  dropReach: 13,         // 주머니·버리는 곳에 놓였다고 보는 거리
  // 삼성신화 ① 뗏목 타고 석함 건지기
  raftDist: 173,         // 석함까지 처음 거리(m)
  raftAdvance: 9,        // 1초에 줄어드는 거리(m)
  raftSpeed: 34,         // 파도·쓰레기가 다가오는 빠르기
  raftEvery: 1.15,       // 쓰레기·빈 상자가 오는 간격(초)
  raftWaveEvery: 3.4,    // 큰 파도가 오는 간격(초)
  raftAir: .75,          // 점프해서 떠 있는 시간(초)
  raftBack: 30,          // 부딪히면 밀려나는 거리(m)
  // 삼성신화 ② 활쏘기
  arrows: 3, range: 75, windK: 16, hitR: 8, brokenRate: .45, flySec: .7,
  // 영등할망 ① 박자 맞춰 씨 던지기
  bpm: 110,              // 영등할망 ① 박자 맞춰 씨 던지기: 메트로놈 빠르기
  beatWin: .15,          // 8번(나) 박 판정: 정박 앞뒤 몇 초
  rhythmNeed: 6,         // 연속으로 맞혀야 하는 마디 수
  // 영등할망 ② 짚배
  weaveTaps: 6, flagTurnMs: 1700, flagRightRate: .35,
  // 백주또 ① 아이들
  kidSpeed: 46, kidFlee: 22, kidCatch: 6.5, kidLimit: 3, yeotMs: 1500, yeotR: 22, hideMin: 2.5, hideMax: 5,
  // 백주또 ② 바구니 균형 잡기
  balSec: 30,            // 밭까지 걷는 시간(초)
  balTorque: 150,        // ◀ ▶를 누를 때 바로잡는 힘
  balUnstable: 1.7,      // 가만히 두면 더 기우는 정도
  balGust: 95,           // 바람이 미는 힘
  balBump: 55,           // 돌부리를 밟을 때 휘청하는 정도
  balSpill: 38           // 이만큼(도) 넘게 기울면 쏟아진다
};

/* 물건: bad가 있으면 버려야 하는 물건이다. bad는 잘못 보관했을 때 신이 하는 말 */
const ITEMS = {
  shovel: { name: '삽', ic: 'tool_shovel', tool: 1 },
  basket: { name: '바구니', ic: 'tool_basket', tool: 1 },
  pouch: { name: '씨앗 주머니', ic: 'tool_pouch', tool: 1 },
  scissors: { name: '꽃가위', ic: 'tool_scissors', tool: 1 },
  hook: { name: '갈고리 장대', ic: 'tool_hook', tool: 1 },
  bow: { name: '활과 화살', ic: 'tool_bow', tool: 1 },
  taewak: { name: '테왁과 망사리', ic: 'tool_taewak', tool: 1 },
  straw: { name: '짚단', ic: 'tool_straw', tool: 1 },
  yeotBasket: { name: '엿 바구니', ic: 'tool_yeot', tool: 1 },
  lunch: { name: '점심 광주리와 국그릇', ic: 'tool_lunch', tool: 1 },

  soil: { name: '고른 흙', ic: 'soil' },
  soilRotten: { name: '썩은 흙', ic: 'soilRotten', bad: '거무스름하고 벌레 꼬인 썩은 흙이구나.' },
  soilStony: { name: '돌 섞인 흙', ic: 'soilStony', bad: '돌이 잔뜩 섞인 흙으로는 오름을 빚을 수 없단다.' },
  silk: { name: '명주', ic: 'silk', unit: '동' },
  silkTorn: { name: '찢어진 명주', ic: 'silkTorn', bad: '찢어진 명주로는 속옷을 지을 수 없구나.' },

  fBone: { name: '뼈살이꽃', ic: 'flower_white' },
  fFlesh: { name: '살살이꽃', ic: 'flower_pink' },
  fBlood: { name: '피살이꽃', ic: 'flower_red' },
  fBreath: { name: '숨살이꽃', ic: 'flower_blue' },
  fEvil: { name: '수레멸망악심꽃', ic: 'evilFlower', bad: '그건 사람을 해치는 수레멸망악심꽃이야!' },
  millet: { name: '조', ic: 'seed_millet' }, barley: { name: '보리', ic: 'seed_barley' },
  bean: { name: '콩', ic: 'seed_bean' }, redbean: { name: '팥', ic: 'seed_redbean' }, buckwheat: { name: '메밀', ic: 'buckwheat' },
  chaff: { name: '쭉정이', ic: 'chaff', bad: '속이 빈 쭉정이는 심어도 싹이 나지 않아.' },
  weed: { name: '잡초 씨', ic: 'weedSeed', bad: '잡초 씨를 뿌리면 밭이 엉망이 돼.' },

  chest: { name: '석함', ic: 'stoneChest' },
  emptyBox: { name: '빈 나무 상자', ic: 'emptyBox', bad: '텅 빈 나무 상자는 필요 없다.' },
  driftTrash: { name: '떠밀려 온 쓰레기', ic: 'driftTrash', bad: '쓰레기는 버려야지.' },
  arrow: { name: '곧은 화살', ic: 'arrow' },
  brokenArrow: { name: '부러진 화살', ic: 'brokenArrow', bad: '부러진 화살로는 쏠 수 없다.' },

  conchSeed: { name: '소라 씨', ic: 'conch' }, abaloneSeed: { name: '전복 씨', ic: 'abalone' }, seaweedSeed: { name: '미역 씨', ic: 'seaweed' },
  emptyShell: { name: '빈 소라 껍데기', ic: 'emptyShell', bad: '빈 껍데기는 바다 밭에 필요 없단다.' },
  netTrash: { name: '그물 쓰레기', ic: 'netTrash', bad: '그물 쓰레기는 바다를 아프게 한단다.' },
  tteok: { name: '떡', ic: 'tteok' }, fruit: { name: '과일', ic: 'tangerine' }, fish: { name: '생선', ic: 'fish' },
  spoiled: { name: '상한 생선', ic: 'spoiled', bad: '상한 음식을 바칠 수는 없지.' },

  dirtyTteok: { name: '흙 묻은 떡', ic: 'dirtyTteok', bad: '흙 묻은 떡을 가져갈 수는 없구나.' },
  spoiledSide: { name: '상한 반찬', ic: 'spoiledSide', bad: '쉰 반찬은 먹으면 배탈이 난단다.' }
};

/* 과업 정보: 맵에서 도구를 주는 곳(giver), 과업 장소(place), 진행 함수(mod) */
const TASKS = {
  seolmundae: {
    1: { title: '고른 흙 모으기', mod: 'soil', tool: 'shovel', giver: { ic: 'tool_shovel', label: '길가 돌담 옆' }, place: '한라산 기슭' },
    2: { title: '명주 모으기', mod: 'silk', tool: 'basket', giver: { sp: 'npc_anak', label: '마을 아낙' }, place: '제주 마을' }
  },
  jacheongbi: {
    1: { title: '서천꽃밭 환생꽃 꺾기', mod: 'flowers', tool: 'scissors', giver: { sp: 'npc_officer', label: '꽃감관' }, place: '서천꽃밭' },
    2: { title: '오곡 씨앗 받아 오기', mod: 'seeds', tool: 'pouch', giver: { ic: 'tool_pouch', label: '창고' }, place: '하늘 옥황 곳간' }
  },
  samsin: {
    1: { title: '파도 넘어 석함 건지기', mod: 'raft', tool: 'hook', giver: { sp: 'npc_fisher', label: '어부' }, place: '온평리 바닷가' },
    2: { title: '활쏘기로 살 땅 정하기', mod: 'archery', tool: 'bow', giver: { sp: 'npc_smith', label: '대장장이' }, place: '삼사석(화북)' }
  },
  yeongdeung: {
    1: { title: '박자 맞춰 씨 던지기', mod: 'rhythm', tool: 'taewak', giver: { sp: 'npc_haenyeo', label: '해녀 삼춘' }, place: '귀덕리 복덕개' },
    2: { title: '배웅 짚배 띄우기', mod: 'boat', tool: 'straw', giver: { sp: 'npc_elder', label: '마을 어른' }, place: '칠머리당' }
  },
  baekjudo: {
    1: { title: '흩어진 아이들 데려오기', mod: 'kids', tool: 'yeotBasket', giver: { ic: 'tool_yeot', label: '당' }, place: '송당 들판' },
    2: { title: '바구니 이고 점심 나르기', mod: 'balance', tool: 'lunch', giver: { ic: 'tool_lunch', label: '부엌' }, place: '돌밭길' }
  }
};

const Tasks = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const root = $('#tk'), layer = $('#tkLayer'), bgEl = $('#tkBg'), hudEl = $('#tkHud'), lockEl = $('#tkLock');
  const todoEl = $('#tkTodo'), nextBtn = $('#btnTkNext'), placeEl = $('#tkPlace'), talkEl = $('#tkTalk');
  const invEl = $('#inv'), popEl = $('#getPop'), warnEl = $('#warn');
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bat = w => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
  const josa = (w, a, b) => w + (bat(w) ? a : b);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const icon = k => Art.ICON(k);

  let ctx = null, ticks = [], raf = 0, last = 0, popOpen = 0, talkOpen = 0, finished = false, resolveRun = null;
  let miss = {}, onHint = null, onLost = null, onInv = null, invDrag = null, detach = [], modClean = null;
  const inv = new Map();

  /* ---------- 효과음 (game.js의 Snd를 빌려 쓴다) ---------- */
  const S = {
    tone: (...a) => ctx && ctx.Snd.tone(...a), noise: (...a) => ctx && ctx.Snd.noise(...a),
    warn() { this.tone([196, 147], .22, 'square', .07); },
    bell() { this.tone([1568, 2093, 1568], .22, 'sine', .08); },
    cough() { this.noise(.12, .5, 420); setTimeout(() => this.noise(.16, .45, 380), 220); },
    dig() { this.noise(.18, .45, 260); },
    splash() { this.noise(.35, .35, 900); },
    twang() { this.tone([330, 220], .12, 'sawtooth', .06); },
    // 숨비소리 "호오이~": 높은 휘파람이 길게 내려온다
    sumbi() {
      const c = ctx && ctx.Snd.ctx; if (!c) return; if (c.state === 'suspended') c.resume();
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = 'sine'; o.frequency.setValueAtTime(1500, t); o.frequency.linearRampToValueAtTime(1750, t + .25); o.frequency.exponentialRampToValueAtTime(760, t + 1.1);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.25); this.noise(.5, .12, 2400);
    },
    note(i) { this.tone([[392, 440, 494, 523, 587, 659][i % 6]], .12, 'triangle', .06); }
  };

  /* ---------- 보따리 ---------- */
  const Inv = {
    n: id => inv.get(id) || 0,
    has: id => inv.has(id),
    add(id, n = 1) { inv.set(id, Inv.n(id) + n); render(id); },
    take(id, n = 1) { const v = Inv.n(id) - n; if (v > 0) inv.set(id, v); else inv.delete(id); render(); },
    bad: () => [...inv.keys()].find(id => ITEMS[id].bad),
    reset() { inv.clear(); render(); },
    show(v) { invEl.hidden = !v; document.body.classList.toggle('has-inv', !!v); }
  };
  function render(bump) {
    invEl.innerHTML = '<b class="inv-t">👜 보따리</b><div class="inv-row">' + ([...inv].map(([id, n]) => {
      const it = ITEMS[id], cnt = it.unit ? n + it.unit : n > 1 ? '×' + n : '';
      return `<button class="chip${it.bad ? ' bad' : ''}${it.tool ? ' tool' : ''}${id === bump ? ' bump' : ''}" type="button" data-id="${id}">${icon(it.ic)}<span class="nm">${esc(it.name)}</span>${cnt ? `<span class="ct">${cnt}</span>` : ''}</button>`;
    }).join('') || '<span class="inv-empty">비어 있어요</span>') + '</div>';
    checkLock();
    onInv && onInv();
  }
  function checkLock() {
    const b = Inv.bad();
    lockEl.hidden = !b || !ctx || ctx.where !== 'task';
    if (b) lockEl.innerHTML = `<b>⚠️ 진행이 잠겼어요</b><span>보따리에서 <em>${esc(ITEMS[b].name)}</em>${bat(ITEMS[b].name) ? '을' : '를'} 눌러 버려야 계속할 수 있어요.</span>`;
  }
  const locked = () => !!Inv.bad();
  const paused = () => popOpen > 0 || talkOpen > 0 || locked();

  /* ---------- 획득 팝업: 보관하기 / 버리기 ---------- */
  function get(id, n = 1, o = {}) {
    const it = ITEMS[id], label = it.unit ? `${it.name} ${n}${it.unit}` : it.name;
    popOpen++;
    return new Promise(res => {
      popEl.innerHTML = `<div class="gp-card"><div class="gp-ic">${icon(it.ic)}</div><h3>${esc(label)} 획득!</h3>${o.note ? `<p>${esc(o.note)}</p>` : ''}
        <div class="gp-row"><button class="btn big primary" type="button" data-a="keep">👜 보관하기</button><button class="btn big" type="button" data-a="drop">🗑️ 버리기</button></div></div>`;
      popEl.hidden = false; ctx.Snd.pick();
      popEl.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        popEl.hidden = true; popEl.onclick = null; popOpen--;
        if (b.dataset.a === 'keep') {
          Inv.add(id, n);
          if (it.bad) { warn(`${it.bad} 보따리에서 버려 다오.`); mistake('keep-bad'); } else ctx.Snd.tap();
          res('keep');
        } else {
          if (!it.bad) {
            warn(it.tool ? `${josa(it.name, '은', '는')} 꼭 필요한 도구란다! 다시 가져가렴.` : `${josa(it.name, '은', '는')} 꼭 필요한데 버렸구나. 다시 구해 오자.`);
            mistake('drop-good'); o.respawn && o.respawn();
          } else ctx.toast('잘 버렸어요!');
          res('drop');
        }
      };
    });
  }

  /* 보따리 물건 누르기 → 버리기 / 끌어서 쓰기(invDrag가 있을 때) */
  let chipDrag = null;
  invEl.addEventListener('pointerdown', e => {
    const c = e.target.closest('.chip'); if (!c || popOpen) return;
    chipDrag = { id: c.dataset.id, x0: e.clientX, y0: e.clientY, drag: false, ghost: null, pid: e.pointerId };
    try { invEl.setPointerCapture(e.pointerId); } catch (err) { /* 캡처 실패해도 된다 */ }
  });
  invEl.addEventListener('pointermove', e => {
    const d = chipDrag; if (!d) return;
    if (!d.drag && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > TUNE.dragPx && invDrag && invDrag.ids.includes(d.id) && !paused()) {
      d.drag = true; d.ghost = document.createElement('div'); d.ghost.className = 'ghost'; d.ghost.innerHTML = icon(ITEMS[d.id].ic);
      document.body.appendChild(d.ghost); invDrag.start && invDrag.start(d.id);
    }
    if (d.drag) {
      d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px';
      invDrag.move && invDrag.move(pt(e));
    }
  });
  const chipUp = e => {
    const d = chipDrag; chipDrag = null; if (!d) return;
    if (d.drag) { d.ghost.remove(); if (invDrag) { const p = pt(e); invDrag.drop(d.id, p, p.y >= 0 && p.y <= 100 && p.x >= 0 && p.x <= 100); } return; }
    if (e.type === 'pointerup') chipMenu(d.id);
  };
  invEl.addEventListener('pointerup', chipUp); invEl.addEventListener('pointercancel', chipUp);
  function chipMenu(id) {
    const it = ITEMS[id]; popOpen++;
    popEl.innerHTML = `<div class="gp-card"><div class="gp-ic">${icon(it.ic)}</div><h3>${esc(it.name)}${it.unit ? ' ' + Inv.n(id) + it.unit : Inv.n(id) > 1 ? ' ×' + Inv.n(id) : ''}</h3>
      <p>${it.tool ? '과업에 꼭 필요한 도구예요.' : it.bad ? '버려야 하는 물건이에요.' : '모아야 하는 물건이에요.'}${invDrag && invDrag.ids.includes(id) ? ' 끌어서 쓸 수 있어요.' : ''}</p>
      <div class="gp-row"><button class="btn big${it.bad ? ' primary' : ''}" type="button" data-a="drop">🗑️ 버리기</button><button class="btn big" type="button" data-a="no">닫기</button></div></div>`;
    popEl.hidden = false;
    popEl.onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      popEl.hidden = true; popEl.onclick = null; popOpen--;
      if (b.dataset.a !== 'drop') return;
      if (it.tool) { warn(`${josa(it.name, '은', '는')} 꼭 필요한 도구란다! 버리면 안 돼.`); mistake('drop-good'); return; }
      const n = Inv.n(id); Inv.take(id, n);
      if (it.bad) { ctx.toast('잘 버렸어요!'); ctx.Snd.tap(); }
      else { warn(`${josa(it.name, '은', '는')} 꼭 필요한데 버렸구나. 다시 구해 오자.`); mistake('drop-good'); onLost && onLost(id, n); }
    };
  }

  /* ---------- 경고 & 힌트 ---------- */
  function warn(text) {
    warnEl.innerHTML = `<span class="w-ic">⚠️</span><img class="w-face" src="${ASSET}sp/${ctx.god.id}.webp" alt=""><p><b>${esc(ctx.god.name)}</b>${esc(text)}</p>`;
    warnEl.hidden = false; warnEl.classList.remove('on'); void warnEl.offsetWidth; warnEl.classList.add('on');
    S.warn(); clearTimeout(warn.t); warn.t = setTimeout(() => { warnEl.hidden = true; }, TUNE.warnMs);
  }
  function mistake(key) {
    miss[key] = (miss[key] || 0) + 1;
    if (miss[key] >= TUNE.hintAfter) { miss[key] = 0; if (onHint) { onHint(key); ctx.toast('💡 힌트! 반짝이는 곳을 보세요'); } }
  }

  /* ---------- 신이 과업 중에 하는 말 ---------- */
  function say(lines) {
    talkOpen++;
    return new Promise(res => {
      let i = 0;
      const show = () => { talkEl.innerHTML = `<img class="t-face" src="${ASSET}sp/${ctx.god.id}.webp" alt=""><div><b>${esc(ctx.god.name)}</b><p>${esc(ctx.fill(lines[i]))}</p><span>▸ 눌러서 계속</span></div>`; };
      talkEl.hidden = false; show();
      talkEl.onclick = () => { ctx.Snd.tap(); if (++i < lines.length) return show(); talkEl.hidden = true; talkEl.onclick = null; talkOpen--; res(); };
    });
  }

  /* ---------- 화면 안 물건 ---------- */
  const H = () => layer.clientHeight || 800, W = () => layer.clientWidth || 450;
  const ar = () => W() / H();                       // 가로 1%가 세로 몇 %인지 보정할 때 쓴다
  const dist = (a, b) => Math.hypot((a.x - b.x) * ar(), a.y - b.y);   // 세로 % 기준 거리
  function place(el, x, y) { el.style.left = x + '%'; el.style.top = y + '%'; el.style.zIndex = 10 + Math.round(y); }
  function el(html, x, y, cls = '') { const e = document.createElement('div'); e.className = 'ob ' + cls; e.innerHTML = html; place(e, x, y); layer.appendChild(e); return e; }
  /* 종이 인형: 발이 (x, y)에 닿는다. h는 화면 높이에 대한 비율 */
  function sprite(key, x, y, h) {
    const r = Rig.create(key, {}); r.el.style.height = Math.round(H() * h) + 'px';
    const e = el('', x, y, 'sp'); e.appendChild(r.el);
    const s = {
      el: e, rig: r, x, y, goal: null, speed: TUNE.walk, res: null,
      set(nx, ny) { s.x = nx; s.y = ny; place(e, nx, ny); },
      walkTo(nx, ny, sp) { s.goal = { x: nx, y: ny }; s.speed = sp || TUNE.walk; return new Promise(r2 => { s.res = r2; }); },
      stop() { s.goal = null; r.walking = false; s.res && s.res(); s.res = null; },
      step(dt) {
        if (!s.goal) return;
        const dx = (s.goal.x - s.x) * ar(), dy = s.goal.y - s.y, d = Math.hypot(dx, dy), st = s.speed * dt;
        if (Math.abs(dx) > .5) r.facing = dx < 0 ? -1 : 1;
        if (d <= st) { s.set(s.goal.x, s.goal.y); s.stop(); return; }
        r.walking = true; s.set(s.x + dx / d * st / ar(), s.y + dy / d * st);
      }
    };
    sprites.push(s); return s;
  }
  let sprites = [];
  function spark(x, y, n = 8) {
    for (let k = 0; k < n; k++) {
      const s = document.createElement('i'); s.className = 'spark'; s.style.left = x + '%'; s.style.top = y + '%'; s.style.zIndex = 200;
      const a = k / n * Math.PI * 2; s.style.setProperty('--dx', Math.cos(a) * 34 + 'px'); s.style.setProperty('--dy', Math.sin(a) * 34 + 'px');
      layer.appendChild(s); setTimeout(() => s.remove(), 650);
    }
  }

  /* ---------- 포인터 입력 하나로: 탭, 꾹 누르기, 드래그 (마우스·터치 공통) ---------- */
  function pt(e) {
    const r = layer.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, type: e.pointerType || 'mouse', t: e.target };
  }
  function ptr(h) {
    let st = null;
    const down = e => {
      if (paused() || e.button > 0) return;
      e.preventDefault(); try { layer.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      const p = pt(e); st = { p0: p, p, hold: false, drag: false, t: e.target, type: p.type };
      h.down && h.down(p, e.target);
      st.timer = setTimeout(() => { if (st && !st.drag) { st.hold = true; h.holdStart && h.holdStart(st.p); } }, TUNE.holdMs);
    };
    const move = e => {
      const p = pt(e);
      if (!st) { h.hover && h.hover(p); return; }
      st.p = p;
      if (!st.drag && !st.hold && Math.hypot((p.x - st.p0.x) * W(), (p.y - st.p0.y) * H()) / 100 > TUNE.dragPx) {
        clearTimeout(st.timer); st.drag = true; h.dragStart && h.dragStart(st.p0, st.t);
      }
      if (st.drag) h.drag && h.drag(p);
      h.move && h.move(p);
    };
    const up = e => {
      if (!st) return; clearTimeout(st.timer);
      const s = st; st = null;
      if (s.drag) h.drop && h.drop(s.p);
      else if (s.hold) h.holdEnd && h.holdEnd(s.p);
      else h.tap && h.tap(s.p, s.t);
      h.up && h.up(s.p, e.type === 'pointercancel');
    };
    const leave = e => { if (!st && h.leave) h.leave(pt(e)); };
    layer.addEventListener('pointerdown', down); layer.addEventListener('pointermove', move);
    layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up); layer.addEventListener('pointerleave', leave);
    detach.push(() => {
      layer.removeEventListener('pointerdown', down); layer.removeEventListener('pointermove', move);
      layer.removeEventListener('pointerup', up); layer.removeEventListener('pointercancel', up); layer.removeEventListener('pointerleave', leave);
    });
  }

  /* ---------- 매 프레임 ---------- */
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!paused() && ctx && ctx.where === 'task') { sprites.forEach(s => s.step(dt)); ticks.slice().forEach(f => f(dt, now)); }
    raf = requestAnimationFrame(frame);
  }
  const waitT = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- 장소(배경) 바꾸기: 탭해서 이동한 것처럼 종이가 넘어간다 ---------- */
  function setBg(key, name) {
    bgEl.innerHTML = Art.BG[key](); placeEl.textContent = '📍 ' + name;
    root.classList.remove('flip'); void root.offsetWidth; root.classList.add('flip');
  }
  function clearScene() { layer.innerHTML = ''; sprites.forEach(s => s.rig.destroy()); sprites = []; ticks = []; }

  /* ---------- 과업 모듈이 쓰는 도구 모음 ---------- */
  function api() {
    return {
      god: ctx.god, heroKey: ctx.hero, Snd: ctx.Snd, S, toast: ctx.toast, fill: ctx.fill, inv: Inv, ITEMS,
      bg: setBg, el, place, sprite, spark, icon, dist, rnd, pick, josa, ar, W, H, wait: waitT, say,
      clear: clearScene,
      todo: t => { todoEl.textContent = t; },
      hud: html => { hudEl.innerHTML = html; },
      tick: f => { ticks.push(f); return () => { ticks = ticks.filter(x => x !== f); }; },
      ptr, get, warn, mistake, paused,
      hint: f => { onHint = f; }, lost: f => { onLost = f; }, onInv: f => { onInv = f; }, invDrag: o => { invDrag = o; },
      done(msg) {
        if (finished) return; finished = true; nextBtn.disabled = false; nextBtn.classList.add('ready');
        ctx.Snd.done(); ctx.toast(msg || '과업 완료! "다음 이야기"를 눌러요');
        todoEl.textContent = '과업 완료! 위의 "다음 이야기"를 눌러 이야기를 이어 가요';
      }
    };
  }

  /* 맵에서 과업을 받을 때: 보따리를 비우고 보여 준다 */
  function begin(c) { ctx = c; ctx.where = 'map'; miss = {}; Inv.reset(); Inv.show(true); }
  /* 과업 장소에 들어가기. "다음 이야기"를 누르면 끝난다 */
  function run(task) {
    detach.forEach(f => f()); detach = []; if (modClean) { modClean(); modClean = null; }
    talkEl.hidden = true; popEl.hidden = true; warnEl.hidden = true; popOpen = 0; talkOpen = 0;
    ctx.where = 'task'; finished = false; miss = {}; onHint = onLost = onInv = invDrag = null;
    clearScene(); hudEl.innerHTML = ''; nextBtn.disabled = true; nextBtn.classList.remove('ready');
    root.style.setProperty('--accent', ctx.god.color);
    checkLock();
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
    return new Promise(res => {
      resolveRun = res;
      modClean = MOD[task.mod](api()) || null;
      render();
    });
  }
  nextBtn.addEventListener('click', () => {
    if (!finished || !resolveRun) return;
    const r = resolveRun; resolveRun = null; end(); Inv.reset(); Inv.show(false); r();
  });
  function end() {
    cancelAnimationFrame(raf); detach.forEach(f => f()); detach = []; if (modClean) { modClean(); modClean = null; } clearScene();
    talkEl.hidden = true; popEl.hidden = true; warnEl.hidden = true; lockEl.hidden = true; popOpen = 0; talkOpen = 0;
    if (ctx) ctx.where = 'map';
  }
  function abort() { end(); resolveRun = null; Inv.reset(); Inv.show(false); ctx = null; }

  return { begin, run, abort, get, warn, Inv, get busy() { return popOpen > 0; } };
})();

/* ======================================================================
   [2] 과업 모듈: 과업 하나에 함수 하나
   ====================================================================== */
const MOD = {};

/* 【설문대할망 ① 고른 흙 모으기】 흙더미를 탭할 때마다 고른 흙 / 썩은 흙 / 돌 섞인 흙이 무작위로 나온다 */
MOD.soil = T => {
  T.bg('hallaFoot', '한라산 기슭');
  T.todo(`흙더미를 탭해서 흙을 파요. 고른 흙 ${TUNE.soilNeed}개를 모아요`);
  const hero = T.sprite(T.heroKey, 50, 92, .17);
  const spots = [[22, 50], [52, 40], [80, 52], [34, 68], [70, 70]];
  const mounds = spots.map(([x, y]) => T.el(T.icon('mound'), x, y, 'tap mound'));
  let busy = false, sure = false;
  const prog = () => {
    T.hud(`<div class="hud-chip">${T.icon('soil')} 고른 흙 ${T.inv.n('soil')} / ${TUNE.soilNeed}</div>`);
    if (T.inv.n('soil') >= TUNE.soilNeed && !T.inv.bad()) T.done('고른 흙을 다 모았어요!');
  };
  T.onInv(prog);
  T.hint(() => { sure = true; T.pick(mounds).classList.add('hint'); });
  T.ptr({
    async tap(p, t) {
      const m = t.closest && t.closest('.mound'); if (!m || busy) return;
      busy = true; const i = mounds.indexOf(m), [x, y] = spots[i];
      await hero.walkTo(x + (hero.x < x ? -7 : 7), y + 4);
      m.classList.remove('dig'); void m.offsetWidth; m.classList.add('dig'); T.S.dig();
      await T.wait(380); T.spark(x, y - 2, 6);
      const r = Math.random();
      const id = sure || m.classList.contains('hint') ? 'soil' : r < TUNE.soilGood ? 'soil' : r < TUNE.soilGood + TUNE.soilRotten ? 'soilRotten' : 'soilStony';
      if (id === 'soil') { sure = false; mounds.forEach(o => o.classList.remove('hint')); }
      await T.get(id);
      busy = false;
    }
  });
  prog();
};

/* 【설문대할망 ② 명주 모으기】 집집마다 주는 명주가 다르고, 찢어진 명주는 버린다. 다 모아도 99동 */
MOD.silk = T => {
  T.bg('village', '제주 마을');
  T.todo('집을 탭해서 명주를 받아요. 찢어진 명주는 버려요');
  const hero = T.sprite(T.heroKey, 50, 92, .16);
  const names = ['고씨네', '양씨네', '부씨네', '강씨네', '문씨네'];
  const spots = [[24, 38], [76, 36], [50, 54], [20, 72], [80, 70]];
  const houses = TUNE.silkHouses.map(([amt, torn], i) => {
    const e = T.el(`${T.icon('house')}<span class="lbl">${names[i]}</span>`, spots[i][0], spots[i][1], 'tap house');
    e.dataset.i = i; return { e, amt, torn, gave: false, kept: false, tornLeft: torn };
  });
  let busy = false;
  const total = () => TUNE.silkHouses.reduce((a, h) => a + h[0], 0);
  const prog = () => {
    const visited = houses.filter(h => h.gave && h.tornLeft === 0).length;
    T.hud(`<div class="hud-chip">${T.icon('silk')} 명주 ${T.inv.n('silk')}동</div><div class="hud-chip">🏠 ${visited} / ${houses.length}집</div>`);
    houses.forEach(h => h.e.classList.toggle('empty', h.gave && h.tornLeft === 0));
    if (visited === houses.length && T.inv.n('silk') === total() && !T.inv.bad()) {
      T.done(`마을 명주를 다 모았는데 ${total()}동이에요… 한 동이 모자라요`);
    }
  };
  T.onInv(prog);
  T.lost(id => { if (id === 'silk') houses.forEach(h => { if (h.kept) { h.kept = false; h.gave = false; } }); prog(); });
  T.hint(() => { houses.filter(h => !(h.gave && h.tornLeft === 0)).forEach(h => h.e.classList.add('hint')); T.toast('찢어진 명주는 가운데가 찢어지고 실밥이 너덜너덜해요'); });
  T.ptr({
    async tap(p, t) {
      const he = t.closest && t.closest('.house'); if (!he || busy) return;
      const h = houses[+he.dataset.i];
      if (h.gave && h.tornLeft === 0) { T.toast(`${names[houses.indexOf(h)]} 명주는 다 받았어요`); return; }
      busy = true; h.e.classList.remove('hint');
      { const [hx, hy] = spots[houses.indexOf(h)]; await hero.walkTo(hx, hy + 9); }
      T.Snd.tap();
      const list = [...Array(h.tornLeft).fill('silkTorn'), ...(h.gave ? [] : ['silk'])].sort(() => Math.random() - .5);
      for (const id of list) {
        if (id === 'silk') {
          h.gave = true;
          const r = await T.get('silk', h.amt, { note: `${names[houses.indexOf(h)]}에서 명주 ${h.amt}동을 내주었어요`, respawn: () => { h.gave = false; } });
          h.kept = r === 'keep';
        } else { h.tornLeft--; await T.get('silkTorn', 1); }
        if (T.inv.bad()) break;
      }
      busy = false; prog();
    }
  });
  prog();
};

/* 【자청비 ① 서천꽃밭 환생꽃 꺾기】 '무궁화꽃이 피었습니다' 방식.
   꽃밭지기가 등을 돌리고 노래하는 동안 꾹 누르면 걷고, 꽃 앞에서 꾹 누르면 꺾기 게이지가 찬다.
   뒤돌아볼 때는 손을 떼야 한다. 꽃밭지기가 보지 않는 구역에서는 몰래 꺾을 수 있다. */
MOD.flowers = T => {
  T.bg('seocheon', '서천꽃밭');
  T.todo('노래하는 동안 꾹 눌러 꽃을 따요. 뒤돌아보면 꽃 따기를 멈춰요!');
  const keeper = T.sprite('npc_keeperBack', 50, 25, .22);
  const lyricEl = T.el('', 50, 27, 'lyric'), cone = T.el('', 50, 60, 'cone'), cue = T.el('', 50, 9, 'cue');
  const zoneOf = x => x < 38 ? 0 : x > 62 ? 2 : 1;
  const ZX = [19, 50, 81];
  const good = [['fBone', 22, 46], ['fFlesh', 78, 42], ['fBlood', 50, 52], ['fBreath', 30, 34]];
  const evil = [['fEvil', 70, 58], ['fEvil', 40, 62], ['fEvil', 58, 36]];
  const flowers = [...good, ...evil].map(([id, x, y]) => ({ id, x, y, e: T.el(T.icon(ITEMS[id].ic), x, y, 'flower'), got: false }));
  const hero = T.sprite(T.heroKey, 50, 94, .13);
  const gauge = T.el('<i></i>', 50, 80, 'gauge'); gauge.hidden = true;
  const START = { x: 50, y: 94 };
  const LYRIC = '꽃이 피었습니다~';
  let holding = false, aim = null, cut = 0, phase = 'sing', t = 0, ci = 0, gap = TUNE.songSlowMs, fastAt = 0;
  let cueMs = TUNE.cueMs, zone = 1, nextZone = 1, hintZone = false, busy = false, done = false;

  const near = () => flowers.find(f => !f.got && T.dist(f, hero) < TUNE.flowerReach);
  const prog = () => {
    const n = good.filter(([id]) => T.inv.has(id)).length;
    T.hud(`<div class="hud-chip">🌸 환생꽃 ${n} / ${good.length}</div>`);
    if (n === good.length && !T.inv.bad() && !done) {
      done = true; phase = 'end'; lyricEl.textContent = ''; cone.classList.remove('on'); cue.textContent = '';
      T.done('환생꽃 네 송이를 다 모았어요!');
    }
  };
  T.onInv(prog);
  T.lost(id => { const f = flowers.find(o => o.id === id && o.got); if (f) { f.got = false; f.e.hidden = false; } });
  T.hint(k => { if (k === 'caught') hintZone = true; const f = flowers.find(o => !o.got && !ITEMS[o.id].bad); f && f.e.classList.add('hint'); });

  function newSong() {
    phase = 'sing'; ci = 0; t = 0; lyricEl.textContent = '♪ '; keeper.rig.el.querySelector('img').src = `${ASSET}sp/npc_keeperBack.webp`;
    // 매번 빠르기가 다르다: 느리게 가다가 어느 글자부터 갑자기 빨라진다
    gap = T.rnd(TUNE.songSlowMs * .7, TUNE.songSlowMs * 1.2); fastAt = Math.floor(T.rnd(3, LYRIC.length - 2));
    nextZone = Math.floor(Math.random() * 3); cone.classList.remove('on'); cue.textContent = '';
  }
  // 뒤돌아본 꽃밭지기는 꽃밭 전체를 본다. 걷는 건 괜찮지만, 꽃을 따고 있으면 모은 꽃을 모두 빼앗긴다
  function caught() {
    const took = good.filter(([id]) => T.inv.has(id)).map(([id]) => id);
    took.forEach(id => { T.inv.take(id); const f = flowers.find(o => o.id === id); if (f) { f.got = false; f.e.hidden = false; } });
    T.warn(took.length ? `내 꽃 돌려놔!!!!!!!! (환생꽃 ${took.length}송이를 빼앗겼어요)` : '내 꽃 돌려놔!!!!!!!! 꽃밭지기가 볼 때는 꽃을 따면 안 돼요.');
    T.mistake('caught'); lyricEl.textContent = '😡 내 꽃 돌려놔!!!!!!!!';
    holding = false; cut = 0; gauge.hidden = true; hero.rig.walking = false;
  }
  T.ptr({
    down(p) { if (!busy) { holding = true; aim = p; } },
    move(p) { if (holding) aim = p; },
    up() { holding = false; hero.rig.walking = false; }
  });
  T.tick(dt => {
    if (busy) return;
    // 꽃밭지기
    t += dt * 1000;
    if (phase === 'sing') {
      const g = ci >= fastAt ? TUNE.songFastMs : gap;
      if (t >= g) { t = 0; ci++; lyricEl.textContent = '♪ ' + LYRIC.slice(0, ci); T.S.note(ci); if (ci >= LYRIC.length) { phase = 'cue'; t = 0; Math.random() < .5 ? (T.S.bell(), cue.textContent = '🔔 딸랑!') : (T.S.cough(), cue.textContent = '💬 에헴!'); if (hintZone) cue.textContent += ' (곧 뒤돌아봐요! 손을 떼요)'; } }
    } else if (phase === 'cue') {
      if (t >= cueMs) {
        phase = 'look'; t = 0; zone = nextZone; cueMs = Math.max(TUNE.cueMinMs, cueMs - TUNE.cueStep);
        keeper.rig.el.querySelector('img').src = `${ASSET}sp/npc_keeper.webp`; keeper.rig.facing = zone === 0 ? -1 : 1;
        cone.style.left = '50%'; cone.classList.add('on', 'all'); lyricEl.textContent = '👀 누구냐!'; cue.textContent = '';
      }
    } else if (phase === 'look') {
      // 꽃밭 전체를 본다: 손을 뗄 틈이 지난 뒤에도 꽃 앞에서 누르고 있으면(꽃을 따는 중) 들킨다
      if (holding && near() && t >= TUNE.lookGraceMs) { caught(); }
      if (t >= TUNE.lookMs) newSong();
    }
    // 주인공: 꾹 누르면 걷고, 꽃 앞이면 꺾는다
    const f = near();
    if (holding && f && phase !== 'look') {
      hero.rig.walking = false; cut += dt / TUNE.cutSec; gauge.hidden = false;
      T.place(gauge, hero.x, hero.y - 15); gauge.firstChild.style.width = Math.min(100, cut * 100) + '%';
      if (cut >= 1) {
        cut = 0; gauge.hidden = true; holding = false; f.got = true; f.e.hidden = true; busy = true; T.spark(f.x, f.y);
        T.get(f.id, 1, { respawn: () => { f.got = false; f.e.hidden = false; } }).then(() => { busy = false; });
      }
    } else {
      if (!holding) { cut = Math.max(0, cut - dt); if (!cut) gauge.hidden = true; }
      if (holding && aim) {
        const dx = (aim.x - hero.x) * T.ar(), dy = aim.y - hero.y, d = Math.hypot(dx, dy), st = TUNE.flowerWalk * dt;
        if (d > 1) { hero.rig.walking = true; if (Math.abs(dx) > .5) hero.rig.facing = dx < 0 ? -1 : 1; hero.set(Math.max(6, Math.min(94, hero.x + dx / d * Math.min(st, d) / T.ar())), Math.max(30, Math.min(95, hero.y + dy / d * Math.min(st, d)))); }
        else hero.rig.walking = false;
      }
    }
  });
  newSong(); prog();
};

/* 【자청비 ② 오곡 씨앗 받아 오기】 씨앗을 드래그해서 주머니(보관) 또는 바깥(버리기)으로 나눈다.
   조·보리·콩·팥 4종을 모으면 "메밀이 없구나!" → 숨은 메밀을 찾는다 */
MOD.seeds = T => {
  T.bg('skyBarn', '하늘 옥황 곳간');
  T.todo('씨앗을 끌어서 주머니에 담거나 바깥에 버려요');
  const POUCH = { x: 27, y: 86 }, OUT = { x: 74, y: 86 };
  T.el(`${T.icon('tool_pouch')}<span class="lbl">주머니에 담기</span>`, POUCH.x, POUCH.y, 'zone keep');
  T.el('<span class="bin">🗑️</span><span class="lbl">바깥에 버리기</span>', OUT.x, OUT.y, 'zone out');
  const FIRST = ['millet', 'barley', 'bean', 'redbean'], ALL = [...FIRST, 'buckwheat'];
  const floor = () => ({ x: T.rnd(12, 88), y: T.rnd(30, 70) });
  const seeds = [];
  const add = (id, x, y, cls = '') => { const p = x == null ? floor() : { x, y }; const s = { id, x: p.x, y: p.y, e: T.el(T.icon(ITEMS[id].ic), p.x, p.y, 'seed ' + cls) }; s.e.dataset.k = seeds.length; seeds.push(s); return s; };
  [...FIRST, 'chaff', 'chaff', 'chaff', 'weed', 'weed', 'weed'].sort(() => Math.random() - .5).forEach(id => add(id));
  let phase = 1, drag = null, hidden = null, done = false;
  const prog = () => {
    const have = (phase === 1 ? FIRST : ALL).filter(id => T.inv.has(id)).length;
    T.hud(`<div class="hud-chip">🌾 오곡 ${ALL.filter(id => T.inv.has(id)).length} / 5</div>`);
    if (phase === 1 && have === FIRST.length && !T.inv.bad()) { phase = 0; setTimeout(second, 400); }
    if (phase === 2 && have === ALL.length && !T.inv.bad() && !done) { done = true; T.done('오곡 씨앗을 다 받았어요!'); }
  };
  async function second() {
    await T.say(['조, 보리, 콩, 팥… 그런데 메밀이 없구나!', '곳간 구석 어딘가에 메밀이 숨어 있을 거야. 잘 찾아봐.']);
    phase = 2; T.todo('곳간 구석에 숨은 메밀을 찾아 주머니에 담아요');
    hidden = add('buckwheat', 90, 24, 'hidden');
    add('chaff'); add('weed');
  }
  T.onInv(prog);
  T.lost(id => add(id));
  T.hint(() => { if (phase === 2 && hidden) hidden.e.classList.add('hint'); else seeds.filter(s => !ITEMS[s.id].bad).forEach(s => s.e.classList.add('hint')); });
  T.ptr({
    tap(p, t) {
      const e = t.closest && t.closest('.seed');
      if (e && e.classList.contains('hidden')) { e.classList.remove('hidden', 'hint'); T.spark(p.x, p.y); T.toast('메밀을 찾았다! 주머니로 끌어 담아요'); return; }
      if (!e && phase === 2) T.mistake('find');
    },
    dragStart(p, t) {
      const e = t.closest && t.closest('.seed'); if (!e || e.classList.contains('hidden')) return;
      drag = seeds[+e.dataset.k]; drag.e.classList.add('drag');
    },
    drag(p) { if (drag) T.place(drag.e, p.x, p.y); },
    drop(p) {
      const s = drag; drag = null; if (!s) return; s.e.classList.remove('drag', 'hint');
      if (T.dist(p, POUCH) < TUNE.dropReach) {
        s.e.remove(); T.inv.add(s.id); const it = ITEMS[s.id];
        if (it.bad) { T.warn(`${it.bad} 주머니에서 버려 줘.`); T.mistake('keep-bad'); } else { T.Snd.pick(); T.toast(`${T.josa(it.name, '을', '를')} 주머니에 담았다!`); }
      } else if (T.dist(p, OUT) < TUNE.dropReach) {
        s.e.remove(); const it = ITEMS[s.id];
        if (!it.bad) { T.warn(`${T.josa(it.name, '은', '는')} 진짜 씨앗이야! 다시 주워 담자.`); T.mistake('drop-good'); add(s.id); } else { T.Snd.tap(); T.toast('잘 버렸어요!'); }
      } else { s.x = p.x; s.y = p.y; T.place(s.e, Math.max(6, Math.min(94, p.x)), Math.max(18, Math.min(78, p.y))); }
    }
  });
  prog();
};

/* 【삼성신화 ① 파도 넘어 석함 건지기】 뗏목을 타고 밀려오는 파도를 넘으며 떠내려가는 석함까지 간다.
   - 길은 왼쪽·가운데·오른쪽 3줄. ◀ ▶ 버튼(PC는 ←/→)으로 줄을 옮겨 떠밀려 오는 쓰레기·빈 상자를 피한다.
   - 큰 파도(바다 전체를 가로지르는 물결)는 뗏목에 닿는 순간 "점프"(PC는 스페이스·↑)로 뛰어넘어야 한다.
   - 부딪히면 뒤로 밀려나 석함까지 거리가 늘어난다(게임 오버 없음).
   - 거리가 0이 되면 석함이 나타난다. 갈고리가 닿는 거리(같은 줄이나 옆 줄, 뗏목 바로 앞)에 왔을 때 석함을 탭해 건진다.
     놓치면 다시 떠내려가 거리가 조금 늘어난다. 빈 상자·쓰레기를 건지면 보따리에서 버려야 한다 */
MOD.raft = T => {
  T.bg('onpyeong', '온평리 바닷가 (황루알, 연혼포)');
  T.todo('◀ ▶로 피하고, 파도엔 점프! 석함은 뗏목으로 닿거나 탭해서 건져요');
  T.el('<i class="w1"></i><i class="w2"></i><i class="w3"></i>', 50, 50, 'rsea');   // 뗏목이 떠 가는 먼바다
  const LANES = [-1, 0, 1], RAFT_Y = 80, TOP = 54, REACH = [64, 84];
  const laneX = (l, y) => 50 + l * 30 * scaleAt(y);
  const scaleAt = y => .3 + .7 * Math.max(0, Math.min(1, (y - TOP) / (RAFT_Y - TOP)));
  const raft = T.el('<i class="planks"></i>', 50, RAFT_Y + 4, 'raft');
  const hero = T.sprite(T.heroKey, 50, RAFT_Y + 1, .12);
  const bl = T.el('◀', 15, 92, 'rctl l'), br = T.el('▶', 85, 92, 'rctl r'), bj = T.el('<b>점프</b><small>파도 넘기</small>', 50, 92, 'rctl j');
  let clock = 0, lastTrash = -9, lastWave = -9, lastChest = -9;
  let lane = 0, rx = 50, air = 0, dist = TUNE.raftDist, speed = TUNE.raftSpeed, objs = [], tTrash = 1.2, tWave = TUNE.raftWaveEvery, chestOut = false, busy = false, done = false, hintOn = false;
  const prog = () => {
    const left = Math.max(0, Math.round(dist));
    T.hud(`<div class="hud-chip">${T.icon('stoneChest')} 석함까지 ${chestOut ? '바로 앞!' : left + 'm'}</div><div class="hud-chip raftbar"><i style="width:${Math.round(100 - left / TUNE.raftDist * 100)}%"></i></div>`);
  };
  function spawn(kind, l) {
    const id = kind === 'wave' ? null : kind;
    const e = kind === 'wave' ? T.el('<i></i>', 50, TOP, 'rwave') : T.el(T.icon(ITEMS[id].ic), laneX(l, TOP), TOP, 'rob' + (kind === 'chest' ? ' chest' : ''));
    const o = { kind, id, l, y: TOP, e, hit: false };
    if (kind === 'chest' && hintOn) e.classList.add('hint');
    objs.push(o); return o;
  }
  function knock(msg, back) {
    dist = Math.min(TUNE.raftDist, dist + back); T.warn(msg); T.mistake('hit'); T.S.splash();
    raft.animate([{ transform: 'translate(-50%,-50%) rotate(0)' }, { transform: 'translate(-50%,-50%) rotate(-8deg)' }, { transform: 'translate(-50%,-50%) rotate(6deg)' }, { transform: 'translate(-50%,-50%) rotate(0)' }], { duration: 500 });
    prog();
  }
  function steer(d) { if (done) return; lane = Math.max(-1, Math.min(1, lane + d)); T.S.tone([520], .04, 'sine', .04); }
  function jump() { if (done || air > 0) return; air = TUNE.raftAir; T.S.tone([392, 587], .08, 'triangle', .06); }
  async function hook(o, body) {
    if (busy || done) return;
    const near = body || o.y >= REACH[0] && o.y <= REACH[1] && Math.abs(o.l - lane) <= 1;
    if (!near) { T.toast('아직 갈고리가 닿지 않아요! 뗏목 바로 앞에 오면 눌러요'); T.mistake('far'); return; }
    busy = true; T.S.splash(); o.e.remove(); objs = objs.filter(x => x !== o);
    if (!body) {
      const line = T.el('', 0, 0, 'hookline'); const hx = rx, hy = RAFT_Y - 8, ox = laneX(o.l, o.y);
      line.style.left = hx + '%'; line.style.top = hy + '%';
      line.style.width = Math.hypot((ox - hx) * T.W() / 100, (o.y - hy) * T.H() / 100) + 'px';
      line.style.transform = `rotate(${Math.atan2((o.y - hy) * T.H(), (ox - hx) * T.W())}rad)`;
      await T.wait(320); line.remove();
    } else T.spark(rx, RAFT_Y - 8, 10);
    if (o.kind === 'chest') chestOut = false;
    await T.get(o.id, 1, o.kind === 'chest' ? { note: '단단한 돌 상자예요. 안에서 무언가 움직여요!' } : {});
    busy = false;
  }
  T.onInv(() => {
    prog();
    if (!done && T.inv.has('chest') && !T.inv.bad()) {
      done = true; objs.forEach(o => o.e.remove()); objs = [];
      T.el(T.icon('stoneChest'), 50, 62, 'chest-open'); T.S.bell(); T.spark(50, 60, 12);
      T.toast('석함 안에서 세 공주와 송아지, 망아지, 오곡 씨앗이 나왔다!');
      setTimeout(() => T.done('파도를 넘어 석함을 건졌어요!'), 900);
    }
  });
  T.hint(k => { hintOn = true; if (k === 'hit') { speed = Math.max(TUNE.raftSpeed * .75, speed * .85); T.toast('💡 파도가 뗏목 앞 흰 줄에 닿을 때 점프!'); } objs.filter(o => o.kind === 'chest').forEach(o => o.e.classList.add('hint')); });
  T.ptr({
    down(p, t) {
      const c = t.closest && t.closest('.rctl');
      if (c) { c.classList.add('press'); setTimeout(() => c.classList.remove('press'), 120); if (c === bl) steer(-1); else if (c === br) steer(1); else jump(); return; }
      const ob = t.closest && t.closest('.rob'); if (ob) { const o = objs.find(x => x.e === ob); if (o) hook(o); }
    }
  });
  const key = e => {
    if (e.repeat) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); steer(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); steer(1); }
    else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); jump(); }
  };
  document.addEventListener('keydown', key);
  T.el('', 50, RAFT_Y - 3, 'rline');   // 파도가 닿는 흰 줄(뗏목 바로 앞)
  T.tick(dt => {
    if (busy) return;
    // 뗏목과 주인공
    rx += (laneX(lane, RAFT_Y) - rx) * Math.min(1, dt * 12);
    air = Math.max(0, air - dt);
    const lift = air > 0 ? Math.sin((1 - air / TUNE.raftAir) * Math.PI) * 9 : 0;
    T.place(raft, rx, RAFT_Y + 4 - lift); hero.set(rx, RAFT_Y + 1 - lift);
    if (done) return;
    // 거리와 빠르기: 가까워질수록 빨라진다
    clock += dt;
    // 석함·쓰레기·큰 파도는 시간 간격을 두고 내보내서 서로 겹쳐 나오지 않게 한다
    if (!chestOut) { dist -= dt * TUNE.raftAdvance; if (dist <= 0) { dist = 0; tTrash = Math.max(tTrash, .3); tWave = Math.max(tWave, .3); if (clock - lastTrash > .9 && clock - lastWave > .9) { chestOut = true; lastChest = clock; spawn('chest', T.pick(LANES)); } } }
    const sp = speed * (1 + (1 - dist / TUNE.raftDist) * .6);
    tTrash -= dt; tWave -= dt;
    if (tTrash <= 0 && (clock - lastWave < .7 || clock - lastChest < .9)) tTrash = .15;
    else if (tTrash <= 0) {
      lastTrash = clock; tTrash = T.rnd(TUNE.raftEvery * .7, TUNE.raftEvery * 1.2);
      const free = T.pick(LANES); LANES.filter(l => l !== free && Math.random() < (dist < TUNE.raftDist * .5 ? .6 : .4)).forEach(l => spawn(Math.random() < .3 ? 'emptyBox' : 'driftTrash', l));
    }
    if (tWave <= 0 && (clock - lastTrash < .7 || clock - lastChest < .9)) tWave = .15;
    else if (tWave <= 0) { lastWave = clock; tWave = T.rnd(TUNE.raftWaveEvery * .7, TUNE.raftWaveEvery * 1.2); spawn('wave', 0); }
    objs.forEach(o => {
      o.y += sp * dt * scaleAt(o.y) * 1.25;
      const s = scaleAt(o.y);
      if (o.kind === 'wave') { T.place(o.e, 50, o.y); o.e.style.setProperty('--s', s); }
      else { T.place(o.e, laneX(o.l, o.y), o.y); o.e.style.setProperty('--s', s); o.e.classList.toggle('in', o.y >= REACH[0] && o.y <= REACH[1] && Math.abs(o.l - lane) <= 1); }
      // 부딪힘
      if (!o.hit && o.y >= RAFT_Y - 4 && o.y <= RAFT_Y + 2) {
        if (o.kind === 'chest') { if (o.l === lane) { o.hit = true; hook(o, true); } }
        else if (o.kind === 'wave') { o.hit = true; if (air <= 0) knock('큰 파도에 휩쓸렸다! 파도가 흰 줄에 닿을 때 점프해야 해.', TUNE.raftBack); else T.spark(rx, RAFT_Y - 6, 6); }
        else if (o.l === lane && o.kind !== 'chest') { o.hit = true; knock(`${ITEMS[o.id].name}에 부딪혔다! ◀ ▶로 비켜 가자.`, TUNE.raftBack * .7); }
      }
      if (o.y > 100) { o.gone = true; o.e.remove(); if (o.kind === 'chest') { chestOut = false; dist = TUNE.raftDist * .15; T.toast('석함이 떠내려갔어요! 다시 쫓아가요'); T.mistake('miss'); } }
    });
    objs = objs.filter(o => !o.gone);
    prog();
  });
  prog();
  return () => document.removeEventListener('keydown', key);
};

/* 【삼성신화 ② 활쏘기로 살 땅 정하기】 드래그로 시위를 당겼다 놓는다. 바람에 화살이 휜다.
   고을나는 일도, 양을나는 이도, 부을나는 삼도 과녁 */
MOD.archery = T => {
  T.bg('samsaseok', '삼사석 (화북)');
  T.todo('아래쪽을 눌러 뒤로 끌었다가 놓으면 화살이 날아가요');
  const TG = [{ name: '일도', x: 22, y: 24, who: '고을나' }, { name: '이도', x: 50, y: 18, who: '양을나' }, { name: '삼도', x: 78, y: 24, who: '부을나' }];
  TG.forEach(g => { g.e = T.el(`${T.icon('target')}<span class="lbl">${g.name}</span>`, g.x, g.y, 'targ'); });
  const BOW = { x: 50, y: 82 };
  T.el(T.icon('tool_bow'), BOW.x, BOW.y, 'bow');
  const hero = T.sprite(T.heroKey, 36, 94, .14);
  const aimEl = T.el('', BOW.x, BOW.y, 'aim'); aimEl.hidden = true;
  const flag = document.createElement('div'); flag.className = 'windflag'; document.querySelector('#tkHud').after(flag);
  if (!T.inv.n('arrow')) T.inv.add('arrow', TUNE.arrows);
  let turn = 0, wind = 0, pull = null, flying = false, hintAim = false, fallen = [];
  function newWind() {
    wind = +(T.rnd(-1, 1) * TUNE.windK).toFixed(1);
    const s = Math.abs(wind), word = s < 3 ? '잔잔' : s < 9 ? '약하게' : '세게';
    flag.innerHTML = `<b>바람</b><i style="--w:${wind / TUNE.windK}"></i><span>${s < 3 ? '거의 없음' : (wind > 0 ? '오른쪽으로 ' : '왼쪽으로 ') + word}</span>`;
  }
  const prog = () => {
    T.hud(`<div class="hud-chip">🏹 ${turn < 3 ? `${TG[turn].who}의 차례 → <b>${TG[turn].name}</b> 과녁` : '세 땅을 다 정했어요'}</div><div class="hud-chip">${T.icon('arrow')} ×${T.inv.n('arrow')}</div>`);
    TG.forEach((g, i) => g.e.classList.toggle('now', i === turn));
  };
  T.onInv(prog);
  T.hint(() => { hintAim = true; TG[Math.min(turn, 2)].e.classList.add('hint'); });
  function predict(p) {
    const dx = (BOW.x - p.x) * T.ar(), dy = BOW.y - p.y, len = Math.hypot(dx, dy);
    const power = Math.min(1, len / 30);
    if (power < .12) return null;
    const ux = dx / len, uy = dy / len, R = power * TUNE.range;
    return { power, x: BOW.x + ux * R / T.ar() + wind * power, y: BOW.y + uy * R, nx: BOW.x + ux * R / T.ar(), ny: BOW.y + uy * R };
  }
  function drawAim(pr) {
    if (!pr) { aimEl.hidden = true; return; }
    aimEl.hidden = false;
    const tx = hintAim ? pr.x : pr.nx, ty = hintAim ? pr.y : pr.ny;
    const L = Math.hypot((tx - BOW.x) * T.W() / 100, (ty - BOW.y) * T.H() / 100);
    aimEl.style.width = L + 'px'; aimEl.style.transform = `rotate(${Math.atan2((ty - BOW.y) * T.H(), (tx - BOW.x) * T.W())}rad)`;
    aimEl.classList.toggle('hinted', hintAim);
  }
  async function shoot(pr) {
    T.inv.take('arrow'); flying = true; T.S.twang();
    const a = T.el(T.icon('arrow'), BOW.x, BOW.y, 'flyarrow');
    const ang = Math.atan2((pr.y - BOW.y) * T.H(), (pr.x - BOW.x) * T.W()) * 180 / Math.PI + 45;
    const t0 = performance.now(), dur = TUNE.flySec * 1000;
    await new Promise(res => {
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), e = k;
        const x = BOW.x + (pr.nx - BOW.x) * e + (pr.x - pr.nx) * e * e, y = BOW.y + (pr.y - BOW.y) * e;
        T.place(a, x, y); a.style.transform = `translate(-50%,-50%) rotate(${ang}deg) scale(${1 + Math.sin(k * Math.PI) * .5})`;
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    flying = false;
    const hit = TG.findIndex(g => T.dist(pr, g) < TUNE.hitR);
    if (hit === turn) {
      a.classList.add('stuck'); T.spark(pr.x, pr.y, 12); T.Snd.done();
      T.toast(`${TG[turn].who}: "${TG[turn].name}가 내 땅이로다!"`);
      TG[turn].e.classList.add('hit'); TG[turn].e.classList.remove('hint'); turn++; hintAim = false; newWind(); prog();
      if (turn === 3) T.done('세 신인이 살 땅을 모두 정했어요!');
    } else {
      a.remove();
      if (hit >= 0) { T.warn(`그곳은 내 땅이 아니오! ${TG[turn].name} 과녁을 맞혀 주게.`); T.mistake('wrong'); }
      else T.mistake('miss');
      const broken = Math.random() < TUNE.brokenRate;
      const fx = Math.max(8, Math.min(92, pr.x)), fy = Math.max(30, Math.min(74, hit >= 0 ? pr.y + 8 : pr.y));
      const f = { id: broken ? 'brokenArrow' : 'arrow', e: T.el(T.icon(broken ? 'brokenArrow' : 'arrow'), fx, fy, 'fallen tap') };
      fallen.push(f); newWind(); prog();
      refill();
    }
  }
  function refill() {
    if (T.inv.n('arrow') || fallen.some(f => f.id === 'arrow')) return;
    setTimeout(() => { if (!T.inv.n('arrow') && turn < 3) { T.inv.add('arrow', 2); T.toast('대장장이가 곧은 화살 2개를 더 보내 주었어요'); } }, 900);
  }
  T.ptr({
    async tap(p, t) {
      const e = t.closest && t.closest('.fallen'); if (!e) return;
      const f = fallen.find(o => o.e === e); fallen = fallen.filter(o => o !== f); e.remove();
      await T.get(f.id, 1, { respawn: () => { f.e = T.el(T.icon('arrow'), p.x, p.y, 'fallen tap'); fallen.push(f); } });
      refill();
    },
    dragStart(p, t) {
      if (flying || turn >= 3 || (t.closest && t.closest('.fallen'))) return;
      if (!T.inv.n('arrow')) { T.toast('화살이 없어요! 떨어진 곧은 화살을 주워요'); return; }
      pull = p; drawAim(predict(p));
    },
    drag(p) { if (pull) { pull = p; drawAim(predict(p)); } },
    drop(p) { if (!pull) return; pull = null; const pr = predict(p); drawAim(null); if (pr) shoot(pr); }
  });
  newWind(); prog();
  return () => flag.remove();
};

/* 【영등할망 ① 박자 맞춰 씨 던지기】 해녀 8명이 나란히 서고, 나는 8번째다.
   메트로놈(TUNE.bpm)에 맞춰 한 마디(8박) 동안 불빛이 1번부터 차례로 켜지고, 1~7번 해녀가 자기 박에 동작을 한다.
   동작은 두 가지: ① 폴짝(작은 점프) ② 빙글 점프(높이 뛰며 돌기). 1~4번 동작이 5~8번에서 똑같이 되풀이되므로,
   앞사람들을 보고 8번 불빛이 켜질 때 맞는 버튼을 정박 앞뒤 TUNE.beatWin초 안에 누른다.
   마디마다 던지는 씨가 미역 → 소라 → 전복으로 바뀐다. TUNE.rhythmNeed마디를 연속으로 맞히면 끝. 틀리면 연속 횟수가 0이 된다.
   PC에서는 키보드 ←/F = ①, →/J = ② 도 된다 */
MOD.rhythm = T => {
  T.bg('haenyeo', '귀덕리 복덕개');
  T.todo('앞사람 동작을 보고, 8번(나) 불빛이 켜질 때 맞는 버튼을 눌러요');
  T.el('<i class="s1"></i><i class="s2"></i>', 50, 50, 'rsand');   // 해녀들이 선 평평한 모래밭(울퉁불퉁한 바위를 가린다)
  const B = 60 / TUNE.bpm, BAR = B * 8, WIN = TUNE.beatWin, NEED = TUNE.rhythmNeed;
  const SEEDS = ['seaweedSeed', 'conchSeed', 'abaloneSeed'];
  const EASY = ['JJJJ', 'HHHH', 'JHJH', 'HJHJ'];
  const HARD = ['JJJH', 'JHHH', 'HJJJ', 'JJHH', 'HHJJ', 'HJHH', 'JHJJ', 'HHHJ', 'HJJH', 'JHHJ'];
  const XS = [7, 19, 31, 43, 55, 67, 79, 92], ROW = 66, LAMP = 44;
  const actors = XS.map((x, i) => i < 7 ? T.sprite('npc_haenyeo', x, ROW, .12) : T.sprite(T.heroKey, x, ROW, .13));
  const lamps = XS.map((x, i) => T.el(i < 7 ? String(i + 1) : '나', x, LAMP, 'lamp' + (i === 7 ? ' me' : '')));
  const b1 = T.el('<span>폴짝</span>', 27, 88, 'rbtn j');
  const b2 = T.el('<span>빙글 점프</span>', 73, 88, 'rbtn h');
  const big = T.el('', 50, 22, 'rcount');
  ['seaweedSeed', 'conchSeed', 'abaloneSeed'].forEach(id => T.inv.add(id, 3));
  const pats = [];
  const patOf = m => { while (pats.length <= m) pats.push(pats.length < 2 ? T.pick(EASY) : T.pick(Math.random() < .25 ? EASY : HARD)); return pats[m]; };
  const actOf = (m, b) => patOf(m)[b % 4];
  let st = -4 * B, lastNow = performance.now(), lastBeat = -99, streak = 0, best = 0, done = false, answered = -1, judged = -1, hintBars = 0;

  const prog = () => {
    const m = Math.max(0, Math.floor(st / BAR)), sid = SEEDS[m % 3];
    T.hud(`<div class="hud-chip">🎵 연속 ${streak} / ${NEED}</div><div class="hud-chip">${T.icon(ITEMS[sid].ic)} 이번 씨: ${ITEMS[sid].name}</div>`);
  };
  function jump(a, kind) {
    const el = a.rig.el;
    const k = kind === 'H'
      ? [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-55%) rotate(180deg)', offset: .45 }, { transform: 'translateY(-55%) rotate(360deg)', offset: .6 }, { transform: 'translateY(0) rotate(360deg)' }]
      : [{ transform: 'translateY(0)' }, { transform: 'translateY(-18%)', offset: .45 }, { transform: 'translateY(0)' }];
    el.animate(k, { duration: B * 1000 * (kind === 'H' ? 1.1 : .8), easing: 'ease-out' });
  }
  function toss(i, m) {
    const sid = SEEDS[m % 3], x0 = XS[i], e = T.el(T.icon(ITEMS[sid].ic), x0, ROW - 12, 'rseed');
    const tx = T.rnd(-12, 12) + (50 - x0) * .25, ty = T.rnd(-40, -34);
    e.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(calc(-50% + ${tx * T.W() / 100}px), calc(-50% + ${ty * T.H() / 100 * .6}px)) scale(.8)`, offset: .5 }, { transform: `translate(calc(-50% + ${tx * T.W() / 100 * 1.4}px), calc(-50% + ${ty * T.H() / 100}px)) scale(.35)`, opacity: .9 }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => { T.spark(x0 + tx * 1.4, ROW - 12 + ty, 5); e.remove(); }, 900);
  }
  function beat(n) {
    // n: 0부터 세는 전체 박. 음수는 시작 전 "하나 둘 셋 넷"
    if (n < 0) { big.textContent = ['하나', '둘', '셋', '넷'][n + 4]; T.S.tone([n === -4 ? 988 : 784], .06, 'square', .05); return; }
    big.textContent = '';
    const m = Math.floor(n / 8), b = n % 8;
    lamps.forEach((l, i) => l.classList.toggle('on', i === b));
    T.S.tone([b === 0 ? 1175 : b === 7 ? 1568 : 880], .05, 'square', b === 7 ? .07 : .045);
    if (b < 7) { const k = actOf(m, b); jump(actors[b], k); toss(b, m); }
    if (b === 0) { prog(); b1.classList.remove('hint'); b2.classList.remove('hint'); }
    if (b === 5 && hintBars > 0) { (actOf(m, 7) === 'J' ? b1 : b2).classList.add('hint'); hintBars--; }
  }
  function fail(msg) {
    streak = 0; prog(); T.warn(msg); T.mistake('beat');
  }
  function press(kind) {
    if (done) return;
    const now = performance.now(), t = st + Math.min(.05, (now - lastNow) / 1000);
    (kind === 'J' ? b1 : b2).animate([{ transform: 'translate(-50%,-50%) scale(.9)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 160 });
    jump(actors[7], kind);
    if (t < 0) return;
    const m = Math.round((t - 7 * B) / BAR), target = m * BAR + 7 * B;
    if (Math.abs(t - target) > WIN || m < 0) { fail('박자가 어긋났구나. 8번 불빛이 켜지는 순간에 눌러 다오.'); return; }
    if (answered === m) return;
    answered = m;
    if (actOf(m, 7) !== kind) { fail(`앞사람들을 잘 보렴. 이번엔 ${actOf(m, 7) === 'J' ? '폴짝이었' : '빙글 점프였'}단다.`); return; }
    toss(7, m); streak++; best = Math.max(best, streak); T.Snd.pick(); T.spark(XS[7], ROW - 14, 6); prog();
    if (streak >= NEED) {
      done = true; lamps.forEach(l => l.classList.remove('on'));
      big.textContent = '🌊 다 뿌렸다!';
      setTimeout(() => T.done('미역·소라·전복 씨를 바다 밭에 다 뿌렸어요!'), 600);
    }
  }
  T.hint(() => { hintBars = 2; });
  T.ptr({ down(p, t) { const e = t.closest && t.closest('.rbtn'); if (e) press(e === b1 ? 'J' : 'H'); } });
  const key = e => {
    if (e.repeat) return;
    if (['ArrowLeft', 'f', 'F', '1'].includes(e.key)) { e.preventDefault(); press('J'); }
    else if (['ArrowRight', 'j', 'J', '2'].includes(e.key)) { e.preventDefault(); press('H'); }
  };
  document.addEventListener('keydown', key);
  T.tick((dt, now) => {
    if (done) return;
    st += dt; lastNow = now || performance.now();
    const n = Math.floor(st / B);
    if (n !== lastBeat) { for (let k = lastBeat + 1; k <= n; k++) if (k >= -4) beat(k); lastBeat = n; }
    // 8번 박을 그냥 지나치면 놓친 것
    const m = Math.floor((st - 7 * B - WIN) / BAR);
    if (m >= 0 && m > judged) { judged = m; if (answered < m) { answered = m; fail('박자를 놓쳤구나. 8번 불빛이 켜질 때 눌러 다오.'); } }
  });
  prog();
  return () => document.removeEventListener('keydown', key);
};

/* 【영등할망 ② 배웅 짚배 띄우기】 칠머리당에서 짚배를 엮고, 제물을 드래그해서 싣는다(상한 음식은 버리기).
   바닷가로 옮겨 깃발이 우도 쪽으로 날릴 때 탭해서 띄운다. 할망이 딸을 데려오면 바람, 며느리를 데려오면 비 */
MOD.boat = T => {
  T.bg('chilmeori', '칠머리당');
  T.todo(`짚단을 ${TUNE.weaveTaps}번 탭해서 짚배를 엮어요`);
  const hero = T.sprite(T.heroKey, 24, 90, .15);
  const BOAT = { x: 50, y: 56 }, OUT = { x: 82, y: 88 };
  const straw = T.el(T.icon('tool_straw'), BOAT.x, BOAT.y, 'tap straw');
  let taps = 0, phase = 1, drag = null, items = [], launched = false;
  const NEED = ['tteok', 'fruit', 'fish'];
  const prog = () => {
    if (phase === 1) T.hud(`<div class="hud-chip">🪢 엮기 ${taps} / ${TUNE.weaveTaps}</div>`);
    if (phase === 2) {
      T.hud(`<div class="hud-chip">⛵ 실은 제물 ${NEED.filter(id => T.inv.has(id)).length} / 3</div>`);
      if (NEED.every(id => T.inv.has(id)) && !T.inv.bad()) { phase = 0; setTimeout(shore, 500); }
    }
  };
  T.onInv(prog);
  const spot = () => { const live = items.filter(o => o.e.isConnected && !o.e.hidden).map(o => ({ x: parseFloat(o.e.style.left), y: parseFloat(o.e.style.top) })); let best = null, bd = -1; for (let i = 0; i < 14; i++) { const c = { x: T.rnd(12, 88), y: T.rnd(24, 46) }; const d = Math.min(99, ...live.map(q => Math.hypot((q.x - c.x) * T.ar(), q.y - c.y))); if (d > bd) { bd = d; best = c; } } return best; };
  const addItem = (id) => { const s = spot(); const o = { id, e: T.el(T.icon(ITEMS[id].ic), s.x, s.y, 'offer') }; o.e.dataset.k = items.length; items.push(o); };
  T.lost(id => addItem(id));
  T.hint(k => {
    if (phase === 2) items.filter(o => !ITEMS[o.id].bad && o.e.isConnected).forEach(o => o.e.classList.add('hint'));
    if (phase === 3) document.querySelector('.windflag-map')?.classList.add('hint');
  });
  T.ptr({
    tap(p, t) {
      if (phase === 1 && t.closest && t.closest('.straw')) {
        taps++; T.S.dig(); straw.classList.remove('dig'); void straw.offsetWidth; straw.classList.add('dig');
        if (taps >= TUNE.weaveTaps) {
          straw.remove(); T.el(T.icon('strawBoat'), BOAT.x, BOAT.y, 'boat'); T.spark(BOAT.x, BOAT.y, 12); T.Snd.done();
          phase = 2; T.todo('제물을 끌어서 짚배에 실어요. 상한 음식은 버리는 곳으로');
          T.el('<span class="bin">🗑️</span><span class="lbl">버리는 곳</span>', OUT.x, OUT.y, 'zone out');
          ['tteok', 'fruit', 'fish', 'spoiled', 'spoiledSide'].sort(() => Math.random() - .5).forEach(addItem);
        }
        prog(); return;
      }
      if (phase === 3 && t.closest && t.closest('.boat')) launch();
    },
    dragStart(p, t) { if (phase !== 2) return; const e = t.closest && t.closest('.offer'); if (e) { drag = items[+e.dataset.k]; e.classList.add('drag'); } },
    drag(p) { if (drag) T.place(drag.e, p.x, p.y); },
    drop(p) {
      const o = drag; drag = null; if (!o) return; o.e.classList.remove('drag', 'hint'); const it = ITEMS[o.id];
      if (T.dist(p, BOAT) < 15) {
        o.e.remove(); T.inv.add(o.id);
        if (it.bad) { T.warn(`${it.bad} 보따리에서 버려 다오.`); T.mistake('keep-bad'); } else { T.Snd.pick(); T.toast(`${T.josa(it.name, '을', '를')} 짚배에 실었다!`); }
      } else if (T.dist(p, OUT) < TUNE.dropReach) {
        o.e.remove();
        if (!it.bad) { T.warn(`${T.josa(it.name, '은', '는')} 귀한 제물이란다! 다시 가져오렴.`); T.mistake('drop-good'); addItem(o.id); } else { T.Snd.tap(); T.toast('잘 버렸어요!'); }
      }
    }
  });
  let dir = 0, flagT = 0, flagEl = null;
  const DIRS = [{ a: 0, name: '우도 쪽(동쪽)' }, { a: 180, name: '서쪽' }, { a: -90, name: '한라산 쪽' }, { a: 90, name: '남쪽 바다' }];
  async function shore() {
    T.clear(); T.bg('jejuCoast', '바닷가');
    const daughter = Math.random() < .5;
    root().classList.toggle('rain', !daughter); root().classList.toggle('windy', daughter);
    await T.say([daughter ? '올해는 딸을 데려왔단다. 그래서 바람이 많이 불 거야.' : '올해는 며느리를 데려왔단다. 그래서 비가 많이 올 거야.', '깃발이 우도 쪽으로 날릴 때 배를 띄워 다오.']);
    T.todo('깃발이 우도 쪽(오른쪽)으로 날릴 때 짚배를 탭해요');
    T.sprite(T.heroKey, 28, 90, .15);
    T.el(T.icon('strawBoat'), 34, 20, 'boat tap');   // 바다(그림 위쪽)에 띄운 짚배
    T.el('<span>우도 ➜</span>', 82, 15, 'udo');
    flagEl = T.el('<i class="pole"></i><i class="cloth"></i>', 72, 58, 'windflag-map');
    phase = 3; dir = 1; flagT = 0; setFlag(); T.tick(flagTick);
  }
  const root = () => document.querySelector('#tk');
  function setFlag() { if (flagEl) { flagEl.style.setProperty('--a', DIRS[dir].a + 'deg'); flagEl.classList.toggle('good', dir === 0); } }
  // 깃발 돌리기. T.clear()가 타이머를 지우므로 바닷가로 옮긴 뒤(shore)에 단다
  const flagTick = dt => {
    if (phase !== 3 || launched) return;
    flagT += dt * 1000;
    if (flagT > TUNE.flagTurnMs) { flagT = 0; dir = Math.random() < TUNE.flagRightRate ? 0 : 1 + Math.floor(Math.random() * 3); setFlag(); }
  };
  function launch() {
    if (dir !== 0) { T.warn(`지금은 바람이 ${DIRS[dir].name}으로 부는구나. 우도 쪽으로 불 때 띄우렴.`); T.mistake('wind'); return; }
    launched = true; const b = document.querySelector('.ob.boat'); b.classList.add('sail'); T.S.splash(); T.Snd.done();
    setTimeout(() => T.done('짚배가 우도 쪽 바다로 떠났어요!'), 1600);
  }
  prog();
  return () => { root().classList.remove('rain', 'windy'); };
};

/* 【백주또 ① 흩어진 아이들 데려오기】 아이를 직접 탭해야 잡힌다. 손가락이 가까워지면 도망간다.
   보따리의 엿 바구니를 끌어다 바닥에 놓으면 근처 아이가 잠깐 멈춘다.
   1단계 빠른 아이 → 2단계 덤불에 숨는 아이 → 3단계 둘이 반대로 도망가는 아이 */
MOD.kids = T => {
  T.bg('songdang', '송당 들판, 당오름 숲');
  T.todo('아이마다 3초 안에 탭해서 잡아요! 놓치면 달아나서 그 단계를 처음부터 해요');
  const STAGES = [
    { kids: ['kid1', 'kid2'], kind: 'fast', msg: '1단계: 재빠른 아이들!' },
    { kids: ['kid3', 'kid4'], kind: 'hide', msg: '2단계: 덤불에 숨는 아이들! 덤불을 탭하면 튀어나와요' },
    { kids: ['kid1', 'kid2'], kind: 'pair', msg: '3단계: 짝지어 반대로 도망가는 아이들!' }
  ];
  const bushes = [[18, 44], [80, 40], [30, 80], [74, 78]].map(([x, y]) => ({ x, y, e: T.el(T.icon('bush'), x, y, 'bush tap'), kid: null }));
  let stCaught = 0, resetting = false;
  let st = 0, kids = [], caught = 0, total = STAGES.reduce((a, s) => a + s.kids.length, 0), cursor = null, yeots = [], slow = 0;
  const prog = () => T.hud(`<div class="hud-chip">🧒 데려온 아이 ${caught} / ${total}</div><div class="hud-chip">${STAGES[Math.min(st, 2)].msg.split(':')[0]}</div>`);
  function startStage() {
    const S = STAGES[st]; T.toast(S.msg);
    stCaught = 0; resetting = false;
    kids = S.kids.map((key, i) => {
      const k = T.sprite(key, S.kind === 'pair' ? 50 : T.rnd(20, 80), S.kind === 'pair' ? 60 : T.rnd(40, 80), .12);
      k.el.classList.add('kid', 'tap'); if (st === 2) k.el.classList.add('twin' + i);
      const ring = document.createElement('i'); ring.className = 'kt'; k.el.appendChild(ring);
      const a = S.kind === 'pair' ? (i ? 0 : Math.PI) : Math.random() * Math.PI * 2;
      Object.assign(k, { vx: Math.cos(a), vy: Math.sin(a), turn: T.rnd(.8, 1.8), hide: null, stun: 0, eat: 0, kind: S.kind, mate: null, left: TUNE.kidLimit + i * .4, ring });
      return k;
    });
    if (S.kind === 'pair') { kids[0].mate = kids[1]; kids[1].mate = kids[0]; }
    prog();
  }
  T.hint(() => { slow = 6; kids.forEach(k => k.el.classList.add('hint')); });
  T.invDrag({
    ids: ['yeotBasket'],
    drop(id, p, onStage) {
      if (!onStage) return;
      const y = { x: p.x, y: Math.max(30, Math.min(94, p.y)), t: TUNE.yeotMs / 1000, e: T.el(T.icon('yeot'), p.x, p.y, 'yeot') };
      yeots.push(y); T.Snd.tap(); T.toast('엿을 놓았어요! 근처 아이가 멈춰요');
    }
  });
  function catchKid(k) {
    k.caught = true; caught++; stCaught++; T.Snd.pick(); T.spark(k.x, k.y - 6);
    k.el.classList.add('gone'); setTimeout(() => k.rig.destroy(), 700);
    kids = kids.filter(o => o !== k); prog();
    if (!kids.length) {
      st++;
      if (st < STAGES.length) setTimeout(startStage, 900);
      else setTimeout(yard, 900);
    }
  }
  // 3초 안에 못 잡으면 아이가 화면 밖으로 달아나고, 이 단계를 처음부터 다시 한다
  function flee(k) {
    if (resetting) return; resetting = true;
    T.warn('아이가 달아났어요! 3초 안에 잡아야 해요. 이 단계를 처음부터 다시 해요'); T.mistake('flee');
    kids.forEach(o => { o.fled = true; o.hide = null; o.el.hidden = false; o.ring.remove(); o.rig.pose('idle'); o.walkTo(o === k ? (o.x < 50 ? -12 : 112) : o.x, o === k ? o.y : o.y, 90); o.el.classList.add(o === k ? 'flee' : 'gone'); setTimeout(() => o.rig.destroy(), 900); });
    bushes.forEach(b => { b.kid = null; });
    caught -= stCaught; stCaught = 0; kids = []; prog();
    setTimeout(startStage, 1600);
  }
  T.ptr({
    down(p, t) {
      cursor = p;
      const ke = t.closest && t.closest('.kid');
      const kk = (ke && kids.find(o => o.el === ke)) || kids.filter(o => !o.hide && !o.el.hidden).sort((a, b) => T.dist(p, a) - T.dist(p, b)).find(o => T.dist(p, { x: o.x, y: o.y - 5 }) < TUNE.kidCatch);
      if (kk && !kk.hide) { catchKid(kk); return; }
      const be = t.closest && t.closest('.bush');
      if (be) {
        const b = bushes.find(o => o.e === be);
        if (b.kid) { const k = b.kid; b.kid = null; k.hide = null; k.el.hidden = false; k.stun = .5; k.left = TUNE.kidLimit; k.set(b.x, b.y + 4); b.e.classList.add('shake'); setTimeout(() => b.e.classList.remove('shake'), 400); T.toast('아이가 튀어나왔다!'); }
        else T.mistake('bush');
        return;
      }
      T.mistake('miss');
    },
    move(p) { cursor = p; }, hover(p) { cursor = p; }, leave() { cursor = null; }, up(p) { if (p && p.type !== 'mouse') cursor = null; }
  });
  T.tick(dt => {
    slow = Math.max(0, slow - dt); if (!slow) kids.forEach(k => k.el.classList.remove('hint'));
    yeots.forEach(y => { y.t -= dt; if (y.t <= 0) { y.e.remove(); y.gone = true; } }); yeots = yeots.filter(y => !y.gone);
    kids.forEach(k => {
      if (resetting) return;
      if (!k.hide) { k.left -= dt * (slow ? .5 : 1); k.ring.style.setProperty('--p', Math.max(0, k.left / TUNE.kidLimit)); k.ring.dataset.s = Math.max(0, Math.ceil(k.left)); k.ring.classList.toggle('low', k.left < 1); if (k.left <= 0) { flee(k); return; } }
      if (k.hide) { k.hide.t -= dt; if (k.hide.t <= 0) { const b = k.hide.b; b.kid = null; k.hide = null; k.el.hidden = false; k.left = TUNE.kidLimit; k.set(b.x, b.y + 4); } return; }
      if (k.stun > 0) { k.stun -= dt; k.rig.walking = false; return; }
      const y = yeots.find(o => T.dist(o, k) < TUNE.yeotR);
      if (y) {
        const d = T.dist(y, k);
        if (d < 3) { k.rig.walking = false; k.rig.pose('wave'); return; }
        k.vx = (y.x - k.x) * T.ar() / d; k.vy = (y.y - k.y) / d;
      } else {
        k.rig.pose('idle');
        k.turn -= dt;
        if (k.turn <= 0) { k.turn = T.rnd(.7, 1.6); const a = Math.random() * Math.PI * 2; k.vx = Math.cos(a); k.vy = Math.sin(a); if (k.mate) { k.mate.vx = -k.vx; k.mate.vy = -k.vy; k.mate.turn = k.turn; } }
        if (cursor && T.dist(cursor, k) < TUNE.kidFlee) {
          const dx = (k.x - cursor.x) * T.ar(), dy = k.y - cursor.y, d = Math.hypot(dx, dy) || 1; k.vx = dx / d; k.vy = dy / d;
          if (k.mate) { k.mate.vx = -k.vx; k.mate.vy = -k.vy; }
        }
        if (k.kind === 'hide' && Math.random() < dt * .35) {
          const b = bushes.filter(o => !o.kid).sort((a, c) => T.dist(a, k) - T.dist(c, k))[0];
          if (b && T.dist(b, k) < 30) { k.hide = { b, t: T.rnd(TUNE.hideMin, TUNE.hideMax) }; b.kid = k; k.el.hidden = true; return; }
        }
      }
      const sp = TUNE.kidSpeed * (slow ? .45 : 1) * (y ? .6 : 1) * (cursor && T.dist(cursor, k) < TUNE.kidFlee ? 1.35 : 1);
      let nx = k.x + k.vx * sp * dt / T.ar(), ny = k.y + k.vy * sp * dt;
      if (nx < 8 || nx > 92) { k.vx *= -1; nx = Math.max(8, Math.min(92, nx)); }
      if (ny < 34 || ny > 94) { k.vy *= -1; ny = Math.max(34, Math.min(94, ny)); }
      k.rig.walking = true; if (Math.abs(k.vx) > .1) k.rig.facing = k.vx < 0 ? -1 : 1; k.set(nx, ny);
    });
  });
  async function yard() {
    T.clear(); T.bg('shrines', '송당 본향당 마당');
    ['kid1', 'kid2', 'kid3', 'kid4', 'kid1', 'kid2'].forEach((key, i) => { const k = T.sprite(key, 16 + i * 13.6, 66 + (i % 2) * 8, .13); k.rig.pose('wave'); if (i > 3) k.el.classList.add('twin' + (i - 4)); });
    T.sprite(T.heroKey, 50, 92, .15).rig.pose('wave');
    T.spark(50, 60, 14);
    T.done('아이들을 모두 본향당 마당에 데려왔어요!');
  }
  startStage();
};

/* 【백주또 ② 점심 바구니 이고 균형 잡기】 머리에 인 점심 바구니가 저절로 기울어진다.
   ◀ ▶(PC는 ←/→, A/D)를 누르고 있으면 그쪽으로 바로잡는다. 길을 걷는 동안 돌부리를 밟으면 휘청하고,
   옆에서 바람(💨)이 불어오면 한동안 한쪽으로 밀린다. 바구니가 TUNE.balSpill도 넘게 기울면 쏟아져
   마지막 깃발(🚩)로 돌아간다. 길에서 줍는 상한 반찬, 흙 묻은 떡은 보따리에서 버린다 */
MOD.balance = T => {
  T.bg('stonePath', '돌밭길');
  T.todo('바구니가 기울면 ◀ ▶를 꾹 눌러 바로잡아요. 바람과 돌부리를 조심!');
  const PATH = [[50, 80], [30, 68], [62, 56], [34, 43], [60, 30], [50, 17]];
  const segs = []; let L = 0;
  for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i], d = Math.hypot((b[0] - a[0]) * 0.56, b[1] - a[1]); segs.push({ a, b, d, s: L }); L += d; }
  const at = s => { s = Math.max(0, Math.min(1, s)) * L; const g = segs.find(o => s <= o.s + o.d) || segs[segs.length - 1]; const k = (s - g.s) / g.d; return { x: g.a[0] + (g.b[0] - g.a[0]) * k, y: g.a[1] + (g.b[1] - g.a[1]) * k }; };
  const CHECK = [0, .34, .67];
  CHECK.slice(1).forEach(c => { const p = at(c); T.el('🚩', p.x + 6, p.y - 2, 'bflag'); });
  const BUMPS = [.12, .24, .41, .5, .6, .77, .86, .93];
  const bumps = BUMPS.map(b => { const p = at(b); return { s: b, e: T.el(T.icon('rock'), p.x, p.y + 2, 'bbump') }; });
  const drops = [{ id: 'dirtyTteok', s: .3 }, { id: 'spoiledSide', s: .72 }];
  drops.forEach(o => { const p = at(o.s); o.e = T.el(T.icon(ITEMS[o.id].ic), p.x + 8, p.y, 'roadItem'); });
  const hero = T.sprite(T.heroKey, 50, 84, .13);
  const basket = T.el(`<span>${T.icon('tool_lunch')}</span>`, 50, 70, 'bbasket');
  const gauge = T.el('<i class="arc"></i><i class="needle"></i><b>기울기</b>', 50, 91, 'bgauge');
  const bl = T.el('◀', 14, 91, 'rctl l'), br = T.el('▶', 86, 91, 'rctl r');
  const gustEl = T.el('', 50, 50, 'bgust'); gustEl.hidden = true;
  let s = 0, th = 0, om = 0, left = false, right = false, gust = null, gustIn = T.rnd(3, 5), easy = false, done = false, busy = false, wait = 1.2, spills = 0;
  const prog = () => T.hud(`<div class="hud-chip">🧺 소천국의 밭까지 ${Math.round(s * 100)}%</div><div class="hud-chip">🚩 ${CHECK.filter(c => c > 0 && s >= c).length} / 2</div>`);
  T.hint(() => { easy = true; T.toast('💡 바구니가 기우는 반대쪽을 미리 눌러 줘요. 이제 조금 천천히 걸어요'); });
  const press = (d, on) => { if (d < 0) left = on; else right = on; (d < 0 ? bl : br).classList.toggle('press', on); };
  T.ptr({
    down(p, t) { const c = t.closest && t.closest('.rctl'); if (c) press(c === bl ? -1 : 1, true); else if (p.y > 60) press(p.x < 50 ? -1 : 1, true); },
    up() { press(-1, false); press(1, false); }
  });
  const kd = e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); press(-1, true); } if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); press(1, true); } };
  const ku = e => { if (['ArrowLeft', 'a', 'A'].includes(e.key)) press(-1, false); if (['ArrowRight', 'd', 'D'].includes(e.key)) press(1, false); };
  document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
  function spill() {
    spills++; T.warn('국이 쏟아졌구나! 마지막 깃발에서 다시 가 보렴.'); T.mistake('spill'); T.S.splash();
    basket.classList.add('fall'); busy = true;
    setTimeout(() => {
      basket.classList.remove('fall'); busy = false;
      s = CHECK.filter(c => c <= s).pop() || 0; th = 0; om = 0; gust = null; gustEl.hidden = true; gustIn = T.rnd(3, 5); wait = 1.2;
      bumps.forEach(b => { b.hit = b.s < s; }); draw(); prog();
    }, 1100);
  }
  function draw() {
    const p = at(s); hero.set(p.x, p.y + 4);
    T.place(basket, p.x, p.y + 4 - 13.4); basket.style.setProperty('--a', th + 'deg');
    gauge.style.setProperty('--a', Math.max(-1, Math.min(1, th / TUNE.balSpill)) * 70 + 'deg');
    gauge.classList.toggle('warn', Math.abs(th) > TUNE.balSpill * .65);
  }
  T.tick(dt => {
    if (done || busy) return;
    // 바람: 예고(💨) 뒤에 한동안 한쪽으로 민다
    gustIn -= dt;
    if (!gust && gustIn <= 0) { const d = Math.random() < .5 ? -1 : 1; gust = { d, warn: .9, t: T.rnd(1.2, 2) }; gustEl.hidden = false; gustEl.textContent = d > 0 ? '💨 바람 ➜' : '⬅ 바람 💨'; }
    let push = 0;
    if (gust) {
      const p = at(s); T.place(gustEl, gust.d > 0 ? 18 : 82, p.y - 12);
      if (gust.warn > 0) gust.warn -= dt;
      else { push = gust.d * TUNE.balGust * (easy ? .7 : 1); gust.t -= dt; gustEl.classList.add('on'); if (gust.t <= 0) { gust = null; gustEl.hidden = true; gustEl.classList.remove('on'); gustIn = T.rnd(2.4, 4.2) * (easy ? 1.3 : 1); } }
    }
    // 기울기: 가만히 두면 점점 더 기운다. 누르는 쪽으로 바로잡는다
    const ctl = (right ? 1 : 0) - (left ? 1 : 0);
    om += (th * TUNE.balUnstable + push + T.rnd(-40, 40) - ctl * TUNE.balTorque) * dt;
    om *= Math.max(0, 1 - 1.3 * dt);
    th += om * dt;
    if (Math.abs(th) > TUNE.balSpill) { draw(); spill(); return; }
    // 걷기 (처음과 깃발에서 다시 시작할 때는 잠깐 서 있다)
    if (wait > 0) { wait -= dt; hero.rig.walking = false; }
    else {
      s = Math.min(1, s + dt / TUNE.balSec * (easy ? .8 : 1));
      hero.rig.walking = true; hero.rig.facing = (at(s + .01).x - at(s).x) < 0 ? -1 : 1;
      const b = bumps.find(o => !o.hit && s >= o.s);
      if (b) { b.hit = true; om += (Math.random() < .5 ? -1 : 1) * TUNE.balBump * (easy ? .7 : 1); T.S.tone([180], .08, 'square', .06); b.e.classList.add('kick'); setTimeout(() => b.e.classList.remove('kick'), 400); }
      const d = drops.find(o => !o.got && s >= o.s);
      if (d) { d.got = true; d.e.remove(); busy = true; hero.rig.walking = false; T.get(d.id).then(() => { busy = false; wait = .8; }); }
    }
    draw();
    if (s >= 1) arrive();
    prog();
  });
  function arrive() {
    done = true; hero.rig.walking = false;
    T.clear(); T.bg('farm', '소천국의 밭');
    const so = T.sprite('npc_socheon', 56, 62, .22); so.rig.pose('wave');
    T.sprite(T.heroKey, 34, 84, .15);
    T.el(T.icon('tool_lunch'), 44, 72, 'gift');
    T.done(spills ? '소천국에게 점심을 전했어요!' : '한 번도 안 쏟고 점심을 전했어요!');
  }
  draw(); prog();
  return () => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); };
};


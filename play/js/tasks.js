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
  // 자청비 ② 오곡 씨앗
  dropReach: 13,         // 주머니·버리는 곳에 놓였다고 보는 거리
  // 삼성신화 ① 석함
  boxSpeed: 7, boxEvery: 2.6, chestRate: .35, chestMaxGap: 4,
  // 삼성신화 ② 활쏘기
  arrows: 3, range: 75, windK: 16, hitR: 8, brokenRate: .45, flySec: .7,
  // 영등할망 ① 바닷속
  breathSec: 9, dive: 30, rise: 40, reach: 16, surface: 25,
  // 영등할망 ② 짚배
  weaveTaps: 6, flagTurnMs: 1700, flagRightRate: .35,
  // 백주또 ① 아이들
  kidSpeed: 26, kidFlee: 16, kidCatch: 9, yeotMs: 2600, yeotR: 22, hideMin: 2.5, hideMax: 5,
  // 백주또 ② 점심
  ringR: 10, ringSec: 24, graceMs: 450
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
    1: { title: '석함 건져 오기', mod: 'chest', tool: 'hook', giver: { sp: 'npc_fisher', label: '어부' }, place: '온평리 바닷가' },
    2: { title: '활쏘기로 살 땅 정하기', mod: 'archery', tool: 'bow', giver: { sp: 'npc_smith', label: '대장장이' }, place: '삼사석(화북)' }
  },
  yeongdeung: {
    1: { title: '바닷속 씨앗 뿌리기', mod: 'dive', tool: 'taewak', giver: { sp: 'npc_haenyeo', label: '해녀 삼춘' }, place: '귀덕리 복덕개' },
    2: { title: '배웅 짚배 띄우기', mod: 'boat', tool: 'straw', giver: { sp: 'npc_elder', label: '마을 어른' }, place: '칠머리당' }
  },
  baekjudo: {
    1: { title: '흩어진 아이들 데려오기', mod: 'kids', tool: 'yeotBasket', giver: { ic: 'tool_yeot', label: '당' }, place: '송당 들판' },
    2: { title: '소천국에게 점심 나르기', mod: 'lunch', tool: 'lunch', giver: { ic: 'tool_lunch', label: '부엌' }, place: '돌밭길' }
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
  T.todo('꽃밭지기가 노래할 때 꾹 눌러 다가가요. 뒤돌아보면 손을 떼요!');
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
  const LYRIC = '서천꽃밭 꽃이 피었습니다~';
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
  function caught() {
    T.warn('꽃밭지기에게 들켰어! 입구로 돌아가자.'); T.mistake('caught');
    holding = false; cut = 0; gauge.hidden = true; hero.stop(); hero.set(START.x, START.y);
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
      if (t >= g) { t = 0; ci++; lyricEl.textContent = '♪ ' + LYRIC.slice(0, ci); T.S.note(ci); if (ci >= LYRIC.length) { phase = 'cue'; t = 0; Math.random() < .5 ? (T.S.bell(), cue.textContent = '🔔 딸랑!') : (T.S.cough(), cue.textContent = '💬 에헴!'); if (hintZone) cue.textContent += ` (${['왼쪽', '가운데', '오른쪽'][nextZone]}을 볼 거예요)`; } }
    } else if (phase === 'cue') {
      if (t >= cueMs) {
        phase = 'look'; t = 0; zone = nextZone; cueMs = Math.max(TUNE.cueMinMs, cueMs - TUNE.cueStep);
        keeper.rig.el.querySelector('img').src = `${ASSET}sp/npc_keeper.webp`; keeper.rig.facing = zone === 0 ? -1 : 1;
        cone.style.left = ZX[zone] + '%'; cone.classList.add('on'); lyricEl.textContent = '👀 누구냐!'; cue.textContent = '';
      }
    } else if (phase === 'look') {
      if (holding && zoneOf(hero.x) === zone) { caught(); }
      if (t >= TUNE.lookMs) newSong();
    }
    // 주인공: 꾹 누르면 걷고, 꽃 앞이면 꺾는다
    const f = near();
    if (holding && f) {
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

/* 【삼성신화 ① 석함 건져 오기】 파도에 밀려오는 상자를 갈고리가 닿는 곳에서 탭해 건진다.
   석함을 건지면 세 공주를 혼인지까지 안내한다 */
MOD.chest = T => {
  T.bg('onpyeong', '온평리 바닷가 (황루알, 연혼포)');
  T.todo('상자가 갈고리가 닿는 곳에 오면 탭해서 건져요');
  const ZONE = [50, 64];
  T.el('<span>갈고리가 닿는 곳</span>', 50, (ZONE[0] + ZONE[1]) / 2, 'band');
  let hero = T.sprite(T.heroKey, 50, 90, .16);
  let boxes = [], since = 0, gap = TUNE.boxEvery * .4, sure = false, phase = 1, busy = false;
  function spawn() {
    since++;
    const chest = sure || since >= TUNE.chestMaxGap || Math.random() < TUNE.chestRate;
    const id = chest ? 'chest' : T.pick(['emptyBox', 'driftTrash']); if (chest) { since = 0; }
    const b = { id, x: T.rnd(18, 82), y: 16, ph: Math.random() * 6, out: false, e: T.el(T.icon(ITEMS[id].ic), 0, 0, 'box') };
    if (sure && chest) { b.e.classList.add('hint'); sure = false; }
    boxes.push(b);
  }
  const prog = () => {
    T.hud(`<div class="hud-chip">${T.icon('stoneChest')} 석함 ${T.inv.n('chest')} / 1</div>`);
    if (phase === 1 && T.inv.has('chest') && !T.inv.bad()) { phase = 0; setTimeout(guide, 500); }
  };
  T.onInv(prog);
  T.hint(() => { sure = true; document.querySelector('.ob.band')?.classList.add('hint'); });
  T.tick(dt => {
    if (phase !== 1 || busy) return;
    if ((gap -= dt) <= 0) { gap = TUNE.boxEvery; spawn(); }
    boxes.forEach(b => {
      b.ph += dt * 2.4;
      b.y += (b.out ? -1.6 : 1) * TUNE.boxSpeed * dt;
      if (b.y > 76) b.out = true;
      T.place(b.e, b.x + Math.sin(b.ph) * 2.4, b.y + Math.cos(b.ph * 1.3) * .8);
      b.e.classList.toggle('in', b.y >= ZONE[0] && b.y <= ZONE[1]);
      if (b.out && b.y < 12) { b.e.remove(); b.gone = true; }
    });
    boxes = boxes.filter(b => !b.gone);
  });
  T.ptr({
    async tap(p, t) {
      if (phase === 2) { hero.walkTo(p.x, Math.max(40, p.y)); return; }
      if (phase !== 1 || busy) return;
      const e = t.closest && t.closest('.box'); if (!e) return;
      const b = boxes.find(o => o.e === e);
      if (!(b.y >= ZONE[0] && b.y <= ZONE[1])) { T.toast('아직 갈고리가 닿지 않아요! 가까이 오면 눌러요'); T.mistake('far'); return; }
      busy = true; T.S.splash(); hero.rig.facing = b.x < hero.x ? -1 : 1;
      const line = T.el('', 0, 0, 'hookline'); const hx = hero.x, hy = hero.y - 10;
      line.style.left = hx + '%'; line.style.top = hy + '%';
      line.style.width = Math.hypot((b.x - hx) * T.W() / 100, (b.y - hy) * T.H() / 100) + 'px';
      line.style.transform = `rotate(${Math.atan2((b.y - hy) * T.H(), (b.x - hx) * T.W())}rad)`;
      await T.wait(380); line.remove(); b.e.remove(); boxes = boxes.filter(o => o !== b);
      await T.get(b.id, 1, b.id === 'chest' ? { note: '단단한 돌 상자예요. 안에서 무언가 움직여요!' } : {});
      busy = false;
    }
  });
  async function guide() {
    boxes.forEach(b => b.e.remove()); boxes = [];
    T.el(`${T.icon('stoneChest')}`, 50, 60, 'chest-open'); T.S.bell(); T.spark(50, 58, 12);
    T.toast('석함 안에서 세 공주와 송아지, 망아지, 오곡 씨앗이 나왔다!');
    await T.wait(1800);
    T.clear(); T.bg('honinji', '혼인지');
    T.todo('세 공주를 혼인지 연못까지 안내해요. 가고 싶은 곳을 탭해요');
    const goal = { x: 50, y: 36 };
    T.el('<span>혼인지 연못</span>', goal.x, goal.y, 'goal');
    const h2 = T.sprite(T.heroKey, 50, 90, .15), pr = T.sprite('npc_princess', 50, 98, .15);
    T.el(T.icon('calf'), 30, 96, 'pet'); T.el(T.icon('foal'), 70, 96, 'pet');
    hero = h2;
    phase = 2;
    const trail = [];
    T.tick(dt => {
      trail.unshift({ x: h2.x, y: h2.y }); if (trail.length > 40) trail.pop();
      const tp = trail[trail.length - 1]; const dx = tp.x - pr.x, dy = tp.y + 6 - pr.y;
      pr.rig.walking = Math.hypot(dx, dy) > .4; if (Math.abs(dx) > .3) pr.rig.facing = dx < 0 ? -1 : 1;
      pr.set(pr.x + dx * Math.min(1, dt * 4), pr.y + dy * Math.min(1, dt * 4));
      if (T.dist(h2, goal) < 10 && phase === 2) { phase = 3; h2.stop(); pr.rig.pose('wave'); h2.rig.pose('wave'); T.spark(goal.x, goal.y, 12); T.done('세 공주를 혼인지까지 모셨어요!'); }
    });
  }
  prog();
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

/* 【영등할망 ① 바닷속 씨앗 뿌리기】 꾹 누르면 잠수, 떼면 떠오른다. 숨 게이지가 0이면 강제로 떠오른다.
   보따리의 씨앗을 알맞은 자리로 끌어다 놓는다: 소라·전복은 바위틈, 미역은 얕은 곳 */
MOD.dive = T => {
  T.bg('seabed', '귀덕리 복덕개');
  T.todo('꾹 누르면 잠수해요. 보따리의 씨앗을 알맞은 자리로 끌어다 놓아요');
  const SURF = TUNE.surface, SHALLOW = [SURF + 3, 44];
  T.el('<span>얕은 곳 · 미역</span>', 50, (SHALLOW[0] + SHALLOW[1]) / 2, 'shallow');
  const rocks = [[16, 70], [82, 62], [48, 86]].map(([x, y]) => ({ x, y, e: T.el(`${T.icon('rock')}<span class="lbl">바위틈</span>`, x, y, 'rock') }));
  const diver = T.sprite(T.heroKey, 50, SURF, .12); diver.el.classList.add('diver');
  const float = T.el(T.icon('tool_taewak'), 50, SURF - 2, 'taewak');
  const say = T.el('', 50, SURF - 8, 'sumbi');
  ['conchSeed', 'abaloneSeed', 'seaweedSeed'].forEach(id => { if (!T.inv.n(id)) T.inv.add(id, 2); });
  const trash = ['emptyShell', 'netTrash', 'emptyShell', 'netTrash'].map(id => ({ id, x: T.rnd(14, 86), y: T.rnd(40, 88), ph: Math.random() * 6, e: null }));
  trash.forEach(o => { o.e = T.el(T.icon(ITEMS[o.id].ic), o.x, o.y, 'trash'); });
  let pressing = false, aim = null, breath = 1, forced = false, under = 0, planted = 0, busy = false, hintOn = null;
  const bar = () => `<div class="hud-chip breath${breath < .3 ? ' low' : ''}">숨 <i><b style="width:${Math.round(breath * 100)}%"></b></i></div>`;
  const prog = () => {
    T.hud(`${bar()}<div class="hud-chip">🌱 심은 씨 ${planted} / 6</div>`);
    if (planted >= 6 && !T.inv.bad()) T.done('바다 밭에 씨를 다 놓았어요!');
  };
  T.onInv(prog);
  const zoneOk = (id, p) => id === 'seaweedSeed' ? p.y >= SHALLOW[0] && p.y <= SHALLOW[1] + 3 : rocks.some(r => T.dist(p, r) < 11);
  T.hint(() => { hintOn = true; document.querySelectorAll('.ob.rock, .ob.shallow').forEach(e => e.classList.add('hint')); });
  T.ptr({ down(p) { pressing = true; aim = p; }, move(p) { if (pressing) aim = p; }, up() { pressing = false; } });
  T.invDrag({
    ids: ['conchSeed', 'abaloneSeed', 'seaweedSeed'],
    start() { pressing = true; },
    move(p) { aim = p; },
    drop(id, p, onStage) {
      pressing = false; if (!onStage) return;
      if (diver.y < SURF + 3 || T.dist(p, diver) > TUNE.reach) { T.toast('잠수해서 가까이 가야 놓을 수 있어요'); return; }
      if (!zoneOk(id, p)) {
        T.warn(id === 'seaweedSeed' ? '미역은 햇빛이 드는 얕은 곳에 놓아야 한단다.' : `${ITEMS[id].name.replace(' 씨', '')}${id === 'conchSeed' ? '는' : '은'} 바위틈에 놓아야 한단다.`);
        T.mistake('spot'); return;
      }
      T.inv.take(id); planted++; T.el(T.icon(ITEMS[id].ic), p.x, p.y, 'planted'); T.spark(p.x, p.y); T.Snd.pick(); prog();
    }
  });
  T.tick((dt, now) => {
    if (busy) return;
    const down = pressing && !forced;
    if (down && aim) {
      const tx = Math.max(8, Math.min(92, aim.x)), ty = Math.max(SURF, Math.min(92, aim.y));
      const dx = (tx - diver.x) * T.ar(), dy = ty - diver.y, d = Math.hypot(dx, dy);
      if (d > .5) { const st = Math.min(d, TUNE.dive * dt); diver.set(diver.x + dx / d * st / T.ar(), diver.y + dy / d * st); if (Math.abs(dx) > .4) diver.rig.facing = dx < 0 ? -1 : 1; }
    } else if (diver.y > SURF) diver.set(diver.x, Math.max(SURF, diver.y - TUNE.rise * dt));
    const isUnder = diver.y > SURF + 2;
    if (isUnder) { under += dt; breath -= dt / TUNE.breathSec; }
    else {
      if (under > .8) { T.S.sumbi(); say.textContent = '호오이~'; say.classList.remove('on'); void say.offsetWidth; say.classList.add('on'); }
      under = 0; breath = Math.min(1, breath + dt * .6); forced = false;
    }
    if (breath <= 0 && !forced) { breath = 0; forced = true; T.warn('숨이 차구나! 얼른 물 위로 올라가렴.'); T.mistake('breath'); }
    diver.el.classList.toggle('under', isUnder);
    T.place(float, diver.x, SURF - 2);
    trash.forEach(o => {
      if (o.taken) return; o.ph += dt; T.place(o.e, o.x + Math.sin(o.ph) * 1.5, o.y + Math.cos(o.ph * .8));
      if (isUnder && T.dist(o, diver) < 8) {
        o.taken = true; o.e.remove(); busy = true; pressing = false;
        T.get(o.id).then(() => { busy = false; });
      }
    });
    if (Math.floor(now / 200) !== Math.floor((now - dt * 1000) / 200)) prog();
  });
  prog();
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
    T.el(T.icon('strawBoat'), 50, 74, 'boat tap');
    T.el('<span>우도 ➜</span>', 88, 30, 'udo');
    flagEl = T.el('<i class="pole"></i><i class="cloth"></i>', 72, 58, 'windflag-map');
    phase = 3; dir = 1; flagT = 0; setFlag();
  }
  const root = () => document.querySelector('#tk');
  function setFlag() { if (flagEl) { flagEl.style.setProperty('--a', DIRS[dir].a + 'deg'); flagEl.classList.toggle('good', dir === 0); } }
  T.tick(dt => {
    if (phase !== 3 || launched) return;
    flagT += dt * 1000;
    if (flagT > TUNE.flagTurnMs) { flagT = 0; dir = Math.random() < TUNE.flagRightRate ? 0 : 1 + Math.floor(Math.random() * 3); setFlag(); }
  });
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
  T.todo('뛰어다니는 아이를 탭해서 잡아요. 엿을 끌어다 놓으면 멈춰요');
  const STAGES = [
    { kids: ['kid1', 'kid2'], kind: 'fast', msg: '1단계: 재빠른 아이들!' },
    { kids: ['kid3', 'kid4'], kind: 'hide', msg: '2단계: 덤불에 숨는 아이들! 덤불을 탭하면 튀어나와요' },
    { kids: ['kid1', 'kid2'], kind: 'pair', msg: '3단계: 짝지어 반대로 도망가는 아이들!' }
  ];
  const bushes = [[18, 44], [80, 40], [30, 80], [74, 78]].map(([x, y]) => ({ x, y, e: T.el(T.icon('bush'), x, y, 'bush tap'), kid: null }));
  let st = 0, kids = [], caught = 0, total = STAGES.reduce((a, s) => a + s.kids.length, 0), cursor = null, yeots = [], slow = 0;
  const prog = () => T.hud(`<div class="hud-chip">🧒 데려온 아이 ${caught} / ${total}</div><div class="hud-chip">${STAGES[Math.min(st, 2)].msg.split(':')[0]}</div>`);
  function startStage() {
    const S = STAGES[st]; T.toast(S.msg);
    kids = S.kids.map((key, i) => {
      const k = T.sprite(key, S.kind === 'pair' ? 50 : T.rnd(20, 80), S.kind === 'pair' ? 60 : T.rnd(40, 80), .12);
      k.el.classList.add('kid', 'tap'); if (st === 2) k.el.classList.add('twin' + i);
      const a = S.kind === 'pair' ? (i ? 0 : Math.PI) : Math.random() * Math.PI * 2;
      Object.assign(k, { vx: Math.cos(a), vy: Math.sin(a), turn: T.rnd(.8, 1.8), hide: null, stun: 0, eat: 0, kind: S.kind, mate: null });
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
    k.caught = true; caught++; T.Snd.pick(); T.spark(k.x, k.y - 6);
    k.el.classList.add('gone'); setTimeout(() => k.rig.destroy(), 700);
    kids = kids.filter(o => o !== k); prog();
    if (!kids.length) {
      st++;
      if (st < STAGES.length) setTimeout(startStage, 900);
      else setTimeout(yard, 900);
    }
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
        if (b.kid) { const k = b.kid; b.kid = null; k.hide = null; k.el.hidden = false; k.stun = .9; k.set(b.x, b.y + 4); b.e.classList.add('shake'); setTimeout(() => b.e.classList.remove('shake'), 400); T.toast('아이가 튀어나왔다!'); }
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
      if (k.hide) { k.hide.t -= dt; if (k.hide.t <= 0) { const b = k.hide.b; b.kid = null; k.hide = null; k.el.hidden = false; k.set(b.x, b.y + 4); } return; }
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

/* 【백주또 ② 소천국에게 점심 나르기】 돌밭길을 지나는 동안 움직이는 원 안에 커서·손가락을 계속 둔다.
   원 밖으로 나가면 국이 쏟아져 처음부터 다시. 길에서 줍는 상한 반찬, 흙 묻은 떡은 버린다 */
MOD.lunch = T => {
  T.bg('stonePath', '돌밭길');
  T.todo('원 안에 손가락(커서)을 올려 두면 출발해요. 원을 놓치지 마요!');
  const PATH = [[50, 92], [30, 76], [62, 62], [34, 46], [60, 30], [50, 14]];
  const segs = []; let L = 0;
  for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i], d = Math.hypot((b[0] - a[0]) * 0.56, b[1] - a[1]); segs.push({ a, b, d, s: L }); L += d; }
  const at = s => { s = Math.max(0, Math.min(1, s)) * L; const g = segs.find(o => s <= o.s + o.d) || segs[segs.length - 1]; const k = (s - g.s) / g.d; return { x: g.a[0] + (g.b[0] - g.a[0]) * k, y: g.a[1] + (g.b[1] - g.a[1]) * k }; };
  const ring = T.el(`<span class="bowl">${T.icon('tool_lunch')}</span>`, 50, 92, 'ring');
  const hero = T.sprite(T.heroKey, 50, 96, .13);
  const drops = [{ id: 'dirtyTteok', s: .3 }, { id: 'spoiledSide', s: .62 }];
  drops.forEach(o => { const p = at(o.s); o.e = T.el(T.icon(ITEMS[o.id].ic), p.x + 7, p.y, 'roadItem'); });
  let s = 0, waiting = true, outT = 0, cursor = null, big = false, done = false, busy = false;
  const R = () => TUNE.ringR * (big ? 1.4 : 1);
  ring.style.setProperty('--r', R() * 2 + 'vw');
  const prog = () => T.hud(`<div class="hud-chip">🍲 ${waiting ? '원 안에 올려 두면 출발' : '조심조심…'} ${Math.round(s * 100)}%</div>`);
  T.hint(() => { big = true; ring.classList.add('hint'); });
  T.ptr({
    down(p) { cursor = p; }, move(p) { cursor = p; }, hover(p) { cursor = p; },
    up(p) { if (p && p.type !== 'mouse') cursor = null; }, leave() { cursor = null; }
  });
  function sizeRing() { const px = R() / 100 * T.W() * 2; ring.style.width = ring.style.height = px + 'px'; }
  T.tick(dt => {
    if (done || busy) return;
    sizeRing();
    const c = at(s), inside = cursor && Math.hypot((cursor.x - c.x) * T.W() / 100, (cursor.y - c.y) * T.H() / 100) < R() / 100 * T.W();
    ring.classList.toggle('out', !inside && !waiting);
    if (waiting) { if (inside) { waiting = false; T.toast('출발!'); } prog(); return; }
    if (!inside) {
      outT += dt * 1000;
      if (outT > TUNE.graceMs) {
        T.warn('국이 쏟아졌구나! 부엌에 가서 국을 다시 받아 오렴.'); T.mistake('spill'); T.S.splash();
        s = 0; waiting = true; outT = 0; const p = at(0); T.place(ring, p.x, p.y); hero.set(p.x, p.y + 4); prog(); return;
      }
    } else outT = 0;
    // 속도가 일정하지 않다: 빨라졌다 느려졌다
    const v = (1 / TUNE.ringSec) * (big ? .75 : 1) * (0.75 + 0.5 * Math.sin(s * 19));
    s = Math.min(1, s + v * dt);
    const p = at(s); T.place(ring, p.x, p.y);
    hero.rig.walking = true; hero.rig.facing = (at(s + .01).x - p.x) < 0 ? -1 : 1; hero.set(p.x, p.y + 4);
    const d = drops.find(o => !o.got && s >= o.s);
    if (d) {
      d.got = true; d.e.remove(); busy = true; hero.rig.walking = false;
      T.get(d.id).then(() => { busy = false; waiting = true; T.toast('다시 원 안에 올려 두면 이어서 가요'); });
    }
    if (s >= 1) arrive();
    prog();
  });
  function arrive() {
    done = true; hero.rig.walking = false;
    T.clear(); T.bg('farm', '소천국의 밭');
    const so = T.sprite('npc_socheon', 56, 62, .22); so.rig.pose('wave');
    T.sprite(T.heroKey, 34, 84, .15);
    T.el(T.icon('tool_lunch'), 44, 72, 'gift');
    T.done('소천국에게 점심을 전했어요!');
  }
  prog();
};

/* AI귤요정 — 여행하기 화면에만 뜨는 도우미
   추천 질문(무작위 3개)을 누르거나 입력창에 직접 물을 수 있다.
   - 추천 질문과 GitHub Pages의 입력: js/fairy-data.js의 대사로 답한다(인터넷·AI 없이 동작). 직접 쓴 질문은 낱말로 알맞은 답을 찾는다.
   - 내 컴퓨터 테스트 서버(tools/test-server.ps1, 127.0.0.1:8787): 직접 쓴 질문은 하위 에이전트가 받아 답한다.
   위치·아이템·깬 신은 game.js가 내보내는 TravelInfo(저장된 localStorage 값)에서 읽는다. */
const Fairy = (() => {
  'use strict';
  const D = FAIRY, scr = document.getElementById('s-travel');
  if (!scr) return { gotItem() {}, close() {} };
  const AI = location.port === '8787' && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const T = () => window.TravelInfo;
  const IMG = 'assets/sp/';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bat = w => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
  const jo = (w, a, b) => w + (bat(w) ? a : b);
  const say = (t, o = {}) => t.replace(/\{(\w+)\}\{를\}/g, (m, k) => jo(o[k], '을', '를')).replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
  const short = n => n.replace(/\s*\(.*\)$/, '');
  const godName = id => (GODS.find(g => g.id === id) || {}).name || '';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const THINK = '생각하는 중<span class="dots"><i>.</i><i>.</i><i>.</i></span>';

  /* ---------- 화면 만들기 (여행하기 화면 안에만 붙인다) ---------- */
  const ch = cls => `<span class="fy-ch ${cls || ''}"><img class="w l" src="${IMG}fairy_wings.webp" alt=""><img class="w r" src="${IMG}fairy_wings.webp" alt=""><img class="b" src="${IMG}fairy_body.webp" alt=""></span>`;
  const box = document.createElement('div');
  box.className = 'fy';
  box.innerHTML = `
    <section class="fy-panel" hidden role="dialog" aria-label="${jo(D.name, '과', '와')} 대화">
      <header>${ch('mini')}<b>${D.name}</b><button type="button" class="fy-x" aria-label="대화창 닫기">✕</button></header>
      <div class="fy-log" aria-live="polite"></div>
      <div class="fy-qs" aria-label="추천 질문"></div>
      <form class="fy-in"><input type="text" maxlength="200" placeholder="궁금한 것을 물어보세요" aria-label="질문 쓰기" enterkeyhint="send"><button type="submit" class="btn primary">보내기</button></form>
    </section>
    <button type="button" class="fy-fab" aria-label="${jo(D.name, '과', '와')} 이야기하기">${ch()}</button>`;
  scr.appendChild(box);
  const $ = s => box.querySelector(s);
  const fab = $('.fy-fab'), panel = $('.fy-panel'), log = $('.fy-log'), qs = $('.fy-qs'), form = $('.fy-in'), inp = form.querySelector('input');
  let busy = false, lastQ = '';

  /* ---------- 소리: 소리 끄기 설정을 따른다 ---------- */
  let ac = null;
  function ping(up) {
    if (typeof Bgm === 'undefined' || !Bgm.on) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      let t = ac.currentTime;
      (up ? [988, 1319] : [784]).forEach(f => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .16); t += .09; });
    } catch (e) { /* 소리 없음 */ }
  }

  /* ---------- 움직임: 평소 파닥, 말할 때 통통, 아이템 받으면 빙글 ---------- */
  const $$ch = () => [...box.querySelectorAll('.fy-ch')];
  function act(cls, ms) {
    $$ch().forEach(c => { c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); clearTimeout(c['_' + cls]); c['_' + cls] = setTimeout(() => c.classList.remove(cls), ms); });
  }

  /* ---------- 추천 질문: 무작위 3개, 방금 물은 것은 빼고 ---------- */
  function shuffleQs() {
    const pool = D.questions.filter(q => q.id !== lastQ).sort(() => Math.random() - .5).slice(0, 3);
    qs.innerHTML = pool.map(q => `<button type="button" class="fy-q" data-q="${q.id}">${esc(q.label)}</button>`).join('');
    setBusy(busy);
  }

  /* ---------- 대화 ---------- */
  function add(html, who, cls) {
    const m = document.createElement('div');
    m.className = `fy-m ${who} ${cls || ''}`; m.innerHTML = html;
    log.appendChild(m); log.scrollTop = log.scrollHeight;
    if (who === 'bot' && cls !== 'think') { act('talk', 1300); ping(); }
    return m;
  }
  async function reply(list) {
    for (const r of list) { const th = add(THINK, 'bot', 'think'); await wait(700); th.remove(); add(r.html || esc(r.t), 'bot'); }
  }
  function setBusy(on) { box.querySelectorAll('.fy-q, .fy-in button, .fy-in input').forEach(b => { b.disabled = on; }); }
  async function run(label, job) {
    if (busy) return; busy = true; setBusy(true);
    add(esc(label), 'me');
    try { await job(); } finally { busy = false; setBusy(false); shuffleQs(); }
  }

  /* ---------- 상황 읽기 ---------- */
  function info() {
    const ti = T() || {}, S = ti.S ? ti.S() : { items: {}, done: {}, nick: '' };
    const h = ti.here ? ti.here() : null;
    const list = PLACES.map(p => ({ p, d: h ? ti.distM(h, p) : null }));
    const near = h ? list.slice().sort((a, b) => a.d - b.d)[0] : null;
    return { S, h, list, near, fmt: ti.fmt || (m => `${Math.round(m)}m`) };
  }

  /* ---------- 질문별 답 ---------- */
  function answer(q) {
    const { S, h, list, near, fmt } = info();
    const got = id => !!S.items[id];
    const at = near && near.d <= NEAR_M ? near.p : null;
    if (q === 'screen') return [{ t: D.screen }];
    if (q === 'camera') return [{ t: D.camera }];
    if (q === 'item') {
      if (PLACES.every(p => got(p.id))) return [{ t: D.item.all }];
      if (!h) return [{ t: D.item.how }, { t: D.item.noPos }];
      const n = list.filter(x => !got(x.p.id)).sort((a, b) => a.d - b.d)[0];
      if (n.d <= NEAR_M) return [{ t: say(D.item.near, { place: short(n.p.name) }) }];
      return [{ t: D.item.how }, { t: say(D.item.far, { place: short(n.p.name), dist: fmt(n.d) }) }];
    }
    if (q === 'where') {
      let c = list.filter(x => !got(x.p.id));
      if (!c.length) return [{ t: D.item.all + ' 마음에 들었던 곳을 다시 찾아가 사진을 남겨 보는 건 어때요?' }];
      c = c.map((x, i) => ({ ...x, met: !!S.done[x.p.god], i }))
        .sort((a, b) => (b.met - a.met) || ((a.d ?? 1e12) - (b.d ?? 1e12)) || (a.i - b.i));
      const minD = Math.min(...c.map(x => x.d ?? 1e12));
      const out = c.slice(0, 2).map((x, k) => {
        const P = D.places[x.p.id], why = [];
        if (x.met) why.push(`게임에서 만난 ${godName(x.p.god)}의 장소예요!`);
        why.push('아직 아이템을 못 받은 곳이에요.');
        if (x.d !== null) why.push(x.d === minD ? `지금 계신 곳에서 ${fmt(x.d)}로 가장 가까워요!` : `지금 계신 곳에서 ${fmt(x.d)} 떨어져 있어요.`);
        why.push(`${jo(short(x.p.name), '은', '는')} ${P.about}.`);
        if (P.caution) why.push(P.caution);
        return { html: `<b>${k ? '그다음은' : '추천!'} ${esc(short(x.p.name))}</b> · ${esc(godName(x.p.god))}<br>${why.map(esc).join(' ')}` };
      });
      if (!h) out.push({ t: '위치를 허용하면 가까운 곳도 함께 따져 드릴게요!' });
      return out;
    }
    if (q === 'game') {
      if (!h) {
        const done = GODS.filter(g => S.done[g.id]);
        if (!done.length) return [{ t: '아직 게임하기에서 끝까지 도와준 신이 없어요. 게임하기에서 신들을 만나고 오면 장소가 더 반가울 거예요!' }];
        return done.map(g => ({ t: `${D.memory[g.id]} 그 ${godName(g.id)}의 장소는 ${PLACES.filter(p => p.god === g.id).map(p => short(p.name)).join(', ')}예요!` }));
      }
      const p = near.p, g = godName(p.god);
      if (!S.done[p.god]) return [{ t: say(D.notMet, { god: g }) }];
      return [{ t: `${D.memory[p.god]} ${at ? `여기가 바로 그 ${g}의 장소예요!` : `가장 가까운 ${jo(short(p.name), '이', '가')} 바로 그 ${g}의 장소예요!`}` }];
    }
    if (q === 'manners') {
      const p = h ? near.p : null;
      if (!p) return [{ t: '송당 본향당과 칠머리당은 ' + D.shrineManners.replace('이곳은 ', '') }, { t: '다른 장소에서도 정해진 길로 다니고, 쓰레기는 되가져가 주세요!' }];
      const P = D.places[p.id];
      return [{ t: `${at ? '여기' : short(p.name)} 예절을 알려 드릴게요! ` + (P.shrine ? D.shrineManners : P.manners) }];
    }
    return [{ t: D.unknown }];
  }

  /* 직접 쓴 질문: 장소·신 이름이나 낱말로 저장된 답을 찾는다. 못 찾으면 "저장된 정보에는 없어요" */
  function match(text) {
    const t = text.replace(/\s+/g, '');
    // 저장된 정보 밖(먹거리·교통·날씨·요금·시간·숙소 등)은 지어내지 않는다
    if (/맛집|식당|음식|먹을|카페|버스|택시|교통|주차|날씨|비와|입장료|요금|가격|운영시간|몇시|영업|숙소|호텔|화장실|편의점/.test(t)) return [{ t: D.unknown }];
    const place = PLACES.find(p => t.includes(short(p.name).replace(/\s+/g, '')) || (p.id === 'chilmeori' && /칠머리|사라봉/.test(t)) || (p.id === 'minsokchon' && /민속촌/.test(t)) || (p.id === 'songdang' && /송당|본향당/.test(t)));
    if (place && !/예절|매너|조심|지켜|지킬/.test(t)) {
      const P = D.places[place.id], { near, fmt } = info();
      const d = near ? info().list.find(x => x.p.id === place.id).d : null;
      return [{ t: `${jo(short(place.name), '은', '는')} ${godName(place.god)}의 장소예요. ${P.about}. 직접 가면 「${place.item}」${bat(place.item) ? '을' : '를'} 받을 수 있어요!` +
        (P.caution ? ' ' + P.caution : '') + (d !== null ? ` 지금 계신 곳에서 ${fmt(d)} 떨어져 있어요.` : '') }];
    }
    if (place) { const P = D.places[place.id]; return [{ t: `${short(place.name)} 예절을 알려 드릴게요! ` + (P.shrine ? D.shrineManners : P.manners) }]; }
    const god = GODS.find(g => t.includes(g.name.replace(/\s+/g, '')));
    if (god) return [{ t: `${jo(god.name, '은', '는')} ${god.intro}이에요. 여행하기에서는 ${PLACES.filter(p => p.god === god.id).map(p => short(p.name)).join(', ')}에서 만날 수 있어요!` }];
    const rules = [
      ['manners', /예절|매너|조심|지켜|지킬|주의/], ['camera', /카메라|사진|찍/], ['item', /아이템|받|도감|gps|GPS|위치|거리/],
      ['where', /추천|어디|가볼|가봐|갈만|가면좋|코스/], ['game', /게임|장면|기억|깼|과업/], ['screen', /화면|뭐하|사용법|어떻게써|여행하기|지도/]
    ];
    const hit = rules.find(([, re]) => re.test(t));
    if (hit) { lastQ = hit[0]; return answer(hit[0]); }
    if (/^(안녕|하이|반가|헬로)/.test(t)) return [{ t: '안녕하세요! 저는 AI귤요정이에요! 추천 질문을 누르거나 궁금한 것을 써 보세요!' }];
    if (/고마|감사|땡큐/.test(t)) return [{ t: '천만에요! 즐거운 제주 신화 여행 되세요!' }];
    return [{ t: D.unknown }];
  }

  /* 내 컴퓨터 테스트 서버: 하위 에이전트에게 묻고, 답이 없으면 저장된 답으로 */
  async function askAgent(q) {
    const { S, near, fmt } = info();
    const ctx = {
      nick: S.nick || '', doneGods: GODS.filter(g => S.done[g.id]).map(g => g.name),
      gotItems: PLACES.filter(p => S.items[p.id]).map(p => `${short(p.name)}: ${p.item}`),
      nearest: near ? { place: short(near.p.name), god: godName(near.p.god), dist: fmt(near.d), arrived: near.d <= NEAR_M } : null
    };
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, context: ctx }) }).then(x => x.json());
      for (let i = 0; i < 75 && r.ok; i++) {
        await wait(1200);
        const a = await fetch('/api/answer?id=' + encodeURIComponent(r.id)).then(x => x.json());
        if (a.done) return a.answer;
      }
    } catch (err) { /* 서버가 꺼져 있음 */ }
    return '';
  }

  /* ---------- 열고 닫기, 누르기 ---------- */
  function open() {
    panel.hidden = false; box.classList.add('open');
    if (!log.children.length) { add(esc(D.greet), 'bot'); shuffleQs(); } else act('talk', 900);
  }
  function close() { panel.hidden = true; box.classList.remove('open'); }
  fab.addEventListener('click', () => (panel.hidden ? open() : close()));
  $('.fy-x').addEventListener('click', close);
  qs.addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    lastQ = b.dataset.q; run(b.textContent, () => reply(answer(b.dataset.q)));
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = inp.value.trim(); if (!q || busy) return;
    inp.value = ''; lastQ = '';
    // 한글 없이 외국어(영어·일본어·중국어 등)로만 물으면 영어로 한국어만 된다고 알린다
    if (!/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(q) && /\p{L}/u.test(q)) { run(q, () => reply([{ t: D.foreign }])).then(() => inp.focus()); return; }
    run(q, async () => {
      if (AI) {
        const th = add(THINK, 'bot', 'think'); const a = await askAgent(q); th.remove();
        if (a) { add(esc(a), 'bot'); return; }
      }
      await reply(match(q));
    }).then(() => inp.focus());
  });

  function gotItem(p) {
    act('spin', 1100); ping(true);
    if (!panel.hidden) add(esc(say(D.gotItem, { item: p.item })), 'bot');
  }

  return { gotItem, close, open };
})();

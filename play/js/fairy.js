/* AI귤요정 — 여행하기 화면에만 뜨는 도우미
   버튼을 고르면 js/fairy-data.js의 대사로 답한다(인터넷·AI 없이 동작).
   내 컴퓨터 테스트 서버(tools/fairy-test-server.ps1, 127.0.0.1:8787)에서 열면 입력창이 보이고,
   쓴 질문은 하위 에이전트가 받아 답한다. GitHub Pages에서는 입력창이 나오지 않는다.
   위치·아이템·깬 신은 game.js가 내보내는 TravelInfo(저장된 localStorage 값)에서 읽는다. */
const Fairy = (() => {
  'use strict';
  const D = FAIRY, scr = document.getElementById('s-travel');
  if (!scr) return { onPos() {}, gotItem() {}, close() {} };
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

  /* ---------- 화면 만들기 (여행하기 화면 안에만 붙인다) ---------- */
  const ch = cls => `<span class="fy-ch ${cls || ''}"><img class="w l" src="${IMG}fairy_wings.webp" alt=""><img class="w r" src="${IMG}fairy_wings.webp" alt=""><img class="b" src="${IMG}fairy_body.webp" alt=""></span>`;
  const box = document.createElement('div');
  box.className = 'fy';
  box.innerHTML = `
    <div class="fy-bub" hidden><p></p><div class="fy-bub-a"><button type="button" class="btn primary" data-a="yes">들을래요</button><button type="button" class="btn" data-a="no">나중에</button></div></div>
    <section class="fy-panel" hidden role="dialog" aria-label="${jo(D.name, "과", "와")} 대화">
      <header>${ch('mini')}<b>${D.name}</b><button type="button" class="fy-x" aria-label="대화창 닫기">✕</button></header>
      <div class="fy-log" aria-live="polite"></div>
      <div class="fy-qs">${D.questions.map(q => `<button type="button" class="fy-q" data-q="${q.id}">${esc(q.label)}</button>`).join('')}</div>
      ${AI ? '<form class="fy-in"><input type="text" maxlength="200" placeholder="궁금한 것을 직접 써 보세요" aria-label="질문 쓰기"><button type="submit" class="btn primary">보내기</button></form>' : ''}
    </section>
    <button type="button" class="fy-fab" aria-label="${jo(D.name, "과", "와")} 이야기하기">${ch()}</button>`;
  scr.appendChild(box);
  const $ = s => box.querySelector(s);
  const fab = $('.fy-fab'), fabCh = $('.fy-fab .fy-ch'), panel = $('.fy-panel'), log = $('.fy-log'), bub = $('.fy-bub');
  let busy = false, bubPlace = null;
  const told = new Set();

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
  function act(cls, ms) {
    $$ch().forEach(c => { c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); clearTimeout(c['_' + cls]); c['_' + cls] = setTimeout(() => c.classList.remove(cls), ms); });
  }
  const $$ch = () => [...box.querySelectorAll('.fy-ch')];

  /* ---------- 대화 ---------- */
  function add(text, who, cls) {
    const m = document.createElement('div');
    m.className = `fy-m ${who} ${cls || ''}`; m.innerHTML = text;
    log.appendChild(m); log.scrollTop = log.scrollHeight;
    if (who === 'bot') { act('talk', 1300); ping(); }
    return m;
  }
  async function think(ms) {
    const m = add('생각하는 중<span class="dots"><i>.</i><i>.</i><i>.</i></span>', 'bot', 'think');
    await wait(ms); m.remove();
  }
  async function reply(list) {
    for (const r of list) { await think(r.story ? 450 : 750); add(r.html || esc(r.t), 'bot', r.story ? 'story' : ''); }
  }
  async function ask(qid, label) {
    if (busy) return; busy = true; setBusy(true);
    add(esc(label), 'me');
    try { await reply(answer(qid)); } finally { busy = false; setBusy(false); }
  }
  function setBusy(on) { box.querySelectorAll('.fy-q, .fy-in button, .fy-in input').forEach(b => { b.disabled = on; }); }

  /* ---------- 상황 읽기 ---------- */
  function info() {
    const ti = T() || {}, S = ti.S ? ti.S() : { items: {}, done: {}, nick: '' };
    const h = ti.here ? ti.here() : null;
    const list = PLACES.map(p => ({ p, d: h ? ti.distM(h, p) : null }));
    const near = h ? list.slice().sort((a, b) => a.d - b.d)[0] : null;
    return { S, h, list, near, fmt: ti.fmt || (m => `${Math.round(m)}m`) };
  }
  function storyLines(spec) {
    return spec.flatMap(([g, set, a, b]) => ((typeof CUTS !== 'undefined' && CUTS[g] && CUTS[g][set]) || []).slice(a || 0, b).map(c => c.cap))
      .flatMap(cap => cap.split(/(?<=[.!])\s+/))
      .filter(s => s && !/\{닉|"|끝\.$/.test(s));
  }
  function story(p) {
    const P = D.places[p.id];
    const out = [{ t: `${jo(short(p.name), '은', '는')} ${P.about}. 게임 속 이야기로 들려 드릴게요!` }];
    storyLines(P.story).forEach(s => out.push({ t: s, story: true }));
    out.push({ t: '이야기 끝! 이곳에서 사진도 한 장 찍어 두세요📷' });
    return out;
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
        why.push(`${short(x.p.name)}${bat(short(x.p.name)) ? '은' : '는'} ${P.about}.`);
        if (P.caution) why.push(P.caution);
        return { html: `<b>${k ? '그다음은' : '추천!'} ${esc(short(x.p.name))}</b> · ${esc(godName(x.p.god))}<br>${why.map(esc).join(' ')}` };
      });
      if (!h) out.push({ t: '위치를 허용하면 가까운 곳도 함께 따져 드릴게요!' });
      return out;
    }
    if (q === 'story') {
      if (!h) return [{ t: D.noPosStory }];
      if (at) { told.add(at.id); return story(at); }
      return [{ t: `가장 가까운 곳은 ${short(near.p.name)}, ${fmt(near.d)} 거리예요.` }, { t: D.places[near.p.id].teaser }];
    }
    if (q === 'game') {
      if (!h) {
        const done = GODS.filter(g => S.done[g.id]);
        if (!done.length) return [{ t: '아직 게임하기에서 끝까지 도와준 신이 없어요. 게임하기에서 신들을 만나고 오면 장소 이야기가 더 재미있을 거예요!' }];
        return done.map(g => ({ t: `${D.memory[g.id]} 그 ${godName(g.id)}의 장소는 ${PLACES.filter(p => p.god === g.id).map(p => short(p.name)).join(', ')}예요!` }));
      }
      const p = near.p, g = godName(p.god);
      if (!S.done[p.god]) return [{ t: say(D.notMet, { god: g }) }];
      return [{ t: `${D.memory[p.god]} ${at ? `여기가 바로 그 ${g}의 장소예요!` : `가장 가까운 ${short(p.name)}${bat(short(p.name)) ? '이' : '가'} 바로 그 ${g}의 장소예요!`}` }];
    }
    if (q === 'manners') {
      const p = h ? near.p : null;
      if (!p) return [{ t: '송당 본향당과 칠머리당은 ' + D.shrineManners.replace('이곳은 ', '') }, { t: '다른 장소에서도 정해진 길로 다니고, 쓰레기는 되가져가 주세요!' }];
      const P = D.places[p.id];
      return [{ t: `${at ? '여기' : short(p.name)} 예절을 알려 드릴게요! ` + (P.shrine ? D.shrineManners : P.manners) }];
    }
    return [{ t: D.unknown }];
  }

  /* ---------- 열고 닫기 ---------- */
  function open() {
    panel.hidden = false; box.classList.add('open'); hideBub();
    if (!log.children.length) add(esc(D.greet), 'bot');
    else act('talk', 900);
  }
  function close() { panel.hidden = true; box.classList.remove('open'); }
  function hideBub() { bub.hidden = true; bubPlace = null; }
  fab.addEventListener('click', () => (panel.hidden ? open() : close()));
  $('.fy-x').addEventListener('click', close);
  box.querySelector('.fy-qs').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) ask(b.dataset.q, b.textContent); });
  bub.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const p = bubPlace; hideBub();
    if (a.dataset.a !== 'yes' || !p) return;
    open(); if (busy) return; busy = true; setBusy(true);
    add(esc(`${short(p.name)} 이야기 들려주세요!`), 'me');
    try { await reply(story(p)); } finally { busy = false; setBusy(false); }
  });
  log.addEventListener('click', async e => {
    const a = e.target.closest('[data-story]'); if (!a || busy) return;
    const p = PLACES.find(x => x.id === a.dataset.story); a.closest('.fy-m').querySelectorAll('button').forEach(b => b.remove());
    busy = true; setBusy(true); add(esc(`${short(p.name)} 이야기 들려주세요!`), 'me');
    try { await reply(story(p)); } finally { busy = false; setBusy(false); }
  });

  /* ---------- 도착하면 먼저 말 걸기 ---------- */
  function onPos() {
    const { near } = info();
    if (!near || near.d > NEAR_M || told.has(near.p.id)) return;
    const p = near.p; told.add(p.id);
    const t = say(D.arrive, { place: short(p.name) });
    if (!panel.hidden) { add(`${esc(t)}<div class="fy-ma"><button type="button" class="btn primary" data-story="${p.id}">들을래요</button></div>`, 'bot'); return; }
    bubPlace = p; bub.querySelector('p').textContent = t; bub.hidden = false; act('talk', 1600); ping(true);
  }
  function gotItem(p) {
    act('spin', 1100); ping(true);
    if (!panel.hidden) add(esc(say(D.gotItem, { item: p.item })), 'bot');
  }

  /* ---------- 직접 묻기: 내 컴퓨터 테스트 서버에서만 ---------- */
  if (AI) {
    const form = $('.fy-in'), inp = form.querySelector('input');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const q = inp.value.trim(); if (!q || busy) return;
      inp.value = ''; busy = true; setBusy(true); add(esc(q), 'me');
      const th = add('생각하는 중<span class="dots"><i>.</i><i>.</i><i>.</i></span>', 'bot', 'think');
      let ans = '';
      try {
        const { S, near, fmt } = info();
        const ctx = {
          nick: S.nick || '', doneGods: GODS.filter(g => S.done[g.id]).map(g => g.name),
          gotItems: PLACES.filter(p => S.items[p.id]).map(p => `${short(p.name)}: ${p.item}`),
          nearest: near ? { place: short(near.p.name), god: godName(near.p.god), dist: fmt(near.d), arrived: near.d <= NEAR_M } : null
        };
        const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, context: ctx }) }).then(x => x.json());
        for (let i = 0; i < 75 && r.ok && !ans; i++) {
          await wait(1200);
          const a = await fetch('/api/answer?id=' + encodeURIComponent(r.id)).then(x => x.json());
          if (a.done) ans = a.answer;
        }
      } catch (err) { /* 서버가 꺼져 있음 */ }
      th.remove();
      add(esc(ans || '지금은 답을 가져오지 못했어요. 테스트 서버와 하위 에이전트가 켜져 있는지 확인해 주세요!'), 'bot');
      busy = false; setBusy(false); inp.focus();
    });
  }

  return { onPos, gotItem, close, open };
})();

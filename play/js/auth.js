/* 회원가입 · 로그인 — 시작 전 화면에서 "로그인하고 쓰기 / 로그인 없이 쓰기"를 고른다.
   가입은 아이디와 비밀번호만 받는다(이름·전화번호·이메일 없음).
   가입자와 기록은 내 컴퓨터 테스트 서버(tools/test-server.ps1)가 tools/data/*.json 에 저장한다.
   비밀번호는 서버에서 되돌릴 수 없는 해시(PBKDF2-SHA256)로만 저장하고, 브라우저에는 로그인 토큰만 남긴다.
   GitHub Pages처럼 서버가 없는 곳에서는 "로그인 없이 쓰기"만 된다. */
const Auth = (() => {
  'use strict';
  const KEY = 'tamna-auth';
  const $ = s => document.querySelector(s);
  const UI = () => window.GameUI, GS = () => window.GameState;
  let st = null;   // { mode: 'user', id, token } 또는 { mode: 'guest' }
  try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
  const keep = () => { try { st ? localStorage.setItem(KEY, JSON.stringify(st)) : localStorage.removeItem(KEY); } catch (e) { /* 저장 불가 */ } };
  const user = () => st && st.mode === 'user' ? st : null;

  /* ---------- 서버 ---------- */
  let serverOk = null;
  async function ping() {
    if (serverOk !== null) return serverOk;
    try { const j = await fetch('/api/ping', { cache: 'no-store' }).then(r => r.json()); serverOk = !!(j && j.auth); }
    catch (e) { serverOk = false; }
    return serverOk;
  }
  async function api(path, body, method) {
    const headers = { 'Content-Type': 'application/json' };
    if (user()) headers.Authorization = 'Bearer ' + st.token;
    const r = await fetch('/api/' + path, { method: method || (body === undefined ? 'GET' : 'POST'), headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
    let j = {}; try { j = await r.json(); } catch (e) { /* 빈 답 */ }
    return { status: r.status, ...j };
  }

  /* ---------- 기록 올리기: 저장할 때마다(0.8초 모아서) ---------- */
  let pushT = 0;
  function push() {
    if (!user() || serverOk === false) return;
    clearTimeout(pushT);
    pushT = setTimeout(async () => {
      try { const r = await api('record', GS().get()); if (r.status === 401) expired(); } catch (e) { /* 서버가 꺼짐: 이 기기에는 저장됨 */ }
    }, 800);
  }
  function expired() {
    st = null; keep(); GS().reset(); render();
    UI().toast('로그인이 끝났어요. 다시 로그인해 주세요'); UI().go('main');
  }

  /* ---------- 시작 화면 ---------- */
  function render() {
    const chosen = !!st;
    $('#mainStart').hidden = chosen;
    $('#mainMenu').hidden = !chosen;
    const a = $('#acct'); a.hidden = !chosen;
    if (user()) a.innerHTML = `👤 <b>${esc(st.id)}</b>님으로 로그인 중 · <button type="button" class="linkbtn" id="btnLogout">로그아웃</button>`;
    else if (chosen) a.innerHTML = `로그인 없이 쓰는 중 · <button type="button" class="linkbtn" id="btnToLogin">로그인하기</button>`;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  $('#btnStartGuest').addEventListener('click', () => { st = { mode: 'guest' }; keep(); render(); });
  $('#btnStartLogin').addEventListener('click', () => openAuth('login'));
  $('#acct').addEventListener('click', async e => {
    if (e.target.id === 'btnToLogin') openAuth('login');
    if (e.target.id === 'btnLogout') {
      try { await api('logout', {}); } catch (err) { /* 서버가 꺼짐 */ }
      st = null; keep(); GS().reset(); render(); UI().toast('로그아웃했어요');
    }
  });

  /* ---------- 로그인 · 회원가입 화면 ---------- */
  let tab = 'login';
  async function openAuth(t) {
    setTab(t); $('#authId').value = ''; $('#authPw').value = ''; $('#authPw2').value = ''; check();
    UI().go('auth');
    const ok = await ping();
    $('#authOff').hidden = ok; $('#authForm').hidden = !ok;
    if (ok) setTimeout(() => $('#authId').focus(), 350);
  }
  function setTab(t) {
    tab = t;
    document.querySelectorAll('[data-atab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.atab === t)));
    $('#authTitle').textContent = t === 'signup' ? '회원가입' : '로그인';
    $('#authSubmit').textContent = t === 'signup' ? '가입하기' : '로그인';
    $('#pw2Wrap').hidden = t !== 'signup';
    $('#authPw').autocomplete = t === 'signup' ? 'new-password' : 'current-password';
    $('#authErr').textContent = ''; check();
  }
  document.querySelector('.auth-tabs').addEventListener('click', e => { const b = e.target.closest('[data-atab]'); if (b) setTab(b.dataset.atab); });
  $('#authBack').addEventListener('click', () => UI().go('main'));

  // 비밀번호 확인: 둘 다 적혀야 하고, 다르면 빨간 글씨
  function check() {
    const id = $('#authId').value.trim(), pw = $('#authPw').value, pw2 = $('#authPw2').value;
    const differ = tab === 'signup' && pw2 !== '' && pw !== pw2;
    $('#pw2Err').hidden = !differ;
    $('#authPw2').classList.toggle('bad', differ);
    $('#authSubmit').disabled = !id || !pw || (tab === 'signup' && (!pw2 || pw !== pw2));
  }
  ['#authId', '#authPw', '#authPw2'].forEach(s => $(s).addEventListener('input', check));

  $('#authForm').addEventListener('submit', async e => {
    e.preventDefault(); check();
    if ($('#authSubmit').disabled) return;
    const id = $('#authId').value.trim().toLowerCase(), pw = $('#authPw').value, err = $('#authErr');
    if (!/^[a-z0-9_]{4,16}$/.test(id)) { err.textContent = '아이디는 영어 소문자, 숫자, _ 로 4~16자예요.'; return; }
    if (pw.length < 6) { err.textContent = '비밀번호는 6자 이상이에요.'; return; }
    err.textContent = ''; $('#authSubmit').disabled = true; $('#authSubmit').textContent = tab === 'signup' ? '가입하는 중…' : '로그인하는 중…';
    let r;
    try { r = await api(tab, { id, pw }); } catch (x) { r = { ok: false, error: '테스트 서버에 연결하지 못했어요.' }; }
    setTab(tab);
    if (!r.ok) { err.textContent = r.error || '잠시 뒤 다시 시도해 주세요.'; $('#authPw').value = ''; $('#authPw2').value = ''; check(); return; }
    st = { mode: 'user', id: r.id, token: r.token }; keep();
    if (r.record) GS().load(r.record);   // 서버에 기록이 있으면 그걸로
    else push();                         // 처음이면 지금 이 기기의 기록을 올린다
    $('#authPw').value = ''; $('#authPw2').value = '';
    render(); UI().go('main');
    UI().toast(tab === 'signup' ? `가입했어요! ${r.id}님 환영해요` : `${r.id}님, 다시 만나 반가워요`);
  });

  /* ---------- 처음 열 때: 로그인이 살아 있는지 ---------- */
  render();
  if (user()) {
    ping().then(async ok => {
      if (!ok) return;   // 서버가 없으면 이 기기에 저장된 기록으로 계속
      try { const r = await api('me'); if (r.status === 401) expired(); } catch (e) { /* 서버가 꺼짐 */ }
    });
  }

  return { push };
})();

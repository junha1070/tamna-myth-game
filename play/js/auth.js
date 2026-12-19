/* 회원가입 · 로그인 — 시작 전 화면에서 "로그인하고 쓰기 / 로그인 없이 쓰기"를 고른다.
   가입은 아이디와 비밀번호만 받는다(이름·전화번호·이메일 없음).
   가입자와 기록은 Supabase(프로젝트 tamna-myth-game, 서울)에 저장한다. 그래서 GitHub Pages에서도 된다.
   - 로그인: Supabase Auth. 아이디는 "아이디@ID_DOMAIN" 꼴의 가짜 메일 주소로 바꿔 쓴다(메일은 보내지 않음, 메일 확인 끔).
   - 기록: public.records 표에 한 사람당 한 줄(data = GameState 전체). RLS로 자기 줄만 읽고 쓸 수 있다.
   - 브라우저에 넣는 키는 공개용(publishable) 키라서 드러나도 괜찮다. 비밀번호는 Supabase가 해시로만 저장한다. */
const Auth = (() => {
  'use strict';
  const SB_URL = 'https://wbyboobwhxnwcvpgtaad.supabase.co';
  const SB_KEY = 'sb_publishable_wnq4tAZyiUnaKaAykGG_BA_Ffozwl3R';
  const ID_DOMAIN = 'players.tamna-myth.game';
  const KEY = 'tamna-auth';
  const $ = s => document.querySelector(s);
  const UI = () => window.GameUI, GS = () => window.GameState;
  let st = null;   // { mode: 'user', id } 또는 { mode: 'guest' }
  try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
  const keep = () => { try { st ? localStorage.setItem(KEY, JSON.stringify(st)) : localStorage.removeItem(KEY); } catch (e) { /* 저장 불가 */ } };
  const user = () => st && st.mode === 'user' ? st : null;

  /* ---------- Supabase ---------- */
  const sb = window.supabase && window.supabase.createClient
    ? window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tamna-sb' } })
    : null;   // 라이브러리를 못 받아 왔으면(인터넷 끊김 등) 로그인 없이만 쓴다
  const mail = id => id + '@' + ID_DOMAIN;
  const uid = async () => { if (!sb) return null; const { data } = await sb.auth.getSession(); return data.session ? data.session.user.id : null; };
  function korean(err) {
    const m = String((err && (err.message || err.error_description)) || err || '');
    if (/already registered|already exists/i.test(m)) return '이미 있는 아이디예요. 다른 아이디를 써 주세요.';
    if (/invalid login credentials/i.test(m)) return '아이디나 비밀번호가 맞지 않아요.';
    if (/rate limit|too many/i.test(m)) return '잠깐 너무 많이 시도했어요. 조금 뒤에 다시 해 주세요.';
    if (/password/i.test(m)) return '비밀번호가 너무 쉬워요. 6자 이상으로 다시 정해 주세요.';
    if (/fetch|network/i.test(m)) return '인터넷에 연결하지 못했어요.';
    return '잠시 뒤 다시 시도해 주세요.';
  }

  /* ---------- 기록 올리기: 저장할 때마다(0.8초 모아서) ---------- */
  let pushT = 0;
  function push() {
    if (!user() || !sb) return;
    clearTimeout(pushT);
    pushT = setTimeout(async () => {
      try {
        const id = await uid(); if (!id) return expired();
        await sb.from('records').upsert({ user_id: id, username: st.id, data: GS().get(), updated_at: new Date().toISOString() });
      } catch (e) { /* 인터넷이 끊김: 이 기기에는 저장됨 */ }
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
      try { if (sb) await sb.auth.signOut(); } catch (err) { /* 인터넷이 끊김 */ }
      st = null; keep(); GS().reset(); render(); UI().toast('로그아웃했어요');
    }
  });

  /* ---------- 로그인 · 회원가입 화면 ---------- */
  let tab = 'login';
  function openAuth(t) {
    setTab(t); $('#authId').value = ''; $('#authPw').value = ''; $('#authPw2').value = ''; check();
    UI().go('auth');
    $('#authOff').hidden = !!sb; $('#authForm').hidden = !sb;
    if (sb) setTimeout(() => $('#authId').focus(), 350);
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
    if ($('#authSubmit').disabled || !sb) return;
    const id = $('#authId').value.trim().toLowerCase(), pw = $('#authPw').value, err = $('#authErr');
    if (!/^[a-z0-9_]{4,16}$/.test(id)) { err.textContent = '아이디는 영어 소문자, 숫자, _ 로 4~16자예요.'; return; }
    if (pw.length < 6) { err.textContent = '비밀번호는 6자 이상이에요.'; return; }
    err.textContent = ''; $('#authSubmit').disabled = true; $('#authSubmit').textContent = tab === 'signup' ? '가입하는 중…' : '로그인하는 중…';
    let fail = null, record = null;
    try {
      const cred = { email: mail(id), password: pw };
      const { data, error } = tab === 'signup'
        ? await sb.auth.signUp({ ...cred, options: { data: { username: id } } })
        : await sb.auth.signInWithPassword(cred);
      if (error) fail = korean(error);
      else if (!data.session) fail = '가입은 됐지만 로그인하지 못했어요. 로그인 탭에서 다시 해 주세요.';
      else if (tab === 'login') {
        const r = await sb.from('records').select('data').eq('user_id', data.session.user.id).maybeSingle();
        if (r.data && r.data.data && Object.keys(r.data.data).length) record = r.data.data;
      }
    } catch (x) { fail = korean(x); }
    setTab(tab);
    if (fail) { err.textContent = fail; $('#authPw').value = ''; $('#authPw2').value = ''; check(); return; }
    st = { mode: 'user', id }; keep();
    if (record) GS().load(record);   // 저장된 기록이 있으면 그걸로
    else push();                     // 처음이면 지금 이 기기의 기록을 올린다
    $('#authPw').value = ''; $('#authPw2').value = '';
    render(); UI().go('main');
    UI().toast(tab === 'signup' ? `가입했어요! ${id}님 환영해요` : `${id}님, 다시 만나 반가워요`);
  });

  /* ---------- 처음 열 때: 로그인이 살아 있는지 ---------- */
  render();
  if (user() && sb) uid().then(id => { if (!id) expired(); }).catch(() => { /* 인터넷이 끊김: 이 기기 기록으로 계속 */ });

  return { push };
})();

/* 종이 공예 그래픽
   AI 콘텐츠 스튜디오(Seedream 5.5)로 만든 종이 공예 그림을 쓴다.
   - Rig: 오려 낸 종이 인형(assets/sp). 숨쉬기·걷기·말하기·환호를 종이 인형극처럼 움직인다.
   - Art.BG: 과업 배경(assets/bg) 위에 종이 구름이 흐른다. Art.ICON: 물건 그림(assets/ic).
   - Cut: 이야기 장면(assets/bt) + 영상(assets/vid, Seedance 2.0 Fast) + 내레이션(assets/vo) + 주인공 종이 인형.
   - Bgm: 장면마다 배경음악(assets/bgm, Lyria 3 Pro). Voice: 신의 대사와 내레이션(ElevenLabs·Gemini TTS).
   그림 파일만 바꾸면 그래픽을 갈아 끼울 수 있다. 프롬프트는 assets/prompts.md에 있다. */
const ASSET = 'assets/';

/* ---------- 종이 인형 ---------- */
const SIZE = { seolmundae: 1.6, samsin: 1.22, jacheongbi: 1.12, yeongdeung: 1.18, baekjudo: 1.14, boy: 1, girl: 1, kid1: .8, kid2: .8, kid3: .8, kid4: .72 };
const PORTRAIT = {};
const Rig = (() => {
  class Puppet {
    constructor(key, o = {}) {
      this.key = key; this.footFrac = 1; this.unitH = 1; this._f = 1;
      const el = document.createElement('div');
      el.className = 'rig pp' + (o.bust ? ' bust' : '') + (o.cls ? ' ' + o.cls : '');
      el.innerHTML = `<div class="pp-f"><div class="pp-b"><img src="${ASSET}sp/${key}.webp" alt="" draggable="false"></div></div>`;
      if (o.k && !o.bust) el.style.height = Math.round(188 * o.k * (SIZE[key] || 1)) + 'px';
      el.style.setProperty('--ph', (-Math.random() * 3).toFixed(2) + 's');
      this.el = el; this.facing = o.facing || 1;
      if (o.expr === 'happy') this.expr('happy', 900);
    }
    get walking() { return this.el.classList.contains('walk'); }
    set walking(v) { this.el.classList.toggle('walk', !!v); }
    get talking() { return this.el.classList.contains('talk'); }
    set talking(v) { this.el.classList.toggle('talk', !!v); }
    get facing() { return this._f; }
    set facing(v) { this._f = v < 0 ? -1 : 1; this.el.style.setProperty('--f', this._f); }
    pose(n) { this.el.classList.toggle('cheer', ['wave', 'v', 'vL', 'up'].includes(n)); return this; }
    expr(n, ms) {
      if (ms && ['happy', 'laugh', 'wow'].includes(n)) {
        const el = this.el; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
        clearTimeout(this._h); this._h = setTimeout(() => el.classList.remove('hop'), Math.max(700, ms));
      }
      return this;
    }
    look() { return this; }
    blink() { }
    destroy() { clearTimeout(this._h); this.el.remove(); }
  }
  return { create: (k, o) => new Puppet(k, o) };
})();

/* ---------- 배경·물건 ---------- */
const Art = (() => {
  const clouds = () => [[7, 1, -10, 62], [15, .7, -38, 80], [24, .85, -55, 96]]
    .map(([t, s, dl, d]) => `<i class="pcloud" style="top:${t}%;--s:${s};--dl:${dl}s;--d:${d}s"></i>`).join('');
  const BG = new Proxy({}, {
    get: (_, k) => () => `<div class="pbg"><img src="${ASSET}bg/${String(k)}.webp" alt=""></div><div class="pfx">${clouds()}</div>`
  });
  const NAME = {
    'flower:#f4f1ea': 'flower_white', 'flower:#f49ab8': 'flower_pink', 'flower:#e0464a': 'flower_red', 'flower:#6aa0e0': 'flower_blue',
    'seed:#f4f1ea': 'seed_rice', 'seed:#d9b46a': 'seed_barley', 'seed:#f2d34a': 'seed_millet', 'seed:#e9d29a': 'seed_bean', 'seed:#8a2a3a': 'seed_redbean', 'seed:#e8b84a': 'seed_millet'
  };
  const ICON = key => `<img class="ico" src="${ASSET}ic/${NAME[key] || String(key).split(':')[0]}.webp" alt="" draggable="false">`;
  return { BG, ICON };
})();

/* ---------- 배경음악 ---------- */
const Bgm = (() => {
  let cur = null, key = '', vol = .42, on = localStorage.getItem('tamna-sound') !== 'off';
  function fade(a, to, ms, done) {
    const from = a.volume, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); else done && done(); };
    requestAnimationFrame(step);
  }
  function start() {
    if (!on || !key || (cur && cur._k === key)) return;
    const old = cur;
    if (old) fade(old, 0, 700, () => old.pause());
    const a = new Audio(`${ASSET}bgm/${key}.mp3`); a._k = key; a.loop = true; a.volume = 0; cur = a;
    a.play().then(() => fade(a, vol, 1200)).catch(() => { if (cur === a) cur = null; });
  }
  function play(k) { key = k; start(); }
  function duck(d) { vol = d ? .16 : .42; if (cur) fade(cur, on ? vol : 0, 500); }
  function toggle() {
    on = !on; localStorage.setItem('tamna-sound', on ? 'on' : 'off');
    if (on) start(); else if (cur) { const a = cur; cur = null; fade(a, 0, 400, () => a.pause()); }
    Voice.stop(); return on;
  }
  // 브라우저는 사용자가 한 번 누른 뒤에야 소리를 내 준다
  document.addEventListener('pointerdown', () => { if (on && !cur) start(); }, { passive: true });
  return { play, duck, toggle, get on() { return on; } };
})();

/* ---------- 목소리 ---------- */
const Voice = (() => {
  let a = null;
  function play(name) {
    stop(); if (!Bgm.on || !name) return null;
    a = new Audio(`${ASSET}vo/${name}.mp3`); a.volume = .95; a.play().catch(() => { });
    return a;
  }
  function stop() { if (a) { a.pause(); a = null; } }
  return { play, stop };
})();

/* ---------- 이야기 장면 ---------- */
const VIDS = new Set(['seolmundae_a1_1', 'seolmundae_a2_2', 'seolmundae_f_1', 'jacheongbi_a1_2', 'jacheongbi_a2_2', 'jacheongbi_f_0', 'samsin_a1_0', 'samsin_a2_1', 'samsin_f_1', 'yeongdeung_a1_0', 'yeongdeung_a2_1', 'yeongdeung_f_1', 'baekjudo_a1_2', 'baekjudo_a2_1', 'baekjudo_f_0']);
const Cut = (() => {
  'use strict';
  const stageEl = document.getElementById('stage'), dotsEl = document.getElementById('animDots');
  let beats = [], idx = 0, ctx = null, resolve = null, cur = null;

  function play(list, c) {
    beats = list; ctx = c; idx = 0;
    stageEl.innerHTML = ''; dotsEl.innerHTML = list.map(() => '<i></i>').join('');
    Bgm.play('bgm_story'); Bgm.duck(true);
    return new Promise(res => { resolve = res; draw(); });
  }
  function retire(sc) {
    if (!sc) return;
    clearTimeout(sc.timer); sc.el.classList.remove('on');
    const v = sc.el.querySelector('video'); if (v) v.pause();
    setTimeout(() => { sc.hero && sc.hero.destroy(); sc.el.remove(); }, 750);
  }
  function draw() {
    retire(cur); Voice.stop();
    const b = beats[idx], img = `${ASSET}bt/${b.k}.webp`;
    const el = document.createElement('div'); el.className = 'cs';
    el.innerHTML = `<div class="cs-cam kb${idx % 3}"><img class="cs-img" src="${img}" alt="">${b.vid ? `<video class="cs-vid" muted playsinline preload="auto" poster="${img}" src="${ASSET}vid/${b.k}.mp4"></video>` : ''}</div>
      <div class="cs-grain"></div><div class="cs-hero ${b.act}"></div><p class="cap">${esc(ctx.fill(b.cap))}</p>`;
    stageEl.appendChild(el);
    const sc = { el, timer: 0, hero: Rig.create(ctx.hero, { cls: 'fill' }) };
    sc.hero.pose(b.act === 'cheer' ? 'wave' : 'idle');
    el.querySelector('.cs-hero').appendChild(sc.hero.el);
    cur = sc;
    const v = el.querySelector('video');
    if (v) { v.addEventListener('canplay', () => { v.classList.add('on'); v.play().catch(() => { }); }, { once: true }); v.addEventListener('ended', () => v.classList.add('end')); }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    [...dotsEl.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    // 내레이션 길이에 맞춰 넘어간다 (최소 6.5초)
    const set = s => { clearTimeout(sc.timer); sc.timer = setTimeout(next, s * 1000); };
    set(8);
    const a = Voice.play('bt_' + b.k);
    if (a) a.addEventListener('loadedmetadata', () => { if (cur === sc && isFinite(a.duration)) set(Math.max(6.5, a.duration + 1.6)); }, { once: true });
  }
  function next() { if (!resolve) return; idx++; if (idx >= beats.length) end(); else draw(); }
  function end() { const r = resolve; resolve = null; Voice.stop(); Bgm.duck(false); retire(cur); cur = null; r && r(); }
  stageEl.addEventListener('click', () => { if (ctx && ctx.tap) ctx.tap(); next(); });
  document.getElementById('btnSkip').addEventListener('click', e => { e.stopPropagation(); end(); });
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return { play };
})();

/* 장면 자막: 자막 속 {닉}은 닉네임으로 바뀐다. act는 주인공 인형의 몸짓(cheer: 폴짝폴짝) */
const CUTS = (() => {
  const C = {
    seolmundae: {
      a1: ['{닉}{가} 모아 온 흙을 설문대할망이 치마폭에 가득 담았다.', '할망이 치마폭의 흙을 쏟자 땅이 불끈 솟아 한라산이 되었다. {닉}{은} 눈이 휘둥그레졌다.', '치마 구멍으로 흙덩이가 톡톡 떨어질 때마다 오름이 하나씩 생겨났다. {닉}도 신이 나서 뛰어다녔다.'],
      a2: ['섬 사람들이 집집마다 명주를 모았다. {닉}도 마을을 돌며 명주를 날랐다.', '모두 세어 보니 아흔아홉 동. 한 동이 모자랐다. {닉}{와} 할망은 아쉬워했다.', '바다 위로 놓이던 다리가 스르르 사라졌다. {닉}{은} 멀어지는 다리를 바라보았다.'],
      f: ['할망은 한라산에 걸터앉아 자신이 빚은 제주를 내려다보았다. {닉}도 곁에 앉았다.', '"{닉아}, 고맙다. 네 덕분에 오름이 360개가 넘게 생겼구나." 할망이 활짝 웃었다.', '{닉}{와} 설문대할망의 이야기, 끝.']
    },
    jacheongbi: {
      a1: ['자청비와 {닉}{은} 환생꽃 네 송이를 들고 쓰러진 정수남에게 달려갔다.', '뼈살이꽃, 살살이꽃, 피살이꽃… 꽃을 댈 때마다 따스한 빛이 퍼졌다. {닉}{은} 숨을 죽였다.', '마지막 숨살이꽃을 대자 정수남이 눈을 번쩍 뜨고 일어났다! {닉}{와} 자청비는 손뼉을 쳤다.'],
      a2: ['자청비가 오곡 씨앗을 안고 하늘에서 사뿐히 내려왔다. {닉}{은} 두 팔을 벌려 맞이했다.', '{닉}{와} 자청비는 돌담 밭마다 씨앗을 고루 뿌렸다.', '씨앗이 닿은 곳마다 싹이 돋더니 물결처럼 자라 올랐다. {닉}{은} 탄성을 질렀다.'],
      f: ['자청비는 농사를 다스리는 신, 세경신이 되었다. {닉}{은} 황금 들판에서 자청비를 올려다보았다.', '문도령은 상세경, 자청비는 중세경, 정수남은 하세경이 되었다고 전한다. {닉}도 고개를 끄덕였다.', '{닉}{와} 자청비의 이야기, 끝.']
    },
    samsin: {
      a1: ['땅속 구멍에서 고을나, 양을나, 부을나 세 신인이 솟아올랐다. {닉}{은} 깜짝 놀랐다.', '바다에서 커다란 나무 상자가 떠밀려 왔다. {닉}{와} 세 신인이 상자를 열었다.', '상자 안에서 벽랑국 세 공주와 송아지, 망아지, 오곡 씨앗이 나왔다! {닉}{은} 손뼉을 쳤다.'],
      a2: ['세 신인이 언덕에 올라 차례로 활시위를 당겼다. {닉}{은} 숨을 죽이고 지켜보았다.', '화살이 날아가 꽂힌 곳마다 마을이 하나씩 생겨났다. {닉}{은} 화살을 따라 달렸다.', '첫째 땅, 둘째 땅, 셋째 땅. 일도·이도·삼도라는 이름이 여기서 왔다고 전한다. {닉}{은} 화살이 박혔던 돌, 삼사석을 만져 보았다.'],
      f: ['세 신인과 세 공주는 씨앗을 뿌리고 소와 말을 길렀다. {닉}도 송아지 등을 쓰다듬었다.', '이렇게 탐라국이 열렸다. 해가 지자 마을마다 불빛이 하나둘 켜졌다. {닉}{은} 그 빛을 오래 바라보았다.', '{닉}{와} 세 신인의 이야기, 끝.']
    },
    yeongdeung: {
      a1: ['음력 2월, 영등할망이 바람을 타고 날아왔다. {닉}의 머리카락도 바람에 휘날렸다.', '할망이 바다 위에 씨를 훌훌 뿌렸다. {닉}도 한 줌 함께 뿌렸다.', '물속에서 소라와 전복이 자라고 미역이 춤추듯 솟아올랐다. {닉}{은} 눈을 반짝였다.'],
      a2: ['칠머리당에 {닉}{가} 모아 온 제물로 굿상이 차려졌다.', '깃발이 펄럭이고 북소리가 울리며 영등굿이 열렸다. {닉}도 장단에 맞춰 어깨를 들썩였다.', '짚으로 엮은 작은 배를 바다에 띄우자 바람이 배를 먼바다로 데려갔다. {닉}{은} 손을 흔들었다.'],
      f: ['떠날 날, 영등할망이 {닉}에게 다가와 머리를 쓰다듬었다.', '할망은 바람을 타고 우도를 지나 바다 너머로 떠났다. {닉}{은} 힘껏 손을 흔들었다.', '내년 봄 바람이 불면 할망은 또 온다. {닉}{와} 영등할망의 이야기, 끝.']
    },
    baekjudo: {
      a1: ['백주또가 {닉}{가} 모아 온 오색 천을 들고 길을 나섰다.', '백주또는 마을 당을 하나씩 찾아가 당나무에 표식을 묶었다. {닉}도 함께 걸었다.', '표식이 묶인 당나무마다 은은한 빛이 감돌았다. {닉}{은} 신기해서 나무를 올려다보았다.'],
      a2: ['백주또가 아이들을 불러 모았다. {닉}{가} 데려온 아이들이 어머니 곁에 섰다.', '빛줄기가 마을 당마다 길을 내자, 아이들이 그 빛을 따라 날아갔다. {닉}{은} 손을 흔들어 배웅했다.', '아이들은 저마다 마을 당에 자리를 잡고 마을을 지키는 신이 되었다. {닉}도 고개 숙여 인사했다.'],
      f: ['밤이 되자 제주 곳곳의 당에 하나둘 불이 켜졌다. {닉}{은} 숨을 삼켰다.', '백주또는 송당에 남아 아이들이 지키는 마을들을 내려다보며 미소 지었다. {닉}도 따라 웃었다.', '그래서 백주또는 당신들의 어머니로 불린다. {닉}{와} 백주또의 이야기, 끝.']
    }
  };
  const CHEER = /!|손뼉|뛰어|흔들|탄성|맞이|들썩|따라 웃|달렸|끝\./;
  const out = {};
  for (const [g, parts] of Object.entries(C)) {
    const mk = p => parts[p].map((cap, i) => { const k = `${g}_${p}_${i}`; return { k, cap, vid: VIDS.has(k), act: CHEER.test(cap) ? 'cheer' : 'idle' }; });
    out[g] = { anim1: mk('a1'), anim2: mk('a2'), final: mk('f') };
  }
  return out;
})();

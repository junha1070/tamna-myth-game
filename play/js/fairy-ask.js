/* 감귤 요정에게 물어보기 — 로컬 AI 테스트 서버 전용 (tools/ai-test-server.ps1)
   window.FairyAsk = { available(), open(ctx) }
   ctx = { godId, godName, taskTitle, mod, todo, place } */
(function () {
  'use strict';
  var DEFAULT_ENDPOINT = 'http://127.0.0.1:8787/api/hint';
  var OFF_MSG = '테스트 서버가 꺼져 있어요. tools\\AI테스트서버_실행.cmd 를 먼저 켜 주세요.';
  var CHIPS = ['뭘 해야 해?', '자꾸 실패해', '요령 알려줘'];

  function aiParam() {
    try { return new URLSearchParams(location.search).get('ai'); } catch (e) { return null; }
  }
  function endpoint() { return aiParam() || DEFAULT_ENDPOINT; }
  function available() {
    var h = location.hostname;
    return h === '127.0.0.1' || h === 'localhost' || !!aiParam();
  }

  var panel = null, els = {}, ctx = {}, busy = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function build() {
    panel = el('div', 'fairy-ask');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '감귤 요정에게 물어보기');
    var head = el('div', 'fairy-ask__head');
    head.appendChild(el('div', 'fairy-ask__title', '🍊 감귤 요정에게 물어보기'));
    var close = el('button', 'fairy-ask__close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', '닫기');
    close.addEventListener('click', hide);
    head.appendChild(close);
    panel.appendChild(head);

    els.task = el('div', 'fairy-ask__task');
    panel.appendChild(els.task);

    var chips = el('div', 'fairy-ask__chips');
    CHIPS.forEach(function (c) {
      var b = el('button', 'fairy-ask__chip', c);
      b.type = 'button';
      b.addEventListener('click', function () { els.input.value = c; send(); });
      chips.appendChild(b);
    });
    panel.appendChild(chips);

    var row = el('div', 'fairy-ask__row');
    els.input = el('input', 'fairy-ask__input');
    els.input.type = 'text';
    els.input.maxLength = 200;
    els.input.placeholder = '어떻게 해야 할지 물어봐!';
    els.send = el('button', 'fairy-ask__send', '보내기');
    els.send.type = 'button';
    els.send.addEventListener('click', send);
    row.appendChild(els.input);
    row.appendChild(els.send);
    panel.appendChild(row);

    els.answer = el('div', 'fairy-ask__answer');
    els.answer.setAttribute('aria-live', 'polite');
    els.source = el('div', 'fairy-ask__source');
    panel.appendChild(els.answer);
    panel.appendChild(els.source);

    // 패널 안의 키 입력이 게임 단축키로 새지 않게
    ['keydown', 'keyup', 'keypress'].forEach(function (t) {
      panel.addEventListener(t, function (e) {
        e.stopPropagation();
        if (t === 'keydown' && e.key === 'Escape') hide();
        if (t === 'keydown' && e.key === 'Enter' && e.target === els.input && !e.isComposing) {
          e.preventDefault(); send();
        }
      });
    });
    ['pointerdown', 'touchstart', 'mousedown', 'click'].forEach(function (t) {
      panel.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });

    (document.getElementById('app') || document.body).appendChild(panel);
  }

  function setAnswer(text, cls) {
    els.answer.textContent = text || '';
    els.answer.className = 'fairy-ask__answer' + (cls ? ' ' + cls : '');
  }

  function send() {
    if (busy) return;
    var q = els.input.value.trim() || '뭘 해야 해?';
    busy = true;
    els.send.disabled = true;
    els.source.textContent = '';
    setAnswer('생각 중…', 'is-loading');
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
    var payload = {
      godId: ctx.godId || '', godName: ctx.godName || '', taskTitle: ctx.taskTitle || '',
      mod: ctx.mod || '', todo: ctx.todo || '', place: ctx.place || '', question: q
    };
    fetch(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      if (!d || !d.ok || !d.answer) throw new Error('bad answer');
      setAnswer(d.answer);
      els.source.textContent = d.source === 'claude' ? 'Claude' : '테스트 서버';
    }).catch(function () {
      setAnswer(OFF_MSG, 'is-error');
    }).then(function () {
      clearTimeout(timer);
      busy = false;
      els.send.disabled = false;
    });
  }

  function open(c) {
    ctx = c || {};
    if (!panel) build();
    els.task.textContent = [ctx.godName, ctx.taskTitle].filter(Boolean).join(' · ');
    els.input.value = '';
    setAnswer('궁금한 걸 물어봐! 요정이 요령을 알려 줄게.', 'is-hint');
    els.source.textContent = '';
    panel.classList.add('is-open');
    setTimeout(function () { try { els.input.focus(); } catch (e) {} }, 30);
  }

  function hide() { if (panel) panel.classList.remove('is-open'); }

  window.FairyAsk = { available: available, open: open, close: hide };
})();

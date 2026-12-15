/**
 * 구글 폼 자동 입력기 - 콘텐츠 스크립트
 *
 * 구글 폼 "편집" 화면(docs.google.com/forms/d/.../edit)에서 실행되며,
 * 팝업이 넘겨 준 설문 데이터대로 질문을 하나씩 만들어 입력한다.
 * (구글 폼 화면 구조에 기대는 방식이라, 구글이 화면을 바꾸면 고쳐야 할 수 있다.)
 */
(function () {
  'use strict';
  if (window.__jejuFormFiller) return;

  // ---------- 화면 문구 (한국어 화면 기준, 영어는 보조) ----------
  var T = {
    typeBox: ['질문 유형', 'Question type'],
    required: ['필수', 'Required'],
    optionValue: ['옵션 값', 'Option value'],
    optionAdd: ['옵션 추가', 'Add option'],
    addQuestion: ['질문 추가', 'Add question']
  };
  var TYPE_NAMES = {
    single: ['객관식 질문', 'Multiple choice'],
    multi: ['체크박스', 'Checkboxes'],
    text: ['장문형', 'Paragraph']
  };
  var EDITABLE = 'div[role="textbox"][contenteditable="true"]';

  var cancelled = false;

  // ---------- 공용 도구 ----------
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function isVisible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    var s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  }

  async function waitFor(fn, timeout, label) {
    var end = Date.now() + (timeout || 5000);
    while (Date.now() < end) {
      if (cancelled) throw new Error('사용자가 중지했습니다.');
      var v = fn();
      if (v) return v;
      await sleep(80);
    }
    throw new Error('화면에서 찾지 못했습니다: ' + (label || ''));
  }

  function byAria(root, names, selector) {
    return Array.prototype.filter.call(root.querySelectorAll((selector || '') + '[aria-label]'), function (e) {
      return names.indexOf(e.getAttribute('aria-label')) >= 0;
    });
  }

  // 마우스로 누른 것처럼 이벤트를 보낸다.
  function realClick(el) {
    var r = el.getBoundingClientRect();
    var base = { bubbles: true, cancelable: true, view: window, button: 0,
                 clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (t) {
      var Ctor = t.indexOf('pointer') === 0 ? PointerEvent : MouseEvent;
      el.dispatchEvent(new Ctor(t, base));
    });
  }

  function pressEnter(el) {
    ['keydown', 'keypress', 'keyup'].forEach(function (type) {
      el.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    });
  }

  // 입력칸(input)이나 편집 가능한 div에 글자를 넣는다. 구글 폼이 변경을 알아채도록 실제 입력과 같은 방식을 쓴다.
  function setText(el, text) {
    el.focus();
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.select();
    } else {
      document.execCommand('selectAll', false, null);
    }
    var ok = document.execCommand('insertText', false, text);
    var now = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? el.value : el.innerText;
    if (!ok || now.trim() !== text.trim()) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        var proto = el.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, text);
      } else {
        el.textContent = text;
      }
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
  }

  function textOf(el) {
    return (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? el.value : el.innerText || '').trim();
  }

  // ---------- 질문 카드 찾기 ----------
  // "질문 유형" 선택 상자가 있는 카드 = 지금 열려 있는(편집 중인) 질문
  function openCards() {
    // 접힌 질문에도 숨은 "질문 유형" 상자가 있으므로, 화면에 보이는 것(= 편집 중인 카드)만 쓴다.
    return byAria(document, T.typeBox, '[role="listbox"]').filter(isVisible).map(function (lb) {
      // 제목칸·선택지·"필수" 스위치를 모두 품은 가장 가까운 상위 요소 = 질문 카드 전체
      var c = lb;
      while (c && !(c.querySelector(EDITABLE) && byAria(c, T.required, '[role="checkbox"]').length)) c = c.parentElement;
      return c ? { lb: lb, card: c, title: c.querySelector(EDITABLE) } : null;
    }).filter(Boolean);
  }

  function emptyOpenCard() {
    return openCards().filter(function (x) {
      var t = textOf(x.title);
      return !t || t === '제목 없는 질문' || t === 'Untitled Question';
    })[0] || null;
  }

  function cardByTitle(title) {
    return openCards().filter(function (x) { return textOf(x.title) === title.trim(); })[0] || null;
  }

  async function getCard(title) {
    return waitFor(function () { return cardByTitle(title); }, 5000, '질문 카드 "' + title + '"');
  }

  // ---------- 단계별 동작 ----------
  async function addQuestion() {
    var btns = byAria(document, T.addQuestion, '[role="button"], button');
    var btn = btns.filter(isVisible)[0] || btns[0];
    if (!btn) throw new Error('"질문 추가" 버튼을 찾지 못했습니다. 구글 폼 편집 화면이 맞는지 확인하세요.');
    realClick(btn);
    return waitFor(emptyOpenCard, 5000, '새 질문 카드');
  }

  async function setType(title, kind) {
    var names = TYPE_NAMES[kind];
    function selectedType() {
      var c = cardByTitle(title);
      if (!c) return '';
      var s = Array.prototype.filter.call(c.lb.querySelectorAll('[role="option"]'), function (o) {
        return o.getAttribute('aria-selected') === 'true';
      })[0];
      return s ? (s.innerText || '').trim() : '';
    }
    // 메뉴(선택 목록)는 "질문 유형" 상자 안에 있다. 닫혀 있을 때는 현재 선택된 항목 1개만 보인다.
    function visibleChoices() {
      var c = cardByTitle(title);
      return c ? Array.prototype.filter.call(c.lb.querySelectorAll('[role="option"]'), isVisible) : [];
    }
    function visibleChoice() {
      return visibleChoices().filter(function (o) { return names.indexOf((o.innerText || '').trim()) >= 0; })[0];
    }
    // 제목에 "(최대 2개)" 같은 말이 있으면 구글 폼이 유형을 스스로 바꾸기도 하므로, 이미 맞으면 건너뛴다.
    await sleep(300);
    if (names.indexOf(selectedType()) >= 0) return;

    for (var attempt = 0; attempt < 4; attempt++) {
      var c = await getCard(title);
      var shown = visibleChoices();
      if (shown.length <= 1) {            // 메뉴가 닫혀 있음 → 현재 선택 항목을 눌러 연다
        realClick(shown[0] || c.lb);
        await sleep(600);
      }
      var opt = visibleChoice();
      if (opt) {
        realClick(opt);
        await sleep(500);
        if (names.indexOf(selectedType()) >= 0) return;
      }
      await sleep(300);
    }
    throw new Error('질문 유형을 "' + names[0] + '"(으)로 바꾸지 못했습니다.');
  }

  async function fillOptions(title, options) {
    function optionInputs() {
      var cc = cardByTitle(title);
      return cc ? Array.prototype.slice.call(cc.card.querySelectorAll('input[aria-label]')).filter(function (i) {
        return T.optionValue.indexOf(i.getAttribute('aria-label')) >= 0;
      }) : [];
    }
    await getCard(title);

    // 새 질문에는 기본 선택지 1개("옵션 1")가 있다.
    // 1번째 칸에 쓰고, 그 칸에서 Enter 를 누르면 다음 칸이 생기며 포커스가 옮겨 간다 → 거기에 또 쓴다.
    // ("옵션 추가" 칸을 누르는 방식은 앞서 쓴 값이 사라져서 쓰지 않는다.)
    var first = optionInputs()[0];
    if (!first) throw new Error('선택지 입력칸을 찾지 못했습니다.');
    realClick(first);
    setText(first, options[0]);
    await sleep(200);

    for (var k = 1; k < options.length; k++) {
      var next = null;
      // 가끔 Enter 가 먹히지 않으므로 몇 번 다시 시도한다.
      for (var attempt = 0; attempt < 4 && !next; attempt++) {
        var cur = document.activeElement;
        var ins0 = optionInputs();
        if (!cur || cur.tagName !== 'INPUT' || ins0.indexOf(cur) < 0) cur = ins0[Math.min(k - 1, ins0.length - 1)];
        if (!cur) throw new Error('선택지 입력칸을 찾지 못했습니다.');
        if (ins0.length > k) {
          next = ins0[k];                  // 이미 다음 칸이 만들어져 있으면 그 칸을 쓴다
          realClick(next);
        } else {
          cur.focus();
          pressEnter(cur);
          var until = Date.now() + 1500;
          while (Date.now() < until && !next) {
            await sleep(80);
            var a = document.activeElement, ins = optionInputs();
            if (a && a.tagName === 'INPUT' && ins.indexOf(a) === k) next = a;
          }
        }
      }
      if (!next) throw new Error('다음 선택지 칸을 만들지 못했습니다. (' + (k + 1) + '번째 선택지)');
      setText(next, options[k]);
      await sleep(200);
    }

    // 쓰지 않은 남는 칸(기본값 "옵션 2" 등)이 있으면 지운다.
    var left = optionInputs();
    for (var j = left.length - 1; j >= options.length; j--) {
      var row = left[j].closest('[role="listitem"]');
      var del = row && Array.prototype.filter.call(row.querySelectorAll('[role="button"], button'), function (b) {
        return ['옵션 삭제', 'Remove option', 'Delete option'].indexOf(b.getAttribute('aria-label')) >= 0;
      })[0];
      if (del) { realClick(del); await sleep(200); }
    }
  }

  async function setRequired(title, want) {
    var c = await getCard(title);
    var box = byAria(c.card, T.required, '[role="checkbox"]')[0];
    if (!box) return;
    var now = box.getAttribute('aria-checked') === 'true';
    if (now !== want) { realClick(box); await sleep(200); }
  }

  function readOptions(title) {
    var c = cardByTitle(title);
    if (!c) return null;
    return Array.prototype.filter.call(c.card.querySelectorAll('input[aria-label]'), function (i) {
      return T.optionValue.indexOf(i.getAttribute('aria-label')) >= 0;
    }).map(function (i) { return i.value; });
  }

  // ---------- 메인 ----------
  /**
   * data: { title, description, questions: [{title, type, options, required}] }
   * opts: { setHeader: bool, startOffsetMs }
   */
  async function fill(data, opts, onProgress) {
    opts = opts || {};
    cancelled = false;
    var report = function (p) { try { onProgress && onProgress(p); } catch (e) { /* 무시 */ } };
    var results = [];
    var total = data.questions.length;

    if (opts.setHeader !== false && (data.title || data.description)) {
      var all = Array.prototype.slice.call(document.querySelectorAll(EDITABLE));
      var titleBox = all[0], descBox = all[1];
      // 사람이 칸을 누른 것처럼 먼저 눌러야 구글 폼이 입력을 받는다
      if (data.title && titleBox) { titleBox.scrollIntoView({ block: 'center' }); realClick(titleBox); setText(titleBox, data.title); await sleep(250); }
      if (data.description && descBox) { descBox.scrollIntoView({ block: 'center' }); realClick(descBox); await sleep(150); setText(descBox, data.description); await sleep(250); }
    }

    for (var i = 0; i < total; i++) {
      var q = data.questions[i];
      var res = { no: i + 1, title: q.title, ok: false, note: '' };
      try {
        report({ index: i, total: total, title: q.title, stage: '질문 만드는 중' });

        // 1) 질문 카드 준비: 비어 있는 질문이 있으면 그것을 쓰고, 없으면 새로 추가
        var card = emptyOpenCard();
        if (!card) card = await addQuestion();

        // 2) 제목 입력 (구글 폼이 제목을 보고 유형을 멋대로 바꾸기도 해서, 잠시 기다린 뒤 유형을 직접 지정한다)
        setText(card.title, q.title);
        await sleep(900);

        // 3) 질문 유형 지정
        report({ index: i, total: total, title: q.title, stage: '질문 유형 지정' });
        await setType(q.title, q.type);

        // 4) 선택지 입력
        if (q.type !== 'text' && q.options && q.options.length) {
          report({ index: i, total: total, title: q.title, stage: '선택지 입력' });
          await fillOptions(q.title, q.options);
        }

        // 5) 필수 여부
        await setRequired(q.title, !!q.required);

        // 6) 확인: 선택지 개수가 맞는지
        if (q.type !== 'text') {
          var got = readOptions(q.title) || [];
          if (got.length !== q.options.length) {
            res.note = '선택지 ' + q.options.length + '개 중 ' + got.length + '개만 입력됨';
            results.push(res);
            continue;
          }
        }
        res.ok = true;
      } catch (e) {
        res.note = e && e.message ? e.message : String(e);
        results.push(res);
        if (cancelled) break;
        continue;
      }
      results.push(res);
    }

    var okCount = results.filter(function (r) { return r.ok; }).length;
    var summary = { total: total, ok: okCount, failed: total - okCount, results: results, cancelled: cancelled };
    report({ done: true, summary: summary });
    return summary;
  }

  window.__jejuFormFiller = { fill: fill, _debug: { openCards: openCards, emptyOpenCard: emptyOpenCard, setText: setText, realClick: realClick } };

  // ---------- 팝업과 통신 ----------
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
      if (!msg || msg.target !== 'form-filler') return;
      if (msg.type === 'ping') {
        sendResponse({ ok: true });
        return;
      }
      if (msg.type === 'cancel') {
        cancelled = true;
        sendResponse({ ok: true });
        return;
      }
      if (msg.type === 'fill') {
        sendResponse({ started: true });
        fill(msg.data, msg.opts, function (p) {
          chrome.runtime.sendMessage({ target: 'popup', type: 'progress', payload: p }, function () { void chrome.runtime.lastError; });
        });
        return;
      }
    });
  }
})();

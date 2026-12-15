(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var FORM_EDIT_RE = /^https:\/\/docs\.google\.com\/forms\/(u\/\d+\/)?d\/[^/]+\/edit/;

  var state = { tab: null, markdown: '', data: null, running: false };

  // ---------- 현재 탭이 구글 폼 편집 화면인지 ----------
  function checkTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs && tabs[0];
      state.tab = tab || null;
      var box = $('tabStatus');
      if (tab && tab.url && FORM_EDIT_RE.test(tab.url)) {
        box.className = 'status ok';
        box.textContent = '구글 폼 편집 화면이 열려 있습니다.';
      } else {
        box.className = 'status bad';
        box.textContent = '구글 폼 "편집" 화면을 열어 둔 탭에서 눌러 주세요. (주소가 docs.google.com/forms/d/…/edit)';
      }
      refreshStart();
    });
  }

  function tabOk() { return !!(state.tab && state.tab.url && FORM_EDIT_RE.test(state.tab.url)); }
  function refreshStart() { $('start').disabled = !(tabOk() && state.data && state.data.questions.length && !state.running); }

  // ---------- 파일 읽기와 미리보기 ----------
  function parseNow() {
    if (!state.markdown) return;   // 엑셀은 이미 읽어 둔 state.data 를 그대로 쓴다
    state.data = SurveyParser.parse(state.markdown, { requiredText: $('optTextReq').checked });
    renderPreview();
  }

  function showError(msg) {
    state.data = null;
    $('preview').hidden = true;
    var box = $('result');
    box.hidden = false;
    box.className = '';
    box.textContent = msg;
    refreshStart();
  }

  function renderPreview() {
    var d = state.data;
    $('preview').hidden = false;
    $('pvTitle').textContent = d.title || '(제목 없음)';
    $('pvCount').textContent = '질문 ' + d.questions.length + '개';
    var ul = $('pvList');
    ul.textContent = '';
    var label = { single: '객관식', multi: '체크박스', text: '주관식' };
    d.questions.forEach(function (q) {
      var li = document.createElement('li');
      li.textContent = q.title;
      var tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = '[' + label[q.type] + (q.options.length ? ' · 선택지 ' + q.options.length : '') + (q.required ? ' · 필수' : '') + ']';
      li.appendChild(tag);
      ul.appendChild(li);
    });
    var warn = $('pvWarn');
    if (d.warnings.length) { warn.hidden = false; warn.textContent = d.warnings.join(' / '); } else { warn.hidden = true; }
    refreshStart();
  }

  function readFile(file) {
    if (!file) return;
    $('dropText').textContent = file.name;
    $('result').hidden = true;
    $('progress').hidden = true;
    var reader = new FileReader();
    reader.onerror = function () { showError('파일을 읽지 못했습니다.'); };

    if (/\.xlsx$/i.test(file.name)) {
      $('optTextReqWrap').hidden = true;      // 엑셀은 "필수" 열로 정하므로 이 옵션이 필요 없다
      reader.onload = function () {
        state.markdown = '';
        SurveyXlsx.toSurvey(reader.result).then(function (d) {
          state.data = d;
          renderPreview();
        }).catch(function (e) {
          showError('엑셀을 읽지 못했습니다: ' + e.message + ' (엑셀 양식을 내려받아 그 파일에 작성했는지 확인하세요)');
        });
      };
      reader.readAsArrayBuffer(file);
    } else {
      $('optTextReqWrap').hidden = false;
      reader.onload = function () {
        state.markdown = String(reader.result || '');
        parseNow();
      };
      reader.readAsText(file, 'utf-8');
    }
  }

  // ---------- 엑셀 양식 내려받기 ----------
  $('tpl').addEventListener('click', function () {
    var url = URL.createObjectURL(SurveyXlsx.buildTemplate());
    var a = document.createElement('a');
    a.href = url;
    a.download = '설문지_양식.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  });

  // 버전 표시 (manifest.json 의 version)
  try { $('ver').textContent = '버전 ' + chrome.runtime.getManifest().version; } catch (e) { /* 확장 프로그램 밖에서 열었을 때 */ }

  $('file').addEventListener('change', function (e) { readFile(e.target.files[0]); });
  $('optTextReq').addEventListener('change', parseNow);
  var drop = $('drop');
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop', function (e) { readFile(e.dataTransfer.files[0]); });

  // ---------- 폼 탭과 통신 ----------
  function sendToTab(msg) {
    return new Promise(function (resolve, reject) {
      chrome.tabs.sendMessage(state.tab.id, Object.assign({ target: 'form-filler' }, msg), function (res) {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(res);
      });
    });
  }

  // 확장 프로그램을 설치하기 전부터 열려 있던 탭에는 입력 스크립트가 없으므로, 없으면 넣어 준다.
  async function ensureContentScript() {
    try { await sendToTab({ type: 'ping' }); return; } catch (e) { /* 아래에서 주입 */ }
    await chrome.scripting.executeScript({ target: { tabId: state.tab.id }, files: ['content.js'] });
    await sendToTab({ type: 'ping' });
  }

  function setRunning(on) {
    state.running = on;
    $('cancel').hidden = !on;
    $('start').hidden = on;
    refreshStart();
  }

  function showProgress(p) {
    $('progress').hidden = false;
    var done = p.index + (p.stage === '선택지 입력' ? 0.6 : 0.2);
    $('barFill').style.width = Math.min(100, Math.round(done / p.total * 100)) + '%';
    $('progText').textContent = (p.index + 1) + ' / ' + p.total + ' · ' + p.stage + ' · ' + p.title;
  }

  function showResult(s) {
    setRunning(false);
    $('barFill').style.width = '100%';
    var box = $('result');
    box.hidden = false;
    box.className = s.failed ? '' : 'ok';
    box.textContent = '';
    var head = document.createElement('b');
    head.textContent = s.cancelled ? '중지했습니다. ' : '';
    head.textContent += '질문 ' + s.total + '개 중 ' + s.ok + '개 입력 완료' + (s.failed ? ', ' + s.failed + '개 확인 필요' : '!');
    box.appendChild(head);
    if (s.failed) {
      var ul = document.createElement('ul');
      s.results.filter(function (r) { return !r.ok; }).forEach(function (r) {
        var li = document.createElement('li');
        li.textContent = 'Q' + r.no + ': ' + r.note;
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
  }

  chrome.runtime.onMessage.addListener(function (msg) {
    if (!msg || msg.target !== 'popup' || msg.type !== 'progress') return;
    var p = msg.payload;
    if (p.done) showResult(p.summary); else showProgress(p);
  });

  $('start').addEventListener('click', async function () {
    if (!tabOk() || !state.data) return;
    $('result').hidden = true;
    setRunning(true);
    try {
      await ensureContentScript();
      var data = { title: state.data.title, description: state.data.description, questions: state.data.questions };
      await sendToTab({ type: 'fill', data: data, opts: { setHeader: $('optHeader').checked } });
    } catch (e) {
      setRunning(false);
      var box = $('result');
      box.hidden = false;
      box.className = '';
      box.textContent = '시작하지 못했습니다: ' + e.message + ' (폼 탭을 새로고침한 뒤 다시 시도해 보세요)';
    }
  });

  $('cancel').addEventListener('click', function () { sendToTab({ type: 'cancel' }).catch(function () {}); });

  checkTab();
})();

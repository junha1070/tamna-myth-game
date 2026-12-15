/**
 * 설문지 마크다운(.md) → 구글 폼 입력용 데이터로 바꾸는 파서
 *
 * 인식하는 형식 (docs/설문지.md 와 같은 모양):
 *   # 설문 제목                      → 폼 제목
 *   (제목 다음 첫 문단)               → 폼 설명
 *   ## 구역 이름                      → 무시 (구역 제목일 뿐)
 *   **Q1. 질문 제목**  (또는 Q1. 질문 제목 / 1. 질문 제목)
 *   - ① 선택지                       → 선택지 (①, 1., 1) 같은 번호표는 자동 제거)
 *   선택지가 없는 질문                 → 장문형(주관식)
 *
 * 질문 유형 판단:
 *   선택지 없음                                  → text (장문형)
 *   제목에 "복수 선택", "최대 N개", "모두", "중복" → multi (체크박스)
 *   그 밖의 선택지 있는 질문                       → single (객관식)
 */
(function (root) {
  'use strict';

  var CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
  var QUESTION_RE = /^\s*(?:\*\*|__)?\s*(Q?\s*\d+\s*[.)]\s*.+?)\s*(?:\*\*|__)?\s*$/i;
  var OPTION_RE = /^\s*[-*+]\s+(.+?)\s*$/;
  var MULTI_HINT = /복수\s*선택|최대\s*\d+\s*개|\d+\s*개\s*까지|모두\s*(선택|고르)|중복\s*(선택|가능)/;

  function stripMarkdown(s) {
    return s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1').replace(/`(.+?)`/g, '$1').trim();
  }

  // 선택지 앞의 번호표(①, 1., 1), (1) 등)를 떼어 낸다.
  function cleanOption(s) {
    s = stripMarkdown(s);
    s = s.replace(new RegExp('^[' + CIRCLED + ']\\s*'), '');
    s = s.replace(/^\(?\d{1,2}[.)]\s+/, '');
    return s.trim();
  }

  function isBlankAnswerLine(line) {
    // "(            )" 처럼 빈칸 표시만 있는 줄
    return /^\s*\(\s*\)\s*$/.test(line) || /^\s*[_＿\-–—]{3,}\s*$/.test(line);
  }

  function detectType(title, options) {
    if (!options.length) return 'text';
    return MULTI_HINT.test(title) ? 'multi' : 'single';
  }

  function parse(markdown, opts) {
    opts = opts || {};
    var requiredText = opts.requiredText === true;       // 주관식도 필수로 할지 (기본: 선택)
    var lines = String(markdown).replace(/^﻿/, '').split(/\r?\n/);

    var data = { title: '', description: '', questions: [], warnings: [] };
    var current = null;
    var descLines = [];
    var seenFirstQuestion = false;

    function flush() {
      if (!current) return;
      current.type = detectType(current.title, current.options);
      current.required = current.type === 'text' ? requiredText : true;
      var seen = {};
      current.options = current.options.filter(function (o) {
        if (!o || seen[o]) return false;
        seen[o] = true;
        return true;
      });
      var m = current.title.match(/최대\s*(\d+)\s*개/);
      if (m && current.type === 'multi') current.maxSelect = parseInt(m[1], 10);
      data.questions.push(current);
      current = null;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var trimmed = line.trim();
      if (!trimmed) continue;

      var h1 = trimmed.match(/^#\s+(.+)$/);
      if (h1 && !data.title) { data.title = stripMarkdown(h1[1]); continue; }
      if (/^#{2,6}\s+/.test(trimmed)) { flush(); continue; }          // 구역 제목은 건너뜀

      var q = trimmed.match(QUESTION_RE);
      // 선택지 줄("- ...")은 질문으로 보지 않는다
      if (q && !OPTION_RE.test(trimmed) && /^(\*\*|__)?\s*Q?\s*\d+\s*[.)]/i.test(trimmed)) {
        flush();
        seenFirstQuestion = true;
        current = { title: stripMarkdown(q[1]).replace(/\s+/g, ' '), options: [] };
        continue;
      }

      var o = trimmed.match(OPTION_RE);
      if (o && current) { current.options.push(cleanOption(o[1])); continue; }

      if (isBlankAnswerLine(trimmed)) continue;
      if (!seenFirstQuestion && !current) { descLines.push(stripMarkdown(trimmed)); continue; }
      // 질문 뒤에 붙은 설명 문장 등은 무시
    }
    flush();

    data.description = descLines.join(' ');
    if (!data.questions.length) data.warnings.push('질문을 찾지 못했습니다. "**Q1. 질문**" 형식인지 확인하세요.');
    data.questions.forEach(function (qq) {
      if (qq.type !== 'text' && qq.options.length < 2) data.warnings.push('"' + qq.title + '" 의 선택지가 2개 미만입니다.');
    });
    return data;
  }

  var api = { parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SurveyParser = api;
})(typeof window !== 'undefined' ? window : globalThis);

/**
 * 엑셀(.xlsx) 양식 만들기 / 읽기  (외부 라이브러리 없이 동작)
 *
 *  SurveyXlsx.buildTemplate()          → 빈 양식(.xlsx) Blob
 *  SurveyXlsx.toSurvey(arrayBuffer)    → parser.js 와 같은 모양의 설문 데이터
 *
 * .xlsx 는 XML 파일들을 zip 으로 묶은 것이다.
 *  - 만들 때: 압축 없이(stored) 묶는다.
 *  - 읽을 때: 크롬 내장 DecompressionStream('deflate-raw') 로 푼다.
 */
(function (root) {
  'use strict';

  var enc = new TextEncoder();
  var dec = new TextDecoder('utf-8');

  // ---------------------------------------------------------------- zip 쓰기
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function zipStore(files) {
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      var crc = crc32(data);

      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);

      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);

      offset += 30 + name.length + data.length;
    });
    var cdSize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]),
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // ---------------------------------------------------------------- zip 읽기
  async function inflateRaw(bytes) {
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function readZip(buffer) {
    var u8 = new Uint8Array(buffer);
    var dv = new DataView(buffer);
    var eocd = -1;
    for (var i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('엑셀(.xlsx) 파일이 아니거나 손상된 파일입니다.');
    var count = dv.getUint16(eocd + 10, true);
    var pos = dv.getUint32(eocd + 16, true);
    var files = {};
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) throw new Error('엑셀 파일 구조를 읽지 못했습니다.');
      var method = dv.getUint16(pos + 10, true);
      var csize = dv.getUint32(pos + 20, true);
      var nlen = dv.getUint16(pos + 28, true), elen = dv.getUint16(pos + 30, true), clen = dv.getUint16(pos + 32, true);
      var lho = dv.getUint32(pos + 42, true);
      var name = dec.decode(u8.subarray(pos + 46, pos + 46 + nlen));
      var start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      files[name] = { method: method, data: u8.subarray(start, start + csize) };
      pos += 46 + nlen + elen + clen;
    }
    async function get(name) {
      var f = files[name];
      if (!f) return null;
      var bytes = f.method === 0 ? f.data : await inflateRaw(f.data);
      return dec.decode(bytes);
    }
    return { has: function (n) { return !!files[n]; }, get: get };
  }

  // ---------------------------------------------------------------- 양식 만들기
  var TYPE_LIST = '객관식,체크박스,주관식';
  var OPTION_COLS = 12;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colName(i) { // 0 → A
    var s = '';
    for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s;
    return s;
  }
  function cell(c, r, v, style) {
    if (v === '' || v == null) return '';
    return '<c r="' + colName(c) + r + '" t="inlineStr"' + (style ? ' s="' + style + '"' : '') +
      '><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
  }
  function sheetXml(rows, opts) {
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    if (opts.freeze) x += '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    x += '<cols>' + opts.widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    x += '<sheetData>';
    rows.forEach(function (row, ri) {
      x += '<row r="' + (ri + 1) + '">';
      row.forEach(function (v, ci) {
        var style = (opts.headerRow && ri === 0) ? 1 : (opts.styleOf ? opts.styleOf(ri, ci) : 0);
        x += cell(ci, ri + 1, v, style);
      });
      x += '</row>';
    });
    x += '</sheetData>';
    if (opts.validations) x += opts.validations;
    return x + '</worksheet>';
  }

  function buildTemplate() {
    var head = ['질문', '유형', '필수'];
    for (var i = 1; i <= OPTION_COLS; i++) head.push('선택지' + i);
    var rows = [
      head,
      ['연령대를 선택해 주세요.', '객관식', 'O', '10대', '20대', '30대', '40대', '50대', '60대 이상'],
      ['제주 여행 정보를 주로 어디에서 얻으셨나요? (최대 2개)', '체크박스', 'O', '인스타그램, 유튜브 등 SNS', '블로그와 후기', '지도 앱의 리뷰', '가족·지인의 추천', '기타'],
      ['여행 앱에 바라는 점을 자유롭게 적어 주세요.', '주관식', 'X']
    ];
    var widths = [52, 12, 8];
    for (var w = 0; w < OPTION_COLS; w++) widths.push(24);

    var validations = '<dataValidations count="2">' +
      '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="B2:B500"><formula1>"' + TYPE_LIST + '"</formula1></dataValidation>' +
      '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="C2:C500"><formula1>"O,X"</formula1></dataValidation>' +
      '</dataValidations>';

    var survey = sheetXml(rows, { headerRow: true, freeze: true, widths: widths, validations: validations });

    var guide = [
      ['항목', '내용'],
      ['폼 제목', '제주 여행자 불편 조사 설문'],
      ['폼 설명', '제주를 여행하면서 겪은 불편을 알아보는 설문입니다. 소요 시간은 약 3분입니다.'],
      ['', ''],
      ['작성 방법', ''],
      ['1', '"설문지" 시트에 질문을 한 줄에 하나씩 적습니다. 예시 3줄은 지우고 쓰세요.'],
      ['2', '질문 앞의 번호(Q1. Q2. …)는 자동으로 붙으니 적지 않아도 됩니다.'],
      ['3', '유형은 칸을 눌러 목록에서 고릅니다: 객관식(하나만 선택) / 체크박스(여러 개 선택) / 주관식(글로 답변).'],
      ['4', '필수는 O(꼭 답해야 함) 또는 X(안 해도 됨). 비워 두면 객관식·체크박스는 O, 주관식은 X 입니다.'],
      ['5', '선택지는 선택지1, 선택지2 … 칸에 하나씩 적습니다(최대 ' + OPTION_COLS + '개). 주관식은 비워 둡니다.'],
      ['6', '"선택 개수 제한"(최대 2개 등)은 폼에 걸리지 않습니다. 질문 글에 "(최대 2개)"라고 적어 안내만 하세요.'],
      ['7', '이 시트의 "폼 제목/폼 설명"은 비워 두면 입력하지 않습니다.']
    ];
    var guideSheet = sheetXml(guide, { headerRow: true, widths: [14, 100] });

    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="설문지" sheetId="1" r:id="rId1"/><sheet name="설정·작성방법" sheetId="2" r:id="rId2"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>' +
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>' },
      { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/></font></fonts>' +
        '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
        '<fill><patternFill patternType="solid"><fgColor rgb="FFF28C28"/><bgColor indexed="64"/></patternFill></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: survey },
      { name: 'xl/worksheets/sheet2.xml', data: guideSheet }
    ];
    return zipStore(files);
  }

  // ---------------------------------------------------------------- 엑셀 읽기
  function colIndex(ref) {
    var m = /^([A-Z]+)/.exec(ref || '');
    if (!m) return -1;
    var n = 0;
    for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
    return n - 1;
  }

  function parseXml(text) {
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('엑셀 안의 내용을 읽지 못했습니다.');
    return doc;
  }

  function textOfSi(si) { // <t> 와 서식 조각 <r><t> 모두 이어 붙임 (루비 <rPh> 는 제외)
    var out = '';
    Array.prototype.forEach.call(si.getElementsByTagName('t'), function (t) {
      if (t.parentNode && t.parentNode.nodeName === 'rPh') return;
      out += t.textContent;
    });
    return out;
  }

  function sheetRows(xml, shared) {
    var rows = [];
    Array.prototype.forEach.call(parseXml(xml).getElementsByTagName('row'), function (row) {
      var r = (parseInt(row.getAttribute('r'), 10) || rows.length + 1) - 1;
      var arr = [];
      Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c, idx) {
        var ci = colIndex(c.getAttribute('r'));
        if (ci < 0) ci = idx;
        var t = c.getAttribute('t'), v = '';
        if (t === 'inlineStr') {
          v = textOfSi(c);
        } else {
          var ve = c.getElementsByTagName('v')[0];
          var raw = ve ? ve.textContent : '';
          if (t === 's') v = shared[parseInt(raw, 10)] || '';
          else if (t === 'b') v = raw === '1' ? 'O' : 'X';
          else v = raw;
        }
        arr[ci] = String(v).replace(/\r\n?/g, '\n').trim();
      });
      rows[r] = arr;
    });
    return rows;
  }

  async function loadWorkbook(buffer) {
    var zip = await readZip(buffer);
    var wbXml = await zip.get('xl/workbook.xml');
    if (!wbXml) throw new Error('엑셀(.xlsx) 파일이 아닙니다.');
    var relsXml = await zip.get('xl/_rels/workbook.xml.rels');

    var targets = {};
    Array.prototype.forEach.call(parseXml(relsXml).getElementsByTagName('Relationship'), function (rel) {
      var tg = rel.getAttribute('Target') || '';
      tg = tg.charAt(0) === '/' ? tg.slice(1) : 'xl/' + tg;
      targets[rel.getAttribute('Id')] = tg;
    });

    var shared = [];
    var ssXml = await zip.get('xl/sharedStrings.xml');
    if (ssXml) {
      Array.prototype.forEach.call(parseXml(ssXml).getElementsByTagName('si'), function (si) { shared.push(textOfSi(si)); });
    }

    var sheets = [];
    var sheetEls = parseXml(wbXml).getElementsByTagName('sheet');
    for (var i = 0; i < sheetEls.length; i++) {
      var el = sheetEls[i];
      var rid = el.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || el.getAttribute('r:id');
      var path = targets[rid];
      var xml = path && await zip.get(path);
      sheets.push({ name: el.getAttribute('name'), rows: xml ? sheetRows(xml, shared) : [] });
    }
    return sheets;
  }

  var TRUE_WORDS = /^(o|y|yes|true|1|예|네|필수|○|v|✓)$/i;
  var FALSE_WORDS = /^(x|n|no|false|0|아니오|아니요|선택|비필수|×)$/i;

  function normType(t, optCount) {
    t = (t || '').replace(/\s+/g, '');
    if (/체크|복수|다중|checkbox/i.test(t)) return 'multi';
    if (/주관|장문|서술|단답|text|paragraph/i.test(t)) return 'text';
    if (/객관|단일|라디오|choice|radio/i.test(t)) return 'single';
    return optCount ? 'single' : 'text';
  }

  async function toSurvey(buffer) {
    var sheets = await loadWorkbook(buffer);
    var qs = sheets.filter(function (s) { return s.name === '설문지'; })[0] || sheets[0];
    var cfg = sheets.filter(function (s) { return /설정/.test(s.name); })[0];
    if (!qs) throw new Error('엑셀에 시트가 없습니다.');

    var data = { title: '', description: '', questions: [], warnings: [] };

    if (cfg) {
      cfg.rows.forEach(function (r) {
        if (!r) return;
        var k = (r[0] || '').replace(/\s/g, ''), v = r[1] || '';
        if (k === '폼제목' || k === '제목') data.title = v;
        if (k === '폼설명' || k === '설명') data.description = v;
      });
    }

    var header = (qs.rows[0] || []).map(function (h) { return (h || '').replace(/\s/g, ''); });
    var cQ = header.indexOf('질문'), cT = header.indexOf('유형'), cR = header.indexOf('필수');
    var optCols = [];
    header.forEach(function (h, i) { if (/^선택지/.test(h)) optCols.push(i); });
    if (cQ < 0) { cQ = 0; cT = 1; cR = 2; optCols = []; for (var i = 3; i < Math.max(header.length, 15); i++) optCols.push(i); }

    var n = 0;
    for (var r = 1; r < qs.rows.length; r++) {
      var row = qs.rows[r];
      if (!row) continue;
      var title = (row[cQ] || '').trim();
      if (!title) continue;

      var options = [], seen = {};
      optCols.forEach(function (ci) {
        var o = (row[ci] || '').trim();
        if (o && !seen[o]) { seen[o] = true; options.push(o); }
      });

      n++;
      var type = normType(cT >= 0 ? row[cT] : '', options.length);
      var reqRaw = cR >= 0 ? (row[cR] || '').trim() : '';
      var required = TRUE_WORDS.test(reqRaw) ? true : FALSE_WORDS.test(reqRaw) ? false : type !== 'text';

      if (!/^\s*Q?\s*\d+\s*[.)]/i.test(title)) title = 'Q' + n + '. ' + title;
      if (type !== 'text' && options.length < 2) data.warnings.push('"' + title + '" 의 선택지가 2개 미만입니다. (' + (r + 1) + '번째 줄)');
      if (type === 'text') options = [];

      var q = { title: title.replace(/\s+/g, ' '), type: type, options: options, required: required };
      var m = q.title.match(/최대\s*(\d+)\s*개/);
      if (m && type === 'multi') q.maxSelect = parseInt(m[1], 10);
      data.questions.push(q);
    }
    if (!data.questions.length) data.warnings.push('"설문지" 시트에서 질문을 찾지 못했습니다. 2번째 줄부터 질문을 적었는지 확인하세요.');
    return data;
  }

  root.SurveyXlsx = { buildTemplate: buildTemplate, toSurvey: toSurvey, _zipStore: zipStore, _readZip: readZip };
})(typeof window !== 'undefined' ? window : globalThis);

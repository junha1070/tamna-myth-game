/**
 * 「신들의 섬, 탐라」 사전 조사 설문 — 시험용 가짜 응답 50개 생성기
 *
 * !! 이 응답은 실제 여행자가 아니라 코드로 만든 "시험용 가상 응답"입니다. !!
 * 화면 확인(차트·응답 시트 테스트)용으로만 쓰고, 실제 수요 자료나 근거로 쓰면 안 됩니다.
 *
 * 사용법 (폼 편집 화면 → ⋮ → Apps Script)
 *   1) previewSeed()           : 제출하지 않고 만들어질 응답 분포만 로그로 확인
 *   2) seedResponses()         : 응답 50개를 실제로 제출 (제출한 응답 ID를 스크립트 속성에 기록)
 *   3) deleteSeededResponses() : 위에서 제출한 가상 응답만 골라 삭제 (실제 응답은 건드리지 않음)
 *
 * 참고: 폼이 "응답 받는 중"(게시됨) 상태여야 제출됩니다.
 */

var FORM_ID = '';            // 폼에 연결된 스크립트(⋮ → Apps Script)면 비워 두고, 독립 프로젝트면 폼 주소의 /d/ 와 /edit 사이 ID를 넣으세요.
var RESPONSE_COUNT = 50;
var SEED = 20261215;         // 같은 숫자면 같은 응답이 나옵니다. 바꾸면 다른 응답이 만들어집니다.
var PROP_KEY = 'SEEDED_RESPONSE_IDS';

// ---- 문항별 선택지 (폼의 글자와 한 글자도 다르면 안 됩니다) ----
var C = {
  Q1: ['혼자', '연인·부부', '가족(아이 동반)', '가족(성인 위주)', '친구·지인'],
  Q2: ['방문한 적 없음 (여행 계획 있음)', '1회', '2~3회', '4회 이상'],
  Q3: ['전혀 모른다', '이름만 들어 봤다 (설문대할망 등)', '1~2개 이야기를 안다', '3개 이상 이야기를 안다'],
  Q4: ['전혀 그렇지 않다', '그렇지 않다', '보통이다', '그렇다', '매우 그렇다'],
  Q5: ['전혀 해 보고 싶지 않다', '별로 해 보고 싶지 않다', '보통이다', '해 보고 싶다', '꼭 해 보고 싶다'],
  Q6: ['설문대할망 (한라산과 오름을 만든 거인 여신)', '자청비 (사랑과 모험 끝에 농경신이 된 여신)',
       '삼성신화 (땅에서 솟은 세 신인이 탐라국을 세움)', '영등할망 (바람의 여신, 바다와 해녀를 지킴)', '백주또 (제주 당신의 어머니 신)'],
  Q7: ['과업 없이 이야기 선택만 즐기고 싶다', '과업이 있으면 더 재미있을 것 같다', '과업은 있되 간단하고 짧았으면 좋겠다', '잘 모르겠다'],
  Q8: ['원작 신화의 결말을 그대로 따라가는 이야기', '내 선택에 따라 결말이 달라지는 이야기',
       '큰 줄거리는 원작대로, 장면 속 선택만 달라지는 이야기', '상관없다'],
  Q9: ['신 카드 수집과 도감', '내가 걸어온 선택 기록 타임라인', '날씨·시간대에 따라 달라지는 장면', '축제 연계 한정 스토리',
       '신의 목소리 음성 대사, 제주어 모드', '엔딩 후 나만의 본풀이 그림책·영상', '제휴 상점·식당 방문 보상', '다국어 지원']
};

// ---- 여행자 유형(페르소나). count 합계 = 50 ----
// w(가중치 배열)는 선택지 순서대로. pool(후보 목록)은 그중에서 무작위로 고름.
var PERSONAS = [
  { name: '20대 커플', count: 10,
    q1: [0, 1, 0, 0, 0], q2: [3, 4, 3, 0], q3: [3, 5, 2, 0], q4: [0, 0, 2, 5, 3], q5: [0, 0, 1, 5, 4],
    q6: [3, 4, 1, 3, 1], q7: [1, 4, 4, 1], q8: [0, 5, 3, 1], q9: [4, 2, 4, 3, 2, 3, 3, 0],
    texts: ['커플끼리 같이 선택하면서 이야기가 갈리는 게 재밌을 것 같아요.', '데이트 코스로 쓸 수 있으면 좋겠어요. 사진 찍기 좋은 장소 연계 기대됩니다.',
            '배터리가 빨리 닳을까 봐 걱정돼요.', '오름 올라가면서 신화 이야기 듣는 거 낭만적일 듯해요.', '', '결말이 달라지면 다시 하고 싶을 것 같아요. 둘이 다른 선택하면 더 재밌겠네요.'] },
  { name: '가족 여행(아이 동반)', count: 8,
    q1: [0, 0, 1, 0, 0], q2: [2, 3, 4, 2], q3: [3, 5, 2, 0], q4: [0, 0, 1, 5, 4], q5: [0, 1, 3, 5, 2],
    q6: [5, 3, 1, 3, 1], q7: [0, 2, 6, 1], q8: [1, 3, 5, 1], q9: [6, 1, 3, 3, 1, 4, 3, 0],
    texts: ['아이가 신화를 재밌게 배울 수 있을 것 같아요. 너무 무섭지만 않으면 좋겠습니다.', '운전 중에는 쓸 수 없으니 이동 중 음성으로 들을 수 있으면 좋겠어요.',
            '아이 나이에 맞는 쉬운 말 모드가 있으면 좋겠어요.', '화면만 보느라 풍경을 놓칠까 걱정돼요.', '체험학습 느낌이라 아이와 함께 하기 좋아 보여요.', ''] },
  { name: '가족 여행(성인 위주)', count: 5,
    q1: [0, 0, 0, 1, 0], q2: [1, 3, 4, 3], q3: [2, 5, 3, 1], q4: [0, 0, 2, 5, 3], q5: [0, 1, 4, 4, 1],
    q6: [4, 2, 5, 3, 3], q7: [1, 3, 5, 2], q8: [3, 2, 5, 2], q9: [2, 3, 3, 2, 3, 3, 2, 0],
    texts: ['부모님도 함께 쓸 수 있게 글씨가 크고 조작이 쉬웠으면 좋겠습니다.', '원작 신화를 제대로 알려 주는 점이 마음에 들어요.', '', '길 안내와 이야기가 같이 나오면 편하겠어요.'] },
  { name: '혼자 여행', count: 8,
    q1: [1, 0, 0, 0, 0], q2: [2, 3, 3, 3], q3: [2, 4, 4, 2], q4: [0, 0, 1, 5, 5], q5: [0, 0, 1, 5, 5],
    q6: [4, 4, 3, 3, 2], q7: [1, 4, 4, 1], q8: [1, 6, 3, 1], q9: [4, 5, 3, 3, 4, 5, 1, 0],
    texts: ['혼자 걷는 여행에 이야기 동행이 생기는 느낌이라 기대돼요.', '선택 기록이 남아서 여행 일기처럼 볼 수 있으면 좋겠어요.', '밤길에 쓰는 경우 안전한 코스 안내도 같이 있었으면 해요.',
            '신화 해설이 너무 길면 지루할 것 같아요. 짧게 끊어 주세요.', '제주어 음성이 기대됩니다!', ''] },
  { name: '친구 여행', count: 9,
    q1: [0, 0, 0, 0, 1], q2: [3, 4, 3, 1], q3: [3, 5, 2, 0], q4: [0, 1, 3, 5, 2], q5: [0, 1, 3, 5, 3],
    q6: [3, 4, 2, 3, 2], q7: [2, 4, 4, 2], q8: [0, 5, 3, 2], q9: [5, 1, 3, 4, 3, 2, 5, 0],
    texts: ['친구들끼리 누가 더 신 카드를 모으나 내기하면 재밌을 듯!', '제휴 식당 보상이 있으면 코스 짜기 쉬울 것 같아요.', '과업이 너무 어려우면 흥미가 떨어질 것 같아요.',
            '', '단체로 같이 플레이할 수 있는 모드가 있으면 좋겠어요.', '인스타에 올릴 만한 결과 화면이 있으면 좋겠어요.'] },
  { name: '외국인 여행자', count: 6,
    q1: [2, 3, 1, 1, 3], q2: [6, 3, 1, 0], q3: [8, 2, 0, 0], q4: [0, 0, 1, 4, 5], q5: [0, 0, 2, 5, 4],
    q6: [4, 3, 3, 3, 2], q7: [1, 3, 5, 3], q8: [2, 3, 5, 3], q9: [4, 2, 2, 3, 2, 2, 3, 12],
    texts: ['I would love English and Chinese support. The stories sound fascinating.', '한국어를 잘 몰라서 다국어 지원이 꼭 필요해요. 번역이 자연스러웠으면 좋겠습니다.',
            'I am worried the app might only work with Korean maps.', '제주 신화를 처음 들어 봐서 기대돼요. 간단한 소개부터 해 주면 좋겠어요.',
            'Offline mode would be useful because roaming data is expensive.', ''] },
  { name: '40~60대 부부', count: 4,
    q1: [0, 1, 0, 1, 0], q2: [0, 1, 3, 6], q3: [0, 3, 5, 4], q4: [0, 0, 1, 4, 6], q5: [0, 1, 4, 4, 1],
    q6: [5, 2, 6, 4, 4], q7: [3, 2, 4, 2], q8: [8, 1, 3, 1], q9: [1, 2, 3, 4, 1, 1, 2, 0],
    texts: ['원작 신화를 왜곡하지 않고 잘 전해 주면 좋겠습니다.', '글씨 크기를 키울 수 있으면 좋겠어요.', '제주에 자주 오는데 몰랐던 이야기를 알 수 있어 좋을 듯합니다.', ''] }
];

// ---------------------------------------------------------------------------

function mulberry32_(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted_(rnd, options, weights) {
  var total = 0, i;
  for (i = 0; i < weights.length; i++) total += weights[i];
  var r = rnd() * total;
  for (i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return options[i]; }
  return options[options.length - 1];
}

function pickMany_(rnd, options, weights, k) {
  var opts = options.slice(), w = weights.slice(), out = [];
  while (out.length < k && opts.length) {
    var chosen = pickWeighted_(rnd, opts, w);
    var idx = opts.indexOf(chosen);
    out.push(chosen); opts.splice(idx, 1); w.splice(idx, 1);
    if (w.every(function (x) { return x === 0; })) break;
  }
  return out;
}

function buildResponses_() {
  var rnd = mulberry32_(SEED);
  var list = [];
  PERSONAS.forEach(function (p) {
    for (var n = 0; n < p.count; n++) {
      list.push({
        persona: p.name,
        Q1: pickWeighted_(rnd, C.Q1, p.q1),
        Q2: pickWeighted_(rnd, C.Q2, p.q2),
        Q3: pickWeighted_(rnd, C.Q3, p.q3),
        Q4: pickWeighted_(rnd, C.Q4, p.q4),
        Q5: pickWeighted_(rnd, C.Q5, p.q5),
        Q6: pickMany_(rnd, C.Q6, p.q6, rnd() < 0.55 ? 2 : 1),       // 최대 2개
        Q7: pickWeighted_(rnd, C.Q7, p.q7),
        Q8: pickWeighted_(rnd, C.Q8, p.q8),
        Q9: pickMany_(rnd, C.Q9, p.q9, 2),                           // 2가지
        Q10: p.texts[Math.floor(rnd() * p.texts.length)]
      });
    }
  });
  // 유형별로 몰려 있지 않게 섞는다 (같은 시드면 같은 순서)
  for (var i = list.length - 1; i > 0; i--) {
    var j = Math.floor(rnd() * (i + 1));
    var t = list[i]; list[i] = list[j]; list[j] = t;
  }
  return list.slice(0, RESPONSE_COUNT);
}

function getForm_() {
  return FORM_ID ? FormApp.openById(FORM_ID) : FormApp.getActiveForm();
}

function itemByQ_(form, no) {
  var found = form.getItems().filter(function (it) { return it.getTitle().indexOf('Q' + no + '.') === 0; })[0];
  if (!found) throw new Error('폼에서 Q' + no + ' 문항을 찾지 못했습니다.');
  return found;
}

/** 제출하지 않고 분포만 확인 */
function previewSeed() {
  var data = buildResponses_();
  var count = {};
  data.forEach(function (r) { count[r.persona] = (count[r.persona] || 0) + 1; });
  Logger.log('총 ' + data.length + '개 / 유형별: ' + JSON.stringify(count));
  ['Q1', 'Q5', 'Q8'].forEach(function (q) {
    var c = {};
    data.forEach(function (r) { c[r[q]] = (c[r[q]] || 0) + 1; });
    Logger.log(q + ' 분포: ' + JSON.stringify(c));
  });
  Logger.log('예시 1건: ' + JSON.stringify(data[0]));
}

/** 응답 50개 제출 */
function seedResponses() {
  var form = getForm_();
  if (!form.isAcceptingResponses()) throw new Error('폼이 응답을 받고 있지 않습니다. (게시 상태를 확인하세요)');

  var items = {};
  for (var q = 1; q <= 10; q++) items[q] = itemByQ_(form, q);
  var props = PropertiesService.getScriptProperties();
  var ids = JSON.parse(props.getProperty(PROP_KEY) || '[]');

  var data = buildResponses_();
  data.forEach(function (r, idx) {
    var fr = form.createResponse();
    for (var q = 1; q <= 9; q++) {
      var it = items[q], v = r['Q' + q];
      // 폼 문항이 체크박스인지 객관식인지에 맞춰 제출 (객관식이면 첫 번째 값만)
      if (String(it.getType()) === 'CHECKBOX') {
        fr.withItemResponse(it.asCheckboxItem().createResponse(Array.isArray(v) ? v : [v]));
      } else {
        fr.withItemResponse(it.asMultipleChoiceItem().createResponse(Array.isArray(v) ? v[0] : v));
      }
    }
    if (r.Q10) fr.withItemResponse(items[10].asParagraphTextItem().createResponse(r.Q10));
    var submitted = fr.submit();
    ids.push(submitted.getId());
    props.setProperty(PROP_KEY, JSON.stringify(ids));   // 중간에 멈춰도 기록이 남게 매번 저장
    Utilities.sleep(250);
    if ((idx + 1) % 10 === 0) Logger.log((idx + 1) + '개 제출 완료');
  });
  Logger.log('완료: 가상 응답 ' + data.length + '개 제출. 삭제하려면 deleteSeededResponses() 실행');
}

/** 위에서 제출한 가상 응답만 삭제 (실제 응답은 그대로) */
function deleteSeededResponses() {
  var form = getForm_();
  var props = PropertiesService.getScriptProperties();
  var ids = JSON.parse(props.getProperty(PROP_KEY) || '[]');
  var deleted = 0;
  ids.forEach(function (id) {
    try { form.deleteResponse(id); deleted++; } catch (e) { /* 이미 지워졌으면 건너뜀 */ }
  });
  props.deleteProperty(PROP_KEY);
  Logger.log('가상 응답 ' + deleted + '개 삭제 (기록 ' + ids.length + '개 중)');
}

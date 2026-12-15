/**
 * 제주 여행자 불편 조사 설문 - 구글 폼 자동 생성 스크립트
 *
 * 사용법
 *  1) https://script.google.com 에서 "새 프로젝트"를 만든다.
 *  2) 이 파일 내용을 Code.gs에 붙여 넣고 저장한다.
 *  3) 상단 함수 선택 칸에서 createSurveyForm 을 고르고 "실행"을 누른다.
 *  4) 처음 실행하면 권한 검토 창이 뜬다. 내 계정을 고르고 허용한다. (직접 승인해야 한다)
 *  5) 실행 로그(하단)에 편집 주소와 응답자 주소가 나온다.
 *
 * 내용은 docs/설문지.md 와 같다. 실행할 때마다 새 폼이 하나씩 만들어진다.
 */

var FORM_TITLE = '제주 여행자 불편 조사 설문';
var FORM_DESCRIPTION =
  '제주를 여행하면서 겪은 불편을 알아보는 설문입니다. ' +
  '응답은 제주 여행자를 위한 앱을 만드는 데에만 사용하며, 이름이나 연락처는 묻지 않습니다. ' +
  '소요 시간은 약 3분입니다.';

/**
 * type:     'single' 객관식 / 'multi' 체크박스 / 'text' 장문형
 * max:      체크박스에서 고를 수 있는 최대 개수 (없으면 제한 없음)
 * required: 필수 여부
 */
var QUESTIONS = [
  { type: 'single', required: true, title: 'Q1. 연령대를 선택해 주세요.',
    choices: ['10대', '20대', '30대', '40대', '50대', '60대 이상'] },

  { type: 'single', required: true, title: 'Q2. 이번 제주 여행은 누구와 함께 오셨나요?',
    choices: ['혼자', '가족 (아이 동반 포함)', '연인 또는 부부', '친구', '직장 동료·단체'] },

  { type: 'multi', required: true, max: 2, title: 'Q3. 제주 여행 정보를 주로 어디에서 얻으셨나요? (최대 2개)',
    choices: ['인스타그램, 유튜브 등 SNS', '네이버·구글 블로그와 후기', '지도 앱의 리뷰',
              '가족·지인의 추천', '관광안내소, 안내 책자', '기타'] },

  { type: 'single', required: true, title: 'Q4. 제주에서 주로 이용한 이동수단은 무엇인가요?',
    choices: ['렌터카', '택시', '버스 등 대중교통', '자전거·전동 킥보드', '관광 투어 상품'] },

  { type: 'multi', required: true, max: 2, title: 'Q5. 제주 여행 중 가장 불편했던 점은 무엇인가요? (최대 2개)',
    choices: ['이동과 교통 (배차 간격, 주차, 택시 잡기)',
              '길 찾기와 지도 (위치가 헷갈림, 정보가 부정확함)',
              '맛집·카페 정보를 믿기 어려움',
              '예약과 대기 (웨이팅, 예약 방법)',
              '날씨 변화에 맞춘 일정 변경',
              '관광지 혼잡',
              '언어와 소통 (제주어, 외국어 안내)',
              '관광지의 이야기와 설명 부족',
              '특별히 불편한 점 없음'] },

  { type: 'single', required: true, title: 'Q6. 여행 중 "이 장소가 어떤 곳인지 몰라서 그냥 사진만 찍고 지나친" 경험이 있나요?',
    choices: ['자주 있다', '가끔 있다', '거의 없다', '전혀 없다'] },

  { type: 'single', required: true, title: 'Q7. 방문하는 장소의 역사, 신화, 문화 이야기를 알고 싶은 정도는 어떤가요?',
    choices: ['매우 알고 싶다', '알고 싶다', '보통이다', '별로 알고 싶지 않다', '전혀 알고 싶지 않다'] },

  { type: 'multi', required: true, title: 'Q8. 지금 쓰는 여행 앱(지도, 예약, 후기 앱 등)에서 아쉬운 점은 무엇인가요? (복수 선택)',
    choices: ['제주 지역 정보가 부족하거나 오래됨',
              '광고성 후기가 많아 믿기 어려움',
              '앱이 너무 많아 하나하나 확인하기 번거로움',
              '현재 위치와 날씨·시간에 맞는 추천이 없음',
              '보는 것 말고 직접 즐기거나 체험할 거리가 없음',
              '아쉬운 점 없음'] },

  { type: 'multi', required: true, max: 2, title: 'Q9. 제주 여행 앱이 있다면 가장 원하는 기능은 무엇인가요? (최대 2개)',
    choices: ['현재 위치 주변의 볼거리 추천',
              '날씨에 맞춘 일정 추천',
              '실시간 교통·혼잡도 안내',
              '장소에 얽힌 이야기와 신화 해설',
              '이야기를 따라 걷는 체험형 게임',
              '믿을 수 있는 맛집·숙소 후기',
              '다국어 안내'] },

  { type: 'text', required: false, title: 'Q10. 제주 여행에서 겪은 불편이나, 여행 앱에 바라는 점을 자유롭게 적어 주세요.' }
];

function createSurveyForm() {
  var form = FormApp.create(FORM_TITLE)
    .setDescription(FORM_DESCRIPTION)
    .setCollectEmail(false)       // 이메일을 수집하지 않는다.
    .setConfirmationMessage('소중한 이야기, 감사합니다! 즐거운 제주 여행 되세요.');

  QUESTIONS.forEach(function (q) {
    var item;

    if (q.type === 'single') {
      item = form.addMultipleChoiceItem();
      item.setChoiceValues(q.choices);
    } else if (q.type === 'multi') {
      item = form.addCheckboxItem();
      item.setChoiceValues(q.choices);
      if (q.max) {
        item.setValidation(
          FormApp.createCheckboxValidation()
            .setHelpText('최대 ' + q.max + '개까지 고를 수 있어요.')
            .requireSelectAtMost(q.max)
            .build()
        );
      }
    } else {
      item = form.addParagraphTextItem();
    }

    item.setTitle(q.title).setRequired(q.required);
  });

  // 새 폼이 응답을 받지 않는 상태라면 아래 줄의 주석을 풀어 게시한다.
  // form.setPublished(true);

  Logger.log('편집 주소:   ' + form.getEditUrl());
  Logger.log('응답자 주소: ' + form.getPublishedUrl());
  return form.getEditUrl();
}

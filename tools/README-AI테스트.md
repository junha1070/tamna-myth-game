# 감귤 요정 AI 힌트 — 내 컴퓨터에서 테스트하기

## 켜기
1. `tools\AI테스트서버_실행.cmd` 를 더블클릭해요. (검은 창이 뜨고 "AI 테스트 서버 시작"이 보이면 성공)
2. 브라우저에서 **http://127.0.0.1:8787/play/** 를 열어요.
3. 과업 중에 감귤 요정을 누르면 "물어보기" 창이 열려요. 질문을 쓰고 보내면 요정이 답해요.

- 다른 주소(예: 127.0.0.1:8765)에서 게임을 열었다면 주소 끝에 `?ai=http://127.0.0.1:8787/api/hint` 를 붙이면 돼요.
- GitHub Pages(공개 사이트)에서는 물어보기 창이 나타나지 않아요.

## 모드
- **mock(기본)**: 인터넷·키 없이, 과업 종류와 질문 낱말에 맞춘 정해진 힌트로 답해요. 답 아래에 "테스트 서버"라고 표시돼요.
- **claude**: 서버를 켜기 전에 환경 변수 `ANTHROPIC_API_KEY` 를 직접 설정해 두면 Claude(claude-haiku-5-5)가 답해요. 답 아래에 "Claude"라고 표시돼요.
  오류가 나면 자동으로 mock 답으로 바뀌어요. 키는 브라우저로 보내지 않고 파일에도 저장하지 않아요.
  예(PowerShell): `$env:ANTHROPIC_API_KEY = '내 키'; powershell -ExecutionPolicy Bypass -File tools\ai-test-server.ps1`

## 끄기
서버 창에서 `Ctrl+C` 를 누르거나 창을 닫아요.

## 직접 확인
```
curl -X POST http://127.0.0.1:8787/api/hint -H "Content-Type: application/json" -d "{\"mod\":\"flowers\",\"question\":\"자꾸 실패해\"}"
```

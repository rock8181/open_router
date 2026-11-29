# Kilo Agent Working Methodology

이 문서는 Kilo 에이전트의 작업 방식과 검증 절차를 정의합니다.

## 0. 에이전트 브라우저 실행 규칙 (필수)

agent-browser는 **항상 `--headed` 모드(사용자가 볼 수 있는 창)**로 실행한다. 백그라운드/headless 모드 금지.

```bash
agent-browser --headed open <URL>
agent-browser --headed snapshot -i
agent-browser --headed click @<ref>
```

이 규칙은 사용자가 에이전트의 브라우저 작업을 실시간으로 확인할 수 있도록 하기 위함이다.

## 1. 웹 검증 방식: 실제 배포된 UI 기능 전체 검증

모든 웹 관련 작업 완료 후, 반드시 **실제 배포된 환경(라이브 URL)**에서 agent-browser를 사용하여 UI 기능을 하나하나 검증합니다.

### 검증 단계

1. **페이지 접속 검증**: 모든 URL이 200 OK를 반환하는지 확인
2. **UI 요소 검증**: agent-browser의 `snapshot -i`로 인터랙티브 요소 확인 (링크, 버튼, 검색, 필터, 정렬 등)
3. **기능 동작 검증**: `click`, `fill`, `press`로 실제 사용자 시나리오 테스트
   - 문서 목록 로드
   - 문서 클릭 → 뷰어 열기
   - 검색 실행
   - 정렬/필터 변경
   - 테마 전환
4. **API 엔드포인트 검증**: `/api/documents`, `/api/view` 등 백엔드 엔드포인트 응답 확인
5. **에러 시 즉시 수정**: 검증 실패 시 원인 분석 → 코드 수정 → 재배포 → 재검증

### 도구 사용

- `agent-browser --headed open <URL>`: 페이지 접속 (항상 --headed)
- `agent-browser --headed snapshot -i`: 인터랙티브 요소 스냅샷
- `agent-browser --headed click @<ref>`: 요소 클릭
- `agent-browser --headed fill @<ref> <값>`: 입력값 채우기
- `agent-browser --headed press Enter`: 폼 제출
- `agent-browser --headed read`: 페이지 텍스트 읽기

## 2. 배포 워크플로우

1. 로컬 개발 서버 (`http://localhost:3000`)에서 기능 검증
2. `vercel.json` 설정 검토 및 수정
3. `vercel deploy --prod`로 프로덕션 배포
4. agent-browser(--headed)로 라이브 URL 전체 UI 검증
5. 실패 항목이 있으면 수정 → 재배포 → 재검증

## 3. 스킬 설치 위치

- 전역: `C:\Users\rock8\.config\kilo\.agents\skills\<skill-name>\SKILL.md`
- 프로젝트: `C:\work\openrouter\.agents\skills\<skill-name>\SKILL.md`

## 4. 현재 배포된 사이트

- URL: https://openrouter-ten-sooty.vercel.app/
- 히어로: `/` → `/hero.html` (리다이렉트)
- 문서 뷰어: `/index.html?root=<root>`
- 정적 문서: `/docs/<root>/<파일>`
- API: `/api/documents?root=<root>&dir=<dir>`, `/api/view?root=<root>&file=<파일>`

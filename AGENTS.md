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

## 0.5. 공부·실습 폴더 관리 및 일일 기록 규칙 (필수)

개인 공부 프로젝트는 아래 규칙으로 관리한다. 모든 에이전트 작업은 이 규칙을 따른다.

### 폴더 분리 원칙

1. **학습 문서(`study/`)**와 **실습 코드(`practice/`)**를 완전히 분리한다.
   - `study/`: 분석 문서, 읽기·정리 위주, 실행 코드 미포함
   - `practice/`: 실행 코드, 실습 프로젝트, 분석 문서 미포함
2. 각 항목에 **언제(학습일), 어떻게(학습 방법), 현재 상태**를 기록한다.
3. `NN_한글설명` 접두사 순서로 정렬하고, 하위 폴더는 자체 `index.md`를 둔다.
4. 루트 `index.md`는 전체 목차만 담당하고 세부 내용은 하위 `index.md`로 위임한다.
5. 빌드 캐시(`.next/`, `node_modules/`, `*.tsbuildinfo` 등)는 `.gitignore`로 제외한다.

### 일일·주간·월간 기록 규칙

작업 마무리 시 다음을 수행한다.

1. 오늘 한 일, 배운 점, 발생한 문제, 내일 할 일을 `doc/todo/daily/YYYY-MM-DD_주제.md`에 기록한다.
2. 새로운 폴더나 파일을 생성했다면 루트 `index.md`와 해당 하위 `index.md`를 갱신한다.
3. 매주 일요일 저녁 `doc/todo/weekly/YYYY-WNN_주간리뷰.md`에 주간 리뷰를 작성한다.
4. 매월 말일 `doc/todo/monthly/YYYY-MM_월간회고.md`에 월간 회고를 작성한다.
5. 커밋 메시지는 한국어로, 작업 내용을 간결하게 요약한다.
6. 커밋 후 `git push origin master`로 원격 저장소에 반영한다.

### 작업 시작 전 확인사항

1. 오늘 공부할 주제를 정한다.
2. 분석 문서는 `study/`, 실습 코드는 `practice/`에 저장할 위치를 결정한다.
3. `doc/todo/daily/YYYY-MM-DD_주제.md` 파일 작성 준비를 확인한다.

---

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

## 2. 배포 워크플로우 (Vercel)

모든 웹 변경 사항은 다음 순서로 배포한다.

### 2.1 배포 전 확인사항

1. 로컬 개발 서버 (`http://localhost:3000`)에서 모든 기능 검증
2. `vercel.json` 라우트 설정 검토 (모든 `/api/` 요청이 단일 Express 서버로 라우팅되는지 확인)
3. 빌드 캐시(`.next/`, `node_modules/`, `*.tsbuildinfo`)가 `.gitignore`에 포함되어 있는지 확인
4. 커밋 및 푸시 완료 (`git push origin master`)

### 2.2 Vercel 배포 절차

```bash
# 1. Vercel 로그인 (최초 1회)
vercel login

# 2. 프로덕션 배포
vercel deploy --prod

# 3. 배포된 URL 확인 및 라이브 검증
# 예: https://openrouter-ten-sooty.vercel.app/
```

### 2.3 배포 후 검증 (항상 --headed 모드)

배포 완료 후 반드시 agent-browser로 라이브 URL 전체 UI를 검증한다.

```bash
agent-browser --headed open https://openrouter-ten-sooty.vercel.app/
agent-browser --headed snapshot -i
agent-browser --headed click @
```

검증 항목:
- `/` → `/hero.html` 리다이렉트 정상
- `/index.html?root=study` 문서 뷰어 열기
- `/api/health`, `/api/documents`, `/api/view` 등 API 엔드포인트 200 OK 반환
- 학습 완료 체크, 진도율 바, ToC 등 신규 UI 기능 정상 작동
- 다크/라이트 모드 전환 정상

### 2.4 배포 실패 시

1. 원인 분석 → 코드 수정 → 커밋 및 푸시 → 재배포 → 재검증
2. `vercel logs`로 배포 로그 확인

---

## 3. 스킬 설치 위치

- 전역: `C:\Users\rock8\.config\kilo\.agents\skills\<skill-name>\SKILL.md`
  - `study-practice-organizer`: 공부 문서(study)와 실습 코드(practice) 분리, 일일·주간·월간 기록 관리
- 프로젝트: `C:\work\openrouter\.agents\skills\<skill-name>\SKILL.md`

## 4. 현재 배포된 사이트

- URL: https://openrouter-ten-sooty.vercel.app/
- 히어로: `/` → `/hero.html` (리다이렉트)
- 문서 뷰어: `/index.html?root=<root>`
- 정적 문서: `/docs/<root>/<파일>`
- API: `/api/documents?root=<root>&dir=<dir>`, `/api/view?root=<root>&file=<파일>`

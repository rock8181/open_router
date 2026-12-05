# Kilo Agent Working Methodology

이 문서는 Kilo 에이전트의 작업 방식과 검증 절차를 정의합니다.

## 0. 브라우저 검증 도구: VS Code AI Browser 확장 (필수)

`agent-browser` CLI는 사용하지 않는다 (2026-12-04 삭제). 모든 브라우저 검증은 VS Code 확장 **AI Browser**(`DenysDavydov.tab-browser-ultimate`)가 제공하는 VS Code 내장 브라우저로 수행한다. 사용자가 브라우저 작업을 VS Code 안에서 실시간으로 확인할 수 있어야 한다.

### 0.1 최초 설정 (1회)

1. VS Code **1.112+** 필요. 마켓플레이스가 아닌 VSIX 수동 설치 (`AI Browser` 확장 페이지에서 다운로드 → `Extensions: Install from VSIX...`).
2. 상태 표시줄의 주황색 **Enable Browser API** 버튼 클릭 (또는 Command Palette → `AI Browser: Enable Integrated Browser API`).
   - 확장이 `argv.json`의 `enable-proposed-api`에 `DenysDavydov.tab-browser-ultimate`를 추가한다.
3. VS Code를 **완전 종료 후 재실행**. `Reload Window`로는 부족하다 (`argv.json`은 시작 시에만 읽힘).

### 0.2 Kilo 연결 (MCP)

AI Browser 확장은 로컬 MCP 서버(기본 `127.0.0.1:43110`, Streamable HTTP, `/mcp`)를 실행한다. Kilo에 연결하려면:

1. AI Browser 상태 표시줄 메뉴 → **Connect Other Agent** → **Copy MCP connection settings**
2. 복사된 JSON을 `C:\Users\rock8\.config\kilo\kilo.jsonc`의 `mcp`에 아래처럼 반영한다 (토큰은 커밋 금지 — 전역 설정에만):

```jsonc
"mcp": {
  "servers": {
    "ai-browser": {
      "type": "remote",
      "url": "http://127.0.0.1:43110/mcp",
      "headers": { "Authorization": "Bearer <복사한 토큰>" }
    }
  }
}
```

3. Kilo 재시작 → `ai-browser` MCP 도구(snapshot / navigate / click / fill / screenshot / console 등) 사용 가능.

토큰은 워크스페이스별로 다르다. `.mcp.json` 등을 저장소에 커밋하지 않는다.

### 0.3 검증 절차

1. 개발 서버 기동 (`node src/server.js` 등)
2. Command Palette → `AI Browser: Show` → `http://localhost:3000/...` 입력하여 VS Code 내장 브라우저로 연다.
3. 에이전트에게 검증을 요청하면 Kilo가 AI Browser MCP 도구로 스냅샷 → 클릭/입력 → 결과 확인을 수행한다.
4. API 엔드포인트는 브라우저 대신 HTTP 클라이언트로 확인한다 (예: `curl http://localhost:3000/api/health`).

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

## 0.6. 모든 변경사항 의무 기능 체크리스트 및 브라우저 자동 검증 (필수)

모든 코드/문서/설정 변경사항 적용 후, 반드시 다음 순서를 준수한다.

### 0.6.1 기능 체크리스트 작성

`doc/todo/05_기능_체크리스트_및_자동_검증_가이드.md`에 정의된 14개 검증 항목을 모두 확인한다.

| # | 검증 항목 | 예상 결과 |
|---|----------|----------|
| 1 | 서버 기동 및 헬스체크 | `/api/health` → `{"status":"ok"}` |
| 2 | 문서 목록 표시 | 10개 문서 카드 표시 |
| 3 | 문서 상태 뱃지 | 미학습/학습 중/완료 표시 |
| 4 | 진도율 바 | 완료 문서 수에 따라 % 변경 |
| 5 | 문서 클릭 → 뷰어 | 3단 뷰어 (ToC+본문+메모) 표시 |
| 6 | ← 목록으로 버튼 | 목록 뷰로 정상 복귀 |
| 7 | 학습 완료 토글 | 상태 "완료" + 진도율 즉시 반영 |
| 8 | 다크 모드 전환 | 테마 아이콘/색상 변경 |
| 9 | 태그 필터링 | 해당 태그 문서만 표시 |
| 10 | 정렬 변경 | 이름 순/최신 순 변경 |
| 11 | 메모 저장/복원 | localStorage에 저장, 새로고침 후 유지 |
| 12 | 체크리스트 체크박스 | 체크 상태 localStorage 저장 |
| 13 | ToC 자동 생성 | 마크다운 헤딩 기반 목차 표시 |
| 14 | 코드 블록 복사 | 코드 복사 버튼 동작 |

### 0.6.2 브라우저 검증 (AI Browser 확장)

모든 검증은 VS Code 내장 브라우저(AI Browser 확장)에서 수행한다. 사용자가 브라우저 탭에서 실시간으로 확인할 수 있어야 한다.

```bash
# 1. 서버 기동
node src/server.js  (또는 기존 프로세스 재시작)

# 2. API 엔드포인트는 HTTP 클라이언트로 검증
curl http://localhost:3000/api/health
curl "http://localhost:3000/api/documents?root=study&dir="
curl "http://localhost:3000/api/view?root=study&file=01_분석.md"
curl http://localhost:3000/api/tags
```

3. VS Code에서 `AI Browser: Show` → `http://localhost:3000/index.html?root=study` 열기
4. Kilo에게 검증을 요청하면 AI Browser MCP 도구로 다음을 수행:
   - 스냅샷으로 문서 카드·버튼 등 인터랙티브 요소 확인
   - 문서 카드 클릭 → 뷰어 표시 → 뒤로가기 버튼으로 목록 복귀 확인
   - 학습 완료 토글, 다크 모드 전환, 태그 필터 등 개별 기능 테스트
   - 콘솔 에러 확인

### 0.6.3 검증 결과 기록

검증 결과를 `doc/todo/daily/YYYY-MM-DD_주제.md`에 기록한다. 모든 항목 통과 후만 커밋 및 푸시를 진행한다.

### 0.6.4 실패 시 대응

검증 실패 항목이 있으면:
1. 원인 분석 → 코드 수정
2. 웹 서버 재시작
3. 브라우저 재검증 (0.6.2 반복)
4. 모든 항목 통과 후 커밋 및 푸시

---

## 1. 웹 검증 방식: 실제 배포된 UI 기능 전체 검증

모든 웹 관련 작업 완료 후, 반드시 **실제 배포된 환경(라이브 URL)**에서 AI Browser 확장(VS Code 내장 브라우저)을 사용하여 UI 기능을 하나하나 검증합니다.

### 검증 단계

1. **페이지 접속 검증**: 모든 URL이 200 OK를 반환하는지 확인
2. **UI 요소 검증**: AI Browser MCP의 `snapshot`으로 인터랙티브 요소 확인 (링크, 버튼, 검색, 필터, 정렬 등)
3. **기능 동작 검증**: `click`, `fill` 등 MCP 도구로 실제 사용자 시나리오 테스트
   - 문서 목록 로드
   - 문서 클릭 → 뷰어 열기
   - 검색 실행
   - 정렬/필터 변경
   - 테마 전환
4. **API 엔드포인트 검증**: `/api/documents`, `/api/view` 등 백엔드 엔드포인트 응답 확인 (HTTP 클라이언트 사용)
5. **에러 시 즉시 수정**: 검증 실패 시 원인 분석 → 코드 수정 → 재배포 → 재검증

### 도구 사용

- `AI Browser: Show` → URL 입력: VS Code 내장 브라우저에서 페이지 열기
- AI Browser MCP 도구: `snapshot`(페이지 스냅샷), `navigate`(페이지 이동), `click`(요소 클릭), `fill`(입력값 채우기), `screenshot`, `read console`(콘솔 로그 확인)
- API 응답 확인: `curl` 등 HTTP 클라이언트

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

### 2.3 배포 후 검증

배포 완료 후 반드시 AI Browser 확장(VS Code 내장 브라우저)으로 라이브 URL 전체 UI를 검증한다.

```
AI Browser: Show → https://openrouter-ten-sooty.vercel.app/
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
